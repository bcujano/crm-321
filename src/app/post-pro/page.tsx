'use client'

import { useState, useEffect } from 'react'
import {
  Sparkles,
  Image,
  ImagePlus,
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
  Megaphone,
  Play,
  Pause,
  DollarSign,
} from 'lucide-react'
import {
  fetchPostProData,
  registerPublication,
  markPublished,
  deletePublication,
  generateCaption,
  publishPost,
  driveToDirectUrl,
  schedulePublication,
  cancelScheduled,
  getScheduledPosts,
  fetchCampaigns,
  createCampaign,
  pauseCampaign,
  resumeCampaign,
} from '@/lib/api'
import { useAuth } from '@/lib/auth-context'

const TABS = [
  { id: 'generar', label: 'Generar', icon: Sparkles },
  { id: 'historial', label: 'Historial', icon: Clock },
  { id: 'alertas', label: 'Alertas', icon: AlertTriangle },
  { id: 'calendario', label: 'Calendario', icon: Calendar },
  { id: 'ads', label: 'Ads', icon: Megaphone },
] as const

const TIPO_LABELS: Record<string, { label: string; icon: any; color: string }> = {
  post: { label: 'Post', icon: Image, color: 'bg-pink-100 text-pink-700' },
  story: { label: 'Story', icon: Image, color: 'bg-purple-100 text-purple-700' },
  carousel: { label: 'Carousel', icon: Image, color: 'bg-blue-100 text-blue-700' },
  video: { label: 'Video Reel', icon: Video, color: 'bg-red-100 text-red-700' },
  pdf: { label: 'PDF', icon: FileText, color: 'bg-green-100 text-green-700' },
}

function fmtDate(d: string) {
  return new Date(d).toLocaleDateString('es-EC', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'America/Guayaquil' })
}
function fmtDateTime(d: string) {
  return new Date(d).toLocaleString('es-EC', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'America/Guayaquil' })
}

