import React from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { AuthProvider } from '@/contexts/AuthContext'
import { AudioProvider } from '@/contexts/AudioContext'
import Layout from '@/components/Layout'
import ProtectedRoute from '@/components/ProtectedRoute'

// Páginas
import Home from '@/pages/Home'
import Login from '@/pages/Login'
import Register from '@/pages/Register'
import Dashboard from '@/pages/Dashboard'
import AudioUpload from '@/pages/AudioUpload'
import AudioLibrary from '@/pages/AudioLibrary'
import AudioDetail from '@/pages/AudioDetail'
import Profile from '@/pages/Profile'
import TranscriptionPage from '@/pages/TranscriptionPage'

const App: React.FC = () => {
  return (
    <AuthProvider>
      <AudioProvider>
        <div className="min-h-screen bg-gray-50">
          <Routes>
            {/* Rutas públicas */}
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            
            {/* Rutas protegidas */}
            <Route path="/dashboard" element={
              <ProtectedRoute>
                <Layout>
                  <Dashboard />
                </Layout>
              </ProtectedRoute>
            } />
            
            <Route path="/upload" element={
              <ProtectedRoute>
                <Layout>
                  <AudioUpload />
                </Layout>
              </ProtectedRoute>
            } />
            
            <Route path="/library" element={
              <ProtectedRoute>
                <Layout>
                  <AudioLibrary />
                </Layout>
              </ProtectedRoute>
            } />
            
            <Route path="/audio/:id" element={
              <ProtectedRoute>
                <Layout>
                  <AudioDetail />
                </Layout>
              </ProtectedRoute>
            } />
            
            <Route path="/profile" element={
              <ProtectedRoute>
                <Layout>
                  <Profile />
                </Layout>
              </ProtectedRoute>
            } />
            
            <Route path="/transcribe" element={
              <ProtectedRoute>
                <Layout>
                  <TranscriptionPage />
                </Layout>
              </ProtectedRoute>
            } />
            
            {/* Redirección por defecto */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          
          <Toaster 
            position="top-right"
            toastOptions={{
              duration: 4000,
              style: {
                background: '#363636',
                color: '#fff',
              },
              success: {
                duration: 3000,
                iconTheme: {
                  primary: '#10B981',
                  secondary: '#fff',
                },
              },
              error: {
                duration: 5000,
                iconTheme: {
                  primary: '#EF4444',
                  secondary: '#fff',
                },
              },
            }}
          />
        </div>
      </AudioProvider>
    </AuthProvider>
  )
}

export default App


