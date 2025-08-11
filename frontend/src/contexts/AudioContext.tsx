import React, { createContext, useContext, ReactNode } from 'react'

interface AudioContextType {
  // Placeholder para futuras funciones
}

const AudioContext = createContext<AudioContextType | undefined>(undefined)

export const useAudio = () => {
  const context = useContext(AudioContext)
  if (context === undefined) {
    throw new Error('useAudio must be used within an AudioProvider')
  }
  return context
}

interface AudioProviderProps {
  children: ReactNode
}

export const AudioProvider: React.FC<AudioProviderProps> = ({ children }) => {
  const value: AudioContextType = {}

  return (
    <AudioContext.Provider value={value}>
      {children}
    </AudioContext.Provider>
  )
}


