'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import {
  HardHat,
  Plus,
  MapPin,
  Calendar,
  DollarSign,
  TrendingUp,
  Loader2,
  X,
  Search,
  Ruler,
  User,
  Clock,
} from 'lucide-react'
import { fetchObras, createObra, fetchAgents, fetchLeads } from '@/lib/api'
import { useAuth } from '@/lib/auth-context'
import { Agent, Lead } from '@/types'

interface Obra {
  id: string
  nombre: string
  descripcion: string | null
  ubicacion: string | null
  metros_cuadrados: number | null
  presupuesto_preliminar: number | null
  presupuesto_definitivo: number | null
  fecha_inicio: string | null
  fecha_fin_estimada: string | null
  estado: string
  avance_global: number
  agent_id: string | null
  lead_id: string | null
  created_at: string
  obra_fases?: { id: string; nombre: string; orden: number; avance: number; estado: string }[]
}

const ESTADO_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  planificacion: { label: 'Planificación', color: '#6366f1', bg: '#eef2ff' },
  en_curso: { label: 'En Curso', color: '#0891b2', bg: '#ecfeff' },
  pausada: { label: 'Pausada', color: '#f59e0b', bg: '#fffbeb' },
  completada: { label: 'Completada', color: '#22c55e', bg: '#f0fdf4' },
  cancelada: { label: 'Cancelada', color: '#6b7280', bg: '#f9fafb' },
}

const FASE_COLORS: Record<string, string> = {
  pendiente: '#d1d5db',
  en_curso: '#06b6d4',
  completada: '#22c55e',
  bloqueada: '#ef4444',
}

