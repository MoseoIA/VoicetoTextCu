import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'react-hot-toast'
import api from '../services/api'

interface User {
  _id: string
  username: string
  email: string
  firstName: string
  lastName: string
  language: 'es' | 'en'
  aiProviders: {
    openai: {
      isConnected: boolean
    }
    gemini: {
      isConnected: boolean
    }
  }
  preferences: {
    theme: 'light' | 'dark'
    notifications: boolean
  }
  createdAt: string
  updatedAt: string
}

interface AuthContextType {
  user: User | null
  isAuthenticated: boolean
  isLoading: boolean
  login: (email: string, password: string) => Promise<void>
  register: (userData: RegisterData) => Promise<void>
  logout: () => void
  updateProfile: (data: Partial<User>) => Promise<void>
  connectAIProvider: (provider: 'openai' | 'gemini', apiKey: string) => Promise<void>
  disconnectAIProvider: (provider: 'openai' | 'gemini') => Promise<void>
}

interface RegisterData {
  username: string
  email: string
  password: string
  firstName: string
  lastName: string
  language: 'es' | 'en'
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

interface AuthProviderProps {
  children: ReactNode
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const navigate = useNavigate()

  const isAuthenticated = !!user

  // Verificar token al cargar la aplicación
  useEffect(() => {
    const checkAuth = async () => {
      const token = localStorage.getItem('token')
      if (token) {
        try {
          api.defaults.headers.common['Authorization'] = `Bearer ${token}`
          const response = await api.get('/api/auth/profile')
          setUser(response.data.user)
        } catch (error) {
          console.error('Error verificando autenticación:', error)
          localStorage.removeItem('token')
          delete api.defaults.headers.common['Authorization']
        }
      }
      setIsLoading(false)
    }

    checkAuth()
  }, [])

  const login = async (email: string, password: string) => {
    try {
      setIsLoading(true)
      const response = await api.post('/api/auth/login', { email, password })
      const { token, user: userData } = response.data
      
      localStorage.setItem('token', token)
      api.defaults.headers.common['Authorization'] = `Bearer ${token}`
      setUser(userData)
      
      toast.success('¡Inicio de sesión exitoso!')
      navigate('/dashboard')
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error en el inicio de sesión'
      toast.error(message)
      throw error
    } finally {
      setIsLoading(false)
    }
  }

  const register = async (userData: RegisterData) => {
    try {
      setIsLoading(true)
      const response = await api.post('/api/auth/register', userData)
      const { token, user: newUser } = response.data
      
      localStorage.setItem('token', token)
      api.defaults.headers.common['Authorization'] = `Bearer ${token}`
      setUser(newUser)
      
      toast.success('¡Registro exitoso!')
      navigate('/dashboard')
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error en el registro'
      toast.error(message)
      throw error
    } finally {
      setIsLoading(false)
    }
  }

  const logout = () => {
    localStorage.removeItem('token')
    delete api.defaults.headers.common['Authorization']
    setUser(null)
    toast.success('Sesión cerrada correctamente')
    navigate('/')
  }

  const updateProfile = async (data: Partial<User>) => {
    try {
      const response = await api.put('/api/auth/profile', data)
      setUser(response.data.user)
      toast.success('Perfil actualizado correctamente')
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error actualizando el perfil'
      toast.error(message)
      throw error
    }
  }

  const connectAIProvider = async (provider: 'openai' | 'gemini', apiKey: string) => {
    try {
      const response = await api.post('/api/auth/connect-ai', { provider, apiKey })
      setUser(response.data.user)
      toast.success(`${provider === 'openai' ? 'OpenAI' : 'Gemini'} conectado correctamente`)
    } catch (error: any) {
      const message = error.response?.data?.message || `Error conectando ${provider}`
      toast.error(message)
      throw error
    }
  }

  const disconnectAIProvider = async (provider: 'openai' | 'gemini') => {
    try {
      const response = await api.post('/api/auth/disconnect-ai', { provider })
      setUser(response.data.user)
      toast.success(`${provider === 'openai' ? 'OpenAI' : 'Gemini'} desconectado correctamente`)
    } catch (error: any) {
      const message = error.response?.data?.message || `Error desconectando ${provider}`
      toast.error(message)
      throw error
    }
  }

  const value: AuthContextType = {
    user,
    isAuthenticated,
    isLoading,
    login,
    register,
    logout,
    updateProfile,
    connectAIProvider,
    disconnectAIProvider,
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}


