const OpenAI = require('openai');
const { GoogleGenerativeAI } = require('@google/generative-ai');

// Función helper para seleccionar proveedor de IA disponible
function selectAvailableProvider(user) {
  if (!user || !user.aiProviders) {
    throw new Error('Usuario no tiene proveedores de IA configurados');
  }

  // Priorizar OpenAI si está disponible
  if (user.aiProviders.openai && user.aiProviders.openai.isConnected && user.aiProviders.openai.apiKey) {
    return {
      provider: 'openai',
      apiKey: user.aiProviders.openai.apiKey
    };
  }

  // Usar Gemini si está disponible
  if (user.aiProviders.gemini && user.aiProviders.gemini.isConnected && user.aiProviders.gemini.apiKey) {
    return {
      provider: 'gemini',
      apiKey: user.aiProviders.gemini.apiKey
    };
  }

  throw new Error('No hay proveedores de IA conectados. Conecta OpenAI o Gemini en tu perfil.');
}

// Configuración de OpenAI
const createOpenAIClient = (apiKey) => {
  return new OpenAI({
    apiKey: apiKey
  });
};

// Configuración de Gemini
const createGeminiClient = (apiKey) => {
  return new GoogleGenerativeAI(apiKey);
};

// Generar ensayo completo
async function generateEssay(text, language, provider, apiKey, style = 'academic') {
  try {
    const lang = language === 'es' ? 'español' : 'english';
    const styleText = getStyleText(style, language);

    if (provider === 'openai') {
      return await generateEssayWithOpenAI(text, lang, styleText, apiKey);
    } else if (provider === 'gemini') {
      return await generateEssayWithGemini(text, lang, styleText, apiKey);
    } else {
      throw new Error('Proveedor de IA no soportado');
    }
  } catch (error) {
    console.error('Error generando ensayo:', error);
    throw error;
  }
}

// Generar ensayo con OpenAI
async function generateEssayWithOpenAI(text, language, style, apiKey) {
  const openai = createOpenAIClient(apiKey);
  
  const prompt = `Analiza el siguiente texto en ${language} y genera:

1. Un título atractivo y descriptivo
2. Una introducción clara y concisa
3. Un resumen ejecutivo de 2-3 párrafos
4. Un ensayo completo y bien estructurado
5. Palabras clave relevantes
6. Temas principales identificados
7. Análisis de sentimiento (positivo, negativo, neutral, mixto)

Texto a analizar: "${text}"

Estilo: ${style}

Responde en formato JSON con la siguiente estructura:
{
  "title": "título generado",
  "introduction": "introducción",
  "summary": "resumen ejecutivo",
  "essay": "ensayo completo",
  "keywords": ["palabra1", "palabra2", "palabra3"],
  "topics": ["tema1", "tema2", "tema3"],
  "sentiment": "positivo/negativo/neutral/mixto"
}`;

  const completion = await openai.chat.completions.create({
    model: "gpt-4",
    messages: [
      {
        role: "system",
        content: `Eres un experto analista de texto y escritor académico. Tu tarea es analizar textos y generar contenido de alta calidad en ${language}.`
      },
      {
        role: "user",
        content: prompt
      }
    ],
    temperature: 0.7,
    max_tokens: 2000
  });

  const response = completion.choices[0].message.content;
  return parseAIResponse(response);
}

// Generar ensayo con Gemini
async function generateEssayWithGemini(text, language, style, apiKey) {
  const genAI = createGeminiClient(apiKey);
  const model = genAI.getGenerativeModel({ model: "gemini-pro" });

  const prompt = `Analiza el siguiente texto en ${language} y genera:

1. Un título atractivo y descriptivo
2. Una introducción clara y concisa
3. Un resumen ejecutivo de 2-3 párrafos
4. Un ensayo completo y bien estructurado
5. Palabras clave relevantes
6. Temas principales identificados
7. Análisis de sentimiento (positivo, negativo, neutral, mixto)

Texto a analizar: "${text}"

Estilo: ${style}

Responde en formato JSON con la siguiente estructura:
{
  "title": "título generado",
  "introduction": "introducción",
  "summary": "resumen ejecutivo",
  "essay": "ensayo completo",
  "keywords": ["palabra1", "palabra2", "palabra3"],
  "topics": ["tema1", "tema2", "tema3"],
  "sentiment": "positivo/negativo/neutral/mixto"
}`;

  const result = await model.generateContent(prompt);
  const response = result.response.text();
  return parseAIResponse(response);
}

// Generar solo resumen
async function generateSummary(text, language, provider, apiKey, length = 'medium') {
  try {
    const lang = language === 'es' ? 'español' : 'english';
    const lengthText = getLengthText(length, language);

    if (provider === 'openai') {
      return await generateSummaryWithOpenAI(text, lang, lengthText, apiKey);
    } else if (provider === 'gemini') {
      return await generateSummaryWithGemini(text, lang, lengthText, apiKey);
    } else {
      throw new Error('Proveedor de IA no soportado');
    }
  } catch (error) {
    console.error('Error generando resumen:', error);
    throw error;
  }
}

