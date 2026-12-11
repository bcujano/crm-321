'use client'

// «Tu equipo de gerentes»: la pantalla se queda fija y el scroll recorre los nueve puestos de IA en horizontal (como la galería de Cargotectura).
// Cada puesto con su color vivo y una animación propia. Sin movimiento: rejilla normal.
import { useEffect, useRef, useState } from 'react'
import { PUESTOS, RejillaPuestos } from './SuperAgente'
import Puntos from './Puntos'

const VIVOS = ['#8b5cf6', '#38bdf8', '#34d399', '#fbbf24', '#fb7185', '#22d3ee', '#a78bfa', '#f472b6', '#4ade80']

export default function GaleriaGerentes() {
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
        const pista = el.querySelector('[data-pista]') as HTMLElement
        const dist = () => Math.max(0, pista.scrollWidth - window.innerWidth + 80)
        const recorrido = gsap.to(pista, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: el, start: 'top top', end: () => '+=' + (dist() + window.innerHeight * 0.6), pin: true, scrub: 0.7, invalidateOnRefresh: true, anticipatePin: 1 } })
        gsap.fromTo('[data-progreso]', { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: el, start: 'top top', end: () => '+=' + (dist() + window.innerHeight * 0.6), scrub: true } })
        gsap.utils.toArray<HTMLElement>('[data-puesto]').forEach((c) => {
          gsap.fromTo(c.querySelector('[data-gran]'), { yPercent: 40, opacity: 0 }, { yPercent: 0, opacity: 1, ease: 'power3.out', scrollTrigger: { trigger: c, containerAnimation: recorrido, start: 'left 90%', end: 'left 45%', scrub: true } })
          gsap.fromTo(c.querySelector('[data-halo]'), { scale: 0.6, opacity: 0.2 }, { scale: 1.15, opacity: 0.7, ease: 'none', scrollTrigger: { trigger: c, containerAnimation: recorrido, start: 'left 100%', end: 'right 0%', scrub: true } })
        })
      }, el)
    })()
    return () => { muerto = true; ctx?.revert() }
  }, [])

  if (estatico) return <div className="mx-auto max-w-6xl px-5 py-16"><RejillaPuestos /></div>

  return (
    <div ref={raiz} className="relative h-screen min-h-[600px] overflow-hidden bg-surface">
      <Puntos color="#a78bfa" densidad={0.7} />
      <div className="relative flex h-full flex-col justify-center">
        <div className="mx-auto w-full max-w-6xl px-5">
          <p className="eyebrow">Tu equipo de gerentes de IA</p>
          <h2 className="mt-2 max-w-2xl font-display text-3xl text-text sm:text-5xl">Un puesto de IA por cada <em className="italic text-accent">área de tu empresa</em></h2>
        </div>
        <div data-pista className="mt-8 flex w-max gap-5 pl-5 pr-20 will-change-transform sm:pl-[max(1.25rem,calc((100vw-72rem)/2+1.25rem))]">
          {PUESTOS.map((p, i) => {
            const Icono = p.icono, color = VIVOS[i % VIVOS.length]
            return (
              <article key={p.cargo} data-puesto className="relative flex h-[360px] w-[82vw] shrink-0 flex-col justify-between overflow-hidden rounded-3xl border p-6 sm:h-[400px] sm:w-[400px]" style={{ borderColor: color + '55', background: `linear-gradient(160deg, ${color}26, transparent 55%)` }}>
                <div data-halo className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full blur-3xl" style={{ background: color + '66' }} />
                <div className="relative flex items-start justify-between">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl" style={{ background: color + '2e', color }}><Icono size={24} /></span>
                  <span className="rounded-full border px-3 py-1 text-[11px] font-semibold" style={{ borderColor: color + '66', color }}>Plan {p.plan}</span>
                </div>
                <b data-gran className="pointer-events-none absolute right-5 top-16 select-none font-display text-[7rem] leading-none opacity-20" style={{ color }}>{String(i + 1).padStart(2, '0')}</b>
                <div className="relative">
                  <p className="text-xs uppercase tracking-wider text-text-muted">{p.rol}</p>
                  <h3 className="mt-1 font-display text-2xl text-text sm:text-3xl">{p.cargo}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-text-muted">{p.foco}</p>
                  <p className="mt-4 rounded-xl border px-3 py-2 text-xs text-text" style={{ borderColor: color + '55', background: color + '14' }}>«{p.pregunta}»</p>
                </div>
              </article>
            )
          })}
        </div>
        <div className="mx-auto mt-8 h-0.5 w-full max-w-6xl overflow-hidden rounded bg-border px-5"><div data-progreso className="h-full origin-left bg-accent" /></div>
      </div>
    </div>
  )
}
