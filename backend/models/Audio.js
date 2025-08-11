const mongoose = require('mongoose');

const audioSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200
  },
  originalFilename: {
    type: String,
    required: true
  },
  filePath: {
    type: String,
    required: true
  },
  fileSize: {
    type: Number,
    required: true
  },
  duration: {
    type: Number, // duración en segundos
    default: 0
  },
  format: {
    type: String,
    required: true,
    enum: ['wav', 'mp3', 'm4a', 'flac', 'ogg']
  },
  language: {
    type: String,
    required: true,
    enum: ['es', 'en']
  },
  category: {
    type: String,
    required: true,
    enum: ['conversation', 'presentation', 'interview', 'lecture', 'meeting', 'other']
  },
  documentType: {
    type: String,
    enum: ['narrative', 'technical', 'interview', 'meeting-notes', 'lecture', 'presentation', 'conversation', 'other'],
    default: 'other'
  },
  transcription: {
    text: {
      type: String,
      default: ''
    },
    confidence: {
      type: Number,
      min: 0,
      max: 1,
      default: 0
    },
    segments: [{
      start: Number,
      end: Number,
      text: String,
      confidence: Number
    }]
  },
  aiAnalysis: {
    summary: {
      type: String,
      trim: true
    },
    introduction: {
      type: String,
      trim: true
    },
    essay: {
      type: String,
      trim: true
    },
    keywords: [String],
    sentiment: {
      type: String,
      enum: ['positive', 'negative', 'neutral', 'mixed']
    },
    topics: [String],
    aiProvider: {
      type: String,
      enum: ['openai', 'gemini']
    }
  },
  tags: [String],
  isPublic: {
    type: Boolean,
    default: false
  },
  status: {
    type: String,
    enum: ['processing', 'completed', 'failed'],
    default: 'processing'
  },
  processingSteps: {
    transcription: { type: Boolean, default: false },
    aiAnalysis: { type: Boolean, default: false },
    essayGeneration: { type: Boolean, default: false }
  },
  progress: {
    type: Number,
    min: 0,
    max: 100,
    default: 0
  },
  lastError: {
    type: String,
    default: null
  },
  metadata: {
    recordingDevice: String,
    sampleRate: Number,
    bitDepth: Number,
    channels: Number
  }
}, {
  timestamps: true
});

// Índices para mejorar performance
audioSchema.index({ user: 1, createdAt: -1 });
audioSchema.index({ category: 1 });
audioSchema.index({ language: 1 });
audioSchema.index({ status: 1 });
audioSchema.index({ title: 'text', 'transcription.text': 'text' });

// Método para obtener estadísticas del audio
audioSchema.methods.getStats = function() {
  return {
    wordCount: this.transcription.text.split(/\s+/).length,
    duration: this.duration,
    fileSize: this.fileSize,
    confidence: this.transcription.confidence
  };
};

// Método para verificar si el análisis de IA está completo
audioSchema.methods.isAIAnalysisComplete = function() {
  return this.aiAnalysis.summary && 
         this.aiAnalysis.introduction && 
         this.aiAnalysis.essay;
};

module.exports = mongoose.model('Audio', audioSchema);

