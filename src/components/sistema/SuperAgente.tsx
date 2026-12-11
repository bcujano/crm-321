'use client'

// El diferenciador: el Super Agente (gerente general IA) y los gerentes por área. Conversación de ejemplo que se escribe sola al llegar a la vista
// y tarjetas de cada puesto con el plan que lo abre. Datos de ejemplo, rotulados.
import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { BarChart3, Building2, Check, Clapperboard, HardHat, Home, Megaphone, Send, Sparkles, Target, Users } from 'lucide-react'

const GUION: { de: 'yo' | 'ia'; texto?: string; lista?: string[]; acciones?: string[] }[] = [
  { de: 'yo', texto: '¿Dónde estoy perdiendo dinero esta semana?' },
  { de: 'ia', texto: 'Revisé tus leads, seguimientos y obras. Tres cosas con plata en juego:', lista: ['4 leads calientes sin contacto hace más de 48 h (suman $412.000 en proceso).', 'La obra «Casa Cumbayá» lleva 6 días de atraso en el cronograma.', 'La campaña de Instagram gasta más y trae menos leads que hace 2 semanas.'] },
  { de: 'yo', texto: 'Ocúpate de los leads. Programa el seguimiento.' },
  { de: 'ia', texto: 'Listo. Dejé todo anotado en cada ficha:', acciones: ['Moví 2 leads a Seguimiento', 'Programé 4 mensajes para mañana 8:00', 'Te recuerdo la obra el lunes'] },
]

export const PUESTOS = [
  { cargo: 'Super Agente', rol: 'Gerente general IA', foco: 'Ve toda la empresa y prioriza lo que más dinero mueve o más riesgo tiene.', pregunta: '¿Qué es lo más urgente hoy?', plan: 'Leyenda', icono: Sparkles, grande: true },
  { cargo: 'Gerente de Ventas', rol: 'Embudo y leads', foco: 'A quién llamar, qué mover de etapa, qué oportunidad se está enfriando.', pregunta: '¿A qué leads llamo hoy?', plan: 'Básico', icono: Target },
  { cargo: 'Gerente de Seguimiento', rol: 'Citas y seguimientos', foco: 'Que ningún lead quede sin respuesta ni ninguna cita sin preparar.', pregunta: 'Prepara mi cita más próxima', plan: 'Básico', icono: Send },
  { cargo: 'Gerente de Inventario', rol: 'Propiedades y fichas', foco: 'Qué tienes, qué ofrecer a cada perfil y qué ficha está incompleta.', pregunta: '¿Qué ofrezco a un inversionista de $150.000?', plan: 'Pro', icono: Home },
  { cargo: 'Gerente de Obras', rol: 'Avance, pagos y riesgos', foco: 'Atrasos, desviaciones de presupuesto y el siguiente paso en orden.', pregunta: '¿Qué obra va atrasada?', plan: 'Pro', icono: HardHat },
  { cargo: 'Gerente de Administración Airbnb', rol: 'Ocupación e ingresos', foco: 'Reservas, tareas de limpieza y lo que hay que informar al propietario.', pregunta: '¿Cómo va cada propiedad este mes?', plan: 'Pro', icono: Building2 },
  { cargo: 'Analista de Negocio', rol: 'Números a decisiones', foco: 'Interpreta tus cifras y las convierte en decisiones concretas.', pregunta: '3 decisiones para esta semana', plan: 'Pro', icono: BarChart3 },
  { cargo: 'Gerente de Marketing', rol: 'Contenido y redes', foco: 'Plan del mes, piezas por aprobar y cómo vas frente a la competencia.', pregunta: 'Qué publicar esta semana', plan: 'Leyenda', icono: Clapperboard },
  { cargo: 'Gerente de Publicidad', rol: 'Anuncios y presupuesto', foco: 'Qué campaña escalar, pausar o renovar según costo por lead.', pregunta: '¿Dónde recorto presupuesto?', plan: 'Leyenda', icono: Megaphone },
] as const

