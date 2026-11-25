'use client'

// Portada de /aportantes: una escena pegada de ~7 pantallas que avanza con el scroll (mismo patrón que la portada de /cargotectura:
// sticky + progreso del scroll → todo se dibuja desde `p`, de 0 a 1). Letras gigantes que suben por letra y se caen, el cielo pasa de
// noche a amanecer a oro, el edificio sube piso por piso, se encienden las luces y la plata «llega» al dueño. Guion en
// docs/handoff/webs-landings.md. Sin cifras: la ambición va en imagen y palabra, no en números prometidos (regla C).
import { useEffect, useRef, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { EMPRESA } from '@/lib/empresa'

const C = { calendula: '#fcbd1c', cielo: '#a6dfff', brasa: '#dd5000', carbon: '#23212c', papel: '#fdf8ec', pino: '#006434' }
const lim = (v: number) => Math.min(1, Math.max(0, v))
const tramo = (p: number, a: number, b: number) => lim((p - a) / (b - a))
const sale = (v: number) => 1 - Math.pow(1 - v, 3)
const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
/** Color entre paradas [p, #hex], para el cielo, el suelo y el texto. */
function mezclar(paradas: [number, string][], p: number) {
  let i = 0
  while (i < paradas.length - 2 && p > paradas[i + 1][0]) i++
  const [a, ca] = paradas[i], [b, cb] = paradas[i + 1]
  const t = tramo(p, a, b), A = hex(ca), B = hex(cb)
  return `rgb(${A.map((v, k) => Math.round(v + (B[k] - v) * t)).join(',')})`
}
const CIELO_P: [number, string][] = [[0, '#17151f'], [0.3, '#2b2433'], [0.42, '#d98a55'], [0.58, '#f7c95a'], [0.8, '#fdf8ec'], [1, '#fdf8ec']]
const SUELO_P: [number, string][] = [[0, '#25222e'], [0.4, '#3a3036'], [0.6, '#e6d9b8'], [1, '#ece2cb']]
const LOTE_P: [number, string][] = [[0, '#34333a'], [0.4, '#45413f'], [0.6, '#cfe3bf'], [1, '#d6e8c8']]
const TEXTO_P: [number, string][] = [[0, '#ffffff'], [0.4, '#ffffff'], [0.5, '#23212c'], [1, '#23212c']]

const marca = { fontFamily: 'var(--font-bricolage), var(--font-inter), sans-serif', fontWeight: 800 }

/** Palabra gigante: sube letra por letra (entra a→b) y se cae (sale c→d). */
function Gigante({ lineas, p, a, b, c, d, acento = true }: { lineas: string[]; p: number; a: number; b: number; c?: number; d?: number; acento?: boolean }) {
  const n = Math.max(...lineas.map((l) => l.length))
  const tam = `min(${(96 / (n * 0.64)).toFixed(2)}vw, ${Math.round(40 / lineas.length)}svh, 360px)`
  const total = lineas.join('').length
  let k = 0
  if (p < a - 0.01 || (d !== undefined && p > d + 0.01)) return null
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center text-center uppercase leading-[0.9] tracking-[-0.045em]" style={{ ...marca, fontSize: tam }} aria-hidden="true">
      {lineas.map((l, li) => (
        <div key={li} className="overflow-hidden px-[0.04em] pb-[0.08em]" style={{ lineHeight: 0.92 }}>
          {[...l].map((ch, j) => {
            const i = k++
            const ent = sale(tramo(p, a + (i / total) * (b - a) * 0.6, a + (i / total) * (b - a) * 0.6 + (b - a) * 0.4))
            const sal = c !== undefined && d !== undefined ? tramo(p, c + ((total - i) / total) * (d - c) * 0.6, c + ((total - i) / total) * (d - c) * 0.6 + (d - c) * 0.4) : 0
            const ultimo = acento && li === lineas.length - 1 && j === l.length - 1 && /[.?!]/.test(ch)
            return <span key={j} className="inline-block whitespace-pre will-change-transform" style={{ transform: `translateY(${(1 - ent) * 115 + sal * 130}%) rotate(${sal * (i % 2 ? 22 : -22)}deg)`, opacity: 1 - sal, color: ultimo ? C.calendula : undefined }}>{ch}</span>
          })}
        </div>
      ))}
    </div>
  )
}

