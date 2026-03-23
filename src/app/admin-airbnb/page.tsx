'use client'

import { useState, useEffect, useMemo } from 'react'
import {
  Building2,
  Calendar,
  DollarSign,
  Percent,
  Plus,
  Loader2,
  X,
  Edit2,
  Trash2,
  Check,
  ChevronLeft,
  ChevronRight,
  Home,
  Users,
  Wrench,
  ClipboardList,
  Filter,
  CheckCircle,
  Clock,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react'
import {
  fetchAdminAirbnb,
  createAdminAirbnbRecord,
  updateAdminAirbnbRecord,
  deleteAdminAirbnbRecord,
  syncIcal,
} from '@/lib/api'

// ─── Types ─────────────────────────────────────────────────────
interface Propiedad {
  id: string
  nombre: string
  tipo_admin: 'airbnb' | 'arriendo_largo_plazo' | 'mixto'
  direccion: string | null
  ciudad: string | null
  propietario_nombre: string
  propietario_telefono: string | null
  propietario_email: string | null
  comision_porcentaje: number
  renta_mensual: number | null
  num_habitaciones: number | null
  num_banos: number | null
  capacidad_huespedes: number | null
  amenities: string[] | null
  link_airbnb: string | null
  link_fotos: string | null
  ical_url: string | null
  notas: string | null
  estado: 'activo' | 'inactivo' | 'mantenimiento'
  created_at: string
  updated_at: string
}

interface Reserva {
  id: string
  propiedad_id: string
  huesped_nombre: string
  huesped_telefono: string | null
  huesped_email: string | null
  plataforma: 'airbnb' | 'booking' | 'directo' | 'otro'
  check_in: string
  check_out: string
  noches: number
  monto_total: number
  monto_limpieza: number
  monto_comision_plataforma: number
  monto_comision_321: number | null
  estado: 'pendiente' | 'confirmada' | 'en_curso' | 'completada' | 'cancelada'
  notas: string | null
  created_at: string
}

interface Gasto {
  id: string
  propiedad_id: string
  tipo: string
  descripcion: string
  monto: number
  fecha: string
  pagado_por: '321' | 'propietario' | 'huesped'
  created_at: string
}

interface Tarea {
  id: string
  propiedad_id: string
  reserva_id: string | null
  tipo: string
  descripcion: string
  asignado_a: string | null
  fecha_programada: string
  completada: boolean
  notas: string | null
  created_at: string
}

interface Stats {
  total_propiedades: number
  ocupacion_mes: number
  ingresos_mes: number
  comision_mes: number
  gastos_mes: number
  ganancia_neta: number
}

// ─── Constants ─────────────────────────────────────────────────
const TABS = [
  { id: 'propiedades', label: 'Propiedades', icon: Home },
  { id: 'reservas', label: 'Reservas', icon: Users },
  { id: 'calendario', label: 'Calendario', icon: Calendar },
  { id: 'gastos', label: 'Gastos', icon: DollarSign },
  { id: 'tareas', label: 'Tareas', icon: ClipboardList },
] as const

const TIPO_ADMIN_LABELS: Record<string, string> = {
  airbnb: 'Airbnb',
  arriendo_largo_plazo: 'Arriendo L/P',
  mixto: 'Mixto',
}

const TIPO_ADMIN_COLORS: Record<string, string> = {
  airbnb: 'bg-orange-100 text-orange-700',
  arriendo_largo_plazo: 'bg-blue-100 text-blue-700',
  mixto: 'bg-purple-100 text-purple-700',
}

const ESTADO_PROP_COLORS: Record<string, string> = {
  activo: 'bg-green-100 text-green-700',
  inactivo: 'bg-gray-100 text-gray-600',
  mantenimiento: 'bg-yellow-100 text-yellow-700',
}

const ESTADO_RESERVA_COLORS: Record<string, string> = {
  pendiente: 'bg-yellow-100 text-yellow-700',
  confirmada: 'bg-blue-100 text-blue-700',
  en_curso: 'bg-green-100 text-green-700',
  completada: 'bg-gray-100 text-gray-600',
  cancelada: 'bg-red-100 text-red-700',
}

const PLATAFORMA_LABELS: Record<string, string> = {
  airbnb: 'Airbnb',
  booking: 'Booking',
  directo: 'Directo',
  otro: 'Otro',
}

const TIPO_GASTO_LABELS: Record<string, string> = {
  limpieza: 'Limpieza',
  mantenimiento: 'Mantenimiento',
  servicios_basicos: 'Servicios Basicos',
  suministros: 'Suministros',
  reparacion: 'Reparacion',
  otro: 'Otro',
}

const TIPO_TAREA_LABELS: Record<string, string> = {
  limpieza: 'Limpieza',
  check_in: 'Check-in',
  check_out: 'Check-out',
  mantenimiento: 'Mantenimiento',
  inspeccion: 'Inspeccion',
  otro: 'Otro',
}

// ─── Helpers ───────────────────────────────────────────────────
function fmt(n: number): string {
  return new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n)
}

function fmtDate(d: string): string {
  return new Date(d + 'T00:00:00').toLocaleDateString('es-EC', { day: '2-digit', month: 'short', year: 'numeric' })
}

