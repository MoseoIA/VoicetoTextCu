import React, { useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'

const Register: React.FC = () => {
  const { register, isLoading } = useAuth()
  const [form, setForm] = useState({
    username: '', email: '', password: '', firstName: '', lastName: '', language: 'es' as 'es' | 'en'
  })

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    await register(form)
  }

  return (
    <form onSubmit={onSubmit} className="max-w-sm mx-auto space-y-3">
      <h1 className="text-xl font-semibold">Registro</h1>
      {['username','email','password','firstName','lastName'].map((k) => (
        <input key={k} className="w-full border px-3 py-2" placeholder={k}
          type={k==='password' ? 'password' : 'text'}
          value={(form as any)[k]}
          onChange={(e) => setForm({ ...form, [k]: e.target.value })}
        />
      ))}
      <select className="w-full border px-3 py-2" value={form.language} onChange={(e) => setForm({ ...form, language: e.target.value as 'es' | 'en' })}>
        <option value="es">Español</option>
        <option value="en">English</option>
      </select>
      <button disabled={isLoading} className="w-full bg-blue-600 text-white py-2 rounded">Crear cuenta</button>
    </form>
  )
}

export default Register


