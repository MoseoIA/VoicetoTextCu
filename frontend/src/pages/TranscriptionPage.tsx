import React, { useState } from 'react'
import BrowserTranscription from '@/components/BrowserTranscription'
import { toast } from 'react-hot-toast'

const TranscriptionPage: React.FC = () => {
  const [selectedMethod, setSelectedMethod] = useState<'whisper' | 'browser' | 'vosk'>('whisper')
  const [language, setLanguage] = useState<'es' | 'en'>('es')
  const [isRecording, setIsRecording] = useState(false)
  const [transcriptionResult, setTranscriptionResult] = useState('')

  const handleTranscriptionComplete = (text: string) => {
    setTranscriptionResult(text)
    toast.success('Transcripción completada')
  }

  const copyToClipboard = () => {
    navigator.clipboard.writeText(transcriptionResult)
    toast.success('Texto copiado al portapapeles')
  }

  const downloadTranscription = () => {
    const blob = new Blob([transcriptionResult], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `transcripcion-${new Date().toISOString().split('T')[0]}.txt`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    toast.success('Transcripción descargada')
  }

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-8">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          🎙️ Transcripción de Audio
        </h1>
        <p className="text-gray-600">
          Elige el método de transcripción que mejor se adapte a tus necesidades
        </p>
      </div>

      {/* Selector de método */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-xl font-semibold mb-4">Método de Transcripción</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* OpenAI Whisper */}
          <div 
            className={`p-4 border-2 rounded-lg cursor-pointer transition-colors ${
              selectedMethod === 'whisper' 
                ? 'border-blue-500 bg-blue-50' 
                : 'border-gray-200 hover:border-gray-300'
            }`}
            onClick={() => setSelectedMethod('whisper')}
          >
            <div className="flex items-center gap-3 mb-2">
              <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold">W</span>
              </div>
              <h3 className="font-semibold">OpenAI Whisper</h3>
            </div>
            <p className="text-sm text-gray-600 mb-3">
              Alta calidad, requiere API key de OpenAI
            </p>
            <div className="space-y-1 text-xs">
              <div className="flex items-center gap-1">
                <span className="text-green-500">✓</span>
                <span>Mejor precisión</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="text-green-500">✓</span>
                <span>Multiidioma</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="text-red-500">✗</span>
                <span>Requiere internet</span>
              </div>
            </div>
          </div>

          {/* Browser SpeechRecognition */}
          <div 
            className={`p-4 border-2 rounded-lg cursor-pointer transition-colors ${
              selectedMethod === 'browser' 
                ? 'border-green-500 bg-green-50' 
                : 'border-gray-200 hover:border-gray-300'
            }`}
            onClick={() => setSelectedMethod('browser')}
          >
            <div className="flex items-center gap-3 mb-2">
              <div className="w-8 h-8 bg-green-500 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold">B</span>
              </div>
              <h3 className="font-semibold">Navegador</h3>
            </div>
            <p className="text-sm text-gray-600 mb-3">
              Transcripción en tiempo real, gratis
            </p>
            <div className="space-y-1 text-xs">
              <div className="flex items-center gap-1">
                <span className="text-green-500">✓</span>
                <span>Gratis</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="text-green-500">✓</span>
                <span>Tiempo real</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="text-orange-500">⚠</span>
                <span>Precisión variable</span>
              </div>
            </div>
          </div>

          {/* Vosk (Local) */}
          <div 
            className={`p-4 border-2 rounded-lg cursor-pointer transition-colors ${
              selectedMethod === 'vosk' 
                ? 'border-purple-500 bg-purple-50' 
                : 'border-gray-200 hover:border-gray-300'
            }`}
            onClick={() => setSelectedMethod('vosk')}
          >
            <div className="flex items-center gap-3 mb-2">
              <div className="w-8 h-8 bg-purple-500 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold">V</span>
              </div>
              <h3 className="font-semibold">Vosk (Local)</h3>
            </div>
            <p className="text-sm text-gray-600 mb-3">
              Procesamiento local, sin internet
            </p>
            <div className="space-y-1 text-xs">
              <div className="flex items-center gap-1">
                <span className="text-green-500">✓</span>
                <span>Sin internet</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="text-green-500">✓</span>
                <span>Privacidad total</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="text-green-500">✓</span>
                <span>Ya instalado</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Configuración de idioma */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-xl font-semibold mb-4">Configuración</h2>
        
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Idioma
            </label>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as 'es' | 'en')}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="es">Español</option>
              <option value="en">English</option>
            </select>
          </div>
        </div>
      </div>

      {/* Área de transcripción */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-xl font-semibold mb-4">Transcripción</h2>
        
        {selectedMethod === 'whisper' && (
          <div className="text-center py-8">
            <div className="text-6xl mb-4">🎵</div>
            <h3 className="text-lg font-semibold mb-2">Sube un archivo de audio</h3>
            <p className="text-gray-600 mb-4">
              Ve a la página de subida de archivos para usar OpenAI Whisper
            </p>
            <button
              onClick={() => window.location.href = '/upload'}
              className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Ir a Subir Audio
            </button>
          </div>
        )}

        {selectedMethod === 'browser' && (
          <BrowserTranscription
            onTranscriptionComplete={handleTranscriptionComplete}
            language={language}
            isRecording={isRecording}
            onRecordingChange={setIsRecording}
          />
        )}

        {selectedMethod === 'vosk' && (
          <div className="text-center py-8">
            <div className="text-6xl mb-4">🎯</div>
            <h3 className="text-lg font-semibold mb-2">Vosk está disponible</h3>
            <p className="text-gray-600 mb-4">
              Para usar Vosk, sube un archivo de audio desde la página de subida
            </p>
            <div className="bg-purple-50 p-4 rounded-lg text-left text-sm mb-4">
              <h4 className="font-semibold mb-2 text-purple-800">Características de Vosk:</h4>
              <ul className="space-y-1 text-purple-700">
                <li>• Procesamiento 100% local</li>
                <li>• Sin necesidad de internet</li>
                <li>• Privacidad total de tus datos</li>
                <li>• Modelos en español e inglés</li>
                <li>• Funciona offline</li>
              </ul>
            </div>
            <button
              onClick={() => window.location.href = '/upload'}
              className="px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
            >
              Subir Audio con Vosk
            </button>
          </div>
        )}
      </div>

      {/* Resultado de transcripción */}
      {transcriptionResult && (
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold">Resultado</h2>
            <div className="flex gap-2">
              <button
                onClick={copyToClipboard}
                className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors text-sm"
              >
                📋 Copiar
              </button>
              <button
                onClick={downloadTranscription}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm"
              >
                💾 Descargar
              </button>
            </div>
          </div>
          
          <div className="bg-gray-50 p-4 rounded-lg max-h-96 overflow-y-auto">
            <p className="whitespace-pre-wrap text-gray-800">{transcriptionResult}</p>
          </div>
          
          <div className="mt-4 text-sm text-gray-600">
            <p>Palabras: {transcriptionResult.split(/\s+/).length}</p>
            <p>Caracteres: {transcriptionResult.length}</p>
          </div>
        </div>
      )}
    </div>
  )
}

export default TranscriptionPage
