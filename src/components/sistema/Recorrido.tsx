'use client'

// RECORRIDO POR SCROLL (la parte central de la landing): la pantalla se queda fija y, a medida que haces scroll, un día de trabajo
// sucede solo: entra un lead, el gerente lo califica, lo mueve y agenda, y tú apruebas el plan del día. Datos de ejemplo.
// GSAP ScrollTrigger con pin; sin movimiento (reduce motion) se muestran los cuatro pasos en lista.
import { useEffect, useRef, useState } from 'react'
import { Bell, CalendarCheck, Check, MessageCircle, Sparkles } from 'lucide-react'
import Puntos from './Puntos'

const CAPITULOS = [
  { hora: '08:02', t: 'Entra un lead', x: 'Marcela escribe por Instagram: busca un terreno en Cumbayá y tiene presupuesto. Antes, alguien tenía que verlo a tiempo.' },
  { hora: '08:02', t: 'Tu gerente lo califica', x: 'Lee la conversación, detecta presupuesto y urgencia y lo califica en segundos. Sin formularios, sin esperar a que un asesor lo revise.' },
  { hora: '08:03', t: 'Actúa y lo deja anotado', x: 'Mueve el lead a la etapa correcta, agenda la visita y programa el seguimiento. Todo queda en el historial del cliente.' },
  { hora: '09:00', t: 'Tú decides', x: 'Abres el sistema y ya tienes el plan del día priorizado por dinero en juego. Apruebas, ajustas o te lo llevas a la reunión.' },
]
const C = 2 * Math.PI * 42

