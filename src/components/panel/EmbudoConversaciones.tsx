'use client'

// Panel de Control → Ejecución → Embudo de conversaciones (orden del plan estratégico, 2026-11-20): del contenido publicado a los leads con pieza,
// del día y de los últimos 7 días, por cuenta y por estilo. La foto de las 18:00 de Quito la guarda un cron para comparar semana con semana.
import { useEffect, useState } from 'react'
import { AlertTriangle, Loader2 } from 'lucide-react'
import Ayuda from '@/components/Ayuda'
import { Lecturas } from '@/components/Lecturas'
import { acaFetch } from '@/lib/academy/cliente'
import ResultadosPorIntencion from '@/components/panel/ResultadosPorIntencion'
import { lecturasEmbudo } from '@/lib/lecturas-embudo'
import type { EmbudoDiario, FilaEmbudo2, Paso } from '@/lib/marketing/embudo-diario'
import type { FilaIntencion } from '@/lib/marketing/por-intencion'

type Datos = { hoy: EmbudoDiario; intenciones?: { filas: FilaIntencion[]; sinIntencion: number; lineas?: Record<string, { filas: FilaIntencion[]; sinIntencion: number }>; nombres?: string[]; ofertas?: Record<string, { filas: FilaIntencion[]; sinIntencion: number }>; nombresOfertas?: string[] } | null; semana_pasada: { fecha: string; datos: EmbudoDiario } | null }

const PASOS: { k: keyof Paso; t: string; ayuda?: string }[] = [
  { k: 'piezas', t: 'Piezas publicadas' }, { k: 'comentarios', t: 'Comentarios con palabra', ayuda: 'comentario_con_palabra' },
  { k: 'conversaciones', t: 'WhatsApp con código', ayuda: 'conversacion_con_ref' }, { k: 'leads', t: 'Leads con pieza', ayuda: 'lead_con_pieza' },
]

function Tabla({ titulo, filas }: { titulo: string; filas: FilaEmbudo2[] }) {
  if (!filas.length) return null
  return (
    <div className="overflow-x-auto">
      <p className="mb-1 text-xs font-medium text-text-muted">{titulo}</p>
      <table className="w-full text-xs">
        <thead><tr className="border-b border-border text-left text-text-muted">
          <th className="py-1 pr-3 font-medium">Nombre</th>
          {PASOS.map((p) => <th key={p.k} className="px-2 text-right font-medium">{p.t}<span className="block font-normal">hoy · 7 días</span></th>)}
        </tr></thead>
        <tbody>{filas.map((f) => (
          <tr key={f.clave} className="border-b border-border/50">
            <td className="py-1 pr-3">{f.clave}</td>
            {PASOS.map((p) => <td key={p.k} className="px-2 text-right tabular-nums">{f.hoy[p.k]} · <span className="font-semibold">{f.semana[p.k]}</span></td>)}
          </tr>))}
        </tbody>
      </table>
    </div>
  )
}

export default function EmbudoConversaciones() {
  const [d, setD] = useState<Datos | null>(null)
  const [error, setError] = useState('')
  useEffect(() => { acaFetch<Datos>('/api/panel/embudo').then(setD).catch((e) => setError(e.message)) }, [])
  if (error) return <p className="rounded-lg bg-red-50 p-3 text-xs text-red-700">Embudo de conversaciones: {error}</p>
  if (!d) return <div className="flex items-center gap-2 p-4 text-xs text-text-muted"><Loader2 size={14} className="animate-spin" /> Contando el embudo…</div>
  const e = d.hoy
  const antes = d.semana_pasada?.datos
  return (
    <section className="space-y-3 rounded-xl border border-border bg-white p-5">
      <p className="eyebrow flex items-center gap-1">Embudo de conversaciones <Ayuda termino="embudo_conversaciones" /></p>
      {e.alertas.map((a, i) => (
        <p key={i} className="flex items-start gap-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
          <AlertTriangle size={16} className="mt-0.5 shrink-0" />
          {a.tipo === 'alcance' ? 'El alcance' : 'Las conversaciones'} de {a.cuenta} cayó {Math.round(a.caida * 100)} % frente a la semana anterior ({a.actual.toLocaleString('es-EC')} contra {a.previo.toLocaleString('es-EC')}).
        </p>
      ))}
      <Lecturas items={lecturasEmbudo(e, antes)} titulo="¿Qué hago con esto?" className="rounded-xl border border-border bg-white" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {PASOS.map((p) => (
          <div key={p.k} className="rounded-lg border border-border p-3">
            <p className="flex items-center gap-1 text-[11px] text-text-muted">{p.t} {p.ayuda && <Ayuda termino={p.ayuda} />}</p>
            <p className="text-lg font-semibold tabular-nums">{e.hoy[p.k]} <span className="text-xs font-normal text-text-muted">hoy</span></p>
            <p className="text-xs text-text-muted">{e.semana[p.k]} en 7 días{antes?.semana ? ` · antes ${antes.semana[p.k]}` : ''}</p>
          </div>))}
      </div>
      {!!e.seguidores?.length && (
        <div className="overflow-x-auto">
          <p className="mb-1 flex items-center gap-1 text-xs font-medium text-text-muted">Seguidores nuevos por cuenta <Ayuda termino="seguidores_nuevos_cuenta" /></p>
          <table className="w-full text-xs">
            <thead><tr className="border-b border-border text-left text-text-muted">
              <th className="py-1 pr-3 font-medium">Cuenta</th><th className="px-2 text-right font-medium">Último día</th><th className="px-2 text-right font-medium">7 días</th><th className="pl-2 text-right font-medium">7 días anteriores</th>
            </tr></thead>
            <tbody>{e.seguidores.map((f) => (
              <tr key={f.cuenta} className="border-b border-border/50">
                <td className="py-1 pr-3">{f.cuenta}</td>
                <td className="px-2 text-right tabular-nums">{f.ultimo ?? '—'}{f.ultimoDia ? <span className="text-text-muted"> ({f.ultimoDia.slice(8, 10)}/{f.ultimoDia.slice(5, 7)})</span> : ''}</td>
                <td className="px-2 text-right tabular-nums font-semibold">{f.semana ?? '—'}</td><td className="pl-2 text-right tabular-nums">{f.previa ?? '—'}</td>
              </tr>))}
            </tbody>
          </table>
        </div>
      )}
      {!!e.avisosSeguidores?.length && <p className="text-[11px] text-amber-800">No se pudieron leer los seguidores de: {e.avisosSeguidores.join(' · ')}</p>}
      <Tabla titulo="Por cuenta" filas={e.porCuenta} />
      <Tabla titulo="Por estilo" filas={e.porEstilo} />
      <ResultadosPorIntencion datos={d.intenciones ?? null} />
      <p className="text-[11px] text-text-muted">Día y hora de Quito. La foto de las 18:00 se guarda sola cada día{d.semana_pasada ? ` (la de hace 7 días es del ${d.semana_pasada.fecha})` : '; la comparación aparece cuando haya una de hace 7 días'}. «Sin dato» = la pieza no está en el CRM o no trae código.</p>
    </section>
  )
}
