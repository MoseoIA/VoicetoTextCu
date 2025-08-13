# 🎤 VoiceToText AI - Aplicación Fullstack

Una aplicación completa para convertir voz a texto usando inteligencia artificial, con soporte para español e inglés, grabación en tiempo real y análisis con Gemini y ChatGPT.

## ✨ Características Principales

- 🎙️ **Grabación en tiempo real** con Socket.IO
- 📁 **Carga de archivos de audio** (WAV, MP3, M4A, FLAC, OGG)
- 🤖 **Integración con IA** (OpenAI GPT y Google Gemini)
- 📝 **Generación automática** de ensayos, resúmenes e introducciones
- 🏷️ **Categorización automática** y sugerencia de títulos
- 📚 **Biblioteca organizada** de audios y análisis
- 🌐 **Soporte multiidioma** (Español e Inglés)
- 🔐 **Autenticación segura** con JWT
- 🗄️ **Base de datos MongoDB** para almacenamiento persistente
- 🐳 **Containerización completa** con Docker
- 📱 **Interfaz moderna y responsiva** con React + Tailwind CSS

## 🏗️ Arquitectura del Proyecto

```
VoicetoTextCu/
├── backend/                 # Servidor Node.js + Express
│   ├── models/             # Modelos de MongoDB
│   ├── routes/             # Rutas de la API
│   ├── services/           # Lógica de negocio
│   ├── server.js           # Punto de entrada del servidor
│   └── Dockerfile          # Imagen Docker del backend
├── frontend/               # Aplicación React + TypeScript
│   ├── src/                # Código fuente
│   ├── public/             # Archivos estáticos
│   └── Dockerfile          # Imagen Docker del frontend
├── mongo-init/             # Scripts de inicialización de MongoDB
├── docker-compose.yml      # Orquestación de servicios
└── package.json            # Configuración del proyecto
```

## 🚀 Configuración en Windows 11

### 1. Instalar Software Requerido

