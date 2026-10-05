'use client'

// Landing de un curso de Academy: titular, precio por etapa con cuenta regresiva, wizard de diagnóstico,
// botón de WhatsApp al agente y botón de pago. El estilo (colores, tipografía) sale del estilo elegido en el editor.
import { useEffect, useMemo, useRef, useState } from 'react'
import Script from 'next/script'
import { CheckCircle2, ChevronDown, Clock, MapPin, MessageCircle, CreditCard, Users, CalendarDays, X, ArrowRight, Loader2, Award } from 'lucide-react'
import { totalTarjeta } from '@/lib/academy/precios'
import type { LandingCurso as Landing, Modulo, PreguntaWizard, Auspiciante } from '@/lib/academy/tipos'
import { NOMBRE_MADUREZ, cumplePerfil, descripcionNivel, noEsParaTiSi, type ResultadoDiagnostico } from '@/lib/academy/diagnostico'

export interface DatosLanding {
  slug: string; titulo: string; estilo: string; landing: Landing; malla: Modulo[]
  duracion_horas: number | null; sesiones: number | null; modalidad: string; lugar: string | null; nivel: string | null
  dicta: string; auspiciantes: Auspiciante[]; facilitadores: { nombre: string; bio: string | null; avatar_url: string | null }[]
  fecha_inicio: string | null; fecha_fin?: string | null; wa_mensaje: string | null
  etapa: { nombre: string; precio: number; hasta: string | null; total_tarjeta?: number | null } | null
  precio_lista: number | null; proxima_etapa: { nombre: string; desde: string | null } | null
  marca: { nombre: string; whatsapp: string; logo_url: string; logo_blanco_url?: string; color_primario: string; color_acento: string; privacidad_url: string; terminos_url: string }
  preguntas: PreguntaWizard[]; pixel_id: string | null; vista_previa: boolean; vp: string | null; cerrado: boolean
  aviso: 'pagado' | 'registrada' | 'diagnostico' | 'fuera_perfil' | 'escribe' | null; madurez_maxima: number
  /** Foto de cada sección, ya resuelta en el servidor (sin repetir la misma imagen). */
  fotos: { hero: string; speaker: string; cierre: string }
  /** Todas las etapas de precio (la landing muestra la escalera «entre antes, paga menos»). */
  etapas: { nombre: string; precio: number; total_tarjeta?: number | null; desde: string | null; hasta: string | null; estado: 'pasada' | 'vigente' | 'proxima' }[]
  /** Speaker principal: foto, nombre y biografía corta. */
  speaker: { nombre: string; bio: string | null; foto: string | null } | null
  /** % de recargo al pagar con tarjeta por el link de pago (0 = sin recargo). */
  recargo_pct: number
}

declare global { interface Window { fbq?: (...a: unknown[]) => void } }

type TemaDef = { bg: string; surf: string; text: string; muted: string; borde: string; serif: boolean; heroBg: string; heroText: string; display: boolean; oscuro: boolean; papel: boolean }

// Textura de papel kraft (ruido fino), igual al fondo del flyer.
const RUIDO = `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .32 0 0 0 0 .2 0 0 0 0 .08 0 0 0 .22 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>")`

const TEMAS: Record<string, TemaDef> = {
  kraft: { bg: '#d8bb92', surf: 'rgba(255,251,242,.84)', text: '#1b1410', muted: '#5b4636', borde: 'rgba(70,45,20,.3)', serif: false, heroBg: 'transparent', heroText: '#1b1410', display: true, oscuro: false, papel: true },
  tecnologico: { bg: '#0b1020', surf: '#131a33', text: '#e8ecff', muted: '#9aa6d0', borde: 'rgba(255,255,255,.1)', serif: false, heroBg: 'linear-gradient(180deg,#0b1020,#111a3a)', heroText: '#ffffff', display: false, oscuro: true, papel: false },
  editorial: { bg: '#faf7f2', surf: '#ffffff', text: '#1c1917', muted: '#6b645c', borde: '#e7e0d6', serif: true, heroBg: '#f1ebe0', heroText: '#1c1917', display: false, oscuro: false, papel: false },
  minimalista: { bg: '#ffffff', surf: '#f6f6f7', text: '#111111', muted: '#6b7280', borde: '#e5e7eb', serif: false, heroBg: '#ffffff', heroText: '#111111', display: false, oscuro: false, papel: false },
  aurora: { bg: '#0a0716', surf: 'rgba(255,255,255,.06)', text: '#f4f1ff', muted: '#b7aedb', borde: 'rgba(255,255,255,.14)', serif: false, heroBg: 'radial-gradient(1100px 560px at 85% -10%, #4c1d95 0%, #0a0716 62%)', heroText: '#ffffff', display: false, oscuro: true, papel: false },
  corporativo: { bg: '#f4f6fa', surf: '#ffffff', text: '#0b1b3a', muted: '#51607c', borde: '#d9e0ee', serif: false, heroBg: 'linear-gradient(180deg,#0b1b3a,#143272)', heroText: '#ffffff', display: false, oscuro: true, papel: false },
  vibrante: { bg: '#fff7ed', surf: '#ffffff', text: '#1f1147', muted: '#6b5b95', borde: '#f5d9c0', serif: false, heroBg: 'linear-gradient(135deg,#ffedd5,#fde68a)', heroText: '#1f1147', display: true, oscuro: false, papel: false },
  sereno: { bg: '#f3f6f1', surf: '#ffffff', text: '#1c2b22', muted: '#5d6f63', borde: '#dbe5dc', serif: true, heroBg: '#e4ece4', heroText: '#1c2b22', display: false, oscuro: false, papel: false },
  lujo: { bg: '#0b0b0c', surf: '#151517', text: '#f5efe0', muted: '#b8ab8a', borde: 'rgba(212,175,55,.28)', serif: true, heroBg: 'linear-gradient(180deg,#0b0b0c,#1b160a)', heroText: '#ffffff', display: false, oscuro: true, papel: false },
  conversion: { bg: '#ffffff', surf: '#f8fafc', text: '#0f172a', muted: '#475569', borde: '#e2e8f0', serif: false, heroBg: '#0f172a', heroText: '#ffffff', display: true, oscuro: true, papel: false },
}

const esVideo = (u?: string | null) => !!u && /\.(mp4|webm|mov)(\?|$)/i.test(u)
/** Imagen o video (los videos se reproducen solos, sin sonido y en bucle). */
function MediaCuadro({ src, className, style }: { src: string; className?: string; style?: React.CSSProperties }) {
  // eslint-disable-next-line @next/next/no-img-element
  return esVideo(src) ? <video src={src} autoPlay muted loop playsInline preload="metadata" className={className} style={style} aria-hidden /> : <img src={src} alt="" loading="lazy" className={className} style={style} />
}

const dinero = (n: number) => new Intl.NumberFormat('es-EC', { style: 'currency', currency: 'USD', minimumFractionDigits: Number.isInteger(n) ? 0 : 2 }).format(n)
const fechaLarga = (iso: string) => new Date(iso).toLocaleDateString('es-EC', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'America/Guayaquil' })
const hora = (iso: string) => new Date(iso).toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'America/Guayaquil' })
const diaMes = (iso: string) => new Date(iso).toLocaleDateString('es-EC', { day: 'numeric', month: 'long', timeZone: 'America/Guayaquil' })
const diaClave = (iso: string) => new Date(iso).toLocaleDateString('en-CA', { timeZone: 'America/Guayaquil' })
/** «21 al 23 de octubre · 14:00 a 17:00» si dura varios días; «martes, 21 de octubre · 14:00» si es uno solo. */
const rangoFechas = (ini: string, fin?: string | null) => {
  if (fin && diaClave(fin) !== diaClave(ini)) {
    const mes = diaMes(fin).split(' de ')[1], dIni = diaMes(ini).split(' de ')[0]
    return `${dIni} al ${diaMes(fin)}${diaMes(ini).split(' de ')[1] !== mes ? ` (desde el ${diaMes(ini)})` : ''} · ${hora(ini)} a ${hora(fin)}`
  }
  return `${fechaLarga(ini)} · ${hora(ini)}`
}
const cookie = (n: string) => document.cookie.split('; ').find((c) => c.startsWith(n + '='))?.split('=')[1] || ''

