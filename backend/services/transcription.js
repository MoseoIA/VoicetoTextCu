const OpenAI = require('openai');
const fs = require('fs');
const path = require('path');
const Audio = require('../models/Audio');
const User = require('../models/User');

// Configuración de OpenAI para Whisper
const createOpenAIClient = async (userId) => {
  try {
    // Buscar el usuario y sus proveedores de IA
    const user = await User.findById(userId);
    if (!user) {
      throw new Error('Usuario no encontrado');
    }

    // Priorizar OpenAI si está conectado
    if (user.aiProviders?.openai?.isConnected && user.aiProviders.openai.apiKey) {
      return new OpenAI({ apiKey: user.aiProviders.openai.apiKey });
    }

    // Usar Gemini si está conectado (aunque Whisper requiere OpenAI)
    if (user.aiProviders?.gemini?.isConnected && user.aiProviders.gemini.apiKey) {
      throw new Error('Para transcripción necesitas conectar OpenAI. Gemini no soporta transcripción de audio.');
    }

    // Fallback a variable de entorno si existe
    if (process.env.OPENAI_API_KEY) {
      return new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    }

    throw new Error('No hay proveedores de IA conectados para transcripción. Conecta OpenAI en tu perfil.');
  } catch (error) {
    throw new Error(`Error configurando cliente de IA: ${error.message}`);
  }
};

// Transcripción con Whisper (OpenAI)
async function transcribeWithWhisper(filePath, language, apiKey) {
  const openai = new OpenAI({ apiKey });
  
  const audioFile = fs.createReadStream(filePath);
  const transcription = await openai.audio.transcriptions.create({
    file: audioFile,
    model: "whisper-1",
    language: language === 'es' ? 'es' : 'en',
    response_format: "verbose_json",
    timestamp_granularities: ["segment"]
  });

  return transcription;
}

// Transcripción con Vosk (local/offline)
async function transcribeWithVosk(filePath, language) {
  try {
    const vosk = require('vosk');
    const wav = require('wav');
    
    // Verificar que el modelo existe
    const modelPath = path.join(__dirname, '../models/vosk', language);
    if (!fs.existsSync(modelPath)) {
      throw new Error(`Modelo Vosk para ${language} no encontrado. Ejecuta: npm run download-models`);
    }

    console.log(`🎯 Usando modelo Vosk: ${modelPath}`);

    // Cargar modelo
    const model = new vosk.Model(modelPath);
    const rec = new vosk.Recognizer({ model: model, sampleRate: 16000 });

    // Leer archivo de audio
    const audioData = fs.readFileSync(filePath);
    
    // Procesar audio
    rec.acceptWaveform(audioData);
    
    // Obtener resultado final
    const result = rec.finalResult();
    
    // Liberar recursos
    rec.free();
    model.free();

    // Convertir resultado de Vosk a formato compatible
    const transcription = {
      text: result.text || '',
      segments: result.result ? result.result.map(item => ({
        start: item.start,
        end: item.end,
        text: item.word,
        confidence: item.conf || 0
      })) : [],
      duration: result.result && result.result.length > 0 ? 
        result.result[result.result.length - 1].end : 0
    };

    return transcription;

  } catch (error) {
    if (error.message.includes('Modelo Vosk')) {
      throw error;
    }
    throw new Error(`Error con Vosk: ${error.message}`);
  }
}

// Transcripción con SpeechRecognition API (navegador)
async function transcribeWithBrowserAPI(filePath, language) {
  // Esta función sería llamada desde el frontend
  // ya que SpeechRecognition es una API del navegador
  throw new Error('SpeechRecognition debe ejecutarse en el navegador, no en el servidor.');
}

