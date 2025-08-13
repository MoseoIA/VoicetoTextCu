import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000',
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
})

// Interceptor para agregar token de autenticación
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// Interceptor para manejar respuestas y errores
api.interceptors.response.use(
  (response) => {
    return response
  },
  (error) => {
    if (error.response?.status === 401) {
      // Token expirado o inválido
      localStorage.removeItem('token')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

export default api

// Endpoints de negocio
export const AuthApi = {
  register: (data: { username: string; email: string; password: string; firstName: string; lastName: string; language: 'es' | 'en' }) =>
    api.post('/api/auth/register', data).then(r => r.data),
  login: (data: { email: string; password: string }) =>
    api.post('/api/auth/login', data).then(r => r.data),
  profile: () => api.get('/api/auth/profile').then(r => r.data),
}

export const AudioApi = {
  upload: (payload: { 
    file: File; 
    title: string; 
    language: 'es' | 'en'; 
    category: 'conversation' | 'presentation' | 'interview' | 'lecture' | 'meeting' | 'other'; 
    tags?: string[];
    transcriptionEngine?: 'whisper' | 'vosk';
  }) => {
    const form = new FormData()
    form.append('audio', payload.file)
    form.append('title', payload.title)
    form.append('language', payload.language)
    form.append('category', payload.category)
    if (payload.tags && payload.tags.length) form.append('tags', payload.tags.join(','))
    if (payload.transcriptionEngine) form.append('transcriptionEngine', payload.transcriptionEngine)
    return api.post('/api/audio/upload', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then(r => r.data)
  },
  list: (params?: { page?: number; limit?: number; category?: string; language?: string; status?: string }) =>
    api.get('/api/audio/list', { params }).then(r => r.data),
  get: (id: string) => api.get(`/api/audio/${id}`).then(r => r.data),
  remove: (id: string) => api.delete(`/api/audio/${id}`).then(r => r.data),
  reprocess: (id: string) => api.post(`/api/audio/${id}/reprocess`).then(r => r.data),
  stats: (id: string) => api.get(`/api/audio/${id}/stats`).then(r => r.data),
}

export const LibraryApi = {
  get: (params?: { page?: number; limit?: number; category?: string; language?: string; status?: string; search?: string; sortBy?: string; sortOrder?: 'asc' | 'desc' }) =>
    api.get('/api/library', { params }).then(r => r.data),
  byId: (id: string) => api.get(`/api/library/audio/${id}`).then(r => r.data),
  stats: () => api.get('/api/library/stats').then(r => r.data),
}

export const AIApi = {
  generateSummary: (data: { audioId: string; provider: 'openai' | 'gemini'; length?: 'short' | 'medium' | 'long' }) =>
    api.post('/api/ai/generate-summary', data).then(r => r.data),
  generateIntroduction: (data: { audioId: string; provider: 'openai' | 'gemini'; tone?: 'formal' | 'casual' | 'professional' | 'friendly' }) =>
    api.post('/api/ai/generate-introduction', data).then(r => r.data),
  generateEssay: (data: { audioId: string; provider: 'openai' | 'gemini'; style?: 'academic' | 'casual' | 'professional' | 'creative' }) =>
    api.post('/api/ai/generate-essay', data).then(r => r.data),
  generateEssayAuto: (data: { audioId: string; style?: 'academic' | 'casual' | 'professional' | 'creative' }) =>
    api.post('/api/ai/generate-essay-auto', data).then(r => r.data),
  categorize: (data: { audioId: string; provider: 'openai' | 'gemini' }) =>
    api.post('/api/ai/categorize', data).then(r => r.data),
  suggestTitle: (data: { audioId: string; provider: 'openai' | 'gemini' }) =>
    api.post('/api/ai/suggest-title', data).then(r => r.data),
  status: (audioId: string) => api.get(`/api/ai/status/${audioId}`).then(r => r.data),
}

