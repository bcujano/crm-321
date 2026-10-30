'use client'

// «Cómo trabajamos» de /proyectos: la sección se queda fija mientras bajas y avanza paso a paso; cada paso tiene su
// dibujo (mismo trazo plano de la portada) y su explicación. Si el equipo pide «reducir movimiento», es una lista quieta.
import { useEffect, useRef, useState } from 'react'

const PINO = '#006434', CARBON = '#23212c', CALENDULA = '#fcbd1c', MADERA = '#b98350', CUERPO = '#1d2a24', PAPEL = '#fdf8ec'
const serif = { fontFamily: 'var(--font-newsreader), Georgia, serif', fontWeight: 300 }

const PASOS: [string, string][] = [
  ['Nos cuentas tu idea', 'Dónde está tu terreno, para qué lo quieres y cuánto quieres invertir. Si aún no tienes terreno, también te ayudamos a elegirlo.'],
  ['Diseño y cotización', 'Te mostramos el diseño, el precio por metro cuadrado y los tiempos antes de empezar la obra.'],
  ['Construimos en tu terreno', 'Compramos el contenedor más conveniente para tu ciudad, preparamos las bases y terminamos la obra en tu terreno, en semanas.'],
  ['Te lo entregamos listo', 'Llaves en mano. Y si quieres que te genere renta, lo administramos y lo publicamos por ti.'],
]

/** Dibujo de cada paso, en un lienzo de 400 × 300. */
function Dibujo({ k }: { k: number }) {
  const t = (on: boolean): React.CSSProperties => ({ opacity: on ? 1 : 0, transform: on ? 'none' : 'translateY(16px)', transition: 'all .6s cubic-bezier(.2,.7,.2,1)', transformBox: 'fill-box' })
  return (
    <svg viewBox="0 0 400 300" className="block h-full w-full" role="img" aria-label={PASOS[k][0]}>
      <rect width="400" height="300" fill={PAPEL} />
      <rect y="240" width="400" height="60" fill="#ece2cb" />
      <path d="M0 240 H400" stroke={CARBON} strokeWidth="2" />
      {/* 1 · La idea: globo de conversación y un terreno marcado */}
      <g style={t(k === 0)}>
        <path d="M60 60 h170 a18 18 0 0 1 18 18 v60 a18 18 0 0 1 -18 18 h-110 l-30 26 v-26 h-30 a18 18 0 0 1 -18 -18 v-60 a18 18 0 0 1 18 -18 z" fill="#fff" stroke={CARBON} strokeWidth="4" />
        {[90, 110, 130].map((y, i) => <path key={y} d={`M84 ${y} H${200 - i * 30}`} stroke={CARBON} strokeWidth="5" strokeLinecap="round" opacity=".7" />)}
        <path d="M250 240 l40 -26 h70 l-30 26 z" fill="#c9e0c4" stroke={CARBON} strokeWidth="3" />
        <path d="M310 150 a22 22 0 0 1 22 22 c0 18 -22 40 -22 40 s-22 -22 -22 -40 a22 22 0 0 1 22 -22 z" fill={CALENDULA} stroke={CARBON} strokeWidth="4" />
        <circle cx="310" cy="172" r="7" fill={CARBON} />
      </g>
      {/* 2 · Diseño y precio: plano de la suite y etiqueta de precio */}
      <g style={t(k === 1)}>
        <rect x="50" y="50" width="220" height="160" rx="6" fill="#2f5d8a" stroke={CARBON} strokeWidth="4" />
        <rect x="75" y="80" width="170" height="90" fill="none" stroke="#fff" strokeWidth="3" />
        <path d="M160 80 V170 M75 125 H160" stroke="#fff" strokeWidth="2" strokeDasharray="6 4" />
        <rect x="190" y="140" width="40" height="30" fill="none" stroke="#fff" strokeWidth="2" />
        <g transform="rotate(-12 320 140)">
          <path d="M280 110 h80 v60 h-80 l-22 -30 z" fill={CALENDULA} stroke={CARBON} strokeWidth="4" />
          <circle cx="276" cy="140" r="5" fill={CARBON} />
          <path d="M298 132 h44 M298 150 h30" stroke={CARBON} strokeWidth="5" strokeLinecap="round" />
        </g>
      </g>
      {/* 3 · Obra en el terreno: grúa bajando el contenedor sobre sus bases */}
      <g style={t(k === 2)}>
        <rect x="330" y="30" width="14" height="210" fill="none" stroke={CARBON} strokeWidth="4" />
        <path d="M60 36 H360" stroke={CARBON} strokeWidth="8" strokeLinecap="round" />
        <path d="M190 40 V96" stroke={CARBON} strokeWidth="3" />
        <rect x="90" y="96" width="200" height="80" rx="3" fill={PINO} stroke={CARBON} strokeWidth="4" />
        {Array.from({ length: 9 }, (_, i) => <rect key={i} x={100 + i * 21} y="104" width="6" height="64" fill="#0b7a45" />)}
        {[96, 176, 256].map((x) => <rect key={x} x={x} y="230" width="28" height="10" fill="#8a8794" stroke={CARBON} strokeWidth="2" />)}
        <path d="M90 200 l-14 -10 M290 200 l14 -10" stroke={CARBON} strokeWidth="3" strokeDasharray="4 4" />
      </g>
      {/* 4 · Entrega: suite de lujo encendida y la llave */}
      <g style={t(k === 3)}>
        <rect x="60" y="120" width="250" height="110" rx="3" fill={CUERPO} stroke={CARBON} strokeWidth="4" />
        <rect x="52" y="112" width="266" height="10" fill={CARBON} />
        <path d="M60 126 H310" stroke={CALENDULA} strokeWidth="3" />
        <rect x="72" y="132" width="140" height="90" fill="#ffd27a" stroke={CARBON} strokeWidth="3" />
        {[1, 2].map((i) => <path key={i} d={`M${72 + 46.6 * i} 132 V222`} stroke={CARBON} strokeWidth="2.5" />)}
        <rect x="235" y="120" width="75" height="110" fill={MADERA} />
        {Array.from({ length: 6 }, (_, i) => <path key={i} d={`M${242 + i * 12} 122 V228`} stroke="#8f6238" strokeWidth="3" />)}
        <rect x="60" y="230" width="250" height="10" fill="#8a8794" />
        <g transform="rotate(-25 340 90)">
          <circle cx="330" cy="90" r="18" fill="none" stroke={CALENDULA} strokeWidth="7" />
          <path d="M348 90 H392 M380 90 v12 M368 90 v9" stroke={CALENDULA} strokeWidth="7" strokeLinecap="round" />
        </g>
      </g>
    </svg>
  )
}

