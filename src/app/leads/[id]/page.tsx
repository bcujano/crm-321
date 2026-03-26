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
  LeadSource,
  ServiceType,
  Agent,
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
  Save,
  X,
  Check,
  ExternalLink,
} from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { fetchLead, patchLead, removeLeadApi, fetchAgents, createRetellCall, getChatwootConversation, sendChatwootMessage, createCitaManual } from '@/lib/api'
import { useAuth } from '@/lib/auth-context'

function normalizePhoneForWhatsApp(phone: string): string {
  let cleaned = phone.replace(/[\s\-\(\)\+]/g, '')
  // If starts with 0 (local Ecuador format like 0996929624)
  if (cleaned.startsWith('0') && cleaned.length === 10) {
    cleaned = '593' + cleaned.substring(1)
  }
  // If already has 593 prefix
  if (cleaned.startsWith('593')) {
    return cleaned
  }
  // If it's just 9 digits (like 996929624)
  if (cleaned.length === 9 && cleaned.startsWith('9')) {
    return '593' + cleaned
  }
  // Default: return as is
  return cleaned
}

const activityIcons: Record<string, React.ElementType> = {
  mensaje: MessageSquare,
  llamada: Phone,
  llamada_ia: Phone,
  videollamada: Video,
  cotizacion: FileText,
  seguimiento_auto: Clock,
  nota: Edit3,
  cambio_etapa: ChevronRight,
}

