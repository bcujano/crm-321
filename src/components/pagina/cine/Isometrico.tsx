// «Del lote al edificio» en dibujo isométrico de línea (estilo plano de arquitecto, como el resto del capítulo claro).
// Solo dibuja: cada pieza lleva data-iso y el tema la anima con el scroll: el lote se traza, aparecen los retiros, crecen los
// árboles, el edificio sube piso a piso y se encienden las ventanas. Al final la vista se abre (data-iso="camara") y se arma
// la ciudad alrededor, en la misma perspectiva: calles, cuadras, parque, río con puente, y la vida (autos, bicis, personas,
// semáforos) que se mueve sola con animaciones SVG.
import { CINE as C } from './colores'

type P = [number, number]
const S = 10 // unidades por metro
const iso = (x: number, y: number, z = 0): P => [(x - y) * 0.866 * S, ((x + y) * 0.5 - z) * S]
const ruta = (pts: P[]) => pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ') + ' Z'
const linea = (pts: P[]) => pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ')
const caja = (x0: number, y0: number, x1: number, y1: number, z = 0): P[] => [iso(x0, y0, z), iso(x1, y0, z), iso(x1, y1, z), iso(x0, y1, z)]

const LOTE: P[] = [[-11, -14], [12, -12.5], [13.5, 9], [4, 15], [-12.5, 12]]
const CX = LOTE.reduce((s, p) => s + p[0], 0) / LOTE.length, CY = LOTE.reduce((s, p) => s + p[1], 0) / LOTE.length
const encoger = (k: number): P[] => LOTE.map(([x, y]) => [CX + (x - CX) * k, CY + (y - CY) * k])
const RETIRO = encoger(0.74)
const PLANTA = encoger(0.6)
const PISOS = 9, ALTO = 3

// Árboles del lote: dentro, en los retiros (jardín), y en la vereda. Posiciones fijas.
const ARBOLES: { x: number; y: number; r: number }[] = [
  { x: -8, y: -10, r: 2.2 }, { x: 9, y: -9.5, r: 1.8 }, { x: 10.5, y: 5, r: 2.4 }, { x: -9, y: 8.5, r: 2 }, { x: 2, y: 12, r: 1.6 },
  { x: -17, y: -4, r: 2.6 }, { x: -15, y: 10, r: 2.1 }, { x: 18, y: -6, r: 2.3 }, { x: 18, y: 8, r: 2.4 }, { x: 8, y: 18, r: 2.2 },
  { x: -6, y: 18, r: 2.5 }, { x: -2, y: -18, r: 2 }, { x: 14, y: -17, r: 1.9 }, { x: -17, y: -15, r: 2.4 },
]

/* ── La ciudad: cuadrícula de calles alrededor de la cuadra del lote ── */
const CALLES = [-104, -62, -22, 22, 62, 104] // ejes de calle (x e y), ancho 8 m
const ANCHO_CALLE = 8
const RIO_Y = 132 // el río corre a lo largo del borde de abajo, con un puente en la calle x = -22
const azar = (() => { let a = 321; return () => { a = (a * 16807) % 2147483647; return a / 2147483647 } })()
type Volumen = { x0: number; y0: number; x1: number; y1: number; h: number; tono: number }
type Cuadra = { cx: number; cy: number; tipo: 'edificios' | 'parque' | 'lote' }
const CUADRAS: Cuadra[] = []
for (let i = 0; i < CALLES.length - 1; i++) for (let j = 0; j < CALLES.length - 1; j++) {
  const cx = (CALLES[i] + CALLES[i + 1]) / 2, cy = (CALLES[j] + CALLES[j + 1]) / 2
  const tipo = cx === 0 && cy === 0 ? 'lote' : (cx === -42 && cy === 42) || (cx === 83 && cy === -83) ? 'parque' : 'edificios'
  CUADRAS.push({ cx, cy, tipo })
}
const VOLUMENES: Volumen[] = []
for (const q of CUADRAS) {
  if (q.tipo !== 'edificios') continue
  const half = (q.cx === 0 || q.cy === 0 ? 40 : 38) / 2 - 3
  // Dos o tres edificios por cuadra, de alturas distintas.
  const n = 2 + Math.floor(azar() * 2)
  for (let k = 0; k < n; k++) {
    const w = 9 + azar() * 7, d = 9 + azar() * 7
    const ox = (k % 2 ? 1 : -1) * (half - w / 2 - azar() * 3), oy = (k < 2 ? -1 : 1) * (half - d / 2 - azar() * 3) * (n === 2 && k === 1 ? -1 : 1)
    VOLUMENES.push({ x0: q.cx + ox - w / 2, y0: q.cy + oy - d / 2, x1: q.cx + ox + w / 2, y1: q.cy + oy + d / 2, h: 6 + Math.floor(azar() * 9) * 3, tono: k % 3 })
  }
}
const PARQUE_ARBOLES = CUADRAS.filter((q) => q.tipo === 'parque').flatMap((q) => Array.from({ length: 9 }, (_, k) => ({ x: q.cx - 12 + (k % 3) * 12 + (azar() - 0.5) * 4, y: q.cy - 12 + Math.floor(k / 3) * 12 + (azar() - 0.5) * 4, r: 1.8 + azar() * 1.2 })))
const VEREDA_ARBOLES = CALLES.slice(1, -1).flatMap((c, i) => [-80, -40, 40, 80].map((t, k) => ({ x: c + 6.5, y: t + ((i + k) % 2 ? 6 : -6), r: 1.5 + azar() })))

