'use client'

// Portada de /aportantes: escena pegada de ~8 pantallas que avanza con el scroll. Mismo lenguaje que «Del lote al edificio» de la página
// de Byron (#obra): plano isométrico que se arma (lote → retiros → árboles → plataforma → pisos → luz), letra Anton gigante, degradado
// «lava», lima, fondos noche y caqui con curvas de nivel, y al final la cámara se abre y el edificio queda dentro de una ciudad viva.
// Todo se dibuja desde el progreso `p` (0 a 1). Guion en docs/handoff/webs-landings.md. Sin cifras: la ambición va en imagen y palabra (regla C).
import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { EMPRESA } from '@/lib/empresa'

const C = { noche: '#07090d', caqui: '#e9e7df', caquiLinea: '#cfccbf', tinta: '#15170f', lima: '#d4ff3a', hielo: '#e8f3ff', lava: '#ff5a00' }
const ANTON = 'var(--font-anton), Impact, sans-serif'
const MONO = 'var(--font-mono-cine), ui-monospace, monospace'
const lim = (v: number) => Math.min(1, Math.max(0, v))
const tramo = (p: number, a: number, b: number) => lim((p - a) / (b - a))
const sale = (v: number) => 1 - Math.pow(1 - v, 3)
const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
function mezclar(paradas: [number, string][], p: number) {
  let i = 0
  while (i < paradas.length - 2 && p > paradas[i + 1][0]) i++
  const [a, ca] = paradas[i], [b, cb] = paradas[i + 1]
  const t = tramo(p, a, b), A = hex(ca), B = hex(cb)
  return `rgb(${A.map((v, k) => Math.round(v + (B[k] - v) * t)).join(',')})`
}
const FONDO_P: [number, string][] = [[0, '#07090d'], [0.385, '#0d1117'], [0.4, '#e9e7df'], [0.795, '#e9e7df'], [0.815, '#07090d'], [1, '#07090d']]
const TEXTO_P: [number, string][] = [[0, '#e8f3ff'], [0.385, '#e8f3ff'], [0.4, '#15170f'], [0.795, '#15170f'], [0.815, '#e8f3ff'], [1, '#e8f3ff']]
const LAVA: [number, string][] = [[0, '#ff2a00'], [0.5, '#ff7a00'], [1, '#ffc400']]
const hash = (a: number, b = 0) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x) }

/** Palabra gigante en Anton: sube letra por letra (a→b) y se cae (c→d). Color lava que fluye; `tinta` la pinta del color del texto. */
function Gigante({ lineas, p, a, b, c, d, color = 'lava' }: { lineas: string[]; p: number; a: number; b: number; c?: number; d?: number; color?: 'lava' | 'lima' | 'texto' }) {
  const n = Math.max(...lineas.map((l) => l.length))
  const tam = `min(${(96 / (n * 0.47)).toFixed(2)}vw, ${Math.round(47 / lineas.length)}svh, 420px)`
  const total = lineas.join('').length
  if (p < a - 0.01 || (d !== undefined && p > d + 0.01)) return null
  let k = 0
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center text-center uppercase tracking-[-0.01em]" style={{ fontFamily: ANTON, fontSize: tam }} aria-hidden="true">
      {lineas.map((l, li) => (
        <div key={li} className="overflow-hidden px-[0.04em] pb-[0.06em]" style={{ lineHeight: 0.98 }}>
          {[...l].map((ch, j) => {
            const i = k++
            const t0 = a + (i / total) * (b - a) * 0.6
            const ent = sale(tramo(p, t0, t0 + (b - a) * 0.4))
            const s0 = c !== undefined && d !== undefined ? c + ((total - i) / total) * (d - c) * 0.6 : 0
            const sal = c !== undefined && d !== undefined ? tramo(p, s0, s0 + (d - c) * 0.4) : 0
            const q = (i / total + p * 2.2) % 2, f = q > 1 ? 2 - q : q
            const col = color === 'lava' ? mezclar(LAVA, f) : color === 'lima' ? C.lima : undefined
            return <span key={j} className="inline-block whitespace-pre will-change-transform" style={{ transform: `translateY(${(1 - ent) * 118 + sal * 135}%) rotate(${sal * (i % 2 ? 20 : -20)}deg)`, opacity: 1 - sal, color: col, textShadow: color === 'lava' ? '0 0 38px rgba(255,80,0,.4)' : color === 'lima' ? '0 0 40px rgba(190,255,40,.35)' : undefined }}>{ch}</span>
          })}
        </div>
      ))}
    </div>
  )
}

