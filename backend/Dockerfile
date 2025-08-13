FROM node:18-alpine

WORKDIR /app

# Instalar dependencias del sistema
RUN apk add --no-cache ffmpeg python3 make g++

# Copiar package.json y package-lock.json
COPY package*.json ./

# Instalar dependencias
RUN npm ci --only=production

# Copiar código fuente
COPY . .

# Crear directorio para modelos Vosk
RUN mkdir -p models/vosk

# Descargar modelos Vosk (opcional, se puede hacer en runtime)
RUN npm run download-models || echo "Los modelos se descargarán en runtime"

# Exponer puerto
EXPOSE 5000

# Comando de inicio
CMD ["npm", "start"]

