import React, { useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'

const Profile: React.FC = () => {
  const { user, updateProfile, connectAIProvider, disconnectAIProvider, isLoading } = useAuth()
  const [firstName, setFirstName] = useState(user?.firstName || '')
  const [lastName, setLastName] = useState(user?.lastName || '')

  if (!user) return null

  const onSave = async () => {
    await updateProfile({ firstName, lastName })
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Perfil</h1>
      <div className="space-y-2 max-w-sm card">
        <input className="w-full border px-3 py-2" value={firstName} onChange={(e) => setFirstName(e.target.value)} />
        <input className="w-full border px-3 py-2" value={lastName} onChange={(e) => setLastName(e.target.value)} />
        <button disabled={isLoading} onClick={onSave} className="bg-blue-600 text-white px-4 py-2 rounded">Guardar</button>
      </div>
      <div className="space-y-3">
        <h2 className="font-semibold">Proveedores de IA</h2>
        <div className="grid md:grid-cols-2 gap-4">
          <div className="card">
            <div className="flex items-center justify-between mb-2">
              <div className="font-medium">OpenAI</div>
              <span className={`badge ${user.aiProviders.openai?.isConnected ? 'badge-success' : 'badge-error'}`}>
                {user.aiProviders.openai?.isConnected ? 'Conectado' : 'Desconectado'}
              </span>
            </div>
            <p className="text-sm text-gray-600 mb-3">Usado para transcripción (Whisper) y generación de contenido.</p>
            {user.aiProviders.openai?.isConnected ? (
              <button onClick={() => disconnectAIProvider('openai')} className="btn-secondary">Desconectar</button>
            ) : (
              <button onClick={() => {
                window.open('https://platform.openai.com/account/api-keys', '_blank')
                const key = prompt('Pega tu API Key de OpenAI')
                if (key) connectAIProvider('openai', key)
              }} className="btn-accent">Conectar OpenAI</button>
            )}
          </div>
          <div className="card">
            <div className="flex items-center justify-between mb-2">
              <div className="font-medium">Gemini</div>
              <span className={`badge ${user.aiProviders.gemini?.isConnected ? 'badge-success' : 'badge-error'}`}>
                {user.aiProviders.gemini?.isConnected ? 'Conectado' : 'Desconectado'}
              </span>
            </div>
            <p className="text-sm text-gray-600 mb-3">Generación de contenido alternativa (Google).</p>
            {user.aiProviders.gemini?.isConnected ? (
              <button onClick={() => disconnectAIProvider('gemini')} className="btn-secondary">Desconectar</button>
            ) : (
              <button onClick={() => {
                window.open('https://makersuite.google.com/app/apikey', '_blank')
                const key = prompt('Pega tu API Key de Gemini')
                if (key) connectAIProvider('gemini', key)
              }} className="btn-accent">Conectar Gemini</button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default Profile


