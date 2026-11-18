'use client'

// Plano de planta de cada módulo, a escala, dentro de su tarjeta. Mismo lenguaje del sitio (fondo crema, muros de carbón,
// acentos pino y caléndula) pero con distribución real. Todas las medidas y áreas se calculan de la geometría
// (src/data/planos-modulos.ts); aquí solo se dibuja. Al tocarlo se abre ampliado.
import { useEffect, useState } from 'react'
import { X } from 'lucide-react'
import { PLANOS, areaCuarto, areaUtil, metros, type Mueble, type Planta, type Puerta } from '@/data/planos-modulos'

const PINO = '#006434', CARBON = '#23212c', CALENDULA = '#fcbd1c', CREMA = '#fffaf0', VIDRIO = '#cfe7f2', MADERA = '#b98350'
const MURO = 0.15, TABIQUE = 0.07, FINO = 0.035
const ESCALON = 0.28

const gap = (o: 'h' | 'v', x: number, y: number, l: number, e = 0.2) =>
  o === 'h' ? { x, y: y - e / 2, width: l, height: e } : { x: x - e / 2, y, width: e, height: l }

function Glifo({ m }: { m: Mueble }) {
  const { x, y, w, h } = m
  const s = { stroke: CARBON, strokeWidth: FINO, fill: '#fff' } as const
  switch (m.t) {
    case 'cama': {
      const largo = m.l === 'n' || m.l === 's' ? 'v' : 'h'
      const cab = largo === 'h'
        ? { x: m.l === 'e' ? x + w - 0.3 : x, y, width: 0.3, height: h }
        : { x, y: m.l === 's' ? y + h - 0.3 : y, width: w, height: 0.3 }
      return <g><rect x={x} y={y} width={w} height={h} rx={0.05} {...s} /><rect {...cab} fill={CALENDULA} stroke={CARBON} strokeWidth={FINO} />
        <rect x={x + (largo === 'h' ? 0.05 : 0.06)} y={y + 0.06} width={largo === 'h' ? w - 0.1 : w * 0.38} height={largo === 'h' ? h * 0.36 : 0.22} rx={0.05} fill="none" stroke={CARBON} strokeWidth={FINO * 0.7} opacity={0.5} /></g>
    }
    case 'sofa': return <g><rect x={x} y={y} width={w} height={h} rx={0.12} fill="#e9e1cf" stroke={CARBON} strokeWidth={FINO} /><rect x={x + 0.08} y={y + 0.08} width={w - 0.16} height={h - 0.16} rx={0.08} fill="none" stroke={CARBON} strokeWidth={FINO * 0.7} opacity={0.5} /></g>
    case 'poltrona': return <rect x={x} y={y} width={w} height={h} rx={0.18} fill="#e9e1cf" stroke={CARBON} strokeWidth={FINO} />
    case 'cocina': {
      const v = h > w
      const r = Math.min(w, h) * 0.2
      return <g><rect x={x} y={y} width={w} height={h} fill="#fff" stroke={CARBON} strokeWidth={FINO} />
        {[0, 1, 2, 3].map((i) => <circle key={i} cx={v ? x + w / 2 + (i % 2 ? r * 1.1 : -r * 1.1) : x + w * 0.15 + (i % 2 ? r * 2.4 : 0) + 0.05} cy={v ? y + h * 0.1 + (i > 1 ? r * 2.4 : 0) + 0.25 : y + h / 2 + (i > 1 ? r * 1.1 : -r * 1.1)} r={r} fill="none" stroke={CARBON} strokeWidth={FINO * 0.7} />).slice(0, 4)}
        {!v && <><rect x={x + w * 0.55} y={y + 0.1} width={w * 0.3} height={h - 0.2} rx={0.04} fill={VIDRIO} stroke={CARBON} strokeWidth={FINO * 0.8} /></>}</g>
    }
    case 'nevera': return <g><rect x={x} y={y} width={w} height={h} {...s} /><path d={`M${x} ${y} L${x + w} ${y + h} M${x + w} ${y} L${x} ${y + h}`} stroke={CARBON} strokeWidth={FINO * 0.6} opacity={0.4} /></g>
    case 'mesa': return <rect x={x} y={y} width={w} height={h} rx={0.04} fill="#f0e4cb" stroke={CARBON} strokeWidth={FINO} />
    case 'silla': return <rect x={x} y={y} width={w} height={h} rx={0.09} fill="#f0e4cb" stroke={CARBON} strokeWidth={FINO * 0.8} />
    case 'inodoro': {
      const v = m.l === 'e' || m.l === 'o'
      return v
        ? <g><rect x={x} y={y} width={w} height={h} rx={0.05} {...s} /><ellipse cx={m.l === 'e' ? x + w * 0.62 : x + w * 0.38} cy={y + h / 2} rx={w * 0.32} ry={h * 0.36} fill="none" stroke={CARBON} strokeWidth={FINO * 0.8} /></g>
        : <g><rect x={x} y={m.l === 's' ? y + h - 0.2 : y} width={w} height={0.2} rx={0.03} {...s} /><ellipse cx={x + w / 2} cy={m.l === 's' ? y + h * 0.4 : y + h * 0.6} rx={w * 0.4} ry={h * 0.34} fill="#fff" stroke={CARBON} strokeWidth={FINO} /></g>
    }
    case 'lavamanos': return <g><rect x={x} y={y} width={w} height={h} rx={0.05} {...s} /><circle cx={x + w / 2} cy={y + h / 2} r={Math.min(w, h) * 0.3} fill="none" stroke={CARBON} strokeWidth={FINO * 0.8} /></g>
    case 'ducha': return <g><rect x={x} y={y} width={w} height={h} fill={VIDRIO} stroke={CARBON} strokeWidth={FINO} opacity={0.9} /><path d={`M${x} ${y} L${x + w} ${y + h}`} stroke={CARBON} strokeWidth={FINO * 0.7} opacity={0.5} /><circle cx={x + w / 2} cy={y + h / 2} r={0.05} fill={CARBON} /></g>
    case 'closet': return <g><rect x={x} y={y} width={w} height={h} fill="#efe6d2" stroke={CARBON} strokeWidth={FINO} /><path d={`M${x} ${y} L${x + w} ${y + h}`} stroke={CARBON} strokeWidth={FINO * 0.6} opacity={0.5} /></g>
    case 'escritorio': return <g><rect x={x} y={y} width={w} height={h} rx={0.03} fill={MADERA} fillOpacity={0.35} stroke={CARBON} strokeWidth={FINO} /></g>
    case 'estante': return <g><rect x={x} y={y} width={w} height={h} fill="#efe6d2" stroke={CARBON} strokeWidth={FINO} /><path d={w > h ? `M${x} ${y + h / 2} H${x + w}` : `M${x + w / 2} ${y} V${y + h}`} stroke={CARBON} strokeWidth={FINO * 0.6} opacity={0.5} /></g>
    case 'mostrador': return <rect x={x} y={y} width={w} height={h} rx={0.04} fill={CALENDULA} fillOpacity={0.45} stroke={CARBON} strokeWidth={FINO} />
    case 'archivador': return <g><rect x={x} y={y} width={w} height={h} {...s} /><path d={`M${x} ${y + h / 2} H${x + w}`} stroke={CARBON} strokeWidth={FINO * 0.6} opacity={0.5} /></g>
    case 'lavadora': return <g><rect x={x} y={y} width={w} height={h} rx={0.04} {...s} /><circle cx={x + w / 2} cy={y + h / 2} r={Math.min(w, h) * 0.3} fill="none" stroke={CARBON} strokeWidth={FINO * 0.8} /></g>
    case 'lavadero': return <g><rect x={x} y={y} width={w} height={h} rx={0.04} {...s} /><rect x={x + 0.07} y={y + 0.07} width={w - 0.14} height={h - 0.14} rx={0.04} fill={VIDRIO} stroke={CARBON} strokeWidth={FINO * 0.7} /></g>
  }
}

