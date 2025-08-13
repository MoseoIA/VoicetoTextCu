// Tipos para la aplicación

export interface User {
  _id: string
  username: string
  email: string
  firstName: string
  lastName: string
  language: 'es' | 'en'
  aiProviders: {
    openai: {
      isConnected: boolean
    }
    gemini: {
      isConnected: boolean
    }
  }
  preferences: {
    theme: 'light' | 'dark'
    notifications: boolean
  }
  createdAt: string
  updatedAt: string
}

export interface Audio {
  _id: string
  user: string
  title: string
  originalFilename: string
  filePath: string
  fileSize: number
  format: string
  language: 'es' | 'en'
  category: 'conversation' | 'presentation' | 'interview' | 'lecture' | 'meeting' | 'other'
  tags: string[]
  status: 'processing' | 'completed' | 'failed'
  duration?: number
  transcription?: {
    text: string
    confidence: number
    segments: any[]
  }
  aiAnalysis?: {
    summary?: string
    introduction?: string
    essay?: string
    keywords?: string[]
    topics?: string[]
    sentiment?: string
    aiProvider?: string
  }
  processingSteps: {
    transcription: boolean
    aiAnalysis: boolean
    essayGeneration: boolean
  }
  progress?: number
  lastError?: string
  createdAt: string
  updatedAt: string
}

// Declaraciones para SpeechRecognition API
declare global {
  interface Window {
    SpeechRecognition: typeof SpeechRecognition
    webkitSpeechRecognition: typeof SpeechRecognition
  }
}

interface SpeechRecognition extends EventTarget {
  continuous: boolean
  interimResults: boolean
  lang: string
  start(): void
  stop(): void
  abort(): void
  onresult: ((this: SpeechRecognition, ev: SpeechRecognitionEvent) => any) | null
  onerror: ((this: SpeechRecognition, ev: SpeechRecognitionErrorEvent) => any) | null
  onend: ((this: SpeechRecognition, ev: Event) => any) | null
}

interface SpeechRecognitionEvent extends Event {
  resultIndex: number
  results: SpeechRecognitionResultList
}

interface SpeechRecognitionResultList {
  length: number
  item(index: number): SpeechRecognitionResult
  [index: number]: SpeechRecognitionResult
}

interface SpeechRecognitionResult {
  isFinal: boolean
  length: number
  item(index: number): SpeechRecognitionAlternative
  [index: number]: SpeechRecognitionAlternative
}

interface SpeechRecognitionAlternative {
  transcript: string
  confidence: number
}

interface SpeechRecognitionErrorEvent extends Event {
  error: string
  message: string
}

declare var SpeechRecognition: {
  prototype: SpeechRecognition
  new(): SpeechRecognition
}


