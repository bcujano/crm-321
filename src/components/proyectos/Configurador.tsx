'use client'

// «Arma tu contenedor»: el visitante elige tamaño, uso y extras; el dibujo cambia en vivo y al final sale a WhatsApp
// con lo elegido ya escrito. No muestra precios: la cotización la hace el equipo.
import { useMemo, useState } from 'react'
import { ArrowRight } from 'lucide-react'

const PINO = '#006434'
const PINO_CLARO = '#0b7a45'
const CARBON = '#23212c'
const MADERA = '#b98350'

const TAMANOS = [
  { id: '20', nombre: '20 pies', detalle: 'Un contenedor corto, unos 15 m²', ancho: 300, pisos: 1 },
  { id: '40', nombre: '40 pies', detalle: 'Un contenedor largo, unos 30 m²', ancho: 560, pisos: 1 },
  { id: '2x40', nombre: 'Dos de 40 pies', detalle: 'Dos contenedores apilados, unos 60 m²', ancho: 560, pisos: 2 },
] as const
const USOS = [
  { id: 'cabana', nombre: 'Cabaña para Airbnb', parecido: 'cabina-chimborazo' },
  { id: 'casa', nombre: 'Casa para vivir', parecido: 'cabina-ayangue' },
  { id: 'local', nombre: 'Local comercial', parecido: 'hamburguseria-riobamba' },
  { id: 'oficina', nombre: 'Oficina', parecido: 'oficina-gasolinera-riobamba' },
] as const
const EXTRAS = [
  { id: 'ventanal', nombre: 'Ventanal panorámico' },
  { id: 'deck', nombre: 'Terraza con deck' },
  { id: 'jacuzzi', nombre: 'Jacuzzi' },
  { id: 'pergola', nombre: 'Pérgola en el techo' },
] as const

type Props = { whatsapp: (texto: string) => string; onVerParecido: (slug: string) => void; nombreDe: (slug: string) => string | undefined }