/** Puerta: hoja abierta a 90° y su arco. Sentido del arco calculado del producto cruz (y crece hacia abajo). */
function PuertaSvg({ d }: { d: Puerta }) {
  const h = d.o === 'h'
  const ini = h ? { x: d.x, y: d.y } : { x: d.x, y: d.y }
  const fin = h ? { x: d.x + d.l, y: d.y } : { x: d.x, y: d.y + d.l }
  const bisagra = d.b === 'i' ? ini : fin
  const jamba = d.b === 'i' ? fin : ini
  const hoja = h ? { x: bisagra.x, y: bisagra.y + d.a * d.l } : { x: bisagra.x + d.a * d.l, y: bisagra.y }
  const v1 = { x: hoja.x - bisagra.x, y: hoja.y - bisagra.y }, v2 = { x: jamba.x - bisagra.x, y: jamba.y - bisagra.y }
  const barrido = v1.x * v2.y - v1.y * v2.x > 0 ? 1 : 0
  return (
    <g>
      <rect {...gap(d.o, ini.x, ini.y, d.l)} fill={CREMA} />
      <path d={`M${bisagra.x} ${bisagra.y} L${hoja.x} ${hoja.y}`} stroke={CARBON} strokeWidth={FINO * 1.2} />
      <path d={`M${hoja.x} ${hoja.y} A${d.l} ${d.l} 0 0 ${barrido} ${jamba.x} ${jamba.y}`} fill="none" stroke={CARBON} strokeWidth={FINO * 0.6} strokeDasharray="0.07 0.06" opacity={0.7} />
    </g>
  )
}

