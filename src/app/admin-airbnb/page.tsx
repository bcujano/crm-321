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
  ClipboardList,
  CheckCircle,
  Clock,
  AlertTriangle,
  RefreshCw,
  Package,
  Layers,
  FileText,
  Zap,
  Settings,
  UserCheck,
  Bell,
  Star,
  Copy,
  ExternalLink,
  Link2,
  MessageCircle,
  Repeat,
} from 'lucide-react'
import {
  fetchAdminAirbnb,
  createAdminAirbnbRecord,
  updateAdminAirbnbRecord,
  deleteAdminAirbnbRecord,
  syncIcal,
  fetchAdminInventario,
  createAdminInventario,
  patchAdminInventario,
  deleteAdminInventario,
  fetchAdminUnidades,
  createAdminUnidad,
  patchAdminUnidad,
  deleteAdminUnidad,
  fetchAdminDocumentos,
  createAdminDocumento,
  patchAdminDocumento,
  deleteAdminDocumento,
  fetchAdminPagosServicios,
  createAdminPagoServicio,
  patchAdminPagoServicio,
  deleteAdminPagoServicio,
  fetchAdminMantenimiento,
  createAdminMantenimiento,
  patchAdminMantenimiento,
  deleteAdminMantenimiento,
  fetchAdminPersonal,
  createAdminPersonal,
  patchAdminPersonal,
  deleteAdminPersonal,
  fetchAdminNovedades,
  createAdminNovedad,
  patchAdminNovedad,
  deleteAdminNovedad,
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
  tipo_inmueble?: string | null
  tipo_estructura?: string | null
  agente_nombre?: string | null
  token_propietario?: string | null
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
  { id: 'inventario', label: 'Inventario', icon: Package },
  { id: 'unidades', label: 'Unidades', icon: Layers },
  { id: 'documentos', label: 'Documentos', icon: FileText },
  { id: 'servicios', label: 'Servicios', icon: Zap },
  { id: 'mantenimiento', label: 'Mantenimiento', icon: Settings },
  { id: 'personal', label: 'Personal', icon: UserCheck },
  { id: 'novedades', label: 'Novedades', icon: Bell },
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

// ─── New tab constants ──────────────────────────────────────────
const INVENTARIO_CATEGORIAS = [
  'dormitorio', 'bano', 'cocina', 'sala', 'comedor',
  'lavanderia', 'exterior', 'tecnologia', 'seguridad',
  'limpieza', 'decoracion', 'otro',
]

const INVENTARIO_ESTADO_COLORS: Record<string, string> = {
  nuevo: 'bg-green-100 text-green-700',
  bueno: 'bg-blue-100 text-blue-700',
  regular: 'bg-yellow-100 text-yellow-700',
  danado: 'bg-red-100 text-red-700',
  reemplazar: 'bg-red-100 text-red-700',
}

const DOCUMENTO_TIPOS = [
  'contrato_arriendo', 'contrato_admin', 'reglamento_interno',
  'acta_entrega', 'poliza_seguro', 'permiso_municipal',
  'escritura', 'factura', 'comprobante_pago', 'inventario', 'otro',
]

const DOCUMENTO_TIPO_LABELS: Record<string, string> = {
  contrato_arriendo: 'Contrato Arriendo',
  contrato_admin: 'Contrato Admin',
  reglamento_interno: 'Reglamento Interno',
  acta_entrega: 'Acta Entrega',
  poliza_seguro: 'Poliza Seguro',
  permiso_municipal: 'Permiso Municipal',
  escritura: 'Escritura',
  factura: 'Factura',
  comprobante_pago: 'Comprobante Pago',
  inventario: 'Inventario',
  otro: 'Otro',
}

const DOCUMENTO_ESTADO_COLORS: Record<string, string> = {
  vigente: 'bg-green-100 text-green-700',
  por_vencer: 'bg-yellow-100 text-yellow-700',
  vencido: 'bg-red-100 text-red-700',
  archivado: 'bg-gray-100 text-gray-600',
}

const SERVICIO_TIPOS = [
  'agua', 'luz', 'internet', 'tv_cable', 'gas',
  'telefono', 'seguridad', 'alicuota', 'otro',
]

const SERVICIO_LABELS: Record<string, string> = {
  agua: 'Agua',
  luz: 'Luz',
  internet: 'Internet',
  tv_cable: 'TV Cable',
  gas: 'Gas',
  telefono: 'Telefono',
  seguridad: 'Seguridad',
  alicuota: 'Alicuota',
  otro: 'Otro',
}

const SERVICIO_ESTADO_COLORS: Record<string, string> = {
  pagado: 'bg-green-100 text-green-700',
  pendiente: 'bg-yellow-100 text-yellow-700',
  vencido: 'bg-red-100 text-red-700',
}

const MANTENIMIENTO_TIPOS = ['preventivo', 'correctivo', 'emergencia']

const MANTENIMIENTO_CATEGORIAS = [
  'plomeria', 'electricidad', 'pintura', 'cerrajeria',
  'jardineria', 'fumigacion', 'aire_acondicionado',
  'electrodomesticos', 'estructura', 'otro',
]

const MANTENIMIENTO_CAT_LABELS: Record<string, string> = {
  plomeria: 'Plomeria',
  electricidad: 'Electricidad',
  pintura: 'Pintura',
  cerrajeria: 'Cerrajeria',
  jardineria: 'Jardineria',
  fumigacion: 'Fumigacion',
  aire_acondicionado: 'Aire Acondicionado',
  electrodomesticos: 'Electrodomesticos',
  estructura: 'Estructura',
  otro: 'Otro',
}

const MANTENIMIENTO_ESTADO_COLORS: Record<string, string> = {
  pendiente: 'bg-yellow-100 text-yellow-700',
  en_progreso: 'bg-blue-100 text-blue-700',
  completado: 'bg-green-100 text-green-700',
  cancelado: 'bg-gray-100 text-gray-600',
}

const PERSONAL_ROLES = [
  'conserje', 'guardia', 'limpieza', 'jardinero',
  'mantenimiento', 'administrador', 'otro',
]

const PERSONAL_ROL_LABELS: Record<string, string> = {
  conserje: 'Conserje',
  guardia: 'Guardia',
  limpieza: 'Limpieza',
  jardinero: 'Jardinero',
  mantenimiento: 'Mantenimiento',
  administrador: 'Administrador',
  otro: 'Otro',
}

const PERSONAL_TIPO_OP_LABELS: Record<string, string> = {
  airbnb: 'Airbnb',
  administracion: 'Administracion',
  ambos: 'Ambos',
}

const PERSONAL_ESTADO_COLORS: Record<string, string> = {
  activo: 'bg-green-100 text-green-700',
  inactivo: 'bg-gray-100 text-gray-600',
}

const PERSONAL_SERVICIOS_OPTIONS = [
  'limpieza_checkin', 'limpieza_checkout', 'lavanderia',
  'mantenimiento', 'recepcion_huespedes',
]

const NOVEDAD_TIPOS = [
  'novedad', 'reporte_mensual', 'alerta',
  'mantenimiento', 'financiero',
]

const NOVEDAD_TIPO_COLORS: Record<string, string> = {
  novedad: 'bg-blue-100 text-blue-700',
  reporte_mensual: 'bg-purple-100 text-purple-700',
  alerta: 'bg-red-100 text-red-700',
  mantenimiento: 'bg-yellow-100 text-yellow-700',
  financiero: 'bg-green-100 text-green-700',
}

const TIPO_INMUEBLE_LABELS: Record<string, string> = {
  departamento: 'Departamento',
  casa: 'Casa',
  suite: 'Suite',
  loft: 'Loft',
  edificio: 'Edificio',
  local_comercial: 'Local Comercial',
  otro: 'Otro',
}

const TIPO_ESTRUCTURA_LABELS: Record<string, string> = {
  independiente: 'Independiente',
  conjunto: 'Conjunto',
  edificio: 'Edificio',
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

function daysUntil(dateStr: string): number {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const target = new Date(dateStr + 'T00:00:00')
  return Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
}

function whatsappUrl(phone: string): string {
  const cleaned = phone.replace(/[^0-9+]/g, '')
  return `https://wa.me/${cleaned.startsWith('+') ? cleaned.substring(1) : cleaned}`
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

  // ─── New tab states ────────────────────────────────────────────

  // Inventario
  const [inventarioData, setInventarioData] = useState<any[]>([])
  const [inventarioSummary, setInventarioSummary] = useState<any>({ total_items: 0, valor_total: 0 })
  const [inventarioLoading, setInventarioLoading] = useState(false)
  const [inventarioLoaded, setInventarioLoaded] = useState(false)
  const [filterInventarioPropiedad, setFilterInventarioPropiedad] = useState('')
  const [filterInventarioCategoria, setFilterInventarioCategoria] = useState('')

  // Unidades
  const [unidadesData, setUnidadesData] = useState<any[]>([])
  const [unidadesSummary, setUnidadesSummary] = useState<any>({ total: 0, ocupadas: 0, disponibles: 0, ingreso_mensual: 0 })
  const [unidadesLoading, setUnidadesLoading] = useState(false)
  const [unidadesLoaded, setUnidadesLoaded] = useState(false)
  const [filterUnidadesPropiedad, setFilterUnidadesPropiedad] = useState('')
  const [filterUnidadesEstado, setFilterUnidadesEstado] = useState('')

  // Documentos
  const [documentosData, setDocumentosData] = useState<any[]>([])
  const [documentosLoading, setDocumentosLoading] = useState(false)
  const [documentosLoaded, setDocumentosLoaded] = useState(false)
  const [filterDocPropiedad, setFilterDocPropiedad] = useState('')
  const [filterDocTipo, setFilterDocTipo] = useState('')
  const [filterDocEstado, setFilterDocEstado] = useState('')

  // Servicios
  const [serviciosData, setServiciosData] = useState<any[]>([])
  const [serviciosSummary, setServiciosSummary] = useState<any>({ total_pagado: 0, total_pendiente: 0, total_vencido: 0 })
  const [serviciosLoading, setServiciosLoading] = useState(false)
  const [serviciosLoaded, setServiciosLoaded] = useState(false)
  const [filterServPropiedad, setFilterServPropiedad] = useState('')
  const [filterServServicio, setFilterServServicio] = useState('')
  const [filterServEstado, setFilterServEstado] = useState('')

  // Mantenimiento
  const [mantenimientoData, setMantenimientoData] = useState<any[]>([])
  const [mantenimientoProximos, setMantenimientoProximos] = useState<any[]>([])
  const [mantenimientoLoading, setMantenimientoLoading] = useState(false)
  const [mantenimientoLoaded, setMantenimientoLoaded] = useState(false)
  const [filterMantPropiedad, setFilterMantPropiedad] = useState('')
  const [filterMantTipo, setFilterMantTipo] = useState('')
  const [filterMantEstado, setFilterMantEstado] = useState('')

  // Personal
  const [personalData, setPersonalData] = useState<any[]>([])
  const [personalLoading, setPersonalLoading] = useState(false)
  const [personalLoaded, setPersonalLoaded] = useState(false)

  // Novedades
  const [novedadesData, setNovedadesData] = useState<any[]>([])
  const [novedadesLoading, setNovedadesLoading] = useState(false)
  const [novedadesLoaded, setNovedadesLoaded] = useState(false)
  const [filterNovPropiedad, setFilterNovPropiedad] = useState('')
  const [filterNovTipo, setFilterNovTipo] = useState('')

  // Propietario link state
  const [generatingToken, setGeneratingToken] = useState<string | null>(null)
  const [copiedLink, setCopiedLink] = useState<string | null>(null)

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

  // ─── Lazy loading for new tabs ─────────────────────────────
  const loadInventario = async () => {
    setInventarioLoading(true)
    try {
      const res = await fetchAdminInventario(
        filterInventarioPropiedad || undefined,
        filterInventarioCategoria || undefined
      )
      setInventarioData(res.inventario || [])
      setInventarioSummary(res.summary || { total_items: 0, valor_total: 0 })
      setInventarioLoaded(true)
    } catch (e) { console.error('Error loading inventario:', e) }
    finally { setInventarioLoading(false) }
  }

  const loadUnidades = async () => {
    setUnidadesLoading(true)
    try {
      const res = await fetchAdminUnidades(
        filterUnidadesPropiedad || undefined,
        filterUnidadesEstado || undefined
      )
      setUnidadesData(res.unidades || [])
      setUnidadesSummary(res.summary || { total: 0, ocupadas: 0, disponibles: 0, ingreso_mensual: 0 })
      setUnidadesLoaded(true)
    } catch (e) { console.error('Error loading unidades:', e) }
    finally { setUnidadesLoading(false) }
  }

  const loadDocumentos = async () => {
    setDocumentosLoading(true)
    try {
      const res = await fetchAdminDocumentos(
        filterDocPropiedad || undefined,
        filterDocTipo || undefined
      )
      setDocumentosData(res.documentos || [])
      setDocumentosLoaded(true)
    } catch (e) { console.error('Error loading documentos:', e) }
    finally { setDocumentosLoading(false) }
  }

  const loadServicios = async () => {
    setServiciosLoading(true)
    try {
      const res = await fetchAdminPagosServicios(
        filterServPropiedad || undefined,
        filterServServicio || undefined,
        filterServEstado || undefined
      )
      setServiciosData(res.pagos || [])
      setServiciosSummary(res.summary || { total_pagado: 0, total_pendiente: 0, total_vencido: 0 })
      setServiciosLoaded(true)
    } catch (e) { console.error('Error loading servicios:', e) }
    finally { setServiciosLoading(false) }
  }

  const loadMantenimiento = async () => {
    setMantenimientoLoading(true)
    try {
      const res = await fetchAdminMantenimiento(
        filterMantPropiedad || undefined,
        filterMantTipo || undefined,
        filterMantEstado || undefined
      )
      setMantenimientoData(res.mantenimientos || [])
      setMantenimientoProximos(res.proximos || [])
      setMantenimientoLoaded(true)
    } catch (e) { console.error('Error loading mantenimiento:', e) }
    finally { setMantenimientoLoading(false) }
  }

  const loadPersonal = async () => {
    setPersonalLoading(true)
    try {
      const res = await fetchAdminPersonal()
      setPersonalData(res.personal || [])
      setPersonalLoaded(true)
    } catch (e) { console.error('Error loading personal:', e) }
    finally { setPersonalLoading(false) }
  }

  const loadNovedades = async () => {
    setNovedadesLoading(true)
    try {
      const res = await fetchAdminNovedades(
        filterNovPropiedad || undefined,
        filterNovTipo || undefined
      )
      setNovedadesData(res.novedades || [])
      setNovedadesLoaded(true)
    } catch (e) { console.error('Error loading novedades:', e) }
    finally { setNovedadesLoading(false) }
  }

  // Load data on tab switch
  useEffect(() => {
    if (activeTab === 'inventario' && !inventarioLoaded) loadInventario()
    if (activeTab === 'unidades' && !unidadesLoaded) loadUnidades()
    if (activeTab === 'documentos' && !documentosLoaded) loadDocumentos()
    if (activeTab === 'servicios' && !serviciosLoaded) loadServicios()
    if (activeTab === 'mantenimiento' && !mantenimientoLoaded) loadMantenimiento()
    if (activeTab === 'personal' && !personalLoaded) loadPersonal()
    if (activeTab === 'novedades' && !novedadesLoaded) loadNovedades()
  }, [activeTab])

  // Reload on filter change
  useEffect(() => { if (inventarioLoaded) loadInventario() }, [filterInventarioPropiedad, filterInventarioCategoria])
  useEffect(() => { if (unidadesLoaded) loadUnidades() }, [filterUnidadesPropiedad, filterUnidadesEstado])
  useEffect(() => { if (documentosLoaded) loadDocumentos() }, [filterDocPropiedad, filterDocTipo])
  useEffect(() => { if (serviciosLoaded) loadServicios() }, [filterServPropiedad, filterServServicio, filterServEstado])
  useEffect(() => { if (mantenimientoLoaded) loadMantenimiento() }, [filterMantPropiedad, filterMantTipo, filterMantEstado])
  useEffect(() => { if (novedadesLoaded) loadNovedades() }, [filterNovPropiedad, filterNovTipo])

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

  // ─── New tab CRUD helpers ──────────────────────────────────
  const handleSaveInventario = async (formData: any) => {
    setSaving(true)
    try {
      if (editingItem?.id) {
        await patchAdminInventario(editingItem.id, formData)
      } else {
        await createAdminInventario(formData)
      }
      setModal(null)
      setEditingItem(null)
      await loadInventario()
    } catch (e) {
      console.error('Error saving inventario:', e)
      alert('Error al guardar. Intenta de nuevo.')
    } finally { setSaving(false) }
  }
  const handleDeleteInventario = async (id: string) => {
    if (!confirm('¿Eliminar este item?')) return
    try { await deleteAdminInventario(id); await loadInventario() }
    catch (e) { console.error('Error:', e) }
  }

  const handleSaveUnidad = async (formData: any) => {
    setSaving(true)
    try {
      if (editingItem?.id) {
        await patchAdminUnidad(editingItem.id, formData)
      } else {
        await createAdminUnidad(formData)
      }
      setModal(null)
      setEditingItem(null)
      await loadUnidades()
    } catch (e) {
      console.error('Error saving unidad:', e)
      alert('Error al guardar. Intenta de nuevo.')
    } finally { setSaving(false) }
  }
  const handleDeleteUnidad = async (id: string) => {
    if (!confirm('¿Eliminar esta unidad?')) return
    try { await deleteAdminUnidad(id); await loadUnidades() }
    catch (e) { console.error('Error:', e) }
  }

  const handleSaveDocumento = async (formData: any) => {
    setSaving(true)
    try {
      if (editingItem?.id) {
        await patchAdminDocumento(editingItem.id, formData)
      } else {
        await createAdminDocumento(formData)
      }
      setModal(null)
      setEditingItem(null)
      await loadDocumentos()
    } catch (e) {
      console.error('Error saving documento:', e)
      alert('Error al guardar. Intenta de nuevo.')
    } finally { setSaving(false) }
  }
  const handleDeleteDocumento = async (id: string) => {
    if (!confirm('¿Eliminar este documento?')) return
    try { await deleteAdminDocumento(id); await loadDocumentos() }
    catch (e) { console.error('Error:', e) }
  }

  const handleSaveServicio = async (formData: any) => {
    setSaving(true)
    try {
      if (editingItem?.id) {
        await patchAdminPagoServicio(editingItem.id, formData)
      } else {
        await createAdminPagoServicio(formData)
      }
      setModal(null)
      setEditingItem(null)
      await loadServicios()
    } catch (e) {
      console.error('Error saving servicio:', e)
      alert('Error al guardar. Intenta de nuevo.')
    } finally { setSaving(false) }
  }
  const handleDeleteServicio = async (id: string) => {
    if (!confirm('¿Eliminar este pago?')) return
    try { await deleteAdminPagoServicio(id); await loadServicios() }
    catch (e) { console.error('Error:', e) }
  }
  const handleDuplicarServicio = (pago: any) => {
    const dup = { ...pago }
    delete dup.id
    delete dup.created_at
    delete dup.updated_at
    dup.fecha_pago = ''
    dup.estado = 'pendiente'
    setEditingItem(dup)
    setModal('servicio')
  }

  const handleSaveMantenimiento = async (formData: any) => {
    setSaving(true)
    try {
      if (editingItem?.id) {
        await patchAdminMantenimiento(editingItem.id, formData)
      } else {
        await createAdminMantenimiento(formData)
      }
      setModal(null)
      setEditingItem(null)
      await loadMantenimiento()
    } catch (e) {
      console.error('Error saving mantenimiento:', e)
      alert('Error al guardar. Intenta de nuevo.')
    } finally { setSaving(false) }
  }
  const handleDeleteMantenimiento = async (id: string) => {
    if (!confirm('¿Eliminar este mantenimiento?')) return
    try { await deleteAdminMantenimiento(id); await loadMantenimiento() }
    catch (e) { console.error('Error:', e) }
  }

  const handleSavePersonal = async (formData: any) => {
    setSaving(true)
    try {
      if (editingItem?.id) {
        await patchAdminPersonal(editingItem.id, formData)
      } else {
        await createAdminPersonal(formData)
      }
      setModal(null)
      setEditingItem(null)
      await loadPersonal()
    } catch (e) {
      console.error('Error saving personal:', e)
      alert('Error al guardar. Intenta de nuevo.')
    } finally { setSaving(false) }
  }
  const handleDeletePersonal = async (id: string) => {
    if (!confirm('¿Eliminar esta persona?')) return
    try { await deleteAdminPersonal(id); await loadPersonal() }
    catch (e) { console.error('Error:', e) }
  }

  const handleSaveNovedad = async (formData: any) => {
    setSaving(true)
    try {
      if (editingItem?.id) {
        await patchAdminNovedad(editingItem.id, formData)
      } else {
        await createAdminNovedad(formData)
      }
      setModal(null)
      setEditingItem(null)
      await loadNovedades()
    } catch (e) {
      console.error('Error saving novedad:', e)
      alert('Error al guardar. Intenta de nuevo.')
    } finally { setSaving(false) }
  }
  const handleDeleteNovedad = async (id: string) => {
    if (!confirm('¿Eliminar esta novedad?')) return
    try { await deleteAdminNovedad(id); await loadNovedades() }
    catch (e) { console.error('Error:', e) }
  }

  // ─── Propietario link generation ───────────────────────────
  const handleGenerateToken = async (propId: string) => {
    setGeneratingToken(propId)
    try {
      const token = crypto.randomUUID().replace(/-/g, '').substring(0, 24)
      await updateAdminAirbnbRecord('propiedad', propId, { token_propietario: token })
      await loadData()
    } catch (e) {
      console.error('Error generating token:', e)
    } finally {
      setGeneratingToken(null)
    }
  }

  const getPropietarioUrl = (prop: Propiedad): string => {
    if (!prop.token_propietario) return ''
    return `${typeof window !== 'undefined' ? window.location.origin : ''}/propietario/${prop.token_propietario}`
  }

  const handleCopyLink = (prop: Propiedad) => {
    const url = getPropietarioUrl(prop)
    if (url) {
      navigator.clipboard.writeText(url)
      setCopiedLink(prop.id)
      setTimeout(() => setCopiedLink(null), 2000)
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

  // ─── Filtered Documentos (client-side estado filter) ─────────
  const filteredDocumentos = documentosData.filter((d) => {
    if (filterDocEstado && d.estado !== filterDocEstado) return false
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

      {/* Tabs — scrollable horizontally */}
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
                        <div className="flex gap-2 flex-wrap justify-end">
                          <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${TIPO_ADMIN_COLORS[prop.tipo_admin]}`}>
                            {TIPO_ADMIN_LABELS[prop.tipo_admin]}
                          </span>
                          <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${ESTADO_PROP_COLORS[prop.estado]}`}>
                            {prop.estado}
                          </span>
                          {prop.tipo_inmueble && (
                            <span className="text-[10px] px-2 py-0.5 rounded-full font-medium bg-indigo-100 text-indigo-700">
                              {TIPO_INMUEBLE_LABELS[prop.tipo_inmueble] || prop.tipo_inmueble}
                            </span>
                          )}
                          {prop.tipo_estructura && (
                            <span className="text-[10px] px-2 py-0.5 rounded-full font-medium bg-teal-100 text-teal-700">
                              {TIPO_ESTRUCTURA_LABELS[prop.tipo_estructura] || prop.tipo_estructura}
                            </span>
                          )}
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
                        {prop.agente_nombre && (
                          <div>
                            <p className="text-[10px] text-text-muted">Agente</p>
                            <p className="font-medium">{prop.agente_nombre}</p>
                          </div>
                        )}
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

                        {/* Propietario link section */}
                        <div className="border-t border-border pt-3">
                          <p className="text-[10px] text-text-muted mb-2">Link Propietario</p>
                          <div className="flex items-center gap-2 flex-wrap">
                            {prop.token_propietario ? (
                              <>
                                <span className="text-xs bg-gray-100 px-2 py-1 rounded truncate max-w-[200px]" title={getPropietarioUrl(prop)}>
                                  {getPropietarioUrl(prop)}
                                </span>
                                <button
                                  onClick={(e) => { e.stopPropagation(); handleCopyLink(prop) }}
                                  className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition-colors"
                                >
                                  <Copy size={12} />
                                  {copiedLink === prop.id ? 'Copiado!' : 'Copiar Link'}
                                </button>
                              </>
                            ) : (
                              <button
                                onClick={(e) => { e.stopPropagation(); handleGenerateToken(prop.id) }}
                                disabled={generatingToken === prop.id}
                                className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium bg-purple-100 text-purple-700 rounded-lg hover:bg-purple-200 transition-colors disabled:opacity-50"
                              >
                                {generatingToken === prop.id ? <Loader2 size={12} className="animate-spin" /> : <Link2 size={12} />}
                                Generar Link Propietario
                              </button>
                            )}
                          </div>
                        </div>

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
                        <a
                          href="/post-pro"
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-pink-100 text-pink-700 rounded-lg hover:bg-pink-200 transition-colors"
                        >
                          <ExternalLink size={12} /> Link Post Pro
                        </a>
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

      {/* ═══ Tab 6: Inventario ═══ */}
      {activeTab === 'inventario' && (
        <div>
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
            <h2 className="text-lg font-bold">Inventario</h2>
            <div className="flex items-center gap-2 flex-wrap">
              <select value={filterInventarioPropiedad} onChange={(e) => setFilterInventarioPropiedad(e.target.value)} className="text-xs border border-border rounded-lg px-2 py-1.5 bg-white">
                <option value="">Todas las propiedades</option>
                {propiedades.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
              </select>
              <select value={filterInventarioCategoria} onChange={(e) => setFilterInventarioCategoria(e.target.value)} className="text-xs border border-border rounded-lg px-2 py-1.5 bg-white">
                <option value="">Todas las categorias</option>
                {INVENTARIO_CATEGORIAS.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <button onClick={() => { setEditingItem(null); setModal('inventario') }} className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors">
                <Plus size={16} /> Agregar Item
              </button>
            </div>
          </div>

          {/* Summary cards */}
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div className="bg-white rounded-xl p-4 border border-border">
              <p className="text-sm text-text-muted">Total Items</p>
              <p className="text-2xl font-bold mt-1">{inventarioSummary.total_items || inventarioData.length}</p>
            </div>
            <div className="bg-white rounded-xl p-4 border border-border">
              <p className="text-sm text-text-muted">Valor Total</p>
              <p className="text-2xl font-bold mt-1">${fmt(inventarioSummary.valor_total || 0)}</p>
            </div>
          </div>

          {inventarioLoading ? (
            <div className="flex items-center justify-center py-16"><Loader2 className="animate-spin text-orange-500" size={24} /></div>
          ) : inventarioData.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-xl border border-border">
              <Package size={48} className="mx-auto text-text-muted/30 mb-3" />
              <p className="text-text-muted">No hay items en inventario</p>
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-border overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-orange-50 border-b border-border">
                      <th className="text-left p-3 font-medium text-text-muted">Item</th>
                      <th className="text-left p-3 font-medium text-text-muted">Categoria</th>
                      <th className="text-center p-3 font-medium text-text-muted">Cantidad</th>
                      <th className="text-center p-3 font-medium text-text-muted">Estado</th>
                      <th className="text-left p-3 font-medium text-text-muted">Ubicacion</th>
                      <th className="text-right p-3 font-medium text-text-muted">Valor</th>
                      <th className="text-left p-3 font-medium text-text-muted">Notas</th>
                      <th className="text-center p-3 font-medium text-text-muted">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {inventarioData.map((item: any) => (
                      <tr key={item.id} className="border-b border-border last:border-0 hover:bg-orange-50/30 transition-colors">
                        <td className="p-3 font-medium">{item.item || item.nombre}</td>
                        <td className="p-3"><span className="text-[10px] px-2 py-0.5 bg-gray-100 rounded-full">{item.categoria}</span></td>
                        <td className="p-3 text-center">{item.cantidad}</td>
                        <td className="p-3 text-center">
                          <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${INVENTARIO_ESTADO_COLORS[item.estado] || 'bg-gray-100'}`}>{item.estado}</span>
                        </td>
                        <td className="p-3 text-xs">{item.ubicacion || '-'}</td>
                        <td className="p-3 text-right">${fmt(item.valor || 0)}</td>
                        <td className="p-3 text-xs text-text-muted truncate max-w-[150px]">{item.notas || '-'}</td>
                        <td className="p-3 text-center">
                          <div className="flex items-center justify-center gap-1">
                            <button onClick={() => { setEditingItem(item); setModal('inventario') }} className="p-1.5 rounded-lg text-text-muted hover:text-orange-600 hover:bg-orange-50 transition-colors"><Edit2 size={14} /></button>
                            <button onClick={() => handleDeleteInventario(item.id)} className="p-1.5 rounded-lg text-text-muted hover:text-red-600 hover:bg-red-50 transition-colors"><Trash2 size={14} /></button>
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

      {/* ═══ Tab 7: Unidades ═══ */}
      {activeTab === 'unidades' && (
        <div>
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
            <h2 className="text-lg font-bold">Unidades</h2>
            <div className="flex items-center gap-2 flex-wrap">
              <select value={filterUnidadesPropiedad} onChange={(e) => setFilterUnidadesPropiedad(e.target.value)} className="text-xs border border-border rounded-lg px-2 py-1.5 bg-white">
                <option value="">Todas las propiedades</option>
                {propiedades.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
              </select>
              <select value={filterUnidadesEstado} onChange={(e) => setFilterUnidadesEstado(e.target.value)} className="text-xs border border-border rounded-lg px-2 py-1.5 bg-white">
                <option value="">Todos los estados</option>
                <option value="ocupada">Ocupada</option>
                <option value="disponible">Disponible</option>
                <option value="mantenimiento">Mantenimiento</option>
              </select>
              <button onClick={() => { setEditingItem(null); setModal('unidad') }} className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors">
                <Plus size={16} /> Nueva Unidad
              </button>
            </div>
          </div>

          {/* Summary cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
            <div className="bg-white rounded-xl p-4 border border-border">
              <p className="text-sm text-text-muted">Total Unidades</p>
              <p className="text-2xl font-bold mt-1">{unidadesSummary.total || unidadesData.length}</p>
            </div>
            <div className="bg-white rounded-xl p-4 border border-border">
              <p className="text-sm text-text-muted">Ocupadas</p>
              <p className="text-2xl font-bold mt-1 text-red-600">{unidadesSummary.ocupadas || 0}</p>
            </div>
            <div className="bg-white rounded-xl p-4 border border-border">
              <p className="text-sm text-text-muted">Disponibles</p>
              <p className="text-2xl font-bold mt-1 text-green-600">{unidadesSummary.disponibles || 0}</p>
            </div>
            <div className="bg-white rounded-xl p-4 border border-border">
              <p className="text-sm text-text-muted">Ingreso Mensual</p>
              <p className="text-2xl font-bold mt-1">${fmt(unidadesSummary.ingreso_mensual || 0)}</p>
            </div>
          </div>

          {unidadesLoading ? (
            <div className="flex items-center justify-center py-16"><Loader2 className="animate-spin text-orange-500" size={24} /></div>
          ) : unidadesData.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-xl border border-border">
              <Layers size={48} className="mx-auto text-text-muted/30 mb-3" />
              <p className="text-text-muted">No hay unidades registradas</p>
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-border overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-orange-50 border-b border-border">
                      <th className="text-left p-3 font-medium text-text-muted">Codigo</th>
                      <th className="text-left p-3 font-medium text-text-muted">Tipo</th>
                      <th className="text-center p-3 font-medium text-text-muted">m2</th>
                      <th className="text-left p-3 font-medium text-text-muted">Ocupante</th>
                      <th className="text-left p-3 font-medium text-text-muted">Contrato</th>
                      <th className="text-right p-3 font-medium text-text-muted">Renta</th>
                      <th className="text-right p-3 font-medium text-text-muted">Alicuota</th>
                      <th className="text-center p-3 font-medium text-text-muted">Estado</th>
                      <th className="text-left p-3 font-medium text-text-muted">Fin Contrato</th>
                      <th className="text-center p-3 font-medium text-text-muted">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {unidadesData.map((u: any) => {
                      const daysLeft = u.fecha_fin_contrato ? daysUntil(u.fecha_fin_contrato) : null
                      const contractAlert = daysLeft !== null ? (daysLeft < 0 ? 'red' : daysLeft <= 30 ? 'yellow' : null) : null
                      return (
                        <tr key={u.id} className="border-b border-border last:border-0 hover:bg-orange-50/30 transition-colors">
                          <td className="p-3 font-medium">{u.codigo}</td>
                          <td className="p-3"><span className="text-[10px] px-2 py-0.5 bg-indigo-100 text-indigo-700 rounded-full">{u.tipo}</span></td>
                          <td className="p-3 text-center">{u.metros || '-'}</td>
                          <td className="p-3">
                            <p className="font-medium">{u.ocupante_nombre || '-'}</p>
                            {u.ocupante_telefono && (
                              <div className="flex items-center gap-1">
                                <p className="text-[10px] text-text-muted">{u.ocupante_telefono}</p>
                                <a href={whatsappUrl(u.ocupante_telefono)} target="_blank" rel="noopener" onClick={(e) => e.stopPropagation()} className="text-green-600 hover:text-green-700">
                                  <MessageCircle size={12} />
                                </a>
                              </div>
                            )}
                          </td>
                          <td className="p-3 text-xs">{u.tipo_contrato || '-'}</td>
                          <td className="p-3 text-right font-medium">${fmt(u.renta || 0)}</td>
                          <td className="p-3 text-right">${fmt(u.alicuota || 0)}</td>
                          <td className="p-3 text-center">
                            <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${u.estado === 'ocupada' ? 'bg-red-100 text-red-700' : u.estado === 'disponible' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>{u.estado}</span>
                          </td>
                          <td className="p-3 text-xs">
                            <div className="flex items-center gap-1">
                              {u.fecha_fin_contrato ? fmtDate(u.fecha_fin_contrato) : '-'}
                              {contractAlert === 'red' && <AlertTriangle size={12} className="text-red-500" />}
                              {contractAlert === 'yellow' && <AlertTriangle size={12} className="text-yellow-500" />}
                            </div>
                          </td>
                          <td className="p-3 text-center">
                            <div className="flex items-center justify-center gap-1">
                              <button onClick={() => { setEditingItem(u); setModal('unidad') }} className="p-1.5 rounded-lg text-text-muted hover:text-orange-600 hover:bg-orange-50 transition-colors"><Edit2 size={14} /></button>
                              <button onClick={() => handleDeleteUnidad(u.id)} className="p-1.5 rounded-lg text-text-muted hover:text-red-600 hover:bg-red-50 transition-colors"><Trash2 size={14} /></button>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ═══ Tab 8: Documentos ═══ */}
      {activeTab === 'documentos' && (
        <div>
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
            <h2 className="text-lg font-bold">Documentos</h2>
            <div className="flex items-center gap-2 flex-wrap">
              <select value={filterDocPropiedad} onChange={(e) => setFilterDocPropiedad(e.target.value)} className="text-xs border border-border rounded-lg px-2 py-1.5 bg-white">
                <option value="">Todas las propiedades</option>
                {propiedades.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
              </select>
              <select value={filterDocTipo} onChange={(e) => setFilterDocTipo(e.target.value)} className="text-xs border border-border rounded-lg px-2 py-1.5 bg-white">
                <option value="">Todos los tipos</option>
                {DOCUMENTO_TIPOS.map((t) => <option key={t} value={t}>{DOCUMENTO_TIPO_LABELS[t]}</option>)}
              </select>
              <select value={filterDocEstado} onChange={(e) => setFilterDocEstado(e.target.value)} className="text-xs border border-border rounded-lg px-2 py-1.5 bg-white">
                <option value="">Todos los estados</option>
                <option value="vigente">Vigente</option>
                <option value="por_vencer">Por vencer</option>
                <option value="vencido">Vencido</option>
                <option value="archivado">Archivado</option>
              </select>
              <button onClick={() => { setEditingItem(null); setModal('documento') }} className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors">
                <Plus size={16} /> Subir Documento
              </button>
            </div>
          </div>

          {documentosLoading ? (
            <div className="flex items-center justify-center py-16"><Loader2 className="animate-spin text-orange-500" size={24} /></div>
          ) : filteredDocumentos.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-xl border border-border">
              <FileText size={48} className="mx-auto text-text-muted/30 mb-3" />
              <p className="text-text-muted">No hay documentos</p>
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-border overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-orange-50 border-b border-border">
                      <th className="text-left p-3 font-medium text-text-muted">Nombre</th>
                      <th className="text-left p-3 font-medium text-text-muted">Tipo</th>
                      <th className="text-left p-3 font-medium text-text-muted">Propiedad</th>
                      <th className="text-left p-3 font-medium text-text-muted">Fecha Doc.</th>
                      <th className="text-left p-3 font-medium text-text-muted">Vencimiento</th>
                      <th className="text-center p-3 font-medium text-text-muted">Estado</th>
                      <th className="text-center p-3 font-medium text-text-muted">Visible Prop.</th>
                      <th className="text-center p-3 font-medium text-text-muted">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredDocumentos.map((d: any) => (
                      <tr key={d.id} className="border-b border-border last:border-0 hover:bg-orange-50/30 transition-colors">
                        <td className="p-3 font-medium">
                          {d.url ? (
                            <a href={d.url} target="_blank" rel="noopener" className="text-orange-600 hover:underline flex items-center gap-1">
                              {d.nombre} <ExternalLink size={12} />
                            </a>
                          ) : d.nombre}
                        </td>
                        <td className="p-3"><span className="text-[10px] px-2 py-0.5 bg-gray-100 rounded-full">{DOCUMENTO_TIPO_LABELS[d.tipo] || d.tipo}</span></td>
                        <td className="p-3 text-xs">{propName(d.propiedad_id)}</td>
                        <td className="p-3 text-xs">{d.fecha_documento ? fmtDate(d.fecha_documento) : '-'}</td>
                        <td className="p-3 text-xs">{d.fecha_vencimiento ? fmtDate(d.fecha_vencimiento) : '-'}</td>
                        <td className="p-3 text-center">
                          <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${DOCUMENTO_ESTADO_COLORS[d.estado] || 'bg-gray-100'}`}>{d.estado}</span>
                        </td>
                        <td className="p-3 text-center">
                          <span className={`text-[10px] px-2 py-0.5 rounded-full ${d.visible_propietario ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                            {d.visible_propietario ? 'Si' : 'No'}
                          </span>
                        </td>
                        <td className="p-3 text-center">
                          <div className="flex items-center justify-center gap-1">
                            <button onClick={() => { setEditingItem(d); setModal('documento') }} className="p-1.5 rounded-lg text-text-muted hover:text-orange-600 hover:bg-orange-50 transition-colors"><Edit2 size={14} /></button>
                            <button onClick={() => handleDeleteDocumento(d.id)} className="p-1.5 rounded-lg text-text-muted hover:text-red-600 hover:bg-red-50 transition-colors"><Trash2 size={14} /></button>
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

      {/* ═══ Tab 9: Servicios ═══ */}
      {activeTab === 'servicios' && (
        <div>
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
            <h2 className="text-lg font-bold">Pagos de Servicios</h2>
            <div className="flex items-center gap-2 flex-wrap">
              <select value={filterServPropiedad} onChange={(e) => setFilterServPropiedad(e.target.value)} className="text-xs border border-border rounded-lg px-2 py-1.5 bg-white">
                <option value="">Todas las propiedades</option>
                {propiedades.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
              </select>
              <select value={filterServServicio} onChange={(e) => setFilterServServicio(e.target.value)} className="text-xs border border-border rounded-lg px-2 py-1.5 bg-white">
                <option value="">Todos los servicios</option>
                {SERVICIO_TIPOS.map((s) => <option key={s} value={s}>{SERVICIO_LABELS[s]}</option>)}
              </select>
              <select value={filterServEstado} onChange={(e) => setFilterServEstado(e.target.value)} className="text-xs border border-border rounded-lg px-2 py-1.5 bg-white">
                <option value="">Todos los estados</option>
                <option value="pagado">Pagado</option>
                <option value="pendiente">Pendiente</option>
                <option value="vencido">Vencido</option>
              </select>
              <button onClick={() => { setEditingItem(null); setModal('servicio') }} className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors">
                <Plus size={16} /> Nuevo Pago
              </button>
            </div>
          </div>

          {/* Summary cards */}
          <div className="grid grid-cols-3 gap-4 mb-4">
            <div className="bg-white rounded-xl p-4 border border-border">
              <p className="text-sm text-text-muted">Total Pagado</p>
              <p className="text-2xl font-bold mt-1 text-green-600">${fmt(serviciosSummary.total_pagado || 0)}</p>
            </div>
            <div className="bg-white rounded-xl p-4 border border-border">
              <p className="text-sm text-text-muted">Total Pendiente</p>
              <p className="text-2xl font-bold mt-1 text-yellow-600">${fmt(serviciosSummary.total_pendiente || 0)}</p>
            </div>
            <div className="bg-white rounded-xl p-4 border border-border">
              <p className="text-sm text-text-muted">Total Vencido</p>
              <p className="text-2xl font-bold mt-1 text-red-600">${fmt(serviciosSummary.total_vencido || 0)}</p>
            </div>
          </div>

          {serviciosLoading ? (
            <div className="flex items-center justify-center py-16"><Loader2 className="animate-spin text-orange-500" size={24} /></div>
          ) : serviciosData.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-xl border border-border">
              <Zap size={48} className="mx-auto text-text-muted/30 mb-3" />
              <p className="text-text-muted">No hay pagos de servicios registrados</p>
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-border overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-orange-50 border-b border-border">
                      <th className="text-left p-3 font-medium text-text-muted">Servicio</th>
                      <th className="text-left p-3 font-medium text-text-muted">Propiedad</th>
                      <th className="text-left p-3 font-medium text-text-muted">Periodo</th>
                      <th className="text-right p-3 font-medium text-text-muted">Monto</th>
                      <th className="text-left p-3 font-medium text-text-muted">Vencimiento</th>
                      <th className="text-left p-3 font-medium text-text-muted">Metodo</th>
                      <th className="text-center p-3 font-medium text-text-muted">Estado</th>
                      <th className="text-center p-3 font-medium text-text-muted">Pagado por</th>
                      <th className="text-center p-3 font-medium text-text-muted">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {serviciosData.map((p: any) => (
                      <tr key={p.id} className="border-b border-border last:border-0 hover:bg-orange-50/30 transition-colors">
                        <td className="p-3 font-medium">{SERVICIO_LABELS[p.servicio] || p.servicio}</td>
                        <td className="p-3 text-xs">{propName(p.propiedad_id)}</td>
                        <td className="p-3 text-xs">{p.periodo || '-'}</td>
                        <td className="p-3 text-right font-medium">${fmt(p.monto || 0)}</td>
                        <td className="p-3 text-xs">{p.fecha_vencimiento ? fmtDate(p.fecha_vencimiento) : '-'}</td>
                        <td className="p-3 text-xs">{p.metodo_pago || '-'}</td>
                        <td className="p-3 text-center">
                          <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${SERVICIO_ESTADO_COLORS[p.estado] || 'bg-gray-100'}`}>{p.estado}</span>
                        </td>
                        <td className="p-3 text-center">
                          <span className={`text-[10px] px-2 py-0.5 rounded-full ${p.pagado_por === '321' ? 'bg-blue-100 text-blue-700' : p.pagado_por === 'propietario' ? 'bg-purple-100 text-purple-700' : 'bg-gray-100'}`}>
                            {p.pagado_por || '-'}
                          </span>
                        </td>
                        <td className="p-3 text-center">
                          <div className="flex items-center justify-center gap-1">
                            <button onClick={() => handleDuplicarServicio(p)} className="p-1.5 rounded-lg text-text-muted hover:text-blue-600 hover:bg-blue-50 transition-colors" title="Duplicar">
                              <Copy size={14} />
                            </button>
                            <button onClick={() => { setEditingItem(p); setModal('servicio') }} className="p-1.5 rounded-lg text-text-muted hover:text-orange-600 hover:bg-orange-50 transition-colors"><Edit2 size={14} /></button>
                            <button onClick={() => handleDeleteServicio(p.id)} className="p-1.5 rounded-lg text-text-muted hover:text-red-600 hover:bg-red-50 transition-colors"><Trash2 size={14} /></button>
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

      {/* ═══ Tab 10: Mantenimiento ═══ */}
      {activeTab === 'mantenimiento' && (
        <div>
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
            <h2 className="text-lg font-bold">Mantenimiento</h2>
            <div className="flex items-center gap-2 flex-wrap">
              <select value={filterMantPropiedad} onChange={(e) => setFilterMantPropiedad(e.target.value)} className="text-xs border border-border rounded-lg px-2 py-1.5 bg-white">
                <option value="">Todas las propiedades</option>
                {propiedades.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
              </select>
              <select value={filterMantTipo} onChange={(e) => setFilterMantTipo(e.target.value)} className="text-xs border border-border rounded-lg px-2 py-1.5 bg-white">
                <option value="">Todos los tipos</option>
                {MANTENIMIENTO_TIPOS.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
              <select value={filterMantEstado} onChange={(e) => setFilterMantEstado(e.target.value)} className="text-xs border border-border rounded-lg px-2 py-1.5 bg-white">
                <option value="">Todos los estados</option>
                <option value="pendiente">Pendiente</option>
                <option value="en_progreso">En progreso</option>
                <option value="completado">Completado</option>
                <option value="cancelado">Cancelado</option>
              </select>
              <button onClick={() => { setEditingItem(null); setModal('mantenimiento') }} className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors">
                <Plus size={16} /> Nuevo Mantenimiento
              </button>
            </div>
          </div>

          {/* Alert banner */}
          {mantenimientoProximos.length > 0 && (
            <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded-xl flex items-center gap-2 text-sm">
              <AlertTriangle size={16} className="text-yellow-600 flex-shrink-0" />
              <span className="text-yellow-800 font-medium">{mantenimientoProximos.length} mantenimiento{mantenimientoProximos.length > 1 ? 's' : ''} proximo{mantenimientoProximos.length > 1 ? 's' : ''} en 30 dias</span>
            </div>
          )}

          {mantenimientoLoading ? (
            <div className="flex items-center justify-center py-16"><Loader2 className="animate-spin text-orange-500" size={24} /></div>
          ) : mantenimientoData.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-xl border border-border">
              <Settings size={48} className="mx-auto text-text-muted/30 mb-3" />
              <p className="text-text-muted">No hay mantenimientos registrados</p>
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-border overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-orange-50 border-b border-border">
                      <th className="text-left p-3 font-medium text-text-muted">Descripcion</th>
                      <th className="text-left p-3 font-medium text-text-muted">Categoria</th>
                      <th className="text-left p-3 font-medium text-text-muted">Propiedad</th>
                      <th className="text-center p-3 font-medium text-text-muted">Tipo</th>
                      <th className="text-left p-3 font-medium text-text-muted">Asignado a</th>
                      <th className="text-left p-3 font-medium text-text-muted">Fecha Prog.</th>
                      <th className="text-right p-3 font-medium text-text-muted">Costo</th>
                      <th className="text-center p-3 font-medium text-text-muted">Estado</th>
                      <th className="text-center p-3 font-medium text-text-muted">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {mantenimientoData.map((m: any) => (
                      <tr key={m.id} className="border-b border-border last:border-0 hover:bg-orange-50/30 transition-colors">
                        <td className="p-3 font-medium">
                          <div className="flex items-center gap-1">
                            {m.descripcion}
                            {m.recurrente && <span title="Recurrente"><Repeat size={12} className="text-blue-500" /></span>}
                          </div>
                        </td>
                        <td className="p-3"><span className="text-[10px] px-2 py-0.5 bg-gray-100 rounded-full">{MANTENIMIENTO_CAT_LABELS[m.categoria] || m.categoria || '-'}</span></td>
                        <td className="p-3 text-xs">{propName(m.propiedad_id)}</td>
                        <td className="p-3 text-center">
                          <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${m.tipo === 'emergencia' ? 'bg-red-100 text-red-700' : m.tipo === 'correctivo' ? 'bg-yellow-100 text-yellow-700' : 'bg-blue-100 text-blue-700'}`}>{m.tipo}</span>
                        </td>
                        <td className="p-3 text-xs">{m.asignado_a || '-'}</td>
                        <td className="p-3 text-xs">{m.fecha_programada ? fmtDate(m.fecha_programada) : '-'}</td>
                        <td className="p-3 text-right font-medium">${fmt(m.costo || 0)}</td>
                        <td className="p-3 text-center">
                          <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${MANTENIMIENTO_ESTADO_COLORS[m.estado] || 'bg-gray-100'}`}>{m.estado}</span>
                          {m.estado === 'completado' && m.fecha_completada && (
                            <p className="text-[9px] text-text-muted mt-0.5">{fmtDate(m.fecha_completada)}</p>
                          )}
                        </td>
                        <td className="p-3 text-center">
                          <div className="flex items-center justify-center gap-1">
                            <button onClick={() => { setEditingItem(m); setModal('mantenimiento') }} className="p-1.5 rounded-lg text-text-muted hover:text-orange-600 hover:bg-orange-50 transition-colors"><Edit2 size={14} /></button>
                            <button onClick={() => handleDeleteMantenimiento(m.id)} className="p-1.5 rounded-lg text-text-muted hover:text-red-600 hover:bg-red-50 transition-colors"><Trash2 size={14} /></button>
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

      {/* ═══ Tab 11: Personal ═══ */}
      {activeTab === 'personal' && (
        <div>
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
            <h2 className="text-lg font-bold">Personal</h2>
            <button onClick={() => { setEditingItem(null); setModal('personal') }} className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors">
              <Plus size={16} /> Agregar Personal
            </button>
          </div>

          {personalLoading ? (
            <div className="flex items-center justify-center py-16"><Loader2 className="animate-spin text-orange-500" size={24} /></div>
          ) : personalData.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-xl border border-border">
              <UserCheck size={48} className="mx-auto text-text-muted/30 mb-3" />
              <p className="text-text-muted">No hay personal registrado</p>
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-border overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-orange-50 border-b border-border">
                      <th className="text-left p-3 font-medium text-text-muted">Nombre</th>
                      <th className="text-center p-3 font-medium text-text-muted">Rol</th>
                      <th className="text-left p-3 font-medium text-text-muted">Telefono</th>
                      <th className="text-center p-3 font-medium text-text-muted">Tipo Op.</th>
                      <th className="text-left p-3 font-medium text-text-muted">Horario</th>
                      <th className="text-right p-3 font-medium text-text-muted">Sueldo</th>
                      <th className="text-center p-3 font-medium text-text-muted">Estado</th>
                      <th className="text-center p-3 font-medium text-text-muted">Calificacion</th>
                      <th className="text-left p-3 font-medium text-text-muted">Propiedades</th>
                      <th className="text-center p-3 font-medium text-text-muted">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {personalData.map((p: any) => (
                      <tr key={p.id} className="border-b border-border last:border-0 hover:bg-orange-50/30 transition-colors">
                        <td className="p-3 font-medium">{p.nombre}</td>
                        <td className="p-3 text-center"><span className="text-[10px] px-2 py-0.5 bg-indigo-100 text-indigo-700 rounded-full">{PERSONAL_ROL_LABELS[p.rol] || p.rol}</span></td>
                        <td className="p-3">
                          {p.telefono ? (
                            <div className="flex items-center gap-1">
                              <span className="text-xs">{p.telefono}</span>
                              <a href={whatsappUrl(p.telefono)} target="_blank" rel="noopener" className="text-green-600 hover:text-green-700">
                                <MessageCircle size={12} />
                              </a>
                            </div>
                          ) : '-'}
                        </td>
                        <td className="p-3 text-center"><span className="text-[10px] px-2 py-0.5 bg-gray-100 rounded-full">{PERSONAL_TIPO_OP_LABELS[p.tipo_operacion] || p.tipo_operacion || '-'}</span></td>
                        <td className="p-3 text-xs">{p.horario || '-'}</td>
                        <td className="p-3 text-right font-medium">${fmt(p.sueldo_mensual || p.sueldo || 0)}</td>
                        <td className="p-3 text-center">
                          <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${PERSONAL_ESTADO_COLORS[p.estado] || 'bg-gray-100'}`}>{p.estado || 'activo'}</span>
                        </td>
                        <td className="p-3 text-center">
                          <div className="flex items-center justify-center gap-0.5">
                            {Array.from({ length: 5 }).map((_, i) => (
                              <Star key={i} size={12} className={i < (p.calificacion || 0) ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'} />
                            ))}
                          </div>
                        </td>
                        <td className="p-3 text-xs">
                          {p.propiedades_asignadas && Array.isArray(p.propiedades_asignadas) ? (
                            <div className="flex flex-wrap gap-1">
                              {p.propiedades_asignadas.map((pid: string) => (
                                <span key={pid} className="text-[9px] px-1.5 py-0.5 bg-orange-100 text-orange-700 rounded">{propName(pid)}</span>
                              ))}
                            </div>
                          ) : '-'}
                        </td>
                        <td className="p-3 text-center">
                          <div className="flex items-center justify-center gap-1">
                            <button onClick={() => { setEditingItem(p); setModal('personal') }} className="p-1.5 rounded-lg text-text-muted hover:text-orange-600 hover:bg-orange-50 transition-colors"><Edit2 size={14} /></button>
                            <button onClick={() => handleDeletePersonal(p.id)} className="p-1.5 rounded-lg text-text-muted hover:text-red-600 hover:bg-red-50 transition-colors"><Trash2 size={14} /></button>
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

      {/* ═══ Tab 12: Novedades ═══ */}
      {activeTab === 'novedades' && (
        <div>
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
            <h2 className="text-lg font-bold">Novedades</h2>
            <div className="flex items-center gap-2 flex-wrap">
              <select value={filterNovPropiedad} onChange={(e) => setFilterNovPropiedad(e.target.value)} className="text-xs border border-border rounded-lg px-2 py-1.5 bg-white">
                <option value="">Todas las propiedades</option>
                {propiedades.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
              </select>
              <select value={filterNovTipo} onChange={(e) => setFilterNovTipo(e.target.value)} className="text-xs border border-border rounded-lg px-2 py-1.5 bg-white">
                <option value="">Todos los tipos</option>
                {NOVEDAD_TIPOS.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
              <button onClick={() => { setEditingItem(null); setModal('novedad') }} className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors">
                <Plus size={16} /> Nueva Novedad
              </button>
            </div>
          </div>

          {novedadesLoading ? (
            <div className="flex items-center justify-center py-16"><Loader2 className="animate-spin text-orange-500" size={24} /></div>
          ) : novedadesData.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-xl border border-border">
              <Bell size={48} className="mx-auto text-text-muted/30 mb-3" />
              <p className="text-text-muted">No hay novedades</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {novedadesData.map((n: any) => (
                <div key={n.id} className="bg-white rounded-xl border border-border p-5">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-sm truncate">{n.titulo}</h3>
                      <div className="flex items-center gap-2 mt-1">
                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${NOVEDAD_TIPO_COLORS[n.tipo] || 'bg-gray-100'}`}>{n.tipo}</span>
                        <span className="text-[10px] text-text-muted">{propName(n.propiedad_id)}</span>
                        {n.created_at && <span className="text-[10px] text-text-muted">{fmtDateTime(n.created_at)}</span>}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 ml-2">
                      <button onClick={() => { setEditingItem(n); setModal('novedad') }} className="p-1.5 rounded-lg text-text-muted hover:text-orange-600 hover:bg-orange-50 transition-colors"><Edit2 size={14} /></button>
                      <button onClick={() => handleDeleteNovedad(n.id)} className="p-1.5 rounded-lg text-text-muted hover:text-red-600 hover:bg-red-50 transition-colors"><Trash2 size={14} /></button>
                    </div>
                  </div>
                  <p className="text-sm text-text-muted line-clamp-3">{n.contenido}</p>
                  <div className="mt-3 flex items-center gap-2">
                    <span className={`text-[10px] px-2 py-0.5 rounded-full ${n.visible_propietario ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                      {n.visible_propietario ? 'Visible para propietario' : 'Solo admin'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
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

      {/* Modal: Inventario */}
      {modal === 'inventario' && (
        <Modal title={editingItem?.id ? 'Editar Item' : 'Agregar Item'} onClose={() => { setModal(null); setEditingItem(null) }}>
          <InventarioForm
            initial={editingItem}
            propiedades={propiedades}
            saving={saving}
            onSave={handleSaveInventario}
            onCancel={() => { setModal(null); setEditingItem(null) }}
          />
        </Modal>
      )}

      {/* Modal: Unidad */}
      {modal === 'unidad' && (
        <Modal title={editingItem?.id ? 'Editar Unidad' : 'Nueva Unidad'} onClose={() => { setModal(null); setEditingItem(null) }} wide>
          <UnidadForm
            initial={editingItem}
            propiedades={propiedades}
            saving={saving}
            onSave={handleSaveUnidad}
            onCancel={() => { setModal(null); setEditingItem(null) }}
          />
        </Modal>
      )}

      {/* Modal: Documento */}
      {modal === 'documento' && (
        <Modal title={editingItem?.id ? 'Editar Documento' : 'Subir Documento'} onClose={() => { setModal(null); setEditingItem(null) }}>
          <DocumentoForm
            initial={editingItem}
            propiedades={propiedades}
            saving={saving}
            onSave={handleSaveDocumento}
            onCancel={() => { setModal(null); setEditingItem(null) }}
          />
        </Modal>
      )}

      {/* Modal: Servicio */}
      {modal === 'servicio' && (
        <Modal title={editingItem?.id ? 'Editar Pago' : 'Nuevo Pago'} onClose={() => { setModal(null); setEditingItem(null) }}>
          <ServicioForm
            initial={editingItem}
            propiedades={propiedades}
            saving={saving}
            onSave={handleSaveServicio}
            onCancel={() => { setModal(null); setEditingItem(null) }}
          />
        </Modal>
      )}

      {/* Modal: Mantenimiento */}
      {modal === 'mantenimiento' && (
        <Modal title={editingItem?.id ? 'Editar Mantenimiento' : 'Nuevo Mantenimiento'} onClose={() => { setModal(null); setEditingItem(null) }} wide>
          <MantenimientoForm
            initial={editingItem}
            propiedades={propiedades}
            saving={saving}
            onSave={handleSaveMantenimiento}
            onCancel={() => { setModal(null); setEditingItem(null) }}
          />
        </Modal>
      )}

      {/* Modal: Personal */}
      {modal === 'personal' && (
        <Modal title={editingItem?.id ? 'Editar Personal' : 'Agregar Personal'} onClose={() => { setModal(null); setEditingItem(null) }} wide>
          <PersonalForm
            initial={editingItem}
            propiedades={propiedades}
            saving={saving}
            onSave={handleSavePersonal}
            onCancel={() => { setModal(null); setEditingItem(null) }}
          />
        </Modal>
      )}

      {/* Modal: Novedad */}
      {modal === 'novedad' && (
        <Modal title={editingItem?.id ? 'Editar Novedad' : 'Nueva Novedad'} onClose={() => { setModal(null); setEditingItem(null) }}>
          <NovedadForm
            initial={editingItem}
            propiedades={propiedades}
            saving={saving}
            onSave={handleSaveNovedad}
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
function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: React.ReactNode; wide?: boolean }) {
  return (
    <>
      <div className="fixed inset-0 bg-black/50 z-50" onClick={onClose} />
      <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
        <div className={`bg-white rounded-xl shadow-xl w-full ${wide ? 'max-w-2xl' : 'max-w-lg'} max-h-[90vh] flex flex-col`} onClick={(e) => e.stopPropagation()}>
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

// ═════════════════════════════════════════════════════════════
// ─── Form: Inventario ───────────────────────────────────────
// ═════════════════════════════════════════════════════════════
function InventarioForm({ initial, propiedades, saving, onSave, onCancel }: {
  initial: any
  propiedades: Propiedad[]
  saving: boolean
  onSave: (data: any) => void
  onCancel: () => void
}) {
  const [form, setForm] = useState({
    propiedad_id: initial?.propiedad_id || '',
    item: initial?.item || initial?.nombre || '',
    categoria: initial?.categoria || 'dormitorio',
    cantidad: initial?.cantidad ?? 1,
    estado: initial?.estado || 'bueno',
    ubicacion: initial?.ubicacion || '',
    valor: initial?.valor ?? '',
    notas: initial?.notas || '',
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const data: any = { ...form }
    data.cantidad = parseInt(String(data.cantidad)) || 1
    data.valor = data.valor ? parseFloat(String(data.valor)) : 0
    data.ubicacion = data.ubicacion || null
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
            {propiedades.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
          </select>
        </div>
        <div className="col-span-2">
          <label className={labelClass}>Nombre del item *</label>
          <input className={inputClass} required value={form.item} onChange={(e) => setForm({ ...form, item: e.target.value })} placeholder="Ej: Toallas blancas" />
        </div>
        <div>
          <label className={labelClass}>Categoria *</label>
          <select className={inputClass} value={form.categoria} onChange={(e) => setForm({ ...form, categoria: e.target.value })}>
            {INVENTARIO_CATEGORIAS.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label className={labelClass}>Cantidad</label>
          <input className={inputClass} type="number" min="1" value={form.cantidad} onChange={(e) => setForm({ ...form, cantidad: parseInt(e.target.value) || 1 })} />
        </div>
        <div>
          <label className={labelClass}>Estado</label>
          <select className={inputClass} value={form.estado} onChange={(e) => setForm({ ...form, estado: e.target.value })}>
            <option value="nuevo">Nuevo</option>
            <option value="bueno">Bueno</option>
            <option value="regular">Regular</option>
            <option value="danado">Danado</option>
            <option value="reemplazar">Reemplazar</option>
          </select>
        </div>
        <div>
          <label className={labelClass}>Valor ($)</label>
          <input className={inputClass} type="number" step="0.01" value={form.valor} onChange={(e) => setForm({ ...form, valor: e.target.value as any })} />
        </div>
        <div className="col-span-2">
          <label className={labelClass}>Ubicacion</label>
          <input className={inputClass} value={form.ubicacion} onChange={(e) => setForm({ ...form, ubicacion: e.target.value })} placeholder="Ej: Habitacion principal" />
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
// ─── Form: Unidad ───────────────────────────────────────────
// ═════════════════════════════════════════════════════════════
function UnidadForm({ initial, propiedades, saving, onSave, onCancel }: {
  initial: any
  propiedades: Propiedad[]
  saving: boolean
  onSave: (data: any) => void
  onCancel: () => void
}) {
  const [form, setForm] = useState({
    propiedad_id: initial?.propiedad_id || '',
    codigo: initial?.codigo || '',
    tipo: initial?.tipo || 'departamento',
    metros: initial?.metros ?? '',
    ocupante_nombre: initial?.ocupante_nombre || '',
    ocupante_telefono: initial?.ocupante_telefono || '',
    tipo_contrato: initial?.tipo_contrato || 'arriendo',
    renta: initial?.renta ?? '',
    alicuota: initial?.alicuota ?? '',
    estado: initial?.estado || 'disponible',
    fecha_fin_contrato: initial?.fecha_fin_contrato || '',
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const data: any = { ...form }
    data.metros = data.metros ? parseFloat(String(data.metros)) : null
    data.renta = data.renta ? parseFloat(String(data.renta)) : 0
    data.alicuota = data.alicuota ? parseFloat(String(data.alicuota)) : 0
    data.ocupante_nombre = data.ocupante_nombre || null
    data.ocupante_telefono = data.ocupante_telefono || null
    data.fecha_fin_contrato = data.fecha_fin_contrato || null
    onSave(data)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="col-span-2">
          <label className={labelClass}>Propiedad *</label>
          <select className={inputClass} required value={form.propiedad_id} onChange={(e) => setForm({ ...form, propiedad_id: e.target.value })}>
            <option value="">Seleccionar...</option>
            {propiedades.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
          </select>
        </div>
        <div>
          <label className={labelClass}>Codigo *</label>
          <input className={inputClass} required value={form.codigo} onChange={(e) => setForm({ ...form, codigo: e.target.value })} placeholder="Ej: D-101" />
        </div>
        <div>
          <label className={labelClass}>Tipo</label>
          <select className={inputClass} value={form.tipo} onChange={(e) => setForm({ ...form, tipo: e.target.value })}>
            <option value="departamento">Departamento</option>
            <option value="oficina">Oficina</option>
            <option value="local">Local</option>
            <option value="bodega">Bodega</option>
            <option value="parqueadero">Parqueadero</option>
            <option value="suite">Suite</option>
            <option value="otro">Otro</option>
          </select>
        </div>
        <div>
          <label className={labelClass}>Metros cuadrados</label>
          <input className={inputClass} type="number" step="0.01" value={form.metros} onChange={(e) => setForm({ ...form, metros: e.target.value as any })} />
        </div>
        <div>
          <label className={labelClass}>Estado</label>
          <select className={inputClass} value={form.estado} onChange={(e) => setForm({ ...form, estado: e.target.value })}>
            <option value="disponible">Disponible</option>
            <option value="ocupada">Ocupada</option>
            <option value="mantenimiento">Mantenimiento</option>
          </select>
        </div>
        <div className="col-span-2 border-t border-border pt-3">
          <p className="text-xs font-bold text-text-muted mb-2">Ocupante</p>
        </div>
        <div>
          <label className={labelClass}>Nombre ocupante</label>
          <input className={inputClass} value={form.ocupante_nombre} onChange={(e) => setForm({ ...form, ocupante_nombre: e.target.value })} />
        </div>
        <div>
          <label className={labelClass}>Telefono ocupante</label>
          <input className={inputClass} value={form.ocupante_telefono} onChange={(e) => setForm({ ...form, ocupante_telefono: e.target.value })} />
        </div>
        <div>
          <label className={labelClass}>Tipo contrato</label>
          <select className={inputClass} value={form.tipo_contrato} onChange={(e) => setForm({ ...form, tipo_contrato: e.target.value })}>
            <option value="arriendo">Arriendo</option>
            <option value="anticresis">Anticresis</option>
            <option value="comodato">Comodato</option>
            <option value="propietario">Propietario</option>
            <option value="otro">Otro</option>
          </select>
        </div>
        <div>
          <label className={labelClass}>Fecha fin contrato</label>
          <input className={inputClass} type="date" value={form.fecha_fin_contrato} onChange={(e) => setForm({ ...form, fecha_fin_contrato: e.target.value })} />
        </div>
        <div>
          <label className={labelClass}>Renta ($)</label>
          <input className={inputClass} type="number" step="0.01" value={form.renta} onChange={(e) => setForm({ ...form, renta: e.target.value as any })} />
        </div>
        <div>
          <label className={labelClass}>Alicuota ($)</label>
          <input className={inputClass} type="number" step="0.01" value={form.alicuota} onChange={(e) => setForm({ ...form, alicuota: e.target.value as any })} />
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
// ─── Form: Documento ────────────────────────────────────────
// ═════════════════════════════════════════════════════════════
function DocumentoForm({ initial, propiedades, saving, onSave, onCancel }: {
  initial: any
  propiedades: Propiedad[]
  saving: boolean
  onSave: (data: any) => void
  onCancel: () => void
}) {
  const [form, setForm] = useState({
    propiedad_id: initial?.propiedad_id || '',
    nombre: initial?.nombre || '',
    tipo: initial?.tipo || 'contrato_arriendo',
    url: initial?.url || '',
    fecha_documento: initial?.fecha_documento || '',
    fecha_vencimiento: initial?.fecha_vencimiento || '',
    estado: initial?.estado || 'vigente',
    visible_propietario: initial?.visible_propietario ?? false,
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const data: any = { ...form }
    data.url = data.url || null
    data.fecha_documento = data.fecha_documento || null
    data.fecha_vencimiento = data.fecha_vencimiento || null
    onSave(data)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="col-span-2">
          <label className={labelClass}>Propiedad *</label>
          <select className={inputClass} required value={form.propiedad_id} onChange={(e) => setForm({ ...form, propiedad_id: e.target.value })}>
            <option value="">Seleccionar...</option>
            {propiedades.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
          </select>
        </div>
        <div className="col-span-2">
          <label className={labelClass}>Nombre del documento *</label>
          <input className={inputClass} required value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} placeholder="Ej: Contrato arriendo Depto 101" />
        </div>
        <div>
          <label className={labelClass}>Tipo *</label>
          <select className={inputClass} value={form.tipo} onChange={(e) => setForm({ ...form, tipo: e.target.value })}>
            {DOCUMENTO_TIPOS.map((t) => <option key={t} value={t}>{DOCUMENTO_TIPO_LABELS[t]}</option>)}
          </select>
        </div>
        <div>
          <label className={labelClass}>Estado</label>
          <select className={inputClass} value={form.estado} onChange={(e) => setForm({ ...form, estado: e.target.value })}>
            <option value="vigente">Vigente</option>
            <option value="por_vencer">Por vencer</option>
            <option value="vencido">Vencido</option>
            <option value="archivado">Archivado</option>
          </select>
        </div>
        <div className="col-span-2">
          <label className={labelClass}>URL del documento</label>
          <input className={inputClass} value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} placeholder="https://..." />
        </div>
        <div>
          <label className={labelClass}>Fecha del documento</label>
          <input className={inputClass} type="date" value={form.fecha_documento} onChange={(e) => setForm({ ...form, fecha_documento: e.target.value })} />
        </div>
        <div>
          <label className={labelClass}>Fecha vencimiento</label>
          <input className={inputClass} type="date" value={form.fecha_vencimiento} onChange={(e) => setForm({ ...form, fecha_vencimiento: e.target.value })} />
        </div>
        <div className="col-span-2">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.visible_propietario}
              onChange={(e) => setForm({ ...form, visible_propietario: e.target.checked })}
              className="rounded border-border text-orange-500 focus:ring-orange-400"
            />
            <span className="text-sm">Visible para propietario</span>
          </label>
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
// ─── Form: Servicio (Pago) ──────────────────────────────────
// ═════════════════════════════════════════════════════════════
function ServicioForm({ initial, propiedades, saving, onSave, onCancel }: {
  initial: any
  propiedades: Propiedad[]
  saving: boolean
  onSave: (data: any) => void
  onCancel: () => void
}) {
  const [form, setForm] = useState({
    propiedad_id: initial?.propiedad_id || '',
    servicio: initial?.servicio || 'agua',
    periodo: initial?.periodo || '',
    monto: initial?.monto ?? '',
    fecha_vencimiento: initial?.fecha_vencimiento || '',
    fecha_pago: initial?.fecha_pago || '',
    metodo_pago: initial?.metodo_pago || '',
    estado: initial?.estado || 'pendiente',
    pagado_por: initial?.pagado_por || '321',
    notas: initial?.notas || '',
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const data: any = { ...form }
    data.monto = parseFloat(String(data.monto)) || 0
    data.fecha_vencimiento = data.fecha_vencimiento || null
    data.fecha_pago = data.fecha_pago || null
    data.metodo_pago = data.metodo_pago || null
    data.notas = data.notas || null
    data.periodo = data.periodo || null
    onSave(data)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="col-span-2">
          <label className={labelClass}>Propiedad *</label>
          <select className={inputClass} required value={form.propiedad_id} onChange={(e) => setForm({ ...form, propiedad_id: e.target.value })}>
            <option value="">Seleccionar...</option>
            {propiedades.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
          </select>
        </div>
        <div>
          <label className={labelClass}>Servicio *</label>
          <select className={inputClass} value={form.servicio} onChange={(e) => setForm({ ...form, servicio: e.target.value })}>
            {SERVICIO_TIPOS.map((s) => <option key={s} value={s}>{SERVICIO_LABELS[s]}</option>)}
          </select>
        </div>
        <div>
          <label className={labelClass}>Periodo</label>
          <input className={inputClass} value={form.periodo} onChange={(e) => setForm({ ...form, periodo: e.target.value })} placeholder="Ej: Marzo 2026" />
        </div>
        <div>
          <label className={labelClass}>Monto ($) *</label>
          <input className={inputClass} type="number" step="0.01" required value={form.monto} onChange={(e) => setForm({ ...form, monto: e.target.value as any })} />
        </div>
        <div>
          <label className={labelClass}>Fecha vencimiento</label>
          <input className={inputClass} type="date" value={form.fecha_vencimiento} onChange={(e) => setForm({ ...form, fecha_vencimiento: e.target.value })} />
        </div>
        <div>
          <label className={labelClass}>Fecha de pago</label>
          <input className={inputClass} type="date" value={form.fecha_pago} onChange={(e) => setForm({ ...form, fecha_pago: e.target.value })} />
        </div>
        <div>
          <label className={labelClass}>Metodo de pago</label>
          <select className={inputClass} value={form.metodo_pago} onChange={(e) => setForm({ ...form, metodo_pago: e.target.value })}>
            <option value="">Seleccionar...</option>
            <option value="transferencia">Transferencia</option>
            <option value="efectivo">Efectivo</option>
            <option value="tarjeta">Tarjeta</option>
            <option value="cheque">Cheque</option>
            <option value="debito_automatico">Debito automatico</option>
            <option value="otro">Otro</option>
          </select>
        </div>
        <div>
          <label className={labelClass}>Estado</label>
          <select className={inputClass} value={form.estado} onChange={(e) => setForm({ ...form, estado: e.target.value })}>
            <option value="pendiente">Pendiente</option>
            <option value="pagado">Pagado</option>
            <option value="vencido">Vencido</option>
          </select>
        </div>
        <div>
          <label className={labelClass}>Pagado por</label>
          <select className={inputClass} value={form.pagado_por} onChange={(e) => setForm({ ...form, pagado_por: e.target.value })}>
            <option value="321">321</option>
            <option value="propietario">Propietario</option>
            <option value="inquilino">Inquilino</option>
          </select>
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
// ─── Form: Mantenimiento ────────────────────────────────────
// ═════════════════════════════════════════════════════════════
function MantenimientoForm({ initial, propiedades, saving, onSave, onCancel }: {
  initial: any
  propiedades: Propiedad[]
  saving: boolean
  onSave: (data: any) => void
  onCancel: () => void
}) {
  const [form, setForm] = useState({
    propiedad_id: initial?.propiedad_id || '',
    descripcion: initial?.descripcion || '',
    categoria: initial?.categoria || 'plomeria',
    tipo: initial?.tipo || 'correctivo',
    asignado_a: initial?.asignado_a || '',
    fecha_programada: initial?.fecha_programada || '',
    costo: initial?.costo ?? '',
    estado: initial?.estado || 'pendiente',
    recurrente: initial?.recurrente ?? false,
    frecuencia: initial?.frecuencia || 'mensual',
    notas: initial?.notas || '',
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const data: any = { ...form }
    data.costo = data.costo ? parseFloat(String(data.costo)) : 0
    data.asignado_a = data.asignado_a || null
    data.fecha_programada = data.fecha_programada || null
    data.notas = data.notas || null
    if (!data.recurrente) {
      data.frecuencia = null
    }
    onSave(data)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="col-span-2">
          <label className={labelClass}>Propiedad *</label>
          <select className={inputClass} required value={form.propiedad_id} onChange={(e) => setForm({ ...form, propiedad_id: e.target.value })}>
            <option value="">Seleccionar...</option>
            {propiedades.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
          </select>
        </div>
        <div className="col-span-2">
          <label className={labelClass}>Descripcion *</label>
          <input className={inputClass} required value={form.descripcion} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} placeholder="Ej: Reparacion fuga bano principal" />
        </div>
        <div>
          <label className={labelClass}>Categoria</label>
          <select className={inputClass} value={form.categoria} onChange={(e) => setForm({ ...form, categoria: e.target.value })}>
            {MANTENIMIENTO_CATEGORIAS.map((c) => <option key={c} value={c}>{MANTENIMIENTO_CAT_LABELS[c]}</option>)}
          </select>
        </div>
        <div>
          <label className={labelClass}>Tipo</label>
          <select className={inputClass} value={form.tipo} onChange={(e) => setForm({ ...form, tipo: e.target.value })}>
            <option value="preventivo">Preventivo</option>
            <option value="correctivo">Correctivo</option>
            <option value="emergencia">Emergencia</option>
          </select>
        </div>
        <div>
          <label className={labelClass}>Asignado a</label>
          <input className={inputClass} value={form.asignado_a} onChange={(e) => setForm({ ...form, asignado_a: e.target.value })} placeholder="Nombre del tecnico" />
        </div>
        <div>
          <label className={labelClass}>Fecha programada</label>
          <input className={inputClass} type="date" value={form.fecha_programada} onChange={(e) => setForm({ ...form, fecha_programada: e.target.value })} />
        </div>
        <div>
          <label className={labelClass}>Costo ($)</label>
          <input className={inputClass} type="number" step="0.01" value={form.costo} onChange={(e) => setForm({ ...form, costo: e.target.value as any })} />
        </div>
        <div>
          <label className={labelClass}>Estado</label>
          <select className={inputClass} value={form.estado} onChange={(e) => setForm({ ...form, estado: e.target.value })}>
            <option value="pendiente">Pendiente</option>
            <option value="en_progreso">En progreso</option>
            <option value="completado">Completado</option>
            <option value="cancelado">Cancelado</option>
          </select>
        </div>
        <div className="col-span-2 border-t border-border pt-3">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.recurrente}
              onChange={(e) => setForm({ ...form, recurrente: e.target.checked })}
              className="rounded border-border text-orange-500 focus:ring-orange-400"
            />
            <span className="text-sm font-medium">Mantenimiento recurrente</span>
          </label>
        </div>
        {form.recurrente && (
          <div className="col-span-2">
            <label className={labelClass}>Frecuencia</label>
            <select className={inputClass} value={form.frecuencia} onChange={(e) => setForm({ ...form, frecuencia: e.target.value })}>
              <option value="semanal">Semanal</option>
              <option value="quincenal">Quincenal</option>
              <option value="mensual">Mensual</option>
              <option value="bimestral">Bimestral</option>
              <option value="trimestral">Trimestral</option>
              <option value="semestral">Semestral</option>
              <option value="anual">Anual</option>
            </select>
          </div>
        )}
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
// ─── Form: Personal ─────────────────────────────────────────
// ═════════════════════════════════════════════════════════════
function PersonalForm({ initial, propiedades, saving, onSave, onCancel }: {
  initial: any
  propiedades: Propiedad[]
  saving: boolean
  onSave: (data: any) => void
  onCancel: () => void
}) {
  const [form, setForm] = useState({
    nombre: initial?.nombre || '',
    rol: initial?.rol || 'limpieza',
    telefono: initial?.telefono || '',
    cedula: initial?.cedula || '',
    tipo_operacion: initial?.tipo_operacion || 'ambos',
    servicios: initial?.servicios || [],
    horario: initial?.horario || '',
    sueldo_mensual: initial?.sueldo_mensual || initial?.sueldo || '',
    disponibilidad: initial?.disponibilidad || '',
    calificacion: initial?.calificacion ?? 3,
    propiedades_asignadas: initial?.propiedades_asignadas || [],
    estado: initial?.estado || 'activo',
    notas: initial?.notas || '',
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const data: any = { ...form }
    data.sueldo_mensual = data.sueldo_mensual ? parseFloat(String(data.sueldo_mensual)) : 0
    data.calificacion = parseInt(String(data.calificacion)) || 3
    data.telefono = data.telefono || null
    data.cedula = data.cedula || null
    data.horario = data.horario || null
    data.disponibilidad = data.disponibilidad || null
    data.notas = data.notas || null
    onSave(data)
  }

  const toggleServicio = (s: string) => {
    setForm((prev) => ({
      ...prev,
      servicios: prev.servicios.includes(s)
        ? prev.servicios.filter((x: string) => x !== s)
        : [...prev.servicios, s],
    }))
  }

  const togglePropiedad = (pid: string) => {
    setForm((prev) => ({
      ...prev,
      propiedades_asignadas: prev.propiedades_asignadas.includes(pid)
        ? prev.propiedades_asignadas.filter((x: string) => x !== pid)
        : [...prev.propiedades_asignadas, pid],
    }))
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="col-span-2">
          <label className={labelClass}>Nombre *</label>
          <input className={inputClass} required value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} />
        </div>
        <div>
          <label className={labelClass}>Rol *</label>
          <select className={inputClass} value={form.rol} onChange={(e) => setForm({ ...form, rol: e.target.value })}>
            {PERSONAL_ROLES.map((r) => <option key={r} value={r}>{PERSONAL_ROL_LABELS[r]}</option>)}
          </select>
        </div>
        <div>
          <label className={labelClass}>Telefono</label>
          <input className={inputClass} value={form.telefono} onChange={(e) => setForm({ ...form, telefono: e.target.value })} />
        </div>
        <div>
          <label className={labelClass}>Cedula</label>
          <input className={inputClass} value={form.cedula} onChange={(e) => setForm({ ...form, cedula: e.target.value })} />
        </div>
        <div>
          <label className={labelClass}>Tipo operacion</label>
          <select className={inputClass} value={form.tipo_operacion} onChange={(e) => setForm({ ...form, tipo_operacion: e.target.value })}>
            <option value="airbnb">Airbnb</option>
            <option value="administracion">Administracion</option>
            <option value="ambos">Ambos</option>
          </select>
        </div>
        <div className="col-span-2">
          <label className={labelClass}>Servicios</label>
          <div className="flex flex-wrap gap-2 mt-1">
            {PERSONAL_SERVICIOS_OPTIONS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => toggleServicio(s)}
                className={`text-xs px-3 py-1.5 rounded-lg border transition-colors ${
                  form.servicios.includes(s)
                    ? 'bg-orange-500 text-white border-orange-500'
                    : 'bg-white text-text-muted border-border hover:border-orange-300'
                }`}
              >
                {s.replace(/_/g, ' ')}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className={labelClass}>Horario</label>
          <input className={inputClass} value={form.horario} onChange={(e) => setForm({ ...form, horario: e.target.value })} placeholder="Ej: L-V 8:00-17:00" />
        </div>
        <div>
          <label className={labelClass}>Sueldo mensual ($)</label>
          <input className={inputClass} type="number" step="0.01" value={form.sueldo_mensual} onChange={(e) => setForm({ ...form, sueldo_mensual: e.target.value as any })} />
        </div>
        <div>
          <label className={labelClass}>Disponibilidad</label>
          <input className={inputClass} value={form.disponibilidad} onChange={(e) => setForm({ ...form, disponibilidad: e.target.value })} placeholder="Ej: Disponible fines de semana" />
        </div>
        <div>
          <label className={labelClass}>Calificacion (1-5)</label>
          <div className="flex items-center gap-1 mt-1">
            {Array.from({ length: 5 }).map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setForm({ ...form, calificacion: i + 1 })}
                className="focus:outline-none"
              >
                <Star size={20} className={i < form.calificacion ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'} />
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className={labelClass}>Estado</label>
          <select className={inputClass} value={form.estado} onChange={(e) => setForm({ ...form, estado: e.target.value })}>
            <option value="activo">Activo</option>
            <option value="inactivo">Inactivo</option>
          </select>
        </div>
        <div className="col-span-2">
          <label className={labelClass}>Propiedades asignadas</label>
          <div className="flex flex-wrap gap-2 mt-1">
            {propiedades.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => togglePropiedad(p.id)}
                className={`text-xs px-3 py-1.5 rounded-lg border transition-colors ${
                  form.propiedades_asignadas.includes(p.id)
                    ? 'bg-orange-500 text-white border-orange-500'
                    : 'bg-white text-text-muted border-border hover:border-orange-300'
                }`}
              >
                {p.nombre}
              </button>
            ))}
          </div>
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
// ─── Form: Novedad ──────────────────────────────────────────
// ═════════════════════════════════════════════════════════════
function NovedadForm({ initial, propiedades, saving, onSave, onCancel }: {
  initial: any
  propiedades: Propiedad[]
  saving: boolean
  onSave: (data: any) => void
  onCancel: () => void
}) {
  const [form, setForm] = useState({
    propiedad_id: initial?.propiedad_id || '',
    tipo: initial?.tipo || 'novedad',
    titulo: initial?.titulo || '',
    contenido: initial?.contenido || '',
    visible_propietario: initial?.visible_propietario ?? false,
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSave({ ...form })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="col-span-2">
          <label className={labelClass}>Propiedad *</label>
          <select className={inputClass} required value={form.propiedad_id} onChange={(e) => setForm({ ...form, propiedad_id: e.target.value })}>
            <option value="">Seleccionar...</option>
            {propiedades.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
          </select>
        </div>
        <div>
          <label className={labelClass}>Tipo *</label>
          <select className={inputClass} value={form.tipo} onChange={(e) => setForm({ ...form, tipo: e.target.value })}>
            {NOVEDAD_TIPOS.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div>
          <label className={labelClass}>Titulo *</label>
          <input className={inputClass} required value={form.titulo} onChange={(e) => setForm({ ...form, titulo: e.target.value })} placeholder="Titulo de la novedad" />
        </div>
        <div className="col-span-2">
          <label className={labelClass}>Contenido *</label>
          <textarea className={inputClass} rows={5} required value={form.contenido} onChange={(e) => setForm({ ...form, contenido: e.target.value })} placeholder="Descripcion detallada..." />
        </div>
        <div className="col-span-2">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.visible_propietario}
              onChange={(e) => setForm({ ...form, visible_propietario: e.target.checked })}
              className="rounded border-border text-orange-500 focus:ring-orange-400"
            />
            <span className="text-sm">Visible para propietario</span>
          </label>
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
