'use client'

// «Del terreno botado al proyecto» de /aportantes: la sección se queda fija mientras bajas y cuenta la alianza paso a paso; dentro de cada
// dibujo las cosas se mueven con el scroll (se marca el terreno, se dibuja el plano, las dos piezas se unen, el edificio sube y aparecen las
// tres formas de participar). Mismo patrón y trazo plano que «Cómo trabajamos» de /cargotectura. Sin cifras en los dibujos.
// Si el equipo pide «reducir movimiento», es una lista quieta.
import { useEffect, useRef, useState } from 'react'
import requisitos from '@/data/aportantes-requisitos.json'
import { VideoChip } from './Explicador'

const PINO = '#5f7a00', CARBON = '#15170f', CALENDULA = '#d4ff3a', PAPEL = '#e9e7df', BRASA = '#ff5a00', CIELO = '#a6dfff'
const serif = { fontFamily: 'var(--font-anton), Impact, sans-serif', fontWeight: 400, textTransform: 'uppercase' as const }

const PASOS: [string, string][] = [
  ['Tu terreno hoy', 'Está botado, paga predial y no te rinde. Vender barato no es la única salida: puede entrar a un proyecto sin que lo regales.'],
  ['Lo revisamos contigo', 'Miramos qué permite construir la normativa en tu terreno y qué proyecto le cabe. Es el primer paso y no te cuesta.'],
  ['Nos asociamos', 'Tú pones el terreno; 321 pone el resto. Cómo se reparte se define por escrito y con los números de tu lote, antes de firmar.'],
  ['321 financia, construye y vende', 'Validamos el proyecto, levantamos los fondos, gestionamos el crédito, diseñamos, construimos y vendemos. Tú no manejas la obra.'],
  ['Tú participas de lo que se logra', 'Según lo que acordemos: unidades terminadas, un porcentaje de las ventas o una mezcla de las dos.'],
]

/** Por paso: qué pasa, qué haces tú y qué explicación animada abre. */
const DETALLES: { pasa: string; haces: string; saber: string; saberTexto: string }[] = [
  { pasa: 'Estás pagando predial por un lote que no produce.', haces: 'Nada todavía: solo escribe el número de predio en la precalificación.', saber: 'predio', saberTexto: 'Dónde encuentro mi número de predio' },
  { pasa: 'Consultamos los datos del Municipio: tamaño, zonificación y pisos permitidos.', haces: 'Una videollamada de 20 minutos, sin costo.', saber: 'normativa', saberTexto: 'Qué se puede construir en mi terreno' },
  { pasa: 'Se acuerda cómo recibes tu parte: unidades, porcentaje de ventas o las dos.', haces: 'Lees la propuesta por escrito, con tu abogado.', saber: 'reparto', saberTexto: 'Las tres formas de recibir mi parte' },
  { pasa: '321 levanta los fondos, gestiona el crédito, construye y vende, dentro del fideicomiso.', haces: 'No pones el dinero de la obra ni la manejas.', saber: 'fondos', saberTexto: 'Cómo financiamos el proyecto' },
  { pasa: 'El fideicomiso entrega a cada parte lo acordado.', haces: 'Recibes tu parte, según lo firmado.', saber: 'fideicomiso', saberTexto: 'Cómo me protege el fideicomiso' },
]

const lim = (v: number) => Math.min(1, Math.max(0, v))
const tramo = (p: number, a: number, b: number) => lim((p - a) / (b - a))
const traza = (v: number): React.SVGProps<SVGPathElement> => ({ pathLength: 1, strokeDasharray: 1, strokeDashoffset: 1 - v })
const sale = (v: number) => 1 - Math.pow(1 - v, 3)

/** Terreno visto de lado: un lote plano con el suelo marcado. */
const Suelo = () => (
  <g>
    <rect y="240" width="400" height="60" fill="#ece2cb" />
    <path d="M0 240 H400" stroke={CARBON} strokeWidth="2" />
  </g>
)

/** Mata de pasto. */
const Pasto = ({ x, mece = 0 }: { x: number; mece?: number }) => (
  <g transform={`translate(${x} 240)`}>
    <path d={`M0 0 q${-2 + mece} -14 ${-6 + mece * 2} -22 M0 0 q${1 + mece} -18 ${2 + mece * 2} -28 M0 0 q${3 + mece} -12 ${8 + mece * 2} -20`} stroke="#4a8a3c" strokeWidth="3.5" strokeLinecap="round" fill="none" />
  </g>
)