// Generar resumen con OpenAI
async function generateSummaryWithOpenAI(text, language, length, apiKey) {
  const openai = createOpenAIClient(apiKey);
  
  const prompt = `Genera un resumen ${length} del siguiente texto en ${language}. El resumen debe ser claro, conciso y capturar los puntos principales.

Texto: "${text}"

Responde solo con el resumen, sin formato adicional.`;

  const completion = await openai.chat.completions.create({
    model: "gpt-3.5-turbo",
    messages: [
      {
        role: "system",
        content: `Eres un experto en resumir textos en ${language}. Tu tarea es crear resúmenes claros y precisos.`
      },
      {
        role: "user",
        content: prompt
      }
    ],
    temperature: 0.5,
    max_tokens: 500
  });

  return completion.choices[0].message.content.trim();
}

// Generar resumen con Gemini
async function generateSummaryWithGemini(text, language, length, apiKey) {
  const genAI = createGeminiClient(apiKey);
  const model = genAI.getGenerativeModel({ model: "gemini-pro" });

  const prompt = `Genera un resumen ${length} del siguiente texto en ${language}. El resumen debe ser claro, conciso y capturar los puntos principales.

Texto: "${text}"

Responde solo con el resumen, sin formato adicional.`;

  const result = await model.generateContent(prompt);
  return result.response.text().trim();
}

// Generar solo introducción
async function generateIntroduction(text, language, provider, apiKey, tone = 'formal') {
  try {
    const lang = language === 'es' ? 'español' : 'english';
    const toneText = getToneText(tone, language);

    if (provider === 'openai') {
      return await generateIntroductionWithOpenAI(text, lang, toneText, apiKey);
    } else if (provider === 'gemini') {
      return await generateIntroductionWithGemini(text, lang, toneText, apiKey);
    } else {
      throw new Error('Proveedor de IA no soportado');
    }
  } catch (error) {
    console.error('Error generando introducción:', error);
    throw error;
  }
}

// Generar introducción con OpenAI
async function generateIntroductionWithOpenAI(text, language, tone, apiKey) {
  const openai = createOpenAIClient(apiKey);
  
  const prompt = `Genera una introducción ${tone} para el siguiente texto en ${language}. La introducción debe ser atractiva y preparar al lector para el contenido.

Texto: "${text}"

Responde solo con la introducción, sin formato adicional.`;

  const completion = await openai.chat.completions.create({
    model: "gpt-3.5-turbo",
    messages: [
      {
        role: "system",
        content: `Eres un experto escritor en ${language}. Tu tarea es crear introducciones atractivas y efectivas.`
      },
      {
        role: "user",
        content: prompt
      }
    ],
    temperature: 0.7,
    max_tokens: 300
  });

  return completion.choices[0].message.content.trim();
}

// Generar introducción con Gemini
async function generateIntroductionWithGemini(text, language, tone, apiKey) {
  const genAI = createGeminiClient(apiKey);
  const model = genAI.getGenerativeModel({ model: "gemini-pro" });

  const prompt = `Genera una introducción ${tone} para el siguiente texto en ${language}. La introducción debe ser atractiva y preparar al lector para el contenido.

Texto: "${text}"

Responde solo con la introducción, sin formato adicional.`;

  const result = await model.generateContent(prompt);
  return result.response.text().trim();
}

// Categorizar audio
async function categorizeAudio(text, language, provider, apiKey) {
  try {
    const lang = language === 'es' ? 'español' : 'english';

    if (provider === 'openai') {
      return await categorizeAudioWithOpenAI(text, lang, apiKey);
    } else if (provider === 'gemini') {
      return await categorizeAudioWithGemini(text, lang, apiKey);
    } else {
      throw new Error('Proveedor de IA no soportado');
    }
  } catch (error) {
    console.error('Error categorizando audio:', error);
    throw error;
  }
}

// Categorizar audio con OpenAI
async function categorizeAudioWithOpenAI(text, language, apiKey) {
  const openai = createOpenAIClient(apiKey);
  
  const prompt = `Analiza el siguiente texto en ${language} y determina:

1. Categoría principal (conversation, presentation, interview, lecture, meeting, other)
2. 5-8 tags relevantes
3. 3-5 temas principales

Texto: "${text}"

Responde en formato JSON:
{
  "category": "categoría",
  "tags": ["tag1", "tag2", "tag3"],
  "topics": ["tema1", "tema2", "tema3"]
}`;

  const completion = await openai.chat.completions.create({
    model: "gpt-3.5-turbo",
    messages: [
      {
        role: "system",
        content: `Eres un experto en categorización y análisis de contenido en ${language}.`
      },
      {
        role: "user",
        content: prompt
      }
    ],
    temperature: 0.3,
    max_tokens: 300
  });

  const response = completion.choices[0].message.content;
  return parseAIResponse(response);
}

