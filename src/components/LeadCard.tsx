'use client'

import { Lead, STAGE_CONFIG, SOURCE_LABELS, SERVICE_LABELS } from '@/types'
import { Phone, DollarSign, MapPin, Clock } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { es } from 'date-fns/locale'
import Link from 'next/link'

function TemperatureBadge({ temp }: { temp: string }) {
  const config = {
    frio: { label: 'F', bg: '#dbeafe', color: '#1d4ed8' },
    tibio: { label: 'T', bg: '#fef3c7', color: '#b45309' },
    caliente: { label: 'C', bg: '#fee2e2', color: '#dc2626' },
  }
  const c = config[temp as keyof typeof config] || config.frio
  return (
    <span
      className="text-[9px] font-bold w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0"
      style={{ backgroundColor: c.bg, color: c.color }}
      title={temp}
    >
      {c.label}
    </span>
  )
}

export function LeadCard({ lead }: { lead: Lead }) {
  const timeAgo = lead.ultimo_contacto
    ? formatDistanceToNow(new Date(lead.ultimo_contacto), { locale: es, addSuffix: true })
    : 'Sin contacto'

  const needsAttention = lead.proximo_seguimiento
    && new Date(lead.proximo_seguimiento) <= new Date()

  const nupTotal = lead.necesidad_score + lead.urgencia_score
  const nupColor = nupTotal >= 8 ? '#22c55e' : nupTotal >= 5 ? '#f59e0b' : '#ef4444'

  return (
    <Link href={`/leads/${lead.id}`}>
      <div
        className={`lead-card bg-white rounded-lg p-2.5 border cursor-pointer ${
          needsAttention ? 'border-accent/50 ring-1 ring-accent/20' : 'border-border'
        }`}
      >
        <div className="flex items-center gap-1.5 mb-1.5">
          <TemperatureBadge temp={lead.temperature} />
          <p className="font-semibold text-xs truncate flex-1 min-w-0">{lead.nombre}</p>
        </div>

        <p className="text-[10px] text-text-muted truncate mb-1.5">
          {lead.servicio_detalle || SERVICE_LABELS[lead.service_type]}
        </p>

        <div className="flex items-center gap-2 text-[10px] text-text-muted flex-wrap">
          {lead.presupuesto_estimado && (
            <span className="font-semibold text-text">
              ${(lead.presupuesto_estimado / 1000).toFixed(0)}k
            </span>
          )}
          {lead.ubicacion_proyecto && (
            <span className="truncate">{lead.ubicacion_proyecto}</span>
          )}
        </div>

        <div className="flex items-center justify-between mt-1.5 pt-1.5 border-t border-border">
          <div className="flex items-center gap-1.5">
            <div
              className="score-dot"
              style={{ backgroundColor: nupColor }}
              title={`NUP: ${nupTotal}/10`}
            />
            <span className="text-[9px] text-text-muted">{timeAgo}</span>
          </div>
          {lead.seguimientos_enviados > 0 && (
            <span className="text-[9px] text-text-muted">{lead.seguimientos_enviados}s</span>
          )}
        </div>

        {needsAttention && (
          <div className="mt-1 flex items-center gap-1 text-[9px] text-accent font-medium">
            <Phone size={9} />
            Pendiente
          </div>
        )}
      </div>
    </Link>
  )
}
