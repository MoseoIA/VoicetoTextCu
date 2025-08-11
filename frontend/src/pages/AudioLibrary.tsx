import React, { useEffect, useState } from 'react'
import { AudioApi } from '@/services/api'
import { Link } from 'react-router-dom'

interface Row {
  id: string
  title: string
  status: string
  createdAt: string
}

const AudioLibrary: React.FC = () => {
  const [rows, setRows] = useState<Row[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      try {
        const data = await AudioApi.list({ page: 1, limit: 20 })
        const mapped: Row[] = data.audios.map((a: any) => ({
          id: a._id,
          title: a.title,
          status: a.status,
          createdAt: a.createdAt,
        }))
        setRows(mapped)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  if (loading) return <p>Cargando...</p>

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Biblioteca</h1>
      <ul className="divide-y">
        {rows.map((r) => (
          <li key={r.id} className="py-2 flex items-center justify-between">
            <div>
              <div className="font-medium">{r.title}</div>
              <div className="text-sm text-gray-500">{r.status} · {new Date(r.createdAt).toLocaleString()}</div>
            </div>
            <Link className="text-blue-600 underline" to={`/audio/${r.id}`}>Ver</Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default AudioLibrary


