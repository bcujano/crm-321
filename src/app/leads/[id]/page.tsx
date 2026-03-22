'use client'

import { use, useState, useEffect } from 'react'
import {
  STAGE_CONFIG,
  STAGE_ORDER,
  SOURCE_LABELS,
  SERVICE_LABELS,
  Lead,
  LeadActivity,
  LeadStage,
  LeadTemperature,
} from '@/types'
import {
  ArrowLeft,
  Phone,
  Mail,
  MapPin,
  MessageSquare,
  FileText,
  Video,
  Clock,
  ChevronRight,
  Edit3,
  Loader2,
  Trash2,
} from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { format, formatDistanceToNow } from 'date-fns'
import { es } from 'date-fns/locale'
import { fetchLead, patchLead, removeLeadApi } from '@/lib/api'

const activityIcons: Record<string, React.ElementType> = {
  mensaje: MessageSquare,
  llamada: Phone,
  videollamada: Video,
  cotizacion: FileText,
  seguimiento_auto: Clock,
  nota: Edit3,
  cambio_etapa: ChevronRight,
}

export default function LeadDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const router = useRouter()
  const [lead, setLead] = useState<Lead | null>(null)
  const [activities, setActivities] = useState<LeadActivity[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchLead(id).then(({ lead, activities }) => {
      setLead(lead)
      setActivities(activities)
      setLoading(false)
    }).catch(() => setLoading(false))
  }, [id])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="animate-spin text-accent" size={32} />
      </div>
    )
  }

  if (!lead) {
    return (
      <div className="flex items-center justify-center h-96">
        <p className="text-text-muted">Lead no encontrado</p>
      </div>
    )
  }

  const nupTotal = lead.necesidad_score + lead.urgencia_score

  const handleStageChange = async (newStage: LeadStage) => {
    const prev = lead.stage
    setLead({ ...lead, stage: newStage, updated_at: new Date().toISOString() })
    try {
      await patchLead(id, { stage: newStage })
      const updated = await fetchLead(id)
      setActivities(updated.activities)
    } catch {
      setLead({ ...lead, stage: prev })
    }
  }

  const handleTempChange = async (newTemp: LeadTemperature) => {
    setLead({ ...lead, temperature: newTemp, updated_at: new Date().toISOString() })
    try {
      await patchLead(id, { temperature: newTemp })
    } catch {
      // revert silently
    }
  }

  return (
    <div>
      <Link href="/pipeline" className="inline-flex items-center gap-1 text-sm text-text-muted hover:text-text mb-4">
        <ArrowLeft size={16} /> Volver al pipeline
      </Link>

      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2 space-y-6">
          {/* Header */}
          <div className="bg-white rounded-xl p-6 border border-border">
            <div className="flex items-start justify-between">
              <div>
                <h1 className="text-2xl font-bold">{lead.nombre}</h1>
                <p className="text-text-muted mt-1">
                  {lead.servicio_detalle || SERVICE_LABELS[lead.service_type]}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {(['frio', 'tibio', 'caliente'] as LeadTemperature[]).map((temp) => (
                  <button
                    key={temp}
                    onClick={() => handleTempChange(temp)}
                    className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                      lead.temperature === temp
                        ? temp === 'caliente' ? 'bg-red-100 text-red-600' :
                          temp === 'tibio' ? 'bg-amber-100 text-amber-600' : 'bg-blue-100 text-blue-600'
                        : 'bg-surface-alt text-text-muted hover:bg-border'
                    }`}
                  >
                    {temp === 'caliente' ? 'Caliente' : temp === 'tibio' ? 'Tibio' : 'Frío'}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-6 mt-4 pt-4 border-t border-border">
              {lead.telefono && (
                <a href={`https://wa.me/${lead.telefono}`} target="_blank" className="flex items-center gap-2 text-sm text-text-muted hover:text-accent">
                  <Phone size={14} /> {lead.telefono}
                </a>
              )}
              {lead.email && (
                <a href={`mailto:${lead.email}`} className="flex items-center gap-2 text-sm text-text-muted hover:text-accent">
                  <Mail size={14} /> {lead.email}
                </a>
              )}
              {lead.ubicacion_proyecto && (
                <span className="flex items-center gap-2 text-sm text-text-muted">
                  <MapPin size={14} /> {lead.ubicacion_proyecto}
                </span>
              )}
            </div>
          </div>

          {/* Stage progression */}
          <div className="bg-white rounded-xl p-6 border border-border">
            <h3 className="font-semibold mb-4">Progreso</h3>
            <div className="flex items-center gap-1">
              {STAGE_ORDER.filter((s) => !s.startsWith('cerrado')).map((stage) => {
                const conf = STAGE_CONFIG[stage]
                const currentIdx = STAGE_ORDER.indexOf(lead.stage)
                const thisIdx = STAGE_ORDER.indexOf(stage)
                const isActive = thisIdx <= currentIdx
                const isCurrent = lead.stage === stage
                return (
                  <button
                    key={stage}
                    onClick={() => handleStageChange(stage)}
                    className={`flex-1 py-2 text-xs font-medium text-center rounded transition-all ${
                      isCurrent
                        ? 'text-white shadow-md'
                        : isActive
                        ? 'text-white/80'
                        : 'bg-surface-alt text-text-muted hover:bg-border'
                    }`}
                    style={isActive ? { backgroundColor: conf.color } : undefined}
                  >
                    {conf.label}
                  </button>
                )
              })}
            </div>
            <div className="flex gap-2 mt-3">
              <button
                onClick={() => handleStageChange('cerrado_ganado')}
                className={`flex-1 py-2 text-xs font-medium rounded transition-all ${
                  lead.stage === 'cerrado_ganado' ? 'bg-green-500 text-white' : 'bg-green-50 text-green-600 hover:bg-green-100'
                }`}
              >
                Cerrado Ganado
              </button>
              <button
                onClick={() => handleStageChange('cerrado_perdido')}
                className={`flex-1 py-2 text-xs font-medium rounded transition-all ${
                  lead.stage === 'cerrado_perdido' ? 'bg-gray-500 text-white' : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
                }`}
              >
                Cerrado Perdido
              </button>
            </div>
          </div>

          {/* Timeline */}
          <div className="bg-white rounded-xl p-6 border border-border">
            <h3 className="font-semibold mb-4">Actividad</h3>
            {activities.length === 0 ? (
              <p className="text-sm text-text-muted py-4 text-center">Sin actividad registrada</p>
            ) : (
              <div className="space-y-4">
                {activities.map((activity) => {
                  const Icon = activityIcons[activity.type] || MessageSquare
                  return (
                    <div key={activity.id} className="flex gap-3">
                      <div className="w-8 h-8 rounded-full bg-surface-alt flex items-center justify-center flex-shrink-0">
                        <Icon size={14} className="text-text-muted" />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm">{activity.description}</p>
                        <p className="text-xs text-text-muted mt-1">
                          {format(new Date(activity.created_at), "d MMM yyyy, HH:mm", { locale: es })}
                        </p>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {lead.notas && (
            <div className="bg-white rounded-xl p-6 border border-border">
              <h3 className="font-semibold mb-3">Notas</h3>
              <p className="text-sm text-text-muted whitespace-pre-wrap">{lead.notas}</p>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          <div className="bg-white rounded-xl p-5 border border-border">
            <h3 className="font-semibold mb-3">Calificación NUP</h3>
            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-text-muted">Necesidad</span>
                  <span className="font-medium">{lead.necesidad_score}/5</span>
                </div>
                <div className="w-full bg-surface-alt rounded-full h-2">
                  <div className="bg-blue-500 h-full rounded-full" style={{ width: `${(lead.necesidad_score / 5) * 100}%` }} />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-text-muted">Urgencia</span>
                  <span className="font-medium">{lead.urgencia_score}/5</span>
                </div>
                <div className="w-full bg-surface-alt rounded-full h-2">
                  <div className="bg-orange-500 h-full rounded-full" style={{ width: `${(lead.urgencia_score / 5) * 100}%` }} />
                </div>
              </div>
              <div className="pt-2 border-t border-border">
                <div className="flex justify-between text-sm">
                  <span className="text-text-muted">Score total</span>
                  <span className={`font-bold ${nupTotal >= 8 ? 'text-green-500' : nupTotal >= 5 ? 'text-amber-500' : 'text-red-500'}`}>
                    {nupTotal}/10
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-5 border border-border">
            <h3 className="font-semibold mb-3">Detalles</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-text-muted">Origen</span>
                <span>{SOURCE_LABELS[lead.source]}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-muted">Servicio</span>
                <span className="text-right">{SERVICE_LABELS[lead.service_type]}</span>
              </div>
              {lead.presupuesto_estimado && (
                <div className="flex justify-between">
                  <span className="text-text-muted">Presupuesto</span>
                  <span className="font-medium">${Number(lead.presupuesto_estimado).toLocaleString()}</span>
                </div>
              )}
              {lead.metros_cuadrados && (
                <div className="flex justify-between">
                  <span className="text-text-muted">m2</span>
                  <span>{lead.metros_cuadrados}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-text-muted">Terreno</span>
                <span>{lead.tiene_terreno ? 'Sí' : 'No'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-muted">Financiamiento</span>
                <span>{lead.tiene_financiamiento ? 'Sí' : 'No'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-muted">Seguimientos</span>
                <span>{lead.seguimientos_enviados}</span>
              </div>
              {lead.cotizacion_numero && (
                <div className="flex justify-between">
                  <span className="text-text-muted">Cotización</span>
                  <span>{lead.cotizacion_numero}</span>
                </div>
              )}
              {lead.cotizacion_monto && (
                <div className="flex justify-between">
                  <span className="text-text-muted">Monto cotizado</span>
                  <span className="font-medium">${Number(lead.cotizacion_monto).toLocaleString()}</span>
                </div>
              )}
            </div>
          </div>

          <div className="bg-white rounded-xl p-5 border border-border">
            <h3 className="font-semibold mb-3">Acciones rápidas</h3>
            <div className="space-y-2">
              {lead.telefono && (
                <a
                  href={`https://wa.me/${lead.telefono}`}
                  target="_blank"
                  className="flex items-center gap-2 w-full px-3 py-2 text-sm bg-green-50 text-green-700 rounded-lg hover:bg-green-100 transition-colors"
                >
                  <MessageSquare size={14} /> Enviar WhatsApp
                </a>
              )}
              {lead.telefono && (
                <a
                  href={`tel:${lead.telefono}`}
                  className="flex items-center gap-2 w-full px-3 py-2 text-sm bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100 transition-colors"
                >
                  <Phone size={14} /> Llamar
                </a>
              )}
              <button className="flex items-center gap-2 w-full px-3 py-2 text-sm bg-amber-50 text-amber-700 rounded-lg hover:bg-amber-100 transition-colors">
                <FileText size={14} /> Generar cotización
              </button>
              <button className="flex items-center gap-2 w-full px-3 py-2 text-sm bg-purple-50 text-purple-700 rounded-lg hover:bg-purple-100 transition-colors">
                <Video size={14} /> Agendar videollamada
              </button>
              <button
                onClick={async () => {
                  if (confirm('¿Eliminar este lead permanentemente?')) {
                    await removeLeadApi(id)
                    router.push('/pipeline')
                  }
                }}
                className="flex items-center gap-2 w-full px-3 py-2 text-sm bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-colors"
              >
                <Trash2 size={14} /> Eliminar lead
              </button>
            </div>
          </div>

          {lead.tags && lead.tags.length > 0 && (
            <div className="bg-white rounded-xl p-5 border border-border">
              <h3 className="font-semibold mb-3">Tags</h3>
              <div className="flex flex-wrap gap-1">
                {lead.tags.map((tag) => (
                  <span key={tag} className="text-xs bg-surface-alt px-2 py-1 rounded-full text-text-muted">
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
