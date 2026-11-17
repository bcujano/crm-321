'use client'

// Ilustración de la portada de /cargotectura: llega el camión con el contenedor, la grúa lo levanta, lo lleva y lo baja
// sobre sus bases; se abre a la luz y queda una suite de lujo (madera, vidrio de piso a techo, alero con luz, terraza y
// pérgola); llegan los extras (Starlink, paneles y calentador solar, Alexa, biodigestor, luces de jardín); anochece; llegan
// huéspedes; pasa por glamping y hotel y termina en varias unidades en un mismo terreno. Cada pieza tiene un data-a para
// que la página la anime con el scroll (GSAP). El dibujo, sin mover nada, es el estado final. Solo dibujo: sin cifras.

import { useEffect, useState } from 'react'

const PINO = '#006434'
const PINO_CLARO = '#0b7a45'
const CARBON = '#23212c'
const CUERPO = '#1d2a24'
const MADERA = '#b98350'
const MADERA_OSC = '#8f6238'
const CALENDULA = '#fcbd1c'
// Rotulado de oferta (Black Friday): negro, crema y latón, como un contenedor real con su marca.
const NEGRO = '#0b0a0f'
const CREMA = '#fdf8ec'
const LATON = '#c9a35a'

// Contenedor en su lugar final: x 400–880, y 420–590 (sobre plintos hasta el suelo, y 600).
const X0 = 400, Y0 = 420, W = 480, H = 170

// Encuadre: en pantallas anchas entra toda la escena; en vertical (celular, iPad parado) se acerca a la casa para que mande.
const VISTA_ANCHA = '60 300 1120 380'
const VISTA_VERTICAL = '370 330 760 340'
/** Al final la cámara se abre para mostrar varias unidades en el mismo terreno. */
export const VISTA_ABIERTA = '-60 150 1780 530'

/** Persona en trazo plano, parada con los pies en (0, 0). */
function Persona({ color, maleta = false, pelo = CARBON }: { color: string; maleta?: boolean; pelo?: string }) {
  return (
    <g>
      <path d="M0 -30 L-6 0 M0 -30 L6 0" stroke={CARBON} strokeWidth="5" strokeLinecap="round" />
      <rect x="-10" y="-62" width="20" height="34" rx="8" fill={color} stroke={CARBON} strokeWidth="3" />
      <circle cx="0" cy="-72" r="10" fill="#e8c4a0" stroke={CARBON} strokeWidth="3" />
      <path d="M-10 -74 a10 10 0 0 1 20 0 z" fill={pelo} />
      {maleta && (
        <g>
          <rect x="12" y="-28" width="20" height="26" rx="4" fill="#c96f3b" stroke={CARBON} strokeWidth="3" />
          <path d="M17 -28 v-6 h10 v6" stroke={CARBON} strokeWidth="2.5" fill="none" />
          <circle cx="16" cy="0" r="2.5" fill={CARBON} /><circle cx="28" cy="0" r="2.5" fill={CARBON} />
        </g>
      )}
    </g>
  )
}

/** Otra unidad de lujo (misma suite, sin animación interna), con su base. */
function Unidad({ x, y }: { x: number; y: number }) {
  const m = x + W * 0.7
  return (
    <g>
      <rect x={x} y={y} width={W} height={H} rx="3" fill={CUERPO} />
      <rect x={x + 18} y={y + 14} width="270" height={H - 22} fill="#ffe7a8" stroke={CARBON} strokeWidth="4" />
      <rect data-a="luz" x={x + 18} y={y + 14} width="270" height={H - 22} fill="#ffc861" opacity="0" />
      {[1, 2, 3].map((i) => <path key={i} d={`M${x + 18 + 67.5 * i} ${y + 14} V${y + H - 8}`} stroke={CARBON} strokeWidth="2.5" />)}
      <path d={`M${x + 140} ${y + 14} V${y + 50} m-14 14 h28 l-6 -14 h-16 z`} stroke={CARBON} strokeWidth="2.5" fill={CALENDULA} />
      <rect x={m} y={y} width={W * 0.3} height={H} fill={MADERA} />
      {Array.from({ length: 13 }, (_, i) => <path key={i} d={`M${m + 6 + i * 11} ${y + 2} V${y + H - 2}`} stroke={MADERA_OSC} strokeWidth="3" />)}
      <rect x={m - 50} y={y + 24} width="40" height={H - 24} fill="#6b4a2b" stroke={CARBON} strokeWidth="4" />
      <path d={`M${m - 20} ${y + 54} V${y + 104}`} stroke={CALENDULA} strokeWidth="4" strokeLinecap="round" />
      <rect x={x} y={y} width={W} height={H} rx="3" fill="none" stroke={CARBON} strokeWidth="4" />
      <rect x={x - 10} y={y - 12} width={W + 20} height="12" rx="2" fill={CARBON} />
      <path d={`M${x} ${y + 4} H${x + W}`} stroke={CALENDULA} strokeWidth="3" />
    </g>
  )
}