export default function ObrasPage() {
  const router = useRouter()
  const { isAdmin } = useAuth()
  const [obras, setObras] = useState<Obra[]>([])
  const [agents, setAgents] = useState<Agent[]>([])
  const [leads, setLeads] = useState<Lead[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [creating, setCreating] = useState(false)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')

  // New obra form
  const [form, setForm] = useState({
    nombre: '',
    descripcion: '',
    ubicacion: '',
    metros_cuadrados: '',
    presupuesto_preliminar: '',
    presupuesto_definitivo: '',
    fecha_inicio: '',
    fecha_fin_estimada: '',
    agent_id: '',
    lead_id: '',
    notas: '',
  })

  useEffect(() => {
    Promise.all([
      fetchObras(),
      isAdmin ? fetchAgents() : Promise.resolve([]),
      fetchLeads(),
    ]).then(([obrasData, agentsData, leadsData]) => {
      setObras(obrasData)
      setAgents(agentsData)
      setLeads(leadsData)
      setLoading(false)
    }).catch(() => setLoading(false))
  }, [isAdmin])

  const handleCreate = async () => {
    if (!form.nombre.trim()) return
    setCreating(true)
    try {
      const obra = await createObra({
        ...form,
        metros_cuadrados: form.metros_cuadrados ? Number(form.metros_cuadrados) : null,
        presupuesto_preliminar: form.presupuesto_preliminar ? Number(form.presupuesto_preliminar) : null,
        presupuesto_definitivo: form.presupuesto_definitivo ? Number(form.presupuesto_definitivo) : null,
        agent_id: form.agent_id || null,
        lead_id: form.lead_id || null,
      })
      setObras((prev) => [obra, ...prev])
      setShowModal(false)
      setForm({ nombre: '', descripcion: '', ubicacion: '', metros_cuadrados: '', presupuesto_preliminar: '', presupuesto_definitivo: '', fecha_inicio: '', fecha_fin_estimada: '', agent_id: '', lead_id: '', notas: '' })
    } catch (err) {
      console.error('Error creating obra:', err)
    } finally {
      setCreating(false)
    }
  }

  const filtered = obras.filter((o) => {
    const matchSearch = !search ||
      o.nombre.toLowerCase().includes(search.toLowerCase()) ||
      o.ubicacion?.toLowerCase().includes(search.toLowerCase())
    const matchStatus = statusFilter === 'all' || o.estado === statusFilter
    return matchSearch && matchStatus
  })

  // Stats
  const activas = obras.filter((o) => o.estado === 'en_curso').length
  const avgAvance = obras.length > 0
    ? Math.round(obras.reduce((sum, o) => sum + Number(o.avance_global), 0) / obras.length)
    : 0
  const totalPresupuesto = obras.reduce((sum, o) => sum + Number(o.presupuesto_definitivo || o.presupuesto_preliminar || 0), 0)
  const proxEntregas = obras.filter((o) => {
    if (!o.fecha_fin_estimada || o.estado === 'completada' || o.estado === 'cancelada') return false
    const diff = new Date(o.fecha_fin_estimada).getTime() - Date.now()
    return diff > 0 && diff < 30 * 24 * 60 * 60 * 1000 // 30 days
  }).length

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="animate-spin text-cyan-600" size={32} />
      </div>
    )
  }

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold flex items-center gap-2">
            <HardHat className="text-cyan-600" size={28} />
            Seguimiento de Obra
          </h1>
          <p className="text-sm text-text-muted mt-1">{obras.length} obra{obras.length !== 1 ? 's' : ''} registrada{obras.length !== 1 ? 's' : ''}</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700 transition-colors text-sm font-medium"
        >
          <Plus size={16} />
          Nueva Obra
        </button>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-xl border border-border p-4">
          <div className="flex items-center gap-2 text-cyan-600 mb-1">
            <HardHat size={16} />
            <span className="text-xs font-medium uppercase tracking-wide">Obras Activas</span>
          </div>
          <p className="text-2xl font-bold">{activas}</p>
        </div>
        <div className="bg-white rounded-xl border border-border p-4">
          <div className="flex items-center gap-2 text-cyan-600 mb-1">
            <TrendingUp size={16} />
            <span className="text-xs font-medium uppercase tracking-wide">Avance Promedio</span>
          </div>
          <p className="text-2xl font-bold">{avgAvance}%</p>
        </div>
        <div className="bg-white rounded-xl border border-border p-4">
          <div className="flex items-center gap-2 text-cyan-600 mb-1">
            <DollarSign size={16} />
            <span className="text-xs font-medium uppercase tracking-wide">Presupuesto Total</span>
          </div>
          <p className="text-2xl font-bold">${totalPresupuesto.toLocaleString()}</p>
        </div>
        <div className="bg-white rounded-xl border border-border p-4">
          <div className="flex items-center gap-2 text-cyan-600 mb-1">
            <Clock size={16} />
            <span className="text-xs font-medium uppercase tracking-wide">Entregas &lt;30d</span>
          </div>
          <p className="text-2xl font-bold">{proxEntregas}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-border mb-6">
        <div className="p-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
            <input
              type="text"
              placeholder="Buscar por nombre o ubicación..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500/20"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500/20"
          >
            <option value="all">Todos los estados</option>
            {Object.entries(ESTADO_CONFIG).map(([k, v]) => (
              <option key={k} value={k}>{v.label}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Obras Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((obra) => {
          const estadoConf = ESTADO_CONFIG[obra.estado] || ESTADO_CONFIG.planificacion
          const fases = obra.obra_fases || []
          const sortedFases = [...fases].sort((a, b) => a.orden - b.orden)
          return (
            <div
              key={obra.id}
              onClick={() => router.push(`/obras/${obra.id}`)}
              className="bg-white rounded-xl border border-border p-5 hover:border-cyan-300 hover:shadow-md transition-all cursor-pointer"
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-sm truncate">{obra.nombre}</h3>
                  {obra.ubicacion && (
                    <p className="text-xs text-text-muted flex items-center gap-1 mt-0.5">
                      <MapPin size={12} /> {obra.ubicacion}
                    </p>
                  )}
                </div>
                <span
                  className="text-xs font-medium px-2 py-1 rounded-full whitespace-nowrap ml-2"
                  style={{ backgroundColor: estadoConf.bg, color: estadoConf.color }}
                >
                  {estadoConf.label}
                </span>
              </div>

              {/* Progress Bar */}
              <div className="mb-3">
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-text-muted">Avance global</span>
                  <span className="font-medium text-cyan-700">{Math.round(Number(obra.avance_global))}%</span>
                </div>
                <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-cyan-500 rounded-full transition-all"
                    style={{ width: `${Math.min(Number(obra.avance_global), 100)}%` }}
                  />
                </div>
              </div>

              {/* Phase dots */}
              <div className="flex items-center gap-1 mb-3">
                {sortedFases.map((fase) => (
                  <div
                    key={fase.id}
                    className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                    style={{ backgroundColor: FASE_COLORS[fase.estado] || '#d1d5db' }}
                    title={`${fase.nombre}: ${fase.estado}`}
                  />
                ))}
              </div>

              {/* Meta info */}
              <div className="flex items-center gap-4 text-xs text-text-muted">
                {obra.metros_cuadrados && (
                  <span className="flex items-center gap-1">
                    <Ruler size={12} /> {obra.metros_cuadrados} m²
                  </span>
                )}
                {(obra.presupuesto_definitivo || obra.presupuesto_preliminar) && (
                  <span className="flex items-center gap-1">
                    <DollarSign size={12} /> ${Number(obra.presupuesto_definitivo || obra.presupuesto_preliminar).toLocaleString()}
                  </span>
                )}
                {obra.fecha_inicio && (
                  <span className="flex items-center gap-1">
                    <Calendar size={12} /> {obra.fecha_inicio}
                  </span>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {filtered.length === 0 && (
        <div className="py-16 text-center text-text-muted text-sm">
          <HardHat className="mx-auto mb-3 text-gray-300" size={48} />
          <p>No se encontraron obras</p>
        </div>
      )}

      {/* New Obra Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b border-border">
              <h2 className="text-lg font-bold">Nueva Obra</h2>
              <button onClick={() => setShowModal(false)} className="p-1 hover:bg-gray-100 rounded-lg">
                <X size={20} />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="text-xs font-medium text-text-muted mb-1 block">Nombre *</label>
                <input
                  type="text"
                  value={form.nombre}
                  onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500/20"
                  placeholder="Ej: Casa Familia González"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-text-muted mb-1 block">Descripción</label>
                <textarea
                  value={form.descripcion}
                  onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500/20"
                  rows={2}
                  placeholder="Descripción del proyecto..."
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-medium text-text-muted mb-1 block">Ubicación</label>
                  <input
                    type="text"
                    value={form.ubicacion}
                    onChange={(e) => setForm({ ...form, ubicacion: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500/20"
                    placeholder="Ciudad, sector..."
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-text-muted mb-1 block">Metros²</label>
                  <input
                    type="number"
                    value={form.metros_cuadrados}
                    onChange={(e) => setForm({ ...form, metros_cuadrados: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500/20"
                    placeholder="150"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-medium text-text-muted mb-1 block">Presupuesto Preliminar</label>
                  <input
                    type="number"
                    value={form.presupuesto_preliminar}
                    onChange={(e) => setForm({ ...form, presupuesto_preliminar: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500/20"
                    placeholder="50000"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-text-muted mb-1 block">Presupuesto Definitivo</label>
                  <input
                    type="number"
                    value={form.presupuesto_definitivo}
                    onChange={(e) => setForm({ ...form, presupuesto_definitivo: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500/20"
                    placeholder="55000"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-medium text-text-muted mb-1 block">Fecha Inicio</label>
                  <input
                    type="date"
                    value={form.fecha_inicio}
                    onChange={(e) => setForm({ ...form, fecha_inicio: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500/20"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-text-muted mb-1 block">Fecha Fin Estimada</label>
                  <input
                    type="date"
                    value={form.fecha_fin_estimada}
                    onChange={(e) => setForm({ ...form, fecha_fin_estimada: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500/20"
                  />
                </div>
              </div>
              {isAdmin && (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-medium text-text-muted mb-1 block">Agente Asignado</label>
                    <select
                      value={form.agent_id}
                      onChange={(e) => setForm({ ...form, agent_id: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500/20"
                    >
                      <option value="">Sin asignar</option>
                      {agents.filter((a) => a.active).map((a) => (
                        <option key={a.id} value={a.id}>{a.nombre}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-text-muted mb-1 block">Lead Vinculado</label>
                    <select
                      value={form.lead_id}
                      onChange={(e) => setForm({ ...form, lead_id: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500/20"
                    >
                      <option value="">Ninguno</option>
                      {leads.map((l) => (
                        <option key={l.id} value={l.id}>{l.nombre}</option>
                      ))}
                    </select>
                  </div>
                </div>
              )}
              <div>
                <label className="text-xs font-medium text-text-muted mb-1 block">Notas</label>
                <textarea
                  value={form.notas}
                  onChange={(e) => setForm({ ...form, notas: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500/20"
                  rows={2}
                  placeholder="Notas adicionales..."
                />
              </div>
            </div>
            <div className="flex items-center justify-end gap-3 p-5 border-t border-border">
              <button
                onClick={() => setShowModal(false)}
                className="px-4 py-2 text-sm text-text-muted hover:text-gray-700 transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={handleCreate}
                disabled={!form.nombre.trim() || creating}
                className="flex items-center gap-2 px-4 py-2 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700 disabled:opacity-50 transition-colors text-sm font-medium"
              >
                {creating && <Loader2 size={14} className="animate-spin" />}
                Crear Obra
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