export default function ComoTrabajamos() {
  const caja = useRef<HTMLElement>(null)
  const [paso, setPaso] = useState(0)
  const [avance, setAvance] = useState(0)
  const [quieto, setQuieto] = useState(false)

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setQuieto(true); return }
    let raf = 0
    const medir = () => {
      raf = 0
      const el = caja.current
      if (!el) return
      const r = el.getBoundingClientRect()
      const recorrido = Math.max(1, r.height - window.innerHeight)
      const p = Math.min(1, Math.max(0, -r.top / recorrido))
      setAvance(p)
      setPaso(Math.min(PASOS.length - 1, Math.floor(p * PASOS.length * 0.999)))
    }
    const pedir = () => { if (!raf) raf = requestAnimationFrame(medir) }
    medir()
    window.addEventListener('scroll', pedir, { passive: true })
    window.addEventListener('resize', pedir)
    return () => { window.removeEventListener('scroll', pedir); window.removeEventListener('resize', pedir); cancelAnimationFrame(raf) }
  }, [])

  if (quieto) {
    return (
      <section className="px-4 sm:px-8 pt-28 sm:pt-36">
        <h2 className="text-[42px] sm:text-[56px] tracking-[-0.03em]">Cómo trabajamos</h2>
        <ol className="mt-12 grid gap-12 sm:grid-cols-2 lg:grid-cols-4">
          {PASOS.map(([t, d], k) => (
            <li key={t} className="border-t pt-6" style={{ borderColor: 'rgba(35,33,44,.25)' }}>
              <span className="text-[13px] font-normal uppercase">Paso {k + 1}</span>
              <h3 className="mt-3 text-[30px] leading-[1.05]" style={serif}>{t}</h3>
              <p className="mt-3 text-[16px] leading-[1.45] font-normal opacity-80">{d}</p>
            </li>
          ))}
        </ol>
      </section>
    )
  }

  return (
    <section ref={caja} className="relative mt-28 sm:mt-36" style={{ height: `${PASOS.length * 80 + 40}vh` }} aria-label="Cómo trabajamos">
      <div className="sticky top-0 flex h-[100svh] flex-col justify-center overflow-hidden px-4 sm:px-8 py-10">
        <div className="flex items-end justify-between gap-6">
          <h2 className="text-[38px] sm:text-[56px] leading-[1] tracking-[-0.03em]">Cómo trabajamos</h2>
          <p className="shrink-0 text-[14px] font-normal uppercase opacity-70">Paso {paso + 1} de {PASOS.length}</p>
        </div>
        {/* Línea de avance con un punto por paso */}
        <div className="relative mt-6 h-[3px] w-full" style={{ background: 'rgba(35,33,44,.12)' }}>
          <div className="absolute inset-y-0 left-0 origin-left" style={{ width: '100%', transform: `scaleX(${avance})`, background: PINO }} />
          {PASOS.map((_, k) => (
            <span key={k} className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 transition-colors duration-300"
              style={{ left: `${(k / (PASOS.length - 1)) * 100}%`, borderColor: CARBON, background: k <= paso ? CALENDULA : PAPEL }} />
          ))}
        </div>
        <div className="mt-8 grid min-h-0 flex-1 gap-6 lg:grid-cols-12 lg:items-center">
          <div className="min-h-0 lg:col-span-7 overflow-hidden rounded-[56px_4px_4px_4px] bg-white max-h-[46vh] lg:max-h-[60vh] aspect-[4/3] w-full max-w-[720px]">
            <Dibujo k={paso} />
          </div>
          <div className="lg:col-span-5">
            <p className="text-[13px] font-normal uppercase opacity-70">Paso {paso + 1}</p>
            <h3 key={paso} className="mt-2 text-[34px] sm:text-[46px] leading-[1.02] animate-[p321-sube_.5s_ease-out]" style={serif}>{PASOS[paso][0]}</h3>
            <p className="mt-4 max-w-md text-[17px] leading-[1.45] font-normal opacity-80">{PASOS[paso][1]}</p>
            <ol className="mt-8 hidden sm:block space-y-1.5 text-[15px] font-normal">
              {PASOS.map(([t], k) => (
                <li key={t} className="flex items-center gap-3 transition-opacity duration-300" style={{ opacity: k === paso ? 1 : 0.4 }}>
                  <span className="inline-block h-[2px] transition-all duration-300" style={{ width: k === paso ? 32 : 12, background: CARBON }} />
                  {String(k + 1).padStart(2, '0')} · {t}
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  )
}