function Arbol({ x, y, r, ciudad }: { x: number; y: number; r: number; ciudad?: boolean }) {
  const [bx, by] = iso(x, y), [cx, cy] = iso(x, y, 3.2 + r * 0.6)
  const R = r * S * 0.8
  return (
    <g data-iso={ciudad ? 'arbol-ciudad' : 'arbol'} style={{ transformBox: 'fill-box', transformOrigin: '50% 100%' }}>
      <ellipse cx={bx} cy={by} rx={R * 0.9} ry={R * 0.45} fill="rgba(21,23,15,.08)" />
      <line x1={bx} y1={by} x2={cx} y2={cy + R * 0.4} stroke={C.tinta} strokeWidth={1.4} />
      {/* Copa: tres círculos que se montan, como un árbol dibujado a mano. */}
      <circle cx={cx - R * 0.35} cy={cy + R * 0.15} r={R * 0.62} fill="#b9cc7a" stroke={C.tinta} strokeWidth={1.1} />
      <circle cx={cx + R * 0.38} cy={cy + R * 0.1} r={R * 0.58} fill="#a8bf62" stroke={C.tinta} strokeWidth={1.1} />
      <circle cx={cx} cy={cy - R * 0.25} r={R * 0.7} fill="#c3d68a" stroke={C.tinta} strokeWidth={1.1} />
    </g>
  )
}

/** Un volumen de la ciudad: tres caras con línea, ventanas en franjas. */
function Volumen({ v, i }: { v: Volumen; i: number }) {
  const { x0, y0, x1, y1, h } = v
  const fills = [['#dcd9cd', '#cfcbbd'], ['#e2dfd4', '#d4d0c3'], ['#d8d4c6', '#c9c5b6']][v.tono]
  const pisos = Math.round(h / 3)
  return (
    <g data-iso="ciudad" data-orden={i}>
      <path d={ruta([iso(x1, y0, 0), iso(x1, y1, 0), iso(x1, y1, h), iso(x1, y0, h)])} fill={fills[1]} stroke={C.tinta} strokeWidth={1} strokeLinejoin="round" />
      <path d={ruta([iso(x0, y1, 0), iso(x1, y1, 0), iso(x1, y1, h), iso(x0, y1, h)])} fill={fills[0]} stroke={C.tinta} strokeWidth={1} strokeLinejoin="round" />
      {Array.from({ length: pisos - 1 }, (_, k) => (k + 1) * 3).map((z) => (
        <g key={z}>
          <path d={linea([iso(x1, y0 + 1, z - 1.6), iso(x1, y1 - 1, z - 1.6)])} stroke={C.tinta} strokeWidth={2.4} strokeOpacity={0.55} strokeDasharray="6 4" />
          <path d={linea([iso(x0 + 1, y1, z - 1.6), iso(x1 - 1, y1, z - 1.6)])} stroke={C.tinta} strokeWidth={2.4} strokeOpacity={0.55} strokeDasharray="6 4" />
        </g>
      ))}
      <path d={ruta(caja(x0, y0, x1, y1, h))} fill="#efede6" stroke={C.tinta} strokeWidth={1} strokeLinejoin="round" />
    </g>
  )
}

