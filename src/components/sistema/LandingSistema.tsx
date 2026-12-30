'use client'

// LANDING PÚBLICA «aiuda. INMO» (corta y visual): promesa → dolores y soluciones con CAPTURAS REALES del sistema → marketing con IA → solo aquí →
// las dos marcas detrás → planes (con herramientas sueltas) → preguntas. Referencias: Murmur (enjambre, menú, scroll, mouse), Relay (datos y tarjetas), bentos de 21st.dev.
// GSAP + Lenis a demanda; con «reducir movimiento» todo queda quieto y legible. Lo que se muestra del sistema son DATOS DE EJEMPLO rotulados; nada de cifras ni testimonios inventados.
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, Check, Play } from 'lucide-react'
import Enjambre from './Enjambre'
import Puntos from './Puntos'
import PruebaSocial from './PruebaSocial'
import Comparativa from './Comparativa'
import AhorroSueldos from './AhorroSueldos'
import GaleriaReels from './GaleriaReels'
import ClientesBanner from './ClientesBanner'
import SistemaCompleto from './SistemaCompleto'
import TodoIncluido from './TodoIncluido'
import Plegable from './Plegable'
import Pantallas, { Marco, type Escena } from './Pantallas'
import FormularioEmpresas, { abrirFormularioEmpresas } from './FormularioEmpresas'
import PlanesLanding from '@/components/suscripcion/PlanesLanding'
import TemaToggle from '@/components/TemaToggle'
import MarcaInmo from '@/components/MarcaInmo'
import { EMPRESA } from '@/lib/empresa'
import { esSoloEcuador, type Mercado } from '@/lib/suscripciones/mercado'
import { PRECIOS_BASE, dolares, type PreciosVitrina } from '@/lib/suscripciones/vitrina'

const SECCIONES = [['gestion', 'Sistema'], ['ahorro', 'Ahorro'], ['problemas', 'Problemas'], ['marketing', 'Marketing'], ['solo', 'Solo aquí'], ['hecho', 'Quiénes somos'], ['planes', 'Planes'], ['preguntas', 'Preguntas']] as const
const PALABRAS = ['delega.', 'gestiona.', 'crece.']
const PALABRAS_CIERRE = ['empieza.']
const CINTA = ['Contesta en segundos', 'Seguimiento sin olvidos', 'Super Agente', 'Gerentes de IA', 'Municipio de Quito', 'Agente de redes', 'Anuncios de Meta', 'Embudo de ventas', 'Avalúos y ACM', 'Obras', 'ADN de marca']

