'use client'

import { PublicacionesFabrica } from './PublicacionesFabrica'
import { useState, useEffect, useRef, useCallback } from 'react'
import {
  Megaphone, Plus, Loader2, Sparkles, Play, Pause, Trash2, ChevronDown, ChevronRight,
  Building2, Home, Package, Image, Film, Send, ArrowLeft, Check, X, RefreshCw, Zap,
  Users, MapPin, Target, Globe, Smartphone, Search, Instagram, Facebook, Download,
  BarChart3, Eye, MousePointer, DollarSign, ImagePlus, Mic, Type, Volume2, Edit3,
} from 'lucide-react'
import { fetchAdsBoom, adsBoomAction } from '@/lib/api'
import { useAuth } from '@/lib/auth-context'
import { useSearchParams } from 'next/navigation'
import { useLandingsAcademy } from './LandingsAcademyPanel'
import { toast } from '@/lib/toast'

const OBJETIVOS = [
  { value: 'OUTCOME_AWARENESS', label: 'Alcance / Reconocimiento', desc: 'Maximizar visibilidad' },
  { value: 'OUTCOME_ENGAGEMENT', label: 'Interacción', desc: 'Likes, comentarios, shares' },
  { value: 'OUTCOME_TRAFFIC', label: 'Tráfico', desc: 'Visitas al sitio web' },
  { value: 'OUTCOME_LEADS', label: 'Generación de Leads', desc: 'Formularios, contactos' },
  { value: 'OUTCOME_SALES', label: 'Ventas / Conversiones', desc: 'Compras, reservas' },
]

// CTAs valid per objective — verified against Meta Ads API v22.0
const CTA_BY_OBJECTIVE: Record<string, { value: string; label: string }[]> = {
  OUTCOME_AWARENESS: [
    { value: 'LEARN_MORE', label: 'Más Información' },
    { value: 'WATCH_MORE', label: 'Ver Mas' },
    { value: 'GET_DIRECTIONS', label: 'Cómo Llegar' },
    { value: 'CALL_NOW', label: 'Llamar Ahora' },
    { value: 'WHATSAPP_MESSAGE', label: 'Enviar WhatsApp' },
  ],
  OUTCOME_ENGAGEMENT: [
    { value: 'LEARN_MORE', label: 'Más Información' },
    { value: 'WATCH_MORE', label: 'Ver Mas' },
    { value: 'MESSAGE_PAGE', label: 'Enviar Mensaje' },
    { value: 'CALL_NOW', label: 'Llamar Ahora' },
    { value: 'WHATSAPP_MESSAGE', label: 'Enviar WhatsApp' },
  ],
  OUTCOME_TRAFFIC: [
    { value: 'LEARN_MORE', label: 'Más Información' },
    { value: 'SHOP_NOW', label: 'Comprar Ahora' },
    { value: 'SIGN_UP', label: 'Registrarse' },
    { value: 'ORDER_NOW', label: 'Pedir Ahora' },
    { value: 'WATCH_MORE', label: 'Ver Mas' },
    { value: 'CONTACT_US', label: 'Contáctanos' },
    { value: 'APPLY_NOW', label: 'Aplicar Ahora' },
    { value: 'DOWNLOAD', label: 'Descargar' },
    { value: 'GET_DIRECTIONS', label: 'Cómo Llegar' },
  ],
  OUTCOME_LEADS: [
    { value: 'SIGN_UP', label: 'Registrarse' },
    { value: 'GET_QUOTE', label: 'Pedir Cotización' },
    { value: 'LEARN_MORE', label: 'Más Información' },
    { value: 'CONTACT_US', label: 'Contáctanos' },
    { value: 'SUBSCRIBE', label: 'Suscribirse' },
    { value: 'APPLY_NOW', label: 'Aplicar Ahora' },
    { value: 'WHATSAPP_MESSAGE', label: 'Enviar WhatsApp' },
    { value: 'CALL_NOW', label: 'Llamar Ahora' },
    { value: 'DOWNLOAD', label: 'Descargar' },
  ],
  OUTCOME_SALES: [
    { value: 'SHOP_NOW', label: 'Comprar Ahora' },
    { value: 'BUY_NOW', label: 'Comprar' },
    { value: 'ORDER_NOW', label: 'Pedir Ahora' },
    { value: 'LEARN_MORE', label: 'Más Información' },
    { value: 'SIGN_UP', label: 'Registrarse' },
    { value: 'SUBSCRIBE', label: 'Suscribirse' },
    { value: 'WHATSAPP_MESSAGE', label: 'Enviar WhatsApp' },
    { value: 'CONTACT_US', label: 'Contáctanos' },
    { value: 'CALL_NOW', label: 'Llamar Ahora' },
    { value: 'GET_QUOTE', label: 'Pedir Cotización' },
  ],
}

const ALL_CTA_OPTIONS = [
  { value: 'LEARN_MORE', label: 'Más Información' },
  { value: 'CONTACT_US', label: 'Contáctanos' },
  { value: 'WHATSAPP_MESSAGE', label: 'Enviar WhatsApp' },
  { value: 'SHOP_NOW', label: 'Comprar Ahora' },
  { value: 'GET_QUOTE', label: 'Pedir Cotización' },
  { value: 'SIGN_UP', label: 'Registrarse' },
  { value: 'SUBSCRIBE', label: 'Suscribirse' },
  { value: 'ORDER_NOW', label: 'Pedir Ahora' },
  { value: 'BUY_NOW', label: 'Comprar' },
  { value: 'APPLY_NOW', label: 'Aplicar Ahora' },
  { value: 'BOOK_TRAVEL', label: 'Reservar' },
  { value: 'WATCH_MORE', label: 'Ver Mas' },
  { value: 'GET_DIRECTIONS', label: 'Cómo Llegar' },
  { value: 'CALL_NOW', label: 'Llamar Ahora' },
  { value: 'MESSAGE_PAGE', label: 'Enviar Mensaje' },
  { value: 'DOWNLOAD', label: 'Descargar' },
]

const CONVERSION_DESTINATIONS = [
  { value: 'web', label: 'Sitio Web', desc: 'Página web', icon: Globe },
  { value: 'whatsapp', label: 'WhatsApp', desc: 'Chat directo', icon: Smartphone },
  { value: 'form', label: 'Formulario', desc: 'Formulario CRM contacto', icon: Send },
]

const AI_IMAGE_STYLES = [
  { value: 'photo', label: 'Foto Profesional', desc: 'Arquitectónica editorial' },
  { value: 'aerial', label: 'Vista Aérea', desc: 'Drone / cenital' },
  { value: 'lifestyle', label: 'Lifestyle', desc: 'Personas en el espacio' },
  { value: 'modern', label: 'Render 3D', desc: 'Arquitectónico moderno' },
]

const AI_IMAGE_PROVIDERS = [
  { value: 'openai', label: 'OpenAI', desc: 'gpt-image-1' },
  { value: 'google', label: 'Google', desc: 'Imagen 3' },
]

const ESTADO_STYLES: Record<string, string> = {
  activa: 'bg-green-100 text-green-700', pausada: 'bg-yellow-100 text-yellow-700',
  borrador: 'bg-gray-100 text-gray-600', error: 'bg-red-100 text-red-700',
}
const SOURCE_ICONS: Record<string, any> = { properties: Building2, admin_airbnb: Home, catalogo_321: Package }

type Step = 'list' | 'select_source' | 'choose_mode' | 'ai_review' | 'manual_campaign' | 'manual_adset' | 'manual_ads'
type SlideScript = { text_overlay: string; narration: string }
type NewAd = {
  nombre: string; copy_text: string; headline: string; cta_type: string;
  image_url: string; media_type: 'image' | 'carousel' | 'video' | 'reel' | 'publicacion'; pieza_id?: string;
  carousel_urls: string[]; link_destino: string; conversion_destination: string;
  link_description: string; reel_images: string[]; reel_duration: number;
  ai_image_storage_path: string;
  reel_script: SlideScript[]; reel_voice: string;
  mensaje_prellenado: string;
}

function getCtaOptions(objetivo: string) {
  return CTA_BY_OBJECTIVE[objetivo] || ALL_CTA_OPTIONS
}

// Character count helper with color
function CharCount({ value, max }: { value: string; max: number }) {
  const len = value.length
  const color = len > max ? 'text-red-500' : len > max * 0.8 ? 'text-yellow-600' : 'text-text-muted'
  return <span className={`text-[10px] ${color}`}>{len}/{max}</span>
}

// ===== INTEREST SEARCH COMPONENT =====
function InterestSearch({ selected, onChange }: { selected: { id: string; name: string }[]; onChange: (v: { id: string; name: string }[]) => void }) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<any[]>([])
  const [searching, setSearching] = useState(false)
  const [showDropdown, setShowDropdown] = useState(false)
  const timerRef = useRef<any>(null)

  const search = useCallback(async (q: string) => {
    if (q.length < 2) { setResults([]); return }
    setSearching(true)
    try {
      const res = await adsBoomAction('search_interests', { query: q })
      setResults(res.interests || [])
    } catch { setResults([]) }
    setSearching(false)
  }, [])

  const handleInput = (val: string) => {
    setQuery(val)
    clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => search(val), 400)
  }

  return (
    <div className="space-y-2">
      <div className="relative">
        <Search size={14} className="absolute left-2.5 top-2.5 text-text-muted" />
        <input value={query} onChange={e => handleInput(e.target.value)}
          onFocus={() => setShowDropdown(true)}
          placeholder="Buscar intereses en Meta (ej: bienes raices, inversion...)"
          className="w-full border border-border rounded-lg pl-8 pr-3 py-2 text-xs" />
        {searching && <Loader2 size={14} className="absolute right-2.5 top-2.5 animate-spin text-accent" />}
        {showDropdown && results.length > 0 && (
          <div className="absolute z-20 top-full left-0 right-0 mt-1 bg-white border border-border rounded-lg shadow-lg max-h-48 overflow-y-auto">
            {results.filter(r => !selected.some(s => s.id === r.id)).map((r: any) => (
              <button key={r.id} type="button"
                onClick={() => { onChange([...selected, { id: r.id, name: r.name }]); setQuery(''); setResults([]); setShowDropdown(false) }}
                className="w-full text-left px-3 py-2 text-xs hover:bg-accent/5 border-b border-border/50 last:border-0">
                <span className="font-medium">{r.name}</span>
                {r.audience_size > 0 && <span className="text-text-muted ml-2">({(r.audience_size / 1000).toFixed(0)}k+ personas)</span>}
              </button>
            ))}
          </div>
        )}
      </div>
      {selected.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {selected.map(i => (
            <span key={i.id} className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] rounded-full border border-accent/40 bg-accent/5 text-accent">
              {i.name}
              <button type="button" onClick={() => onChange(selected.filter(s => s.id !== i.id))} className="hover:text-red-500"><X size={10} /></button>
            </span>
          ))}
        </div>
      )}
    </div>
  )
}

// ===== LOCATION SEARCH COMPONENT =====
function LocationSearch({ selected, onChange }: {
  selected: { key: string; name: string; region?: string }[];
  onChange: (v: { key: string; name: string; region?: string }[]) => void
}) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<any[]>([])
  const [searching, setSearching] = useState(false)
  const [showDropdown, setShowDropdown] = useState(false)
  const timerRef = useRef<any>(null)

  const search = useCallback(async (q: string) => {
    if (q.length < 2) { setResults([]); return }
    setSearching(true)
    try {
      const res = await adsBoomAction('search_locations', { query: q })
      setResults(res.locations || [])
    } catch { setResults([]) }
    setSearching(false)
  }, [])

  const handleInput = (val: string) => {
    setQuery(val)
    clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => search(val), 400)
  }

  return (
    <div className="space-y-2">
      <div className="relative">
        <MapPin size={14} className="absolute left-2.5 top-2.5 text-text-muted" />
        <input value={query} onChange={e => handleInput(e.target.value)}
          onFocus={() => setShowDropdown(true)}
          placeholder="Buscar ciudad en Ecuador (ej: Quito, Guayaquil...)"
          className="w-full border border-border rounded-lg pl-8 pr-3 py-2 text-xs" />
        {searching && <Loader2 size={14} className="absolute right-2.5 top-2.5 animate-spin text-accent" />}
        {showDropdown && results.length > 0 && (
          <div className="absolute z-20 top-full left-0 right-0 mt-1 bg-white border border-border rounded-lg shadow-lg max-h-48 overflow-y-auto">
            {results.filter(r => !selected.some(s => s.key === r.key)).map((r: any) => (
              <button key={r.key} type="button"
                onClick={() => { onChange([...selected, { key: r.key, name: r.name, region: r.region }]); setQuery(''); setResults([]); setShowDropdown(false) }}
                className="w-full text-left px-3 py-2 text-xs hover:bg-accent/5 border-b border-border/50 last:border-0">
                <span className="font-medium">{r.name}</span>
                {r.region && <span className="text-text-muted ml-1">({r.region})</span>}
                <span className="text-text-muted ml-1 text-[10px]">{r.type}</span>
              </button>
            ))}
          </div>
        )}
      </div>
      {selected.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {selected.map(l => (
            <span key={l.key} className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] rounded-full border border-blue-300 bg-blue-50 text-blue-700">
              <MapPin size={10} /> {l.name}
              <button type="button" onClick={() => onChange(selected.filter(s => s.key !== l.key))} className="hover:text-red-500"><X size={10} /></button>
            </span>
          ))}
        </div>
      )}
    </div>
  )
}

