'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Loader2, Plus, Trash2 } from 'lucide-react'
import { toast } from '@/lib/toast'
import { PageHeader } from '@/components/ui'
import Ayuda from '@/components/Ayuda'
import { acaFetch, fechaCorta } from '@/lib/academy/cliente'
import { NOMBRE_ESTADO_CURSO, type EstadoCurso } from '@/lib/academy/tipos'
import { resolverEtapa, dinero } from '@/lib/academy/precios'
import type { Precio } from '@/lib/academy/tipos'
import { useAuth } from '@/lib/auth-context'

interface FilaCurso {
  id: string; slug: string; titulo: string; estado: EstadoCurso; cupo: number | null; inscritos: number; pagados: number; gratis: number; lista_espera: number
  proxima_fecha: string | null; precios: Precio[]
  contenido?: { banco?: { orden: number; nivel: number; linea: 'general' | 'agentes' | 'empresarios' } }
}
const LINEA_BANCO = { general: 'General', agentes: 'Agentes inmobiliarios', empresarios: 'Empresarios inmobiliarios' } as const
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

  const borrar = async (c: FilaCurso) => {
    const aviso = c.estado === 'publicado' ? `\n\nEstá PUBLICADO: su landing dejará de existir.` : ''
    if (!confirm(`¿Borrar «${c.titulo}»?${aviso}\n\nSe borran sus materiales, fechas, precios y ${c.inscritos} inscripción(es) sin pago. Las personas se conservan. No se puede deshacer.`)) return
    try { await acaFetch(`/api/academy/cursos/${c.id}`, { method: 'DELETE' }); setCursos((p) => (p || []).filter((x) => x.id !== c.id)); toast.success('Curso borrado') }
    catch (e) { toast.error(e instanceof Error ? e.message : 'No se pudo borrar') }
  }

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
          {[...cursos].sort((a, b) => Number(b.estado === 'publicado') - Number(a.estado === 'publicado') || (a.proxima_fecha || '9').localeCompare(b.proxima_fecha || '9') || (a.contenido?.banco?.nivel ?? 0) - (b.contenido?.banco?.nivel ?? 0)).map((c) => {
            const e = resolverEtapa(c.precios as Precio[], {})
            return (
              <div key={c.id} className="group relative">
              <Link href={`/academy/cursos/${c.id}`} className="bg-white rounded-xl border border-border p-5 pr-14 hover:border-accent/40 transition grid gap-3 sm:grid-cols-[1fr_auto] items-center">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="font-semibold truncate">{c.titulo}</h2>
                    <span className={`text-xs rounded-full px-2 py-0.5 font-medium ${COLOR[c.estado]}`}>{NOMBRE_ESTADO_CURSO[c.estado]}</span>
                    {c.contenido?.banco && <span className="text-xs rounded-full px-2 py-0.5 font-medium bg-violet-100 text-violet-800">Banco gratis · Nivel {c.contenido.banco.nivel} · {LINEA_BANCO[c.contenido.banco.linea]}</span>}
                  </div>
                  <p className="text-xs text-text-muted mt-1.5">
                    {c.proxima_fecha ? `Empieza ${fechaCorta(c.proxima_fecha)}` : 'Sin fecha'} · {e.vigente ? <>{e.vigente.nombre}: {Number(e.vigente.precio) === 0 ? 'Gratis' : dinero(Number(e.vigente.precio))} <Ayuda termino="etapa_precio" /></> : 'sin etapa de precio vigente'}
                  </p>
                </div>
                <div className="flex gap-5 text-center text-sm">
                  <div><b className="text-lg tabular-nums">{c.inscritos}</b><p className="text-xs text-text-muted">inscritos</p></div>
                  <div><b className="text-lg tabular-nums">{c.pagados}{c.cupo ? `/${c.cupo}` : ''}</b><p className="text-xs text-text-muted">pagados</p></div>
                  {c.gratis > 0 && <div><b className="text-lg tabular-nums">{c.gratis}{c.cupo ? `/${c.cupo}` : ''}</b><p className="text-xs text-text-muted">lugares gratis</p></div>}
                  {c.lista_espera > 0 && <div><b className="text-lg tabular-nums">{c.lista_espera}</b><p className="text-xs text-text-muted">en espera</p></div>}
                </div>
              </Link>
              {admin && <button onClick={() => borrar(c)} aria-label={`Borrar ${c.titulo}`} title="Borrar curso" className="absolute right-3 top-3 rounded-lg p-2 text-text-muted opacity-60 transition hover:bg-red-50 hover:text-red-600 hover:opacity-100 group-hover:opacity-100"><Trash2 size={16} /></button>}
              </div>
            )
          })}
          {!cursos.length && <p className="text-sm text-text-muted">Todavía no hay cursos.</p>}
        </div>
      )}
    </div>
  )
}
