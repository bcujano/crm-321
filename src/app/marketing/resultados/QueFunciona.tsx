'use client'

// «Qué está funcionando» (mejora continua, 2026-10-30): rendimiento real de lo publicado por las fábricas, por estilo y por etiqueta, y el
// veredicto de cada «Ads» a las 72 h. Los números son de Instagram (lib/marketing/rendimiento.ts); las conclusiones, cuentas sobre ellos.
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Loader2, RefreshCw } from 'lucide-react'
import ListaPro from '@/components/ListaPro'
import Ayuda from '@/components/Ayuda'
import { Lecturas } from '@/components/Lecturas'
import { acaFetch } from '@/lib/academy/cliente'
import { lecturasRendimiento } from '@/lib/lecturas-rendimiento'
import type { GrupoRendimiento, Rendimiento } from '@/lib/marketing/rendimiento'
import { FichaPieza } from '@/app/marketing/animaciones/FichaPieza'

const num = (x: number | null | undefined, d = 0) => (x == null ? '—' : x.toLocaleString('es-EC', { maximumFractionDigits: d }))
const VEREDICTO: Record<string, string> = { 'ganó': 'bg-emerald-100 text-emerald-800', 'no ganó': 'bg-red-100 text-red-700', empate: 'bg-amber-100 text-amber-800', esperando: 'bg-gray-100 text-gray-700', 'sin datos': 'bg-gray-100 text-gray-500' }

