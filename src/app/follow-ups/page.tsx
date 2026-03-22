'use client'

import { useState, useEffect } from 'react'
import { STAGE_CONFIG, Lead } from '@/types'
import { Clock, Send, CheckCircle, AlertTriangle, Phone, MessageSquare, Loader2 } from 'lucide-react'
import Link from 'next/link'
import { format, formatDistanceToNow, isPast, isToday } from 'date-fns'
import { es } from 'date-fns/locale'
import { fetchLeads } from '@/lib/api'

const SEQUENCES = [
  {
    id: 'post_contacto',
    name: 'Post Primer Contacto',
    trigger: 'Lead ghostea después del primer contacto',
    steps: [
      { day: 1, message: 'Proyecto similar + foto/render relevante' },
      { day: 3, message: 'Contenido educativo: "5 errores al construir"' },
      { day: 7, message: 'Check-in sin compromiso + resolver dudas' },
      { day: 14, message: 'Caso de éxito / testimonio' },
      { day: 30, message: 'Último check-in + oferta de valor' },
    ],
  },
  {
    id: 'post_cotizacion',
    name: 'Post Cotización',
    trigger: 'Cotización enviada, esperando decisión',
    steps: [
      { day: 1, message: '¿Pudiste revisar la propuesta?' },
      { day: 3, message: 'Video/audio de Byron explicando punto clave' },
      { day: 5, message: 'Comparativa de valor vs competencia' },
      { day: 10, message: 'Invitación a videollamada de 20min' },
      { day: 15, message: 'Testimonio o foto de obra similar terminada' },
    ],
  },
  {
    id: 'post_videollamada',
    name: 'Post Videollamada',
    trigger: 'Videollamada realizada, "lo voy a pensar"',
    steps: [
      { day: 0, message: 'Resumen escrito + próximos pasos (2h después)' },
      { day: 2, message: 'Idea de valor personalizada para su proyecto' },
      { day: 5, message: 'Contenido que ataque objeción específica' },
      { day: 8, message: 'Fotos de avance de obra actual' },
      { day: 12, message: '¿Has avanzado con la decisión?' },
      { day: 18, message: 'Caso similar: cliente con misma duda' },
      { day: 25, message: 'Contacto directo Byron (llamada/audio)' },
      { day: 35, message: 'Seguimos disponibles, proyecto guardado' },
      { day: 50, message: 'Reactivación con novedad' },
    ],
  },
]

export default function FollowUpsPage() {
  const [allLeads, setAllLeads] = useState<Lead[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchLeads().then((data) => {
      setAllLeads(data)
      setLoading(false)
    }).catch(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="animate-spin text-accent" size={32} />
      </div>
    )
  }

  const leads = allLeads.filter((l) => !l.stage.startsWith('cerrado'))

  const overdue = leads.filter(
    (l) => l.proximo_seguimiento && isPast(new Date(l.proximo_seguimiento))
  )
  const today = leads.filter(
    (l) => l.proximo_seguimiento && isToday(new Date(l.proximo_seguimiento))
  )
  const upcoming = leads.filter(
    (l) =>
      l.proximo_seguimiento &&
      !isPast(new Date(l.proximo_seguimiento)) &&
      !isToday(new Date(l.proximo_seguimiento))
  )

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Seguimientos</h1>
        <p className="text-sm text-text-muted mt-1">
          Gestiona el seguimiento automatizado de leads
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="bg-white rounded-xl p-5 border border-red-200">
          <div className="flex items-center gap-2 mb-3">
            <AlertTriangle size={18} className="text-red-500" />
            <h3 className="font-semibold text-red-700">Vencidos</h3>
            <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full ml-auto">
              {overdue.length}
            </span>
          </div>
          <div className="space-y-2">
            {overdue.map((lead) => (
              <Link key={lead.id} href={`/leads/${lead.id}`}>
                <div className="flex items-center justify-between p-2 rounded-lg hover:bg-red-50 transition-colors">
                  <div>
                    <p className="text-sm font-medium">{lead.nombre}</p>
                    <p className="text-xs text-text-muted">
                      Venció {formatDistanceToNow(new Date(lead.proximo_seguimiento!), { locale: es, addSuffix: true })}
                    </p>
                  </div>
                  <Phone size={14} className="text-red-400" />
                </div>
              </Link>
            ))}
            {overdue.length === 0 && (
              <p className="text-xs text-text-muted text-center py-2">Sin vencidos</p>
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl p-5 border border-amber-200">
          <div className="flex items-center gap-2 mb-3">
            <Clock size={18} className="text-amber-500" />
            <h3 className="font-semibold text-amber-700">Hoy</h3>
            <span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full ml-auto">
              {today.length}
            </span>
          </div>
          <div className="space-y-2">
            {today.map((lead) => (
              <Link key={lead.id} href={`/leads/${lead.id}`}>
                <div className="flex items-center justify-between p-2 rounded-lg hover:bg-amber-50 transition-colors">
                  <div>
                    <p className="text-sm font-medium">{lead.nombre}</p>
                    <p className="text-xs text-text-muted">{STAGE_CONFIG[lead.stage].label}</p>
                  </div>
                  <MessageSquare size={14} className="text-amber-400" />
                </div>
              </Link>
            ))}
            {today.length === 0 && (
              <p className="text-xs text-text-muted text-center py-2">Nada para hoy</p>
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl p-5 border border-green-200">
          <div className="flex items-center gap-2 mb-3">
            <CheckCircle size={18} className="text-green-500" />
            <h3 className="font-semibold text-green-700">Próximos</h3>
            <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full ml-auto">
              {upcoming.length}
            </span>
          </div>
          <div className="space-y-2">
            {upcoming.slice(0, 5).map((lead) => (
              <Link key={lead.id} href={`/leads/${lead.id}`}>
                <div className="flex items-center justify-between p-2 rounded-lg hover:bg-green-50 transition-colors">
                  <div>
                    <p className="text-sm font-medium">{lead.nombre}</p>
                    <p className="text-xs text-text-muted">
                      {format(new Date(lead.proximo_seguimiento!), "d MMM", { locale: es })}
                    </p>
                  </div>
                  <Send size={14} className="text-green-400" />
                </div>
              </Link>
            ))}
            {upcoming.length === 0 && (
              <p className="text-xs text-text-muted text-center py-2">Sin próximos</p>
            )}
          </div>
        </div>
      </div>

      <h2 className="text-lg font-bold mb-4">Secuencias Automáticas</h2>
      <div className="space-y-4">
        {SEQUENCES.map((seq) => {
          const activeCount = leads.filter((l) => l.secuencia_activa === seq.id).length
          return (
            <div key={seq.id} className="bg-white rounded-xl p-5 border border-border">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h3 className="font-semibold">{seq.name}</h3>
                  <p className="text-xs text-text-muted">{seq.trigger}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs bg-accent/10 text-accent px-2 py-1 rounded-full">
                    {activeCount} leads activos
                  </span>
                  <span className="text-xs text-text-muted">{seq.steps.length} pasos</span>
                </div>
              </div>

              <div className="flex items-center gap-2 overflow-x-auto pb-2">
                {seq.steps.map((step, i) => (
                  <div key={i} className="flex items-center gap-2 flex-shrink-0">
                    <div className="bg-surface-alt rounded-lg p-2 text-center min-w-[140px]">
                      <p className="text-[10px] text-text-muted mb-1">Día {step.day}</p>
                      <p className="text-xs">{step.message}</p>
                    </div>
                    {i < seq.steps.length - 1 && (
                      <div className="text-text-muted">→</div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
