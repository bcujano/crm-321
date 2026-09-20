'use client'

import { use, useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import dynamic from 'next/dynamic'
import {
  ArrowLeft,
  HardHat,
  Share2,
  Loader2,
  CheckCircle,
  Clock,
  AlertTriangle,
  Ban,
  FileText,
  Camera,
  TrendingUp,
  AlertOctagon,
  Package,
  DollarSign,
  Plus,
  X,
  ChevronDown,
  ChevronUp,
  Image,
  Calendar,
  Save,
  Copy,
  Check,
  Edit3,
  Trash2,
  Users,
  Truck,
  CreditCard,
  Map,
  Pencil,
  Eye,
  Download,
  UserCheck,
  Phone,
  Mail,
} from 'lucide-react'
import Link from 'next/link'
import HerramientasIA from '@/components/obras/HerramientasIA'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import {
  fetchObra,
  patchObra,
  addRegistro,
  deleteObra,
  patchRegistro,
  deleteRegistro,
  fetchObraDocumentos,
  createObraDocumento,
  deleteObraDocumento,
  fetchObraProveedores,
  createObraProveedor,
  patchObraProveedor,
  deleteObraProveedor,
  fetchObraEntregas,
  createObraEntrega,
  patchObraEntrega,
  deleteObraEntrega,
  fetchObraPagos,
  createObraPago,
  patchObraPago,
  deleteObraPago,
  fetchObraPersonal,
  createObraPersonal,
  patchObraPersonal,
  deleteObraPersonal,
  fetchObraAsistencia,
  upsertObraAsistencia,
} from '@/lib/api'
import { useAuth } from '@/lib/auth-context'
import { toast } from '@/lib/toast'

const SketchCanvas = dynamic(() => import('@/components/SketchCanvas').then(mod => ({ default: mod.SketchCanvas })), { ssr: false })

// ============================================================
// INTERFACES
// ============================================================

interface Fase {
  id: string
  nombre: string
  orden: number
  avance: number
  estado: string
  fecha_inicio: string | null
  fecha_fin_estimada: string | null
  fecha_fin_real: string | null
  notas: string | null
}

interface Registro {
  id: string
  tipo: string
  descripcion: string
  foto_url: string | null
  monto: number | null
  fecha: string
  autor: string | null
  fase_id: string | null
  created_at: string
}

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
  fecha_fin_real: string | null
  estado: string
  avance_global: number
  public_token: string
  agent_id: string | null
  notas: string | null
  obra_fases: Fase[]
  obra_registros: Registro[]
}

interface Documento {
  id: string
  nombre: string
  tipo: string | null
  url: string | null
  canvas_data: string | null
  version: number
  notas: string | null
  autor: string | null
  created_at: string
}

interface Proveedor {
  id: string
  nombre: string
  ruc: string | null
  telefono: string | null
  email: string | null
  rubro: string | null
  direccion: string | null
  notas: string | null
  estado: string
  created_at: string
}

interface Entrega {
  id: string
  material: string
  cantidad: number | null
  proveedor_id: string | null
  proveedor_nombre?: string
  fase_id: string | null
  fecha_programada: string | null
  fecha_entrega: string | null
  estado: string
  notas: string | null
  created_at: string
}

interface Pago {
  id: string
  concepto: string
  proveedor_id: string | null
  proveedor_nombre?: string
  monto: number
  fecha: string | null
  fecha_vencimiento: string | null
  metodo_pago: string | null
  nro_factura: string | null
  comprobante_url: string | null
  estado: string
  notas: string | null
  created_at: string
}

interface Trabajador {
  id: string
  nombre: string
  rol: string
  telefono: string | null
  cedula: string | null
  costo_diario: number | null
  estado: string
  total_dias?: number
  total_horas?: number
  created_at: string
}

interface Asistencia {
  id: string
  personal_id: string
  fecha: string
  presente: boolean
  horas: number | null
}

// ============================================================
// CONFIG CONSTANTS
// ============================================================

const ESTADO_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  planificacion: { label: 'Planificación', color: '#6366f1', bg: '#eef2ff' },
  en_curso: { label: 'En Curso', color: '#0891b2', bg: '#ecfeff' },
  pausada: { label: 'Pausada', color: '#f59e0b', bg: '#fffbeb' },
  completada: { label: 'Completada', color: '#22c55e', bg: '#f0fdf4' },
  cancelada: { label: 'Cancelada', color: '#6b7280', bg: '#f9fafb' },
}

const FASE_ESTADO_CONFIG: Record<string, { label: string; icon: React.ElementType; color: string }> = {
  pendiente: { label: 'Pendiente', icon: Clock, color: '#9ca3af' },
  en_curso: { label: 'En Curso', icon: TrendingUp, color: '#06b6d4' },
  completada: { label: 'Completada', icon: CheckCircle, color: '#22c55e' },
  bloqueada: { label: 'Bloqueada', icon: Ban, color: '#ef4444' },
}

const TIPO_CONFIG: Record<string, { label: string; icon: React.ElementType; color: string }> = {
  nota: { label: 'Nota', icon: FileText, color: '#6366f1' },
  foto: { label: 'Foto', icon: Camera, color: '#06b6d4' },
  avance: { label: 'Avance', icon: TrendingUp, color: '#22c55e' },
  problema: { label: 'Problema', icon: AlertOctagon, color: '#ef4444' },
  material: { label: 'Material', icon: Package, color: '#f59e0b' },
  gasto: { label: 'Gasto', icon: DollarSign, color: '#8b5cf6' },
}

const DOCUMENTO_TIPOS = [
  'plano_arquitectonico', 'plano_estructural', 'plano_electrico', 'plano_sanitario',
  'plano_hidraulico', 'permiso_municipal', 'contrato', 'cotizacion', 'factura',
  'informe_tecnico', 'acta_entrega', 'garantia', 'poliza', 'escritura',
  'foto_aerea', 'reglamento', 'boceto', 'sketch_canvas', 'otro',
]

const DOCUMENTO_TIPO_LABELS: Record<string, string> = {
  plano_arquitectonico: 'Plano Arquitectónico',
  plano_estructural: 'Plano Estructural',
  plano_electrico: 'Plano Eléctrico',
  plano_sanitario: 'Plano Sanitario',
  plano_hidraulico: 'Plano Hidráulico',
  permiso_municipal: 'Permiso Municipal',
  contrato: 'Contrato',
  cotizacion: 'Cotización',
  factura: 'Factura',
  informe_tecnico: 'Informe Técnico',
  acta_entrega: 'Acta de Entrega',
  garantia: 'Garantía',
  poliza: 'Póliza',
  escritura: 'Escritura',
  foto_aerea: 'Foto Aérea / Drone',
  reglamento: 'Reglamento',
  boceto: 'Boceto',
  sketch_canvas: 'Boceto Digital',
  otro: 'Otro',
}

const RUBRO_OPTIONS = [
  'ferreteria', 'cemento', 'hierro', 'electrico', 'plomeria',
  'pintura', 'madera', 'acabados', 'maquinaria', 'transporte', 'otro',
]

const RUBRO_LABELS: Record<string, string> = {
  ferreteria: 'Ferretería',
  cemento: 'Cemento',
  hierro: 'Hierro',
  electrico: 'Eléctrico',
  plomeria: 'Plomería',
  pintura: 'Pintura',
  madera: 'Madera',
  acabados: 'Acabados',
  maquinaria: 'Maquinaria',
  transporte: 'Transporte',
  otro: 'Otro',
}

const ENTREGA_ESTADO_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  pendiente: { label: 'Pendiente', color: '#f59e0b', bg: '#fffbeb' },
  parcial: { label: 'Parcial', color: '#3b82f6', bg: '#eff6ff' },
  entregado: { label: 'Entregado', color: '#22c55e', bg: '#f0fdf4' },
  cancelado: { label: 'Cancelado', color: '#ef4444', bg: '#fef2f2' },
}

const PAGO_ESTADO_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  pendiente: { label: 'Pendiente', color: '#f59e0b', bg: '#fffbeb' },
  pagado: { label: 'Pagado', color: '#22c55e', bg: '#f0fdf4' },
  vencido: { label: 'Vencido', color: '#ef4444', bg: '#fef2f2' },
  anulado: { label: 'Anulado', color: '#6b7280', bg: '#f9fafb' },
}

const METODO_PAGO_OPTIONS = ['efectivo', 'transferencia', 'cheque', 'tarjeta', 'otro']

const ROL_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  maestro_obra: { label: 'Maestro de Obra', color: '#dc2626', bg: '#fef2f2' },
  albanil: { label: 'Albañil', color: '#ea580c', bg: '#fff7ed' },
  electricista: { label: 'Electricista', color: '#eab308', bg: '#fefce8' },
  plomero: { label: 'Plomero', color: '#2563eb', bg: '#eff6ff' },
  pintor: { label: 'Pintor', color: '#7c3aed', bg: '#f5f3ff' },
  carpintero: { label: 'Carpintero', color: '#92400e', bg: '#fffbeb' },
  fierrero: { label: 'Fierrero', color: '#475569', bg: '#f8fafc' },
  ayudante: { label: 'Ayudante', color: '#0891b2', bg: '#ecfeff' },
  otro: { label: 'Otro', color: '#6b7280', bg: '#f9fafb' },
}

const TABS = ['Herramientas IA', 'Fases', 'Bitácora', 'Presupuesto', 'Fotos', 'Planos y Docs', 'Proveedores', 'Entregas', 'Pagos', 'Personal'] as const

// ============================================================
// MAIN COMPONENT
// ============================================================

