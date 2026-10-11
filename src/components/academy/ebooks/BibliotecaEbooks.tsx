'use client'

// Biblioteca de ebooks: todos los ebooks de Academy en una sola lista de trabajo (los de cada curso y los creados en el Estudio), con sus archivos y su estado de negocio a la vista.
// Se busca, se filtra, se agrupa y se ordena; no hace falta entrar a cada libro para saber en qué va.
import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { ExternalLink, Loader2 } from 'lucide-react'
import { Kpi } from '@/components/ui'
import ListaPro, { type AgruparPro, type ColumnaPro, type FiltroPro } from '@/components/ListaPro'
import { acaFetch, fechaCorta } from '@/lib/academy/cliente'
import { dinero } from '@/lib/academy/precios'

interface Negocio { producto_id: string; publicaciones: number; unidades: number; neto: number; utilidad: number }
interface Archivo { nombre: string; url: string; bytes: number }
interface DeCurso { curso_id: string; titulo: string; nivel: number | null; nivel_nombre: string | null; paginas: number | null; creado: string; archivos: Archivo[]; negocio: Negocio | null }
interface DeEstudio { id: string; titulo: string; estado: string; nivel: number | null; nivel_nombre: string | null; paginas: number | null; archivos: Archivo[]; costo_ia_usd: number; actualizado: string; negocio: Negocio | null }
interface Datos { cursos: DeCurso[]; estudio: DeEstudio[]; hay_negocio: boolean; hay_estudio: boolean }

interface Fila {
  clave: string; origen: 'curso' | 'estudio'; titulo: string; estado: string; nivel: string | null; paginas: number | null; fecha: string | null; archivos: Archivo[]
  ia: number | null; negocio: Negocio | null; abrir: string
}
const NOMBRE_ESTADO: Record<string, string> = { idea: 'Idea', esquema: 'Esquema', datos: 'Investigación', redaccion: 'Redacción', listo: 'Listo' }
const COLOR_ESTADO: Record<string, string> = { idea: 'bg-gray-100 text-gray-700', esquema: 'bg-sky-100 text-sky-800', datos: 'bg-violet-100 text-violet-800', redaccion: 'bg-amber-100 text-amber-800', listo: 'bg-emerald-100 text-emerald-800' }
const ESTADOS = ['listo', 'redaccion', 'datos', 'esquema', 'idea']
const sinExt = (n: string) => n.replace(/ · .*/, '')