export default function LeadDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const router = useRouter()
  const { isAdmin } = useAuth()
  const [lead, setLead] = useState<Lead | null>(null)
  const [activities, setActivities] = useState<LeadActivity[]>([])
  const [agents, setAgents] = useState<Agent[]>([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [callingAI, setCallingAI] = useState(false)
  const [callResult, setCallResult] = useState<string | null>(null)
  const [callPolling, setCallPolling] = useState(false)
  const [draft, setDraft] = useState<Partial<Lead>>({})
  const [chatwootData, setChatwootData] = useState<any>(null)
  const [chatwootLoading, setChatwootLoading] = useState(false)
  const [showChatwoot, setShowChatwoot] = useState(false)
  const [chatwootMsg, setChatwootMsg] = useState('')
  const [sendingCW, setSendingCW] = useState(false)
  const [showVideollamada, setShowVideollamada] = useState(false)
  const [videollamadaDate, setVideollamadaDate] = useState('')
  const [videollamadaTime, setVideollamadaTime] = useState('')
  const [videollamadaDuration, setVideollamadaDuration] = useState(30)
  const [videollamadaNotas, setVideollamadaNotas] = useState('')
  const [schedulingCall, setSchedulingCall] = useState(false)

  useEffect(() => {
    fetchLead(id).then(({ lead, activities }) => {
      setLead(lead)
      setActivities(activities)
      setLoading(false)
    }).catch(() => setLoading(false))
    // Fetch agents for assignment dropdown
    if (isAdmin) {
      fetchAgents().then(setAgents).catch(() => {})
    }
  }, [id, isAdmin])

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

  const startEdit = () => {
    setDraft({ ...lead })
    setEditing(true)
  }

  const cancelEdit = () => {
    setDraft({})
    setEditing(false)
  }

  const saveEdit = async () => {
    setSaving(true)
    try {
      const changes: Partial<Lead> = {}
      const keys: (keyof Lead)[] = [
        'nombre', 'telefono', 'email', 'ubicacion_proyecto', 'servicio_detalle',
        'source', 'service_type', 'presupuesto_estimado', 'metros_cuadrados',
        'tiene_terreno', 'tiene_financiamiento', 'necesidad_score', 'urgencia_score',
        'cotizacion_numero', 'cotizacion_monto', 'notas', 'agente_asignado',
        'cedula_ruc', 'tipo_proyecto', 'monto_cerrado', 'motivo_perdida', 'agent_id',
      ]
      for (const k of keys) {
        if (draft[k] !== lead[k]) {
          (changes as Record<string, unknown>)[k] = draft[k]
        }
      }
      if (Object.keys(changes).length > 0) {
        const updated = await patchLead(id, changes)
        setLead(updated)
      }
      setEditing(false)
    } catch {
      // keep editing on error
    } finally {
      setSaving(false)
    }
  }

  const d = editing ? draft : lead
  const setField = (key: string, value: unknown) => {
    setDraft((prev) => ({ ...prev, [key]: value }))
  }

  const nupTotal = (d.necesidad_score ?? 0) + (d.urgencia_score ?? 0)

  const handleStageChange = async (newStage: LeadStage) => {
    if (editing) {
      setField('stage', newStage)
      return
    }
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
    if (editing) {
      setField('temperature', newTemp)
      return
    }
    setLead({ ...lead, temperature: newTemp, updated_at: new Date().toISOString() })
    try {
      await patchLead(id, { temperature: newTemp })
    } catch {
      // revert silently
    }
  }

  async function handleSendChatwoot() {
    if (!chatwootMsg.trim() || !chatwootData?.conversation_id || sendingCW) return
    setSendingCW(true)
    try {
      await sendChatwootMessage(chatwootData.conversation_id, chatwootMsg)
      setChatwootMsg('')
    } catch (err) {
      alert('Error enviando mensaje')
    }
    setSendingCW(false)
  }

  async function handleScheduleVideollamada() {
    if (!videollamadaDate || !videollamadaTime || schedulingCall) return
    setSchedulingCall(true)
    try {
      const fechaHora = `${videollamadaDate}T${videollamadaTime}:00`
      const cita = await createCitaManual({
        lead_id: id,
        fecha_hora: new Date(fechaHora + '-05:00').toISOString(),
        duracion_minutos: videollamadaDuration,
        tipo: 'videollamada',
        notas: videollamadaNotas,
        lead_name: lead?.nombre,
        lead_phone: lead?.telefono,
      })
      setShowVideollamada(false)
      setVideollamadaDate('')
      setVideollamadaTime('')
      setVideollamadaNotas('')
      // Open Google Calendar link if available
      if (cita.google_calendar_link) {
        window.open(cita.google_calendar_link, '_blank')
      }
      // Refresh activities
      fetchLead(id).then(({ activities: a }) => setActivities(a)).catch(() => {})
      alert('Videollamada agendada exitosamente' + (cita.google_calendar_link ? ' (Google Meet creado)' : ''))
    } catch (err: any) {
      alert('Error al agendar: ' + (err.message || 'Error desconocido'))
    }
    setSchedulingCall(false)
  }

  const inputClass = 'w-full px-2 py-1 text-sm border border-border rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-accent/30'
  const selectClass = 'w-full px-2 py-1 text-sm border border-border rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-accent/30'

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <Link href="/pipeline" className="inline-flex items-center gap-1 text-sm text-text-muted hover:text-text">
          <ArrowLeft size={16} /> Volver al pipeline
        </Link>
        {!editing ? (
          <button
            onClick={startEdit}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-accent text-white rounded-lg hover:bg-accent/90 transition-colors"
          >
            <Edit3 size={14} /> Editar
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <button
              onClick={cancelEdit}
              className="inline-flex items-center gap-1 px-3 py-2 text-sm border border-border rounded-lg hover:bg-surface-alt transition-colors"
            >
              <X size={14} /> Cancelar
            </button>
            <button
              onClick={saveEdit}
              disabled={saving}
              className="inline-flex items-center gap-1 px-4 py-2 text-sm font-medium bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50"
            >
              {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
              Guardar
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Header */}
          <div className="bg-white rounded-xl p-6 border border-border">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                {editing ? (
                  <div className="space-y-2">
                    <input
                      value={d.nombre || ''}
                      onChange={(e) => setField('nombre', e.target.value)}
                      className="w-full text-2xl font-bold px-2 py-1 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/30"
                      placeholder="Nombre del cliente"
                    />
                    <input
                      value={d.servicio_detalle || ''}
                      onChange={(e) => setField('servicio_detalle', e.target.value)}
                      className={inputClass}
                      placeholder="Detalle del servicio"
                    />
                  </div>
                ) : (
                  <>
                    <h1 className="text-2xl font-bold">{lead.nombre}</h1>
                    <p className="text-text-muted mt-1">
                      {lead.servicio_detalle || SERVICE_LABELS[lead.service_type]}
                    </p>
                  </>
                )}
              </div>
              <div className="flex items-center gap-2 ml-4">
                {(['frio', 'tibio', 'caliente'] as LeadTemperature[]).map((temp) => (
                  <button
                    key={temp}
                    onClick={() => handleTempChange(temp)}
                    className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                      (d.temperature ?? lead.temperature) === temp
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
              {editing ? (
                <div className="flex flex-wrap gap-3 w-full">
                  <div className="flex items-center gap-2">
                    <Phone size={14} className="text-text-muted" />
                    <input
                      value={d.telefono || ''}
                      onChange={(e) => setField('telefono', e.target.value)}
                      className={inputClass}
                      placeholder="Teléfono"
                      style={{ width: '160px' }}
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <Mail size={14} className="text-text-muted" />
                    <input
                      value={d.email || ''}
                      onChange={(e) => setField('email', e.target.value)}
                      className={inputClass}
                      placeholder="Email"
                      style={{ width: '200px' }}
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin size={14} className="text-text-muted" />
                    <input
                      value={d.ubicacion_proyecto || ''}
                      onChange={(e) => setField('ubicacion_proyecto', e.target.value)}
                      className={inputClass}
                      placeholder="Ubicación"
                      style={{ width: '200px' }}
                    />
                  </div>
                </div>
              ) : (
                <>
                  {lead.telefono && (
                    <a href={`https://wa.me/${normalizePhoneForWhatsApp(lead.telefono)}`} target="_blank" className="flex items-center gap-2 text-sm text-text-muted hover:text-accent">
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
                </>
              )}
            </div>
          </div>

          {/* Stage progression */}
          <div className="bg-white rounded-xl p-6 border border-border">
            <h3 className="font-semibold mb-4">Progreso</h3>
            <div className="flex items-center gap-1">
              {STAGE_ORDER.filter((s) => !s.startsWith('cerrado')).map((stage) => {
                const conf = STAGE_CONFIG[stage]
                const currentStage = d.stage ?? lead.stage
                const currentIdx = STAGE_ORDER.indexOf(currentStage)
                const thisIdx = STAGE_ORDER.indexOf(stage)
                const isActive = thisIdx <= currentIdx
                const isCurrent = currentStage === stage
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
                  (d.stage ?? lead.stage) === 'cerrado_ganado' ? 'bg-green-500 text-white' : 'bg-green-50 text-green-600 hover:bg-green-100'
                }`}
              >
                Cerrado Ganado
              </button>
              <button
                onClick={() => handleStageChange('cerrado_perdido')}
                className={`flex-1 py-2 text-xs font-medium rounded transition-all ${
                  (d.stage ?? lead.stage) === 'cerrado_perdido' ? 'bg-gray-500 text-white' : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
                }`}
              >
                Cerrado Perdido
              </button>
            </div>
          </div>

          {/* Notas */}
          <div className="bg-white rounded-xl p-6 border border-border">
            <h3 className="font-semibold mb-3">Notas</h3>
            {editing ? (
              <textarea
                value={d.notas || ''}
                onChange={(e) => setField('notas', e.target.value)}
                rows={6}
                className="w-full px-3 py-2 text-sm border border-border rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-accent/30 resize-y"
                placeholder="Agrega notas sobre este lead..."
              />
            ) : (
              lead.notas ? (
                <p className="text-sm text-text-muted whitespace-pre-wrap">{lead.notas}</p>
              ) : (
                <p className="text-sm text-text-muted italic">Sin notas</p>
              )
            )}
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
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          {/* NUP Scores */}
          <div className="bg-white rounded-xl p-5 border border-border">
            <h3 className="font-semibold mb-3">Calificación NUP</h3>
            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-text-muted">Necesidad</span>
                  {editing ? (
                    <select
                      value={d.necesidad_score ?? 0}
                      onChange={(e) => setField('necesidad_score', Number(e.target.value))}
                      className="text-xs border border-border rounded px-1 bg-white"
                    >
                      {[0,1,2,3,4,5].map((n) => <option key={n} value={n}>{n}</option>)}
                    </select>
                  ) : (
                    <span className="font-medium">{lead.necesidad_score}/5</span>
                  )}
                </div>
                <div className="w-full bg-surface-alt rounded-full h-2">
                  <div className="bg-blue-500 h-full rounded-full transition-all" style={{ width: `${((d.necesidad_score ?? 0) / 5) * 100}%` }} />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-text-muted">Urgencia</span>
                  {editing ? (
                    <select
                      value={d.urgencia_score ?? 0}
                      onChange={(e) => setField('urgencia_score', Number(e.target.value))}
                      className="text-xs border border-border rounded px-1 bg-white"
                    >
                      {[0,1,2,3,4,5].map((n) => <option key={n} value={n}>{n}</option>)}
                    </select>
                  ) : (
                    <span className="font-medium">{lead.urgencia_score}/5</span>
                  )}
                </div>
                <div className="w-full bg-surface-alt rounded-full h-2">
                  <div className="bg-orange-500 h-full rounded-full transition-all" style={{ width: `${((d.urgencia_score ?? 0) / 5) * 100}%` }} />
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

          {/* Details */}
          <div className="bg-white rounded-xl p-5 border border-border">
            <h3 className="font-semibold mb-3">Detalles</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between items-center">
                <span className="text-text-muted">Origen</span>
                {editing ? (
                  <select value={d.source ?? ''} onChange={(e) => setField('source', e.target.value)} className={selectClass} style={{ width: '140px' }}>
                    {Object.entries(SOURCE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                ) : (
                  <span>{SOURCE_LABELS[lead.source]}</span>
                )}
              </div>
              <div className="flex justify-between items-center">
                <span className="text-text-muted">Servicio</span>
                {editing ? (
                  <select value={d.service_type ?? ''} onChange={(e) => setField('service_type', e.target.value)} className={selectClass} style={{ width: '140px' }}>
                    {Object.entries(SERVICE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                ) : (
                  <span className="text-right">{SERVICE_LABELS[lead.service_type]}</span>
                )}
              </div>
              <div className="flex justify-between items-center">
                <span className="text-text-muted">Presupuesto</span>
                {editing ? (
                  <input
                    type="number"
                    value={d.presupuesto_estimado ?? ''}
                    onChange={(e) => setField('presupuesto_estimado', e.target.value ? Number(e.target.value) : null)}
                    className={inputClass}
                    style={{ width: '120px', textAlign: 'right' }}
                    placeholder="$0"
                  />
                ) : (
                  <span className="font-medium">
                    {lead.presupuesto_estimado ? `$${Number(lead.presupuesto_estimado).toLocaleString()}` : '—'}
                  </span>
                )}
              </div>
              <div className="flex justify-between items-center">
                <span className="text-text-muted">m²</span>
                {editing ? (
                  <input
                    type="number"
                    value={d.metros_cuadrados ?? ''}
                    onChange={(e) => setField('metros_cuadrados', e.target.value ? Number(e.target.value) : null)}
                    className={inputClass}
                    style={{ width: '80px', textAlign: 'right' }}
                  />
                ) : (
                  <span>{lead.metros_cuadrados ?? '—'}</span>
                )}
              </div>
              <div className="flex justify-between items-center">
                <span className="text-text-muted">Terreno</span>
                {editing ? (
                  <button
                    onClick={() => setField('tiene_terreno', !d.tiene_terreno)}
                    className={`px-3 py-0.5 rounded-full text-xs font-medium transition-colors ${d.tiene_terreno ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}
                  >
                    {d.tiene_terreno ? 'Sí' : 'No'}
                  </button>
                ) : (
                  <span>{lead.tiene_terreno ? 'Sí' : 'No'}</span>
                )}
              </div>
              <div className="flex justify-between items-center">
                <span className="text-text-muted">Financiamiento</span>
                {editing ? (
                  <button
                    onClick={() => setField('tiene_financiamiento', !d.tiene_financiamiento)}
                    className={`px-3 py-0.5 rounded-full text-xs font-medium transition-colors ${d.tiene_financiamiento ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}
                  >
                    {d.tiene_financiamiento ? 'Sí' : 'No'}
                  </button>
                ) : (
                  <span>{lead.tiene_financiamiento ? 'Sí' : 'No'}</span>
                )}
              </div>
              <div className="flex justify-between items-center">
                <span className="text-text-muted">Agente</span>
                {editing && isAdmin && agents.length > 0 ? (
                  <select
                    value={d.agent_id ?? ''}
                    onChange={(e) => {
                      const agentId = e.target.value || null
                      setField('agent_id', agentId)
                      const selected = agents.find((a) => a.id === agentId)
                      if (selected) setField('agente_asignado', selected.nombre)
                    }}
                    className={selectClass}
                    style={{ width: '150px' }}
                  >
                    <option value="">Sin asignar</option>
                    {agents.filter((a) => a.active).map((a) => (
                      <option key={a.id} value={a.id}>{a.nombre}</option>
                    ))}
                  </select>
                ) : (
                  <span>
                    {lead.agent_id
                      ? agents.find((a) => a.id === lead.agent_id)?.nombre || lead.agente_asignado
                      : lead.agente_asignado || 'Sin asignar'}
                  </span>
                )}
              </div>
              <div className="flex justify-between items-center">
                <span className="text-text-muted">Seguimientos</span>
                <span>{lead.seguimientos_enviados}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-text-muted">Cotización #</span>
                {editing ? (
                  <input
                    value={d.cotizacion_numero ?? ''}
                    onChange={(e) => setField('cotizacion_numero', e.target.value || null)}
                    className={inputClass}
                    style={{ width: '120px', textAlign: 'right' }}
                    placeholder="COT-..."
                  />
                ) : (
                  <span>{lead.cotizacion_numero || '—'}</span>
                )}
              </div>
              <div className="flex justify-between items-center">
                <span className="text-text-muted">Monto cotizado</span>
                {editing ? (
                  <input
                    type="number"
                    value={d.cotizacion_monto ?? ''}
                    onChange={(e) => setField('cotizacion_monto', e.target.value ? Number(e.target.value) : null)}
                    className={inputClass}
                    style={{ width: '120px', textAlign: 'right' }}
                    placeholder="$0"
                  />
                ) : (
                  <span className="font-medium">
                    {lead.cotizacion_monto ? `$${Number(lead.cotizacion_monto).toLocaleString()}` : '—'}
                  </span>
                )}
              </div>
              {(editing || lead.monto_cerrado) && (
                <div className="flex justify-between items-center">
                  <span className="text-text-muted">Monto cerrado</span>
                  {editing ? (
                    <input
                      type="number"
                      value={d.monto_cerrado ?? ''}
                      onChange={(e) => setField('monto_cerrado', e.target.value ? Number(e.target.value) : null)}
                      className={inputClass}
                      style={{ width: '120px', textAlign: 'right' }}
                      placeholder="$0"
                    />
                  ) : (
                    <span className="font-medium">${Number(lead.monto_cerrado).toLocaleString()}</span>
                  )}
                </div>
              )}
              {(editing || lead.cedula_ruc) && (
                <div className="flex justify-between items-center">
                  <span className="text-text-muted">Cédula/RUC</span>
                  {editing ? (
                    <input
                      value={d.cedula_ruc ?? ''}
                      onChange={(e) => setField('cedula_ruc', e.target.value || null)}
                      className={inputClass}
                      style={{ width: '120px', textAlign: 'right' }}
                    />
                  ) : (
                    <span>{lead.cedula_ruc}</span>
                  )}
                </div>
              )}
              {(editing || lead.motivo_perdida) && (
                <div className="flex justify-between items-center">
                  <span className="text-text-muted">Motivo pérdida</span>
                  {editing ? (
                    <input
                      value={d.motivo_perdida ?? ''}
                      onChange={(e) => setField('motivo_perdida', e.target.value || null)}
                      className={inputClass}
                      style={{ width: '140px', textAlign: 'right' }}
                    />
                  ) : (
                    <span>{lead.motivo_perdida}</span>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Quick Actions */}
          <div className="bg-white rounded-xl p-5 border border-border">
            <h3 className="font-semibold mb-3">Acciones rápidas</h3>
            <div className="space-y-2">
              {lead.telefono && (
                <a
                  href={`https://wa.me/${normalizePhoneForWhatsApp(lead.telefono)}`}
                  target="_blank"
                  className="flex items-center gap-2 w-full px-3 py-2 text-sm bg-green-50 text-green-700 rounded-lg hover:bg-green-100 transition-colors"
                >
                  <MessageSquare size={14} /> Enviar WhatsApp
                </a>
              )}
              {lead.telefono && (
                <button
                  onClick={async () => {
                    if (!chatwootData) {
                      setChatwootLoading(true)
                      try {
                        const data = await getChatwootConversation(normalizePhoneForWhatsApp(lead.telefono!))
                        setChatwootData(data)
                      } catch {}
                      setChatwootLoading(false)
                    }
                    setShowChatwoot(true)
                  }}
                  className="flex items-center gap-2 w-full px-3 py-2 text-sm bg-orange-50 text-orange-700 rounded-lg hover:bg-orange-100 transition-colors"
                >
                  {chatwootLoading ? <Loader2 size={14} className="animate-spin" /> : <MessageSquare size={14} />} Chatwoot
                </button>
              )}
              {lead.telefono && (
                <a
                  href={`tel:${lead.telefono}`}
                  className="flex items-center gap-2 w-full px-3 py-2 text-sm bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100 transition-colors"
                >
                  <Phone size={14} /> Llamar
                </a>
              )}
              {lead.telefono && (
                <button
                  onClick={async () => {
                    if (callingAI || callPolling) return
                    setCallingAI(true)
                    setCallResult(null)
                    try {
                      const { call_id } = await createRetellCall(id)
                      setCallResult(`Llamada en curso...`)
                      setCallingAI(false)
                      setCallPolling(true)

                      // Poll for call completion: check activities every 5s, max 5 min
                      const maxPolls = 60 // 60 * 5s = 5 minutes
                      let polls = 0
                      const baselineCount = activities.length

                      const pollInterval = setInterval(async () => {
                        polls++
                        try {
                          const { activities: freshActivities } = await fetchLead(id)
                          // Look for a new activity indicating call ended
                          const callEndedActivity = freshActivities.find(
                            (a: LeadActivity) =>
                              a.type.includes('llamada') &&
                              (a.description?.includes('finalizada') || a.description?.includes('terminada')) &&
                              freshActivities.indexOf(a) < freshActivities.length - baselineCount + 5
                          )
                          // Check if there are new llamada activities with duration info
                          const newCallActivity = freshActivities.find(
                            (a: LeadActivity) =>
                              a.type.includes('llamada') &&
                              a.description?.includes('Duración') &&
                              !activities.some((old) => old.id === a.id)
                          )

                          if (callEndedActivity || newCallActivity) {
                            const ended = newCallActivity || callEndedActivity
                            setCallResult(`Llamada finalizada - ${(ended?.description || '').substring(0, 120)}`)
                            setActivities(freshActivities)
                            setCallPolling(false)
                            clearInterval(pollInterval)
                          } else if (freshActivities.length !== activities.length) {
                            // Update activities even if call not ended yet
                            setActivities(freshActivities)
                          }
                        } catch {
                          // Silently continue polling on error
                        }

                        if (polls >= maxPolls) {
                          setCallResult('Llamada en curso (tiempo de espera agotado - revisa las actividades)')
                          setCallPolling(false)
                          clearInterval(pollInterval)
                          // Final refresh
                          fetchLead(id).then(({ activities: a }) => setActivities(a)).catch(() => {})
                        }
                      }, 5000)
                    } catch (err: any) {
                      setCallResult(`Error: ${err.message}`)
                      setCallingAI(false)
                    }
                  }}
                  disabled={callingAI || callPolling}
                  className="flex items-center gap-2 w-full px-3 py-2 text-sm bg-indigo-50 text-indigo-700 rounded-lg hover:bg-indigo-100 transition-colors disabled:opacity-50"
                >
                  {callingAI ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : callPolling ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <Phone size={14} />
                  )}
                  {callingAI ? 'Iniciando...' : callPolling ? 'Llamada en curso...' : 'Llamar con IA'}
                </button>
              )}
              {callResult && (
                <div className={`text-xs px-2 py-1.5 rounded flex items-center gap-2 ${
                  callResult.startsWith('Error')
                    ? 'text-red-600 bg-red-50'
                    : callResult.includes('en curso')
                    ? 'text-indigo-600 bg-indigo-50'
                    : 'text-green-600 bg-green-50'
                }`}>
                  {callPolling && (
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-indigo-500"></span>
                    </span>
                  )}
                  {callResult}
                </div>
              )}
              <Link
                href={`/cotizacion/${id}`}
                className="flex items-center gap-2 w-full px-3 py-2 text-sm bg-amber-50 text-amber-700 rounded-lg hover:bg-amber-100 transition-colors"
              >
                <FileText size={14} /> Generar cotización
              </Link>
              <button
                onClick={() => setShowVideollamada(true)}
                className="flex items-center gap-2 w-full px-3 py-2 text-sm bg-purple-50 text-purple-700 rounded-lg hover:bg-purple-100 transition-colors"
              >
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

      {/* Chatwoot Modal */}
      {showChatwoot && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl w-full max-w-2xl max-h-[80vh] flex flex-col">
            <div className="flex items-center justify-between p-4 border-b">
              <h3 className="font-bold text-lg">Conversación Chatwoot</h3>
              <div className="flex items-center gap-2">
                {chatwootData?.conversation_url && (
                  <a
                    href={chatwootData.conversation_url}
                    target="_blank"
                    className="flex items-center gap-1 px-3 py-1.5 text-xs bg-orange-100 text-orange-700 rounded-lg hover:bg-orange-200 transition-colors"
                  >
                    <ExternalLink size={12} /> Abrir en Chatwoot
                  </a>
                )}
                <button onClick={() => setShowChatwoot(false)} className="p-1 hover:bg-gray-100 rounded">
                  <X size={18} />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              {chatwootLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="animate-spin text-orange-500" size={32} />
                </div>
              ) : !chatwootData?.found ? (
                <div className="text-center py-12 text-text-muted">
                  <MessageSquare size={40} className="mx-auto mb-3 opacity-30" />
                  <p className="font-medium">Contacto no encontrado en Chatwoot</p>
                  <p className="text-sm mt-1">El número {lead.telefono} no tiene conversaciones en Chatwoot</p>
                  {chatwootData?.chatwoot_url && (
                    <a
                      href={chatwootData.chatwoot_url}
                      target="_blank"
                      className="inline-flex items-center gap-1 mt-3 text-sm text-orange-600 hover:underline"
                    >
                      <ExternalLink size={12} /> Ir a Chatwoot
                    </a>
                  )}
                </div>
              ) : (
                <div>
                  <div className="mb-4 p-3 bg-orange-50 rounded-lg">
                    <p className="text-sm"><strong>Contacto ID:</strong> {chatwootData.contact_id}</p>
                    {chatwootData.conversation_id && (
                      <p className="text-sm"><strong>Conversación:</strong> #{chatwootData.conversation_id}</p>
                    )}
                    <p className="text-sm"><strong>Conversaciones:</strong> {chatwootData.conversations?.length || 0}</p>
                  </div>
                  {chatwootData.conversation_id && (
                    <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-lg text-center">
                      <p className="text-sm text-green-700 mb-2">Conversación activa encontrada</p>
                      <a
                        href={chatwootData.conversation_url}
                        target="_blank"
                        className="inline-flex items-center gap-2 px-4 py-2 bg-orange-600 text-white rounded-lg text-sm hover:bg-orange-700 transition-colors"
                      >
                        <ExternalLink size={14} /> Ver conversación completa en Chatwoot
                      </a>
                    </div>
                  )}
                  {chatwootData.conversation_id && (
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={chatwootMsg}
                        onChange={(e) => setChatwootMsg(e.target.value)}
                        placeholder="Enviar mensaje por Chatwoot..."
                        className="flex-1 border rounded-lg px-3 py-2 text-sm"
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && chatwootMsg.trim() && !sendingCW) {
                            e.preventDefault()
                            handleSendChatwoot()
                          }
                        }}
                      />
                      <button
                        onClick={handleSendChatwoot}
                        disabled={!chatwootMsg.trim() || sendingCW}
                        className="px-4 py-2 bg-orange-600 text-white rounded-lg text-sm hover:bg-orange-700 disabled:opacity-50"
                      >
                        {sendingCW ? 'Enviando...' : 'Enviar'}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Videollamada Scheduling Modal */}
      {showVideollamada && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl w-full max-w-md">
            <div className="flex items-center justify-between p-4 border-b">
              <h3 className="font-bold text-lg">Agendar videollamada</h3>
              <button onClick={() => setShowVideollamada(false)} className="p-1 hover:bg-gray-100 rounded">
                <X size={16} />
              </button>
            </div>
            <div className="p-4 space-y-4">
              <p className="text-sm text-text-muted">
                Se creara un evento en Google Calendar con Google Meet para <strong>{lead?.nombre || 'este lead'}</strong>.
              </p>
              <div>
                <label className="block text-sm font-medium mb-1">Fecha</label>
                <input
                  type="date"
                  value={videollamadaDate}
                  onChange={(e) => setVideollamadaDate(e.target.value)}
                  className={inputClass}
                  min={new Date().toISOString().split('T')[0]}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Hora</label>
                <input
                  type="time"
                  value={videollamadaTime}
                  onChange={(e) => setVideollamadaTime(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Duracion (minutos)</label>
                <select
                  value={videollamadaDuration}
                  onChange={(e) => setVideollamadaDuration(Number(e.target.value))}
                  className={selectClass}
                >
                  <option value={15}>15 min</option>
                  <option value={30}>30 min</option>
                  <option value={45}>45 min</option>
                  <option value={60}>1 hora</option>
                  <option value={90}>1.5 horas</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Notas (opcional)</label>
                <textarea
                  value={videollamadaNotas}
                  onChange={(e) => setVideollamadaNotas(e.target.value)}
                  className={inputClass}
                  rows={2}
                  placeholder="Temas a tratar, preparacion, etc."
                />
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  onClick={() => setShowVideollamada(false)}
                  className="flex-1 px-4 py-2 text-sm border border-border rounded-lg hover:bg-gray-50"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleScheduleVideollamada}
                  disabled={!videollamadaDate || !videollamadaTime || schedulingCall}
                  className="flex-1 px-4 py-2 text-sm bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {schedulingCall ? <Loader2 size={14} className="animate-spin" /> : <Video size={14} />}
                  {schedulingCall ? 'Agendando...' : 'Agendar con Meet'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
