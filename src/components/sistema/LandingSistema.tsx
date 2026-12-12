'use client'

// LANDING PÚBLICA «aiuda. INMO»: recorrido por scroll de punta a punta. Referencias: Murmur (enjambre de partículas, menú, efectos de scroll y mouse),
// Relay (tarjetas y datos del producto), los bentos de 21st.dev (colores vivos) y la estructura de venta de DaVinci (promesa → producto → prueba → planes → preguntas → cierre).
// Escenas fijas con scroll (Recorrido y Galería de gerentes), puntos flotantes en cada sección y gráficos en movimiento. GSAP + Lenis a demanda;
// con «reducir movimiento» todo queda quieto y legible. Lo que se muestra del sistema son DATOS DE EJEMPLO rotulados; nada de cifras ni testimonios inventados.
import { useEffect, useRef, useState } from 'react'
import { NumeroPuntos } from '@/components/NumeroPuntos'
import Link from 'next/link'
import { ArrowRight, Check, Database, FileSearch, KeyRound, MapPinned, MessageCircle, ShieldCheck, Sparkles, TrendingUp } from 'lucide-react'
import Enjambre from './Enjambre'
import DemoEmbudo from './DemoEmbudo'
import Puntos from './Puntos'
import Recorrido from './Recorrido'
import GaleriaGerentes from './GaleriaGerentes'
import SoloAqui from './SoloAqui'
import PruebaSocial from './PruebaSocial'
import Comparativa from './Comparativa'
import { ChatSuperAgente } from './SuperAgente'
import PlanesLanding from '@/components/suscripcion/PlanesLanding'
import TemaToggle from '@/components/TemaToggle'
import MarcaInmo from '@/components/MarcaInmo'
import { EMPRESA } from '@/lib/empresa'

const SECCIONES = [['porque', 'Por qué'], ['recorrido', 'Cómo trabaja'], ['gerentes', 'Gerentes IA'], ['solo', 'Solo aquí'], ['planes', 'Planes'], ['preguntas', 'Preguntas']] as const
const PALABRAS = ['vende.', 'ordena.', 'cierra.']
const PALABRAS_CIERRE = ['empieza.']
const CINTA = ['Super Agente', 'Gerentes de IA', 'Municipio', 'Fábrica de contenido', 'Radar de referentes', 'Medidor de viralidad', 'Embudo de ventas', 'Index de mercado', 'Avalúos y ACM', 'Obras', 'WhatsApp 24/7']
const CIFRAS = [['9', 'puestos de IA que trabajan para ti', '#ff6a1a'], ['6', 'módulos: de las ventas a la obra', '#ff8a45'], ['5', 'proveedores de IA con tus propias llaves', '#34d399'], ['0%', 'de recargo sobre el costo de tu IA', '#fbbf24']] as const