function Apoyo({ p, a, b, c, d, children, mono = false }: { p: number; a: number; b: number; c?: number; d?: number; children: React.ReactNode; mono?: boolean }) {
  const v = tramo(p, a, b) * (1 - (c !== undefined && d !== undefined ? tramo(p, c, d) : 0))
  return <div className="absolute inset-x-0 -bottom-[4svh] flex justify-center px-4" style={{ opacity: v, transform: `translateY(${(1 - v) * 16}px)` }}><p className={`max-w-[40ch] rounded-full px-5 py-2.5 text-center leading-[1.3] ${mono ? 'text-[11px] sm:text-[13px] uppercase tracking-[0.14em]' : 'text-[16px] sm:text-[20px]'}`} style={{ fontFamily: mono ? MONO : undefined, fontWeight: mono ? 600 : 500, background: 'rgba(7,9,13,.88)', color: '#e8f3ff', border: '1px solid rgba(255,90,0,.5)', backdropFilter: 'blur(6px)' }}>{children}</p></div>
}

// ───────── Isométrico ─────────
const S = 32, OX = 500, OY = 520
const P = (x: number, y: number, z = 0): [number, number] => [OX + (x - y) * 0.866 * S, OY + (x + y) * 0.5 * S - z * S]
const pts = (a: [number, number][]) => a.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
type Caja = { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number }
function Caja({ b, top, izq, der, op = 1, trazo = C.tinta, ancho = 1.4 }: { b: Caja; top: string; izq: string; der: string; op?: number; trazo?: string; ancho?: number }) {
  const { x0, x1, y0, y1, z0, z1 } = b
  return (
    <g opacity={op} stroke={trazo} strokeWidth={ancho} strokeLinejoin="round">
      <polygon points={pts([P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)])} fill={izq} />
      <polygon points={pts([P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1), P(x1, y0, z1)])} fill={der} />
      <polygon points={pts([P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)])} fill={top} />
    </g>
  )
}
const Moneda = ({ x, y, o = 1, r = 12 }: { x: number; y: number; o?: number; r?: number }) => (
  <g opacity={o}>
    <ellipse cx={x} cy={y + 4} rx={r} ry={r * 0.5} fill="#b8860b" />
    <ellipse cx={x} cy={y} rx={r} ry={r * 0.5} fill="#ffc400" stroke={C.tinta} strokeWidth="1.6" />
    <text x={x} y={y + 3.5} textAnchor="middle" fontSize={r * 0.8} fontWeight="800" fill={C.tinta} style={{ fontFamily: ANTON }}>$</text>
  </g>
)
function Callout({ x, y, dx, dy, texto, v, oscuro }: { x: number; y: number; dx: number; dy: number; texto: string; v: number; oscuro: boolean }) {
  const c = oscuro ? C.hielo : C.tinta
  const ex = x + dx, ey = y + dy
  return (
    <g opacity={v} style={{ fontFamily: MONO }}>
      <circle cx={x} cy={y} r="4" fill={C.lava} />
      <path d={`M${x} ${y} L${ex} ${ey} h${dx > 0 ? 14 : -14}`} stroke={c} strokeWidth="1.3" fill="none" strokeDasharray="200" strokeDashoffset={200 * (1 - v)} />
      <text x={ex + (dx > 0 ? 20 : -20)} y={ey + 4} textAnchor={dx > 0 ? 'start' : 'end'} fontSize="13" fontWeight="600" letterSpacing="2" fill={c}>{texto}</text>
    </g>
  )
}

const CIUDAD: { cx: number; cy: number; h: number }[] = []
for (const cx of [-13, -7.5, 0, 7.5, 13]) for (const cy of [-13, -7.5, 0, 7.5, 13]) if (cx || cy) CIUDAD.push({ cx, cy, h: 1.2 + hash(cx, cy) * 3.2 })
const ARBOLES: [number, number][] = [[-3.4, -3.4], [-3.4, -1.2], [-3.4, 1.4], [-3.4, 3.4], [3.4, -3.4], [3.4, 3.4], [-1, 3.5], [1.5, 3.5], [-1.2, -3.5], [1.4, -3.5], [3.5, 0.5]]
const PASTO: [number, number][] = [[-3, -2.5], [-2, 2.8], [2.6, -1.4], [2.8, 2.9], [-3.3, 0.2], [0.4, -3.2], [1.9, 1.9], [-1.6, -3.3]]

