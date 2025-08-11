import React, { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'

interface LayoutProps {
  children: ReactNode
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const { isAuthenticated, logout, user } = useAuth()
  const openaiConnected = !!user?.aiProviders?.openai?.isConnected
  const geminiConnected = !!user?.aiProviders?.gemini?.isConnected
  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <header className="bg-white border-b">
        <div className="container mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <Link to="/" className="font-semibold">VoiceToText</Link>
          <div className="flex items-center gap-4">
            {isAuthenticated && (
              <Link to="/profile" className="flex items-center gap-2 text-xs">
                <span className="hidden sm:inline text-gray-600">IA:</span>
                <span className={`badge ${openaiConnected ? 'badge-success' : 'badge-error'}`}>OpenAI</span>
                <span className={`badge ${geminiConnected ? 'badge-success' : 'badge-error'}`}>Gemini</span>
              </Link>
            )}
            <nav className="flex items-center gap-4 text-sm">
            <Link to="/dashboard">Dashboard</Link>
            <Link to="/upload">Subir</Link>
            <Link to="/library">Biblioteca</Link>
            {isAuthenticated ? (
              <>
                <Link to="/profile">Perfil</Link>
                <button onClick={logout} className="text-red-600">Salir</button>
              </>
            ) : (
              <>
                <Link to="/login">Entrar</Link>
                <Link to="/register">Registro</Link>
              </>
            )}
            </nav>
          </div>
        </div>
      </header>
      <div className="container mx-auto px-4 py-6">
        {children}
      </div>
    </div>
  )
}

export default Layout


