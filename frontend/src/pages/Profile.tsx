import React, { useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'

const Profile: React.FC = () => {
  const { user, updateProfile, connectAIProvider, disconnectAIProvider, isLoading } = useAuth()
  const [firstName, setFirstName] = useState(user?.firstName || '')
  const [lastName, setLastName] = useState(user?.lastName || '')
  const [showApiModal, setShowApiModal] = useState(false)
  const [selectedProvider, setSelectedProvider] = useState<'openai' | 'gemini' | null>(null)
  const [apiKey, setApiKey] = useState('')
  const [isConnecting, setIsConnecting] = useState(false)

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Cargando perfil...</p>
        </div>
      </div>
    )
  }

  const onSave = async () => {
    await updateProfile({ firstName, lastName })
  }

  const handleConnectAI = (provider: 'openai' | 'gemini') => {
    setSelectedProvider(provider)
    setApiKey('')
    setShowApiModal(true)
  }

  const handleSubmitApiKey = async () => {
    if (!selectedProvider || !apiKey.trim()) {
      alert('Por favor ingresa una API key válida.')
      return
    }

    setIsConnecting(true)
    try {
      await connectAIProvider(selectedProvider, apiKey.trim())
      setShowApiModal(false)
      setApiKey('')
      setSelectedProvider(null)
      alert(`¡${selectedProvider === 'openai' ? 'OpenAI' : 'Gemini'} conectado exitosamente!`)
    } catch (error) {
      console.error(`Error conectando ${selectedProvider}:`, error)
      alert(`Error conectando ${selectedProvider === 'openai' ? 'OpenAI' : 'Gemini'}. Verifica tu API key e intenta de nuevo.`)
    } finally {
      setIsConnecting(false)
    }
  }

  const openApiKeyPage = (provider: 'openai' | 'gemini') => {
    const url = provider === 'openai' 
      ? 'https://platform.openai.com/account/api-keys'
      : 'https://makersuite.google.com/app/apikey'
    window.open(url, '_blank')
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Mi Perfil</h1>
        <p className="text-gray-600">Gestiona tu información personal y configuración de IA</p>
      </div>

      <div className="grid md:grid-cols-2 gap-8">
        {/* Información Personal */}
        <div className="space-y-6">
          <div className="card">
            <h2 className="text-xl font-semibold mb-4 text-gray-900">Información Personal</h2>
            <div className="space-y-4">
              <div>
                <label className="form-label">Nombre</label>
                <input 
                  className="input-field" 
                  value={firstName} 
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="Tu nombre"
                />
              </div>
              <div>
                <label className="form-label">Apellido</label>
                <input 
                  className="input-field" 
                  value={lastName} 
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="Tu apellido"
                />
              </div>
              <div>
                <label className="form-label">Email</label>
                <input 
                  className="input-field bg-gray-50" 
                  value={user.email} 
                  disabled
                  placeholder="Tu email"
                />
              </div>
              <button 
                disabled={isLoading} 
                onClick={onSave} 
                className="btn-primary w-full"
              >
                {isLoading ? 'Guardando...' : 'Guardar Cambios'}
              </button>
            </div>
          </div>
        </div>

        {/* Proveedores de IA */}
        <div className="space-y-6">
          <div className="card">
            <h2 className="text-xl font-semibold mb-4 text-gray-900">🤖 Proveedores de IA</h2>
            <p className="text-sm text-gray-600 mb-6">
              Conecta tus APIs para usar las funciones de inteligencia artificial
            </p>
            
            <div className="space-y-4">
              {/* OpenAI */}
              <div className="border border-gray-200 rounded-lg p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                      <span className="text-green-600 font-bold text-sm">O</span>
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900">OpenAI</h3>
                      <p className="text-sm text-gray-600">Whisper + ChatGPT</p>
                    </div>
                  </div>
                  <span className={`badge ${user.aiProviders?.openai?.isConnected ? 'badge-success' : 'badge-error'}`}>
                    {user.aiProviders?.openai?.isConnected ? '✅ Conectado' : '❌ Desconectado'}
                  </span>
                </div>
                
                {user.aiProviders?.openai?.isConnected ? (
                  <button 
                    onClick={() => disconnectAIProvider('openai')} 
                    className="btn-secondary w-full"
                  >
                    Desconectar OpenAI
                  </button>
                ) : (
                  <button 
                    onClick={() => handleConnectAI('openai')} 
                    className="btn-accent w-full"
                  >
                    🔗 Conectar OpenAI
                  </button>
                )}
              </div>

              {/* Gemini */}
              <div className="border border-gray-200 rounded-lg p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                      <span className="text-blue-600 font-bold text-sm">G</span>
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900">Google Gemini</h3>
                      <p className="text-sm text-gray-600">Generación de contenido</p>
                    </div>
                  </div>
                  <span className={`badge ${user.aiProviders?.gemini?.isConnected ? 'badge-success' : 'badge-error'}`}>
                    {user.aiProviders?.gemini?.isConnected ? '✅ Conectado' : '❌ Desconectado'}
                  </span>
                </div>
                
                {user.aiProviders?.gemini?.isConnected ? (
                  <button 
                    onClick={() => disconnectAIProvider('gemini')} 
                    className="btn-secondary w-full"
                  >
                    Desconectar Gemini
                  </button>
                ) : (
                  <button 
                    onClick={() => handleConnectAI('gemini')} 
                    className="btn-accent w-full"
                  >
                    🔗 Conectar Gemini
                  </button>
                )}
              </div>
            </div>

            {/* Información adicional */}
            <div className="mt-6 p-4 bg-blue-50 rounded-lg">
              <h4 className="font-semibold text-blue-900 mb-2">💡 ¿Cómo obtener las API Keys?</h4>
              <ul className="text-sm text-blue-800 space-y-1">
                <li>• <strong>OpenAI:</strong> Ve a platform.openai.com → API Keys</li>
                <li>• <strong>Gemini:</strong> Ve a makersuite.google.com → Get API Key</li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Estado de conexión en la parte inferior */}
      <div className="card">
        <h3 className="text-lg font-semibold mb-3 text-gray-900">Estado de Conexiones</h3>
        <div className="grid grid-cols-2 gap-4">
          <div className="flex items-center gap-2">
            <span className={`w-3 h-3 rounded-full ${user.aiProviders?.openai?.isConnected ? 'bg-green-500' : 'bg-red-500'}`}></span>
            <span className="text-sm">OpenAI: {user.aiProviders?.openai?.isConnected ? 'Conectado' : 'Desconectado'}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className={`w-3 h-3 rounded-full ${user.aiProviders?.gemini?.isConnected ? 'bg-green-500' : 'bg-red-500'}`}></span>
            <span className="text-sm">Gemini: {user.aiProviders?.gemini?.isConnected ? 'Conectado' : 'Desconectado'}</span>
          </div>
        </div>
      </div>

      {/* Modal para API Key */}
      {showApiModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold mb-4">
              Conectar {selectedProvider === 'openai' ? 'OpenAI' : 'Gemini'}
            </h3>
            
            <div className="space-y-4">
              <p className="text-sm text-gray-600">
                Para obtener tu API key:
              </p>
              <ol className="text-sm text-gray-600 space-y-1 ml-4">
                <li>1. Haz clic en "Obtener API Key"</li>
                <li>2. Crea una nueva API key</li>
                <li>3. Copia la key y pégala abajo</li>
              </ol>
              
              <button
                onClick={() => openApiKeyPage(selectedProvider!)}
                className="btn-secondary w-full"
              >
                🔗 Obtener API Key
              </button>
              
              <div>
                <label className="form-label">API Key</label>
                <input
                  type="password"
                  className="input-field"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder={selectedProvider === 'openai' ? 'sk-...' : 'Tu API key de Gemini'}
                />
              </div>
              
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    setShowApiModal(false)
                    setApiKey('')
                    setSelectedProvider(null)
                  }}
                  className="btn-secondary flex-1"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleSubmitApiKey}
                  disabled={isConnecting || !apiKey.trim()}
                  className="btn-accent flex-1"
                >
                  {isConnecting ? 'Conectando...' : 'Conectar'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default Profile


