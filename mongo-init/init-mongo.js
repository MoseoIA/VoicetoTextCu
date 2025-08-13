// Script de inicialización de MongoDB
// Este script se ejecuta automáticamente cuando se inicia el contenedor de MongoDB

// Crear la base de datos
db = db.getSiblingDB('voicetotext');

// Crear usuario para la aplicación
db.createUser({
  user: 'appuser',
  pwd: 'apppassword123',
  roles: [
    {
      role: 'readWrite',
      db: 'voicetotext'
    }
  ]
});

// Crear colecciones iniciales
db.createCollection('users');
db.createCollection('audios');

// Crear índices para mejorar performance
db.users.createIndex({ "email": 1 }, { unique: true });
db.users.createIndex({ "username": 1 }, { unique: true });
db.users.createIndex({ "createdAt": -1 });

db.audios.createIndex({ "user": 1, "createdAt": -1 });
db.audios.createIndex({ "category": 1 });
db.audios.createIndex({ "language": 1 });
db.audios.createIndex({ "status": 1 });
db.audios.createIndex({ "title": "text", "transcription.text": "text" });

print('✅ Base de datos voicetotext inicializada correctamente');
print('✅ Usuario appuser creado con permisos de lectura/escritura');
print('✅ Colecciones users y audios creadas');
print('✅ Índices creados para optimizar consultas');


