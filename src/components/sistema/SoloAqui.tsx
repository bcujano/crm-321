'use client'

// «Solo aquí»: lo que ningún otro sistema inmobiliario trae junto a su CRM. Municipio y Marketing, cada uno con su gráfico en movimiento.
// Todo lo que se dibuja son ejemplos ilustrativos, rotulados; ninguna cifra es de un cliente ni del mercado real.
import { Check, Layers, MapPin, Sparkles } from 'lucide-react'
import Puntos from './Puntos'

const LOTES = [[10, 14, 70, 52], [86, 14, 64, 38], [86, 58, 64, 44], [10, 74, 70, 40], [160, 14, 70, 60], [160, 80, 70, 34], [240, 14, 50, 100]]

function MapaMunicipio() {
  return (
    <div className="relative overflow-hidden rounded-3xl border border-border bg-surface p-5">
      <span className="absolute right-4 top-3 rounded-full border border-border px-2.5 py-0.5 text-[11px] text-text-muted">Ejemplo ilustrativo</span>
      <svg viewBox="0 0 300 130" className="mt-6 w-full" aria-hidden>
        <defs><linearGradient id="barrido" x1="0" x2="1"><stop offset="0" stopColor="#ffb020" stopOpacity="0" /><stop offset="1" stopColor="#ffb020" stopOpacity=".55" /></linearGradient></defs>
        {LOTES.map(([x, y, w, h], i) => (
          <rect key={i} x={x} y={y} width={w} height={h} rx="5" className="fill-accent/10 stroke-border" strokeWidth="1" style={{ animation: `lote 7s ${i * 0.9}s infinite` }} />
        ))}
        {[[45, 40], [118, 33], [195, 50], [265, 60]].map(([x, y], i) => (<g key={i}><circle cx={x} cy={y} r="4" fill="#ffb020" /><circle cx={x} cy={y} r="4" fill="none" stroke="#ffb020" style={{ transformOrigin: `${x}px ${y}px`, animation: `pulso 2.4s ${i * 0.6}s infinite` }} /></g>))}
        <rect x="0" y="0" width="40" height="130" fill="url(#barrido)" style={{ animation: 'barrer 5s linear infinite' }} />
      </svg>
      <div className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
        {[['Predio', 'Clave catastral'], ['Suelo', 'Valor por m²'], ['Zona', 'Altura y uso'], ['Factibilidad', 'Qué se puede construir']].map(([t, x]) => <div key={t} className="rounded-xl border border-border bg-surface-alt p-2.5"><b className="text-text">{t}</b><p className="text-text-muted">{x}</p></div>)}
      </div>
    </div>
  )
}

function Medidor() {
  return (
    <div className="rounded-2xl border border-border bg-surface-alt p-4 text-center">
      <svg viewBox="0 0 120 70" className="mx-auto w-full max-w-[150px]" aria-hidden>
        <path d="M10 62 A50 50 0 0 1 110 62" fill="none" stroke="currentColor" className="text-border" strokeWidth="9" strokeLinecap="round" />
        <path d="M10 62 A50 50 0 0 1 110 62" fill="none" stroke="url(#gv)" strokeWidth="9" strokeLinecap="round" strokeDasharray="157" style={{ animation: 'medir 5s ease-in-out infinite' }} />
        <defs><linearGradient id="gv" x1="0" x2="1"><stop offset="0" stopColor="#34d399" /><stop offset=".6" stopColor="#fbbf24" /><stop offset="1" stopColor="#ff5a3c" /></linearGradient></defs>
        <g style={{ transformOrigin: '60px 62px', animation: 'aguja 5s ease-in-out infinite' }}><line x1="60" y1="62" x2="60" y2="22" stroke="currentColor" className="text-text" strokeWidth="2.5" strokeLinecap="round" /><circle cx="60" cy="62" r="4" className="fill-text" /></g>
      </svg>
      <p className="text-xs font-semibold text-text">Medidor de viralidad</p><p className="text-[11px] text-text-muted">Puntaje antes de publicar</p>
    </div>
  )
}

function Radar() {
  return (
    <div className="rounded-2xl border border-border bg-surface-alt p-4 text-center">
      <div className="relative mx-auto h-[100px] w-[100px] overflow-hidden rounded-full border border-border">
        {[34, 66].map((p) => <i key={p} className="absolute rounded-full border border-border" style={{ inset: `${(100 - p) / 2}%` }} />)}
        <div className="absolute inset-0" style={{ background: 'conic-gradient(from 0deg, rgba(255,138,69,.55), transparent 28%)', animation: 'giro 3.2s linear infinite' }} />
        {[[30, 28], [66, 40], [48, 70], [72, 68]].map(([x, y], i) => <i key={i} className="absolute h-2 w-2 rounded-full bg-orange-400" style={{ left: `${x}%`, top: `${y}%`, animation: `pulso 2.4s ${i * 0.5}s infinite` }} />)}
      </div>
      <p className="mt-2 text-xs font-semibold text-text">Radar de referentes</p><p className="text-[11px] text-text-muted">Quién publica qué y qué funciona</p>
    </div>
  )
}

