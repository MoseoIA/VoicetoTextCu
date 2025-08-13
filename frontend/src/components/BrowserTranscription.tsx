import React, { useState, useEffect, useRef } from 'react'

interface BrowserTranscriptionProps {
  onTranscriptionComplete: (text: string) => void
  language: 'es' | 'en'
  isRecording: boolean
  onRecordingChange: (recording: boolean) => void
}

const BrowserTranscription: React.FC<BrowserTranscriptionProps> = ({
  onTranscriptionComplete,
  language,
  isRecording,
  onRecordingChange
}) => {
  const [transcript, setTranscript] = useState('')
  const [isSupported, setIsSupported] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const recognitionRef = useRef<any>(null)

  useEffect(() => {
    // Verificar si SpeechRecognition está disponible
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (SpeechRecognition) {
      setIsSupported(true)
      recognitionRef.current = new SpeechRecognition()
      
      // Configurar reconocimiento
      recognitionRef.current.continuous = true
      recognitionRef.current.interimResults = true
      recognitionRef.current.lang = language === 'es' ? 'es-ES' : 'en-US'
      
      // Eventos
      recognitionRef.current.onresult = (event: any) => {
        let finalTranscript = ''
        let interimTranscript = ''
        
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const transcript = event.results[i][0].transcript
          if (event.results[i].isFinal) {
            finalTranscript += transcript
          } else {
            interimTranscript += transcript
          }
        }
        
        setTranscript(finalTranscript + interimTranscript)
      }
      
      recognitionRef.current.onerror = (event: any) => {
        console.error('Error en reconocimiento de voz:', event.error)
        setError(`Error: ${event.error}`)
        onRecordingChange(false)
      }
      
      recognitionRef.current.onend = () => {
        if (isRecording) {
          // Reiniciar si aún está grabando
          recognitionRef.current.start()
        }
      }
    } else {
      setIsSupported(false)
      setError('SpeechRecognition no está soportado en este navegador')
    }
  }, [language, isRecording, onRecordingChange])

  const startRecording = () => {
    if (!isSupported) return
    
    try {
      setError(null)
      setTranscript('')
      recognitionRef.current?.start()
      onRecordingChange(true)
    } catch (err) {
      setError('Error iniciando grabación')
      console.error('Error iniciando grabación:', err)
    }
  }

  const stopRecording = () => {
    if (!isSupported) return
    
    try {
      recognitionRef.current?.stop()
      onRecordingChange(false)
      
      // Enviar transcripción completa
      if (transcript.trim()) {
        onTranscriptionComplete(transcript.trim())
      }
    } catch (err) {
      setError('Error deteniendo grabación')
      console.error('Error deteniendo grabación:', err)
    }
  }

  const clearTranscript = () => {
    setTranscript('')
  }

  if (!isSupported) {
    return (
      <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
        <h3 className="font-semibold text-red-800 mb-2">⚠️ Transcripción no soportada</h3>
        <p className="text-sm text-red-700">
          Tu navegador no soporta transcripción de voz. Usa Chrome, Edge o Safari.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <button
          onClick={isRecording ? stopRecording : startRecording}
          className={`px-6 py-3 rounded-lg font-medium transition-colors ${
            isRecording 
              ? 'bg-red-600 hover:bg-red-700 text-white' 
              : 'bg-green-600 hover:bg-green-700 text-white'
          }`}
        >
          {isRecording ? '⏹️ Detener' : '🎙️ Grabar'}
        </button>
        
        {transcript && (
          <button
            onClick={clearTranscript}
            className="px-4 py-2 bg-gray-200 hover:bg-gray-300 rounded-lg text-sm"
          >
            🗑️ Limpiar
          </button>
        )}
      </div>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}

      {isRecording && (
        <div className="flex items-center gap-2 text-sm text-blue-600">
          <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
          <span>Grabando...</span>
        </div>
      )}

      {transcript && (
        <div className="space-y-2">
          <h3 className="font-semibold text-gray-900">Transcripción en tiempo real:</h3>
          <div className="p-4 bg-gray-50 border rounded-lg min-h-[100px] max-h-[300px] overflow-y-auto">
            <p className="whitespace-pre-wrap text-gray-800">{transcript}</p>
          </div>
        </div>
      )}

      <div className="text-xs text-gray-500">
        <p>💡 Consejos:</p>
        <ul className="list-disc list-inside space-y-1 mt-1">
          <li>Habla claramente y a un ritmo normal</li>
          <li>Reduce el ruido de fondo</li>
          <li>La transcripción se actualiza en tiempo real</li>
          <li>Haz clic en "Detener" para finalizar</li>
        </ul>
      </div>
    </div>
  )
}

export default BrowserTranscription
