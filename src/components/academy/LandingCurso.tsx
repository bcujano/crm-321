'use client'

// Landing de un curso de Academy: titular, precio por etapa con cuenta regresiva, wizard de diagnóstico,
// botón de WhatsApp al agente y botón de pago. El estilo (colores, tipografía) sale del estilo elegido en el editor.
import { visibles } from '@/lib/academy/wizard'
import { useEffect, useMemo, useRef, useState } from 'react'
import Script from 'next/script'
import { CheckCircle2, ChevronDown, Clock, MapPin, MessageCircle, CreditCard, Users, CalendarDays, X, ArrowRight, Loader2, Award } from 'lucide-react'
import { esVideo, MediaCuadro, dinero, fechaLarga, hora, diaMes, diaClave, rangoFechas, cookie, Cuenta, DISPLAY, conRecargo, MANO, rangoDias, rangoHoras, Reveal, MedioHero } from './landing/comun'
import dynamic from 'next/dynamic'
import { PALETAS_DISENO, type KitLanding } from './landing/comun'
// Cada estilo nuevo es otro diseño completo (otra estructura, otra tipografía); se carga solo el que usa el curso.
const DISENOS: Record<string, React.ComponentType<{ k: KitLanding }>> = {
  conversion: dynamic(() => import('./landing/Conversion')),
  lujo: dynamic(() => import('./landing/Lujo')),
  corporativo: dynamic(() => import('./landing/Corporativo')),
  aurora: dynamic(() => import('./landing/Aurora')),
  vibrante: dynamic(() => import('./landing/Vibrante')),
  sereno: dynamic(() => import('./landing/Sereno')),
  kraft: dynamic(() => import('./landing/Kraft')),
  tecnologico: dynamic(() => import('./landing/Tecnologico')),
  editorial: dynamic(() => import('./landing/Editorial')),
  minimalista: dynamic(() => import('./landing/Minimalista')),
}
import type { TemaDef } from './landing/comun'
import type { LandingCurso as Landing, Modulo, PreguntaWizard, Auspiciante } from '@/lib/academy/tipos'
import { NOMBRE_MADUREZ, cumplePerfil, descripcionNivel, motivoFuera, noEsParaTiSi, type ResultadoDiagnostico } from '@/lib/academy/diagnostico'
import { leerLector } from '@/lib/regalo-lector'

