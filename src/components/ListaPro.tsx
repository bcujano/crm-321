'use client'

// Lista profesional reutilizable: búsqueda, filtros con conteo, agrupación, orden por columna, vista de tabla o de tarjetas, y la información clave a la vista
// sin tener que entrar a cada elemento. Se usa en Cursos, Ebooks, Landings, Catálogo… para que trabajar ahí sea ordenado y no una pila de tarjetas.
// Las preferencias (vista, agrupación, orden) se recuerdan por pantalla en este navegador.
import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { ArrowDown, ArrowUp, ChevronDown, ChevronRight, LayoutGrid, Rows3, Search, X } from 'lucide-react'

export interface ColumnaPro<T> {
  id: string; titulo: React.ReactNode
  render: (t: T) => React.ReactNode
  /** Valor para ordenar al tocar el encabezado (sin esto la columna no ordena). */
  orden?: (t: T) => string | number | null
  alinear?: 'izq' | 'der' | 'centro'
  /** Ancho CSS (ej. '120px'); sin valor, la columna se reparte. */
  ancho?: string
  ocultarMovil?: boolean
}
export interface FiltroPro<T> {
  id: string; titulo: string
  /** Valor del elemento para este filtro (null = no aplica / «Sin dato»). */
  valor: (t: T) => string | null
  etiqueta?: (v: string) => string
  /** Orden en que se muestran las opciones (las que no estén, al final alfabéticamente). */
  orden?: string[]
  /** Se muestra como botones con conteo (para el filtro principal) en vez de menú. */
  botones?: boolean
}
export interface AgruparPro<T> { id: string; titulo: string; valor: (t: T) => string; etiqueta?: (v: string) => string; orden?: string[] }

interface Props<T> {
  /** Identificador de la pantalla (para recordar preferencias). */
  id: string
  items: T[]
  clave: (t: T) => string
  buscar: (t: T) => string
  columnas: ColumnaPro<T>[]
  filtros?: FiltroPro<T>[]
  agrupar?: AgruparPro<T>[]
  agruparInicial?: string
  ordenInicial?: { columna: string; desc?: boolean }
  /** Enlace al abrir un elemento (toda la fila es clicable). */
  href?: (t: T) => string | null
  /** Tarjeta para la vista de tarjetas; sin esto la vista de tarjetas no se ofrece. */
  tarjeta?: (t: T) => React.ReactNode
  acciones?: (t: T) => React.ReactNode
  /** Al tocar la fila (fuera de botones y enlaces) se llama con el elemento: para abrir un panel de detalle. */
  alAbrir?: (t: T) => void
  /** Clases extra para la fila (ej. atenuar lo ya revisado). */
  claseFila?: (t: T) => string
  resumen?: (visibles: T[], todos: T[]) => React.ReactNode
  vacio?: string
  placeholderBuscar?: string
  nombrePlural?: string
  /** Vista con la que abre la primera vez (después se recuerda la que elija la persona). */
  vistaInicial?: 'tabla' | 'tarjetas'
}

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
const leer = (clave: string) => { try { return JSON.parse(localStorage.getItem(clave) || '{}') } catch { return {} } }