function Escalera({ x, y }: { x: number; y: number }) {
  const n = 8, ancho = 0.9, largo = n * ESCALON
  return (
    <g>
      <rect x={x} y={y} width={ancho * 2 + 0.1} height={largo} fill="#fff" stroke={CARBON} strokeWidth={0.07} />
      {Array.from({ length: n - 1 }, (_, i) => <path key={i} d={`M${x} ${y + ESCALON * (i + 1)} H${x + ancho * 2 + 0.1}`} stroke={CARBON} strokeWidth={FINO * 0.7} />)}
      <path d={`M${x + ancho + 0.05} ${y} V${y + largo}`} stroke={CARBON} strokeWidth={FINO} />
      <path d={`M${x + ancho / 2} ${y + largo - 0.2} V${y + 0.3} m-0.12 0.18 l0.12 -0.18 l0.12 0.18`} fill="none" stroke={PINO} strokeWidth={0.05} />
      <path d={`M${x + ancho * 1.5 + 0.1} ${y + 0.2} V${y + largo - 0.3} m-0.12 -0.18 l0.12 0.18 l0.12 -0.18`} fill="none" stroke={PINO} strokeWidth={0.05} />
    </g>
  )
}

function etiqueta(texto: string, w: number, h: number, base: number) {
  // Tamaño de letra que entra en el espacio; sale vacío si no cabe con un mínimo legible.
  const fit = Math.min(base, (w - 0.2) / Math.max(1, texto.length * 0.56), h * 0.5)
  return fit
}