function Cuenta({ hasta }: { hasta: string }) {
  const [s, setS] = useState<number | null>(null)
  useEffect(() => {
    const t = () => setS(Math.max(0, Math.floor((new Date(hasta).getTime() - Date.now()) / 1000)))
    t(); const i = setInterval(t, 1000); return () => clearInterval(i)
  }, [hasta])
  if (s == null) return null
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), x = s % 60
  const caja = (v: number, e: string) => <div className="text-center"><div className="text-2xl font-semibold tabular-nums">{String(v).padStart(2, '0')}</div><div className="text-[10px] uppercase opacity-70">{e}</div></div>
  return <div className="flex gap-4 justify-center">{caja(d, 'días')}{caja(h, 'horas')}{caja(m, 'min')}{caja(x, 'seg')}</div>
}

const DISPLAY = { fontFamily: 'var(--font-anton), Impact, "Arial Black", sans-serif', textTransform: 'uppercase' as const, letterSpacing: '.01em', lineHeight: 1.02 }
/** Lo que cobra el link de pago: precio + recargo de tarjeta, a centavos (igual que en el servidor). */
const conRecargo = (precio: number, pct: number) => totalTarjeta(precio, pct)
const MANO = { fontFamily: 'var(--font-caveat), "Comic Sans MS", cursive' }

/** «21 al 23 de octubre» si dura varios días; «martes, 21 de octubre» si es uno solo. */
const rangoDias = (ini: string, fin?: string | null) => {
  if (fin && diaClave(fin) !== diaClave(ini)) {
    const [dIni, mIni] = diaMes(ini).split(' de '), [, mFin] = diaMes(fin).split(' de ')
    return mIni === mFin ? `${dIni} al ${diaMes(fin)}` : `${diaMes(ini)} al ${diaMes(fin)}`
  }
  return fechaLarga(ini)
}
const rangoHoras = (ini: string, fin?: string | null) => (fin ? `${hora(ini)} a ${hora(fin)}` : hora(ini))

/** Aparece suavemente al entrar en pantalla. */
function Reveal({ children, className = '', delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (!('IntersectionObserver' in window)) { el.classList.add('aca-in'); return }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { el.classList.add('aca-in'); io.disconnect() } }, { threshold: 0.12 })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return <div ref={ref} className={`aca-rev ${className}`} style={{ transitionDelay: `${delay}ms` }}>{children}</div>
}

function MedioHero({ video, src, alt }: { video?: string; src: string; alt: string }) {
  if (video) {
    return <video src={video} autoPlay muted loop playsInline preload="metadata" className="w-full aspect-[4/5] object-cover" aria-label={alt} />
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} className="w-full aspect-[4/5] object-cover" style={{ objectPosition: '50% 18%' }} fetchPriority="high" />
}

