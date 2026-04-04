'use client'

import { useState, useEffect } from 'react'
import {
  Megaphone, Plus, Loader2, Sparkles, Play, Pause, Trash2, Eye, ChevronDown, ChevronRight,
  Building2, Home, Package, Image, Video, Send, ArrowLeft, Check, X, RefreshCw, Zap,
} from 'lucide-react'
import { fetchAdsBoom, adsBoomAction } from '@/lib/api'
import { useAuth } from '@/lib/auth-context'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'

const OBJETIVOS = [
  { value: 'OUTCOME_AWARENESS', label: 'Alcance / Reconocimiento', desc: 'Maximizar visibilidad' },
  { value: 'OUTCOME_ENGAGEMENT', label: 'Interaccion', desc: 'Likes, comentarios, shares' },
  { value: 'OUTCOME_TRAFFIC', label: 'Trafico', desc: 'Visitas al sitio web' },
  { value: 'OUTCOME_LEADS', label: 'Generacion de Leads', desc: 'Formularios, contactos' },
  { value: 'OUTCOME_SALES', label: 'Ventas / Conversiones', desc: 'Compras, reservas' },
]

const CTA_OPTIONS = [
  { value: 'LEARN_MORE', label: 'Mas Informacion' },
  { value: 'CONTACT_US', label: 'Contactanos' },
  { value: 'WHATSAPP_MESSAGE', label: 'Enviar WhatsApp' },
  { value: 'SHOP_NOW', label: 'Comprar Ahora' },
  { value: 'GET_QUOTE', label: 'Pedir Cotizacion' },
  { value: 'SIGN_UP', label: 'Registrarse' },
  { value: 'BOOK_NOW', label: 'Reservar Ahora' },
  { value: 'SEE_DETAILS', label: 'Ver Detalles' },
  { value: 'GET_DIRECTIONS', label: 'Como Llegar' },
  { value: 'CALL_NOW', label: 'Llamar Ahora' },
]
const ESTADO_STYLES: Record<string, string> = {
  activa: 'bg-green-100 text-green-700', pausada: 'bg-yellow-100 text-yellow-700',
  borrador: 'bg-gray-100 text-gray-600', error: 'bg-red-100 text-red-700',
}
const SOURCE_ICONS: Record<string, any> = { properties: Building2, admin_airbnb: Home, catalogo_321: Package }

type Step = 'list' | 'select_source' | 'choose_mode' | 'ai_review' | 'manual_campaign' | 'manual_adset' | 'manual_ads'
type NewAd = { nombre: string; copy_text: string; headline: string; cta_type: string; image_url: string; media_type: 'image' | 'carousel' | 'video'; carousel_urls: string[] }

