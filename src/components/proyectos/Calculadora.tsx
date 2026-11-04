'use client'

// «Arma el tuyo»: el cliente arma su proyecto con varios módulos de la línea de 321 (por ejemplo 2 módulos de 30 con
// 4 suites de 15, 3 módulos de 60 con 2 suites de 30 y una suite de 30) y ve inversión, tiempos y renta, con el dibujo
// que cambia en vivo. Las cuentas viven en lib/calculadora-proyecto.ts; aquí solo se elige y se muestra.
import { POR_QUE_CHICOS } from '@/lib/cargotectura-promesa'
import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import {
  RETORNO_META, escenarioRetorno, percentilesDe, type Escenario,
  ACABADOS, AMENIDADES, CIUDADES, DATOS, LINEA, MERCADO, OTRA, PRODUCTOS, USOS, calcular, estadoAmenidades, precioAmenidad, tradicional, usoDe, usoEfectivo, categoriasDe, usosDelProyecto,
  zonaModelo, precioModulo, type AcabadoId, type Ajuste, type Seleccion, type Uso,
} from '@/lib/calculadora-proyecto'
import ElegirCiudad from './ElegirCiudad'
import PlanoModulo from './PlanoModulo'
import { guardarCotizacion } from '@/lib/cotizacion-cargotectura-pdf'
import { useOferta } from '@/components/proyectos/BlackFriday'
import { ahorroOferta, cuentaOferta, etiquetaPct } from '@/lib/oferta-reserva'

const PINO = '#006434', PINO_CLARO = '#0b7a45', CARBON = '#23212c', MADERA = '#b98350', CALENDULA = '#fcbd1c'
const usd = (n: number) => '$' + Math.round(n).toLocaleString('es-EC')
const pct = (n: number) => `${n.toLocaleString('es-EC', { maximumFractionDigits: 1 })} %`
const T = 'all .6s cubic-bezier(.2,.7,.2,1)'

/** Número que corre hasta su valor nuevo (sensación de máquina tragamonedas, sin inventar nada: llega al real). */
function useCorre(v: number) {
  const [x, setX] = useState(v)
  const desde = useRef(v)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setX(v); desde.current = v; return }
    const ini = desde.current, t0 = performance.now()
    let raf = 0
    const paso = (t: number) => {
      const k = Math.min(1, (t - t0) / 700), e = 1 - Math.pow(1 - k, 3)
      const y = ini + (v - ini) * e
      setX(y); desde.current = y
      if (k < 1) raf = requestAnimationFrame(paso)
    }
    raf = requestAnimationFrame(paso)
    return () => cancelAnimationFrame(raf)
  }, [v])
  return x
}
function Cifra({ valor, formato = usd, className = '', style }: { valor: number; formato?: (n: number) => string; className?: string; style?: React.CSSProperties }) {
  const x = useCorre(valor)
  return <span className={className} style={style}>{formato(x)}</span>
}

// Negocios que van rotando en el edificio de locales comerciales.
const RUBROS = [
  { nombre: 'CAFÉ', color: CALENDULA }, { nombre: 'GYM', color: '#39c6ff' }, { nombre: 'BARBERÍA', color: '#e07a1f' },
  { nombre: 'SPA', color: '#7fd1a8' }, { nombre: 'PANADERÍA', color: '#f2c38b' }, { nombre: 'TIENDA', color: '#c9a7ff' },
]

/** Persona en el mismo trazo plano: cabeza, cuerpo de color y piernas. */
function Persona({ x, suelo, color, alto = 1 }: { x: number; suelo: number; color: string; alto?: number }) {
  const h = 62 * alto
  return (
    <g>
      <path d={`M${x - 5} ${suelo} L${x - 2} ${suelo - h * 0.42} M${x + 5} ${suelo} L${x + 2} ${suelo - h * 0.42}`} stroke={CARBON} strokeWidth="4" strokeLinecap="round" />
      <rect x={x - 9} y={suelo - h * 0.82} width="18" height={h * 0.42} rx="8" fill={color} stroke={CARBON} strokeWidth="2.5" />
      <circle cx={x} cy={suelo - h * 0.92} r={h * 0.1} fill="#e7c9a9" stroke={CARBON} strokeWidth="2.5" />
    </g>
  )
}

/** El dibujo: un módulo de lujo en contenedor (mismo trazo plano de 321) que cambia con el módulo más grande, el acabado,
 *  los extras y cuántos módulos lleva el proyecto. Alto: contenedor a la vista con ventanal de aluminio. Lujo: fachada
 *  lisa, ventanal de piso a techo con luz cálida, revestimiento de madera y luz lineal bajo el alero. */
