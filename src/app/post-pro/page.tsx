'use client'

import { useState, useEffect } from 'react'
import {
  Sparkles,
  Image,
  Video,
  FileText,
  Instagram,
  Plus,
  Loader2,
  ExternalLink,
  X,
  Check,
  AlertTriangle,
  Calendar,
  TrendingUp,
  Eye,
  Trash2,
  Building2,
  Home,
  Clock,
  Maximize2,
  Minimize2,
} from 'lucide-react'
import {
  fetchPostProData,
  registerPublication,
  markPublished,
  deletePublication,
} from '@/lib/api'
import { useAuth } from '@/lib/auth-context'

// Post Pro URL — set via env or default to localhost for dev
const POSTPRO_URL = process.env.NEXT_PUBLIC_POSTPRO_URL || 'http://127.0.0.1:8000'

const TABS = [
  { id: 'generar', label: 'Generar', icon: Sparkles },
  { id: 'historial', label: 'Historial', icon: Clock },
  { id: 'alertas', label: 'Alertas', icon: AlertTriangle },
  { id: 'calendario', label: 'Calendario', icon: Calendar },
] as const

const TIPO_LABELS: Record<string, { label: string; icon: any; color: string }> = {
  post: { label: 'Post', icon: Image, color: 'bg-pink-100 text-pink-700' },
  story: { label: 'Story', icon: Image, color: 'bg-purple-100 text-purple-700' },
  carousel: { label: 'Carousel', icon: Image, color: 'bg-blue-100 text-blue-700' },
  video: { label: 'Video Reel', icon: Video, color: 'bg-red-100 text-red-700' },
  pdf: { label: 'PDF', icon: FileText, color: 'bg-green-100 text-green-700' },
}

function fmtDate(d: string) {
  return new Date(d).toLocaleDateString('es-EC', { day: '2-digit', month: 'short', year: 'numeric' })
}

