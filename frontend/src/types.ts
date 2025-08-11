export type LanguageCode = 'es' | 'en'

export type AudioCategory = 'conversation' | 'presentation' | 'interview' | 'lecture' | 'meeting' | 'other'

export interface TranscriptionSegment {
  start: number
  end: number
  text: string
  confidence: number
}

export interface AudioAIAnalysis {
  summary?: string
  introduction?: string
  essay?: string
  keywords?: string[]
  sentiment?: 'positive' | 'negative' | 'neutral' | 'mixed'
  topics?: string[]
  aiProvider?: 'openai' | 'gemini'
}

export interface AudioItem {
  _id: string
  title: string
  originalFilename?: string
  filePath?: string
  fileSize?: number
  format?: 'wav' | 'mp3' | 'm4a' | 'flac' | 'ogg'
  language: LanguageCode
  category: AudioCategory
  transcription?: {
    text?: string
    confidence?: number
    segments?: TranscriptionSegment[]
  }
  aiAnalysis?: AudioAIAnalysis
  tags?: string[]
  isPublic?: boolean
  status: 'processing' | 'completed' | 'failed'
  duration?: number
  createdAt?: string
  updatedAt?: string
}

export interface PaginatedAudios {
  audios: Pick<AudioItem, '_id' | 'title' | 'category' | 'language' | 'status' | 'createdAt' | 'duration'>[]
  totalPages: number
  currentPage: number
  total: number
}