export interface DatosLanding {
  titular_idx: number; titular_n: number // prueba suave de titulares: cuál ve esta persona y cuántos hay
  slug: string; titulo: string; estilo: string; landing: Landing; malla: Modulo[]
  duracion_horas: number | null; sesiones: number | null; modalidad: string; lugar: string | null; nivel: string | null
  dicta: string; auspiciantes: Auspiciante[]; facilitadores: { nombre: string; bio: string | null; avatar_url: string | null }[]
  fecha_inicio: string | null; fecha_fin?: string | null; wa_mensaje: string | null
  etapa: { nombre: string; precio: number; hasta: string | null; total_tarjeta?: number | null } | null
  precio_lista: number | null; proxima_etapa: { nombre: string; desde: string | null } | null
  marca: { nombre: string; whatsapp: string; logo_url: string; logo_blanco_url?: string; color_primario: string; color_acento: string; privacidad_url: string; terminos_url: string }
  preguntas: PreguntaWizard[]; pixel_id: string | null; vista_previa: boolean; vp: string | null; cerrado: boolean
  aviso: 'pagado' | 'registrada' | 'diagnostico' | 'fuera_perfil' | 'escribe' | 'gratis' | null; madurez_maxima: number; madurez_minima: number
  /** Curso sin costo: no hay precio ni pago; el lugar se confirma al pasar el diagnóstico y escribir por WhatsApp. */
  gratis?: boolean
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
    if (d.pixel_id && !d.vista_previa && window.fbq) window.fbq(personalizado ? 'trackCustom' : 'track', nombre, { content_name: d.titulo, content_ids: [d.slug], content_type: 'product', ...(d.titular_n > 1 ? { titular_variante: d.titular_idx } : {}), ...datos }, { eventID: id })
  }
  // Prueba suave de titulares: la persona conserva el que vio (30 días) para no confundirla si vuelve.
  useEffect(() => { if (d.titular_n > 1 && !d.vista_previa) document.cookie = `aca_hv_${d.slug}=${d.titular_idx}; max-age=2592000; path=/; SameSite=Lax` }, [d.titular_n, d.titular_idx, d.vista_previa, d.slug])
  const irAPagar = (inscripcionId: string) => { window.location.href = `/api/academy/pagar/${inscripcionId}` }

  const inscribir = async (datos: Record<string, string | boolean>) => {
    const eventoId = `lead-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
    const fbc = cookie('_fbc') || (utm.current.fbclid ? `fb.1.${Date.now()}.${utm.current.fbclid}` : '')
    const r = await fetch('/api/academy/publico/inscribir', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...datos, slug: d.slug, vp: d.vp, utm: utm.current, fbp: cookie('_fbp'), fbc, evento_id: eventoId, titular_idx: d.titular_n > 1 ? d.titular_idx : undefined }),
    })
    const j = await r.json()
    if (!r.ok) throw new Error(j.error || 'No se pudo registrar')
    if (d.pixel_id && window.fbq && !j.vista_previa) window.fbq('track', 'Lead', { content_name: d.titulo, content_ids: [d.slug], content_type: 'product', ...(d.titular_n > 1 ? { titular_variante: d.titular_idx } : {}) }, { eventID: eventoId })
    if (!j.vista_previa) setLead({ lead_id: j.lead_id, inscripcion_id: j.inscripcion_id })
    return j as { lead_id: string | null; inscripcion_id: string | null; vista_previa?: boolean }
  }
  // El diagnóstico es obligatorio para reservar: pagar y escribir por WhatsApp solo se habilitan después de completarlo.
  const setResultado = (r: ResultadoDiagnostico) => {
    setResultadoBase(r)
    if (lead && (r.apto ?? cumplePerfil(r, d.madurez_maxima, d.madurez_minima))) evento('LeadCalificado', {}, `cal-${lead.lead_id}`, true)
  }
  const habilitado = !!resultado && (resultado.apto ?? cumplePerfil(resultado, d.madurez_maxima, d.madurez_minima))
  // «Pagar ahora» abre primero el resumen del pago (ahí se explica el recargo de tarjeta); desde ahí se va al pago.
  const pagar = () => setModal(lead && habilitado ? 'pago' : 'wizard')
  // WhatsApp abre el chat directo con el agente: si todavía no hizo el diagnóstico, el agente lo hace por el chat y luego vende.
  const wa = () => ({
    href: waUrl(lead?.lead_id, habilitado ? undefined : 'Quiero hacer mi diagnóstico.'), target: '_blank', rel: 'noopener',
    onClick: () => { evento('Contact', {}, `wa-${lead?.lead_id || 'x'}-${Date.now().toString(36)}`) },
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
  const pal = PALETAS_DISENO[d.estilo]
  const hechos = [
    d.fecha_inicio ? { icono: <CalendarDays size={20} />, etiqueta: 'Fechas', valor: rangoDias(d.fecha_inicio, d.fecha_fin) } : null,
    d.fecha_inicio ? { icono: <Clock size={20} />, etiqueta: 'Horario', valor: `${rangoHoras(d.fecha_inicio, d.fecha_fin)}${d.duracion_horas ? ` · ${d.duracion_horas} h` : ''}` } : null,
    d.lugar ? { icono: <MapPin size={20} />, etiqueta: 'Lugar', valor: d.lugar } : null,
    { icono: <Award size={20} />, etiqueta: 'Incluye', valor: 'Certificado de asistencia' },
  ].filter(Boolean) as { icono: React.ReactNode; etiqueta: string; valor: string }[]

  return (
    <div style={fondoPagina} className={`${fuenteSerif} antialiased`}>
      {d.pixel_id && (
        <Script id="meta-pixel" strategy="afterInteractive">{`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${d.pixel_id}');fbq('track','PageView');fbq('track','ViewContent',{content_name:${JSON.stringify(d.titulo)},content_ids:[${JSON.stringify(d.slug)}],content_type:'product',content_category:'curso'${d.titular_n > 1 ? `,titular_variante:${d.titular_idx}` : ''}});`}</Script>
      )}
      {d.vista_previa && <div className="sticky top-0 z-50 bg-amber-400 text-black text-center text-sm font-medium py-2">Vista previa privada: este curso todavía no está publicado y las inscripciones no se guardan.</div>}
      {d.aviso === 'gratis' && <div className="bg-emerald-500 text-white text-center text-sm py-2">¡Tu lugar quedó confirmado! Escríbenos por WhatsApp y te enviamos el acceso.</div>}
      {d.aviso === 'pagado' && <div className="bg-emerald-500 text-white text-center text-sm py-2">¡Pago recibido! Te escribiremos por WhatsApp con los detalles.</div>}
      {d.aviso === 'diagnostico' && !resultado && <div className="bg-amber-400 text-black text-center text-sm py-2">Para reservar y pagar, primero completa tu diagnóstico.</div>}
      {d.aviso === 'fuera_perfil' && <div className="bg-amber-400 text-black text-center text-sm py-2">Este curso es para {descripcionNivel(d.madurez_maxima, d.madurez_minima)}. Pronto abriremos uno para tu nivel.</div>}
      {d.aviso === 'escribe' && <div className="bg-amber-400 text-black text-center text-sm py-2">{d.gratis ? 'Para confirmar tu lugar gratis, escríbenos primero por WhatsApp: te respondemos al instante.' : 'Para enviarte tu link de pago, escríbenos primero por WhatsApp: te respondemos al instante.'}</div>}
      {d.aviso === 'registrada' && <div className="bg-emerald-500 text-white text-center text-sm py-2">Tu inscripción quedó registrada. Te confirmamos por WhatsApp muy pronto.</div>}

      {(() => { const Diseno = DISENOS[d.estilo] || DISENOS.conversion; return <Diseno k={{ d, t, acento, primario, pub, ahorro, totalDe, heroRef, abrirWizard: () => setModal('wizard'), pagar, wa, inscribir, botonP }} /> })()}

      <footer className="text-center text-xs pt-8 px-5 pb-28" style={pal ? { background: pal.pie, color: pal.texto, opacity: 1, borderTop: `1px solid ${pal.borde}` } : { color: t.muted, borderTop: `1px solid ${t.borde}` }}>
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
          <div className="fixed bottom-0 inset-x-0 z-40 border-t px-3 py-3 backdrop-blur sm:px-5" style={pal ? { background: pal.fondo, borderColor: pal.borde, color: pal.texto, fontFamily: pal.fuente } : { background: t.papel ? 'rgba(216,187,146,.96)' : t.oscuro && !t.papel ? 'rgba(11,16,32,.94)' : `${t.bg}f4`, borderColor: t.oscuro && !t.papel ? 'rgba(255,255,255,.14)' : t.borde, color: t.oscuro && !t.papel ? '#fff' : undefined }}>
            <div className="mx-auto flex max-w-6xl items-center gap-3">
              <div className="leading-tight">
                <div className="text-xl font-bold tabular-nums sm:text-2xl">{dinero(d.etapa.precio)}</div>
                <div className="text-[11px] opacity-70">{d.etapa.nombre}{ahorro > 0 && ` · con tarjeta ${dinero(pub)}`}{dias != null && <span className="sm:hidden"> · {dias <= 0 ? 'último día' : `quedan ${dias} ${dias === 1 ? 'día' : 'días'}`}</span>}</div>
              </div>
              <div className="hidden min-w-0 flex-1 sm:block">
                {dias != null && <span className="inline-block rounded-full px-2.5 py-1 text-xs font-semibold" style={{ background: dias <= 3 ? '#fef3c7' : pal ? pal.chip : 'rgba(127,127,127,.18)', color: dias <= 3 ? '#92400e' : undefined }}>{dias <= 0 ? 'Último día de este precio' : `Quedan ${dias} ${dias === 1 ? 'día' : 'días'} a este precio`}</span>}
                {d.fecha_inicio && <span className="ml-3 text-sm opacity-80">{rangoDias(d.fecha_inicio, d.fecha_fin)}</span>}
              </div>
              <button onClick={pagar} className="ml-auto flex-1 rounded-xl px-6 py-3 text-base font-semibold sm:flex-none sm:px-10" style={pal ? { background: pal.boton || acento, color: pal.botonTexto, borderRadius: d.estilo === 'lujo' ? 0 : undefined } : botonP}>Pagar ahora</button>
              <a {...wa()} aria-label="Escribir por WhatsApp" className="rounded-xl bg-[#25D366] p-3 text-white"><MessageCircle size={22} /></a>
            </div>
          </div>
        )
      })()}

      {modal && (
        <Modal onClose={() => setModal(null)} t={t}>
          {modal === 'pago' && lead
            ? <ResumenPago d={d} t={t} acento={acento} leadId={lead.lead_id} waComprobante={(txt) => waUrl(lead.lead_id, txt)} waTarjeta={waUrl(lead.lead_id, 'Quiero pagar con tarjeta.')} waEfectivo={waUrl(lead.lead_id, 'Quiero pagar en efectivo o transferencia.')} alIr={() => evento('InitiateCheckout', { currency: 'USD', value: pub }, `co-${lead.inscripcion_id}`)} />
            : <Wizard d={d} t={t} acento={acento} lead={lead} resultado={resultado} setResultado={setResultado} inscribir={inscribir} waUrl={waUrl} irAPagar={() => setModal('pago')} />}
        </Modal>
      )}
    </div>
  )
}

