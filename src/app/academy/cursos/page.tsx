'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Loader2, Plus } from 'lucide-react'
import { PageHeader } from '@/components/ui'
import Ayuda from '@/components/Ayuda'
import { acaFetch, fechaCorta } from '@/lib/academy/cliente'
import { NOMBRE_ESTADO_CURSO, type EstadoCurso } from '@/lib/academy/tipos'
import { resolverEtapa, dinero } from '@/lib/academy/precios'
import type { Precio } from '@/lib/academy/tipos'
import { useAuth } from '@/lib/auth-context'

interface FilaCurso {
  id: string; slug: string; titulo: string; estado: EstadoCurso; cupo: number | null; inscritos: number; pagados: number; lista_espera: number
  proxima_fecha: string | null; precios: Precio[]
}
const COLOR: Record<EstadoCurso, string> = { borrador: 'bg-gray-100 text-gray-700', revision: 'bg-amber-100 text-amber-800', publicado: 'bg-emerald-100 text-emerald-800', cerrado: 'bg-slate-200 text-slate-700', archivado: 'bg-slate-100 text-slate-500' }

export default function Cursos() {
  const { agent } = useAuth()
  const router = useRouter()
  const [cursos, setCursos] = useState<FilaCurso[] | null>(null)
  const [nuevo, setNuevo] = useState(false)
  const [titulo, setTitulo] = useState('')
  const [creando, setCreando] = useState(false)
  const [error, setError] = useState('')
  const admin = agent?.role === 'superadmin' || agent?.academy_rol === 'admin'

  useEffect(() => { acaFetch<{ cursos: FilaCurso[] }>('/api/academy/cursos').then((r) => setCursos(r.cursos)).catch((e) => setError(e.message)) }, [])

  const crear = async () => {
    if (!titulo.trim()) return
    setCreando(true)
    try { const r = await acaFetch<{ curso: { id: string } }>('/api/academy/cursos', { body: { titulo } }); router.push(`/academy/cursos/${r.curso.id}`) }
    catch (e) { setError(e instanceof Error ? e.message : 'Error'); setCreando(false) }
  }

  return (
    <div>
      <PageHeader eyebrow="Academy" title="Cursos" subtitle="Cada curso tiene su propia landing, etapas de precio y fechas. Nacen en borrador y solo salen al aire cuando tú los apruebas."
        actions={admin && <button onClick={() => setNuevo(true)} className="inline-flex items-center gap-2 px-4 py-2 bg-accent text-white rounded-lg text-sm font-medium"><Plus size={16} /> Nuevo curso</button>} />
      {error && <p className="text-sm text-red-600 mb-3">{error}</p>}
      {nuevo && (
        <div className="bg-white rounded-xl border border-border p-5 mb-5 flex flex-col sm:flex-row gap-3">
          <input autoFocus value={titulo} onChange={(e) => setTitulo(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && crear()} placeholder="Nombre del curso, ej. Prompting para negocios" className="flex-1 px-3 py-2 text-sm border border-border rounded-lg" />
          <button onClick={crear} disabled={creando} className="px-4 py-2 bg-accent text-white rounded-lg text-sm font-medium disabled:opacity-50">{creando ? 'Creando…' : 'Crear y diseñar'}</button>
          <button onClick={() => setNuevo(false)} className="px-3 py-2 text-sm text-text-muted">Cancelar</button>
        </div>
      )}
      {!cursos ? <div className="flex h-40 items-center justify-center"><Loader2 className="animate-spin text-accent" /></div> : (
        <div className="grid gap-3">
          {cursos.map((c) => {
            const e = resolverEtapa(c.precios as Precio[], {})
            return (
              <Link key={c.id} href={`/academy/cursos/${c.id}`} className="bg-white rounded-xl border border-border p-5 hover:border-accent/40 transition grid gap-3 sm:grid-cols-[1fr_auto] items-center">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="font-semibold truncate">{c.titulo}</h2>
                    <span className={`text-xs rounded-full px-2 py-0.5 font-medium ${COLOR[c.estado]}`}>{NOMBRE_ESTADO_CURSO[c.estado]}</span>
                  </div>
                  <p className="text-xs text-text-muted mt-1.5">
                    {c.proxima_fecha ? `Empieza ${fechaCorta(c.proxima_fecha)}` : 'Sin fecha'} · {e.vigente ? <>{e.vigente.nombre}: {dinero(Number(e.vigente.precio))} <Ayuda termino="etapa_precio" /></> : 'sin etapa de precio vigente'}
                  </p>
                </div>
                <div className="flex gap-5 text-center text-sm">
                  <div><b className="text-lg tabular-nums">{c.inscritos}</b><p className="text-xs text-text-muted">inscritos</p></div>
                  <div><b className="text-lg tabular-nums">{c.pagados}{c.cupo ? `/${c.cupo}` : ''}</b><p className="text-xs text-text-muted">pagados</p></div>
                  {c.lista_espera > 0 && <div><b className="text-lg tabular-nums">{c.lista_espera}</b><p className="text-xs text-text-muted">en espera</p></div>}
                </div>
              </Link>
            )
          })}
          {!cursos.length && <p className="text-sm text-text-muted">Todavía no hay cursos.</p>}
        </div>
      )}
    </div>
  )
}
