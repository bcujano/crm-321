'use client'

// Métricas de cada pieza (Byron, 2026-11-11: «las métricas de cada reel deberían estar en algún lado en tiempo real… una gráfica con los números
// de los mejores y la media… métricas de historias debe existir de ley»). Lee lo guardado (SQL 108, cron cada 6 h); «Medir ahora» lo actualiza.
import { useCallback, useEffect, useMemo, useState } from 'react'
import { ExternalLink, Loader2, RefreshCw } from 'lucide-react'
import { Bar, BarChart, Cell, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import ListaPro from '@/components/ListaPro'
import Ayuda from '@/components/Ayuda'
import { Lecturas } from '@/components/Lecturas'
import { acaFetch } from '@/lib/academy/cliente'
import { lecturasMetricasPiezas, madura, mediana, type PiezaMedida } from '@/lib/lecturas-metricas-piezas'

interface Respuesta { marcas: { nombre: string; ig: string; cuenta: string }[]; cuenta?: string; piezas: PiezaMedida[]; falta_sql?: boolean; error?: string }
const TIPOS = [{ id: 'reel', nombre: 'Reels' }, { id: 'carrusel', nombre: 'Carruseles' }, { id: 'imagen', nombre: 'Imágenes' }, { id: 'historia', nombre: 'Historias' }]
const num = (x: number | null | undefined, d = 0) => (x == null ? '—' : x.toLocaleString('es-EC', { maximumFractionDigits: d }))
const fecha = (iso: string | null) => (iso ? new Date(iso).toLocaleString('es-EC', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—')

export function MetricasPiezas() {
  const [r, setR] = useState<Respuesta | null>(null)
  const [cuenta, setCuenta] = useState('')
  const [tipo, setTipo] = useState('reel')
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const cargar = useCallback(async (medir = false) => {
    setCargando(true); setError('')
    try { setR(await acaFetch<Respuesta>(`/api/marketing/metricas-piezas?${new URLSearchParams({ ...(cuenta ? { cuenta } : {}), ...(medir ? { medir: '1' } : {}) })}`)) }
    catch (e) { setError((e as Error).message) }
    setCargando(false)
  }, [cuenta])
  useEffect(() => { void cargar() }, [cargar])

  const piezas = useMemo(() => (r?.piezas || []).filter((p) => p.tipo === tipo), [r, tipo])
  const med = useMemo(() => mediana(piezas.filter((p) => tipo === 'historia' || madura(p)).map((p) => p.alcance)), [piezas, tipo])
  const grafica = useMemo(() => [...piezas].filter((p) => p.alcance != null).reverse().map((p) => ({ id: p.media_id, f: p.publicado_at?.slice(5, 10) || '', alcance: p.alcance || 0, enlace: p.enlace })), [piezas])
  const mejor = useMemo(() => [...piezas].sort((a, b) => (b.alcance ?? -1) - (a.alcance ?? -1))[0], [piezas])
  const lecturas = useMemo(() => lecturasMetricasPiezas(r?.piezas || [], tipo), [r, tipo])
  const ultima = r?.piezas?.[0]?.medido_at

  return (
    <section className="bg-white rounded-xl border border-border p-5 mb-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-1.5 text-sm font-semibold">Métricas de cada pieza <Ayuda termino="metricas_pieza" /></h2>
        <div className="flex items-center gap-2 text-[11px] text-text-muted">
          {ultima && <span>Medido: {fecha(ultima)}</span>}
          <button type="button" onClick={() => void cargar(true)} disabled={cargando} className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 text-xs text-text hover:border-accent disabled:opacity-50">
            <RefreshCw size={12} className={cargando ? 'animate-spin' : ''} /> Medir ahora</button>
        </div>
      </div>
      <div className="mb-3 flex flex-wrap gap-1.5">
        {(r?.marcas || []).map((m) => (
          <button key={m.ig} type="button" onClick={() => setCuenta(m.ig)} className={`rounded-full px-3 py-1 text-xs ${(cuenta || r?.cuenta) === m.ig ? 'bg-accent text-white' : 'border border-border hover:border-accent'}`}>{m.nombre}</button>))}
        <span className="mx-1 w-px bg-border" />
        {TIPOS.map((t) => (
          <button key={t.id} type="button" onClick={() => setTipo(t.id)} className={`rounded-full px-3 py-1 text-xs ${tipo === t.id ? 'bg-text text-white' : 'border border-border hover:border-accent'}`}>
            {t.nombre} <span className="opacity-70">{(r?.piezas || []).filter((p) => p.tipo === t.id).length}</span></button>))}
      </div>
      {cargando && !r && <p className="py-6 text-center text-xs text-text-muted"><Loader2 className="mr-1 inline animate-spin" size={13} />Leyendo las métricas…</p>}
      {error && <p className="rounded-lg bg-red-50 p-3 text-xs text-red-700">{error}</p>}
      {r?.falta_sql && <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-800">Falta crear el lugar donde se guardan las métricas: pega el SQL 108 en Supabase. Mientras tanto, el semáforo de cada reel sigue leyendo de Instagram al abrirlo.</p>}
      {r && !r.falta_sql && (
        <div className="grid gap-4">
          <Lecturas items={lecturas} titulo="¿Qué hago con esto?" className="rounded-xl border border-border bg-white" />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-lg border border-border p-3"><p className="text-[11px] text-text-muted">Piezas</p><p className="text-lg font-semibold tabular-nums">{piezas.length}</p></div>
            <div className="rounded-lg border border-border p-3"><p className="flex items-center gap-1 text-[11px] text-text-muted">Alcance normal <Ayuda termino="mediana_rendimiento" /></p><p className="text-lg font-semibold tabular-nums">{num(med)}</p></div>
            <div className="rounded-lg border border-border p-3"><p className="flex items-center gap-1 text-[11px] text-text-muted">El mejor <Ayuda termino="alcance_pieza" /></p><p className="text-lg font-semibold tabular-nums">{num(mejor?.alcance)}</p></div>
            <div className="rounded-lg border border-border p-3"><p className="text-[11px] text-text-muted">Pasan el doble de lo normal</p><p className="text-lg font-semibold tabular-nums">{med ? piezas.filter((p) => (p.alcance || 0) >= 2 * med).length : '—'}</p></div>
          </div>
          {grafica.length > 1 && (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={grafica} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                  <XAxis dataKey="f" tick={{ fontSize: 10 }} interval="preserveStartEnd" />
                  <YAxis tick={{ fontSize: 10 }} width={44} />
                  <Tooltip formatter={(v) => [Number(v).toLocaleString('es-EC'), 'Alcance']} labelFormatter={(l) => `Publicado ${l}`} />
                  {med != null && <ReferenceLine y={med} stroke="#64748b" strokeDasharray="4 4" label={{ value: 'normal', fontSize: 10, position: 'insideTopRight' }} />}
                  <Bar dataKey="alcance" radius={[3, 3, 0, 0]} onClick={(d: { payload?: { enlace?: string | null } }) => d?.payload?.enlace && window.open(d.payload.enlace, '_blank')}>
                    {grafica.map((g) => <Cell key={g.id} fill={med != null && g.alcance >= 2 * med ? '#059669' : med != null && g.alcance < med / 2 ? '#f87171' : '#94a3b8'} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
          <ListaPro<PiezaMedida>
            id={`metricas-piezas-${tipo}`} items={piezas} clave={(p) => p.media_id} buscar={(p) => p.texto || ''} nombrePlural="piezas"
            ordenInicial={{ columna: 'alcance', desc: true }} vacio="Todavía no hay piezas medidas de este tipo."
            columnas={[
              { id: 'fecha', titulo: 'Publicada', render: (p) => <span className="whitespace-nowrap text-xs">{fecha(p.publicado_at)}</span>, orden: (p) => p.publicado_at, ancho: '120px' },
              { id: 'texto', titulo: 'Pieza', render: (p) => <a href={p.enlace || '#'} target="_blank" rel="noopener" className="inline-flex items-center gap-1 text-xs hover:text-accent">{(p.texto || 'Sin texto').split('\n')[0].slice(0, 70)} <ExternalLink size={11} /></a> },
              { id: 'alcance', titulo: <span className="inline-flex items-center gap-1">Alcance <Ayuda termino="alcance_pieza" lado="izquierda" /></span>, alinear: 'der', orden: (p) => p.alcance,
                render: (p) => p.alcance == null && p.datos?.aviso ? <span className="inline-flex items-center gap-1 text-[11px] text-text-muted">sin cifras <Ayuda termino="historia_sin_cifras" lado="izquierda" /></span>
                  : <span className="tabular-nums font-medium">{num(p.alcance)}{med ? <span className="ml-1 text-[10px] text-text-muted">{num((p.alcance || 0) / med, 1)}×</span> : null}</span> },
              ...(tipo === 'historia' ? [
                { id: 'respuestas', titulo: 'Respuestas', alinear: 'der' as const, render: (p: PiezaMedida) => <span className="tabular-nums">{num(p.respuestas)}</span>, orden: (p: PiezaMedida) => p.respuestas },
                { id: 'adelante', titulo: 'Toques adelante', alinear: 'der' as const, render: (p: PiezaMedida) => <span className="tabular-nums">{num(p.toques_adelante)}</span>, orden: (p: PiezaMedida) => p.toques_adelante },
                { id: 'salidas', titulo: 'Salidas', alinear: 'der' as const, render: (p: PiezaMedida) => <span className="tabular-nums">{num(p.salidas)}</span>, orden: (p: PiezaMedida) => p.salidas },
              ] : [
                { id: 'guardados', titulo: 'Guardados', alinear: 'der' as const, render: (p: PiezaMedida) => <span className="tabular-nums">{num(p.guardados)}</span>, orden: (p: PiezaMedida) => p.guardados },
                { id: 'compartidos', titulo: 'Compartidos', alinear: 'der' as const, render: (p: PiezaMedida) => <span className="tabular-nums">{num(p.compartidos)}</span>, orden: (p: PiezaMedida) => p.compartidos },
                ...(tipo === 'reel' ? [{ id: 'seg', titulo: 'Segundos vistos', alinear: 'der' as const, render: (p: PiezaMedida) => <span className="tabular-nums">{p.seg_promedio == null ? '—' : `${num(p.seg_promedio, 1)} s`}</span>, orden: (p: PiezaMedida) => p.seg_promedio }] : []),
              ]),
            ]}
          />
        </div>
      )}
    </section>
  )
}