export default function LandingCurso({ d }: { d: DatosLanding }) {
  const t = TEMAS[d.estilo] || TEMAS.tecnologico
  const acento = d.landing.color_acento || d.marca.color_acento || '#e8501c'
  const primario = d.landing.color_primario || d.marca.color_primario
  const [modal, setModal] = useState<null | 'wizard' | 'pago'>(null)
  const [lead, setLead] = useState<{ lead_id: string; inscripcion_id: string } | null>(null)
  const [resultado, setResultadoBase] = useState<ResultadoDiagnostico | null>(null)
  const [fijo, setFijo] = useState(false)
  const utm = useRef<Record<string, string>>({})
  const heroRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const p = new URLSearchParams(window.location.search)
    utm.current = Object.fromEntries(['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid', 'ad_id'].filter((k) => p.get(k)).map((k) => [k, p.get(k)!]))
    if (d.aviso === 'diagnostico') setModal('wizard')
  }, [d.pixel_id, d.titulo, d.aviso])

  // La barra fija de móvil aparece cuando el hero ya salió de pantalla.
  useEffect(() => {
    const el = heroRef.current
    if (!el || !('IntersectionObserver' in window)) return
    const io = new IntersectionObserver(([e]) => setFijo(!e.isIntersecting), { threshold: 0 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  const waUrl = (leadId?: string, extra?: string) => {
    const base = d.wa_mensaje || `Hola, quiero inscribirme en ${d.titulo}`
    const f = d.fecha_inicio ? ` (${rangoDias(d.fecha_inicio, d.fecha_fin)})` : ''
    const ref = `Ref: ACA-${d.slug}${leadId ? '-' + leadId.slice(0, 8) : ''}`
    return `https://wa.me/${d.marca.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(`${base}${f}.${extra ? ' ' + extra : ''} ${ref}`)}`
  }
  // Eventos del navegador (con el mismo event_id que el servidor, para que Meta no cuente doble). En vista previa no se envía nada.
  const evento = (nombre: string, datos: Record<string, unknown>, id: string, personalizado = false) => {
    if (d.pixel_id && !d.vista_previa && window.fbq) window.fbq(personalizado ? 'trackCustom' : 'track', nombre, { content_name: d.titulo, content_ids: [d.slug], content_type: 'product', ...datos }, { eventID: id })
  }
  const irAPagar = (inscripcionId: string) => { window.location.href = `/api/academy/pagar/${inscripcionId}` }

  const inscribir = async (datos: Record<string, string | boolean>) => {
    const eventoId = `lead-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
    const fbc = cookie('_fbc') || (utm.current.fbclid ? `fb.1.${Date.now()}.${utm.current.fbclid}` : '')
    const r = await fetch('/api/academy/publico/inscribir', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...datos, slug: d.slug, vp: d.vp, utm: utm.current, fbp: cookie('_fbp'), fbc, evento_id: eventoId }),
    })
    const j = await r.json()
    if (!r.ok) throw new Error(j.error || 'No se pudo registrar')
    if (d.pixel_id && window.fbq && !j.vista_previa) window.fbq('track', 'Lead', { content_name: d.titulo, content_ids: [d.slug], content_type: 'product' }, { eventID: eventoId })
    if (!j.vista_previa) setLead({ lead_id: j.lead_id, inscripcion_id: j.inscripcion_id })
    return j as { lead_id: string | null; inscripcion_id: string | null; vista_previa?: boolean }
  }
  // El diagnóstico es obligatorio para reservar: pagar y escribir por WhatsApp solo se habilitan después de completarlo.
  const setResultado = (r: ResultadoDiagnostico) => {
    setResultadoBase(r)
    if (lead && (r.apto ?? cumplePerfil(r, d.madurez_maxima))) evento('LeadCalificado', {}, `cal-${lead.lead_id}`, true)
  }
  const habilitado = !!resultado && (resultado.apto ?? cumplePerfil(resultado, d.madurez_maxima))
  // «Pagar ahora» abre primero el resumen del pago (ahí se explica el recargo de tarjeta); desde ahí se va al pago.
  const pagar = () => setModal(lead && habilitado ? 'pago' : 'wizard')
  const wa = () => ({
    href: habilitado ? waUrl(lead?.lead_id) : '#diagnostico', target: '_blank', rel: 'noopener',
    onClick: (e: React.MouseEvent) => { if (!habilitado) { e.preventDefault(); setModal('wizard') } else evento('Contact', {}, `wa-${lead?.lead_id || 'x'}-${Date.now().toString(36)}`) },
  })

  const aprenderas = d.landing.aprenderas || [], paraQuien = d.landing.para_quien || [], incluye = d.landing.incluye || []
  const notas = d.landing.notas || []
  const sp = d.speaker
  const heroVideo = d.landing.hero_video || ''
  const heroFoto = d.fotos.hero
  const heroEsSpeaker = !d.landing.hero_imagen && !heroVideo && !!heroFoto
  const galeria = d.landing.galeria || []
  const [logoRoto, setLogoRoto] = useState(false)
  const fuenteSerif = t.serif ? 'font-serif' : ''
  // Botón principal: en Kraft es «de papel» (borde negro y sombra dura), en el resto plano.
  const botonP: React.CSSProperties = t.papel
    ? { background: acento, color: '#fff', border: '2px solid #1b1410', boxShadow: '4px 4px 0 #1b1410' }
    : { background: acento, color: '#fff' }
  const titulo2 = (txt: string, extra = '') => (
    <h2 className={`${extra} ${t.display ? 'text-4xl sm:text-5xl' : `text-3xl sm:text-4xl font-semibold ${fuenteSerif}`}`} style={t.display ? DISPLAY : undefined}>
      {txt}
      {t.papel && <span className="block mt-2 h-[5px] w-24 -rotate-1 rounded" style={{ background: acento }} />}
    </h2>
  )
  const fondoPagina: React.CSSProperties = t.papel
    ? { backgroundColor: t.bg, backgroundImage: `${RUIDO}, radial-gradient(ellipse at 15% 0%, rgba(255,255,255,.32), transparent 55%)`, color: t.text }
    : { background: t.bg, color: t.text }
  const fondoHero: React.CSSProperties = t.papel
    ? { backgroundImage: 'repeating-linear-gradient(115deg, rgba(255,255,255,.13) 0 70px, transparent 70px 150px)' }
    : { background: t.heroBg }
  const tarjeta: React.CSSProperties = { background: t.surf, border: `1px solid ${t.borde}`, backdropFilter: t.papel ? undefined : 'blur(6px)' }
  const sobreHero = t.oscuro ? { color: '#fff' } : { color: t.heroText }

  // Precio publicado = precio con tarjeta. Efectivo o transferencia se ofrece como descuento (el precio base).
  const totalDe = (precio: number, tt?: number | null) => tt ?? (d.recargo_pct > 0 ? conRecargo(precio, d.recargo_pct) : precio)
  const pub = d.etapa ? totalDe(d.etapa.precio, d.etapa.total_tarjeta) : 0
  const ahorro = d.etapa ? Math.round((pub - d.etapa.precio) * 100) / 100 : 0
  const hechos = [
    d.fecha_inicio ? { icono: <CalendarDays size={20} />, etiqueta: 'Fechas', valor: rangoDias(d.fecha_inicio, d.fecha_fin) } : null,
    d.fecha_inicio ? { icono: <Clock size={20} />, etiqueta: 'Horario', valor: `${rangoHoras(d.fecha_inicio, d.fecha_fin)}${d.duracion_horas ? ` · ${d.duracion_horas} h` : ''}` } : null,
    d.lugar ? { icono: <MapPin size={20} />, etiqueta: 'Lugar', valor: d.lugar } : null,
    { icono: <Award size={20} />, etiqueta: 'Incluye', valor: 'Certificado de asistencia' },
  ].filter(Boolean) as { icono: React.ReactNode; etiqueta: string; valor: string }[]

  return (
    <div style={fondoPagina} className={`${fuenteSerif} antialiased`}>
      {d.pixel_id && (
        <Script id="meta-pixel" strategy="afterInteractive">{`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${d.pixel_id}');fbq('track','PageView');fbq('track','ViewContent',{content_name:${JSON.stringify(d.titulo)},content_ids:[${JSON.stringify(d.slug)}],content_type:'product',content_category:'curso'});`}</Script>
      )}
      {d.vista_previa && <div className="sticky top-0 z-50 bg-amber-400 text-black text-center text-sm font-medium py-2">Vista previa privada: este curso todavía no está publicado y las inscripciones no se guardan.</div>}
      {d.aviso === 'pagado' && <div className="bg-emerald-500 text-white text-center text-sm py-2">¡Pago recibido! Te escribiremos por WhatsApp con los detalles.</div>}
      {d.aviso === 'diagnostico' && !resultado && <div className="bg-amber-400 text-black text-center text-sm py-2">Para reservar y pagar, primero completa tu diagnóstico.</div>}
      {d.aviso === 'fuera_perfil' && <div className="bg-amber-400 text-black text-center text-sm py-2">Este curso es para {descripcionNivel(d.madurez_maxima)}. Pronto abriremos uno para tu nivel.</div>}
      {d.aviso === 'escribe' && <div className="bg-amber-400 text-black text-center text-sm py-2">Para enviarte tu link de pago, escríbenos primero por WhatsApp: te respondemos al instante.</div>}
      {d.aviso === 'registrada' && <div className="bg-emerald-500 text-white text-center text-sm py-2">Tu inscripción quedó registrada. Te confirmamos por WhatsApp muy pronto.</div>}

      {/* Barra superior */}
      <header className="sticky z-40 backdrop-blur" style={{ background: t.papel ? 'rgba(216,187,146,.88)' : t.oscuro ? `${t.heroBg.startsWith('#') ? t.heroBg : t.bg}ee` : `${t.bg}ee`, color: t.oscuro && !t.papel ? t.heroText : undefined, borderBottom: `1px solid ${t.oscuro && !t.papel ? 'rgba(255,255,255,.14)' : t.borde}`, top: d.vista_previa ? 36 : 0 }}>
        <div className="max-w-6xl mx-auto px-5 h-16 sm:h-[72px] flex items-center justify-between gap-3">
          <span className="flex items-center gap-2 font-semibold text-sm">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {d.marca.logo_url && !logoRoto
              ? <img src={(t.oscuro && !t.papel && d.marca.logo_blanco_url) || d.marca.logo_url} alt={d.marca.nombre} className="h-11 sm:h-12 w-auto" onError={() => setLogoRoto(true)} />
              : d.marca.nombre}
          </span>
          <div className="flex gap-2">
            <a {...wa()} className="hidden sm:inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium border" style={{ borderColor: t.oscuro && !t.papel ? 'rgba(255,255,255,.35)' : t.borde }}><MessageCircle size={15} /> WhatsApp</a>
            {d.etapa && !d.cerrado && <button onClick={pagar} className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold" style={botonP}><CreditCard size={15} /> Pagar ahora</button>}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section ref={heroRef} className="relative overflow-hidden" style={fondoHero}>
        {t.oscuro && !t.papel && (
          <>
            <div className="aca-orb absolute -top-24 -left-24 w-96 h-96 rounded-full blur-3xl opacity-30" style={{ background: acento }} />
            <div className="aca-orb absolute bottom-0 right-0 w-[28rem] h-[28rem] rounded-full blur-3xl opacity-20" style={{ background: '#3b82f6', animationDelay: '-6s' }} />
            <div className="absolute inset-0 opacity-[.13]" style={{ backgroundImage: 'radial-gradient(#fff 1px, transparent 1px)', backgroundSize: '28px 28px' }} />
          </>
        )}
        <div className="relative max-w-6xl mx-auto px-5 pt-10 pb-16 lg:pt-16 lg:pb-24 grid gap-10 lg:grid-cols-[1.1fr_.9fr] items-center">
          <div style={sobreHero}>
            <span className="inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold tracking-widest uppercase" style={t.papel ? { background: acento, color: '#fff', transform: 'rotate(-1.5deg)' } : { background: 'rgba(255,255,255,.1)', border: `1px solid ${t.oscuro ? 'rgba(255,255,255,.2)' : t.borde}`, color: 'inherit' }}>
              {d.modalidad === 'presencial' ? 'Taller presencial' : d.modalidad}{d.fecha_inicio ? ` · ${rangoDias(d.fecha_inicio, d.fecha_fin)}` : ''}
            </span>
            <h1 className={`mt-5 ${t.display ? 'text-5xl sm:text-6xl lg:text-7xl' : `text-4xl sm:text-5xl lg:text-6xl font-semibold leading-[1.05] ${fuenteSerif}`}`} style={t.display ? DISPLAY : undefined}>{d.landing.hero_titulo || d.titulo}</h1>
            {d.landing.hero_subtitulo && <p className="mt-5 text-lg opacity-85 max-w-xl">{d.landing.hero_subtitulo}</p>}
            {d.landing.promesa && <p className="mt-4 text-xl font-semibold max-w-xl" style={t.papel ? { ...MANO, fontSize: '1.9rem', lineHeight: 1.1, color: acento } : { color: t.oscuro ? '#fff' : acento }}>{d.landing.promesa}</p>}

            {/* Ticket de precio */}
            <div className="mt-8 rounded-2xl p-5 sm:p-6 max-w-xl" style={{ ...tarjeta, color: t.oscuro && !t.papel ? '#fff' : t.text, background: t.oscuro && !t.papel ? 'rgba(255,255,255,.08)' : t.surf, boxShadow: t.papel ? '6px 6px 0 rgba(27,20,16,.85)' : '0 20px 50px -20px rgba(0,0,0,.45)' }}>
              {d.etapa ? (
                <>
                  <div className="flex items-end justify-between gap-4 flex-wrap">
                    <div>
                      <p className="text-xs uppercase tracking-widest opacity-70">{d.etapa.nombre}</p>
                      <div className="flex items-end gap-3 mt-1">
                        <span className={`font-semibold tabular-nums ${t.display ? 'text-6xl' : 'text-5xl'}`} style={t.display ? { ...DISPLAY, color: t.papel ? acento : undefined } : undefined}>{dinero(pub)}</span>
                        {d.precio_lista && d.precio_lista > d.etapa.precio && <span className="text-lg line-through opacity-50 mb-1.5">{/* Tachado = precio normal publicado con tarjeta (misma fórmula), nunca una proporción con decimales. */}{dinero(totalDe(d.precio_lista))}</span>}
                      </div>
                      <p className="text-xs opacity-70 mt-1">por persona · todo el curso</p>
                      {ahorro > 0 && <p className="mt-1.5 text-xs font-semibold opacity-95">Efectivo o transferencia: {dinero(d.etapa.precio)} · ahorras {dinero(ahorro)}</p>}
                    </div>
                    {d.etapa.hasta && <div><p className="text-[11px] opacity-70 mb-1.5 text-center">Este precio termina en</p><Cuenta hasta={d.etapa.hasta} /></div>}
                  </div>
                  <div className="mt-5 grid gap-2.5">
                    <button onClick={() => setModal('wizard')} className="w-full rounded-xl py-3.5 font-semibold inline-flex items-center justify-center gap-2 transition active:translate-y-0.5" style={botonP}>Reservar mi lugar y ver mi diagnóstico <ArrowRight size={16} /></button>
                    <div className="grid grid-cols-2 gap-2.5">
                      <a {...wa()} className="rounded-xl py-3 text-sm font-semibold inline-flex items-center justify-center gap-1.5 bg-[#25D366] text-white"><MessageCircle size={16} /> Comprar por WhatsApp</a>
                      <button onClick={pagar} className="rounded-xl py-3 text-sm font-semibold inline-flex items-center justify-center gap-1.5 border-2" style={{ borderColor: t.oscuro && !t.papel ? 'rgba(255,255,255,.4)' : t.papel ? '#1b1410' : t.borde }}><CreditCard size={16} />Pagar ahora</button>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <p className="text-lg font-semibold">{d.cerrado ? 'Inscripciones cerradas' : d.proxima_etapa?.desde ? `Abre el ${diaMes(d.proxima_etapa.desde)}` : 'Próximamente'}</p>
                  <p className="text-sm opacity-70 mt-2">Escríbenos y te avisamos cuando abra la siguiente convocatoria.</p>
                  <a href={waUrl(lead?.lead_id)} target="_blank" rel="noopener" className="mt-5 w-full rounded-xl py-3 text-sm font-semibold inline-flex items-center justify-center gap-1.5 bg-[#25D366] text-white"><MessageCircle size={16} /> Escribir por WhatsApp</a>
                </>
              )}
            </div>
          </div>

          {/* Foto del speaker */}
          <div className="relative mx-auto w-full max-w-md lg:max-w-none">
            {heroFoto || heroVideo ? (
              t.papel ? (
                <div className="relative mx-auto max-w-sm rotate-2">
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 w-28 h-7 -rotate-3 z-10" style={{ background: 'rgba(250,224,120,.75)' }} />
                  <div className="p-3 shadow-[0_25px_50px_-15px_rgba(40,20,5,.65)]" style={{ background: '#fffaf0' }}>
                    <MedioHero video={heroVideo} src={heroFoto} alt={heroEsSpeaker ? sp?.nombre || d.titulo : d.titulo} />
                  </div>
                </div>
              ) : (
                <div className="relative">
                  <div className="absolute -inset-3 rounded-[2.2rem] blur-2xl opacity-40" style={{ background: acento }} />
                  <div className="relative rounded-[2rem] overflow-hidden ring-1 ring-white/20 shadow-2xl">
                    <MedioHero video={heroVideo} src={heroFoto} alt={heroEsSpeaker ? sp?.nombre || d.titulo : d.titulo} />
                  </div>
                </div>
              )
            ) : (
              <div className="aspect-[4/5] rounded-[2rem] flex items-center justify-center text-7xl font-bold text-white" style={{ background: `linear-gradient(135deg, ${acento}, ${primario})` }}>{(sp?.nombre || d.titulo)[0]}</div>
            )}
            {(d.fecha_inicio || d.duracion_horas) && (
              <div className="relative z-10 mx-auto -mt-7 w-[88%] rounded-2xl px-5 py-4 text-center" style={{ background: acento, color: '#fff', boxShadow: t.papel ? '5px 5px 0 #1b1410' : '0 22px 40px -18px rgba(0,0,0,.55)', border: t.papel ? '2px solid #1b1410' : 'none' }}>
                <p className="text-[11px] font-semibold uppercase tracking-[.2em] opacity-85">{d.modalidad === 'presencial' ? 'Taller presencial' : d.modalidad}</p>
                {d.fecha_inicio && <p className="text-2xl font-bold leading-tight sm:text-3xl" style={t.display ? DISPLAY : undefined}>{rangoDias(d.fecha_inicio, d.fecha_fin)}</p>}
                <p className="mt-0.5 text-sm opacity-90">{[d.sesiones ? `${d.sesiones} sesiones` : '', d.duracion_horas ? `${d.duracion_horas} horas en total` : ''].filter(Boolean).join(' · ')}</p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Datos clave */}
      <section className="relative z-10 max-w-6xl mx-auto px-5 -mt-8">
        <Reveal>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {hechos.map((h) => (
              <div key={h.etiqueta} className="rounded-2xl p-4 flex gap-3 items-start" style={{ ...tarjeta, boxShadow: t.papel ? '4px 4px 0 rgba(27,20,16,.8)' : '0 12px 30px -18px rgba(0,0,0,.4)' }}>
                <span className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 text-white" style={{ background: acento }}>{h.icono}</span>
                <div className="min-w-0"><p className="text-[11px] uppercase tracking-wider" style={{ color: t.muted }}>{h.etiqueta}</p><p className="font-semibold leading-snug text-sm sm:text-base">{h.valor}</p></div>
              </div>
            ))}
          </div>
        </Reveal>
      </section>

      {d.landing.video_url && (
        <section className="max-w-3xl mx-auto px-5 pt-16">
          <Reveal><div className="aspect-video rounded-2xl overflow-hidden" style={{ border: `1px solid ${t.borde}` }}>
            <iframe src={d.landing.video_url} className="w-full h-full" allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen title="Video del curso" />
          </div></Reveal>
        </section>
      )}

      <div className="max-w-6xl mx-auto px-5 py-16 grid gap-20">
        {/* Logros: bento */}
        {aprenderas.length > 0 && (
          <section>
            <Reveal>{titulo2('Lo que vas a lograr', 'mb-8')}</Reveal>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {aprenderas.map((a, i) => (
                <Reveal key={i} delay={Math.min(i, 5) * 70} className={i === 0 ? 'lg:col-span-2' : ''}>
                  <div className={`h-full rounded-2xl p-5 flex gap-4 ${i === 0 ? 'lg:p-7' : ''}`} style={{ ...tarjeta, ...(i === 0 ? { background: t.oscuro && !t.papel ? `linear-gradient(135deg, ${acento}33, transparent)` : t.surf } : {}) }}>
                    <span className="text-2xl font-bold tabular-nums shrink-0" style={{ color: acento, ...(t.display ? DISPLAY : {}) }}>{String(i + 1).padStart(2, '0')}</span>
                    <p className={i === 0 ? 'text-lg sm:text-xl font-medium' : ''}>{a}</p>
                  </div>
                </Reveal>
              ))}
            </div>
            {notas.length > 2 && (
              <div className="mt-8 flex flex-wrap gap-4 justify-center">
                {notas.slice(2).map((n, i) => <div key={i} className="px-5 py-3 shadow-md text-2xl" style={{ ...MANO, background: t.papel ? '#fde68a' : t.surf, color: t.papel ? '#3b2a10' : t.text, transform: `rotate(${i % 2 ? 2 : -2}deg)`, border: t.papel ? undefined : `1px solid ${t.borde}` }}>{n}</div>)}
              </div>
            )}
          </section>
        )}

        {/* Programa: línea de tiempo */}
        {d.malla.length > 0 && (
          <section>
            <Reveal>{titulo2('Qué verás, módulo por módulo', 'mb-8')}</Reveal>
            <div className="relative pl-6 sm:pl-8 grid gap-3">
              <span className="absolute left-[11px] sm:left-[15px] top-3 bottom-3 w-[3px] rounded" style={{ background: `linear-gradient(${acento}, ${acento}22)` }} />
              {d.malla.map((m, i) => <Reveal key={i} delay={Math.min(i, 5) * 60}><ModuloItem n={i + 1} m={m} t={t} acento={acento} /></Reveal>)}
            </div>
          </section>
        )}

        {/* Speaker */}
        {sp && (
          <section>
            <div className="grid gap-8 md:grid-cols-[.85fr_1.15fr] items-center">
              <Reveal>
                {sp.foto ? (
                  <div className={t.papel ? '-rotate-2' : ''}>
                    <div className={t.papel ? 'p-3 shadow-[0_20px_40px_-15px_rgba(40,20,5,.6)]' : 'rounded-[2rem] overflow-hidden shadow-2xl'} style={t.papel ? { background: '#fffaf0' } : { border: `1px solid ${t.borde}` }}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={sp.foto} alt={sp.nombre} loading="lazy" className="w-full aspect-[4/5] object-cover" style={{ objectPosition: '50% 20%' }} />
                    </div>
                  </div>
                ) : null}
              </Reveal>
              <Reveal delay={100}>
                <p className="text-xs uppercase tracking-[.2em]" style={{ color: acento }}>Tu speaker</p>
                <h2 className={`mt-2 ${t.display ? 'text-5xl sm:text-6xl' : `text-4xl sm:text-5xl font-semibold ${fuenteSerif}`}`} style={t.display ? DISPLAY : undefined}>{sp.nombre}</h2>
                {d.landing.speaker_titulo && <p className="mt-2 text-lg font-medium" style={{ color: t.muted }}>{d.landing.speaker_titulo}</p>}
                {sp.bio && !(d.landing.speaker_credenciales || []).length && <p className="mt-4" style={{ color: t.muted }}>{sp.bio}</p>}
                {(d.landing.speaker_stats || []).length > 0 && (
                  <div className="mt-6 grid grid-cols-2 gap-3">
                    {d.landing.speaker_stats!.map((s, i) => (
                      <div key={i} className="rounded-2xl p-4" style={tarjeta}><p className="text-4xl font-bold" style={{ color: acento, ...(t.display ? DISPLAY : {}) }}>{s.valor}</p><p className="text-sm" style={{ color: t.muted }}>{s.etiqueta}</p></div>
                    ))}
                  </div>
                )}
                {(d.landing.speaker_credenciales || []).length > 0 && (
                  <ul className="mt-6 grid gap-2.5">
                    {d.landing.speaker_credenciales!.map((c, i) => <li key={i} className="flex gap-3"><CheckCircle2 size={20} className="shrink-0 mt-0.5" style={{ color: acento }} /><span>{c}</span></li>)}
                  </ul>
                )}
              </Reveal>
            </div>
          </section>
        )}

        {/* Galería */}
        {galeria.length > 0 && (
          <section>
            <Reveal>{titulo2('Así se vive', 'mb-8')}</Reveal>
            <div className="grid gap-3 grid-cols-2 md:grid-cols-3">
              {galeria.map((u, i) => (
                <Reveal key={i} delay={Math.min(i, 5) * 70}>
                  <MediaCuadro src={u} className={`w-full object-cover rounded-2xl ${i % 5 === 0 ? 'aspect-[4/5] md:row-span-2 md:h-full' : 'aspect-[4/3]'}`} style={{ border: `1px solid ${t.borde}`, boxShadow: t.papel ? '4px 4px 0 rgba(27,20,16,.8)' : undefined }} />
                </Reveal>
              ))}
            </div>
          </section>
        )}

        {/* Para quién + incluye */}
        {(paraQuien.length > 0 || incluye.length > 0) && (
          <section className="grid gap-10 md:grid-cols-2">
            {paraQuien.length > 0 && (
              <Reveal>
                {titulo2('¿Es para ti?', 'mb-6')}
                <ul className="grid gap-3">{paraQuien.map((p, i) => <li key={i} className="flex gap-3 rounded-xl px-4 py-3" style={tarjeta}><span style={{ color: acento }}>●</span><span>{p}</span></li>)}{noEsParaTiSi(d.madurez_maxima) && <li className="flex gap-3 rounded-xl px-4 py-3 opacity-90" style={tarjeta}><span className="font-bold text-red-500">✕</span><span><b>No es para ti si</b> {noEsParaTiSi(d.madurez_maxima)}. Si ese es tu caso, pronto abriremos un curso para tu nivel.</span></li>}</ul>
              </Reveal>
            )}
            {incluye.length > 0 && (
              <Reveal delay={100}>
                {titulo2('Incluye', 'mb-6')}
                <ul className="grid gap-3">{incluye.map((p, i) => <li key={i} className="flex gap-3 rounded-xl px-4 py-3" style={tarjeta}><CheckCircle2 size={18} style={{ color: acento }} className="shrink-0 mt-0.5" /><span>{p}</span></li>)}</ul>
              </Reveal>
            )}
          </section>
        )}

        {/* Así funciona */}
        {d.etapa && !d.cerrado && (
          <section>
            <Reveal>{titulo2('Así reservas tu lugar', 'mb-8')}</Reveal>
            <div className="grid gap-4 md:grid-cols-3">
              {[['1', 'Haz tu diagnóstico', 'Son preguntas cortas sobre tu negocio. Nos dice si el curso es para ti.'], ['2', 'Escríbenos por WhatsApp', 'Un toque y se abre la conversación con el mensaje listo.'], ['3', 'Recibe tu link y reserva', 'Te enviamos al instante tu link de pago o los datos de transferencia.']].map(([n, tt, tx], i) => (
                <Reveal key={n} delay={i * 80}><div className="h-full rounded-2xl p-6" style={tarjeta}><span className="flex h-9 w-9 items-center justify-center rounded-full text-base font-bold text-white" style={{ background: acento }}>{n}</span><p className="mt-4 text-lg font-semibold">{tt}</p><p className="mt-1 text-sm" style={{ color: t.muted }}>{tx}</p></div></Reveal>
              ))}
            </div>
          </section>
        )}

        {/* Escalera de precios */}
        {d.etapas.length > 1 && d.etapa && !d.cerrado && (
          <section>
            <Reveal><div className="mb-12">{titulo2('Entre antes, paga menos', '')}<p className="mt-4 text-sm leading-relaxed" style={{ color: t.muted }}>Precios por persona. Pagando en efectivo o por transferencia tienes un descuento en cada etapa.</p></div></Reveal>
            <div className="grid gap-5 pt-3 md:grid-cols-3">
              {d.etapas.map((e, i) => {
                const vig = e.estado === 'vigente'
                return (
                  <Reveal key={i} delay={i * 90}>
                    <div className="h-full rounded-2xl p-6 relative" style={{ ...tarjeta, opacity: e.estado === 'pasada' ? 0.5 : 1, ...(vig ? { background: acento, color: '#fff', border: t.papel ? '2px solid #1b1410' : 'none', boxShadow: t.papel ? '6px 6px 0 #1b1410' : `0 25px 50px -20px ${acento}` } : {}) }}>
                      {vig && <span className="absolute -top-3 left-5 rounded-full px-3 py-1 text-xs font-bold bg-white text-black">AHORA</span>}
                      <p className="text-sm uppercase tracking-widest opacity-80">{e.nombre}</p>
                      <p className={`mt-2 ${t.display ? 'text-6xl' : 'text-5xl font-semibold'} tabular-nums ${e.estado === 'pasada' ? 'line-through' : ''}`} style={t.display ? DISPLAY : undefined}>{dinero(totalDe(e.precio, e.total_tarjeta))}</p>
                      {totalDe(e.precio, e.total_tarjeta) > e.precio && <p className="mt-1 text-xs opacity-80">Efectivo o transferencia: {dinero(e.precio)}</p>}
                      <p className="text-sm mt-2 opacity-80">{e.estado === 'pasada' ? 'Terminó' : e.estado === 'vigente' ? (e.hasta ? `Hasta el ${diaMes(e.hasta)}` : 'Vigente') : e.desde ? `Desde el ${diaMes(e.desde)}` : 'Próximamente'}</p>
                      {vig && <button onClick={() => setModal('wizard')} className="mt-5 w-full rounded-xl py-3 font-semibold bg-white text-black">Aprovechar este precio</button>}
                    </div>
                  </Reveal>
                )
              })}
            </div>
          </section>
        )}

        {(d.landing.testimonios || []).length > 0 && (
          <section>
            <Reveal>{titulo2('Lo que dicen quienes ya asistieron', 'mb-8')}</Reveal>
            <div className="grid gap-4 sm:grid-cols-2">{d.landing.testimonios!.map((x, i) => <Reveal key={i} delay={i * 80}><blockquote className="rounded-2xl p-6 h-full" style={tarjeta}><p className="text-lg">“{x.texto}”</p><footer className="text-sm mt-4 font-medium" style={{ color: t.muted }}>{x.nombre}{x.cargo ? ` · ${x.cargo}` : ''}</footer></blockquote></Reveal>)}</div>
          </section>
        )}

        {(d.landing.faq || []).length > 0 && (
          <section className="max-w-3xl w-full mx-auto">
            <Reveal>{titulo2('Preguntas frecuentes', 'mb-8')}</Reveal>
            <div className="grid gap-2.5">{d.landing.faq!.map((f, i) => <Reveal key={i} delay={i * 50}><Faq q={f.q} a={f.a} t={t} /></Reveal>)}</div>
          </section>
        )}

        {d.auspiciantes.length > 0 && (
          <section className="text-center">
            <Reveal>
              <p className="text-xs uppercase tracking-[.25em] mb-6" style={{ color: t.muted }}>Con el respaldo de</p>
              <div className="flex flex-wrap justify-center items-center gap-5">
                {d.auspiciantes.map((a, i) => (
                  a.logo_url
                    // eslint-disable-next-line @next/next/no-img-element
                    ? <img key={i} src={a.logo_url} alt={a.nombre} title={a.nombre} loading="lazy" className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl object-cover shadow-md" style={{ border: `1px solid ${t.borde}` }} />
                    : <span key={i} className="font-semibold px-5 py-3 rounded-2xl" style={tarjeta}>{a.nombre}</span>
                ))}
              </div>
            </Reveal>
          </section>
        )}

        {/* Cierre */}
        {d.etapa && !d.cerrado && (
          <Reveal>
            <section className={`relative overflow-hidden rounded-3xl text-white ${d.fotos.cierre ? 'grid md:grid-cols-2' : 'p-8 sm:p-14 text-center'}`} style={{ background: primario, ...(t.papel ? { border: '2px solid #1b1410', boxShadow: '8px 8px 0 #1b1410' } : {}) }}>
              {d.fotos.cierre && <MediaCuadro src={d.fotos.cierre} className="h-64 w-full object-cover md:order-2 md:h-full md:min-h-[440px]" style={{ objectPosition: '50% 20%' }} />}
              <div className={`relative ${d.fotos.cierre ? 'flex flex-col justify-center p-8 sm:p-12 md:order-1' : ''}`}>
                <h2 className={t.display ? 'text-5xl sm:text-6xl' : `text-3xl sm:text-5xl font-semibold ${fuenteSerif}`} style={t.display ? DISPLAY : undefined}>{d.landing.cta_texto || 'Asegura tu lugar'}</h2>
                <p className="mt-3 opacity-85">{dinero(pub)} · precio {d.etapa.nombre.toLowerCase()}{d.etapa.hasta ? ` · hasta el ${diaMes(d.etapa.hasta)}` : ''}</p>
                {ahorro > 0 && <p className="mt-1 text-sm opacity-80">Efectivo o transferencia: {dinero(d.etapa.precio)} · ahorras {dinero(ahorro)}</p>}
                <div className={`mt-8 grid gap-3 sm:flex sm:flex-wrap ${d.fotos.cierre ? 'sm:justify-start' : 'sm:justify-center'}`}>
                  <button onClick={() => setModal('wizard')} className="rounded-xl px-7 py-3.5 font-semibold inline-flex items-center justify-center" style={botonP}>Reservar mi lugar</button>
                  <a {...wa()} className="rounded-xl px-7 py-3.5 font-semibold bg-[#25D366] text-white inline-flex items-center justify-center gap-2"><MessageCircle size={16} /> WhatsApp</a>
                  <button onClick={pagar} className="rounded-xl px-7 py-3.5 font-semibold border-2 border-white/50 inline-flex items-center justify-center gap-2"><CreditCard size={16} /> Pagar ahora</button>
                </div>
              </div>
            </section>
          </Reveal>
        )}
      </div>

      <footer className="text-center text-xs pt-8 px-5 pb-28" style={{ color: t.muted, borderTop: `1px solid ${t.borde}` }}>
        <p>© {new Date().getFullYear()} {d.marca.nombre}</p>
        <p className="mt-2 space-x-4">
          {d.marca.privacidad_url && <a href={d.marca.privacidad_url} className="underline" target="_blank" rel="noopener">Política de privacidad</a>}
          {d.marca.terminos_url && <a href={d.marca.terminos_url} className="underline" target="_blank" rel="noopener">Términos y condiciones</a>}
        </p>
      </footer>

      {/* Barra fija inferior (todas las pantallas): precio, urgencia real, fechas y botón, siempre a la vista */}
      {fijo && d.etapa && !d.cerrado && !modal && (() => {
        const dias = d.etapa.hasta ? Math.max(0, Math.floor((new Date(d.etapa.hasta).getTime() - Date.now()) / 86400000)) : null
        return (
          <div className="fixed bottom-0 inset-x-0 z-40 border-t px-3 py-3 backdrop-blur sm:px-5" style={{ background: t.papel ? 'rgba(216,187,146,.96)' : t.oscuro && !t.papel ? 'rgba(11,16,32,.94)' : `${t.bg}f4`, borderColor: t.oscuro && !t.papel ? 'rgba(255,255,255,.14)' : t.borde, color: t.oscuro && !t.papel ? '#fff' : undefined }}>
            <div className="mx-auto flex max-w-6xl items-center gap-3">
              <div className="leading-tight">
                <div className="text-xl font-bold tabular-nums sm:text-2xl">{dinero(pub)}</div>
                <div className="text-[11px] opacity-70">{d.etapa.nombre}{dias != null && <span className="sm:hidden"> · {dias <= 0 ? 'último día' : `quedan ${dias} ${dias === 1 ? 'día' : 'días'}`}</span>}</div>
              </div>
              <div className="hidden min-w-0 flex-1 sm:block">
                {dias != null && <span className="inline-block rounded-full px-2.5 py-1 text-xs font-semibold" style={{ background: dias <= 3 ? '#fef3c7' : 'rgba(127,127,127,.18)', color: dias <= 3 ? '#92400e' : undefined }}>{dias <= 0 ? 'Último día de este precio' : `Quedan ${dias} ${dias === 1 ? 'día' : 'días'} a este precio`}</span>}
                {d.fecha_inicio && <span className="ml-3 text-sm opacity-80">{rangoDias(d.fecha_inicio, d.fecha_fin)}</span>}
              </div>
              <button onClick={pagar} className="ml-auto flex-1 rounded-xl px-6 py-3 text-base font-semibold sm:flex-none sm:px-10" style={botonP}>Pagar ahora</button>
              <a {...wa()} aria-label="Escribir por WhatsApp" className="rounded-xl bg-[#25D366] p-3 text-white"><MessageCircle size={22} /></a>
            </div>
          </div>
        )
      })()}

      {modal && (
        <Modal onClose={() => setModal(null)} t={t}>
          {modal === 'pago' && lead
            ? <ResumenPago d={d} t={t} acento={acento} waTarjeta={waUrl(lead.lead_id, 'Quiero pagar con tarjeta.')} waEfectivo={waUrl(lead.lead_id, 'Quiero pagar en efectivo o transferencia.')} alIr={() => evento('InitiateCheckout', { currency: 'USD', value: pub }, `co-${lead.inscripcion_id}`)} />
            : <Wizard d={d} t={t} acento={acento} lead={lead} resultado={resultado} setResultado={setResultado} inscribir={inscribir} waUrl={waUrl} irAPagar={() => setModal('pago')} />}
        </Modal>
      )}
    </div>
  )
}

type Tema = TemaDef

function ModuloItem({ n, m, t, acento }: { n: number; m: Modulo; t: Tema; acento: string }) {
  const [abierto, setAbierto] = useState(false)
  return (
    <div className="rounded-xl" style={{ background: t.surf, border: `1px solid ${t.borde}` }}>
      <button onClick={() => setAbierto(!abierto)} className="w-full flex items-center gap-4 p-4 text-left">
        <span className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-semibold shrink-0" style={{ background: acento, color: '#fff' }}>{n}</span>
        <span className="flex-1 font-semibold">{m.titulo}</span>
        <span className="text-sm" style={{ color: t.muted }}>{m.horas} h</span>
        <ChevronDown size={18} className={`transition-transform ${abierto ? 'rotate-180' : ''}`} />
      </button>
      {abierto && (
        <div className="px-4 pb-4 pl-[4.25rem] text-sm grid gap-2" style={{ color: t.muted }}>
          {m.objetivos?.length > 0 && <ul className="list-disc pl-4">{m.objetivos.map((o, i) => <li key={i}>{o}</li>)}</ul>}
          {m.temas?.length > 0 && <p><b style={{ color: t.text }}>Temas:</b> {m.temas.join(' · ')}</p>}
          {m.practica && <p><b style={{ color: t.text }}>Práctica:</b> {m.practica}</p>}
        </div>
      )}
    </div>
  )
}

function Faq({ q, a, t }: { q: string; a: string; t: Tema }) {
  const [abierto, setAbierto] = useState(false)
  return (
    <div className="rounded-xl" style={{ background: t.surf, border: `1px solid ${t.borde}` }}>
      <button onClick={() => setAbierto(!abierto)} className="w-full flex items-center justify-between gap-3 p-4 text-left font-medium">{q}<ChevronDown size={18} className={`shrink-0 transition-transform ${abierto ? 'rotate-180' : ''}`} /></button>
      {abierto && <p className="px-4 pb-4 text-sm" style={{ color: t.muted }}>{a}</p>}
    </div>
  )
}

function Modal({ children, onClose, t }: { children: React.ReactNode; onClose: () => void; t: Tema }) {
  const cerrar = useRef(onClose)
  cerrar.current = onClose
  useEffect(() => {
    const raiz = document.documentElement
    document.body.style.overflow = 'hidden'; raiz.style.overflow = 'hidden'
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') cerrar.current() }
    window.addEventListener('keydown', tecla)
    return () => { document.body.style.overflow = ''; raiz.style.overflow = ''; window.removeEventListener('keydown', tecla) }
  }, [])
  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-black/60 p-0 sm:p-4" onClick={onClose}>
      <div className="relative w-full sm:max-w-lg max-h-[92vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl p-6" style={{ background: t.bg, color: t.text, border: `1px solid ${t.borde}` }} onClick={(e) => e.stopPropagation()}>
        <button onClick={onClose} aria-label="Cerrar" className="absolute right-4 top-4 opacity-60 hover:opacity-100"><X size={20} /></button>
        {children}
      </div>
    </div>
  )
}

const campo = (t: Tema) => ({ background: t.surf, border: `1px solid ${t.borde}`, color: t.text })

function Contacto({ t, acento, d, onListo, etiqueta, pidoFactura }: {
  t: Tema; acento: string; d: DatosLanding; etiqueta: string; pidoFactura?: boolean
  onListo: (v: Record<string, string | boolean>) => Promise<void>
}) {
  const [v, setV] = useState({ nombre: '', telefono: '', email: '', empresa: '', documento: '', sitio: '' })
  const [ok, setOk] = useState(false)
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')
  const enviar = async (e: React.FormEvent) => {
    e.preventDefault(); setError('')
    if (!ok) { setError('Necesitamos tu autorización para usar tus datos.'); return }
    setCargando(true)
    try { await onListo({ ...v, consentimiento: true }) } catch (err) { setError(err instanceof Error ? err.message : 'Error'); setCargando(false) }
  }
  return (
    <form onSubmit={enviar} className="grid gap-3">
      <input required placeholder="Tu nombre completo" value={v.nombre} onChange={(e) => setV({ ...v, nombre: e.target.value })} className="rounded-xl px-4 py-3 outline-none" style={campo(t)} autoComplete="name" />
      <input required type="tel" inputMode="tel" placeholder="Tu WhatsApp (ej. 0991234567)" value={v.telefono} onChange={(e) => setV({ ...v, telefono: e.target.value })} className="rounded-xl px-4 py-3 outline-none" style={campo(t)} autoComplete="tel" />
      <input type="email" placeholder="Tu correo" value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} className="rounded-xl px-4 py-3 outline-none" style={campo(t)} autoComplete="email" />
      {pidoFactura && <input placeholder="Cédula o RUC (para la factura)" value={v.documento} onChange={(e) => setV({ ...v, documento: e.target.value })} className="rounded-xl px-4 py-3 outline-none" style={campo(t)} />}
      {/* Campo trampa para bots: una persona nunca lo ve ni lo llena */}
      <input tabIndex={-1} autoComplete="off" value={v.sitio} onChange={(e) => setV({ ...v, sitio: e.target.value })} className="absolute -left-[9999px] h-0 w-0 opacity-0" aria-hidden="true" />
      <label className="flex gap-2.5 text-xs items-start" style={{ color: t.muted }}>
        <input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} className="mt-0.5" />
        <span>Autorizo a {d.marca.nombre} a usar mis datos para contactarme sobre este curso, según su {d.marca.privacidad_url ? <a href={d.marca.privacidad_url} target="_blank" rel="noopener" className="underline">política de privacidad</a> : 'política de privacidad'}.</span>
      </label>
      {error && <p className="text-sm text-red-500">{error}</p>}
      <button disabled={cargando} className="rounded-xl py-3.5 font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60" style={{ background: acento, color: '#fff' }}>{cargando ? <Loader2 size={16} className="animate-spin" /> : null}{etiqueta}</button>
    </form>
  )
}