export default function ObraDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const router = useRouter()
  const { isAdmin, agent } = useAuth()

  // ============================================================
  // EXISTING STATE (Fases, Bitacora, Presupuesto, Fotos)
  // ============================================================

  const [obra, setObra] = useState<Obra | null>(null)
  const [stats, setStats] = useState<{ total_gastos: number; total_fotos: number; total_registros: number }>({ total_gastos: 0, total_fotos: 0, total_registros: 0 })
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<typeof TABS[number]>('Fases')
  const [expandedFase, setExpandedFase] = useState<string | null>(null)
  const [savingFase, setSavingFase] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [showAddRegistro, setShowAddRegistro] = useState(false)
  const [addingRegistro, setAddingRegistro] = useState(false)
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null)

  // Bitacora filters
  const [tipoFilter, setTipoFilter] = useState('all')
  const [faseFilter, setFaseFilter] = useState('all')

  // Bitacora edit/delete
  const [editingRegistro, setEditingRegistro] = useState<Registro | null>(null)
  const [editRegForm, setEditRegForm] = useState({ tipo: '', descripcion: '', foto_url: '', monto: '', fecha: '', fase_id: '' })
  const [savingRegistro, setSavingRegistro] = useState(false)
  const [deletingRegistro, setDeletingRegistro] = useState<string | null>(null)

  // New registro form
  const [regForm, setRegForm] = useState({
    tipo: 'nota',
    descripcion: '',
    foto_url: '',
    monto: '',
    fecha: new Date().toISOString().split('T')[0],
    fase_id: '',
  })

  // ============================================================
  // EDIT/DELETE OBRA STATE
  // ============================================================

  const [showEditObra, setShowEditObra] = useState(false)
  const [editObraForm, setEditObraForm] = useState({
    nombre: '', descripcion: '', ubicacion: '', metros_cuadrados: '',
    presupuesto_preliminar: '', presupuesto_definitivo: '',
    fecha_inicio: '', fecha_fin_estimada: '', notas: '',
  })
  const [savingObra, setSavingObra] = useState(false)
  const [showDeleteObra, setShowDeleteObra] = useState(false)
  const [deletingObra, setDeletingObra] = useState(false)

  // ============================================================
  // PLANOS (DOCUMENTOS) STATE
  // ============================================================

  const [documentos, setDocumentos] = useState<Documento[]>([])
  const [loadingDocs, setLoadingDocs] = useState(false)
  const [docsLoaded, setDocsLoaded] = useState(false)
  const [docTipoFilter, setDocTipoFilter] = useState('')
  const [showAddDoc, setShowAddDoc] = useState(false)
  const [addingDoc, setAddingDoc] = useState(false)
  const [docForm, setDocForm] = useState({ nombre: '', tipo: 'otro', url: '', notas: '' })
  const [showSketch, setShowSketch] = useState(false)
  const [sketchInitial, setSketchInitial] = useState<string | undefined>(undefined)
  const [editingSketchId, setEditingSketchId] = useState<string | null>(null)

  // ============================================================
  // PROVEEDORES STATE
  // ============================================================

  const [proveedores, setProveedores] = useState<Proveedor[]>([])
  const [loadingProvs, setLoadingProvs] = useState(false)
  const [provsLoaded, setProvsLoaded] = useState(false)
  const [showAddProv, setShowAddProv] = useState(false)
  const [addingProv, setAddingProv] = useState(false)
  const [editingProv, setEditingProv] = useState<Proveedor | null>(null)
  const [provForm, setProvForm] = useState({ nombre: '', ruc: '', telefono: '', email: '', rubro: 'otro', direccion: '', notas: '' })

  // ============================================================
  // ENTREGAS STATE
  // ============================================================

  const [entregas, setEntregas] = useState<Entrega[]>([])
  const [loadingEntregas, setLoadingEntregas] = useState(false)
  const [entregasLoaded, setEntregasLoaded] = useState(false)
  const [entregaEstadoFilter, setEntregaEstadoFilter] = useState('')
  const [showAddEntrega, setShowAddEntrega] = useState(false)
  const [addingEntrega, setAddingEntrega] = useState(false)
  const [editingEntrega, setEditingEntrega] = useState<Entrega | null>(null)
  const [entregaForm, setEntregaForm] = useState({ material: '', cantidad: '', proveedor_id: '', fase_id: '', fecha_programada: '', notas: '', estado: 'pendiente', fecha_entrega: '' })

  // ============================================================
  // PAGOS STATE
  // ============================================================

  const [pagos, setPagos] = useState<Pago[]>([])
  const [pagosSummary, setPagosSummary] = useState({ total_pagado: 0, total_pendiente: 0, total_vencido: 0 })
  const [loadingPagos, setLoadingPagos] = useState(false)
  const [pagosLoaded, setPagosLoaded] = useState(false)
  const [pagoEstadoFilter, setPagoEstadoFilter] = useState('')
  const [showAddPago, setShowAddPago] = useState(false)
  const [addingPago, setAddingPago] = useState(false)
  const [editingPago, setEditingPago] = useState<Pago | null>(null)
  const [pagoForm, setPagoForm] = useState({ concepto: '', proveedor_id: '', monto: '', fecha: '', fecha_vencimiento: '', metodo_pago: 'transferencia', nro_factura: '', comprobante_url: '', notas: '', estado: 'pendiente' })

  // ============================================================
  // PERSONAL STATE
  // ============================================================

  const [personal, setPersonal] = useState<Trabajador[]>([])
  const [loadingPersonal, setLoadingPersonal] = useState(false)
  const [personalLoaded, setPersonalLoaded] = useState(false)
  const [showAddPersonal, setShowAddPersonal] = useState(false)
  const [addingPersonal, setAddingPersonal] = useState(false)
  const [editingPersonal, setEditingPersonal] = useState<Trabajador | null>(null)
  const [personalForm, setPersonalForm] = useState({ nombre: '', rol: 'ayudante', telefono: '', cedula: '', costo_diario: '' })

  // Asistencia
  const [asistenciaFecha, setAsistenciaFecha] = useState(new Date().toISOString().split('T')[0])
  const [asistencia, setAsistencia] = useState<Record<string, { presente: boolean; horas: string }>>({})
  const [loadingAsistencia, setLoadingAsistencia] = useState(false)
  const [savingAsistencia, setSavingAsistencia] = useState(false)

  // ============================================================
  // EXISTING HANDLERS
  // ============================================================

  const loadObra = useCallback(async () => {
    try {
      const data = await fetchObra(id)
      setObra(data.obra)
      setStats(data.stats)
    } catch {
      router.push('/obras')
    } finally {
      setLoading(false)
    }
  }, [id, router])

  useEffect(() => {
    loadObra()
  }, [loadObra])

  const handleFaseUpdate = async (faseId: string, updates: Record<string, unknown>) => {
    if (!obra) return
    setSavingFase(faseId)
    try {
      const data = await patchObra(obra.id, { fase_id: faseId, ...updates })
      setObra((prev) => prev ? { ...prev, ...data, obra_registros: prev.obra_registros } : null)
    } catch (err) {
      console.error('Error updating fase:', err)
    } finally {
      setSavingFase(null)
    }
  }

  const handleObraStatusChange = async (estado: string) => {
    if (!obra) return
    try {
      const data = await patchObra(obra.id, { estado })
      setObra((prev) => prev ? { ...prev, ...data, obra_registros: prev.obra_registros } : null)
    } catch (err) {
      console.error('Error updating obra status:', err)
    }
  }

  const handleAddRegistro = async () => {
    if (!obra || !regForm.descripcion.trim()) return
    setAddingRegistro(true)
    try {
      const registro = await addRegistro(obra.id, {
        ...regForm,
        monto: regForm.monto ? Number(regForm.monto) : null,
        fase_id: regForm.fase_id || null,
      })
      setObra((prev) => {
        if (!prev) return null
        return { ...prev, obra_registros: [registro, ...prev.obra_registros] }
      })
      // Update stats
      if (regForm.tipo === 'gasto' && regForm.monto) {
        setStats((prev) => ({ ...prev, total_gastos: prev.total_gastos + Number(regForm.monto), total_registros: prev.total_registros + 1 }))
      } else {
        setStats((prev) => ({ ...prev, total_registros: prev.total_registros + 1, total_fotos: regForm.foto_url ? prev.total_fotos + 1 : prev.total_fotos }))
      }
      setShowAddRegistro(false)
      setRegForm({ tipo: 'nota', descripcion: '', foto_url: '', monto: '', fecha: new Date().toISOString().split('T')[0], fase_id: '' })
    } catch (err) {
      console.error('Error adding registro:', err)
    } finally {
      setAddingRegistro(false)
    }
  }

  const copyPublicLink = () => {
    if (!obra) return
    const url = `${window.location.origin}/obra-publica/${obra.public_token}`
    navigator.clipboard.writeText(url)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  // ============================================================
  // EDIT/DELETE OBRA HANDLERS
  // ============================================================

  const openEditObra = () => {
    if (!obra) return
    setEditObraForm({
      nombre: obra.nombre || '',
      descripcion: obra.descripcion || '',
      ubicacion: obra.ubicacion || '',
      metros_cuadrados: obra.metros_cuadrados?.toString() || '',
      presupuesto_preliminar: obra.presupuesto_preliminar?.toString() || '',
      presupuesto_definitivo: obra.presupuesto_definitivo?.toString() || '',
      fecha_inicio: obra.fecha_inicio || '',
      fecha_fin_estimada: obra.fecha_fin_estimada || '',
      notas: obra.notas || '',
    })
    setShowEditObra(true)
  }

  const handleSaveObra = async () => {
    if (!obra || !editObraForm.nombre.trim()) return
    setSavingObra(true)
    try {
      const data = await patchObra(obra.id, {
        nombre: editObraForm.nombre,
        descripcion: editObraForm.descripcion || null,
        ubicacion: editObraForm.ubicacion || null,
        metros_cuadrados: editObraForm.metros_cuadrados ? Number(editObraForm.metros_cuadrados) : null,
        presupuesto_preliminar: editObraForm.presupuesto_preliminar ? Number(editObraForm.presupuesto_preliminar) : null,
        presupuesto_definitivo: editObraForm.presupuesto_definitivo ? Number(editObraForm.presupuesto_definitivo) : null,
        fecha_inicio: editObraForm.fecha_inicio || null,
        fecha_fin_estimada: editObraForm.fecha_fin_estimada || null,
        notas: editObraForm.notas || null,
      })
      setObra((prev) => prev ? { ...prev, ...data, obra_registros: prev.obra_registros } : null)
      setShowEditObra(false)
    } catch (err) {
      console.error('Error updating obra:', err)
    } finally {
      setSavingObra(false)
    }
  }

  const handleDeleteObra = async () => {
    if (!obra) return
    setDeletingObra(true)
    try {
      await deleteObra(obra.id)
      router.push('/obras')
    } catch (err) {
      console.error('Error deleting obra:', err)
      setDeletingObra(false)
    }
  }

  // ============================================================
  // BITACORA EDIT/DELETE HANDLERS
  // ============================================================

  const openEditRegistro = (reg: Registro) => {
    setEditingRegistro(reg)
    setEditRegForm({
      tipo: reg.tipo,
      descripcion: reg.descripcion,
      foto_url: reg.foto_url || '',
      monto: reg.monto?.toString() || '',
      fecha: reg.fecha,
      fase_id: reg.fase_id || '',
    })
  }

  const handleSaveRegistro = async () => {
    if (!obra || !editingRegistro || !editRegForm.descripcion.trim()) return
    setSavingRegistro(true)
    try {
      const updated = await patchRegistro(obra.id, editingRegistro.id, {
        tipo: editRegForm.tipo,
        descripcion: editRegForm.descripcion,
        foto_url: editRegForm.foto_url || null,
        monto: editRegForm.monto ? Number(editRegForm.monto) : null,
        fecha: editRegForm.fecha,
        fase_id: editRegForm.fase_id || null,
      })
      setObra((prev) => {
        if (!prev) return null
        return { ...prev, obra_registros: prev.obra_registros.map((r) => r.id === updated.id ? updated : r) }
      })
      setEditingRegistro(null)
    } catch (err) {
      console.error('Error updating registro:', err)
    } finally {
      setSavingRegistro(false)
    }
  }

  const handleDeleteRegistro = async (regId: string) => {
    if (!obra || !confirm('Eliminar este registro?')) return
    setDeletingRegistro(regId)
    try {
      await deleteRegistro(obra.id, regId)
      setObra((prev) => {
        if (!prev) return null
        return { ...prev, obra_registros: prev.obra_registros.filter((r) => r.id !== regId) }
      })
    } catch (err) {
      console.error('Error deleting registro:', err)
    } finally {
      setDeletingRegistro(null)
    }
  }

  // ============================================================
  // PLANOS (DOCUMENTOS) HANDLERS
  // ============================================================

  const loadDocumentos = useCallback(async () => {
    if (!obra) return
    setLoadingDocs(true)
    try {
      const docs = await fetchObraDocumentos(obra.id, docTipoFilter || undefined)
      setDocumentos(docs)
      setDocsLoaded(true)
    } catch (err) {
      console.error('Error loading documentos:', err)
    } finally {
      setLoadingDocs(false)
    }
  }, [obra?.id, docTipoFilter])

  useEffect(() => {
    if (activeTab === 'Planos y Docs' && obra && !docsLoaded) loadDocumentos()
  }, [activeTab, obra, docsLoaded, loadDocumentos])

  useEffect(() => {
    if (activeTab === 'Planos y Docs' && obra && docsLoaded) loadDocumentos()
  }, [docTipoFilter])

  const handleAddDocumento = async () => {
    if (!obra || !docForm.nombre.trim()) return
    setAddingDoc(true)
    try {
      const doc = await createObraDocumento(obra.id, { ...docForm })
      setDocumentos((prev) => [doc, ...prev])
      setShowAddDoc(false)
      setDocForm({ nombre: '', tipo: 'otro', url: '', notas: '' })
    } catch (err) {
      console.error('Error creating documento:', err)
    } finally {
      setAddingDoc(false)
    }
  }

  const handleDeleteDocumento = async (docId: string) => {
    if (!obra || !confirm('Eliminar este documento?')) return
    try {
      await deleteObraDocumento(obra.id, docId)
      setDocumentos((prev) => prev.filter((d) => d.id !== docId))
    } catch (err) {
      console.error('Error deleting documento:', err)
    }
  }

  const handleSketchSave = async (dataUrl: string) => {
    if (!obra) return
    try {
      if (editingSketchId) {
        // Update existing sketch - create a new version
        const existing = documentos.find(d => d.id === editingSketchId)
        const doc = await createObraDocumento(obra.id, {
          nombre: existing?.nombre || 'Boceto',
          tipo: 'sketch_canvas',
          canvas_data: dataUrl,
          version: (existing?.version || 0) + 1,
          notas: existing?.notas || '',
        })
        setDocumentos((prev) => [doc, ...prev])
      } else {
        const doc = await createObraDocumento(obra.id, {
          nombre: `Boceto ${new Date().toLocaleDateString('es-EC')}`,
          tipo: 'sketch_canvas',
          canvas_data: dataUrl,
        })
        setDocumentos((prev) => [doc, ...prev])
      }
      setShowSketch(false)
      setSketchInitial(undefined)
      setEditingSketchId(null)
    } catch (err) {
      console.error('Error saving sketch:', err)
    }
  }

  const openEditSketch = (doc: Documento) => {
    setEditingSketchId(doc.id)
    setSketchInitial(doc.canvas_data || undefined)
    setShowSketch(true)
  }

  // ============================================================
  // PROVEEDORES HANDLERS
  // ============================================================

  const loadProveedores = useCallback(async () => {
    if (!obra) return
    setLoadingProvs(true)
    try {
      const provs = await fetchObraProveedores(obra.id)
      setProveedores(provs)
      setProvsLoaded(true)
    } catch (err) {
      console.error('Error loading proveedores:', err)
    } finally {
      setLoadingProvs(false)
    }
  }, [obra?.id])

  useEffect(() => {
    if (activeTab === 'Proveedores' && obra && !provsLoaded) loadProveedores()
  }, [activeTab, obra, provsLoaded, loadProveedores])

  // Also load proveedores when switching to Entregas/Pagos (for dropdown)
  useEffect(() => {
    if ((activeTab === 'Entregas' || activeTab === 'Pagos') && obra && !provsLoaded) loadProveedores()
  }, [activeTab, obra, provsLoaded, loadProveedores])

  const resetProvForm = () => setProvForm({ nombre: '', ruc: '', telefono: '', email: '', rubro: 'otro', direccion: '', notas: '' })

  const openAddProv = () => {
    resetProvForm()
    setEditingProv(null)
    setShowAddProv(true)
  }

  const openEditProv = (prov: Proveedor) => {
    setEditingProv(prov)
    setProvForm({
      nombre: prov.nombre,
      ruc: prov.ruc || '',
      telefono: prov.telefono || '',
      email: prov.email || '',
      rubro: prov.rubro || 'otro',
      direccion: prov.direccion || '',
      notas: prov.notas || '',
    })
    setShowAddProv(true)
  }

  const handleSaveProv = async () => {
    if (!obra || !provForm.nombre.trim()) return
    setAddingProv(true)
    try {
      if (editingProv) {
        const updated = await patchObraProveedor(obra.id, editingProv.id, { ...provForm })
        setProveedores((prev) => prev.map((p) => p.id === updated.id ? updated : p))
      } else {
        const prov = await createObraProveedor(obra.id, { ...provForm })
        setProveedores((prev) => [prov, ...prev])
      }
      setShowAddProv(false)
      resetProvForm()
      setEditingProv(null)
    } catch (err) {
      console.error('Error saving proveedor:', err)
    } finally {
      setAddingProv(false)
    }
  }

  const handleDeleteProv = async (provId: string) => {
    if (!obra || !confirm('Eliminar este proveedor?')) return
    try {
      await deleteObraProveedor(obra.id, provId)
      setProveedores((prev) => prev.filter((p) => p.id !== provId))
    } catch (err) {
      console.error('Error deleting proveedor:', err)
    }
  }

  // ============================================================
  // ENTREGAS HANDLERS
  // ============================================================

  const loadEntregas = useCallback(async () => {
    if (!obra) return
    setLoadingEntregas(true)
    try {
      const ents = await fetchObraEntregas(obra.id, entregaEstadoFilter ? { estado: entregaEstadoFilter } : undefined)
      setEntregas(ents)
      setEntregasLoaded(true)
    } catch (err) {
      console.error('Error loading entregas:', err)
    } finally {
      setLoadingEntregas(false)
    }
  }, [obra?.id, entregaEstadoFilter])

  useEffect(() => {
    if (activeTab === 'Entregas' && obra && !entregasLoaded) loadEntregas()
  }, [activeTab, obra, entregasLoaded, loadEntregas])

  useEffect(() => {
    if (activeTab === 'Entregas' && obra && entregasLoaded) loadEntregas()
  }, [entregaEstadoFilter])

  const resetEntregaForm = () => setEntregaForm({ material: '', cantidad: '', proveedor_id: '', fase_id: '', fecha_programada: '', notas: '', estado: 'pendiente', fecha_entrega: '' })

  const openAddEntrega = () => {
    resetEntregaForm()
    setEditingEntrega(null)
    setShowAddEntrega(true)
  }

  const openEditEntrega = (ent: Entrega) => {
    setEditingEntrega(ent)
    setEntregaForm({
      material: ent.material,
      cantidad: ent.cantidad?.toString() || '',
      proveedor_id: ent.proveedor_id || '',
      fase_id: ent.fase_id || '',
      fecha_programada: ent.fecha_programada || '',
      notas: ent.notas || '',
      estado: ent.estado,
      fecha_entrega: ent.fecha_entrega || '',
    })
    setShowAddEntrega(true)
  }

  const handleSaveEntrega = async () => {
    if (!obra || !entregaForm.material.trim()) return
    setAddingEntrega(true)
    try {
      const payload = {
        material: entregaForm.material,
        cantidad: entregaForm.cantidad ? Number(entregaForm.cantidad) : null,
        proveedor_id: entregaForm.proveedor_id || null,
        fase_id: entregaForm.fase_id || null,
        fecha_programada: entregaForm.fecha_programada || null,
        notas: entregaForm.notas || null,
        estado: entregaForm.estado,
        fecha_entrega: entregaForm.fecha_entrega || null,
      }
      if (editingEntrega) {
        const updated = await patchObraEntrega(obra.id, editingEntrega.id, payload)
        setEntregas((prev) => prev.map((e) => e.id === updated.id ? updated : e))
      } else {
        const ent = await createObraEntrega(obra.id, payload)
        setEntregas((prev) => [ent, ...prev])
      }
      setShowAddEntrega(false)
      resetEntregaForm()
      setEditingEntrega(null)
    } catch (err) {
      console.error('Error saving entrega:', err)
    } finally {
      setAddingEntrega(false)
    }
  }

  const handleDeleteEntrega = async (entId: string) => {
    if (!obra || !confirm('Eliminar esta entrega?')) return
    try {
      await deleteObraEntrega(obra.id, entId)
      setEntregas((prev) => prev.filter((e) => e.id !== entId))
    } catch (err) {
      console.error('Error deleting entrega:', err)
    }
  }

  // ============================================================
  // PAGOS HANDLERS
  // ============================================================

  const loadPagos = useCallback(async () => {
    if (!obra) return
    setLoadingPagos(true)
    try {
      const { pagos: pgs, summary } = await fetchObraPagos(obra.id, pagoEstadoFilter ? { estado: pagoEstadoFilter } : undefined)
      setPagos(pgs)
      setPagosSummary(summary)
      setPagosLoaded(true)
    } catch (err) {
      console.error('Error loading pagos:', err)
    } finally {
      setLoadingPagos(false)
    }
  }, [obra?.id, pagoEstadoFilter])

  useEffect(() => {
    if (activeTab === 'Pagos' && obra && !pagosLoaded) loadPagos()
  }, [activeTab, obra, pagosLoaded, loadPagos])

  useEffect(() => {
    if (activeTab === 'Pagos' && obra && pagosLoaded) loadPagos()
  }, [pagoEstadoFilter])

  const resetPagoForm = () => setPagoForm({ concepto: '', proveedor_id: '', monto: '', fecha: '', fecha_vencimiento: '', metodo_pago: 'transferencia', nro_factura: '', comprobante_url: '', notas: '', estado: 'pendiente' })

  const openAddPago = () => {
    resetPagoForm()
    setEditingPago(null)
    setShowAddPago(true)
  }

  const openEditPago = (pago: Pago) => {
    setEditingPago(pago)
    setPagoForm({
      concepto: pago.concepto,
      proveedor_id: pago.proveedor_id || '',
      monto: pago.monto?.toString() || '',
      fecha: pago.fecha || '',
      fecha_vencimiento: pago.fecha_vencimiento || '',
      metodo_pago: pago.metodo_pago || 'transferencia',
      nro_factura: pago.nro_factura || '',
      comprobante_url: pago.comprobante_url || '',
      notas: pago.notas || '',
      estado: pago.estado,
    })
    setShowAddPago(true)
  }

  const handleSavePago = async () => {
    if (!obra || !pagoForm.concepto.trim()) return
    setAddingPago(true)
    try {
      const payload = {
        concepto: pagoForm.concepto,
        proveedor_id: pagoForm.proveedor_id || null,
        monto: pagoForm.monto ? Number(pagoForm.monto) : 0,
        fecha: pagoForm.fecha || null,
        fecha_vencimiento: pagoForm.fecha_vencimiento || null,
        metodo_pago: pagoForm.metodo_pago || null,
        nro_factura: pagoForm.nro_factura || null,
        comprobante_url: pagoForm.comprobante_url || null,
        notas: pagoForm.notas || null,
        estado: pagoForm.estado,
      }
      if (editingPago) {
        const updated = await patchObraPago(obra.id, editingPago.id, payload)
        setPagos((prev) => prev.map((p) => p.id === updated.id ? updated : p))
      } else {
        const pago = await createObraPago(obra.id, payload)
        setPagos((prev) => [pago, ...prev])
      }
      setShowAddPago(false)
      resetPagoForm()
      setEditingPago(null)
      // Refresh summary
      loadPagos()
    } catch (err) {
      console.error('Error saving pago:', err)
    } finally {
      setAddingPago(false)
    }
  }

  const handleDeletePago = async (pagoId: string) => {
    if (!obra || !confirm('Eliminar este pago?')) return
    try {
      await deleteObraPago(obra.id, pagoId)
      setPagos((prev) => prev.filter((p) => p.id !== pagoId))
      loadPagos()
    } catch (err) {
      console.error('Error deleting pago:', err)
    }
  }

  // ============================================================
  // PERSONAL HANDLERS
  // ============================================================

  const loadPersonal = useCallback(async () => {
    if (!obra) return
    setLoadingPersonal(true)
    try {
      const pers = await fetchObraPersonal(obra.id)
      setPersonal(pers)
      setPersonalLoaded(true)
    } catch (err) {
      console.error('Error loading personal:', err)
    } finally {
      setLoadingPersonal(false)
    }
  }, [obra?.id])

  useEffect(() => {
    if (activeTab === 'Personal' && obra && !personalLoaded) loadPersonal()
  }, [activeTab, obra, personalLoaded, loadPersonal])

  const resetPersonalForm = () => setPersonalForm({ nombre: '', rol: 'ayudante', telefono: '', cedula: '', costo_diario: '' })

  const openAddPersonal = () => {
    resetPersonalForm()
    setEditingPersonal(null)
    setShowAddPersonal(true)
  }

  const openEditPersonal = (t: Trabajador) => {
    setEditingPersonal(t)
    setPersonalForm({
      nombre: t.nombre,
      rol: t.rol,
      telefono: t.telefono || '',
      cedula: t.cedula || '',
      costo_diario: t.costo_diario?.toString() || '',
    })
    setShowAddPersonal(true)
  }

  const handleSavePersonal = async () => {
    if (!obra || !personalForm.nombre.trim()) return
    setAddingPersonal(true)
    try {
      const payload = {
        nombre: personalForm.nombre,
        rol: personalForm.rol,
        telefono: personalForm.telefono || null,
        cedula: personalForm.cedula || null,
        costo_diario: personalForm.costo_diario ? Number(personalForm.costo_diario) : null,
      }
      if (editingPersonal) {
        const updated = await patchObraPersonal(obra.id, editingPersonal.id, payload)
        setPersonal((prev) => prev.map((p) => p.id === updated.id ? updated : p))
      } else {
        const t = await createObraPersonal(obra.id, payload)
        setPersonal((prev) => [t, ...prev])
      }
      setShowAddPersonal(false)
      resetPersonalForm()
      setEditingPersonal(null)
    } catch (err) {
      console.error('Error saving personal:', err)
    } finally {
      setAddingPersonal(false)
    }
  }

  const handleDeletePersonal = async (pId: string) => {
    if (!obra || !confirm('Eliminar este trabajador?')) return
    try {
      await deleteObraPersonal(obra.id, pId)
      setPersonal((prev) => prev.filter((p) => p.id !== pId))
    } catch (err) {
      console.error('Error deleting personal:', err)
    }
  }

  // Asistencia handlers
  const loadAsistencia = useCallback(async () => {
    if (!obra) return
    setLoadingAsistencia(true)
    try {
      const asist = await fetchObraAsistencia(obra.id, { fecha: asistenciaFecha })
      const map: Record<string, { presente: boolean; horas: string }> = {}
      // Initialize all active workers
      personal.filter(p => p.estado === 'activo').forEach(p => {
        map[p.id] = { presente: false, horas: '8' }
      })
      // Override with existing records
      asist.forEach((a: Asistencia) => {
        map[a.personal_id] = { presente: a.presente, horas: (a.horas || 8).toString() }
      })
      setAsistencia(map)
    } catch (err) {
      console.error('Error loading asistencia:', err)
    } finally {
      setLoadingAsistencia(false)
    }
  }, [obra?.id, asistenciaFecha, personal])

  useEffect(() => {
    if (activeTab === 'Personal' && obra && personalLoaded && personal.length > 0) {
      loadAsistencia()
    }
  }, [activeTab, obra, personalLoaded, personal.length, asistenciaFecha, loadAsistencia])

  const handleSaveAsistencia = async () => {
    if (!obra) return
    setSavingAsistencia(true)
    try {
      for (const [personalId, data] of Object.entries(asistencia)) {
        await upsertObraAsistencia(obra.id, {
          personal_id: personalId,
          fecha: asistenciaFecha,
          presente: data.presente,
          horas: data.presente ? Number(data.horas) || 8 : 0,
        })
      }
      toast.success('Asistencia guardada correctamente')
    } catch (err) {
      console.error('Error saving asistencia:', err)
    } finally {
      setSavingAsistencia(false)
    }
  }

  // ============================================================
  // LOADING STATE
  // ============================================================

  if (loading || !obra) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="animate-spin text-cyan-600" size={32} />
      </div>
    )
  }

  const estadoConf = ESTADO_CONFIG[obra.estado] || ESTADO_CONFIG.planificacion
  const fases = [...(obra.obra_fases || [])].sort((a, b) => a.orden - b.orden)
  const registros = obra.obra_registros || []

  // Filter registros for bitacora tab
  const filteredRegistros = registros.filter((r) => {
    const matchTipo = tipoFilter === 'all' || r.tipo === tipoFilter
    const matchFase = faseFilter === 'all' || r.fase_id === faseFilter
    return matchTipo && matchFase
  })

  // Photos
  const fotos = registros.filter((r) => r.foto_url)

  // Budget calculations
  const presupPrelim = Number(obra.presupuesto_preliminar || 0)
  const presupDef = Number(obra.presupuesto_definitivo || 0)
  const presupActivo = presupDef || presupPrelim
  const diferenciaPresup = presupActivo > 0 ? stats.total_gastos - presupActivo : 0
  const porcentajeGasto = presupActivo > 0 ? Math.round((stats.total_gastos / presupActivo) * 100) : 0

  // Helper to find proveedor name
  const getProveedorNombre = (provId: string | null) => {
    if (!provId) return '-'
    return proveedores.find(p => p.id === provId)?.nombre || '-'
  }

  return (
    <div>
      {/* ============================================================ */}
      {/* HEADER */}
      {/* ============================================================ */}
      <div className="mb-6">
        <Link href="/obras" className="text-sm text-text-muted hover:text-cyan-600 flex items-center gap-1 mb-3">
          <ArrowLeft size={14} /> Volver a Obras
        </Link>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold">{obra.nombre}</h1>
              <span
                className="text-xs font-medium px-2 py-1 rounded-full"
                style={{ backgroundColor: estadoConf.bg, color: estadoConf.color }}
              >
                {estadoConf.label}
              </span>
            </div>
            {obra.ubicacion && <p className="text-sm text-text-muted mt-1">{obra.ubicacion}</p>}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={openEditObra}
              className="flex items-center gap-2 px-3 py-2 text-sm border border-border rounded-lg hover:bg-gray-50 transition-colors"
              title="Editar Obra"
            >
              <Edit3 size={14} /> Editar
            </button>
            <button
              onClick={() => setShowDeleteObra(true)}
              className="flex items-center gap-2 px-3 py-2 text-sm border border-red-200 text-red-600 rounded-lg hover:bg-red-50 transition-colors"
              title="Eliminar Obra"
            >
              <Trash2 size={14} />
            </button>
            <select
              value={obra.estado}
              onChange={(e) => handleObraStatusChange(e.target.value)}
              className="px-3 py-2 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500/20"
            >
              {Object.entries(ESTADO_CONFIG).map(([k, v]) => (
                <option key={k} value={k}>{v.label}</option>
              ))}
            </select>
            <button
              onClick={copyPublicLink}
              className="flex items-center gap-2 px-4 py-2 text-sm border border-border rounded-lg hover:bg-gray-50 transition-colors"
            >
              {copied ? <Check size={14} className="text-green-500" /> : <Share2 size={14} />}
              {copied ? 'Copiado!' : 'Compartir'}
            </button>
          </div>
        </div>

        {/* Overall Progress */}
        <div className="mt-4 bg-white rounded-xl border border-border p-4">
          <div className="flex items-center justify-between text-sm mb-2">
            <span className="font-medium">Avance Global</span>
            <span className="font-bold text-cyan-700">{Math.round(Number(obra.avance_global))}%</span>
          </div>
          <div className="w-full h-3 bg-gray-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-cyan-500 to-cyan-600 rounded-full transition-all"
              style={{ width: `${Math.min(Number(obra.avance_global), 100)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Obras pro: cronograma con ruta crítica, cobros, materiales con precios reales y nómina. */}
      <Link href={`/obras/${id}/pro`}
        className="inline-flex items-center gap-2 mb-4 rounded-lg bg-accent text-white px-4 py-2.5 text-sm font-medium shadow-sm hover:opacity-90">
        ⚡ Obras pro · cronograma, cobros, materiales y nómina
      </Link>

      {/* ============================================================ */}
      {/* TABS */}
      {/* ============================================================ */}
      <div className="flex gap-1 mb-6 bg-gray-100 rounded-lg p-1 overflow-x-auto">
        {TABS.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`flex-shrink-0 px-4 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
              activeTab === tab
                ? 'bg-white text-cyan-700 shadow-sm'
                : 'text-text-muted hover:text-gray-700'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Herramientas de IA de la obra: render, planos, avance, facturas, precios, proyección y gerente. */}
      {activeTab === 'Herramientas IA' && <HerramientasIA obraId={id} />}

      {/* ============================================================ */}
      {/* TAB: FASES (existing - unchanged) */}
      {/* ============================================================ */}
      {activeTab === 'Fases' && (
        <div className="space-y-3">
          {fases.map((fase) => {
            const faseConf = FASE_ESTADO_CONFIG[fase.estado] || FASE_ESTADO_CONFIG.pendiente
            const FaseIcon = faseConf.icon
            const isExpanded = expandedFase === fase.id
            const isSaving = savingFase === fase.id
            return (
              <div key={fase.id} className="bg-white rounded-xl border border-border overflow-hidden">
                <div className="p-4">
                  <div className="flex items-center gap-3">
                    <span className="w-7 h-7 rounded-full bg-cyan-50 text-cyan-700 text-xs font-bold flex items-center justify-center flex-shrink-0">
                      {fase.orden}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-medium">{fase.nombre}</h3>
                        <span className="flex items-center gap-1 text-xs" style={{ color: faseConf.color }}>
                          <FaseIcon size={12} />
                          {faseConf.label}
                        </span>
                        {isSaving && <Loader2 size={12} className="animate-spin text-cyan-600" />}
                      </div>
                      {/* Progress slider */}
                      <div className="flex items-center gap-3 mt-2">
                        <input
                          type="range"
                          min="0"
                          max="100"
                          value={fase.avance}
                          onChange={(e) => {
                            const val = Number(e.target.value)
                            setObra((prev) => {
                              if (!prev) return null
                              return {
                                ...prev,
                                obra_fases: prev.obra_fases.map((f) =>
                                  f.id === fase.id ? { ...f, avance: val } : f
                                ),
                              }
                            })
                          }}
                          onMouseUp={(e) => handleFaseUpdate(fase.id, { fase_avance: Number((e.target as HTMLInputElement).value) })}
                          onTouchEnd={(e) => handleFaseUpdate(fase.id, { fase_avance: Number((e.target as HTMLInputElement).value) })}
                          className="flex-1 h-2 accent-cyan-600"
                        />
                        <span className="text-xs font-medium w-10 text-right">{Math.round(fase.avance)}%</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <select
                        value={fase.estado}
                        onChange={(e) => handleFaseUpdate(fase.id, { fase_estado: e.target.value })}
                        className="px-2 py-1 text-xs border border-border rounded-lg focus:outline-none"
                      >
                        <option value="pendiente">Pendiente</option>
                        <option value="en_curso">En Curso</option>
                        <option value="completada">Completada</option>
                        <option value="bloqueada">Bloqueada</option>
                      </select>
                      <button
                        onClick={() => setExpandedFase(isExpanded ? null : fase.id)}
                        className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors"
                      >
                        {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                      </button>
                    </div>
                  </div>
                </div>
                {isExpanded && (
                  <div className="px-4 pb-4 pt-0 border-t border-border mt-0 pt-3 space-y-3">
                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <label className="text-xs text-text-muted block mb-1">Fecha Inicio</label>
                        <input
                          type="date"
                          value={fase.fecha_inicio || ''}
                          onChange={(e) => handleFaseUpdate(fase.id, { fase_fecha_inicio: e.target.value || null })}
                          className="w-full px-2 py-1 text-xs border border-border rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="text-xs text-text-muted block mb-1">Fin Estimada</label>
                        <input
                          type="date"
                          value={fase.fecha_fin_estimada || ''}
                          onChange={(e) => handleFaseUpdate(fase.id, { fase_fecha_fin_estimada: e.target.value || null })}
                          className="w-full px-2 py-1 text-xs border border-border rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="text-xs text-text-muted block mb-1">Fin Real</label>
                        <input
                          type="date"
                          value={fase.fecha_fin_real || ''}
                          onChange={(e) => handleFaseUpdate(fase.id, { fase_fecha_fin_real: e.target.value || null })}
                          className="w-full px-2 py-1 text-xs border border-border rounded-lg"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-xs text-text-muted block mb-1">Notas</label>
                      <textarea
                        value={fase.notas || ''}
                        onBlur={(e) => handleFaseUpdate(fase.id, { fase_notas: e.target.value || null })}
                        onChange={(e) => {
                          setObra((prev) => {
                            if (!prev) return null
                            return {
                              ...prev,
                              obra_fases: prev.obra_fases.map((f) =>
                                f.id === fase.id ? { ...f, notas: e.target.value } : f
                              ),
                            }
                          })
                        }}
                        className="w-full px-2 py-1 text-xs border border-border rounded-lg"
                        rows={2}
                        placeholder="Notas de esta fase..."
                      />
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB: BITACORA (existing + edit/delete buttons) */}
      {/* ============================================================ */}
      {activeTab === 'Bitácora' && (
        <div>
          {/* Add Entry Button */}
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <select
                value={tipoFilter}
                onChange={(e) => setTipoFilter(e.target.value)}
                className="px-3 py-2 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500/20"
              >
                <option value="all">Todos los tipos</option>
                {Object.entries(TIPO_CONFIG).map(([k, v]) => (
                  <option key={k} value={k}>{v.label}</option>
                ))}
              </select>
              <select
                value={faseFilter}
                onChange={(e) => setFaseFilter(e.target.value)}
                className="px-3 py-2 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500/20"
              >
                <option value="all">Todas las fases</option>
                {fases.map((f) => (
                  <option key={f.id} value={f.id}>{f.orden}. {f.nombre}</option>
                ))}
              </select>
            </div>
            <button
              onClick={() => setShowAddRegistro(true)}
              className="flex items-center gap-2 px-4 py-2 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700 transition-colors text-sm font-medium"
            >
              <Plus size={14} /> Agregar Registro
            </button>
          </div>

          {/* Timeline */}
          <div className="space-y-3">
            {filteredRegistros.length === 0 && (
              <div className="py-12 text-center text-text-muted text-sm">
                No hay registros en la bitacora
              </div>
            )}
            {filteredRegistros.map((reg) => {
              const tipoConf = TIPO_CONFIG[reg.tipo] || TIPO_CONFIG.nota
              const TipoIcon = tipoConf.icon
              const faseNombre = fases.find((f) => f.id === reg.fase_id)?.nombre
              return (
                <div key={reg.id} className="bg-white rounded-xl border border-border p-4 flex gap-3">
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0"
                    style={{ backgroundColor: tipoConf.color + '15', color: tipoConf.color }}
                  >
                    <TipoIcon size={14} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 text-xs text-text-muted mb-1">
                      <span style={{ color: tipoConf.color }} className="font-medium">{tipoConf.label}</span>
                      {faseNombre && <span>- {faseNombre}</span>}
                      <span>{reg.fecha}</span>
                      {reg.autor && <span>por {reg.autor}</span>}
                    </div>
                    <p className="text-sm">{reg.descripcion}</p>
                    {reg.monto && (
                      <p className="text-sm font-medium text-violet-600 mt-1">${Number(reg.monto).toLocaleString()}</p>
                    )}
                    {reg.foto_url && (
                      <img
                        src={reg.foto_url}
                        alt="Foto"
                        className="mt-2 rounded-lg max-h-40 object-cover cursor-pointer hover:opacity-90"
                        onClick={() => setLightboxUrl(reg.foto_url)}
                      />
                    )}
                  </div>
                  {/* Edit/Delete buttons for registro */}
                  <div className="flex flex-col gap-1 flex-shrink-0">
                    <button
                      onClick={() => openEditRegistro(reg)}
                      className="p-1.5 text-gray-400 hover:text-cyan-600 hover:bg-cyan-50 rounded-lg transition-colors"
                      title="Editar"
                    >
                      <Pencil size={13} />
                    </button>
                    <button
                      onClick={() => handleDeleteRegistro(reg.id)}
                      disabled={deletingRegistro === reg.id}
                      className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      title="Eliminar"
                    >
                      {deletingRegistro === reg.id ? <Loader2 size={13} className="animate-spin" /> : <Trash2 size={13} />}
                    </button>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Add Registro Modal */}
          {showAddRegistro && (
            <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl w-full max-w-md">
                <div className="flex items-center justify-between p-5 border-b border-border">
                  <h2 className="text-lg font-bold">Nuevo Registro</h2>
                  <button onClick={() => setShowAddRegistro(false)} className="p-1 hover:bg-gray-100 rounded-lg">
                    <X size={20} />
                  </button>
                </div>
                <div className="p-5 space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-medium text-text-muted mb-1 block">Tipo</label>
                      <select
                        value={regForm.tipo}
                        onChange={(e) => setRegForm({ ...regForm, tipo: e.target.value })}
                        className="w-full px-3 py-2 text-sm border border-border rounded-lg"
                      >
                        {Object.entries(TIPO_CONFIG).map(([k, v]) => (
                          <option key={k} value={k}>{v.label}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-text-muted mb-1 block">Fase (opcional)</label>
                      <select
                        value={regForm.fase_id}
                        onChange={(e) => setRegForm({ ...regForm, fase_id: e.target.value })}
                        className="w-full px-3 py-2 text-sm border border-border rounded-lg"
                      >
                        <option value="">General</option>
                        {fases.map((f) => (
                          <option key={f.id} value={f.id}>{f.orden}. {f.nombre}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-text-muted mb-1 block">Descripción *</label>
                    <textarea
                      value={regForm.descripcion}
                      onChange={(e) => setRegForm({ ...regForm, descripcion: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-border rounded-lg"
                      rows={3}
                      placeholder="Describe el registro..."
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-text-muted mb-1 block">URL de Foto (opcional)</label>
                    <input
                      type="url"
                      value={regForm.foto_url}
                      onChange={(e) => setRegForm({ ...regForm, foto_url: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-border rounded-lg"
                      placeholder="https://..."
                    />
                  </div>
                  {(regForm.tipo === 'gasto' || regForm.tipo === 'material') && (
                    <div>
                      <label className="text-xs font-medium text-text-muted mb-1 block">Monto ($)</label>
                      <input
                        type="number"
                        value={regForm.monto}
                        onChange={(e) => setRegForm({ ...regForm, monto: e.target.value })}
                        className="w-full px-3 py-2 text-sm border border-border rounded-lg"
                        placeholder="0.00"
                      />
                    </div>
                  )}
                  <div>
                    <label className="text-xs font-medium text-text-muted mb-1 block">Fecha</label>
                    <input
                      type="date"
                      value={regForm.fecha}
                      onChange={(e) => setRegForm({ ...regForm, fecha: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-border rounded-lg"
                    />
                  </div>
                </div>
                <div className="flex items-center justify-end gap-3 p-5 border-t border-border">
                  <button
                    onClick={() => setShowAddRegistro(false)}
                    className="px-4 py-2 text-sm text-text-muted hover:text-gray-700"
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={handleAddRegistro}
                    disabled={!regForm.descripcion.trim() || addingRegistro}
                    className="flex items-center gap-2 px-4 py-2 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700 disabled:opacity-50 text-sm font-medium"
                  >
                    {addingRegistro && <Loader2 size={14} className="animate-spin" />}
                    Guardar
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Edit Registro Modal */}
          {editingRegistro && (
            <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl w-full max-w-md">
                <div className="flex items-center justify-between p-5 border-b border-border">
                  <h2 className="text-lg font-bold">Editar Registro</h2>
                  <button onClick={() => setEditingRegistro(null)} className="p-1 hover:bg-gray-100 rounded-lg">
                    <X size={20} />
                  </button>
                </div>
                <div className="p-5 space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-medium text-text-muted mb-1 block">Tipo</label>
                      <select
                        value={editRegForm.tipo}
                        onChange={(e) => setEditRegForm({ ...editRegForm, tipo: e.target.value })}
                        className="w-full px-3 py-2 text-sm border border-border rounded-lg"
                      >
                        {Object.entries(TIPO_CONFIG).map(([k, v]) => (
                          <option key={k} value={k}>{v.label}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-text-muted mb-1 block">Fase</label>
                      <select
                        value={editRegForm.fase_id}
                        onChange={(e) => setEditRegForm({ ...editRegForm, fase_id: e.target.value })}
                        className="w-full px-3 py-2 text-sm border border-border rounded-lg"
                      >
                        <option value="">General</option>
                        {fases.map((f) => (
                          <option key={f.id} value={f.id}>{f.orden}. {f.nombre}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-text-muted mb-1 block">Descripción *</label>
                    <textarea
                      value={editRegForm.descripcion}
                      onChange={(e) => setEditRegForm({ ...editRegForm, descripcion: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-border rounded-lg"
                      rows={3}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-text-muted mb-1 block">URL de Foto</label>
                    <input
                      type="url"
                      value={editRegForm.foto_url}
                      onChange={(e) => setEditRegForm({ ...editRegForm, foto_url: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-border rounded-lg"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-medium text-text-muted mb-1 block">Monto ($)</label>
                      <input
                        type="number"
                        value={editRegForm.monto}
                        onChange={(e) => setEditRegForm({ ...editRegForm, monto: e.target.value })}
                        className="w-full px-3 py-2 text-sm border border-border rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-text-muted mb-1 block">Fecha</label>
                      <input
                        type="date"
                        value={editRegForm.fecha}
                        onChange={(e) => setEditRegForm({ ...editRegForm, fecha: e.target.value })}
                        className="w-full px-3 py-2 text-sm border border-border rounded-lg"
                      />
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-end gap-3 p-5 border-t border-border">
                  <button onClick={() => setEditingRegistro(null)} className="px-4 py-2 text-sm text-text-muted hover:text-gray-700">
                    Cancelar
                  </button>
                  <button
                    onClick={handleSaveRegistro}
                    disabled={!editRegForm.descripcion.trim() || savingRegistro}
                    className="flex items-center gap-2 px-4 py-2 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700 disabled:opacity-50 text-sm font-medium"
                  >
                    {savingRegistro && <Loader2 size={14} className="animate-spin" />}
                    Guardar
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB: PRESUPUESTO (existing - unchanged) */}
      {/* ============================================================ */}
      {activeTab === 'Presupuesto' && (
        <div className="space-y-4">
          {/* Budget comparison cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white rounded-xl border border-border p-5">
              <p className="text-xs text-text-muted uppercase tracking-wide mb-1">Presupuesto Preliminar</p>
              <p className="text-2xl font-bold">${presupPrelim.toLocaleString()}</p>
            </div>
            <div className="bg-white rounded-xl border border-border p-5">
              <p className="text-xs text-text-muted uppercase tracking-wide mb-1">Presupuesto Definitivo</p>
              <p className="text-2xl font-bold">${presupDef.toLocaleString()}</p>
              {presupPrelim > 0 && presupDef > 0 && (
                <p className={`text-xs mt-1 ${presupDef > presupPrelim ? 'text-red-500' : 'text-green-500'}`}>
                  {presupDef > presupPrelim ? '+' : ''}${(presupDef - presupPrelim).toLocaleString()} vs preliminar
                </p>
              )}
            </div>
            <div className="bg-white rounded-xl border border-border p-5">
              <p className="text-xs text-text-muted uppercase tracking-wide mb-1">Total Gastos Registrados</p>
              <p className="text-2xl font-bold">${stats.total_gastos.toLocaleString()}</p>
              {presupActivo > 0 && (
                <p className={`text-xs mt-1 ${porcentajeGasto > 100 ? 'text-red-500 font-medium' : porcentajeGasto > 80 ? 'text-amber-500' : 'text-green-500'}`}>
                  {porcentajeGasto}% del presupuesto
                </p>
              )}
            </div>
          </div>

          {/* Budget bar */}
          {presupActivo > 0 && (
            <div className="bg-white rounded-xl border border-border p-5">
              <div className="flex items-center justify-between text-sm mb-2">
                <span className="font-medium">Ejecucion Presupuestaria</span>
                <span className={`font-bold ${porcentajeGasto > 100 ? 'text-red-600' : 'text-cyan-700'}`}>
                  ${stats.total_gastos.toLocaleString()} / ${presupActivo.toLocaleString()}
                </span>
              </div>
              <div className="w-full h-4 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${porcentajeGasto > 100 ? 'bg-red-500' : porcentajeGasto > 80 ? 'bg-amber-500' : 'bg-cyan-500'}`}
                  style={{ width: `${Math.min(porcentajeGasto, 100)}%` }}
                />
              </div>
              {diferenciaPresup > 0 && (
                <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-sm text-red-700">
                  <AlertTriangle size={16} />
                  <span>Presupuesto excedido en <strong>${diferenciaPresup.toLocaleString()}</strong></span>
                </div>
              )}
            </div>
          )}

          {/* Gasto entries */}
          <div className="bg-white rounded-xl border border-border">
            <div className="p-4 border-b border-border">
              <h3 className="text-sm font-medium">Detalle de Gastos</h3>
            </div>
            <div className="divide-y divide-border">
              {registros.filter((r) => r.tipo === 'gasto').length === 0 && (
                <div className="p-8 text-center text-sm text-text-muted">
                  No hay gastos registrados
                </div>
              )}
              {registros.filter((r) => r.tipo === 'gasto').map((r) => (
                <div key={r.id} className="p-4 flex items-center justify-between">
                  <div>
                    <p className="text-sm">{r.descripcion}</p>
                    <p className="text-xs text-text-muted">{r.fecha} {r.autor && `- ${r.autor}`}</p>
                  </div>
                  <span className="text-sm font-medium text-violet-600">${Number(r.monto || 0).toLocaleString()}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB: FOTOS (existing - unchanged) */}
      {/* ============================================================ */}
      {activeTab === 'Fotos' && (
        <div>
          {fotos.length === 0 && (
            <div className="py-16 text-center text-text-muted text-sm">
              <Image className="mx-auto mb-3 text-gray-300" size={48} />
              <p>No hay fotos registradas</p>
              <p className="text-xs mt-1">Agrega registros con URL de foto desde la Bitacora</p>
            </div>
          )}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {fotos.map((r) => (
              <div key={r.id} className="group relative">
                <img
                  src={r.foto_url!}
                  alt={r.descripcion}
                  className="w-full h-48 object-cover rounded-xl cursor-pointer hover:opacity-90 transition-opacity"
                  onClick={() => setLightboxUrl(r.foto_url)}
                />
                <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent rounded-b-xl p-3">
                  <p className="text-xs text-white truncate">{r.descripcion}</p>
                  <p className="text-xs text-white/70">{r.fecha}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB: PLANOS (Documentos) - NEW */}
      {/* ============================================================ */}
      {activeTab === 'Planos y Docs' && (
        <div>
          {/* Actions bar */}
          <div className="flex items-center justify-between mb-4">
            <select
              value={docTipoFilter}
              onChange={(e) => setDocTipoFilter(e.target.value)}
              className="px-3 py-2 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500/20"
            >
              <option value="">Todos los tipos</option>
              {DOCUMENTO_TIPOS.map((t) => (
                <option key={t} value={t}>{DOCUMENTO_TIPO_LABELS[t] || t}</option>
              ))}
            </select>
            <div className="flex items-center gap-2">
              <button
                onClick={() => { setShowSketch(true); setSketchInitial(undefined); setEditingSketchId(null) }}
                className="flex items-center gap-2 px-4 py-2 bg-violet-600 text-white rounded-lg hover:bg-violet-700 transition-colors text-sm font-medium"
              >
                <Pencil size={14} /> Nuevo Boceto
              </button>
              <button
                onClick={() => setShowAddDoc(true)}
                className="flex items-center gap-2 px-4 py-2 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700 transition-colors text-sm font-medium"
              >
                <Plus size={14} /> Subir Documento
              </button>
            </div>
          </div>

          {/* Documents list */}
          {loadingDocs && (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="animate-spin text-cyan-600" size={24} />
            </div>
          )}
          {!loadingDocs && documentos.length === 0 && (
            <div className="py-16 text-center text-text-muted text-sm">
              <FileText className="mx-auto mb-3 text-gray-300" size={48} />
              <p>No hay documentos registrados</p>
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {documentos.map((doc) => (
              <div key={doc.id} className="bg-white rounded-xl border border-border p-4">
                {/* Thumbnail for sketch types */}
                {(doc.tipo === 'boceto' || doc.tipo === 'sketch_canvas') && doc.canvas_data && (
                  <div className="mb-3 rounded-lg overflow-hidden bg-gray-50 border border-border">
                    <img
                      src={doc.canvas_data}
                      alt={doc.nombre}
                      className="w-full h-32 object-contain cursor-pointer hover:opacity-90"
                      onClick={() => setLightboxUrl(doc.canvas_data)}
                    />
                  </div>
                )}
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <h4 className="text-sm font-medium truncate">{doc.nombre}</h4>
                    <div className="flex items-center gap-2 mt-1">
                      {doc.tipo && (
                        <span className="text-xs px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-600 font-medium">
                          {DOCUMENTO_TIPO_LABELS[doc.tipo] || doc.tipo}
                        </span>
                      )}
                      <span className="text-xs text-text-muted">v{doc.version}</span>
                    </div>
                    {doc.notas && <p className="text-xs text-text-muted mt-1 line-clamp-2">{doc.notas}</p>}
                    <p className="text-xs text-text-muted mt-1">{doc.created_at ? new Date(doc.created_at).toLocaleDateString('es-EC') : ''}</p>
                  </div>
                  <div className="flex items-center gap-1 ml-2 flex-shrink-0">
                    {doc.url && (
                      <a href={doc.url} target="_blank" rel="noopener noreferrer" className="p-1.5 text-gray-400 hover:text-cyan-600 hover:bg-cyan-50 rounded-lg transition-colors" title="Ver documento">
                        <Eye size={13} />
                      </a>
                    )}
                    {doc.tipo === 'sketch_canvas' && doc.canvas_data && (
                      <button onClick={() => openEditSketch(doc)} className="p-1.5 text-gray-400 hover:text-violet-600 hover:bg-violet-50 rounded-lg transition-colors" title="Editar boceto">
                        <Pencil size={13} />
                      </button>
                    )}
                    <button onClick={() => handleDeleteDocumento(doc.id)} className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors" title="Eliminar">
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Add Document Modal */}
          {showAddDoc && (
            <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl w-full max-w-lg">
                <div className="flex items-center justify-between p-5 border-b border-border">
                  <h2 className="text-lg font-bold">Subir Documento</h2>
                  <button onClick={() => setShowAddDoc(false)} className="p-1 hover:bg-gray-100 rounded-lg"><X size={20} /></button>
                </div>
                <div className="p-5 space-y-4">
                  <div>
                    <label className="text-xs font-medium text-text-muted mb-1 block">Nombre *</label>
                    <input type="text" value={docForm.nombre} onChange={(e) => setDocForm({ ...docForm, nombre: e.target.value })} className="w-full px-3 py-2 text-sm border border-border rounded-lg" placeholder="Nombre del documento" />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-text-muted mb-1 block">Tipo</label>
                    <select value={docForm.tipo} onChange={(e) => setDocForm({ ...docForm, tipo: e.target.value })} className="w-full px-3 py-2 text-sm border border-border rounded-lg">
                      {DOCUMENTO_TIPOS.map((t) => (
                        <option key={t} value={t}>{DOCUMENTO_TIPO_LABELS[t] || t}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-text-muted mb-1 block">URL del Documento</label>
                    <input type="url" value={docForm.url} onChange={(e) => setDocForm({ ...docForm, url: e.target.value })} className="w-full px-3 py-2 text-sm border border-border rounded-lg" placeholder="https://..." />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-text-muted mb-1 block">Notas</label>
                    <textarea value={docForm.notas} onChange={(e) => setDocForm({ ...docForm, notas: e.target.value })} className="w-full px-3 py-2 text-sm border border-border rounded-lg" rows={2} placeholder="Notas adicionales..." />
                  </div>
                </div>
                <div className="flex items-center justify-end gap-3 p-5 border-t border-border">
                  <button onClick={() => setShowAddDoc(false)} className="px-4 py-2 text-sm text-text-muted hover:text-gray-700">Cancelar</button>
                  <button onClick={handleAddDocumento} disabled={!docForm.nombre.trim() || addingDoc} className="flex items-center gap-2 px-4 py-2 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700 disabled:opacity-50 text-sm font-medium">
                    {addingDoc && <Loader2 size={14} className="animate-spin" />}
                    Guardar
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Sketch Canvas Full-Screen Modal */}
          {showSketch && (
            <div className="fixed inset-0 bg-white z-50 flex flex-col">
              <div className="flex items-center justify-between p-4 border-b border-border">
                <h2 className="text-lg font-bold">{editingSketchId ? 'Editar Boceto' : 'Nuevo Boceto'}</h2>
                <button onClick={() => { setShowSketch(false); setSketchInitial(undefined); setEditingSketchId(null) }} className="p-2 hover:bg-gray-100 rounded-lg">
                  <X size={20} />
                </button>
              </div>
              <div className="flex-1 p-4 overflow-auto">
                <SketchCanvas
                  height={Math.max(500, typeof window !== 'undefined' ? window.innerHeight - 160 : 500)}
                  initialImage={sketchInitial}
                  onSave={handleSketchSave}
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB: PROVEEDORES - NEW */}
      {/* ============================================================ */}
      {activeTab === 'Proveedores' && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-medium text-text-muted">{proveedores.length} proveedores</h3>
            <button onClick={openAddProv} className="flex items-center gap-2 px-4 py-2 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700 transition-colors text-sm font-medium">
              <Plus size={14} /> Agregar Proveedor
            </button>
          </div>

          {loadingProvs && (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="animate-spin text-cyan-600" size={24} />
            </div>
          )}
          {!loadingProvs && proveedores.length === 0 && (
            <div className="py-16 text-center text-text-muted text-sm">
              <Users className="mx-auto mb-3 text-gray-300" size={48} />
              <p>No hay proveedores registrados</p>
            </div>
          )}

          {!loadingProvs && proveedores.length > 0 && (
            <div className="bg-white rounded-xl border border-border overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-text-muted uppercase">Nombre</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-text-muted uppercase">RUC</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-text-muted uppercase">Rubro</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-text-muted uppercase">Teléfono</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-text-muted uppercase">Email</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-text-muted uppercase">Estado</th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-text-muted uppercase">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {proveedores.map((prov) => (
                      <tr key={prov.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3 font-medium">{prov.nombre}</td>
                        <td className="px-4 py-3 text-text-muted">{prov.ruc || '-'}</td>
                        <td className="px-4 py-3">
                          <span className="text-xs px-2 py-0.5 rounded-full bg-amber-50 text-amber-700">{(prov.rubro && RUBRO_LABELS[prov.rubro]) || prov.rubro || '-'}</span>
                        </td>
                        <td className="px-4 py-3 text-text-muted">{prov.telefono || '-'}</td>
                        <td className="px-4 py-3 text-text-muted">{prov.email || '-'}</td>
                        <td className="px-4 py-3">
                          <span className={`text-xs px-2 py-0.5 rounded-full ${prov.estado === 'activo' ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                            {prov.estado}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button onClick={() => openEditProv(prov)} className="p-1.5 text-gray-400 hover:text-cyan-600 hover:bg-cyan-50 rounded-lg" title="Editar">
                              <Pencil size={13} />
                            </button>
                            <button onClick={() => handleDeleteProv(prov.id)} className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg" title="Eliminar">
                              <Trash2 size={13} />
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

          {/* Add/Edit Proveedor Modal */}
          {showAddProv && (
            <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl w-full max-w-lg">
                <div className="flex items-center justify-between p-5 border-b border-border">
                  <h2 className="text-lg font-bold">{editingProv ? 'Editar Proveedor' : 'Nuevo Proveedor'}</h2>
                  <button onClick={() => { setShowAddProv(false); setEditingProv(null) }} className="p-1 hover:bg-gray-100 rounded-lg"><X size={20} /></button>
                </div>
                <div className="p-5 space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-medium text-text-muted mb-1 block">Nombre *</label>
                      <input type="text" value={provForm.nombre} onChange={(e) => setProvForm({ ...provForm, nombre: e.target.value })} className="w-full px-3 py-2 text-sm border border-border rounded-lg" placeholder="Nombre del proveedor" />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-text-muted mb-1 block">RUC</label>
                      <input type="text" value={provForm.ruc} onChange={(e) => setProvForm({ ...provForm, ruc: e.target.value })} className="w-full px-3 py-2 text-sm border border-border rounded-lg" placeholder="RUC" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-medium text-text-muted mb-1 block">Teléfono</label>
                      <input type="tel" value={provForm.telefono} onChange={(e) => setProvForm({ ...provForm, telefono: e.target.value })} className="w-full px-3 py-2 text-sm border border-border rounded-lg" />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-text-muted mb-1 block">Email</label>
                      <input type="email" value={provForm.email} onChange={(e) => setProvForm({ ...provForm, email: e.target.value })} className="w-full px-3 py-2 text-sm border border-border rounded-lg" />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-text-muted mb-1 block">Rubro</label>
                    <select value={provForm.rubro} onChange={(e) => setProvForm({ ...provForm, rubro: e.target.value })} className="w-full px-3 py-2 text-sm border border-border rounded-lg">
                      {RUBRO_OPTIONS.map((r) => (
                        <option key={r} value={r}>{RUBRO_LABELS[r] || r}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-text-muted mb-1 block">Dirección</label>
                    <input type="text" value={provForm.direccion} onChange={(e) => setProvForm({ ...provForm, direccion: e.target.value })} className="w-full px-3 py-2 text-sm border border-border rounded-lg" />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-text-muted mb-1 block">Notas</label>
                    <textarea value={provForm.notas} onChange={(e) => setProvForm({ ...provForm, notas: e.target.value })} className="w-full px-3 py-2 text-sm border border-border rounded-lg" rows={2} />
                  </div>
                </div>
                <div className="flex items-center justify-end gap-3 p-5 border-t border-border">
                  <button onClick={() => { setShowAddProv(false); setEditingProv(null) }} className="px-4 py-2 text-sm text-text-muted hover:text-gray-700">Cancelar</button>
                  <button onClick={handleSaveProv} disabled={!provForm.nombre.trim() || addingProv} className="flex items-center gap-2 px-4 py-2 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700 disabled:opacity-50 text-sm font-medium">
                    {addingProv && <Loader2 size={14} className="animate-spin" />}
                    Guardar
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB: ENTREGAS - NEW */}
      {/* ============================================================ */}
      {activeTab === 'Entregas' && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <select
              value={entregaEstadoFilter}
              onChange={(e) => setEntregaEstadoFilter(e.target.value)}
              className="px-3 py-2 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500/20"
            >
              <option value="">Todos los estados</option>
              {Object.entries(ENTREGA_ESTADO_CONFIG).map(([k, v]) => (
                <option key={k} value={k}>{v.label}</option>
              ))}
            </select>
            <button onClick={openAddEntrega} className="flex items-center gap-2 px-4 py-2 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700 transition-colors text-sm font-medium">
              <Plus size={14} /> Nueva Entrega
            </button>
          </div>

          {loadingEntregas && (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="animate-spin text-cyan-600" size={24} />
            </div>
          )}
          {!loadingEntregas && entregas.length === 0 && (
            <div className="py-16 text-center text-text-muted text-sm">
              <Truck className="mx-auto mb-3 text-gray-300" size={48} />
              <p>No hay entregas registradas</p>
            </div>
          )}

          {!loadingEntregas && entregas.length > 0 && (
            <div className="bg-white rounded-xl border border-border overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-text-muted uppercase">Material</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-text-muted uppercase">Cantidad</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-text-muted uppercase">Proveedor</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-text-muted uppercase">Programada</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-text-muted uppercase">Entrega</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-text-muted uppercase">Estado</th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-text-muted uppercase">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {entregas.map((ent) => {
                      const entConf = ENTREGA_ESTADO_CONFIG[ent.estado] || ENTREGA_ESTADO_CONFIG.pendiente
                      return (
                        <tr key={ent.id} className="hover:bg-gray-50">
                          <td className="px-4 py-3 font-medium">{ent.material}</td>
                          <td className="px-4 py-3 text-text-muted">{ent.cantidad || '-'}</td>
                          <td className="px-4 py-3 text-text-muted">{ent.proveedor_nombre || getProveedorNombre(ent.proveedor_id)}</td>
                          <td className="px-4 py-3 text-text-muted">{ent.fecha_programada || '-'}</td>
                          <td className="px-4 py-3 text-text-muted">{ent.fecha_entrega || '-'}</td>
                          <td className="px-4 py-3">
                            <span className="text-xs px-2 py-0.5 rounded-full font-medium" style={{ backgroundColor: entConf.bg, color: entConf.color }}>
                              {entConf.label}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <button onClick={() => openEditEntrega(ent)} className="p-1.5 text-gray-400 hover:text-cyan-600 hover:bg-cyan-50 rounded-lg" title="Editar">
                                <Pencil size={13} />
                              </button>
                              <button onClick={() => handleDeleteEntrega(ent.id)} className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg" title="Eliminar">
                                <Trash2 size={13} />
                              </button>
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

          {/* Add/Edit Entrega Modal */}
          {showAddEntrega && (
            <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl w-full max-w-lg">
                <div className="flex items-center justify-between p-5 border-b border-border">
                  <h2 className="text-lg font-bold">{editingEntrega ? 'Editar Entrega' : 'Nueva Entrega'}</h2>
                  <button onClick={() => { setShowAddEntrega(false); setEditingEntrega(null) }} className="p-1 hover:bg-gray-100 rounded-lg"><X size={20} /></button>
                </div>
                <div className="p-5 space-y-4">
                  <div>
                    <label className="text-xs font-medium text-text-muted mb-1 block">Material *</label>
                    <input type="text" value={entregaForm.material} onChange={(e) => setEntregaForm({ ...entregaForm, material: e.target.value })} className="w-full px-3 py-2 text-sm border border-border rounded-lg" placeholder="Ej: Cemento Holcim" />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-medium text-text-muted mb-1 block">Cantidad</label>
                      <input type="number" value={entregaForm.cantidad} onChange={(e) => setEntregaForm({ ...entregaForm, cantidad: e.target.value })} className="w-full px-3 py-2 text-sm border border-border rounded-lg" />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-text-muted mb-1 block">Estado</label>
                      <select value={entregaForm.estado} onChange={(e) => setEntregaForm({ ...entregaForm, estado: e.target.value })} className="w-full px-3 py-2 text-sm border border-border rounded-lg">
                        {Object.entries(ENTREGA_ESTADO_CONFIG).map(([k, v]) => (
                          <option key={k} value={k}>{v.label}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-medium text-text-muted mb-1 block">Proveedor</label>
                      <select value={entregaForm.proveedor_id} onChange={(e) => setEntregaForm({ ...entregaForm, proveedor_id: e.target.value })} className="w-full px-3 py-2 text-sm border border-border rounded-lg">
                        <option value="">Sin proveedor</option>
                        {proveedores.map((p) => (
                          <option key={p.id} value={p.id}>{p.nombre}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-text-muted mb-1 block">Fase</label>
                      <select value={entregaForm.fase_id} onChange={(e) => setEntregaForm({ ...entregaForm, fase_id: e.target.value })} className="w-full px-3 py-2 text-sm border border-border rounded-lg">
                        <option value="">General</option>
                        {fases.map((f) => (
                          <option key={f.id} value={f.id}>{f.orden}. {f.nombre}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-medium text-text-muted mb-1 block">Fecha Programada</label>
                      <input type="date" value={entregaForm.fecha_programada} onChange={(e) => setEntregaForm({ ...entregaForm, fecha_programada: e.target.value })} className="w-full px-3 py-2 text-sm border border-border rounded-lg" />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-text-muted mb-1 block">Fecha Entrega</label>
                      <input type="date" value={entregaForm.fecha_entrega} onChange={(e) => setEntregaForm({ ...entregaForm, fecha_entrega: e.target.value })} className="w-full px-3 py-2 text-sm border border-border rounded-lg" />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-text-muted mb-1 block">Notas</label>
                    <textarea value={entregaForm.notas} onChange={(e) => setEntregaForm({ ...entregaForm, notas: e.target.value })} className="w-full px-3 py-2 text-sm border border-border rounded-lg" rows={2} />
                  </div>
                </div>
                <div className="flex items-center justify-end gap-3 p-5 border-t border-border">
                  <button onClick={() => { setShowAddEntrega(false); setEditingEntrega(null) }} className="px-4 py-2 text-sm text-text-muted hover:text-gray-700">Cancelar</button>
                  <button onClick={handleSaveEntrega} disabled={!entregaForm.material.trim() || addingEntrega} className="flex items-center gap-2 px-4 py-2 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700 disabled:opacity-50 text-sm font-medium">
                    {addingEntrega && <Loader2 size={14} className="animate-spin" />}
                    Guardar
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB: PAGOS - NEW */}
      {/* ============================================================ */}
      {activeTab === 'Pagos' && (
        <div>
          {/* Summary cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
            <div className="bg-white rounded-xl border border-green-200 p-5">
              <p className="text-xs text-text-muted uppercase tracking-wide mb-1">Total Pagado</p>
              <p className="text-2xl font-bold text-green-600">${pagosSummary.total_pagado.toLocaleString()}</p>
            </div>
            <div className="bg-white rounded-xl border border-yellow-200 p-5">
              <p className="text-xs text-text-muted uppercase tracking-wide mb-1">Total Pendiente</p>
              <p className="text-2xl font-bold text-yellow-600">${pagosSummary.total_pendiente.toLocaleString()}</p>
            </div>
            <div className="bg-white rounded-xl border border-red-200 p-5">
              <p className="text-xs text-text-muted uppercase tracking-wide mb-1">Total Vencido</p>
              <p className="text-2xl font-bold text-red-600">${pagosSummary.total_vencido.toLocaleString()}</p>
            </div>
          </div>

          <div className="flex items-center justify-between mb-4">
            <select
              value={pagoEstadoFilter}
              onChange={(e) => setPagoEstadoFilter(e.target.value)}
              className="px-3 py-2 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500/20"
            >
              <option value="">Todos los estados</option>
              {Object.entries(PAGO_ESTADO_CONFIG).map(([k, v]) => (
                <option key={k} value={k}>{v.label}</option>
              ))}
            </select>
            <button onClick={openAddPago} className="flex items-center gap-2 px-4 py-2 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700 transition-colors text-sm font-medium">
              <Plus size={14} /> Nuevo Pago
            </button>
          </div>

          {loadingPagos && (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="animate-spin text-cyan-600" size={24} />
            </div>
          )}
          {!loadingPagos && pagos.length === 0 && (
            <div className="py-16 text-center text-text-muted text-sm">
              <CreditCard className="mx-auto mb-3 text-gray-300" size={48} />
              <p>No hay pagos registrados</p>
            </div>
          )}

          {!loadingPagos && pagos.length > 0 && (
            <div className="bg-white rounded-xl border border-border overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-text-muted uppercase">Concepto</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-text-muted uppercase">Proveedor</th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-text-muted uppercase">Monto</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-text-muted uppercase">Fecha</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-text-muted uppercase">Vencimiento</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-text-muted uppercase">Método</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-text-muted uppercase">Factura</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-text-muted uppercase">Estado</th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-text-muted uppercase">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {pagos.map((pago) => {
                      const pagoConf = PAGO_ESTADO_CONFIG[pago.estado] || PAGO_ESTADO_CONFIG.pendiente
                      return (
                        <tr key={pago.id} className="hover:bg-gray-50">
                          <td className="px-4 py-3 font-medium">{pago.concepto}</td>
                          <td className="px-4 py-3 text-text-muted">{pago.proveedor_nombre || getProveedorNombre(pago.proveedor_id)}</td>
                          <td className="px-4 py-3 text-right font-medium">${Number(pago.monto).toLocaleString()}</td>
                          <td className="px-4 py-3 text-text-muted">{pago.fecha || '-'}</td>
                          <td className="px-4 py-3 text-text-muted">{pago.fecha_vencimiento || '-'}</td>
                          <td className="px-4 py-3 text-text-muted capitalize">{pago.metodo_pago || '-'}</td>
                          <td className="px-4 py-3 text-text-muted">{pago.nro_factura || '-'}</td>
                          <td className="px-4 py-3">
                            <span className="text-xs px-2 py-0.5 rounded-full font-medium" style={{ backgroundColor: pagoConf.bg, color: pagoConf.color }}>
                              {pagoConf.label}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <button onClick={() => openEditPago(pago)} className="p-1.5 text-gray-400 hover:text-cyan-600 hover:bg-cyan-50 rounded-lg" title="Editar">
                                <Pencil size={13} />
                              </button>
                              <button onClick={() => handleDeletePago(pago.id)} className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg" title="Eliminar">
                                <Trash2 size={13} />
                              </button>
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

          {/* Add/Edit Pago Modal */}
          {showAddPago && (
            <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl w-full max-w-2xl">
                <div className="flex items-center justify-between p-5 border-b border-border">
                  <h2 className="text-lg font-bold">{editingPago ? 'Editar Pago' : 'Nuevo Pago'}</h2>
                  <button onClick={() => { setShowAddPago(false); setEditingPago(null) }} className="p-1 hover:bg-gray-100 rounded-lg"><X size={20} /></button>
                </div>
                <div className="p-5 space-y-4">
                  <div>
                    <label className="text-xs font-medium text-text-muted mb-1 block">Concepto *</label>
                    <input type="text" value={pagoForm.concepto} onChange={(e) => setPagoForm({ ...pagoForm, concepto: e.target.value })} className="w-full px-3 py-2 text-sm border border-border rounded-lg" placeholder="Concepto del pago" />
                  </div>
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <label className="text-xs font-medium text-text-muted mb-1 block">Proveedor</label>
                      <select value={pagoForm.proveedor_id} onChange={(e) => setPagoForm({ ...pagoForm, proveedor_id: e.target.value })} className="w-full px-3 py-2 text-sm border border-border rounded-lg">
                        <option value="">Sin proveedor</option>
                        {proveedores.map((p) => (
                          <option key={p.id} value={p.id}>{p.nombre}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-text-muted mb-1 block">Monto ($) *</label>
                      <input type="number" value={pagoForm.monto} onChange={(e) => setPagoForm({ ...pagoForm, monto: e.target.value })} className="w-full px-3 py-2 text-sm border border-border rounded-lg" placeholder="0.00" />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-text-muted mb-1 block">Estado</label>
                      <select value={pagoForm.estado} onChange={(e) => setPagoForm({ ...pagoForm, estado: e.target.value })} className="w-full px-3 py-2 text-sm border border-border rounded-lg">
                        {Object.entries(PAGO_ESTADO_CONFIG).map(([k, v]) => (
                          <option key={k} value={k}>{v.label}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-medium text-text-muted mb-1 block">Fecha</label>
                      <input type="date" value={pagoForm.fecha} onChange={(e) => setPagoForm({ ...pagoForm, fecha: e.target.value })} className="w-full px-3 py-2 text-sm border border-border rounded-lg" />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-text-muted mb-1 block">Fecha Vencimiento</label>
                      <input type="date" value={pagoForm.fecha_vencimiento} onChange={(e) => setPagoForm({ ...pagoForm, fecha_vencimiento: e.target.value })} className="w-full px-3 py-2 text-sm border border-border rounded-lg" />
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <label className="text-xs font-medium text-text-muted mb-1 block">Método de Pago</label>
                      <select value={pagoForm.metodo_pago} onChange={(e) => setPagoForm({ ...pagoForm, metodo_pago: e.target.value })} className="w-full px-3 py-2 text-sm border border-border rounded-lg">
                        {METODO_PAGO_OPTIONS.map((m) => (
                          <option key={m} value={m} className="capitalize">{m}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-text-muted mb-1 block">Nro. Factura</label>
                      <input type="text" value={pagoForm.nro_factura} onChange={(e) => setPagoForm({ ...pagoForm, nro_factura: e.target.value })} className="w-full px-3 py-2 text-sm border border-border rounded-lg" />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-text-muted mb-1 block">URL Comprobante</label>
                      <input type="url" value={pagoForm.comprobante_url} onChange={(e) => setPagoForm({ ...pagoForm, comprobante_url: e.target.value })} className="w-full px-3 py-2 text-sm border border-border rounded-lg" placeholder="https://..." />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-text-muted mb-1 block">Notas</label>
                    <textarea value={pagoForm.notas} onChange={(e) => setPagoForm({ ...pagoForm, notas: e.target.value })} className="w-full px-3 py-2 text-sm border border-border rounded-lg" rows={2} />
                  </div>
                </div>
                <div className="flex items-center justify-end gap-3 p-5 border-t border-border">
                  <button onClick={() => { setShowAddPago(false); setEditingPago(null) }} className="px-4 py-2 text-sm text-text-muted hover:text-gray-700">Cancelar</button>
                  <button onClick={handleSavePago} disabled={!pagoForm.concepto.trim() || addingPago} className="flex items-center gap-2 px-4 py-2 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700 disabled:opacity-50 text-sm font-medium">
                    {addingPago && <Loader2 size={14} className="animate-spin" />}
                    Guardar
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB: PERSONAL - NEW */}
      {/* ============================================================ */}
      {activeTab === 'Personal' && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-medium text-text-muted">{personal.length} trabajadores</h3>
            <button onClick={openAddPersonal} className="flex items-center gap-2 px-4 py-2 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700 transition-colors text-sm font-medium">
              <Plus size={14} /> Agregar Personal
            </button>
          </div>

          {loadingPersonal && (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="animate-spin text-cyan-600" size={24} />
            </div>
          )}
          {!loadingPersonal && personal.length === 0 && (
            <div className="py-16 text-center text-text-muted text-sm">
              <HardHat className="mx-auto mb-3 text-gray-300" size={48} />
              <p>No hay personal registrado</p>
            </div>
          )}

          {!loadingPersonal && personal.length > 0 && (
            <>
              {/* Workers Table */}
              <div className="bg-white rounded-xl border border-border overflow-hidden mb-6">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-medium text-text-muted uppercase">Nombre</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-text-muted uppercase">Rol</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-text-muted uppercase">Teléfono</th>
                        <th className="px-4 py-3 text-right text-xs font-medium text-text-muted uppercase">Costo/Dia</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-text-muted uppercase">Estado</th>
                        <th className="px-4 py-3 text-right text-xs font-medium text-text-muted uppercase">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {personal.map((t) => {
                        const rolConf = ROL_CONFIG[t.rol] || ROL_CONFIG.otro
                        return (
                          <tr key={t.id} className="hover:bg-gray-50">
                            <td className="px-4 py-3 font-medium">{t.nombre}</td>
                            <td className="px-4 py-3">
                              <span className="text-xs px-2 py-0.5 rounded-full font-medium" style={{ backgroundColor: rolConf.bg, color: rolConf.color }}>
                                {rolConf.label}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-text-muted">{t.telefono || '-'}</td>
                            <td className="px-4 py-3 text-right font-medium">{t.costo_diario ? `$${Number(t.costo_diario).toLocaleString()}` : '-'}</td>
                            <td className="px-4 py-3">
                              <span className={`text-xs px-2 py-0.5 rounded-full ${t.estado === 'activo' ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                                {t.estado}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right">
                              <div className="flex items-center justify-end gap-1">
                                <button onClick={() => openEditPersonal(t)} className="p-1.5 text-gray-400 hover:text-cyan-600 hover:bg-cyan-50 rounded-lg" title="Editar">
                                  <Pencil size={13} />
                                </button>
                                <button onClick={() => handleDeletePersonal(t.id)} className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg" title="Eliminar">
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Asistencia del Dia */}
              <div className="bg-white rounded-xl border border-border p-5">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-bold flex items-center gap-2">
                    <UserCheck size={16} className="text-cyan-600" />
                    Asistencia del Dia
                  </h3>
                  <div className="flex items-center gap-3">
                    <input
                      type="date"
                      value={asistenciaFecha}
                      onChange={(e) => setAsistenciaFecha(e.target.value)}
                      className="px-3 py-2 text-sm border border-border rounded-lg"
                    />
                    <button
                      onClick={handleSaveAsistencia}
                      disabled={savingAsistencia}
                      className="flex items-center gap-2 px-4 py-2 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700 disabled:opacity-50 text-sm font-medium"
                    >
                      {savingAsistencia ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                      Guardar Asistencia
                    </button>
                  </div>
                </div>

                {loadingAsistencia && (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="animate-spin text-cyan-600" size={20} />
                  </div>
                )}

                {!loadingAsistencia && (
                  <div className="space-y-2">
                    {personal.filter(p => p.estado === 'activo').length === 0 && (
                      <p className="text-sm text-text-muted text-center py-4">No hay personal activo</p>
                    )}
                    {personal.filter(p => p.estado === 'activo').map((t) => {
                      const rolConf = ROL_CONFIG[t.rol] || ROL_CONFIG.otro
                      const data = asistencia[t.id] || { presente: false, horas: '8' }
                      return (
                        <div key={t.id} className="flex items-center gap-4 p-3 rounded-lg hover:bg-gray-50 border border-transparent hover:border-border">
                          <label className="flex items-center gap-3 flex-1 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={data.presente}
                              onChange={(e) => setAsistencia((prev) => ({ ...prev, [t.id]: { ...data, presente: e.target.checked } }))}
                              className="w-4 h-4 rounded border-gray-300 text-cyan-600 focus:ring-cyan-500"
                            />
                            <span className="text-sm font-medium">{t.nombre}</span>
                            <span className="text-xs px-2 py-0.5 rounded-full" style={{ backgroundColor: rolConf.bg, color: rolConf.color }}>
                              {rolConf.label}
                            </span>
                          </label>
                          <div className="flex items-center gap-2">
                            <label className="text-xs text-text-muted">Horas:</label>
                            <input
                              type="number"
                              min="0"
                              max="24"
                              step="0.5"
                              value={data.horas}
                              onChange={(e) => setAsistencia((prev) => ({ ...prev, [t.id]: { ...data, horas: e.target.value } }))}
                              disabled={!data.presente}
                              className="w-16 px-2 py-1 text-sm text-center border border-border rounded-lg disabled:opacity-40"
                            />
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            </>
          )}

          {/* Add/Edit Personal Modal */}
          {showAddPersonal && (
            <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl w-full max-w-lg">
                <div className="flex items-center justify-between p-5 border-b border-border">
                  <h2 className="text-lg font-bold">{editingPersonal ? 'Editar Trabajador' : 'Nuevo Trabajador'}</h2>
                  <button onClick={() => { setShowAddPersonal(false); setEditingPersonal(null) }} className="p-1 hover:bg-gray-100 rounded-lg"><X size={20} /></button>
                </div>
                <div className="p-5 space-y-4">
                  <div>
                    <label className="text-xs font-medium text-text-muted mb-1 block">Nombre *</label>
                    <input type="text" value={personalForm.nombre} onChange={(e) => setPersonalForm({ ...personalForm, nombre: e.target.value })} className="w-full px-3 py-2 text-sm border border-border rounded-lg" placeholder="Nombre completo" />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-medium text-text-muted mb-1 block">Rol</label>
                      <select value={personalForm.rol} onChange={(e) => setPersonalForm({ ...personalForm, rol: e.target.value })} className="w-full px-3 py-2 text-sm border border-border rounded-lg">
                        {Object.entries(ROL_CONFIG).map(([k, v]) => (
                          <option key={k} value={k}>{v.label}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-text-muted mb-1 block">Costo Diario ($)</label>
                      <input type="number" value={personalForm.costo_diario} onChange={(e) => setPersonalForm({ ...personalForm, costo_diario: e.target.value })} className="w-full px-3 py-2 text-sm border border-border rounded-lg" placeholder="0.00" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-medium text-text-muted mb-1 block">Teléfono</label>
                      <input type="tel" value={personalForm.telefono} onChange={(e) => setPersonalForm({ ...personalForm, telefono: e.target.value })} className="w-full px-3 py-2 text-sm border border-border rounded-lg" />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-text-muted mb-1 block">Cédula</label>
                      <input type="text" value={personalForm.cedula} onChange={(e) => setPersonalForm({ ...personalForm, cedula: e.target.value })} className="w-full px-3 py-2 text-sm border border-border rounded-lg" />
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-end gap-3 p-5 border-t border-border">
                  <button onClick={() => { setShowAddPersonal(false); setEditingPersonal(null) }} className="px-4 py-2 text-sm text-text-muted hover:text-gray-700">Cancelar</button>
                  <button onClick={handleSavePersonal} disabled={!personalForm.nombre.trim() || addingPersonal} className="flex items-center gap-2 px-4 py-2 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700 disabled:opacity-50 text-sm font-medium">
                    {addingPersonal && <Loader2 size={14} className="animate-spin" />}
                    Guardar
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ============================================================ */}
      {/* LIGHTBOX (existing - unchanged) */}
      {/* ============================================================ */}
      {lightboxUrl && (
        <div
          className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4"
          onClick={() => setLightboxUrl(null)}
        >
          <button className="absolute top-4 right-4 text-white p-2 hover:bg-white/10 rounded-lg">
            <X size={24} />
          </button>
          <img src={lightboxUrl} alt="Foto" className="max-h-[90vh] max-w-[90vw] object-contain rounded-lg" />
        </div>
      )}

      {/* ============================================================ */}
      {/* EDIT OBRA MODAL */}
      {/* ============================================================ */}
      {showEditObra && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b border-border">
              <h2 className="text-lg font-bold">Editar Obra</h2>
              <button onClick={() => setShowEditObra(false)} className="p-1 hover:bg-gray-100 rounded-lg"><X size={20} /></button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="text-xs font-medium text-text-muted mb-1 block">Nombre *</label>
                <input type="text" value={editObraForm.nombre} onChange={(e) => setEditObraForm({ ...editObraForm, nombre: e.target.value })} className="w-full px-3 py-2 text-sm border border-border rounded-lg" />
              </div>
              <div>
                <label className="text-xs font-medium text-text-muted mb-1 block">Descripción</label>
                <textarea value={editObraForm.descripcion} onChange={(e) => setEditObraForm({ ...editObraForm, descripcion: e.target.value })} className="w-full px-3 py-2 text-sm border border-border rounded-lg" rows={3} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-medium text-text-muted mb-1 block">Ubicación</label>
                  <input type="text" value={editObraForm.ubicacion} onChange={(e) => setEditObraForm({ ...editObraForm, ubicacion: e.target.value })} className="w-full px-3 py-2 text-sm border border-border rounded-lg" />
                </div>
                <div>
                  <label className="text-xs font-medium text-text-muted mb-1 block">Metros Cuadrados</label>
                  <input type="number" value={editObraForm.metros_cuadrados} onChange={(e) => setEditObraForm({ ...editObraForm, metros_cuadrados: e.target.value })} className="w-full px-3 py-2 text-sm border border-border rounded-lg" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-medium text-text-muted mb-1 block">Presupuesto Preliminar ($)</label>
                  <input type="number" value={editObraForm.presupuesto_preliminar} onChange={(e) => setEditObraForm({ ...editObraForm, presupuesto_preliminar: e.target.value })} className="w-full px-3 py-2 text-sm border border-border rounded-lg" />
                </div>
                <div>
                  <label className="text-xs font-medium text-text-muted mb-1 block">Presupuesto Definitivo ($)</label>
                  <input type="number" value={editObraForm.presupuesto_definitivo} onChange={(e) => setEditObraForm({ ...editObraForm, presupuesto_definitivo: e.target.value })} className="w-full px-3 py-2 text-sm border border-border rounded-lg" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-medium text-text-muted mb-1 block">Fecha Inicio</label>
                  <input type="date" value={editObraForm.fecha_inicio} onChange={(e) => setEditObraForm({ ...editObraForm, fecha_inicio: e.target.value })} className="w-full px-3 py-2 text-sm border border-border rounded-lg" />
                </div>
                <div>
                  <label className="text-xs font-medium text-text-muted mb-1 block">Fecha Fin Estimada</label>
                  <input type="date" value={editObraForm.fecha_fin_estimada} onChange={(e) => setEditObraForm({ ...editObraForm, fecha_fin_estimada: e.target.value })} className="w-full px-3 py-2 text-sm border border-border rounded-lg" />
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-text-muted mb-1 block">Notas</label>
                <textarea value={editObraForm.notas} onChange={(e) => setEditObraForm({ ...editObraForm, notas: e.target.value })} className="w-full px-3 py-2 text-sm border border-border rounded-lg" rows={3} />
              </div>
            </div>
            <div className="flex items-center justify-end gap-3 p-5 border-t border-border">
              <button onClick={() => setShowEditObra(false)} className="px-4 py-2 text-sm text-text-muted hover:text-gray-700">Cancelar</button>
              <button onClick={handleSaveObra} disabled={!editObraForm.nombre.trim() || savingObra} className="flex items-center gap-2 px-4 py-2 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700 disabled:opacity-50 text-sm font-medium">
                {savingObra && <Loader2 size={14} className="animate-spin" />}
                Guardar Cambios
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* DELETE OBRA CONFIRMATION MODAL */}
      {/* ============================================================ */}
      {showDeleteObra && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md">
            <div className="p-5">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0">
                  <AlertTriangle size={20} className="text-red-600" />
                </div>
                <div>
                  <h2 className="text-lg font-bold">Eliminar Obra</h2>
                  <p className="text-sm text-text-muted">Esta accion no se puede deshacer</p>
                </div>
              </div>
              <p className="text-sm mb-2">
                Estas seguro que deseas eliminar la obra <strong>{obra.nombre}</strong>?
              </p>
              <p className="text-xs text-text-muted">
                Se eliminaran todos los registros, fases, documentos y datos asociados.
              </p>
            </div>
            <div className="flex items-center justify-end gap-3 p-5 border-t border-border">
              <button onClick={() => setShowDeleteObra(false)} className="px-4 py-2 text-sm text-text-muted hover:text-gray-700">
                Cancelar
              </button>
              <button
                onClick={handleDeleteObra}
                disabled={deletingObra}
                className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 text-sm font-medium"
              >
                {deletingObra && <Loader2 size={14} className="animate-spin" />}
                Eliminar Obra
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
