import React, { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { AIApi, AudioApi } from '@/services/api'
import { useAuth } from '@/contexts/AuthContext'
import { toast } from 'react-hot-toast'

const AudioDetail: React.FC = () => {
  const { id } = useParams()
  const { user } = useAuth()
  const [audio, setAudio] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [polling, setPolling] = useState(false)
  const [progressLabel, setProgressLabel] = useState<string>('')
  const [progress, setProgress] = useState<number>(0)

  const load = async () => {
    if (!id) return
    setLoading(true)
    try {
      const data = await AudioApi.get(id)
      setAudio(data.audio)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [id])

  // Polling para estado de procesamiento/IA
  useEffect(() => {
    if (!id) return
    let timer: number | undefined
    const tick = async () => {
      try {
        const status = await AIApi.status(id)
        const steps = status.processingSteps || {}
        if (typeof status.progress === 'number') setProgress(status.progress)
        if (status.status === 'processing' || !steps.transcription) {
          setProgressLabel('Transcribiendo...')
        } else if (!steps.aiAnalysis) {
          setProgressLabel('Analizando con IA...')
        } else {
          setProgressLabel('Completado')
        }
        await load()
        if (status.status === 'completed' && steps.transcription) {
          setPolling(false)
          return
        }
      } catch (_) {}
      timer = window.setTimeout(tick, 3000)
    }
    setPolling(true)
    timer = window.setTimeout(tick, 1000)
    return () => { if (timer) window.clearTimeout(timer) }
  }, [id])

  // Verificar si el usuario tiene proveedores de IA conectados
  const hasConnectedProviders = () => {
    return user?.aiProviders?.openai?.isConnected || user?.aiProviders?.gemini?.isConnected
  }

  // Verificar si el audio está listo para análisis de IA
  const isAudioReadyForAI = () => {
    return audio?.transcription?.text && audio?.status === 'completed'
  }

  // Obtener el proveedor disponible
  const getAvailableProvider = () => {
    if (user?.aiProviders?.openai?.isConnected) return 'openai'
    if (user?.aiProviders?.gemini?.isConnected) return 'gemini'
    return null
  }

  const run = async (action: 'summary' | 'introduction' | 'essay' | 'categorize' | 'title') => {
    if (!id) return

    // Verificar que el audio esté listo
    if (!isAudioReadyForAI()) {
      toast.error('El audio debe estar completamente transcrito antes de usar IA')
      return
    }

    // Verificar que hay proveedores conectados
    if (!hasConnectedProviders()) {
      toast.error('Debes conectar al menos un proveedor de IA en tu perfil')
      return
    }

    try {
      setBusy(true)
      
      // Usar la función automática para ensayo
      if (action === 'essay') {
        await AIApi.generateEssayAuto({ audioId: id, style: 'academic' })
        toast.success('Ensayo generado exitosamente')
      } else {
        // Para otras acciones, usar el proveedor disponible
        const provider = getAvailableProvider()
        if (!provider) {
          toast.error('No hay proveedores de IA disponibles')
          return
        }

        if (action === 'summary') await AIApi.generateSummary({ audioId: id, provider, length: 'medium' })
        if (action === 'introduction') await AIApi.generateIntroduction({ audioId: id, provider, tone: 'formal' })
        if (action === 'categorize') await AIApi.categorize({ audioId: id, provider })
        if (action === 'title') await AIApi.suggestTitle({ audioId: id, provider })
        toast.success('Acción de IA completada')
      }
      
      await load()
    } catch (err: any) {
      const message = err.response?.data?.error || 'Error ejecutando IA'
      toast.error(message)
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <p>Cargando...</p>
  if (!audio) return <p>No encontrado</p>

  const availableProvider = getAvailableProvider()
  const isReady = isAudioReadyForAI()
  const hasProviders = hasConnectedProviders()

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">{audio.title}</h1>
        <div className="flex items-center gap-2">
          {availableProvider && (
            <span className="badge badge-success">
              IA: {availableProvider === 'openai' ? 'OpenAI' : 'Gemini'}
            </span>
          )}
          {!hasProviders && (
            <span className="badge badge-error">
              Sin IA conectada
            </span>
          )}
        </div>
      </div>
      
      {!!audio.aiAnalysis?.keywords?.length && (
        <div className="flex flex-wrap gap-2">
          {audio.aiAnalysis.keywords.map((k: string, i: number) => (
            <span key={i} className="badge badge-secondary">{k}</span>
          ))}
        </div>
      )}
      
      <div className="text-sm text-gray-600">
        Estado: {audio.status} · Idioma: {audio.language} · Categoría: {audio.category}
      </div>
      
      {audio.lastError && (
        <div className="text-sm text-red-600">Error: {audio.lastError}</div>
      )}
      
      {polling && (
        <div className="text-sm text-blue-600 flex items-center gap-2">
          <span>{progressLabel}</span>
          <div className="w-40 h-2 bg-gray-200 rounded">
            <div className="h-2 bg-blue-600 rounded" style={{ width: `${Math.min(100, Math.max(0, progress))}%` }} />
          </div>
          <span>{Math.round(progress)}%</span>
        </div>
      )}

      {/* Advertencia si no hay IA conectada */}
      {!hasProviders && (
        <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
          <h3 className="font-semibold text-yellow-800 mb-2">⚠️ IA no configurada</h3>
          <p className="text-sm text-yellow-700 mb-3">
            Para usar las funciones de IA, necesitas conectar al menos un proveedor en tu perfil.
          </p>
          <a href="/profile" className="btn-accent text-sm">
            Configurar IA
          </a>
        </div>
      )}

      {/* Advertencia si el audio no está listo */}
      {!isReady && audio.status !== 'processing' && (
        <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <h3 className="font-semibold text-blue-800 mb-2">📝 Transcripción requerida</h3>
          <p className="text-sm text-blue-700">
            El audio debe estar completamente transcrito antes de usar las funciones de IA.
          </p>
        </div>
      )}
      
      <div>
        <h2 className="font-semibold">Transcripción</h2>
        <pre className="whitespace-pre-wrap bg-gray-50 p-3 rounded border">
          {audio.transcription?.text || '—'}
        </pre>
      </div>
      
      <div className="grid md:grid-cols-2 gap-4">
        <div>
          <h3 className="font-semibold">Resumen</h3>
          <div className="text-sm text-gray-700 whitespace-pre-wrap">
            {audio.aiAnalysis?.summary || '—'}
          </div>
        </div>
        <div>
          <h3 className="font-semibold">Introducción</h3>
          <div className="text-sm text-gray-700 whitespace-pre-wrap">
            {audio.aiAnalysis?.introduction || '—'}
          </div>
        </div>
        <div className="md:col-span-2">
          <h3 className="font-semibold">Ensayo</h3>
          <div className="text-sm text-gray-700 whitespace-pre-wrap">
            {audio.aiAnalysis?.essay || '—'}
          </div>
        </div>
      </div>
      
      <div className="flex gap-2 flex-wrap">
        <button 
          disabled={busy || !isReady || !hasProviders} 
          className="btn-accent" 
          onClick={() => run('summary')}
        >
          Generar Resumen
        </button>
        <button 
          disabled={busy || !isReady || !hasProviders} 
          className="btn-accent" 
          onClick={() => run('introduction')}
        >
          Generar Introducción
        </button>
        <button 
          disabled={busy || !isReady || !hasProviders} 
          className="btn-accent" 
          onClick={() => run('essay')}
        >
          Generar Ensayo
        </button>
        <button 
          disabled={busy || !isReady || !hasProviders} 
          className="btn-accent" 
          onClick={() => run('categorize')}
        >
          Categorizar
        </button>
        <button 
          disabled={busy || !isReady || !hasProviders} 
          className="btn-accent" 
          onClick={() => run('title')}
        >
          Sugerir Título
        </button>
      </div>
    </div>
  )
}

export default AudioDetail