/** Pantalla que sigue a «Pagar ahora»: la persona escribe PRIMERO por WhatsApp (así se abre la conversación sin costo) y allí recibe su link. */
function ResumenPago({ d, t, acento, waTarjeta, waEfectivo, alIr }: { d: DatosLanding; t: Tema; acento: string; waTarjeta: string; waEfectivo: string; alIr: () => void }) {
  if (!d.etapa) return null
  const efectivo = d.etapa.precio, tarjeta = d.etapa.total_tarjeta ?? (d.recargo_pct > 0 ? conRecargo(efectivo, d.recargo_pct) : efectivo), ahorro = Math.round((tarjeta - efectivo) * 100) / 100
  return (
    <div>
      <p className="text-xs uppercase tracking-wider" style={{ color: acento }}>Último paso</p>
      <h3 className="mt-1 pr-8 text-2xl font-semibold">Asegura tu lugar por WhatsApp</h3>
      <p className="mt-1 text-sm" style={{ color: t.muted }}>{d.titulo} · {d.etapa.nombre}</p>
      <div className="mt-5 grid gap-2.5 rounded-xl p-4" style={{ background: t.surf, border: `1px solid ${t.borde}` }}>
        <div className="flex justify-between text-sm"><span style={{ color: t.muted }}>Con tarjeta</span><b className="text-lg">{dinero(tarjeta)}</b></div>
        {ahorro > 0 && <div className="flex justify-between text-sm"><span style={{ color: t.muted }}>Efectivo o transferencia</span><span><b className="text-lg">{dinero(efectivo)}</b> <span className="ml-1 rounded-full px-2 py-0.5 text-xs font-semibold text-white" style={{ background: acento }}>ahorras {dinero(ahorro)}</span></span></div>}
      </div>
      <p className="mt-4 text-sm leading-relaxed" style={{ color: t.muted }}>Escríbenos por WhatsApp y te enviamos <b>al instante</b> tu link de pago (o los datos para la transferencia) y apartamos tu lugar.</p>
      <div className="mt-5 grid gap-2.5">
        <a href={waTarjeta} target="_blank" rel="noopener" onClick={alIr} className="inline-flex items-center justify-center gap-2 rounded-xl py-3.5 font-semibold" style={{ background: acento, color: '#fff' }}><MessageCircle size={17} /> Pagar con tarjeta · {dinero(tarjeta)}</a>
        {ahorro > 0 && <a href={waEfectivo} target="_blank" rel="noopener" onClick={alIr} className="rounded-xl py-3 text-center text-sm font-semibold" style={{ border: `1px solid ${t.borde}` }}>Prefiero efectivo o transferencia · {dinero(efectivo)}</a>}
      </div>
    </div>
  )
}

