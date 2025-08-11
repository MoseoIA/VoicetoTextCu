const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs').promises;
const { body, validationResult } = require('express-validator');
const Audio = require('../models/Audio');
const { transcribeAudio } = require('../services/transcription');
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

// Configuración de Multer para subida de archivos
const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../uploads');
    try {
      await fs.mkdir(uploadDir, { recursive: true });
      cb(null, uploadDir);
    } catch (error) {
      cb(error);
    }
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const fileFilter = (req, file, cb) => {
  try {
    const isAudioMime = (file.mimetype || '').toLowerCase().startsWith('audio/');
    const ext = path.extname(file.originalname || '').toLowerCase();
    const allowedExt = ['.wav', '.mp3', '.m4a', '.flac', '.ogg', '.webm', '.aac'];
    if (isAudioMime || allowedExt.includes(ext)) return cb(null, true);
    return cb(new Error(`Tipo de archivo no soportado (${file.mimetype || ext}). Solo audio: wav, mp3, m4a, flac, ogg, webm, aac.`));
  } catch (e) {
    return cb(new Error('Error validando el archivo de audio.'));
  }
};

const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 100 * 1024 * 1024, // 100MB máximo
    files: 1
  }
});

// Subir archivo de audio
router.post('/upload', authenticateToken, upload.single('audio'), [
  body('title').notEmpty().withMessage('Título es requerido'),
  body('language').isIn(['es', 'en']).withMessage('Idioma debe ser es o en'),
  body('category').isIn(['conversation', 'presentation', 'interview', 'lecture', 'meeting', 'other']).withMessage('Categoría inválida')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    if (!req.file) {
      return res.status(400).json({ error: 'Archivo de audio requerido' });
    }

    const { title, language, category, tags } = req.body;

    // Crear nuevo registro de audio
    const audio = new Audio({
      user: req.user.userId,
      title,
      originalFilename: req.file.originalname,
      filePath: req.file.path,
      fileSize: req.file.size,
      format: path.extname(req.file.originalname).substring(1),
      language,
      category,
      tags: tags ? tags.split(',').map(tag => tag.trim()) : [],
      status: 'processing'
    });

    await audio.save();

    // Iniciar transcripción en background
    // Pasar apiKey del usuario si la tiene conectada para Whisper
    let userOpenAIKey = undefined;
    try {
      const User = require('../models/User');
      const user = await User.findById(req.user.userId);
      userOpenAIKey = user?.aiProviders?.openai?.apiKey;
    } catch {}

    transcribeAudio(audio._id, req.file.path, language, { apiKey: userOpenAIKey })
      .catch(async error => {
        console.error('Error en transcripción:', error);
        // Actualizar estado a failed con error
        await Audio.findByIdAndUpdate(audio._id, { status: 'failed', lastError: error.message || 'Transcripción fallida' });
      });

      res.status(201).json({
      message: 'Archivo subido exitosamente',
      audio: {
        id: audio._id,
        title: audio.title,
          status: audio.status,
        uploadedAt: audio.createdAt
        }
    });

  } catch (error) {
    console.error('Error subiendo archivo:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Obtener lista de audios del usuario
router.get('/list', authenticateToken, async (req, res) => {
  try {
    const { page = 1, limit = 10, category, language, status } = req.query;
    
    const filter = { user: req.user.userId };
    if (category) filter.category = category;
    if (language) filter.language = language;
    if (status) filter.status = status;

    const audios = await Audio.find(filter)
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .select('title category language status createdAt duration');

    const total = await Audio.countDocuments(filter);

    res.json({
      audios,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });

  } catch (error) {
    console.error('Error obteniendo lista de audios:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Obtener audio específico
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const audio = await Audio.findOne({
      _id: req.params.id,
      user: req.user.userId
    });

    if (!audio) {
      return res.status(404).json({ error: 'Audio no encontrado' });
    }

    res.json({ audio });
  } catch (error) {
    console.error('Error obteniendo audio:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Actualizar audio
router.put('/:id', authenticateToken, [
  body('title').optional().notEmpty().withMessage('Título no puede estar vacío'),
  body('category').optional().isIn(['conversation', 'presentation', 'interview', 'lecture', 'meeting', 'other']).withMessage('Categoría inválida'),
  body('tags').optional().isArray().withMessage('Tags debe ser un array')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const audio = await Audio.findOneAndUpdate(
      { _id: req.params.id, user: req.user.userId },
      { $set: req.body },
      { new: true, runValidators: true }
    );

    if (!audio) {
      return res.status(404).json({ error: 'Audio no encontrado' });
    }

    res.json({
      message: 'Audio actualizado exitosamente',
      audio
    });

  } catch (error) {
    console.error('Error actualizando audio:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Eliminar audio
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const audio = await Audio.findOne({
      _id: req.params.id,
      user: req.user.userId
    });

    if (!audio) {
      return res.status(404).json({ error: 'Audio no encontrado' });
    }

    // Eliminar archivo físico
    try {
      await fs.unlink(audio.filePath);
    } catch (error) {
      console.warn('No se pudo eliminar archivo físico:', error);
    }

    // Eliminar registro de la base de datos
    await Audio.findByIdAndDelete(req.params.id);

    res.json({ message: 'Audio eliminado exitosamente' });

  } catch (error) {
    console.error('Error eliminando audio:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Obtener estadísticas del audio
router.get('/:id/stats', authenticateToken, async (req, res) => {
  try {
    const audio = await Audio.findOne({
      _id: req.params.id,
      user: req.user.userId
    });

    if (!audio) {
      return res.status(404).json({ error: 'Audio no encontrado' });
    }

    const stats = audio.getStats();
    res.json({ stats });

  } catch (error) {
    console.error('Error obteniendo estadísticas:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Reprocesar transcripción
router.post('/:id/reprocess', authenticateToken, async (req, res) => {
  try {
    const audio = await Audio.findOne({
      _id: req.params.id,
      user: req.user.userId
    });

    if (!audio) {
      return res.status(404).json({ error: 'Audio no encontrado' });
    }

    // Verificar que el archivo existe
    try {
      await fs.access(audio.filePath);
    } catch (error) {
      return res.status(400).json({ error: 'Archivo de audio no encontrado' });
    }

    // Actualizar estado
    audio.status = 'processing';
    audio.processingSteps.transcription = false;
    audio.processingSteps.aiAnalysis = false;
    audio.processingSteps.essayGeneration = false;
    await audio.save();

    // Reiniciar transcripción
    transcribeAudio(audio._id, audio.filePath, audio.language)
      .catch(error => {
        console.error('Error en reprocesamiento:', error);
        Audio.findByIdAndUpdate(audio._id, { status: 'failed' });
      });

    res.json({
      message: 'Reprocesamiento iniciado',
      status: 'processing'
    });

  } catch (error) {
    console.error('Error iniciando reprocesamiento:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

module.exports = router;

