'use client'

// «Cómo trabajamos» de /cargotectura: la sección se queda fija mientras bajas y cuenta la historia paso a paso; dentro de
// cada dibujo las cosas se mueven con el scroll (el globo se escribe, el plano se dibuja y aparece el precio, se corta
// el acero con chispas, se encienden las luces y llegan los huéspedes, y al final el calendario se llena de reservas y
// el dinero llega al dueño). Mismo trazo plano de la portada. Si el equipo
// pide «reducir movimiento», es una lista quieta.
import { useEffect, useRef, useState } from 'react'

const PINO = '#006434', CARBON = '#23212c', CALENDULA = '#fcbd1c', MADERA = '#b98350', CUERPO = '#1d2a24', PAPEL = '#fdf8ec'
const serif = { fontFamily: 'var(--font-newsreader), Georgia, serif', fontWeight: 300 }

const PASOS: [string, string][] = [
  ['Nos cuentas tu idea', 'Dónde está tu terreno, para qué lo quieres y cuánto quieres invertir. Si aún no tienes terreno, también te ayudamos a elegirlo.'],
  ['Diseño y cotización', 'Te mostramos el diseño, el precio por metro cuadrado y los tiempos antes de empezar la obra.'],
  ['Construimos en tu terreno', 'Compramos el contenedor más conveniente para tu ciudad, le damos una segunda vida y terminamos la obra en tu terreno en semanas: solo plintos, sin cimientos corridos, mucho menos hormigón y escombro.'],
  ['Te lo entregamos listo', 'Llaves en mano: luces, agua caliente, internet y cada detalle funcionando el día que llegas.'],
  ['Lo administramos y tú solo recibes el dinero', 'Publicamos tus suites, atendemos a los huéspedes, limpiamos y damos mantenimiento. Tú recibes el depósito cada mes.'],
]

const lim = (v: number) => Math.min(1, Math.max(0, v))
/** Avance de un tramo [a, b] del paso: 0 antes, 1 después. */
const tramo = (p: number, a: number, b: number) => lim((p - a) / (b - a))
/** Trazo que se dibuja solo: con pathLength 1, el avance va de 0 (nada) a 1 (completo). */
const traza = (v: number): React.SVGProps<SVGPathElement> => ({ pathLength: 1, strokeDasharray: 1, strokeDashoffset: 1 - v })
const sale = (v: number) => 1 - Math.pow(1 - v, 3)
const rebota = (v: number) => {
  const n = 7.5625, d = 2.75
  if (v < 1 / d) return n * v * v
  if (v < 2 / d) return n * (v -= 1.5 / d) * v + 0.75
  if (v < 2.5 / d) return n * (v -= 2.25 / d) * v + 0.9375
  return n * (v -= 2.625 / d) * v + 0.984375
}

/** Persona en trazo plano (casco opcional), parada en (x, y = pies). */
function Persona({ x, y, color = '#2f5d8a', casco = false, maleta = false, paso = 0 }: { x: number; y: number; color?: string; casco?: boolean; maleta?: boolean; paso?: number }) {
  const pierna = Math.sin(paso * Math.PI * 6) * 6
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d={`M0 -26 L${-4 + pierna} 0 M0 -26 L${4 - pierna} 0`} stroke={CARBON} strokeWidth="4" strokeLinecap="round" />
      <rect x="-8" y="-52" width="16" height="28" rx="6" fill={color} stroke={CARBON} strokeWidth="3" />
      <circle cx="0" cy="-60" r="8" fill="#e8c4a0" stroke={CARBON} strokeWidth="3" />
      {casco && <path d="M-10 -62 a10 9 0 0 1 20 0 z" fill={CALENDULA} stroke={CARBON} strokeWidth="2.5" />}
      {maleta && <g><rect x="10" y="-22" width="16" height="20" rx="3" fill="#c96f3b" stroke={CARBON} strokeWidth="2.5" /><path d="M14 -22 v-5 h8 v5" stroke={CARBON} strokeWidth="2" fill="none" /></g>}
    </g>
  )
}

