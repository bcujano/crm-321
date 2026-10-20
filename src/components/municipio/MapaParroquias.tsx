'use client'

// Mapa de las 65 parroquias del Distrito Metropolitano de Quito (SVG propio, sin Google Maps: no gasta cuota y carga al instante).
// Se colorea por lo que elijas: población, densidad, lotes de reciclaje, metros de reciclaje o tus predios marcados. Un clic elige la parroquia para la búsqueda.
import { useEffect, useMemo, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { acaFetch } from '@/lib/academy/cliente'

interface Parroquia { clave: string; nombre: string; tipo: string; zonal: string; poblacion: number; superficie_ha: number; densidad: number | null; reciclaje: { n: number; m2: number }; geometria: { type: string; coordinates: any } }
type Capa = 'poblacion' | 'densidad' | 'reciclaje' | 'reciclaje_m2' | 'marcados'
const CAPAS: { id: Capa; nombre: string }[] = [
  { id: 'reciclaje', nombre: 'Lotes de reciclaje' }, { id: 'reciclaje_m2', nombre: 'Metros de reciclaje' }, { id: 'marcados', nombre: 'Mis predios marcados' },
  { id: 'poblacion', nombre: 'Población' }, { id: 'densidad', nombre: 'Densidad (hab/ha)' },
]
const num = (n: number) => n.toLocaleString('es-EC')
const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().trim()

/** Anillos de un Polygon o MultiPolygon como lista de listas de [lon, lat]. */
const anillos = (g: Parroquia['geometria']): number[][][] => (g.type === 'MultiPolygon' ? (g.coordinates as number[][][][]).flat() : (g.coordinates as number[][][]))

export default function MapaParroquias({ marcadosPorParroquia, seleccionada, alElegir }: { marcadosPorParroquia: Record<string, number>; seleccionada: string; alElegir: (nombre: string) => void }) {
  const [datos, setDatos] = useState<Parroquia[] | null>(null)
  const [error, setError] = useState('')
  const [capa, setCapa] = useState<Capa>('reciclaje')
  const [hover, setHover] = useState<Parroquia | null>(null)

  useEffect(() => { acaFetch<{ parroquias: Parroquia[] }>('/api/municipio/parroquias').then((d) => setDatos(d.parroquias)).catch((e) => setError(e.message)) }, [])

  const valor = (p: Parroquia) => capa === 'poblacion' ? p.poblacion : capa === 'densidad' ? p.densidad || 0 : capa === 'reciclaje' ? p.reciclaje.n : capa === 'reciclaje_m2' ? p.reciclaje.m2 : marcadosPorParroquia[p.clave] || 0
  const { trazos, ancho, alto, maximo } = useMemo(() => {
    if (!datos) return { trazos: [], ancho: 600, alto: 700, maximo: 1 }
    let minX = 180, maxX = -180, minY = 90, maxY = -90
    for (const p of datos) for (const a of anillos(p.geometria)) for (const [x, y] of a) { if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y }
    const k = Math.cos(((minY + maxY) / 2) * Math.PI / 180)   // corrige el ancho por la latitud
    const W = 640, esc = W / ((maxX - minX) * k), H = (maxY - minY) * esc
    const d = (p: Parroquia) => anillos(p.geometria).map((a) => 'M' + a.map(([x, y]) => `${((x - minX) * k * esc).toFixed(1)},${((maxY - y) * esc).toFixed(1)}`).join('L') + 'Z').join('')
    return { trazos: datos.map((p) => ({ p, d: d(p) })), ancho: W, alto: H, maximo: 1 }
  }, [datos])

  const maxVal = useMemo(() => Math.max(1, ...(datos || []).map(valor)), [datos, capa, marcadosPorParroquia]) // eslint-disable-line react-hooks/exhaustive-deps
  const relleno = (p: Parroquia) => { const v = valor(p); if (!v) return '#f1f5f9'; const t = Math.pow(v / maxVal, 0.55); return `rgba(232,80,28,${(0.12 + 0.78 * t).toFixed(2)})` }
  void maximo

  if (error) return <p className="text-sm text-red-600">{error}</p>
  if (!datos) return <p className="inline-flex items-center gap-2 text-sm text-text-muted"><Loader2 size={14} className="animate-spin" /> Cargando el mapa de parroquias…</p>

  return (
    <div className="rounded-xl border border-border bg-white p-4">
      <div className="mb-3 flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-xs text-text-muted">Colorear por:</span>
        {CAPAS.map((c) => <button key={c.id} onClick={() => setCapa(c.id)} className={`rounded-full border px-3 py-1 text-xs font-medium ${capa === c.id ? 'border-primary bg-primary text-white' : 'border-border text-text-muted hover:text-text'}`}>{c.nombre}</button>)}
      </div>
      <div className="grid items-start gap-4 lg:grid-cols-[1fr_260px]">
        <svg viewBox={`0 0 ${ancho} ${alto}`} className="max-h-[560px] w-full" role="img" aria-label="Mapa de las parroquias de Quito">
          {trazos.map(({ p, d }) => (
            <path key={p.clave + p.tipo} d={d} fill={relleno(p)} stroke={seleccionada && norm(seleccionada) === p.clave ? '#0f172a' : '#94a3b8'} strokeWidth={seleccionada && norm(seleccionada) === p.clave ? 2.2 : 0.7}
              className="cursor-pointer transition-opacity hover:opacity-80" onMouseEnter={() => setHover(p)} onMouseLeave={() => setHover(null)} onClick={() => alElegir(seleccionada && norm(seleccionada) === p.clave ? '' : p.nombre)}>
              <title>{p.nombre}</title>
            </path>
          ))}
        </svg>
        <div className="text-sm">
          {(() => { const p = hover || datos.find((x) => seleccionada && norm(seleccionada) === x.clave); return p ? (
            <div className="grid gap-1 rounded-lg border border-border bg-surface/50 p-3">
              <p className="font-semibold">{p.nombre} <span className="text-xs font-normal text-text-muted">· {p.tipo} · {p.zonal}</span></p>
              <p className="text-xs">Población: <b>{num(p.poblacion)}</b> · {num(p.superficie_ha)} ha · {p.densidad != null ? `${num(p.densidad)} hab/ha` : '—'}</p>
              <p className="text-xs">Lotes de reciclaje: <b>{num(p.reciclaje.n)}</b> ({num(p.reciclaje.m2)} m²)</p>
              <p className="text-xs">Tus predios marcados: <b>{num(marcadosPorParroquia[p.clave] || 0)}</b></p>
              <p className="text-[11px] text-text-muted">{seleccionada && norm(seleccionada) === p.clave ? 'Seleccionada para la búsqueda. Clic para quitarla.' : 'Clic para buscar solo en esta parroquia.'}</p>
            </div>) : <p className="rounded-lg border border-dashed border-border p-3 text-xs text-text-muted">Pasa el cursor por una parroquia para ver su ficha. Haz clic para filtrar la búsqueda por ella. Más oscuro = más.</p> })()}
          <p className="mt-2 text-[11px] text-text-muted">Fuente: GeoQuito (contornos, población 2026 y lotes de reciclaje junio 2025). Contornos simplificados.</p>
        </div>
      </div>
    </div>
  )
}