const PREGUNTAS = [
  { p: '¿Quién hizo este sistema?', r: 'Lo desarrolló 321 Soluciones Inmobiliarias S.A.S., una inmobiliaria. Nació para vender propiedades, no para vender software: por eso habla de leads, visitas, cotizaciones, avalúos, obras y Airbnb, y no de «oportunidades» genéricas. Lo usamos todos los días.' },
  { p: '¿En qué se diferencia de un CRM normal?', r: 'Un CRM guarda tus datos y te deja trabajar. Aquí además hay gerentes de IA que consultan esos datos, te dicen a quién atender primero y ejecutan acciones (mover un lead, anotar, programar un seguimiento) dejando todo registrado. Y trae lo que ningún otro sistema inmobiliario junta: información del municipio y una fábrica de contenido con radar de referentes y medidor de viralidad.' },
  { p: '¿Cómo sé que la IA no inventa cifras?', r: 'Los gerentes están obligados a consultar tus datos antes de responder con números. Si un dato no existe, lo dicen en vez de rellenarlo. Cada acción que hacen queda anotada en la ficha del cliente para que la revises.' },
  { p: '¿Cuánto cuesta la IA?', r: 'La IA trabaja con tus propias llaves de OpenAI, Anthropic o Google. Pagas el uso directo a ellos (suelen ser centavos por consulta), sin recargo nuestro y con el control de tu gasto en tu propia cuenta. Tu suscripción es solo por el sistema.' },
  { p: '¿Puedo probarlo sin pagar?', r: 'Sí. El demo gratis no pide tarjeta ni vence: 1 usuario y hasta 25 leads para que veas el embudo y la agenda. Cuando quieras más módulos, mejoras tu plan desde «Mi suscripción» y sigues con todos tus datos.' },
  { p: '¿Cómo funcionan los seguimientos automáticos por WhatsApp?', r: 'Con tu propio número de WhatsApp Business conectado a tu cuenta (plan Leyenda). Mientras el cliente te escribe, el agente responde y hace seguimiento dentro de la ventana de 24 horas de WhatsApp, sin costo de plantilla. Fuera de esa ventana WhatsApp exige plantillas aprobadas por Meta; las creas y apruebas desde tu sistema y Meta te las cobra directo a ti. Los seguimientos respetan horarios y se detienen cuando el cliente lo pide.' },
  { p: '¿Mis datos se mezclan con los de otras inmobiliarias?', r: 'No. Cada empresa tiene su propio espacio y nadie más puede verlo. Puedes exportar tus datos cuando quieras y pedir la baja en cualquier momento.' },
  { p: '¿Cómo pago y puedo cancelar?', r: 'Con PayPal el cobro es automático cada mes o cada año; con tarjeta o transferencia, el sistema te muestra el enlace de pago antes de cada vencimiento. Pides la baja desde tu cuenta y sigues usando el sistema hasta el final de lo que ya pagaste.' },
  { p: '¿Qué incluye el plan Leyenda y cuándo abre?', r: 'Es el plan completo: el Super Agente, marketing, municipio y el agente de WhatsApp, con 1 semana de ajustes y personalización incluida, y todo configurable desde tu propio sistema. Está en preparación; entra a la lista de espera y te avisamos primero.' },
  { p: '¿Y si quiero un sistema solo mío, con mi marca?', r: 'Para eso está el plan Empresas: una instalación propia con tu marca, tu base de datos aparte, tu WhatsApp, llamadas con IA e integraciones a la medida. Desde $2.500 de instalación y desde $150 al mes. Escríbenos y lo cotizamos.' },
]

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

/** Tarjeta del bento con color vivo propio, brillo que sigue al mouse y un gráfico en movimiento. */
function Loseta({ className = '', color, plan, icono: Icono, titulo, children }: { className?: string; color: string; plan?: string; icono: typeof Database; titulo: string; children: React.ReactNode }) {
  return (
    <div data-rev className={`group relative overflow-hidden rounded-3xl border p-6 transition-transform duration-300 hover:-translate-y-1 ${className}`} style={{ borderColor: color + '44', background: `linear-gradient(155deg, ${color}22, transparent 60%)` }}
      onMouseMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`); e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`) }}>
      <div className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100" style={{ background: `radial-gradient(320px circle at var(--mx,50%) var(--my,50%), ${color}33, transparent 70%)` }} />
      <div className="relative">
        <div className="flex items-center justify-between"><span className="flex h-10 w-10 items-center justify-center rounded-xl" style={{ background: color + '2e', color }}><Icono size={20} /></span>{plan && <span className="rounded-full border px-2.5 py-0.5 text-[11px] font-medium" style={{ borderColor: color + '66', color }}>Plan {plan}</span>}</div>
        <h3 className="mt-4 text-lg font-semibold text-text">{titulo}</h3>
        <div className="mt-2 text-sm leading-relaxed text-text-muted">{children}</div>
      </div>
    </div>
  )
}

