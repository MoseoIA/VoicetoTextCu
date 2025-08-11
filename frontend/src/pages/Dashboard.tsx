import React, { useEffect, useState } from 'react'
import { LibraryApi, AudioApi } from '@/services/api'
import { Link } from 'react-router-dom'

const Dashboard: React.FC = () => {
  const [stats, setStats] = useState<any>(null)
  const [recent, setRecent] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      try {
        const [s, l] = await Promise.all([
          LibraryApi.stats().catch(() => null),
          AudioApi.list({ page: 1, limit: 5 }).catch(() => ({ audios: [] })),
        ])
        setStats(s)
        setRecent(l.audios || [])
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Panel</h1>
      {loading ? (
        <p>Cargando...</p>
      ) : (
        <>
          <div className="grid md:grid-cols-3 gap-4">
            <div className="card">
              <div className="text-sm text-gray-500">Audios totales</div>
              <div className="text-2xl font-semibold">{stats?.totalAudios ?? '—'}</div>
            </div>
            <div className="card">
              <div className="text-sm text-gray-500">Duración total (s)</div>
              <div className="text-2xl font-semibold">{stats?.totalDuration ?? '—'}</div>
            </div>
            <div className="card">
              <div className="text-sm text-gray-500">Palabras totales</div>
              <div className="text-2xl font-semibold">{stats?.totalWords ?? '—'}</div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-semibold">Recientes</h2>
              <Link to="/library" className="text-blue-600 underline">Ver todo</Link>
            </div>
            <ul className="divide-y">
              {recent.map((a) => (
                <li key={a._id} className="py-2 flex items-center justify-between">
                  <div>
                    <div className="font-medium">{a.title}</div>
                    <div className="text-sm text-gray-500">{a.status} · {new Date(a.createdAt).toLocaleString()}</div>
                  </div>
                  <Link className="text-blue-600 underline" to={`/audio/${a._id}`}>Abrir</Link>
                </li>
              ))}
              {recent.length === 0 && <li className="py-2 text-sm text-gray-500">Sin elementos</li>}
            </ul>
          </div>
        </>
      )}
    </div>
  )
}

export default Dashboard


