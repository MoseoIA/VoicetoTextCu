const express = require('express');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const router = express.Router();

// Middleware para validar JWT
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Token de acceso requerido' });
  }

  jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key', (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Token inválido o expirado' });
    }
    req.user = user;
    next();
  });
};

// Registro de usuario
router.post('/register', [
  body('username').isLength({ min: 3, max: 30 }).withMessage('Username debe tener entre 3 y 30 caracteres'),
  body('email').isEmail().withMessage('Email inválido'),
  body('password').isLength({ min: 6 }).withMessage('Password debe tener al menos 6 caracteres'),
  body('firstName').notEmpty().withMessage('Nombre es requerido'),
  body('lastName').notEmpty().withMessage('Apellido es requerido'),
  body('language').isIn(['es', 'en']).withMessage('Idioma debe ser es o en')
], async (req, res) => {
  try {
    // Validar datos de entrada
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { username, email, password, firstName, lastName, language } = req.body;

    // Verificar si el usuario ya existe
    const existingUser = await User.findOne({ 
      $or: [{ email }, { username }] 
    });

    if (existingUser) {
      return res.status(400).json({ 
        error: 'Usuario o email ya existe' 
      });
    }

    // Crear nuevo usuario
    const user = new User({
      username,
      email,
      password,
      firstName,
      lastName,
      language
    });

    await user.save();

    // Generar token JWT
    const token = jwt.sign(
      { userId: user._id, email: user.email },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: '7d' }
    );

    res.status(201).json({
      message: 'Usuario creado exitosamente',
      user: user.toPublicJSON(),
      token
    });

  } catch (error) {
    console.error('Error en registro:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Login de usuario
router.post('/login', [
  body('email').isEmail().withMessage('Email inválido'),
  body('password').notEmpty().withMessage('Password es requerido')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, password } = req.body;

    // Buscar usuario por email
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }

    // Verificar password
    const isValidPassword = await user.comparePassword(password);
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }

    // Verificar si el usuario está activo
    if (!user.isActive) {
      return res.status(401).json({ error: 'Cuenta deshabilitada' });
    }

    // Actualizar último login
    user.lastLogin = new Date();
    await user.save();

    // Generar token JWT
    const token = jwt.sign(
      { userId: user._id, email: user.email },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: '7d' }
    );

    res.json({
      message: 'Login exitoso',
      user: user.toPublicJSON(),
      token
    });

  } catch (error) {
    console.error('Error en login:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Obtener perfil del usuario
router.get('/profile', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    res.json({ user: user.toPublicJSON() });
  } catch (error) {
    console.error('Error obteniendo perfil:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Actualizar perfil del usuario
router.put('/profile', authenticateToken, [
  body('firstName').optional().notEmpty().withMessage('Nombre no puede estar vacío'),
  body('lastName').optional().notEmpty().withMessage('Apellido no puede estar vacío'),
  body('language').optional().isIn(['es', 'en']).withMessage('Idioma debe ser es o en')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const updates = req.body;
    const user = await User.findById(req.user.userId);

    if (!user) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    // Actualizar campos permitidos
    Object.keys(updates).forEach(key => {
      if (['firstName', 'lastName', 'language', 'preferences'].includes(key)) {
        user[key] = updates[key];
      }
    });

    await user.save();

    res.json({
      message: 'Perfil actualizado exitosamente',
      user: user.toPublicJSON()
    });

  } catch (error) {
    console.error('Error actualizando perfil:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Conectar proveedor de IA
router.post('/connect-ai', authenticateToken, [
  body('provider').isIn(['openai', 'gemini']).withMessage('Proveedor debe ser openai o gemini'),
  body('apiKey').notEmpty().withMessage('API Key es requerida')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { provider, apiKey } = req.body;
    const user = await User.findById(req.user.userId);

    if (!user) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    // Actualizar proveedor de IA
    user.aiProviders[provider] = {
      apiKey,
      isConnected: true
    };

    await user.save();

    res.json({
      message: `${provider} conectado exitosamente`,
      user: user.toPublicJSON()
    });

  } catch (error) {
    console.error('Error conectando IA:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Desconectar proveedor de IA
router.post('/disconnect-ai', authenticateToken, [
  body('provider').isIn(['openai', 'gemini']).withMessage('Proveedor debe ser openai o gemini')
], async (req, res) => {
  try {
    const { provider } = req.body;
    const user = await User.findById(req.user.userId);

    if (!user) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    // Desconectar proveedor de IA
    user.aiProviders[provider] = {
      apiKey: undefined,
      isConnected: false
    };

    await user.save();

    res.json({
      message: `${provider} desconectado exitosamente`,
      user: user.toPublicJSON()
    });

  } catch (error) {
    console.error('Error desconectando IA:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

module.exports = router;