function Fabrica() {
  return (
    <div className="rounded-2xl border border-border bg-surface-alt p-4">
      <div className="space-y-2">
        {[['Reel', '#ff6a1a', 82], ['Carrusel', '#ff8a45', 56], ['Anuncio', '#fbbf24', 34]].map(([t, c, w], i) => (
          <div key={t as string} className="flex items-center gap-2 text-xs"><span className="w-16 text-left text-text">{t}</span><span className="h-2 flex-1 overflow-hidden rounded-full bg-border"><i className="block h-full rounded-full" style={{ width: `${w}%`, background: c as string, animation: `llenar 4s ${i * 0.5}s ease-in-out infinite` }} /></span></div>
        ))}
      </div>
      <p className="mt-3 text-center text-xs font-semibold text-text">Fábrica de contenido</p><p className="text-center text-[11px] text-text-muted">Piezas listas para aprobar</p>
    </div>
  )
}

function Panel({ color, ojo, icono: I, titulo, texto, lista, children }: { color: string; ojo: string; icono: typeof MapPin; titulo: string; texto: string; lista: string[]; children: React.ReactNode }) {
  return (
    <div data-rev className="relative overflow-hidden rounded-[2rem] border p-6 sm:p-9" style={{ borderColor: color + '55', background: `linear-gradient(150deg, ${color}1f, transparent 55%)` }}>
      <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full blur-3xl" style={{ background: color + '44' }} />
      <div className="relative grid items-center gap-8 lg:grid-cols-2">
        <div>
          <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider" style={{ color }}><I size={15} />{ojo}<span className="rounded-full border px-2 py-0.5 text-[10px] normal-case tracking-normal" style={{ borderColor: color + '66' }}>Plan Leyenda</span></p>
          <h3 className="mt-3 font-display text-3xl leading-tight text-text sm:text-4xl">{titulo}</h3>
          <p className="mt-3 leading-relaxed text-text-muted">{texto}</p>
          <ul className="mt-5 space-y-2 text-sm text-text">{lista.map((l) => <li key={l} className="flex gap-2"><Check size={16} className="mt-0.5 shrink-0" style={{ color }} />{l}</li>)}</ul>
        </div>
        <div>{children}</div>
      </div>
    </div>
  )
}

export default function SoloAqui({ usa = false }: { usa?: boolean }) {
  return (
    <div className="relative">
      <Puntos color="#ffb020" densidad={0.6} />
      <div className="relative space-y-6">
        {!usa && (
        <Panel color="#ffb020" ojo="Solo aquí · Municipio" icono={MapPin} titulo="Sabes qué se puede construir antes de ofertar"
          texto="Ningún otro sistema inmobiliario te da, dentro del mismo CRM, los datos oficiales del Municipio de Quito: catastro, valor del suelo y normas. Pasas de un lead a un lote viable sin cambiar de herramienta ni pedir un informe aparte."
          lista={['Consulta de predio (datos oficiales del Municipio de Quito)', 'Oportunidades de lotes sobre el catastro', 'Valor del suelo con la variación oficial', 'Factibilidad: qué permite construir la ordenanza']}><MapaMunicipio /></Panel>
        )}
        <Panel color="#ea580c" ojo="Solo aquí · Marketing" icono={Sparkles} titulo="Una fábrica de contenido que sabe qué se hace viral"
          texto="Ningún otro sistema ofrece, junto a tu CRM, una fábrica de contenido, un radar de referentes y un medidor de viralidad. Creas, comparas y publicas con datos, no con corazonadas."
          lista={['Fábrica de contenido: reels, carruseles y anuncios', 'Radar de referentes: qué publican los que mejor lo hacen', 'Medidor de viralidad: un puntaje antes de publicar', 'Gerentes de Marketing y Publicidad que te dicen qué escalar']}>
          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3"><Fabrica /><Radar /><Medidor /></div>
          <p className="mt-3 text-center text-[11px] text-text-muted"><Layers size={11} className="mr-1 inline" />Ejemplos ilustrativos, no son datos reales</p>
        </Panel>
      </div>
    </div>
  )
}
