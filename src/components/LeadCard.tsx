'use client'

// Tarjeta de lead del tablero de Pipeline.
//
// Estructura fija a propósito: nombre · qué pide · monto y ubicación · pie con el último contacto.
// **Todas las filas se pintan siempre**, aunque el dato falte, y cada una ocupa una sola línea con
// corte por puntos suspensivos. Antes la tarjeta crecía o encogía según los datos que tuviera el lead
// y en el tablero se veían tarjetas de alturas distintas en la misma fila, con textos desbordados.
import { Lead, LeadStage, SERVICE_LABELS, STAGE_CONFIG, STAGE_ORDER } from '@/types'
import { ArrowRightLeft, MessageSquare, Phone } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { es } from 'date-fns/locale'
import Link from 'next/link'
import { lineaDeLead } from '@/lib/clasificacion'

function TemperatureBadge({ temp }: { temp: string }) {
  const config = {
    frio: { label: 'F', bg: '#dbeafe', color: '#1d4ed8', titulo: 'Frío' },
    tibio: { label: 'T', bg: '#fef3c7', color: '#b45309', titulo: 'Tibio' },
    caliente: { label: 'C', bg: '#fee2e2', color: '#dc2626', titulo: 'Caliente' },
  }
  const c = config[temp as keyof typeof config] || config.frio
  return (
    <span
      className="text-[9px] font-bold w-4 h-4 rounded-full flex items-center justify-center shrink-0"
      style={{ backgroundColor: c.bg, color: c.color }}
      title={`Temperatura: ${c.titulo}`}
    >
      {c.label}
    </span>
  )
}

/** $200.000 no cabe en una tarjeta de 150 px: se abrevia y el exacto va en el title. */
function montoCorto(n: number) {
  if (n >= 1_000_000) return '$' + (n / 1_000_000).toFixed(1).replace('.', ',') + 'M'
  if (n >= 1_000) return '$' + Math.round(n / 1_000).toLocaleString('es-EC') + 'k'
  return '$' + Math.round(n).toLocaleString('es-EC')
}

/** «Mover a…»: icono pequeño con el menú nativo encima (en el celular abre la lista de etapas del sistema; con teclado se opera igual). */
function MoverA({ lead, onMover }: { lead: Lead; onMover: (stage: LeadStage) => void }) {
  return (
    <label title="Mover a otra etapa" className="absolute right-1 top-1 flex h-9 w-9 sm:h-6 sm:w-6 items-center justify-center rounded-md text-text-muted hover:bg-surface-alt hover:text-text focus-within:ring-2 focus-within:ring-accent/30 cursor-pointer">
      <ArrowRightLeft size={12} aria-hidden="true" />
      <select aria-label={`Mover a ${lead.nombre} a otra etapa`} value={lead.stage}
        onChange={(e) => { const s = e.target.value as LeadStage; if (s !== lead.stage) onMover(s) }}
        className="absolute inset-0 h-full w-full cursor-pointer opacity-0">
        {STAGE_ORDER.map((s) => <option key={s} value={s}>{STAGE_CONFIG[s].label}{s === lead.stage ? ' (actual)' : ''}</option>)}
      </select>
    </label>
  )
}