function Dibujo({ m2, acabado, extras, unidades, uso, suitesModulo = 1, numerar = false, panoramica = false, extraContenedores = 0 }: { m2: number; acabado: AcabadoId; extras: Set<string>; unidades: number; uso: Uso; suitesModulo?: number; numerar?: boolean; panoramica?: boolean; extraContenedores?: number }) {
  const pisos = m2 >= 60 || uso === 'hotel' || uso === 'local' ? 2 : 1
  // Local comercial: un edificio de locales cuyos negocios van cambiando (café, gym, barbería, spa…).
  const [turno, setTurno] = useState(0)
  useEffect(() => {
    if (uso !== 'local' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const i = window.setInterval(() => setTurno((t) => t + 1), 2200)
    return () => window.clearInterval(i)
  }, [uso])
  const w = 470
  const h = 150
  const lujo = acabado === 'lujo'
  const ver = (id: string) => extras.has(id) || (id === 'alexa' && lujo)
  const terraza = ver('terraza')
  const x0 = 450 - w / 2 - (terraza ? 70 : 0) + (pisos === 2 ? 30 : 0)
  const vuelo = pisos === 2 ? 56 : 0          // el módulo de arriba sale en voladizo hacia la izquierda
  const suelo = 470
  const yTop = suelo - 10 - h * pisos - (pisos - 1) * 10
  const CUERPO = lujo ? '#1d2a24' : '#3b3d45', CUERPO_2 = lujo ? '#26362e' : '#4c4f5a'
  const pieza = (on: boolean, dy = -24): React.CSSProperties => ({ opacity: on ? 1 : 0, transform: on ? 'none' : `translateY(${dy}px)`, transition: T, transformBox: 'fill-box' })
  const fantasmas = Math.min(3, Math.max(0, unidades - 1, extraContenedores))
  const modulo = (x: number, y: number, k: number) => {
    const madera = x + w * 0.7
    const vidrioAncho = lujo ? w * 0.62 : w * 0.44
    return (
      <g key={k}>
        <rect x={x} y={y} width={w} height={h} rx="3" fill={CUERPO} />
        {/* Alto: la onda del contenedor a la vista. Lujo: paneles lisos con juntas finas */}
        {lujo
          ? [1, 2].map((i) => <path key={i} d={`M${x} ${y + (h / 3) * i} H${madera}`} stroke="#33463c" strokeWidth="1.5" />)
          : Array.from({ length: Math.floor((madera - x) / 20) }, (_, i) => <rect key={i} x={x + 10 + i * 20} y={y + 10} width="6" height={h - 20} fill={CUERPO_2} />)}
        {/* Revestimiento de listones de madera */}
        <rect x={madera} y={y} width={w * 0.3} height={h} fill={MADERA} />
        {Array.from({ length: Math.floor((w * 0.3) / 11) }, (_, i) => <path key={i} d={`M${madera + 6 + i * 11} ${y + 2} V${y + h - 2}`} stroke="#8f6238" strokeWidth="3" />)}
        <rect x={x} y={y} width={w} height={h} rx="3" fill="none" stroke={CARBON} strokeWidth="4" />
        {/* Alero con luz lineal (Lujo) */}
        <rect x={x - 8} y={y - 8} width={w + 16} height="10" rx="2" fill={CARBON} />
        <path d={`M${x} ${y + 4} H${x + w}`} stroke={CALENDULA} strokeWidth="3" style={pieza(lujo, 0)} />
        {/* Ventanal: Alto de aluminio; Lujo de piso a techo con luz cálida, sala y lámpara */}
        <g style={{ transition: T }}>
          <rect x={x + 18} y={y + (lujo ? 14 : 30)} width={vidrioAncho} height={lujo ? h - 22 : 78} fill={lujo ? '#ffe7a8' : '#cfe7f2'} stroke={CARBON} strokeWidth="4" style={{ transition: T }} />
          {(lujo ? [1, 2, 3] : [1]).map((i) => <path key={i} d={`M${x + 18 + (vidrioAncho / (lujo ? 4 : 2)) * i} ${y + (lujo ? 14 : 30)} V${y + (lujo ? h - 8 : 108)}`} stroke={CARBON} strokeWidth="2.5" />)}
        </g>
        {/* Adentro, según el uso: sala (suites y casa), escritorio (oficina) o barra (local) */}
        <g style={pieza(lujo && uso !== 'oficina' && uso !== 'local', 0)}>
          <path d={`M${x + 44} ${y + h - 30} h96 v-16 h-10 v-10 h-76 v10 h-10 z`} fill="#f2ecdf" stroke={CARBON} strokeWidth="3" />
          <path d={`M${x + 180} ${y + 14} V${y + 50}`} stroke={CARBON} strokeWidth="2.5" />
          <path d={`M${x + 166} ${y + 64} h28 l-6 -14 h-16 z`} fill={CALENDULA} stroke={CARBON} strokeWidth="2.5" />
        </g>
        <g style={pieza(lujo && uso === 'oficina', 0)}>
          <rect x={x + 50} y={y + h - 56} width="120" height="8" fill="#6b4a2b" stroke={CARBON} strokeWidth="2.5" />
          <path d={`M${x + 58} ${y + h - 48} V${y + h - 10} M${x + 162} ${y + h - 48} V${y + h - 10}`} stroke={CARBON} strokeWidth="3" />
          <rect x={x + 92} y={y + h - 92} width="44" height="30" rx="3" fill={CARBON} />
          <rect x={x + 96} y={y + h - 88} width="36" height="22" fill="#9ed2f0" />
          <path d={`M${x + 114} ${y + h - 62} v6`} stroke={CARBON} strokeWidth="3" />
          <path d={`M${x + 190} ${y + h - 70} h22 v24 h-22 z M${x + 196} ${y + h - 46} v36 M${x + 206} ${y + h - 46} v36`} fill="#4c4f5a" stroke={CARBON} strokeWidth="2.5" />
          <path d={`M${x + 240} ${y + 14} V${y + 44}`} stroke={CARBON} strokeWidth="2.5" />
          <rect x={x + 226} y={y + 44} width="28" height="8" rx="3" fill={CALENDULA} stroke={CARBON} strokeWidth="2" />
        </g>
        <g style={pieza(lujo && uso === 'local', 0)}>
          <rect x={x + 40} y={y + h - 54} width="150" height="44" fill="#6b4a2b" stroke={CARBON} strokeWidth="3" />
          <rect x={x + 40} y={y + h - 60} width="150" height="8" fill="#f2ecdf" stroke={CARBON} strokeWidth="2.5" />
          <rect x={x + 60} y={y + h - 86} width="26" height="26" rx="3" fill="#8a8794" stroke={CARBON} strokeWidth="2.5" />
          <path d={`M${x + 120} ${y + h - 72} h18 v12 h-18 z`} fill="#fff" stroke={CARBON} strokeWidth="2" />
          {[0, 1, 2].map((i) => <path key={i} d={`M${x + 60 + i * 70} ${y + 14} V${y + 40}`} stroke={CARBON} strokeWidth="2" />)}
          {[0, 1, 2].map((i) => <circle key={i} cx={x + 60 + i * 70} cy={y + 46} r="7" fill={CALENDULA} stroke={CARBON} strokeWidth="2" />)}
        </g>
        <g style={pieza(lujo, 0)}>
          <rect x={x + vidrioAncho - 30} y={y + h - 44} width="22" height="30" rx="4" fill="#c96f3b" stroke={CARBON} strokeWidth="2.5" />
          <circle cx={x + vidrioAncho - 19} cy={y + h - 56} r="16" fill="#3a8050" stroke={CARBON} strokeWidth="2.5" />
        </g>
        {/* Afuera: el local lleva toldo y letrero; la oficina, su placa junto a la puerta */}
        <g style={pieza(uso === 'local', -12)}>
          <path d={`M${x + 10} ${y + 6} h${vidrioAncho + 20} l-14 34 h-${vidrioAncho - 8} z`} fill={RUBROS[(turno + k) % RUBROS.length].color} stroke={CARBON} strokeWidth="3" style={{ transition: 'fill .5s' }} />
          {Array.from({ length: 6 }, (_, i) => <path key={i} d={`M${x + 30 + i * (vidrioAncho / 6)} ${y + 6} l-4 34`} stroke="#fff" strokeWidth="6" />)}
          <rect x={madera + 10} y={y + 4} width={w * 0.3 - 20} height="24" rx="4" fill={CARBON} />
          <text key={turno} x={madera + w * 0.15} y={y + 21} textAnchor="middle" fill={RUBROS[(turno + k) % RUBROS.length].color} fontSize="13" letterSpacing="2" fontFamily="var(--font-inter)" className="p321-letrero">{RUBROS[(turno + k) % RUBROS.length].nombre}</text>
        </g>
        <g style={pieza(uso === 'oficina', -12)}>
          <rect x={madera + 14} y={y + 34} width={w * 0.3 - 28} height="26" rx="3" fill="#f2ecdf" stroke={CARBON} strokeWidth="2.5" />
          <text x={madera + w * 0.15} y={y + 52} textAnchor="middle" fill={CARBON} fontSize="14" letterSpacing="3" fontFamily="var(--font-inter)">OFICINA</text>
        </g>
        {/* Termopanel: doble línea en el vidrio */}
        <g style={pieza(ver('termopanel'), 0)}>
          <rect x={x + 25} y={y + (lujo ? 21 : 37)} width={vidrioAncho - 14} height={lujo ? h - 36 : 64} fill="none" stroke="#fff" strokeWidth="2.5" strokeDasharray="10 5" />
        </g>
        {/* Alexa: parlante con anillo que late */}
        <g style={pieza(ver('alexa'), 0)}>
          <circle cx={x + vidrioAncho - 70} cy={y + h - 26} r="10" fill={CARBON} />
          <circle className="alexa-anillo" cx={x + vidrioAncho - 70} cy={y + h - 26} r="10" fill="none" stroke="#39c6ff" strokeWidth="3" />
        </g>
        {/* Dos suites en el módulo: muro entre las dos y su número en cada una */}
        {/* Suites de este contenedor: muro entre ellas y el número de cada una (en un módulo de 60, el de arriba sigue la cuenta) */}
        <g style={pieza(numerar, 0)}>
          {suitesModulo >= 2 && <rect x={x + 18 + vidrioAncho / 2 - 4} y={y + 8} width="8" height={h - 8} fill={CARBON} />}
          {Array.from({ length: Math.max(1, suitesModulo) }, (_, i) => {
            const cx = suitesModulo >= 2 ? x + 18 + (vidrioAncho / 4) * (1 + 2 * i) : x + 18 + vidrioAncho / 2
            return (
              <g key={i}>
                <circle cx={cx} cy={y + 22} r="10" fill="#f2ecdf" stroke={CARBON} strokeWidth="2" />
                <text x={cx} y={y + 27} textAnchor="middle" fontSize="13" fill={CARBON} fontFamily="var(--font-inter)">{k * suitesModulo + i + 1}</text>
              </g>
            )
          })}
        </g>
        {/* Iluminación exterior: apliques en la madera con su luz hacia abajo */}
        {[0.42, 0.82].map((k) => (
          <g key={k}>
            <path d={`M${madera + w * 0.3 * k - 10} ${y + 40} l-16 ${h - 46} h52 l-16 -${h - 46} z`} fill="#ffd27a" opacity={lujo ? 0.32 : 0.18} />
            <rect x={madera + w * 0.3 * k - 7} y={y + 30} width="14" height="12" rx="2" fill={CARBON} />
          </g>
        ))}
        {/* Puerta pivotante de madera oscura con jalador largo */}
        <rect x={madera - 52} y={y + 24} width="42" height={h - 24} fill={lujo ? '#6b4a2b' : MADERA} stroke={CARBON} strokeWidth="4" />
        <path d={`M${madera - 20} ${y + 54} V${y + 104}`} stroke={lujo ? CALENDULA : CARBON} strokeWidth="4" strokeLinecap="round" />
      </g>
    )
  }
  // Contenedor con dos suites (estudios de 15 m²): cada mitad es una suite completa, con su ventanal, su puerta, su madera y su luz,
  // y un muro entre las dos. En un módulo de 60 van dos contenedores, uno sobre otro: el de arriba sigue la cuenta (3 y 4).
  const moduloDoble = (x: number, y: number, k: number) => {
    const mitad = w / 2
    return (
      <g key={k}>
        <rect x={x} y={y} width={w} height={h} rx="3" fill={CUERPO} />
        {!lujo && Array.from({ length: Math.floor(w / 20) }, (_, i) => <rect key={i} x={x + 10 + i * 20} y={y + 10} width="6" height={h - 20} fill={CUERPO_2} />)}
        {[0, 1].map((i) => {
          const hx = x + i * mitad
          const vx = hx + 12, va = mitad * 0.5
          const madera = hx + mitad * 0.74
          const puerta = hx + mitad * 0.58
          const n = k * 2 + i + 1
          return (
            <g key={i}>
              <rect x={madera} y={y} width={mitad * 0.26} height={h} fill={MADERA} />
              {Array.from({ length: Math.floor((mitad * 0.26) / 11) }, (_, j) => <path key={j} d={`M${madera + 6 + j * 11} ${y + 2} V${y + h - 2}`} stroke="#8f6238" strokeWidth="3" />)}
              <rect x={vx} y={y + (lujo ? 14 : 30)} width={va} height={lujo ? h - 22 : 78} fill={lujo ? '#ffe7a8' : '#cfe7f2'} stroke={CARBON} strokeWidth="4" />
              <path d={`M${vx + va / 2} ${y + (lujo ? 14 : 30)} V${y + (lujo ? h - 8 : 108)}`} stroke={CARBON} strokeWidth="2.5" />
              {/* Adentro, según el uso: cama del estudio, escritorio de la oficina o barra del local */}
              <g style={pieza(lujo || uso === 'local' || uso === 'oficina', 0)}>
                {uso === 'local' ? (
                  <>
                    <rect x={vx + 6} y={y + h - 40} width={va - 12} height="32" fill="#6b4a2b" stroke={CARBON} strokeWidth="2.5" />
                    <rect x={vx + 6} y={y + h - 45} width={va - 12} height="6" fill="#f2ecdf" stroke={CARBON} strokeWidth="2" />
                    <rect x={vx + 12} y={y + h - 64} width="18" height="18" rx="2" fill="#8a8794" stroke={CARBON} strokeWidth="2" />
                  </>
                ) : uso === 'oficina' ? (
                  <>
                    <rect x={vx + 8} y={y + h - 48} width={va - 16} height="6" fill="#6b4a2b" stroke={CARBON} strokeWidth="2" />
                    <path d={`M${vx + 14} ${y + h - 42} V${y + h - 10} M${vx + va - 14} ${y + h - 42} V${y + h - 10}`} stroke={CARBON} strokeWidth="2.5" />
                    <rect x={vx + va / 2 - 14} y={y + h - 72} width="28" height="20" rx="2" fill={CARBON} />
                    <rect x={vx + va / 2 - 11} y={y + h - 69} width="22" height="14" fill="#9ed2f0" />
                  </>
                ) : (
                  <>
                    <path d={`M${vx + 8} ${y + h - 24} h${va - 16} v-14 h-${va - 16} z`} fill="#f2ecdf" stroke={CARBON} strokeWidth="2.5" />
                    <rect x={vx + 8} y={y + h - 50} width="18" height="12" rx="3" fill="#fff" stroke={CARBON} strokeWidth="2" />
                    <path d={`M${vx + va * 0.72} ${y + 14} V${y + 44} m-10 0 h20 l-4 -10 h-12 z`} stroke={CARBON} strokeWidth="2" fill={CALENDULA} />
                  </>
                )}
              </g>
              {/* Local: cada local con su toldo y su negocio, que va cambiando */}
              <g style={pieza(uso === 'local', -10)}>
                <path d={`M${vx - 4} ${y + 6} h${va + 8} l-8 22 h-${va - 8} z`} fill={RUBROS[(turno + n) % RUBROS.length].color} stroke={CARBON} strokeWidth="2.5" style={{ transition: 'fill .5s' }} />
                <rect x={madera + 2} y={y + 4} width={mitad * 0.26 - 4} height="20" rx="3" fill={CARBON} />
                <text key={turno} x={madera + mitad * 0.13} y={y + 18} textAnchor="middle" fontSize="9" letterSpacing="1" fill={RUBROS[(turno + n) % RUBROS.length].color} fontFamily="var(--font-inter)" className="p321-letrero">{RUBROS[(turno + n) % RUBROS.length].nombre}</text>
              </g>
              <g style={pieza(ver('termopanel'), 0)}>
                <rect x={vx + 6} y={y + (lujo ? 21 : 37)} width={va - 12} height={lujo ? h - 36 : 64} fill="none" stroke="#fff" strokeWidth="2.5" strokeDasharray="10 5" />
              </g>
              {/* Puerta propia */}
              <rect x={puerta} y={y + 28} width="34" height={h - 28} fill={lujo ? '#6b4a2b' : MADERA} stroke={CARBON} strokeWidth="3.5" />
              <path d={`M${puerta + 26} ${y + 58} V${y + 100}`} stroke={lujo ? CALENDULA : CARBON} strokeWidth="3.5" strokeLinecap="round" />
              {/* Aplique de luz sobre la madera */}
              <path d={`M${madera + mitad * 0.13 - 8} ${y + 40} l-12 ${h - 46} h40 l-12 -${h - 46} z`} fill="#ffd27a" opacity={lujo ? 0.32 : 0.18} />
              <rect x={madera + mitad * 0.13 - 6} y={y + 30} width="12" height="10" rx="2" fill={CARBON} />
              {/* Número de la suite */}
              <circle cx={vx + va / 2} cy={y + 22} r="10" fill="#f2ecdf" stroke={CARBON} strokeWidth="2" />
              <text x={vx + va / 2} y={y + 27} textAnchor="middle" fontSize="13" fill={CARBON} fontFamily="var(--font-inter)">{n}</text>
            </g>
          )
        })}
        {/* Muro entre las dos suites */}
        <rect x={x + mitad - 4} y={y} width="8" height={h} fill={CARBON} />
        <rect x={x} y={y} width={w} height={h} rx="3" fill="none" stroke={CARBON} strokeWidth="4" />
        <rect x={x - 8} y={y - 8} width={w + 16} height="10" rx="2" fill={CARBON} />
        <path d={`M${x} ${y + 4} H${x + w}`} stroke={CALENDULA} strokeWidth="3" style={pieza(lujo, 0)} />
      </g>
    )
  }
  const dibujarModulo = suitesModulo >= 2 ? moduloDoble : modulo

  return (
    // Panorámica (bento): encuadre ancho que llena todo el mosaico; el paisaje se extiende a los lados para no dejar franjas.
    <svg viewBox={panoramica ? '-150 70 1200 475' : '0 30 900 500'} preserveAspectRatio={panoramica ? 'xMidYMax meet' : 'xMidYMid meet'} className="block w-full" role="img" aria-label="Vista de tu proyecto">
      <style>{`
        .alexa-anillo{transform-box:fill-box;transform-origin:center;animation:p321-anillo 1.8s ease-out infinite}
        @keyframes p321-anillo{from{transform:scale(1);opacity:1}to{transform:scale(2.4);opacity:0}}
        .humo{animation:p321-humo 3s ease-out infinite;transform-box:fill-box;transform-origin:center}
        @keyframes p321-humo{0%{transform:translate(0,0) scale(.6);opacity:.7}100%{transform:translate(18px,-70px) scale(1.8);opacity:0}}
        .burbuja{animation:p321-burbuja 1.6s ease-in infinite}
        @keyframes p321-burbuja{0%{transform:translateY(0);opacity:.9}100%{transform:translateY(-16px);opacity:0}}
        .llama{animation:p321-llama .9s ease-in-out infinite alternate;transform-box:fill-box;transform-origin:50% 100%}
        @keyframes p321-llama{from{transform:scaleY(.85) skewX(-4deg)}to{transform:scaleY(1.1) skewX(4deg)}}
        .cotizar-ya{animation:p321-latido 2.6s ease-in-out infinite}
        @keyframes p321-latido{0%,100%{transform:scale(1)}50%{transform:scale(1.025)}}
        @media (prefers-reduced-motion:reduce){.cotizar-ya{animation:none}}
        .p321-letrero{animation:p321-letrero .5s ease-out both}
        @keyframes p321-letrero{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
        .p321-pop{animation:p321-pop .55s cubic-bezier(.34,1.56,.64,1) both;transform-box:fill-box;transform-origin:50% 100%}
        @keyframes p321-pop{from{transform:scale(.92);opacity:.4}to{transform:none;opacity:1}}
        @media (prefers-reduced-motion:reduce){.alexa-anillo,.humo,.burbuja,.llama,.p321-pop{animation:none}}
      `}</style>
      <rect x="-400" y="-100" width="1700" height="700" fill="#fffdf6" />
      <circle cx={panoramica ? -40 : 96} cy={panoramica ? 140 : 86} r="40" fill={CALENDULA} />
      {/* Cerros al fondo */}
      <path d={`M-400 ${suelo} L-200 ${suelo - 70} L0 ${suelo - 20} L150 ${suelo - 90} L290 ${suelo - 30} L470 ${suelo - 120} L650 ${suelo - 40} L780 ${suelo - 100} L900 ${suelo - 50} L1080 ${suelo - 110} L1300 ${suelo - 30} V${suelo} Z`} fill="#e7efe6" />
      <rect x="-400" y={suelo} width="1700" height="90" fill="#ece2cb" />
      <path d={`M-400 ${suelo} H1300`} stroke={CARBON} strokeWidth="2" />

      {/* Glamping: bosque detrás y fogata al frente */}
      <g style={pieza(uso === 'glamping', 16)}>
        {[[40, 0.9], [100, 0.7], [820, 1.1], [875, 0.8]].map(([x, k], i) => (
          <g key={i} transform={`translate(${x} ${suelo}) scale(${k})`}>
            <rect x="-5" y="-40" width="10" height="40" fill="#6b4a2b" />
            <path d="M0 -150 L-44 -40 H44 Z" fill="#2e6b3f" stroke={CARBON} strokeWidth="3" />
            <path d="M0 -190 L-34 -100 H34 Z" fill="#3a8050" stroke={CARBON} strokeWidth="3" />
          </g>
        ))}
        <g transform={`translate(${x0 - 80} ${suelo})`}>
          <path d="M-26 0 L26 -10 M-26 -10 L26 0" stroke="#6b4a2b" strokeWidth="7" strokeLinecap="round" />
          <path className="llama" d="M0 -12 C-14 -30 -4 -44 0 -58 C6 -44 16 -30 0 -12 Z" fill={CALENDULA} stroke="#e07a1f" strokeWidth="3" />
        </g>
      </g>

      {/* Más módulos: siluetas detrás, hacia la derecha */}
      {Array.from({ length: fantasmas }, (_, k) => (
        <g key={`f${k}`} opacity={0.28 - k * 0.07} transform={`translate(${52 * (k + 1)} ${-20 * (k + 1)})`}>
          <rect x={x0} y={yTop} width={w} height={h * pisos} rx="3" fill={CUERPO} />
          <rect x={x0 + w * 0.7} y={yTop} width={w * 0.3} height={h * pisos} fill={MADERA} />
        </g>
      ))}

      {/* Biodigestor bajo tierra */}
      <g style={pieza(ver('biodigestor'), 20)}>
        <path d={`M${x0 + 60} ${suelo} V${suelo + 30} H${x0 + 110}`} stroke={CARBON} strokeWidth="4" fill="none" />
        <rect x={x0 + 110} y={suelo + 14} width="80" height="44" rx="20" fill="#2f6fb0" stroke={CARBON} strokeWidth="3" strokeDasharray="6 4" />
      </g>

      <g key={`${m2}-${acabado}-${pisos}`} className="p321-pop">
        {/* Base elevada */}
        <rect x={x0 + 10} y={suelo - 10} width={w - 20} height="10" fill="#8a8794" />
        {dibujarModulo(x0, suelo - 10 - h, 0)}
        {pisos === 2 && (
          <>
            {dibujarModulo(x0 - vuelo, suelo - 10 - h * 2 - 10, 1)}
            {/* Baranda de vidrio en la terraza que deja el voladizo */}
            <rect x={x0 + w - vuelo - 4} y={suelo - 10 - h - 46} width={vuelo + 4} height="38" fill="#cfe7f2" opacity=".6" stroke={CARBON} strokeWidth="3" />
            {/* Escalera de acero: arranca en el suelo, lejos del módulo, y llega a la terraza de arriba junto a él */}
            {Array.from({ length: 7 }, (_, i) => {
              const f = (i + 1) / 8
              return <path key={i} d={`M${x0 + w + 96 - f * 88 - 14} ${suelo - f * (h + 10)} h28`} stroke={CARBON} strokeWidth="4" />
            })}
            <path d={`M${x0 + w + 96} ${suelo} L${x0 + w + 8} ${suelo - 10 - h}`} stroke={CARBON} strokeWidth="5" />
            <path d={`M${x0 + w + 96} ${suelo - 40} L${x0 + w + 8} ${suelo - 50 - h}`} stroke={CARBON} strokeWidth="3" />
          </>
        )}
        {/* Jardineras al frente */}
        {[x0 + 24, x0 + w * 0.5].map((x, i) => (
          <g key={i}>
            <rect x={x} y={suelo - 30} width="54" height="30" fill="#c9c0ae" stroke={CARBON} strokeWidth="3" />
            {[10, 27, 44].map((dx) => <circle key={dx} cx={x + dx} cy={suelo - 36} r="12" fill="#3a8050" stroke={CARBON} strokeWidth="2.5" />)}
          </g>
        ))}
      </g>

      {/* Local: mesa con sombrilla al frente */}
      <g style={pieza(uso === 'local', 18)}>
        <path d={`M${x0 - 96} ${suelo - 92} q46 -34 92 0 z`} fill={CALENDULA} stroke={CARBON} strokeWidth="3" />
        <path d={`M${x0 - 50} ${suelo - 92} V${suelo}`} stroke={CARBON} strokeWidth="3" />
        <rect x={x0 - 80} y={suelo - 40} width="60" height="7" fill="#6b4a2b" stroke={CARBON} strokeWidth="2" />
        <path d={`M${x0 - 72} ${suelo - 33} V${suelo} M${x0 - 28} ${suelo - 33} V${suelo}`} stroke={CARBON} strokeWidth="3" />
      </g>

      {/* Techo: paneles solares, calentador, chimenea, antena */}
      <g style={pieza(ver('solar'))}>
        {[0, 1, 2].map((i) => (
          <g key={i} transform={`translate(${x0 - vuelo + 40 + i * 74} ${yTop - 38}) skewX(-18)`}>
            <rect width="64" height="26" fill="#1f3c66" stroke={CARBON} strokeWidth="2.5" />
            <path d="M21 0V26M43 0V26M0 13H64" stroke="#6fa8dc" strokeWidth="1.5" />
          </g>
        ))}
      </g>
      <g style={pieza(ver('calentador'))}>
        <rect x={x0 - vuelo + w - 150} y={yTop - 56} width="62" height="18" rx="9" fill="#d9d9d9" stroke={CARBON} strokeWidth="2.5" />
        {[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M${x0 - vuelo + w - 146 + i * 12} ${yTop - 38} l-10 26`} stroke="#555" strokeWidth="4" />)}
      </g>
      <g style={pieza(ver('chimenea'))}>
        <rect x={x0 - vuelo + w * 0.52 - 8} y={yTop - 66} width="16" height="54" fill="#5a5a5a" stroke={CARBON} strokeWidth="2.5" />
        {[0, 1, 2].map((i) => <circle key={i} className="humo" cx={x0 - vuelo + w * 0.52} cy={yTop - 74} r="9" fill="#bdb6aa" style={{ animationDelay: `${i}s` }} />)}
      </g>
      <g style={pieza(ver('internet'))}>
        <path d={`M${x0 - vuelo + w - 30} ${yTop - 10} v-26`} stroke={CARBON} strokeWidth="4" />
        <rect x={x0 - vuelo + w - 52} y={yTop - 52} width="44" height="18" rx="4" fill="#f4f4f4" stroke={CARBON} strokeWidth="2.5" transform={`rotate(-20 ${x0 - vuelo + w - 30} ${yTop - 43})`} />
      </g>

      {/* Terraza de madera con baranda de vidrio, pérgola y tina a la derecha */}
      <g style={pieza(terraza)}>
        <rect x={x0 + w} y={suelo - 18} width="200" height="18" fill={MADERA} stroke={CARBON} strokeWidth="3" />
        {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M${x0 + w + 12 + i * 22} ${suelo - 18} V${suelo}`} stroke="#8f6238" strokeWidth="2" />)}
        <rect x={x0 + w + 150} y={suelo - 58} width="50" height="40" fill="#cfe7f2" opacity=".6" stroke={CARBON} strokeWidth="3" />
      </g>
      <g style={pieza(ver('pergola'))}>
        <rect x={x0 + w + 186} y={suelo - 150} width="8" height="132" fill={CARBON} />
        <rect x={x0 + w - 4} y={suelo - 156} width="204" height="9" fill="#6b4a2b" />
        {Array.from({ length: 6 }, (_, i) => <rect key={i} x={x0 + w + 4 + i * 34} y={suelo - 166} width="14" height="10" fill={MADERA} />)}
      </g>
      <g style={pieza(ver('jacuzzi'), 18)}>
        <rect x={terraza ? x0 + w + 36 : x0 - 130} y={terraza ? suelo - 58 : suelo - 40} width="100" height="40" rx="9" fill="#c9c0ae" stroke={CARBON} strokeWidth="3" />
        <path d={`M${(terraza ? x0 + w + 36 : x0 - 130) + 8} ${(terraza ? suelo - 48 : suelo - 30)} q17 -8 34 0 t34 0 t24 0`} stroke="#5aa9d6" strokeWidth="5" fill="none" />
        {[0, 1, 2].map((i) => <circle key={i} className="burbuja" cx={(terraza ? x0 + w + 36 : x0 - 130) + 26 + i * 24} cy={(terraza ? suelo - 54 : suelo - 36)} r="3.5" fill="#9ed2f0" style={{ animationDelay: `${i * 0.45}s` }} />)}
      </g>

      {/* Balizas de jardín al frente */}
      {[x0 - 20, x0 + w * 0.36, x0 + w + 20].map((x) => (
        <g key={x}>
          <ellipse cx={x} cy={suelo} rx="22" ry="5" fill="#ffd27a" opacity=".5" />
          <rect x={x - 3} y={suelo - 26} width="6" height="26" fill={CARBON} />
          <rect x={x - 5} y={suelo - 30} width="10" height="6" rx="2" fill={CALENDULA} />
        </g>
      ))}

      {/* Airbnb: huésped que llega con su maleta y cerradura con clave */}
      <g style={pieza(uso === 'airbnb', 16)}>
        <Persona x={x0 + w * 0.7 - 120} suelo={suelo} color="#c96f3b" />
        <rect x={x0 + w * 0.7 - 96} y={suelo - 34} width="22" height="30" rx="4" fill={CALENDULA} stroke={CARBON} strokeWidth="2.5" />
        <path d={`M${x0 + w * 0.7 - 90} ${suelo - 34} v-8 h10 v8`} stroke={CARBON} strokeWidth="2.5" fill="none" />
      </g>
      {/* Glamping: pareja junto a la fogata */}
      <g style={pieza(uso === 'glamping', 16)}>
        <Persona x={x0 - 116} suelo={suelo} color="#3a8050" />
        <Persona x={x0 - 30} suelo={suelo} color="#c96f3b" />
      </g>
      {/* Hotel: huéspedes entrando y una bandera en cada lado */}
      <g style={pieza(uso === 'hotel', 16)}>
        <Persona x={x0 + w * 0.7 - 110} suelo={suelo} color="#2f5d8a" />
        <Persona x={x0 + w * 0.7 - 80} suelo={suelo} color="#c96f3b" />
        {[x0 - 60, x0 + w + 220].map((x) => (
          <g key={x}><path d={`M${x} ${suelo} V${suelo - 130}`} stroke={CARBON} strokeWidth="4" /><path d={`M${x} ${suelo - 128} h34 l-8 12 l8 12 h-34 z`} fill={CALENDULA} stroke={CARBON} strokeWidth="2.5" /></g>
        ))}
      </g>
      {/* Casa: familia, buzón y bicicleta */}
      <g style={pieza(uso === 'casa', 16)}>
        <Persona x={x0 - 90} suelo={suelo} color="#2f5d8a" />
        <Persona x={x0 - 60} suelo={suelo} color="#c96f3b" alto={0.7} />
        <rect x={x0 - 140} y={suelo - 62} width="26" height="18" rx="4" fill="#c96f3b" stroke={CARBON} strokeWidth="2.5" />
        <path d={`M${x0 - 127} ${suelo - 44} V${suelo}`} stroke={CARBON} strokeWidth="4" />
        <g transform={`translate(${x0 + w * 0.5 - 70} ${suelo - 22})`}>
          <circle cx="0" cy="10" r="12" fill="none" stroke={CARBON} strokeWidth="3" /><circle cx="40" cy="10" r="12" fill="none" stroke={CARBON} strokeWidth="3" />
          <path d="M0 10 L14 -8 H32 L40 10 M14 -8 L22 10 H0 M32 -8 L28 -16" stroke={CARBON} strokeWidth="3" fill="none" />
        </g>
      </g>
      {/* Oficina: persona con portafolio; local: clientes en la mesa */}
      <g style={pieza(uso === 'oficina', 16)}>
        <Persona x={x0 + w * 0.7 - 110} suelo={suelo} color="#4c4f5a" />
        <rect x={x0 + w * 0.7 - 98} y={suelo - 46} width="18" height="14" rx="2" fill="#6b4a2b" stroke={CARBON} strokeWidth="2" />
      </g>
      <g style={pieza(uso === 'local', 16)}>
        <Persona x={x0 - 104} suelo={suelo} color="#3a8050" />
        <Persona x={x0 + 4} suelo={suelo} color="#c96f3b" />
      </g>

      {/* Hotel: letrero en el techo */}
      <g style={pieza(uso === 'hotel')}>
        <rect x={x0 - vuelo + w / 2 - 70} y={yTop - 66} width="140" height="40" rx="6" fill={CARBON} />
        <text x={x0 - vuelo + w / 2} y={yTop - 38} textAnchor="middle" fill={CALENDULA} fontSize="24" letterSpacing="6" fontFamily="var(--font-inter)">HOTEL</text>
      </g>

      {unidades > 1 && (
        <g>
          <rect x={panoramica ? 910 : 772} y={panoramica ? 86 : 44} width="104" height="52" rx="16" fill={CARBON} />
          <text x={panoramica ? 962 : 824} y={panoramica ? 122 : 80} textAnchor="middle" fill="#fff" fontSize="28" fontFamily="var(--font-inter)">× {unidades}</text>
        </g>
      )}
    </svg>
  )
}