export default function LandingSistema() {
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
  const palabrasH1 = 'Tu inmobiliaria con un Super Agente y un gerente de IA en cada área.'.split(' ')

  return (
    <div ref={raiz} className="relative min-h-screen bg-surface-alt text-text">
      <div className="fixed inset-x-0 top-0 z-50 h-0.5 bg-transparent"><div ref={barra} className="h-full origin-left scale-x-0 bg-gradient-to-r from-orange-500 via-orange-400 to-emerald-400" /></div>

      {/* Menú: píldora flotante */}
      <header className="fixed inset-x-0 top-3 z-40 px-3">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
          <a href="#inicio" onClick={ir('inicio')} className="rounded-2xl border border-border bg-surface/80 px-4 py-2 backdrop-blur"><MarcaInmo subtitulo={false} /></a>
          <nav className="hidden items-center gap-1 whitespace-nowrap rounded-full border border-border bg-surface/80 p-1 text-sm backdrop-blur lg:flex">
            {SECCIONES.map(([id, t]) => <a key={id} href={`#${id}`} onClick={ir(id)} className={`rounded-full px-4 py-1.5 transition-colors ${activa === id ? 'bg-accent text-white' : 'text-text-muted hover:text-text'}`}>{t}</a>)}
          </nav>
          <div className="flex items-center gap-2"><TemaToggle /><Link href="/demo" className="hidden px-2 text-sm text-text-muted hover:text-text md:inline">Ver demo</Link><Link href="/login?m=inmo" className="hidden px-2 text-sm text-text-muted hover:text-text sm:inline">Entrar</Link><Link href="/registro?plan=FREE" className="btn btn-primario !min-h-9 !rounded-full !px-4 whitespace-nowrap">Probar gratis</Link></div>
        </div>
      </header>

      {/* Portada */}
      <section id="inicio" className="relative overflow-hidden pt-24">
        <Puntos color="#ff8a45" densidad={0.9} />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[560px] bg-[radial-gradient(60%_60%_at_50%_0%,rgba(255,106,26,0.28),transparent_70%)]" />
        <div className="pointer-events-none absolute -left-24 top-40 h-72 w-72 rounded-full bg-orange-400/20 blur-3xl [animation:flota_9s_ease-in-out_infinite]" />
        <div className="pointer-events-none absolute -right-20 top-72 h-80 w-80 rounded-full bg-orange-400/15 blur-3xl [animation:flota_11s_ease-in-out_infinite]" />
        <div className="relative mx-auto max-w-6xl px-5">
          <Enjambre palabras={PALABRAS} className="h-[220px] w-full sm:h-[300px]" />
          <div className="mt-6 grid gap-8 border-t border-border pt-10 lg:grid-cols-2 lg:gap-16">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-text-muted"><i className="h-1.5 w-1.5 rounded-full bg-accent" />Hecho por inmobiliarios, para inmobiliarios</p>
              <h1 data-h1 className="mt-5 font-display text-4xl leading-[1.05] text-text sm:text-6xl" aria-label="Tu inmobiliaria con un Super Agente y un gerente de IA en cada área.">
                {palabrasH1.map((w, i) => <span key={i} className="inline-block overflow-hidden align-bottom"><span className={`inline-block pr-[0.25em] ${w === 'Super' || w === 'Agente' ? 'italic text-accent' : ''}`}>{w}</span></span>)}
              </h1>
            </div>
            <div data-rev className="lg:pt-8">
              <p className="text-lg leading-relaxed text-text-muted">No es un chatbot pegado a un CRM. Tus gerentes consultan tus datos reales, mueven tu embudo, programan seguimientos y te dicen qué hacer primero hoy. <b className="text-text">Tú decides; ellos ejecutan.</b></p>
              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                <Link href="/registro?plan=FREE" className="btn btn-primario !min-h-12 !rounded-full !px-7 !text-base">Crear mi demo gratis <ArrowRight size={16} /></Link>
                <Link href="/demo" className="btn btn-borde !min-h-12 !rounded-full !px-7 !text-base">Explorar el demo en vivo</Link>
              </div>
              <p className="mt-3 text-sm text-text-muted"><b className="text-base text-text">CRM con IA desde $19,90 al mes.</b> Demo gratis, sin tarjeta. Lo pruebas hoy.</p>
              <ul className="mt-6 flex flex-wrap gap-2 text-xs">
                {['Demo gratis, sin vencimiento', 'La IA corre con tus propias llaves', 'Tus datos son tuyos y exportables'].map((c) => <li key={c} className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1.5 text-text"><i className="h-1.5 w-1.5 rounded-full bg-accent" />{c}</li>)}
              </ul>
            </div>
          </div>
        </div>
        <div id="vista" className="relative mx-auto mt-16 max-w-5xl px-4 [perspective:1400px] sm:px-5">
          <div id="vista-marco" className="[transform-style:preserve-3d]"><DemoEmbudo /></div>
          <p className="mt-4 text-center text-xs text-text-muted">Así trabaja tu Gerente de Ventas IA: le hablas normal y lo hace. Datos de ejemplo.</p>
        </div>
      </section>

      {/* Cinta */}
      <div className="mt-20 overflow-hidden border-y border-border bg-surface py-4" aria-hidden>
        <div data-cinta><div className="cinta-anim flex w-max gap-10 whitespace-nowrap font-display text-2xl text-text-muted [animation:cinta_40s_linear_infinite]">
          {[...CINTA, ...CINTA, ...CINTA, ...CINTA].map((t, i) => <span key={i} className="flex items-center gap-10">{t}<i className="h-1.5 w-1.5 rounded-full bg-accent" /></span>)}
        </div></div>
      </div>

      {/* Cifras del producto (hechos, no promesas) */}
      <section className="mx-auto max-w-6xl px-5 py-16">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {CIFRAS.map(([n, t, c], i) => (
            <div key={t} data-rev className="rounded-3xl border p-6 text-center" style={{ borderColor: c + '55', background: `linear-gradient(160deg, ${c}22, transparent 65%)` }}>
              <NumeroPuntos texto={n} color={c} punto={6} retraso={i * 120} />
              <p className="mt-2 text-sm text-text-muted">{t}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Hecho por inmobiliarios */}
      <section id="inmobiliarios" className="relative mx-auto max-w-6xl scroll-mt-20 px-5 pb-8 pt-4">
        <Titulo ojo="Hecho por inmobiliarios, para inmobiliarios" sub={`No lo diseñó un equipo de software que nunca vendió una propiedad. Lo desarrolló ${EMPRESA.razonSocial}, una inmobiliaria, porque necesitaba un sistema que hablara su idioma. Hoy lo usamos todos los días para vender, y es el mismo que ahora puedes usar tú.`}>No es un CRM genérico. <Acento>Es inmobiliario de origen.</Acento></Titulo>
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ['Tu embudo, no uno inventado', 'Nuevo, calificado, visita, cotización, negociación y cierre: las etapas de una venta inmobiliaria real, con el seguimiento que cada una pide.'],
            ['Tus negocios, no solo tus contactos', 'Propiedades, avalúos, obras y administración de Airbnb conviven con tus leads. Un cliente puede querer comprar, construir y rentar.'],
            ['Datos de Quito, dentro del CRM', 'Predio, valor del suelo y factibilidad con datos oficiales del Municipio de Quito, donde ya llevas tus clientes (plan Leyenda).'],
            ['Una IA que conoce el oficio', 'Tus gerentes de IA califican, dan seguimiento y te dicen a quién llamar primero con la lógica de quien vende propiedades todos los días.'],
          ].map(([t, x]) => (
            <div key={t} data-rev className="rounded-3xl border border-border bg-surface p-6"><b className="font-display text-lg text-text">{t}</b><p className="mt-2 text-sm leading-relaxed text-text-muted">{x}</p></div>
          ))}
        </div>
      </section>

      {/* Por qué */}
      <section id="porque" className="relative mx-auto max-w-6xl scroll-mt-20 px-5 pb-24 pt-8">
        <Titulo ojo="El problema de siempre" sub="Tus clientes están repartidos entre chats, hojas de Excel y la memoria de cada asesor. Un CRM común solo te da un lugar donde anotar todo eso. Alguien todavía tiene que mirar, decidir y hacer.">Un CRM guarda datos. <Acento>Este los trabaja.</Acento></Titulo>
        <div className="mt-14 grid gap-4 md:grid-cols-3">
          {[
            ['Antes', 'Revisas a mano quién se enfrió, quién no tiene seguimiento y qué cita viene. Si no miras, se pierde.', 'text-text-muted', '#ff5a3c'],
            ['Con tus gerentes IA', 'Cada mañana ya sabes a quién llamar primero y por qué. Los seguimientos vencidos y las citas sin preparar te los muestran antes de que duelan.', 'text-accent', '#ff6a1a'],
            ['Y mientras tanto', 'Ejecutan lo repetitivo: mueven etapas con señales claras, anotan, programan mensajes. Todo queda en el historial del cliente.', 'text-text', '#34d399'],
          ].map(([t, x, c, col]) => (
            <div key={t} data-rev className="rounded-3xl border p-7" style={{ borderColor: col + '44', background: `linear-gradient(160deg, ${col}1c, transparent 60%)` }}><p className={`text-xs font-semibold uppercase tracking-wider ${c}`}>{t}</p><p className="mt-3 leading-relaxed text-text">{x}</p></div>
          ))}
        </div>
      </section>

      {/* El recorrido: escena fija con scroll */}
      <section id="recorrido" className="scroll-mt-0 border-y border-border"><Recorrido /></section>

      {/* Gerentes IA */}
      <section id="gerentes" className="relative scroll-mt-20 overflow-hidden bg-surface py-24">
        <Puntos color="#ffab72" densidad={0.6} />
        <div data-paralaje className="pointer-events-none absolute -right-40 top-10 h-[480px] w-[480px] rounded-full bg-orange-500/15 blur-3xl" />
        <div className="relative mx-auto max-w-6xl px-5">
          <Titulo ojo="Lo que nadie te da en un CRM" sub="Un Super Agente que conoce toda tu empresa y gerentes por área que consultan tus datos reales, ejecutan acciones dentro de límites claros y te escalan lo que se sale de rango. Es como sumar un equipo de gerentes que no duerme.">Un <Acento>equipo de gerentes de IA</Acento> trabajando para ti</Titulo>
          <div className="mt-14 grid items-center gap-10 lg:grid-cols-2">
            <div data-rev><ChatSuperAgente /></div>
            <div data-rev className="space-y-6">
              {[
                ['Consultan, no adivinan', 'Antes de dar una cifra, el gerente consulta tus leads, tus citas, tus obras, tus propiedades. Si el dato no existe, te lo dice.'],
                ['Actúan, no solo responden', 'Mueven un lead de etapa, anotan en su historial, programan un seguimiento. Cada acción queda registrada para que la revises.'],
                ['Cada área, su gerente', 'Ventas, seguimiento, inventario, obras, Airbnb, marketing y publicidad, más un analista de negocio. Y el Super Agente por encima de todos.'],
                ['Te dicen qué hacer primero', 'Preguntas «¿qué es lo más urgente hoy?» y obtienes una lista priorizada por dinero en juego y riesgo.'],
              ].map(([t, x]) => <div key={t} className="flex gap-4"><span className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent/15 text-accent"><Check size={15} /></span><div><h3 className="font-semibold text-text">{t}</h3><p className="mt-1 text-sm leading-relaxed text-text-muted">{x}</p></div></div>)}
            </div>
          </div>
        </div>
      </section>
      <GaleriaGerentes />

      {/* Solo aquí */}
      <section id="solo" className="relative mx-auto max-w-6xl scroll-mt-20 px-5 py-24">
        <Titulo ojo="Solo aquí" sub="Dos cosas que no encuentras en ningún otro sistema inmobiliario: la información del municipio y toda una fábrica de contenido, dentro del mismo lugar donde llevas tus clientes.">Lo que <Acento>solo trae aiuda INMO</Acento></Titulo>
        <div className="mt-14"><SoloAqui /></div>
      </section>

      {/* Ventajas */}
      <section id="ventaja" className="relative overflow-hidden border-y border-border bg-surface py-24">
        <Puntos color="#ff8a45" densidad={0.5} lineas={false} />
        <div className="relative mx-auto max-w-6xl px-5">
          <Titulo ojo="Ventajas injustas" sub="Esto nació dentro de una inmobiliaria real que lo usa todos los días para vender. No es una plantilla: es el sistema con el que trabajamos.">Lo que tu competencia <Acento>no tiene a la mano</Acento></Titulo>
          <div className="mt-14 grid gap-4 md:grid-cols-12">
            <Loseta color="#ff6a1a" className="md:col-span-7" icono={Sparkles} titulo="Gerentes con reglas, no un chat suelto" plan="Básico">
              <p>El gerente consulta tus datos, ejecuta la acción permitida y lo anota. Lo que se sale de rango no lo hace solo: te lo escala.</p>
              <ol className="mt-4 grid gap-2 sm:grid-cols-4">{['Consulta tus datos', 'Decide con reglas', 'Ejecuta y anota', 'Te escala lo dudoso'].map((s, i) => <li key={s} className="rounded-xl border border-border bg-surface-alt px-3 py-2.5 text-xs text-text"><b className="mr-1 text-accent">{i + 1}</b>{s}</li>)}</ol>
            </Loseta>
            <Loseta color="#ff8a45" className="md:col-span-5" icono={TrendingUp} titulo="Inteligencia de mercado propia" plan="Pro">
              <p>Estudio de mercado, comparables, simulador de inversión y el Index de mercado en el mismo sistema donde llevas tus clientes.</p>
              <svg viewBox="0 0 240 64" className="mt-4 h-16 w-full" aria-hidden><defs><linearGradient id="g" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#ff8a45" stopOpacity=".4" /><stop offset="1" stopColor="#ff8a45" stopOpacity="0" /></linearGradient></defs><path d="M0 48 L30 42 L60 46 L90 30 L120 34 L150 20 L180 24 L210 10 L240 14 L240 64 L0 64Z" fill="url(#g)" /><path d="M0 48 L30 42 L60 46 L90 30 L120 34 L150 20 L180 24 L210 10 L240 14" fill="none" stroke="#ff8a45" strokeWidth="2" strokeDasharray="400" style={{ animation: 'trazo 4s ease-in-out infinite' }} /></svg>
              <p className="text-[11px]">Ilustración, no es un dato real.</p>
            </Loseta>
            <Loseta color="#fbbf24" className="md:col-span-4" icono={FileSearch} titulo="Avalúos y ACM con sustento" plan="Pro"><p>Avalúos con comparables y lectura de fotos, y estudio de mercado listo para mostrarle al cliente.</p></Loseta>
            <Loseta color="#34d399" className="md:col-span-4" icono={MapPinned} titulo="Obras y operación al día" plan="Pro"><p>Avance, pagos y desviaciones de cada obra, con su gerente de obras que te avisa lo que se atrasa.</p></Loseta>
            <Loseta color="#ff5a3c" className="md:col-span-4" icono={MessageCircle} titulo="Un agente de WhatsApp que no se rinde" plan="Leyenda"><p>Atiende, califica y agenda 24/7 con tu propio número, y hace seguimiento hasta que el cliente decide. Lo que no resuelve, lo pasa a una persona.</p></Loseta>
            <Loseta color="#ea580c" className="md:col-span-12" icono={KeyRound} titulo="Tus llaves, tu costo, tu control" plan="Todos">
              <p>La IA corre con tus propias llaves de OpenAI, Anthropic o Google. Pagas el uso directo a ellos, sin recargo. Tus llaves se guardan cifradas y las quitas cuando quieras.</p>
              <ul className="mt-3 flex flex-wrap gap-2 text-xs">{['OpenAI', 'Anthropic', 'Google', 'ElevenLabs', 'Groq'].map((p) => <li key={p} className="rounded-full border border-border bg-surface-alt px-2.5 py-1 text-text">{p}</li>)}</ul>
            </Loseta>
          </div>
          <div data-rev className="mt-8 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-sm text-text-muted">
            {[[ShieldCheck, 'Cada empresa en su propio espacio'], [Database, 'Exportas tus datos cuando quieras'], [Check, 'Cancelas cuando quieras']].map(([I, t]) => { const Icono = I as typeof Check; return <span key={t as string} className="inline-flex items-center gap-2"><Icono size={16} className="text-accent" />{t as string}</span> })}
          </div>
        </div>
      </section>

      {/* Marcas y testimonios */}
      <section className="mx-auto max-w-6xl px-5 py-20"><PruebaSocial /></section>

      {/* Planes */}
      <section id="planes" className="relative scroll-mt-20 overflow-hidden border-y border-border bg-surface py-24">
        <Puntos color="#34d399" densidad={0.5} />
        <div className="relative mx-auto max-w-6xl px-5">
          <Titulo ojo="Planes" sub="Empieza gratis y sube cuando lo necesites. Cada plan abre más módulos y más gerentes. Sin contratos largos ni instalación.">Elige hasta dónde <Acento>quieres llegar</Acento></Titulo>
          <div className="mt-14"><PlanesLanding /></div>
          <div className="mt-20"><Titulo ojo="Suscripción o sistema propio" sub="Si prefieres tu propia instalación, con tu marca y a la medida de tu proceso, esto es lo que cambia.">Lo que suma <Acento>tener tu propio sistema</Acento></Titulo><div className="mt-10"><Comparativa /></div></div>
        </div>
      </section>

      {/* Preguntas */}
      <section id="preguntas" className="mx-auto max-w-3xl scroll-mt-20 px-5 py-24">
        <Titulo ojo="Preguntas frecuentes">Lo que casi todos preguntan</Titulo>
        <div data-rev className="mt-10 divide-y divide-border rounded-3xl border border-border bg-surface">
          {PREGUNTAS.map((q) => (
            <details key={q.p} className="group p-6">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium text-text marker:hidden">{q.p}<span className="text-accent transition-transform group-open:rotate-45">+</span></summary>
              <p className="mt-3 text-sm leading-relaxed text-text-muted">{q.r}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Cierre */}
      <section className="relative overflow-hidden border-t border-border pb-32 pt-24 sm:pb-24">
        <Puntos color="#ff8a45" densidad={0.9} />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-96 bg-[radial-gradient(60%_80%_at_50%_100%,rgba(255,106,26,0.3),transparent_70%)]" />
        <div className="relative mx-auto max-w-4xl px-5 text-center">
          <Enjambre palabras={PALABRAS_CIERRE} className="mx-auto h-[150px] w-full max-w-xl sm:h-[200px]" />
          <h2 data-rev className="mt-6 font-display text-3xl text-text sm:text-5xl">Tu primer gerente de IA te espera <Acento>en dos minutos</Acento></h2>
          <div data-rev className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link href="/registro?plan=FREE" className="btn btn-primario !min-h-12 !rounded-full !px-8 !text-base">Crear mi demo gratis <ArrowRight size={16} /></Link>
            <Link href="/demo" className="btn btn-borde !min-h-12 !rounded-full !px-8 !text-base">Explorar el demo en vivo</Link>
            <a href={wa} className="btn btn-borde !min-h-12 !rounded-full !px-8 !text-base">Hablar por WhatsApp</a>
          </div>
        </div>
      </section>

      <footer className="border-t border-border px-5 py-10 text-center text-xs text-text-muted">
        <div className="flex justify-center"><MarcaInmo /></div>
        <p className="mt-4">Desarrollado por {EMPRESA.razonSocial} · {EMPRESA.ciudad}</p><p className="mt-1">Hecho por inmobiliarios, para inmobiliarios.</p>
        <p className="mt-2"><Link href="/terminos" className="underline">Términos</Link> · <Link href="/privacidad" className="underline">Privacidad</Link></p>
      </footer>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface/95 p-3 backdrop-blur sm:hidden"><Link href="/registro?plan=FREE" className="btn btn-primario w-full !rounded-full">Crear mi demo gratis</Link></div>
    </div>
  )
}