function Dibujo({ k, p }: { k: number; p: number }) {
  return (
    <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" className="block h-full w-full" role="img" aria-label={PASOS[k][0]}>
      <rect width="400" height="300" fill={k === 4 ? '#f6ecd0' : PAPEL} />
      <Suelo />

      {/* 1 · Tu terreno hoy: pasto que se mece, un letrero y monedas de predial que se van */}
      {k === 0 && (() => {
        const m = Math.sin(p * Math.PI * 6) * 3
        return (
          <g>
            <path d="M40 240 l60 -38 h250 l-20 38 z" fill="#d6e8c8" stroke={CARBON} strokeWidth="3" />
            {[70, 110, 160, 215, 270, 320].map((x, i) => <Pasto key={x} x={x} mece={m * (i % 2 ? 1 : -1)} />)}
            <path d="M60 240 v-70" stroke={CARBON} strokeWidth="4" strokeLinecap="round" />
            <rect x="34" y="132" width="76" height="44" rx="4" fill="#fff" stroke={CARBON} strokeWidth="3.5" />
            <path d="M46 148 h52 M46 160 h34" stroke={CARBON} strokeWidth="4" strokeLinecap="round" opacity=".6" />
            {[0, 1, 2].map((i) => {
              const t = lim((p * 2.4 - i * 0.55) % 1.2)
              return <g key={i} style={{ transform: `translate(${200 + 150 * t}px, ${-30 - 70 * t * (1 - t) * 3 - 30 * t}px)`, opacity: t > 0 && t < 1 ? 1 : 0 }}>
                <circle cx="0" cy="190" r="13" fill={CALENDULA} stroke={CARBON} strokeWidth="3" />
                <text x="0" y="195" textAnchor="middle" fontSize="15" fontWeight="700" fill={CARBON}>$</text>
              </g>
            })}
          </g>
        )
      })()}

      {/* 2 · Lo revisamos: el plano se dibuja sobre el lote y una lupa lo recorre */}
      {k === 1 && (() => {
        const lupa = tramo(p, 0.45, 0.9)
        return (
          <g>
            <path d="M40 240 l60 -38 h250 l-20 38 z" fill="#d6e8c8" stroke={CARBON} strokeWidth="3" />
            <path d="M100 202 L80 240 M150 202 L140 240 M200 202 L200 240 M250 202 L260 240 M300 202 L320 240" stroke={PINO} strokeWidth="2" strokeDasharray="5 5" style={{ opacity: tramo(p, 0, 0.3) * 0.7 }} />
            <path d="M120 232 V150 H260 V232" stroke={CARBON} strokeWidth="4" fill="none" strokeLinejoin="round" {...traza(tramo(p, 0.1, 0.5))} />
            <path d="M120 150 L190 110 L260 150" stroke={BRASA} strokeWidth="4" fill="none" strokeLinejoin="round" {...traza(tramo(p, 0.4, 0.7))} />
            {[150, 190, 230].map((x, i) => <path key={x} d={`M${x} 232 V190 H${x + 18} V232`} stroke={CARBON} strokeWidth="2.5" fill="none" {...traza(tramo(p, 0.5 + i * 0.1, 0.7 + i * 0.1))} />)}
            <g style={{ transform: `translate(${-110 + 200 * lupa}px, ${-20 * Math.sin(lupa * Math.PI)}px)`, opacity: tramo(p, 0.4, 0.5) }}>
              <circle cx="190" cy="190" r="26" fill="rgba(166,223,255,.35)" stroke={CARBON} strokeWidth="5" />
              <path d="M209 209 L236 236" stroke={CARBON} strokeWidth="7" strokeLinecap="round" />
            </g>
          </g>
        )
      })()}

      {/* 3 · Nos asociamos: las dos piezas se acercan y encajan */}
      {k === 2 && (() => {
        const a = sale(tramo(p, 0.05, 0.6)), ok = tramo(p, 0.62, 0.9)
        return (
          <g>
            <g style={{ transform: `translateX(${-90 * (1 - a)}px)` }}>
              <path d="M70 120 h110 v38 a16 16 0 0 1 0 32 v38 h-110 z" fill="#d6e8c8" stroke={CARBON} strokeWidth="4" strokeLinejoin="round" />
              <text x="120" y="182" textAnchor="middle" fontSize="19" fontWeight="700" fill={CARBON}>Tu</text>
              <text x="120" y="204" textAnchor="middle" fontSize="19" fontWeight="700" fill={CARBON}>terreno</text>
            </g>
            <g style={{ transform: `translateX(${90 * (1 - a)}px)` }}>
              <path d="M180 120 h110 v108 h-110 v-38 a16 16 0 0 0 0 -32 z" fill={CALENDULA} stroke={CARBON} strokeWidth="4" strokeLinejoin="round" />
              <text x="240" y="182" textAnchor="middle" fontSize="19" fontWeight="700" fill={CARBON}>Equipo</text>
              <text x="240" y="204" textAnchor="middle" fontSize="19" fontWeight="700" fill={CARBON}>321</text>
            </g>
            <circle cx="180" cy="86" r="22" fill={PINO} stroke={CARBON} strokeWidth="4" style={{ opacity: ok, transform: `scale(${0.5 + 0.5 * sale(ok)})`, transformOrigin: '180px 86px', transformBox: 'view-box' }} />
            <path d="M170 86 l7 8 l14 -17" stroke="#fff" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" {...traza(tramo(p, 0.7, 0.95))} />
          </g>
        )
      })()}

      {/* 4 · 321 construye: el edificio sube piso por piso y la grúa lo acompaña */}
      {k === 3 && (() => {
        const pisos = 4
        return (
          <g>
            <path d="M60 240 l40 -26 h260 l-40 26 z" fill="#d6e8c8" stroke={CARBON} strokeWidth="3" />
            {Array.from({ length: pisos }).map((_, i) => {
              const v = sale(tramo(p, 0.08 + i * 0.2, 0.28 + i * 0.2))
              return (
                <g key={i} style={{ transform: `translateY(${(1 - v) * 28}px)`, opacity: v }}>
                  <rect x="130" y={202 - i * 38} width="120" height="36" fill={i % 2 ? '#fdf8ec' : '#fff'} stroke={CARBON} strokeWidth="3.5" />
                  {[148, 184, 220].map((x) => <rect key={x} x={x} y={210 - i * 38} width="18" height="20" fill={CIELO} stroke={CARBON} strokeWidth="2.5" />)}
                </g>
              )
            })}
            <rect x="124" y={198 - (pisos - 1) * 38 - 8} width="132" height="8" fill={BRASA} stroke={CARBON} strokeWidth="2.5" style={{ opacity: tramo(p, 0.8, 0.95) }} />
            {/* Grúa */}
            <path d="M300 240 V70 M300 70 H190 M300 70 L330 70" stroke={CARBON} strokeWidth="5" strokeLinecap="round" />
            <path d={`M215 70 V${96 + 24 * Math.sin(p * Math.PI * 4)}`} stroke={CARBON} strokeWidth="2.5" />
            <rect x="205" y={96 + 24 * Math.sin(p * Math.PI * 4)} width="20" height="14" fill={CALENDULA} stroke={CARBON} strokeWidth="2.5" />
          </g>
        )
      })()}

      {/* 5 · Tú participas: las tres formas, una a una */}
      {k === 4 && (() => {
        const t = [0, 1, 2].map((i) => sale(tramo(p, 0.05 + i * 0.25, 0.3 + i * 0.25)))
        const tarjeta = (x: number, i: number, children: React.ReactNode, etiqueta: string) => (
          <g style={{ transform: `translateY(${(1 - t[i]) * 40}px)`, opacity: t[i] }}>
            <rect x={x} y="86" width="112" height="140" rx="10" fill="#fff" stroke={CARBON} strokeWidth="3.5" />
            {children}
            <text x={x + 56} y="212" textAnchor="middle" fontSize="14" fontWeight="700" fill={CARBON}>{etiqueta}</text>
          </g>
        )
        return (
          <g>
            {tarjeta(18, 0, <g><path d="M46 170 V130 L74 108 L102 130 V170 Z" fill="#fdf8ec" stroke={CARBON} strokeWidth="3.5" strokeLinejoin="round" /><rect x="66" y="146" width="16" height="24" fill={CALENDULA} stroke={CARBON} strokeWidth="2.5" /></g>, 'Unidades')}
            {tarjeta(144, 1, <g><circle cx="200" cy="140" r="30" fill="#fff" stroke={CARBON} strokeWidth="3.5" /><path d="M200 140 V110 A30 30 0 0 1 226 155 Z" fill={CALENDULA} stroke={CARBON} strokeWidth="3.5" strokeLinejoin="round" /></g>, 'Porcentaje')}
            {tarjeta(270, 2, <g><path d="M300 170 V138 L318 124 L336 138 V170 Z" fill="#fdf8ec" stroke={CARBON} strokeWidth="3" strokeLinejoin="round" /><circle cx="350" cy="152" r="16" fill="#fff" stroke={CARBON} strokeWidth="3" /><path d="M350 152 V136 A16 16 0 0 1 364 160 Z" fill={CALENDULA} stroke={CARBON} strokeWidth="3" /></g>, 'Las dos')}
          </g>
        )
      })()}
    </svg>
  )
}