// Función principal de transcripción con selección de motor
async function transcribeAudio(audioId, filePath, language, options = {}) {
  try {
    console.log(`Iniciando transcripción para audio ${audioId}`);
    
    // Verificar que el archivo existe
    if (!fs.existsSync(filePath)) {
      throw new Error(`Archivo no encontrado: ${filePath}`);
    }

    // Obtener información del archivo
    const stats = fs.statSync(filePath);
    const fileSize = stats.size;
    
    // Verificar tamaño del archivo
    const maxSize = parseInt(process.env.MAX_FILE_SIZE || '', 10) || 69 * 1024 * 1024;
    if (fileSize > maxSize) {
      throw new Error(`Archivo demasiado grande. Máximo 25MB, actual: ${(fileSize / 1024 / 1024).toFixed(2)}MB`);
    }

    // Seleccionar motor de transcripción
    const engine = options.engine || 'whisper'; // 'whisper', 'vosk', 'browser'
    let transcription;

    // Progreso inicial 5%
    try { await Audio.findByIdAndUpdate(audioId, { progress: 5, status: 'processing' }); } catch {}

    switch (engine) {
      case 'whisper':
        // Usar OpenAI Whisper
        const openai = await createOpenAIClient(options.userId);
        transcription = await transcribeWithWhisper(filePath, language, openai.apiKey);
        break;
        
      case 'vosk':
        // Usar Vosk (local/offline)
        transcription = await transcribeWithVosk(filePath, language);
        break;
        
      case 'browser':
        // Usar SpeechRecognition API del navegador
        transcription = await transcribeWithBrowserAPI(filePath, language);
        break;
        
      default:
        throw new Error(`Motor de transcripción no soportado: ${engine}`);
    }

    // Progreso 70%
    try { await Audio.findByIdAndUpdate(audioId, { progress: 70 }); } catch {}

    console.log(`Transcripción completada para audio ${audioId} usando ${engine}`);

    // Procesar resultado
    const result = processTranscriptionResult(transcription, language);

    // Actualizar base de datos
    await updateAudioWithTranscription(audioId, result, fileSize);
    // Progreso 100%
    try { await Audio.findByIdAndUpdate(audioId, { progress: 100 }); } catch {}

    // Autogenerar título si falta
    try {
      const AudioModel = require('../models/Audio');
      const audioDoc = await AudioModel.findById(audioId);
      if (audioDoc && (!audioDoc.title || audioDoc.title.trim().length === 0)) {
        const { generateTitle } = require('./ai');
        let newTitle = (result.text || '').slice(0, 60) || 'Audio sin título';
        try {
          const provider = 'openai';
          const userId = audioDoc.user;
          const User = require('../models/User');
          const user = await User.findById(userId);
          const apiKey = user?.aiProviders?.openai?.apiKey || process.env.OPENAI_API_KEY;
          if (apiKey && (result.text || '').length > 10) {
            const titleFromAI = await generateTitle(result.text, audioDoc.language, provider, apiKey);
            if (typeof titleFromAI === 'string') newTitle = titleFromAI.trim();
            if (typeof titleFromAI === 'object' && titleFromAI.content) newTitle = String(titleFromAI.content).trim();
          }
        } catch {}
        audioDoc.title = newTitle;
        await audioDoc.save();
      }
    } catch (autoErr) {
      console.warn('No se pudo autogenerar título:', autoErr.message);
    }

    console.log(`Audio ${audioId} actualizado con transcripción exitosamente`);

    return result;

  } catch (error) {
    console.error(`Error en transcripción para audio ${audioId}:`, error);
    
    // Actualizar estado del audio a failed
    try {
      await Audio.findByIdAndUpdate(audioId, {
        status: 'failed',
        'processingSteps.transcription': false,
        lastError: error.message || 'Transcripción fallida'
      });
    } catch (dbError) {
      console.error('Error actualizando estado del audio:', dbError);
    }
    
    throw error;
  }
}

// Procesar resultado de la transcripción
function processTranscriptionResult(transcription, language) {
  try {
    const text = transcription.text || '';
    const segments = transcription.segments || [];
    const duration = transcription.duration || 0;

    // Calcular confianza promedio
    let totalConfidence = 0;
    let validSegments = 0;

    const processedSegments = segments.map(segment => {
      if (segment.confidence !== undefined) {
        totalConfidence += segment.confidence;
        validSegments++;
      }

      return {
        start: segment.start,
        end: segment.end,
        text: segment.text,
        confidence: segment.confidence || 0
      };
    });

    const averageConfidence = validSegments > 0 ? totalConfidence / validSegments : 0;

    return {
      text: text.trim(),
      confidence: averageConfidence,
      duration: duration,
      segments: processedSegments,
      wordCount: text.split(/\s+/).length,
      language: language
    };

  } catch (error) {
    console.error('Error procesando resultado de transcripción:', error);
    throw new Error('Error procesando transcripción');
  }
}

// Actualizar audio con transcripción
async function updateAudioWithTranscription(audioId, transcriptionResult, fileSize) {
  try {
    const updateData = {
      transcription: {
        text: transcriptionResult.text,
        confidence: transcriptionResult.confidence,
        segments: transcriptionResult.segments
      },
      duration: transcriptionResult.duration,
      fileSize: fileSize,
      'processingSteps.transcription': true,
      status: 'completed'
    };

    // Si no hay texto transcrito, marcar como fallido
    if (!transcriptionResult.text || transcriptionResult.text.trim().length === 0) {
      updateData.status = 'failed';
      updateData['processingSteps.transcription'] = false;
    }

    await Audio.findByIdAndUpdate(audioId, updateData);

  } catch (error) {
    console.error('Error actualizando audio con transcripción:', error);
    throw error;
  }
}