/** Dibujo de cada paso, en un lienzo de 400 × 300, movido por el avance del scroll dentro del paso (p de 0 a 1). */
function Dibujo({ k, p }: { k: number; p: number }) {
  return (
    <svg viewBox="0 0 400 300" className="block h-full w-full" role="img" aria-label={PASOS[k][0]}>
      <rect width="400" height="300" fill={k === 3 ? `rgb(${Math.round(253 - 220 * tramo(p, 0.05, 0.35))},${Math.round(248 - 222 * tramo(p, 0.05, 0.35))},${Math.round(236 - 199 * tramo(p, 0.05, 0.35))})` : PAPEL} />
      <rect y="240" width="400" height="60" fill="#ece2cb" />
      <path d="M0 240 H400" stroke={CARBON} strokeWidth="2" />

      {/* 1 · La idea: el globo se escribe solo y el terreno se marca */}
      {k === 0 && (() => {
        const g = sale(tramo(p, 0, 0.15)), pin = tramo(p, 0.6, 0.8), ter = tramo(p, 0.5, 0.62)
        return (
          <g>
            <g style={{ transform: `scale(${g})`, transformOrigin: '90px 180px', transformBox: 'view-box' }}>
              <path d="M60 60 h170 a18 18 0 0 1 18 18 v60 a18 18 0 0 1 -18 18 h-110 l-30 26 v-26 h-30 a18 18 0 0 1 -18 -18 v-60 a18 18 0 0 1 18 -18 z" fill="#fff" stroke={CARBON} strokeWidth="4" />
              {[[90, 205], [110, 175], [130, 140]].map(([y, x2], i) => (
                <path key={y} d={`M84 ${y} H${x2}`} stroke={CARBON} strokeWidth="5" strokeLinecap="round" opacity=".75" {...traza(tramo(p, 0.15 + i * 0.12, 0.27 + i * 0.12))} />
              ))}
              {/* Cursor que escribe */}
              {p > 0.15 && p < 0.52 && <rect x={84 + (p < 0.27 ? 121 * tramo(p, 0.15, 0.27) : p < 0.39 ? 91 * tramo(p, 0.27, 0.39) : 56 * tramo(p, 0.39, 0.51))} y={p < 0.27 ? 82 : p < 0.39 ? 102 : 122} width="3" height="16" fill={PINO} />}
            </g>
            <path d="M250 240 l40 -26 h70 l-30 26 z" fill="#c9e0c4" stroke={CARBON} strokeWidth="3" style={{ opacity: ter }} />
            <path d="M262 236 l30 -18 h56" stroke={PINO} strokeWidth="3" strokeDasharray="6 5" fill="none" {...{ opacity: ter }} />
            <g style={{ transform: `translateY(${-140 * (1 - rebota(pin))}px)`, opacity: pin > 0 ? 1 : 0 }}>
              <path d="M310 150 a22 22 0 0 1 22 22 c0 18 -22 40 -22 40 s-22 -22 -22 -40 a22 22 0 0 1 22 -22 z" fill={CALENDULA} stroke={CARBON} strokeWidth="4" />
              <circle cx="310" cy="172" r="7" fill={CARBON} />
            </g>
            <Persona x={70} y={240} color={PINO} paso={0} />
          </g>
        )
      })()}

      {/* 2 · Diseño y cotización: el plano se dibuja línea por línea y aparece el precio */}
      {k === 1 && (() => {
        const hoja = sale(tramo(p, 0, 0.12)), eti = sale(tramo(p, 0.66, 0.84))
        const lapiz = tramo(p, 0.14, 0.62)
        return (
          <g>
            <g style={{ opacity: hoja, transform: `translateY(${20 * (1 - hoja)}px)` }}>
              <rect x="40" y="44" width="230" height="170" rx="6" fill="#2f5d8a" stroke={CARBON} strokeWidth="4" />
              {Array.from({ length: 10 }, (_, i) => <path key={i} d={`M${40 + i * 23} 44 V214`} stroke="#3d6f9e" strokeWidth="1" />)}
            </g>
            <path d="M68 78 H242 V180 H68 Z" stroke="#fff" strokeWidth="3.5" fill="none" {...traza(tramo(p, 0.14, 0.32))} />
            <path d="M160 78 V180" stroke="#fff" strokeWidth="2.5" fill="none" {...traza(tramo(p, 0.32, 0.4))} />
            <path d="M68 128 H160" stroke="#fff" strokeWidth="2.5" fill="none" {...traza(tramo(p, 0.4, 0.47))} />
            <path d="M190 180 a26 26 0 0 1 26 -26" stroke="#fff" strokeWidth="2" fill="none" {...traza(tramo(p, 0.47, 0.53))} />
            <path d="M178 96 h44 v30 h-44 z M84 146 h56 v22 h-56 z" stroke="#fff" strokeWidth="2" fill="none" {...traza(tramo(p, 0.53, 0.62))} />
            {/* Lápiz que recorre el plano */}
            {lapiz > 0 && lapiz < 1 && (
              <g transform={`translate(${68 + 174 * (lapiz < 0.5 ? lapiz * 2 : 1 - (lapiz - 0.5) * 2)} ${78 + 102 * lapiz}) rotate(35)`}>
                <rect x="-4" y="-46" width="8" height="40" fill={CALENDULA} stroke={CARBON} strokeWidth="2" />
                <path d="M-4 -6 L0 4 L4 -6 z" fill="#e8c4a0" stroke={CARBON} strokeWidth="2" />
              </g>
            )}
            <g style={{ opacity: eti, transform: `translate(${60 * (1 - eti)}px, 0) rotate(${-12 * eti}deg)`, transformOrigin: '320px 140px', transformBox: 'view-box' }}>
              <path d="M280 110 h80 v60 h-80 l-22 -30 z" fill={CALENDULA} stroke={CARBON} strokeWidth="4" />
              <circle cx="276" cy="140" r="5" fill={CARBON} />
              <path d="M298 132 h44" stroke={CARBON} strokeWidth="5" strokeLinecap="round" {...traza(tramo(p, 0.8, 0.88))} />
              <path d="M298 150 h30" stroke={CARBON} strokeWidth="5" strokeLinecap="round" {...traza(tramo(p, 0.86, 0.94))} />
            </g>
          </g>
        )
      })()}

      {/* 3 · Obra en el terreno: bases, la grúa lo baja y se corta el acero con chispas */}
      {k === 2 && (() => {
        const bases = tramo(p, 0, 0.12), baja = sale(tramo(p, 0.1, 0.38)), gente = tramo(p, 0.34, 0.44)
        const corte = tramo(p, 0.46, 0.76), vidrio = tramo(p, 0.76, 0.92)
        const yC = -120 * (1 - baja)
        const borde = 100 + 120 * corte
        return (
          <g>
            <g style={{ opacity: 1 - tramo(p, 0.4, 0.5) }}>
              <rect x="336" y="20" width="14" height="220" fill="none" stroke={CARBON} strokeWidth="4" />
              <path d="M40 26 H366" stroke={CARBON} strokeWidth="8" strokeLinecap="round" />
              <path d={`M190 30 V${96 + yC}`} stroke={CARBON} strokeWidth="3" />
            </g>
            {[96, 176, 256].map((x, i) => <rect key={x} x={x} y={240 - 10 * sale(tramo(bases, i * 0.25, i * 0.25 + 0.5))} width="28" height={10 * sale(tramo(bases, i * 0.25, i * 0.25 + 0.5))} fill="#8a8794" stroke={CARBON} strokeWidth="2" />)}
            <g transform={`translate(0 ${yC})`}>
              <rect x="90" y="150" width="200" height="80" rx="3" fill={PINO} stroke={CARBON} strokeWidth="4" />
              {Array.from({ length: 9 }, (_, i) => <rect key={i} x={100 + i * 21} y="158" width="6" height="64" fill="#0b7a45" />)}
              {/* Hueco que se abre al cortar y el vidrio que entra */}
              <rect x="100" y="160" width={borde - 100} height="60" fill={vidrio > 0 ? `rgba(255,231,168,${0.4 + 0.6 * vidrio})` : '#1d2a24'} />
              {corte > 0 && <path d={`M${borde} 160 V220`} stroke={CALENDULA} strokeWidth="3" />}
              {vidrio > 0 && [1, 2].map((i) => <path key={i} d={`M${100 + 40 * i} 160 V220`} stroke={CARBON} strokeWidth="2.5" style={{ opacity: vidrio }} />)}
            </g>
            {/* Chispas en el borde del corte */}
            {corte > 0 && corte < 1 && Array.from({ length: 8 }, (_, i) => {
              const a = (i * 47 + Math.round(p * 300) * 13) % 360, l = 8 + ((i * 7 + Math.round(p * 500)) % 12)
              const r = (a * Math.PI) / 180
              return <path key={i} d={`M${borde} ${190 + ((i * 11) % 30) - 15} l${Math.cos(r) * l} ${Math.sin(r) * l}`} stroke={i % 2 ? CALENDULA : '#ff8a3d'} strokeWidth="2.5" strokeLinecap="round" />
            })}
            <g style={{ opacity: gente }}>
              <Persona x={Math.min(borde + 18, 316)} y={240} color="#c96f3b" casco paso={corte} />
              <Persona x={60} y={240} color="#2f5d8a" casco paso={0} />
            </g>
          </g>
        )
      })()}

      {/* 4 · Entrega: cae la tarde, se encienden las luces, llegan los huéspedes con la llave */}
      {k === 3 && (() => {
        const luz = tramo(p, 0.2, 0.4), llave = sale(tramo(p, 0.4, 0.6)), llegan = tramo(p, 0.55, 0.95)
        return (
          <g>
            {Array.from({ length: 7 }, (_, i) => <circle key={i} cx={30 + i * 55} cy={30 + ((i * 37) % 60)} r="1.8" fill={PAPEL} opacity={tramo(p, 0.15, 0.35)} />)}
            <ellipse cx="185" cy="244" rx="160" ry="14" fill="#ffd27a" opacity={0.6 * luz} />
            <rect x="60" y="120" width="250" height="110" rx="3" fill={CUERPO} stroke={CARBON} strokeWidth="4" />
            <rect x="52" y="112" width="266" height="10" fill={CARBON} />
            <path d="M60 126 H310" stroke={CALENDULA} strokeWidth="3" opacity={luz} />
            <rect x="72" y="132" width="140" height="90" fill={`rgb(${Math.round(80 + 175 * luz)},${Math.round(90 + 120 * luz)},${Math.round(90 + 32 * luz)})`} stroke={CARBON} strokeWidth="3" />
            {[1, 2].map((i) => <path key={i} d={`M${72 + 46.6 * i} 132 V222`} stroke={CARBON} strokeWidth="2.5" />)}
            <path d="M120 150 v14 m-10 0 h20 l-4 8 h-12 z" stroke={CARBON} strokeWidth="2" fill={CALENDULA} opacity={luz} />
            <rect x="235" y="120" width="75" height="110" fill={MADERA} />
            {Array.from({ length: 6 }, (_, i) => <path key={i} d={`M${242 + i * 12} 122 V228`} stroke="#8f6238" strokeWidth="3" />)}
            <rect x="60" y="230" width="250" height="10" fill="#8a8794" />
            {/* La llave pasa a manos del dueño */}
            <g transform={`translate(${380 - 150 * llave} ${70 + 40 * llave}) rotate(${-25 + 25 * llave})`} opacity={tramo(p, 0.38, 0.42)}>
              <circle cx="0" cy="0" r="12" fill="none" stroke={CALENDULA} strokeWidth="5" />
              <path d="M12 0 H40 M32 0 v9 M24 0 v7" stroke={CALENDULA} strokeWidth="5" strokeLinecap="round" />
            </g>
            {/* Huéspedes que llegan con maleta */}
            <g opacity={llegan > 0 ? 1 : 0}>
              <Persona x={420 - 90 * llegan} y={244} color={CALENDULA} maleta paso={llegan} />
              <Persona x={450 - 90 * llegan} y={244} color="#7a6fa3" paso={llegan + 0.1} />
            </g>
          </g>
        )
      })()}

      {/* 5 · Lo administramos: el calendario se llena de reservas, llega el aviso del depósito y la plata entra a la billetera */}
      {k === 4 && (() => {
        const cal = sale(tramo(p, 0, 0.1)), tel = sale(tramo(p, 0.46, 0.58)), aviso = sale(tramo(p, 0.56, 0.66))
        const libres = new Set([3, 9, 16, 22])
        return (
          <g>
            <g style={{ opacity: cal, transform: `translateY(${20 * (1 - cal)}px)` }}>
              <rect x="26" y="44" width="200" height="176" rx="10" fill="#fff" stroke={CARBON} strokeWidth="4" />
              <path d="M26 54 a10 10 0 0 1 10 -10 h180 a10 10 0 0 1 10 10 v22 h-200 z" fill={PINO} stroke={CARBON} strokeWidth="4" />
              {[62, 190].map((x) => <path key={x} d={`M${x} 34 v20`} stroke={CARBON} strokeWidth="5" strokeLinecap="round" />)}
              {Array.from({ length: 28 }, (_, i) => {
                const c = i % 7, f = Math.floor(i / 7)
                const llena = !libres.has(i) && p > 0.08 + i * 0.012
                return <rect key={i} x={38 + c * 26} y={86 + f * 32} width="20" height="24" rx="4" fill={llena ? CALENDULA : '#efe8d8'} stroke={CARBON} strokeWidth="2" style={{ transition: 'fill .25s' }} />
              })}
            </g>
            {/* Teléfono con el aviso del depósito */}
            <g style={{ opacity: tel, transform: `translateY(${40 * (1 - tel)}px)` }}>
              <rect x="250" y="40" width="96" height="170" rx="14" fill={CARBON} />
              <rect x="257" y="52" width="82" height="146" rx="8" fill="#f2ecdf" />
              <g style={{ opacity: aviso, transform: `translateY(${-14 * (1 - aviso)}px)` }}>
                <rect x="262" y="62" width="72" height="40" rx="8" fill="#fff" stroke={PINO} strokeWidth="2.5" />
                <circle cx="275" cy="82" r="7" fill={PINO} />
                <path d="M272 82 l3 3 l5 -6" stroke="#fff" strokeWidth="2" fill="none" />
                <path d="M287 76 h38 M287 88 h26" stroke={CARBON} strokeWidth="4" strokeLinecap="round" />
              </g>
            </g>
            {/* Billetes que vuelan a la billetera */}
            <rect x="292" y="196" width="88" height="44" rx="8" fill="#6b4a2b" stroke={CARBON} strokeWidth="4" />
            <rect x="352" y="208" width="28" height="20" rx="4" fill="#8f6238" stroke={CARBON} strokeWidth="2.5" />
            {[0, 1, 2, 3].map((i) => {
              const v = sale(tramo(p, 0.64 + i * 0.07, 0.78 + i * 0.07))
              if (v <= 0) return null
              const x = 300 - 10 * (1 - v) + i * 4, y = 120 + 78 * v
              return (
                <g key={i} transform={`translate(${x} ${y}) rotate(${-20 + 20 * v + i * 3})`} opacity={v < 1 ? 1 : 0.95}>
                  <rect x="0" y="0" width="54" height="26" rx="3" fill="#6fbf73" stroke={CARBON} strokeWidth="2.5" />
                  <circle cx="27" cy="13" r="6" fill="none" stroke={CARBON} strokeWidth="2" />
                </g>
              )
            })}
          </g>
        )
      })()}
    </svg>
  )
}

export default function ComoTrabajamos() {
  const caja = useRef<HTMLElement>(null)
  const [paso, setPaso] = useState(0)
  const [avance, setAvance] = useState(0)
  const [local, setLocal] = useState(0)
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
      const n = Math.min(PASOS.length - 1, Math.floor(p * PASOS.length * 0.999))
      setPaso(n)
      setLocal(lim(p * PASOS.length - n))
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
        <ol className="mt-12 grid gap-12 sm:grid-cols-2 lg:grid-cols-5">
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
    <section ref={caja} className="relative mt-28 sm:mt-36" style={{ height: `${PASOS.length * 120 + 40}vh` }} aria-label="Cómo trabajamos">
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
            <Dibujo k={paso} p={local} />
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
