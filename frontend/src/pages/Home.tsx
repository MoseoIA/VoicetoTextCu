import React from 'react'
import { Link } from 'react-router-dom'

const Home: React.FC = () => {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">VoiceToText AI</h1>
      <p>Convierte voz a texto y genera contenido con IA.</p>
      <div className="space-x-2">
        <Link className="text-blue-600 underline" to="/login">Iniciar sesión</Link>
        <Link className="text-blue-600 underline" to="/register">Registrarse</Link>
      </div>
    </div>
  )
}

export default Home


