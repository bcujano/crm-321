'use client'

import ControlSeguimiento from '@/components/seguimientos/ControlSeguimiento'
import { useState, useEffect } from 'react'
import { STAGE_CONFIG, Lead } from '@/types'
import { Clock, CheckCircle, AlertTriangle, MessageSquare, Loader2, Play, X, UserPlus, Check, Users, UserMinus, Eye, Pencil, Plus, Trash2 } from 'lucide-react'
import Link from 'next/link'
import { format, isBefore, startOfDay, endOfDay } from 'date-fns'
import { es } from 'date-fns/locale'
import { fetchLeads, fetchFollowUps, activateSequence, markFollowUpSent, removeFromSequence, sendManualFollowUp } from '@/lib/api'
import { toast } from '@/lib/toast'
import { formatEcuador, toEcuadorISO } from '@/lib/dates'
import { Lecturas } from '@/components/Lecturas'
import Ayuda from '@/components/Ayuda'
import { getAuthHeaders } from '@/lib/auth-context'
import { STAGE_CONFIG as ETAPAS } from '@/types'
import { lecturaSeguimientos } from '@/lib/lecturas'
import PlantillasWhatsApp, { usePlantillas } from '@/components/seguimientos/PlantillasWhatsApp'
import RecursosBotones from '@/components/seguimientos/RecursosBotones'
import Aprendizaje from '@/components/seguimientos/Aprendizaje'
import RendimientoSeguimientos from '@/components/seguimientos/RendimientoSeguimientos'
import CierreSeguimientos from '@/components/seguimientos/CierreSeguimientos'
import SubirMedio from '@/components/seguimientos/SubirMedio'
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

// C2 (2026-09-28): las secuencias ya no se escriben aquí. Viven en la base (follow_up_sequences) y se
// editan desde esta misma pantalla; antes había dos copias en el código y ya no coincidían.
type SecuenciaUI = { id: string; name: string; trigger: string; color: string; steps: { day: number; message: string; plantilla?: string; media_url?: string; media_tipo?: 'imagen' | 'video' }[]; activa: boolean; triggerStage: string; descripcion: string | null }
const COLORES = ['#ff6a1a', '#f59e0b', '#ef4444', '#10b981', '#0ea5e9', '#a855f7']