export default function AdsBoomPage() {
  const { agent } = useAuth()
  const searchParams = useSearchParams()
  const [campaigns, setCampaigns] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [step, setStep] = useState<Step>('list')
  const [sources, setSources] = useState<any[]>([])
  const [selectedSource, setSelectedSource] = useState<any>(null)
  const [expandedCamp, setExpandedCamp] = useState<string | null>(null)
  const [expandedAdset, setExpandedAdset] = useState<string | null>(null)
  const [processing, setProcessing] = useState(false)

  // AI mode state
  const [aiPlan, setAiPlan] = useState<any>(null)
  const [aiObjective, setAiObjective] = useState('OUTCOME_AWARENESS')
  const [sourceFilter, setSourceFilter] = useState('all')

  // Manual mode state
  const [manualForm, setManualForm] = useState({
    nombre: '', objetivo: 'OUTCOME_AWARENESS', presupuesto: 5,
    fecha_inicio: new Date().toISOString().split('T')[0], fecha_fin: '', sinFechaFin: true,
    budget_type: 'abo' as 'abo' | 'cbo',
  })
  const [newAdsetForm, setNewAdsetForm] = useState({
    nombre: '', presupuesto: 5, age_min: 25, age_max: 55,
    gender: 0 as 0 | 1 | 2, // 0=all, 1=male, 2=female
    locations: 'EC',
    interests: '',
    placements: 'advantage' as 'advantage' | 'manual',
  })
  const [selectedAdset, setSelectedAdset] = useState<any>(null)
  const [newAd, setNewAd] = useState<NewAd>({ nombre: '', copy_text: '', headline: '', cta_type: 'LEARN_MORE', image_url: '', media_type: 'image', carousel_urls: [] })
  const [createdCampaign, setCreatedCampaign] = useState<any>(null)
  const [createdAdsets, setCreatedAdsets] = useState<any[]>([])

  const load = async () => {
    setLoading(true)
    try {
      const res = await fetchAdsBoom()
      setCampaigns(res.campaigns || [])
    } catch (e) { console.error(e) }
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  // Handle deep link from property/product detail pages
  useEffect(() => {
    const tipo = searchParams.get('source_type')
    const id = searchParams.get('source_id')
    if (tipo && id) {
      loadSources().then(() => {
        // Will be set after sources load
      })
      setStep('select_source')
    }
  }, [searchParams])

  const loadSources = async () => {
    const res = await adsBoomAction('get_sources')
    setSources(res.sources || [])
    // Auto-select if deep link
    const tipo = searchParams.get('source_type')
    const id = searchParams.get('source_id')
    if (tipo && id) {
      const match = (res.sources || []).find((s: any) => s.source === tipo && s.id === id)
      if (match) {
        setSelectedSource(match)
        setStep('choose_mode')
      }
    }
  }

  const handleNewCampaign = async () => {
    setSources([])
    setSelectedSource(null)
    setAiPlan(null)
    setCreatedCampaign(null)
    setCreatedAdsets([])
    await loadSources()
    setStep('select_source')
  }

  const handleAIGenerate = async () => {
    setProcessing(true)
    try {
      const res = await adsBoomAction('ai_generate', {
        fuente_tipo: selectedSource.source,
        fuente_id: selectedSource.id,
        objetivo: aiObjective,
      })
      setAiPlan(res.plan)
    } catch (e: any) { alert(e.message) }
    setProcessing(false)
    setStep('ai_review')
  }

  const handleAIApprove = async () => {
    if (!aiPlan) return
    setProcessing(true)
    try {
      // 1. Create campaign
      const campRes = await adsBoomAction('create_campaign', {
        nombre: aiPlan.campaign_name,
        objetivo: aiObjective,
        presupuesto_diario: 5,
        fecha_inicio: new Date().toISOString().split('T')[0],
      })
      const camp = campRes.campaign

      // 2. Create adsets
      const adsetIds = []
      for (const as of aiPlan.adsets) {
        const asRes = await adsBoomAction('create_adset', {
          campaign_id: camp.id,
          nombre: as.name,
          presupuesto_diario: 5,
          targeting: { age_min: as.age_min, age_max: as.age_max },
          fecha_inicio: new Date().toISOString().split('T')[0],
        })
        adsetIds.push(asRes.adset)
      }

      // 3. Create ads for each adset
      const galeria = selectedSource?.galeria || []
      const images = galeria.filter((g: any) => g.tipo === 'foto' || !g.tipo).map((g: any) => g.url)
      for (const adset of adsetIds) {
        for (let i = 0; i < aiPlan.ads.length; i++) {
          const ad = aiPlan.ads[i]
          const imgIndex = ad.media_index ?? (i % images.length)
          await adsBoomAction('create_ad', {
            adset_id: adset.id,
            campaign_id: camp.id,
            nombre: `${ad.headline} - ${adset.nombre}`,
            copy_text: ad.copy,
            headline: ad.headline,
            image_url: images[imgIndex] || images[0] || '',
            link_destino: `https://crm.321archlab.com/catalogo-publico`,
            cta_type: ad.cta || 'LEARN_MORE',
            fuente_tipo: selectedSource.source,
            fuente_id: selectedSource.id,
            fuente_nombre: selectedSource.display_name,
          })
        }
      }

      alert(`Campana "${aiPlan.campaign_name}" creada con ${adsetIds.length} conjuntos y ${adsetIds.length * aiPlan.ads.length} anuncios. Todo en estado PAUSED.`)
      setStep('list')
      await load()
    } catch (e: any) { alert(e.message) }
    setProcessing(false)
  }

  const handleManualCreateCampaign = async () => {
    setProcessing(true)
    try {
      const res = await adsBoomAction('create_campaign', {
        nombre: manualForm.nombre,
        objetivo: manualForm.objetivo,
        presupuesto_diario: manualForm.presupuesto,
        fecha_inicio: manualForm.fecha_inicio,
        fecha_fin: manualForm.sinFechaFin ? null : manualForm.fecha_fin,
        budget_type: manualForm.budget_type,
      })
      setCreatedCampaign(res.campaign)
      setStep('manual_adset')
    } catch (e: any) { alert(e.message) }
    setProcessing(false)
  }

  const handleManualCreateAdset = async () => {
    if (!createdCampaign) return
    setProcessing(true)
    try {
      const res = await adsBoomAction('create_adset', {
        campaign_id: createdCampaign.id,
        nombre: newAdsetForm.nombre,
        presupuesto_diario: newAdsetForm.presupuesto,
        targeting: { age_min: newAdsetForm.age_min, age_max: newAdsetForm.age_max },
        fecha_inicio: manualForm.fecha_inicio,
      })
      setCreatedAdsets(prev => [...prev, res.adset])
      setNewAdsetForm({ nombre: '', presupuesto: 5, age_min: 25, age_max: 55, gender: 0, locations: 'EC', interests: '', placements: 'advantage' })
    } catch (e: any) { alert(e.message) }
    setProcessing(false)
  }

  const handleControl = async (type: string, id: string, action: string) => {
    if (action === 'delete' && !confirm('Eliminar?')) return
    try {
      await adsBoomAction(action, { type, id })
      await load()
    } catch (e: any) { alert(e.message) }
  }

  const [reelWizardUrl, setReelWizardUrl] = useState<string | null>(null)

  const handleGenerateReel = async () => {
    if (!selectedSource) return
    setProcessing(true)
    try {
      const res = await adsBoomAction('generate_reel', {
        fuente_tipo: selectedSource.source,
        fuente_id: selectedSource.id,
      })
      if (res.wizard_url) {
        setReelWizardUrl(`${res.postpro_url}${res.wizard_url}`)
      }
    } catch (e: any) { alert(e.message) }
    setProcessing(false)
  }

  // ===== RENDER =====
  if (loading) return <div className="flex items-center justify-center h-96"><Loader2 className="animate-spin text-fuchsia-500" size={32} /></div>

  // LIST VIEW
  if (step === 'list') return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2"><Megaphone size={28} className="text-fuchsia-500" /> 321 AdsBoom</h1>
          <p className="text-sm text-text-muted">Crea y gestiona campanas publicitarias con IA</p>
        </div>
        <button onClick={handleNewCampaign} className="px-4 py-2 bg-fuchsia-500 text-white font-medium rounded-lg hover:bg-fuchsia-600 inline-flex items-center gap-2">
          <Zap size={16} /> Nueva Campana
        </button>
      </div>

      {campaigns.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-border">
          <Megaphone size={48} className="mx-auto mb-4 text-fuchsia-200" />
          <h2 className="font-bold text-lg mb-1">Sin campanas</h2>
          <p className="text-sm text-text-muted mb-4">Crea tu primera campana con IA o manualmente</p>
          <button onClick={handleNewCampaign} className="px-6 py-2 bg-fuchsia-500 text-white rounded-lg hover:bg-fuchsia-600 inline-flex items-center gap-2">
            <Zap size={16} /> Crear Campana
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {campaigns.map((c: any) => (
            <div key={c.id} className="bg-white rounded-xl border border-border overflow-hidden">
              <div className="p-4 cursor-pointer hover:bg-gray-50" onClick={() => setExpandedCamp(expandedCamp === c.id ? null : c.id)}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    {expandedCamp === c.id ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                    <div>
                      <h3 className="font-bold">{c.nombre}</h3>
                      <p className="text-xs text-text-muted">{OBJETIVOS.find(o => o.value === c.objetivo)?.label} | ${c.presupuesto_diario}/dia | {c.adsets?.length || 0} conjuntos</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${ESTADO_STYLES[c.estado] || 'bg-gray-100'}`}>{c.estado}</span>
                    {c.estado === 'pausada' && <button onClick={(e) => { e.stopPropagation(); handleControl('campaign', c.id, 'resume') }} className="p-1 hover:bg-green-100 rounded"><Play size={14} className="text-green-600" /></button>}
                    {c.estado === 'activa' && <button onClick={(e) => { e.stopPropagation(); handleControl('campaign', c.id, 'pause') }} className="p-1 hover:bg-yellow-100 rounded"><Pause size={14} className="text-yellow-600" /></button>}
                    <button onClick={(e) => { e.stopPropagation(); handleControl('campaign', c.id, 'delete') }} className="p-1 hover:bg-red-100 rounded"><Trash2 size={14} className="text-red-400" /></button>
                  </div>
                </div>
                {c.error_mensaje && <p className="text-xs text-red-500 mt-1">{c.error_mensaje}</p>}
              </div>

              {expandedCamp === c.id && c.adsets?.map((as: any) => (
                <div key={as.id} className="border-t border-border">
                  <div className="pl-8 pr-4 py-3 bg-gray-50 cursor-pointer hover:bg-gray-100" onClick={() => setExpandedAdset(expandedAdset === as.id ? null : as.id)}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {expandedAdset === as.id ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                        <span className="font-medium text-sm">{as.nombre}</span>
                        <span className="text-xs text-text-muted">${as.presupuesto_diario}/dia | {as.ads?.length || 0} anuncios</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <span className={`text-[10px] px-1.5 py-0.5 rounded ${ESTADO_STYLES[as.estado] || 'bg-gray-100'}`}>{as.estado}</span>
                        <button onClick={(e) => { e.stopPropagation(); handleControl('adset', as.id, 'delete') }} className="p-1 hover:bg-red-100 rounded"><Trash2 size={12} className="text-red-400" /></button>
                      </div>
                    </div>
                  </div>

                  {expandedAdset === as.id && as.ads?.map((ad: any) => (
                    <div key={ad.id} className="pl-14 pr-4 py-2 border-t border-border/50 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        {ad.image_url && <img src={ad.image_url} className="w-10 h-10 rounded object-cover" alt="" />}
                        <div>
                          <p className="text-sm font-medium">{ad.nombre}</p>
                          <p className="text-xs text-text-muted line-clamp-1">{ad.copy_text?.substring(0, 80)}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <span className={`text-[10px] px-1.5 py-0.5 rounded ${ESTADO_STYLES[ad.estado] || 'bg-gray-100'}`}>{ad.estado}</span>
                        <button onClick={() => handleControl('ad', ad.id, 'delete')} className="p-1 hover:bg-red-100 rounded"><Trash2 size={12} className="text-red-400" /></button>
                      </div>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  )

  // SELECT SOURCE
  if (step === 'select_source') {
    const filtered = sourceFilter === 'all' ? sources : sources.filter((s: any) => s.source === sourceFilter)
    return (
      <div className="space-y-6 max-w-5xl mx-auto">
        <div className="flex items-center gap-3">
          <button onClick={() => setStep('list')} className="p-2 hover:bg-gray-100 rounded-lg"><ArrowLeft size={18} /></button>
          <div>
            <h1 className="text-xl font-bold">Selecciona la fuente del anuncio</h1>
            <p className="text-sm text-text-muted">Elige que promocionar o crea una campana libre</p>
          </div>
        </div>

        {/* Campana libre option */}
        <div onClick={() => { setSelectedSource({ source: 'libre', display_name: 'Campana libre', id: 'libre', galeria: [] }); setStep('choose_mode') }}
          className="bg-gradient-to-r from-gray-800 to-gray-900 text-white rounded-xl p-5 cursor-pointer hover:opacity-90 transition-opacity">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-white/10 rounded-xl flex items-center justify-center"><Megaphone size={24} /></div>
            <div>
              <h3 className="font-bold">Campana Libre</h3>
              <p className="text-sm text-gray-300">Sin fuente asociada — configura todo manualmente</p>
            </div>
          </div>
        </div>

        {/* Filter tabs */}
        <div className="flex gap-2">
          {[{ v: 'all', l: 'Todas' }, { v: 'properties', l: 'Propiedades' }, { v: 'admin_airbnb', l: 'Airbnb' }, { v: 'catalogo_321', l: 'Catalogo' }].map(f => (
            <button key={f.v} onClick={() => setSourceFilter(f.v)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg ${sourceFilter === f.v ? 'bg-fuchsia-500 text-white' : 'bg-gray-100 text-text-muted hover:bg-gray-200'}`}>
              {f.l} {f.v !== 'all' && `(${sources.filter(s => s.source === f.v).length})`}
            </button>
          ))}
        </div>

        {sources.length === 0 ? (
          <div className="flex justify-center py-12"><Loader2 className="animate-spin" /></div>
        ) : filtered.length === 0 ? (
          <p className="text-center text-text-muted py-8">No hay items en esta categoria</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {filtered.map((s: any) => {
              const Icon = SOURCE_ICONS[s.source] || Package
              const img = s.galeria?.[0]?.url
              return (
                <div key={`${s.source}-${s.id}`}
                  onClick={() => { setSelectedSource(s); setStep('choose_mode') }}
                  className="bg-white rounded-xl border-2 border-border p-4 cursor-pointer transition-all hover:border-fuchsia-400 hover:shadow-md">
                  <div className="flex gap-3">
                    {img ? <img src={img} className="w-16 h-16 rounded-lg object-cover" alt="" /> : <div className="w-16 h-16 rounded-lg bg-gray-100 flex items-center justify-center"><Icon size={24} className="text-gray-400" /></div>}
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-sm truncate">{s.display_name}</p>
                      <p className="text-xs text-text-muted">{s.source_label || s.source}</p>
                      {s.display_price && <p className="text-sm font-bold text-fuchsia-600 mt-1">${Number(s.display_price).toLocaleString()}</p>}
                      <p className="text-xs text-text-muted">{s.ciudad || ''}</p>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    )
  }

  // CHOOSE MODE
  if (step === 'choose_mode') return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <button onClick={() => setStep('select_source')} className="p-2 hover:bg-gray-100 rounded-lg"><ArrowLeft size={18} /></button>
        <div>
          <h1 className="text-xl font-bold">Como quieres crear la campana?</h1>
          <p className="text-sm text-text-muted">{selectedSource?.display_name}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* AI Mode */}
        <div className="bg-gradient-to-br from-fuchsia-50 to-purple-50 rounded-2xl border-2 border-fuchsia-200 p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-fuchsia-500 rounded-xl flex items-center justify-center"><Sparkles size={24} className="text-white" /></div>
            <div>
              <h2 className="font-bold text-lg">Con IA</h2>
              <p className="text-xs text-text-muted">AdsBoom genera todo automaticamente</p>
            </div>
          </div>
          <ul className="text-sm space-y-1 text-text-muted">
            <li>- 1 campana optimizada</li>
            <li>- 2 conjuntos de anuncios con publicos diferentes</li>
            <li>- 5 anuncios por conjunto con copies variados</li>
            <li>- Tu solo revisas y apruebas</li>
          </ul>
          <select value={aiObjective} onChange={e => setAiObjective(e.target.value)} className="w-full border border-fuchsia-200 rounded-lg px-3 py-2 text-sm bg-white">
            {OBJETIVOS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          <div className="flex gap-2">
            <button onClick={handleAIGenerate} disabled={processing} className="flex-1 px-4 py-3 bg-fuchsia-500 text-white font-bold rounded-xl hover:bg-fuchsia-600 disabled:opacity-50 inline-flex items-center justify-center gap-2">
              {processing ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />} Generar con IA
            </button>
            <button onClick={handleGenerateReel} disabled={processing} className="px-4 py-3 bg-purple-500 text-white font-bold rounded-xl hover:bg-purple-600 disabled:opacity-50 inline-flex items-center gap-2">
              <Video size={16} /> Reel
            </button>
          </div>
        </div>

        {/* Manual Mode */}
        <div className="bg-white rounded-2xl border-2 border-border p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-gray-800 rounded-xl flex items-center justify-center"><Megaphone size={24} className="text-white" /></div>
            <div>
              <h2 className="font-bold text-lg">Manual</h2>
              <p className="text-xs text-text-muted">Configura cada detalle tu mismo</p>
            </div>
          </div>
          <ul className="text-sm space-y-1 text-text-muted">
            <li>- Control total de campana</li>
            <li>- Define segmentacion personalizada</li>
            <li>- Escribe tus propios copies</li>
            <li>- Elige imagenes y CTAs</li>
          </ul>
          <button onClick={() => setStep('manual_campaign')} className="w-full px-4 py-3 bg-gray-800 text-white font-bold rounded-xl hover:bg-gray-900 inline-flex items-center justify-center gap-2">
            <Megaphone size={16} /> Configurar Manual
          </button>
        </div>
      </div>
    </div>
  )

  // AI REVIEW
  if (step === 'ai_review') return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <button onClick={() => setStep('choose_mode')} className="p-2 hover:bg-gray-100 rounded-lg"><ArrowLeft size={18} /></button>
        <div>
          <h1 className="text-xl font-bold">Revisa el plan de IA</h1>
          <p className="text-sm text-text-muted">Aprueba o edita antes de lanzar</p>
        </div>
      </div>

      {!aiPlan ? (
        <div className="flex justify-center py-12"><Loader2 className="animate-spin" /></div>
      ) : (
        <div className="space-y-4">
          <div className="bg-gradient-to-r from-fuchsia-600 to-purple-600 text-white rounded-xl p-5">
            <input value={aiPlan.campaign_name} onChange={e => setAiPlan({...aiPlan, campaign_name: e.target.value})}
              className="text-xl font-bold bg-white/10 rounded px-2 py-1 w-full placeholder-white/50" />
            <p className="text-fuchsia-200 text-sm mt-1">{OBJETIVOS.find(o => o.value === aiObjective)?.label} | {selectedSource?.display_name}</p>
          </div>

          {aiPlan.strategy && (
            <div className="bg-white rounded-xl border border-border p-4 space-y-2">
              <h3 className="font-bold text-sm flex items-center gap-2"><Sparkles size={14} className="text-fuchsia-500" /> Estrategia IA</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                <div className="bg-fuchsia-50 rounded-lg p-3">
                  <p className="font-medium text-fuchsia-700">Ubicacion de conversion</p>
                  <p className="text-text-muted mt-1 capitalize">{aiPlan.strategy.conversion_location?.replace('_', ' ')}</p>
                </div>
                <div className="bg-purple-50 rounded-lg p-3">
                  <p className="font-medium text-purple-700">Publico sugerido</p>
                  <p className="text-text-muted mt-1">{aiPlan.strategy.audience_suggestion}</p>
                </div>
                <div className="bg-blue-50 rounded-lg p-3">
                  <p className="font-medium text-blue-700">Puntos clave de venta</p>
                  <ul className="text-text-muted mt-1 space-y-0.5">
                    {aiPlan.strategy.key_selling_points?.map((p: string, i: number) => <li key={i}>• {p}</li>)}
                  </ul>
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {aiPlan.adsets?.map((as: any, i: number) => (
              <div key={i} className="bg-white rounded-xl border border-border p-4 space-y-2">
                <input value={as.name} onChange={e => { const p = {...aiPlan}; p.adsets[i].name = e.target.value; setAiPlan(p) }}
                  className="w-full border border-border rounded px-2 py-1 text-sm font-bold" />
                <p className="text-xs text-text-muted">{as.audience_description}</p>
                <div className="flex gap-2">
                  <div className="flex-1">
                    <label className="text-[10px] text-text-muted">Edad min</label>
                    <input type="number" value={as.age_min} onChange={e => { const p = {...aiPlan}; p.adsets[i].age_min = Number(e.target.value); setAiPlan(p) }}
                      className="w-full border border-border rounded px-2 py-1 text-xs" />
                  </div>
                  <div className="flex-1">
                    <label className="text-[10px] text-text-muted">Edad max</label>
                    <input type="number" value={as.age_max} onChange={e => { const p = {...aiPlan}; p.adsets[i].age_max = Number(e.target.value); setAiPlan(p) }}
                      className="w-full border border-border rounded px-2 py-1 text-xs" />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="bg-white rounded-xl border border-border overflow-hidden">
            <div className="p-4 border-b border-border"><h3 className="font-bold text-sm">Anuncios ({aiPlan.ads?.length}) — edita textos, CTAs y selecciona imagenes</h3></div>
            <div className="divide-y divide-border">
              {aiPlan.ads?.map((ad: any, i: number) => {
                const galeria = selectedSource?.galeria || []
                const currentImg = galeria[ad.media_index ?? (i % galeria.length)]?.url
                return (
                  <div key={i} className="p-4 space-y-2">
                    <div className="flex items-start gap-3">
                      <div className="flex-shrink-0">
                        {currentImg && <img src={currentImg} className="w-20 h-20 rounded-lg object-cover" alt="" />}
                        <div className="flex gap-1 mt-1 flex-wrap max-w-[80px]">
                          {galeria.slice(0, 6).map((g: any, gi: number) => (
                            <img key={gi} src={g.url} onClick={() => { const p = {...aiPlan}; p.ads[i].media_index = gi; setAiPlan(p) }}
                              className={`w-5 h-5 rounded cursor-pointer object-cover border-2 ${(ad.media_index ?? (i % galeria.length)) === gi ? 'border-fuchsia-500' : 'border-transparent'}`} alt="" />
                          ))}
                        </div>
                      </div>
                      <div className="flex-1 space-y-1">
                        <input value={ad.headline} onChange={e => { const p = {...aiPlan}; p.ads[i].headline = e.target.value; setAiPlan(p) }}
                          placeholder="Titular del anuncio" className="w-full border border-border rounded px-2 py-1.5 text-sm font-bold" />
                        <textarea value={ad.copy} onChange={e => { const p = {...aiPlan}; p.ads[i].copy = e.target.value; setAiPlan(p) }}
                          rows={3} className="w-full border border-border rounded px-2 py-1.5 text-xs resize-none" />
                        <select value={ad.cta} onChange={e => { const p = {...aiPlan}; p.ads[i].cta = e.target.value; setAiPlan(p) }}
                          className="border border-border rounded px-2 py-1 text-xs">
                          {CTA_OPTIONS.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
                        </select>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="flex gap-3">
            <button onClick={handleAIApprove} disabled={processing} className="flex-1 px-6 py-3 bg-fuchsia-500 text-white font-bold rounded-xl hover:bg-fuchsia-600 disabled:opacity-50 inline-flex items-center justify-center gap-2">
              {processing ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />} Aprobar y Crear en Meta
            </button>
            <button onClick={() => setStep('choose_mode')} className="px-6 py-3 bg-gray-100 text-text-muted rounded-xl hover:bg-gray-200">Volver</button>
          </div>
        </div>
      )}
    </div>
  )

  // MANUAL CAMPAIGN
  if (step === 'manual_campaign') return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <div className="flex items-center gap-3">
        <button onClick={() => setStep('choose_mode')} className="p-2 hover:bg-gray-100 rounded-lg"><ArrowLeft size={18} /></button>
        <div>
          <h1 className="text-xl font-bold">Crear Campana - Manual</h1>
          <p className="text-sm text-text-muted">{selectedSource?.display_name || 'Campana libre'}</p>
        </div>
      </div>
      <div className="bg-white rounded-2xl border border-border p-6 space-y-4">
        <div>
          <label className="text-xs font-medium text-text-muted mb-1 block">Nombre de la campana</label>
          <input value={manualForm.nombre} onChange={e => setManualForm({...manualForm, nombre: e.target.value})} placeholder="Ej: Lanzamiento Suite Cabina Quito" className="w-full border border-border rounded-lg px-3 py-2.5 text-sm" />
        </div>
        <div>
          <label className="text-xs font-medium text-text-muted mb-1 block">Objetivo de la campana</label>
          <select value={manualForm.objetivo} onChange={e => setManualForm({...manualForm, objetivo: e.target.value})} className="w-full border border-border rounded-lg px-3 py-2.5 text-sm">
            {OBJETIVOS.map(o => <option key={o.value} value={o.value}>{o.label} — {o.desc}</option>)}
          </select>
        </div>
        <div>
          <label className="text-xs font-medium text-text-muted mb-1 block">Tipo de presupuesto</label>
          <div className="flex gap-2">
            <button type="button" onClick={() => setManualForm({...manualForm, budget_type: 'abo'})}
              className={`flex-1 px-3 py-2 text-xs font-medium rounded-lg border-2 transition-colors ${manualForm.budget_type === 'abo' ? 'border-fuchsia-500 bg-fuchsia-50 text-fuchsia-700' : 'border-border text-text-muted'}`}>
              ABO — Presupuesto por Conjunto
            </button>
            <button type="button" onClick={() => setManualForm({...manualForm, budget_type: 'cbo'})}
              className={`flex-1 px-3 py-2 text-xs font-medium rounded-lg border-2 transition-colors ${manualForm.budget_type === 'cbo' ? 'border-fuchsia-500 bg-fuchsia-50 text-fuchsia-700' : 'border-border text-text-muted'}`}>
              CBO — Presupuesto por Campana
            </button>
          </div>
        </div>
        {manualForm.budget_type === 'cbo' && (
          <div>
            <label className="text-xs font-medium text-text-muted mb-1 block">Presupuesto diario de la campana (USD)</label>
            <input type="number" value={manualForm.presupuesto} onChange={e => setManualForm({...manualForm, presupuesto: Number(e.target.value)})} className="w-full border border-border rounded-lg px-3 py-2.5 text-sm" min={1} placeholder="5" />
          </div>
        )}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-medium text-text-muted mb-1 block">Fecha de inicio</label>
            <input type="date" value={manualForm.fecha_inicio} onChange={e => setManualForm({...manualForm, fecha_inicio: e.target.value})} className="w-full border border-border rounded-lg px-3 py-2.5 text-sm" />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-medium text-text-muted">Fecha de fin</label>
              <label className="text-[10px] text-text-muted flex items-center gap-1 cursor-pointer">
                <input type="checkbox" checked={manualForm.sinFechaFin} onChange={e => setManualForm({...manualForm, sinFechaFin: e.target.checked})} className="rounded" /> Indefinida
              </label>
            </div>
            <input type="date" value={manualForm.fecha_fin} onChange={e => setManualForm({...manualForm, fecha_fin: e.target.value})} disabled={manualForm.sinFechaFin} className="w-full border border-border rounded-lg px-3 py-2.5 text-sm disabled:opacity-40 disabled:bg-gray-50" />
          </div>
        </div>
        <button onClick={handleManualCreateCampaign} disabled={processing || !manualForm.nombre} className="w-full px-4 py-3 bg-fuchsia-500 text-white font-bold rounded-xl hover:bg-fuchsia-600 disabled:opacity-50 inline-flex items-center justify-center gap-2">
          {processing ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />} Crear Campana
        </button>
      </div>
    </div>
  )

  // MANUAL ADSET
  if (step === 'manual_adset') return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <div className="flex items-center gap-3">
        <button onClick={() => setStep('manual_campaign')} className="p-2 hover:bg-gray-100 rounded-lg"><ArrowLeft size={18} /></button>
        <div>
          <h1 className="text-xl font-bold">Agregar Conjuntos de Anuncios</h1>
          <p className="text-sm text-text-muted">Campana: {createdCampaign?.nombre}</p>
        </div>
      </div>

      {createdAdsets.length > 0 && (
        <div className="space-y-2">
          {createdAdsets.map((as) => (
            <div key={as.id} className="bg-green-50 rounded-xl p-4 flex items-center gap-3">
              <Check size={16} className="text-green-600" />
              <div>
                <span className="text-sm font-bold">{as.nombre}</span>
                <span className="text-xs text-text-muted ml-2">${as.presupuesto_diario}/dia</span>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-border p-6 space-y-4">
        <h3 className="font-bold text-sm">Nuevo Conjunto de Anuncios</h3>
        <div>
          <label className="text-xs font-medium text-text-muted mb-1 block">Nombre del conjunto</label>
          <input value={newAdsetForm.nombre} onChange={e => setNewAdsetForm({...newAdsetForm, nombre: e.target.value})} placeholder="Ej: Jovenes profesionales 25-35" className="w-full border border-border rounded-lg px-3 py-2.5 text-sm" />
        </div>
        <div>
          <label className="text-xs font-medium text-text-muted mb-1 block">Presupuesto diario (USD)</label>
          <input type="number" value={newAdsetForm.presupuesto} onChange={e => setNewAdsetForm({...newAdsetForm, presupuesto: Number(e.target.value)})} className="w-full border border-border rounded-lg px-3 py-2.5 text-sm" min={1} placeholder="5" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-medium text-text-muted mb-1 block">Edad minima</label>
            <input type="number" value={newAdsetForm.age_min} onChange={e => setNewAdsetForm({...newAdsetForm, age_min: Number(e.target.value)})} className="w-full border border-border rounded-lg px-3 py-2.5 text-sm" placeholder="25" />
          </div>
          <div>
            <label className="text-xs font-medium text-text-muted mb-1 block">Edad maxima</label>
            <input type="number" value={newAdsetForm.age_max} onChange={e => setNewAdsetForm({...newAdsetForm, age_max: Number(e.target.value)})} className="w-full border border-border rounded-lg px-3 py-2.5 text-sm" placeholder="55" />
          </div>
        </div>
        <button onClick={handleManualCreateAdset} disabled={processing || !newAdsetForm.nombre} className="w-full px-4 py-3 bg-fuchsia-500 text-white font-bold rounded-xl hover:bg-fuchsia-600 disabled:opacity-50 inline-flex items-center justify-center gap-2">
          {processing ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />} Agregar Conjunto
        </button>
      </div>

      {createdAdsets.length > 0 && (
        <div className="flex gap-3">
          <button onClick={() => { setSelectedAdset(createdAdsets[0]); setStep('manual_ads') }} className="flex-1 px-6 py-3 bg-fuchsia-500 text-white font-bold rounded-xl hover:bg-fuchsia-600 inline-flex items-center justify-center gap-2">
            <Plus size={16} /> Crear Anuncios ({createdAdsets.length} conjuntos)
          </button>
          <button onClick={() => { setStep('list'); load() }} className="px-6 py-3 bg-gray-100 text-text-muted rounded-xl hover:bg-gray-200">
            Finalizar sin anuncios
          </button>
        </div>
      )}
    </div>
  )

  // MANUAL ADS
  if (step === 'manual_ads') {
    const galeria = selectedSource?.galeria || []
    const images = galeria.filter((g: any) => g.tipo === 'foto' || !g.tipo).map((g: any) => g.url)
    return (
      <div className="space-y-6 max-w-3xl mx-auto">
        <div className="flex items-center gap-3">
          <button onClick={() => { setStep('list'); load() }} className="p-2 hover:bg-gray-100 rounded-lg"><ArrowLeft size={18} /></button>
          <div>
            <h1 className="text-xl font-bold">Crear Anuncios</h1>
            <p className="text-sm text-text-muted">Campana: {createdCampaign?.nombre}</p>
          </div>
        </div>

        {/* AdSet selector */}
        <div className="flex gap-2">
          {createdAdsets.map(as => (
            <button key={as.id} onClick={() => setSelectedAdset(as)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg border-2 ${selectedAdset?.id === as.id ? 'border-fuchsia-500 bg-fuchsia-50 text-fuchsia-700' : 'border-border text-text-muted'}`}>
              {as.nombre}
            </button>
          ))}
        </div>

        {/* New Ad Form */}
        <div className="bg-white rounded-2xl border border-border p-6 space-y-4">
          <h3 className="font-bold text-sm">Nuevo Anuncio para: {selectedAdset?.nombre}</h3>

          {/* Media type selector */}
          <div>
            <label className="text-xs font-medium text-text-muted mb-2 block">Tipo de contenido</label>
            <div className="flex gap-2">
              {[{v:'image',l:'Imagen',i:Image},{v:'carousel',l:'Carrusel',i:Image},{v:'video',l:'Video/Reel',i:Video}].map(t => (
                <button key={t.v} type="button" onClick={() => setNewAd({...newAd, media_type: t.v as any})}
                  className={`flex-1 px-3 py-2 text-xs font-medium rounded-lg border-2 inline-flex items-center justify-center gap-1 ${newAd.media_type === t.v ? 'border-fuchsia-500 bg-fuchsia-50 text-fuchsia-700' : 'border-border text-text-muted'}`}>
                  <t.i size={14} /> {t.l}
                </button>
              ))}
            </div>
          </div>

          {/* Image/Carousel selector */}
          {images.length > 0 && newAd.media_type !== 'video' && (
            <div>
              <label className="text-xs font-medium text-text-muted mb-2 block">
                {newAd.media_type === 'carousel' ? 'Selecciona 2-10 imagenes para el carrusel' : 'Selecciona imagen del anuncio'}
              </label>
              <div className="flex gap-2 flex-wrap">
                {images.map((url: string, i: number) => {
                  const isSelected = newAd.media_type === 'carousel'
                    ? newAd.carousel_urls.includes(url)
                    : newAd.image_url === url
                  return (
                    <img key={i} src={url} onClick={() => {
                      if (newAd.media_type === 'carousel') {
                        setNewAd({...newAd, carousel_urls: isSelected
                          ? newAd.carousel_urls.filter(u => u !== url)
                          : [...newAd.carousel_urls, url]
                        })
                      } else {
                        setNewAd({...newAd, image_url: url})
                      }
                    }}
                      className={`w-16 h-16 rounded-lg object-cover cursor-pointer border-3 transition-all ${isSelected ? 'border-fuchsia-500 ring-2 ring-fuchsia-300' : 'border-transparent hover:border-gray-300'}`} alt="" />
                  )
                })}
              </div>
              {newAd.media_type === 'carousel' && <p className="text-[10px] text-text-muted mt-1">{newAd.carousel_urls.length} imagenes seleccionadas</p>}
            </div>
          )}

          {newAd.media_type === 'video' && (
            <div className="bg-purple-50 rounded-lg p-3 space-y-2">
              <p className="text-xs text-purple-700 font-medium">Pega la URL de un video o genera un Reel:</p>
              <input value={newAd.image_url} onChange={e => setNewAd({...newAd, image_url: e.target.value})}
                placeholder="https://url-del-video.mp4" className="w-full border border-purple-200 rounded px-2 py-1.5 text-xs" />
              <button type="button" onClick={handleGenerateReel} disabled={processing}
                className="w-full px-3 py-2 bg-purple-500 text-white text-xs font-medium rounded-lg hover:bg-purple-600 disabled:opacity-50 inline-flex items-center justify-center gap-1">
                <Video size={14} /> Generar Reel con IA
              </button>
            </div>
          )}

          <div>
            <label className="text-xs font-medium text-text-muted mb-1 block">Titular</label>
            <input value={newAd.headline} onChange={e => setNewAd({...newAd, headline: e.target.value})}
              placeholder="Ej: Invierte en Conocoto" className="w-full border border-border rounded-lg px-3 py-2.5 text-sm" />
          </div>
          <div>
            <label className="text-xs font-medium text-text-muted mb-1 block">Texto del anuncio (copy)</label>
            <textarea value={newAd.copy_text} onChange={e => setNewAd({...newAd, copy_text: e.target.value})}
              rows={4} placeholder="Texto persuasivo del anuncio..." className="w-full border border-border rounded-lg px-3 py-2.5 text-sm resize-none" />
          </div>
          <div>
            <label className="text-xs font-medium text-text-muted mb-1 block">Boton de accion (CTA)</label>
            <select value={newAd.cta_type} onChange={e => setNewAd({...newAd, cta_type: e.target.value})}
              className="w-full border border-border rounded-lg px-3 py-2.5 text-sm">
              {CTA_OPTIONS.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
            </select>
          </div>

          <button onClick={async () => {
            if (!newAd.headline || !newAd.copy_text) return alert('Completa titular y texto')
            setProcessing(true)
            try {
              await adsBoomAction('create_ad', {
                adset_id: selectedAdset.id,
                campaign_id: createdCampaign.id,
                nombre: newAd.headline,
                copy_text: newAd.copy_text,
                headline: newAd.headline,
                image_url: newAd.image_url || images[0] || '',
                link_destino: 'https://crm.321archlab.com/catalogo-publico',
                cta_type: newAd.cta_type,
                fuente_tipo: selectedSource?.source,
                fuente_id: selectedSource?.id,
                fuente_nombre: selectedSource?.display_name,
              })
              setNewAd({ nombre: '', copy_text: '', headline: '', cta_type: 'LEARN_MORE', image_url: '', media_type: 'image', carousel_urls: [] })
              alert('Anuncio creado')
            } catch (e: any) { alert(e.message) }
            setProcessing(false)
          }} disabled={processing || !newAd.headline}
            className="w-full px-4 py-3 bg-fuchsia-500 text-white font-bold rounded-xl hover:bg-fuchsia-600 disabled:opacity-50 inline-flex items-center justify-center gap-2">
            {processing ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />} Crear Anuncio
          </button>
        </div>

        <button onClick={() => { setStep('list'); load() }} className="w-full px-6 py-3 bg-green-500 text-white font-bold rounded-xl hover:bg-green-600 inline-flex items-center justify-center gap-2">
          <Check size={16} /> Finalizar
        </button>
      </div>
    )
  }

  // REEL WIZARD MODAL (embedded)
  if (reelWizardUrl) return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-2xl h-[85vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b border-border">
          <h3 className="font-bold flex items-center gap-2"><Video size={18} className="text-purple-500" /> Generar Reel — 321 Post Pro</h3>
          <button onClick={() => setReelWizardUrl(null)} className="p-1 hover:bg-gray-100 rounded"><X size={18} /></button>
        </div>
        <iframe src={reelWizardUrl} className="flex-1 w-full" allow="camera; microphone" />
      </div>
    </div>
  )

  return null
}
