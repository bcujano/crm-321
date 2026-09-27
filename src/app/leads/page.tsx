'use client'

import { useState, useEffect, useCallback } from 'react'
import { Lead, STAGE_CONFIG, SOURCE_LABELS, SERVICE_LABELS } from '@/types'
import { Search, Loader2, Trash2, CheckSquare, Square, AlertTriangle, X } from 'lucide-react'
import Link from 'next/link'
import { formatDistanceToNow } from 'date-fns'
import { es } from 'date-fns/locale'
import { fetchLeads } from '@/lib/api'
import { getAuthHeaders } from '@/lib/auth-context'
import { toast } from '@/lib/toast'
import { useAuth } from '@/lib/auth-context'
import { Lecturas } from '@/components/Lecturas'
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
  const [search, setSearch] = useState('')
  const [stageFilter, setStageFilter] = useState<string>('all')
  const [tempFilter, setTempFilter] = useState<string>('all')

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

  const filtered = leads.filter((l) => {
    const matchSearch =
      !search ||
      l.nombre.toLowerCase().includes(search.toLowerCase()) ||
      l.telefono?.includes(search) ||
      l.servicio_detalle?.toLowerCase().includes(search.toLowerCase())
    const matchStage = stageFilter === 'all' || l.stage === stageFilter
    const matchTemp = tempFilter === 'all' || l.temperature === tempFilter
    return matchSearch && matchStage && matchTemp
  })

  // Checkbox logic
  const allFilteredSelected = filtered.length > 0 && filtered.every((l) => selected.has(l.id))
  const someSelected = selected.size > 0

  function toggleAll() {
    if (allFilteredSelected) {
      setSelected((prev) => {
        const next = new Set(prev)
        filtered.forEach((l) => next.delete(l.id))
        return next
      })
    } else {
      setSelected((prev) => {
        const next = new Set(prev)
        filtered.forEach((l) => next.add(l.id))
        return next
      })
    }
  }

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

      <div className="bg-white rounded-xl border border-border">
        {/* Filters */}
        <div className="p-4 border-b border-border flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
            <input
              type="text"
              placeholder="Buscar por nombre, teléfono o servicio..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/20"
            />
          </div>
          <select
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value)}
            className="px-3 py-2 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/20"
          >
            <option value="all">Todas las etapas</option>
            {Object.entries(STAGE_CONFIG).map(([k, v]) => (
              <option key={k} value={k}>{v.label}</option>
            ))}
          </select>
          <select
            value={tempFilter}
            onChange={(e) => setTempFilter(e.target.value)}
            className="px-3 py-2 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/20"
          >
            <option value="all">Temperatura</option>
            <option value="caliente">Caliente</option>
            <option value="tibio">Tibio</option>
            <option value="frio">Frío</option>
          </select>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="text-xs text-text-muted border-b border-border">
                {isAdmin && (
                  <th className="px-4 py-3 w-10">
                    <button onClick={toggleAll} className="text-text-muted hover:text-accent transition-colors">
                      {allFilteredSelected
                        ? <CheckSquare size={16} className="text-accent" />
                        : <Square size={16} />}
                    </button>
                  </th>
                )}
                <th className="text-left px-4 py-3 font-medium">Nombre</th>
                <th className="text-left px-4 py-3 font-medium">Servicio</th>
                <th className="text-left px-4 py-3 font-medium">Etapa</th>
                <th className="text-left px-4 py-3 font-medium">Temp.</th>
                <th className="text-right px-4 py-3 font-medium">Presupuesto</th>
                <th className="text-left px-4 py-3 font-medium">Origen</th>
                <th className="text-left px-4 py-3 font-medium">Último contacto</th>
                <th className="text-center px-4 py-3 font-medium">Seg.</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((lead) => {
                const stageConf = STAGE_CONFIG[lead.stage]
                const isSelected = selected.has(lead.id)
                return (
                  <tr
                    key={lead.id}
                    className={`border-b border-border last:border-0 transition-colors ${
                      isSelected ? 'bg-accent/5' : 'hover:bg-surface-alt'
                    }`}
                  >
                    {isAdmin && (
                      <td className="px-4 py-3">
                        <button
                          onClick={() => toggleOne(lead.id)}
                          className="text-text-muted hover:text-accent transition-colors"
                        >
                          {isSelected
                            ? <CheckSquare size={16} className="text-accent" />
                            : <Square size={16} />}
                        </button>
                      </td>
                    )}
                    <td className="px-4 py-3">
                      <Link href={`/leads/${lead.id}`} className="text-sm font-medium hover:text-accent">
                        {lead.nombre}
                      </Link>
                      {lead.telefono && (
                        <p className="text-xs text-text-muted">{lead.telefono}</p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-sm">{lead.servicio_detalle || SERVICE_LABELS[lead.service_type]}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className="text-xs font-medium px-2 py-1 rounded-full"
                        style={{ backgroundColor: stageConf.bgColor, color: stageConf.color }}
                      >
                        {stageConf.label}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs font-medium ${
                        lead.temperature === 'caliente' ? 'text-red-500' :
                        lead.temperature === 'tibio' ? 'text-amber-500' : 'text-blue-500'
                      }`}>
                        {lead.temperature === 'caliente' ? 'Cal.' : lead.temperature === 'tibio' ? 'Tib.' : 'Frío'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className="text-sm font-medium">
                        {lead.presupuesto_estimado ? `$${Number(lead.presupuesto_estimado).toLocaleString()}` : '-'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-xs text-text-muted">
                        {SOURCE_LABELS[lead.source]}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-xs text-text-muted">
                        {lead.ultimo_contacto
                          ? formatDistanceToNow(new Date(lead.ultimo_contacto), { locale: es, addSuffix: true })
                          : '-'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className="text-xs bg-surface-alt px-2 py-1 rounded">
                        {lead.seguimientos_enviados}
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        {filtered.length === 0 && (
          <div className="py-12 text-center text-text-muted text-sm">
            No se encontraron leads
          </div>
        )}
      </div>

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
