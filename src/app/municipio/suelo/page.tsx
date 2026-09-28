'use client'

// Mapa de valores del suelo de Quito con la variación oficial entre bienios.
// Es el dato que ningún portal tiene: no es precio de oferta, es el valor que fija el Municipio.
import { useCallback, useEffect, useState } from 'react'
import { Loader2, RefreshCw, TrendingDown, TrendingUp } from 'lucide-react'
import { fetchSueloMunicipio } from '@/lib/api'
import { toast } from '@/lib/toast'
import { Kpi, PageHeader } from '@/components/ui'
import { Lecturas } from '@/components/Lecturas'
import { lecturaSuelo } from '@/lib/lecturas-municipio'
import Ayuda from '@/components/Ayuda'
import FuenteMunicipio from '@/components/municipio/FuenteMunicipio'
import HistoricoSuelo from '@/components/municipio/HistoricoSuelo'

const usd = (n: number | null | undefined) => (n || n === 0 ? '$' + Number(n).toLocaleString('es-EC', { maximumFractionDigits: 0 }) : '—')

function Variacion({ v }: { v: number | null }) {
  if (v === null) return <span className="text-text-muted">—</span>
  const sube = v > 0.5, baja = v < -0.5
  return (
    <span className={`inline-flex items-center gap-1 tabular-nums ${sube ? 'text-emerald-700' : baja ? 'text-red-600' : 'text-text-muted'}`}>
      {sube && <TrendingUp size={12} />}{baja && <TrendingDown size={12} />}{v > 0 ? '+' : ''}{v.toFixed(1)} %
    </span>
  )
}

export default function SueloPage() {
  const [d, setD] = useState<any>(null)
  const [ocupado, setOcupado] = useState(true)
  const [orden, setOrden] = useState<'valor' | 'variacion'>('valor')
  const [buscar, setBuscar] = useState('')

  const cargar = useCallback(async () => {
    setOcupado(true)
    try { setD(await fetchSueloMunicipio()) } catch (e: any) { toast.error(e.message) } finally { setOcupado(false) }
  }, [])
  useEffect(() => { cargar() }, [cargar])

  const parroquias = (d?.parroquias || [])
    .filter((p: any) => !buscar || p.nombre.includes(buscar.toUpperCase()))
    .slice()
    .sort((a: any, b: any) => (orden === 'valor' ? b.valor_m2 - a.valor_m2 : (b.variacion_pct ?? -999) - (a.variacion_pct ?? -999)))

  return (
    <div>
      <PageHeader eyebrow="Municipio" title="Valor del suelo"
        subtitle="Lo que el Municipio dice que vale el suelo en cada zona y parroquia de Quito, y cuánto se movió respecto del bienio anterior." />

      {ocupado && (
        <div className="bg-white rounded-xl border border-border p-8 text-center text-sm text-text-muted inline-flex items-center gap-2 w-full justify-center">
          <Loader2 size={16} className="animate-spin" /> Trayendo las 2.422 áreas de valoración del Municipio…
        </div>
      )}

      {d && !ocupado && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Kpi label="Suelo mediano de Quito" value={usd(d.resumen.valor_m2_ciudad) + '/m²'} tone="text-accent" />
            <Kpi label="Áreas de valoración" value={d.resumen.aivas_vigentes.toLocaleString('es-EC')} hint="bienio vigente" />
            <Kpi label="Parroquias que suben" value={d.resumen.suben} hint={`de ${d.resumen.parroquias_comparables} comparables`} />
            <Kpi label="Parroquias que bajan" value={d.resumen.bajan} />
          </div>

          {/* R1: las tablas dicen cuánto vale; esto dice dónde buscar y para qué NO sirve este valor. */}
          <Lecturas items={lecturaSuelo(d)} titulo="¿Qué decisión sale de estos valores?" />

          <div className="bg-white rounded-xl border border-border p-5">
            <p className="eyebrow mb-3 inline-flex items-center gap-1">Por administración zonal <Ayuda termino="variacion_suelo" /></p>
            <table className="w-full text-sm">
              <thead><tr className="text-left text-text-muted border-b border-border">
                <th className="pb-2">Zona</th><th className="text-right">Bienio anterior</th><th className="text-right">Bienio vigente</th><th className="text-right">Variación</th><th className="text-right">Rango</th>
              </tr></thead>
              <tbody>
                {(d.zonales || []).map((z: any) => (
                  <tr key={z.nombre} className="border-b border-border last:border-0">
                    <td className="py-2 font-medium">{z.nombre}</td>
                    <td className="text-right tabular-nums text-text-muted">{usd(z.valor_m2_anterior)}</td>
                    <td className="text-right tabular-nums font-medium">{usd(z.valor_m2)}</td>
                    <td className="text-right"><Variacion v={z.variacion_pct} /></td>
                    <td className="text-right tabular-nums text-text-muted text-xs">{usd(z.minimo)} – {usd(z.maximo)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <FuenteMunicipio fuente={d.fuente} extra="se actualiza solo cada 24 h" />
          </div>

          <div className="bg-white rounded-xl border border-border p-5">
            <div className="flex flex-wrap items-end justify-between gap-3 mb-3">
              <p className="eyebrow">Por parroquia · {parroquias.length}</p>
              <div className="flex gap-2">
                <input value={buscar} onChange={(e) => setBuscar(e.target.value)} placeholder="Buscar parroquia…"
                  className="rounded-lg border border-border px-3 py-1.5 text-xs w-44 focus:border-accent focus:outline-none" />
                <select value={orden} onChange={(e) => setOrden(e.target.value as any)} className="rounded-lg border border-border px-2 py-1.5 text-xs">
                  <option value="valor">Más cara primero</option>
                  <option value="variacion">La que más subió</option>
                </select>
                <button onClick={cargar} className="rounded-lg border border-border px-2.5 py-1.5 text-xs hover:border-accent inline-flex items-center gap-1"><RefreshCw size={12} /> Actualizar</button>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm min-w-[620px]">
                <thead><tr className="text-left text-text-muted border-b border-border">
                  <th className="pb-2">Parroquia</th><th className="text-right">Anterior</th><th className="text-right">Vigente</th><th className="text-right">Variación</th><th className="text-right">Áreas</th>
                </tr></thead>
                <tbody>
                  {parroquias.map((p: any) => (
                    <tr key={p.nombre} className="border-b border-border last:border-0">
                      <td className="py-1.5">{p.nombre}</td>
                      <td className="text-right tabular-nums text-text-muted">{usd(p.valor_m2_anterior)}</td>
                      <td className="text-right tabular-nums font-medium">{usd(p.valor_m2)}</td>
                      <td className="text-right"><Variacion v={p.variacion_pct} /></td>
                      <td className="text-right tabular-nums text-text-muted text-xs">{p.aivas}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-[11px] text-text-muted">
              Es el valor con el que el Municipio calcula el impuesto predial, no un precio de venta. Sirve de piso y de alarma:
              si tu precio de suelo se aleja mucho de este, hay que justificarlo.
            </p>
          </div>

          <HistoricoSuelo />
        </div>
      )}
    </div>
  )
}