function Escena({ p, oscuro }: { p: number; oscuro: boolean }) {
  const PISOS = 8, H = 0.95, BASE = 0.7
  const zoom = 1.3 - 0.22 * tramo(p, 0.2, 0.5) - 0.34 * sale(tramo(p, 0.66, 0.88))
  const ciudad = sale(tramo(p, 0.7, 0.86))
  const luces = tramo(p, 0.58, 0.74)
  const noche = tramo(p, 0.78, 0.86)
  const lote = mezclar([[0, '#3a3128'], [0.36, '#4a3f33'], [0.44, '#bfd49a'], [1, '#bfd49a']], p)
  const lado = mezclar([[0, '#241e18'], [0.4, '#6d5f45'], [0.5, '#8a9a6a'], [1, '#8a9a6a']], p)
  const topo = (v: number) => v
  return (
    <svg viewBox="0 0 1000 700" className="absolute bottom-0 left-1/2 h-[68svh] w-auto -translate-x-1/2" role="presentation" aria-hidden="true" style={{ overflow: 'visible' }}>
      <g style={{ transform: `translateY(${-30 * tramo(p, 0.6, 0.9)}px) scale(${zoom})`, transformOrigin: '500px 500px' }}>
        {/* Ciudad: suelo, manzanas de atrás, calles con autos */}
        <g style={{ opacity: ciudad }}>
          <polygon points={pts([P(-17, -17), P(17, -17), P(17, 17), P(-17, 17)])} fill={noche > 0.5 ? '#0d1117' : '#dcd9cd'} stroke={noche > 0.5 ? '#1b2330' : C.caquiLinea} strokeWidth="1.4" />
          {[-10.25, -4.65, 4.65, 10.25].flatMap((v) => [
            <polyline key={`a${v}`} points={pts([P(v, -17), P(v, 17)])} stroke={noche > 0.5 ? '#1f2a38' : '#c4c1b3'} strokeWidth="1.2" strokeDasharray="6 8" fill="none" />,
            <polyline key={`b${v}`} points={pts([P(-17, v), P(17, v)])} stroke={noche > 0.5 ? '#1f2a38' : '#c4c1b3'} strokeWidth="1.2" strokeDasharray="6 8" fill="none" />,
          ])}
          {CIUDAD.filter((m) => m.cx + m.cy < 0).map((m) => <Caja key={`${m.cx}${m.cy}`} b={{ x0: m.cx - 2.2, x1: m.cx + 2.2, y0: m.cy - 2.2, y1: m.cy + 2.2, z0: 0, z1: m.h * ciudad }} top={noche > 0.5 ? '#1a2230' : '#f3f1e8'} izq={noche > 0.5 ? '#111823' : '#e0ddd0'} der={noche > 0.5 ? '#0b121b' : '#c9c5b4'} trazo={noche > 0.5 ? '#2a3648' : C.tinta} ancho={1} />)}
        </g>

        {/* Lote: losa, maleza, cerca, retiros, árboles */}
        <polygon points={pts([P(-4, 4, 0), P(4, 4, 0), P(4, 4, -0.55), P(-4, 4, -0.55)])} fill={lado} stroke={oscuro ? '#000' : C.tinta} strokeWidth="1.4" />
        <polygon points={pts([P(4, -4, 0), P(4, 4, 0), P(4, 4, -0.55), P(4, -4, -0.55)])} fill={lado} stroke={oscuro ? '#000' : C.tinta} strokeWidth="1.4" opacity=".85" />
        <polygon points={pts([P(-4, -4), P(4, -4), P(4, 4), P(-4, 4)])} fill={lote} stroke={oscuro ? '#6b6258' : C.tinta} strokeWidth="1.6" />
        <g style={{ opacity: 1 - tramo(p, 0.3, 0.4) }}>
          {PASTO.map(([x, y], i) => { const [px, py] = P(x, y); const m = Math.sin(p * 30 + i) * 3; return <path key={i} d={`M${px} ${py} q${-3 + m} -14 -7 -22 M${px} ${py} q2 -18 ${3 + m} -28 M${px} ${py} q5 -12 10 -20`} stroke="#8a9a55" strokeWidth="3.4" strokeLinecap="round" fill="none" /> })}
          {[[-4, -4, -4, 4], [-4, 4, 4, 4], [4, -4, 4, 4], [-4, -4, 4, -4]].map(([x0, y0, x1, y1], i) => <polyline key={i} points={pts([P(x0, y0, 0), P(x0, y0, 0.9), P(x1, y1, 0.9), P(x1, y1, 0)])} stroke="#8a7f70" strokeWidth="1.8" fill="none" strokeDasharray="3 5" />)}
        </g>
        <polygon points={pts([P(-3, -3), P(3, -3), P(3, 3), P(-3, 3)])} fill="none" stroke={C.lava} strokeWidth="2" strokeDasharray="8 7" style={{ opacity: tramo(p, 0.3, 0.4) }} />
        {ARBOLES.map(([x, y], i) => {
          const v = sale(tramo(p, 0.36 + i * 0.006, 0.42 + i * 0.006)); const [px, py] = P(x, y)
          return <g key={i} style={{ opacity: v, transform: `translateY(${(1 - v) * -20}px)` }}><path d={`M${px} ${py} v-12`} stroke={C.tinta} strokeWidth="3" /><circle cx={px} cy={py - 22} r={13 + (i % 3) * 2} fill="#7fb24a" stroke={C.tinta} strokeWidth="1.6" /></g>
        })}
        {/* Monedas que se van del lote mientras está botado */}
        {[0, 1, 2, 3, 4].map((i) => { const ph = (p * 7 + i * 0.2) % 1; const [px, py] = P(1 + i * 0.7, 2 - i * 0.5); return <Moneda key={i} x={px + 120 * ph} y={py - 40 - 160 * ph} o={Math.sin(ph * Math.PI) * (1 - tramo(p, 0.16, 0.26))} /> })}

        {/* Edificio */}
        <Caja b={{ x0: -2.6, x1: 2.6, y0: -2.6, y1: 2.6, z0: 0, z1: BASE }} top="#ffffff" izq="#d9d5c6" der="#bdb8a6" op={sale(tramo(p, 0.4, 0.46))} />
        {Array.from({ length: PISOS }).map((_, i) => {
          const v = sale(tramo(p, 0.43 + i * 0.022, 0.48 + i * 0.022))
          const z0 = BASE + i * H, lift = (1 - v) * 2.6
          return (
            <g key={i} style={{ opacity: v }}>
              <Caja b={{ x0: -1.6, x1: 1.6, y0: -1.6, y1: 1.6, z0: z0 + lift, z1: z0 + H + lift }} top="#ffffff" izq="#f4f1e6" der="#cfcab6" />
              {[0, 1, 2, 3].map((w) => {
                const on = luces > hash(i, w) * 0.9 + 0.05; const a = -1.35 + w * 0.7, col = on ? '#ffd23a' : noche > 0.5 ? '#1f2d3d' : '#8fb8d8'
                return (
                  <g key={w} stroke={C.tinta} strokeWidth="0.9" style={{ filter: on && noche > 0.3 ? 'drop-shadow(0 0 5px rgba(255,200,60,.9))' : undefined }}>
                    <polygon points={pts([P(a, 1.6, z0 + 0.25 + lift), P(a + 0.5, 1.6, z0 + 0.25 + lift), P(a + 0.5, 1.6, z0 + 0.7 + lift), P(a, 1.6, z0 + 0.7 + lift)])} fill={col} />
                    <polygon points={pts([P(1.6, a, z0 + 0.25 + lift), P(1.6, a + 0.5, z0 + 0.25 + lift), P(1.6, a + 0.5, z0 + 0.7 + lift), P(1.6, a, z0 + 0.7 + lift)])} fill={col} />
                  </g>
                )
              })}
            </g>
          )
        })}
        {(() => { const v = sale(tramo(p, 0.6, 0.66)); const zt = BASE + PISOS * H; return (
          <g style={{ opacity: v }}>
            <Caja b={{ x0: -1.7, x1: 1.7, y0: -1.7, y1: 1.7, z0: zt, z1: zt + 0.18 }} top={C.lava} izq="#cc3c00" der="#a02f00" />
            <polygon points={pts([P(-1, 1.7, zt + 0.18), P(1, 1.7, zt + 0.18), P(1, 1.7, zt + 1), P(-1, 1.7, zt + 1)])} fill={C.lima} stroke={C.tinta} strokeWidth="1.2" />
            <text x={P(0, 1.7, zt + 0.5)[0]} y={P(0, 1.7, zt + 0.5)[1] + 5} textAnchor="middle" fontSize="17" fill={C.tinta} style={{ fontFamily: ANTON }}>{EMPRESA.marca}</text>
          </g>) })()}
        {/* Grúa */}
        {(() => { const v = tramo(p, 0.4, 0.45) * (1 - tramo(p, 0.58, 0.66)); const [mx, my] = P(2.8, -2.8, 0), [jx] = P(-0.6, -2.8, 0); const hook = 60 + 40 * Math.sin(p * 40); return (
          <g style={{ opacity: v }} stroke={C.tinta} strokeLinecap="round">
            <path d={`M${mx} ${my} V${my - 340}`} strokeWidth="6" /><path d={`M${mx + 70} ${my - 340} H${jx}`} strokeWidth="5" />
            <path d={`M${mx} ${my - 340} L${mx + 70} ${my - 340} M${mx} ${my - 340} L${mx + 18} ${my - 370}`} strokeWidth="4" />
            <path d={`M${jx + 40} ${my - 340} V${my - 340 + hook}`} strokeWidth="2" />
            <rect x={jx + 28} y={my - 340 + hook} width="24" height="16" fill={C.lima} strokeWidth="2.4" />
          </g>) })()}
        {/* Pila de monedas: lo que llega */}
        {(() => { const [bx, by] = P(3.2, 3.2, 0); const n = Math.floor(10 * sale(tramo(p, 0.64, 0.84))); return (
          <g>
            {Array.from({ length: n }).map((_, i) => <Moneda key={i} x={bx + ((i % 3) - 1) * 4} y={by - 8 - i * 7} r={15} />)}
          </g>) })()}
        {[0, 1, 2, 3, 4, 5].map((i) => { const ph = ((p - 0.62) * 5 + i / 6) % 1; const [ax, ay] = P(0, 0, BASE + PISOS * H + 1); const [bx, by] = P(3.2, 3.2, 1.5); const o = Math.sin(ph * Math.PI) * tramo(p, 0.64, 0.68) * (1 - tramo(p, 0.9, 0.97)); return <Moneda key={i} x={ax + (bx - ax) * ph} y={ay + (by - ay) * ph - 90 * Math.sin(ph * Math.PI)} o={o} /> })}

        {/* Ciudad de adelante y autos */}
        <g style={{ opacity: ciudad }}>
          {CIUDAD.filter((m) => m.cx + m.cy >= 0).map((m) => <Caja key={`${m.cx}${m.cy}`} b={{ x0: m.cx - 2.2, x1: m.cx + 2.2, y0: m.cy - 2.2, y1: m.cy + 2.2, z0: 0, z1: m.h * ciudad }} top={noche > 0.5 ? '#1a2230' : '#f3f1e8'} izq={noche > 0.5 ? '#111823' : '#e0ddd0'} der={noche > 0.5 ? '#0b121b' : '#c9c5b4'} trazo={noche > 0.5 ? '#2a3648' : C.tinta} ancho={1} />)}
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const horiz = i % 2 === 0, lane = [4.65, -4.65, 4.65][i >> 1] * (i % 3 === 1 ? -1 : 1), t = ((p * 3 + i * 0.37) % 1) * 30 - 15
            const x = horiz ? t : lane, y = horiz ? lane : t
            return <Caja key={i} b={{ x0: x - 0.55, x1: x + 0.55, y0: y - 0.3, y1: y + 0.3, z0: 0, z1: 0.38 }} top={['#ff5a00', '#d4ff3a', '#e8f3ff'][i % 3]} izq="#333" der="#222" ancho={0.8} />
          })}
        </g>
        {/* Etiquetas técnicas */}
        <g>
          <Callout x={P(0, 0)[0]} y={P(0, 0)[1]} dx={-150} dy={-70} texto="LOTE · SIN USO" v={tramo(p, 0.12, 0.2) * (1 - tramo(p, 0.3, 0.36))} oscuro />
          <Callout x={P(-3, 0)[0]} y={P(-3, 0)[1]} dx={-130} dy={-40} texto="RETIROS Y NORMA" v={tramo(p, 0.34, 0.4) * (1 - tramo(p, 0.46, 0.5))} oscuro={oscuro} />
          <Callout x={P(1.6, 0, 4)[0]} y={P(1.6, 0, 4)[1]} dx={150} dy={-30} texto="ESTRUCTURA" v={tramo(p, 0.46, 0.5) * (1 - tramo(p, 0.56, 0.6))} oscuro={oscuro} />
          <Callout x={P(0, 1.6, 7)[0]} y={P(0, 1.6, 7)[1]} dx={-140} dy={-30} texto="OBRA TERMINADA" v={tramo(p, 0.6, 0.66) * (1 - tramo(p, 0.74, 0.78))} oscuro={oscuro} />
          <Callout x={P(3.2, 3.2, 1)[0]} y={P(3.2, 3.2, 1)[1]} dx={120} dy={-20} texto="TU PARTE" v={tramo(p, 0.7, 0.76)} oscuro />
        </g>
      </g>
    </svg>
  )
}