type Props = { whatsapp: (texto: string) => string; onVerParecido: (slug: string) => void; nombreDe: (slug: string) => string | undefined }
const PARECIDO: Record<Uso, string> = { airbnb: 'cabina-chimborazo', glamping: 'glamping-yambo', hotel: 'la-aldea-olon', casa: 'cabina-ayangue', oficina: 'cabina-ayangue', local: 'hamburguseria-riobamba' }
const semanasTexto = (s: number) => (s <= 1 ? '1 semana' : `${s} semanas`)
const MAX_POR_PRODUCTO = 10
// Mosaico del bento: no crece con su contenido (el bento mide lo alto de la pantalla) y no lleva barra propia.
const TILE = 'flex min-h-0 flex-col overflow-hidden rounded-[18px] bg-white p-3.5'
// Cada uso arranca con una combinación típica de la línea; el cliente la cambia como quiera.
const INICIAL: Record<Uso, Seleccion> = {
  airbnb: { 'm60-4x15': 1 }, glamping: { 'm60-2x30': 2, 'm30-suite': 1 }, hotel: { 'm60-4x15': 2 }, casa: { 'c60-2d': 1 }, oficina: { 'o30': 1 }, local: { 'l60-2x30': 1 },
}

export default function Calculadora({ whatsapp, onVerParecido, nombreDe }: Props) {
  const { oferta } = useOferta(null)
  // `mirando`: qué lista de módulos se ve. Lo elegido se conserva al cambiar de tipo y se va sumando (oficina + hotel + casa).
  const [mirando, setMirando] = useState<Uso>('airbnb')
  const [sel, setSel] = useState<Seleccion>(INICIAL.airbnb)
  const [acabado, setAcabado] = useState<AcabadoId>('lujo')
  const [ciudadId, setCiudadId] = useState('montanita')
  const [extras, setExtras] = useState<string[]>(['terraza'])
  const [administra321, setAdministra321] = useState(true)
  const [ajuste, setAjuste] = useState<Ajuste | null>(null)
  const [ventana, setVentana] = useState<'calculo' | 'fuentes' | null>(null)

  const setUso = (u: Uso) => setMirando(u)
  // El uso con que se calcula sale de lo elegido: hasta 4 suites es Airbnb, de 5 a 7 glamping y desde 8 hotel (Byron).
  const LIM = DATOS.suites_por_uso
  const uso = usoEfectivo(sel, mirando)
  const usoSel = usoDe(uso)
  const categorias = categoriasDe(sel)
  const mixto = categorias.length > 1
  const cambiar = (id: string, d: number) => setSel((s) => ({ ...s, [id]: Math.min(MAX_POR_PRODUCTO, Math.max(0, (s[id] || 0) + d)) }))
  const todas = useMemo(() => [...CIUDADES, OTRA], [])
  const ciudad = todas.find((c) => c.id === ciudadId) || OTRA
  const zona = ciudad.zona
  const region = zonaModelo(ciudad)
  const estados = estadoAmenidades(usosDelProyecto(sel, uso), acabado, zona)
  const activos = new Set(estados.filter((s) => s.disponible && (s.incluida || extras.includes(s.a.id))).map((s) => s.a.id))
  // Arranque en la meta de 5 a 8 años (precio de lujo y ocupación de gestión profesional, con los topes reales de la ciudad).
  // Cada cambio de la configuración vuelve a calcularlo; si el cliente pone su propio precio u ocupación, manda lo suyo.
  const [escenario, setEscenario] = useState<Escenario | null>(null)
  const [auto, setAuto] = useState(true)
  const claveConfig = JSON.stringify([sel, uso, acabado, ciudadId, [...extras].sort(), administra321])
  useEffect(() => {
    const esc = escenarioRetorno({ sel, uso, acabado, ciudad, extras, administra321 }, percentilesDe(ciudad.id))
    setEscenario(esc); setAjuste(esc.ajuste); setAuto(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [claveConfig])
  const ajustar = (a: Ajuste | null) => { setAjuste(a); setAuto(false) }

  const entrada = (admin: boolean, aj = ajuste) => calcular({ sel, uso, acabado, ciudad, extras, administra321: admin, ajuste: aj })
  const r = entrada(administra321)
  // Black Friday: el descuento de cada módulo según su tamaño (lib/oferta-reserva.ts → ahorroOferta) y la cuenta con la reserva.
  const bf = (() => {
    if (!oferta || !r) return null
    const a = ahorroOferta(oferta.descuentos, r.lineas.map((l) => ({ m2: l.m2, monto: l.precio })), r.inversion > 0 ? r.iva / r.inversion : 0)
    return a.ahorro > 0 ? { pcts: a.pcts, ahorro: a.ahorro, k: cuentaOferta(r.inversionConIva, oferta.monto_reserva, a.conIva) } : null
  })()
  const r321 = entrada(true)?.renta || null, rYo = entrada(false)?.renta || null
  // Lo medido en la ciudad, sin el precio por noche propio: es la referencia que se muestra debajo de cada precio.
  const rRef = entrada(administra321, null)
  const acabadoSel = ACABADOS.find((a) => a.id === acabado)!
  // Al cambiar quién administra, el precio por noche propio se pasa a la otra opción con la diferencia medida.
  const cambiarModo = (v: boolean) => {
    if (ajuste && ajuste.con321 !== v && r?.renta) {
      const x = entrada(v)?.renta
      if (x) setAjuste({ con321: v, ocupacion: ajuste.ocupacion == null ? null : Math.round(x.porTipo[0].mercado.ocupacion), tarifas: Object.fromEntries(Object.keys(ajuste.tarifas).map((k) => [k, x.porTipo.find((t) => t.clave === k)?.mercado.tarifa || ajuste.tarifas[k]])) })
    }
    setAdministra321(v)
  }
  const alternar = (id: string) => setExtras((e) => (e.includes(id) ? e.filter((x) => x !== id) : [...e, id]))
  const anios = (meses: number) => (meses < 24 ? `${meses} meses` : `${(meses / 12).toLocaleString('es-EC', { maximumFractionDigits: 1 })} años`)
  const opciones = useMemo(() => todas.map((c) => ({
    id: c.id, label: c.label, zona: c.zona || 'Otras',
    detalle: c.id === 'otra' ? `Promedio de Ecuador · ocupación ${pct(c.ocupacion)} · ${usd(c.tarifa)} por noche` : `Ocupación ${pct(c.ocupacion)} · ${usd(c.tarifa)} por noche`,
  })), [todas])
  const mayor = r ? Math.max(...PRODUCTOS.filter((p) => (sel[p.id] || 0) > 0).map((p) => p.m2)) : 30
  // Suites por módulo del módulo que más lleva el proyecto: el dibujo muestra el muro y el número de cada suite.
  const principal = PRODUCTOS.filter((p) => (sel[p.id] || 0) > 0).sort((a, b) => (sel[b.id] || 0) - (sel[a.id] || 0))[0]
  // Suites por contenedor del módulo que más lleva el proyecto: el dibujo muestra cada contenedor con sus suites.
  const suitesModulo = principal && principal.unidades > 1 ? principal.unidades / principal.contenedores : principal?.unidades || 1
  // Cada uso tiene sus propios módulos (Byron, 01/11): renta (suites), casa, oficina o local comercial.
  const productosUso = PRODUCTOS.filter((p) => p.usos.includes(mirando))
  const PALABRA: Record<Uso, [string, string]> = { airbnb: ['suite', 'suites'], glamping: ['suite', 'suites'], hotel: ['habitación', 'habitaciones'], casa: ['casa', 'casas'], oficina: ['oficina', 'oficinas'], local: ['local', 'locales'] }
  const suitesTexto = (k: number) => (mixto ? `${k} ${k === 1 ? 'espacio' : 'espacios'}` : `${k} ${k === 1 ? PALABRA[uso][0] : PALABRA[uso][1]}`)

  // Lo que armó el cliente, para el CRM (el embudo lo manda junto con sus datos).
  const configTexto = JSON.stringify(r ? {
    ciudad: ciudad.label, uso: mixto ? categorias.map((c) => usoDe(c === 'renta' ? uso : c).nombre).join(' + ') : usoSel.nombre, acabado: acabadoSel.nombre,
    proyecto: `${r.lineas.map((l) => `${l.cant} × ${l.nombre}`).join(', ')} · ${r.m2} m² · ${r.suites.length} suites`, precio_con_iva: Math.round(r.inversionConIva),
  } : { ciudad: ciudad.label, uso: usoSel.nombre, acabado: acabadoSel.nombre })
  // La cotización que se lleva el visitante (PDF): todo sale de este mismo cálculo.
  useEffect(() => {
    if (!r) { guardarCotizacion(null); return }
    guardarCotizacion({
      ciudad: ciudad.label, uso: mixto ? categorias.map((c) => usoDe(c === 'renta' ? uso : c).nombre).join(' + ') : usoSel.nombre, acabado: acabadoSel.nombre, incluye: acabadoSel.incluye,
      lineas: r.lineas.map((l) => ({ texto: `${l.cant} × ${l.nombre}`, monto: l.precio, m2: l.m2 })), extras: r.extras.map((x) => ({ texto: x.nombre, monto: x.total })), porCotizar: r.porCotizar,
      flete: r.flete, subtotal: r.inversion, iva: r.iva, total: r.inversionConIva, m2: r.m2, unidades: suitesTexto(r.suites.length), contenedores: r.contenedores,
      obraM2: r.obraM2, tradicionalM2: trad.m2, difTradPct: difTrad, semanas: r.semanas,
      renta: r.renta ? {
        ganancia: r.renta.ganancia, roi: r.renta.roi, recupera: r.renta.mesRecupera ? anios(r.renta.mesRecupera) : 'más de 10 años', diezAnios: r.renta.diezAnios, mesInicio: r.renta.mesInicio,
        administra: administra321 ? `Lo administra 321 (honorarios del ${DATOS.gestion_321.pct} % de la ganancia)` : 'Lo administras tú',
        supuesto: auto && escenario?.ajustado ? textoEscenario : ajuste ? 'Con el precio por noche y la ocupación que pusiste.' : 'Con el promedio medido del mercado en esa ciudad.',
        tipos: r.renta.porTipo.map((t) => ({ texto: `${t.cant} × ${t.etiqueta}`, ocupacion: t.mercado.ocupacion, tarifa: t.mercado.tarifa })),
      } : null,
      pago: {
        medios: DATOS.pago.medios, recargoTarjetaPct: DATOS.pago.recargo_tarjeta_pct, totalTarjeta: r.inversionConIva * (1 + DATOS.pago.recargo_tarjeta_pct / 100),
        desembolsos: DATOS.pago.desembolsos.map((pct, i) => ({ pct, hito: DATOS.pago.hitos[i], monto: r.inversionConIva * pct / 100 })), garantia: DATOS.garantia.texto,
      },
      fuentes: [
        `Precio de cada módulo: su presupuesto por partidas. ${POR_QUE_CHICOS} Como referencia: ${trad.fuente}.`,
        ...(r.renta ? [`Ocupación y tarifa: ${MERCADO.fuente}, ${MERCADO.periodo}.`, `Gestión profesional: ${DATOS.gestion_321.fuente}.`] : []),
        `Transporte, logística y maniobras de instalación: ${usd(DATOS.flete.precio)} por contenedor fuera de Quito y los valles, ya sumados al precio de cada módulo.`,
      ],
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [r, ciudad, usoSel, acabadoSel, administra321, auto, escenario, ajuste])

  const mensaje = useMemo(() => {
    if (!r) return ''
    const ex = r.extras.map((x) => x.nombre.toLowerCase())
    return [
      `Hola, armé mi proyecto en su página y quiero la cotización formal:`,
      `• ${mixto ? categorias.map((c) => usoDe(c === 'renta' ? uso : c).nombre).join(' + ') : usoSel.nombre} · acabado ${acabadoSel.nombre}`,
      ...r.lineas.map((l) => `• ${l.cant} × ${l.nombre}`),
      `• Total: ${r.m2} m², ${suitesTexto(r.suites.length)}`,
      ex.length ? `• Extras: ${ex.join(', ')}` : '',
      `• Ciudad: ${ciudad.label}`,
      `• Precio final: ${usd(r.inversionConIva)} con IVA (subtotal ${usd(r.inversion)} + IVA)`,
      r.semanas ? `• Obra: ${semanasTexto(r.semanas)}` : '',
      r.renta ? `• Proyección (${administra321 ? 'lo administra 321' : 'lo administro yo'}${ajuste ? ', con mi supuesto' : ''}): ${usd(r.renta.ganancia)} al mes, ${pct(r.renta.roi)} al año, recupero en ${r.renta.mesRecupera ? anios(r.renta.mesRecupera) : '—'}` : '',
      'Mi terreno está en: ',
    ].filter(Boolean).join('\n')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [r, usoSel, acabadoSel, ciudad, administra321, ajuste])

  const boton = (activo: boolean): React.CSSProperties => (activo ? { background: CARBON, color: '#fff', borderColor: CARBON } : { borderColor: 'rgba(35,33,44,.3)' })
  // El gráfico compara la renta con lo MISMO que usa «Recuperas en»: con tipos mezclados (p. ej. suites + casa para vivir), solo la parte
  // de renta. Antes la raya era todo el proyecto y la línea no la cruzaba en el punto (Byron, 2026-11-04: «el gráfico está mal»).
  const total = r ? r.renta?.inversion ?? r.inversionConIva : 0
  const soloRenta = !!r?.renta && r.renta.inversion < r.inversionConIva - 1
  const puntos = r?.renta ? Array.from({ length: 121 }, (_, mes) => Math.max(0, mes - (r.renta!.mesInicio - 1)) * r.renta!.ganancia) : []
  const tope = r ? Math.max(total * 1.15, puntos[120] || 0) : 1
  const ventaja = r321 && rYo ? r321.ganancia - rYo.ganancia : null
  // Si en esta ciudad rinde poco, las ciudades donde este mismo proyecto rinde más. Solo las que tienen suficientes
  // anuncios medidos para cada tipo de suite: con pocos, el promedio no es firme.
  const mejores = r?.renta && r.renta.roi < DATOS.rinde_poco_pct && !ajuste
    ? CIUDADES.filter((c) => c.id !== ciudadId).map((c) => {
        const x = calcular({ sel, uso, acabado, ciudad: c, extras, administra321 })?.renta
        return { c, firme: !!x && x.porTipo.every((t) => (t.medido.anuncios || 0) >= DATOS.sugerir_min_anuncios), roi: x?.roi ?? 0 }
      }).filter((x) => x.firme && x.roi > r.renta!.roi).sort((a, b) => b.roi - a.roi).slice(0, 3)
    : []
  // Ocupación medida promedio de las suites elegidas (para la barra de ajuste).
  // Más unidades, menos tiempo de retorno: la cuenta con un módulo más del que más lleva el proyecto (reparte lo que es
  // del proyecto, como el internet). Solo se dice si de verdad recupera antes.
  const masUno = (() => {
    if (!r?.renta?.mesRecupera) return null
    const top = PRODUCTOS.filter((p) => (sel[p.id] || 0) > 0).sort((a, b) => (sel[b.id] || 0) - (sel[a.id] || 0))[0]
    if (!top || (sel[top.id] || 0) >= MAX_POR_PRODUCTO) return null
    const x = calcular({ sel: { ...sel, [top.id]: (sel[top.id] || 0) + 1 }, uso, acabado, ciudad, extras, administra321, ajuste })?.renta
    const antes = r.renta.mesRecupera - (r.renta.mesInicio - 1), despues = x?.mesRecupera ? x.mesRecupera - (x.mesInicio - 1) : null
    return despues && despues < antes ? { producto: top, antes, despues } : null
  })()
  const medidaOcup = rRef?.renta ? rRef.renta.porTipo.reduce((s, t) => s + t.mercado.ocupacion * t.cant, 0) / Math.max(1, rRef.renta.porTipo.reduce((s, t) => s + t.cant, 0)) : 0
  // Estrategia para acelerar el retorno, calculada con la configuración del cliente (cada número es una cuenta, no un supuesto).
  const estrategias = (() => {
    const base = r?.renta
    if (!base) return [] as { titulo: string; texto: string; corto: string }[]
    const lista: { titulo: string; texto: string; corto: string }[] = []
    const meses = (y: { mesRecupera: number | null; mesInicio: number }) => (y.mesRecupera ? y.mesRecupera - (y.mesInicio - 1) : Infinity)
    const con = (aj: Ajuste) => calcular({ sel, uso, acabado, ciudad, extras, administra321, ajuste: aj })?.renta
    // 1 · Precio por noche 10 % más alto
    const tarifas = Object.fromEntries(base.porTipo.map((t) => [t.clave, Math.round(t.mercado.tarifa * 1.1)]))
    const p10 = con({ ocupacion: ajuste?.ocupacion ?? null, tarifas, con321: administra321 })
    if (p10 && p10.ganancia > base.ganancia) lista.push({ titulo: 'Precio',
      texto: `Cobra 10 % más por noche (${base.porTipo.map((t) => `suite de ${t.clave.split('-')[0]} m²: ${usd(t.mercado.tarifa)} → ${usd(Math.round(t.mercado.tarifa * 1.1))}`).join('; ')}): ganas ${usd(p10.ganancia - base.ganancia)} más al mes y tu rentabilidad sube a ${pct(p10.roi)}. Ese precio se sostiene con fotos profesionales, un anuncio bien escrito y respuestas en minutos.`,
      corto: `Cobra 10 % más por noche: +${usd(p10.ganancia - base.ganancia)} al mes y ${pct(p10.roi)} al año. Fotos profesionales y respuesta en minutos.` })
    // 2 · Ocupación necesaria para recuperar en 5 años
    const hoy = ajuste?.ocupacion ?? medidaOcup
    if (meses(base) > 60) {
      for (let o = Math.ceil(hoy) + 1; o <= 95; o++) {
        const y = con({ ocupacion: o, tarifas: ajuste?.tarifas || {}, con321: administra321 })
        if (y && meses(y) <= 60) {
          lista.push({ titulo: 'Ocupación', texto: `Para recuperar tu inversión en 5 años necesitas ${pct(o)} de ocupación (hoy ${pct(hoy)}). Llena de lunes a jueves con estadías largas: teletrabajo y viajes de trabajo, con descuento semanal y mensual.`,
            corto: `Con ${pct(o)} de ocupación (hoy ${pct(hoy)}) recuperas en 5 años: estadías largas entre semana.` })
          break
        }
      }
    }
    // 3 · El módulo que más rinde en esta ciudad
    const porProducto = productosUso.map((p) => ({ p, roi: calcular({ sel: { [p.id]: 1 }, uso, acabado, ciudad, extras, administra321, ajuste })?.renta?.roi ?? 0 })).sort((a, b) => b.roi - a.roi)
    const mejor = porProducto[0]
    if (mejor && mejor.roi > base.roi + 0.5) lista.push({ titulo: 'Mezcla', texto: `En ${ciudad.label} el ${mejor.p.nombre} es el módulo que más rinde: ${pct(mejor.roi)} al año, frente a ${pct(base.roi)} de tu proyecto. Súmalo o cambia parte de tu mezcla.`,
      corto: `En ${ciudad.label} el ${mejor.p.nombre} rinde ${pct(mejor.roi)} al año (tu mezcla: ${pct(base.roi)}).` })
    // 4 · A quién venderle cada suite
    const pequenas = base.porTipo.some((t) => t.clave.endsWith('-0') || t.clave.endsWith('-1'))
    const grandes = base.porTipo.some((t) => Number(t.clave.split('-')[1]) >= 2)
    lista.push({ titulo: 'A quién venderle', texto: [
      pequenas ? 'Suites de 15 y 30 m²: parejas, escapadas de fin de semana y nómadas digitales que buscan diseño y silencio.' : '',
      grandes ? 'Suite de 60 m² con 2 dormitorios: familias y grupos de amigos; cobra por persona adicional y por mascota.' : '',
      'Publica en Airbnb y en Booking a la vez, y guarda los datos de tus huéspedes para que vuelvan sin comisión.',
    ].filter(Boolean).join(' '),
      corto: `${pequenas ? 'Parejas y nómadas digitales' : 'Familias y grupos'}${pequenas && grandes ? '; familias en las de 60' : ''}: Airbnb y Booking a la vez, y huéspedes que vuelven sin comisión.` })
    return lista
  })()

  // Lo que se lee en el mosaico «Cómo acelerar»: una línea por consejo, con su número (cuentas sobre la configuración).
  const consejos: { texto: string; accion?: { texto: string; hacer: () => void } }[] = [
    ...(ventaja !== null && ventaja > 0 && !administra321 ? [{ texto: `Con la gestión de 321 ganas ${usd(ventaja)} más al mes, aunque pagues honorarios del ${DATOS.gestion_321.pct} %.`, accion: { texto: 'Ver con 321', hacer: () => cambiarModo(true) } }] : []),
    ...estrategias.map((x) => ({ texto: x.corto })),
    ...(masUno ? [{ texto: `Con un ${masUno.producto.nombre} más recuperas en ${anios(masUno.despues)} en vez de ${anios(masUno.antes)}.`, accion: { texto: 'Agregar', hacer: () => cambiar(masUno.producto.id, 1) } }] : []),
    ...(mejores[0] ? [{ texto: `Este mismo proyecto rinde ${pct(mejores[0].roi)} al año en ${mejores[0].c.label}.`, accion: { texto: 'Verlo', hacer: () => setCiudadId(mejores[0].c.id) } }] : []),
  ].slice(0, 4)

  // Cómo se llegó a la meta, en palabras del cliente y con los topes de la ciudad (todo dato publicado, nada estimado).
  const textoEscenario = escenario?.ajustado ? [
    `Armado para recuperar en ${r?.renta?.mesRecupera ? anios(r.renta.mesRecupera) : '—'} con números de una suite de lujo bien gestionada en ${ciudad.label}:`,
    escenario.ocupacion ? ` ${pct(escenario.ocupacion.usada)} de ocupación (promedio ${pct(escenario.ocupacion.mercado)}; el 25 % de anuncios que más se llena logra ${escenario.ocupacion.tope ? pct(escenario.ocupacion.tope) : '—'})` : '',
    escenario.precio ? `${escenario.ocupacion ? ' y' : ''} precio por noche ${escenario.precio.subePct} % sobre el de la gestión profesional, sin pasar el del 10 % de anuncios más caros (${escenario.precio.tope ? `${usd(escenario.precio.tope)} o más` : '—'}).` : '.',
    escenario.llegaAlMaximo ? '' : ` Aun así pasa de ${RETORNO_META.maximo} años en esta ciudad: prueba otra o cambia la mezcla.`,
  ].join('') : ''
  const trad = tradicional(ciudad, acabado)
  const difTrad = r ? (r.obraM2 / trad.m2 - 1) * 100 : 0
  const regionNombre = region === 'costa' ? 'la Costa' : region === 'oriente' ? 'la Amazonía' : 'la Sierra'
  const comparacion = r && (
    <div className="rounded-[14px] px-4 py-3" style={{ background: difTrad <= 0 ? '#e8f2ec' : '#f6f1e6' }}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-[14px] font-normal">
        <span>Tu obra en contenedor <b className="font-medium">{usd(r.obraM2)}/m²</b></span>
        <span className="opacity-75">Construcción tradicional (bloque, cemento, hierro) {acabadoSel.nombre.toLowerCase() === 'lujo' ? 'de lujo' : 'de gama alta'} en {regionNombre}: {usd(trad.m2)}/m²</span>
      </div>
      <p className="mt-1 text-[13px] font-normal" style={{ color: difTrad <= 0 ? PINO : CARBON }}>
        {difTrad <= 0 ? `${Math.round(-difTrad)} % menos que construir lo mismo de forma tradicional, y en semanas.` : `${Math.round(difTrad)} % más que la construcción tradicional por m²: se compensa con el tiempo (semanas, no meses) y la renta que empieza antes.`}
      </p>
    </div>
  )

  return (
    <div>
      <p className="mb-8 max-w-[70ch] rounded-[14px] px-4 py-3 text-[15px] font-normal" style={{ background: '#fff', borderLeft: `4px solid ${CALENDULA}` }}>
        Estas son unidades de <b className="font-medium">gama alta y de lujo</b>. No se comparan con vivienda social ni de clase media:
        se comparan con la construcción tradicional (bloque, cemento, hierro) de lujo de la misma región, y ahí nuestro precio por metro cuadrado es de los más competitivos del mercado.
      </p>
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
      {/* Elecciones */}
      <div className="min-w-0 lg:col-span-5 space-y-9">
        {/* Pegado arriba, debajo de la franja de Black Friday cuando está a la vista (--bf-franja): nada del dibujo queda tapado */}
        <div className="lg:hidden sticky z-10 overflow-hidden rounded-[40px_4px_4px_4px] bg-white shadow-[0_8px_24px_rgba(35,33,44,.12)] transition-[top] duration-500" style={{ top: 'calc(var(--bf-franja, 0px) + 8px)' }}>
          <Dibujo m2={mayor} acabado={acabado} extras={activos} unidades={r?.modulos || 1} uso={uso} suitesModulo={suitesModulo} numerar={(principal?.unidades || 1) > 1} extraContenedores={Math.max(0, (principal?.contenedores || 1) - 2)} />
        </div>
        <fieldset className="min-w-0">
          <legend className="text-[13px] font-normal uppercase">1 · Dónde lo construimos</legend>
          <div className="mt-3"><ElegirCiudad opciones={opciones} valor={ciudadId} onCambiar={setCiudadId} /></div>
          <p className="mt-2 text-[13px] font-normal opacity-70">
            {region === 'costa' ? 'En la Costa el precio incluye la pintura que refleja el sol en el techo y la base elevada; el contenedor sale de Guayaquil, junto al puerto. '
              : region === 'oriente' ? 'En la Amazonía el precio incluye la protección contra la humedad y un segundo techo con aleros; el contenedor sale de nuestro centro de acopio en Santa Rosa, Tambillo. '
              : 'El contenedor sale de nuestro centro de acopio en Santa Rosa, Tambillo. '}
            {r?.flete ? `El precio de cada módulo ya incluye el transporte, la logística y las maniobras de instalación hasta tu terreno (${usd(DATOS.flete.precio)} por contenedor).` : 'Transporte, logística y maniobras de instalación: incluidos en tu precio.'}
          </p>
        </fieldset>

        <fieldset className="min-w-0">
          <legend className="text-[13px] font-normal uppercase">2 · Para qué</legend>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {/* Cada módulo elegido se marca en una sola tarjeta: la del uso que tiene el proyecto (Airbnb, glamping u hotel según las
                suites) o, si no la tiene, la suya (Byron, 2026-11-03: «debe marcarse solo lo que realmente se ha elegido»). */}
            {USOS.map((u) => (
              <button key={u.id} type="button" onClick={() => setUso(u.id)} aria-pressed={mirando === u.id} className="rounded-[14px] border px-4 py-3 text-left transition-colors" style={boton(mirando === u.id)}>
                <span className="block text-[18px] font-normal">{u.nombre}</span><span className="block text-[13px] font-normal opacity-70">{u.detalle}</span>
                {(() => { const n = PRODUCTOS.filter((p) => (p.usos.includes(uso) ? uso : p.usos[0]) === u.id && (sel[p.id] || 0) > 0).reduce((t, p) => t + (sel[p.id] || 0), 0); return n > 0 ? <span className="mt-1 block text-[12px] font-medium" style={{ color: mirando === u.id ? CALENDULA : CARBON }}>✓ {n} {n === 1 ? 'módulo elegido' : 'módulos elegidos'}</span> : null })()}
              </button>
            ))}
          </div>
          <p className="mt-2 text-[12px] font-normal opacity-60">Puedes elegir módulos de cualquier tipo y sumarlos: lo que eliges se queda al cambiar de tipo.</p>
          {usoSel.renta && <p className="mt-2 text-[12px] font-normal opacity-60">Hasta {LIM.glamping - 1} suites es Airbnb, de {LIM.glamping} a {LIM.hotel - 1} es glamping y desde {LIM.hotel} es hotel: el uso cambia solo según las suites que sumes.</p>}
        </fieldset>

        <fieldset className="min-w-0">
          <legend className="text-[13px] font-normal uppercase">3 · Acabados</legend>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {ACABADOS.map((a) => {
              const x = calcular({ sel, uso, acabado: a.id, ciudad, extras: [], administra321 })
              return (
                <button key={a.id} type="button" onClick={() => setAcabado(a.id)} aria-pressed={acabado === a.id} className="rounded-[14px] border px-4 py-3 text-left transition-colors" style={boton(acabado === a.id)}>
                  <span className="block text-[18px] font-normal">{a.nombre}</span>
                  {x && <span className="block text-[13px] font-normal opacity-80">{usd(x.inversionConIva)} con IVA</span>}
                  <ul className="mt-2 space-y-0.5 text-[12px] font-normal opacity-75">{a.incluye.map((t) => <li key={t}>· {t}</li>)}</ul>
                </button>
              )
            })}
          </div>
        </fieldset>

        <fieldset className="min-w-0">
          <legend className="text-[13px] font-normal uppercase">4 · Arma tu proyecto con nuestros módulos</legend>
          <p className="mt-2 text-[14px] font-normal opacity-75">{mirando === 'casa' ? 'Elige el tamaño de tu casa: cada una llega con sus dormitorios, baños, cocina y sala.'
            : mirando === 'oficina' ? 'Una oficina en planta libre o varias con su propia puerta y baño: combínalas como necesites.'
            : mirando === 'local' ? 'Locales con su propia puerta a la calle y su baño: uno grande o varios pequeños para arrendar a cafeterías, barberías o tiendas.'
            : 'Suma los que quieras y combínalos. Cada suite tiene su baño, su mesón de cocina y su puerta propia. Más suites, más noches para vender: en tu detalle ves cuánto cambia tu tiempo de retorno.'}</p>
          <ul className="mt-3 space-y-2">
            {productosUso.map((p) => {
              const k = sel[p.id] || 0
              const pr = precioModulo(p, acabado, ciudad)
              return (
                <li key={p.id} className="flex flex-col gap-3 rounded-[14px] border px-4 py-3 transition-colors" style={k ? { borderColor: CARBON, background: '#fff' } : { borderColor: 'rgba(35,33,44,.2)' }}>
                  <div className="flex items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <span className="block text-[17px] font-normal">{p.nombre}</span>
                    <span className="block text-[13px] font-normal opacity-70">{p.detalle}</span>
                    <span className="block text-[15px] font-normal">{usd(pr + Math.round(pr * LINEA.iva))} <span className="text-[12px] opacity-60">con IVA · {usd(pr)} + IVA</span></span>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <button type="button" onClick={() => cambiar(p.id, -1)} disabled={!k} className="h-10 w-10 rounded-full border text-[20px] disabled:opacity-30" style={{ borderColor: 'rgba(35,33,44,.3)' }} aria-label={`Quitar un ${p.nombre}`}>−</button>
                    <span className="min-w-[2ch] text-center text-[24px] tracking-[-0.03em]" aria-live="polite">{k}</span>
                    <button type="button" onClick={() => cambiar(p.id, 1)} disabled={k >= MAX_POR_PRODUCTO} className="h-10 w-10 rounded-full border text-[20px] disabled:opacity-30" style={{ borderColor: 'rgba(35,33,44,.3)' }} aria-label={`Agregar un ${p.nombre}`}>+</button>
                  </div>
                  </div>
                  <PlanoModulo id={p.id} nombre={p.nombre} seleccionado={k > 0} />
                </li>
              )
            })}
            <li className="px-1 text-[11px] font-normal leading-[1.4] opacity-55">
              El precio por m² baja con el tamaño: los módulos de 60 m² aprovechan mejor el baño, la cocina y el calefón. En la Amazonía
              se suma protección extra para el clima.
            </li>
            <li className="rounded-[20px] p-5 sm:p-6" style={{ background: CARBON, color: '#fff' }}>
              <span className="block text-[13px] font-normal uppercase tracking-[0.06em]" style={{ color: CALENDULA }}>Proyecto a tu medida</span>
              <span className="mt-1 block text-[26px] leading-[1.1] tracking-[-0.02em]">{uso === 'casa' ? '¿Más de 120 m² o una distribución propia?' : '¿Más grande o con otra distribución?'}</span>
              <span className="mt-2 block text-[14px] font-normal opacity-85">La armamos con estos mismos módulos unidos y ajustamos la distribución a tu gusto. Súmalos aquí para ver el precio y escríbenos para el diseño.</span>
              <a href={whatsapp('Hola, quiero una casa de más de 60 m² en contenedores, a mi medida. ¿Me ayudan con el diseño?')} target="_blank" rel="noopener noreferrer" data-origen="Casa a medida de más de 60 m²" data-config={configTexto}
                className="mt-4 inline-flex items-center gap-2 rounded-[14px] px-5 py-3 text-[16px] font-normal" style={{ background: CALENDULA, color: CARBON }}>
                Diseñar mi casa a medida <ArrowRight size={16} />
              </a>
            </li>
          </ul>
        </fieldset>

        <fieldset className="min-w-0">
          <legend className="text-[13px] font-normal uppercase">5 · Extras</legend>
          <div className="mt-3 flex flex-wrap gap-2">
            {estados.map(({ a, disponible, incluida, motivo }) => {
              const on = disponible && (incluida || extras.includes(a.id))
              const precio = precioAmenidad(a, 30)
              const detalle = incluida ? '· incluida' : !disponible ? `· ${motivo}` : precio === null ? '· se cotiza'
                : a.por === 'proyecto' ? `· ${usd(precio)}${a.mensual ? ` + ${usd(a.mensual)}/mes` : ''}`
                : a.por === 'unidad' ? `· ${usd(precio)} por suite` : `· ${usd(precio)} por cada 30 m²`
              return (
                <button key={a.id} type="button" disabled={!disponible || incluida} onClick={() => alternar(a.id)} aria-pressed={on} title={motivo || a.fuente}
                  className="rounded-full border px-3.5 py-2 text-left text-[14px] font-normal transition-all disabled:cursor-not-allowed"
                  style={!disponible ? { borderColor: 'rgba(35,33,44,.15)', opacity: 0.4 } : on ? { background: CALENDULA, borderColor: CALENDULA } : { borderColor: 'rgba(35,33,44,.3)' }}>
                  {on ? '✓ ' : '+ '}{a.nombre}<span className="ml-1.5 opacity-70">{detalle}</span>
                </button>
              )
            })}
          </div>
        </fieldset>

        {usoSel.renta && r?.renta && rRef?.renta && (
          <fieldset className="min-w-0">
            <legend className="text-[13px] font-normal uppercase">6 · Tu precio por noche</legend>
            <p className="mt-2 text-[14px] font-normal opacity-75">Pon el precio que quieres cobrar. Debajo de cada uno ves lo que se mide hoy en {ciudad.label}{administra321 ? ' con la gestión de 321' : ''}.</p>
            {auto && escenario?.ajustado && <p className="mt-2 rounded-[12px] px-3 py-2 text-[13px] font-normal" style={{ background: '#e8f2ec' }}>{textoEscenario}</p>}
            <ul className="mt-3 space-y-2">
              {r.renta.porTipo.map((t) => {
                const ref = rRef.renta!.porTipo.find((x) => x.clave === t.clave)!.mercado
                const propio = ajuste?.tarifas[t.clave]
                return (
                  <li key={t.clave} className="rounded-[14px] border px-4 py-3" style={{ borderColor: propio ? CARBON : 'rgba(35,33,44,.2)', background: propio ? '#fff' : undefined }}>
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[15px] font-normal">{t.cant} × {t.etiqueta}</span>
                      <label className="flex items-center gap-1 rounded-[10px] border px-2 py-1" style={{ borderColor: 'rgba(35,33,44,.3)' }}>
                        <span className="text-[16px]">$</span>
                        <input type="number" inputMode="numeric" min={1} max={2000} value={propio ?? ref.tarifa} aria-label={`Precio por noche de ${t.etiqueta}`}
                          onChange={(e) => {
                            const v = Math.round(Number(e.target.value))
                            const tarifas = { ...(ajuste?.tarifas || {}) }
                            if (v > 0 && v !== ref.tarifa) tarifas[t.clave] = v; else delete tarifas[t.clave]
                            ajustar({ ocupacion: ajuste?.ocupacion ?? null, tarifas, con321: administra321 })
                          }}
                          className="w-[5ch] bg-transparent text-right text-[18px] outline-none" />
                        <span className="text-[13px] opacity-70">/noche</span>
                      </label>
                    </div>
                    <p className="mt-1 text-[12px] font-normal opacity-70">Medido: {usd(ref.tarifa)} por noche · ocupación {pct(ref.ocupacion)}</p>
                  </li>
                )
              })}
            </ul>
            <label className="mt-4 block">
              <span className="flex justify-between text-[14px] font-normal"><span>Ocupación</span><span>{pct(ajuste?.ocupacion ?? medidaOcup)}{ajuste?.ocupacion == null ? <span className="opacity-60"> medida</span> : null}</span></span>
              <input type="range" min={5} max={90} step={1} value={Math.round(ajuste?.ocupacion ?? medidaOcup)} onChange={(e) => ajustar({ ocupacion: Number(e.target.value), tarifas: ajuste?.tarifas || {}, con321: administra321 })} className="mt-2 w-full accent-[#006434]" />
            </label>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[13px] font-normal">
              {ajuste && <button type="button" className="underline" onClick={() => ajustar(null)}>Ver con el promedio del mercado</button>}
              {!auto && escenario?.ajuste && <button type="button" className="underline" style={{ color: PINO }} onClick={() => { setAjuste(escenario.ajuste); setAuto(true) }}>Volver a la meta de {RETORNO_META.minimo} a {RETORNO_META.maximo} años</button>}
            </div>
          </fieldset>
        )}
      </div>

      {/* Bento: foto, precio, renta, gráfico, comparación, desglose y estrategias, todo a la vista a la vez. En pantalla grande queda
          fijo mientras se configura a la izquierda y mide lo alto de la pantalla (sin barras internas); en celular se apila. */}
      <div className="min-w-0 lg:col-span-7 lg:sticky lg:top-[calc(var(--bf-franja,0px)+0.75rem)] lg:h-[calc(100vh-1.5rem-var(--bf-franja,0px))] lg:transition-[top]">
        {!r && <div className="rounded-[20px] bg-white p-6 text-[17px] font-normal">Suma al menos un módulo para ver el precio, los tiempos y cuánto te deja.</div>}
        {r && (
          // Las tarjetas toman la altura que necesitan y el dibujo se ajusta al espacio que sobra: así ninguna tarjeta se desborda
          // (Byron, 2026-11-03: «la tarjeta Tu proyecto está desbordada»; antes las filas eran proporciones fijas de la pantalla).
          <div id="tu-proyecto" className="grid gap-2.5 lg:h-full lg:grid-flow-dense lg:grid-cols-6 lg:grid-rows-[minmax(0,1fr)_auto_auto_auto]">
            {/* Foto del proyecto */}
            <div className="hidden lg:flex lg:col-span-6 min-h-0 overflow-hidden rounded-[40px_4px_4px_4px] [&>svg]:h-full [&>svg]:w-full" style={{ background: 'linear-gradient(#fffdf6 0 84.2%, #23212c 84.2% calc(84.2% + 1px), #ece2cb calc(84.2% + 1px))' }}>
              <Dibujo m2={mayor} acabado={acabado} extras={activos} unidades={r.modulos} uso={uso} suitesModulo={suitesModulo} numerar={(principal?.unidades || 1) > 1} extraContenedores={Math.max(0, (principal?.contenedores || 1) - 2)} panoramica />
            </div>

            {/* Precio final */}
            <div className={`${TILE} lg:col-span-2 justify-between`} style={{ background: CARBON, color: '#fff' }}>
              <div>
                <p className="text-[11px] font-normal uppercase tracking-[0.05em] opacity-70">Precio final con IVA</p>
                <Cifra valor={r.inversionConIva} className="block text-[34px] xl:text-[40px] leading-[1] tracking-[-0.04em]" />
                {/* Con la oferta, en lugar del subtotal va el precio total con Black Friday (la tarjeta no da para más líneas) */}
                {bf ? <p className="mt-1 text-[12px] font-normal leading-snug"><b style={{ color: CALENDULA }}>Black Friday {etiquetaPct(bf.pcts)} · Ahorras {usd(bf.ahorro)} + IVA</b> · con descuento {usd(bf.k.precioTotal)}</p>
                  : <p className="mt-1 text-[11px] font-normal opacity-70">Subtotal {usd(r.inversion)} + IVA {usd(r.iva)}</p>}
                <p className="mt-2 text-[12px] font-normal opacity-85">{r.modulos} {r.modulos === 1 ? 'módulo' : 'módulos'} · {r.m2} m² · {suitesTexto(r.suites.length)} · {acabadoSel.nombre}</p>
              </div>
              <a href={whatsapp(mensaje)} target="_blank" rel="noopener noreferrer" data-iman data-origen="Calculadora: quiero esta cotización" data-config={configTexto}
                className="boton cotizar-ya mt-2 inline-flex items-center justify-center gap-2 rounded-[14px] px-4 py-3.5 text-[18px] xl:text-[20px] font-medium" style={{ background: CALENDULA, color: CARBON, boxShadow: '0 0 0 4px rgba(252,189,28,.28), 0 10px 24px rgba(252,189,28,.35)' }}>
                Quiero esta cotización <ArrowRight size={18} />
              </a>
            </div>

            {usoSel.renta && r.renta && r321 && rYo ? (
              <>
                {/* Renta */}
                <div className={`${TILE} lg:col-span-2`}>
                  <div className="grid grid-cols-2 gap-1">
                    {([[true, 'Lo administra 321', r321], [false, 'Lo administro yo', rYo]] as const).map(([v, t, x]) => (
                      <button key={String(v)} type="button" onClick={() => cambiarModo(v)} aria-pressed={administra321 === v} className="rounded-[10px] border px-2 py-1 text-left text-[11px] font-normal leading-tight transition-colors" style={boton(administra321 === v)}>
                        {t}<span className="block text-[12px]">{usd(x.ganancia)}/mes</span>
                      </button>
                    ))}
                  </div>
                  <div className="mt-2 grid flex-1 grid-cols-2 content-center gap-x-2 gap-y-1.5">
                    <div><p className="text-[10px] font-normal uppercase opacity-60">Ganas al mes</p><Cifra valor={r.renta.ganancia} className="block text-[22px] leading-none tracking-[-0.03em]" style={{ color: r.renta.ganancia > 0 ? PINO : '#b42318' }} /></div>
                    <div><p className="text-[10px] font-normal uppercase opacity-60">Rentabilidad</p><Cifra valor={r.renta.roi} formato={pct} className="block text-[22px] leading-none tracking-[-0.03em]" style={{ color: PINO }} /></div>
                    <div><p className="text-[10px] font-normal uppercase opacity-60">Recuperas en</p><span className="block text-[22px] leading-none tracking-[-0.03em]">{r.renta.mesRecupera ? anios(r.renta.mesRecupera) : '—'}</span></div>
                    <div><p className="text-[10px] font-normal uppercase opacity-60">En 10 años</p><Cifra valor={r.renta.diezAnios} className="block text-[22px] leading-none tracking-[-0.03em]" /></div>
                  </div>
                  <p className="mt-1 text-[10px] font-normal leading-tight opacity-70">
                    {auto && escenario?.ajustado ? <>Con precio de lujo y ocupación de gestión profesional (topes reales de {ciudad.label}). <button type="button" className="underline" onClick={() => ajustar(null)}>Ver promedio</button></>
                      : ajuste ? <>Con tu propio supuesto. {escenario?.ajuste && <button type="button" className="underline" onClick={() => { setAjuste(escenario.ajuste); setAuto(true) }}>Ver meta {RETORNO_META.minimo}–{RETORNO_META.maximo} años</button>}</>
                      : 'Con el promedio medido del mercado.'}{' '}
                    <b className="font-medium">Proyección con datos del mercado, no una garantía.</b>
                  </p>
                </div>
                {/* Gráfico de 10 años: media fila, para que se lea */}
                <div className={`${TILE} lg:col-span-3`}>
                  <p className="text-[10px] font-normal uppercase opacity-60">Lo que acumulas frente a tu inversión</p>
                  <svg viewBox="0 0 600 170" preserveAspectRatio="none" className="mt-1 block min-h-0 w-full flex-1" role="img" aria-label="Lo que acumulas mes a mes frente a tu inversión">
                    <path d={`M0 ${150 - (total / tope) * 140} H600`} stroke={CARBON} strokeDasharray="6 6" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
                    <path d={`M0 150 ${puntos.map((v, i) => `L${i * 5} ${150 - (v / tope) * 140}`).join(' ')}`} stroke={PINO} strokeWidth="3" fill="none" vectorEffect="non-scaling-stroke" />
                    {r.renta.mesRecupera && r.renta.mesRecupera <= 120 && <circle cx={r.renta.mesRecupera * 5} cy={150 - (total / tope) * 140} r="6" fill={CALENDULA} stroke={CARBON} strokeWidth="2" />}
                  </svg>
                  <div className="flex justify-between text-[10px] font-normal opacity-60"><span>Hoy</span><span>5 años</span><span>10 años</span></div>
                  <p className="text-[10px] font-normal opacity-60">Raya: {soloRenta ? 'lo que cuesta la parte de renta' : 'tu inversión'} con IVA ({usd(total)}) · punto: recuperas</p>
                </div>
              </>
            ) : (
              <>
                {/* Sin renta: tiempos y lo que sigue */}
                <div className={`${TILE} lg:col-span-2`}>
                  <p className="text-[10px] font-normal uppercase opacity-60">Tiempos</p>
                  <ol className="mt-2 space-y-2">
                    {[['Semana 1', 'Firmas y empezamos'], ...(r.semanas ? [[`Semana ${r.semanas}`, 'Construido e instalado en tu terreno']] : [])].map(([m, t]) => (
                      <li key={m} className="flex items-baseline gap-2 text-[13px] font-normal"><span className="rounded-full px-2 py-0.5 text-[11px]" style={{ background: '#f2ecdf' }}>{m}</span>{t}</li>
                    ))}
                  </ol>
                </div>
                <div className={`${TILE} lg:col-span-3 justify-center text-[14px] font-normal`}>
                  {uso === 'casa' ? '¿Y si una parte la rentas? Cambia a «Suites para Airbnb» y mira cuánto podría dejarte.'
                    : (uso === 'local' || uso === 'oficina') ? 'La ganancia de un local o una oficina depende de tu negocio. Escríbenos y armamos contigo las cuentas de ventas y arriendo.'
                    : `No hay ocupación medida para ${ciudad.label}. Elige otra ciudad.`}
                </div>
              </>
            )}

            {/* Frente a la construcción tradicional y tiempos */}
            <div className={`${TILE} lg:col-span-2`} style={{ background: difTrad <= 0 ? '#e8f2ec' : '#f6f1e6' }}>
              <p className="text-[10px] font-normal uppercase opacity-60">Frente a la construcción tradicional (bloque, cemento, hierro)</p>
              <p className="mt-1 text-[26px] leading-none tracking-[-0.03em]" style={{ color: difTrad <= 0 ? PINO : CARBON }}>{difTrad <= 0 ? `${Math.round(-difTrad)} % menos` : `${Math.round(difTrad)} % más`}</p>
              <p className="mt-1.5 text-[12px] font-normal">Tu obra {usd(r.obraM2)}/m² · construcción tradicional {acabado === 'lujo' ? 'de lujo' : 'de gama alta'} en {regionNombre} {usd(trad.m2)}/m²</p>
              <p className="mt-auto pt-1.5 text-[12px] font-normal opacity-80">Lista en {r.semanas ? semanasTexto(r.semanas) : '—'}{r.renta ? ` · primera renta el mes ${r.renta.mesInicio}` : ''}{r.modulos > DATOS.tiempos.unidades_a_la_vez ? ` · ${Math.ceil(r.modulos / DATOS.tiempos.unidades_a_la_vez)} tandas de ${DATOS.tiempos.unidades_a_la_vez}` : ''}</p>
            </div>

            {/* Desglose */}
            <div className={`${TILE} lg:col-span-3`}>
              <p className="text-[10px] font-normal uppercase opacity-60">Tu proyecto</p>
              <ul className="mt-1.5 space-y-0.5 text-[12px] font-normal">
                {r.lineas.map((l) => <li key={l.id} className="flex justify-between gap-2"><span className="truncate opacity-80">{l.cant} × {l.nombre}</span><span className="whitespace-nowrap">{usd(l.precio)}</span></li>)}
                {r.extras.length > 0 && <li className="flex justify-between gap-2"><span className="truncate opacity-80">Extras: {r.extras.map((x) => x.nombre.split(' ')[0].toLowerCase()).join(', ')}</span><span className="whitespace-nowrap">{usd(r.extras.reduce((s, x) => s + x.total, 0))}</span></li>}
                {r.porCotizar.length > 0 && <li className="flex justify-between gap-2"><span className="truncate opacity-80">{r.porCotizar.join(', ')}</span><span className="opacity-70">Se cotiza</span></li>}
                <li className="flex justify-between gap-2"><span className="truncate opacity-80" title={r.flete ? `${r.contenedores} × ${usd(DATOS.flete.precio)}, ya sumados en cada módulo` : undefined}>Transporte y maniobras{r.flete ? ` (${r.contenedores} × ${usd(DATOS.flete.precio)})` : ''}</span><span>{r.flete ? 'Incluido' : 'Sin costo'}</span></li>
                <li className="flex justify-between gap-2 border-t pt-0.5" style={{ borderColor: 'rgba(35,33,44,.12)' }}><span>Total con IVA</span><span className="whitespace-nowrap">{usd(r.inversionConIva)}</span></li>
                {/* Oferta vigente (lib/oferta-reserva.ts): el descuento por tamaño de módulo sobre su precio con flete, el total que de verdad
                    paga y, debajo, la reserva y el saldo. Ningún total por debajo de lo que paga. Se apaga sola al vencer. */}
                {bf && <>
                  <li className="flex justify-between gap-2"><span className="truncate"><b>Black Friday {etiquetaPct(bf.pcts)}</b> · ahorras</span><span className="whitespace-nowrap">−{usd(bf.ahorro)} + IVA</span></li>
                  <li className="mt-0.5 flex justify-between gap-2 rounded-md px-1.5 py-0.5 font-semibold" style={{ background: '#0b0a0f', color: '#fdf8ec' }}><span className="truncate"><b style={{ color: '#fcbd1c' }}>Precio con Black Friday</b></span><span className="whitespace-nowrap">{usd(bf.k.precioTotal)}</span></li>
                  <li className="flex justify-between gap-2 text-[11px]"><span className="truncate opacity-75">Reserva {usd(bf.k.reserva)} (se descuenta al firmar) · saldo</span><span className="whitespace-nowrap">{usd(bf.k.saldo)}</span></li>
                </>}
              </ul>
              {r.lineas.some((l) => l.sinFlete / (PRODUCTOS.find((p) => p.id === l.id)?.m2 || 1) > LINEA.precio_max_m2 + 0.5) && (
                // Desplegable: el texto completo no cabía en la tarjeta (Byron, 2026-11-03: «la tarjeta Tu proyecto está desbordada»).
                <details className="mt-1.5 text-[11px] font-normal"><summary className="cursor-pointer truncate underline underline-offset-2 opacity-80">¿Por qué las pequeñas cuestan más por m²?</summary><p className="mt-1 opacity-70">{POR_QUE_CHICOS}</p></details>
              )}
              <div className="mt-auto flex flex-wrap gap-x-3 gap-y-0.5 pt-1.5 text-[11px] font-normal">
                {r.renta && <button type="button" onClick={() => setVentana('calculo')} className="underline underline-offset-2" style={{ color: PINO }}>Cómo se calcula tu ganancia</button>}
                <button type="button" onClick={() => setVentana('fuentes')} className="underline underline-offset-2 opacity-80">De dónde salen estos números</button>
                {nombreDe(PARECIDO[uso]) && <button type="button" onClick={() => onVerParecido(PARECIDO[uso])} className="underline underline-offset-2 opacity-80">Ver uno parecido</button>}
              </div>
            </div>

            {/* Cómo acelerar el retorno */}
            <div className={`${TILE} lg:col-span-6`} style={{ background: '#f6f1e6' }}>
              <p className="text-[10px] font-normal uppercase opacity-60">{r.renta ? 'Cómo acelerar tu retorno' : 'Siguiente paso'}</p>
              {r.renta ? (
                <ol className="mt-1.5 grid gap-x-5 gap-y-1 text-[12px] font-normal leading-snug lg:grid-cols-2 [@media(max-height:820px)]:text-[11px]">
                  {consejos.map((x, k) => (
                    <li key={k} className="flex gap-1.5">
                      <span className="mt-[1px] flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[9px]" style={{ background: CARBON, color: '#fff' }}>{k + 1}</span>
                      <span>{x.texto}{x.accion && <button type="button" onClick={x.accion.hacer} className="ml-1 underline underline-offset-2" style={{ color: PINO }}>{x.accion.texto}</button>}</span>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="mt-1.5 text-[13px] font-normal">Te mandamos la cotización formal y el diseño. La obra se termina en tu terreno en {r.semanas ? semanasTexto(r.semanas) : 'semanas'}.</p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>

      {/* Ventana con el detalle de la cuenta o las fuentes (se abre desde el bento, para no alargarlo) */}
      {ventana && r && (
        <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/55 sm:items-center sm:p-6" onClick={() => setVentana(null)} role="dialog" aria-modal="true">
          <div className="max-h-[85vh] w-full max-w-[640px] overflow-y-auto rounded-t-[24px] sm:rounded-[24px] bg-[#fffdf6] p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-4">
              <p className="text-[22px] tracking-[-0.02em]">{ventana === 'calculo' ? 'Cómo se calcula tu ganancia' : 'De dónde salen estos números'}</p>
              <button type="button" onClick={() => setVentana(null)} className="text-[14px] underline">Cerrar</button>
            </div>
            {ventana === 'calculo' && r.renta && (
              <ul className="mt-4 space-y-1 text-[14px] font-normal">
                {r.renta.porTipo.map((t) => <li key={t.etiqueta} className="flex justify-between gap-3"><span className="opacity-75">{t.cant} × {t.etiqueta}: {Math.round(t.noches)} noches × {usd(t.mercado.tarifa)}</span><span>{usd(t.bruto)}</span></li>)}
                <li className="flex justify-between gap-3"><span className="opacity-75">Comisión de Airbnb ({DATOS.operacion.comision_plataforma_pct.toLocaleString('es-EC')} %)</span><span>−{usd(r.renta.comision)}</span></li>
                <li className="flex justify-between gap-3"><span className="opacity-75">Limpieza ({usd(DATOS.operacion.limpieza_por_noche)} por noche)</span><span>−{usd(r.renta.limpieza)}</span></li>
                <li className="flex justify-between gap-3"><span className="opacity-75">Luz, agua y gas ({usd(DATOS.operacion.servicios_mes_unidad)} por suite)</span><span>−{usd(r.renta.servicios)}</span></li>
                <li className="flex justify-between gap-3"><span className="opacity-75">Mantenimiento ({usd(DATOS.operacion.mantenimiento_mes_unidad)} por suite)</span><span>−{usd(r.renta.mantenimiento)}</span></li>
                {r.renta.internet > 0 && <li className="flex justify-between gap-3"><span className="opacity-75">Internet</span><span>−{usd(r.renta.internet)}</span></li>}
                {r.renta.gestion > 0 && <li className="flex justify-between gap-3"><span className="opacity-75">Honorarios de administración de 321 ({DATOS.gestion_321.pct} %)</span><span>−{usd(r.renta.gestion)}</span></li>}
                <li className="flex justify-between gap-3 border-t pt-1" style={{ borderColor: 'rgba(35,33,44,.12)' }}><span>Ganas al mes</span><span>{usd(r.renta.ganancia)}</span></li>
                <li className="pt-3 text-[13px] opacity-70">{ajuste ? 'Con tu propio precio por noche u ocupación (paso 6). ' : ''}Dato medido: {r.renta.porTipo.map((t) => t.medido.origen).filter((v, i, x) => x.indexOf(v) === i).join(' · ')} · <a className="underline" href={ciudad.url} target="_blank" rel="noopener noreferrer">{MERCADO.fuente}, {MERCADO.periodo}</a>. La rentabilidad se calcula sobre lo que pagas con IVA.</li>
              </ul>
            )}
            {ventana === 'fuentes' && (
              <ul className="mt-4 space-y-1.5 text-[13px] font-normal opacity-85">
                <li>· Precio de cada módulo: su presupuesto por partidas (las unidades pequeñas cuestan más por m²: llevan casi lo mismo en baño, cocina e instalaciones, repartido entre menos metros). Ese es nuestro compromiso: lujo por menos de lo que cuesta construir tradicional, y en semanas. <a className="underline" href="/cargotectura/costos">Ver el informe de costos completo</a>.</li>
                <li>· Transporte, logística y maniobras de instalación: {usd(DATOS.flete.precio)} por contenedor fuera de Quito y los valles ({DATOS.flete.detalle.toLowerCase()}). Ya están sumados al precio de cada módulo. La obra se termina en tu terreno.</li>
                <li>· Construcción tradicional (bloque, cemento, hierro): su metro cuadrado de lujo. {trad.fuente}. Se compara con el precio por m² de tu obra sin extras ni IVA.</li>
                {AMENIDADES.filter((a) => activos.has(a.id)).map((a) => <li key={a.id}>· {a.nombre}: {a.url ? <a className="underline" href={a.url} target="_blank" rel="noopener noreferrer">{a.fuente}</a> : a.fuente}.</li>)}
                <li>· Tiempos de obra: {DATOS.tiempos.fuente}.</li>
                {usoSel.renta && <li>· Ocupación y tarifa de cada suite según su número de dormitorios: <a className="underline" href={ciudad.url || MERCADO.pais.url} target="_blank" rel="noopener noreferrer">{MERCADO.fuente}</a>, {MERCADO.periodo}. {MERCADO.detalle}</li>}
                {usoSel.renta && <li>· Gestión de 321: <a className="underline" href={DATOS.gestion_321.url} target="_blank" rel="noopener noreferrer">{DATOS.gestion_321.fuente}</a>. {DATOS.gestion_321.detalle}</li>}
                {usoSel.renta && <li>· Comisión: <a className="underline" href={DATOS.operacion.comision_url} target="_blank" rel="noopener noreferrer">{DATOS.operacion.comision_fuente}</a>. Limpieza, servicios y mantenimiento: {DATOS.operacion.fuente}.</li>}
                {uso === 'hotel' && <li>· Hotel: cada habitación se cuenta con los anuncios de 1 dormitorio de la ciudad. El Ministerio de Turismo solo publica la ocupación hotelera de los feriados, que no sirve como promedio del año.</li>}
                {uso === 'glamping' && <li>· Glamping: no hay una medición pública de ocupación de glamping en Ecuador; se usan los datos de la ciudad para ese tipo de suite. Un glamping bien hecho suele cobrar más: si tienes una referencia, sube la tarifa.</li>}
                <li>· {DATOS.supuestos.detalle}</li>
                <li>El precio de la obra es el de 321 para este diseño; la cotización formal solo añade lo propio de tu terreno (acceso, suelo, distancia a la red). La renta es una proyección con datos medidos del mercado, no una garantía.</li>
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
