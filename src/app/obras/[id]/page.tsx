'use client'

import { use, useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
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
} from 'lucide-react'
import Link from 'next/link'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { fetchObra, patchObra, addRegistro } from '@/lib/api'
import { useAuth } from '@/lib/auth-context'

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

const ESTADO_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  planificacion: { label: 'Planificacion', color: '#6366f1', bg: '#eef2ff' },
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

const TABS = ['Fases', 'Bitacora', 'Presupuesto', 'Fotos'] as const

export default function ObraDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const router = useRouter()
  const { isAdmin, agent } = useAuth()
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

  // New registro form
  const [regForm, setRegForm] = useState({
    tipo: 'nota',
    descripcion: '',
    foto_url: '',
    monto: '',
    fecha: new Date().toISOString().split('T')[0],
    fase_id: '',
  })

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

  return (
    <div>
      {/* Header */}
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

      {/* Tabs */}
      <div className="flex gap-1 mb-6 bg-gray-100 rounded-lg p-1">
        {TABS.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`flex-1 px-4 py-2 text-sm font-medium rounded-md transition-colors ${
              activeTab === tab
                ? 'bg-white text-cyan-700 shadow-sm'
                : 'text-text-muted hover:text-gray-700'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Tab: Fases */}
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

      {/* Tab: Bitacora */}
      {activeTab === 'Bitacora' && (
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
                    <label className="text-xs font-medium text-text-muted mb-1 block">Descripcion *</label>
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
        </div>
      )}

      {/* Tab: Presupuesto */}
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

      {/* Tab: Fotos */}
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

      {/* Lightbox */}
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
    </div>
  )
}