export default function Recorrido() {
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
      const p = lim(-r.top / recorrido)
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

  const rotulo = `Tu terreno en ${requisitos.zonas}`
  if (quieto) {
    return (
      <section id="como-funciona" className="px-4 sm:px-8 pt-24 sm:pt-32" aria-label="Cómo funciona la alianza">
        <h2 className="text-[38px] sm:text-[56px] leading-[1] tracking-[-0.03em]" style={serif}>Del terreno botado al proyecto</h2>
        <ol className="mt-10 grid gap-10 sm:grid-cols-2 lg:grid-cols-5">
          {PASOS.map(([t, d], k) => (
            <li key={t} className="border-t pt-5" style={{ borderColor: 'rgba(35,33,44,.25)' }}>
              <span className="text-[13px] font-normal uppercase">Paso {k + 1}</span>
              <h3 className="mt-3 text-[28px] leading-[1.05]" style={serif}>{t}</h3>
              <p className="mt-3 text-[16px] leading-[1.45] font-normal opacity-80">{d}</p>
              <p className="mt-2 text-[14px] font-normal opacity-80"><b>Qué pasa:</b> {DETALLES[k].pasa} <b>Tú haces:</b> {DETALLES[k].haces}</p>
            </li>
          ))}
        </ol>
      </section>
    )
  }

  return (
    <section id="como-funciona" ref={caja} className="relative mt-24 sm:mt-32" style={{ height: `${PASOS.length * 120 + 40}vh` }} aria-label="Cómo funciona la alianza">
      <div className="sticky top-0 flex h-[100svh] flex-col justify-center overflow-hidden px-4 sm:px-8 py-8">
        <div className="flex items-end justify-between gap-6">
          <h2 className="text-[30px] sm:text-[52px] leading-[1] tracking-[-0.03em]" style={serif}>Del terreno botado al proyecto</h2>
          <p className="shrink-0 text-[13px] sm:text-[14px] font-normal uppercase opacity-70">Paso {paso + 1} de {PASOS.length}</p>
        </div>
        <div className="relative mt-5 h-[3px] w-full" style={{ background: 'rgba(35,33,44,.12)' }}>
          <div className="absolute inset-y-0 left-0 origin-left" style={{ width: '100%', transform: `scaleX(${avance})`, background: PINO }} />
          {PASOS.map((_, k) => (
            <span key={k} className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 transition-colors duration-300"
              style={{ left: `${(k / (PASOS.length - 1)) * 100}%`, borderColor: CARBON, background: k <= paso ? CALENDULA : PAPEL }} />
          ))}
        </div>
        <div className="mt-5 grid min-h-0 flex-1 content-center gap-5 lg:grid-cols-12 lg:items-center">
          <div className="mx-auto aspect-[4/3] w-[min(100%,calc(34svh*4/3))] overflow-hidden rounded-[28px] border lg:col-span-6 lg:w-[min(100%,calc(62svh*4/3))]" style={{ background: PAPEL, borderColor: 'rgba(21,23,15,.14)' }} aria-label={rotulo}>
            <Dibujo k={paso} p={local} />
          </div>
          <div className="lg:col-span-6">
            <p className="text-[12px] uppercase tracking-[0.16em] opacity-70" style={{ fontFamily: 'var(--font-mono-cine), ui-monospace, monospace' }}>Paso {paso + 1}</p>
            <h3 key={paso} className="mt-1 text-[32px] sm:text-[56px] leading-[0.98] animate-[ap321-sube_.5s_ease-out]" style={serif}>{PASOS[paso][0]}</h3>
            <p className="mt-3 max-w-[52ch] text-[16px] sm:text-[18px] leading-[1.45] font-normal opacity-85">{PASOS[paso][1]}</p>
            <dl key={`d${paso}`} className="mt-4 grid gap-2.5 animate-[ap321-sube_.6s_ease-out] sm:grid-cols-2">
              {[['Qué pasa', DETALLES[paso].pasa], ['Tú haces', DETALLES[paso].haces]].map(([k, v]) => (
                <div key={k} className="rounded-[16px] border p-3.5" style={{ borderColor: 'rgba(21,23,15,.2)', background: 'rgba(255,255,255,.6)' }}>
                  <dt className="text-[11px] uppercase tracking-[0.16em]" style={{ fontFamily: 'var(--font-mono-cine), ui-monospace, monospace', color: PINO }}>{k}</dt>
                  <dd className="mt-1 text-[15px] leading-[1.4] font-normal">{v}</dd>
                </div>
              ))}
            </dl>
            <div key={`v${paso}`} className="mt-4 animate-[ap321-sube_.6s_ease-out]"><VideoChip id={DETALLES[paso].saber} texto={DETALLES[paso].saberTexto} /></div>
          </div>
        </div>
      </div>
    </section>
  )
}
