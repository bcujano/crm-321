'use client'

// D3 · Histórico del suelo 2017-2025 con los puntos de investigación del Municipio. Lo usan Valor del
// suelo (/municipio/suelo) y la pestaña Suelo del Index. Los números vienen tal cual del Municipio: la
// pantalla solo agrupa por parroquia y marca como indicio lo que tiene menos de 30 puntos.
import { useEffect, useMemo, useState } from 'react'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Landmark, Loader2 } from 'lucide-react'
import { fetchHistoricoSuelo } from '@/lib/api'
import { MIN_ANIOS_SUELO, MIN_PUNTOS_SUELO, variacionAnual, type HistoricoSuelo as Historico, type PuntoSerie } from '@/lib/municipio-historico'
import { lecturaHistoricoSuelo } from '@/lib/lecturas-municipio'
import { Lecturas } from '@/components/Lecturas'
import Ayuda from '@/components/Ayuda'

const usd = (n: number) => '$' + Math.round(n).toLocaleString('es-EC')
const dec = (n: number) => n.toFixed(1).replace('.', ',')

function Celda({ s }: { s: PuntoSerie }) {
  if (s.mediana === null) return <td className="text-right text-text-muted text-xs">sin dato</td>
  const indicio = s.puntos < MIN_PUNTOS_SUELO
  return (
    <td className={`text-right tabular-nums ${indicio ? 'text-text-muted' : ''}`} title={`${s.puntos} puntos${indicio ? ' · indicio' : ''}`}>
      {usd(s.mediana)}<span className="block text-[10px] text-text-muted">{s.puntos} pts</span>
    </td>
  )
}

export default function HistoricoSuelo({ conLecturas = true }: { conLecturas?: boolean }) {
  const [h, setH] = useState<Historico | null>(null)
  const [error, setError] = useState('')
  const [buscar, setBuscar] = useState('')
  const [orden, setOrden] = useState<'nombre' | 'ritmo'>('ritmo')

  useEffect(() => {
    fetchHistoricoSuelo().then(setH).catch((e) => setError(e.message || 'El Municipio no respondió'))
  }, [])

  const filas = useMemo(() => {
    const f = (h?.parroquias || [])
      .filter((p) => !buscar || p.parroquia.includes(buscar.toUpperCase()))
      .map((p) => ({ ...p, v: variacionAnual(p.serie) }))
    return orden === 'nombre'
      ? f.sort((a, b) => a.parroquia.localeCompare(b.parroquia))
      : f.sort((a, b) => (b.v?.anual_pct ?? -999) - (a.v?.anual_pct ?? -999))
  }, [h, buscar, orden])

  if (error) return <div className="bg-white rounded-xl border border-border p-5 text-sm text-text-muted">Histórico del suelo: {error}. Sin dato.</div>
  if (!h) return (
    <div className="bg-white rounded-xl border border-border p-6 text-sm text-text-muted inline-flex items-center gap-2 w-full justify-center">
      <Loader2 size={15} className="animate-spin" /> Trayendo los 14.000 terrenos que investigó el Municipio desde 2017…
    </div>
  )

  const grafico = h.ciudad.map((c) => ({
    periodo: c.periodo,
    medicion: c.puntos >= MIN_PUNTOS_SUELO ? c.mediana : null,
    puntos: c.puntos,
  }))

  return (
    <div className="space-y-4">
      {conLecturas && <Lecturas items={lecturaHistoricoSuelo(h)} titulo="¿Qué dice la historia del suelo?" />}
      <div className="bg-white rounded-xl border border-border p-5">
        <p className="eyebrow mb-1 inline-flex items-center gap-1">Precio del suelo 2017-2025 · toda la ciudad <Ayuda termino="puntos_investigacion" /></p>
        <p className="text-xs text-text-muted mb-3">
          Mediana del valor por m² de los terrenos que el Municipio investigó en cada ronda, en dólares de cada año.
        </p>
        <ResponsiveContainer width="100%" height={220}>
          <LineChart data={grafico} margin={{ top: 8, right: 12, left: 4, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.4} />
            <XAxis dataKey="periodo" tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => usd(v)} />
            <Tooltip formatter={(v: any, _n: any, o: any) => [v === null ? 'indicio, no se grafica' : `${usd(v)}/m²`, `${o.payload.puntos.toLocaleString('es-EC')} puntos`]} />
            <Line dataKey="medicion" stroke="var(--color-accent)" strokeWidth={2} dot={{ r: 4 }} connectNulls />
          </LineChart>
        </ResponsiveContainer>
        <p className="text-[11px] text-text-muted mt-1">
          {h.ciudad.filter((c) => c.puntos < MIN_PUNTOS_SUELO * 10).map((c) => `La ronda ${c.periodo} solo tiene ${c.puntos} puntos y no se grafica. `).join('')}
        </p>
      </div>

      <div className="bg-white rounded-xl border border-border p-5">
        <div className="flex flex-wrap items-end justify-between gap-3 mb-3">
          <p className="eyebrow inline-flex items-center gap-1">Por parroquia · {filas.length} <Ayuda termino="puntos_investigacion" /></p>
          <div className="flex gap-2">
            <input value={buscar} onChange={(e) => setBuscar(e.target.value)} placeholder="Buscar parroquia…"
              className="rounded-lg border border-border px-3 py-1.5 text-xs w-44 focus:border-accent focus:outline-none" />
            <select value={orden} onChange={(e) => setOrden(e.target.value as 'nombre' | 'ritmo')} className="rounded-lg border border-border px-2 py-1.5 text-xs">
              <option value="ritmo">La que más sube al año</option>
              <option value="nombre">Por nombre</option>
            </select>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[720px]">
            <thead><tr className="text-left text-text-muted border-b border-border">
              <th className="pb-2">Parroquia</th>
              {h.ciudad.map((c) => <th key={c.periodo} className="text-right">{c.periodo}</th>)}
              <th className="text-right">Al año</th>
            </tr></thead>
            <tbody>
              {filas.map((p) => (
                <tr key={p.parroquia} className="border-b border-border last:border-0 align-top">
                  <td className="py-1.5">{p.parroquia}<span className="block text-[10px] text-text-muted">{p.zonal}</span></td>
                  {p.serie.map((s) => <Celda key={s.periodo} s={s} />)}
                  <td className="text-right tabular-nums text-xs">
                    {p.v ? <><b className={p.v.anual_pct > 0.5 ? 'text-emerald-700' : p.v.anual_pct < -0.5 ? 'text-red-600' : ''}>{p.v.anual_pct > 0 ? '+' : ''}{dec(p.v.anual_pct)} %</b><span className="block text-[10px] text-text-muted">{p.v.desde} a {p.v.hasta}</span></> : <span className="text-text-muted">sin dos mediciones</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-[11px] text-text-muted inline-flex items-start gap-1">
          <Landmark size={11} className="mt-0.5 shrink-0" />
          <span>
            {h.fuente.nombre}: {h.fuente.rondas.map((r) => `${r.periodo} ${r.puntos.toLocaleString('es-EC')} puntos`).join(' · ')}.{' '}
            En gris, menos de {MIN_PUNTOS_SUELO} puntos (indicio). «Al año» compara la primera y la última ronda con {MIN_PUNTOS_SUELO} o más puntos, separadas por al menos {MIN_ANIOS_SUELO} años.
            Consultado {new Date(h.fuente.consultado_en).toLocaleDateString('es-EC')} en{' '}
            <a href={h.fuente.url} target="_blank" rel="noreferrer" className="text-accent underline">GeoQuito</a>.
          </span>
        </p>
      </div>
    </div>
  )
}