// ===== AI IMAGE GENERATOR MODAL =====
function AIImageGenerator({ sourceData, onUse, onClose }: {
  sourceData: any; onUse: (url: string, storagePath: string) => void; onClose: () => void
}) {
  const [style, setStyle] = useState('photo')
  const [hint, setHint] = useState('')
  const [provider, setProvider] = useState('openai')
  const [generating, setGenerating] = useState(false)
  const [result, setResult] = useState<{ url: string; path: string } | null>(null)
  const [error, setError] = useState('')

  const generate = async () => {
    setGenerating(true); setError(''); setResult(null)
    try {
      const res = await adsBoomAction('ai_generate_image', {
        source_data: sourceData, style, hint, provider,
      })
      if (res.error) throw new Error(res.error)
      setResult({ url: res.image_url, path: res.storage_path })
    } catch (e: any) { setError(e.message) }
    setGenerating(false)
  }

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-lg flex items-center gap-2"><ImagePlus size={20} className="text-accent" /> Generar imagen con IA</h3>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded"><X size={18} /></button>
        </div>

        <div>
          <label className="text-xs font-medium text-text-muted mb-2 block">Estilo visual</label>
          <div className="grid grid-cols-2 gap-2">
            {AI_IMAGE_STYLES.map(s => (
              <button key={s.value} type="button" onClick={() => setStyle(s.value)}
                className={`p-2.5 text-xs rounded-lg border-2 text-left ${style === s.value ? 'border-accent bg-accent/5' : 'border-border hover:border-gray-300'}`}>
                <p className="font-medium">{s.label}</p>
                <p className="text-text-muted text-[10px]">{s.desc}</p>
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="text-xs font-medium text-text-muted mb-2 block">Proveedor IA</label>
          <div className="flex gap-2">
            {AI_IMAGE_PROVIDERS.map(p => (
              <button key={p.value} type="button" onClick={() => setProvider(p.value)}
                className={`flex-1 px-3 py-2 text-xs rounded-lg border-2 text-center ${provider === p.value ? 'border-accent bg-accent/5 text-accent' : 'border-border text-text-muted hover:border-gray-300'}`}>
                <p className="font-medium">{p.label}</p>
                <p className="text-[10px] text-text-muted">{p.desc}</p>
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="text-xs font-medium text-text-muted mb-1 block">Indicaciones adicionales (opcional)</label>
          <input value={hint} onChange={e => setHint(e.target.value)}
            placeholder="Ej: con piscina, atardecer, familia joven..."
            className="w-full border border-border rounded-lg px-3 py-2 text-sm" />
        </div>

        {error && <p className="text-xs text-red-500 bg-red-50 p-2 rounded">{error}</p>}

        {result && (
          <div className="space-y-2">
            <img src={result.url} className="w-full rounded-xl" alt="AI Generated" />
            <div className="flex gap-2">
              <button onClick={() => onUse(result.url, result.path)}
                className="flex-1 px-3 py-2 bg-accent text-white text-xs font-bold rounded-lg hover:bg-accent/90 inline-flex items-center justify-center gap-1">
                <Check size={14} /> Usar en anuncio
              </button>
              <a href={result.url} download="ai-ad-image.jpg" target="_blank" rel="noopener"
                className="px-3 py-2 bg-gray-100 text-text-muted text-xs font-medium rounded-lg hover:bg-gray-200 inline-flex items-center gap-1">
                <Download size={14} /> Descargar
              </a>
            </div>
          </div>
        )}

        {!result && (
          <button onClick={generate} disabled={generating}
            className="w-full px-4 py-3 bg-accent text-white font-bold rounded-xl hover:bg-accent/90 disabled:opacity-50 inline-flex items-center justify-center gap-2">
            {generating ? <><Loader2 size={16} className="animate-spin" /> Generando imagen (10-15s)...</> : <><Sparkles size={16} /> Generar Imagen</>}
          </button>
        )}
      </div>
    </div>
  )
}

// ===== REEL BUILDER COMPONENT (native slideshow) =====
const TTS_VOICES = [
  { value: 'onyx', label: 'Onyx', desc: 'Masculina profesional' },
  { value: 'nova', label: 'Nova', desc: 'Femenina cálida' },
  { value: 'alloy', label: 'Alloy', desc: 'Neutral versátil' },
  { value: 'echo', label: 'Echo', desc: 'Masculina suave' },
  { value: 'fable', label: 'Fable', desc: 'Expresiva narrativa' },
  { value: 'shimmer', label: 'Shimmer', desc: 'Femenina clara' },
]

function ReelBuilder({ images, sourceName, sourceData, onConfirm }: {
  images: string[]; sourceName: string; sourceData: any;
  onConfirm: (selectedImages: string[], duration: number, script?: SlideScript[], voice?: string) => void;
}) {
  const [selectedImgs, setSelectedImgs] = useState<string[]>(images.slice(0, 5))
  const [duration, setDuration] = useState(2)
  const [currentSlide, setCurrentSlide] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [script, setScript] = useState<SlideScript[]>([])
  const [voice, setVoice] = useState('onyx')
  const [generatingScript, setGeneratingScript] = useState(false)
  const [proMode, setProMode] = useState(false)
  const [downloading, setDownloading] = useState(false)

  useEffect(() => {
    if (!playing || selectedImgs.length === 0) return
    const timer = setInterval(() => {
      setCurrentSlide(prev => (prev + 1) % selectedImgs.length)
    }, duration * 1000)
    return () => clearInterval(timer)
  }, [selectedImgs.length, duration, playing])

  // Sync script length with selected images
  useEffect(() => {
    if (script.length > 0 && script.length !== selectedImgs.length) {
      setScript(prev => {
        const next = [...prev]
        while (next.length < selectedImgs.length) next.push({ text_overlay: '', narration: '' })
        return next.slice(0, selectedImgs.length)
      })
    }
  }, [selectedImgs.length, script.length])

  const price = sourceData?.precio_venta || sourceData?.precio || sourceData?.renta_mensual
  const dorms = sourceData?.dormitorios || sourceData?.num_habitaciones
  const baths = sourceData?.banos || sourceData?.num_banos
  const metros = sourceData?.metros_utiles || sourceData?.metros_construidos
  const totalSeconds = selectedImgs.length * duration
  const isTooShort = totalSeconds < 23
  const currentScript = script[currentSlide]

  const toggleImg = (url: string) => {
    if (selectedImgs.includes(url)) {
      if (selectedImgs.length <= 3) return
      setSelectedImgs(prev => prev.filter(u => u !== url))
    } else {
      if (selectedImgs.length >= 10) return
      setSelectedImgs(prev => [...prev, url])
    }
  }

  const generateScript = async () => {
    setGeneratingScript(true)
    try {
      const res = await adsBoomAction('ai_generate_reel_script', {
        source_data: sourceData,
        num_slides: selectedImgs.length,
      })
      if (res.slides?.length) {
        setScript(res.slides.slice(0, selectedImgs.length))
        setProMode(true)
      }
    } catch (e: any) {
      toast.error('Error generando guion: ' + e.message)
    } finally {
      setGeneratingScript(false)
    }
  }

  const updateSlideScript = (idx: number, field: keyof SlideScript, value: string) => {
    setScript(prev => {
      const next = [...prev]
      next[idx] = { ...next[idx], [field]: value }
      return next
    })
  }

  /** Render text overlay on an image using browser Canvas API. Returns JPEG data URL. */
  const renderSlideWithText = (imgUrl: string, overlayText: string): Promise<string> => {
    return new Promise((resolve, reject) => {
      const img = new window.Image()
      img.crossOrigin = 'anonymous'
      img.onload = () => {
        const W = 1080, H = 1920
        const canvas = document.createElement('canvas')
        canvas.width = W; canvas.height = H
        const ctx = canvas.getContext('2d')!

        // Draw image covering full canvas (cover crop)
        const scale = Math.max(W / img.width, H / img.height)
        const sw = W / scale, sh = H / scale
        const sx = (img.width - sw) / 2, sy = (img.height - sh) / 2
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, W, H)

        // Parse lines
        const lines = overlayText.split('\n').map(l => l.trim()).filter(Boolean)
        if (lines.length === 0) { resolve(canvas.toDataURL('image/jpeg', 0.9)); return }

        const fontSize = 58
        const lineHeight = 74
        const totalH = lines.length * lineHeight
        const centerY = Math.round(H * 0.60)
        const startY = centerY - totalH / 2

        // Semi-transparent backdrop
        const pad = 24
        ctx.fillStyle = 'rgba(0,0,0,0.4)'
        ctx.beginPath()
        ctx.roundRect(0, startY - pad, W, totalH + pad * 2, 12)
        ctx.fill()

        // Text — white bold with black outline
        ctx.font = `bold ${fontSize}px Inter, Arial, Helvetica, sans-serif`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'top'

        lines.forEach((line, i) => {
          const y = startY + i * lineHeight
          // Black outline
          ctx.strokeStyle = 'black'
          ctx.lineWidth = 6
          ctx.lineJoin = 'round'
          ctx.strokeText(line, W / 2, y)
          // White fill
          ctx.fillStyle = 'white'
          ctx.fillText(line, W / 2, y)
        })

        resolve(canvas.toDataURL('image/jpeg', 0.9))
      }
      img.onerror = () => reject(new Error('No se pudo cargar imagen'))
      img.src = imgUrl
    })
  }

  /** Render all slides with text overlays using Canvas, return base64 data URIs */
  const renderAllSlides = async (): Promise<string[]> => {
    const rendered: string[] = []
    for (let i = 0; i < selectedImgs.length; i++) {
      const overlay = script[i]?.text_overlay || ''
      if (overlay) {
        const dataUrl = await renderSlideWithText(selectedImgs[i], overlay)
        rendered.push(dataUrl)
      } else {
        rendered.push(selectedImgs[i]) // no text — use original URL
      }
    }
    return rendered
  }

  const downloadReel = async () => {
    if (selectedImgs.length < 3) return
    setDownloading(true)
    try {
      // Render text on images in browser
      const renderedImages = script.length > 0 ? await renderAllSlides() : selectedImgs

      const res = await adsBoomAction('generate_reel_download', {
        reel_images: renderedImages,
        reel_duration_ms: duration * 1000,
        reel_script: script.length > 0 ? script : undefined,
        reel_voice: voice,
      })
      if (res.download_url) window.open(res.download_url, '_blank')
      else toast.error('No se pudo generar el reel')
    } catch (e: any) { toast.error('Error: ' + e.message) }
    finally { setDownloading(false) }
  }

  return (
    <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-xl p-4 space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="text-white font-bold text-sm flex items-center gap-2">
          <Film size={16} className="text-accent/70" />
          {proMode ? 'Reel Pro' : 'Crear Reel'}
        </h4>
        {!proMode && (
          <button onClick={generateScript} disabled={generatingScript || selectedImgs.length < 3}
            className="px-3 py-1.5 bg-gradient-to-r from-accent to-purple-600 text-white text-xs font-bold rounded-lg hover:from-accent/90 hover:to-purple-700 disabled:opacity-50 inline-flex items-center gap-1.5 shadow-lg animate-pulse hover:animate-none">
            {generatingScript ? <Loader2 size={12} className="animate-spin" /> : <Sparkles size={12} />}
            {generatingScript ? 'Generando...' : '✨ Reel Pro — Guion + Voz IA'}
          </button>
        )}
        {proMode && (
          <button onClick={() => { setProMode(false); setScript([]) }}
            className="px-2 py-0.5 text-[10px] text-gray-400 hover:text-white">
            Reel Simple
          </button>
        )}
      </div>

      <div className="flex gap-4">
        {/* Preview phone mockup */}
        <div className="relative w-[180px] aspect-[9/16] bg-black rounded-xl overflow-hidden flex-shrink-0">
          {selectedImgs.map((url, i) => (
            <img key={url} src={url}
              className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-700 ${i === currentSlide ? 'opacity-100' : 'opacity-0'}`} alt="" />
          ))}
          {/* Text overlay preview */}
          {proMode && currentScript?.text_overlay ? (
            <div className="absolute inset-x-0 top-[55%] flex flex-col items-center px-3 pointer-events-none">
              {currentScript.text_overlay.split('\n').map((line, li) => (
                <p key={li} className="text-white font-extrabold text-sm leading-tight text-center drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">{line}</p>
              ))}
            </div>
          ) : (
            <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/90 via-black/50 to-transparent p-3 pt-10">
              <p className="text-white font-bold text-sm leading-tight">{sourceName}</p>
              {price && <p className="text-accent/70 font-bold text-lg">${Number(price).toLocaleString()}</p>}
              <div className="flex gap-2 mt-1 text-white/80 text-[10px]">
                {dorms && <span>{dorms} dorm</span>}
                {baths && <span>{baths} baños</span>}
                {metros && <span>{metros}m2</span>}
              </div>
            </div>
          )}
          {/* Narration used for voiceover only — no subtitle overlay */}
          <div className="absolute top-2 inset-x-2 flex gap-1">
            {selectedImgs.map((_, i) => (
              <div key={i} className={`flex-1 h-0.5 rounded-full transition-colors ${i === currentSlide ? 'bg-white' : 'bg-white/30'}`} />
            ))}
          </div>
          <button onClick={() => setPlaying(!playing)} className="absolute top-2 right-2 p-1 bg-black/50 rounded-full">
            {playing ? <Pause size={10} className="text-white" /> : <Play size={10} className="text-white" />}
          </button>
          {proMode && <div className="absolute top-2 left-2 px-1.5 py-0.5 bg-accent/80 rounded text-[7px] text-white font-bold">PRO</div>}
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto max-h-[400px]">
          <div>
            <label className="text-[10px] text-gray-400 mb-1 block">Duración por slide</label>
            <div className="flex items-center gap-2">
              <input type="range" min={1} max={8} step={0.5} value={duration}
                onChange={e => setDuration(Number(e.target.value))}
                className="flex-1 accent-accent" />
              <span className="text-white text-xs font-mono w-8">{duration}s</span>
            </div>
            <div className="flex items-center gap-2 mt-0.5">
              <p className="text-gray-500 text-[10px]">Total: {totalSeconds.toFixed(0)}s</p>
              {isTooShort && (
                <span className="text-[9px] px-1.5 py-0.5 bg-red-500/20 text-red-400 rounded-full">
                  Min 23s para Reels
                </span>
              )}
            </div>
          </div>

          <div>
            <label className="text-[10px] text-gray-400 mb-1 block">Fotos ({selectedImgs.length}/10) — click para agregar/quitar</label>
            <div className="flex flex-wrap gap-1.5">
              {images.map((url, i) => {
                const isSelected = selectedImgs.includes(url)
                const order = selectedImgs.indexOf(url)
                return (
                  <div key={i} className="relative">
                    <img src={url} onClick={() => toggleImg(url)}
                      className={`w-12 h-12 rounded object-cover cursor-pointer border-2 transition-all ${isSelected ? 'border-accent ring-1 ring-accent/70' : 'border-transparent opacity-40 hover:opacity-70'}`} alt="" />
                    {isSelected && <span className="absolute -top-1 -right-1 w-4 h-4 bg-accent text-white text-[8px] rounded-full flex items-center justify-center font-bold">{order + 1}</span>}
                  </div>
                )
              })}
            </div>
          </div>

          {/* PRO MODE: Script editor + voice selector */}
          {proMode && script.length > 0 && (
            <>
              <div className="border-t border-gray-700 pt-3">
                <div className="flex items-center justify-between mb-2">
                  <label className="text-[10px] text-accent/70 font-bold flex items-center gap-1"><Type size={10} /> Guion por Slide</label>
                  <button onClick={generateScript} disabled={generatingScript}
                    className="text-[9px] text-gray-400 hover:text-accent/40 inline-flex items-center gap-0.5">
                    {generatingScript ? <Loader2 size={8} className="animate-spin" /> : <RefreshCw size={8} />} Regenerar
                  </button>
                </div>

                <div className="space-y-2">
                  {script.map((s, idx) => (
                    <div key={idx} className={`rounded-lg p-2 space-y-1.5 cursor-pointer transition-colors ${idx === currentSlide ? 'bg-gray-700/60 ring-1 ring-accent/50' : 'bg-gray-800/40 hover:bg-gray-700/30'}`}
                      onClick={() => { setCurrentSlide(idx); setPlaying(false) }}>
                      <div className="flex items-center gap-1.5">
                        <img src={selectedImgs[idx]} className="w-7 h-7 rounded object-cover" alt="" />
                        <span className="text-[9px] text-gray-500 font-mono">Slide {idx + 1}</span>
                      </div>
                      <div>
                        <label className="text-[8px] text-gray-500 flex items-center gap-0.5 mb-0.5"><Type size={7} /> Texto</label>
                        <textarea value={s.text_overlay} onChange={e => updateSlideScript(idx, 'text_overlay', e.target.value)}
                          rows={2} className="w-full bg-gray-900/60 text-white text-[10px] rounded px-2 py-1 resize-none border border-gray-700 focus:border-accent focus:outline-none"
                          placeholder="Texto sobre la imagen..." />
                      </div>
                      <div>
                        <label className="text-[8px] text-gray-500 flex items-center gap-0.5 mb-0.5"><Mic size={7} /> Narración</label>
                        <textarea value={s.narration} onChange={e => updateSlideScript(idx, 'narration', e.target.value)}
                          rows={2} className="w-full bg-gray-900/60 text-white text-[10px] rounded px-2 py-1 resize-none border border-gray-700 focus:border-accent focus:outline-none"
                          placeholder="Texto para voz en off..." />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-[10px] text-gray-400 mb-1 flex items-center gap-1"><Volume2 size={10} /> Voz</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {TTS_VOICES.map(v => (
                    <button key={v.value} onClick={() => setVoice(v.value)}
                      className={`px-2 py-1.5 rounded text-[10px] text-left transition-all ${voice === v.value ? 'bg-accent/30 text-accent/40 ring-1 ring-accent' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}>
                      <span className="font-bold block">{v.label}</span>
                      <span className="text-[8px] opacity-70">{v.desc}</span>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* Confirm buttons */}
          {proMode && script.length > 0 ? (
            <div className="space-y-2">
              <button onClick={downloadReel} disabled={selectedImgs.length < 3 || downloading}
                className="w-full px-3 py-2 bg-gray-700 text-white text-xs font-bold rounded-lg hover:bg-gray-600 disabled:opacity-50 inline-flex items-center justify-center gap-1.5">
                {downloading ? <Loader2 size={12} className="animate-spin" /> : <Download size={12} />}
                {downloading ? 'Generando reel...' : `Descargar Reel Pro (${selectedImgs.length} slides + voz)`}
              </button>
              <button onClick={async () => {
                setDownloading(true)
                try {
                  const rendered = script.length > 0 ? await renderAllSlides() : selectedImgs
                  onConfirm(rendered, duration, script, voice)
                } catch { onConfirm(selectedImgs, duration, script, voice) }
                finally { setDownloading(false) }
              }} disabled={selectedImgs.length < 3 || downloading}
                className="w-full px-3 py-2.5 bg-gradient-to-r from-accent to-purple-600 text-white text-xs font-bold rounded-lg hover:from-accent/90 hover:to-purple-700 disabled:opacity-50 inline-flex items-center justify-center gap-1.5 shadow-lg">
                {downloading ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
                Usar para Anuncio ({selectedImgs.length} slides + voz) {selectedImgs.length < 3 && '(min 3)'}
              </button>
            </div>
          ) : (
            <button onClick={() => onConfirm(selectedImgs, duration)} disabled={selectedImgs.length < 3}
              className="w-full px-3 py-2 bg-accent text-white text-xs font-bold rounded-lg hover:bg-accent/90 disabled:opacity-50 inline-flex items-center justify-center gap-1">
              <Check size={14} /> Usar este Reel ({selectedImgs.length} fotos, {totalSeconds.toFixed(0)}s) {selectedImgs.length < 3 && '(min 3)'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

// ===== METRICS DISPLAY COMPONENT =====
function MetricsBar({ metricas, updatedAt }: { metricas: any; updatedAt?: string }) {
  if (!metricas || (!metricas.reach && !metricas.spend)) return null
  return (
    <div className="flex items-center gap-3 mt-1.5 flex-wrap">
      {metricas.reach && (
        <span className="text-[10px] text-text-muted inline-flex items-center gap-0.5">
          <Eye size={10} /> {Number(metricas.reach).toLocaleString()} alcance
        </span>
      )}
      {metricas.impressions && (
        <span className="text-[10px] text-text-muted inline-flex items-center gap-0.5">
          <BarChart3 size={10} /> {Number(metricas.impressions).toLocaleString()} impresiones
        </span>
      )}
      {metricas.clicks && (
        <span className="text-[10px] text-text-muted inline-flex items-center gap-0.5">
          <MousePointer size={10} /> {Number(metricas.clicks).toLocaleString()} clicks
        </span>
      )}
      {metricas.spend && Number(metricas.spend) > 0 && (
        <span className="text-[10px] text-blue-600 font-medium inline-flex items-center gap-0.5">
          <DollarSign size={10} /> ${Number(metricas.spend).toFixed(2)} gastado
        </span>
      )}
      {metricas.ctr && (
        <span className="text-[10px] text-green-600 font-medium">
          CTR: {Number(metricas.ctr).toFixed(2)}%
        </span>
      )}
      {updatedAt && (
        <span className="text-[9px] text-text-muted">
          Sync: {new Date(updatedAt).toLocaleString('es-EC', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: 'short' })}
        </span>
      )}
    </div>
  )
}

// ===== MAIN PAGE =====
export function AdsBoomPanel() {
  const { agent } = useAuth()
  const searchParams = useSearchParams()
  const landingsAcademy = useLandingsAcademy()
  const [campaigns, setCampaigns] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [step, setStep] = useState<Step>('list')
  const [sources, setSources] = useState<any[]>([])
  const [selectedSource, setSelectedSource] = useState<any>(null)
  const [expandedCamp, setExpandedCamp] = useState<string | null>(null)
  const [expandedAdset, setExpandedAdset] = useState<string | null>(null)
  const [processing, setProcessing] = useState(false)
  const [syncingMetrics, setSyncingMetrics] = useState<string | null>(null)

  // AI mode
  const [aiPlan, setAiPlan] = useState<any>(null)
  const [aiObjective, setAiObjective] = useState('OUTCOME_LEADS')
  const [aiConvDest, setAiConvDest] = useState('whatsapp')
  const [sourceFilter, setSourceFilter] = useState('all')
  const [aiProgressLog, setAiProgressLog] = useState<string[]>([])

  // Manual mode
  const [manualForm, setManualForm] = useState({
    nombre: '', objetivo: 'OUTCOME_LEADS', presupuesto: 5,
    fecha_inicio: new Date().toISOString().split('T')[0], fecha_fin: '', sinFechaFin: true,
    budget_type: 'abo' as 'abo' | 'cbo',
    conversion_destination: 'whatsapp' as 'web' | 'whatsapp' | 'form',
    link_destino: 'https://crm.321archlab.com/catalogo-publico',
  })
  const [newAdsetForm, setNewAdsetForm] = useState({
    nombre: '', presupuesto: 5, age_min: 25, age_max: 65,
    gender: 0 as 0 | 1 | 2,
    interests: [] as { id: string; name: string }[],
    cities: [] as { key: string; name: string; region?: string }[],
    placements: 'advantage' as 'advantage' | 'manual',
    publisher_platforms: ['facebook', 'instagram'] as string[],
    instagram_positions: ['feed', 'story', 'reels'] as string[],
    facebook_positions: ['feed', 'story', 'reels'] as string[],
  })
  const [selectedAdset, setSelectedAdset] = useState<any>(null)
  const defaultNewAd: NewAd = {
    nombre: '', copy_text: '', headline: '', cta_type: 'LEARN_MORE',
    image_url: '', media_type: 'image', carousel_urls: [],
    link_destino: '', conversion_destination: 'whatsapp',
    link_description: '', reel_images: [], reel_duration: 2,
    ai_image_storage_path: '', reel_script: [], reel_voice: 'onyx', mensaje_prellenado: '',
  }
  const [newAd, setNewAd] = useState<NewAd>(defaultNewAd)
  const [createdCampaign, setCreatedCampaign] = useState<any>(null)
  const [createdAdsets, setCreatedAdsets] = useState<any[]>([])
  const [adsPerAdset, setAdsPerAdset] = useState<Record<string, any[]>>({})
  const [igAccount, setIgAccount] = useState<any>(null)
  const [showAIImageGen, setShowAIImageGen] = useState(false)

  const load = async () => {
    setLoading(true)
    try {
      const res = await fetchAdsBoom()
      setCampaigns(res.campaigns || [])
    } catch (e) { console.error(e) }
    setLoading(false)
  }

  useEffect(() => {
    adsBoomAction('get_instagram_account').then(res => {
      if (res.instagram_account) setIgAccount(res.instagram_account)
    }).catch(() => {})
  }, [])

  useEffect(() => { load() }, [])

  useEffect(() => {
    const tipo = searchParams.get('source_type')
    const id = searchParams.get('source_id')
    if (tipo && id) {
      loadSources().then(() => {})
      setStep('select_source')
    }
  }, [searchParams])

  const loadSources = async () => {
    const res = await adsBoomAction('get_sources')
    setSources(res.sources || [])
    const tipo = searchParams.get('source_type')
    const id = searchParams.get('source_id')
    if (tipo && id) {
      const match = (res.sources || []).find((s: any) => s.source === tipo && s.id === id)
      if (match) { setSelectedSource(match); setStep('choose_mode') }
    }
  }

  const handleNewCampaign = async () => {
    setSources([]); setSelectedSource(null); setAiPlan(null)
    setCreatedCampaign(null); setCreatedAdsets([]); setAdsPerAdset({})
    setAiProgressLog([])
    await loadSources()
    setStep('select_source')
  }

  const handleAIGenerate = async () => {
    setProcessing(true)
    try {
      const res = await adsBoomAction('ai_generate', {
        fuente_tipo: selectedSource.source, fuente_id: selectedSource.id, objetivo: aiObjective,
      })
      setAiPlan(res.plan)
    } catch (e: any) { toast.error(e.message) }
    setProcessing(false)
    setStep('ai_review')
  }

  const handleAIApprove = async () => {
    if (!aiPlan) return
    setProcessing(true)
    setAiProgressLog([])
    const log = (msg: string) => setAiProgressLog(prev => [...prev, msg])

    try {
      // User-selected conversion destination takes priority over AI suggestion
      const convDest = aiConvDest || aiPlan.strategy?.conversion_location || 'whatsapp'

      log('Creando campaña...')
      const campRes = await adsBoomAction('create_campaign', {
        nombre: aiPlan.campaign_name, objetivo: aiObjective,
        presupuesto_diario: 5, fecha_inicio: new Date().toISOString().split('T')[0],
      })
      const camp = campRes.campaign
      log(`Campaña "${camp.nombre}" creada`)

      const adsetIds = []
      for (let i = 0; i < aiPlan.adsets.length; i++) {
        const as = aiPlan.adsets[i]
        log(`Creando conjunto ${i + 1}/${aiPlan.adsets.length}: ${as.name}...`)

        // Resolve suggested interests via Meta search API
        let resolvedInterests: { id: string; name: string }[] = []
        if (as.suggested_interests?.length > 0) {
          for (const interestName of as.suggested_interests.slice(0, 3)) {
            try {
              const searchRes = await adsBoomAction('search_interests', { query: interestName })
              const found = searchRes.interests?.[0]
              if (found) resolvedInterests.push({ id: found.id, name: found.name })
            } catch {}
          }
        }

        const asRes = await adsBoomAction('create_adset', {
          campaign_id: camp.id, nombre: as.name, presupuesto_diario: 5,
          targeting: {
            age_min: as.age_min, age_max: as.age_max,
            gender: as.gender || 0,
            interests: resolvedInterests.length > 0 ? resolvedInterests : (as.interests || []),
          },
          fecha_inicio: new Date().toISOString().split('T')[0],
        })
        adsetIds.push(asRes.adset)
        log(`Conjunto "${as.name}" creado con ${resolvedInterests.length} intereses`)
      }

      const galeria = selectedSource?.galeria || []
      const images = galeria.filter((g: any) => g.tipo === 'foto' || !g.tipo).map((g: any) => g.url)
      let adCount = 0
      const totalAds = adsetIds.length * aiPlan.ads.length

      for (const adset of adsetIds) {
        for (let i = 0; i < aiPlan.ads.length; i++) {
          adCount++
          const ad = aiPlan.ads[i]
          log(`Creando anuncio ${adCount}/${totalAds}: ${ad.headline}...`)
          const imgIndex = ad.media_index ?? (i % images.length)
          const mediaType = ad.media_type || 'image'

          const adPayload: any = {
            adset_id: adset.id, campaign_id: camp.id,
            nombre: `${ad.headline} - ${adset.nombre}`,
            copy_text: ad.copy, headline: ad.headline,
            cta_type: ad.cta || 'LEARN_MORE',
            fuente_tipo: selectedSource.source, fuente_id: selectedSource.id,
            fuente_nombre: selectedSource.display_name,
            media_type: mediaType,
            conversion_destination: ad.conversion_destination || (convDest === 'whatsapp' ? 'whatsapp' : 'web'),
          }

          if (mediaType === 'carousel') {
            let urls = ad.selected_images?.length >= 2 ? ad.selected_images : images.slice(imgIndex, imgIndex + 5)
            if (urls.length < 2) urls = images.slice(0, Math.min(5, images.length))
            adPayload.carousel_urls = urls
            adPayload.image_url = urls[0] || images[0] || ''
          } else if (mediaType === 'reel') {
            let reelImgs = ad.selected_images?.length >= 3 ? ad.selected_images : images.slice(imgIndex, imgIndex + 5)
            if (reelImgs.length < 3) reelImgs = images.slice(0, Math.min(5, images.length))
            if (reelImgs.length < 3) {
              adPayload.media_type = 'carousel'
              adPayload.carousel_urls = reelImgs.length >= 2 ? reelImgs : images.slice(0, Math.min(5, images.length))
              adPayload.image_url = adPayload.carousel_urls[0] || images[0] || ''
              log(`  -> Reel con pocas fotos, usando carrusel`)
            } else {
              adPayload.reel_images = reelImgs
              adPayload.reel_duration_ms = 2000
              adPayload.image_url = reelImgs[0] || images[0] || ''
            }
          } else {
            adPayload.image_url = images[imgIndex] || images[0] || ''
          }

          await adsBoomAction('create_ad', adPayload)
          log(`Anuncio "${ad.headline}" creado`)
        }
      }

      log(`LISTO: Campaña "${aiPlan.campaign_name}" creada con ${adsetIds.length} conjuntos y ${totalAds} anuncios.`)
      setTimeout(() => { setStep('list'); load() }, 2000)
    } catch (e: any) {
      log(`ERROR: ${e.message}`)
      toast.error(e.message)
    }
    setProcessing(false)
  }

  const handleManualCreateCampaign = async () => {
    setProcessing(true)
    try {
      const res = await adsBoomAction('create_campaign', {
        nombre: manualForm.nombre, objetivo: manualForm.objetivo,
        presupuesto_diario: manualForm.presupuesto, fecha_inicio: manualForm.fecha_inicio,
        fecha_fin: manualForm.sinFechaFin ? null : manualForm.fecha_fin,
        budget_type: manualForm.budget_type,
      })
      setCreatedCampaign(res.campaign); setStep('manual_adset')
    } catch (e: any) { toast.error(e.message) }
    setProcessing(false)
  }

  const handleManualCreateAdset = async () => {
    if (!createdCampaign) return
    setProcessing(true)
    try {
      const res = await adsBoomAction('create_adset', {
        campaign_id: createdCampaign.id, nombre: newAdsetForm.nombre,
        presupuesto_diario: newAdsetForm.presupuesto,
        targeting: {
          age_min: newAdsetForm.age_min, age_max: newAdsetForm.age_max,
          gender: newAdsetForm.gender, interests: newAdsetForm.interests,
          cities: newAdsetForm.cities,
          placements: newAdsetForm.placements,
          publisher_platforms: newAdsetForm.placements === 'manual' ? newAdsetForm.publisher_platforms : [],
          instagram_positions: newAdsetForm.placements === 'manual' ? newAdsetForm.instagram_positions : [],
          facebook_positions: newAdsetForm.placements === 'manual' ? newAdsetForm.facebook_positions : [],
        },
        fecha_inicio: manualForm.fecha_inicio,
      })
      setCreatedAdsets(prev => [...prev, res.adset])
      setNewAdsetForm({
        nombre: '', presupuesto: 5, age_min: 25, age_max: 65, gender: 0,
        interests: [], cities: [], placements: 'advantage',
        publisher_platforms: ['facebook', 'instagram'],
        instagram_positions: ['feed', 'story', 'reels'],
        facebook_positions: ['feed', 'story', 'reels'],
      })
    } catch (e: any) { toast.error(e.message) }
    setProcessing(false)
  }

  const handleControl = async (type: string, id: string, act: string) => {
    if (act === 'delete' && !confirm('Eliminar?')) return
    try { await adsBoomAction(act, { type, id }); await load() } catch (e: any) { toast.error(e.message) }
  }

  const handleSyncMetrics = async (campaignId: string) => {
    setSyncingMetrics(campaignId)
    try {
      await adsBoomAction('sync_metrics', { campaign_id: campaignId })
      await load()
    } catch (e: any) { toast.error(e.message) }
    setSyncingMetrics(null)
  }

  // ===== RENDER =====

  if (loading) return <div className="flex items-center justify-center h-96"><Loader2 className="animate-spin text-accent" size={32} /></div>

  // LIST VIEW
  if (step === 'list') return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold flex items-center gap-2"><Megaphone size={20} className="text-accent" /> Campañas en Meta Ads</h2>
          <p className="text-sm text-text-muted">Crea y gestiona campañas publicitarias con IA</p>
          {igAccount && (
            <p className="text-[10px] text-text-muted flex items-center gap-1 mt-0.5">
              <Instagram size={10} /> @{igAccount.username}
              <span className="ml-1 text-[9px] bg-gray-100 px-1.5 py-0.5 rounded font-mono cursor-pointer hover:bg-gray-200"
                onClick={() => { navigator.clipboard.writeText(igAccount.id); toast.success(`IG User ID copiado: ${igAccount.id}`) }}
                title="Click para copiar IG User ID">
                ID: {igAccount.id}
              </span>
            </p>
          )}
        </div>
        <button onClick={handleNewCampaign} className="px-4 py-2 bg-accent text-white font-medium rounded-lg hover:bg-accent/90 inline-flex items-center gap-2">
          <Zap size={16} /> Nueva Campaña
        </button>
      </div>

      {campaigns.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-border">
          <Megaphone size={48} className="mx-auto mb-4 text-accent/20" />
          <h2 className="font-bold text-lg mb-1">Sin campañas</h2>
          <p className="text-sm text-text-muted mb-4">Crea tu primera campaña con IA o manualmente</p>
          <button onClick={handleNewCampaign} className="px-6 py-2 bg-accent text-white rounded-lg hover:bg-accent/90 inline-flex items-center gap-2"><Zap size={16} /> Crear Campaña</button>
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
                      <p className="text-xs text-text-muted">
                        {OBJETIVOS.find(o => o.value === c.objetivo)?.label} | ${c.presupuesto_diario}/dia | {c.adsets?.length || 0} conjuntos
                        {c.audiencia?.budget_type === 'cbo' && <span className="ml-1 text-accent/90 font-medium">CBO</span>}
                      </p>
                      <MetricsBar metricas={c.metricas} updatedAt={c.metricas_updated_at} />
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${ESTADO_STYLES[c.estado] || 'bg-gray-100'}`}>{c.estado}</span>
                    <button onClick={e => { e.stopPropagation(); handleSyncMetrics(c.id) }}
                      className="p-1 hover:bg-blue-100 rounded" title="Sincronizar métricas">
                      <RefreshCw size={14} className={`text-blue-500 ${syncingMetrics === c.id ? 'animate-spin' : ''}`} />
                    </button>
                    {c.estado === 'pausada' && <button onClick={e => { e.stopPropagation(); handleControl('campaign', c.id, 'resume') }} className="p-1 hover:bg-green-100 rounded"><Play size={14} className="text-green-600" /></button>}
                    {c.estado === 'activa' && <button onClick={e => { e.stopPropagation(); handleControl('campaign', c.id, 'pause') }} className="p-1 hover:bg-yellow-100 rounded"><Pause size={14} className="text-yellow-600" /></button>}
                    <button onClick={e => { e.stopPropagation(); handleControl('campaign', c.id, 'delete') }} className="p-1 hover:bg-red-100 rounded"><Trash2 size={14} className="text-red-400" /></button>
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
                        <div>
                          <span className="font-medium text-sm">{as.nombre}</span>
                          <span className="text-xs text-text-muted ml-2">${as.presupuesto_diario}/dia | {as.ads?.length || 0} anuncios</span>
                          <MetricsBar metricas={as.metricas} updatedAt={as.metricas_updated_at} />
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <span className={`text-[10px] px-1.5 py-0.5 rounded ${ESTADO_STYLES[as.estado] || 'bg-gray-100'}`}>{as.estado}</span>
                        <button onClick={e => { e.stopPropagation(); handleControl('adset', as.id, 'delete') }} className="p-1 hover:bg-red-100 rounded"><Trash2 size={12} className="text-red-400" /></button>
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
                          <div className="flex items-center gap-2 mt-0.5">
                            {ad.media_type && <span className="text-[9px] px-1 py-0.5 bg-accent/5 text-accent/90 rounded">{ad.media_type}</span>}
                            {ad.cta_type && <span className="text-[9px] text-text-muted">{ALL_CTA_OPTIONS.find(c => c.value === ad.cta_type)?.label || ad.cta_type}</span>}
                          </div>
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
            <p className="text-sm text-text-muted">Elige qué promocionar o crea una campaña libre</p>
          </div>
        </div>
        <div onClick={() => { setSelectedSource({ source: 'libre', display_name: 'Campaña libre', id: 'libre', galeria: [] }); setStep('choose_mode') }}
          className="bg-gradient-to-r from-gray-800 to-gray-900 text-white rounded-xl p-5 cursor-pointer hover:opacity-90">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-white/10 rounded-xl flex items-center justify-center"><Megaphone size={24} /></div>
            <div><h3 className="font-bold">Campaña Libre</h3><p className="text-sm text-gray-300">Sin fuente asociada</p></div>
          </div>
        </div>
        <div className="flex gap-2">
          {[{ v: 'all', l: 'Todas' }, { v: 'properties', l: 'Propiedades' }, { v: 'admin_airbnb', l: 'Airbnb' }, { v: 'catalogo_321', l: 'Catalogo' }].map(f => (
            <button key={f.v} onClick={() => setSourceFilter(f.v)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg ${sourceFilter === f.v ? 'bg-accent text-white' : 'bg-gray-100 text-text-muted hover:bg-gray-200'}`}>
              {f.l} {f.v !== 'all' && `(${sources.filter(s => s.source === f.v).length})`}
            </button>
          ))}
        </div>
        {sources.length === 0 ? (
          <div className="flex justify-center py-12"><Loader2 className="animate-spin" /></div>
        ) : filtered.length === 0 ? (
          <p className="text-center text-text-muted py-8">No hay items en esta categoría</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {filtered.map((s: any) => {
              const Icon = SOURCE_ICONS[s.source] || Package
              const img = s.galeria?.[0]?.url
              return (
                <div key={`${s.source}-${s.id}`} onClick={() => { setSelectedSource(s); setStep('choose_mode') }}
                  className="bg-white rounded-xl border-2 border-border p-4 cursor-pointer hover:border-accent/70 hover:shadow-md">
                  <div className="flex gap-3">
                    {img ? <img src={img} className="w-16 h-16 rounded-lg object-cover" alt="" /> : <div className="w-16 h-16 rounded-lg bg-gray-100 flex items-center justify-center"><Icon size={24} className="text-gray-400" /></div>}
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-sm truncate">{s.display_name}</p>
                      <p className="text-xs text-text-muted">{s.source_label || s.source}</p>
                      {s.display_price && <p className="text-sm font-bold text-accent/90 mt-1">${Number(s.display_price).toLocaleString()}</p>}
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
          <h1 className="text-xl font-bold">¿Cómo quieres crear la campaña?</h1>
          <p className="text-sm text-text-muted">{selectedSource?.display_name}</p>
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-gradient-to-br from-accent/5 to-purple-50 rounded-2xl border-2 border-accent/20 p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-accent rounded-xl flex items-center justify-center"><Sparkles size={24} className="text-white" /></div>
            <div><h2 className="font-bold text-lg">Con IA</h2><p className="text-xs text-text-muted">AdsBoom genera todo automáticamente</p></div>
          </div>
          <ul className="text-sm space-y-1 text-text-muted">
            <li>- Copies de neuromarketing de alta conversión</li>
            <li>- 2 conjuntos con públicos segmentados</li>
            <li>- Imágenes + carruseles + reels nativos</li>
            <li>- Intereses resueltos automáticamente vía Meta</li>
            <li>- Tu revisas, editas y apruebas</li>
          </ul>
          <select value={aiObjective} onChange={e => setAiObjective(e.target.value)} className="w-full border border-accent/20 rounded-lg px-3 py-2 text-sm bg-white">
            {OBJETIVOS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          <div>
            <label className="text-xs font-medium text-text-muted mb-1 block">Destino de conversión</label>
            <div className="grid grid-cols-3 gap-1.5">
              {CONVERSION_DESTINATIONS.map(d => (
                <button key={d.value} type="button" onClick={() => setAiConvDest(d.value)}
                  className={`p-2 text-[10px] font-medium rounded-lg border-2 text-center ${aiConvDest === d.value ? 'border-accent bg-accent/5 text-accent' : 'border-accent/10 text-text-muted'}`}>
                  <d.icon size={14} className="mx-auto mb-0.5" />{d.label}
                </button>
              ))}
            </div>
          </div>
          <button onClick={handleAIGenerate} disabled={processing} className="w-full px-4 py-3 bg-accent text-white font-bold rounded-xl hover:bg-accent/90 disabled:opacity-50 inline-flex items-center justify-center gap-2">
            {processing ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />} Generar con IA
          </button>
        </div>
        <div className="bg-white rounded-2xl border-2 border-border p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-gray-800 rounded-xl flex items-center justify-center"><Megaphone size={24} className="text-white" /></div>
            <div><h2 className="font-bold text-lg">Manual</h2><p className="text-xs text-text-muted">Configura cada detalle</p></div>
          </div>
          <ul className="text-sm space-y-1 text-text-muted">
            <li>- Control total de campaña, conjunto y anuncios</li>
            <li>- Segmentación: género, intereses, ciudades, placements</li>
            <li>- Imágenes, carruseles, reels nativos</li>
            <li>- Generación de imágenes con IA</li>
            <li>- CTAs y destinos configurables por anuncio</li>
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
        <div><h1 className="text-xl font-bold">Revisa el plan de IA</h1><p className="text-sm text-text-muted">Edita y aprueba</p></div>
      </div>
      {!aiPlan ? <div className="flex justify-center py-12"><Loader2 className="animate-spin" /></div> : (
        <div className="space-y-4">
          <div className="bg-gradient-to-r from-accent/90 to-purple-600 text-white rounded-xl p-5">
            <input value={aiPlan.campaign_name} onChange={e => setAiPlan({ ...aiPlan, campaign_name: e.target.value })}
              className="text-xl font-bold bg-white/10 rounded px-2 py-1 w-full" />
            <p className="text-accent/20 text-sm mt-1">{OBJETIVOS.find(o => o.value === aiObjective)?.label} | {selectedSource?.display_name}</p>
          </div>

          {aiPlan.strategy && (
            <div className="bg-white rounded-xl border border-border p-4 space-y-2">
              <h3 className="font-bold text-sm flex items-center gap-2"><Sparkles size={14} className="text-accent" /> Estrategia</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                <div className="bg-accent/5 rounded-lg p-3">
                  <p className="font-medium text-accent">Destino de conversión</p>
                  <select value={aiPlan.strategy.conversion_location || 'whatsapp'}
                    onChange={e => setAiPlan({ ...aiPlan, strategy: { ...aiPlan.strategy, conversion_location: e.target.value } })}
                    className="mt-1 w-full border border-accent/20 rounded px-2 py-1 text-xs bg-white">
                    {CONVERSION_DESTINATIONS.map(d => <option key={d.value} value={d.value}>{d.label}</option>)}
                  </select>
                </div>
                <div className="bg-purple-50 rounded-lg p-3">
                  <p className="font-medium text-purple-700">Público sugerido</p>
                  <p className="text-text-muted mt-1">{aiPlan.strategy.audience_suggestion}</p>
                </div>
                <div className="bg-blue-50 rounded-lg p-3">
                  <p className="font-medium text-blue-700">Puntos clave</p>
                  <ul className="text-text-muted mt-1 space-y-0.5">
                    {aiPlan.strategy.key_selling_points?.map((p: string, i: number) => <li key={i}>- {p}</li>)}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* AdSets with interests + gender */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {aiPlan.adsets?.map((as: any, i: number) => (
              <div key={i} className="bg-white rounded-xl border border-border p-4 space-y-2">
                <input value={as.name} onChange={e => { const p = { ...aiPlan }; p.adsets[i].name = e.target.value; setAiPlan(p) }}
                  className="w-full border border-border rounded px-2 py-1 text-sm font-bold" />
                <p className="text-xs text-text-muted">{as.audience_description}</p>
                <div className="grid grid-cols-3 gap-2">
                  <div><label className="text-[10px] text-text-muted">Edad min</label>
                    <input type="number" value={as.age_min} onChange={e => { const p = { ...aiPlan }; p.adsets[i].age_min = Number(e.target.value); setAiPlan(p) }} className="w-full border border-border rounded px-2 py-1 text-xs" /></div>
                  <div><label className="text-[10px] text-text-muted">Edad max</label>
                    <input type="number" value={as.age_max} onChange={e => { const p = { ...aiPlan }; p.adsets[i].age_max = Number(e.target.value); setAiPlan(p) }} className="w-full border border-border rounded px-2 py-1 text-xs" /></div>
                  <div><label className="text-[10px] text-text-muted">Género</label>
                    <select value={as.gender || 0} onChange={e => { const p = { ...aiPlan }; p.adsets[i].gender = Number(e.target.value); setAiPlan(p) }} className="w-full border border-border rounded px-2 py-1 text-xs">
                      <option value={0}>Todos</option><option value={1}>Hombres</option><option value={2}>Mujeres</option>
                    </select></div>
                </div>
                {as.suggested_interests?.length > 0 && (
                  <div>
                    <p className="text-[10px] text-text-muted">Intereses sugeridos (se resolverán vía Meta API):</p>
                    <div className="flex flex-wrap gap-1 mt-0.5">
                      {as.suggested_interests.map((int: string, j: number) => (
                        <span key={j} className="text-[10px] px-1.5 py-0.5 bg-accent/5 text-accent/90 rounded-full border border-accent/20">{int}</span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Ads */}
          <div className="bg-white rounded-xl border border-border overflow-hidden">
            <div className="p-4 border-b border-border"><h3 className="font-bold text-sm">Anuncios ({aiPlan.ads?.length})</h3></div>
            <div className="divide-y divide-border">
              {aiPlan.ads?.map((ad: any, i: number) => {
                const galeria = selectedSource?.galeria || []
                const imgs = galeria.filter((g: any) => g.tipo === 'foto' || !g.tipo)
                const imgUrls = imgs.map((g: any) => g.url)
                const mediaType = ad.media_type || 'image'
                const currentImg = imgs[ad.media_index ?? (i % imgs.length)]?.url
                const ctaOpts = getCtaOptions(aiObjective)
                const selectedImgs: string[] = ad.selected_images || []
                return (
                  <div key={i} className="p-4 space-y-2">
                    <div className="flex items-start gap-3">
                      <div className="flex-shrink-0">
                        {currentImg && <img src={currentImg} className="w-20 h-20 rounded-lg object-cover" alt="" />}
                        {mediaType === 'image' && (
                          <div className="flex gap-1 mt-1 flex-wrap max-w-[80px]">
                            {imgs.slice(0, 8).map((g: any, gi: number) => (
                              <img key={gi} src={g.url} onClick={() => { const p = { ...aiPlan }; p.ads[i].media_index = gi; setAiPlan(p) }}
                                className={`w-5 h-5 rounded cursor-pointer object-cover border-2 ${(ad.media_index ?? (i % imgs.length)) === gi ? 'border-accent' : 'border-transparent'}`} alt="" />
                            ))}
                          </div>
                        )}
                        {(mediaType === 'carousel' || mediaType === 'reel') && (
                          <div className="mt-1">
                            <p className="text-[9px] text-text-muted mb-0.5">{mediaType === 'reel' ? 'Min 3 fotos:' : 'Min 2 fotos:'}</p>
                            <div className="flex gap-1 flex-wrap max-w-[100px]">
                              {imgUrls.map((url: string, gi: number) => {
                                const isSel = selectedImgs.includes(url)
                                return (
                                  <img key={gi} src={url} onClick={() => {
                                    const p = { ...aiPlan }
                                    const curr = p.ads[i].selected_images || []
                                    p.ads[i].selected_images = isSel ? curr.filter((u: string) => u !== url) : [...curr, url]
                                    setAiPlan(p)
                                  }}
                                    className={`w-5 h-5 rounded cursor-pointer object-cover border-2 ${isSel ? 'border-accent' : 'border-transparent opacity-50'}`} alt="" />
                                )
                              })}
                            </div>
                            <p className="text-[8px] text-accent/90 mt-0.5">{selectedImgs.length} sel.</p>
                          </div>
                        )}
                      </div>
                      <div className="flex-1 space-y-1">
                        <div className="flex items-center gap-1">
                          <input value={ad.headline} onChange={e => { const p = { ...aiPlan }; p.ads[i].headline = e.target.value; setAiPlan(p) }}
                            className="w-full border border-border rounded px-2 py-1.5 text-sm font-bold" />
                          <CharCount value={ad.headline || ''} max={40} />
                        </div>
                        <div>
                          <textarea value={ad.copy} onChange={e => { const p = { ...aiPlan }; p.ads[i].copy = e.target.value; setAiPlan(p) }}
                            rows={3} className="w-full border border-border rounded px-2 py-1.5 text-xs resize-none" />
                          <CharCount value={ad.copy || ''} max={125} />
                        </div>
                        <div className="flex gap-2 flex-wrap">
                          <select value={ad.cta} onChange={e => { const p = { ...aiPlan }; p.ads[i].cta = e.target.value; setAiPlan(p) }}
                            className="border border-border rounded px-2 py-1 text-xs">
                            {ctaOpts.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
                          </select>
                          <select value={mediaType} onChange={e => { const p = { ...aiPlan }; p.ads[i].media_type = e.target.value; p.ads[i].selected_images = []; setAiPlan(p) }}
                            className="border border-border rounded px-2 py-1 text-xs">
                            <option value="image">Imagen</option>
                            <option value="carousel">Carrusel</option>
                            {imgUrls.length >= 3 && <option value="reel">Reel</option>}
                          </select>
                          <select value={ad.conversion_destination || 'whatsapp'} onChange={e => { const p = { ...aiPlan }; p.ads[i].conversion_destination = e.target.value; setAiPlan(p) }}
                            className="border border-border rounded px-2 py-1 text-xs">
                            {CONVERSION_DESTINATIONS.map(d => <option key={d.value} value={d.value}>{d.label}</option>)}
                          </select>
                        </div>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* AI Progress — clean status only during creation */}
          {processing && aiProgressLog.length > 0 && (
            <div className="bg-accent/5 border border-accent/20 rounded-xl p-4">
              <p className="text-xs font-medium text-accent mb-1">Progreso:</p>
              <p className="text-xs text-accent/90">{aiProgressLog[aiProgressLog.length - 1]}</p>
            </div>
          )}

          <div className="flex gap-3">
            <button onClick={handleAIApprove} disabled={processing} className="flex-1 px-6 py-3 bg-accent text-white font-bold rounded-xl hover:bg-accent/90 disabled:opacity-50 inline-flex items-center justify-center gap-2">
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
        <div><h1 className="text-xl font-bold">Crear Campaña - Manual</h1><p className="text-sm text-text-muted">{selectedSource?.display_name}</p></div>
      </div>
      <div className="bg-white rounded-2xl border border-border p-6 space-y-4">
        <div><label className="text-xs font-medium text-text-muted mb-1 block">Nombre</label>
          <input value={manualForm.nombre} onChange={e => setManualForm({ ...manualForm, nombre: e.target.value })} placeholder="Ej: Lanzamiento Suite Quito" className="w-full border border-border rounded-lg px-3 py-2.5 text-sm" /></div>
        <div><label className="text-xs font-medium text-text-muted mb-1 block">Objetivo</label>
          <select value={manualForm.objetivo} onChange={e => setManualForm({ ...manualForm, objetivo: e.target.value })} className="w-full border border-border rounded-lg px-3 py-2.5 text-sm">
            {OBJETIVOS.map(o => <option key={o.value} value={o.value}>{o.label} — {o.desc}</option>)}</select></div>
        <div><label className="text-xs font-medium text-text-muted mb-1 block">Tipo de presupuesto</label>
          <div className="flex gap-2">
            <button type="button" onClick={() => setManualForm({ ...manualForm, budget_type: 'abo' })}
              className={`flex-1 px-3 py-2 text-xs font-medium rounded-lg border-2 ${manualForm.budget_type === 'abo' ? 'border-accent bg-accent/5 text-accent' : 'border-border text-text-muted'}`}>ABO — Por Conjunto</button>
            <button type="button" onClick={() => setManualForm({ ...manualForm, budget_type: 'cbo' })}
              className={`flex-1 px-3 py-2 text-xs font-medium rounded-lg border-2 ${manualForm.budget_type === 'cbo' ? 'border-accent bg-accent/5 text-accent' : 'border-border text-text-muted'}`}>CBO — Por Campaña</button>
          </div></div>
        {manualForm.budget_type === 'cbo' && (
          <div><label className="text-xs font-medium text-text-muted mb-1 block">Presupuesto diario (USD)</label>
            <input type="number" value={manualForm.presupuesto} onChange={e => setManualForm({ ...manualForm, presupuesto: Number(e.target.value) })} className="w-full border border-border rounded-lg px-3 py-2.5 text-sm" min={1} /></div>
        )}
        <div><label className="text-xs font-medium text-text-muted mb-2 block">Destino de conversión</label>
          <div className="grid grid-cols-3 gap-2">
            {CONVERSION_DESTINATIONS.map(d => (
              <button key={d.value} type="button" onClick={() => setManualForm({ ...manualForm, conversion_destination: d.value as any })}
                className={`p-3 text-xs font-medium rounded-lg border-2 text-center ${manualForm.conversion_destination === d.value ? 'border-accent bg-accent/5 text-accent' : 'border-border text-text-muted'}`}>
                <d.icon size={16} className="mx-auto mb-1" />{d.label}<p className="text-[10px] font-normal mt-0.5">{d.desc}</p>
              </button>
            ))}
          </div></div>
        {manualForm.conversion_destination === 'web' && (
          <div><label className="text-xs font-medium text-text-muted mb-1 block">URL destino</label>
            {!!landingsAcademy?.length && (
              <select value="" onChange={e => e.target.value && setManualForm({ ...manualForm, link_destino: e.target.value })} className="w-full border border-border rounded-lg px-3 py-2 text-sm mb-2 bg-white">
                <option value="">Usar la landing de un curso de Academy…</option>
                {landingsAcademy.map(l => <option key={l.id} value={l.url_anuncio}>{l.titulo}</option>)}
              </select>
            )}
            <input value={manualForm.link_destino} onChange={e => setManualForm({ ...manualForm, link_destino: e.target.value })} placeholder="https://..." className="w-full border border-border rounded-lg px-3 py-2.5 text-sm" /></div>
        )}
        <div className="grid grid-cols-2 gap-4">
          <div><label className="text-xs font-medium text-text-muted mb-1 block">Fecha inicio</label>
            <input type="date" value={manualForm.fecha_inicio} onChange={e => setManualForm({ ...manualForm, fecha_inicio: e.target.value })} className="w-full border border-border rounded-lg px-3 py-2.5 text-sm" /></div>
          <div>
            <div className="flex items-center justify-between mb-1"><label className="text-xs font-medium text-text-muted">Fecha fin</label>
              <label className="text-[10px] text-text-muted flex items-center gap-1 cursor-pointer"><input type="checkbox" checked={manualForm.sinFechaFin} onChange={e => setManualForm({ ...manualForm, sinFechaFin: e.target.checked })} className="rounded" /> Indefinida</label></div>
            <input type="date" value={manualForm.fecha_fin} onChange={e => setManualForm({ ...manualForm, fecha_fin: e.target.value })} disabled={manualForm.sinFechaFin} className="w-full border border-border rounded-lg px-3 py-2.5 text-sm disabled:opacity-40" /></div>
        </div>
        <button onClick={handleManualCreateCampaign} disabled={processing || !manualForm.nombre} className="w-full px-4 py-3 bg-accent text-white font-bold rounded-xl hover:bg-accent/90 disabled:opacity-50 inline-flex items-center justify-center gap-2">
          {processing ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />} Crear Campaña
        </button>
      </div>
    </div>
  )

  // MANUAL ADSET
  if (step === 'manual_adset') return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <div className="flex items-center gap-3">
        <button onClick={() => setStep('manual_campaign')} className="p-2 hover:bg-gray-100 rounded-lg"><ArrowLeft size={18} /></button>
        <div><h1 className="text-xl font-bold">Conjuntos de Anuncios</h1><p className="text-sm text-text-muted">{createdCampaign?.nombre}</p></div>
      </div>
      {createdAdsets.length > 0 && <div className="space-y-2">{createdAdsets.map(as => (
        <div key={as.id} className="bg-green-50 rounded-xl p-4 flex items-center gap-3"><Check size={16} className="text-green-600" /><span className="text-sm font-bold">{as.nombre}</span><span className="text-xs text-text-muted ml-2">${as.presupuesto_diario}/dia</span></div>
      ))}</div>}
      <div className="bg-white rounded-2xl border border-border p-6 space-y-4">
        <h3 className="font-bold text-sm flex items-center gap-2"><Target size={14} className="text-accent" /> Nuevo Conjunto</h3>
        <div><label className="text-xs font-medium text-text-muted mb-1 block">Nombre</label>
          <input value={newAdsetForm.nombre} onChange={e => setNewAdsetForm({ ...newAdsetForm, nombre: e.target.value })} placeholder="Ej: Jovenes profesionales 25-35" className="w-full border border-border rounded-lg px-3 py-2.5 text-sm" /></div>
        {createdCampaign?.audiencia?.budget_type !== 'cbo' && (
          <div><label className="text-xs font-medium text-text-muted mb-1 block">Presupuesto diario (USD)</label>
            <input type="number" value={newAdsetForm.presupuesto} onChange={e => setNewAdsetForm({ ...newAdsetForm, presupuesto: Number(e.target.value) })} className="w-full border border-border rounded-lg px-3 py-2.5 text-sm" min={1} /></div>
        )}

        {/* Demographics */}
        <div className="border border-border rounded-xl p-4 space-y-3">
          <h4 className="text-xs font-bold text-text-muted flex items-center gap-1"><Users size={12} /> Demográficos</h4>
          <div className="grid grid-cols-3 gap-3">
            <div><label className="text-[10px] text-text-muted mb-1 block">Edad min</label><input type="number" value={newAdsetForm.age_min} onChange={e => setNewAdsetForm({ ...newAdsetForm, age_min: Number(e.target.value) })} className="w-full border border-border rounded px-2 py-1.5 text-xs" /></div>
            <div><label className="text-[10px] text-text-muted mb-1 block">Edad max</label><input type="number" value={newAdsetForm.age_max} onChange={e => setNewAdsetForm({ ...newAdsetForm, age_max: Number(e.target.value) })} className="w-full border border-border rounded px-2 py-1.5 text-xs" /></div>
            <div><label className="text-[10px] text-text-muted mb-1 block">Género</label>
              <select value={newAdsetForm.gender} onChange={e => setNewAdsetForm({ ...newAdsetForm, gender: Number(e.target.value) as 0 | 1 | 2 })} className="w-full border border-border rounded px-2 py-1.5 text-xs">
                <option value={0}>Todos</option><option value={1}>Hombres</option><option value={2}>Mujeres</option></select></div>
          </div>
        </div>

        {/* Geo-targeting — city search */}
        <div className="border border-border rounded-xl p-4 space-y-2">
          <h4 className="text-xs font-bold text-text-muted flex items-center gap-1"><MapPin size={12} /> Ubicación geográfica</h4>
          <LocationSearch selected={newAdsetForm.cities} onChange={cities => setNewAdsetForm({ ...newAdsetForm, cities })} />
          {newAdsetForm.cities.length === 0 && <p className="text-[10px] text-text-muted">Sin ciudades = todo Ecuador</p>}
        </div>

        {/* Interests */}
        <div className="border border-border rounded-xl p-4 space-y-2">
          <h4 className="text-xs font-bold text-text-muted flex items-center gap-1"><Sparkles size={12} /> Intereses (búsqueda en Meta)</h4>
          <InterestSearch selected={newAdsetForm.interests} onChange={interests => setNewAdsetForm({ ...newAdsetForm, interests })} />
        </div>

        {/* Placements */}
        <div className="border border-border rounded-xl p-4 space-y-3">
          <h4 className="text-xs font-bold text-text-muted flex items-center gap-1"><Globe size={12} /> Ubicaciones de publicación</h4>
          <div className="flex gap-2">
            <button type="button" onClick={() => setNewAdsetForm({ ...newAdsetForm, placements: 'advantage' })}
              className={`flex-1 px-3 py-2 text-xs font-medium rounded-lg border-2 ${newAdsetForm.placements === 'advantage' ? 'border-accent bg-accent/5 text-accent' : 'border-border text-text-muted'}`}>Advantage+ (auto)</button>
            <button type="button" onClick={() => setNewAdsetForm({ ...newAdsetForm, placements: 'manual' })}
              className={`flex-1 px-3 py-2 text-xs font-medium rounded-lg border-2 ${newAdsetForm.placements === 'manual' ? 'border-accent bg-accent/5 text-accent' : 'border-border text-text-muted'}`}>Manual</button>
          </div>
          {newAdsetForm.placements === 'manual' && (
            <div className="space-y-2">
              <div className="flex gap-2">
                {[{ val: 'facebook', label: 'Facebook', icon: Facebook }, { val: 'instagram', label: 'Instagram', icon: Instagram }].map(p => {
                  const active = newAdsetForm.publisher_platforms.includes(p.val)
                  return (<button key={p.val} type="button" onClick={() => setNewAdsetForm({ ...newAdsetForm, publisher_platforms: active ? newAdsetForm.publisher_platforms.filter(x => x !== p.val) : [...newAdsetForm.publisher_platforms, p.val] })}
                    className={`flex-1 px-3 py-2 text-xs rounded-lg border-2 inline-flex items-center justify-center gap-1 ${active ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-border text-text-muted'}`}><p.icon size={14} /> {p.label}</button>)
                })}
              </div>
              {newAdsetForm.publisher_platforms.includes('instagram') && (
                <div><p className="text-[10px] text-text-muted mb-1">Instagram:</p><div className="flex gap-1.5 flex-wrap">
                  {[{ val: 'feed', label: 'Feed' }, { val: 'story', label: 'Story' }, { val: 'reels', label: 'Reels' }, { val: 'explore', label: 'Explore' }].map(pos => {
                    const active = newAdsetForm.instagram_positions.includes(pos.val)
                    return (<button key={pos.val} type="button" onClick={() => setNewAdsetForm({ ...newAdsetForm, instagram_positions: active ? newAdsetForm.instagram_positions.filter(x => x !== pos.val) : [...newAdsetForm.instagram_positions, pos.val] })}
                      className={`px-2 py-0.5 text-[10px] rounded border ${active ? 'border-pink-400 bg-pink-50 text-pink-700' : 'border-border text-text-muted'}`}>{pos.label}</button>)
                  })}</div></div>
              )}
              {newAdsetForm.publisher_platforms.includes('facebook') && (
                <div><p className="text-[10px] text-text-muted mb-1">Facebook:</p><div className="flex gap-1.5 flex-wrap">
                  {['feed', 'story', 'reels', 'marketplace'].map(pos => {
                    const active = newAdsetForm.facebook_positions.includes(pos)
                    return (<button key={pos} type="button" onClick={() => setNewAdsetForm({ ...newAdsetForm, facebook_positions: active ? newAdsetForm.facebook_positions.filter(x => x !== pos) : [...newAdsetForm.facebook_positions, pos] })}
                      className={`px-2 py-0.5 text-[10px] rounded border ${active ? 'border-blue-400 bg-blue-50 text-blue-700' : 'border-border text-text-muted'}`}>{pos.charAt(0).toUpperCase() + pos.slice(1)}</button>)
                  })}</div></div>
              )}
            </div>
          )}
        </div>

        <button onClick={handleManualCreateAdset} disabled={processing || !newAdsetForm.nombre} className="w-full px-4 py-3 bg-accent text-white font-bold rounded-xl hover:bg-accent/90 disabled:opacity-50 inline-flex items-center justify-center gap-2">
          {processing ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />} Agregar Conjunto
        </button>
      </div>
      {createdAdsets.length > 0 && (
        <div className="flex gap-3">
          <button onClick={() => { setSelectedAdset(createdAdsets[0]); setNewAd({ ...defaultNewAd, conversion_destination: manualForm.conversion_destination, link_destino: manualForm.link_destino }); setStep('manual_ads') }}
            className="flex-1 px-6 py-3 bg-accent text-white font-bold rounded-xl hover:bg-accent/90 inline-flex items-center justify-center gap-2"><Plus size={16} /> Crear Anuncios ({createdAdsets.length} conjuntos)</button>
          <button onClick={() => { setStep('list'); load() }} className="px-6 py-3 bg-gray-100 text-text-muted rounded-xl hover:bg-gray-200">Finalizar</button>
        </div>
      )}
    </div>
  )

  // MANUAL ADS — with reel builder, AI image gen, and per-adset independence
  if (step === 'manual_ads') {
    const galeria = selectedSource?.galeria || []
    const images = galeria.filter((g: any) => g.tipo === 'foto' || !g.tipo).map((g: any) => g.url)
    const currentAdsetAds = adsPerAdset[selectedAdset?.id] || []
    const ctaOptions = getCtaOptions(manualForm.objetivo)

    return (
      <div className="space-y-6 max-w-3xl mx-auto">
        <div className="flex items-center gap-3">
          <button onClick={() => { setStep('list'); load() }} className="p-2 hover:bg-gray-100 rounded-lg"><ArrowLeft size={18} /></button>
          <div><h1 className="text-xl font-bold">Crear Anuncios</h1><p className="text-sm text-text-muted">{createdCampaign?.nombre}</p></div>
        </div>

        {/* AdSet tabs */}
        <div className="flex gap-2 flex-wrap">
          {createdAdsets.map(as => {
            const count = (adsPerAdset[as.id] || []).length
            return (<button key={as.id} onClick={() => { setSelectedAdset(as); setNewAd({ ...defaultNewAd, conversion_destination: manualForm.conversion_destination, link_destino: manualForm.link_destino }) }}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg border-2 ${selectedAdset?.id === as.id ? 'border-accent bg-accent/5 text-accent' : 'border-border text-text-muted'}`}>
              {as.nombre} {count > 0 && <span className="ml-1 bg-accent text-white text-[10px] px-1.5 py-0.5 rounded-full">{count}</span>}
            </button>)
          })}
        </div>

        {currentAdsetAds.length > 0 && (
          <div className="bg-gray-50 rounded-xl p-3 space-y-2">
            <p className="text-xs font-bold text-text-muted">Anuncios en &quot;{selectedAdset?.nombre}&quot;:</p>
            {currentAdsetAds.map((ad: any, i: number) => (
              <div key={i} className="flex items-center gap-2 bg-white rounded-lg p-2 border border-border">
                {ad.image_url && <img src={ad.image_url} className="w-8 h-8 rounded object-cover" alt="" />}
                <div className="flex-1 min-w-0"><p className="text-xs font-medium truncate">{ad.headline}</p>
                  <p className="text-[10px] text-text-muted">{ad.media_type} | {ALL_CTA_OPTIONS.find(c => c.value === ad.cta_type)?.label}</p></div>
                <Check size={12} className="text-green-500" />
              </div>
            ))}
          </div>
        )}

        <div className="bg-white rounded-2xl border border-border p-6 space-y-4">
          <h3 className="font-bold text-sm">Nuevo Anuncio para: {selectedAdset?.nombre}</h3>

          {/* Media type */}
          <div><label className="text-xs font-medium text-text-muted mb-2 block">Tipo de contenido</label>
            <div className="flex gap-2">
              {[{ v: 'image', l: 'Imagen', i: Image }, { v: 'carousel', l: 'Carrusel', i: Image }, { v: 'reel', l: 'Reel', i: Film }, { v: 'publicacion', l: 'De las fábricas', i: Film }].map(t => (
                <button key={t.v} type="button" onClick={() => setNewAd({ ...newAd, media_type: t.v as any })}
                  className={`flex-1 px-3 py-2 text-xs font-medium rounded-lg border-2 inline-flex items-center justify-center gap-1 ${newAd.media_type === t.v ? 'border-accent bg-accent/5 text-accent' : 'border-border text-text-muted'}`}>
                  <t.i size={14} /> {t.l}</button>
              ))}
            </div>
          </div>

          {/* PUBLICACIÓN DE LAS FÁBRICAS: la misma publicación orgánica pasa a anuncio (2026-10-30) */}
          {newAd.media_type === 'publicacion' && (
            <PublicacionesFabrica elegida={newAd.pieza_id || ''} alElegir={(p) => setNewAd({ ...newAd, pieza_id: p.id, image_url: p.portada, headline: newAd.headline || p.tema.slice(0, 40), copy_text: newAd.copy_text || '(texto de la publicación)' })} />
          )}

          {/* IMAGE / CAROUSEL: gallery + URL input + AI generate */}
          {(newAd.media_type === 'image' || newAd.media_type === 'carousel') && (
            <div className="space-y-2">
              {/* AI Image Generator Button */}
              <button type="button" onClick={() => setShowAIImageGen(true)}
                className="w-full px-3 py-2 bg-gradient-to-r from-accent/5 to-purple-50 border-2 border-dashed border-accent/40 rounded-lg text-xs font-medium text-accent hover:from-accent/10 hover:to-purple-100 inline-flex items-center justify-center gap-2">
                <ImagePlus size={14} /> Generar imagen con IA
              </button>

              {images.length > 0 && (
                <div><label className="text-xs font-medium text-text-muted mb-2 block">
                  {newAd.media_type === 'carousel' ? 'Selecciona 2-10 imágenes de galería' : 'Selecciona de galería'}</label>
                  <div className="flex gap-2 flex-wrap">
                    {images.map((url: string, i: number) => {
                      const isSelected = newAd.media_type === 'carousel' ? newAd.carousel_urls.includes(url) : newAd.image_url === url
                      return (<img key={i} src={url} onClick={() => {
                        if (newAd.media_type === 'carousel') {
                          setNewAd({ ...newAd, carousel_urls: isSelected ? newAd.carousel_urls.filter(u => u !== url) : [...newAd.carousel_urls, url] })
                        } else { setNewAd({ ...newAd, image_url: url, ai_image_storage_path: '' }) }
                      }} className={`w-16 h-16 rounded-lg object-cover cursor-pointer border-3 ${isSelected ? 'border-accent ring-2 ring-accent/40' : 'border-transparent hover:border-gray-300'}`} alt="" />)
                    })}
                  </div>
                  {newAd.media_type === 'carousel' && <p className="text-[10px] text-text-muted mt-1">{newAd.carousel_urls.length} seleccionadas {newAd.carousel_urls.length < 2 && '(min 2)'}</p>}
                </div>
              )}
              <div>
                <label className="text-xs font-medium text-text-muted mb-1 block">O pega URL de {newAd.media_type === 'carousel' ? 'imágenes (una por línea)' : 'imagen'}</label>
                {newAd.media_type === 'image' ? (
                  <input value={newAd.image_url} onChange={e => setNewAd({ ...newAd, image_url: e.target.value, ai_image_storage_path: '' })}
                    placeholder="https://ejemplo.com/imagen.jpg" className="w-full border border-border rounded-lg px-3 py-2 text-xs" />
                ) : (
                  <textarea value={newAd.carousel_urls.filter(u => !images.includes(u)).join('\n')}
                    onChange={e => {
                      const externalUrls = e.target.value.split('\n').map(u => u.trim()).filter(u => u.startsWith('http'))
                      const galleryUrls = newAd.carousel_urls.filter(u => images.includes(u))
                      setNewAd({ ...newAd, carousel_urls: [...galleryUrls, ...externalUrls] })
                    }}
                    rows={2} placeholder="https://ejemplo.com/img1.jpg&#10;https://ejemplo.com/img2.jpg" className="w-full border border-border rounded-lg px-3 py-2 text-xs resize-none" />
                )}
              </div>
              {newAd.image_url && newAd.media_type === 'image' && (
                <div className="flex items-center gap-2">
                  <img src={newAd.image_url} className="w-12 h-12 rounded object-cover" alt="" onError={e => (e.currentTarget.style.display = 'none')} />
                  <span className="text-[10px] text-green-600">Imagen seleccionada</span>
                  {newAd.ai_image_storage_path && (
                    <a href={newAd.image_url} download="ad-image.jpg" target="_blank" rel="noopener"
                      className="text-[10px] text-accent/90 hover:underline inline-flex items-center gap-0.5"><Download size={10} /> Descargar</a>
                  )}
                </div>
              )}
            </div>
          )}

          {/* REEL: gallery builder + URL/video input */}
          {newAd.media_type === 'reel' && (
            <div className="space-y-3">
              {images.length >= 2 && (
                <ReelBuilder images={images} sourceName={selectedSource?.display_name || ''} sourceData={selectedSource}
                  onConfirm={(selectedImgs, duration, reelScript, reelVoice) => {
                    setNewAd({
                      ...newAd, reel_images: selectedImgs, reel_duration: duration, image_url: selectedImgs[0] || '',
                      reel_script: reelScript || [], reel_voice: reelVoice || 'onyx',
                    })
                  }} />
              )}
              {newAd.reel_images.length >= 2 && (
                <div className="bg-green-50 rounded-lg p-2 text-xs text-green-700 flex items-center gap-2">
                  <Check size={14} />
                  {newAd.reel_script.length > 0
                    ? `Reel Pro listo: ${newAd.reel_images.length} slides + voz (${newAd.reel_voice}), ${(newAd.reel_images.length * newAd.reel_duration).toFixed(0)}s`
                    : `Reel listo: ${newAd.reel_images.length} fotos, ${(newAd.reel_images.length * newAd.reel_duration).toFixed(0)}s`}
                </div>
              )}
              <div className="border-t border-border pt-3">
                <label className="text-xs font-medium text-text-muted mb-1 block">O sube un video/reel por URL</label>
                <input value={newAd.image_url} onChange={e => setNewAd({ ...newAd, image_url: e.target.value, reel_images: [] })}
                  placeholder="https://ejemplo.com/video.mp4" className="w-full border border-border rounded-lg px-3 py-2 text-xs" />
                <p className="text-[10px] text-text-muted mt-1">Si pegas URL de video se sube directo a Meta (sin slideshow)</p>
              </div>
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-medium text-text-muted">Titular</label>
              <CharCount value={newAd.headline} max={40} />
            </div>
            <input value={newAd.headline} onChange={e => setNewAd({ ...newAd, headline: e.target.value })} placeholder="Ej: Invierte en Conocoto" className="w-full border border-border rounded-lg px-3 py-2.5 text-sm" />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-medium text-text-muted">Texto del anuncio (copy)</label>
              <CharCount value={newAd.copy_text} max={125} />
            </div>
            <textarea value={newAd.copy_text} onChange={e => setNewAd({ ...newAd, copy_text: e.target.value })} rows={4} placeholder="Texto persuasivo..." className="w-full border border-border rounded-lg px-3 py-2.5 text-sm resize-none" />
          </div>

          <div><label className="text-xs font-medium text-text-muted mb-1 block">Descripción del link (opcional)</label>
            <input value={newAd.link_description} onChange={e => setNewAd({ ...newAd, link_description: e.target.value })} placeholder="Descripción corta bajo el titular" className="w-full border border-border rounded-lg px-3 py-2.5 text-sm" /></div>

          <div className="grid grid-cols-2 gap-3">
            <div><label className="text-xs font-medium text-text-muted mb-1 block">CTA</label>
              <select value={newAd.cta_type} onChange={e => setNewAd({ ...newAd, cta_type: e.target.value })} className="w-full border border-border rounded-lg px-3 py-2.5 text-sm">
                {ctaOptions.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}</select></div>
            <div><label className="text-xs font-medium text-text-muted mb-1 block">Destino</label>
              <select value={newAd.conversion_destination} onChange={e => setNewAd({ ...newAd, conversion_destination: e.target.value })} className="w-full border border-border rounded-lg px-3 py-2.5 text-sm">
                {CONVERSION_DESTINATIONS.map(d => <option key={d.value} value={d.value}>{d.label}</option>)}</select></div>
          </div>
          {newAd.conversion_destination === 'whatsapp' && (
            <div><label className="text-xs font-medium text-text-muted mb-1 block">Mensaje prellenado de WhatsApp <span className="font-normal opacity-70">· lo que la persona ve ya escrito al tocar el anuncio</span></label>
              <div className="flex gap-2">
                <input value={newAd.mensaje_prellenado} onChange={e => setNewAd({ ...newAd, mensaje_prellenado: e.target.value })} maxLength={250} placeholder="Si lo dejas vacío se arma solo con lo que anuncias (curso o propiedad + su referencia)" className="w-full border border-border rounded-lg px-3 py-2.5 text-sm" />
                <button type="button" onClick={async () => { try { const r = await adsBoomAction('mensaje_sugerido', { fuente_tipo: selectedSource?.source, fuente_id: selectedSource?.id, fuente_nombre: selectedSource?.display_name }); setNewAd({ ...newAd, mensaje_prellenado: r.mensaje }) } catch (e: any) { toast.error(e.message) } }} className="shrink-0 px-3 text-xs rounded-lg border border-border hover:border-accent">Sugerir</button>
              </div>
              <p className="mt-1 text-[11px] text-text-muted">Lleva la referencia (ACA-curso o Ref: propiedad) para saber de qué anuncio vino cada conversación.</p></div>
          )}
          {newAd.conversion_destination === 'web' && (
            <div><label className="text-xs font-medium text-text-muted mb-1 block">URL destino</label>
              <input value={newAd.link_destino} onChange={e => setNewAd({ ...newAd, link_destino: e.target.value })} placeholder="https://..." className="w-full border border-border rounded-lg px-3 py-2.5 text-sm" /></div>
          )}

          <button onClick={async () => {
            if (newAd.media_type === 'publicacion' && !newAd.pieza_id) return toast.warning('Elige la publicación de las fábricas')
            if (!newAd.headline || !newAd.copy_text) return toast.warning('Completa titular y texto')
            if (newAd.media_type === 'carousel' && newAd.carousel_urls.length < 2) return toast.warning('Mín 2 imágenes para carrusel')
            if (newAd.media_type === 'reel' && newAd.reel_images.length < 3 && !newAd.image_url) return toast.warning('Mín 3 fotos para reel o pega URL de video')
            setProcessing(true)
            try {
              const effectiveMediaType = newAd.media_type === 'reel' && newAd.reel_images.length < 2 && newAd.image_url ? 'video' : newAd.media_type
              const adPayload: any = {
                adset_id: selectedAdset.id, campaign_id: createdCampaign.id,
                nombre: newAd.headline, copy_text: newAd.copy_text, headline: newAd.headline,
                image_url: newAd.image_url || images[0] || '',
                cta_type: newAd.cta_type, link_description: newAd.link_description,
                fuente_tipo: selectedSource?.source, fuente_id: selectedSource?.id,
                fuente_nombre: selectedSource?.display_name,
                media_type: effectiveMediaType,
                conversion_destination: newAd.conversion_destination,
                link_destino: newAd.conversion_destination === 'web' ? (newAd.link_destino || manualForm.link_destino) : undefined,
                mensaje_prellenado: newAd.mensaje_prellenado || undefined,
                ai_image_storage_path: newAd.ai_image_storage_path || undefined,
                pieza_id: newAd.media_type === 'publicacion' ? newAd.pieza_id : undefined,
              }
              if (effectiveMediaType === 'carousel') adPayload.carousel_urls = newAd.carousel_urls
              if (effectiveMediaType === 'reel') {
                adPayload.reel_images = newAd.reel_images
                adPayload.reel_duration_ms = newAd.reel_duration * 1000
                if (newAd.reel_script.length > 0) {
                  adPayload.reel_script = newAd.reel_script
                  adPayload.reel_voice = newAd.reel_voice
                }
              }
              if (effectiveMediaType === 'video') {
                adPayload.video_url = newAd.image_url
              }
              const res = await adsBoomAction('create_ad', adPayload)
              setAdsPerAdset(prev => ({ ...prev, [selectedAdset.id]: [...(prev[selectedAdset.id] || []), { ...res.ad, media_type: newAd.media_type }] }))
              setNewAd({ ...defaultNewAd, conversion_destination: manualForm.conversion_destination, link_destino: manualForm.link_destino })
              if (res.reel_download_url) {
                toast.success('Anuncio creado')
                window.open(res.reel_download_url, '_blank')
              } else {
                toast.success('Anuncio creado')
              }
            } catch (e: any) { toast.error(e.message) }
            setProcessing(false)
          }} disabled={processing || !newAd.headline}
            className="w-full px-4 py-3 bg-accent text-white font-bold rounded-xl hover:bg-accent/90 disabled:opacity-50 inline-flex items-center justify-center gap-2">
            {processing ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />} Crear Anuncio
          </button>
        </div>

        <button onClick={() => { setStep('list'); load() }} className="w-full px-6 py-3 bg-green-500 text-white font-bold rounded-xl hover:bg-green-600 inline-flex items-center justify-center gap-2"><Check size={16} /> Finalizar</button>

        {/* AI Image Generator Modal */}
        {showAIImageGen && (
          <AIImageGenerator
            sourceData={selectedSource}
            onUse={(url, path) => {
              if (newAd.media_type === 'carousel') {
                setNewAd({ ...newAd, carousel_urls: [...newAd.carousel_urls, url] })
              } else {
                setNewAd({ ...newAd, image_url: url, ai_image_storage_path: path })
              }
              setShowAIImageGen(false)
            }}
            onClose={() => setShowAIImageGen(false)}
          />
        )}
      </div>
    )
  }

  return null
}
