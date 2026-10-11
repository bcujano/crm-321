'use client'

// Biblioteca de ebooks: todos los ebooks de Academy en un solo lugar (los de cada curso y los creados en el Estudio) con sus archivos y su estado de negocio.
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ExternalLink, Loader2 } from 'lucide-react'
import { acaFetch } from '@/lib/academy/cliente'
import { dinero } from '@/lib/academy/precios'

interface Negocio { producto_id: string; publicaciones: number; unidades: number; neto: number; utilidad: number }
interface Archivo { nombre: string; url: string; bytes: number }
interface DeCurso { curso_id: string; titulo: string; nivel_nombre: string | null; paginas: number | null; creado: string; archivos: Archivo[]; negocio: Negocio | null }
interface DeEstudio { id: string; titulo: string; estado: string; nivel_nombre: string | null; paginas: number | null; archivos: Archivo[]; costo_ia_usd: number; negocio: Negocio | null }
interface Datos { cursos: DeCurso[]; estudio: DeEstudio[]; hay_negocio: boolean; hay_estudio: boolean }

const estadoNegocio = (n: Negocio | null, hay: boolean) => {
  if (!hay) return <span className="text-text-muted">Falta la migración 048</span>
  if (!n) return <span className="text-text-muted">Sin registrar en el negocio</span>
  return <span>{n.publicaciones} publicación{n.publicaciones === 1 ? '' : 'es'} · {n.unidades} vendidos · te dejó {dinero(n.neto)}</span>
}

export default function BibliotecaEbooks({ irA }: { irA: (tab: 'crear' | 'negocio', libro?: string) => void }) {
  const [d, setD] = useState<Datos | null>(null)
  const [error, setError] = useState('')
  useEffect(() => { acaFetch<Datos>('/api/academy/ebooks').then(setD).catch((e) => setError(e.message)) }, [])
  if (error) return <p className="text-sm text-red-600">{error}</p>
  if (!d) return <div className="flex h-32 items-center justify-center"><Loader2 className="animate-spin text-accent" /></div>
  const total = d.cursos.length + d.estudio.length
  return (
    <div className="grid gap-5">
      <p className="max-w-2xl text-sm text-text-muted">Todos tus ebooks en un solo lugar: los que se generan dentro de cada curso (pestaña Ebooks del curso) y los que creas desde cero en «Crear libro». {total === 0 && 'Todavía no hay ninguno.'}</p>
      {d.cursos.length > 0 && (
        <div className="grid gap-3">
          <h3 className="text-sm font-semibold">De tus cursos</h3>
          {d.cursos.map((c) => (
            <div key={c.curso_id} className="rounded-xl border border-border bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div><p className="text-sm font-semibold">{c.titulo}</p><p className="text-xs text-text-muted">{c.nivel_nombre ? `Nivel ${c.nivel_nombre}` : ''}{c.paginas ? ` · ${c.paginas} páginas` : ''} · {estadoNegocio(c.negocio, d.hay_negocio)}</p></div>
                <div className="flex gap-2"><Link href={`/academy/cursos/${c.curso_id}`} className="rounded-lg border border-border bg-white px-3 py-1.5 text-xs font-medium">Abrir el curso</Link><button className="rounded-lg border border-border bg-white px-3 py-1.5 text-xs font-medium" onClick={() => irA('negocio')}>Ver en el negocio</button></div>
              </div>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">{c.archivos.map((a) => <a key={a.url} href={a.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-accent underline">{a.nombre.replace(/ · .*/, '')}<ExternalLink size={10} /></a>)}</div>
            </div>
          ))}
        </div>
      )}
      <div className="grid gap-3">
        <div className="flex items-center justify-between gap-3"><h3 className="text-sm font-semibold">Creados desde cero (Estudio)</h3><button className="rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-white" onClick={() => irA('crear')}>Crear libro</button></div>
        {!d.hay_estudio ? <p className="text-xs text-text-muted">Falta aplicar la migración 049.</p> : d.estudio.length === 0 ? <p className="text-sm text-text-muted">Todavía no has creado ninguno.</p> : d.estudio.map((l) => (
          <div key={l.id} className="rounded-xl border border-border bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div><p className="text-sm font-semibold">{l.titulo}</p><p className="text-xs text-text-muted">{l.nivel_nombre ? `Nivel ${l.nivel_nombre} · ` : ''}{l.estado === 'listo' ? 'Listo' : l.estado}{l.paginas ? ` · ${l.paginas} páginas` : ''} · IA {dinero(l.costo_ia_usd)} · {estadoNegocio(l.negocio, d.hay_negocio)}</p></div>
              <div className="flex gap-2"><button className="rounded-lg border border-border bg-white px-3 py-1.5 text-xs font-medium" onClick={() => irA('crear', l.id)}>Abrir</button><button className="rounded-lg border border-border bg-white px-3 py-1.5 text-xs font-medium" onClick={() => irA('negocio')}>Ver en el negocio</button></div>
            </div>
            {l.archivos.length > 0 && <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">{l.archivos.map((a) => <a key={a.url} href={a.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-accent underline">{a.nombre.replace(/ · .*/, '')}<ExternalLink size={10} /></a>)}</div>}
          </div>
        ))}
      </div>
    </div>
  )
}
