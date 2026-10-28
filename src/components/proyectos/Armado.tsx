// Ilustración de la portada de /proyectos: un contenedor que la grúa baja, se abre, gana terraza, pérgola y jacuzzi,
// anochece y se encienden las luces. Cada pieza tiene un data-a para que la página la anime con el scroll (GSAP).
// Solo dibujo: no lleva textos ni cifras.

const PINO = '#006434'
const PINO_CLARO = '#0b7a45'
const CARBON = '#23212c'
const MADERA = '#b98350'
const MADERA_OSC = '#8a5a30'

export default function Armado() {
  const ondas = Array.from({ length: 26 }, (_, i) => 350 + i * 20)
  const listones = Array.from({ length: 9 }, (_, i) => i)
  return (
    <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[165%] aspect-[1200/760] sm:inset-0 sm:left-0 sm:translate-x-0 lg:translate-x-[14%] sm:w-full sm:h-full sm:aspect-auto">
    <svg viewBox="0 0 1200 760" preserveAspectRatio="xMidYMax slice" className="h-full w-full overflow-visible" aria-hidden="true">
      <defs>
        <linearGradient id="arm-vidrio" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#d9eef7" />
          <stop offset="1" stopColor="#9cc6da" />
        </linearGradient>
        <radialGradient id="arm-luz" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffd27a" stopOpacity="0.9" />
          <stop offset="1" stopColor="#ffd27a" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Cielo, noche y estrellas */}
      <rect x="-1200" y="-400" width="3600" height="1160" fill="#fdf8ec" />
      {/* Suelo (debajo de la noche, para que también se oscurezca) */}
      <rect x="-1200" y="600" width="3600" height="400" fill="#ece2cb" />
      <path d="M-1200 600 H2400" stroke={CARBON} strokeWidth="2" />
      <rect data-a="noche" x="-1200" y="-400" width="3600" height="1160" fill="#1c1a25" opacity="0" />
      <g data-a="estrellas" opacity="0" fill="#fdf8ec">
        {[[90, 80], [180, 160], [300, 60], [420, 130], [560, 50], [700, 110], [820, 40], [930, 150], [1080, 70], [1150, 190], [250, 240], [640, 200]].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={i % 3 ? 1.6 : 2.4} />
        ))}
      </g>
      <circle data-a="sol" cx="1150" cy="330" r="50" fill="#fcbd1c" />

      <ellipse data-a="resplandor" cx="600" cy="612" rx="420" ry="40" fill="url(#arm-luz)" opacity="0" />

      {/* Grúa */}
      <g data-a="grua">
        <rect x="1010" y="70" width="26" height="530" fill="none" stroke={CARBON} strokeWidth="5" />
        {Array.from({ length: 13 }, (_, i) => (
          <path key={i} d={`M1010 ${100 + i * 40} L1036 ${120 + i * 40}`} stroke={CARBON} strokeWidth="3" />
        ))}
        <path d="M360 90 H1120" stroke={CARBON} strokeWidth="12" strokeLinecap="round" />
        <rect x="1080" y="96" width="56" height="44" fill={CARBON} />
        <path d="M1023 70 L1023 30 L760 90 M1023 30 L1120 90" stroke={CARBON} strokeWidth="3" fill="none" />
        <rect x="582" y="82" width="36" height="18" rx="3" fill="#fcbd1c" stroke={CARBON} strokeWidth="3" />
        <line data-a="cable" x1="600" y1="100" x2="600" y2="120" stroke={CARBON} strokeWidth="3" />
      </g>

      {/* Pérgola sobre el techo */}
      <g data-a="pergola">
        <rect x="372" y="300" width="8" height="80" fill={CARBON} />
        <rect x="830" y="300" width="8" height="80" fill={CARBON} />
        <rect data-a="viga" x="352" y="300" width="506" height="10" rx="2" fill={MADERA_OSC} />
        {listones.map((i) => (
          <rect key={i} data-a="liston" x={362 + i * 57} y="288" width="14" height="12" rx="2" fill={MADERA} />
        ))}
      </g>

      {/* Contenedor */}
      <g data-a="contenedor">
        <rect x="340" y="380" width="520" height="220" rx="4" fill={PINO} />
        {ondas.map((x) => <rect key={x} x={x} y="392" width="7" height="196" fill={PINO_CLARO} />)}
        <rect x="340" y="380" width="520" height="12" fill="#004f29" />
        <rect x="340" y="588" width="520" height="12" fill="#004f29" />
        <rect x="592" y="372" width="16" height="10" fill={CARBON} />

        {/* Ventanales con el interior (debajo de las tapas) */}
        <g>
          <rect x="372" y="410" width="196" height="160" fill="url(#arm-vidrio)" />
          <rect x="584" y="410" width="196" height="160" fill="url(#arm-vidrio)" />
          <rect data-a="luz" x="372" y="410" width="408" height="160" fill="#ffc861" opacity="0" />
          {/* cama, lámpara y mesa */}
          <rect x="400" y="520" width="140" height="30" rx="6" fill="#fdf8ec" stroke={CARBON} strokeWidth="3" />
          <rect x="400" y="508" width="40" height="18" rx="6" fill="#fdf8ec" stroke={CARBON} strokeWidth="3" />
          <path d="M680 420 V470 M664 470 H696 L688 486 H672 Z" stroke={CARBON} strokeWidth="3" fill="#fcbd1c" />
          <rect x="640" y="530" width="90" height="8" fill={CARBON} />
          <path d="M650 538 V570 M720 538 V570" stroke={CARBON} strokeWidth="3" />
          <path d="M392 420 L452 560 M600 420 L650 540" stroke="#ffffff" strokeOpacity="0.55" strokeWidth="6" />
          <rect x="372" y="410" width="408" height="160" fill="none" stroke={CARBON} strokeWidth="5" />
          <path d="M576 410 V570" stroke={CARBON} strokeWidth="8" />
        </g>
        {/* Tapas de chapa que se enrollan hacia arriba */}
        <g data-a="tapa1">
          <rect x="370" y="408" width="200" height="164" fill={PINO} />
          {[380, 400, 420, 440, 460, 480, 500, 520, 540, 560].map((x) => <rect key={x} x={x} y="408" width="7" height="164" fill={PINO_CLARO} />)}
        </g>
        <g data-a="tapa2">
          <rect x="582" y="408" width="200" height="164" fill={PINO} />
          {[592, 612, 632, 652, 672, 692, 712, 732, 752, 772].map((x) => <rect key={x} x={x} y="408" width="7" height="164" fill={PINO_CLARO} />)}
        </g>
        {/* Puerta de madera */}
        <rect x="796" y="420" width="48" height="168" rx="3" fill={MADERA} stroke={CARBON} strokeWidth="4" />
        <circle cx="804" cy="508" r="4" fill={CARBON} />
      </g>

      {/* Terraza con baranda y jacuzzi */}
      <g data-a="deck">
        <rect x="860" y="572" width="230" height="22" fill={MADERA} stroke={CARBON} strokeWidth="3" />
        {[880, 905, 930, 955, 980, 1005, 1030, 1055].map((x) => <path key={x} d={`M${x} 572 V594`} stroke={MADERA_OSC} strokeWidth="2" />)}
        <path d="M870 594 V600 M1080 594 V600" stroke={CARBON} strokeWidth="6" />
        <g data-a="baranda">
          {[1000, 1030, 1060, 1086].map((x) => <path key={x} d={`M${x} 572 V522`} stroke={CARBON} strokeWidth="4" />)}
          <path d="M996 522 H1090" stroke={CARBON} strokeWidth="5" />
        </g>
      </g>
      <g data-a="jacuzzi">
        <rect x="880" y="534" width="100" height="38" rx="8" fill="#c9c0ae" stroke={CARBON} strokeWidth="3" />
        <path d="M888 544 Q905 536 922 544 T956 544 T972 544" stroke="#5aa9d6" strokeWidth="5" fill="none" />
      </g>

      {/* Plantas */}
      <g data-a="planta" style={{ transformOrigin: '312px 600px' }}>
        <path d="M312 600 C300 560 280 550 268 520 M312 600 C318 560 336 548 344 512 M312 600 C312 566 310 548 314 528" stroke={PINO} strokeWidth="9" strokeLinecap="round" fill="none" />
      </g>
      <g data-a="planta" style={{ transformOrigin: '1120px 600px' }}>
        <circle cx="1120" cy="568" r="30" fill={PINO_CLARO} />
        <circle cx="1100" cy="580" r="20" fill={PINO} />
        <rect x="1116" y="580" width="8" height="20" fill={MADERA_OSC} />
      </g>
      <g data-a="planta" style={{ transformOrigin: '210px 600px' }}>
        <circle cx="210" cy="574" r="24" fill={PINO_CLARO} />
        <rect x="206" y="584" width="8" height="16" fill={MADERA_OSC} />
      </g>
    </svg>
    </div>
  )
}