const ESCENAS: Escena[] = [
  { id: 'e1', img: 'pipeline', color: '#ff6a1a', plan: 'Básico', dolor: 'Los leads se enfrían mientras estás ocupado', solucion: 'Embudo con gerente de ventas IA', detalle: 'Cada lead en su etapa, con seguimiento y un gerente de IA que te dice a quién llamar primero.' },
  { id: 'e2', img: 'inicio', color: '#fbbf24', plan: 'Básico', dolor: 'Tus clientes están repartidos entre chats, Excel y la memoria de cada asesor', solucion: 'Un tablero «Hoy» con todo', detalle: 'Qué mover, a quién llamar y qué cita viene, en una pantalla, con el dinero que hay en juego.' },
  { id: 'e3', img: 'acm', color: '#34d399', plan: 'Pro', dolor: 'No sabes cuánto vale de verdad una propiedad', solucion: 'Estudio de mercado y avalúos', detalle: 'Comparables, fuentes y fechas para sustentar el precio frente a tu cliente, en lugar de «a ojo».' },
  { id: 'e4', img: 'predio', color: '#60a5fa', plan: 'Leyenda', dolor: 'Cada lote es una incógnita antes de comprar o captar', solucion: 'Consulta de predio de Quito', detalle: 'Qué se puede hacer en el lote, con los datos abiertos del Municipio de Quito, dentro de tu CRM.' },
  { id: 'e5', img: 'contenido', color: '#f472b6', plan: 'Leyenda', dolor: 'Publicar contenido todos los días te consume el tiempo', solucion: 'Marca, diseño y contenido con IA', detalle: 'Tu ADN de marca alimenta guiones, diseños y anuncios con tu tono y tus propiedades; tú solo apruebas. Los reels y carruseles en video salen de la fábrica local (plan Empresas).' },
  { id: 'e6', img: 'respuestas', color: '#ff8a45', plan: 'Empresas', dolor: 'Contestar comentarios y mensajes en redes a mano', solucion: 'Agente de redes con IA', detalle: 'Responde con la voz de tu marca y entrega al cliente interesado a tu equipo. Hace lo que hoy haces con ManyChat, pero conversa; solo pagas lo que gasten tus APIs.' },
  { id: 'e7', img: 'publicidad', color: '#a78bfa', plan: 'Leyenda', dolor: 'Pagas anuncios sin saber cuál funciona', solucion: 'Publicidad de Meta en el sistema', detalle: 'Crea, mide y apaga anuncios desde el CRM con tu propio acceso a Meta, y ve el costo por lead real.' },
  { id: 'e8', img: 'obras', color: '#2dd4bf', plan: 'Pro', dolor: 'Tus obras y administraciones viven en papel y WhatsApp', solucion: 'Obras y operación al día', detalle: 'Avance, presupuesto y pagos de cada obra, con un gerente que te avisa antes de que se desvíe.' },
]
const MARKETING = [
  { img: 'respuestas', c: '#ff8a45', plan: 'Empresas', t: 'Agente de redes con IA', x: 'Responde comentarios y mensajes con la voz de tu marca y pasa los interesados a tu equipo. Lo que hoy haces con ManyChat, pero con IA que conversa; se instala con tu Meta y solo pagas el uso de tus APIs.' },
  { img: 'publicidad', c: '#a78bfa', plan: 'Leyenda', t: 'Gerente de publicidad en Meta', x: 'Crea con IA, mide el costo por lead y apaga lo que no rinde, conectado a tu propia cuenta de Meta. Cada campaña te dice qué decisión tomar.' },
  { img: 'contenido', c: '#f472b6', plan: 'Leyenda', t: 'ADN de marca, diseño y landings', x: 'Cuentas una vez quién eres, qué vendes y cómo hablas, y todo lo demás lo usa: diseño vectorial, landings, anuncios y respuestas con tu tono, no con uno genérico.' },
  { img: 'carruseles', c: '#fbbf24', plan: 'Empresas', t: 'Fábrica de reels y carruseles (en tu PC)', x: 'Reels con guion y voz, carruseles que se guardan y se comparten, imágenes con Higgsfield y calendario automático. Corren en tu PC: costo casi cero.' },
]
const SOLO = [
  { img: 'predio', plan: 'Leyenda o herramienta suelta', t: 'Municipio de Quito en tu CRM', x: 'Predio, valor del suelo, oportunidades de lotes y factibilidad con datos oficiales. Ningún otro CRM inmobiliario lo tiene dentro.' },
  { img: 'radar', plan: 'Empresas', t: 'Radar de referentes', x: 'Ve qué publican los mejores de tu sector y qué les funciona, para no empezar de cero cada semana.' },
  { img: 'viralidad', plan: 'Empresas', t: 'Medidor de viralidad', x: 'Pegas un reel o un post y te dice qué tan viral puede ser y qué cambiar antes de publicar.' },
  { img: 'super-agente', plan: 'Leyenda', t: 'Super Agente', x: 'El gerente general de IA: conoce toda tu empresa, dirige a los demás gerentes y responde con tus datos, no con inventos.' },
]
const PREGUNTAS = [
  { p: '¿Quién hizo este sistema?', r: `Lo diseñó ${EMPRESA.razonSocial}, una inmobiliaria que lo usa todos los días para vender, y lo desarrolló aiuda., especialista en inteligencia artificial para empresas. Por eso habla de leads, visitas, cotizaciones y obras, no de «tickets» ni «oportunidades» genéricas.` },
  { p: '¿En qué se diferencia de un CRM normal?', r: 'Un CRM guarda tus datos. Aquí además hay gerentes de IA que consultan esos datos, te dicen a quién atender primero y ejecutan acciones dentro de límites claros. Y trae lo que otros no: datos del Municipio de Quito y una fábrica de contenido y anuncios.' },
  { p: '¿Cómo sé que la IA no inventa cifras?', r: 'Los gerentes consultan tus datos antes de responder con números. Si un dato no existe, lo dicen en vez de rellenarlo. Cada acción queda registrada para que la revises.' },
  { p: '¿Cuánto cuesta la IA?', r: 'Conectas tus propias APIs (OpenAI, Anthropic, Google, ElevenLabs u otras) y pagas solo lo que uses, directo al proveedor y sin recargo nuestro. Con el plan Empresas, las fábricas de contenido corren en tu PC y el costo es casi cero.' },
  { p: '¿Puedo probarlo sin pagar?', r: 'Sí. El demo gratis no pide tarjeta ni vence: 1 usuario y hasta 5 leads. Además puedes explorar las herramientas de los demás planes con datos de ejemplo.' },
  { p: '¿Puedo activar solo una herramienta?', r: 'Sí. Con el plan Básico o Pro activas herramientas sueltas por mes, de $3 a $35 según su valor (por ejemplo, el estudio de mercado o la consulta de predios), y las quitas cuando quieras.' },
  { p: '¿Y el agente de WhatsApp?', r: 'Viene incluido en Leyenda y Empresas. Lo instalamos nosotros en 2 a 3 días con tu número, e incluye una bandeja de conversaciones para que tu equipo tome el chat cuando quiera. Free, Básico y Pro no lo incluyen. La versión donde tú mismo conectas tu propia Meta llega más adelante.' },
  { p: '¿Mis datos se mezclan con los de otras inmobiliarias?', r: 'No. Cada empresa tiene su propio espacio. Puedes exportar tus datos cuando quieras y pedir la baja en cualquier momento.' },
  { p: '¿Cómo pago y puedo cancelar?', r: 'Con PayPal el cobro es automático cada mes o año; con tarjeta o transferencia, el sistema te muestra el enlace de pago antes de cada vencimiento. Pides la baja cuando quieras y sigues hasta que termine lo ya pagado.' },
  { p: '¿Y si quiero un sistema solo mío, con mi marca?', r: 'Para eso está el plan Empresas: instalación propia con tu marca, tu base aparte, WhatsApp, llamadas con IA, Academy, fábricas en tu PC e integraciones a la medida. Desde $2.500 de instalación y desde $150 al mes. Cuéntanos lo que necesitas en «Hablar con el equipo».' },
]

