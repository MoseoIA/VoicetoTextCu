const fs = require('fs');
const path = require('path');
const axios = require('axios');
const AdmZip = require('adm-zip');

const MODELS_DIR = path.join(__dirname, '../models/vosk');
const MODELS = {
  'es': {
    url: 'https://alphacephei.com/vosk/models/vosk-model-small-es-0.42.zip',
    name: 'vosk-model-small-es-0.42'
  },
  'en': {
    url: 'https://alphacephei.com/vosk/models/vosk-model-small-en-us-0.15.zip',
    name: 'vosk-model-small-en-us-0.15'
  }
};

async function downloadModel(language) {
  const model = MODELS[language];
  if (!model) {
    console.error(`Modelo no encontrado para el idioma: ${language}`);
    return;
  }

  const modelDir = path.join(MODELS_DIR, language);
  const zipPath = path.join(MODELS_DIR, `${language}.zip`);

  // Crear directorio si no existe
  if (!fs.existsSync(MODELS_DIR)) {
    fs.mkdirSync(MODELS_DIR, { recursive: true });
  }

  // Verificar si el modelo ya existe
  if (fs.existsSync(modelDir)) {
    console.log(`✅ Modelo ${language} ya existe en ${modelDir}`);
    return;
  }

  console.log(`📥 Descargando modelo ${language}...`);
  console.log(`URL: ${model.url}`);

  try {
    // Descargar el archivo
    const response = await axios({
      method: 'GET',
      url: model.url,
      responseType: 'stream'
    });

    const writer = fs.createWriteStream(zipPath);
    response.data.pipe(writer);

    await new Promise((resolve, reject) => {
      writer.on('finish', resolve);
      writer.on('error', reject);
    });

    console.log(`📦 Extrayendo modelo ${language}...`);

    // Extraer el archivo
    const zip = new AdmZip(zipPath);
    zip.extractAllTo(MODELS_DIR, true);

    // Renombrar el directorio extraído
    const extractedDir = path.join(MODELS_DIR, model.name);
    if (fs.existsSync(extractedDir)) {
      fs.renameSync(extractedDir, modelDir);
    }

    // Eliminar el archivo zip
    fs.unlinkSync(zipPath);

    console.log(`✅ Modelo ${language} descargado y extraído en ${modelDir}`);

  } catch (error) {
    console.error(`❌ Error descargando modelo ${language}:`, error.message);
    // Limpiar archivo parcial si existe
    if (fs.existsSync(zipPath)) {
      fs.unlinkSync(zipPath);
    }
  }
}

async function downloadAllModels() {
  console.log('🚀 Iniciando descarga de modelos Vosk...');
  
  for (const language of Object.keys(MODELS)) {
    await downloadModel(language);
  }
  
  console.log('🎉 Descarga de modelos completada');
}

// Ejecutar si se llama directamente
if (require.main === module) {
  downloadAllModels().catch(console.error);
}

module.exports = { downloadModel, downloadAllModels };