type Tema = TemaDef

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
  // Si llegó desde un regalo de un ebook, ya dejó nombre y WhatsApp: se llenan solos (solo marca la autorización de este curso).
  useEffect(() => { const g = leerLector(); if (g) setV((x) => ({ ...x, nombre: x.nombre || g.nombre, telefono: x.telefono || g.telefono })) }, [])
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
function ResumenPago({ d, t, acento, leadId, waComprobante, waTarjeta, waEfectivo, alIr }: { d: DatosLanding; t: Tema; acento: string; leadId: string; waComprobante: (texto: string) => string; waTarjeta: string; waEfectivo: string; alIr: () => void }) {
  const [transf, setTransf] = useState<{ monto: number; etapa: string; referencia: string; banco: string; tipo_cuenta: string; numero: string; titular: string; identificacion: string } | null>(null)
  const [cargandoT, setCargandoT] = useState(false)
  const [errorT, setErrorT] = useState('')
  const [copiado, setCopiado] = useState('')
  const verTransferencia = async () => {
    setCargandoT(true); setErrorT('')
    try {
      const r = await fetch('/api/academy/publico/transferencia', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ lead_id: leadId }) })
      const j = await r.json()
      if (!r.ok) throw new Error(j.error || 'No se pudo mostrar')
      setTransf(j)
    } catch (e) { setErrorT(e instanceof Error ? e.message : 'Error') } finally { setCargandoT(false) }
  }
  const copiar = async (k: string, v: string) => { try { await navigator.clipboard.writeText(v); setCopiado(k); setTimeout(() => setCopiado(''), 1500) } catch { /* sin portapapeles */ } }
  if (!d.etapa) return null
  const efectivo = d.etapa.precio, tarjeta = d.etapa.total_tarjeta ?? (d.recargo_pct > 0 ? conRecargo(efectivo, d.recargo_pct) : efectivo), ahorro = Math.round((tarjeta - efectivo) * 100) / 100
  return (
    <div>
      <p className="text-xs uppercase tracking-wider" style={{ color: acento }}>Último paso</p>
      <h3 className="mt-1 pr-8 text-2xl font-semibold">Asegura tu lugar por WhatsApp</h3>
      <p className="mt-1 text-sm" style={{ color: t.muted }}>{d.titulo} · {d.etapa.nombre}</p>
      <div className="mt-5 grid gap-2.5 rounded-xl p-4" style={{ background: t.surf, border: `1px solid ${t.borde}` }}>
        <div className="flex items-center justify-between text-sm"><span style={{ color: t.muted }}>{ahorro > 0 ? 'Efectivo o transferencia' : 'Precio'}</span><span><b className="text-2xl">{dinero(efectivo)}</b>{ahorro > 0 && <span className="ml-2 rounded-full px-2 py-0.5 text-xs font-semibold text-white" style={{ background: acento }}>ahorras {dinero(ahorro)}</span>}</span></div>
        {ahorro > 0 && <div className="flex justify-between text-xs" style={{ color: t.muted }}><span>Con tarjeta</span><span>{dinero(tarjeta)}</span></div>}
      </div>
      <p className="mt-4 text-sm leading-relaxed" style={{ color: t.muted }}>{d.gratis ? <>Escríbenos por WhatsApp y te enviamos <b>al instante</b> tu acceso. Es gratis.</> : <>Escríbenos por WhatsApp y te enviamos <b>al instante</b> tu link de pago (o los datos para la transferencia) y apartamos tu lugar.</>}</p>
      <div className="mt-5 grid gap-2.5">
        <a href={waTarjeta} target="_blank" rel="noopener" onClick={alIr} className="inline-flex items-center justify-center gap-2 rounded-xl py-3.5 font-semibold" style={{ background: acento, color: '#fff' }}><MessageCircle size={17} /> Pagar con tarjeta · {dinero(tarjeta)}</a>
        {!d.gratis && !transf && <button type="button" onClick={verTransferencia} disabled={cargandoT} className="rounded-xl py-3 text-center text-sm font-semibold disabled:opacity-60" style={{ border: `1.5px solid ${acento}`, color: acento }}>{cargandoT ? 'Cargando…' : `Pagar ahora por transferencia · ${dinero(efectivo)}`}</button>}
        {errorT && <p className="text-xs text-red-500">{errorT}</p>}
        {ahorro > 0 && !transf && <a href={waEfectivo} target="_blank" rel="noopener" onClick={alIr} className="rounded-xl py-3 text-center text-sm font-semibold" style={{ border: `1px solid ${t.borde}` }}>Prefiero efectivo (lo coordino por WhatsApp)</a>}
      </div>
      {transf && (
        <div className="mt-4 rounded-xl p-4" style={{ background: t.surf, border: `1px solid ${t.borde}` }}>
          <p className="text-sm font-semibold">Transfiere exactamente <span style={{ color: acento }}>{dinero(transf.monto)}</span> a:</p>
          <dl className="mt-3 grid gap-2 text-sm">
            {([['Banco', transf.banco], ['Tipo de cuenta', transf.tipo_cuenta], ['Número de cuenta', transf.numero], ['Titular', transf.titular], ...(transf.identificacion ? [['RUC / cédula', transf.identificacion]] : []), ['Referencia (ponla en el detalle)', transf.referencia]] as [string, string][]).map(([k, v]) => (
              <div key={k} className="flex items-center justify-between gap-3"><dt style={{ color: t.muted }}>{k}</dt><dd className="flex items-center gap-2 text-right font-medium">{v}<button type="button" onClick={() => copiar(k, v)} className="rounded-md px-1.5 py-0.5 text-[11px]" style={{ border: `1px solid ${t.borde}`, color: t.muted }}>{copiado === k ? '✓' : 'Copiar'}</button></dd></div>
            ))}
          </dl>
          <ol className="mt-4 grid gap-1 text-xs leading-relaxed" style={{ color: t.muted }}>
            <li>1. Haz la transferencia desde tu banco por {dinero(transf.monto)}.</li>
            <li>2. Toca el botón verde y envíanos la foto del comprobante por WhatsApp.</li>
            <li>3. Una persona del equipo lo verifica y te confirma tu lugar por el mismo chat.</li>
          </ol>
          <a href={waComprobante(`Ya hice la transferencia de ${dinero(transf.monto)} por ${d.titulo}. Te envío mi comprobante. Referencia: ${transf.referencia}`)} target="_blank" rel="noopener" onClick={alIr} className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl py-3.5 font-semibold text-white" style={{ background: '#25D366' }}><MessageCircle size={17} /> Ya transferí: enviar mi comprobante</a>
        </div>
      )}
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
  const qs = visibles(d.preguntas, resp) // las preguntas condicionales solo aparecen si corresponden
  const q = qs[paso]
  // Cada pregunta a la que llega la persona se anota una vez (mide dónde abandonan); en vista previa no hay persona y no se anota.
  useEffect(() => { if (leadId && q && paso >= 0) void fetch('/api/academy/publico/paso', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ lead_id: leadId, pregunta_id: q.id }), keepalive: true }).catch(() => undefined) }, [leadId, q?.id, paso]) // eslint-disable-line react-hooks/exhaustive-deps

  // `actual` permite avanzar al instante al tocar una opción (menos pasos = menos abandono) sin esperar a que React guarde la respuesta.
  const avanzar = async (actual: Record<string, string> = resp) => {
    const sig = visibles(d.preguntas, actual)
    if (!(actual[q.id] || '').trim() || (q.tipo !== 'opcion' && actual[q.id].trim().length < 3)) { setError('Responde esta pregunta para continuar.'); return }
    setError('')
    if (paso < sig.length - 1) { setPaso(paso + 1); return }
    setEnviando(true)
    try {
      if (!leadId) { // vista previa: se calcula en el navegador con las mismas reglas del servidor
        const { diagnosticar } = await import('@/lib/academy/diagnostico')
        setResultado(diagnosticar(actual, d.preguntas, d.madurez_maxima, d.madurez_minima)); return
      }
      const r = await fetch('/api/academy/publico/diagnostico', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ lead_id: leadId, respuestas: actual }) })
      const j = await r.json()
      if (!r.ok) throw new Error(j.error || 'No se pudo calcular')
      setResultado(j.resultado)
    } catch (e) { setError(e instanceof Error ? e.message : 'Error') } finally { setEnviando(false) }
  }

  if (resultado && !(resultado.apto ?? cumplePerfil(resultado, d.madurez_maxima, d.madurez_minima))) {
    return (
      <div>
        <p className="text-xs uppercase tracking-wider" style={{ color: acento }}>Tu diagnóstico</p>
        <h3 className="text-2xl font-semibold mt-1 pr-8">Este curso no es para ti… todavía</h3>
        <p className="text-sm mt-3" style={{ color: t.muted }}>«{d.titulo}» es para {descripcionNivel(d.madurez_maxima, d.madurez_minima)}. {motivoFuera(resultado.madurez, d.madurez_maxima, d.madurez_minima)}</p>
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
          {typeof resultado.ajuste_consultoria === 'number' && <>
            <div className="flex justify-between text-sm mt-4"><span>Tu encaje con este curso</span><b>{resultado.ajuste_consultoria}/100</b></div>
            <div className="h-2 rounded-full mt-2" style={{ background: t.borde }}><div className="h-2 rounded-full" style={{ width: `${resultado.ajuste_consultoria}%`, background: acento }} /></div>
          </>}
        </div>
        <div className="mt-4">
          <p className="font-semibold">Lo que más te frena: {resultado.brecha.titulo}</p>
          <p className="text-sm mt-1" style={{ color: t.muted }}>{resultado.brecha.detalle}</p>
        </div>
        <div className="mt-4"><p className="text-sm font-semibold mb-2">Tu ruta sugerida</p><ol className="grid gap-1.5 text-sm">{resultado.ruta.map((r, i) => <li key={i} className="flex gap-2"><b style={{ color: acento }}>{i + 1}.</b>{r}</li>)}</ol></div>
        <p className="text-sm mt-4" style={{ color: t.muted }}>Este curso trabaja justo esto con ejemplos de tu propio negocio.</p>
        <div className="mt-5 grid gap-2.5">
          {d.gratis && !d.cerrado && <button onClick={() => (insc ? irAPagar(insc) : alert('Vista previa: aquí confirmaríamos tu lugar gratis.'))} className="rounded-xl py-3.5 font-semibold inline-flex items-center justify-center gap-2" style={{ background: acento, color: '#fff' }}><CreditCard size={16} /> Confirmar mi lugar gratis</button>}
          {d.etapa && !d.gratis && !d.cerrado && <button onClick={() => (insc ? irAPagar(insc) : alert('Vista previa: aquí te llevaríamos al pago.'))} className="rounded-xl py-3.5 font-semibold inline-flex items-center justify-center gap-2" style={{ background: acento, color: '#fff' }}><CreditCard size={16} /> Reservar y pagar · {dinero(d.etapa.total_tarjeta ?? (d.recargo_pct > 0 ? conRecargo(d.etapa.precio, d.recargo_pct) : d.etapa.precio))}</button>}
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
          <button key={o.valor} onClick={() => { const nueva = { ...resp, [q.id]: o.valor }; setResp(nueva); setError(''); setTimeout(() => void avanzar(nueva), 150) }} className="text-left rounded-xl px-4 py-3 transition" style={{ ...campo(t), borderColor: resp[q.id] === o.valor ? acento : t.borde, boxShadow: resp[q.id] === o.valor ? `0 0 0 2px ${acento}` : 'none' }}>{o.etiqueta}</button>
        ))}
        {q.tipo === 'texto' && <input autoFocus value={resp[q.id] || ''} onChange={(e) => setResp({ ...resp, [q.id]: e.target.value })} className="rounded-xl px-4 py-3 outline-none" style={campo(t)} />}
        {q.tipo === 'texto_largo' && <textarea rows={4} value={resp[q.id] || ''} onChange={(e) => setResp({ ...resp, [q.id]: e.target.value })} className="rounded-xl px-4 py-3 outline-none resize-none" style={campo(t)} />}
      </div>
      {error && <p className="text-sm text-red-500 mt-3">{error}</p>}
      <div className="flex justify-between items-center mt-5">
        <button onClick={() => setPaso(Math.max(0, paso - 1))} disabled={paso === 0} className="text-sm opacity-70 disabled:opacity-0">← Atrás</button>
        <button onClick={() => void avanzar()} disabled={enviando} className="rounded-xl px-6 py-3 font-semibold inline-flex items-center gap-2 disabled:opacity-60" style={{ background: acento, color: '#fff' }}>{enviando && <Loader2 size={16} className="animate-spin" />}{paso === qs.length - 1 ? 'Ver mi diagnóstico' : 'Siguiente'}</button>
      </div>
    </div>
  )
}
