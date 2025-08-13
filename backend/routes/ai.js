const express = require('express');
const { body, validationResult } = require('express-validator');
const Audio = require('../models/Audio');
const { generateEssay, generateSummary, generateIntroduction, categorizeAudio, generateTitle, selectAvailableProvider } = require('../services/ai');
const router = express.Router();

// Middleware de autenticación
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Token de acceso requerido' });
  }

  const jwt = require('jsonwebtoken');
  jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key', (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Token inválido o expirado' });
    }
    req.user = user;
    next();
  });
};

// Generar ensayo completo
router.post('/generate-essay', authenticateToken, [
  body('audioId').notEmpty().withMessage('ID del audio es requerido'),
  body('provider').isIn(['openai', 'gemini']).withMessage('Proveedor debe ser openai o gemini'),
  body('style').optional().isIn(['academic', 'casual', 'professional', 'creative']).withMessage('Estilo inválido')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { audioId, provider, style = 'academic' } = req.body;

    // Verificar que el audio existe y pertenece al usuario
    const audio = await Audio.findOne({
      _id: audioId,
      user: req.user.userId
    });

    if (!audio) {
      return res.status(404).json({ error: 'Audio no encontrado' });
    }

    if (!audio.transcription.text) {
      return res.status(400).json({ error: 'El audio debe estar transcrito primero' });
    }

    // Verificar que el usuario tiene conectado el proveedor de IA
    const User = require('../models/User');
    const user = await User.findById(req.user.userId);
    
    if (!user.aiProviders[provider].isConnected) {
      return res.status(400).json({ 
        error: `Debes conectar tu cuenta de ${provider} primero` 
      });
    }

    // Generar ensayo completo
    const essayData = await generateEssay(
      audio.transcription.text,
      audio.language,
      provider,
      user.aiProviders[provider].apiKey,
      style
    );

    // Actualizar el audio con el ensayo generado
    audio.aiAnalysis.essay = essayData.essay;
    audio.aiAnalysis.summary = essayData.summary;
    audio.aiAnalysis.introduction = essayData.introduction;
    audio.aiAnalysis.keywords = essayData.keywords;
    audio.aiAnalysis.topics = essayData.topics;
    audio.aiAnalysis.sentiment = essayData.sentiment;
    audio.aiAnalysis.aiProvider = provider;
    audio.processingSteps.essayGeneration = true;
    audio.processingSteps.aiAnalysis = true;
    audio.status = 'completed';

    await audio.save();

    res.json({
      message: 'Ensayo generado exitosamente',
      essay: essayData,
      audio: {
        id: audio._id,
        title: audio.title,
        status: audio.status
      }
    });

  } catch (error) {
    console.error('Error generando ensayo:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Generar solo resumen
router.post('/generate-summary', authenticateToken, [
  body('audioId').notEmpty().withMessage('ID del audio es requerido'),
  body('provider').isIn(['openai', 'gemini']).withMessage('Proveedor debe ser openai o gemini'),
  body('length').optional().isIn(['short', 'medium', 'long']).withMessage('Longitud inválida')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { audioId, provider, length = 'medium' } = req.body;

    const audio = await Audio.findOne({
      _id: audioId,
      user: req.user.userId
    });

    if (!audio) {
      return res.status(404).json({ error: 'Audio no encontrado' });
    }

    if (!audio.transcription.text) {
      return res.status(400).json({ error: 'El audio debe estar transcrito primero' });
    }

    const User = require('../models/User');
    const user = await User.findById(req.user.userId);
    
    if (!user.aiProviders[provider].isConnected) {
      return res.status(400).json({ 
        error: `Debes conectar tu cuenta de ${provider} primero` 
      });
    }

    const summary = await generateSummary(
      audio.transcription.text,
      audio.language,
      provider,
      user.aiProviders[provider].apiKey,
      length
    );

    // Actualizar solo el resumen
    audio.aiAnalysis.summary = summary;
    audio.aiAnalysis.aiProvider = provider;
    await audio.save();

    res.json({
      message: 'Resumen generado exitosamente',
      summary
    });

  } catch (error) {
    console.error('Error generando resumen:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Generar solo introducción
router.post('/generate-introduction', authenticateToken, [
  body('audioId').notEmpty().withMessage('ID del audio es requerido'),
  body('provider').isIn(['openai', 'gemini']).withMessage('Proveedor debe ser openai o gemini'),
  body('tone').optional().isIn(['formal', 'casual', 'professional', 'friendly']).withMessage('Tono inválido')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { audioId, provider, tone = 'formal' } = req.body;

    const audio = await Audio.findOne({
      _id: audioId,
      user: req.user.userId
    });

    if (!audio) {
      return res.status(404).json({ error: 'Audio no encontrado' });
    }

    if (!audio.transcription.text) {
      return res.status(400).json({ error: 'El audio debe estar transcrito primero' });
    }

    const User = require('../models/User');
    const user = await User.findById(req.user.userId);
    
    if (!user.aiProviders[provider].isConnected) {
      return res.status(400).json({ 
        error: `Debes conectar tu cuenta de ${provider} primero` 
      });
    }

    const introduction = await generateIntroduction(
      audio.transcription.text,
      audio.language,
      provider,
      user.aiProviders[provider].apiKey,
      tone
    );

    // Actualizar solo la introducción
    audio.aiAnalysis.introduction = introduction;
    audio.aiAnalysis.aiProvider = provider;
    await audio.save();

    res.json({
      message: 'Introducción generada exitosamente',
      introduction
    });

  } catch (error) {
    console.error('Error generando introducción:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Categorizar audio automáticamente
router.post('/categorize', authenticateToken, [
  body('audioId').notEmpty().withMessage('ID del audio es requerido'),
  body('provider').isIn(['openai', 'gemini']).withMessage('Proveedor debe ser openai o gemini')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { audioId, provider } = req.body;

    const audio = await Audio.findOne({
      _id: audioId,
      user: req.user.userId
    });

    if (!audio) {
      return res.status(404).json({ error: 'Audio no encontrado' });
    }

    if (!audio.transcription.text) {
      return res.status(400).json({ error: 'El audio debe estar transcrito primero' });
    }

    const User = require('../models/User');
    const user = await User.findById(req.user.userId);
    
    if (!user.aiProviders[provider].isConnected) {
      return res.status(400).json({ 
        error: `Debes conectar tu cuenta de ${provider} primero` 
      });
    }

    const categorization = await categorizeAudio(
      audio.transcription.text,
      audio.language,
      provider,
      user.aiProviders[provider].apiKey
    );

    // Actualizar categoría y tags
    audio.category = categorization.category;
    audio.tags = categorization.tags;
    audio.aiAnalysis.topics = categorization.topics;
    audio.aiAnalysis.aiProvider = provider;
    await audio.save();

    res.json({
      message: 'Audio categorizado exitosamente',
      categorization
    });

  } catch (error) {
    console.error('Error categorizando audio:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Generar título sugerido
router.post('/suggest-title', authenticateToken, [
  body('audioId').notEmpty().withMessage('ID del audio es requerido'),
  body('provider').isIn(['openai', 'gemini']).withMessage('Proveedor debe ser openai o gemini')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { audioId, provider } = req.body;

    const audio = await Audio.findOne({
      _id: audioId,
      user: req.user.userId
    });

    if (!audio) {
      return res.status(404).json({ error: 'Audio no encontrado' });
    }

    if (!audio.transcription.text) {
      return res.status(400).json({ error: 'El audio debe estar transcrito primero' });
    }

    const User = require('../models/User');
    const user = await User.findById(req.user.userId);
    
    if (!user.aiProviders[provider].isConnected) {
      return res.status(400).json({ 
        error: `Debes conectar tu cuenta de ${provider} primero` 
      });
    }

    // Generar título usando la IA
    const title = await generateTitle(
      audio.transcription.text,
      audio.language,
      provider,
      user.aiProviders[provider].apiKey
    );

    res.json({
      message: 'Título sugerido generado',
      suggestedTitle: title
    });

  } catch (error) {
    console.error('Error generando título:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Generar ensayo completo con proveedor automático
router.post('/generate-essay-auto', authenticateToken, [
  body('audioId').notEmpty().withMessage('ID del audio es requerido'),
  body('style').optional().isIn(['academic', 'casual', 'professional', 'creative']).withMessage('Estilo inválido')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { audioId, style = 'academic' } = req.body;

    // Verificar que el audio existe y pertenece al usuario
    const audio = await Audio.findOne({
      _id: audioId,
      user: req.user.userId
    });

    if (!audio) {
      return res.status(404).json({ error: 'Audio no encontrado' });
    }

    if (!audio.transcription.text) {
      return res.status(400).json({ error: 'El audio debe estar transcrito primero' });
    }

    // Obtener usuario y seleccionar proveedor automáticamente
    const User = require('../models/User');
    const user = await User.findById(req.user.userId);
    
    if (!user) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    // Seleccionar proveedor automáticamente
    const selectedProvider = selectAvailableProvider(user);

    // Generar ensayo completo
    const essayData = await generateEssay(
      audio.transcription.text,
      audio.language,
      selectedProvider.provider,
      selectedProvider.apiKey,
      style
    );

    // Actualizar el audio con el ensayo generado
    audio.aiAnalysis.essay = essayData.essay;
    audio.aiAnalysis.summary = essayData.summary;
    audio.aiAnalysis.introduction = essayData.introduction;
    audio.aiAnalysis.keywords = essayData.keywords;
    audio.aiAnalysis.topics = essayData.topics;
    audio.aiAnalysis.sentiment = essayData.sentiment;
    audio.aiAnalysis.aiProvider = selectedProvider.provider;
    audio.processingSteps.essayGeneration = true;
    audio.processingSteps.aiAnalysis = true;
    audio.status = 'completed';

    await audio.save();

    res.json({
      message: `Ensayo generado exitosamente usando ${selectedProvider.provider}`,
      essay: essayData,
      provider: selectedProvider.provider,
      audio: {
        id: audio._id,
        title: audio.title,
        status: audio.status
      }
    });

  } catch (error) {
    console.error('Error generando ensayo:', error);
    res.status(500).json({ error: error.message || 'Error interno del servidor' });
  }
});

// Obtener estado de procesamiento de IA
router.get('/status/:audioId', authenticateToken, async (req, res) => {
  try {
    const audio = await Audio.findOne({
      _id: req.params.audioId,
      user: req.user.userId
    });

    if (!audio) {
      return res.status(404).json({ error: 'Audio no encontrado' });
    }

    res.json({
      status: audio.status,
      processingSteps: audio.processingSteps,
      progress: audio.progress || (audio.processingSteps.transcription ? 100 : 0),
      lastError: audio.lastError || null,
      aiAnalysis: {
        hasSummary: !!audio.aiAnalysis.summary,
        hasIntroduction: !!audio.aiAnalysis.introduction,
        hasEssay: !!audio.aiAnalysis.essay,
        provider: audio.aiAnalysis.aiProvider
      }
    });

  } catch (error) {
    console.error('Error obteniendo estado:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

module.exports = router;