#### Docker Desktop
1. Descarga Docker Desktop desde [docker.com](https://www.docker.com/products/docker-desktop/)
2. Ejecuta el instalador como administrador
3. Reinicia tu computadora
4. Verifica la instalación abriendo PowerShell y ejecutando:
   ```powershell
   docker --version
   docker-compose --version
   ```

#### Node.js
1. Descarga Node.js LTS desde [nodejs.org](https://nodejs.org/)
2. Ejecuta el instalador
3. Verifica la instalación:
   ```powershell
   node --version
   npm --version
   ```

#### Git
1. Descarga Git desde [git-scm.com](https://git-scm.com/)
2. Ejecuta el instalador con opciones por defecto
3. Verifica la instalación:
   ```powershell
   git --version
   ```

### 2. Configurar Variables de Entorno

Crea el archivo `backend/.env` con el siguiente contenido:

```env
# Configuración del servidor
NODE_ENV=development
PORT=5000
FRONTEND_URL=http://localhost:3000

# Base de datos MongoDB
MONGODB_URI=mongodb://admin:password123@localhost:27017/voicetotext?authSource=admin

# JWT Secret (¡CÁMBIALO EN PRODUCCIÓN!)
JWT_SECRET=tu_jwt_secret_super_seguro_aqui_cambialo_en_produccion

# OpenAI API (para Whisper y ChatGPT)
OPENAI_API_KEY=tu_openai_api_key_aqui

# Google Gemini API
GOOGLE_GEMINI_API_KEY=tu_gemini_api_key_aqui

# Configuración de archivos
MAX_FILE_SIZE=25000000
UPLOAD_PATH=./uploads
ALLOWED_AUDIO_FORMATS=wav,mp3,m4a,flac,ogg

# Configuración de rate limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# Configuración de seguridad
CORS_ORIGIN=http://localhost:3000
HELMET_CONTENT_SECURITY_POLICY=false

# Configuración de logging
LOG_LEVEL=info
```

### 3. Obtener API Keys

#### OpenAI API Key
1. Ve a [platform.openai.com](https://platform.openai.com/)
2. Crea una cuenta o inicia sesión
3. Ve a "API Keys" en el menú lateral
4. Crea una nueva API key
5. Copia la key y pégala en `OPENAI_API_KEY`

#### Google Gemini API Key
1. Ve a [makersuite.google.com](https://makersuite.google.com/)
2. Inicia sesión con tu cuenta de Google
3. Haz clic en "Get API key"
4. Crea una nueva API key
5. Copia la key y pégala en `GOOGLE_GEMINI_API_KEY`

### 4. Ejecutar la Aplicación

#### Opción 1: Con Docker (Recomendado)
```powershell
# Construir las imágenes
docker-compose build

# Iniciar todos los servicios
docker-compose up -d

# Ver logs en tiempo real
docker-compose logs -f

# Detener servicios
docker-compose down
```

#### Opción 2: Desarrollo Local
```powershell
# Instalar dependencias del proyecto raíz
npm install

# Instalar dependencias del backend
cd backend
npm install

# Instalar dependencias del frontend
cd ../frontend
npm install

# Volver al directorio raíz
cd ..

# Ejecutar en modo desarrollo
npm run dev
```

### 5. Acceder a la Aplicación

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:5000
- **MongoDB**: mongodb://localhost:27017
- **Mongo Express**: http://localhost:8081 (admin/password123)

## 📱 Uso de la Aplicación

### 1. Registro e Inicio de Sesión
- Crea una cuenta nueva o inicia sesión
- Completa tu perfil con nombre y preferencias de idioma

### 2. Conectar Proveedores de IA
- Ve a tu perfil
- Conecta tu API key de OpenAI y/o Gemini
- Verifica la conexión

### 3. Subir Audio
- **Grabación en tiempo real**: Usa el botón de grabación
- **Carga de archivo**: Arrastra y suelta archivos de audio
- Selecciona el idioma y categoría
- El sistema transcribirá automáticamente

### 4. Generar Contenido con IA
- Una vez transcrito, genera:
  - 📝 **Ensayo completo**
  - 📋 **Resumen**
  - 🎯 **Introducción**
  - 🏷️ **Título sugerido**
  - 📊 **Categorización automática**

### 5. Biblioteca y Organización
- Visualiza todos tus audios organizados
- Busca por texto, categoría o fecha
- Exporta tu biblioteca
- Gestiona tags y metadatos

## 🔧 Desarrollo

### Estructura del Backend
- **Models**: Esquemas de MongoDB (User, Audio)
- **Routes**: Endpoints de la API REST
- **Services**: Lógica de negocio (AI, transcripción)
- **Middleware**: Autenticación, validación, rate limiting

### Estructura del Frontend
- **Components**: Componentes reutilizables
- **Pages**: Páginas principales de la aplicación
- **Contexts**: Estado global (Auth, Audio)
- **Services**: Comunicación con la API
- **Hooks**: Lógica personalizada de React

### Tecnologías Utilizadas
- **Backend**: Node.js, Express, MongoDB, Socket.IO
- **Frontend**: React 18, TypeScript, Tailwind CSS, Vite
- **IA**: OpenAI API, Google Gemini API
- **Audio**: FFmpeg, Web Audio API
- **Contenedores**: Docker, Docker Compose

## 🐛 Solución de Problemas

### Docker no inicia
```powershell
# Reiniciar servicio de Docker
net stop com.docker.service
net start com.docker.service

# Verificar WSL2
wsl --status
```

### Puerto ya en uso
```powershell
# Ver qué proceso usa el puerto
netstat -ano | findstr :5000

# Terminar proceso
taskkill /PID <PID> /F
```

### MongoDB no conecta
```powershell
# Verificar estado del contenedor
docker ps

# Ver logs de MongoDB
docker-compose logs mongodb

# Reiniciar solo MongoDB
docker-compose restart mongodb
```

### Error de permisos
```powershell
# Ejecutar PowerShell como administrador
# O cambiar permisos de la carpeta del proyecto
```

## 📚 Recursos Adicionales

- [Documentación de OpenAI API](https://platform.openai.com/docs)
- [Documentación de Google Gemini](https://ai.google.dev/docs)
- [Documentación de MongoDB](https://docs.mongodb.com/)
- [Documentación de Docker](https://docs.docker.com/)
- [Documentación de React](https://react.dev/)

## 🤝 Contribuir

1. Fork el proyecto
2. Crea una rama para tu feature (`git checkout -b feature/AmazingFeature`)
3. Commit tus cambios (`git commit -m 'Add some AmazingFeature'`)
4. Push a la rama (`git push origin feature/AmazingFeature`)
5. Abre un Pull Request

## 📄 Licencia

Este proyecto está bajo la Licencia MIT - ver el archivo [LICENSE](LICENSE) para detalles.

## 📞 Soporte

Si tienes problemas o preguntas:
- Abre un issue en GitHub
- Revisa la documentación
- Consulta los logs de Docker

---

**¡Disfruta convirtiendo tu voz en texto con la ayuda de la IA! 🎉**