function fmtDateTime(d: string): string {
  return new Date(d).toLocaleDateString('es-EC', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

// ─── Main Component ────────────────────────────────────────────
export default function AdminAirbnbPage() {
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<string>('propiedades')
  const [propiedades, setPropiedades] = useState<Propiedad[]>([])
  const [reservas, setReservas] = useState<Reserva[]>([])
  const [gastos, setGastos] = useState<Gasto[]>([])
  const [tareas, setTareas] = useState<Tarea[]>([])
  const [tareasPendientes, setTareasPendientes] = useState<Tarea[]>([])
  const [stats, setStats] = useState<Stats>({
    total_propiedades: 0, ocupacion_mes: 0, ingresos_mes: 0,
    comision_mes: 0, gastos_mes: 0, ganancia_neta: 0,
  })

  // Modal state
  const [modal, setModal] = useState<string | null>(null) // 'propiedad' | 'reserva' | 'gasto' | 'tarea'
  const [editingItem, setEditingItem] = useState<any>(null)
  const [saving, setSaving] = useState(false)

  // Filters
  const [filterPropiedad, setFilterPropiedad] = useState('')
  const [filterEstadoReserva, setFilterEstadoReserva] = useState('')

  // Calendar
  const [calMonth, setCalMonth] = useState(() => {
    const n = new Date()
    return { year: n.getFullYear(), month: n.getMonth() }
  })

  // Expanded property
  const [expandedProp, setExpandedProp] = useState<string | null>(null)

  // iCal sync state
  const [syncingProp, setSyncingProp] = useState<string | null>(null)
  const [syncResult, setSyncResult] = useState<{propId: string; msg: string} | null>(null)

  // ─── Data Loading ──────────────────────────────────────────
  const loadData = async () => {
    try {
      const data = await fetchAdminAirbnb()
      setPropiedades(data.propiedades || [])
      setReservas(data.reservas || [])
      setGastos(data.gastos || [])
      setTareas(data.tareas || [])
      setTareasPendientes(data.tareas_pendientes || [])
      setStats(data.stats || stats)
    } catch (e) {
      console.error('Error loading admin-airbnb:', e)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadData() }, [])

  // ─── CRUD Handlers ─────────────────────────────────────────
  const handleSave = async (type: string, formData: any) => {
    setSaving(true)
    try {
      if (editingItem?.id) {
        await updateAdminAirbnbRecord(type, editingItem.id, formData)
      } else {
        await createAdminAirbnbRecord(type, formData)
      }
      setModal(null)
      setEditingItem(null)
      setLoading(true)
      await loadData()
    } catch (e) {
      console.error('Error saving:', e)
      alert('Error al guardar. Intenta de nuevo.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (type: string, id: string) => {
    if (!confirm('¿Eliminar este registro?')) return
    try {
      await deleteAdminAirbnbRecord(type, id)
      setLoading(true)
      await loadData()
    } catch (e) {
      console.error('Error deleting:', e)
    }
  }

  const handleToggleTarea = async (tarea: Tarea) => {
    try {
      await updateAdminAirbnbRecord('tarea', tarea.id, { completada: !tarea.completada })
      await loadData()
    } catch (e) {
      console.error('Error toggling tarea:', e)
    }
  }

  // ─── Prop name lookup ──────────────────────────────────────
  const propName = (id: string) => propiedades.find((p) => p.id === id)?.nombre || 'Desconocida'

  // ─── Filtered Reservas ─────────────────────────────────────
  const filteredReservas = reservas.filter((r) => {
    if (filterPropiedad && r.propiedad_id !== filterPropiedad) return false
    if (filterEstadoReserva && r.estado !== filterEstadoReserva) return false
    return true
  })

  // ─── Calendar Data (must be before early return — Rules of Hooks) ──
  const calDays = useMemo(() => {
    const { year, month } = calMonth
    const firstDay = new Date(year, month, 1).getDay()
    const daysInMonth = new Date(year, month + 1, 0).getDate()
    const days: { day: number; occupancy: { propId: string; propName: string; guestName: string; color: string }[] }[] = []

    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
      const occupancy: { propId: string; propName: string; guestName: string; color: string }[] = []

      for (const prop of propiedades.filter((p) => p.estado === 'activo')) {
        const propReservas = reservas.filter(
          (r) => r.propiedad_id === prop.id && r.estado !== 'cancelada' && r.check_in <= dateStr && r.check_out > dateStr
        )
        if (propReservas.length > 0) {
          occupancy.push({
            propId: prop.id,
            propName: prop.nombre,
            guestName: propReservas[0].huesped_nombre,
            color: 'bg-red-200 text-red-800',
          })
        } else if (prop.estado === 'mantenimiento') {
          occupancy.push({
            propId: prop.id,
            propName: prop.nombre,
            guestName: 'Mantenimiento',
            color: 'bg-yellow-200 text-yellow-800',
          })
        }
      }
      days.push({ day: d, occupancy })
    }
    return { days, firstDay }
  }, [calMonth, propiedades, reservas])

  const monthNames = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']
  const dayNames = ['Dom', 'Lun', 'Mar', 'Mie', 'Jue', 'Vie', 'Sab']

  // ─── Loading State (after all hooks) ─────────────────────────
  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="animate-spin text-orange-500" size={32} />
      </div>
    )
  }

  // ═════════════════════════════════════════════════════════════
  // ─── RENDER ────────────────────────────────────────────────
  // ═════════════════════════════════════════════════════════════
  return (
    <div>
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Building2 size={28} className="text-orange-500" />
          Admin - Airbnb
        </h1>
        <p className="text-sm text-text-muted mt-1">
          Gestion de propiedades en administracion
        </p>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-xl p-5 border border-border">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-text-muted">Propiedades activas</p>
              <p className="text-2xl font-bold mt-1">{stats.total_propiedades}</p>
            </div>
            <div className="p-2 rounded-lg bg-orange-100">
              <Home size={20} className="text-orange-600" />
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl p-5 border border-border">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-text-muted">Ocupacion este mes</p>
              <p className="text-2xl font-bold mt-1">{stats.ocupacion_mes}%</p>
            </div>
            <div className="p-2 rounded-lg bg-amber-100">
              <Percent size={20} className="text-amber-600" />
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl p-5 border border-border">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-text-muted">Ingresos del mes</p>
              <p className="text-2xl font-bold mt-1">${fmt(stats.ingresos_mes)}</p>
            </div>
            <div className="p-2 rounded-lg bg-green-100">
              <DollarSign size={20} className="text-green-600" />
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl p-5 border border-border">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-text-muted">Comision 321</p>
              <p className="text-2xl font-bold mt-1">${fmt(stats.comision_mes)}</p>
            </div>
            <div className="p-2 rounded-lg bg-blue-100">
              <DollarSign size={20} className="text-blue-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 overflow-x-auto pb-1">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
              activeTab === id
                ? 'bg-orange-500 text-white'
                : 'bg-white text-text-muted hover:bg-orange-50 hover:text-orange-600 border border-border'
            }`}
          >
            <Icon size={16} />
            {label}
          </button>
        ))}
      </div>

      {/* ═══ Tab: Propiedades ═══ */}
      {activeTab === 'propiedades' && (
        <div>
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
            <h2 className="text-lg font-bold">Propiedades</h2>
            <button
              onClick={() => { setEditingItem(null); setModal('propiedad') }}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors"
            >
              <Plus size={16} /> Nueva Propiedad
            </button>
          </div>

          {propiedades.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-xl border border-border">
              <Building2 size={48} className="mx-auto text-text-muted/30 mb-3" />
              <p className="text-text-muted">No hay propiedades registradas</p>
              <button
                onClick={() => { setEditingItem(null); setModal('propiedad') }}
                className="mt-3 inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors"
              >
                <Plus size={16} /> Agregar primera propiedad
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {propiedades.map((prop) => {
                const propReservas = reservas.filter(
                  (r) => r.propiedad_id === prop.id && r.estado !== 'cancelada' && r.check_in >= new Date().toISOString().split('T')[0]
                )
                const isExpanded = expandedProp === prop.id

                return (
                  <div key={prop.id} className="bg-white rounded-xl border border-border overflow-hidden">
                    <div
                      className="p-5 cursor-pointer hover:bg-orange-50/30 transition-colors"
                      onClick={() => setExpandedProp(isExpanded ? null : prop.id)}
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <h3 className="font-bold text-lg">{prop.nombre}</h3>
                          {prop.direccion && (
                            <p className="text-xs text-text-muted mt-0.5">{prop.direccion}, {prop.ciudad}</p>
                          )}
                        </div>
                        <div className="flex gap-2">
                          <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${TIPO_ADMIN_COLORS[prop.tipo_admin]}`}>
                            {TIPO_ADMIN_LABELS[prop.tipo_admin]}
                          </span>
                          <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${ESTADO_PROP_COLORS[prop.estado]}`}>
                            {prop.estado}
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3 text-sm">
                        <div>
                          <p className="text-[10px] text-text-muted">Propietario</p>
                          <p className="font-medium">{prop.propietario_nombre}</p>
                        </div>
                        <div>
                          <p className="text-[10px] text-text-muted">Comision</p>
                          <p className="font-medium text-orange-600">{prop.comision_porcentaje}%</p>
                        </div>
                        {prop.renta_mensual && (
                          <div>
                            <p className="text-[10px] text-text-muted">Renta mensual</p>
                            <p className="font-medium">${fmt(prop.renta_mensual)}</p>
                          </div>
                        )}
                        <div>
                          <p className="text-[10px] text-text-muted">Reservas proximas</p>
                          <p className="font-medium">{propReservas.length}</p>
                        </div>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="border-t border-border p-5 bg-orange-50/20 space-y-3">
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
                          {prop.num_habitaciones && (
                            <div>
                              <p className="text-[10px] text-text-muted">Habitaciones</p>
                              <p>{prop.num_habitaciones}</p>
                            </div>
                          )}
                          {prop.num_banos && (
                            <div>
                              <p className="text-[10px] text-text-muted">Banos</p>
                              <p>{prop.num_banos}</p>
                            </div>
                          )}
                          {prop.capacidad_huespedes && (
                            <div>
                              <p className="text-[10px] text-text-muted">Capacidad</p>
                              <p>{prop.capacidad_huespedes} huespedes</p>
                            </div>
                          )}
                          {prop.propietario_telefono && (
                            <div>
                              <p className="text-[10px] text-text-muted">Tel. propietario</p>
                              <p>{prop.propietario_telefono}</p>
                            </div>
                          )}
                          {prop.propietario_email && (
                            <div>
                              <p className="text-[10px] text-text-muted">Email propietario</p>
                              <p className="truncate">{prop.propietario_email}</p>
                            </div>
                          )}
                        </div>
                        {prop.amenities && prop.amenities.length > 0 && (
                          <div>
                            <p className="text-[10px] text-text-muted mb-1">Amenities</p>
                            <div className="flex flex-wrap gap-1">
                              {prop.amenities.map((a, i) => (
                                <span key={i} className="text-[10px] px-2 py-0.5 bg-orange-100 text-orange-700 rounded-full">{a}</span>
                              ))}
                            </div>
                          </div>
                        )}
                        {prop.notas && (
                          <div>
                            <p className="text-[10px] text-text-muted mb-1">Notas</p>
                            <p className="text-sm">{prop.notas}</p>
                          </div>
                        )}
                        <div className="flex flex-wrap items-center gap-2">
                        {prop.link_airbnb && (
                          <a
                            href={prop.link_airbnb.startsWith('http') ? prop.link_airbnb : `https://${prop.link_airbnb}`}
                            target="_blank"
                            rel="noopener"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-orange-100 text-orange-700 rounded-lg hover:bg-orange-200 transition-colors"
                          >
                            <Home size={12} /> Ver en Airbnb
                          </a>
                        )}
                        {prop.ical_url && (
                          <button
                            onClick={async (e) => {
                              e.stopPropagation()
                              setSyncingProp(prop.id)
                              setSyncResult(null)
                              try {
                                const res = await syncIcal(prop.id, prop.ical_url!)
                                setSyncResult({ propId: prop.id, msg: `\u2713 ${res.imported} importadas, ${res.skipped} existentes` })
                                setLoading(true)
                                await loadData()
                              } catch (err) {
                                setSyncResult({ propId: prop.id, msg: '\u2717 Error al sincronizar' })
                              } finally {
                                setSyncingProp(null)
                              }
                            }}
                            disabled={syncingProp === prop.id}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-green-100 text-green-700 rounded-lg hover:bg-green-200 transition-colors disabled:opacity-50"
                          >
                            {syncingProp === prop.id ? <Loader2 size={12} className="animate-spin" /> : <RefreshCw size={12} />}
                            Sync iCal
                          </button>
                        )}
                        {syncResult?.propId === prop.id && (
                          <span className={`text-xs ${syncResult.msg.startsWith('\u2713') ? 'text-green-600' : 'text-red-600'}`}>
                            {syncResult.msg}
                          </span>
                        )}
                        </div>
                        <div className="flex flex-wrap gap-2 pt-2">
                          <button
                            onClick={(e) => { e.stopPropagation(); setEditingItem(prop); setModal('propiedad') }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-orange-100 text-orange-700 rounded-lg hover:bg-orange-200 transition-colors"
                          >
                            <Edit2 size={12} /> Editar
                          </button>
                          <button
                            onClick={(e) => { e.stopPropagation(); setEditingItem({ propiedad_id: prop.id }); setModal('reserva') }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition-colors"
                          >
                            <Plus size={12} /> Reserva
                          </button>
                          <button
                            onClick={(e) => { e.stopPropagation(); handleDelete('propiedad', prop.id) }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors"
                          >
                            <Trash2 size={12} /> Eliminar
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* ═══ Tab: Reservas ═══ */}
      {activeTab === 'reservas' && (
        <div>
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
            <h2 className="text-lg font-bold">Reservas</h2>
            <div className="flex items-center gap-2 flex-wrap">
              <select
                value={filterPropiedad}
                onChange={(e) => setFilterPropiedad(e.target.value)}
                className="text-xs border border-border rounded-lg px-2 py-1.5 bg-white"
              >
                <option value="">Todas las propiedades</option>
                {propiedades.map((p) => (
                  <option key={p.id} value={p.id}>{p.nombre}</option>
                ))}
              </select>
              <select
                value={filterEstadoReserva}
                onChange={(e) => setFilterEstadoReserva(e.target.value)}
                className="text-xs border border-border rounded-lg px-2 py-1.5 bg-white"
              >
                <option value="">Todos los estados</option>
                <option value="pendiente">Pendiente</option>
                <option value="confirmada">Confirmada</option>
                <option value="en_curso">En curso</option>
                <option value="completada">Completada</option>
                <option value="cancelada">Cancelada</option>
              </select>
              <button
                onClick={() => { setEditingItem(null); setModal('reserva') }}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors"
              >
                <Plus size={16} /> Nueva Reserva
              </button>
            </div>
          </div>

          {filteredReservas.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-xl border border-border">
              <Calendar size={48} className="mx-auto text-text-muted/30 mb-3" />
              <p className="text-text-muted">No hay reservas</p>
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-border overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-orange-50 border-b border-border">
                      <th className="text-left p-3 font-medium text-text-muted">Propiedad</th>
                      <th className="text-left p-3 font-medium text-text-muted">Huesped</th>
                      <th className="text-left p-3 font-medium text-text-muted">Fechas</th>
                      <th className="text-center p-3 font-medium text-text-muted">Noches</th>
                      <th className="text-right p-3 font-medium text-text-muted">Monto</th>
                      <th className="text-center p-3 font-medium text-text-muted">Plataforma</th>
                      <th className="text-center p-3 font-medium text-text-muted">Estado</th>
                      <th className="text-center p-3 font-medium text-text-muted">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredReservas.map((r) => (
                      <tr key={r.id} className="border-b border-border last:border-0 hover:bg-orange-50/30 transition-colors">
                        <td className="p-3 font-medium">{propName(r.propiedad_id)}</td>
                        <td className="p-3">
                          <p>{r.huesped_nombre}</p>
                          {r.huesped_telefono && <p className="text-[10px] text-text-muted">{r.huesped_telefono}</p>}
                        </td>
                        <td className="p-3 text-xs">
                          {fmtDate(r.check_in)} - {fmtDate(r.check_out)}
                        </td>
                        <td className="p-3 text-center">{r.noches}</td>
                        <td className="p-3 text-right font-medium">${fmt(r.monto_total)}</td>
                        <td className="p-3 text-center">
                          <span className="text-[10px] px-2 py-0.5 bg-gray-100 rounded-full">{PLATAFORMA_LABELS[r.plataforma]}</span>
                        </td>
                        <td className="p-3 text-center">
                          <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${ESTADO_RESERVA_COLORS[r.estado]}`}>
                            {r.estado}
                          </span>
                        </td>
                        <td className="p-3 text-center">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              onClick={() => { setEditingItem(r); setModal('reserva') }}
                              className="p-1.5 rounded-lg text-text-muted hover:text-orange-600 hover:bg-orange-50 transition-colors"
                              title="Editar"
                            >
                              <Edit2 size={14} />
                            </button>
                            <button
                              onClick={() => handleDelete('reserva', r.id)}
                              className="p-1.5 rounded-lg text-text-muted hover:text-red-600 hover:bg-red-50 transition-colors"
                              title="Eliminar"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ═══ Tab: Calendario ═══ */}
      {activeTab === 'calendario' && (
        <div>
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
            <h2 className="text-lg font-bold">Calendario de Ocupacion</h2>
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  setCalMonth((prev) => {
                    const d = new Date(prev.year, prev.month - 1, 1)
                    return { year: d.getFullYear(), month: d.getMonth() }
                  })
                }}
                className="p-2 rounded-lg hover:bg-orange-50 transition-colors"
              >
                <ChevronLeft size={18} />
              </button>
              <span className="text-sm font-medium min-w-[140px] text-center">
                {monthNames[calMonth.month]} {calMonth.year}
              </span>
              <button
                onClick={() => {
                  setCalMonth((prev) => {
                    const d = new Date(prev.year, prev.month + 1, 1)
                    return { year: d.getFullYear(), month: d.getMonth() }
                  })
                }}
                className="p-2 rounded-lg hover:bg-orange-50 transition-colors"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>

          {/* Legend */}
          <div className="flex items-center gap-4 mb-3 text-xs">
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 rounded bg-green-200" />
              <span>Disponible</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 rounded bg-red-200" />
              <span>Ocupado</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 rounded bg-yellow-200" />
              <span>Mantenimiento</span>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-border overflow-hidden">
            {/* Day headers */}
            <div className="grid grid-cols-7 border-b border-border">
              {dayNames.map((d) => (
                <div key={d} className="p-2 text-center text-xs font-medium text-text-muted bg-orange-50">
                  {d}
                </div>
              ))}
            </div>
            {/* Calendar grid */}
            <div className="grid grid-cols-7">
              {/* Empty cells for offset */}
              {Array.from({ length: calDays.firstDay }).map((_, i) => (
                <div key={`empty-${i}`} className="p-1 lg:p-2 border-b border-r border-border min-h-[60px] lg:min-h-[80px] bg-gray-50/50" />
              ))}
              {calDays.days.map(({ day, occupancy }) => {
                const activePropCount = propiedades.filter((p) => p.estado === 'activo').length
                const allFree = occupancy.length === 0 && activePropCount > 0
                return (
                  <div
                    key={day}
                    className={`p-1 lg:p-1.5 border-b border-r border-border min-h-[60px] lg:min-h-[80px] ${
                      allFree ? 'bg-green-50/50' : occupancy.length > 0 ? 'bg-red-50/30' : ''
                    }`}
                  >
                    <p className="text-xs font-medium text-text-muted mb-1">{day}</p>
                    <div className="space-y-0.5">
                      {occupancy.map((occ, i) => (
                        <div key={i} className={`text-[9px] px-1 py-0.5 rounded ${occ.color} truncate`} title={`${occ.propName}: ${occ.guestName}`}>
                          {occ.propName.substring(0, 8)}: {occ.guestName.substring(0, 10)}
                        </div>
                      ))}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {/* ═══ Tab: Gastos ═══ */}
      {activeTab === 'gastos' && (
        <div>
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-lg font-bold">Gastos</h2>
              <p className="text-xs text-text-muted">
                Total del mes: <span className="font-bold text-red-600">${fmt(stats.gastos_mes)}</span>
                {' | '}
                Ganancia neta: <span className="font-bold text-green-600">${fmt(stats.ganancia_neta)}</span>
              </p>
            </div>
            <button
              onClick={() => { setEditingItem(null); setModal('gasto') }}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors"
            >
              <Plus size={16} /> Nuevo Gasto
            </button>
          </div>

          {gastos.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-xl border border-border">
              <DollarSign size={48} className="mx-auto text-text-muted/30 mb-3" />
              <p className="text-text-muted">No hay gastos registrados</p>
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-border overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-orange-50 border-b border-border">
                      <th className="text-left p-3 font-medium text-text-muted">Fecha</th>
                      <th className="text-left p-3 font-medium text-text-muted">Propiedad</th>
                      <th className="text-left p-3 font-medium text-text-muted">Tipo</th>
                      <th className="text-left p-3 font-medium text-text-muted">Descripcion</th>
                      <th className="text-right p-3 font-medium text-text-muted">Monto</th>
                      <th className="text-center p-3 font-medium text-text-muted">Pagado por</th>
                      <th className="text-center p-3 font-medium text-text-muted">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {gastos.map((g) => (
                      <tr key={g.id} className="border-b border-border last:border-0 hover:bg-orange-50/30 transition-colors">
                        <td className="p-3 text-xs">{fmtDate(g.fecha)}</td>
                        <td className="p-3 font-medium">{propName(g.propiedad_id)}</td>
                        <td className="p-3">
                          <span className="text-[10px] px-2 py-0.5 bg-gray-100 rounded-full">{TIPO_GASTO_LABELS[g.tipo] || g.tipo}</span>
                        </td>
                        <td className="p-3">{g.descripcion}</td>
                        <td className="p-3 text-right font-medium text-red-600">${fmt(g.monto)}</td>
                        <td className="p-3 text-center text-xs">{g.pagado_por}</td>
                        <td className="p-3 text-center">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              onClick={() => { setEditingItem(g); setModal('gasto') }}
                              className="p-1.5 rounded-lg text-text-muted hover:text-orange-600 hover:bg-orange-50 transition-colors"
                            >
                              <Edit2 size={14} />
                            </button>
                            <button
                              onClick={() => handleDelete('gasto', g.id)}
                              className="p-1.5 rounded-lg text-text-muted hover:text-red-600 hover:bg-red-50 transition-colors"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ═══ Tab: Tareas ═══ */}
      {activeTab === 'tareas' && (
        <div>
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
            <h2 className="text-lg font-bold">Tareas</h2>
            <button
              onClick={() => { setEditingItem(null); setModal('tarea') }}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors"
            >
              <Plus size={16} /> Nueva Tarea
            </button>
          </div>

          {/* Pending tasks */}
          <h3 className="text-sm font-bold mb-3 flex items-center gap-2">
            <Clock size={16} className="text-amber-500" />
            Pendientes ({tareasPendientes.length})
          </h3>
          {tareasPendientes.length === 0 ? (
            <div className="text-center py-8 bg-white rounded-xl border border-border mb-6">
              <CheckCircle size={32} className="mx-auto text-green-400 mb-2" />
              <p className="text-sm text-text-muted">Todo al dia</p>
            </div>
          ) : (
            <div className="space-y-2 mb-6">
              {tareasPendientes.map((t) => (
                <div key={t.id} className="flex items-center gap-3 p-3 bg-white rounded-lg border border-border hover:shadow-sm transition-shadow">
                  <button
                    onClick={() => handleToggleTarea(t)}
                    className="flex-shrink-0 w-5 h-5 rounded border-2 border-orange-400 hover:bg-orange-100 transition-colors flex items-center justify-center"
                  >
                    {t.completada && <Check size={12} className="text-orange-600" />}
                  </button>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] px-2 py-0.5 bg-orange-100 text-orange-700 rounded-full">
                        {TIPO_TAREA_LABELS[t.tipo] || t.tipo}
                      </span>
                      <span className="text-xs text-text-muted">{propName(t.propiedad_id)}</span>
                    </div>
                    <p className="text-sm font-medium mt-0.5">{t.descripcion}</p>
                    <div className="flex items-center gap-3 mt-0.5">
                      <p className="text-[10px] text-text-muted">
                        {fmtDateTime(t.fecha_programada)}
                      </p>
                      {t.asignado_a && (
                        <p className="text-[10px] text-text-muted">Asignado: {t.asignado_a}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => { setEditingItem(t); setModal('tarea') }}
                      className="p-1.5 rounded-lg text-text-muted hover:text-orange-600 hover:bg-orange-50 transition-colors"
                    >
                      <Edit2 size={14} />
                    </button>
                    <button
                      onClick={() => handleDelete('tarea', t.id)}
                      className="p-1.5 rounded-lg text-text-muted hover:text-red-600 hover:bg-red-50 transition-colors"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Completed tasks (recent) */}
          {(() => {
            const completed = tareas.filter((t) => t.completada).slice(0, 10)
            if (completed.length === 0) return null
            return (
              <>
                <h3 className="text-sm font-bold mb-3 flex items-center gap-2">
                  <CheckCircle size={16} className="text-green-500" />
                  Completadas recientes
                </h3>
                <div className="space-y-2">
                  {completed.map((t) => (
                    <div key={t.id} className="flex items-center gap-3 p-3 bg-white rounded-lg border border-border opacity-60">
                      <button
                        onClick={() => handleToggleTarea(t)}
                        className="flex-shrink-0 w-5 h-5 rounded bg-green-500 flex items-center justify-center"
                      >
                        <Check size={12} className="text-white" />
                      </button>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm line-through">{t.descripcion}</p>
                        <p className="text-[10px] text-text-muted">{propName(t.propiedad_id)} - {TIPO_TAREA_LABELS[t.tipo]}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )
          })()}
        </div>
      )}

      {/* ═══ MODALS ═══ */}

      {/* Modal: Propiedad */}
      {modal === 'propiedad' && (
        <Modal title={editingItem?.id ? 'Editar Propiedad' : 'Nueva Propiedad'} onClose={() => { setModal(null); setEditingItem(null) }}>
          <PropiedadForm
            initial={editingItem}
            saving={saving}
            onSave={(data) => handleSave('propiedad', data)}
            onCancel={() => { setModal(null); setEditingItem(null) }}
          />
        </Modal>
      )}

      {/* Modal: Reserva */}
      {modal === 'reserva' && (
        <Modal title={editingItem?.id ? 'Editar Reserva' : 'Nueva Reserva'} onClose={() => { setModal(null); setEditingItem(null) }}>
          <ReservaForm
            initial={editingItem}
            propiedades={propiedades}
            saving={saving}
            onSave={(data) => handleSave('reserva', data)}
            onCancel={() => { setModal(null); setEditingItem(null) }}
          />
        </Modal>
      )}

      {/* Modal: Gasto */}
      {modal === 'gasto' && (
        <Modal title={editingItem?.id ? 'Editar Gasto' : 'Nuevo Gasto'} onClose={() => { setModal(null); setEditingItem(null) }}>
          <GastoForm
            initial={editingItem}
            propiedades={propiedades}
            saving={saving}
            onSave={(data) => handleSave('gasto', data)}
            onCancel={() => { setModal(null); setEditingItem(null) }}
          />
        </Modal>
      )}

      {/* Modal: Tarea */}
      {modal === 'tarea' && (
        <Modal title={editingItem?.id ? 'Editar Tarea' : 'Nueva Tarea'} onClose={() => { setModal(null); setEditingItem(null) }}>
          <TareaForm
            initial={editingItem}
            propiedades={propiedades}
            reservas={reservas}
            saving={saving}
            onSave={(data) => handleSave('tarea', data)}
            onCancel={() => { setModal(null); setEditingItem(null) }}
          />
        </Modal>
      )}
    </div>
  )
}

// ═════════════════════════════════════════════════════════════
// ─── Modal Wrapper ──────────────────────────────────────────
// ═════════════════════════════════════════════════════════════
function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <>
      <div className="fixed inset-0 bg-black/50 z-50" onClick={onClose} />
      <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
          <div className="flex items-center justify-between p-5 border-b border-border">
            <h3 className="font-bold text-lg">{title}</h3>
            <button onClick={onClose} className="p-1 hover:bg-surface-alt rounded-lg">
              <X size={18} />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-5">
            {children}
          </div>
        </div>
      </div>
    </>
  )
}

// ─── Shared field styles ────────────────────────────────────
const inputClass = 'w-full border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-transparent'
const labelClass = 'block text-xs font-medium text-text-muted mb-1'
const btnPrimary = 'inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors disabled:opacity-50'
const btnSecondary = 'inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-surface-alt text-text-muted rounded-lg hover:bg-gray-200 transition-colors'

// ═════════════════════════════════════════════════════════════
// ─── Form: Propiedad ────────────────────────────────────────
// ═════════════════════════════════════════════════════════════
function PropiedadForm({ initial, saving, onSave, onCancel }: {
  initial: Partial<Propiedad> | null
  saving: boolean
  onSave: (data: any) => void
  onCancel: () => void
}) {
  const [form, setForm] = useState({
    nombre: initial?.nombre || '',
    tipo_admin: (initial?.tipo_admin || 'airbnb') as string,
    direccion: initial?.direccion || '',
    ciudad: initial?.ciudad || 'Quito',
    propietario_nombre: initial?.propietario_nombre || '',
    propietario_telefono: initial?.propietario_telefono || '',
    propietario_email: initial?.propietario_email || '',
    comision_porcentaje: initial?.comision_porcentaje ?? 25,
    renta_mensual: initial?.renta_mensual ?? '',
    num_habitaciones: initial?.num_habitaciones ?? '',
    num_banos: initial?.num_banos ?? '',
    capacidad_huespedes: initial?.capacidad_huespedes ?? '',
    amenities: initial?.amenities?.join(', ') || '',
    link_airbnb: initial?.link_airbnb || '',
    link_fotos: initial?.link_fotos || '',
    ical_url: initial?.ical_url || '',
    notas: initial?.notas || '',
    estado: (initial?.estado || 'activo') as string,
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const data: any = { ...form }
    data.comision_porcentaje = parseFloat(String(data.comision_porcentaje)) || 25
    data.renta_mensual = data.renta_mensual ? parseFloat(String(data.renta_mensual)) : null
    data.num_habitaciones = data.num_habitaciones ? parseInt(String(data.num_habitaciones)) : null
    data.num_banos = data.num_banos ? parseInt(String(data.num_banos)) : null
    data.capacidad_huespedes = data.capacidad_huespedes ? parseInt(String(data.capacidad_huespedes)) : null
    data.amenities = data.amenities ? data.amenities.split(',').map((s: string) => s.trim()).filter(Boolean) : []
    data.direccion = data.direccion || null
    data.propietario_telefono = data.propietario_telefono || null
    data.propietario_email = data.propietario_email || null
    data.link_airbnb = data.link_airbnb || null
    data.link_fotos = data.link_fotos || null
    data.ical_url = data.ical_url || null
    data.notas = data.notas || null
    onSave(data)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="col-span-2">
          <label className={labelClass}>Nombre *</label>
          <input className={inputClass} required value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} placeholder="Ej: Depto Centro Historico" />
        </div>
        <div>
          <label className={labelClass}>Tipo</label>
          <select className={inputClass} value={form.tipo_admin} onChange={(e) => setForm({ ...form, tipo_admin: e.target.value })}>
            <option value="airbnb">Airbnb</option>
            <option value="arriendo_largo_plazo">Arriendo Largo Plazo</option>
            <option value="mixto">Mixto</option>
          </select>
        </div>
        <div>
          <label className={labelClass}>Estado</label>
          <select className={inputClass} value={form.estado} onChange={(e) => setForm({ ...form, estado: e.target.value })}>
            <option value="activo">Activo</option>
            <option value="inactivo">Inactivo</option>
            <option value="mantenimiento">Mantenimiento</option>
          </select>
        </div>
        <div>
          <label className={labelClass}>Direccion</label>
          <input className={inputClass} value={form.direccion} onChange={(e) => setForm({ ...form, direccion: e.target.value })} />
        </div>
        <div>
          <label className={labelClass}>Ciudad</label>
          <input className={inputClass} value={form.ciudad} onChange={(e) => setForm({ ...form, ciudad: e.target.value })} />
        </div>
        <div className="col-span-2 border-t border-border pt-3">
          <p className="text-xs font-bold text-text-muted mb-2">Propietario</p>
        </div>
        <div>
          <label className={labelClass}>Nombre propietario *</label>
          <input className={inputClass} required value={form.propietario_nombre} onChange={(e) => setForm({ ...form, propietario_nombre: e.target.value })} />
        </div>
        <div>
          <label className={labelClass}>Telefono</label>
          <input className={inputClass} value={form.propietario_telefono} onChange={(e) => setForm({ ...form, propietario_telefono: e.target.value })} />
        </div>
        <div className="col-span-2">
          <label className={labelClass}>Email</label>
          <input className={inputClass} type="email" value={form.propietario_email} onChange={(e) => setForm({ ...form, propietario_email: e.target.value })} />
        </div>
        <div className="col-span-2 border-t border-border pt-3">
          <p className="text-xs font-bold text-text-muted mb-2">Detalles</p>
        </div>
        <div>
          <label className={labelClass}>Comision (%)</label>
          <input className={inputClass} type="number" step="0.01" value={form.comision_porcentaje} onChange={(e) => setForm({ ...form, comision_porcentaje: parseFloat(e.target.value) || 0 })} />
        </div>
        <div>
          <label className={labelClass}>Renta mensual ($)</label>
          <input className={inputClass} type="number" step="0.01" value={form.renta_mensual} onChange={(e) => setForm({ ...form, renta_mensual: e.target.value as any })} />
        </div>
        <div>
          <label className={labelClass}>Habitaciones</label>
          <input className={inputClass} type="number" value={form.num_habitaciones} onChange={(e) => setForm({ ...form, num_habitaciones: e.target.value as any })} />
        </div>
        <div>
          <label className={labelClass}>Banos</label>
          <input className={inputClass} type="number" value={form.num_banos} onChange={(e) => setForm({ ...form, num_banos: e.target.value as any })} />
        </div>
        <div>
          <label className={labelClass}>Capacidad huespedes</label>
          <input className={inputClass} type="number" value={form.capacidad_huespedes} onChange={(e) => setForm({ ...form, capacidad_huespedes: e.target.value as any })} />
        </div>
        <div>
          <label className={labelClass}>Amenities (separados por coma)</label>
          <input className={inputClass} value={form.amenities} onChange={(e) => setForm({ ...form, amenities: e.target.value })} placeholder="WiFi, AC, Cocina" />
        </div>
        <div>
          <label className={labelClass}>Link Airbnb</label>
          <input className={inputClass} value={form.link_airbnb} onChange={(e) => setForm({ ...form, link_airbnb: e.target.value })} />
        </div>
        <div>
          <label className={labelClass}>Link fotos</label>
          <input className={inputClass} value={form.link_fotos} onChange={(e) => setForm({ ...form, link_fotos: e.target.value })} />
        </div>
        <div className="col-span-2">
          <label className={labelClass}>URL iCal (Airbnb)</label>
          <input className={inputClass} value={form.ical_url} onChange={(e) => setForm({ ...form, ical_url: e.target.value })} placeholder="https://www.airbnb.com/calendar/ical/XXXXX.ics?s=XXXXX" />
        </div>
        <div className="col-span-2">
          <label className={labelClass}>Notas</label>
          <textarea className={inputClass} rows={3} value={form.notas} onChange={(e) => setForm({ ...form, notas: e.target.value })} />
        </div>
      </div>
      <div className="flex justify-end gap-2 pt-3 border-t border-border">
        <button type="button" className={btnSecondary} onClick={onCancel}>Cancelar</button>
        <button type="submit" className={btnPrimary} disabled={saving}>
          {saving ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
          {initial?.id ? 'Guardar' : 'Crear'}
        </button>
      </div>
    </form>
  )
}

// ═════════════════════════════════════════════════════════════
// ─── Form: Reserva ──────────────────────────────────────────
// ═════════════════════════════════════════════════════════════
function ReservaForm({ initial, propiedades, saving, onSave, onCancel }: {
  initial: Partial<Reserva> | null
  propiedades: Propiedad[]
  saving: boolean
  onSave: (data: any) => void
  onCancel: () => void
}) {
  const [form, setForm] = useState({
    propiedad_id: initial?.propiedad_id || '',
    huesped_nombre: initial?.huesped_nombre || '',
    huesped_telefono: initial?.huesped_telefono || '',
    huesped_email: initial?.huesped_email || '',
    plataforma: (initial?.plataforma || 'airbnb') as string,
    check_in: initial?.check_in || '',
    check_out: initial?.check_out || '',
    monto_total: initial?.monto_total ?? '',
    monto_limpieza: initial?.monto_limpieza ?? 0,
    monto_comision_plataforma: initial?.monto_comision_plataforma ?? 0,
    estado: (initial?.estado || 'confirmada') as string,
    notas: initial?.notas || '',
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const data: any = { ...form }
    data.monto_total = parseFloat(String(data.monto_total)) || 0
    data.monto_limpieza = parseFloat(String(data.monto_limpieza)) || 0
    data.monto_comision_plataforma = parseFloat(String(data.monto_comision_plataforma)) || 0
    data.huesped_telefono = data.huesped_telefono || null
    data.huesped_email = data.huesped_email || null
    data.notas = data.notas || null
    onSave(data)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="col-span-2">
          <label className={labelClass}>Propiedad *</label>
          <select className={inputClass} required value={form.propiedad_id} onChange={(e) => setForm({ ...form, propiedad_id: e.target.value })}>
            <option value="">Seleccionar...</option>
            {propiedades.filter((p) => p.estado === 'activo').map((p) => (
              <option key={p.id} value={p.id}>{p.nombre}</option>
            ))}
          </select>
        </div>
        <div className="col-span-2">
          <label className={labelClass}>Nombre huesped *</label>
          <input className={inputClass} required value={form.huesped_nombre} onChange={(e) => setForm({ ...form, huesped_nombre: e.target.value })} />
        </div>
        <div>
          <label className={labelClass}>Telefono huesped</label>
          <input className={inputClass} value={form.huesped_telefono} onChange={(e) => setForm({ ...form, huesped_telefono: e.target.value })} />
        </div>
        <div>
          <label className={labelClass}>Email huesped</label>
          <input className={inputClass} type="email" value={form.huesped_email} onChange={(e) => setForm({ ...form, huesped_email: e.target.value })} />
        </div>
        <div>
          <label className={labelClass}>Plataforma</label>
          <select className={inputClass} value={form.plataforma} onChange={(e) => setForm({ ...form, plataforma: e.target.value })}>
            <option value="airbnb">Airbnb</option>
            <option value="booking">Booking</option>
            <option value="directo">Directo</option>
            <option value="otro">Otro</option>
          </select>
        </div>
        <div>
          <label className={labelClass}>Estado</label>
          <select className={inputClass} value={form.estado} onChange={(e) => setForm({ ...form, estado: e.target.value })}>
            <option value="pendiente">Pendiente</option>
            <option value="confirmada">Confirmada</option>
            <option value="en_curso">En curso</option>
            <option value="completada">Completada</option>
            <option value="cancelada">Cancelada</option>
          </select>
        </div>
        <div>
          <label className={labelClass}>Check-in *</label>
          <input className={inputClass} type="date" required value={form.check_in} onChange={(e) => setForm({ ...form, check_in: e.target.value })} />
        </div>
        <div>
          <label className={labelClass}>Check-out *</label>
          <input className={inputClass} type="date" required value={form.check_out} onChange={(e) => setForm({ ...form, check_out: e.target.value })} />
        </div>
        <div>
          <label className={labelClass}>Monto total ($) *</label>
          <input className={inputClass} type="number" step="0.01" required value={form.monto_total} onChange={(e) => setForm({ ...form, monto_total: e.target.value as any })} />
        </div>
        <div>
          <label className={labelClass}>Monto limpieza ($)</label>
          <input className={inputClass} type="number" step="0.01" value={form.monto_limpieza} onChange={(e) => setForm({ ...form, monto_limpieza: parseFloat(e.target.value) || 0 })} />
        </div>
        <div className="col-span-2">
          <label className={labelClass}>Comision plataforma ($)</label>
          <input className={inputClass} type="number" step="0.01" value={form.monto_comision_plataforma} onChange={(e) => setForm({ ...form, monto_comision_plataforma: parseFloat(e.target.value) || 0 })} />
        </div>
        <div className="col-span-2">
          <label className={labelClass}>Notas</label>
          <textarea className={inputClass} rows={2} value={form.notas} onChange={(e) => setForm({ ...form, notas: e.target.value })} />
        </div>
      </div>
      <div className="flex justify-end gap-2 pt-3 border-t border-border">
        <button type="button" className={btnSecondary} onClick={onCancel}>Cancelar</button>
        <button type="submit" className={btnPrimary} disabled={saving}>
          {saving ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
          {initial?.id ? 'Guardar' : 'Crear'}
        </button>
      </div>
    </form>
  )
}

// ═════════════════════════════════════════════════════════════
// ─── Form: Gasto ────────────────────────────────────────────
// ═════════════════════════════════════════════════════════════
function GastoForm({ initial, propiedades, saving, onSave, onCancel }: {
  initial: Partial<Gasto> | null
  propiedades: Propiedad[]
  saving: boolean
  onSave: (data: any) => void
  onCancel: () => void
}) {
  const [form, setForm] = useState({
    propiedad_id: initial?.propiedad_id || '',
    tipo: initial?.tipo || 'limpieza',
    descripcion: initial?.descripcion || '',
    monto: initial?.monto ?? '',
    fecha: initial?.fecha || new Date().toISOString().split('T')[0],
    pagado_por: (initial?.pagado_por || '321') as string,
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const data: any = { ...form }
    data.monto = parseFloat(String(data.monto)) || 0
    onSave(data)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="col-span-2">
          <label className={labelClass}>Propiedad *</label>
          <select className={inputClass} required value={form.propiedad_id} onChange={(e) => setForm({ ...form, propiedad_id: e.target.value })}>
            <option value="">Seleccionar...</option>
            {propiedades.map((p) => (
              <option key={p.id} value={p.id}>{p.nombre}</option>
            ))}
          </select>
        </div>
        <div>
          <label className={labelClass}>Tipo *</label>
          <select className={inputClass} value={form.tipo} onChange={(e) => setForm({ ...form, tipo: e.target.value })}>
            <option value="limpieza">Limpieza</option>
            <option value="mantenimiento">Mantenimiento</option>
            <option value="servicios_basicos">Servicios Basicos</option>
            <option value="suministros">Suministros</option>
            <option value="reparacion">Reparacion</option>
            <option value="otro">Otro</option>
          </select>
        </div>
        <div>
          <label className={labelClass}>Fecha *</label>
          <input className={inputClass} type="date" required value={form.fecha} onChange={(e) => setForm({ ...form, fecha: e.target.value })} />
        </div>
        <div className="col-span-2">
          <label className={labelClass}>Descripcion *</label>
          <input className={inputClass} required value={form.descripcion} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} placeholder="Ej: Limpieza post check-out" />
        </div>
        <div>
          <label className={labelClass}>Monto ($) *</label>
          <input className={inputClass} type="number" step="0.01" required value={form.monto} onChange={(e) => setForm({ ...form, monto: e.target.value as any })} />
        </div>
        <div>
          <label className={labelClass}>Pagado por</label>
          <select className={inputClass} value={form.pagado_por} onChange={(e) => setForm({ ...form, pagado_por: e.target.value })}>
            <option value="321">321</option>
            <option value="propietario">Propietario</option>
            <option value="huesped">Huesped</option>
          </select>
        </div>
      </div>
      <div className="flex justify-end gap-2 pt-3 border-t border-border">
        <button type="button" className={btnSecondary} onClick={onCancel}>Cancelar</button>
        <button type="submit" className={btnPrimary} disabled={saving}>
          {saving ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
          {initial?.id ? 'Guardar' : 'Crear'}
        </button>
      </div>
    </form>
  )
}

// ═════════════════════════════════════════════════════════════
// ─── Form: Tarea ────────────────────────────────────────────
// ═════════════════════════════════════════════════════════════
function TareaForm({ initial, propiedades, reservas, saving, onSave, onCancel }: {
  initial: Partial<Tarea> | null
  propiedades: Propiedad[]
  reservas: Reserva[]
  saving: boolean
  onSave: (data: any) => void
  onCancel: () => void
}) {
  const [form, setForm] = useState({
    propiedad_id: initial?.propiedad_id || '',
    reserva_id: initial?.reserva_id || '',
    tipo: initial?.tipo || 'limpieza',
    descripcion: initial?.descripcion || '',
    asignado_a: initial?.asignado_a || '',
    fecha_programada: initial?.fecha_programada
      ? new Date(initial.fecha_programada).toISOString().slice(0, 16)
      : '',
    notas: initial?.notas || '',
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const data: any = { ...form }
    data.reserva_id = data.reserva_id || null
    data.asignado_a = data.asignado_a || null
    data.notas = data.notas || null
    data.fecha_programada = new Date(data.fecha_programada).toISOString()
    onSave(data)
  }

  const propReservas = form.propiedad_id
    ? reservas.filter((r) => r.propiedad_id === form.propiedad_id && r.estado !== 'cancelada')
    : []

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="col-span-2">
          <label className={labelClass}>Propiedad *</label>
          <select className={inputClass} required value={form.propiedad_id} onChange={(e) => setForm({ ...form, propiedad_id: e.target.value, reserva_id: '' })}>
            <option value="">Seleccionar...</option>
            {propiedades.map((p) => (
              <option key={p.id} value={p.id}>{p.nombre}</option>
            ))}
          </select>
        </div>
        {propReservas.length > 0 && (
          <div className="col-span-2">
            <label className={labelClass}>Reserva asociada (opcional)</label>
            <select className={inputClass} value={form.reserva_id} onChange={(e) => setForm({ ...form, reserva_id: e.target.value })}>
              <option value="">Ninguna</option>
              {propReservas.map((r) => (
                <option key={r.id} value={r.id}>{r.huesped_nombre} ({r.check_in} - {r.check_out})</option>
              ))}
            </select>
          </div>
        )}
        <div>
          <label className={labelClass}>Tipo *</label>
          <select className={inputClass} value={form.tipo} onChange={(e) => setForm({ ...form, tipo: e.target.value })}>
            <option value="limpieza">Limpieza</option>
            <option value="check_in">Check-in</option>
            <option value="check_out">Check-out</option>
            <option value="mantenimiento">Mantenimiento</option>
            <option value="inspeccion">Inspeccion</option>
            <option value="otro">Otro</option>
          </select>
        </div>
        <div>
          <label className={labelClass}>Asignado a</label>
          <input className={inputClass} value={form.asignado_a} onChange={(e) => setForm({ ...form, asignado_a: e.target.value })} placeholder="Nombre" />
        </div>
        <div className="col-span-2">
          <label className={labelClass}>Descripcion *</label>
          <input className={inputClass} required value={form.descripcion} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} placeholder="Ej: Limpieza profunda post checkout" />
        </div>
        <div className="col-span-2">
          <label className={labelClass}>Fecha y hora programada *</label>
          <input className={inputClass} type="datetime-local" required value={form.fecha_programada} onChange={(e) => setForm({ ...form, fecha_programada: e.target.value })} />
        </div>
        <div className="col-span-2">
          <label className={labelClass}>Notas</label>
          <textarea className={inputClass} rows={2} value={form.notas} onChange={(e) => setForm({ ...form, notas: e.target.value })} />
        </div>
      </div>
      <div className="flex justify-end gap-2 pt-3 border-t border-border">
        <button type="button" className={btnSecondary} onClick={onCancel}>Cancelar</button>
        <button type="submit" className={btnPrimary} disabled={saving}>
          {saving ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
          {initial?.id ? 'Guardar' : 'Crear'}
        </button>
      </div>
    </form>
  )
}