export function ChatSuperAgente() {
  const raiz = useRef<HTMLDivElement>(null)
  const [visibles, setVisibles] = useState(0)
  useEffect(() => {
    const el = raiz.current
    if (!el) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setVisibles(GUION.length); return }
    let timers: number[] = [], iniciado = false
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting || iniciado) return
      iniciado = true
      GUION.forEach((_, i) => timers.push(window.setTimeout(() => setVisibles(i + 1), 700 + i * 1900)))
    }, { threshold: 0.4 })
    io.observe(el)
    return () => { io.disconnect(); timers.forEach(clearTimeout) }
  }, [])
  return (
    <div ref={raiz} className="rounded-3xl border border-border bg-surface p-5 shadow-[0_30px_100px_-40px_rgba(255,106,26,0.5)] sm:p-6">
      <div className="mb-4 flex items-center justify-between border-b border-border pb-3">
        <span className="inline-flex items-center gap-2 text-sm font-semibold text-text"><span className="flex h-8 w-8 items-center justify-center rounded-xl bg-accent text-white"><Sparkles size={16} /></span>Super Agente</span>
        <span className="rounded-full border border-border px-2.5 py-1 text-[11px] text-text-muted">Conversación de ejemplo</span>
      </div>
      <div className="min-h-[360px] space-y-3 text-sm">
        {GUION.slice(0, visibles).map((m, i) => (
          <div key={i} className={`flex ${m.de === 'yo' ? 'justify-end' : 'justify-start'} animate-[aparece_.5s_ease-out]`}>
            <div className={`max-w-[88%] rounded-2xl px-4 py-3 ${m.de === 'yo' ? 'bg-accent text-white' : 'border border-border bg-surface-alt text-text'}`}>
              {m.texto && <p>{m.texto}</p>}
              {m.lista && <ul className="mt-2 space-y-1.5 text-text-muted">{m.lista.map((l) => <li key={l} className="flex gap-2"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />{l}</li>)}</ul>}
              {m.acciones && <ul className="mt-2 space-y-1.5">{m.acciones.map((a) => <li key={a} className="flex items-center gap-2 text-emerald-600"><Check size={14} />{a}</li>)}</ul>}
            </div>
          </div>
        ))}
        {visibles > 0 && visibles < GUION.length && <div className="flex gap-1 pl-2" aria-hidden>{[0, 1, 2].map((d) => <i key={d} className="h-1.5 w-1.5 animate-bounce rounded-full bg-text-muted" style={{ animationDelay: `${d * 120}ms` }} />)}</div>}
      </div>
      <p className="mt-3 text-center text-[11px] text-text-muted">Cada cifra sale de tus datos reales; si un dato no existe, el gerente lo dice en vez de inventarlo.</p>
    </div>
  )
}

/** Tarjeta con foco de luz que sigue al mouse (efecto de las referencias). */
function Tarjeta({ p }: { p: (typeof PUESTOS)[number] }) {
  const alMover = (e: MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`); e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`)
  }
  const Icono = p.icono
  return (
    <div onMouseMove={alMover} data-rev className={`group relative overflow-hidden rounded-2xl border border-border bg-surface p-5 transition-colors hover:border-accent/60 ${'grande' in p && p.grande ? 'sm:col-span-2 lg:col-span-1 lg:row-span-1' : ''}`}>
      <div className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100" style={{ background: 'radial-gradient(240px circle at var(--mx,50%) var(--my,50%), rgba(255,106,26,.18), transparent 70%)' }} />
      <div className="relative">
        <div className="flex items-start justify-between gap-2">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent/15 text-accent"><Icono size={20} /></span>
          <span className="rounded-full border border-border px-2.5 py-0.5 text-[11px] font-medium text-text-muted">Plan {p.plan}</span>
        </div>
        <h3 className="mt-4 text-base font-semibold text-text">{p.cargo}</h3>
        <p className="text-xs uppercase tracking-wider text-text-muted">{p.rol}</p>
        <p className="mt-2 text-sm leading-relaxed text-text-muted">{p.foco}</p>
        <p className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-surface-alt px-2.5 py-1.5 text-xs text-text"><Users size={12} className="text-accent" />«{p.pregunta}»</p>
      </div>
    </div>
  )
}

export function RejillaPuestos() {
  return <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{PUESTOS.map((p) => <Tarjeta key={p.cargo} p={p} />)}</div>
}