export default function ListaPro<T>({ id, items, clave, buscar, columnas, filtros = [], agrupar = [], agruparInicial = '', ordenInicial, href, tarjeta, acciones, alAbrir, claseFila, resumen, vacio = 'No hay nada que coincida.', placeholderBuscar = 'Buscar…', nombrePlural = 'elementos', vistaInicial = 'tabla' }: Props<T>) {
  const [q, setQ] = useState('')
  const [sel, setSel] = useState<Record<string, string>>({})
  const [vista, setVista] = useState<'tabla' | 'tarjetas'>(vistaInicial)
  const [grupo, setGrupo] = useState(agruparInicial)
  const [orden, setOrden] = useState<{ columna: string; desc: boolean } | null>(ordenInicial ? { columna: ordenInicial.columna, desc: !!ordenInicial.desc } : null)
  const [cerrados, setCerrados] = useState<Record<string, boolean>>({})
  useEffect(() => {
    const p = leer(`lista-${id}`)
    if (p.vista === 'tarjetas' || p.vista === 'tabla') setVista(p.vista)
    if (typeof p.grupo === 'string' && (p.grupo === '' || agrupar.some((a) => a.id === p.grupo))) setGrupo(p.grupo)
    if (p.orden && columnas.some((c) => c.id === p.orden.columna)) setOrden(p.orden)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])
  const guardar = (c: Record<string, unknown>) => { try { localStorage.setItem(`lista-${id}`, JSON.stringify({ ...leer(`lista-${id}`), ...c })) } catch { /* modo privado */ } }

  // Filtrado
  const pasa = (t: T, ignorar?: string) => {
    if (q.trim()) { const n = norm(buscar(t)); if (!norm(q).split(/\s+/).filter(Boolean).every((w) => n.includes(w))) return false }
    for (const f of filtros) { if (f.id === ignorar) continue; const s = sel[f.id]; if (s && (f.valor(t) ?? '__sin__') !== s) return false }
    return true
  }
  const visibles = useMemo(() => {
    const v = items.filter((t) => pasa(t))
    if (orden) {
      const col = columnas.find((c) => c.id === orden.columna)
      if (col?.orden) v.sort((a, b) => { const x = col.orden!(a), y = col.orden!(b); if (x == null && y == null) return 0; if (x == null) return 1; if (y == null) return -1; const r = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'es', { numeric: true }); return orden.desc ? -r : r })
    }
    return v
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, q, sel, orden])

  // Conteos de cada opción (respetando los demás filtros)
  const opciones = (f: FiltroPro<T>) => {
    const cuenta = new Map<string, number>()
    for (const t of items) { if (!pasa(t, f.id)) continue; const v = f.valor(t) ?? '__sin__'; cuenta.set(v, (cuenta.get(v) || 0) + 1) }
    const claves = [...cuenta.keys()].sort((a, b) => { const o = f.orden || []; const ia = o.indexOf(a), ib = o.indexOf(b); if (ia !== -1 || ib !== -1) return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib); if (a === '__sin__') return 1; if (b === '__sin__') return -1; return a.localeCompare(b, 'es') })
    return claves.map((v) => ({ v, n: cuenta.get(v) || 0, e: v === '__sin__' ? 'Sin dato' : f.etiqueta ? f.etiqueta(v) : v }))
  }
  const hayFiltros = !!q || Object.values(sel).some(Boolean)

  const grupos = useMemo(() => {
    const ag = agrupar.find((a) => a.id === grupo)
    if (!ag) return [{ clave: '', titulo: '', items: visibles }]
    const m = new Map<string, T[]>()
    for (const t of visibles) { const k = ag.valor(t) || '__sin__'; (m.get(k) || m.set(k, []).get(k)!).push(t) }
    const o = ag.orden || []
    return [...m.entries()].sort((a, b) => { const ia = o.indexOf(a[0]), ib = o.indexOf(b[0]); if (ia !== -1 || ib !== -1) return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib); if (a[0] === '__sin__') return 1; if (b[0] === '__sin__') return -1; return a[0].localeCompare(b[0], 'es') })
      .map(([k, v]) => ({ clave: k, titulo: k === '__sin__' ? 'Sin dato' : ag.etiqueta ? ag.etiqueta(k) : k, items: v }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visibles, grupo])

  const celda = (c: ColumnaPro<T>) => `px-3 py-2.5 ${c.alinear === 'der' ? 'text-right' : c.alinear === 'centro' ? 'text-center' : 'text-left'} ${c.ocultarMovil ? 'hidden md:table-cell' : ''}`
  const tocarColumna = (c: ColumnaPro<T>) => { if (!c.orden) return; const n = orden?.columna === c.id ? (orden.desc ? null : { columna: c.id, desc: true }) : { columna: c.id, desc: false }; setOrden(n); guardar({ orden: n }) }

  const iLink = columnas.findIndex((c) => c.id !== 'sel')
  const Fila = ({ t }: { t: T }) => {
    const h = href?.(t)
    return (
      <tr className={`border-t border-border/70 transition hover:bg-surface-alt/60 ${alAbrir ? 'cursor-pointer' : ''} ${claseFila?.(t) || ''}`}
        onClick={alAbrir ? (e) => { if (!(e.target as HTMLElement).closest('button,a,input,select,textarea')) alAbrir(t) } : undefined}>
        {columnas.map((c, i) => (
          <td key={c.id} className={`${celda(c)} align-middle`}>
            {i === iLink && h ? <Link href={h} className="block">{c.render(t)}</Link> : c.render(t)}
          </td>
        ))}
        {acciones && <td className="px-2 py-2.5 text-right">{acciones(t)}</td>}
      </tr>
    )
  }

  const principal = filtros.find((f) => f.botones)
  const otros = filtros.filter((f) => !f.botones)

  return (
    <div className="grid gap-3">
      {resumen && <div>{resumen(visibles, items)}</div>}

      <div className="rounded-xl border border-border bg-white p-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[220px] flex-1">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholderBuscar} className="w-full rounded-lg border border-border bg-white py-2 pl-9 pr-8 text-sm focus:outline-none focus:ring-2 focus:ring-accent/20" aria-label="Buscar" />
            {q && <button onClick={() => setQ('')} aria-label="Borrar búsqueda" className="absolute right-2 top-1/2 -translate-y-1/2 text-text-muted"><X size={14} /></button>}
          </div>
          {otros.map((f) => (
            <select key={f.id} value={sel[f.id] || ''} onChange={(e) => setSel({ ...sel, [f.id]: e.target.value })} aria-label={f.titulo} className={`rounded-lg border px-2.5 py-2 text-sm ${sel[f.id] ? 'border-accent bg-accent/5 text-accent' : 'border-border bg-white text-text-muted'}`}>
              <option value="">{f.titulo}: todos</option>
              {opciones(f).map((o) => <option key={o.v} value={o.v}>{o.e} ({o.n})</option>)}
            </select>
          ))}
          {agrupar.length > 0 && (
            <select value={grupo} onChange={(e) => { setGrupo(e.target.value); guardar({ grupo: e.target.value }); setCerrados({}) }} aria-label="Agrupar por" className="rounded-lg border border-border bg-white px-2.5 py-2 text-sm text-text-muted">
              <option value="">Sin agrupar</option>
              {agrupar.map((a) => <option key={a.id} value={a.id}>Agrupar por {a.titulo.toLowerCase()}</option>)}
            </select>
          )}
          {tarjeta && (
            <div className="inline-flex rounded-lg border border-border p-0.5" role="group" aria-label="Vista">
              <button onClick={() => { setVista('tabla'); guardar({ vista: 'tabla' }) }} aria-pressed={vista === 'tabla'} title="Tabla" className={`rounded-md p-1.5 ${vista === 'tabla' ? 'bg-primary text-white' : 'text-text-muted'}`}><Rows3 size={15} /></button>
              <button onClick={() => { setVista('tarjetas'); guardar({ vista: 'tarjetas' }) }} aria-pressed={vista === 'tarjetas'} title="Tarjetas" className={`rounded-md p-1.5 ${vista === 'tarjetas' ? 'bg-primary text-white' : 'text-text-muted'}`}><LayoutGrid size={15} /></button>
            </div>
          )}
        </div>
        {principal && (
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            <button onClick={() => setSel({ ...sel, [principal.id]: '' })} className={`rounded-full border px-3 py-1 text-xs font-medium ${!sel[principal.id] ? 'border-primary bg-primary text-white' : 'border-border text-text-muted hover:text-text'}`}>Todos ({items.filter((t) => pasa(t, principal.id)).length})</button>
            {opciones(principal).map((o) => <button key={o.v} onClick={() => setSel({ ...sel, [principal.id]: sel[principal.id] === o.v ? '' : o.v })} className={`rounded-full border px-3 py-1 text-xs font-medium ${sel[principal.id] === o.v ? 'border-primary bg-primary text-white' : 'border-border text-text-muted hover:text-text'}`}>{o.e} ({o.n})</button>)}
          </div>
        )}
        <div className="mt-2 flex items-center justify-between text-xs text-text-muted">
          <span>Mostrando <b className="text-text">{visibles.length}</b> de {items.length} {nombrePlural}</span>
          {hayFiltros && <button onClick={() => { setQ(''); setSel({}) }} className="text-accent underline">Quitar filtros</button>}
        </div>
      </div>

      {visibles.length === 0 ? <p className="rounded-xl border border-dashed border-border bg-white p-8 text-center text-sm text-text-muted">{items.length ? vacio : `Todavía no hay ${nombrePlural}.`}</p> : vista === 'tarjetas' && tarjeta ? (
        <div className="grid gap-5">
          {grupos.map((g) => (
            <div key={g.clave || 'todos'}>
              {g.titulo && <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-text-muted">{g.titulo} <span className="font-normal">({g.items.length})</span></h3>}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">{g.items.map((t) => <div key={clave(t)} className="min-w-0">{tarjeta(t)}</div>)}</div>
            </div>
          ))}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-white">
          <table className="w-full text-sm">
            <thead className="sticky top-0 z-10 bg-surface-alt/90 backdrop-blur">
              <tr className="text-[11px] uppercase tracking-wider text-text-muted">
                {columnas.map((c) => (
                  <th key={c.id} style={c.ancho ? { width: c.ancho } : undefined} className={`${celda(c)} font-semibold`} aria-sort={orden?.columna === c.id ? (orden.desc ? 'descending' : 'ascending') : 'none'}>
                    {c.orden ? <button onClick={() => tocarColumna(c)} className="inline-flex items-center gap-1 hover:text-text">{c.titulo}{orden?.columna === c.id && (orden.desc ? <ArrowDown size={11} /> : <ArrowUp size={11} />)}</button> : c.titulo}
                  </th>
                ))}
                {acciones && <th className="w-10" />}
              </tr>
            </thead>
            <tbody>
              {grupos.map((g) => (
                <GrupoFilas key={g.clave || 'todos'} titulo={g.titulo} n={g.items.length} cols={columnas.length + (acciones ? 1 : 0)} cerrado={!!cerrados[g.clave]} alternar={() => setCerrados({ ...cerrados, [g.clave]: !cerrados[g.clave] })}>
                  {g.items.map((t) => <Fila key={clave(t)} t={t} />)}
                </GrupoFilas>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

function GrupoFilas({ titulo, n, cols, cerrado, alternar, children }: { titulo: string; n: number; cols: number; cerrado: boolean; alternar: () => void; children: React.ReactNode }) {
  return (
    <>
      {titulo && (
        <tr className="border-t border-border bg-surface-alt/50">
          <td colSpan={cols} className="px-3 py-1.5"><button onClick={alternar} className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-text-muted">{cerrado ? <ChevronRight size={13} /> : <ChevronDown size={13} />}{titulo} <span className="font-normal">({n})</span></button></td>
        </tr>
      )}
      {!cerrado && children}
    </>
  )
}
