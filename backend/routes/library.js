const express = require('express');
const { body, validationResult } = require('express-validator');
const Audio = require('../models/Audio');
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

// Obtener biblioteca completa del usuario
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 20, 
      category, 
      language, 
      status, 
      search,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    const filter = { user: req.user.userId };
    
    // Filtros
    if (category) filter.category = category;
    if (language) filter.language = language;
    if (status) filter.status = status;
    
    // Búsqueda por texto
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { 'transcription.text': { $regex: search, $options: 'i' } },
        { tags: { $in: [new RegExp(search, 'i')] } }
      ];
    }

    // Ordenamiento
    const sort = {};
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

    const audios = await Audio.find(filter)
      .sort(sort)
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .select('title category language status createdAt duration aiAnalysis tags');

    const total = await Audio.countDocuments(filter);

    // Estadísticas de la biblioteca
    const stats = await Audio.aggregate([
      { $match: { user: req.user.userId } },
      {
        $group: {
          _id: null,
          totalAudios: { $sum: 1 },
          totalDuration: { $sum: '$duration' },
          totalWords: { $sum: { $strLenCP: '$transcription.text' } },
          byCategory: { $push: '$category' },
          byLanguage: { $push: '$language' },
          byStatus: { $push: '$status' }
        }
      }
    ]);

    // Procesar estadísticas
    const libraryStats = stats[0] ? {
      totalAudios: stats[0].totalAudios,
      totalDuration: stats[0].totalDuration || 0,
      totalWords: stats[0].totalWords || 0,
      categories: stats[0].byCategory.reduce((acc, cat) => {
        acc[cat] = (acc[cat] || 0) + 1;
        return acc;
      }, {}),
      languages: stats[0].byLanguage.reduce((acc, lang) => {
        acc[lang] = (acc[lang] || 0) + 1;
        return acc;
      }, {}),
      statuses: stats[0].byStatus.reduce((acc, status) => {
        acc[status] = (acc[status] || 0) + 1;
        return acc;
      }, {})
    } : {
      totalAudios: 0,
      totalDuration: 0,
      totalWords: 0,
      categories: {},
      languages: {},
      statuses: {}
    };

    res.json({
      audios,
      pagination: {
        totalPages: Math.ceil(total / limit),
        currentPage: parseInt(page),
        total,
        hasNext: page * limit < total,
        hasPrev: page > 1
      },
      stats: libraryStats
    });

  } catch (error) {
    console.error('Error obteniendo biblioteca:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Obtener audio con análisis completo
router.get('/audio/:id', authenticateToken, async (req, res) => {
  try {
    const audio = await Audio.findOne({
      _id: req.params.id,
      user: req.user.userId
    }).populate('user', 'username firstName lastName');

    if (!audio) {
      return res.status(404).json({ error: 'Audio no encontrado' });
    }

    res.json({ audio });
  } catch (error) {
    console.error('Error obteniendo audio:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Obtener ensayos del usuario
router.get('/essays', authenticateToken, async (req, res) => {
  try {
    const { page = 1, limit = 10, category, language } = req.query;

    const filter = { 
      user: req.user.userId,
      'aiAnalysis.essay': { $exists: true, $ne: '' }
    };

    if (category) filter.category = category;
    if (language) filter.language = language;

    const essays = await Audio.find(filter)
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .select('title category language createdAt aiAnalysis.essay aiAnalysis.summary aiAnalysis.introduction tags');

    const total = await Audio.countDocuments(filter);

    res.json({
      essays,
      pagination: {
        totalPages: Math.ceil(total / limit),
        currentPage: parseInt(page),
        total
      }
    });

  } catch (error) {
    console.error('Error obteniendo ensayos:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Obtener resúmenes del usuario
router.get('/summaries', authenticateToken, async (req, res) => {
  try {
    const { page = 1, limit = 10, category, language } = req.query;

    const filter = { 
      user: req.user.userId,
      'aiAnalysis.summary': { $exists: true, $ne: '' }
    };

    if (category) filter.category = category;
    if (language) filter.language = language;

    const summaries = await Audio.find(filter)
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .select('title category language createdAt aiAnalysis.summary aiAnalysis.keywords tags');

    const total = await Audio.countDocuments(filter);

    res.json({
      summaries,
      pagination: {
        totalPages: Math.ceil(total / limit),
        currentPage: parseInt(page),
        total
      }
    });

  } catch (error) {
    console.error('Error obteniendo resúmenes:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Buscar en la biblioteca
router.get('/search', authenticateToken, async (req, res) => {
  try {
    const { q, category, language, dateFrom, dateTo, page = 1, limit = 20 } = req.query;

    if (!q) {
      return res.status(400).json({ error: 'Término de búsqueda requerido' });
    }

    const filter = { user: req.user.userId };

    // Búsqueda por texto
    filter.$or = [
      { title: { $regex: q, $options: 'i' } },
      { 'transcription.text': { $regex: q, $options: 'i' } },
      { 'aiAnalysis.essay': { $regex: q, $options: 'i' } },
      { 'aiAnalysis.summary': { $regex: q, $options: 'i' } },
      { tags: { $in: [new RegExp(q, 'i')] } }
    ];

    // Filtros adicionales
    if (category) filter.category = category;
    if (language) filter.language = language;
    
    if (dateFrom || dateTo) {
      filter.createdAt = {};
      if (dateFrom) filter.createdAt.$gte = new Date(dateFrom);
      if (dateTo) filter.createdAt.$lte = new Date(dateTo);
    }

    const results = await Audio.find(filter)
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .select('title category language status createdAt duration aiAnalysis tags');

    const total = await Audio.countDocuments(filter);

    res.json({
      results,
      query: q,
      pagination: {
        totalPages: Math.ceil(total / limit),
        currentPage: parseInt(page),
        total
      }
    });

  } catch (error) {
    console.error('Error en búsqueda:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Obtener tags más usados
router.get('/tags', authenticateToken, async (req, res) => {
  try {
    const tags = await Audio.aggregate([
      { $match: { user: req.user.userId } },
      { $unwind: '$tags' },
      {
        $group: {
          _id: '$tags',
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } },
      { $limit: 50 }
    ]);

    res.json({ tags });
  } catch (error) {
    console.error('Error obteniendo tags:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Exportar biblioteca
router.get('/export', authenticateToken, async (req, res) => {
  try {
    const { format = 'json', category, language, dateFrom, dateTo } = req.query;

    const filter = { user: req.user.userId };
    
    if (category) filter.category = category;
    if (language) filter.language = language;
    
    if (dateFrom || dateTo) {
      filter.createdAt = {};
      if (dateFrom) filter.createdAt.$gte = new Date(dateFrom);
      if (dateTo) filter.createdAt.$lte = new Date(dateTo);
    }

    const audios = await Audio.find(filter)
      .sort({ createdAt: -1 })
      .select('-__v');

    if (format === 'csv') {
      // Implementar exportación a CSV
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="biblioteca.csv"');
      
      // Crear CSV básico
      const csvHeader = 'Título,Categoría,Idioma,Estado,Fecha,Resumen,Ensayo\n';
      const csvData = audios.map(audio => {
        const summary = audio.aiAnalysis.summary ? `"${audio.aiAnalysis.summary.replace(/"/g, '""')}"` : '';
        const essay = audio.aiAnalysis.essay ? `"${audio.aiAnalysis.essay.replace(/"/g, '""')}"` : '';
        return `"${audio.title}","${audio.category}","${audio.language}","${audio.status}","${audio.createdAt.toISOString()}",${summary},${essay}`;
      }).join('\n');
      
      res.send(csvHeader + csvData);
    } else {
      res.json({
        exportDate: new Date().toISOString(),
        totalAudios: audios.length,
        audios
      });
    }

  } catch (error) {
    console.error('Error exportando biblioteca:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Obtener estadísticas de la biblioteca
router.get('/stats', authenticateToken, async (req, res) => {
  try {
    const stats = await Audio.aggregate([
      { $match: { user: req.user.userId } },
      {
        $group: {
          _id: null,
          totalAudios: { $sum: 1 },
          totalDuration: { $sum: '$duration' },
          totalWords: { $sum: { $strLenCP: '$transcription.text' } },
          avgDuration: { $avg: '$duration' },
          avgWords: { $avg: { $strLenCP: '$transcription.text' } },
          byCategory: { $push: '$category' },
          byLanguage: { $push: '$language' },
          byStatus: { $push: '$status' },
          byMonth: {
            $push: {
              month: { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
              count: 1
            }
          }
        }
      }
    ]);

    if (stats.length === 0) {
      return res.json({
        totalAudios: 0,
        totalDuration: 0,
        totalWords: 0,
        avgDuration: 0,
        avgWords: 0,
        categories: {},
        languages: {},
        statuses: {},
        monthlyTrend: {}
      });
    }

    const data = stats[0];
    
    // Procesar estadísticas por categoría
    const categories = data.byCategory.reduce((acc, cat) => {
      acc[cat] = (acc[cat] || 0) + 1;
      return acc;
    }, {});

    // Procesar estadísticas por idioma
    const languages = data.byLanguage.reduce((acc, lang) => {
      acc[lang] = (acc[lang] || 0) + 1;
      return acc;
    }, {});

    // Procesar estadísticas por estado
    const statuses = data.byStatus.reduce((acc, status) => {
      acc[status] = (acc[status] || 0) + 1;
      return acc;
    }, {});

    // Procesar tendencia mensual
    const monthlyTrend = data.byMonth.reduce((acc, item) => {
      acc[item.month] = (acc[item.month] || 0) + item.count;
      return acc;
    }, {});

    res.json({
      totalAudios: data.totalAudios,
      totalDuration: data.totalDuration || 0,
      totalWords: data.totalWords || 0,
      avgDuration: data.avgDuration || 0,
      avgWords: data.avgWords || 0,
      categories,
      languages,
      statuses,
      monthlyTrend
    });

  } catch (error) {
    console.error('Error obteniendo estadísticas:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

module.exports = router;


