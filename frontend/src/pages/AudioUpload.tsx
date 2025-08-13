import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AudioApi } from '@/services/api'
import { toast } from 'react-hot-toast'

const AudioUpload: React.FC = () => {
  const navigate = useNavigate()
  const [file, setFile] = useState<File | null>(null)
  const [title, setTitle] = useState('')
  const [language, setLanguage] = useState<'es' | 'en'>('es')
  const [category, setCategory] = useState<'conversation' | 'presentation' | 'interview' | 'lecture' | 'meeting' | 'other'>('other')
  const [tags, setTags] = useState('')
  const [transcriptionEngine, setTranscriptionEngine] = useState<'whisper' | 'vosk'>('whisper')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!file) return toast.error('Selecciona un archivo de audio')
    try {
      setIsSubmitting(true)
      const res = await AudioApi.upload({ 
        file, 
        title: title || file.name, 
        language, 
        category, 
        tags: tags ? tags.split(',').map(t => t.trim()) : [],
        transcriptionEngine
      })
      toast.success('Archivo subido correctamente')
      if (res?.audio?.id) navigate(`/audio/${res.audio.id}`)
    } catch (err: any) {
      const message = err.response?.data?.error || 'Error subiendo el archivo'
      toast.error(message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="max-w-2xl mx-auto p-6">
      <div className="bg-white rounded-lg shadow-md p-6">
        <h1 className="text-2xl font-semibold mb-6">Subir Audio</h1>
        
        <form onSubmit={onSubmit} className="space-y-6">
          {/* Motor de transcripción */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">
              Motor de Transcripción
            </label>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div 
                className={`p-4 border-2 rounded-lg cursor-pointer transition-colors ${
                  transcriptionEngine === 'whisper' 
                    ? 'border-blue-500 bg-blue-50' 
                    : 'border-gray-200 hover:border-gray-300'
                }`}
                onClick={() => setTranscriptionEngine('whisper')}
              >
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-6 h-6 bg-blue-500 rounded-lg flex items-center justify-center">
                    <span className="text-white font-bold text-xs">W</span>
                  </div>
                  <h3 className="font-semibold">OpenAI Whisper</h3>
                </div>
                <p className="text-sm text-gray-600">
                  Alta calidad, requiere API key
                </p>
              </div>

              <div 
                className={`p-4 border-2 rounded-lg cursor-pointer transition-colors ${
                  transcriptionEngine === 'vosk' 
                    ? 'border-purple-500 bg-purple-50' 
                    : 'border-gray-200 hover:border-gray-300'
                }`}
                onClick={() => setTranscriptionEngine('vosk')}
              >
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-6 h-6 bg-purple-500 rounded-lg flex items-center justify-center">
                    <span className="text-white font-bold text-xs">V</span>
                  </div>
                  <h3 className="font-semibold">Vosk (Local)</h3>
                </div>
                <p className="text-sm text-gray-600">
                  Procesamiento local, sin internet
                </p>
              </div>
            </div>
          </div>

          {/* Archivo de audio */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Archivo de audio
            </label>
            <input 
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" 
              type="file" 
              accept="audio/*" 
              onChange={(e) => setFile(e.target.files?.[0] || null)} 
            />
          </div>

          {/* Título */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Título
            </label>
            <input 
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" 
              placeholder="Título del audio" 
              value={title} 
              onChange={(e) => setTitle(e.target.value)} 
            />
          </div>

          {/* Idioma y categoría */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Idioma
              </label>
              <select 
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" 
                value={language} 
                onChange={(e) => setLanguage(e.target.value as 'es' | 'en')}
              >
                <option value="es">Español</option>
                <option value="en">English</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Categoría
              </label>
              <select 
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" 
                value={category} 
                onChange={(e) => setCategory(e.target.value as any)}
              >
                <option value="conversation">Conversación</option>
                <option value="presentation">Presentación</option>
                <option value="interview">Entrevista</option>
                <option value="lecture">Clase/Charla</option>
                <option value="meeting">Reunión</option>
                <option value="other">Otro</option>
              </select>
            </div>
          </div>

          {/* Tags */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Tags (separados por coma)
            </label>
            <input 
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" 
              placeholder="Proyecto, Reunión, Importante" 
              value={tags} 
              onChange={(e) => setTags(e.target.value)} 
            />
          </div>

          {/* Botones */}
          <div className="flex gap-4">
            <button 
              type="submit"
              disabled={isSubmitting} 
              className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
            >
              {isSubmitting ? 'Subiendo...' : 'Subir Audio'}
            </button>
            <button 
              type="button" 
              onClick={() => { setFile(null); setTitle(''); setTags('') }} 
              className="px-6 py-3 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
            >
              Limpiar
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default AudioUpload


