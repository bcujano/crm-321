'use client'

// Ilustración de la portada de /proyectos: llega el camión con el contenedor, la grúa lo levanta, lo lleva y lo baja
// sobre sus bases; se abre a la luz y queda una suite de lujo (madera, vidrio de piso a techo, alero con luz, terraza y
// pérgola); anochece y se encienden las luces. Cada pieza tiene un data-a para que la página la anime con el scroll
// (GSAP). El dibujo, sin mover nada, es el estado final. Solo dibujo: no lleva textos ni cifras.

import { useEffect, useState } from 'react'

const PINO = '#006434'
const PINO_CLARO = '#0b7a45'
const CARBON = '#23212c'
const CUERPO = '#1d2a24'
const MADERA = '#b98350'
const MADERA_OSC = '#8f6238'
const CALENDULA = '#fcbd1c'

// Contenedor en su lugar final: x 400–880, y 420–590 (sobre plintos hasta el suelo, y 600).
const X0 = 400, Y0 = 420, W = 480, H = 170

// Encuadre: en pantallas anchas entra toda la escena; en vertical (celular, iPad parado) se acerca a la casa para que mande.
const VISTA_ANCHA = '60 300 1120 380'
const VISTA_VERTICAL = '370 330 760 340'

export default function Armado() {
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
    <svg viewBox={vista} preserveAspectRatio="xMidYMax meet" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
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
          <rect x={X0} y={Y0} width={W} height={H} rx="3" fill={PINO} stroke={CARBON} strokeWidth="4" />
          {Array.from({ length: 23 }, (_, i) => <rect key={i} x={X0 + 10 + i * 20} y={Y0 + 10} width="7" height={H - 20} fill={PINO_CLARO} />)}
          <rect x={X0} y={Y0} width={W} height="10" fill="#004f29" />
          <rect x={X0} y={Y0 + H - 10} width={W} height="10" fill="#004f29" />
          {[X0 + W - 70, X0 + W - 40].map((x) => <path key={x} d={`M${x} ${Y0 + 14} V${Y0 + H - 14}`} stroke={CARBON} strokeWidth="4" />)}
        </g>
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
    </svg>
  )
}
