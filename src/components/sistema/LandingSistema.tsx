'use client'

// LANDING PÚBLICA DEL SISTEMA: recorrido por scroll. Mezcla: Murmur (enjambre de partículas, menú, efectos de scroll y mouse),
// Relay (tarjetas y datos del producto) y la estructura de venta de DaVinci (promesa → producto → prueba → planes → preguntas → cierre).
// GSAP + Lenis cargados a demanda; nada se anima si el equipo pide «reducir movimiento». Tema claro/oscuro por variables (tema.css).
// Todo lo que se muestra del sistema son DATOS DE EJEMPLO rotulados; ni cifras, ni clientes, ni reseñas inventadas.
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, Check, Database, FileSearch, KeyRound, Landmark, MapPinned, MessageCircle, ShieldCheck, Sparkles, TrendingUp } from 'lucide-react'
import Enjambre from './Enjambre'
import DemoEmbudo from './DemoEmbudo'
import { ChatSuperAgente, RejillaPuestos } from './SuperAgente'
import PlanesLanding from '@/components/suscripcion/PlanesLanding'
import TemaToggle from '@/components/TemaToggle'
import { EMPRESA } from '@/lib/empresa'

const SECCIONES = [['porque', 'Por qué'], ['sistema', 'El sistema'], ['gerentes', 'Gerentes IA'], ['ventaja', 'Ventajas'], ['planes', 'Planes'], ['preguntas', 'Preguntas']] as const
const PALABRAS = ['vende.', 'ordena.', 'cierra.']
const PALABRAS_CIERRE = ['empieza.']
const CINTA = ['Super Agente', 'Gerentes de IA', 'Embudo de ventas', 'Calificación con IA', 'Index de mercado', 'Avalúos y ACM', 'Municipio', 'Obras', 'WhatsApp 24/7']

