'use client'

// Index 321: el termómetro del mercado. Macro oficial + coyuntura + precios por zona + tu propia demanda.
import { useCallback, useEffect, useState } from 'react'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Loader2, RefreshCw } from 'lucide-react'
import { actualizarIndex, fetchIndexMercado } from '@/lib/api'
import { toast } from '@/lib/toast'

const usd = (n: number) => '$' + Number(n || 0).toLocaleString('es-EC', { maximumFractionDigits: 0 })
const miles = (n: number) => Number(n || 0).toLocaleString('es-EC', { maximumFractionDigits: 1 })
const COLOR = 'var(--color-accent)'

function Indicador({ label, valor, detalle, tono = '' }: { label: string; valor: string; detalle?: string; tono?: string }) {
  return (
    <div className="bg-white rounded-xl border border-border p-4">
      <p className="eyebrow">{label}</p>
      <p className={`text-2xl font-semibold tabular-nums mt-1 ${tono}`}>{valor}</p>
      {detalle && <p className="text-xs text-text-muted mt-1">{detalle}</p>}
    </div>
  )
}

export default function IndexPanel() {
  const [d, setD] = useState<any>(null)
  const [cargando, setCargando] = useState(true)
  const [actualizando, setActualizando] = useState('')

  const cargar = useCallback(async () => {
    try { setD(await fetchIndexMercado()) } catch (e: any) { toast.error(e.message) }
    setCargando(false)
  }, [])
  useEffect(() => { cargar() }, [cargar])

  async function actualizar(parte: string) {
    setActualizando(parte)
    try {
      const r = await actualizarIndex(parte)
      toast.success(`Listo: ${JSON.stringify(r).slice(0, 90)}`)
      cargar()
    } catch (e: any) { toast.error(e.message) }
    setActualizando('')
  }

  if (cargando) return <div className="flex items-center gap-2 text-sm text-text-muted p-8"><Loader2 size={16} className="animate-spin" /> Cargando el Index…</div>
  if (d?.falta_sql) return <div className="bg-white rounded-xl border border-border p-8 text-sm text-text-muted">Falta aplicar la migración <code>039</code> para guardar las series del Index.</div>

  const serie = (clave: string) => (d?.series?.[clave] || []).map((x: any) => ({ periodo: x.periodo, valor: Number(x.valor) }))
  const ultimo = (clave: string) => { const s = serie(clave); return s.length ? s[s.length - 1] : null }
  const variacion = (clave: string) => {
    const s = serie(clave)
    if (s.length < 2) return null
    const a = s[s.length - 2].valor, b = s[s.length - 1].valor
    return a ? ((b - a) / a) * 100 : null
  }

  const remesas = ultimo('remesas'), varRemesas = variacion('remesas')
  const comentario = (d?.series?.comentario || []).slice(-1)[0]
  const sectoresVenta = (d?.sectores || []).filter((x: any) => x.tipo !== 'arriendo')
  const demanda = d?.demanda || []

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-xl border border-border p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="eyebrow">Termómetro del mercado</p>
          <p className="text-sm text-text-muted mt-1">Datos oficiales del Banco Mundial, coyuntura del BCE, INEC y BIESS, precios por zona y tu propia demanda.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {[['macro', 'Macro'], ['coyuntura', 'Tasas y costos'], ['sectores', 'Precios por zona']].map(([k, l]) => (
            <button key={k} onClick={() => actualizar(k)} disabled={!!actualizando}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs hover:border-accent disabled:opacity-50">
              {actualizando === k ? <Loader2 size={13} className="animate-spin" /> : <RefreshCw size={13} />} {l}
            </button>
          ))}
        </div>
      </div>

      {comentario?.nota && (
        <div className="bg-accent/5 border border-accent/20 rounded-xl p-4">
          <p className="eyebrow mb-1">Lectura del momento</p>
          <p className="text-sm">{comentario.nota}</p>
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
        <Indicador label="Remesas a Ecuador" valor={remesas ? `$${miles(remesas.valor / 1e6)} M` : '—'}
          detalle={varRemesas != null ? `${varRemesas > 0 ? '+' : ''}${varRemesas.toFixed(1)}% vs año anterior` : 'Actualiza Macro'}
          tono={Number(varRemesas) > 0 ? 'text-emerald-600' : ''} />
        <Indicador label="Tasa hipotecaria banca" valor={ultimo('tasa_hipotecaria_banca') ? `${ultimo('tasa_hipotecaria_banca')!.valor}%` : '—'} detalle="Máxima vigente" />
        <Indicador label="Tasa BIESS" valor={ultimo('tasa_biess') ? `${ultimo('tasa_biess')!.valor}%` : '—'} detalle="Crédito hipotecario" />
        <Indicador label="Costos de construcción" valor={ultimo('ipco_variacion_anual') ? `${ultimo('ipco_variacion_anual')!.valor}%` : '—'} detalle="IPCO, variación anual"
          tono={Number(ultimo('ipco_variacion_anual')?.valor) > 5 ? 'text-red-600' : ''} />
        <Indicador label="Inflación" valor={ultimo('inflacion') ? `${Number(ultimo('inflacion')!.valor).toFixed(1)}%` : '—'} detalle="Anual (Banco Mundial)" />
        <Indicador label="Inversión extranjera" valor={ultimo('ied') ? `$${miles(ultimo('ied')!.valor / 1e6)} M` : '—'} detalle="Flujo anual" />
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border border-border p-5">
          <p className="eyebrow mb-1">Remesas recibidas por Ecuador</p>
          <p className="text-xs text-text-muted mb-3">La plata de los migrantes es el motor de compra de vivienda. Fuente: Banco Mundial.</p>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={serie('remesas').map((x: any) => ({ ...x, valor: x.valor / 1e6 }))}>
              <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
              <XAxis dataKey="periodo" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
              <Tooltip formatter={(v: any) => [`$${miles(v)} M`, 'Remesas']} />
              <Area type="monotone" dataKey="valor" stroke={COLOR} fill={COLOR} fillOpacity={0.15} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white rounded-xl border border-border p-5">
          <p className="eyebrow mb-1">Precio por m² por zona</p>
          <p className="text-xs text-text-muted mb-3">Venta. Investigación de mercado + tus comparables.</p>
          {sectoresVenta.length === 0 ? <p className="text-sm text-text-muted">Sin datos: pulsa "Precios por zona".</p> : (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={sectoresVenta.slice(0, 10).map((x: any) => ({ sector: x.sector, valor: Number(x.precio_m2) }))}>
                <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
                <XAxis dataKey="sector" tick={{ fontSize: 10 }} interval={0} angle={-20} textAnchor="end" height={54} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v: any) => [usd(v), '$/m²']} />
                <Bar dataKey="valor" radius={[4, 4, 0, 0]}>
                  {sectoresVenta.slice(0, 10).map((_: any, i: number) => <Cell key={i} fill={COLOR} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="bg-white rounded-xl border border-border p-5">
          <p className="eyebrow mb-1">Tu demanda real</p>
          <p className="text-xs text-text-muted mb-3">Leads por mes y presupuesto mediano. Es el dato que nadie más tiene.</p>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={demanda}>
              <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
              <XAxis dataKey="periodo" tick={{ fontSize: 10 }} />
              <YAxis yAxisId="l" tick={{ fontSize: 11 }} />
              <YAxis yAxisId="r" orientation="right" tick={{ fontSize: 11 }} tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
              <Tooltip formatter={(v: any, n: any) => (n === 'leads' ? [v, 'Leads'] : [usd(v), 'Presupuesto mediano'])} />
              <Line yAxisId="l" type="monotone" dataKey="leads" stroke={COLOR} strokeWidth={2} dot={false} />
              <Line yAxisId="r" type="monotone" dataKey="presupuesto_mediano" stroke="#94a3b8" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white rounded-xl border border-border p-5">
          <p className="eyebrow mb-1">Economía que mueve al comprador</p>
          <p className="text-xs text-text-muted mb-3">Crecimiento del PIB y desempleo. Fuente: Banco Mundial.</p>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={serie('pib').map((x: any) => ({ periodo: x.periodo, pib: x.valor, desempleo: serie('desempleo').find((y: any) => y.periodo === x.periodo)?.valor }))}>
              <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
              <XAxis dataKey="periodo" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Line type="monotone" dataKey="pib" stroke={COLOR} strokeWidth={2} dot={false} name="PIB %" />
              <Line type="monotone" dataKey="desempleo" stroke="#f59e0b" strokeWidth={2} dot={false} name="Desempleo %" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-surface/60"><tr className="text-left text-text-muted text-xs">
            <th className="p-3">Zona</th><th>Operación</th><th>$/m²</th><th>Variación</th><th>Muestras</th><th className="p-3">Fuente</th>
          </tr></thead>
          <tbody>
            {(d?.sectores || []).map((x: any) => (
              <tr key={x.id} className="border-t border-border">
                <td className="p-3 capitalize">{x.sector}</td>
                <td className="capitalize">{x.tipo}</td>
                <td className="tabular-nums">{usd(x.precio_m2)}</td>
                <td className={`tabular-nums ${Number(x.variacion_pct) > 0 ? 'text-emerald-600' : Number(x.variacion_pct) < 0 ? 'text-red-600' : ''}`}>{x.variacion_pct != null ? `${x.variacion_pct}%` : '—'}</td>
                <td className="tabular-nums">{x.muestras}</td>
                <td className="p-3 text-text-muted text-xs">{x.fuente}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {(d?.sectores || []).length === 0 && <p className="p-5 text-sm text-text-muted">Sin zonas todavía: pulsa "Precios por zona" y el sistema investiga y guarda el histórico.</p>}
      </div>
    </div>
  )
}
