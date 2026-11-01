'use client'

// Mapa de enlaces: todos los destinos públicos y cómo se conectan (lib/sitio/mapa.ts). Arriba el diagrama en tres columnas
// (por dónde entra la gente → páginas → dónde termina), abajo el árbol con lo publicado hoy en cada destino.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ExternalLink, Loader2 } from 'lucide-react'
import { Pills } from '@/components/ui'
import Ayuda from '@/components/Ayuda'
import { Lecturas } from '@/components/Lecturas'
import { getAuthHeaders } from '@/lib/auth-context'
import { lecturasMapa } from '@/lib/lecturas-sitio'
import type { Mapa as TMapa, Marca, Nodo } from '@/lib/sitio/mapa'

const COLOR: Record<Marca, string> = { '321': '#b4582b', '321 Cargotectura': '#1f6b45', Byron: '#23212c', AiUDA: '#6b4fd8', General: '#8a837a' }
const COLUMNAS: [Nodo['columna'], string][] = [['entrada', 'Por dónde entra la gente'], ['pagina', 'Páginas'], ['final', 'Dónde termina']]
const tarjeta = 'rounded-xl border border-border bg-white p-4'

export default function Mapa() {
  const [m, setM] = useState<TMapa | null>(null)
  const [error, setError] = useState('')
  const [marca, setMarca] = useState('todas')
  const [foco, setFoco] = useState<string | null>(null)
  const cargar = useCallback(async () => {
    try { const r = await fetch('/api/sitio?mapa=1', { headers: await getAuthHeaders() }); const j = await r.json(); if (!r.ok) throw new Error(j.error || 'Error'); setM(j) }
    catch (e) { setError(e instanceof Error ? e.message : 'Error') }
  }, [])
  useEffect(() => { cargar() }, [cargar])

  const nodos = useMemo(() => (m ? m.nodos.filter((n) => marca === 'todas' || n.marca === marca) : []), [m, marca])
  const ids = useMemo(() => new Set(nodos.map((n) => n.id)), [nodos])
  const enlaces = useMemo(() => (m ? m.enlaces.filter((e) => e.de !== e.a && ids.has(e.de) && ids.has(e.a)) : []), [m, ids])
  const lecturas = useMemo(() => (m ? lecturasMapa(m) : []), [m])

  // líneas del diagrama: se miden las tarjetas y se dibuja una curva de la salida de una a la entrada de la otra
  const caja = useRef<HTMLDivElement>(null)
  const refs = useRef(new Map<string, HTMLDivElement>())
  const [curvas, setCurvas] = useState<{ d: string; de: string; a: string; color: string }[]>([])
  const medir = useCallback(() => {
    const c = caja.current; if (!c) return; const b = c.getBoundingClientRect()
    setCurvas(enlaces.flatMap((e) => {
      const p = refs.current.get(e.de)?.getBoundingClientRect(), q = refs.current.get(e.a)?.getBoundingClientRect(); if (!p || !q) return []
      const x1 = p.right - b.left, y1 = p.top + p.height / 2 - b.top, x2 = q.left - b.left, y2 = q.top + q.height / 2 - b.top
      const mismo = Math.abs(x1 - (q.right - b.left)) < 4   // dentro de la misma columna: la curva sale y vuelve por la derecha
      const d = mismo ? `M${x1},${y1} C${x1 + 60},${y1} ${x1 + 60},${y2} ${q.right - b.left},${y2}` : `M${x1},${y1} C${(x1 + x2) / 2},${y1} ${(x1 + x2) / 2},${y2} ${x2},${y2}`
      const n = m!.nodos.find((x) => x.id === e.de)!
      return [{ d, de: e.de, a: e.a, color: COLOR[n.marca] }]
    }))
  }, [enlaces, m])
  useLayoutEffect(() => { medir(); addEventListener('resize', medir); return () => removeEventListener('resize', medir) }, [medir])

  if (error) return <p className="text-sm text-red-700">{error}</p>
  if (!m) return <div className="flex justify-center py-16"><Loader2 className="animate-spin text-accent" /></div>
  const marcas = ['todas', ...Array.from(new Set(m.nodos.map((n) => n.marca)))]
  const sale = (id: string) => m.enlaces.filter((e) => e.de === id && e.a !== id)
  const entra = (id: string) => m.enlaces.filter((e) => e.a === id && e.de !== id)
  const nombre = (id: string) => m.nodos.find((n) => n.id === id)?.nombre || id

  return (
    <div className="space-y-4">
      <p className="text-sm text-text-muted">Todos los destinos públicos que tiene el sistema y a dónde lleva cada uno, con lo publicado hoy. <Ayuda termino="mapa_enlaces" /></p>
      <Lecturas items={lecturas} />
      <div className="overflow-x-auto pb-1"><Pills items={marcas.map((x) => ({ id: x, label: x === 'todas' ? 'Todas las marcas' : x }))} value={marca} onChange={setMarca} /></div>

      <div className={`${tarjeta} overflow-x-auto`}>
        <div ref={caja} className="relative grid min-w-[860px] grid-cols-3 gap-x-24 gap-y-0">
          <svg className="pointer-events-none absolute inset-0 h-full w-full overflow-visible">
            {curvas.map((c, i) => { const on = !foco || c.de === foco || c.a === foco
              return <path key={i} d={c.d} fill="none" stroke={c.color} strokeWidth={on && foco ? 2.2 : 1.3} strokeOpacity={on ? .75 : .08} /> })}
          </svg>
          {COLUMNAS.map(([col, titulo]) => (
            <div key={col} className="space-y-2.5">
              <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-text-muted">{titulo}</div>
              {nodos.filter((n) => n.columna === col).map((n) => (
                <div key={n.id} ref={(el) => { if (el) refs.current.set(n.id, el); else refs.current.delete(n.id) }}
                  onMouseEnter={() => setFoco(n.id)} onMouseLeave={() => setFoco(null)}
                  className={`relative rounded-lg border bg-white px-3 py-2 text-sm transition ${foco && foco !== n.id && !enlaces.some((e) => (e.de === foco && e.a === n.id) || (e.a === foco && e.de === n.id)) ? 'opacity-40' : ''}`}
                  style={{ borderColor: COLOR[n.marca], borderLeftWidth: 4 }}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium">{n.nombre}</span>
                    {n.url && <a href={n.url} target="_blank" rel="noopener" className="text-text-muted hover:text-text" title="Abrir"><ExternalLink size={13} /></a>}
                  </div>
                  <div className="truncate font-mono text-[11px] text-text-muted">{n.ruta}</div>
                  <div className="mt-1 flex flex-wrap gap-1 text-[10px]">
                    <span className="rounded px-1.5 py-0.5 text-white" style={{ background: COLOR[n.marca] }}>{n.marca}</span>
                    {n.pixel === true && <span className="rounded bg-green-100 px-1.5 py-0.5 text-green-800">Mide visitas</span>}
                    {n.pixel === false && n.columna !== 'final' && <span className="rounded bg-amber-100 px-1.5 py-0.5 text-amber-800">No mide visitas</span>}
                    {n.items && <span className="rounded bg-slate-100 px-1.5 py-0.5 text-slate-700">{n.items.length} publicados</span>}
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className={tarjeta}>
        <h3 className="mb-3 text-sm font-semibold">Árbol de enlaces</h3>
        <ul className="divide-y divide-border">
          {nodos.map((n) => (
            <li key={n.id} className="py-2.5 text-sm">
              <div className="flex flex-wrap items-baseline gap-x-2">
                <span className="inline-block h-2 w-2 rounded-full" style={{ background: COLOR[n.marca] }} />
                <span className="font-medium">{n.nombre}</span><span className="font-mono text-[11px] text-text-muted">{n.ruta}</span>
              </div>
              <p className="ml-4 text-xs text-text-muted">{n.que} Se edita en: {n.fuente}.</p>
              {sale(n.id).length > 0 && <p className="ml-4 mt-1 text-xs"><span className="text-text-muted">Lleva a: </span>{sale(n.id).map((e, i) => <span key={i} className="mr-1.5 inline-block rounded bg-slate-100 px-1.5 py-0.5">{nombre(e.a)} <span className="text-text-muted">· {e.como}</span></span>)}</p>}
              {n.columna === 'pagina' && !entra(n.id).length && !['obra', 'admin'].includes(n.id) && !(n.items && !n.items.length) && <p className="ml-4 mt-1 text-xs text-amber-700">Ninguna otra página lleva aquí.</p>}
              {n.items && n.items.length > 0 && <details className="ml-4 mt-1 text-xs"><summary className="cursor-pointer text-text-muted">Ver los {n.items.length} publicados</summary>
                <ul className="mt-1 space-y-0.5">{n.items.map((x) => <li key={x.url}><a className="hover:underline" href={x.url} target="_blank" rel="noopener">{x.nombre}</a></li>)}</ul></details>}
            </li>
          ))}
        </ul>
        <p className="mt-3 text-[11px] text-text-muted">Leído {new Date(m.leido_at).toLocaleString('es-EC', { dateStyle: 'medium', timeStyle: 'short' })}.</p>
      </div>
    </div>
  )
}