/** Línea de apoyo bajo la palabra gigante. */
function Apoyo({ p, a, b, c, d, children }: { p: number; a: number; b: number; c?: number; d?: number; children: React.ReactNode }) {
  const v = tramo(p, a, b) * (1 - (c !== undefined && d !== undefined ? tramo(p, c, d) : 0))
  return <p className="absolute inset-x-0 bottom-[1.2svh] mx-auto max-w-[34ch] px-6 text-center text-[17px] sm:text-[22px] leading-[1.3] font-normal" style={{ opacity: v, transform: `translateY(${(1 - v) * 16}px)` }}>{children}</p>
}

const MONEDA = (x: number, y: number, o: number, k: string) => (
  <g key={k} style={{ opacity: o }}>
    <circle cx={x} cy={y} r="13" fill={C.calendula} stroke={C.carbon} strokeWidth="3" />
    <text x={x} y={y + 5} textAnchor="middle" fontSize="15" fontWeight="800" fill={C.carbon}>$</text>
  </g>
)

function Escena({ p }: { p: number }) {
  const pisos = 7
  const sol = sale(tramo(p, 0.36, 0.62))
  const luces = tramo(p, 0.58, 0.7)
  const grua = tramo(p, 0.36, 0.4) * (1 - tramo(p, 0.58, 0.66))
  const dueno = sale(tramo(p, 0.62, 0.74))
  return (
    <svg viewBox="0 0 800 420" className="absolute bottom-0 left-1/2 h-[48svh] w-auto -translate-x-1/2" role="presentation" aria-hidden="true">
      {/* estrellas y sol */}
      {[[60, 40], [150, 90], [240, 30], [330, 70], [470, 36], [560, 96], [690, 50], [750, 110], [110, 150], [610, 20], [420, 110], [30, 110]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 3 ? 1.6 : 2.4} fill="#fff" style={{ opacity: (1 - tramo(p, 0.28, 0.42)) * (0.5 + 0.5 * Math.sin(p * 40 + i)) }} />)}
      <circle cx="640" cy={430 - 320 * sol} r="80" fill={C.calendula} style={{ opacity: 0.22 * tramo(p, 0.34, 0.44) }} />
      <circle cx="640" cy={430 - 320 * sol} r="46" fill={C.calendula} stroke={C.carbon} strokeWidth="3.5" style={{ opacity: tramo(p, 0.34, 0.42) }} />
      {/* suelo y lote */}
      <rect y="360" width="800" height="60" fill={mezclar(SUELO_P, p)} />
      <path d="M0 360 H800" stroke={p < 0.5 ? '#000' : C.carbon} strokeWidth="2.5" opacity=".5" />
      <path d="M40 360 L130 316 H700 L790 360 Z" fill={mezclar(LOTE_P, p)} stroke={p < 0.5 ? '#8a8794' : C.carbon} strokeWidth="3" />
      {/* maleza y letrero: se van cuando arranca la obra */}
      <g style={{ opacity: 1 - tramo(p, 0.3, 0.4) }}>
        {[90, 150, 215, 580, 640, 700].map((x, i) => <path key={x} d={`M${x} 360 q${-3 + Math.sin(p * 30 + i) * 3} -18 -8 -28 M${x} 360 q2 -24 ${3 + Math.sin(p * 24 + i) * 3} -36 M${x} 360 q5 -16 11 -26`} stroke="#6a8a55" strokeWidth="4" strokeLinecap="round" fill="none" />)}
        <path d="M110 360 V270" stroke="#8a8794" strokeWidth="5" strokeLinecap="round" />
        <rect x="76" y="228" width="84" height="48" rx="4" fill="#2b2933" stroke="#8a8794" strokeWidth="3.5" />
        <path d="M90 246 h56 M90 260 h36" stroke="#8a8794" strokeWidth="4" strokeLinecap="round" />
      </g>
      {/* plata que se va: monedas que salen del lote mientras está parado */}
      {[0, 1, 2, 3].map((i) => { const ph = (p * 6 + i * 0.25) % 1; const o = Math.sin(ph * Math.PI) * (1 - tramo(p, 0.15, 0.24)); return MONEDA(420 + 330 * ph, 330 - 40 * ph - 150 * Math.sin(ph * Math.PI), o, `m${i}`) })}
      {/* edificio */}
      {Array.from({ length: pisos }).map((_, i) => {
        const v = sale(tramo(p, 0.38 + i * 0.026, 0.43 + i * 0.026))
        return (
          <g key={i} style={{ transform: `translateY(${(1 - v) * 34}px)`, opacity: v }}>
            <rect x="300" y={326 - i * 34} width="200" height="34" fill={i % 2 ? '#fdf8ec' : '#ffffff'} stroke={C.carbon} strokeWidth="3.5" />
            {[0, 1, 2, 3].map((w) => { const on = luces * (0.55 + 0.45 * Math.sin(w * 2 + i * 3 + p * 9)); return <rect key={w} x={316 + w * 44} y={334 - i * 34} width="26" height="18" fill={on > 0.5 ? C.calendula : C.cielo} stroke={C.carbon} strokeWidth="2.5" /> })}
          </g>
        )
      })}
      <rect x="292" y={326 - pisos * 34 - 6} width="216" height="10" fill={C.brasa} stroke={C.carbon} strokeWidth="3" style={{ opacity: tramo(p, 0.55, 0.6) }} />
      {/* grúa */}
      <g style={{ opacity: grua }}>
        <path d="M570 360 V70 M570 70 H330 M570 70 H640" stroke={C.carbon} strokeWidth="6" strokeLinecap="round" />
        <path d={`M370 70 V${108 + 40 * Math.sin(p * 40)}`} stroke={C.carbon} strokeWidth="3" />
        <rect x="358" y={108 + 40 * Math.sin(p * 40)} width="24" height="16" fill={C.calendula} stroke={C.carbon} strokeWidth="3" />
      </g>
      {/* el dueño y la plata que llega */}
      <g style={{ opacity: dueno, transform: `translateY(${(1 - dueno) * 30}px)` }}>
        <path d="M190 360 l-6 -34 M190 360 l6 -34" stroke={C.carbon} strokeWidth="5" strokeLinecap="round" />
        <rect x="177" y="288" width="26" height="42" rx="8" fill={C.pino} stroke={C.carbon} strokeWidth="3.5" />
        <path d="M177 296 L158 262 M203 296 L222 262" stroke={C.carbon} strokeWidth="5" strokeLinecap="round" />
        <circle cx="190" cy="274" r="12" fill="#e8c4a0" stroke={C.carbon} strokeWidth="3.5" />
      </g>
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const ph = ((p - 0.62) * 5 + i / 6) % 1
        const o = Math.sin(ph * Math.PI) * tramo(p, 0.64, 0.68) * (1 - tramo(p, 0.9, 0.97))
        return MONEDA(400 - 190 * ph, 170 + 130 * ph - 110 * Math.sin(ph * Math.PI), o, `c${i}`)
      })}
    </svg>
  )
}