function Piso({ f }: { f: number }) {
  const z0 = f * ALTO, z1 = z0 + ALTO * 0.88
  const caras: { pts: P[]; ventanas: P[][] }[] = []
  for (let i = 0; i < PLANTA.length; i++) {
    const a = PLANTA[i], b = PLANTA[(i + 1) % PLANTA.length]
    // Solo las caras que miran al observador (normal hacia +x +y).
    const nx = b[1] - a[1], ny = -(b[0] - a[0])
    const mx = (a[0] + b[0]) / 2 - CX, my = (a[1] + b[1]) / 2 - CY
    const sg = nx * mx + ny * my > 0 ? 1 : -1
    if (sg * (nx + ny) <= 0) continue
    const ventanas: P[][] = []
    const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3.2))
    for (let k = 0; k < n; k++) {
      const t0 = (k + 0.2) / n, t1 = (k + 0.8) / n
      const p0 = [a[0] + (b[0] - a[0]) * t0, a[1] + (b[1] - a[1]) * t0], p1 = [a[0] + (b[0] - a[0]) * t1, a[1] + (b[1] - a[1]) * t1]
      ventanas.push([iso(p0[0], p0[1], z0 + 0.7), iso(p1[0], p1[1], z0 + 0.7), iso(p1[0], p1[1], z1 - 0.4), iso(p0[0], p0[1], z1 - 0.4)])
    }
    caras.push({ pts: [iso(a[0], a[1], z0), iso(b[0], b[1], z0), iso(b[0], b[1], z1), iso(a[0], a[1], z1)], ventanas })
  }
  return (
    <g data-iso="piso">
      {caras.map((c, i) => (
        <g key={i}>
          <path d={ruta(c.pts)} fill={i % 2 ? '#dcd9cd' : '#d2cfc2'} stroke={C.tinta} strokeWidth={1.2} strokeLinejoin="round" />
          {c.ventanas.map((v, j) => <path key={j} data-iso="ventana" d={ruta(v)} fill={C.lima} fillOpacity={0} stroke={C.tinta} strokeWidth={0.8} />)}
        </g>
      ))}
      <path d={ruta(PLANTA.map(([x, y]) => iso(x, y, z1)))} fill="#efede6" stroke={C.tinta} strokeWidth={1.2} strokeLinejoin="round" />
    </g>
  )
}

/* ── La vida: recorridos por las calles (en metros) que se pasan a coordenadas de pantalla ── */
const recorrido = (pts: [number, number][]) => linea(pts.map(([x, y]) => iso(x, y)))
function Auto({ camino, dur, desfase, color, eje }: { camino: string; dur: number; desfase: number; color: string; eje: 'x' | 'y' }) {
  // Caja de auto vista en isométrico (dirección x o y), dibujada en el origen y movida por el camino.
  const [l, a] = eje === 'x' ? [4.2, 1.9] : [1.9, 4.2]
  const base = caja(-l / 2, -a / 2, l / 2, a / 2, 0.5), techo = caja(-l / 2 + (eje === 'x' ? 1 : 0.2), -a / 2 + (eje === 'y' ? 1 : 0.2), l / 2 - (eje === 'x' ? 1 : 0.2), a / 2 - (eje === 'y' ? 1 : 0.2), 1.5)
  return (
    <g data-iso="vida">
      <path d={ruta(base)} fill={color} stroke={C.tinta} strokeWidth={0.9} />
      <path d={ruta(techo)} fill="#f4f3ee" stroke={C.tinta} strokeWidth={0.9} />
      <animateMotion dur={`${dur}s`} begin={`-${desfase}s`} repeatCount="indefinite" path={camino} />
    </g>
  )
}
function Persona({ camino, dur, desfase }: { camino: string; dur: number; desfase: number }) {
  return (
    <g data-iso="vida">
      <line x1={0} y1={0} x2={0} y2={-12} stroke={C.tinta} strokeWidth={2.2} strokeLinecap="round" />
      <circle cx={0} cy={-15} r={2.6} fill={C.tinta} />
      <animateMotion dur={`${dur}s`} begin={`-${desfase}s`} repeatCount="indefinite" path={camino} />
    </g>
  )
}
function Bici({ camino, dur, desfase }: { camino: string; dur: number; desfase: number }) {
  return (
    <g data-iso="vida">
      <circle cx={-4} cy={-3} r={3} fill="none" stroke={C.tinta} strokeWidth={1.1} />
      <circle cx={4} cy={-3} r={3} fill="none" stroke={C.tinta} strokeWidth={1.1} />
      <path d="M-4 -3 L0 -9 L4 -3 M0 -9 L0 -14" stroke={C.tinta} strokeWidth={1.1} fill="none" />
      <circle cx={0} cy={-17} r={2.2} fill="#7f9c00" />
      <animateMotion dur={`${dur}s`} begin={`-${desfase}s`} repeatCount="indefinite" path={camino} />
    </g>
  )
}
function Semaforo({ x, y, desfase }: { x: number; y: number; desfase: number }) {
  const [px, py] = iso(x, y), [tx, ty] = iso(x, y, 5)
  return (
    <g data-iso="vida">
      <line x1={px} y1={py} x2={tx} y2={ty} stroke={C.tinta} strokeWidth={1.4} />
      <rect x={tx - 3.5} y={ty - 13} width={7} height={14} rx={2} fill={C.tinta} />
      <circle cx={tx} cy={ty - 9} r={2}>
        <animate attributeName="fill" values="#e4572e;#e4572e;#3a3a3a;#3a3a3a" keyTimes="0;0.5;0.5001;1" dur="6s" begin={`-${desfase}s`} repeatCount="indefinite" />
      </circle>
      <circle cx={tx} cy={ty - 3} r={2}>
        <animate attributeName="fill" values="#3a3a3a;#3a3a3a;#7fc44a;#7fc44a" keyTimes="0;0.5;0.5001;1" dur="6s" begin={`-${desfase}s`} repeatCount="indefinite" />
      </circle>
    </g>
  )
}