// Categorizar audio con Gemini
async function categorizeAudioWithGemini(text, language, apiKey) {
  const genAI = createGeminiClient(apiKey);
  const model = genAI.getGenerativeModel({ model: "gemini-pro" });

  const prompt = `Analiza el siguiente texto en ${language} y determina:

1. Categoría principal (conversation, presentation, interview, lecture, meeting, other)
2. 5-8 tags relevantes
3. 3-5 temas principales

Texto: "${text}"

Responde en formato JSON:
{
  "category": "categoría",
  "tags": ["tag1", "tag2", "tag3"],
  "topics": ["tema1", "tema2", "tema3"]
}`;

  const result = await model.generateContent(prompt);
  const response = result.response.text();
  return parseAIResponse(response);
}

// Generar título sugerido
async function generateTitle(text, language, provider, apiKey) {
  try {
    const lang = language === 'es' ? 'español' : 'english';

    if (provider === 'openai') {
      return await generateTitleWithOpenAI(text, lang, apiKey);
    } else if (provider === 'gemini') {
      return await generateTitleWithGemini(text, lang, apiKey);
    } else {
      throw new Error('Proveedor de IA no soportado');
    }
  } catch (error) {
    console.error('Error generando título:', error);
    throw error;
  }
}

// Generar título con OpenAI
async function generateTitleWithOpenAI(text, language, apiKey) {
  const openai = createOpenAIClient(apiKey);
  
  const prompt = `Genera un título atractivo y descriptivo para el siguiente texto en ${language}. El título debe ser conciso pero informativo.

Texto: "${text}"

Responde solo con el título, sin formato adicional.`;

  const completion = await openai.chat.completions.create({
    model: "gpt-3.5-turbo",
    messages: [
      {
        role: "system",
        content: `Eres un experto en crear títulos atractivos en ${language}.`
      },
      {
        role: "user",
        content: prompt
      }
    ],
    temperature: 0.7,
    max_tokens: 100
  });

  return completion.choices[0].message.content.trim();
}

// Generar título con Gemini
async function generateTitleWithGemini(text, language, apiKey) {
  const genAI = createGeminiClient(apiKey);
  const model = genAI.getGenerativeModel({ model: "gemini-pro" });

  const prompt = `Genera un título atractivo y descriptivo para el siguiente texto en ${language}. El título debe ser conciso pero informativo.

Texto: "${text}"

Responde solo con el título, sin formato adicional.`;

  const result = await model.generateContent(prompt);
  return result.response.text().trim();
}

// Funciones auxiliares
function getStyleText(style, language) {
  const styles = {
    academic: language === 'es' ? 'académico y formal' : 'academic and formal',
    casual: language === 'es' ? 'casual y amigable' : 'casual and friendly',
    professional: language === 'es' ? 'profesional y ejecutivo' : 'professional and executive',
    creative: language === 'es' ? 'creativo e imaginativo' : 'creative and imaginative'
  };
  return styles[style] || styles.academic;
}

function getLengthText(length, language) {
  const lengths = {
    short: language === 'es' ? 'breve (1-2 párrafos)' : 'brief (1-2 paragraphs)',
    medium: language === 'es' ? 'mediano (3-4 párrafos)' : 'medium (3-4 paragraphs)',
    long: language === 'es' ? 'extenso (5+ párrafos)' : 'extensive (5+ paragraphs)'
  };
  return lengths[length] || lengths.medium;
}

function getToneText(tone, language) {
  const tones = {
    formal: language === 'es' ? 'formal y profesional' : 'formal and professional',
    casual: language === 'es' ? 'casual y relajado' : 'casual and relaxed',
    professional: language === 'es' ? 'profesional y ejecutivo' : 'professional and executive',
    friendly: language === 'es' ? 'amigable y cercano' : 'friendly and approachable'
  };
  return tones[tone] || tones.formal;
}

// Parsear respuesta de IA
function parseAIResponse(response) {
  try {
    // Intentar extraer JSON de la respuesta
    const jsonMatch = response.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    
    // Si no hay JSON, devolver respuesta como texto
    return {
      content: response.trim(),
      error: 'Respuesta no en formato JSON'
    };
  } catch (error) {
    console.error('Error parseando respuesta de IA:', error);
    return {
      content: response.trim(),
      error: 'Error parseando respuesta'
    };
  }
}

module.exports = {
  generateEssay,
  generateSummary,
  generateIntroduction,
  categorizeAudio,
  generateTitle,
  selectAvailableProvider
};