export default function FollowUpsPage() {
  const [allLeads, setAllLeads] = useState<Lead[]>([])
  const [followUps, setFollowUps] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [assignModal, setAssignModal] = useState<string | null>(null)
  const [viewModal, setViewModal] = useState<string | null>(null)
  const [selectedLeads, setSelectedLeads] = useState<string[]>([])
  const [activating, setActivating] = useState(false)
  const [markingIds, setMarkingIds] = useState<Set<string>>(new Set())
  const [removingIds, setRemovingIds] = useState<Set<string>>(new Set())
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [showManualSend, setShowManualSend] = useState(false)
  const [manualMsg, setManualMsg] = useState('')
  const [manualLeads, setManualLeads] = useState<string[]>([])
  const [manualSearch, setManualSearch] = useState('')
  const [sending, setSending] = useState(false)
  const [sendMode, setSendMode] = useState<'now' | 'schedule'>('now')
  const [scheduleDate, setScheduleDate] = useState('')
  const [SEQUENCES, setSecuencias] = useState<SecuenciaUI[]>([])
  const [uso, setUso] = useState<Record<string, Record<string, number>>>({})
  const [etapas, setEtapas] = useState<string[]>([])
  const [editable, setEditable] = useState(false)
  const [editando, setEditando] = useState<(Partial<SecuenciaUI> & { nueva?: boolean }) | null>(null)
  const [guardando, setGuardando] = useState(false)
  const [vista, setVista] = useState<'secuencias' | 'control' | 'plantillas' | 'recursos' | 'aprendizaje' | 'rendimiento' | 'cierre'>('secuencias')
  const plantillasMeta = usePlantillas()
  const { isAdmin } = useAuth()

  const cargarSecuencias = async () => {
    const res = await fetch('/api/secuencias', { headers: await getAuthHeaders() })
    if (!res.ok) return
    const d = await res.json()
    setSecuencias((d.secuencias || []).map((x: any, i: number) => ({
      id: x.id, name: x.name, trigger: x.descripcion || (x.triggerStage ? `Se activa sola cuando el lead pasa a «${ETAPAS[x.triggerStage as keyof typeof ETAPAS]?.label || x.triggerStage}»` : 'Solo se asigna a mano'),
      color: x.color || COLORES[i % COLORES.length], steps: x.steps, activa: x.activa, triggerStage: x.triggerStage, descripcion: x.descripcion,
    })))
    setUso(d.uso || {}); setEtapas(d.etapas || []); setEditable(!!d.editable)
  }

  const guardarSecuencia = async () => {
    if (!editando) return
    setGuardando(true)
    try {
      const res = await fetch('/api/secuencias', {
        method: editando.nueva ? 'POST' : 'PATCH',
        headers: { ...(await getAuthHeaders()), 'Content-Type': 'application/json' },
        body: JSON.stringify({ codigo: editando.id, name: editando.name, descripcion: editando.descripcion, color: editando.color,
          trigger_stage: editando.triggerStage || null, is_active: editando.activa !== false, steps: editando.steps }),
      })
      const d = await res.json()
      if (!res.ok) throw new Error(d.error || 'No se pudo guardar')
      toast.success('Secuencia guardada. Los próximos seguimientos usan estos mensajes.')
      setEditando(null)
      await cargarSecuencias()
    } catch (e: any) { toast.error(e.message) } finally { setGuardando(false) }
  }

  const loadData = async () => {
    try {
      const [leads, fups] = await Promise.all([
        fetchLeads(),
        fetchFollowUps('pending'),
      ])
      setAllLeads(leads)
      setFollowUps(fups)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadData(); cargarSecuencias() }, [])
  // El aviso diario de «Cierre» (campana) abre directo esta pestaña: /follow-ups?vista=cierre
  useEffect(() => { if (new URLSearchParams(window.location.search).get('vista') === 'cierre') setVista('cierre') }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="animate-spin text-accent" size={32} />
      </div>
    )
  }

  const now = new Date()
  const todayStart = startOfDay(now)
  const todayEnd = endOfDay(now)

  const overdue = followUps.filter((f) => isBefore(new Date(f.scheduled_at), todayStart))
  const today = followUps.filter((f) => {
    const d = new Date(f.scheduled_at)
    return d >= todayStart && d <= todayEnd
  })
  const upcoming = followUps.filter((f) => new Date(f.scheduled_at) > todayEnd)

  const activeLeads = allLeads.filter((l) => !l.stage.startsWith('cerrado'))
  const unassignedLeads = activeLeads.filter((l) => !l.secuencia_activa)

  const handleMarkSent = async (id: string) => {
    setMarkingIds((prev) => new Set(prev).add(id))
    try {
      await markFollowUpSent(id)
      setFollowUps((prev) => prev.filter((f) => f.id !== id))
    } catch (e) {
      console.error(e)
    } finally {
      setMarkingIds((prev) => {
        const next = new Set(prev)
        next.delete(id)
        return next
      })
    }
  }

  const handleActivateSequence = async () => {
    if (!assignModal || selectedLeads.length === 0) return
    const seq = SEQUENCES.find((s) => s.id === assignModal)
    if (!seq) return
    setActivating(true)
    setErrorMsg(null)
    try {
      for (const leadId of selectedLeads) {
        await activateSequence(leadId, seq.id, seq.steps)
      }
      setAssignModal(null)
      setSelectedLeads([])
      setLoading(true)
      await loadData()
    } catch (e: any) {
      console.error('Error activating sequence:', e)
      setErrorMsg(e?.message || 'Error al activar secuencia')
    } finally {
      setActivating(false)
    }
  }

  const handleRemoveFromSequence = async (leadId: string) => {
    setRemovingIds((prev) => new Set(prev).add(leadId))
    try {
      await removeFromSequence(leadId)
      // Update local state
      setAllLeads((prev) =>
        prev.map((l) =>
          l.id === leadId ? { ...l, secuencia_activa: null, proximo_seguimiento: null } : l
        )
      )
      setFollowUps((prev) => prev.filter((f) => f.lead_id !== leadId))
    } catch (e) {
      console.error(e)
    } finally {
      setRemovingIds((prev) => {
        const next = new Set(prev)
        next.delete(leadId)
        return next
      })
    }
  }

  const FollowUpCard = ({ fu }: { fu: any }) => {
    const lead = fu.leads || {}
    const isMarking = markingIds.has(fu.id)
    return (
      <div className="flex items-center justify-between p-3 rounded-lg border border-border bg-white hover:shadow-sm transition-shadow">
        <div className="flex-1 min-w-0">
          <Link href={`/leads/${fu.lead_id}`} className="hover:underline">
            <p className="text-sm font-medium truncate">{lead.nombre || 'Lead'}</p>
          </Link>
          <p className="text-xs text-text-muted mt-0.5 truncate">{fu.message_template}</p>
          <p className="text-[10px] text-text-muted mt-0.5">
            {formatEcuador(fu.scheduled_at, { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
          </p>
        </div>
        <div className="flex items-center gap-2 ml-3">
          {lead.telefono && (
            <a
              href={`https://wa.me/${normalizePhoneForWhatsApp(lead.telefono)}`}
              target="_blank"
              className="p-1.5 rounded-lg bg-green-50 text-green-600 hover:bg-green-100 transition-colors"
              title="Enviar WhatsApp"
            >
              <MessageSquare size={14} />
            </a>
          )}
          <button
            onClick={() => handleMarkSent(fu.id)}
            disabled={isMarking}
            className={`p-1.5 rounded-lg transition-colors ${
              isMarking ? 'bg-gray-100 text-gray-400' : 'bg-accent/10 text-accent hover:bg-accent/20'
            }`}
            title="Marcar como enviado"
          >
            {isMarking ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
          </button>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Seguimientos</h1>
        <p className="text-sm text-text-muted mt-1">
          Gestiona el seguimiento automatizado de leads
        </p>
      </div>

      <div className="mb-6 flex flex-wrap gap-2 border-b border-border pb-3">
        {([['secuencias', 'Secuencias y cola'], ['control', 'Control'], ['plantillas', 'Plantillas de WhatsApp'], ['recursos', 'Recursos de los botones'], ['aprendizaje', 'Aprendizaje'], ...(isAdmin ? [['cierre', 'Cierre de hoy'], ['rendimiento', '¿Qué está funcionando?']] : [])] as [typeof vista, string][]).map(([id, n]) => (
          <button key={id} onClick={() => setVista(id)} className={`rounded-lg px-3.5 py-1.5 text-sm font-medium transition ${vista === id ? 'bg-accent text-white' : 'bg-surface-alt text-text-muted hover:text-text'}`}>{n}</button>
        ))}
      </div>
      {vista === 'control' && <ControlSeguimiento esAdmin={!!isAdmin} />}
      {vista === 'plantillas' && <PlantillasWhatsApp />}
      {vista === 'recursos' && <RecursosBotones esAdmin={!!isAdmin} />}
      {vista === 'aprendizaje' && <Aprendizaje esAdmin={!!isAdmin} />}
      {vista === 'rendimiento' && isAdmin && <RendimientoSeguimientos />}
      {vista === 'cierre' && isAdmin && <CierreSeguimientos />}
      {vista === 'secuencias' && (<>

      {/* R1: las tres columnas dicen qué hay; la lectura dice si el seguimiento cubre la cartera. */}
      <Lecturas items={lecturaSeguimientos(allLeads, followUps)} titulo="¿Está el seguimiento cubriendo lo que debe?" />

      {/* Summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="bg-white rounded-xl p-5 border border-red-200">
          <div className="flex items-center gap-2 mb-3">
            <AlertTriangle size={18} className="text-red-500" />
            <h3 className="font-semibold text-red-700">Vencidos</h3>
            <button onClick={() => setVista('control')} className="text-[11px] text-accent underline">ver causa y resolver</button>
            <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full ml-auto">
              {overdue.length}
            </span>
          </div>
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {overdue.map((fu) => (
              <FollowUpCard key={fu.id} fu={fu} />
            ))}
            {overdue.length === 0 && (
              <p className="text-xs text-text-muted text-center py-4">Todo al dia</p>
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
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {today.map((fu) => (
              <FollowUpCard key={fu.id} fu={fu} />
            ))}
            {today.length === 0 && (
              <p className="text-xs text-text-muted text-center py-4">Nada para hoy</p>
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl p-5 border border-green-200">
          <div className="flex items-center gap-2 mb-3">
            <CheckCircle size={18} className="text-green-500" />
            <h3 className="font-semibold text-green-700">Proximos</h3>
            <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full ml-auto">
              {upcoming.length}
            </span>
          </div>
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {upcoming.slice(0, 10).map((fu) => (
              <FollowUpCard key={fu.id} fu={fu} />
            ))}
            {upcoming.length > 10 && (
              <p className="text-xs text-text-muted text-center py-1">+{upcoming.length - 10} mas</p>
            )}
            {upcoming.length === 0 && (
              <p className="text-xs text-text-muted text-center py-4">Sin programados</p>
            )}
          </div>
        </div>
      </div>

      {/* Sequences */}
      <h2 className="text-lg font-bold mb-4">Secuencias de Seguimiento</h2>
      <div className="space-y-4">

        {/* Manual Message Card */}
        <div className="bg-white rounded-xl p-5 border border-border">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
            <div className="flex items-center gap-3">
              <div className="w-3 h-3 rounded-full flex-shrink-0 bg-emerald-500" />
              <div>
                <h3 className="font-semibold">Mensaje Manual</h3>
                <p className="text-xs text-text-muted">Envía un mensaje personalizado a leads seleccionados</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {manualLeads.length > 0 && (
                <span className="text-xs text-text-muted">{manualLeads.length} lead{manualLeads.length !== 1 ? 's' : ''}</span>
              )}
              <button
                onClick={() => setShowManualSend(!showManualSend)}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-emerald-500 text-white rounded-lg hover:bg-emerald-600 transition-colors"
              >
                <UserPlus size={12} /> Agregar
              </button>
            </div>
          </div>

          {/* Selected leads pills */}
          {manualLeads.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-3">
              {manualLeads.map(id => {
                const lead = allLeads.find(l => l.id === id)
                if (!lead) return null
                return (
                  <span key={id} className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs rounded-full border border-border bg-surface-alt">
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    {lead.nombre}
                    <button onClick={() => setManualLeads(prev => prev.filter(x => x !== id))}
                      className="ml-0.5 p-0.5 rounded-full text-text-muted hover:text-red-500 hover:bg-red-50 transition-colors">
                      <X size={10} />
                    </button>
                  </span>
                )
              })}
            </div>
          )}

          {/* Expanded: message input + lead selector + send */}
          {showManualSend && (
            <div className="space-y-3 border-t border-border pt-3">
              <div>
                <label className="text-xs font-medium text-text-muted mb-1 block">Mensaje</label>
                <textarea value={manualMsg} onChange={e => setManualMsg(e.target.value)} rows={3}
                  placeholder="Escribe tu mensaje de seguimiento aquí..."
                  className="w-full border border-border rounded-lg px-3 py-2 text-sm resize-none" />
                <p className="text-[10px] text-text-muted mt-0.5">El texto se inyecta como variable en la plantilla WhatsApp aprobada.</p>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-medium text-text-muted">Seleccionar leads</label>
                  <input value={manualSearch} onChange={e => setManualSearch(e.target.value)}
                    placeholder="Buscar..." className="border border-border rounded-lg px-2 py-1 text-xs w-40" />
                </div>
                <div className="max-h-40 overflow-y-auto border border-border rounded-lg divide-y divide-border">
                  {activeLeads
                    .filter(l => !manualSearch || l.nombre.toLowerCase().includes(manualSearch.toLowerCase()))
                    .map(l => (
                      <label key={l.id} className="flex items-center gap-2 px-3 py-1.5 hover:bg-gray-50 cursor-pointer text-sm">
                        <input type="checkbox" checked={manualLeads.includes(l.id)} onChange={e => {
                          setManualLeads(prev => e.target.checked ? [...prev, l.id] : prev.filter(id => id !== l.id))
                        }} className="rounded" />
                        <span className="font-medium text-xs">{l.nombre}</span>
                        <span className="text-[10px] text-text-muted ml-auto">{l.telefono}</span>
                      </label>
                    ))}
                </div>
              </div>

              <div className="flex items-center gap-4">
                <label className="flex items-center gap-1.5 text-xs cursor-pointer">
                  <input type="radio" checked={sendMode === 'now'} onChange={() => setSendMode('now')} name="sendMode" /> Enviar ahora
                </label>
                <label className="flex items-center gap-1.5 text-xs cursor-pointer">
                  <input type="radio" checked={sendMode === 'schedule'} onChange={() => setSendMode('schedule')} name="sendMode" /> Programar
                </label>
                {sendMode === 'schedule' && (
                  <input type="datetime-local" value={scheduleDate} onChange={e => setScheduleDate(e.target.value)}
                    className="border border-border rounded-lg px-2 py-1 text-xs" />
                )}
              </div>

              <div className="flex gap-2">
                <button onClick={async () => {
                  if (!manualMsg.trim() || manualLeads.length === 0) return toast.warning('Escribe un mensaje y selecciona al menos un lead')
                  if (sendMode === 'schedule' && !scheduleDate) return toast.warning('Selecciona fecha y hora')
                  setSending(true)
                  try {
                    const res = await sendManualFollowUp(manualLeads, manualMsg.trim(), sendMode === 'schedule' ? scheduleDate : undefined)
                    if (sendMode === 'now') {
                      toast.success(`${res.created} mensaje${res.created !== 1 ? 's' : ''} enviándose ahora vía n8n.`)
                    } else {
                      toast.success(`${res.created} seguimiento${res.created !== 1 ? 's' : ''} programado${res.created !== 1 ? 's' : ''} para ${formatEcuador(toEcuadorISO(scheduleDate))}.`)
                    }
                    setManualMsg('')
                    setManualLeads([])
                    setShowManualSend(false)
                    loadData()
                  } catch (e: any) { toast.error(e.message || 'Error') }
                  setSending(false)
                }} disabled={sending || !manualMsg.trim() || manualLeads.length === 0}
                  className="px-3 py-1.5 bg-emerald-500 text-white text-xs font-medium rounded-lg hover:bg-emerald-600 disabled:opacity-50 inline-flex items-center gap-1">
                  {sending ? <Loader2 size={14} className="animate-spin" /> : <Play size={14} />}
                  {sendMode === 'now' ? `Enviar (${manualLeads.length})` : `Programar (${manualLeads.length})`}
                </button>
                <button onClick={() => setShowManualSend(false)}
                  className="px-3 py-1.5 bg-gray-100 text-text-muted text-xs rounded-lg hover:bg-gray-200">Cerrar</button>
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-2">
          <h2 className="font-semibold inline-flex items-center gap-1.5">Secuencias <Ayuda termino="secuencia_seguimiento" /></h2>
          {editable && (
            <button onClick={() => setEditando({ nueva: true, name: '', descripcion: '', triggerStage: '', activa: true, color: COLORES[SEQUENCES.length % COLORES.length], steps: [{ day: 1, message: '' }] })}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-accent text-white rounded-lg hover:bg-accent/90">
              <Plus size={12} /> Nueva secuencia
            </button>
          )}
        </div>
        {!editable && <p className="text-xs text-text-muted">Para editar las secuencias falta aplicar la migración 042 en Supabase; mientras tanto se usan las tres de siempre.</p>}
        {SEQUENCES.map((seq) => {
          const seqLeads = activeLeads.filter((l) => l.secuencia_activa === seq.id)
          const u = uso[seq.id] || {}
          return (
            <div key={seq.id} className="bg-white rounded-xl p-5 border border-border">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: seq.color }} />
                  <div>
                    <h3 className="font-semibold">{seq.name}{!seq.activa && <span className="ml-2 text-[10px] font-normal rounded-full bg-gray-100 px-2 py-0.5">apagada</span>}</h3>
                    <p className="text-xs text-text-muted">{seq.trigger}</p>
                    <p className="text-[11px] text-text-muted">
                      {u.sent || 0} enviados · {u.pending || 0} por enviar · {u.cancelled || 0} cancelados{u.failed ? ` · ${u.failed} fallidos` : ''}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setViewModal(seq.id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-surface-alt text-text-muted rounded-lg hover:bg-accent/10 hover:text-accent transition-colors"
                  >
                    <Eye size={12} />
                    {seqLeads.length} lead{seqLeads.length !== 1 ? 's' : ''}
                  </button>
                  <span className="text-xs text-text-muted">{seq.steps.length} pasos</span>
                  {editable && (
                    <button onClick={() => setEditando({ ...seq, steps: seq.steps.map((x) => ({ ...x })) })}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-surface-alt text-text-muted rounded-lg hover:bg-accent/10 hover:text-accent" title="Editar la secuencia">
                      <Pencil size={12} /> Editar
                    </button>
                  )}
                  <button
                    onClick={() => { setAssignModal(seq.id); setSelectedLeads([]) }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-accent text-white rounded-lg hover:bg-accent/90 transition-colors"
                  >
                    <UserPlus size={12} /> Agregar
                  </button>
                </div>
              </div>

              {/* Leads assigned */}
              {seqLeads.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-3">
                  {seqLeads.map((lead) => {
                    const isRemoving = removingIds.has(lead.id)
                    return (
                      <span
                        key={lead.id}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs rounded-full border border-border bg-surface-alt group"
                      >
                        <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: STAGE_CONFIG[lead.stage].color }} />
                        {lead.nombre}
                        <button
                          onClick={() => handleRemoveFromSequence(lead.id)}
                          disabled={isRemoving}
                          className="ml-0.5 p-0.5 rounded-full text-text-muted hover:text-red-500 hover:bg-red-50 transition-colors"
                          title="Quitar de secuencia"
                        >
                          {isRemoving ? <Loader2 size={10} className="animate-spin" /> : <X size={10} />}
                        </button>
                      </span>
                    )
                  })}
                </div>
              )}

              <div className="flex items-center gap-2 overflow-x-auto pb-2">
                {seq.steps.map((step, i) => (
                  <div key={i} className="flex items-center gap-2 flex-shrink-0">
                    <div className="bg-surface-alt rounded-lg p-2 text-center min-w-[140px]">
                      <p className="text-[10px] text-text-muted mb-1">Dia {step.day}</p>
                      <p className="text-xs">{step.message}</p>
                    </div>
                    {i < seq.steps.length - 1 && (
                      <div className="text-text-muted">{'\u2192'}</div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )
        })}
      </div>

      {/* Editor de secuencia (C2) */}
      {editando && (
        <>
          <div className="fixed inset-0 bg-black/50 z-50" onClick={() => !guardando && setEditando(null)} />
          <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[88vh] flex flex-col">
              <div className="flex items-center justify-between p-5 border-b border-border">
                <h3 className="font-bold text-lg">{editando.nueva ? 'Nueva secuencia' : `Editar «${editando.name}»`}</h3>
                <button onClick={() => setEditando(null)} className="p-1 hover:bg-surface-alt rounded-lg"><X size={18} /></button>
              </div>
              <div className="flex-1 overflow-y-auto p-5 space-y-4">
                <div className="grid sm:grid-cols-2 gap-3">
                  <label className="text-sm"><span className="block text-xs text-text-muted mb-1">Nombre</span>
                    <input value={editando.name || ''} onChange={(e) => setEditando({ ...editando, name: e.target.value })} className="w-full rounded-lg border border-border px-3 py-2 text-sm" /></label>
                  <label className="text-sm"><span className="block text-xs text-text-muted mb-1">Se activa sola al pasar a la etapa</span>
                    <select value={editando.triggerStage || ''} onChange={(e) => setEditando({ ...editando, triggerStage: e.target.value })} className="w-full rounded-lg border border-border px-3 py-2 text-sm">
                      <option value="">Ninguna: solo se asigna a mano</option>
                      {etapas.map((x) => <option key={x} value={x}>{ETAPAS[x as keyof typeof ETAPAS]?.label || x}</option>)}
                    </select></label>
                  <label className="text-sm sm:col-span-2"><span className="block text-xs text-text-muted mb-1">Para qué es (se muestra en la tarjeta)</span>
                    <input value={editando.descripcion || ''} onChange={(e) => setEditando({ ...editando, descripcion: e.target.value })} className="w-full rounded-lg border border-border px-3 py-2 text-sm" /></label>
                  <label className="text-sm inline-flex items-center gap-2"><input type="checkbox" checked={editando.activa !== false} onChange={(e) => setEditando({ ...editando, activa: e.target.checked })} /> Encendida</label>
                </div>
                <p className="text-xs text-text-muted">
                  Cada paso es la instrucción con la que el seguimiento automático escribe el mensaje ese día, contado desde que el lead entra a la
                  secuencia. Una etapa dispara una sola secuencia: si eliges una etapa que ya usa otra, la otra deja de dispararse sola.
                </p>
                <div className="space-y-2">
                  {(editando.steps || []).map((p, i) => (
                    <div key={i} className="flex gap-2 items-start">
                      <label className="text-xs text-text-muted w-20 shrink-0">Día
                        <input type="number" min={0} value={p.day} onChange={(e) => { const st = [...(editando.steps || [])]; st[i] = { ...st[i], day: Number(e.target.value) }; setEditando({ ...editando, steps: st }) }}
                          className="w-full rounded-lg border border-border px-2 py-1.5 text-sm" /></label>
                      <textarea value={p.message} rows={2} onChange={(e) => { const st = [...(editando.steps || [])]; st[i] = { ...st[i], message: e.target.value }; setEditando({ ...editando, steps: st }) }}
                        className="flex-1 rounded-lg border border-border px-3 py-1.5 text-sm" placeholder="Qué debe decir este mensaje" />
                      <button onClick={() => setEditando({ ...editando, steps: (editando.steps || []).filter((_, k) => k !== i) })} className="p-2 text-text-muted hover:text-red-500" title="Quitar paso"><Trash2 size={14} /></button>
                      <div className="basis-full pl-[88px] -mt-1 mb-2 grid gap-2">
                        <label className="text-[11px] text-text-muted flex items-center gap-2 flex-wrap">Plantilla si la ventana de 24 h está cerrada
                          <select value={p.plantilla || ''} onChange={(e) => { const st = [...(editando.steps || [])]; st[i] = { ...st[i], plantilla: e.target.value || undefined }; setEditando({ ...editando, steps: st }) }} className="rounded-lg border border-border px-2 py-1 text-xs bg-white text-text">
                            <option value="">La general de seguimiento (seguimiento_personalizado_321)</option>
                            {(plantillasMeta?.plantillas || []).filter((x) => x.estado === 'APPROVED').map((x) => <option key={x.nombre} value={x.nombre}>{x.nombre}{x.cabecera && x.cabecera !== 'TEXT' ? ` · con ${x.cabecera === 'IMAGE' ? 'imagen' : 'video'}` : ''}</option>)}
                          </select></label>
                        <SubirMedio url={p.media_url} tipo={p.media_tipo} onChange={(v) => { const st = [...(editando.steps || [])]; st[i] = { ...st[i], ...v }; setEditando({ ...editando, steps: st }) }} />
                        {p.media_url && <p className="text-[11px] text-amber-700">Dentro de las 24 h se envía como imagen/video con el mensaje de texto. Fuera de las 24 h hace falta una plantilla con encabezado de {p.media_tipo === 'video' ? 'video' : 'imagen'} aprobada por Meta; si la elegida no lo tiene, solo viaja el texto.</p>}
                      </div>
                    </div>
                  ))}
                  <button onClick={() => { const st = editando.steps || []; setEditando({ ...editando, steps: [...st, { day: (st[st.length - 1]?.day || 0) + 3, message: '' }] }) }}
                    className="inline-flex items-center gap-1 text-xs text-accent"><Plus size={12} /> Agregar paso</button>
                </div>
              </div>
              <div className="p-4 border-t border-border flex justify-end gap-2">
                <button onClick={() => setEditando(null)} className="px-3 py-1.5 bg-gray-100 text-text-muted text-sm rounded-lg">Cancelar</button>
                <button onClick={guardarSecuencia} disabled={guardando} className="px-4 py-1.5 bg-accent text-white text-sm rounded-lg inline-flex items-center gap-1 disabled:opacity-50">
                  {guardando && <Loader2 size={14} className="animate-spin" />} Guardar
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* View Leads Modal */}
      {viewModal && (() => {
        const seq = SEQUENCES.find((s) => s.id === viewModal)
        if (!seq) return null
        const seqLeads = activeLeads.filter((l) => l.secuencia_activa === seq.id)

        return (
          <>
            <div className="fixed inset-0 bg-black/50 z-50" onClick={() => setViewModal(null)} />
            <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
              <div className="bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[80vh] flex flex-col">
                <div className="flex items-center justify-between p-5 border-b border-border">
                  <div className="flex items-center gap-3">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: seq.color }} />
                    <div>
                      <h3 className="font-bold text-lg">{seq.name}</h3>
                      <p className="text-xs text-text-muted">{seqLeads.length} lead{seqLeads.length !== 1 ? 's' : ''} en esta secuencia</p>
                    </div>
                  </div>
                  <button onClick={() => setViewModal(null)} className="p-1 hover:bg-surface-alt rounded-lg">
                    <X size={18} />
                  </button>
                </div>
                <div className="flex-1 overflow-y-auto p-5 space-y-2">
                  {seqLeads.length === 0 ? (
                    <div className="text-center py-12">
                      <Users size={32} className="mx-auto text-text-muted/30 mb-3" />
                      <p className="text-sm text-text-muted">No hay leads en esta secuencia</p>
                      <button
                        onClick={() => { setViewModal(null); setAssignModal(seq.id); setSelectedLeads([]) }}
                        className="mt-3 inline-flex items-center gap-1 px-4 py-2 text-sm font-medium bg-accent text-white rounded-lg hover:bg-accent/90 transition-colors"
                      >
                        <UserPlus size={14} /> Agregar leads
                      </button>
                    </div>
                  ) : (
                    seqLeads.map((lead) => {
                      const isRemoving = removingIds.has(lead.id)
                      const leadFollowUps = followUps.filter((f) => f.lead_id === lead.id)
                      const nextFU = leadFollowUps[0]
                      return (
                        <div
                          key={lead.id}
                          className="flex items-center justify-between p-3 rounded-lg border border-border hover:bg-surface-alt/50 transition-colors"
                        >
                          <div className="flex-1 min-w-0">
                            <Link href={`/leads/${lead.id}`} className="hover:underline">
                              <p className="text-sm font-medium truncate">{lead.nombre}</p>
                            </Link>
                            <div className="flex items-center gap-2 mt-1">
                              <span
                                className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-full"
                                style={{
                                  backgroundColor: STAGE_CONFIG[lead.stage].bgColor,
                                  color: STAGE_CONFIG[lead.stage].color,
                                }}
                              >
                                {STAGE_CONFIG[lead.stage].label}
                              </span>
                              {lead.telefono && (
                                <span className="text-[10px] text-text-muted">{lead.telefono}</span>
                              )}
                            </div>
                            {nextFU && (
                              <p className="text-[10px] text-text-muted mt-1">
                                Próximo: {nextFU.message_template} — {formatEcuador(nextFU.scheduled_at, { day: '2-digit', month: 'short' })}
                              </p>
                            )}
                            <p className="text-[10px] text-text-muted">
                              {leadFollowUps.length} seguimiento{leadFollowUps.length !== 1 ? 's' : ''} pendiente{leadFollowUps.length !== 1 ? 's' : ''}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 ml-3">
                            {lead.telefono && (
                              <a
                                href={`https://wa.me/${normalizePhoneForWhatsApp(lead.telefono)}`}
                                target="_blank"
                                className="p-1.5 rounded-lg bg-green-50 text-green-600 hover:bg-green-100 transition-colors"
                                title="WhatsApp"
                              >
                                <MessageSquare size={14} />
                              </a>
                            )}
                            <button
                              onClick={() => handleRemoveFromSequence(lead.id)}
                              disabled={isRemoving}
                              className={`p-1.5 rounded-lg transition-colors ${
                                isRemoving
                                  ? 'bg-gray-100 text-gray-400'
                                  : 'bg-red-50 text-red-500 hover:bg-red-100 hover:text-red-600'
                              }`}
                              title="Quitar de secuencia"
                            >
                              {isRemoving ? <Loader2 size={14} className="animate-spin" /> : <UserMinus size={14} />}
                            </button>
                          </div>
                        </div>
                      )
                    })
                  )}
                </div>
              </div>
            </div>
          </>
        )
      })()}

      {/* Assign Modal */}
      {assignModal && (
        <>
          <div className="fixed inset-0 bg-black/50 z-50" onClick={() => setAssignModal(null)} />
          <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[80vh] flex flex-col">
              <div className="flex items-center justify-between p-5 border-b border-border">
                <div>
                  <h3 className="font-bold text-lg">Agregar Leads</h3>
                  <p className="text-xs text-text-muted">
                    {SEQUENCES.find((s) => s.id === assignModal)?.name} — {unassignedLeads.length} disponibles
                  </p>
                </div>
                <button onClick={() => setAssignModal(null)} className="p-1 hover:bg-surface-alt rounded-lg">
                  <X size={18} />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-5 space-y-2">
                {unassignedLeads.length === 0 ? (
                  <p className="text-sm text-text-muted text-center py-8">Todos los leads ya tienen secuencia activa</p>
                ) : (
                  unassignedLeads.map((lead) => (
                    <label
                      key={lead.id}
                      className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                        selectedLeads.includes(lead.id)
                          ? 'border-accent bg-accent/5'
                          : 'border-border hover:bg-surface-alt'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={selectedLeads.includes(lead.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedLeads((prev) => [...prev, lead.id])
                          } else {
                            setSelectedLeads((prev) => prev.filter((id) => id !== lead.id))
                          }
                        }}
                        className="rounded border-border"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{lead.nombre}</p>
                        <p className="text-xs text-text-muted">
                          {STAGE_CONFIG[lead.stage].label} · {lead.telefono || 'Sin telefono'}
                        </p>
                      </div>
                      <div
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: STAGE_CONFIG[lead.stage].color }}
                      />
                    </label>
                  ))
                )}
              </div>
              {unassignedLeads.length > 0 && (
                <div className="p-5 border-t border-border">
                  {errorMsg && (
                    <div className="mb-3 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
                      {errorMsg}
                    </div>
                  )}
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-text-muted">
                      {selectedLeads.length} seleccionado{selectedLeads.length !== 1 ? 's' : ''}
                    </p>
                    <button
                      onClick={handleActivateSequence}
                      disabled={selectedLeads.length === 0 || activating}
                      className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-accent text-white rounded-lg hover:bg-accent/90 transition-colors disabled:opacity-50"
                    >
                      {activating ? (
                        <Loader2 size={14} className="animate-spin" />
                      ) : (
                        <Play size={14} />
                      )}
                      Activar secuencia
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </>
      )}
      </>)}
    </div>
  )
}