export default function PostProPage() {
  const { agent } = useAuth()
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('generar')
  const [properties, setProperties] = useState<any[]>([])
  const [airbnbProps, setAirbnbProps] = useState<any[]>([])
  const [catalogoProducts, setCatalogoProducts] = useState<any[]>([])
  const [publicaciones, setPublicaciones] = useState<any[]>([])
  const [alertas, setAlertas] = useState<any[]>([])
  const [stats, setStats] = useState({ total_publicaciones: 0, publicaciones_mes: 0, publicadas_instagram: 0, propiedades_con_contenido: 0 })

  // Wizard state
  const [wizardOpen, setWizardOpen] = useState(false)
  const [wizardProp, setWizardProp] = useState<any>(null)
  const [wizardStep, setWizardStep] = useState(1)
  const [contentType, setContentType] = useState<'post' | 'carrusel' | 'reel'>('post')
  const [selectedMedia, setSelectedMedia] = useState<string[]>([])
  const [captionOptions, setCaptionOptions] = useState<{ text: string; hashtags: string[] }[]>([])
  const [selectedCaption, setSelectedCaption] = useState('')
  const [generatingCaptions, setGeneratingCaptions] = useState(false)
  const [publishing, setPublishing] = useState(false)
  const [publishPlatforms, setPublishPlatforms] = useState<string[]>(['instagram'])
  const [wizardNewUrl, setWizardNewUrl] = useState('')
  const [wizardNewTipo, setWizardNewTipo] = useState<'foto' | 'video'>('foto')

  // Property selector for header button
  const [showPropSelector, setShowPropSelector] = useState(false)
  // Calendar expanded day
  const [calExpandedDay, setCalExpandedDay] = useState<number | null>(null)
  // Scheduled posts
  const [scheduledPosts, setScheduledPosts] = useState<any[]>([])
  const [showScheduleModal, setShowScheduleModal] = useState(false)
  const [scheduleDate, setScheduleDate] = useState('')
  const [scheduleTime, setScheduleTime] = useState('09:00')
  const [scheduling, setScheduling] = useState(false)

  // Register modal
  const [showRegister, setShowRegister] = useState(false)
  const [registerData, setRegisterData] = useState<any>(null)
  const [generatingFor, setGeneratingFor] = useState<string | null>(null)

  // Search
  const [search, setSearch] = useState('')
  const [sourceFilter, setSourceFilter] = useState('all')

  const loadData = async () => {
    try {
      const data = await fetchPostProData()
      setProperties(data.properties || [])
      setAirbnbProps(data.airbnb_properties || [])
      setCatalogoProducts(data.catalogo_products || [])
      setPublicaciones(data.publicaciones || [])
      setAlertas(data.alertas || [])
      setStats(data.stats || stats)
      try {
        const schedData = await getScheduledPosts()
        setScheduledPosts(schedData.scheduled || [])
      } catch { /* table may not exist yet */ }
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
      nombre: p.titulo || p.nombre || p.ref || p.direccion || 'Propiedad sin nombre',
      direccion: p.direccion || '',
      ciudad: p.ciudad || 'Quito',
      tipo: p.operacion ? `${p.tipo || 'Propiedad'} - ${p.operacion}` : p.tipo || 'Propiedad',
      precio: p.precio_venta || p.precio_alquiler || p.precio,
      habitaciones: p.dormitorios || p.habitaciones,
      banos: p.banos,
      parqueaderos: p.parqueaderos,
      metros: p.m2_construidos || p.metros_construidos || p.metros_construccion,
      amenidades: p.amenidades || (p.descripcion ? [p.descripcion] : []),
      galeria: Array.isArray(p.galeria) ? p.galeria : [],
      _raw: p,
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
      galeria: Array.isArray(p.galeria) ? p.galeria : [],
    })),
    ...catalogoProducts.map((p: any) => ({
      id: p.id,
      source: 'catalogo_321',
      nombre: p.nombre,
      direccion: '',
      ciudad: '',
      tipo: p.categoria === 'servicios' ? 'Servicio' : 'Producto',
      precio: p.precio || p.precio_desde,
      habitaciones: null,
      banos: null,
      parqueaderos: null,
      metros: null,
      amenidades: p.materiales || [],
      galeria: Array.isArray(p.galeria) ? p.galeria : [],
      _raw: p,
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

  // Open native wizard for a property
  const handleOpenWizard = (prop: any) => {
    setWizardProp(prop)
    setWizardStep(1)
    setContentType('post')
    setSelectedMedia([])
    setCaptionOptions([])
    setSelectedCaption('')
    setPublishPlatforms(['instagram'])
    setWizardOpen(true)
  }

  // Generate captions with AI
  const handleGenerateCaptions = async () => {
    if (!wizardProp) return
    setGeneratingCaptions(true)
    try {
      const res = await generateCaption({
        property_data: {
          tipo: wizardProp.tipo,
          ubicacion: wizardProp.direccion || wizardProp.nombre,
          dormitorios: wizardProp.habitaciones,
          banos: wizardProp.banos,
          metros_construidos: wizardProp.metros,
          precio_venta: wizardProp.precio,
          amenidades: wizardProp.amenidades,
          descripcion: wizardProp.nombre,
        },
        content_type: contentType,
        tone: 'profesional',
      })
      setCaptionOptions(res.captions || [])
      if (res.captions?.length > 0) {
        setSelectedCaption(res.captions[0].text + '\n\n' + res.captions[0].hashtags.join(' '))
      }
    } catch (e) {
      console.error('Error generating captions:', e)
    }
    setGeneratingCaptions(false)
  }

  // Publish to selected platforms
  const handlePublish = async () => {
    if (!wizardProp || !selectedCaption || selectedMedia.length === 0) return
    setPublishing(true)
    try {
      for (const platform of publishPlatforms) {
        await publishPost({
          platform,
          content_type: contentType,
          caption: selectedCaption,
          media_urls: selectedMedia,
          property_id: wizardProp.id,
          property_name: wizardProp.nombre || wizardProp.direccion || 'Sin nombre',
          property_source: wizardProp.source,
        })
      }
      // Also register as manual if not publishing via API
      setWizardOpen(false)
      await loadData()
    } catch (e: any) {
      alert('Error al publicar: ' + (e.message || 'Error desconocido'))
    }
    setPublishing(false)
  }

  // Save as draft (register without publishing)
  const handleSaveDraft = async () => {
    if (!wizardProp) return
    try {
      await registerPublication({
        propiedad_source: wizardProp.source,
        propiedad_id: wizardProp.id,
        propiedad_nombre: wizardProp.nombre || wizardProp.direccion || 'Sin nombre',
        tipo: contentType,
        caption: selectedCaption,
      })
      setWizardOpen(false)
      await loadData()
    } catch (e) {
      console.error('Error saving draft:', e)
    }
  }

  const handleSchedulePost = async () => {
    if (!wizardProp || !selectedCaption || !scheduleDate || !scheduleTime) return
    setScheduling(true)
    try {
      // Combine date + time in Ecuador timezone
      const fechaProgramada = new Date(`${scheduleDate}T${scheduleTime}:00-05:00`).toISOString()
      await schedulePublication({
        propiedad_source: wizardProp.source,
        propiedad_id: wizardProp.id,
        propiedad_nombre: wizardProp.nombre || wizardProp.direccion || 'Sin nombre',
        tipo: contentType,
        caption: selectedCaption,
        media_urls: selectedMedia,
        plataformas: publishPlatforms,
        fecha_programada: fechaProgramada,
      })
      setShowScheduleModal(false)
      setWizardOpen(false)
      await loadData()
    } catch (e: any) {
      alert('Error al programar: ' + (e.message || 'Error'))
    }
    setScheduling(false)
  }

  const handleCancelScheduled = async (id: string) => {
    if (!confirm('¿Cancelar esta publicación programada?')) return
    try {
      await cancelScheduled(id)
      await loadData()
    } catch (e) { console.error(e) }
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
  // Helper: convert UTC date to Ecuador local date string (YYYY-MM-DD)
  const toEcuadorDate = (isoStr: string) => {
    try {
      return new Date(isoStr).toLocaleDateString('en-CA', { timeZone: 'America/Guayaquil' }) // en-CA = YYYY-MM-DD
    } catch { return isoStr?.substring(0, 10) }
  }

  const calendarData = (() => {
    const now = new Date()
    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()
    const days: { day: number; pubs: any[]; scheduled: any[] }[] = []
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
      const dayPubs = publicaciones.filter((p) => {
        const pubDate = p.fecha_publicacion || p.created_at
        if (!pubDate) return false
        return toEcuadorDate(pubDate) === dateStr
      })
      const daySched = scheduledPosts.filter((s) => {
        if (s.estado === 'cancelado' || s.estado === 'publicado') return false
        return toEcuadorDate(s.fecha_programada) === dateStr
      })
      days.push({ day: d, pubs: dayPubs, scheduled: daySched })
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
          <button
            onClick={() => setShowPropSelector(true)}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-fuchsia-500 text-white rounded-lg hover:bg-fuchsia-600 transition-colors"
          >
            <Plus size={16} /> Crear Contenido
          </button>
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
                <option value="catalogo_321">Catalogo 321 (Productos/Servicios)</option>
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
                      prop.source === 'admin_airbnb' ? 'bg-purple-100 text-purple-700'
                        : prop.source === 'catalogo_321' ? (prop.tipo === 'Servicio' ? 'bg-blue-100 text-blue-700' : 'bg-orange-100 text-orange-700')
                        : 'bg-green-100 text-green-700'
                    }`}>
                      {prop.source === 'admin_airbnb' ? 'Airbnb' : prop.source === 'catalogo_321' ? (prop.tipo === 'Servicio' ? 'Servicio' : 'Producto') : 'Venta'}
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
                        onClick={() => handleOpenWizard(prop)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-fuchsia-500 text-white rounded-lg hover:bg-fuchsia-600 transition-colors"
                      >
                        <Sparkles size={12} />
                        Crear Contenido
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
            <div className="space-y-6">
              {/* Summary cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-white rounded-xl border border-border p-4 text-center">
                  <p className="text-2xl font-bold text-fuchsia-600">{publicaciones.length}</p>
                  <p className="text-[10px] text-text-muted mt-1">Total contenido</p>
                </div>
                <div className="bg-white rounded-xl border border-border p-4 text-center">
                  <p className="text-2xl font-bold text-purple-600">{publicaciones.filter((p: any) => p.publicado_instagram).length}</p>
                  <p className="text-[10px] text-text-muted mt-1">Publicados IG</p>
                </div>
                <div className="bg-white rounded-xl border border-border p-4 text-center">
                  <p className="text-2xl font-bold text-pink-600">{publicaciones.filter((p: any) => p.tipo === 'post').length}</p>
                  <p className="text-[10px] text-text-muted mt-1">Posts</p>
                </div>
                <div className="bg-white rounded-xl border border-border p-4 text-center">
                  <p className="text-2xl font-bold text-blue-600">{publicaciones.filter((p: any) => p.tipo === 'carrusel').length}</p>
                  <p className="text-[10px] text-text-muted mt-1">Carruseles</p>
                </div>
              </div>

              {/* Grouped by property */}
              {(() => {
                const grouped: Record<string, any[]> = {}
                publicaciones.forEach((pub: any) => {
                  const key = `${pub.propiedad_source}-${pub.propiedad_id}`
                  if (!grouped[key]) grouped[key] = []
                  grouped[key].push(pub)
                })
                return Object.entries(grouped).map(([key, pubs]) => {
                  const first = pubs[0]
                  const igCount = pubs.filter(p => p.publicado_instagram).length
                  const tipos = pubs.reduce((acc: Record<string, number>, p) => { acc[p.tipo] = (acc[p.tipo] || 0) + 1; return acc }, {})
                  const lastPub = pubs[0]
                  const firstPub = pubs[pubs.length - 1]

                  return (
                    <div key={key} className="bg-white rounded-xl border border-border overflow-hidden">
                      {/* Property header */}
                      <div className="p-4 bg-gradient-to-r from-fuchsia-50 to-white border-b border-border">
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="flex items-center gap-2">
                              <h3 className="font-bold text-sm">{first.propiedad_nombre}</h3>
                              <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${
                                first.propiedad_source === 'admin_airbnb' ? 'bg-purple-100 text-purple-700' : 'bg-green-100 text-green-700'
                              }`}>{first.propiedad_source === 'admin_airbnb' ? 'Airbnb' : 'Venta'}</span>
                            </div>
                            <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1.5 text-xs text-text-muted">
                              <span><strong className="text-fuchsia-600">{pubs.length}</strong> publicaciones</span>
                              <span><strong className="text-purple-600">{igCount}</strong> en Instagram</span>
                              {Object.entries(tipos).map(([tipo, count]) => {
                                const conf = TIPO_LABELS[tipo] || TIPO_LABELS.post
                                return <span key={tipo} className={`px-1.5 py-0.5 rounded-full text-[10px] ${conf.color}`}>{count} {conf.label}</span>
                              })}
                            </div>
                            <p className="text-[10px] text-text-muted mt-1">
                              Primer post: {fmtDate(firstPub.fecha_publicacion || firstPub.created_at)} · Último: {fmtDate(lastPub.fecha_publicacion || lastPub.created_at)}
                            </p>
                          </div>
                          <button
                            onClick={() => {
                              const prop = allProperties.find(p => p.id === first.propiedad_id && p.source === first.propiedad_source)
                              if (prop) handleOpenWizard(prop)
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-fuchsia-500 text-white rounded-lg hover:bg-fuchsia-600 transition-colors shrink-0"
                          >
                            <Sparkles size={12} /> Nuevo
                          </button>
                        </div>
                      </div>
                      {/* Posts list */}
                      <div className="divide-y divide-border">
                        {pubs.map((pub: any) => {
                          const tipoConf = TIPO_LABELS[pub.tipo] || TIPO_LABELS.post
                          const TipoIcon = tipoConf.icon
                          return (
                            <div key={pub.id} className="flex items-center justify-between px-4 py-2.5 hover:bg-fuchsia-50/20 transition-colors">
                              <div className="flex items-center gap-3 min-w-0 flex-1">
                                <span className={`inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full font-medium shrink-0 ${tipoConf.color}`}>
                                  <TipoIcon size={10} /> {tipoConf.label}
                                </span>
                                <p className="text-xs text-text-muted truncate">{pub.caption?.substring(0, 60) || 'Sin caption'}{pub.caption?.length > 60 ? '...' : ''}</p>
                              </div>
                              <div className="flex items-center gap-2 shrink-0 ml-2">
                                {pub.publicado_instagram ? (
                                  <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-gradient-to-r from-purple-100 to-pink-100 text-purple-700 font-medium">IG</span>
                                ) : (
                                  <button onClick={() => handleMarkPublished(pub.id)}
                                    className="text-[10px] px-1.5 py-0.5 rounded-full bg-gray-100 text-text-muted hover:bg-pink-100 hover:text-pink-700 transition-colors">
                                    Marcar IG
                                  </button>
                                )}
                                <span className="text-[10px] text-text-muted">{fmtDateTime(pub.fecha_publicacion || pub.created_at)}</span>
                                {pub.caption && (
                                  <button onClick={() => { navigator.clipboard.writeText(pub.caption) }}
                                    className="p-1 rounded text-text-muted hover:text-fuchsia-600 hover:bg-fuchsia-50 transition-colors" title="Copiar caption">
                                    <FileText size={12} />
                                  </button>
                                )}
                                <button onClick={() => handleDelete(pub.id)}
                                  className="p-1 rounded text-text-muted hover:text-red-600 hover:bg-red-50 transition-colors" title="Eliminar">
                                  <Trash2 size={12} />
                                </button>
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  )
                })
              })()}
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
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm text-text-muted">{alertas.length} propiedad{alertas.length !== 1 ? 'es' : ''} necesita{alertas.length !== 1 ? 'n' : ''} atención</p>
              </div>
              {alertas.map((alerta: any) => {
                const isNever = alerta.dias === null
                const urgency = isNever ? 'critical' : alerta.dias > 60 ? 'critical' : alerta.dias > 30 ? 'warning' : 'info'
                const urgencyColors = {
                  critical: 'border-red-300 bg-red-50/50',
                  warning: 'border-amber-300 bg-amber-50/50',
                  info: 'border-blue-200 bg-blue-50/30',
                }
                const urgencyIcon = {
                  critical: 'bg-red-100 text-red-600',
                  warning: 'bg-amber-100 text-amber-600',
                  info: 'bg-blue-100 text-blue-600',
                }
                const sourceLabel = alerta.source === 'admin_airbnb' ? 'Airbnb' : 'Venta/Arriendo'
                const propPubs = publicaciones.filter((p: any) => p.propiedad_id === alerta.id && p.propiedad_source === alerta.source)
                const lastPub = propPubs.length > 0 ? propPubs[0] : null

                return (
                  <div key={`${alerta.source}-${alerta.id}`} className={`bg-white rounded-xl border p-4 ${urgencyColors[urgency]}`}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 flex-1">
                        <div className={`p-2 rounded-lg mt-0.5 ${urgencyIcon[urgency]}`}>
                          <AlertTriangle size={18} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="font-semibold text-sm">{alerta.nombre || 'Sin nombre'}</p>
                            <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${
                              alerta.source === 'admin_airbnb' ? 'bg-purple-100 text-purple-700' : 'bg-green-100 text-green-700'
                            }`}>{sourceLabel}</span>
                          </div>
                          <p className="text-xs text-text-muted mt-0.5">
                            {alerta.direccion && `${alerta.direccion} · `}{alerta.ciudad || 'Quito'}
                            {alerta.tipo && ` · ${alerta.tipo}`}
                          </p>
                          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
                            {isNever ? (
                              <span className="text-red-600 font-medium">Nunca se ha generado contenido</span>
                            ) : (
                              <span className="text-amber-700 font-medium">{alerta.dias} días sin contenido nuevo</span>
                            )}
                            {lastPub && (
                              <span className="text-text-muted">
                                Último: {fmtDate(lastPub.created_at)} — {TIPO_LABELS[lastPub.tipo]?.label || lastPub.tipo}
                                {lastPub.publicado_instagram ? ' (publicado IG)' : ' (borrador)'}
                              </span>
                            )}
                            <span className="text-text-muted">{propPubs.length} publicacion{propPubs.length !== 1 ? 'es' : ''} total</span>
                          </div>
                          {isNever && (
                            <p className="text-[10px] text-red-500 mt-1">Esta propiedad necesita contenido para atraer leads y cerrar ventas</p>
                          )}
                        </div>
                      </div>
                      <button
                        onClick={() => handleOpenWizard(alerta)}
                        disabled={generatingFor === alerta.id}
                        className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium bg-fuchsia-500 text-white rounded-lg hover:bg-fuchsia-600 transition-colors disabled:opacity-50 shrink-0"
                      >
                        {generatingFor === alerta.id ? <Loader2 size={12} className="animate-spin" /> : <Sparkles size={12} />}
                        Generar
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab: Calendario */}
      {activeTab === 'calendario' && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold">
              Calendario de Publicaciones — {new Date().toLocaleDateString('es-EC', { month: 'long', year: 'numeric' })}
            </h2>
            <div className="flex items-center gap-3 text-xs text-text-muted">
              <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-pink-400" /> Post</span>
              <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-blue-400" /> Carrusel</span>
              <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-red-400" /> Reel</span>
              <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-purple-400" /> IG</span>
              <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-gray-300" /> Borrador</span>
            </div>
          </div>
          <div className="bg-white rounded-xl border border-border overflow-hidden">
            <div className="grid grid-cols-7 border-b border-border">
              {['Dom', 'Lun', 'Mar', 'Mie', 'Jue', 'Vie', 'Sab'].map((d) => (
                <div key={d} className="p-2 text-center text-xs font-medium text-text-muted bg-fuchsia-50">{d}</div>
              ))}
            </div>
            <div className="grid grid-cols-7">
              {Array.from({ length: calendarData.firstDay }).map((_, i) => (
                <div key={`e-${i}`} className="p-2 border-b border-r border-border min-h-[70px] lg:min-h-[90px] bg-gray-50/50" />
              ))}
              {calendarData.days.map(({ day, pubs, scheduled }) => {
                const isToday = day === new Date().getDate()
                const hasContent = pubs.length > 0 || scheduled.length > 0
                return (
                  <div
                    key={day}
                    onClick={() => hasContent && setCalExpandedDay(calExpandedDay === day ? null : day)}
                    className={`p-1.5 border-b border-r border-border min-h-[70px] lg:min-h-[90px] transition-colors ${
                      isToday ? 'bg-fuchsia-50/50 ring-2 ring-inset ring-fuchsia-300' : hasContent ? 'bg-green-50/30 cursor-pointer hover:bg-green-100/40' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <p className={`text-xs font-medium ${isToday ? 'text-fuchsia-600 font-bold' : 'text-text-muted'}`}>{day}</p>
                      {hasContent && <span className="text-[8px] text-text-muted bg-gray-100 px-1 rounded">{pubs.length + scheduled.length}</span>}
                    </div>
                    {/* Scheduled posts - dashed style */}
                    {scheduled.slice(0, 2).map((s: any, i: number) => (
                      <div key={`s-${i}`} className="text-[8px] leading-tight px-1 py-0.5 rounded mb-0.5 truncate border border-dashed border-blue-400 bg-blue-50 text-blue-700">
                        <span className="font-medium">{s.propiedad_nombre?.substring(0, 8)}</span> ⏰
                      </div>
                    ))}
                    {pubs.slice(0, 3 - Math.min(scheduled.length, 2)).map((pub: any, i: number) => {
                      const conf = TIPO_LABELS[pub.tipo] || TIPO_LABELS.post
                      const isIG = pub.publicado_instagram
                      return (
                        <div key={i} className={`text-[8px] leading-tight px-1 py-0.5 rounded mb-0.5 truncate ${
                          isIG ? 'bg-gradient-to-r from-purple-100 to-pink-100 text-purple-700' : conf.color
                        }`} title={`${pub.propiedad_nombre} — ${conf.label}${isIG ? ' (Instagram)' : ' (borrador)'}`}>
                          <span className="font-medium">{pub.propiedad_nombre?.substring(0, 8) || conf.label}</span>
                          {isIG && <span className="ml-0.5">📸</span>}
                        </div>
                      )
                    })}
                    {pubs.length > 3 && <p className="text-[8px] text-text-muted text-center">+{pubs.length - 3} más</p>}
                  </div>
                )
              })}
            </div>
          </div>

          {/* Expanded day detail */}
          {calExpandedDay && (() => {
            const dayData = calendarData.days.find(d => d.day === calExpandedDay)
            if (!dayData || (dayData.pubs.length === 0 && dayData.scheduled.length === 0)) return null
            return (
              <div className="mt-4 bg-white rounded-xl border border-fuchsia-200 overflow-hidden">
                <div className="p-3 bg-fuchsia-50 border-b border-fuchsia-200 flex items-center justify-between">
                  <h3 className="font-bold text-sm">
                    {calExpandedDay} de {new Date().toLocaleDateString('es-EC', { month: 'long', timeZone: 'America/Guayaquil' })} — {dayData.pubs.length} publicada{dayData.pubs.length !== 1 ? 's' : ''}{dayData.scheduled.length > 0 ? ` · ${dayData.scheduled.length} programada${dayData.scheduled.length !== 1 ? 's' : ''}` : ''}
                  </h3>
                  <button onClick={() => setCalExpandedDay(null)} className="p-1 hover:bg-fuchsia-100 rounded"><X size={14} /></button>
                </div>
                <div className="divide-y divide-border">
                  {/* Scheduled posts */}
                  {dayData.scheduled.map((s: any, i: number) => (
                    <div key={`s-${i}`} className="p-3 flex items-start gap-3 bg-blue-50/30">
                      <div className="p-1.5 rounded-lg shrink-0 bg-blue-100 text-blue-600"><Calendar size={14} /></div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-medium text-sm">{s.propiedad_nombre}</p>
                          <span className="text-[10px] px-1.5 py-0.5 rounded-full font-medium border border-dashed border-blue-400 text-blue-700 bg-blue-50">Programada ⏰</span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-gray-100 text-text-muted">{(s.plataformas || []).join(', ')}</span>
                        </div>
                        {s.caption && <p className="text-xs text-text-muted mt-1 line-clamp-2">{s.caption}</p>}
                        <p className="text-[10px] text-blue-600 mt-1 font-medium">Publicar: {fmtDateTime(s.fecha_programada)}</p>
                      </div>
                      <button onClick={() => handleCancelScheduled(s.id)} className="p-1 rounded text-text-muted hover:text-red-600 hover:bg-red-50 shrink-0" title="Cancelar">
                        <X size={12} />
                      </button>
                    </div>
                  ))}
                  {/* Published posts */}
                  {dayData.pubs.map((pub: any, i: number) => {
                    const conf = TIPO_LABELS[pub.tipo] || TIPO_LABELS.post
                    const TipoIcon = conf.icon
                    return (
                      <div key={i} className="p-3 flex items-start gap-3">
                        <div className={`p-1.5 rounded-lg shrink-0 ${conf.color}`}><TipoIcon size={14} /></div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="font-medium text-sm">{pub.propiedad_nombre}</p>
                            <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${conf.color}`}>{conf.label}</span>
                            {pub.publicado_instagram && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-gradient-to-r from-purple-100 to-pink-100 text-purple-700 font-medium">Instagram</span>
                            )}
                          </div>
                          {pub.caption && <p className="text-xs text-text-muted mt-1 line-clamp-2">{pub.caption}</p>}
                          <p className="text-[10px] text-text-muted mt-1">{fmtDateTime(pub.fecha_publicacion || pub.created_at)}</p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          {pub.caption && (
                            <button onClick={() => navigator.clipboard.writeText(pub.caption)}
                              className="p-1 rounded text-text-muted hover:text-fuchsia-600 hover:bg-fuchsia-50" title="Copiar caption">
                              <FileText size={12} />
                            </button>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )
          })()}

          {/* Monthly summary */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
            <div className="bg-white rounded-lg border border-border p-3 text-center">
              <p className="text-lg font-bold text-fuchsia-600">
                {publicaciones.filter((p: any) => {
                  const d = p.fecha_publicacion || p.created_at
                  const thisMonth = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`
                  return d?.startsWith(thisMonth)
                }).length}
              </p>
              <p className="text-[10px] text-text-muted">Posts este mes</p>
            </div>
            <div className="bg-white rounded-lg border border-border p-3 text-center">
              <p className="text-lg font-bold text-purple-600">
                {publicaciones.filter((p: any) => {
                  const d = p.fecha_publicacion || p.created_at
                  const thisMonth = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`
                  return d?.startsWith(thisMonth) && p.publicado_instagram
                }).length}
              </p>
              <p className="text-[10px] text-text-muted">Publicados en IG</p>
            </div>
            <div className="bg-white rounded-lg border border-border p-3 text-center">
              <p className="text-lg font-bold text-green-600">
                {new Set(publicaciones.filter((p: any) => {
                  const d = p.fecha_publicacion || p.created_at
                  const thisMonth = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`
                  return d?.startsWith(thisMonth)
                }).map((p: any) => `${p.propiedad_source}-${p.propiedad_id}`)).size}
              </p>
              <p className="text-[10px] text-text-muted">Propiedades con contenido</p>
            </div>
            <div className="bg-white rounded-lg border border-border p-3 text-center">
              <p className="text-lg font-bold text-amber-600">
                {calendarData.days.filter(d => d.pubs.length > 0).length}
              </p>
              <p className="text-[10px] text-text-muted">Días activos</p>
            </div>
          </div>
        </div>
      )}

      {/* === ADS TAB === */}
      {activeTab === 'ads' && <AdsTab />}

      {/* Property Selector Modal */}
      {showPropSelector && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50" onClick={() => setShowPropSelector(false)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[80vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="sticky top-0 bg-white border-b border-border p-4 rounded-t-2xl z-10">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold">Seleccionar Propiedad</h2>
                <button onClick={() => setShowPropSelector(false)} className="p-1 hover:bg-gray-100 rounded-lg"><X size={18} /></button>
              </div>
              <p className="text-xs text-text-muted mt-1">Elige para qué propiedad quieres crear contenido</p>
            </div>
            <div className="p-4 space-y-2">
              {allProperties.map((prop) => (
                <button
                  key={`${prop.source}-${prop.id}`}
                  onClick={() => { setShowPropSelector(false); handleOpenWizard(prop) }}
                  className="w-full text-left p-3 rounded-xl border border-border hover:border-fuchsia-400 hover:bg-fuchsia-50/30 transition-all flex items-center justify-between group"
                >
                  <div>
                    <p className="font-medium text-sm group-hover:text-fuchsia-700">{prop.nombre}</p>
                    <p className="text-xs text-text-muted">{prop.direccion && `${prop.direccion} · `}{prop.tipo}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${
                      prop.source === 'admin_airbnb' ? 'bg-purple-100 text-purple-700' : 'bg-green-100 text-green-700'
                    }`}>{prop.source === 'admin_airbnb' ? 'Airbnb' : 'Venta'}</span>
                    <span className="text-xs text-text-muted">{pubCount(prop.id, prop.source)} posts</span>
                  </div>
                </button>
              ))}
              {allProperties.length === 0 && (
                <div className="text-center py-8">
                  <p className="text-text-muted text-sm">No hay propiedades registradas</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Native Content Wizard */}
      {wizardOpen && wizardProp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50" onClick={() => setWizardOpen(false)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            {/* Header */}
            <div className="sticky top-0 bg-white border-b border-border p-4 flex items-center justify-between rounded-t-2xl z-10">
              <div>
                <h2 className="text-lg font-bold flex items-center gap-2">
                  <Sparkles size={20} className="text-fuchsia-500" />
                  Crear Contenido
                </h2>
                <p className="text-xs text-text-muted">{wizardProp.nombre}</p>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs text-text-muted">Paso {wizardStep}/4</span>
                <button onClick={() => setWizardOpen(false)} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400">
                  <X size={18} />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-6">
              {/* Step 1: Content Type */}
              {wizardStep === 1 && (
                <div>
                  <h3 className="font-semibold mb-3">Tipo de contenido</h3>
                  <div className="grid grid-cols-3 gap-3">
                    {([
                      { id: 'post', label: 'Post', desc: 'Imagen 4:5', icon: Image },
                      { id: 'carrusel', label: 'Carrusel', desc: '2-10 imgs 4:5', icon: Image },
                      { id: 'reel', label: 'Reel / Video', desc: 'Video 9:16', icon: Video },
                    ] as const).map(({ id, label, desc, icon: Icon }) => (
                      <button
                        key={id}
                        onClick={() => setContentType(id)}
                        className={`p-4 rounded-xl border text-center transition-all ${
                          contentType === id
                            ? 'border-fuchsia-500 bg-fuchsia-50 ring-1 ring-fuchsia-500'
                            : 'border-border hover:border-fuchsia-300'
                        }`}
                      >
                        <Icon size={24} className={contentType === id ? 'text-fuchsia-500 mx-auto' : 'text-gray-400 mx-auto'} />
                        <p className="font-medium text-sm mt-2">{label}</p>
                        <p className="text-[10px] text-text-muted">{desc}</p>
                      </button>
                    ))}
                  </div>
                  <div className="flex justify-end mt-6">
                    <button onClick={() => setWizardStep(2)}
                      className="px-6 py-2 bg-fuchsia-500 text-white rounded-lg text-sm font-medium hover:bg-fuchsia-600 transition-colors">
                      Siguiente
                    </button>
                  </div>
                </div>
              )}

              {/* Step 2: Select Media */}
              {wizardStep === 2 && (
                <div>
                  <h3 className="font-semibold mb-1">Seleccionar {contentType === 'reel' ? 'video' : 'fotos'}</h3>
                  <p className="text-xs text-text-muted mb-3">
                    {contentType === 'post' && 'Selecciona 1 imagen (formato 4:5 recomendado)'}
                    {contentType === 'carrusel' && `Selecciona 2-10 imágenes (${selectedMedia.length} seleccionadas)`}
                    {contentType === 'reel' && 'Selecciona 1 video (formato 9:16 recomendado)'}
                  </p>

                  {/* Gallery from property */}
                  {(() => {
                    const galeria = Array.isArray(wizardProp.galeria) ? wizardProp.galeria : []
                    const mediaType = contentType === 'reel' ? 'video' : 'foto'
                    const filtered = galeria.filter((item: any) => item.tipo === mediaType)

                    if (filtered.length === 0) {
                      return (
                        <div className="text-center py-8 bg-gray-50 rounded-xl border border-dashed border-border">
                          <Image size={32} className="mx-auto text-gray-300 mb-2" />
                          <p className="text-sm text-text-muted">
                            Esta propiedad no tiene {mediaType === 'video' ? 'videos' : 'fotos'} en su galería
                          </p>
                          <p className="text-xs text-text-muted mt-1">Agrega medios en la ficha de la propiedad</p>
                        </div>
                      )
                    }

                    return (
                      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                        {filtered.map((item: any, idx: number) => {
                          const isSelected = selectedMedia.includes(item.url)
                          const canSelect = contentType === 'post' ? selectedMedia.length < 1 || isSelected
                            : contentType === 'carrusel' ? selectedMedia.length < 10 || isSelected
                            : selectedMedia.length < 1 || isSelected

                          return (
                            <button
                              key={idx}
                              onClick={() => {
                                if (isSelected) {
                                  setSelectedMedia(selectedMedia.filter(u => u !== item.url))
                                } else if (canSelect) {
                                  if (contentType === 'post' || contentType === 'reel') {
                                    setSelectedMedia([item.url])
                                  } else {
                                    setSelectedMedia([...selectedMedia, item.url])
                                  }
                                }
                              }}
                              className={`relative rounded-lg overflow-hidden border-2 transition-all ${
                                isSelected ? 'border-fuchsia-500 ring-2 ring-fuchsia-300' : canSelect ? 'border-transparent hover:border-fuchsia-300' : 'border-transparent opacity-40'
                              }`}
                            >
                              {item.tipo === 'video' ? (
                                <div className="w-full h-20 bg-gray-100 flex items-center justify-center">
                                  <Video size={20} className="text-gray-400" />
                                </div>
                              ) : (
                                <img src={item.url} alt="" className="w-full h-20 object-cover" />
                              )}
                              {isSelected && (
                                <div className="absolute inset-0 bg-fuchsia-500/20 flex items-center justify-center">
                                  <Check size={20} className="text-white drop-shadow-lg" />
                                </div>
                              )}
                            </button>
                          )
                        })}
                      </div>
                    )
                  })()}

                  {/* Manual URL input — like GaleriaEditor */}
                  <div className="mt-4 pt-4 border-t border-border">
                    <p className="text-xs text-text-muted mb-2">Agregar URLs de imagen/video:</p>
                    <div className="flex gap-2 mb-2">
                      <select value={wizardNewTipo} onChange={(e) => setWizardNewTipo(e.target.value as 'foto' | 'video')}
                        className="px-2 py-2 text-sm border border-border rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-fuchsia-400/20">
                        <option value="foto">Foto</option>
                        <option value="video">Video</option>
                      </select>
                      <input
                        value={wizardNewUrl}
                        onChange={(e) => setWizardNewUrl(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault()
                            const url = wizardNewUrl.trim()
                            if (url) {
                              const directUrl = driveToDirectUrl(url)
                              setSelectedMedia(prev => contentType === 'post' || contentType === 'reel' ? [directUrl] : [...prev, directUrl])
                              setWizardNewUrl('')
                            }
                          }
                        }}
                        className="flex-1 px-3 py-2 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-fuchsia-400/20"
                        placeholder="Pegar URL de foto/video o Google Drive..."
                      />
                      <button type="button" onClick={() => {
                        const url = wizardNewUrl.trim()
                        if (url) {
                          const directUrl = driveToDirectUrl(url)
                          setSelectedMedia(prev => contentType === 'post' || contentType === 'reel' ? [directUrl] : [...prev, directUrl])
                          setWizardNewUrl('')
                        }
                      }}
                        className="px-3 py-2 bg-fuchsia-500 text-white rounded-lg text-sm hover:bg-fuchsia-600 transition-colors">
                        <ImagePlus size={16} />
                      </button>
                    </div>
                    {/* Show manually added URLs as thumbnails */}
                    {selectedMedia.length > 0 && (
                      <div className="flex flex-wrap gap-2 mt-2">
                        {selectedMedia.map((url, idx) => (
                          <div key={idx} className="relative group">
                            <img src={url} alt={`Media ${idx + 1}`}
                              className="w-16 h-16 rounded-lg object-cover border-2 border-fuchsia-400"
                              onError={(e) => { (e.target as HTMLImageElement).className = 'w-16 h-16 rounded-lg bg-red-50 border-2 border-red-200 flex items-center justify-center' }} />
                            <button type="button" onClick={() => setSelectedMedia(selectedMedia.filter((_, i) => i !== idx))}
                              className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center text-xs opacity-0 group-hover:opacity-100 transition-opacity">
                              <X size={10} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                    <p className="text-[10px] text-text-muted mt-1">Links de Google Drive se convierten automáticamente.</p>
                  </div>

                  <div className="flex justify-between mt-6">
                    <button onClick={() => setWizardStep(1)}
                      className="px-4 py-2 text-sm text-text-muted bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors">
                      Atrás
                    </button>
                    <button onClick={() => { setWizardStep(3); handleGenerateCaptions() }}
                      disabled={selectedMedia.length === 0}
                      className="px-6 py-2 bg-fuchsia-500 text-white rounded-lg text-sm font-medium hover:bg-fuchsia-600 transition-colors disabled:opacity-50">
                      Siguiente
                    </button>
                  </div>
                </div>
              )}

              {/* Step 3: AI Caption */}
              {wizardStep === 3 && (
                <div>
                  <h3 className="font-semibold mb-3">Caption generado por IA</h3>

                  {generatingCaptions ? (
                    <div className="flex items-center justify-center py-12">
                      <Loader2 size={24} className="animate-spin text-fuchsia-500 mr-2" />
                      <span className="text-sm text-text-muted">Generando opciones con IA...</span>
                    </div>
                  ) : (
                    <>
                      {captionOptions.length > 0 && (
                        <div className="space-y-2 mb-4">
                          <p className="text-xs text-text-muted">Selecciona una opción como base:</p>
                          {captionOptions.map((opt, idx) => (
                            <button
                              key={idx}
                              onClick={() => setSelectedCaption(opt.text + '\n\n' + opt.hashtags.join(' '))}
                              className={`w-full text-left p-3 rounded-lg border transition-all text-sm ${
                                selectedCaption.startsWith(opt.text)
                                  ? 'border-fuchsia-500 bg-fuchsia-50'
                                  : 'border-border hover:border-fuchsia-300'
                              }`}
                            >
                              <p className="line-clamp-3">{opt.text}</p>
                              <p className="text-[10px] text-fuchsia-500 mt-1">{opt.hashtags.join(' ')}</p>
                            </button>
                          ))}
                        </div>
                      )}

                      <div>
                        <label className="text-xs text-text-muted block mb-1">Editar caption final:</label>
                        <textarea
                          value={selectedCaption}
                          onChange={(e) => setSelectedCaption(e.target.value)}
                          rows={6}
                          className="w-full px-3 py-2 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-fuchsia-400/30 resize-none"
                          placeholder="Escribe tu caption aquí..."
                        />
                        <div className="flex items-center gap-2 mt-2">
                          <button onClick={handleGenerateCaptions}
                            className="inline-flex items-center gap-1 text-xs text-fuchsia-600 hover:text-fuchsia-700">
                            <Sparkles size={12} /> Regenerar opciones
                          </button>
                          <span className="text-[10px] text-text-muted">{selectedCaption.length} caracteres</span>
                        </div>
                      </div>
                    </>
                  )}

                  <div className="flex justify-between mt-6">
                    <button onClick={() => setWizardStep(2)}
                      className="px-4 py-2 text-sm text-text-muted bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors">
                      Atrás
                    </button>
                    <button onClick={() => setWizardStep(4)}
                      disabled={!selectedCaption}
                      className="px-6 py-2 bg-fuchsia-500 text-white rounded-lg text-sm font-medium hover:bg-fuchsia-600 transition-colors disabled:opacity-50">
                      Siguiente
                    </button>
                  </div>
                </div>
              )}

              {/* Step 4: Preview & Publish */}
              {wizardStep === 4 && (
                <div>
                  <h3 className="font-semibold mb-3">Preview y publicación</h3>

                  {/* Preview */}
                  <div className="bg-gray-50 rounded-xl p-4 mb-4">
                    <div className="flex items-center gap-2 mb-3">
                      <div className="w-8 h-8 rounded-full bg-fuchsia-500 flex items-center justify-center text-white text-xs font-bold">321</div>
                      <span className="text-sm font-medium">321 Soluciones Inmobiliarias</span>
                    </div>
                    {selectedMedia.length > 0 && (
                      <div className={`mb-3 rounded-lg overflow-hidden ${contentType === 'reel' ? 'aspect-[9/16] max-h-64' : 'aspect-[4/5] max-h-64'}`}>
                        {selectedMedia.length === 1 ? (
                          <img src={selectedMedia[0]} alt="Preview" className="w-full h-full object-cover" />
                        ) : (
                          <div className="flex gap-1 h-full overflow-x-auto">
                            {selectedMedia.map((url, i) => (
                              <img key={i} src={url} alt="" className="h-full min-w-[60%] object-cover flex-shrink-0" />
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                    <p className="text-sm whitespace-pre-wrap">{selectedCaption}</p>
                  </div>

                  {/* Platform selection */}
                  <div className="mb-4">
                    <p className="text-xs font-medium mb-2">Publicar en:</p>
                    <div className="flex gap-2">
                      {['instagram', 'facebook'].map((p) => (
                        <button
                          key={p}
                          onClick={() => {
                            setPublishPlatforms(prev =>
                              prev.includes(p) ? prev.filter(x => x !== p) : [...prev, p]
                            )
                          }}
                          className={`px-4 py-2 rounded-lg text-sm font-medium border transition-all ${
                            publishPlatforms.includes(p)
                              ? 'border-fuchsia-500 bg-fuchsia-50 text-fuchsia-700'
                              : 'border-border text-text-muted hover:border-fuchsia-300'
                          }`}
                        >
                          {p === 'instagram' ? 'Instagram' : 'Facebook'}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Format info */}
                  <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 mb-4">
                    <p className="text-xs text-amber-800">
                      <strong>Formato requerido:</strong>{' '}
                      {contentType === 'post' && 'Imagen 4:5 (1080x1350px recomendado)'}
                      {contentType === 'carrusel' && `Carrusel 4:5 (${selectedMedia.length} imágenes, 1080x1350px cada una)`}
                      {contentType === 'reel' && 'Video 9:16 (1080x1920px recomendado)'}
                    </p>
                  </div>

                  <div className="flex justify-between">
                    <button onClick={() => setWizardStep(3)}
                      className="px-4 py-2 text-sm text-text-muted bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors">
                      Atrás
                    </button>
                    <div className="flex gap-2">
                      <button onClick={handleSaveDraft}
                        className="px-4 py-2 text-sm text-text-muted bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors">
                        Guardar borrador
                      </button>
                      <button onClick={() => setShowScheduleModal(true)}
                        disabled={publishPlatforms.length === 0}
                        className="px-4 py-2 bg-blue-500 text-white rounded-lg text-sm font-medium hover:bg-blue-600 transition-colors disabled:opacity-50 inline-flex items-center gap-1">
                        <Calendar size={14} /> Programar
                      </button>
                      <button onClick={handlePublish}
                        disabled={publishing || publishPlatforms.length === 0}
                        className="px-6 py-2 bg-fuchsia-500 text-white rounded-lg text-sm font-medium hover:bg-fuchsia-600 transition-colors disabled:opacity-50 inline-flex items-center gap-2">
                        {publishing ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
                        Publicar
                      </button>
                    </div>

                    {/* Schedule Modal */}
                    {showScheduleModal && (
                      <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
                        <div className="absolute inset-0 bg-black/50" onClick={() => setShowScheduleModal(false)} />
                        <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6" onClick={(e) => e.stopPropagation()}>
                          <h3 className="font-bold text-lg mb-4 flex items-center gap-2"><Calendar size={20} className="text-blue-500" /> Programar Publicación</h3>
                          <div className="space-y-3">
                            <div>
                              <label className="text-xs text-text-muted block mb-1">Fecha</label>
                              <input type="date" value={scheduleDate} onChange={(e) => setScheduleDate(e.target.value)}
                                min={new Date().toISOString().split('T')[0]}
                                className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400/30" />
                            </div>
                            <div>
                              <label className="text-xs text-text-muted block mb-1">Hora (Ecuador)</label>
                              <input type="time" value={scheduleTime} onChange={(e) => setScheduleTime(e.target.value)}
                                className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400/30" />
                            </div>
                            <div className="bg-blue-50 rounded-lg p-3 text-xs text-blue-800">
                              <p className="font-medium">Plataformas: {publishPlatforms.join(', ')}</p>
                              <p>Tipo: {contentType} · {selectedMedia.length} archivo{selectedMedia.length !== 1 ? 's' : ''}</p>
                              <p>Propiedad: {wizardProp?.nombre}</p>
                            </div>
                          </div>
                          <div className="flex justify-end gap-2 mt-4">
                            <button onClick={() => setShowScheduleModal(false)} className="px-4 py-2 text-sm text-text-muted bg-gray-100 rounded-lg hover:bg-gray-200">Cancelar</button>
                            <button onClick={handleSchedulePost}
                              disabled={scheduling || !scheduleDate}
                              className="px-6 py-2 bg-blue-500 text-white rounded-lg text-sm font-medium hover:bg-blue-600 disabled:opacity-50 inline-flex items-center gap-2">
                              {scheduling ? <Loader2 size={14} className="animate-spin" /> : <Calendar size={14} />}
                              Programar
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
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

// ==================== ADS TAB COMPONENT ====================
const OBJETIVOS = [
  { value: 'OUTCOME_AWARENESS', label: 'Alcance / Reconocimiento' },
  { value: 'OUTCOME_ENGAGEMENT', label: 'Interacción' },
  { value: 'OUTCOME_TRAFFIC', label: 'Tráfico al sitio' },
  { value: 'OUTCOME_LEADS', label: 'Generación de leads' },
  { value: 'OUTCOME_SALES', label: 'Ventas / Conversiones' },
]

const ESTADO_STYLES: Record<string, string> = {
  activa: 'bg-green-100 text-green-700',
  pausada: 'bg-yellow-100 text-yellow-700',
  borrador: 'bg-gray-100 text-gray-600',
  error: 'bg-red-100 text-red-700',
  finalizada: 'bg-blue-100 text-blue-700',
}

function AdsTab() {
  const [campaigns, setCampaigns] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({
    nombre: '', objetivo: 'OUTCOME_AWARENESS', presupuesto_diario: 5,
    fecha_inicio: '', fecha_fin: '', sinFechaFin: false, age_min: 25, age_max: 55,
  })

  const load = async () => {
    setLoading(true)
    try {
      const res = await fetchCampaigns()
      setCampaigns(res.campaigns || [])
    } catch (e) { console.error(e) }
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const handleCreate = async () => {
    if (!form.nombre || !form.fecha_inicio || (!form.fecha_fin && !form.sinFechaFin)) return alert('Completa nombre y fechas')
    setCreating(true)
    try {
      await createCampaign({
        nombre: form.nombre,
        objetivo: form.objetivo,
        presupuesto_diario: form.presupuesto_diario,
        fecha_inicio: form.fecha_inicio,
        ...(form.sinFechaFin ? {} : { fecha_fin: form.fecha_fin }),
        audiencia: { age_min: form.age_min, age_max: form.age_max },
      })
      setShowForm(false)
      setForm({ nombre: '', objetivo: 'OUTCOME_AWARENESS', presupuesto_diario: 5, fecha_inicio: '', fecha_fin: '', sinFechaFin: false, age_min: 25, age_max: 55 })
      await load()
    } catch (e: any) { alert(e.message || 'Error creando campaña') }
    setCreating(false)
  }

  const handleControl = async (id: string, action: string) => {
    try {
      if (action === 'pause') await pauseCampaign(id)
      else if (action === 'resume') await resumeCampaign(id)
      else if (action === 'delete') {
        if (!confirm('¿Eliminar esta campaña?')) return
        await fetch('/api/post-pro/ads', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'delete_campaign', id }) })
      }
      await load()
    } catch (e: any) { alert(e.message) }
  }

  if (loading) return <div className="flex justify-center py-12"><Loader2 className="animate-spin text-fuchsia-500" size={28} /></div>

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-bold text-lg flex items-center gap-2"><Megaphone size={20} className="text-fuchsia-500" /> Campañas Meta Ads</h2>
        <button onClick={() => setShowForm(!showForm)} className="px-3 py-1.5 bg-fuchsia-500 text-white text-xs font-medium rounded-lg hover:bg-fuchsia-600 inline-flex items-center gap-1">
          <Plus size={14} /> Nueva Campaña
        </button>
      </div>

      {showForm && (
        <div className="bg-white rounded-xl border border-fuchsia-200 p-5 space-y-3">
          <input value={form.nombre} onChange={e => setForm({...form, nombre: e.target.value})} placeholder="Nombre de la campaña" className="w-full border border-border rounded-lg px-3 py-2 text-sm" />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-text-muted">Objetivo</label>
              <select value={form.objetivo} onChange={e => setForm({...form, objetivo: e.target.value})} className="w-full border border-border rounded-lg px-3 py-2 text-sm">
                {OBJETIVOS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs text-text-muted">Presupuesto diario (USD)</label>
              <input type="number" value={form.presupuesto_diario} onChange={e => setForm({...form, presupuesto_diario: Number(e.target.value)})} className="w-full border border-border rounded-lg px-3 py-2 text-sm" min={1} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="text-xs text-text-muted">Fecha inicio</label><input type="date" value={form.fecha_inicio} onChange={e => setForm({...form, fecha_inicio: e.target.value})} className="w-full border border-border rounded-lg px-3 py-2 text-sm" /></div>
            <div>
              <div className="flex items-center justify-between">
                <label className="text-xs text-text-muted">Fecha fin</label>
                <label className="text-[10px] text-text-muted flex items-center gap-1 cursor-pointer">
                  <input type="checkbox" checked={form.sinFechaFin} onChange={e => setForm({...form, sinFechaFin: e.target.checked, fecha_fin: ''})} className="rounded" />
                  Indefinida
                </label>
              </div>
              <input type="date" value={form.fecha_fin} onChange={e => setForm({...form, fecha_fin: e.target.value})} disabled={form.sinFechaFin} className="w-full border border-border rounded-lg px-3 py-2 text-sm disabled:opacity-40 disabled:bg-gray-50" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="text-xs text-text-muted">Edad mínima</label><input type="number" value={form.age_min} onChange={e => setForm({...form, age_min: Number(e.target.value)})} className="w-full border border-border rounded-lg px-3 py-2 text-sm" /></div>
            <div><label className="text-xs text-text-muted">Edad máxima</label><input type="number" value={form.age_max} onChange={e => setForm({...form, age_max: Number(e.target.value)})} className="w-full border border-border rounded-lg px-3 py-2 text-sm" /></div>
          </div>
          <div className="flex gap-2 pt-1">
            <button onClick={handleCreate} disabled={creating} className="px-4 py-2 bg-fuchsia-500 text-white text-sm font-medium rounded-lg hover:bg-fuchsia-600 disabled:opacity-50 inline-flex items-center gap-1">
              {creating ? <Loader2 size={14} className="animate-spin" /> : <Megaphone size={14} />} Crear Campaña
            </button>
            <button onClick={() => setShowForm(false)} className="px-4 py-2 bg-gray-100 text-text-muted text-sm rounded-lg hover:bg-gray-200">Cancelar</button>
          </div>
        </div>
      )}

      {campaigns.length === 0 ? (
        <div className="text-center py-12 text-text-muted">
          <Megaphone size={32} className="mx-auto mb-2 opacity-30" />
          <p className="text-sm">No hay campañas aún</p>
        </div>
      ) : (
        <div className="space-y-3">
          {campaigns.map((c: any) => (
            <div key={c.id} className="bg-white rounded-xl border border-border p-4">
              <div className="flex items-center justify-between mb-2">
                <div>
                  <h3 className="font-bold text-sm">{c.nombre}</h3>
                  <p className="text-xs text-text-muted">{OBJETIVOS.find(o => o.value === c.objetivo)?.label || c.objetivo}</p>
                </div>
                <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${ESTADO_STYLES[c.estado] || 'bg-gray-100'}`}>{c.estado}</span>
              </div>
              <div className="grid grid-cols-4 gap-2 mb-3">
                <div className="text-center"><p className="text-sm font-bold text-green-600">${c.presupuesto_diario}/día</p><p className="text-[9px] text-text-muted">Presupuesto</p></div>
                <div className="text-center"><p className="text-sm font-bold text-blue-600">{c.metricas?.reach?.toLocaleString() || '-'}</p><p className="text-[9px] text-text-muted">Alcance</p></div>
                <div className="text-center"><p className="text-sm font-bold text-purple-600">{c.metricas?.clicks || '-'}</p><p className="text-[9px] text-text-muted">Clicks</p></div>
                <div className="text-center"><p className="text-sm font-bold text-fuchsia-600">${c.metricas?.spend || '0'}</p><p className="text-[9px] text-text-muted">Gastado</p></div>
              </div>
              {c.error_mensaje && <p className="text-xs text-red-500 mb-2">{c.error_mensaje}</p>}
              <div className="flex gap-2">
                {c.estado === 'pausada' && <button onClick={() => handleControl(c.id, 'resume')} className="px-2 py-1 text-xs bg-green-100 text-green-700 rounded-lg hover:bg-green-200 inline-flex items-center gap-1"><Play size={10} /> Activar</button>}
                {c.estado === 'activa' && <button onClick={() => handleControl(c.id, 'pause')} className="px-2 py-1 text-xs bg-yellow-100 text-yellow-700 rounded-lg hover:bg-yellow-200 inline-flex items-center gap-1"><Pause size={10} /> Pausar</button>}
                <button onClick={() => handleControl(c.id, 'delete')} className="px-2 py-1 text-xs bg-red-50 text-red-500 rounded-lg hover:bg-red-100 inline-flex items-center gap-1"><Trash2 size={10} /> Eliminar</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