export default function Recorrido() {
  const raiz = useRef<HTMLDivElement>(null)
  const [estatico, setEstatico] = useState(false)

  useEffect(() => {
    const el = raiz.current
    if (!el) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setEstatico(true); return }
    let ctx: { revert: () => void } | null = null, muerto = false
    ;(async () => {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([import('gsap'), import('gsap/ScrollTrigger')])
      if (muerto) return
      gsap.registerPlugin(ScrollTrigger)
      ctx = gsap.context(() => {
        const q = (s: string) => el.querySelector(s) as HTMLElement
        const qa = (s: string) => gsap.utils.toArray<HTMLElement>(s, el)
        const score = { v: 0 }, a = { v: 0 }, b = { v: 0 }, c = { v: 0 }
        gsap.set(qa('[data-cap]'), { opacity: 0, y: 30 })
        gsap.set(q('[data-capa="b"]'), { opacity: 0, scale: 0.96 }); gsap.set(q('[data-capa="c"]'), { opacity: 0, scale: 0.96 })
        gsap.set(q('[data-lead]'), { x: 160, opacity: 0 }); gsap.set(qa('[data-tag]'), { scale: 0.6, opacity: 0 }); gsap.set(q('[data-toast]'), { y: -30, opacity: 0 }); gsap.set(q('[data-burbuja]'), { y: 20, opacity: 0 })
        const tl = gsap.timeline({ defaults: { ease: 'power2.out' }, scrollTrigger: { trigger: el, start: 'top top', end: '+=3600', pin: true, scrub: 0.9, anticipatePin: 1 } })
        const cap = (i: number, t: number) => { tl.to(qa('[data-cap]')[i], { opacity: 1, y: 0, duration: 0.25 }, t); if (i < 3) tl.to(qa('[data-cap]')[i], { opacity: 0, y: -30, duration: 0.2 }, t + 0.8) }
        const punto = (i: number, t: number) => tl.to(qa('[data-punto]')[i], { scale: 1.5, backgroundColor: '#ff6a1a', duration: 0.2 }, t)
        // 1 · entra el lead
        cap(0, 0); punto(0, 0)
        tl.to(q('[data-lead]'), { x: 0, opacity: 1, duration: 0.5 }, 0.1)
        // 2 · lo califica
        cap(1, 1); punto(1, 1)
        tl.to(q('[data-anillo]'), { strokeDashoffset: C * (1 - 0.86), duration: 0.7 }, 1.05)
        tl.to(score, { v: 86, duration: 0.7, onUpdate: () => { q('[data-score]').textContent = String(Math.round(score.v)) } }, 1.05)
        tl.to(qa('[data-tag]'), { scale: 1, opacity: 1, stagger: 0.12, duration: 0.25 }, 1.3)
        // 3 · actúa
        cap(2, 2); punto(2, 2)
        tl.to(q('[data-capa="a"]'), { opacity: 0, scale: 0.96, duration: 0.3 }, 1.95)
        tl.to(q('[data-capa="b"]'), { opacity: 1, scale: 1, duration: 0.3 }, 2.05)
        tl.to(q('[data-ficha]'), { xPercent: 100, duration: 0.35 }, 2.3).to(q('[data-ficha]'), { xPercent: 200, duration: 0.35 }, 2.65)
        tl.to(q('[data-toast]'), { y: 0, opacity: 1, duration: 0.3 }, 2.7).to(q('[data-burbuja]'), { y: 0, opacity: 1, duration: 0.3 }, 2.85)
        // 4 · tú decides
        cap(3, 3); punto(3, 3)
        tl.to(q('[data-capa="b"]'), { opacity: 0, scale: 0.96, duration: 0.3 }, 2.95)
        tl.to(q('[data-capa="c"]'), { opacity: 1, scale: 1, duration: 0.3 }, 3.05)
        tl.to(a, { v: 3, duration: 0.5, onUpdate: () => { q('[data-n1]').textContent = String(Math.round(a.v)) } }, 3.15)
        tl.to(b, { v: 2, duration: 0.5, onUpdate: () => { q('[data-n2]').textContent = String(Math.round(b.v)) } }, 3.2)
        tl.to(c, { v: 412, duration: 0.6, onUpdate: () => { q('[data-n3]').textContent = '$' + Math.round(c.v) + '.000' } }, 3.25)
        tl.to({}, { duration: 0.3 }, 3.7)
      }, el)
    })()
    return () => { muerto = true; ctx?.revert() }
  }, [])

  if (estatico) return (
    <div className="mx-auto max-w-4xl space-y-4 px-5 py-16">
      {CAPITULOS.map((c) => <div key={c.t} className="rounded-3xl border border-border bg-surface p-6"><p className="text-xs font-semibold text-accent">{c.hora}</p><h3 className="mt-1 font-display text-2xl text-text">{c.t}</h3><p className="mt-2 text-text-muted">{c.x}</p></div>)}
    </div>
  )

  return (
    <div ref={raiz} className="relative h-screen min-h-[640px] overflow-hidden bg-surface-alt">
      <Puntos color="#ff6a1a" densidad={0.8} />
      <div className="relative mx-auto grid h-full max-w-6xl items-center gap-8 px-5 pt-16 lg:grid-cols-[1fr_1.1fr] lg:pt-0">
        {/* Texto del capítulo */}
        <div className="relative h-[220px] lg:h-[340px]">
          <p className="eyebrow mb-3">Un día de trabajo, en cuatro tiempos</p>
          {CAPITULOS.map((c, i) => (
            <div key={c.t} data-cap className="absolute inset-x-0 top-8" style={{ opacity: i === 0 ? 1 : 0 }}>
              <p className="font-display text-6xl text-accent/40 sm:text-8xl">{c.hora}</p>
              <h3 className="mt-2 font-display text-3xl text-text sm:text-5xl">{c.t}</h3>
              <p className="mt-3 max-w-md text-base leading-relaxed text-text-muted sm:text-lg">{c.x}</p>
            </div>
          ))}
          <div className="absolute bottom-0 flex gap-2" aria-hidden>{CAPITULOS.map((c) => <i key={c.t} data-punto className="h-2.5 w-2.5 rounded-full bg-border" />)}</div>
        </div>

        {/* Escenario */}
        <div className="relative h-[330px] sm:h-[420px]">
          <div className="absolute inset-0 rounded-3xl border border-border bg-surface shadow-[0_40px_120px_-50px_rgba(255,106,26,0.6)]" />
          <span className="absolute right-4 top-3 z-10 rounded-full border border-border px-2.5 py-0.5 text-[11px] text-text-muted">Datos de ejemplo</span>

          <div data-capa="a" className="absolute inset-0 p-5 sm:p-7">
            <div data-lead className="rounded-2xl border border-border bg-surface-alt p-4">
              <div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-full bg-accent/15 font-bold text-accent">M</span><div><p className="font-semibold text-text">Marcela Ruiz</p><p className="text-xs text-text-muted">Instagram · hace 1 minuto</p></div></div>
              <p className="mt-3 rounded-xl bg-surface p-3 text-sm text-text"><MessageCircle size={13} className="mr-1 inline text-accent" />Hola, busco un terreno en Cumbayá para construir. Tengo unos $90.000.</p>
              <div className="mt-4 flex items-center gap-5">
                <div className="relative h-24 w-24 shrink-0">
                  <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90"><circle cx="50" cy="50" r="42" fill="none" stroke="currentColor" strokeWidth="9" className="text-border" /><circle data-anillo cx="50" cy="50" r="42" fill="none" stroke="#ff6a1a" strokeWidth="9" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C} /></svg>
                  <span className="absolute inset-0 flex flex-col items-center justify-center"><b data-score className="text-2xl text-text">0</b><span className="text-[10px] text-text-muted">de 100</span></span>
                </div>
                <div className="flex flex-wrap gap-2 text-xs">{['Presupuesto: $90.000', 'Urgencia alta', 'Terreno en Cumbayá', 'Caliente'].map((t, i) => <span key={t} data-tag className={`rounded-full border px-2.5 py-1 ${i === 3 ? 'border-accent bg-accent/15 font-semibold text-accent' : 'border-border text-text'}`}>{t}</span>)}</div>
              </div>
            </div>
          </div>

          <div data-capa="b" className="absolute inset-0 p-5 sm:p-7">
            <p className="mb-3 text-sm font-semibold text-text">Embudo de ventas</p>
            <div className="relative grid grid-cols-3 gap-2 text-center text-[11px] font-semibold uppercase tracking-wider text-text-muted">
              {['Nuevo', 'Calificado', 'Visita agendada'].map((n) => <div key={n} className="h-36 rounded-xl border border-dashed border-border bg-surface-alt p-2 sm:h-44">{n}</div>)}
              <div className="pointer-events-none absolute left-0 top-9 w-1/3 px-2"><div data-ficha className="rounded-lg border border-accent bg-surface p-2.5 text-left text-xs normal-case tracking-normal text-text shadow-lg"><b>Marcela Ruiz</b><p className="text-text-muted">$90.000 · Caliente</p></div></div>
            </div>
            <div data-toast className="absolute right-5 top-14 max-w-[230px] rounded-xl border border-accent/40 bg-surface p-3 text-xs shadow-xl"><p className="flex items-center gap-1.5 font-semibold text-accent"><Bell size={13} />Gerente de Ventas IA</p><p className="mt-1 text-text-muted">Agendó la visita del jueves 10:00 y movió el lead.</p></div>
            <div data-burbuja className="absolute bottom-5 left-5 right-5 flex items-center gap-2 rounded-xl border border-border bg-surface-alt p-3 text-xs text-text"><CalendarCheck size={15} className="shrink-0 text-accent" />Seguimiento programado para mañana 8:00 · anotado en su historial</div>
          </div>

          <div data-capa="c" className="absolute inset-0 p-5 sm:p-7">
            <p className="flex items-center gap-2 text-sm font-semibold text-text"><Sparkles size={15} className="text-accent" />Tu plan de hoy</p>
            <div className="mt-4 grid grid-cols-3 gap-3 text-center">
              {[['n1', 'Leads calientes'], ['n2', 'Citas hoy'], ['n3', 'En proceso']].map(([k, t]) => <div key={k} className="rounded-2xl border border-border bg-surface-alt p-3"><b data-n1={k === 'n1' ? '' : undefined} data-n2={k === 'n2' ? '' : undefined} data-n3={k === 'n3' ? '' : undefined} className="block text-2xl text-text sm:text-3xl">0</b><span className="text-[11px] text-text-muted">{t}</span></div>)}
            </div>
            <ul className="mt-4 space-y-2 text-sm text-text">{['Llamar a Marcela Ruiz antes de las 10:00', 'Enviar la cotización de Grupo Sierra', 'Revisar la obra Casa Cumbayá (6 días de atraso)'].map((x) => <li key={x} className="flex gap-2 rounded-xl border border-border bg-surface-alt px-3 py-2"><Check size={15} className="mt-0.5 shrink-0 text-accent" />{x}</li>)}</ul>
            <button className="btn btn-primario mt-4 w-full animate-pulse">Aprobar el plan del día</button>
          </div>
        </div>
      </div>
    </div>
  )
}