export default function Configurador({ whatsapp, onVerParecido, nombreDe }: Props) {
  const [tam, setTam] = useState<(typeof TAMANOS)[number]['id']>('40')
  const [uso, setUso] = useState<(typeof USOS)[number]['id']>('cabana')
  const [extras, setExtras] = useState<string[]>(['ventanal', 'deck'])
  const t = TAMANOS.find((x) => x.id === tam)!
  const u = USOS.find((x) => x.id === uso)!
  const tiene = (id: string) => extras.includes(id)
  const alternar = (id: string) => setExtras((e) => (e.includes(id) ? e.filter((x) => x !== id) : [...e, id]))

  const mensaje = useMemo(() => {
    const ex = EXTRAS.filter((x) => extras.includes(x.id)).map((x) => x.nombre.toLowerCase())
    return `Hola, armé mi proyecto en su página y quiero cotizarlo: ${u.nombre.toLowerCase()} en ${t.nombre.toLowerCase()}${ex.length ? `, con ${ex.join(', ')}` : ''}. Mi terreno está en: `
  }, [extras, t, u])

  // Geometría del dibujo (viewBox 900 x 520, suelo en y=440).
  const x0 = 450 - t.ancho / 2
  const alto = 150
  const yBase = 440 - alto * t.pisos
  const parecido = nombreDe(u.parecido)

  return (
    <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
      <div className="lg:col-span-7 order-2 lg:order-1">
        <div className="relative overflow-hidden rounded-[72px_4px_4px_4px] bg-white">
          <svg viewBox="0 0 900 520" className="block w-full" role="img" aria-label={`Vista de ${u.nombre.toLowerCase()} en ${t.nombre.toLowerCase()}`}>
            <rect width="900" height="520" fill="#fffdf6" />
            <rect y="440" width="900" height="80" fill="#ece2cb" />
            <path d="M0 440 H900" stroke={CARBON} strokeWidth="2" />
            {Array.from({ length: t.pisos }, (_, p) => {
              const y = 440 - alto * (p + 1)
              const n = Math.floor(t.ancho / 20)
              return (
                <g key={p} style={{ transition: 'all .6s cubic-bezier(.2,.7,.2,1)' }}>
                  <rect x={x0} y={y} width={t.ancho} height={alto} rx="4" fill={PINO} style={{ transition: 'all .6s cubic-bezier(.2,.7,.2,1)' }} />
                  {Array.from({ length: n }, (_, k) => <rect key={k} x={x0 + 10 + k * 20} y={y + 10} width="6" height={alto - 20} fill={PINO_CLARO} style={{ transition: 'all .6s cubic-bezier(.2,.7,.2,1)' }} />)}
                  <rect x={x0} y={y} width={t.ancho} height="9" fill="#004f29" style={{ transition: 'all .6s cubic-bezier(.2,.7,.2,1)' }} />
                  {/* Ventanal */}
                  <g style={{ opacity: tiene('ventanal') ? 1 : 0, transition: 'opacity .5s' }}>
                    <rect x={x0 + 24} y={y + 26} width={t.ancho * 0.62} height={alto - 46} fill="#cfe7f2" stroke={CARBON} strokeWidth="4" style={{ transition: 'all .6s cubic-bezier(.2,.7,.2,1)' }} />
                    <path d={`M${x0 + 44} ${y + 36} L${x0 + 90} ${y + alto - 30}`} stroke="#fff" strokeOpacity=".7" strokeWidth="6" />
                  </g>
                  {/* Ventana pequeña si no hay ventanal */}
                  <rect x={x0 + 30} y={y + 40} width="70" height="50" fill="#cfe7f2" stroke={CARBON} strokeWidth="4" style={{ opacity: tiene('ventanal') ? 0 : 1, transition: 'opacity .5s' }} />
                  {/* Puerta */}
                  <rect x={x0 + t.ancho - 70} y={y + 30} width="44" height={alto - 30} fill={MADERA} stroke={CARBON} strokeWidth="4" style={{ transition: 'all .6s cubic-bezier(.2,.7,.2,1)' }} />
                </g>
              )
            })}
            {/* Escalera exterior para dos pisos */}
            {t.pisos === 2 && <path d={`M${x0 + t.ancho + 10} 440 L${x0 + t.ancho + 90} ${yBase + alto}`} stroke={CARBON} strokeWidth="6" />}
            {/* Pérgola */}
            <g style={{ opacity: tiene('pergola') ? 1 : 0, transform: `translateY(${tiene('pergola') ? 0 : -30}px)`, transition: 'all .6s cubic-bezier(.2,.7,.2,1)' }}>
              <rect x={x0 + 10} y={yBase - 46} width="8" height="46" fill={CARBON} />
              <rect x={x0 + t.ancho - 18} y={yBase - 46} width="8" height="46" fill={CARBON} />
              <rect x={x0} y={yBase - 52} width={t.ancho} height="9" fill="#8a5a30" />
              {Array.from({ length: Math.floor(t.ancho / 50) }, (_, k) => <rect key={k} x={x0 + 8 + k * 50} y={yBase - 62} width="12" height="10" fill={MADERA} />)}
            </g>
            {/* Terraza */}
            <g style={{ opacity: tiene('deck') ? 1 : 0, transform: `scaleX(${tiene('deck') ? 1 : 0})`, transformOrigin: `${x0 + t.ancho}px 430px`, transition: 'all .6s cubic-bezier(.2,.7,.2,1)' }}>
              <rect x={x0 + t.ancho} y="422" width="170" height="18" fill={MADERA} stroke={CARBON} strokeWidth="3" />
              {[0, 40, 80, 120, 160].map((d) => <path key={d} d={`M${x0 + t.ancho + 6 + d} 422 V382`} stroke={CARBON} strokeWidth="4" />)}
              <path d={`M${x0 + t.ancho} 382 H${x0 + t.ancho + 170}`} stroke={CARBON} strokeWidth="5" />
            </g>
            {/* Jacuzzi */}
            <g style={{ opacity: tiene('jacuzzi') ? 1 : 0, transform: `translateY(${tiene('jacuzzi') ? 0 : 20}px)`, transition: 'all .5s cubic-bezier(.2,.7,.2,1)' }}>
              <rect x={tiene('deck') ? x0 + t.ancho + 30 : x0 - 130} y="392" width="100" height="40" rx="8" fill="#c9c0ae" stroke={CARBON} strokeWidth="3" style={{ transition: 'all .6s cubic-bezier(.2,.7,.2,1)' }} />
              <path d={`M${(tiene('deck') ? x0 + t.ancho + 30 : x0 - 130) + 8} 402 q17 -8 34 0 t34 0 t24 0`} stroke="#5aa9d6" strokeWidth="5" fill="none" />
            </g>
            <circle cx="120" cy="96" r="40" fill="#fcbd1c" />
          </svg>
        </div>
      </div>

      <div className="lg:col-span-5 order-1 lg:order-2 space-y-8">
        <fieldset>
          <legend className="text-[13px] font-normal uppercase">1 · Tamaño</legend>
          <div className="mt-3 grid gap-2">
            {TAMANOS.map((x) => (
              <button key={x.id} type="button" onClick={() => setTam(x.id)} aria-pressed={tam === x.id}
                className="flex items-baseline justify-between gap-3 rounded-[14px] border px-4 py-3 text-left transition-colors"
                style={tam === x.id ? { background: CARBON, color: '#fff', borderColor: CARBON } : { borderColor: 'rgba(35,33,44,.3)' }}>
                <span className="text-[19px] font-normal">{x.nombre}</span>
                <span className="text-[13px] font-normal opacity-70">{x.detalle}</span>
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="text-[13px] font-normal uppercase">2 · Para qué</legend>
          <div className="mt-3 flex flex-wrap gap-2">
            {USOS.map((x) => (
              <button key={x.id} type="button" onClick={() => setUso(x.id)} aria-pressed={uso === x.id}
                className="rounded-full border px-4 py-2 text-[15px] font-normal transition-colors"
                style={uso === x.id ? { background: CARBON, color: '#fff', borderColor: CARBON } : { borderColor: 'rgba(35,33,44,.3)' }}>{x.nombre}</button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="text-[13px] font-normal uppercase">3 · Extras</legend>
          <div className="mt-3 flex flex-wrap gap-2">
            {EXTRAS.map((x) => (
              <button key={x.id} type="button" onClick={() => alternar(x.id)} aria-pressed={tiene(x.id)}
                className="rounded-full border px-4 py-2 text-[15px] font-normal transition-colors"
                style={tiene(x.id) ? { background: '#fcbd1c', borderColor: '#fcbd1c' } : { borderColor: 'rgba(35,33,44,.3)' }}>{tiene(x.id) ? '✓ ' : '+ '}{x.nombre}</button>
            ))}
          </div>
        </fieldset>
        <div className="flex flex-wrap items-center gap-4">
          <a href={whatsapp(mensaje)} target="_blank" rel="noopener noreferrer" data-iman
            className="boton inline-flex items-center gap-2 rounded-[16px] px-6 py-4 text-[19px] font-normal" style={{ background: '#fcbd1c', color: CARBON }}>
            Cotizar esto por WhatsApp <ArrowRight size={18} />
          </a>
          {parecido && (
            <button type="button" onClick={() => onVerParecido(u.parecido)} className="text-[15px] font-normal underline underline-offset-4" style={{ color: PINO }}>
              Ver uno parecido: {parecido}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
