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
  const [isSubmitting, setIsSubmitting] = useState(false)

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!file) return toast.error('Selecciona un archivo de audio')
    try {
      setIsSubmitting(true)
      const res = await AudioApi.upload({ file, title: title || file.name, language, category, tags: tags ? tags.split(',').map(t => t.trim()) : [] })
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
    <form onSubmit={onSubmit} className="space-y-4 max-w-md card">
      <h1 className="text-2xl font-semibold">Subir Audio</h1>
      <label className="form-label">Archivo de audio</label>
      <input className="input-field" type="file" accept="audio/*" onChange={(e) => setFile(e.target.files?.[0] || null)} />
      <label className="form-label">Título</label>
      <input className="input-field" placeholder="Título" value={title} onChange={(e) => setTitle(e.target.value)} />
      <div className="flex gap-2">
        <select className="input-field" value={language} onChange={(e) => setLanguage(e.target.value as 'es' | 'en')}>
          <option value="es">Español</option>
          <option value="en">English</option>
        </select>
        <select className="input-field" value={category} onChange={(e) => setCategory(e.target.value as any)}>
          <option value="conversation">Conversación</option>
          <option value="presentation">Presentación</option>
          <option value="interview">Entrevista</option>
          <option value="lecture">Clase/Charla</option>
          <option value="meeting">Reunión</option>
          <option value="other">Otro</option>
        </select>
      </div>
      <label className="form-label">Tags (coma separada)</label>
      <input className="input-field" placeholder="Proyecto, Reunión" value={tags} onChange={(e) => setTags(e.target.value)} />
      <div className="flex gap-2">
        <button disabled={isSubmitting} className="btn-primary">{isSubmitting ? 'Subiendo...' : 'Subir'}</button>
        <button type="button" onClick={() => { setFile(null); setTitle(''); setTags('') }} className="btn-secondary">Limpiar</button>
      </div>
    </form>
  )
}

export default AudioUpload


