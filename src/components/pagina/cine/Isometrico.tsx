// «Del lote al edificio» en dibujo isométrico de línea (estilo plano de arquitecto, como el resto del capítulo claro).
// Solo dibuja: cada pieza lleva data-iso y el tema la anima con el scroll (el lote se traza, crecen los árboles,
// aparecen los retiros, el edificio sube piso a piso y se encienden las ventanas).
import { CINE as C } from './colores'

type P = [number, number]
const S = 10 // píxeles por metro
const iso = (x: number, y: number, z = 0): P => [(x - y) * 0.866 * S, ((x + y) * 0.5 - z) * S]
const ruta = (pts: P[]) => pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ') + ' Z'

const LOTE: P[] = [[-11, -14], [12, -12.5], [13.5, 9], [4, 15], [-12.5, 12]]
const CX = LOTE.reduce((s, p) => s + p[0], 0) / LOTE.length, CY = LOTE.reduce((s, p) => s + p[1], 0) / LOTE.length
const encoger = (k: number): P[] => LOTE.map(([x, y]) => [CX + (x - CX) * k, CY + (y - CY) * k])
const RETIRO = encoger(0.74)
const PLANTA = encoger(0.6)
const PISOS = 9, ALTO = 3

// Árboles: dentro del lote en los retiros (jardín) y afuera, en la vereda y el barrio. Posiciones fijas.
const ARBOLES: { x: number; y: number; r: number }[] = [
  { x: -8, y: -10, r: 2.2 }, { x: 9, y: -9.5, r: 1.8 }, { x: 10.5, y: 5, r: 2.4 }, { x: -9, y: 8.5, r: 2 }, { x: 2, y: 12, r: 1.6 },
  { x: -17, y: -4, r: 2.6 }, { x: -15, y: 10, r: 2.1 }, { x: 18, y: -6, r: 2.3 }, { x: 19, y: 8, r: 2.8 }, { x: 8, y: 20, r: 2.2 },
  { x: -6, y: 19, r: 2.5 }, { x: -2, y: -19, r: 2 }, { x: 14, y: -17, r: 1.9 }, { x: -18, y: -15, r: 2.4 },
]

function Arbol({ x, y, r }: { x: number; y: number; r: number }) {
  const [bx, by] = iso(x, y), [cx, cy] = iso(x, y, 3.2 + r * 0.6)
  const R = r * S * 0.8
  return (
    <g data-iso="arbol" style={{ transformBox: 'fill-box', transformOrigin: '50% 100%' }}>
      <ellipse cx={bx} cy={by} rx={R * 0.9} ry={R * 0.45} fill="rgba(21,23,15,.08)" />
      <line x1={bx} y1={by} x2={cx} y2={cy + R * 0.4} stroke={C.tinta} strokeWidth={1.4} />
      {/* Copa: tres círculos que se montan, como un árbol dibujado a mano. */}
      <circle cx={cx - R * 0.35} cy={cy + R * 0.15} r={R * 0.62} fill="#b9cc7a" stroke={C.tinta} strokeWidth={1.1} />
      <circle cx={cx + R * 0.38} cy={cy + R * 0.1} r={R * 0.58} fill="#a8bf62" stroke={C.tinta} strokeWidth={1.1} />
      <circle cx={cx} cy={cy - R * 0.25} r={R * 0.7} fill="#c3d68a" stroke={C.tinta} strokeWidth={1.1} />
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

export default function Isometrico() {
  const prof = CX + CY
  const atras = ARBOLES.filter((a) => a.x + a.y < prof), adelante = ARBOLES.filter((a) => a.x + a.y >= prof)
  return (
    <svg viewBox="-300 -330 600 560" className="h-full w-full" role="img" aria-label="Un lote que se convierte en edificio, respetando los árboles">
      {/* Cuadrícula del terreno, muy suave */}
      <g opacity={0.35}>
        {Array.from({ length: 11 }, (_, i) => -25 + i * 5).map((v) => (
          <g key={v}>
            <line x1={iso(v, -25)[0]} y1={iso(v, -25)[1]} x2={iso(v, 25)[0]} y2={iso(v, 25)[1]} stroke={C.caquiLinea} strokeWidth={0.8} />
            <line x1={iso(-25, v)[0]} y1={iso(-25, v)[1]} x2={iso(25, v)[0]} y2={iso(25, v)[1]} stroke={C.caquiLinea} strokeWidth={0.8} />
          </g>
        ))}
      </g>
      <path data-iso="lote" d={ruta(LOTE.map(([x, y]) => iso(x, y)))} pathLength={1} fill="rgba(212,255,58,.12)" fillOpacity={0} stroke={C.tinta} strokeWidth={2} strokeLinejoin="round" strokeDasharray="1 1" strokeDashoffset={1} />
      <path data-iso="retiro" d={ruta(RETIRO.map(([x, y]) => iso(x, y)))} fill="none" stroke={C.tinta} strokeWidth={1.2} strokeDasharray="6 5" opacity={0} />
      {atras.map((a, i) => <Arbol key={`a${i}`} {...a} />)}
      {Array.from({ length: PISOS }, (_, f) => <Piso key={f} f={f} />)}
      {adelante.map((a, i) => <Arbol key={`d${i}`} {...a} />)}
    </svg>
  )
}