// Transcribir archivo con parámetros personalizados
async function transcribeAudioWithParams(audioId, filePath, language, options = {}) {
  try {
    const {
      model = "whisper-1",
      responseFormat = "verbose_json",
      temperature = 0,
      prompt = "",
      language: customLanguage = language,
      userId
    } = options;

    console.log(`Iniciando transcripción personalizada para audio ${audioId}`);

    // Verificar que el archivo existe
    if (!fs.existsSync(filePath)) {
      throw new Error(`Archivo no encontrado: ${filePath}`);
    }

    // Crear cliente de OpenAI
    const openai = await createOpenAIClient(userId);

    // Leer archivo de audio
    const audioFile = fs.createReadStream(filePath);

    // Configurar parámetros personalizados
    const transcriptionParams = {
      file: audioFile,
      model: model,
      language: customLanguage === 'es' ? 'es' : 'en',
      response_format: responseFormat,
      timestamp_granularities: ["segment"]
    };

    // Agregar parámetros opcionales
    if (temperature > 0) {
      transcriptionParams.temperature = temperature;
    }

    if (prompt) {
      transcriptionParams.prompt = prompt;
    }

    console.log(`Enviando archivo a OpenAI Whisper con parámetros personalizados...`);
    
    // Realizar transcripción
    const transcription = await openai.audio.transcriptions.create(transcriptionParams);

    console.log(`Transcripción personalizada completada para audio ${audioId}`);

    // Procesar resultado
    const result = processTranscriptionResult(transcription, customLanguage);

    // Actualizar base de datos
    await updateAudioWithTranscription(audioId, result, fs.statSync(filePath).size);

    return result;

  } catch (error) {
    console.error(`Error en transcripción personalizada para audio ${audioId}:`, error);
    throw error;
  }
}

// Verificar estado de transcripción
async function getTranscriptionStatus(audioId) {
  try {
    const audio = await Audio.findById(audioId);
    if (!audio) {
      throw new Error('Audio no encontrado');
    }

    return {
      status: audio.status,
      transcriptionComplete: audio.processingSteps.transcription,
      hasText: !!(audio.transcription && audio.transcription.text),
      confidence: audio.transcription ? audio.transcription.confidence : 0,
      wordCount: audio.transcription ? audio.transcription.text.split(/\s+/).length : 0
    };

  } catch (error) {
    console.error('Error obteniendo estado de transcripción:', error);
    throw error;
  }
}

// Reprocesar transcripción fallida
async function reprocessFailedTranscription(audioId) {
  try {
    const audio = await Audio.findById(audioId);
    if (!audio) {
      throw new Error('Audio no encontrado');
    }

    if (audio.status !== 'failed') {
      throw new Error('El audio no está en estado fallido');
    }

    // Verificar que el archivo existe
    if (!fs.existsSync(audio.filePath)) {
      throw new Error('Archivo de audio no encontrado');
    }

    console.log(`Reprocesando transcripción fallida para audio ${audioId}`);

    // Reiniciar transcripción
    const result = await transcribeAudio(audioId, audio.filePath, audio.language);

    return result;

  } catch (error) {
    console.error('Error reprocesando transcripción:', error);
    throw error;
  }
}

// Obtener estadísticas de transcripción
async function getTranscriptionStats(userId) {
  try {
    const stats = await Audio.aggregate([
      { $match: { user: userId } },
      {
        $group: {
          _id: null,
          totalAudios: { $sum: 1 },
          completedTranscriptions: {
            $sum: { $cond: [{ $eq: ['$processingSteps.transcription', true] }, 1, 0] }
          },
          failedTranscriptions: {
            $sum: { $cond: [{ $eq: ['$status', 'failed'] }, 1, 0] }
          },
          totalWords: {
            $sum: {
              $cond: [
                { $and: ['$transcription.text', { $gt: [{ $strLenCP: '$transcription.text' }, 0] }] },
                { $strLenCP: '$transcription.text' },
                0
              ]
            }
          },
          avgConfidence: {
            $avg: '$transcription.confidence'
          },
          totalDuration: { $sum: '$duration' }
        }
      }
    ]);

    if (stats.length === 0) {
      return {
        totalAudios: 0,
        completedTranscriptions: 0,
        failedTranscriptions: 0,
        totalWords: 0,
        avgConfidence: 0,
        totalDuration: 0,
        successRate: 0
      };
    }

    const data = stats[0];
    const successRate = data.totalAudios > 0 ? 
      (data.completedTranscriptions / data.totalAudios) * 100 : 0;

    return {
      totalAudios: data.totalAudios,
      completedTranscriptions: data.completedTranscriptions,
      failedTranscriptions: data.failedTranscriptions,
      totalWords: data.totalWords || 0,
      avgConfidence: data.avgConfidence || 0,
      totalDuration: data.totalDuration || 0,
      successRate: Math.round(successRate * 100) / 100
    };

  } catch (error) {
    console.error('Error obteniendo estadísticas de transcripción:', error);
    throw error;
  }
}

module.exports = {
  transcribeAudio,
  transcribeAudioWithParams,
  getTranscriptionStatus,
  reprocessFailedTranscription,
  getTranscriptionStats
};