export function LeadCard({ lead, onMover }: { lead: Lead; onMover?: (stage: LeadStage) => void }) {
  const timeAgo = lead.ultimo_contacto
    ? formatDistanceToNow(new Date(lead.ultimo_contacto), { locale: es, addSuffix: true })
    : 'Sin contacto'

  const needsAttention = !!lead.proximo_seguimiento && new Date(lead.proximo_seguimiento) <= new Date()

  const nupTotal = (lead.necesidad_score || 0) + (lead.urgencia_score || 0)
  const nupColor = nupTotal >= 8 ? '#22c55e' : nupTotal >= 5 ? '#f59e0b' : '#ef4444'

  const monto = Number(lead.presupuesto_estimado) || 0
  const queQuiere = lead.servicio_detalle || SERVICE_LABELS[lead.service_type] || 'Sin detalle'

  return (
    <div className="relative">
    <Link href={`/leads/${lead.id}`} className="block">
      <div
        className={`lead-card bg-white rounded-lg px-2.5 py-2 border cursor-pointer ${
          needsAttention ? 'border-accent/50 ring-1 ring-accent/20' : 'border-border'
        }`}
      >
        {/* 1. Quién */}
        <div className="flex items-center gap-1.5">
          <TemperatureBadge temp={lead.temperature} />
          <p className="font-semibold text-xs truncate min-w-0 flex-1" title={lead.nombre}>
            {lead.nombre}
          </p>
          {/* Línea AiUDA: mismo pipeline, pero lo atienden el agente y el número de AiUDA (nunca los de 321). */}
          {lineaDeLead(lead as Lead & { familia?: string | null }) === 'aiuda' && (
            <span className="text-[9px] font-bold px-1 rounded shrink-0" style={{ backgroundColor: '#ede9fe', color: '#6d28d9' }}
              title="Línea AiUDA: cliente de inteligencia artificial. Lo atienden el agente y el WhatsApp de AiUDA, nunca los de 321.">AiUDA</span>
          )}
        </div>

        {/* 2. Qué pide. Siempre una línea, para que todas las tarjetas midan igual. */}
        <p className="text-[10px] text-text-muted truncate mt-1" title={queQuiere}>
          {queQuiere}
        </p>

        {/* 3. Cuánto y dónde. También una sola línea. */}
        <div className="flex items-baseline gap-1.5 mt-1 min-w-0">
          <span
            className={`text-[10px] font-semibold tabular-nums shrink-0 ${monto ? 'text-text' : 'text-text-muted'}`}
            title={monto ? `Presupuesto estimado: $${monto.toLocaleString('es-EC')}` : 'Sin presupuesto estimado'}
          >
            {monto ? montoCorto(monto) : '—'}
          </span>
          <span className="text-[10px] text-text-muted truncate min-w-0" title={lead.ubicacion_proyecto || ''}>
            {lead.ubicacion_proyecto || ''}
          </span>
        </div>

        {/* 4. Pie: cuándo se le habló por última vez y si hay algo pendiente. */}
        <div className="flex items-center gap-1.5 mt-1.5 pt-1.5 border-t border-border">
          <span
            className="score-dot shrink-0"
            style={{ backgroundColor: nupColor }}
            title={`Necesidad + urgencia: ${nupTotal} de 10`}
          />
          <span className="text-[9px] text-text-muted truncate min-w-0 flex-1" title={`Último contacto: ${timeAgo}`}>
            {timeAgo}
          </span>
          {needsAttention ? (
            <span className="text-[9px] text-accent font-medium inline-flex items-center gap-0.5 shrink-0" title="Tiene un seguimiento vencido">
              <Phone size={9} /> Pendiente
            </span>
          ) : lead.seguimientos_enviados > 0 ? (
            <span className="text-[9px] text-text-muted shrink-0" title={`${lead.seguimientos_enviados} seguimiento(s) enviados`}>
              {lead.seguimientos_enviados}s
            </span>
          ) : null}
        </div>
      </div>
    </Link>
    {onMover && <MoverA lead={lead} onMover={onMover} />}
    {onMover && lead.telefono && (
      <Link href={`/leads/${lead.id}?conversacion=1`} title="Ir a la conversación" aria-label={`Ir a la conversación con ${lead.nombre}`}
        className="absolute right-1 bottom-1 flex h-9 w-9 sm:h-6 sm:w-6 items-center justify-center rounded-md text-text-muted hover:bg-surface-alt hover:text-accent">
        <MessageSquare size={12} aria-hidden="true" />
      </Link>
    )}
    </div>
  )
}