export default function Portada({ wa }: { wa: string }) {
  const caja = useRef<HTMLElement>(null)
  const [p, setP] = useState(0)
  useEffect(() => {
    let raf = 0
    const medir = () => {
      raf = 0
      const el = caja.current
      if (!el) return
      const r = el.getBoundingClientRect()
      setP(lim(-r.top / Math.max(1, r.height - window.innerHeight)))
    }
    const pedir = () => { if (!raf) raf = requestAnimationFrame(medir) }
    medir()
    window.addEventListener('scroll', pedir, { passive: true })
    window.addEventListener('resize', pedir)
    return () => { window.removeEventListener('scroll', pedir); window.removeEventListener('resize', pedir); cancelAnimationFrame(raf) }
  }, [])

  const texto = mezclar(TEXTO_P, p)
  const fin = tramo(p, 0.9, 0.97)
  return (
    <section id="portada" ref={caja} className="relative h-[720vh]" aria-label="Tu terreno parado puede ser un proyecto">
      <h1 className="sr-only">Tu terreno parado puede ser un proyecto. Tú pones el terreno. Nosotros, todo lo demás.</h1>
      <div className="sticky top-0 h-[100svh] overflow-hidden" style={{ background: mezclar(CIELO_P, p), color: texto }}>
        <header className="absolute inset-x-0 top-0 z-20 flex items-center justify-between px-4 sm:px-8 py-4">
          <span className="text-[22px] tracking-[-0.03em]" style={marca}>{EMPRESA.marca}</span>
          <a href="#como-funciona" className="text-[15px] font-normal underline underline-offset-4">Cómo funciona</a>
        </header>
        {/* Zona de letras: la mitad de arriba */}
        <div className="absolute inset-x-0 top-[9svh] h-[48svh]">
          <Gigante lineas={['PARADO.']} p={p} a={0.01} b={0.09} c={0.17} d={0.22} />
          <Apoyo p={p} a={0.07} b={0.12} c={0.15} d={0.2}>Años pagando predial por un lote vacío.</Apoyo>
          <Gigante lineas={['¿Y SI', 'TRABAJARA?']} p={p} a={0.22} b={0.31} c={0.37} d={0.42} />
          <Gigante lineas={['PROYECTO']} p={p} a={0.42} b={0.5} c={0.57} d={0.61} acento={false} />
          <Apoyo p={p} a={0.48} b={0.53} c={0.56} d={0.6}>321 lo diseña, lo tramita y lo construye.</Apoyo>
          <Gigante lineas={['TU PARTE.']} p={p} a={0.62} b={0.7} c={0.79} d={0.83} />
          <Apoyo p={p} a={0.68} b={0.73} c={0.77} d={0.82}>Unidades terminadas, un porcentaje de las ventas, o las dos.</Apoyo>
          <Gigante lineas={['SOCIO.']} p={p} a={0.83} b={0.9} />
          <p className="absolute inset-x-0 bottom-[1.2svh] mx-auto max-w-[30ch] px-6 text-center text-[19px] sm:text-[26px] leading-[1.25]" style={{ opacity: tramo(p, 0.88, 0.94), fontFamily: 'var(--font-newsreader), Georgia, serif', fontWeight: 400 }}>Tú pones el terreno. Nosotros, todo lo demás.</p>
        </div>
        {/* Escena */}
        <Escena p={p} />
        {/* Llamado final */}
        <div className="absolute inset-x-0 bottom-[3svh] z-10 flex flex-col items-center gap-2 px-4" style={{ opacity: fin, transform: `translateY(${(1 - fin) * 24}px)`, pointerEvents: fin > 0.6 ? 'auto' : 'none' }}>
          <a href={wa} data-origen="Portada · Quiero mi revisión" target="_blank" rel="noopener noreferrer" tabIndex={fin > 0.6 ? 0 : -1}
            className="ap-boton inline-flex min-h-[60px] items-center justify-center gap-2.5 rounded-full px-8 py-4 text-[19px] sm:text-[22px] font-normal shadow-[0_14px_40px_rgba(35,33,44,.35)]" style={{ background: C.calendula, color: C.carbon }}>
            Quiero mi revisión sin costo <ArrowRight size={20} />
          </a>
        </div>
        {/* Pista de scroll */}
        <div className="absolute bottom-[3svh] left-1/2 z-10 -translate-x-1/2 text-[13px] font-normal uppercase tracking-[0.2em]" style={{ opacity: 1 - tramo(p, 0.0, 0.04) }}>Desliza ↓</div>
        {/* Avance */}
        <div className="absolute inset-x-0 top-0 z-30 h-[3px]"><div className="h-full origin-left" style={{ transform: `scaleX(${p})`, background: C.calendula }} /></div>
      </div>
    </section>
  )
}