export default function BibliotecaEbooks({ irA }: { irA: (tab: 'crear' | 'negocio', libro?: string) => void }) {
  const [d, setD] = useState<Datos | null>(null)
  const [error, setError] = useState('')
  useEffect(() => { acaFetch<Datos>('/api/academy/ebooks').then(setD).catch((e) => setError(e.message)) }, [])

  const filas: Fila[] = useMemo(() => {
    if (!d) return []
    return [
      ...d.cursos.map((c): Fila => ({ clave: `c-${c.curso_id}`, origen: 'curso', titulo: c.titulo, estado: 'listo', nivel: c.nivel_nombre, paginas: c.paginas, fecha: c.creado, archivos: c.archivos, ia: null, negocio: c.negocio, abrir: `/academy/cursos/${c.curso_id}` })),
      ...d.estudio.map((l): Fila => ({ clave: `e-${l.id}`, origen: 'estudio', titulo: l.titulo, estado: l.estado, nivel: l.nivel_nombre, paginas: l.paginas, fecha: l.actualizado, archivos: l.archivos, ia: l.costo_ia_usd, negocio: l.negocio, abrir: l.id })),
    ]
  }, [d])

  const abrirFila = (f: Fila) => (f.origen === 'curso' ? null : f.abrir)
  const columnas: ColumnaPro<Fila>[] = useMemo(() => [
    { id: 'titulo', titulo: 'Ebook', orden: (f) => f.titulo.toLowerCase(), render: (f) => <div className="min-w-[220px]"><p className="font-medium leading-snug">{f.titulo}</p><p className="mt-0.5 text-xs text-text-muted">{f.origen === 'curso' ? 'Ebook de un curso' : 'Creado en el Estudio'}</p></div> },
    { id: 'estado', titulo: 'Estado', orden: (f) => ESTADOS.indexOf(f.estado), render: (f) => <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${COLOR_ESTADO[f.estado]}`}>{NOMBRE_ESTADO[f.estado] || f.estado}</span> },
    { id: 'nivel', titulo: 'Nivel', orden: (f) => f.nivel, ocultarMovil: true, render: (f) => <span className="text-xs">{f.nivel || '—'}</span> },
    { id: 'paginas', titulo: 'Páginas', alinear: 'der', orden: (f) => f.paginas, ocultarMovil: true, render: (f) => <span className="text-xs tabular-nums">{f.paginas ?? '—'}</span> },
    { id: 'archivos', titulo: 'Archivos', render: (f) => (f.archivos.length ? <div className="flex max-w-[260px] flex-wrap gap-x-3 gap-y-0.5">{f.archivos.slice(0, 4).map((a) => <a key={a.url} href={a.url} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} className="inline-flex items-center gap-0.5 text-xs text-accent underline">{sinExt(a.nombre).slice(0, 22)}<ExternalLink size={9} /></a>)}</div> : <span className="text-xs text-text-muted">Sin archivos</span>) },
    { id: 'negocio', titulo: 'Negocio', orden: (f) => f.negocio?.utilidad ?? null, render: (f) => (!d?.hay_negocio ? <span className="text-xs text-text-muted">—</span> : !f.negocio ? <button className="text-xs text-text-muted underline" onClick={() => irA('negocio')}>Sin registrar</button> : <span className="whitespace-nowrap text-xs">{f.negocio.publicaciones} publ. · {f.negocio.unidades} vendidos · <b>{dinero(f.negocio.neto)}</b></span>) },
    { id: 'fecha', titulo: 'Actualizado', orden: (f) => f.fecha, ocultarMovil: true, render: (f) => <span className="whitespace-nowrap text-xs">{fechaCorta(f.fecha)}</span> },
  ], [d, irA])
  const filtros: FiltroPro<Fila>[] = useMemo(() => [
    { id: 'origen', titulo: 'Origen', botones: true, valor: (f) => f.origen, etiqueta: (v) => (v === 'curso' ? 'De cursos' : 'Del Estudio') },
    { id: 'estado', titulo: 'Estado', valor: (f) => f.estado, etiqueta: (v) => NOMBRE_ESTADO[v] || v, orden: ESTADOS },
    { id: 'nivel', titulo: 'Nivel', valor: (f) => f.nivel },
    { id: 'archivos', titulo: 'Archivos', valor: (f) => (f.archivos.length ? 'con' : 'sin'), etiqueta: (v) => (v === 'con' ? 'Con archivos' : 'Sin archivos') },
    { id: 'negocio', titulo: 'Negocio', valor: (f) => (f.negocio ? (f.negocio.unidades > 0 ? 'vende' : 'publicado') : 'sin'), etiqueta: (v) => (v === 'vende' ? 'Con ventas' : v === 'publicado' ? 'Publicado, sin ventas' : 'Sin registrar') },
  ], [])
  const agrupar: AgruparPro<Fila>[] = useMemo(() => [
    { id: 'origen', titulo: 'Origen', valor: (f) => f.origen, etiqueta: (v) => (v === 'curso' ? 'De cursos' : 'Del Estudio') },
    { id: 'estado', titulo: 'Estado', valor: (f) => f.estado, etiqueta: (v) => NOMBRE_ESTADO[v] || v, orden: ESTADOS },
    { id: 'nivel', titulo: 'Nivel', valor: (f) => f.nivel || '' },
  ], [])

  if (error) return <p className="text-sm text-red-600">{error}</p>
  if (!d) return <div className="flex h-32 items-center justify-center"><Loader2 className="animate-spin text-accent" /></div>
  const sinEstudio = !d.hay_estudio
  return (
    <div className="grid gap-4">
      <p className="max-w-2xl text-sm text-text-muted">Todos tus ebooks en un solo lugar: los que se generan dentro de cada curso (pestaña Ebooks del curso) y los que creas desde cero en «Crear libro».</p>
      {sinEstudio && <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">Falta aplicar la migración 049 para ver los libros del Estudio.</p>}
      <ListaPro<Fila>
        id="academy-ebooks-biblioteca" items={filas} clave={(f) => f.clave} nombrePlural="ebooks" placeholderBuscar="Buscar ebook…"
        buscar={(f) => `${f.titulo} ${f.nivel || ''} ${NOMBRE_ESTADO[f.estado] || ''} ${f.origen === 'curso' ? 'curso' : 'estudio'}`}
        columnas={columnas} filtros={filtros} agrupar={agrupar} agruparInicial="origen" ordenInicial={{ columna: 'fecha', desc: true }}
        href={(f) => (f.origen === 'curso' ? f.abrir : `/academy/ebooks?tab=crear&libro=${f.abrir}`)}
        resumen={(v) => (
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Kpi label="Ebooks en la vista" value={v.length} hint={`${v.filter((f) => f.origen === 'curso').length} de cursos · ${v.filter((f) => f.origen === 'estudio').length} del Estudio`} />
            <Kpi label="Listos para vender" value={v.filter((f) => f.estado === 'listo' && f.archivos.length).length} hint="Con archivos generados" />
            <Kpi label="Con ventas" value={v.filter((f) => (f.negocio?.unidades || 0) > 0).length} hint={`${v.reduce((a, f) => a + (f.negocio?.unidades || 0), 0)} unidades vendidas`} />
            <Kpi label="Te dejaron" value={dinero(v.reduce((a, f) => a + (f.negocio?.neto || 0), 0))} hint="Neto de las ventas de la vista" />
          </div>)}
        tarjeta={(f) => (
          <div className="h-full rounded-xl border border-border bg-white p-4">
            <div className="flex items-start justify-between gap-2"><p className="font-medium leading-snug">{f.titulo}</p><span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${COLOR_ESTADO[f.estado]}`}>{NOMBRE_ESTADO[f.estado] || f.estado}</span></div>
            <p className="mt-1 text-xs text-text-muted">{f.origen === 'curso' ? 'Ebook de un curso' : 'Creado en el Estudio'}{f.nivel ? ` · ${f.nivel}` : ''}{f.paginas ? ` · ${f.paginas} páginas` : ''}</p>
            <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1">{f.archivos.slice(0, 5).map((a) => <a key={a.url} href={a.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 text-xs text-accent underline">{sinExt(a.nombre).slice(0, 24)}<ExternalLink size={9} /></a>)}</div>
            <div className="mt-3 flex gap-2">{f.origen === 'curso' ? <Link href={f.abrir} className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium">Abrir el curso</Link> : <button className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium" onClick={() => irA('crear', abrirFila(f) || undefined)}>Abrir</button>}<button className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium" onClick={() => irA('negocio')}>Ver en el negocio</button></div>
          </div>)}
      />
    </div>
  )
}