export function QueFunciona() {
  const [r, setR] = useState<Rendimiento | null>(null)
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(true)
  const [nombres, setNombres] = useState<Record<string, string>>({})
  const [ficha, setFicha] = useState('')
  const cargar = useCallback(async (refrescar = false) => {
    setCargando(true); setError('')
    try { setR(await acaFetch<Rendimiento>(`/api/marketing/rendimiento${refrescar ? '?refrescar=1' : ''}`)) } catch (e) { setError((e as Error).message) }
    setCargando(false)
  }, [])
  useEffect(() => { void cargar() }, [cargar])
  useEffect(() => {   // nombres de los estilos (la Biblioteca del estudio)
    acaFetch<{ items: { nombre: string; tipo: string; contenido: { id_estilo?: string } }[] }>('/api/marketing/estudio')
      .then((d) => setNombres(Object.fromEntries(d.items.filter((x) => x.tipo === 'estilo' && x.contenido.id_estilo).map((x) => [x.contenido.id_estilo!, x.nombre])))).catch(() => undefined)
  }, [])
  const nombre = useCallback((id: string) => (id === 'anterior' ? 'Motor anterior' : id === 'sin etiqueta' ? 'Sin etiqueta' : id === 'ads' ? 'Ads' : id === 'organico' ? 'Orgánico' : nombres[id] || id), [nombres])
  const lecturas = useMemo(() => (r ? lecturasRendimiento(r, nombre) : []), [r, nombre])

  const columnas = (conTipo: boolean) => [
    { id: 'clave', titulo: conTipo ? 'Etiqueta' : 'Estilo', render: (g: GrupoRendimiento) => <span>{nombre(g.clave)} <span className="text-[10px] text-text-muted">{g.tipo === 'carrusel' ? 'carrusel' : 'reel'}</span></span>, orden: (g: GrupoRendimiento) => nombre(g.clave) },
    { id: 'piezas', titulo: 'Publicadas', alinear: 'der' as const, render: (g: GrupoRendimiento) => <span className="tabular-nums">{g.piezas} <span className="text-[10px] text-text-muted">({g.medidas} medidas)</span></span>, orden: (g: GrupoRendimiento) => g.medidas },
    { id: 'vistas', titulo: <span className="inline-flex items-center gap-1">Vistas <Ayuda termino="mediana_rendimiento" lado="izquierda" /></span>, alinear: 'der' as const, render: (g: GrupoRendimiento) => <span className="tabular-nums font-medium">{num(g.vistas)}</span>, orden: (g: GrupoRendimiento) => g.vistas },
    { id: 'tiempo', titulo: 'Visto en promedio', alinear: 'der' as const, render: (g: GrupoRendimiento) => <span className="tabular-nums">{g.tiempo_s == null ? '—' : `${num(g.tiempo_s, 1)} s`}</span>, orden: (g: GrupoRendimiento) => g.tiempo_s },
    { id: 'guardados', titulo: 'Guardados por 100', alinear: 'der' as const, render: (g: GrupoRendimiento) => <span className="tabular-nums">{num(g.guardados100, 2)}</span>, orden: (g: GrupoRendimiento) => g.guardados100 },
    { id: 'envios', titulo: 'Envíos por 100', alinear: 'der' as const, render: (g: GrupoRendimiento) => <span className="tabular-nums">{num(g.envios100, 2)}</span>, orden: (g: GrupoRendimiento) => g.envios100 },
    { id: 'semaforo', titulo: 'Verdes / rojos', alinear: 'der' as const, render: (g: GrupoRendimiento) => <span className="tabular-nums"><span className="text-emerald-700">{g.verdes}</span> / <span className="text-red-600">{g.rojos}</span></span>, orden: (g: GrupoRendimiento) => g.verdes - g.rojos },
  ]

  return (
    <section className="bg-white rounded-xl border border-border p-5 mb-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-1.5 text-sm font-semibold">Qué está funcionando <Ayuda termino="que_funciona" /></h2>
        <button type="button" onClick={() => void cargar(true)} disabled={cargando} className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 text-xs hover:border-accent disabled:opacity-50">
          <RefreshCw size={12} className={cargando ? 'animate-spin' : ''} /> Recalcular</button>
      </div>
      {cargando && !r && <p className="py-6 text-center text-xs text-text-muted"><Loader2 className="mr-1 inline animate-spin" size={13} />Leyendo las métricas de Instagram de lo publicado (tarda unos 40 segundos)…</p>}
      {error && <p className="rounded-lg bg-red-50 p-3 text-xs text-red-700">{error}</p>}
      {r && (
        <div className="grid gap-4">
          <Lecturas items={lecturas} titulo="¿Qué hago con esto?" className="rounded-xl border border-border bg-white" />
          {r.errores.length > 0 && <p className="rounded-lg bg-amber-50 p-2 text-[11px] text-amber-800">{r.errores.join(' · ')}</p>}
          <div>
            <p className="mb-1 text-xs font-medium text-text-muted">Por estilo · últimos 90 días · mediana de lo que tiene más de 48 h y 100 de alcance</p>
            <ListaPro<GrupoRendimiento> id="rendimiento-estilos" items={r.porEstilo} clave={(g) => `${g.tipo}-${g.clave}`} buscar={(g) => nombre(g.clave)} nombrePlural="estilos"
              placeholderBuscar="Buscar estilo…" ordenInicial={{ columna: 'vistas', desc: true }} claseFila={(g) => (g.medidas < 3 ? 'text-text-muted' : '')} columnas={columnas(false)} />
          </div>
          <div>
            <p className="mb-1 text-xs font-medium text-text-muted">Por etiqueta</p>
            <ListaPro<GrupoRendimiento> id="rendimiento-etiquetas" items={r.porEtiqueta} clave={(g) => `${g.tipo}-${g.clave}`} buscar={(g) => nombre(g.clave)} nombrePlural="etiquetas"
              placeholderBuscar="Buscar…" ordenInicial={{ columna: 'vistas', desc: true }} columnas={columnas(true)} />
          </div>
          {r.ads.length > 0 && (
            <div>
              <p className="mb-1 flex items-center gap-1 text-xs font-medium text-text-muted">«Ads» en prueba: veredicto a las 72 h <Ayuda termino="veredicto_ads" /></p>
              <ul className="divide-y divide-border rounded-lg border border-border">
                {r.ads.map((a) => (
                  <li key={a.pieza.id} className="flex flex-wrap items-center gap-2 px-3 py-2 text-xs">
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${VEREDICTO[a.veredicto]}`}>{a.veredicto === 'esperando' ? `faltan ${a.faltan_h} h` : a.veredicto}</span>
                    <span className="min-w-0 flex-1 truncate">{a.pieza.tema}</span>
                    <span className="tabular-nums text-text-muted">{num(a.pieza.metricas?.vistas ?? a.pieza.metricas?.alcance)} {a.pieza.metricas?.vistas != null ? 'vistas' : 'alcance'} · {num(a.pieza.metricas?.guardados)} guardados · {num(a.pieza.metricas?.envios)} envíos</span>
                    <button type="button" onClick={() => setFicha(a.pieza.id)} className="text-accent hover:underline">Ficha</button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <p className="text-[10px] text-text-muted">Calculado {new Date(r.calculado).toLocaleString('es-EC', { timeZone: 'America/Guayaquil', dateStyle: 'short', timeStyle: 'short' })} con {r.piezas.length} publicaciones. El plan del mes usa este orden para rotar los estilos.</p>
        </div>
      )}
      {ficha && <FichaPieza id={ficha} cerrar={() => setFicha('')} />}
    </section>
  )
}