const AVISOS = [['Lead calificado', 'Familia Torres · Cumbayá', '#ff6a1a'], ['Seguimiento enviado', 'Cotización a Grupo Andes', '#34d399'], ['Cita agendada', 'Visita sábado 10:00', '#60a5fa'], ['Anuncio rindiendo', 'Costo por lead bajó', '#a78bfa']] as const
/** Aviso flotante de ejemplo: da sensación de sistema vivo. Es ilustrativo y está rotulado. */
function AvisoVivo() {
  const [i, setI] = useState(0)
  useEffect(() => { const t = window.setInterval(() => setI((x) => (x + 1) % AVISOS.length), 2600); return () => window.clearInterval(t) }, [])
  const [t, x, c] = AVISOS[i]
  return (
    <div key={i} className="rounded-2xl border border-border bg-surface/95 p-3 shadow-xl backdrop-blur [animation:aviso_.5s_ease-out]">
      <div className="flex items-center gap-2"><i className="h-2 w-2 animate-pulse rounded-full" style={{ background: c }} /><b className="text-xs text-text">{t}</b></div>
      <p className="mt-0.5 text-xs text-text-muted">{x}</p><p className="mt-1 text-[10px] text-text-muted/70">Ejemplo</p>
    </div>
  )
}

function Titulo({ ojo, children, sub }: { ojo: string; children: React.ReactNode; sub?: React.ReactNode }) {
  return (
    <div data-rev className="mx-auto max-w-3xl text-center">
      <p className="eyebrow">{ojo}</p>
      <h2 className="mt-3 font-display text-3xl leading-[1.1] text-text sm:text-5xl">{children}</h2>
      {sub && <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-text-muted sm:text-lg">{sub}</p>}
    </div>
  )
}
const Acento = ({ children }: { children: React.ReactNode }) => <em className="font-display italic text-accent">{children}</em>

export default function LandingSistema({ mercado = 'local', precios = PRECIOS_BASE }: { mercado?: Mercado; precios?: PreciosVitrina }) {
  const usa = mercado === 'usa'
  const sirve = (t: string) => !usa || !esSoloEcuador(t)
  const raiz = useRef<HTMLDivElement>(null)
  const [activa, setActiva] = useState('')
  const barra = useRef<HTMLDivElement>(null)
  const lenisRef = useRef<{ scrollTo: (t: string | number, o?: object) => void } | null>(null)
  const wa = `https://wa.me/${EMPRESA.whatsapp}?text=${encodeURIComponent('Hola, quiero saber más de aiuda INMO, el CRM con IA para inmobiliarias')}`

  useEffect(() => {
    const quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const alScroll = () => { const d = document.documentElement; if (barra.current) barra.current.style.transform = `scaleX(${d.scrollTop / Math.max(1, d.scrollHeight - d.clientHeight)})` }
    window.addEventListener('scroll', alScroll, { passive: true })
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) setActiva(e.target.id) }), { rootMargin: '-45% 0px -50% 0px' })
    SECCIONES.forEach(([id]) => { const el = document.getElementById(id); if (el) io.observe(el) })
    if (quieto) return () => { window.removeEventListener('scroll', alScroll); io.disconnect() }

    let limpiar = () => undefined as void
    let muerto = false
    ;(async () => {
      const [{ gsap }, { ScrollTrigger }, { default: Lenis }] = await Promise.all([import('gsap'), import('gsap/ScrollTrigger'), import('lenis')])
      if (muerto) return
      gsap.registerPlugin(ScrollTrigger)
      // El CRM pone overflow-x: hidden en html y body; eso rompe lo pegado (sticky/pin). «clip» corta igual.
      const antes = [document.documentElement.style.overflowX, document.body.style.overflowX]
      document.documentElement.style.overflowX = 'clip'; document.body.style.overflowX = 'clip'
      const lenis = new Lenis({ lerp: 0.1 })
      lenisRef.current = lenis as never
      lenis.on('scroll', () => ScrollTrigger.update())
      const tick = (t: number) => lenis.raf(t * 1000)
      gsap.ticker.add(tick); gsap.ticker.lagSmoothing(0)
      const ctx = gsap.context(() => {
        ScrollTrigger.batch('[data-rev]', { start: 'top 90%', once: true, onEnter: (els) => gsap.fromTo(els, { y: 50, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, ease: 'power3.out', stagger: 0.09, overwrite: true }) })
        gsap.fromTo('#vista-marco', { rotateX: 16, y: 80, scale: 0.9 }, { rotateX: 0, y: 0, scale: 1, ease: 'none', scrollTrigger: { trigger: '#vista', start: 'top 95%', end: 'top 20%', scrub: 0.6 } })
        gsap.to('[data-cinta]', { xPercent: -10, ease: 'none', scrollTrigger: { trigger: '[data-cinta]', start: 'top bottom', end: 'bottom top', scrub: 0.5 } })
        gsap.utils.toArray<HTMLElement>('[data-paralaje]').forEach((el) => gsap.to(el, { y: -90, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } }))
        // Cifras que cuentan hacia arriba al llegar.
        gsap.utils.toArray<HTMLElement>('[data-cuenta]').forEach((el) => {
          const fin = Number(el.dataset.cuenta), sufijo = el.dataset.sufijo || '', o = { v: 0 }
          ScrollTrigger.create({ trigger: el, start: 'top 90%', once: true, onEnter: () => gsap.to(o, { v: fin, duration: 1.6, ease: 'power2.out', onUpdate: () => { el.textContent = Math.round(o.v) + sufijo } }) })
        })
        // Título de la portada: las palabras suben una a una.
        gsap.from('[data-h1] span', { yPercent: 110, opacity: 0, duration: 1, ease: 'power4.out', stagger: 0.06, delay: 0.2 })
      }, raiz)
      // Las escenas fijas se crean en momentos distintos: se recalculan las posiciones cuando todas existen.
      const recalcular = window.setTimeout(() => ScrollTrigger.refresh(), 900)
      const alCargar = () => ScrollTrigger.refresh()
      window.addEventListener('load', alCargar)
      limpiar = () => { window.clearTimeout(recalcular); window.removeEventListener('load', alCargar); ctx.revert(); gsap.ticker.remove(tick); lenis.destroy(); lenisRef.current = null; document.documentElement.style.overflowX = antes[0]; document.body.style.overflowX = antes[1] }
    })()
    return () => { muerto = true; limpiar(); window.removeEventListener('scroll', alScroll); io.disconnect() }
  }, [])

  const ir = (id: string) => (e: React.MouseEvent) => {
    e.preventDefault()
    if (lenisRef.current) lenisRef.current.scrollTo(`#${id}`, { offset: -90, duration: 1.2 })
    else document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
  }
  const palabrasH1 = 'Deja de hacerlo todo tú mismo: la IA lo hace por ti.'.split(' ')

  return (
    <div ref={raiz} className="relative min-h-screen bg-surface-alt text-text">
      <div className="fixed inset-x-0 top-0 z-50 h-0.5 bg-transparent"><div ref={barra} className="h-full origin-left scale-x-0 bg-gradient-to-r from-orange-500 via-orange-400 to-emerald-400" /></div>
      <FormularioEmpresas precios={precios} />

      {/* Menú: píldora flotante */}
      <header className="fixed inset-x-0 top-3 z-40 px-3">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
          <a href="#inicio" onClick={ir('inicio')} className="rounded-2xl border border-border bg-surface/80 px-4 py-2 backdrop-blur"><MarcaInmo subtitulo={false} /></a>
          <nav className="hidden items-center gap-1 whitespace-nowrap rounded-full border border-border bg-surface/80 p-1 text-sm backdrop-blur lg:flex">
            {SECCIONES.map(([id, t]) => <a key={id} href={`#${id}`} onClick={ir(id)} className={`rounded-full px-4 py-1.5 transition-colors ${activa === id ? 'bg-accent text-white' : 'text-text-muted hover:text-text'}`}>{t}</a>)}
          </nav>
          <div className="flex items-center gap-2"><TemaToggle /><Link href="/demo" className="hidden px-2 text-sm text-text-muted hover:text-text md:inline">Ver demo</Link><Link href="/login?m=inmo" className="rounded-full border border-border bg-surface/80 px-4 py-2 text-sm text-text backdrop-blur hover:border-accent">Entrar</Link></div>
        </div>
      </header>

      {/* Portada: promesa, precio y el sistema funcionando */}
      <section id="inicio" className="relative overflow-hidden pt-24">
        <Puntos color="#ff8a45" densidad={0.9} />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[560px] bg-[radial-gradient(60%_60%_at_50%_0%,rgba(255,106,26,0.28),transparent_70%)]" />
        <div className="pointer-events-none absolute -left-24 top-40 h-72 w-72 rounded-full bg-orange-400/20 blur-3xl [animation:flota_9s_ease-in-out_infinite]" />
        <div className="relative mx-auto max-w-6xl px-5">
          <Enjambre palabras={PALABRAS} className="h-[150px] w-full sm:h-[260px]" />
          <div className="mt-2 text-center">
            <p className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-text-muted"><i className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />Hecho por inmobiliarios, para inmobiliarios</p>
            <h1 data-h1 className="mx-auto mt-5 max-w-4xl font-display text-4xl leading-[1.05] text-text sm:text-6xl" aria-label="Deja de hacerlo todo tú mismo: la IA lo hace por ti.">
              {palabrasH1.map((w, i) => <span key={i} className="inline-block overflow-hidden align-bottom"><span className={`inline-block pr-[0.25em] ${/^(IA|ti\.)/.test(w) ? 'italic text-accent' : ''}`}>{w}</span></span>)}
            </h1>
            <p data-rev className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-text-muted">aiuda. INMO no es solo un CRM: es el sistema de gestión completo de tu inmobiliaria. Gerentes de IA llevan tus leads, tu mercado, tus obras y tu marketing, y te reportan por WhatsApp en segundos, por menos de lo que cuesta un solo sueldo.</p>
            <div data-rev className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link href="/registro?plan=FREE" className="btn btn-primario !min-h-12 !rounded-full !px-7 !text-base">Crear mi demo gratis <ArrowRight size={16} /></Link>
              <Link href="/demo" className="btn btn-borde !min-h-12 !rounded-full !px-7 !text-base"><Play size={15} /> Explorar el sistema en vivo</Link>
            </div>
            <p data-rev className="mt-3 text-sm text-text-muted"><b className="text-base text-text">Desde {dolares(precios.basico)} al mes.</b> Demo gratis, sin tarjeta ni vencimiento.</p>
          </div>
        </div>
        <div id="vista" className="relative mx-auto mt-10 max-w-5xl px-4 [perspective:1400px] sm:px-5">
          <div id="vista-marco" className="[transform-style:preserve-3d]"><Marco escenas={ESCENAS.filter((e) => sirve(e.solucion)).slice(0, 1)} activa={0} eager /></div>
          <div className="pointer-events-none absolute -bottom-3 right-6 hidden w-64 sm:block [animation:flota_7s_ease-in-out_infinite]"><AvisoVivo /></div>
          <p className="mt-4 text-center text-xs text-text-muted">Pantalla real del sistema con datos de ejemplo.</p>
        </div>
        <ul data-rev className="mx-auto mt-8 flex max-w-4xl flex-wrap justify-center gap-2 px-5 text-xs">
          {['Responde y da seguimiento 24/7', 'Gerentes de IA en cada área', 'Datos del Municipio de Quito', 'Reportes por WhatsApp', 'Tus datos, tuyos y exportables'].filter(sirve).map((c) => <li key={c} className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1.5 text-text-muted"><Check size={12} className="text-accent" />{c}</li>)}
        </ul>
      </section>

      {/* Cinta */}
      <div className="mt-14 overflow-hidden border-y border-border bg-surface py-4" aria-hidden>
        <div data-cinta><div className="cinta-anim flex w-max gap-10 whitespace-nowrap font-display text-2xl text-text-muted [animation:cinta_40s_linear_infinite]">
          {[...CINTA.filter(sirve), ...CINTA.filter(sirve), ...CINTA.filter(sirve), ...CINTA.filter(sirve)].map((t, i) => <span key={i} className="flex items-center gap-10">{t}<i className="h-1.5 w-1.5 rounded-full bg-accent" /></span>)}
        </div></div>
      </div>

      <ClientesBanner />

      {/* El sistema completo: el CRM es una herramienta; reportes por WhatsApp */}
      <section id="gestion" className="relative mx-auto max-w-6xl scroll-mt-20 px-5 py-20">
        <Titulo ojo="Un sistema de gestión, no un CRM más" sub="Lo que otros venden por separado (CRM, análisis de mercado, obras, marketing, datos del municipio y un asistente) aquí vive en un solo lugar, conectado.">Tu inmobiliaria entera, <Acento>en un solo sistema</Acento></Titulo>
        <div className="mt-12"><SistemaCompleto /></div>
      </section>

      {/* Cuántos sueldos te ahorras */}
      <section id="ahorro" className="relative mx-auto max-w-6xl scroll-mt-20 px-5 py-20">
        <Titulo ojo="Lo que te ahorras de verdad" sub="Cada gerente de IA hace el trabajo de un puesto que otra empresa tendría que contratar. Esta es la cuenta, nivel por nivel.">Cuenta los <Acento>sueldos</Acento> que dejas de pagar</Titulo>
        <div className="mt-12"><AhorroSueldos empresasMes={precios.empresasMes} /></div>
      </section>

      {/* Dolores → soluciones, con capturas reales */}
      <section id="problemas" className="relative mx-auto max-w-6xl scroll-mt-20 px-5 py-20">
        <Titulo ojo="Lo que te frena hoy" sub="Cada dolor tiene su solución dentro del mismo sistema. Mira cómo se ve de verdad.">Si esto te pasa, <Acento>ya lo resolvimos</Acento></Titulo>
        <div data-rev className="mt-12"><Pantallas escenas={ESCENAS.filter((e) => sirve(e.solucion))} /></div>
      </section>

      {/* Marketing con IA */}
      <section id="marketing" className="relative overflow-hidden border-y border-border bg-surface py-20">
        <Puntos color="#ffab72" densidad={0.55} />
        <div className="relative mx-auto max-w-6xl px-5">
          <Titulo ojo="Marketing con IA" sub="Un community manager, un gestor de anuncios y un diseñador dentro de tu CRM. Tú pones tus APIs y pagas solo lo que uses; en el plan Empresas la fábrica corre en tu PC y el costo es casi cero.">Tu equipo de marketing, <Acento>sin nómina</Acento></Titulo>
          <div className="-mx-5 mt-12 flex snap-x gap-4 overflow-x-auto px-5 pb-3 [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-2 md:overflow-visible md:px-0">
            {MARKETING.map((m) => (
              <div key={m.t} data-rev className="group w-[82vw] shrink-0 snap-center overflow-hidden rounded-3xl border bg-surface-alt transition-transform duration-300 hover:-translate-y-1 md:w-auto" style={{ borderColor: m.c + '55' }}>
                <div className="relative aspect-[16/8] overflow-hidden border-b border-border bg-[#0b0b0d]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/sistema/${m.img}.webp`} alt={`Pantalla real: ${m.t}`} loading="lazy" decoding="async" className="h-full w-full object-cover object-left-top transition-transform duration-700 group-hover:scale-[1.04]" />
                </div>
                <div className="p-5"><h3 className="text-lg font-semibold text-text">{m.t}</h3><p className="mt-1.5 text-sm leading-relaxed text-text-muted">{m.x}</p></div>
              </div>
            ))}
          </div>
          <div data-rev className="mt-8 grid gap-3 sm:grid-cols-3">
            {[['Con tus APIs', 'Conectas tu OpenAI, Google, Anthropic o ElevenLabs y pagas solo lo que uses, directo al proveedor. Nada pasa por nuestras cuentas.'], ['Leyenda: en la nube', 'Publicidad en Meta, diseño vectorial, landings y ADN de marca funcionan en la nube con tus APIs y tu propia cuenta de Meta.'], ['Empresas: en tu PC', 'Fábrica de reels y carruseles, agente de redes, clipping, yapping, Academy y cursos corren en local: costo casi cero.']].map(([t, x], i) => (
              <div key={t} className="rounded-2xl border border-border bg-surface-alt p-4"><p className="text-xs font-semibold uppercase tracking-wider" style={{ color: ['#34d399', '#ff8a45', '#ff6a1a'][i] }}>{t}</p><p className="mt-1.5 text-sm text-text-muted">{x}</p></div>
            ))}
          </div>
        </div>
      </section>

      {/* Reels reales fabricados por el sistema (se oculta sola si aún no hay) */}
      <section id="reels" className="relative mx-auto max-w-6xl px-5 pb-6"><div data-rev><GaleriaReels /></div></section>

      {/* Solo aquí */}
      <section id="solo" className="relative mx-auto max-w-6xl scroll-mt-20 px-5 py-20">
        <Titulo ojo="Solo aquí" sub="Lo que un CRM genérico no tiene, porque no nació dentro de una inmobiliaria.">Datos oficiales y radar de tu mercado, <Acento>dentro de tu CRM</Acento></Titulo>
        <div className="-mx-5 mt-12 flex snap-x gap-4 overflow-x-auto px-5 pb-3 [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-2 md:overflow-visible md:px-0">
          {SOLO.filter((x) => sirve(x.t)).map((m) => (
            <div key={m.t} data-rev className="w-[82vw] shrink-0 snap-center overflow-hidden rounded-3xl border border-border bg-surface md:w-auto">
              <div className="relative aspect-[16/9] overflow-hidden border-b border-border bg-[#0b0b0d]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/sistema/${m.img}.webp`} alt={`Pantalla real: ${m.t}`} loading="lazy" decoding="async" className="h-full w-full object-cover object-left-top" />
              </div>
              <div className="p-5"><h3 className="font-display text-xl text-text">{m.t}</h3><p className="mt-1.5 text-sm leading-relaxed text-text-muted">{m.x}</p></div>
            </div>
          ))}
        </div>
      </section>

      {/* Dos marcas detrás */}
      <section id="hecho" className="relative overflow-hidden border-y border-border bg-surface py-20">
        <Puntos color="#34d399" densidad={0.4} />
        <div className="relative mx-auto max-w-6xl px-5">
          <Titulo ojo="Hecho por inmobiliarios, para inmobiliarios" sub={`No es un CRM genérico con una capa de IA. Lo diseñó ${EMPRESA.razonSocial}, una inmobiliaria que lo usa todos los días para vender; y lo desarrolló aiuda., especialista en inteligencia artificial para empresas.`}>Dos marcas, <Acento>un solo sistema</Acento></Titulo>
          <div className="mt-10"><PruebaSocial /></div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ['Tu embudo, no uno inventado', 'Nuevo, calificado, visita, cotización, negociación y cierre: las etapas de una venta inmobiliaria real.'],
              ['Tus negocios, no solo contactos', 'Propiedades, avalúos, obras y Airbnb conviven con tus leads.'],
              ['Datos de Quito', 'Predio, suelo y factibilidad con datos oficiales del Municipio de Quito.'],
              ['IA que conoce el oficio', 'Califica, da seguimiento y te dice a quién llamar primero con la lógica de quien vende todos los días.'],
            ].filter(([t]) => sirve(t)).map(([t, x]) => <div key={t} data-rev className="rounded-3xl border border-border bg-surface-alt p-5"><b className="font-display text-lg text-text">{t}</b><p className="mt-1.5 text-sm leading-relaxed text-text-muted">{x}</p></div>)}
          </div>
        </div>
      </section>

      {/* Planes */}
      <section id="planes" className="relative scroll-mt-20 overflow-hidden py-20">
        <div className="relative mx-auto max-w-6xl px-5">
          <Titulo ojo="Planes" sub="Empieza gratis y sube cuando lo necesites. Si solo te falta una herramienta, actívala suelta por mes según su valor.">Elige hasta dónde <Acento>quieres llegar</Acento></Titulo>
          <div className="mt-12"><PlanesLanding /></div>
          <div id="incluye" className="mt-20 scroll-mt-24"><Titulo ojo="El detalle, plan por plan" sub="Cada herramienta con lo que hace y para qué te sirve. Elige un plan y míralo todo.">Todo lo que <Acento>incluye</Acento> cada plan</Titulo></div>
          <div className="mt-10"><Plegable titulo="el detalle de cada herramienta"><TodoIncluido usa={usa} /></Plegable></div>
          <div className="mt-16"><Titulo ojo="Suscripción o sistema propio" sub="Si prefieres tu propia instalación, con tu marca y todo corriendo en tu PC, esto es lo que cambia.">Lo que suma <Acento>tener el sistema propio</Acento></Titulo><div className="mt-8"><Plegable titulo="la comparación completa"><Comparativa precios={precios} /></Plegable></div>
            <div data-rev className="mt-6 text-center"><button onClick={abrirFormularioEmpresas} className="btn btn-primario !rounded-full !px-8">Hablar con el equipo sobre Empresas</button></div></div>
        </div>
      </section>

      {/* Preguntas */}
      <section id="preguntas" className="mx-auto max-w-3xl scroll-mt-20 px-5 py-16">
        <Titulo ojo="Preguntas frecuentes">Lo que casi todos preguntan</Titulo>
        <div data-rev className="mt-10 divide-y divide-border rounded-3xl border border-border bg-surface">
          {PREGUNTAS.map((q) => ({ ...q, r: q.r.replace(/con tarjeta o transferencia[^.]*\./, usa ? 'los pagos son solo con PayPal.' : '$&').replace('de $3 a $35', precios.extras).replace(' o la consulta de predios', usa ? ' o los avalúos' : ' o la consulta de predios') })).map((q) => (
            <details key={q.p} className="group p-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium text-text marker:hidden">{q.p}<span className="text-accent transition-transform group-open:rotate-45">+</span></summary>
              <p className="mt-3 text-sm leading-relaxed text-text-muted">{q.r}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Cierre */}
      <section className="relative overflow-hidden border-t border-border pb-32 pt-20 sm:pb-24">
        <Puntos color="#ff8a45" densidad={0.9} />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-96 bg-[radial-gradient(60%_80%_at_50%_100%,rgba(255,106,26,0.3),transparent_70%)]" />
        <div className="relative mx-auto max-w-4xl px-5 text-center">
          <Enjambre palabras={PALABRAS_CIERRE} className="mx-auto h-[130px] w-full max-w-xl sm:h-[190px]" />
          <h2 data-rev className="mt-4 font-display text-3xl text-text sm:text-5xl">Tu primer gerente de IA te espera <Acento>en dos minutos</Acento></h2>
          <div data-rev className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link href="/registro?plan=FREE" className="btn btn-primario !min-h-12 !rounded-full !px-8 !text-base">Crear mi demo gratis <ArrowRight size={16} /></Link>
            <Link href="/demo" className="btn btn-borde !min-h-12 !rounded-full !px-8 !text-base">Explorar el demo en vivo</Link>
            <a href={wa} className="btn btn-borde !min-h-12 !rounded-full !px-8 !text-base">Hablar por WhatsApp</a>
          </div>
        </div>
      </section>

      <footer className="border-t border-border px-5 py-10 text-center text-xs text-text-muted">
        <div className="flex justify-center"><MarcaInmo /></div>
        <p className="mt-4">Diseñado por {EMPRESA.razonSocial} · Desarrollado por aiuda. · {EMPRESA.ciudad}</p><p className="mt-1">Hecho por inmobiliarios, para inmobiliarios.</p>
        <p className="mt-2"><Link href="/terminos" className="underline">Términos</Link> · <Link href="/privacidad" className="underline">Privacidad</Link></p>
      </footer>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface/95 p-3 backdrop-blur sm:hidden"><Link href="/registro?plan=FREE" className="btn btn-primario w-full !rounded-full">Crear mi demo gratis</Link></div>
    </div>
  )
}
