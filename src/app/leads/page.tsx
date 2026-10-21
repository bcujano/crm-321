'use client'

import { useVivo } from '@/lib/useVivo'
import { useState, useEffect, useCallback } from 'react'
import { Lead, STAGE_CONFIG, SOURCE_LABELS, SERVICE_LABELS } from '@/types'
import { Loader2, Trash2, CheckSquare, Square, AlertTriangle, X } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { es } from 'date-fns/locale'
import { fetchLeads } from '@/lib/api'
import { getAuthHeaders } from '@/lib/auth-context'
import { toast } from '@/lib/toast'
import { useAuth } from '@/lib/auth-context'
import { Lecturas } from '@/components/Lecturas'
import ListaPro from '@/components/ListaPro'
import { ComposicionCartera } from '@/components/ComposicionCartera'
import { lecturaLeads } from '@/lib/lecturas'

// ── Confirmation modal ────────────────────────────────────────────────────────
function ConfirmModal({
  count,
  isAll,
  onConfirm,
  onCancel,
  loading,
}: {
  count: number
  isAll: boolean
  onConfirm: () => void
  onCancel: () => void
  loading: boolean
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-xl border border-border max-w-md w-full mx-4 p-6">
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center shrink-0">
            <AlertTriangle size={20} className="text-red-600" />
          </div>
          <div className="flex-1">
            <h3 className="font-semibold text-gray-900 text-lg">
              {isAll ? 'Vaciar CRM completo' : `Eliminar ${count} lead${count !== 1 ? 's' : ''}`}
            </h3>
            <p className="text-sm text-text-muted mt-1">
              {isAll
                ? 'Se eliminarán TODOS los leads del CRM. Esta acción no se puede deshacer.'
                : `Se eliminarán ${count} lead${count !== 1 ? 's' : ''} permanentemente. Esta acción no se puede deshacer.`}
            </p>
            {isAll && (
              <div className="mt-3 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                <p className="text-xs text-red-700 font-medium">
                  ⚠️ También se eliminarán sus actividades, seguimientos y datos relacionados.
                </p>
              </div>
            )}
          </div>
        </div>
        <div className="flex gap-3 mt-6 justify-end">
          <button
            onClick={onCancel}
            disabled={loading}
            className="px-4 py-2 text-sm rounded-lg border border-border hover:bg-surface-alt transition-colors"
          >
            Cancelar
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            className="px-4 py-2 text-sm rounded-lg bg-red-600 text-white hover:bg-red-700 transition-colors flex items-center gap-2"
          >
            {loading ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
            {isAll ? 'Sí, vaciar CRM' : 'Sí, eliminar'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────

export default function LeadsPage() {
  const { isAdmin } = useAuth()

  const [leads, setLeads] = useState<Lead[]>([])
  const [loading, setLoading] = useState(true)

  // Bulk delete state
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [confirmModal, setConfirmModal] = useState<{ type: 'selected' | 'all' } | null>(null)
  const [deleting, setDeleting] = useState(false)

  const loadLeads = useCallback(() => {
    setLoading(true)
    fetchLeads()
      .then((data) => { setLeads(data); setLoading(false) })
      .catch(() => setLoading(false))
  }, [])

  useEffect(() => { loadLeads() }, [loadLeads])
  useVivo(() => fetchLeads().then(setLeads), 20000)

  // Checkbox logic (la selección se hace fila por fila; la lista ordenada se encarga de buscar y filtrar)
  const someSelected = selected.size > 0

  function toggleOne(id: string) {
    setSelected((prev) => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  async function handleDelete(all: boolean) {
    setDeleting(true)
    try {
      const body = all ? { all: true } : { ids: Array.from(selected) }
      const authHeaders = await getAuthHeaders()
      const res = await fetch('/api/leads', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        body: JSON.stringify(body),
      })
      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || 'Error al eliminar')
      }
      const data = await res.json()
      toast.success(all ? 'CRM vaciado correctamente' : `${data.deleted} lead${data.deleted !== 1 ? 's' : ''} eliminado${data.deleted !== 1 ? 's' : ''}`)
      setSelected(new Set())
      setConfirmModal(null)
      loadLeads()
    } catch (e: any) {
      toast.error(e.message || 'Error al eliminar')
    } finally {
      setDeleting(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="animate-spin text-accent" size={32} />
      </div>
    )
  }

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Leads</h1>
          <p className="text-sm text-text-muted mt-1">{leads.length} total</p>
        </div>
        {isAdmin && (
          <button
            onClick={() => setConfirmModal({ type: 'all' })}
            className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-red-600 border border-red-200 rounded-lg hover:bg-red-50 transition-colors"
          >
            <Trash2 size={14} />
            Vaciar CRM
          </button>
        )}
      </div>

      {/* Bulk action toolbar */}
      {someSelected && (
        <div className="mb-4 flex items-center gap-3 bg-accent/5 border border-accent/20 rounded-xl px-4 py-3">
          <span className="text-sm font-medium text-accent">
            {selected.size} lead{selected.size !== 1 ? 's' : ''} seleccionado{selected.size !== 1 ? 's' : ''}
          </span>
          <div className="flex-1" />
          <button
            onClick={() => setSelected(new Set())}
            className="text-xs text-text-muted hover:text-gray-700 flex items-center gap-1"
          >
            <X size={12} /> Deseleccionar
          </button>
          {isAdmin && (
            <button
              onClick={() => setConfirmModal({ type: 'selected' })}
              className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
            >
              <Trash2 size={12} />
              Eliminar seleccionados
            </button>
          )}
        </div>
      )}

      {/* R1: la tabla lista los leads; la lectura dice cuáles no se pueden trabajar y por qué. */}
      <ComposicionCartera leads={leads} />
      <Lecturas items={lecturaLeads(leads)} titulo="¿Qué hago con esta cartera?" />

      <ListaPro<Lead>
        id="leads" items={leads} clave={(l) => l.id} nombrePlural="leads" placeholderBuscar="Buscar por nombre, teléfono o servicio…"
        buscar={(l) => `${l.nombre} ${l.telefono || ''} ${l.servicio_detalle || ''} ${SERVICE_LABELS[l.service_type] || ''} ${SOURCE_LABELS[l.source] || ''}`}
        href={(l) => `/leads/${l.id}`} agruparInicial="" ordenInicial={{ columna: 'contacto', desc: false }}
        filtros={[
          { id: 'etapa', titulo: 'Etapa', botones: true, valor: (l) => l.stage, etiqueta: (v) => STAGE_CONFIG[v as keyof typeof STAGE_CONFIG]?.label || v, orden: Object.keys(STAGE_CONFIG) },
          { id: 'temp', titulo: 'Temperatura', valor: (l) => l.temperature || null, etiqueta: (v) => ({ caliente: 'Caliente', tibio: 'Tibio', frio: 'Frío' } as Record<string, string>)[v] || v, orden: ['caliente', 'tibio', 'frio'] },
          { id: 'servicio', titulo: 'Servicio', valor: (l) => l.service_type || null, etiqueta: (v) => SERVICE_LABELS[v as keyof typeof SERVICE_LABELS] || v },
          { id: 'origen', titulo: 'Origen', valor: (l) => l.source || null, etiqueta: (v) => SOURCE_LABELS[v as keyof typeof SOURCE_LABELS] || v },
          { id: 'tel', titulo: 'Teléfono', valor: (l) => (l.telefono ? 'con' : 'sin'), etiqueta: (v) => (v === 'con' ? 'Con teléfono' : 'Sin teléfono') },
          { id: 'presupuesto', titulo: 'Presupuesto', valor: (l) => (l.presupuesto_estimado ? 'con' : 'sin'), etiqueta: (v) => (v === 'con' ? 'Con presupuesto' : 'Sin presupuesto') },
          { id: 'abandono', titulo: 'Contacto', valor: (l) => (!l.ultimo_contacto ? 'nunca' : Date.now() - new Date(l.ultimo_contacto).getTime() > 14 * 86400000 ? 'frio' : 'reciente'), etiqueta: (v) => ({ nunca: 'Sin contacto todavía', frio: 'Sin contacto hace más de 14 días', reciente: 'Contactados en los últimos 14 días' } as Record<string, string>)[v], orden: ['nunca', 'frio', 'reciente'] },
        ]}
        agrupar={[
          { id: 'etapa', titulo: 'Etapa', valor: (l) => l.stage, etiqueta: (v) => STAGE_CONFIG[v as keyof typeof STAGE_CONFIG]?.label || v, orden: Object.keys(STAGE_CONFIG) },
          { id: 'temp', titulo: 'Temperatura', valor: (l) => l.temperature || '', etiqueta: (v) => ({ caliente: 'Caliente', tibio: 'Tibio', frio: 'Frío' } as Record<string, string>)[v] || v, orden: ['caliente', 'tibio', 'frio'] },
          { id: 'servicio', titulo: 'Servicio', valor: (l) => l.service_type || '', etiqueta: (v) => SERVICE_LABELS[v as keyof typeof SERVICE_LABELS] || v },
          { id: 'origen', titulo: 'Origen', valor: (l) => l.source || '', etiqueta: (v) => SOURCE_LABELS[v as keyof typeof SOURCE_LABELS] || v },
        ]}
        resumen={(v) => {
          const sinContacto = v.filter((l) => !l.ultimo_contacto || Date.now() - new Date(l.ultimo_contacto).getTime() > 14 * 86400000).length
          return (
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {[['Leads en la vista', v.length, `${v.filter((l) => l.temperature === 'caliente').length} calientes`], ['Presupuesto declarado', `$${Math.round(v.reduce((a, l) => a + (Number(l.presupuesto_estimado) || 0), 0)).toLocaleString('es-EC')}`, `${v.filter((l) => l.presupuesto_estimado).length} lo indicaron`], ['Sin contacto hace 14 días o más', sinContacto, 'o que nunca se contactaron'], ['Sin teléfono', v.filter((l) => !l.telefono).length, 'no se les puede escribir por WhatsApp']].map(([a, b, c]) => (
                <div key={String(a)} className="rounded-xl border border-border bg-white p-4"><p className="eyebrow">{a}</p><p className="mt-1 text-2xl font-semibold tabular-nums">{b}</p><p className="mt-0.5 text-[11px] text-text-muted">{c}</p></div>
              ))}
            </div>
          )
        }}
        columnas={[
          ...(isAdmin ? [{ id: 'sel', titulo: '', ancho: '36px', render: (l: Lead) => <button onClick={(e) => { e.stopPropagation(); toggleOne(l.id) }} aria-label={`Seleccionar ${l.nombre}`} className="text-text-muted hover:text-accent transition-colors">{selected.has(l.id) ? <CheckSquare size={16} className="text-accent" /> : <Square size={16} />}</button> }] : []),
          { id: 'nombre', titulo: 'Nombre', orden: (l: Lead) => l.nombre.toLowerCase(), render: (l: Lead) => <div className="min-w-[180px]"><p className="text-sm font-medium">{l.nombre}</p>{l.telefono && <p className="text-xs text-text-muted">{l.telefono}</p>}</div> },
          { id: 'servicio', titulo: 'Servicio', ocultarMovil: true, orden: (l: Lead) => l.servicio_detalle || SERVICE_LABELS[l.service_type] || '', render: (l: Lead) => <span className="text-sm">{l.servicio_detalle || SERVICE_LABELS[l.service_type]}</span> },
          { id: 'etapa', titulo: 'Etapa', orden: (l: Lead) => Object.keys(STAGE_CONFIG).indexOf(l.stage), render: (l: Lead) => { const c = STAGE_CONFIG[l.stage]; return <span className="text-xs font-medium px-2 py-1 rounded-full" style={{ backgroundColor: c.bgColor, color: c.color }}>{c.label}</span> } },
          { id: 'temp', titulo: 'Temp.', orden: (l: Lead) => ['caliente', 'tibio', 'frio'].indexOf(l.temperature), render: (l: Lead) => <span className={`text-xs font-medium ${l.temperature === 'caliente' ? 'text-red-500' : l.temperature === 'tibio' ? 'text-amber-500' : 'text-blue-500'}`}>{l.temperature === 'caliente' ? 'Caliente' : l.temperature === 'tibio' ? 'Tibio' : 'Frío'}</span> },
          { id: 'presupuesto', titulo: 'Presupuesto', alinear: 'der', orden: (l: Lead) => (l.presupuesto_estimado ? Number(l.presupuesto_estimado) : null), render: (l: Lead) => <span className="text-sm font-medium tabular-nums">{l.presupuesto_estimado ? `$${Number(l.presupuesto_estimado).toLocaleString('es-EC')}` : '—'}</span> },
          { id: 'origen', titulo: 'Origen', ocultarMovil: true, orden: (l: Lead) => SOURCE_LABELS[l.source] || '', render: (l: Lead) => <span className="text-xs text-text-muted">{SOURCE_LABELS[l.source]}</span> },
          { id: 'contacto', titulo: 'Último contacto', ocultarMovil: true, orden: (l: Lead) => (l.ultimo_contacto ? new Date(l.ultimo_contacto).getTime() : 0), render: (l: Lead) => <span className="text-xs text-text-muted">{l.ultimo_contacto ? formatDistanceToNow(new Date(l.ultimo_contacto), { locale: es, addSuffix: true }) : 'nunca'}</span> },
          { id: 'seg', titulo: 'Seg.', alinear: 'centro', ocultarMovil: true, orden: (l: Lead) => l.seguimientos_enviados, render: (l: Lead) => <span className="text-xs bg-surface-alt px-2 py-1 rounded tabular-nums">{l.seguimientos_enviados}</span> },
        ]}
      />

      {/* Confirmation modal */}
      {confirmModal && (
        <ConfirmModal
          count={selected.size}
          isAll={confirmModal.type === 'all'}
          onConfirm={() => handleDelete(confirmModal.type === 'all')}
          onCancel={() => setConfirmModal(null)}
          loading={deleting}
        />
      )}
    </div>
  )
}