const ACTOS = ['EL DOLOR', 'EL GIRO', 'LA OBRA', 'EL LOGRO', 'EL CIERRE']

export default function Portada() {
  const caja = useRef<HTMLElement>(null)
  const [p, setP] = useState(0)
  // Al cargar, la primera palabra entra sola (sin tocar el scroll), así la portada nunca arranca vacía.
  const [intro, setIntro] = useState(0)
  useEffect(() => {
    const t0 = performance.now(); let r = 0
    const paso = (t: number) => { const v = Math.min(1, (t - t0) / 1300); setIntro(v); if (v < 1) r = requestAnimationFrame(paso) }
    r = requestAnimationFrame(paso)
    return () => cancelAnimationFrame(r)
  }, [])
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

  // Curvas de nivel (como en la página de Byron): se ven mientras el fondo es caqui.
  const topo = useMemo(() => Array.from({ length: 16 }, (_, i) => {
    const r = 60 + i * 52
    return 'M' + Array.from({ length: 49 }, (_, k) => { const a = (k / 48) * Math.PI * 2; const w = 1 + 0.16 * Math.sin(a * 3 + i * 0.7) + 0.08 * Math.sin(a * 5 - i); return `${(720 + Math.cos(a) * r * 1.5 * w).toFixed(0)},${(550 + Math.sin(a) * r * w).toFixed(0)}` }).join('L') + 'Z'
  }), [])
  const pI = Math.max(p, intro * 0.14)
  const oscuro = p < 0.38 || p > 0.8
  const acto = p < 0.22 ? 0 : p < 0.42 ? 1 : p < 0.62 ? 2 : p < 0.83 ? 3 : 4
  const fin = tramo(p, 0.9, 0.97)
  const verTopo = tramo(p, 0.38, 0.44) * (1 - tramo(p, 0.76, 0.82))
  return (
    <section id="portada" ref={caja} className="relative h-[820vh]" aria-label="¿Terreno botado? Tu terreno puede ser un proyecto">
      <h1 className="sr-only">Tu terreno botado puede ser un proyecto. Tú pones el terreno. Nosotros, todo lo demás.</h1>
      <div className="sticky top-0 h-[100svh] overflow-hidden" style={{ background: mezclar(FONDO_P, p), color: mezclar(TEXTO_P, p) }}>
        <svg aria-hidden viewBox="0 0 1440 1100" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" style={{ opacity: verTopo }}>
          {topo.map((d, i) => <path key={i} d={d} fill="none" stroke={C.caquiLinea} strokeWidth={i % 4 === 0 ? 1.4 : 0.8} />)}
        </svg>
        <header className="absolute inset-x-0 top-0 z-20 flex items-center justify-between px-4 sm:px-8 py-4">
          <span className="text-[26px] leading-none" style={{ fontFamily: ANTON }}>{EMPRESA.marca}</span>
          <span className="flex items-center gap-3"><a href="#fideicomiso" className="rounded-full border px-3 py-1.5 text-[10px] sm:text-[12px] uppercase tracking-[0.14em]" style={{ fontFamily: MONO, borderColor: 'currentColor' }}>Con fideicomiso</a><a href="#como-funciona" className="hidden sm:inline text-[12px] uppercase tracking-[0.16em] underline underline-offset-4" style={{ fontFamily: MONO }}>Cómo funciona</a></span>
        </header>
        <Escena p={p} oscuro={oscuro} />
        {/* Velo: las letras siempre se leen, aunque el edificio y la ciudad suban por detrás */}
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[62svh]" style={{ background: `linear-gradient(to bottom, ${mezclar(FONDO_P, p)} 0%, ${mezclar(FONDO_P, p)} 55%, transparent 100%)` }} />
        {/* Zona de letras */}
        <div className="pointer-events-none absolute inset-x-0 top-[11svh] h-[40svh] sm:top-[8svh] sm:h-[48svh]">
          <Gigante lineas={['¿TERRENO', 'BOTADO?']} p={pI} a={0.01} b={0.1} c={0.17} d={0.23} />
          <Apoyo p={pI} a={0.08} b={0.13} c={0.15} d={0.2}>Años pagando predial por un lote vacío.</Apoyo>
          <Gigante lineas={['¿Y SI TRABAJARA', 'PARA TI?']} p={p} a={0.23} b={0.31} c={0.36} d={0.41} />
          <Gigante lineas={['PROYECTO']} p={p} a={0.42} b={0.5} c={0.57} d={0.61} color="texto" />
          <Apoyo p={p} a={0.49} b={0.53} c={0.56} d={0.6} mono>321 levanta los fondos · construye · vende</Apoyo>
          <Gigante lineas={['TU PARTE.']} p={p} a={0.62} b={0.7} c={0.76} d={0.8} />
          <Apoyo p={p} a={0.68} b={0.73} c={0.76} d={0.8} mono>Unidades · % de ventas · o las dos · siempre con fideicomiso</Apoyo>
          <Gigante lineas={['SOCIO.']} p={p} a={0.82} b={0.9} color="lima" />
          <div className="absolute inset-x-0 -bottom-[4svh] flex justify-center px-4" style={{ opacity: tramo(p, 0.88, 0.94) }}>
            <p className="max-w-[34ch] rounded-[22px] px-5 py-3 text-center text-[17px] sm:text-[22px] leading-[1.25]" style={{ fontFamily: 'var(--font-serif-cine), var(--font-newsreader), Georgia, serif', background: 'rgba(7,9,13,.88)', border: '1px solid rgba(255,90,0,.5)', color: '#e8f3ff', backdropFilter: 'blur(6px)' }}>Tú pones el terreno. Nosotros, todo lo demás. Todo, dentro de un fideicomiso.</p>
          </div>
        </div>
        {/* Llamado final */}
        <div className="absolute inset-x-0 bottom-[3svh] z-10 flex flex-col items-center gap-2 px-4" style={{ opacity: fin, transform: `translateY(${(1 - fin) * 24}px)`, pointerEvents: fin > 0.6 ? 'auto' : 'none' }}>
          <a href="#califica" tabIndex={fin > 0.6 ? 0 : -1}
            className="pp-lava ap-boton inline-flex min-h-[60px] items-center justify-center gap-2.5 rounded-full px-8 py-4 text-[18px] sm:text-[22px] uppercase tracking-[0.04em]" style={{ fontFamily: ANTON, color: '#140600' }}>
            Revisar mi terreno <ArrowRight size={20} />
          </a>
        </div>
        {/* Acto y avance */}
        <div className="absolute bottom-[3svh] left-4 sm:left-8 z-10 text-[11px] uppercase tracking-[0.18em]" style={{ fontFamily: MONO, opacity: 1 - fin }}>
          <span style={{ color: C.lava }}>0{acto + 1}</span> / 05 · {ACTOS[acto]}
        </div>
        <div className="absolute bottom-[3svh] right-4 sm:right-8 z-10 text-[11px] uppercase tracking-[0.18em]" style={{ fontFamily: MONO, opacity: (1 - tramo(p, 0, 0.04)) * 0.9 }}>Desliza ↓</div>
        <div className="absolute inset-x-0 top-0 z-30 h-[3px]"><div className="h-full origin-left pp-lava" style={{ transform: `scaleX(${p})` }} /></div>
      </div>
    </section>
  )
}