const PREGUNTAS = [
  { p: '¿En qué se diferencia de un CRM normal?', r: 'Un CRM guarda tus datos y te deja trabajar. Aquí además hay gerentes de IA que consultan esos datos, te dicen a quién atender primero y ejecutan acciones (mover un lead, anotar, programar un seguimiento) dejando todo registrado. Tú decides; ellos hacen el trabajo repetitivo.' },
  { p: '¿Cómo sé que la IA no inventa cifras?', r: 'Los gerentes están obligados a consultar tus datos antes de responder con números. Si un dato no existe, lo dicen en vez de rellenarlo. Cada acción que hacen queda anotada en la ficha del cliente para que la revises.' },
  { p: '¿Cuánto cuesta la IA?', r: 'La IA trabaja con tus propias llaves de OpenAI, Anthropic o Google. Pagas el uso directo a ellos (suelen ser centavos por consulta), sin recargo nuestro y con el control de tu gasto en tu propia cuenta. Tu suscripción es solo por el sistema.' },
  { p: '¿Puedo probarlo sin pagar?', r: 'Sí. El demo gratis no pide tarjeta ni vence: 1 usuario y hasta 25 leads para que veas el embudo y la agenda. Cuando quieras más módulos, mejoras tu plan desde «Mi suscripción» y sigues con todos tus datos.' },
  { p: '¿Mis datos se mezclan con los de otras inmobiliarias?', r: 'No. Cada empresa tiene su propio espacio y nadie más puede verlo. Puedes exportar tus datos cuando quieras y pedir la baja en cualquier momento.' },
  { p: '¿Cómo pago y puedo cancelar?', r: 'Con PayPal el cobro es automático cada mes o cada año; con tarjeta o transferencia, el sistema te muestra el enlace de pago antes de cada vencimiento. Pides la baja desde tu cuenta y sigues usando el sistema hasta el final de lo que ya pagaste.' },
  { p: '¿Qué es el plan Leyenda y cuándo abre?', r: 'Es el plan completo: el Super Agente que dirige toda tu empresa, marketing, municipio y el agente de WhatsApp que atiende y califica 24/7. Está en preparación; entra a la lista de espera y te avisamos primero.' },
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

function Loseta({ className = '', plan, icono: Icono, titulo, children }: { className?: string; plan?: string; icono: typeof Database; titulo: string; children: React.ReactNode }) {
  return (
    <div data-rev className={`group relative overflow-hidden rounded-3xl border border-border bg-surface p-6 transition-colors hover:border-accent/50 ${className}`}
      onMouseMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`); e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`) }}>
      <div className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100" style={{ background: 'radial-gradient(320px circle at var(--mx,50%) var(--my,50%), rgba(99,102,241,.16), transparent 70%)' }} />
      <div className="relative">
        <div className="flex items-center justify-between"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent/15 text-accent"><Icono size={20} /></span>{plan && <span className="rounded-full border border-border px-2.5 py-0.5 text-[11px] font-medium text-text-muted">Plan {plan}</span>}</div>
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
  const wa = `https://wa.me/${EMPRESA.whatsapp}?text=${encodeURIComponent('Hola, quiero saber más del CRM con IA para inmobiliarias')}`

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
      // El CRM pone overflow-x: hidden en html y body; eso rompe lo pegado (sticky). «clip» corta igual.
      const antes = [document.documentElement.style.overflowX, document.body.style.overflowX]
      document.documentElement.style.overflowX = 'clip'; document.body.style.overflowX = 'clip'
      const lenis = new Lenis({ lerp: 0.1 })
      lenisRef.current = lenis as never
      lenis.on('scroll', () => ScrollTrigger.update())
      const tick = (t: number) => lenis.raf(t * 1000)
      gsap.ticker.add(tick); gsap.ticker.lagSmoothing(0)
      const ctx = gsap.context(() => {
        ScrollTrigger.batch('[data-rev]', { start: 'top 88%', once: true, onEnter: (els) => gsap.fromTo(els, { y: 44, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, ease: 'power3.out', stagger: 0.09, overwrite: true }) })
        gsap.fromTo('#vista-marco', { rotateX: 14, y: 70, scale: 0.92 }, { rotateX: 0, y: 0, scale: 1, ease: 'none', scrollTrigger: { trigger: '#vista', start: 'top 95%', end: 'top 25%', scrub: 0.6 } })
        gsap.to('[data-cinta]', { xPercent: -8, ease: 'none', scrollTrigger: { trigger: '[data-cinta]', start: 'top bottom', end: 'bottom top', scrub: 0.5 } })
        gsap.utils.toArray<HTMLElement>('[data-paralaje]').forEach((el) => gsap.to(el, { y: -60, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } }))
      }, raiz)
      limpiar = () => { ctx.revert(); gsap.ticker.remove(tick); lenis.destroy(); lenisRef.current = null; document.documentElement.style.overflowX = antes[0]; document.body.style.overflowX = antes[1] }
    })()
    return () => { muerto = true; limpiar(); window.removeEventListener('scroll', alScroll); io.disconnect() }
  }, [])

  const ir = (id: string) => (e: React.MouseEvent) => {
    e.preventDefault()
    if (lenisRef.current) lenisRef.current.scrollTo(`#${id}`, { offset: -90, duration: 1.2 })
    else document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <div ref={raiz} className="relative min-h-screen bg-surface-alt text-text">
      <div className="fixed inset-x-0 top-0 z-50 h-0.5 bg-transparent"><div ref={barra} className="h-full origin-left scale-x-0 bg-accent" /></div>

      {/* Menú: píldora flotante */}
      <header className="fixed inset-x-0 top-3 z-40 px-3">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
          <a href="#" onClick={ir('inicio')} className="flex items-center gap-2 whitespace-nowrap rounded-full border border-border bg-surface/80 px-4 py-2 text-sm font-semibold backdrop-blur"><span className="flex h-6 w-6 items-center justify-center rounded-lg bg-accent text-white"><Sparkles size={13} /></span>CRM IA</a>
          <nav className="hidden items-center gap-1 whitespace-nowrap rounded-full border border-border bg-surface/80 p-1 text-sm backdrop-blur lg:flex">
            {SECCIONES.map(([id, t]) => <a key={id} href={`#${id}`} onClick={ir(id)} className={`rounded-full px-4 py-1.5 transition-colors ${activa === id ? 'bg-accent text-white' : 'text-text-muted hover:text-text'}`}>{t}</a>)}
          </nav>
          <div className="flex items-center gap-2"><TemaToggle /><Link href="/login" className="hidden px-2 text-sm text-text-muted hover:text-text sm:inline">Entrar</Link><Link href="/registro" className="btn btn-primario !min-h-9 !rounded-full !px-4 whitespace-nowrap">Crear cuenta</Link></div>
        </div>
      </header>

      {/* Portada */}
      <section id="inicio" className="relative overflow-hidden pt-24">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-[radial-gradient(60%_60%_at_50%_0%,rgba(99,102,241,0.22),transparent_70%)]" />
        <div className="relative mx-auto max-w-6xl px-5">
          <Enjambre palabras={PALABRAS} className="h-[220px] w-full sm:h-[300px]" />
          <div className="mt-6 grid gap-8 border-t border-border pt-10 lg:grid-cols-2 lg:gap-16">
            <div data-rev>
              <p className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-text-muted"><i className="h-1.5 w-1.5 rounded-full bg-accent" />CRM con IA para inmobiliarias</p>
              <h1 className="mt-5 font-display text-4xl leading-[1.05] text-text sm:text-6xl">Tu inmobiliaria con un <Acento>Super Agente</Acento> y un gerente de IA en cada área.</h1>
            </div>
            <div data-rev className="lg:pt-8">
              <p className="text-lg leading-relaxed text-text-muted">No es un chatbot pegado a un CRM. Tus gerentes consultan tus datos reales, mueven tu embudo, programan seguimientos y te dicen qué hacer primero hoy. <b className="text-text">Tú decides; ellos ejecutan.</b></p>
              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                <Link href="/registro?plan=FREE" className="btn btn-primario !min-h-12 !rounded-full !px-7 !text-base">Crear mi demo gratis <ArrowRight size={16} /></Link>
                <a href="#sistema" onClick={ir('sistema')} className="btn btn-borde !min-h-12 !rounded-full !px-7 !text-base">Ver cómo funciona</a>
              </div>
              <p className="mt-3 text-sm italic text-text-muted">Sin tarjeta. Sin llamadas. Lo pruebas hoy.</p>
              <ul className="mt-6 flex flex-wrap gap-2 text-xs">
                {['Demo gratis, sin vencimiento', 'La IA corre con tus propias llaves', 'Tus datos son tuyos y exportables'].map((c) => <li key={c} className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1.5 text-text"><i className="h-1.5 w-1.5 rounded-full bg-accent" />{c}</li>)}
              </ul>
            </div>
          </div>
        </div>

        {/* El producto, en movimiento */}
        <div id="vista" className="relative mx-auto mt-16 max-w-5xl px-4 [perspective:1400px] sm:px-5">
          <div id="vista-marco" className="[transform-style:preserve-3d]"><DemoEmbudo /></div>
          <p className="mt-4 text-center text-xs text-text-muted">Así trabaja tu Gerente de Ventas IA: le hablas normal y lo hace. Datos de ejemplo.</p>
        </div>
      </section>

      {/* Cinta */}
      <div className="mt-20 overflow-hidden border-y border-border bg-surface py-4" aria-hidden>
        <div data-cinta><div className="cinta-anim flex w-max gap-10 whitespace-nowrap font-display text-2xl text-text-muted [animation:cinta_38s_linear_infinite]">
          {[...CINTA, ...CINTA, ...CINTA, ...CINTA].map((t, i) => <span key={i} className="flex items-center gap-10">{t}<i className="h-1.5 w-1.5 rounded-full bg-accent" /></span>)}
        </div></div>
      </div>

      {/* Por qué */}
      <section id="porque" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-24">
        <Titulo ojo="El problema de siempre" sub="Tus clientes están repartidos entre chats, hojas de Excel y la memoria de cada asesor. Un CRM común solo te da un lugar donde anotar todo eso. Alguien todavía tiene que mirar, decidir y hacer.">Un CRM guarda datos. <Acento>Este los trabaja.</Acento></Titulo>
        <div className="mt-14 grid gap-4 md:grid-cols-3">
          {[
            ['Antes', 'Revisas a mano quién se enfrió, quién no tiene seguimiento y qué cita viene. Si no miras, se pierde.', 'text-text-muted'],
            ['Con tus gerentes IA', 'Cada mañana ya sabes a quién llamar primero y por qué. Los seguimientos vencidos y las citas sin preparar te los muestran antes de que duelan.', 'text-accent'],
            ['Y mientras tanto', 'Ejecutan lo repetitivo: mueven etapas con señales claras, anotan, programan mensajes. Todo queda en el historial del cliente.', 'text-text'],
          ].map(([t, x, c]) => (
            <div key={t} data-rev className="rounded-3xl border border-border bg-surface p-7"><p className={`text-xs font-semibold uppercase tracking-wider ${c}`}>{t}</p><p className="mt-3 leading-relaxed text-text">{x}</p></div>
          ))}
        </div>
      </section>

      {/* El sistema */}
      <section id="sistema" className="mx-auto max-w-6xl scroll-mt-20 px-5 pb-24">
        <Titulo ojo="El sistema" sub="Ventas, mercado y operación en un solo lugar. Cada módulo trae su propio gerente de IA, así que creces por etapas sin cambiar de herramienta.">Del primer mensaje del cliente <Acento>hasta la entrega</Acento></Titulo>
        <div className="mt-14 grid gap-4 md:grid-cols-3">
          {[
            ['Ventas', 'Leads con ficha completa, embudo visual, seguimientos, agenda con Google Calendar y calificación automática con IA.', ['Embudo y fichas 360°', 'Citas y seguimientos', 'Gerente de Ventas IA'], 'Desde el plan Básico'],
            ['Mercado', 'Estudio de mercado (ACM), avalúos, simulador de inversión, noticias del sector y el Index de mercado.', ['ACM y avalúos', 'Simulador e inversión', 'Analista de Negocio IA'], 'Desde el plan Pro'],
            ['Operación', 'Tu inventario de propiedades, tus obras con avance y pagos, y la administración de propiedades en Airbnb.', ['Propiedades y fichas', 'Obras y presupuestos', 'Gerentes de Obras e Inventario IA'], 'Desde el plan Pro'],
          ].map(([t, x, l, p]) => (
            <div key={t as string} data-rev className="flex flex-col rounded-3xl border border-border bg-surface p-7">
              <p className="text-xs font-semibold uppercase tracking-wider text-accent">{p as string}</p>
              <h3 className="mt-2 font-display text-2xl text-text">{t as string}</h3>
              <p className="mt-3 text-sm leading-relaxed text-text-muted">{x as string}</p>
              <ul className="mt-5 space-y-2 text-sm text-text">{(l as string[]).map((i) => <li key={i} className="flex gap-2"><Check size={15} className="mt-0.5 shrink-0 text-accent" />{i}</li>)}</ul>
            </div>
          ))}
        </div>
      </section>

      {/* Gerentes IA: el diferenciador */}
      <section id="gerentes" className="relative scroll-mt-20 overflow-hidden border-y border-border bg-surface py-24">
        <div data-paralaje className="pointer-events-none absolute -right-40 top-10 h-[480px] w-[480px] rounded-full bg-accent/10 blur-3xl" />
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
          <div className="mt-16"><RejillaPuestos /></div>
        </div>
      </section>

      {/* Ventajas */}
      <section id="ventaja" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-24">
        <Titulo ojo="Ventajas injustas" sub="Esto nació dentro de una inmobiliaria real que lo usa todos los días para vender. No es una plantilla: es el sistema con el que trabajamos.">Lo que tu competencia <Acento>no tiene a la mano</Acento></Titulo>
        <div className="mt-14 grid gap-4 md:grid-cols-12">
          <Loseta className="md:col-span-7" icono={Sparkles} titulo="Gerentes con reglas, no un chat suelto" plan="Básico">
            <p>El gerente consulta tus datos, ejecuta la acción permitida y lo anota. Lo que se sale de rango no lo hace solo: te lo escala.</p>
            <ol className="mt-4 grid gap-2 sm:grid-cols-4">{['Consulta tus datos', 'Decide con reglas', 'Ejecuta y anota', 'Te escala lo dudoso'].map((s, i) => <li key={s} className="rounded-xl border border-border bg-surface-alt px-3 py-2.5 text-xs text-text"><b className="mr-1 text-accent">{i + 1}</b>{s}</li>)}</ol>
          </Loseta>
          <Loseta className="md:col-span-5" icono={TrendingUp} titulo="Inteligencia de mercado propia" plan="Pro">
            <p>Estudio de mercado, comparables, simulador de inversión y el Index de mercado en el mismo sistema donde llevas tus clientes.</p>
            <svg viewBox="0 0 240 64" className="mt-4 h-16 w-full" aria-hidden><defs><linearGradient id="g" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="rgb(99,102,241)" stopOpacity=".35" /><stop offset="1" stopColor="rgb(99,102,241)" stopOpacity="0" /></linearGradient></defs><path d="M0 48 L30 42 L60 46 L90 30 L120 34 L150 20 L180 24 L210 10 L240 14 L240 64 L0 64Z" fill="url(#g)" /><path d="M0 48 L30 42 L60 46 L90 30 L120 34 L150 20 L180 24 L210 10 L240 14" fill="none" stroke="rgb(99,102,241)" strokeWidth="2" /></svg>
            <p className="text-[11px]">Ilustración, no es un dato real.</p>
          </Loseta>
          <Loseta className="md:col-span-4" icono={Landmark} titulo="Municipio en un clic" plan="Leyenda"><p>Consulta de predio, oportunidades de lotes, valor del suelo y factibilidad: sabes qué se puede construir antes de ofertar.</p></Loseta>
          <Loseta className="md:col-span-4" icono={FileSearch} titulo="Avalúos y ACM con sustento" plan="Pro"><p>Avalúos con comparables y lectura de fotos, y estudio de mercado listo para mostrarle al cliente.</p></Loseta>
          <Loseta className="md:col-span-4" icono={MapPinned} titulo="Obras y operación al día" plan="Pro"><p>Avance, pagos y desviaciones de cada obra, con su gerente de obras que te avisa lo que se atrasa.</p></Loseta>
          <Loseta className="md:col-span-6" icono={MessageCircle} titulo="Un agente de WhatsApp que no se rinde" plan="Leyenda"><p>Atiende, califica y agenda 24/7, y hace seguimiento hasta que el cliente decide. Lo que no puede resolver, lo pasa a una persona.</p></Loseta>
          <Loseta className="md:col-span-6" icono={KeyRound} titulo="Tus llaves, tu costo, tu control" plan="Todos">
            <p>La IA corre con tus propias llaves de OpenAI, Anthropic o Google. Pagas el uso directo a ellos, sin recargo. Tus llaves se guardan cifradas y las quitas cuando quieras.</p>
            <ul className="mt-3 flex flex-wrap gap-2 text-xs">{['OpenAI', 'Anthropic', 'Google', 'ElevenLabs', 'Groq'].map((p) => <li key={p} className="rounded-full border border-border bg-surface-alt px-2.5 py-1 text-text">{p}</li>)}</ul>
          </Loseta>
        </div>
        <div data-rev className="mt-8 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-sm text-text-muted">
          {[[ShieldCheck, 'Cada empresa en su propio espacio'], [Database, 'Exportas tus datos cuando quieras'], [Check, 'Cancelas cuando quieras']].map(([I, t]) => { const Icono = I as typeof Check; return <span key={t as string} className="inline-flex items-center gap-2"><Icono size={16} className="text-accent" />{t as string}</span> })}
        </div>
      </section>

      {/* Planes */}
      <section id="planes" className="scroll-mt-20 border-y border-border bg-surface py-24">
        <div className="mx-auto max-w-6xl px-5">
          <Titulo ojo="Planes" sub="Empieza gratis y sube cuando lo necesites. Cada plan abre más módulos y más gerentes. Sin contratos largos ni instalación.">Elige hasta dónde <Acento>quieres llegar</Acento></Titulo>
          <div className="mt-14"><PlanesLanding /></div>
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
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-96 bg-[radial-gradient(60%_80%_at_50%_100%,rgba(99,102,241,0.22),transparent_70%)]" />
        <div className="relative mx-auto max-w-4xl px-5 text-center">
          <Enjambre palabras={PALABRAS_CIERRE} className="mx-auto h-[150px] w-full max-w-xl sm:h-[200px]" />
          <h2 data-rev className="mt-6 font-display text-3xl text-text sm:text-5xl">Tu primer gerente de IA te espera <Acento>en dos minutos</Acento></h2>
          <div data-rev className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link href="/registro?plan=FREE" className="btn btn-primario !min-h-12 !rounded-full !px-8 !text-base">Crear mi demo gratis <ArrowRight size={16} /></Link>
            <a href={wa} className="btn btn-borde !min-h-12 !rounded-full !px-8 !text-base">Hablar por WhatsApp</a>
          </div>
        </div>
      </section>

      <footer className="border-t border-border px-5 py-8 text-center text-xs text-text-muted">
        <p>{EMPRESA.razonSocial} · {EMPRESA.ciudad}</p>
        <p className="mt-2"><Link href="/terminos" className="underline">Términos</Link> · <Link href="/privacidad" className="underline">Privacidad</Link></p>
      </footer>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface/95 p-3 backdrop-blur sm:hidden"><Link href="/registro?plan=FREE" className="btn btn-primario w-full !rounded-full">Crear mi demo gratis</Link></div>
    </div>
  )
}