/** `rotulo`: el contenedor llega rotulado con la oferta vigente (p. ej. «Black Friday» y «Hasta el 27 de noviembre de 2026»).
 *  Solo cambia la piel de acero que se ve hasta que se abre a la luz; la animación es la misma. Sin rótulo, el contenedor verde de siempre. */
export default function Armado({ abierta = false, rotulo = null }: { abierta?: boolean; rotulo?: { marca: string; fecha: string } | null }) {
  const [vista, setVista] = useState(VISTA_ANCHA)
  useEffect(() => {
    const mq = window.matchMedia('(orientation: portrait)')
    const poner = () => setVista(mq.matches ? VISTA_VERTICAL : VISTA_ANCHA)
    poner(); mq.addEventListener('change', poner)
    return () => mq.removeEventListener('change', poner)
  }, [])
  const listones = Array.from({ length: 9 }, (_, i) => i)
  const madera = X0 + W * 0.7
  return (
    <svg data-a="lienzo" viewBox={abierta ? VISTA_ABIERTA : vista} preserveAspectRatio="xMidYMax meet" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
      <style>{`
        .arm-alexa{transform-box:fill-box;transform-origin:center;animation:arm-anillo 1.8s ease-out infinite}
        @keyframes arm-anillo{from{transform:scale(1);opacity:1}to{transform:scale(2.6);opacity:0}}
        .arm-wifi{animation:arm-wifi 1.6s ease-in-out infinite}
        @keyframes arm-wifi{0%,100%{opacity:.25}50%{opacity:1}}
        .arm-llama{transform-box:fill-box;transform-origin:50% 100%;animation:arm-llama .8s ease-in-out infinite alternate}
        @keyframes arm-llama{from{transform:scaleY(.85) skewX(-4deg)}to{transform:scaleY(1.12) skewX(4deg)}}
        @media (prefers-reduced-motion:reduce){.arm-alexa,.arm-wifi,.arm-llama{animation:none}}
      `}</style>
      <defs>
        <radialGradient id="arm-luz" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffd27a" stopOpacity="0.9" />
          <stop offset="1" stopColor="#ffd27a" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Cielo, suelo, noche y estrellas */}
      <rect x="-3000" y="-3000" width="7200" height="3600" fill="#fdf8ec" />
      <circle data-a="sol" cx="1120" cy="300" r="46" fill={CALENDULA} />
      <path d="M-200 600 L80 470 L300 560 L520 430 L760 540 L980 450 L1400 600 Z" fill="#e7efe6" />
      <rect x="-3000" y="600" width="7200" height="1200" fill="#ece2cb" />
      <path d="M-3000 600 H4200" stroke={CARBON} strokeWidth="2" />
      <rect data-a="noche" x="-3000" y="-3000" width="7200" height="4800" fill="#1c1a25" opacity="0" />
      <g data-a="estrellas" opacity="0" fill="#fdf8ec">
        {[[90, 80], [180, 160], [300, 60], [420, 130], [560, 50], [700, 110], [820, 40], [930, 150], [1080, 70], [1150, 190], [250, 240], [640, 200], [60, -120], [380, -80], [760, -160], [1000, -60]].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={i % 3 ? 1.6 : 2.4} />
        ))}
      </g>
      <ellipse data-a="resplandor" cx="680" cy="612" rx="440" ry="40" fill="url(#arm-luz)" opacity="0" />

      {/* Glamping: bosque alrededor */}
      <g data-a="bosque">
        {[[150, 1.05], [250, 0.8], [335, 0.95], [1150, 1.1], [1240, 0.85]].map(([x, k], i) => (
          <g key={i} data-a="arbol" transform={`translate(${x} 600) scale(${k})`}>
            <rect x="-6" y="-46" width="12" height="46" fill="#6b4a2b" />
            <path d="M0 -170 L-50 -46 H50 Z" fill="#2e6b3f" stroke={CARBON} strokeWidth="3" />
            <path d="M0 -214 L-38 -112 H38 Z" fill="#3a8050" stroke={CARBON} strokeWidth="3" />
          </g>
        ))}
      </g>

      {/* Varias unidades en el mismo terreno: una al lado (a la derecha) y otra apilada encima de ella */}
      <g data-a="unidad"><Unidad x={1140} y={420} />{[1150, 1360, 1570].map((x) => <rect key={x} x={x} y="588" width="40" height="12" fill="#8a8794" stroke={CARBON} strokeWidth="2" />)}</g>
      <g data-a="unidad"><Unidad x={1140} y={238} /></g>
      {/* Hotel: letrero en el techo de las unidades apiladas */}
      <g data-a="hotel" opacity="0" transform="translate(1250 0)">
        <path d="M0 226 V190 M260 226 V190" stroke={CARBON} strokeWidth="4" />
        <rect x="-40" y="150" width="340" height="52" rx="6" fill={CARBON} />
        <text x="130" y="187" textAnchor="middle" fill={CALENDULA} fontSize="30" letterSpacing="10" fontFamily="var(--font-inter), sans-serif">HOTEL</text>
      </g>

      {/* Bases: plintos de hormigón con placa de anclaje, listos en el terreno */}
      <g data-a="base">
        {[X0 + 10, X0 + W / 2 - 20, X0 + W - 50].map((x) => (
          <g key={x}>
            <rect x={x} y="588" width="40" height="12" fill="#8a8794" stroke={CARBON} strokeWidth="2" />
            <rect x={x + 6} y="584" width="28" height="5" fill={CARBON} />
          </g>
        ))}
      </g>

      {/* Grúa: torre a la derecha, pluma arriba (sale del cuadro en pantallas anchas) */}
      <g data-a="grua">
        <rect x="1080" y="-420" width="26" height="1020" fill="none" stroke={CARBON} strokeWidth="5" />
        {Array.from({ length: 25 }, (_, i) => (
          <path key={i} d={`M1080 ${-400 + i * 40} L1106 ${-380 + i * 40}`} stroke={CARBON} strokeWidth="3" />
        ))}
        <path d="M80 -400 H1180" stroke={CARBON} strokeWidth="12" strokeLinecap="round" />
        <rect x="1130" y="-394" width="56" height="44" fill={CARBON} />
        <path d="M1093 -420 L1093 -470 L700 -400 M1093 -470 L1180 -400" stroke={CARBON} strokeWidth="3" fill="none" />
        <g data-a="carro">
          <rect x={X0 + W / 2 - 18} y="-408" width="36" height="18" rx="3" fill={CALENDULA} stroke={CARBON} strokeWidth="3" />
          <line data-a="cable" x1={X0 + W / 2} y1="-390" x2={X0 + W / 2} y2="-380" stroke={CARBON} strokeWidth="3" />
        </g>
      </g>

      {/* Camión de plataforma: llega por la izquierda con el contenedor y se va */}
      <g data-a="camion">
        <rect x="100" y="520" width="540" height="22" fill="#5a5a5a" stroke={CARBON} strokeWidth="3" />
        <path d="M650 575 V470 Q650 452 668 452 H730 L772 512 V575 Z" fill={CALENDULA} stroke={CARBON} strokeWidth="4" />
        <path d="M668 466 H724 L754 510 H668 Z" fill="#cfe7f2" stroke={CARBON} strokeWidth="3" />
        <rect x="640" y="540" width="140" height="18" fill="#5a5a5a" stroke={CARBON} strokeWidth="3" />
        {[160, 250, 560, 712].map((x) => (
          <g key={x} data-a="rueda" data-o={`${x} 575`}>
            <circle cx={x} cy="575" r="25" fill={CARBON} />
            <circle cx={x} cy="575" r="10" fill="#c9c0ae" />
            <path d={`M${x - 10} 575 H${x + 10}`} stroke={CARBON} strokeWidth="3" />
          </g>
        ))}
      </g>

      {/* Pérgola sobre la terraza */}
      <g data-a="pergola">
        <rect x="900" y="452" width="8" height="128" fill={CARBON} />
        <rect x="1078" y="452" width="8" height="128" fill={CARBON} />
        <rect data-a="viga" x="884" y="444" width="214" height="10" rx="2" fill="#6b4a2b" />
        {listones.map((i) => (
          <rect key={i} data-a="liston" x={892 + i * 23} y="434" width="12" height="10" rx="2" fill={MADERA} />
        ))}
      </g>

      {/* El contenedor: por fuera, el acero de siempre; adentro, la suite de lujo */}
      <g data-a="contenedor">
        <rect x={X0} y={Y0} width={W} height={H} rx="3" fill={CUERPO} />
        {[1, 2].map((i) => <path key={i} d={`M${X0} ${Y0 + (H / 3) * i} H${madera}`} stroke="#33463c" strokeWidth="1.5" />)}
        {/* Vidrio de piso a techo con la sala */}
        <rect x={X0 + 18} y={Y0 + 14} width="270" height={H - 22} fill="#ffe7a8" stroke={CARBON} strokeWidth="4" />
        <rect data-a="luz" x={X0 + 18} y={Y0 + 14} width="270" height={H - 22} fill="#ffc861" opacity="0" />
        {[1, 2, 3].map((i) => <path key={i} d={`M${X0 + 18 + 67.5 * i} ${Y0 + 14} V${Y0 + H - 8}`} stroke={CARBON} strokeWidth="2.5" />)}
        <path d={`M${X0 + 44} ${Y0 + H - 28} h104 v-16 h-10 v-10 h-84 v10 h-10 z`} fill="#f2ecdf" stroke={CARBON} strokeWidth="3" />
        <path d={`M${X0 + 196} ${Y0 + 14} V${Y0 + 50}`} stroke={CARBON} strokeWidth="2.5" />
        <path d={`M${X0 + 182} ${Y0 + 64} h28 l-6 -14 h-16 z`} fill={CALENDULA} stroke={CARBON} strokeWidth="2.5" />
        <rect x={X0 + 252} y={Y0 + H - 42} width="22" height="30" rx="4" fill="#c96f3b" stroke={CARBON} strokeWidth="2.5" />
        <circle cx={X0 + 263} cy={Y0 + H - 54} r="16" fill="#3a8050" stroke={CARBON} strokeWidth="2.5" />
        {/* Revestimiento de listones de madera y puerta pivotante */}
        <rect x={madera} y={Y0} width={W * 0.3} height={H} fill={MADERA} />
        {Array.from({ length: 13 }, (_, i) => <path key={i} d={`M${madera + 6 + i * 11} ${Y0 + 2} V${Y0 + H - 2}`} stroke={MADERA_OSC} strokeWidth="3" />)}
        <rect x={madera - 50} y={Y0 + 24} width="40" height={H - 24} fill="#6b4a2b" stroke={CARBON} strokeWidth="4" />
        <path d={`M${madera - 20} ${Y0 + 54} V${Y0 + 104}`} stroke={CALENDULA} strokeWidth="4" strokeLinecap="round" />
        <rect x={X0} y={Y0} width={W} height={H} rx="3" fill="none" stroke={CARBON} strokeWidth="4" />
        {/* Alero negro con luz lineal */}
        <g data-a="alero">
          <rect x={X0 - 10} y={Y0 - 12} width={W + 20} height="12" rx="2" fill={CARBON} />
          <path data-a="led" d={`M${X0} ${Y0 + 4} H${X0 + W}`} stroke={CALENDULA} strokeWidth="3" />
        </g>
        {/* La piel de acero del contenedor que llega: se enrolla hacia arriba y descubre la suite */}
        <g data-a="piel">
          {rotulo ? (
            <>
              {/* Acero negro con su corrugado apenas visible, rieles y esquineros de latón y el rótulo grande en crema */}
              <rect x={X0} y={Y0} width={W} height={H} rx="3" fill={NEGRO} stroke={CARBON} strokeWidth="4" />
              {Array.from({ length: 23 }, (_, i) => <rect key={i} x={X0 + 10 + i * 20} y={Y0 + 10} width="7" height={H - 20} fill="#17151d" />)}
              <rect x={X0} y={Y0} width={W} height="8" fill={LATON} />
              <rect x={X0} y={Y0 + H - 8} width={W} height="8" fill={LATON} />
              {[[X0, Y0], [X0 + W - 16, Y0], [X0, Y0 + H - 16], [X0 + W - 16, Y0 + H - 16]].map(([x, y]) => <rect key={`${x}-${y}`} x={x} y={y} width="16" height="16" fill={LATON} stroke={NEGRO} strokeWidth="2" />)}
              <text x={X0 + W / 2} y={Y0 + 98} textAnchor="middle" fill={CREMA} fontSize="66" textLength={W - 64} lengthAdjust="spacingAndGlyphs"
                style={{ fontFamily: 'var(--font-bricolage), var(--font-inter), sans-serif', fontWeight: 800, letterSpacing: '-0.01em' }}>{rotulo.marca.toUpperCase()}</text>
              <path d={`M${X0 + 32} ${Y0 + 116} H${X0 + W - 32}`} stroke={LATON} strokeWidth="1.5" />
              <text x={X0 + W / 2} y={Y0 + 140} textAnchor="middle" fill={LATON} fontSize="17" letterSpacing="4"
                style={{ fontFamily: 'var(--font-inter), sans-serif', fontWeight: 500 }}>{rotulo.fecha.toUpperCase()}</text>
            </>
          ) : (
            <>
              <rect x={X0} y={Y0} width={W} height={H} rx="3" fill={PINO} stroke={CARBON} strokeWidth="4" />
              {Array.from({ length: 23 }, (_, i) => <rect key={i} x={X0 + 10 + i * 20} y={Y0 + 10} width="7" height={H - 20} fill={PINO_CLARO} />)}
              <rect x={X0} y={Y0} width={W} height="10" fill="#004f29" />
              <rect x={X0} y={Y0 + H - 10} width={W} height="10" fill="#004f29" />
              {[X0 + W - 70, X0 + W - 40].map((x) => <path key={x} d={`M${x} ${Y0 + 14} V${Y0 + H - 14}`} stroke={CARBON} strokeWidth="4" />)}
            </>
          )}
        </g>
      </g>

      {/* Extras sobre el techo: paneles solares, calentador solar y Starlink con su wifi */}
      <g data-a="solar">
        {[0, 1, 2].map((i) => (
          <g key={i} transform={`translate(${430 + i * 74} 384) skewX(-18)`}>
            <rect width="64" height="20" fill="#1f3c66" stroke={CARBON} strokeWidth="2.5" />
            <path d="M21 0V20M43 0V20M0 10H64" stroke="#6fa8dc" strokeWidth="1.5" />
          </g>
        ))}
      </g>
      <g data-a="calentador">
        <rect x="672" y="378" width="76" height="18" rx="9" fill="#d9d9d9" stroke={CARBON} strokeWidth="2.5" />
        {[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M${678 + i * 12} 396 l-8 12`} stroke="#555" strokeWidth="4" />)}
      </g>
      <g data-a="antena">
        <path d="M842 408 V366" stroke={CARBON} strokeWidth="4" />
        <rect x="820" y="350" width="46" height="18" rx="4" fill="#f4f4f4" stroke={CARBON} strokeWidth="2.5" transform="rotate(-20 843 359)" />
        {[16, 28, 40].map((r) => <path key={r} className="arm-wifi" style={{ animationDelay: `${r * 12}ms` }} d={`M${843 - r * 0.7} ${344 - r * 0.7} a${r} ${r} 0 0 1 ${r * 1.4} 0`} stroke={PINO} strokeWidth="4" fill="none" strokeLinecap="round" />)}
      </g>
      {/* Alexa dentro de la sala */}
      <g data-a="alexa">
        <circle cx={X0 + 236} cy={Y0 + H - 26} r="9" fill={CARBON} />
        <circle className="arm-alexa" cx={X0 + 236} cy={Y0 + H - 26} r="9" fill="none" stroke="#39c6ff" strokeWidth="3" />
      </g>
      {/* Biodigestor bajo tierra (sin alcantarillado) */}
      <g data-a="biodigestor">
        <path d={`M${X0 + 60} 600 V630 H${X0 + 110}`} stroke={CARBON} strokeWidth="4" fill="none" />
        <rect x={X0 + 110} y="612" width="96" height="48" rx="22" fill="#2f6fb0" stroke={CARBON} strokeWidth="3" strokeDasharray="7 5" />
      </g>
      {/* Luces de afuera: apliques en la madera y balizas de jardín */}
      <g data-a="lucesext">
        {[X0 + W - 110, X0 + W - 30].map((x) => (
          <g key={x}>
            <circle data-a="brillo" cx={x} cy={Y0 + 44} r="26" fill="url(#arm-luz)" opacity="0" />
            <rect x={x - 5} y={Y0 + 34} width="10" height="18" rx="2" fill={CARBON} />
            <rect x={x - 3} y={Y0 + 46} width="6" height="4" fill={CALENDULA} />
          </g>
        ))}
        {[360, 1120, 300].map((x) => (
          <g key={x}>
            <circle data-a="brillo" cx={x} cy="566" r="30" fill="url(#arm-luz)" opacity="0" />
            <rect x={x - 5} y="560" width="10" height="40" rx="2" fill={CARBON} />
            <rect x={x - 6} y="556" width="12" height="8" rx="2" fill={CALENDULA} />
          </g>
        ))}
      </g>

      {/* Terraza de madera con baranda de vidrio y tina */}
      <g data-a="deck">
        <rect x="880" y="572" width="216" height="20" fill={MADERA} stroke={CARBON} strokeWidth="3" />
        {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M${900 + i * 22} 572 V592`} stroke={MADERA_OSC} strokeWidth="2" />)}
        <path d="M890 592 V600 M1086 592 V600" stroke={CARBON} strokeWidth="6" />
        <rect data-a="baranda" x="1040" y="528" width="56" height="44" fill="#cfe7f2" opacity=".7" stroke={CARBON} strokeWidth="3" />
      </g>
      <g data-a="jacuzzi">
        <rect x="920" y="536" width="96" height="36" rx="8" fill="#c9c0ae" stroke={CARBON} strokeWidth="3" />
        <path d="M928 546 Q944 538 960 546 T992 546 T1008 546" stroke="#5aa9d6" strokeWidth="5" fill="none" />
      </g>

      {/* Jardineras y plantas */}
      {[[X0 + 30, 0], [X0 + 200, 1]].map(([x, k]) => (
        <g key={k} data-a="planta">
          <rect x={x} y="570" width="58" height="30" fill="#c9c0ae" stroke={CARBON} strokeWidth="3" />
          {[11, 29, 47].map((dx) => <circle key={dx} cx={x + dx} cy="564" r="13" fill="#3a8050" stroke={CARBON} strokeWidth="2.5" />)}
        </g>
      ))}

      {/* Glamping: fogata frente a la terraza */}
      <g data-a="fogata">
        <path d="M968 650 L1012 640 M968 640 L1012 650" stroke="#6b4a2b" strokeWidth="7" strokeLinecap="round" />
        <path className="arm-llama" d="M990 642 C976 624 986 610 990 596 C996 610 1006 624 990 642 Z" fill={CALENDULA} stroke="#e07a1f" strokeWidth="3" />
        <circle data-a="brillo" cx="990" cy="630" r="44" fill="url(#arm-luz)" opacity="0" />
      </g>

      {/* Gente: huéspedes que llegan con maleta, una pareja en la terraza y alguien que se va */}
      <g data-a="pareja">
        <g transform="translate(1040 572)"><Persona color={CALENDULA} /></g>
        <g transform="translate(1068 572)"><Persona color="#7a6fa3" pelo="#6b4a2b" /></g>
      </g>
      <g data-a="llega" opacity="0">
        <g transform="translate(690 600)"><Persona color="#2f5d8a" maleta /></g>
        <g transform="translate(640 600)"><Persona color="#c96f3b" maleta pelo="#6b4a2b" /></g>
      </g>
      <g data-a="sale" opacity="0">
        <g transform="translate(720 600)"><Persona color={PINO} maleta /></g>
      </g>
    </svg>
  )
}