function PlantaSvg({ p, detalle }: { p: Planta; detalle: boolean }) {
  const escalera = !!p.acceso
  const corredor = p.acceso === 'corredor'
  const mi = 1.0, ms = 0.95
  const der = escalera ? 2.3 : 0.5
  const inf = (corredor ? 1.35 : 0.35) + 0.8
  const ancho = p.ancho, fondo = p.fondo
  const vb = { x: -mi, y: -ms, w: ancho + mi + der, h: fondo + ms + inf }
  const base = detalle ? 0.34 : 0.3
  const ap = { ancho: p.ancho, fondo: p.fondo }
  void ap
  return (
    <svg viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`} className="block h-auto w-full" role="img" aria-label={`${p.nombre}: ${metros(ancho, 2)} por ${metros(fondo, 2)} metros`} style={{ fontFamily: 'var(--font-inter), Inter, system-ui, sans-serif', letterSpacing: 'normal', textTransform: 'none', fontWeight: 400 }}>
      {/* espacios */}
      {p.cuartos.map((c, i) => <rect key={i} x={c.x} y={c.y} width={c.w} height={c.h} fill={CREMA} stroke={CARBON} strokeWidth={TABIQUE} />)}
      {/* muros dobles entre contenedores */}
      {p.muros.map((m, i) => <rect key={i} x={m.x} y={m.y} width={m.w} height={m.h} fill={CARBON} />)}
      {/* corredor de acero (planta alta) */}
      {corredor && (
        <g>
          <rect x={0} y={fondo + 0.08} width={ancho + 2.3 - 0.2} height={1.1} fill="#e8dfca" stroke={CARBON} strokeWidth={TABIQUE} />
          {Array.from({ length: Math.floor((ancho + 2.1) / 0.5) }, (_, i) => <path key={i} d={`M${0.25 + i * 0.5} ${fondo + 0.14} V${fondo + 1.12}`} stroke={CARBON} strokeWidth={FINO * 0.5} opacity={0.35} />)}
          <text x={ancho / 2} y={fondo + 0.72} textAnchor="middle" fontSize={0.28} fill={CARBON} opacity={0.75}>Corredor de acero</text>
        </g>
      )}
      {escalera && <Escalera x={ancho + 0.25} y={fondo - 8 * ESCALON} />}
      {escalera && <text x={ancho + 1.25} y={fondo - 8 * ESCALON - 0.15} textAnchor="middle" fontSize={0.27} fill={CARBON} opacity={0.8}>{corredor ? 'Escalera (baja)' : 'Escalera (sube)'}</text>}
      {/* muro exterior */}
      <rect x={0} y={0} width={ancho} height={fondo} fill="none" stroke={CARBON} strokeWidth={MURO} />
      {/* muebles */}
      {p.muebles.map((m, i) => <Glifo key={i} m={m} />)}
      {/* vanos libres */}
      {p.vanos.map((v, i) => <rect key={i} {...gap(v.o, v.x, v.y, v.l, 0.17)} fill={CREMA} />)}
      {/* muro común abierto */}
      {p.abiertos.map((a, i) => {
        const horiz = a.y1 === a.y2
        return (
          <g key={i}>
            <rect {...(horiz ? { x: a.x1, y: a.y1 - 0.1, width: a.x2 - a.x1, height: 0.2 } : { x: a.x1 - 0.1, y: a.y1, width: 0.2, height: a.y2 - a.y1 })} fill={CREMA} />
            <path d={`M${a.x1} ${a.y1} L${a.x2} ${a.y2}`} stroke={CARBON} strokeWidth={0.04} strokeDasharray="0.3 0.18" />
          </g>
        )
      })}
      {p.postes.map((q, i) => <rect key={i} x={q.x - 0.1} y={q.y - 0.1} width={0.2} height={0.2} fill={CARBON} />)}
      {/* ventanas */}
      {p.ventanas.map((v, i) => (
        <g key={i}>
          <rect {...gap(v.o, v.x, v.y, v.l, 0.2)} fill={VIDRIO} stroke={CARBON} strokeWidth={FINO * 0.8} />
          <path d={v.o === 'h' ? `M${v.x} ${v.y} H${v.x + v.l}` : `M${v.x} ${v.y} V${v.y + v.l}`} stroke={CARBON} strokeWidth={FINO * 0.6} />
        </g>
      ))}
      {p.puertas.map((d, i) => <PuertaSvg key={i} d={d} />)}
      {/* nombres y áreas calculadas */}
      {p.cuartos.filter((c) => c.n).map((c, i) => {
        const f = etiqueta(c.n, c.w, c.h, base)
        if (f < 0.17) return null
        const cx = c.lx ?? c.x + c.w / 2
        // Si el muro común abierto (línea punteada) cruza el centro del nombre, el nombre sube para no quedar tachado.
        const cruza = p.abiertos.some((a) => a.y1 === a.y2 && Math.abs(a.y1 - (c.y + c.h / 2)) < 0.45 && a.x1 < cx && a.x2 > cx)
        const cy = c.ly ?? (cruza ? c.y + c.h / 2 - 0.75 : c.y + c.h / 2)
        const conArea = detalle && c.h > 0.9 && c.w > 1.2
        return (
          <text key={i} x={cx} y={cy - (conArea ? 0.02 : -0.08)} textAnchor="middle" fontSize={f} fill={CARBON} stroke={CREMA} strokeWidth={f * 0.28} paintOrder="stroke" style={{ letterSpacing: '-0.01em' }}>
            {c.n}
            {conArea && <tspan x={cx} dy={f * 1.15} fontSize={f * 0.82} fill={PINO}>{metros(areaCuarto(c))} m²</tspan>}
          </text>
        )
      })}
      {/* cotas generales (calculadas de la geometría) */}
      <g stroke={CARBON} strokeWidth={0.03} fill="none">
        <path d={`M0 ${-0.55} H${ancho} M0 ${-0.7} V${-0.4} M${ancho} ${-0.7} V${-0.4}`} />
        <path d={`M${-0.55} 0 V${fondo} M${-0.7} 0 H${-0.4} M${-0.7} ${fondo} H${-0.4}`} />
      </g>
      <text x={ancho / 2} y={-0.65} textAnchor="middle" fontSize={0.3} fill={CARBON} stroke={CREMA} strokeWidth={0.06} paintOrder="stroke">{metros(ancho, 2)} m</text>
      <text transform={`translate(${-0.68} ${fondo / 2}) rotate(-90)`} textAnchor="middle" fontSize={0.3} fill={CARBON}>{metros(fondo, 2)} m</text>
      {/* escala gráfica 0 – 1 – 2 m */}
      <g transform={`translate(0 ${fondo + (corredor ? 1.55 : 0.55)})`}>
        <rect x={0} y={0} width={1} height={0.1} fill={CARBON} />
        <rect x={1} y={0} width={1} height={0.1} fill="#fff" stroke={CARBON} strokeWidth={0.03} />
        {[0, 1, 2].map((n) => <text key={n} x={n} y={0.4} textAnchor="middle" fontSize={0.24} fill={CARBON}>{n}</text>)}
        <text x={2.35} y={0.1} fontSize={0.24} fill={CARBON}>m</text>
      </g>
    </svg>
  )
}

function Plantas({ id, detalle }: { id: string; detalle: boolean }) {
  const pl = PLANOS[id]
  if (!pl) return null
  const dos = pl.plantas.length > 1
  return (
    <div className="space-y-2">
      {pl.plantas.map((p) => (
        <div key={p.nombre}>
          {dos && <span className="block text-[11px] font-normal uppercase tracking-[.04em] opacity-70">{p.nombre}</span>}
          <PlantaSvg p={p} detalle={detalle} />
        </div>
      ))}
    </div>
  )
}

/** Plano de la tarjeta del módulo. Se ve solo en los módulos elegidos (cantidad > 0); en los demás está plegado y se despliega a pedido.
 *  Si el visitante lo despliega o lo pliega a mano, manda su gesto hasta que la cantidad cambie entre «elegido» y «no elegido». */
export default function PlanoModulo({ id, nombre, seleccionado = true }: { id: string; nombre: string; seleccionado?: boolean }) {
  const [abierto, setAbierto] = useState(false)
  const [manual, setManual] = useState<boolean | null>(null)
  useEffect(() => { setManual(null) }, [seleccionado])
  const visible = manual ?? seleccionado
  const pl = PLANOS[id]
  useEffect(() => {
    if (!abierto) return
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') setAbierto(false) }
    window.addEventListener('keydown', tecla)
    const previo = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', tecla); document.body.style.overflow = previo }
  }, [abierto])
  if (!pl) return null
  const dos = pl.plantas.length > 1
  const pie = `${dos ? 'Plantas' : 'Planta'} · ${pl.descripcion} · ${metros(areaUtil(pl))} m² útiles`
  return (
    <div className="w-full max-w-[420px]">
      <button type="button" onClick={() => setManual(!visible)} aria-expanded={visible} className="text-[13px] font-normal underline underline-offset-2" style={{ color: PINO }}>
        {visible ? 'Ocultar plano ▴' : 'Ver plano ▾'}
      </button>
      {visible && <button type="button" onClick={() => setAbierto(true)} className="mt-2 block w-full rounded-[10px] border p-2 text-left transition-colors hover:bg-white" style={{ borderColor: 'rgba(35,33,44,.2)', background: '#f6efdf' }} aria-label={`Ver ampliado el plano de ${nombre}`}>
        <Plantas id={id} detalle={false} />
        <span className="mt-1 block text-[11px] font-normal leading-[1.35] opacity-70">{pie}</span>
        <span className="block text-[11px] font-normal" style={{ color: PINO }}>Toca para ampliar</span>
      </button>}
      {abierto && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-3 sm:p-6" onClick={() => setAbierto(false)}>
          <div role="dialog" aria-modal="true" aria-label={`Plano de ${nombre}`} className="relative max-h-full w-full max-w-[1000px] overflow-auto rounded-[16px] p-4 sm:p-6" style={{ background: '#f6efdf', color: CARBON }} onClick={(e) => e.stopPropagation()}>
            <button type="button" onClick={() => setAbierto(false)} className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full border" style={{ borderColor: 'rgba(35,33,44,.3)', background: '#fff' }} aria-label="Cerrar el plano"><X size={18} /></button>
            <h3 className="pr-12 text-[20px] font-normal">{nombre}</h3>
            <p className="mt-1 text-[13px] font-normal opacity-75">{pie}</p>
            <div className="mt-4"><Plantas id={id} detalle /></div>
            <p className="mt-3 text-[12px] font-normal opacity-65">Medidas interiores. Las líneas punteadas son el muro común de los contenedores, abierto con refuerzo de acero. Las áreas de cada espacio se calculan del dibujo.</p>
          </div>
        </div>
      )}
    </div>
  )
}