function Wizard({ d, t, acento, lead, resultado, setResultado, inscribir, waUrl, irAPagar }: {
  d: DatosLanding; t: Tema; acento: string; lead: { lead_id: string; inscripcion_id: string } | null
  resultado: ResultadoDiagnostico | null; setResultado: (r: ResultadoDiagnostico) => void
  inscribir: (v: Record<string, string | boolean>) => Promise<{ lead_id: string | null; inscripcion_id: string | null; vista_previa?: boolean }>
  waUrl: (id?: string) => string; irAPagar: (id: string) => void
}) {
  const [paso, setPaso] = useState(lead ? 0 : -1) // -1 = datos de contacto; 0..n-1 = preguntas
  const [leadId, setLeadId] = useState<string | null>(lead?.lead_id || null)
  const [resp, setResp] = useState<Record<string, string>>({})
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')
  const qs = d.preguntas
  const q = qs[paso]

  const avanzar = async () => {
    if (!(resp[q.id] || '').trim() || (q.tipo !== 'opcion' && resp[q.id].trim().length < 3)) { setError('Responde esta pregunta para continuar.'); return }
    setError('')
    if (paso < qs.length - 1) { setPaso(paso + 1); return }
    setEnviando(true)
    try {
      if (!leadId) { // vista previa: se calcula en el navegador con las mismas reglas del servidor
        const { diagnosticar } = await import('@/lib/academy/diagnostico')
        setResultado(diagnosticar(resp, qs, d.madurez_maxima)); return
      }
      const r = await fetch('/api/academy/publico/diagnostico', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ lead_id: leadId, respuestas: resp }) })
      const j = await r.json()
      if (!r.ok) throw new Error(j.error || 'No se pudo calcular')
      setResultado(j.resultado)
    } catch (e) { setError(e instanceof Error ? e.message : 'Error') } finally { setEnviando(false) }
  }

  if (resultado && !(resultado.apto ?? cumplePerfil(resultado, d.madurez_maxima))) {
    return (
      <div>
        <p className="text-xs uppercase tracking-wider" style={{ color: acento }}>Tu diagnóstico</p>
        <h3 className="text-2xl font-semibold mt-1 pr-8">Este curso no es para ti… todavía</h3>
        <p className="text-sm mt-3" style={{ color: t.muted }}>«{d.titulo}» es para {descripcionNivel(d.madurez_maxima)}. Por tus respuestas, ya vas más adelante y no sacarías todo el provecho.</p>
        <div className="mt-4 rounded-xl p-4 text-sm" style={{ background: t.surf, border: `1px solid ${t.borde}` }}>
          <p className="font-semibold">Pronto abriremos un curso para tu nivel.</p>
          <p className="mt-1" style={{ color: t.muted }}>Ya quedaste registrado/a: te avisaremos por WhatsApp en cuanto lo abramos.</p>
        </div>
        <p className="text-xs mt-4" style={{ color: t.muted }}>Gracias por tu interés y por responder con sinceridad.</p>
      </div>
    )
  }

  if (resultado) {
    const insc = lead?.inscripcion_id
    return (
      <div>
        <p className="text-xs uppercase tracking-wider" style={{ color: acento }}>Tu diagnóstico</p>
        <h3 className="text-2xl font-semibold mt-1 pr-8">{NOMBRE_MADUREZ[resultado.madurez_nivel]}</h3>
        <div className="mt-4 rounded-xl p-4" style={{ background: t.surf, border: `1px solid ${t.borde}` }}>
          <div className="flex justify-between text-sm"><span>Uso de IA en tu día a día</span><b>{resultado.madurez}/100</b></div>
          <div className="h-2 rounded-full mt-2" style={{ background: t.borde }}><div className="h-2 rounded-full" style={{ width: `${resultado.madurez}%`, background: acento }} /></div>
        </div>
        <div className="mt-4">
          <p className="font-semibold">Lo que más te frena: {resultado.brecha.titulo}</p>
          <p className="text-sm mt-1" style={{ color: t.muted }}>{resultado.brecha.detalle}</p>
        </div>
        <div className="mt-4"><p className="text-sm font-semibold mb-2">Tu ruta sugerida</p><ol className="grid gap-1.5 text-sm">{resultado.ruta.map((r, i) => <li key={i} className="flex gap-2"><b style={{ color: acento }}>{i + 1}.</b>{r}</li>)}</ol></div>
        <p className="text-sm mt-4" style={{ color: t.muted }}>Este curso trabaja justo esto con ejemplos de tu propio negocio.</p>
        <div className="mt-5 grid gap-2.5">
          {d.etapa && !d.cerrado && <button onClick={() => (insc ? irAPagar(insc) : alert('Vista previa: aquí te llevaríamos al pago.'))} className="rounded-xl py-3.5 font-semibold inline-flex items-center justify-center gap-2" style={{ background: acento, color: '#fff' }}><CreditCard size={16} /> Reservar y pagar · {dinero(d.etapa.total_tarjeta ?? (d.recargo_pct > 0 ? conRecargo(d.etapa.precio, d.recargo_pct) : d.etapa.precio))}</button>}
          <a href={waUrl(leadId || undefined)} target="_blank" rel="noopener" className="rounded-xl py-3 font-semibold inline-flex items-center justify-center gap-2 bg-[#25D366] text-white"><MessageCircle size={16} /> Escribirnos por WhatsApp</a>
        </div>
      </div>
    )
  }

  if (paso === -1) {
    return (
      <div>
        <h3 className="text-xl font-semibold pr-8">Reserva tu lugar y recibe tu diagnóstico</h3>
        <p className="text-sm mt-1 mb-5" style={{ color: t.muted }}>El diagnóstico es obligatorio para reservar y pagar: nos ayuda a confirmar que el curso es para ti. Primero tus datos; después, {qs.length} preguntas cortas sobre tu negocio.</p>
        <Contacto t={t} acento={acento} d={d} etiqueta="Continuar" onListo={async (v) => {
          const r = await inscribir(v)
          setLeadId(r.lead_id); setPaso(0)
        }} />
      </div>
    )
  }

  return (
    <div>
      <div className="h-1.5 rounded-full mb-5 mr-8" style={{ background: t.borde }}><div className="h-1.5 rounded-full transition-all" style={{ width: `${((paso + 1) / qs.length) * 100}%`, background: acento }} /></div>
      <p className="text-xs mb-1" style={{ color: t.muted }}>Pregunta {paso + 1} de {qs.length}</p>
      <h3 className="text-xl font-semibold">{q.texto}</h3>
      {q.ayuda && <p className="text-sm mt-1" style={{ color: t.muted }}>{q.ayuda}</p>}
      <div className="mt-4 grid gap-2.5">
        {q.tipo === 'opcion' && q.opciones?.map((o) => (
          <button key={o.valor} onClick={() => { setResp({ ...resp, [q.id]: o.valor }); setError('') }} className="text-left rounded-xl px-4 py-3 transition" style={{ ...campo(t), borderColor: resp[q.id] === o.valor ? acento : t.borde, boxShadow: resp[q.id] === o.valor ? `0 0 0 2px ${acento}` : 'none' }}>{o.etiqueta}</button>
        ))}
        {q.tipo === 'texto' && <input autoFocus value={resp[q.id] || ''} onChange={(e) => setResp({ ...resp, [q.id]: e.target.value })} className="rounded-xl px-4 py-3 outline-none" style={campo(t)} />}
        {q.tipo === 'texto_largo' && <textarea rows={4} value={resp[q.id] || ''} onChange={(e) => setResp({ ...resp, [q.id]: e.target.value })} className="rounded-xl px-4 py-3 outline-none resize-none" style={campo(t)} />}
      </div>
      {error && <p className="text-sm text-red-500 mt-3">{error}</p>}
      <div className="flex justify-between items-center mt-5">
        <button onClick={() => setPaso(Math.max(0, paso - 1))} disabled={paso === 0} className="text-sm opacity-70 disabled:opacity-0">← Atrás</button>
        <button onClick={avanzar} disabled={enviando} className="rounded-xl px-6 py-3 font-semibold inline-flex items-center gap-2 disabled:opacity-60" style={{ background: acento, color: '#fff' }}>{enviando && <Loader2 size={16} className="animate-spin" />}{paso === qs.length - 1 ? 'Ver mi diagnóstico' : 'Siguiente'}</button>
      </div>
    </div>
  )
}