const LIM = 140
const AUTOS = [
  ...CALLES.slice(1, -1).map((c, i) => ({ camino: recorrido([[c - 2, -LIM], [c - 2, LIM]]), dur: 16 + i * 3, desfase: i * 4, color: ['#d4ff3a', '#e9e7df', '#c9d6e3', '#f2c6a0'][i % 4], eje: 'y' as const })),
  ...CALLES.slice(1, -1).map((c, i) => ({ camino: recorrido([[LIM, c + 2], [-LIM, c + 2]]), dur: 18 + i * 2, desfase: i * 5 + 2, color: ['#e9e7df', '#d4ff3a', '#f2c6a0', '#c9d6e3'][i % 4], eje: 'x' as const })),
  ...CALLES.slice(1, -1).map((c, i) => ({ camino: recorrido([[c + 2, LIM], [c + 2, -LIM]]), dur: 20 + i * 2, desfase: i * 3 + 7, color: ['#c9d6e3', '#e9e7df', '#d4ff3a', '#f2c6a0'][i % 4], eje: 'y' as const })),
]
const PERSONAS = CALLES.slice(1, -1).flatMap((c, i) => [
  { camino: recorrido([[c + 5.5, -LIM], [c + 5.5, LIM]]), dur: 90 + i * 9, desfase: i * 13 },
  { camino: recorrido([[LIM, c - 5.5], [-LIM, c - 5.5]]), dur: 100 + i * 7, desfase: i * 17 + 30 },
])
const BICIS = [
  { camino: recorrido([[-22 - 3.2, LIM], [-22 - 3.2, -LIM]]), dur: 34, desfase: 4 },
  { camino: recorrido([[-LIM, 62 - 3.2], [LIM, 62 - 3.2]]), dur: 38, desfase: 12 },
  { camino: recorrido([[62 + 3.2, -LIM], [62 + 3.2, LIM]]), dur: 36, desfase: 20 },
]
const SEMAFOROS = [[-22, -22], [22, 22], [22, -22], [-22, 22], [62, 22], [-62, -22]].map(([x, y], i) => ({ x: x + 5, y: y + 5, desfase: i * 1.5 }))

