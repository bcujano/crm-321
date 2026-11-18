'use client'

import { useCallback, useEffect, useState } from 'react'
import { Bar, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { AlertTriangle, ChevronRight, Loader2, Pause, Play, RefreshCw } from 'lucide-react'
import { cambiarEstadoMeta, fetchAdsMetricas } from '@/lib/api'
import { toast } from '@/lib/toast'
import { Pills } from '@/components/ui'
import { useCuentaMeta } from '@/components/SelectorCuentaMeta'

// Administrador de anuncios de AdsBoom: métricas de Meta Ads en vivo, con diagnóstico según la skill de anuncios.
const RANGOS = [
  { id: 'today', label: 'Hoy' }, { id: 'last_7d', label: '7 días' }, { id: 'last_30d', label: '30 días' },
  { id: 'last_90d', label: '90 días' }, { id: 'this_month', label: 'Este mes' }, { id: 'maximum', label: 'Todo' },
]
const NIVEL_LABEL: Record<string, string> = { campaign: 'Campañas', adset: 'Conjuntos de anuncios', ad: 'Anuncios' }
const ESTADO: Record<string, { label: string; chip: string }> = {
  ACTIVE: { label: 'Activo', chip: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  PAUSED: { label: 'En pausa', chip: 'bg-gray-50 text-gray-600 border-gray-200' },
  CAMPAIGN_PAUSED: { label: 'Campaña en pausa', chip: 'bg-gray-50 text-gray-600 border-gray-200' },
  ADSET_PAUSED: { label: 'Conjunto en pausa', chip: 'bg-gray-50 text-gray-600 border-gray-200' },
  IN_PROCESS: { label: 'En revisión', chip: 'bg-sky-50 text-sky-700 border-sky-200' },
  PENDING_REVIEW: { label: 'En revisión', chip: 'bg-sky-50 text-sky-700 border-sky-200' },
  DISAPPROVED: { label: 'Rechazado', chip: 'bg-red-50 text-red-700 border-red-200' },
  WITH_ISSUES: { label: 'Con problemas', chip: 'bg-red-50 text-red-700 border-red-200' },
  ARCHIVED: { label: 'Archivado', chip: 'bg-gray-50 text-gray-400 border-gray-200' },
}

const usd = (v: number | null | undefined, dec = 2) =>
  v === null || v === undefined ? '—' : `$${Number(v).toLocaleString('es-EC', { minimumFractionDigits: dec, maximumFractionDigits: dec })}`
const ent = (v: number | null | undefined) => (v === null || v === undefined ? '—' : Math.round(v).toLocaleString('es-EC'))
const pct = (v: number | null | undefined, dec = 2) => (v === null || v === undefined ? '—' : `${Number(v).toFixed(dec)}%`)

// Diagnóstico (skill anuncios-meta): qué cambiar según las métricas.
function diagnostico(m: any): { texto: string; tono: 'ok' | 'alerta' } | null {
  if (!m || m.impresiones < 1000) return null
  if (m.frecuencia > 3 && m.ctr < 1) return { texto: 'Fatiga: renueva el creativo', tono: 'alerta' }
  if (m.hook_rate !== null && m.hook_rate < 0.25) return { texto: 'Hook débil: cambia el inicio', tono: 'alerta' }
  if (m.ctr < 1) return { texto: 'CTR bajo: afina la promesa o el CTA', tono: 'alerta' }
  if (m.clics > 30 && m.resultados === 0) return { texto: 'Clics sin mensajes: revisa el destino', tono: 'alerta' }
  if (m.cpm > 15 && m.ctr >= 1) return { texto: 'CPM alto: amplía la audiencia', tono: 'alerta' }
  return { texto: 'Rinde bien', tono: 'ok' }
}

type Miga = { nivel: 'campaign' | 'adset' | 'ad'; padre?: string; nombre: string }

export function AdsManagerPanel() {
  const [rango, setRango] = useState('last_30d')
  const [migas, setMigas] = useState<Miga[]>([{ nivel: 'campaign', nombre: 'Todas las campañas' }])
  const [datos, setDatos] = useState<any>(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [ocupado, setOcupado] = useState<string | null>(null)
  const actual = migas[migas.length - 1]
  const { cuenta } = useCuentaMeta()
  // Otra cuenta = otras campañas: se vuelve a la lista de campañas.
  useEffect(() => { setMigas([{ nivel: 'campaign', nombre: 'Todas las campañas' }]) }, [cuenta])

  const cargar = useCallback(async () => {
    setCargando(true); setError(null)
    try { setDatos(await fetchAdsMetricas(rango, actual.nivel, actual.padre, cuenta)) } catch (e: any) { setError(e.message) }
    setCargando(false)
  }, [rango, actual.nivel, actual.padre, cuenta])

  useEffect(() => { cargar() }, [cargar])

  async function alternar(fila: any) {
    const nuevo = fila.estado === 'ACTIVE' ? 'PAUSED' : 'ACTIVE'
    const verbo = nuevo === 'ACTIVE' ? 'ACTIVAR (empezará a gastar presupuesto)' : 'PAUSAR'
    if (!confirm(`¿Seguro que quieres ${verbo} "${fila.nombre}" en Meta?`)) return
    setOcupado(fila.id)
    try { await cambiarEstadoMeta(fila.id, nuevo); toast.success(nuevo === 'ACTIVE' ? 'Activado en Meta' : 'Pausado en Meta'); await cargar() }
    catch (e: any) { toast.error(e.message) }
    setOcupado(null)
  }

  const card = 'bg-white rounded-xl border border-border'
  // Los totales y el gráfico se mantienen del nivel de cuenta al navegar a conjuntos o anuncios.
  const [resumen, setResumen] = useState<any>(null)
  useEffect(() => { if (datos?.total) setResumen({ total: datos.total, diario: datos.diario, cuenta: datos.cuenta }) }, [datos])
  const t = resumen?.total

  return (
    <div className="space-y-4">
      <div className={`${card} p-4 flex flex-wrap items-center justify-between gap-3`}>
        <div>
          <p className="eyebrow">Cuenta publicitaria</p>
          <p className="font-semibold">{resumen?.cuenta?.nombre || '—'}
            {resumen?.cuenta && <span className="ml-2 text-xs font-normal text-text-muted">Invertido desde el inicio: {usd(resumen.cuenta.gastado_historico)}</span>}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Pills items={RANGOS} value={rango} onChange={setRango} />
          <button onClick={cargar} disabled={cargando} title="Actualizar"
            className="rounded-full border border-border p-2 hover:bg-surface-alt disabled:opacity-50">
            <RefreshCw size={14} className={cargando ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {error && <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 flex gap-2"><AlertTriangle size={16} /> {error}</div>}

      {t && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className={`${card} p-5 col-span-2 lg:col-span-1`}>
            <p className="eyebrow">Inversión</p>
            <p className="text-[1.9rem] font-semibold tracking-tight mt-1.5 tabular-nums">{usd(t.gasto)}</p>
            <p className="text-xs text-text-muted mt-1">{ent(t.impresiones)} impresiones · {ent(t.alcance)} personas</p>
          </div>
          <div className={`${card} p-5`}>
            <p className="eyebrow">Resultados</p>
            <p className="text-[1.9rem] font-semibold tracking-tight mt-1.5 tabular-nums text-accent">{ent(t.resultados)}</p>
            <p className="text-xs text-text-muted mt-1">{ent(t.mensajes)} conversaciones iniciadas</p>
          </div>
          <div className={`${card} p-5`}>
            <p className="eyebrow">Costo por resultado</p>
            <p className="text-[1.9rem] font-semibold tracking-tight mt-1.5 tabular-nums">{usd(t.costo_resultado)}</p>
            <p className="text-xs text-text-muted mt-1">CPC {usd(t.cpc)} · CPM {usd(t.cpm)}</p>
          </div>
          <div className={`${card} p-5`}>
            <p className="eyebrow">CTR</p>
            <p className="text-[1.9rem] font-semibold tracking-tight mt-1.5 tabular-nums">{pct(t.ctr)}</p>
            <p className="text-xs text-text-muted mt-1">{ent(t.clics)} clics · frecuencia {t.frecuencia ? t.frecuencia.toFixed(2) : '—'}</p>
          </div>
        </div>
      )}

      {resumen?.diario?.length > 1 && (
        <div className={`${card} p-5`}>
          <div className="flex items-center justify-between mb-3">
            <p className="font-semibold">Inversión y resultados por día</p>
            <div className="flex gap-4 text-xs text-text-muted">
              <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-accent" /> Inversión</span>
              <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-primary" /> Resultados</span>
            </div>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={resumen.diario} margin={{ top: 5, right: 5, left: -10, bottom: 0 }}>
                <CartesianGrid stroke="var(--color-border)" vertical={false} />
                <XAxis dataKey="fecha" tickFormatter={(f) => f.slice(5).split('-').reverse().join('/')} tick={{ fontSize: 11, fill: 'var(--color-text-muted)' }} axisLine={false} tickLine={false} minTickGap={20} />
                <YAxis yAxisId="g" tick={{ fontSize: 11, fill: 'var(--color-text-muted)' }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${v}`} />
                <YAxis yAxisId="r" orientation="right" tick={{ fontSize: 11, fill: 'var(--color-text-muted)' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip formatter={(v: any, n: any) => (n === 'gasto' ? [usd(v), 'Inversión'] : [v, 'Resultados'])}
                  labelFormatter={(f) => String(f).split('-').reverse().join('/')} contentStyle={{ borderRadius: 12, border: '1px solid var(--color-border)', fontSize: 12 }} />
                <Bar yAxisId="r" dataKey="resultados" fill="var(--color-primary)" radius={[4, 4, 0, 0]} maxBarSize={18} />
                <Line yAxisId="g" type="monotone" dataKey="gasto" stroke="var(--color-accent)" strokeWidth={2} dot={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      <div className={card}>
        <div className="px-5 py-3 border-b border-border flex flex-wrap items-center gap-1 text-sm">
          {migas.map((m, i) => (
            <span key={i} className="flex items-center gap-1">
              {i > 0 && <ChevronRight size={14} className="text-text-muted" />}
              <button onClick={() => setMigas(migas.slice(0, i + 1))}
                className={i === migas.length - 1 ? 'font-semibold' : 'text-text-muted hover:text-accent'}>{m.nombre}</button>
            </span>
          ))}
          <span className="ml-auto text-xs text-text-muted">{NIVEL_LABEL[actual.nivel]}</span>
        </div>
        {cargando && !datos ? (
          <div className="flex justify-center py-16"><Loader2 className="animate-spin text-text-muted" /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-xs text-text-muted">
                <tr className="border-b border-border">
                  <th className="text-left font-medium px-5 py-2.5">Nombre</th>
                  <th className="text-right font-medium px-3">Inversión</th>
                  <th className="text-right font-medium px-3">Resultados</th>
                  <th className="text-right font-medium px-3">Costo/res.</th>
                  <th className="text-right font-medium px-3">CTR</th>
                  <th className="text-right font-medium px-3">CPM</th>
                  <th className="text-right font-medium px-3">Frec.</th>
                  <th className="text-right font-medium px-3">Alcance</th>
                  <th className="text-left font-medium px-3">Diagnóstico</th>
                  <th className="px-3" />
                </tr>
              </thead>
              <tbody className={cargando ? 'opacity-50' : ''}>
                {(datos?.filas || []).length === 0 && (
                  <tr><td colSpan={10} className="px-5 py-10 text-center text-text-muted">Sin {NIVEL_LABEL[actual.nivel].toLowerCase()} en este periodo.</td></tr>
                )}
                {(datos?.filas || []).map((f: any) => {
                  const m = f.metricas
                  const d = diagnostico(m)
                  const est = ESTADO[f.estado_efectivo] || ESTADO[f.estado] || { label: f.estado_efectivo || f.estado, chip: 'bg-gray-50 text-gray-600 border-gray-200' }
                  const bajar = actual.nivel !== 'ad'
                  return (
                    <tr key={f.id} className="border-b border-border last:border-0 hover:bg-surface-alt/60">
                      <td className="px-5 py-3 min-w-[240px]">
                        <div className="flex items-center gap-3">
                          {f.miniatura && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={f.miniatura} alt="" className="h-10 w-10 rounded-lg object-cover border border-border" />
                          )}
                          <div className="min-w-0">
                            <button disabled={!bajar} onClick={() => setMigas([...migas, { nivel: actual.nivel === 'campaign' ? 'adset' : 'ad', padre: f.id, nombre: f.nombre }])}
                              className={`font-medium text-left truncate max-w-[280px] block ${bajar ? 'hover:text-accent' : ''}`}>{f.nombre}</button>
                            <span className={`inline-block mt-0.5 text-[11px] border rounded-full px-2 py-px ${est.chip}`}>{est.label}</span>
                            {f.presupuesto_diario && <span className="ml-2 text-[11px] text-text-muted">{usd(f.presupuesto_diario)}/día</span>}
                          </div>
                        </div>
                      </td>
                      <td className="text-right px-3 font-medium tabular-nums">{usd(m.gasto)}</td>
                      <td className="text-right px-3 tabular-nums">{ent(m.resultados)}</td>
                      <td className="text-right px-3 tabular-nums">{usd(m.costo_resultado)}</td>
                      <td className="text-right px-3 tabular-nums">{m.impresiones ? pct(m.ctr) : '—'}</td>
                      <td className="text-right px-3 tabular-nums">{m.impresiones ? usd(m.cpm) : '—'}</td>
                      <td className="text-right px-3 tabular-nums">{m.frecuencia ? m.frecuencia.toFixed(2) : '—'}</td>
                      <td className="text-right px-3 tabular-nums">{ent(m.alcance)}</td>
                      <td className="px-3">
                        {d && <span className={`text-xs ${d.tono === 'ok' ? 'text-emerald-700' : 'text-amber-700'}`}>{d.texto}</span>}
                      </td>
                      <td className="px-3 text-right">
                        {['ACTIVE', 'PAUSED'].includes(f.estado) && (
                          <button onClick={() => alternar(f)} disabled={ocupado === f.id}
                            title={f.estado === 'ACTIVE' ? 'Pausar en Meta' : 'Activar en Meta'}
                            className="rounded-full border border-border p-1.5 hover:bg-surface-alt disabled:opacity-50">
                            {ocupado === f.id ? <Loader2 size={13} className="animate-spin" /> : f.estado === 'ACTIVE' ? <Pause size={13} /> : <Play size={13} />}
                          </button>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