export default function PostProPage() {
  const { agent } = useAuth()
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('generar')
  const [properties, setProperties] = useState<any[]>([])
  const [airbnbProps, setAirbnbProps] = useState<any[]>([])
  const [publicaciones, setPublicaciones] = useState<any[]>([])
  const [alertas, setAlertas] = useState<any[]>([])
  const [stats, setStats] = useState({ total_publicaciones: 0, publicaciones_mes: 0, publicadas_instagram: 0, propiedades_con_contenido: 0 })

  // iframe state
  const [iframeUrl, setIframeUrl] = useState<string | null>(null)
  const [iframeFullscreen, setIframeFullscreen] = useState(false)
  const [generatingFor, setGeneratingFor] = useState<string | null>(null)

  // Register modal
  const [showRegister, setShowRegister] = useState(false)
  const [registerData, setRegisterData] = useState<any>(null)

  // Search
  const [search, setSearch] = useState('')
  const [sourceFilter, setSourceFilter] = useState('all')

  const loadData = async () => {
    try {
      const data = await fetchPostProData()
      setProperties(data.properties || [])
      setAirbnbProps(data.airbnb_properties || [])
      setPublicaciones(data.publicaciones || [])
      setAlertas(data.alertas || [])
      setStats(data.stats || stats)
    } catch (e) {
      console.error('Error loading post-pro data:', e)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadData() }, [])

  // Merge all properties for display
  const allProperties = [
    ...properties.map((p: any) => ({
      id: p.id,
      source: 'properties',
      nombre: p.nombre || p.direccion || 'Propiedad sin nombre',
      direccion: p.direccion || '',
      ciudad: p.ciudad || 'Quito',
      tipo: p.tipo || 'Propiedad',
      precio: p.precio,
      habitaciones: p.habitaciones,
      banos: p.banos,
      parqueaderos: p.parqueaderos,
      metros: p.metros_construccion,
      amenidades: p.amenidades,
    })),
    ...airbnbProps.map((p: any) => ({
      id: p.id,
      source: 'admin_airbnb',
      nombre: p.nombre,
      direccion: p.direccion || '',
      ciudad: p.ciudad || 'Quito',
      tipo: p.tipo_admin === 'airbnb' ? 'Airbnb' : p.tipo_admin === 'arriendo_largo_plazo' ? 'Arriendo L/P' : 'Mixto',
      precio: null,
      habitaciones: p.num_habitaciones,
      banos: p.num_banos,
      parqueaderos: null,
      metros: null,
      amenidades: p.amenities,
    })),
  ]

  const filteredProps = allProperties.filter((p) => {
    if (sourceFilter !== 'all' && p.source !== sourceFilter) return false
    if (search && !p.nombre.toLowerCase().includes(search.toLowerCase()) && !p.direccion.toLowerCase().includes(search.toLowerCase())) return false
    return true
  })

  // Count publications per property
  const pubCount = (id: string, source: string) =>
    publicaciones.filter((p) => p.propiedad_id === id && p.propiedad_source === source).length

  // Generate content for a property
  const handleGenerate = async (prop: any) => {
    setGeneratingFor(prop.id)
    try {
      const payload = {
        property_type: prop.tipo === 'Airbnb' ? 'Departamento' : (prop.tipo || 'Casa'),
        operation: prop.tipo === 'Airbnb' ? 'Renta' : 'Venta',
        address: prop.direccion || prop.nombre,
        city: prop.ciudad || 'Quito',
        state: 'Pichincha',
        price: prop.precio ? String(prop.precio) : '0',
        bedrooms: prop.habitaciones || 0,
        bathrooms: prop.banos || 0,
        parking: prop.parqueaderos || 0,
        construction_m2: prop.metros || 0,
        amenities: Array.isArray(prop.amenidades) ? prop.amenidades : [],
        agent_name: agent?.nombre || '321 Soluciones Inmobiliarias',
        agent_phone: '',
        agent_email: agent?.email || '',
      }

      const res = await fetch(`${POSTPRO_URL}/api/from-crm`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = await res.json()

      if (data.success) {
        const wizardUrl = `${POSTPRO_URL}${data.wizard_url}`
        setIframeUrl(wizardUrl)

        // Register the generation
        await registerPublication({
          propiedad_source: prop.source,
          propiedad_id: prop.id,
          propiedad_nombre: prop.nombre,
          tipo: 'post',
          listing_id_postpro: data.listing_id,
          postpro_url: wizardUrl,
        })
        await loadData()
      }
    } catch (e) {
      console.error('Error generating:', e)
      // Fallback: open Post Pro directly
      window.open(POSTPRO_URL, '_blank')
    } finally {
      setGeneratingFor(null)
    }
  }

  const handleRegisterManual = async (tipo: string) => {
    if (!registerData) return
    try {
      await registerPublication({
        propiedad_source: registerData.source,
        propiedad_id: registerData.id,
        propiedad_nombre: registerData.nombre,
        tipo,
        publicado_instagram: true,
      })
      setShowRegister(false)
      setRegisterData(null)
      await loadData()
    } catch (e) {
      console.error('Error registering:', e)
    }
  }

  const handleMarkPublished = async (id: string) => {
    try {
      await markPublished(id)
      await loadData()
    } catch (e) {
      console.error('Error marking published:', e)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('¿Eliminar este registro?')) return
    try {
      await deletePublication(id)
      await loadData()
    } catch (e) {
      console.error('Error deleting:', e)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="animate-spin text-fuchsia-500" size={32} />
      </div>
    )
  }

  // Calendar data
  const calendarData = (() => {
    const now = new Date()
    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()
    const days: { day: number; pubs: any[] }[] = []
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
      const dayPubs = publicaciones.filter((p) => p.created_at?.startsWith(dateStr))
      days.push({ day: d, pubs: dayPubs })
    }
    return { days, firstDay: new Date(now.getFullYear(), now.getMonth(), 1).getDay() }
  })()

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold flex items-center gap-2">
            <Sparkles size={28} className="text-fuchsia-500" />
            321 Post Pro
          </h1>
          <p className="text-sm text-text-muted mt-1">Generador de contenido inmobiliario con IA</p>
        </div>
        <div className="flex gap-2">
          <a
            href={POSTPRO_URL}
            target="_blank"
            rel="noopener"
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-fuchsia-500 text-white rounded-lg hover:bg-fuchsia-600 transition-colors"
          >
            <ExternalLink size={16} /> Abrir Post Pro
          </a>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl p-5 border border-border">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-text-muted">Total Publicaciones</p>
              <p className="text-2xl font-bold mt-1">{stats.total_publicaciones}</p>
            </div>
            <div className="p-2 rounded-lg bg-fuchsia-100">
              <Image size={20} className="text-fuchsia-600" />
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl p-5 border border-border">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-text-muted">Este Mes</p>
              <p className="text-2xl font-bold mt-1">{stats.publicaciones_mes}</p>
            </div>
            <div className="p-2 rounded-lg bg-blue-100">
              <TrendingUp size={20} className="text-blue-600" />
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl p-5 border border-border">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-text-muted">En Instagram</p>
              <p className="text-2xl font-bold mt-1">{stats.publicadas_instagram}</p>
            </div>
            <div className="p-2 rounded-lg bg-pink-100">
              <Instagram size={20} className="text-pink-600" />
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl p-5 border border-border">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-text-muted">Con Contenido</p>
              <p className="text-2xl font-bold mt-1">{stats.propiedades_con_contenido}</p>
              <p className="text-xs text-text-muted mt-1">de {allProperties.length} propiedades</p>
            </div>
            <div className="p-2 rounded-lg bg-green-100">
              <Building2 size={20} className="text-green-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 overflow-x-auto pb-1">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
              activeTab === id
                ? 'bg-fuchsia-500 text-white'
                : 'bg-white text-text-muted hover:bg-fuchsia-50 hover:text-fuchsia-600 border border-border'
            }`}
          >
            <Icon size={16} />
            {label}
            {id === 'alertas' && alertas.length > 0 && (
              <span className="bg-red-500 text-white text-[10px] px-1.5 py-0.5 rounded-full">{alertas.length}</span>
            )}
          </button>
        ))}
      </div>

      {/* Tab: Generar */}
      {activeTab === 'generar' && (
        <div>
          {/* Filters */}
          <div className="bg-white rounded-xl border border-border p-4 mb-4">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar propiedad..."
                  className="w-full pl-4 pr-4 py-2 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-fuchsia-400/30"
                />
              </div>
              <select
                value={sourceFilter}
                onChange={(e) => setSourceFilter(e.target.value)}
                className="text-sm border border-border rounded-lg px-3 py-2"
              >
                <option value="all">Todas las fuentes</option>
                <option value="properties">Propiedades (Venta/Arriendo)</option>
                <option value="admin_airbnb">Admin - Airbnb</option>
              </select>
            </div>
          </div>

          {/* Properties Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredProps.map((prop) => {
              const count = pubCount(prop.id, prop.source)
              return (
                <div key={`${prop.source}-${prop.id}`} className="bg-white rounded-xl border border-border p-4 hover:border-fuchsia-300 hover:shadow-sm transition-all">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-sm truncate">{prop.nombre}</h3>
                      {prop.direccion && <p className="text-xs text-text-muted truncate">{prop.direccion}</p>}
                    </div>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ml-2 whitespace-nowrap ${
                      prop.source === 'admin_airbnb' ? 'bg-orange-100 text-orange-700' : 'bg-blue-100 text-blue-700'
                    }`}>
                      {prop.source === 'admin_airbnb' ? 'Airbnb' : 'Venta'}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-text-muted mb-3">
                    {prop.tipo && <span>{prop.tipo}</span>}
                    {prop.precio && <span>${Number(prop.precio).toLocaleString()}</span>}
                    {prop.habitaciones && <span>{prop.habitaciones} hab</span>}
                    {prop.banos && <span>{prop.banos} baños</span>}
                    {prop.metros && <span>{prop.metros}m2</span>}
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-text-muted">
                      {count > 0 ? `${count} publicacion${count > 1 ? 'es' : ''}` : 'Sin contenido'}
                    </span>
                    <div className="flex gap-2">
                      <button
                        onClick={() => { setRegisterData(prop); setShowRegister(true) }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-gray-100 text-text-muted rounded-lg hover:bg-gray-200 transition-colors"
                        title="Registrar publicacion manual"
                      >
                        <Plus size={12} /> Registrar
                      </button>
                      <button
                        onClick={() => handleGenerate(prop)}
                        disabled={generatingFor === prop.id}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-fuchsia-500 text-white rounded-lg hover:bg-fuchsia-600 transition-colors disabled:opacity-50"
                      >
                        {generatingFor === prop.id ? <Loader2 size={12} className="animate-spin" /> : <Sparkles size={12} />}
                        Generar Contenido
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          {filteredProps.length === 0 && (
            <div className="text-center py-16 bg-white rounded-xl border border-border">
              <Building2 size={48} className="mx-auto text-text-muted/30 mb-3" />
              <p className="text-text-muted">No hay propiedades</p>
            </div>
          )}
        </div>
      )}

      {/* Tab: Historial */}
      {activeTab === 'historial' && (
        <div>
          {publicaciones.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-xl border border-border">
              <Clock size={48} className="mx-auto text-text-muted/30 mb-3" />
              <p className="text-text-muted">No hay publicaciones registradas</p>
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-border overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-fuchsia-50 border-b border-border">
                      <th className="text-left p-3 font-medium text-text-muted">Propiedad</th>
                      <th className="text-center p-3 font-medium text-text-muted">Tipo</th>
                      <th className="text-center p-3 font-medium text-text-muted">Instagram</th>
                      <th className="text-left p-3 font-medium text-text-muted">Fecha</th>
                      <th className="text-center p-3 font-medium text-text-muted">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {publicaciones.map((pub: any) => {
                      const tipoConf = TIPO_LABELS[pub.tipo] || TIPO_LABELS.post
                      const TipoIcon = tipoConf.icon
                      return (
                        <tr key={pub.id} className="border-b border-border last:border-0 hover:bg-fuchsia-50/30 transition-colors">
                          <td className="p-3">
                            <p className="font-medium">{pub.propiedad_nombre}</p>
                            <p className="text-[10px] text-text-muted">{pub.propiedad_source === 'admin_airbnb' ? 'Airbnb' : 'Propiedad'}</p>
                          </td>
                          <td className="p-3 text-center">
                            <span className={`inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full font-medium ${tipoConf.color}`}>
                              <TipoIcon size={10} /> {tipoConf.label}
                            </span>
                          </td>
                          <td className="p-3 text-center">
                            {pub.publicado_instagram ? (
                              <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-green-100 text-green-700 font-medium">
                                <Check size={10} /> Publicado
                              </span>
                            ) : (
                              <button
                                onClick={() => handleMarkPublished(pub.id)}
                                className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-gray-100 text-text-muted hover:bg-pink-100 hover:text-pink-700 transition-colors font-medium"
                              >
                                <Instagram size={10} /> Marcar
                              </button>
                            )}
                          </td>
                          <td className="p-3 text-xs text-text-muted">{fmtDate(pub.created_at)}</td>
                          <td className="p-3 text-center">
                            <div className="flex items-center justify-center gap-1">
                              {pub.postpro_url && (
                                <button
                                  onClick={() => setIframeUrl(pub.postpro_url)}
                                  className="p-1.5 rounded-lg text-text-muted hover:text-fuchsia-600 hover:bg-fuchsia-50 transition-colors"
                                  title="Ver en Post Pro"
                                >
                                  <Eye size={14} />
                                </button>
                              )}
                              <button
                                onClick={() => handleDelete(pub.id)}
                                className="p-1.5 rounded-lg text-text-muted hover:text-red-600 hover:bg-red-50 transition-colors"
                                title="Eliminar"
                              >
                                <Trash2 size={14} />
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
        </div>
      )}

      {/* Tab: Alertas */}
      {activeTab === 'alertas' && (
        <div>
          {alertas.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-xl border border-border">
              <Check size={48} className="mx-auto text-green-400 mb-3" />
              <p className="font-medium text-green-700">Todo al dia!</p>
              <p className="text-sm text-text-muted mt-1">Todas las propiedades tienen contenido reciente</p>
            </div>
          ) : (
            <div className="space-y-3">
              {alertas.map((alerta: any) => (
                <div key={`${alerta.source}-${alerta.id}`} className="flex items-center justify-between bg-white rounded-xl border border-amber-200 p-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-amber-100">
                      <AlertTriangle size={18} className="text-amber-600" />
                    </div>
                    <div>
                      <p className="font-medium text-sm">{alerta.nombre}</p>
                      <p className="text-xs text-amber-600">{alerta.alerta}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => handleGenerate(alerta)}
                    disabled={generatingFor === alerta.id}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-fuchsia-500 text-white rounded-lg hover:bg-fuchsia-600 transition-colors disabled:opacity-50"
                  >
                    {generatingFor === alerta.id ? <Loader2 size={12} className="animate-spin" /> : <Sparkles size={12} />}
                    Generar
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab: Calendario */}
      {activeTab === 'calendario' && (
        <div>
          <h2 className="text-lg font-bold mb-4">
            Calendario de Publicaciones — {new Date().toLocaleDateString('es-EC', { month: 'long', year: 'numeric' })}
          </h2>
          <div className="bg-white rounded-xl border border-border overflow-hidden">
            <div className="grid grid-cols-7 border-b border-border">
              {['Dom', 'Lun', 'Mar', 'Mie', 'Jue', 'Vie', 'Sab'].map((d) => (
                <div key={d} className="p-2 text-center text-xs font-medium text-text-muted bg-fuchsia-50">{d}</div>
              ))}
            </div>
            <div className="grid grid-cols-7">
              {Array.from({ length: calendarData.firstDay }).map((_, i) => (
                <div key={`e-${i}`} className="p-2 border-b border-r border-border min-h-[70px] lg:min-h-[80px] bg-gray-50/50" />
              ))}
              {calendarData.days.map(({ day, pubs }) => {
                const isToday = day === new Date().getDate()
                return (
                  <div
                    key={day}
                    className={`p-1.5 border-b border-r border-border min-h-[70px] lg:min-h-[80px] ${
                      isToday ? 'bg-fuchsia-50/50' : pubs.length > 0 ? 'bg-green-50/30' : ''
                    }`}
                  >
                    <p className={`text-xs font-medium mb-1 ${isToday ? 'text-fuchsia-600 font-bold' : 'text-text-muted'}`}>{day}</p>
                    {pubs.map((pub: any, i: number) => {
                      const conf = TIPO_LABELS[pub.tipo] || TIPO_LABELS.post
                      return (
                        <div key={i} className={`text-[9px] px-1 py-0.5 rounded mb-0.5 truncate ${conf.color}`}>
                          {conf.label}
                        </div>
                      )
                    })}
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {/* iframe Panel */}
      {iframeUrl && (
        <div className={`fixed ${iframeFullscreen ? 'inset-0' : 'inset-4 lg:inset-8'} z-50 flex flex-col`}>
          <div className="fixed inset-0 bg-black/50 -z-10" onClick={() => setIframeUrl(null)} />
          <div className="bg-white rounded-xl shadow-2xl flex-1 flex flex-col overflow-hidden">
            <div className="flex items-center justify-between p-3 border-b border-border bg-fuchsia-50">
              <div className="flex items-center gap-2">
                <Sparkles size={16} className="text-fuchsia-500" />
                <span className="text-sm font-medium">321 Post Pro</span>
              </div>
              <div className="flex items-center gap-1">
                <a
                  href={iframeUrl}
                  target="_blank"
                  rel="noopener"
                  className="p-1.5 rounded-lg text-text-muted hover:text-fuchsia-600 hover:bg-fuchsia-100 transition-colors"
                  title="Abrir en pestana nueva"
                >
                  <ExternalLink size={16} />
                </a>
                <button
                  onClick={() => setIframeFullscreen(!iframeFullscreen)}
                  className="p-1.5 rounded-lg text-text-muted hover:text-fuchsia-600 hover:bg-fuchsia-100 transition-colors"
                  title={iframeFullscreen ? 'Reducir' : 'Pantalla completa'}
                >
                  {iframeFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
                </button>
                <button
                  onClick={() => { setIframeUrl(null); setIframeFullscreen(false) }}
                  className="p-1.5 rounded-lg text-text-muted hover:text-red-600 hover:bg-red-50 transition-colors"
                  title="Cerrar"
                >
                  <X size={16} />
                </button>
              </div>
            </div>
            <iframe
              src={iframeUrl}
              className="flex-1 w-full border-0"
              allow="clipboard-write"
            />
          </div>
        </div>
      )}

      {/* Register Modal */}
      {showRegister && registerData && (
        <>
          <div className="fixed inset-0 bg-black/50 z-50" onClick={() => setShowRegister(false)} />
          <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-xl w-full max-w-sm" onClick={(e) => e.stopPropagation()}>
              <div className="p-5 border-b border-border">
                <h3 className="font-bold">Registrar Publicacion</h3>
                <p className="text-xs text-text-muted mt-1">{registerData.nombre}</p>
              </div>
              <div className="p-5 space-y-2">
                <p className="text-xs text-text-muted mb-3">Que tipo de contenido publicaste?</p>
                {Object.entries(TIPO_LABELS).map(([key, conf]) => {
                  const Icon = conf.icon
                  return (
                    <button
                      key={key}
                      onClick={() => handleRegisterManual(key)}
                      className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg border border-border hover:border-fuchsia-300 hover:bg-fuchsia-50/50 transition-all text-left`}
                    >
                      <span className={`inline-flex items-center gap-1 text-xs px-2 py-1 rounded-full ${conf.color}`}>
                        <Icon size={12} />
                      </span>
                      <span className="text-sm font-medium">{conf.label}</span>
                    </button>
                  )
                })}
              </div>
              <div className="p-5 border-t border-border">
                <button
                  onClick={() => setShowRegister(false)}
                  className="w-full px-4 py-2 text-sm text-text-muted bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
                >
                  Cancelar
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