export default function Isometrico() {
  const prof = CX + CY
  const atras = ARBOLES.filter((a) => a.x + a.y < prof), adelante = ARBOLES.filter((a) => a.x + a.y >= prof)
  // Profundidad isométrica: lo de atrás (x + y menor) se dibuja primero.
  const volAtras = VOLUMENES.map((v, i) => ({ v, i })).filter(({ v }) => v.x1 + v.y1 < 0).sort((a, b) => (a.v.x1 + a.v.y1) - (b.v.x1 + b.v.y1))
  const volAdelante = VOLUMENES.map((v, i) => ({ v, i })).filter(({ v }) => v.x1 + v.y1 >= 0).sort((a, b) => (a.v.x1 + a.v.y1) - (b.v.x1 + b.v.y1))
  const arbolesCiudad = [...PARQUE_ARBOLES, ...VEREDA_ARBOLES].sort((a, b) => a.x + a.y - (b.x + b.y))
  return (
    <svg viewBox="-800 -500 1600 1000" preserveAspectRatio="xMidYMid slice" className="h-full w-full" role="img" aria-label="Un lote que se convierte en edificio y después en una ciudad viva">
      <g data-iso="camara">
        {/* Suelo de la ciudad: calles, veredas, río y parques (se arman al final) */}
        <g data-iso="suelo" opacity={0}>
          {CALLES.map((c) => (
            <g key={c}>
              <path d={ruta(caja(c - ANCHO_CALLE / 2, -LIM - 20, c + ANCHO_CALLE / 2, LIM + 20))} fill="#d9d6ca" />
              <path d={ruta(caja(-LIM - 20, c - ANCHO_CALLE / 2, LIM + 20, c + ANCHO_CALLE / 2))} fill="#d9d6ca" />
              <path d={linea([iso(c, -LIM - 20), iso(c, LIM + 20)])} stroke="#f4f3ee" strokeWidth={1.4} strokeDasharray="10 9" />
              <path d={linea([iso(-LIM - 20, c), iso(LIM + 20, c)])} stroke="#f4f3ee" strokeWidth={1.4} strokeDasharray="10 9" />
            </g>
          ))}
          {CUADRAS.filter((q) => q.tipo === 'parque').map((q) => <path key={`${q.cx},${q.cy}`} d={ruta(caja(q.cx - 16, q.cy - 16, q.cx + 16, q.cy + 16))} fill="#cfdca4" stroke={C.tinta} strokeWidth={0.8} />)}
          <path d={ruta(caja(-LIM - 40, RIO_Y - 9, LIM + 40, RIO_Y + 9))} fill="#bcd3dc" stroke={C.tinta} strokeWidth={0.8} />
          {[-30, 10, 50].map((x, k) => <path key={k} d={linea([iso(x, RIO_Y - 3), iso(x + 14, RIO_Y - 3)])} stroke="#f4f3ee" strokeWidth={1.6}><animate attributeName="stroke-dashoffset" values="0;-40" dur="5s" repeatCount="indefinite" /></path>)}
        </g>

        {/* Lo de atrás de la ciudad */}
        {volAtras.map(({ v, i }) => <Volumen key={i} v={v} i={i} />)}

        {/* El lote y el edificio del capítulo */}
        <path data-iso="lote" d={ruta(LOTE.map(([x, y]) => iso(x, y)))} pathLength={1} fill="rgba(212,255,58,.12)" fillOpacity={0} stroke={C.tinta} strokeWidth={2} strokeLinejoin="round" strokeDasharray="1 1" strokeDashoffset={1} />
        <path data-iso="retiro" d={ruta(RETIRO.map(([x, y]) => iso(x, y)))} fill="none" stroke={C.tinta} strokeWidth={1.2} strokeDasharray="6 5" opacity={0} />
        {atras.map((a, i) => <Arbol key={`a${i}`} {...a} />)}
        {Array.from({ length: PISOS }, (_, f) => <Piso key={f} f={f} />)}
        {adelante.map((a, i) => <Arbol key={`d${i}`} {...a} />)}

        {/* Puente sobre el río, en la calle x = -22 */}
        <g data-iso="ciudad" data-orden={0}>
          <path d={ruta(caja(-27, RIO_Y - 13, -17, RIO_Y + 13, 2.5))} fill="#efede6" stroke={C.tinta} strokeWidth={1.1} />
          <path d={ruta([iso(-17, RIO_Y - 13, 0), iso(-17, RIO_Y + 13, 0), iso(-17, RIO_Y + 13, 2.5), iso(-17, RIO_Y - 13, 2.5)])} fill="#d4d0c3" stroke={C.tinta} strokeWidth={1.1} />
          {[-10, -4, 2, 8].map((t) => <path key={t} d={linea([iso(-17, RIO_Y + t, 2.5), iso(-17, RIO_Y + t, 4.5)])} stroke={C.tinta} strokeWidth={1} />)}
          <path d={linea([iso(-17, RIO_Y - 13, 4.5), iso(-17, RIO_Y + 13, 4.5)])} stroke={C.tinta} strokeWidth={1} />
        </g>

        {/* Lo de adelante de la ciudad, los árboles de parques y veredas, y la vida */}
        {volAdelante.map(({ v, i }) => <Volumen key={i} v={v} i={i} />)}
        <g data-iso="ciudad" data-orden={1}>{arbolesCiudad.map((a, i) => <Arbol key={`c${i}`} {...a} ciudad />)}</g>
        {SEMAFOROS.map((s, i) => <Semaforo key={i} {...s} />)}
        {AUTOS.map((a, i) => <Auto key={i} {...a} />)}
        {BICIS.map((b, i) => <Bici key={i} {...b} />)}
        {PERSONAS.map((p, i) => <Persona key={i} {...p} />)}
      </g>
    </svg>
  )
}
