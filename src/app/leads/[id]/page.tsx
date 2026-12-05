'use client'

import Ayuda from '@/components/Ayuda'
import { textoActividad } from '@/lib/notas-lead'
import { plazoTexto } from '@/lib/plazo-inicio'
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
import { fetchLead, patchLead, removeLeadApi, fetchAgents, createRetellCall, getRetellCallStatus, createCitaManual, getChatwootConversation, sendChatwootMessage } from '@/lib/api'
import { Calendar } from 'lucide-react'
import { useAuth } from '@/lib/auth-context'
import { toast } from '@/lib/toast'
import { CotizacionFicha } from '@/components/CotizacionFicha'
import { CobrosLead } from '@/components/cobros/CobrosLead'
import { DocumentosCliente } from '@/components/cobros/DocumentosCliente'
import { BienvenidaAiuda } from '@/components/aiuda/BienvenidaAiuda'

function normalizePhoneForWhatsApp(phone: string): string {
  let cleaned = phone.replace(/[\s\-\(\)\+]/g, '')
  if (cleaned.startsWith('0') && cleaned.length === 10) {
    cleaned = '593' + cleaned.substring(1)
  }
  if (cleaned.startsWith('593')) return cleaned
  if (cleaned.length === 9 && cleaned.startsWith('9')) return '593' + cleaned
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
  const [draft, setDraft] = useState<Partial<Lead>>({})
  const [chatwootData, setChatwootData] = useState<any>(null)
  const [chatwootLoading, setChatwootLoading] = useState(false)
  const [showChatwoot, setShowChatwoot] = useState(false)
  const [chatwootMsg, setChatwootMsg] = useState('')
  const [sendingCW, setSendingCW] = useState(false)
  // Call status polling
  const [activeCallId, setActiveCallId] = useState<string | null>(null)
  const [callStatus, setCallStatus] = useState<{ status: string; duration_ms: number | null; disconnection_reason: string | null } | null>(null)
  // Agendar cita modal
  const [showCita, setShowCita] = useState(false)
  const [citaTipo, setCitaTipo] = useState<'videollamada' | 'presencial' | 'telefono'>('videollamada')
  const [citaDate, setCitaDate] = useState('')
  const [citaTime, setCitaTime] = useState('')
  const [citaDuracion, setCitaDuracion] = useState(30)
  const [citaMotivo, setCitaMotivo] = useState('')
  const [citaUbicacion, setCitaUbicacion] = useState('')
  const [savingCita, setSavingCita] = useState(false)
  const [citaResult, setCitaResult] = useState<{ success: boolean; calendarLink?: string; message?: string } | null>(null)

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

  // Llegar desde el Pipeline con «Conversación» (?conversacion=1) abre directo el chat del lead.
  useEffect(() => {
    if (!lead?.telefono || new URLSearchParams(window.location.search).get('conversacion') !== '1') return
    setChatwootLoading(true)
    getChatwootConversation(lead.telefono).then(setChatwootData).catch(() => {}).finally(() => { setChatwootLoading(false); setShowChatwoot(true) })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lead?.id])

  // Un pago confirmado cambia la venta y la etapa del lead: se vuelve a leer la ficha.
  useEffect(() => {
    const recargar = () => fetchLead(id).then(({ lead, activities }) => { setLead(lead); setActivities(activities) }).catch(() => {})
    window.addEventListener('lead:recargar', recargar)
    return () => window.removeEventListener('lead:recargar', recargar)
  }, [id])

  // Poll call status while a call is active
  useEffect(() => {
    if (!activeCallId) return
    let cancelled = false
    const poll = async () => {
      try {
        const s = await getRetellCallStatus(activeCallId)
        if (cancelled) return
        setCallStatus(s)
        if (s.status === 'ended' || s.status === 'error') {
          setActiveCallId(null)
          // Refresh activities after call ends
          fetchLead(id).then(({ activities }) => setActivities(activities)).catch(() => {})
        }
      } catch {
        if (!cancelled) setActiveCallId(null)
      }
    }
    poll()
    const interval = setInterval(poll, 3000)
    return () => { cancelled = true; clearInterval(interval) }
  }, [activeCallId, id])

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
        'tiene_terreno', 'plazo_inicio', 'tiene_financiamiento', 'necesidad_score', 'urgencia_score',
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
      toast.error('Error enviando mensaje')
    }
    setSendingCW(false)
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

          {/* Cotización formal (la última versión guardada) */}
          <CotizacionFicha lead={lead} />

          {/* Cobros: botón «Cobrar» y la venta que se registra sola al pagarse */}
          <CobrosLead lead={lead} />

          {/* Cliente ganado: sus documentos (acta, autorización, métricas…) en almacenamiento privado */}
          {lead.stage === 'cerrado_ganado' && <DocumentosCliente leadId={lead.id} />}

          {/* Cliente ganado de AiUDA: su mensaje de bienvenida (componentes, aprobación y estado) */}
          {lead.stage === 'cerrado_ganado' && (lead as { familia?: string | null }).familia === 'servicios_ia' && <BienvenidaAiuda leadId={lead.id} />}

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
                        <p className="text-sm whitespace-pre-wrap">{textoActividad(activity.description)}</p>
                        <p className="text-xs text-text-muted mt-1">
                          {new Date(activity.created_at).toLocaleString('es-EC', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'America/Guayaquil' })}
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
              {(lead as Lead & { pieza_codigo?: string | null }).pieza_codigo && (
                <div className="flex justify-between items-center">
                  <span className="text-text-muted inline-flex items-center gap-1">Pieza de origen <Ayuda termino="codigo_pieza" /></span>
                  <span className="font-mono text-xs">{(lead as Lead & { pieza_codigo?: string }).pieza_codigo}</span>
                </div>
              )}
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
              <div className="flex justify-between items-center gap-3">
                <span className="text-text-muted inline-flex items-center gap-1 shrink-0">Inicio de obra <Ayuda termino="plazo_inicio" /></span>
                {editing ? (
                  <input
                    type="text"
                    value={d.plazo_inicio ?? ''}
                    onChange={(e) => setField('plazo_inicio', e.target.value)}
                    placeholder="en enero, en 2 meses…"
                    className={inputClass}
                    style={{ width: '160px', textAlign: 'right' }}
                  />
                ) : lead.plazo_inicio || lead.inicio_estimado ? (
                  <span className="text-right" title={lead.plazo_inicio ? `Dijo: «${lead.plazo_inicio}»` : undefined}>
                    {plazoTexto(lead.inicio_estimado) ?? `«${lead.plazo_inicio}»`}
                  </span>
                ) : (
                  <span className="text-text-muted">Sin dato</span>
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
                        const data = await getChatwootConversation(lead.telefono!)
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
                    if (callingAI || activeCallId) return
                    setCallingAI(true)
                    setCallResult(null)
                    setCallStatus(null)
                    try {
                      const { call_id } = await createRetellCall(id)
                      setActiveCallId(call_id)
                      setCallResult(null)
                    } catch (err: any) {
                      setCallResult(`Error: ${err.message}`)
                    } finally {
                      setCallingAI(false)
                    }
                  }}
                  disabled={callingAI || !!activeCallId}
                  className="flex items-center gap-2 w-full px-3 py-2 text-sm bg-indigo-50 text-indigo-700 rounded-lg hover:bg-indigo-100 transition-colors disabled:opacity-50"
                >
                  {callingAI ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : activeCallId ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <Phone size={14} />
                  )}
                  {callingAI ? 'Iniciando...' : activeCallId ? 'Llamada en curso' : 'Llamar con IA'}
                </button>
              )}
              {/* Real-time call status indicator */}
              {(activeCallId || callStatus) && (
                <div className={`text-xs px-3 py-2 rounded-lg border ${
                  callStatus?.status === 'ended' ? 'bg-gray-50 border-gray-200 text-gray-600' :
                  callStatus?.status === 'error' ? 'bg-red-50 border-red-200 text-red-600' :
                  callStatus?.status === 'ongoing' ? 'bg-green-50 border-green-200 text-green-700' :
                  'bg-blue-50 border-blue-200 text-blue-700'
                }`}>
                  <div className="flex items-center gap-2">
                    {callStatus?.status === 'ongoing' && <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />}
                    {callStatus?.status === 'registered' && <span className="w-2 h-2 bg-blue-500 rounded-full animate-pulse" />}
                    {callStatus?.status === 'ended' && <span className="w-2 h-2 bg-gray-400 rounded-full" />}
                    {callStatus?.status === 'error' && <span className="w-2 h-2 bg-red-500 rounded-full" />}
                    <span className="font-medium">
                      {callStatus?.status === 'registered' && 'Timbrando...'}
                      {callStatus?.status === 'ongoing' && 'En llamada'}
                      {callStatus?.status === 'ended' && 'Llamada finalizada'}
                      {callStatus?.status === 'error' && 'Error en llamada'}
                      {!callStatus?.status && 'Conectando...'}
                    </span>
                    {callStatus?.duration_ms != null && callStatus.duration_ms > 0 && (
                      <span className="ml-auto tabular-nums">
                        {Math.floor(callStatus.duration_ms / 60000)}:{String(Math.floor((callStatus.duration_ms % 60000) / 1000)).padStart(2, '0')}
                      </span>
                    )}
                  </div>
                  {callStatus?.status === 'ended' && callStatus.disconnection_reason && (
                    <p className="mt-1 text-[10px] opacity-70">
                      {callStatus.disconnection_reason === 'agent_hangup' ? 'Agente terminó la llamada' :
                       callStatus.disconnection_reason === 'user_hangup' ? 'Cliente colgó' :
                       callStatus.disconnection_reason === 'inactivity' ? 'Inactividad' :
                       callStatus.disconnection_reason}
                    </p>
                  )}
                </div>
              )}
              {callResult && (
                <p className={`text-xs px-2 py-1 rounded ${callResult.startsWith('Error') ? 'text-red-600 bg-red-50' : 'text-green-600 bg-green-50'}`}>
                  {callResult}
                </p>
              )}
              {/* WhatsApp Call & Video */}
              {lead.telefono && (
                <div className="flex gap-2">
                  <a
                    href={`https://wa.me/${normalizePhoneForWhatsApp(lead.telefono)}?text=`}
                    target="_blank"
                    className="flex items-center gap-1.5 flex-1 px-3 py-2 text-xs bg-green-50 text-green-700 rounded-lg hover:bg-green-100 transition-colors justify-center"
                    title="Llamada por WhatsApp"
                  >
                    <Phone size={12} /> WA Llamada
                  </a>
                  <a
                    href={`https://wa.me/${normalizePhoneForWhatsApp(lead.telefono)}?text=`}
                    target="_blank"
                    className="flex items-center gap-1.5 flex-1 px-3 py-2 text-xs bg-green-50 text-green-700 rounded-lg hover:bg-green-100 transition-colors justify-center"
                    title="Videollamada por WhatsApp"
                  >
                    <Video size={12} /> WA Video
                  </a>
                </div>
              )}
              <Link
                href={`/cotizacion/${id}`}
                className="flex items-center gap-2 w-full px-3 py-2 text-sm bg-amber-50 text-amber-700 rounded-lg hover:bg-amber-100 transition-colors"
              >
                <FileText size={14} /> Generar cotización
              </Link>
              <button
                onClick={() => {
                  const tomorrow = new Date()
                  tomorrow.setDate(tomorrow.getDate() + 1)
                  setCitaDate(tomorrow.toISOString().split('T')[0])
                  setCitaTime('10:00')
                  setCitaTipo('videollamada')
                  setCitaDuracion(30)
                  setCitaMotivo('')
                  setCitaUbicacion('')
                  setCitaResult(null)
                  setShowCita(true)
                }}
                className="flex items-center gap-2 w-full px-3 py-2 text-sm bg-purple-50 text-purple-700 rounded-lg hover:bg-purple-100 transition-colors"
              >
                <Calendar size={14} /> Agendar cita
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

      {/* Agendar Cita Modal */}
      {showCita && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl w-full max-w-lg">
            <div className="flex items-center justify-between p-4 border-b">
              <h3 className="font-bold text-lg flex items-center gap-2">
                <Calendar size={20} /> Agendar Cita — {lead.nombre}
              </h3>
              <button onClick={() => setShowCita(false)} className="text-text-muted hover:text-text-primary"><X size={20} /></button>
            </div>
            {citaResult?.success ? (
              <div className="p-6 text-center space-y-4">
                <div className="w-14 h-14 bg-green-100 rounded-full flex items-center justify-center mx-auto">
                  <Check size={28} className="text-green-600" />
                </div>
                <p className="font-semibold text-lg text-green-700">Cita agendada</p>
                <p className="text-sm text-text-muted">Se creó evento en Google Calendar con enlace de Google Meet</p>
                {citaResult.calendarLink && (
                  <a
                    href={citaResult.calendarLink}
                    target="_blank"
                    className="inline-flex items-center gap-2 px-4 py-2 bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100 text-sm"
                  >
                    <ExternalLink size={14} /> Ver en Google Calendar
                  </a>
                )}
                <button
                  onClick={() => setShowCita(false)}
                  className="block w-full px-4 py-2 text-sm border border-border rounded-lg hover:bg-surface-alt mt-2"
                >
                  Cerrar
                </button>
              </div>
            ) : (
              <>
                <div className="p-4 space-y-4">
                  {/* Tipo de cita */}
                  <div>
                    <label className="block text-sm font-medium mb-2">Tipo de cita</label>
                    <div className="grid grid-cols-3 gap-2">
                      {([
                        { value: 'videollamada' as const, label: 'Videollamada', icon: Video, color: 'purple' },
                        { value: 'presencial' as const, label: 'Presencial', icon: MapPin, color: 'blue' },
                        { value: 'telefono' as const, label: 'Telefónica', icon: Phone, color: 'green' },
                      ]).map((opt) => (
                        <button
                          key={opt.value}
                          onClick={() => setCitaTipo(opt.value)}
                          className={`flex flex-col items-center gap-1 p-3 rounded-lg border-2 text-xs transition-colors ${
                            citaTipo === opt.value
                              ? `border-${opt.color}-500 bg-${opt.color}-50 text-${opt.color}-700`
                              : 'border-border hover:border-gray-300 text-text-muted'
                          }`}
                        >
                          <opt.icon size={18} />
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Fecha y hora */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-sm font-medium mb-1">Fecha</label>
                      <input type="date" value={citaDate} onChange={(e) => setCitaDate(e.target.value)} className={inputClass} />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">Hora</label>
                      <input type="time" value={citaTime} onChange={(e) => setCitaTime(e.target.value)} className={inputClass} />
                    </div>
                  </div>

                  {/* Duración */}
                  <div>
                    <label className="block text-sm font-medium mb-1">Duración</label>
                    <div className="flex gap-2">
                      {[15, 30, 45, 60, 90].map((min) => (
                        <button
                          key={min}
                          onClick={() => setCitaDuracion(min)}
                          className={`flex-1 py-1.5 text-xs rounded-lg border transition-colors ${
                            citaDuracion === min
                              ? 'border-accent bg-accent/10 text-accent font-medium'
                              : 'border-border hover:border-gray-300 text-text-muted'
                          }`}
                        >
                          {min} min
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Motivo */}
                  <div>
                    <label className="block text-sm font-medium mb-1">Motivo / Tema de la cita</label>
                    <textarea
                      value={citaMotivo}
                      onChange={(e) => setCitaMotivo(e.target.value)}
                      rows={2}
                      className={inputClass}
                      placeholder="Ej: Revisión de cotización, presentación de proyecto, visita al terreno..."
                    />
                  </div>

                  {/* Ubicación (solo presencial) */}
                  {citaTipo === 'presencial' && (
                    <div>
                      <label className="block text-sm font-medium mb-1">Ubicación</label>
                      <input
                        value={citaUbicacion}
                        onChange={(e) => setCitaUbicacion(e.target.value)}
                        className={inputClass}
                        placeholder="Dirección o punto de encuentro"
                      />
                    </div>
                  )}

                  {/* Info */}
                  <div className="bg-blue-50 text-blue-700 text-xs p-3 rounded-lg flex items-start gap-2">
                    <Calendar size={14} className="mt-0.5 shrink-0" />
                    <span>
                      {citaTipo === 'videollamada'
                        ? 'Se creará un evento en Google Calendar con enlace de Google Meet automático.'
                        : citaTipo === 'presencial'
                        ? 'Se creará un evento en Google Calendar con la ubicación indicada.'
                        : 'Se creará un evento en Google Calendar con recordatorio.'}
                    </span>
                  </div>
                </div>

                <div className="flex gap-2 p-4 border-t">
                  <button onClick={() => setShowCita(false)} className="flex-1 px-4 py-2 text-sm border border-border rounded-lg hover:bg-surface-alt">
                    Cancelar
                  </button>
                  <button
                    disabled={savingCita || !citaDate || !citaTime}
                    onClick={async () => {
                      setSavingCita(true)
                      try {
                        const fechaHora = `${citaDate}T${citaTime}:00`
                        const cita = await createCitaManual({
                          lead_id: id,
                          tipo: citaTipo,
                          fecha_hora: fechaHora,
                          duracion_minutos: citaDuracion,
                          notas: citaMotivo || undefined,
                          ubicacion: citaTipo === 'presencial' ? citaUbicacion || undefined : undefined,
                          lead_name: lead.nombre,
                          lead_phone: lead.telefono,
                        })
                        setCitaResult({
                          success: true,
                          calendarLink: cita.google_calendar_link || undefined,
                        })
                        // Refresh activities
                        fetchLead(id).then(({ activities: a }) => setActivities(a)).catch(() => {})
                      } catch (err: any) {
                        toast.error(`Error al agendar: ${err.message}`)
                      } finally {
                        setSavingCita(false)
                      }
                    }}
                    className="flex-1 px-4 py-2 text-sm bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {savingCita ? <Loader2 size={14} className="animate-spin" /> : <Calendar size={14} />}
                    {savingCita ? 'Agendando...' : 'Agendar cita'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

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
    </div>
  )
}
