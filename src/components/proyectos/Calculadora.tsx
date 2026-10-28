'use client'

// «Arma el tuyo»: calculadora de inversión, retorno y tiempos de un proyecto en contenedor, con el dibujo que
// cambia en vivo con cada elección. Las cuentas viven en lib/calculadora-proyecto.ts; aquí solo se elige y se
// muestra. Precios del Catálogo 321, extras con precio de mercado y su fuente, ocupación y tarifa medidas.
import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, ChevronDown } from 'lucide-react'
import {
  AMENIDADES, CIUDADES_EXTRA, DATOS, USOS, calcular, estadoAmenidades, meta321, mercadoDe, precioAmenidad, precioUnidad, tamanos,
  type AcabadoId, type Ciudad, type Lineas, type Mercado, type Uso,
} from '@/lib/calculadora-proyecto'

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

/** El dibujo: cambia con el tamaño, el acabado, los extras y las unidades. */
function Dibujo({ m2, acabado, extras, unidades }: { m2: number; acabado: AcabadoId; extras: Set<string>; unidades: number }) {
  const pisos = m2 >= 60 ? 2 : 1
  const w = m2 <= 15 ? 280 : 500
  const h = 150
  const ver = (id: string) => extras.has(id) || (id === 'alexa' && acabado === 'premium')
  const terraza = ver('terraza')
  const x0 = 450 - w / 2 - (terraza ? 80 : 0)
  const suelo = 460
  const yTop = suelo - h * pisos
  const pieza = (on: boolean, dy = -24): React.CSSProperties => ({ opacity: on ? 1 : 0, transform: on ? 'none' : `translateY(${dy}px)`, transition: T, transformBox: 'fill-box' })
  const fantasmas = Math.min(2, Math.max(0, unidades - 1))
  const modulo = (y: number, k: number) => {
    const n = Math.floor(w / 20)
    return (
      <g key={k}>
        <rect x={x0} y={y} width={w} height={h} rx="4" fill={PINO} />
        {Array.from({ length: n }, (_, i) => <rect key={i} x={x0 + 10 + i * 20} y={y + 10} width="6" height={h - 20} fill={PINO_CLARO} />)}
        <rect x={x0} y={y} width={w} height="9" fill="#004f29" />
        {/* Básico: dos ventanas pequeñas */}
        <g style={pieza(acabado === 'basico', 0)}>
          {[0, 1].map((i) => <rect key={i} x={x0 + 26 + i * 84} y={y + 38} width="66" height="50" fill="#cfe7f2" stroke={CARBON} strokeWidth="4" />)}
        </g>
        {/* Medio: ventana grande */}
        <g style={pieza(acabado === 'medio', 0)}>
          <rect x={x0 + 24} y={y + 30} width={w * 0.46} height="78" fill="#cfe7f2" stroke={CARBON} strokeWidth="4" />
          <path d={`M${x0 + 24 + w * 0.23} ${y + 30} V${y + 108}`} stroke={CARBON} strokeWidth="3" />
        </g>
        {/* Premium: ventanal de piso a techo con luz cálida */}
        <g style={pieza(acabado === 'premium', 0)}>
          <rect x={x0 + 20} y={y + 16} width={w * 0.66} height={h - 22} fill="#ffe7a8" stroke={CARBON} strokeWidth="5" />
          {[1, 2].map((i) => <path key={i} d={`M${x0 + 20 + (w * 0.66 / 3) * i} ${y + 16} V${y + h - 6}`} stroke={CARBON} strokeWidth="3" />)}
          <rect x={x0 + 44} y={y + h - 46} width="70" height="20" rx="5" fill="#fdf8ec" stroke={CARBON} strokeWidth="3" />
          <path d={`M${x0 + 20 + w * 0.5} ${y + 22} V${y + 56} m-14 0 h28 l-6 14 h-16 z`} stroke={CARBON} strokeWidth="3" fill={CALENDULA} />
        </g>
        {/* Termopanel: doble línea en el vidrio */}
        <g style={pieza(ver('termopanel') && acabado !== 'basico', 0)}>
          <rect x={x0 + (acabado === 'premium' ? 27 : 31)} y={y + (acabado === 'premium' ? 23 : 37)} width={acabado === 'premium' ? w * 0.66 - 14 : w * 0.46 - 14} height={acabado === 'premium' ? h - 36 : 64} fill="none" stroke="#fff" strokeWidth="2.5" strokeDasharray="10 5" />
        </g>
        {/* Alexa: parlante con anillo que late */}
        <g style={pieza(ver('alexa'), 0)}>
          <circle cx={x0 + w * 0.66 - 6} cy={y + h - 30} r="11" fill={CARBON} />
          <circle className="alexa-anillo" cx={x0 + w * 0.66 - 6} cy={y + h - 30} r="11" fill="none" stroke="#39c6ff" strokeWidth="3" />
        </g>
        {/* Puerta */}
        <rect x={x0 + w - 62} y={y + 28} width="40" height={h - 28} fill={MADERA} stroke={CARBON} strokeWidth="4" />
      </g>
    )
  }
  return (
    <svg viewBox="0 0 900 560" className="block w-full" role="img" aria-label="Vista de tu proyecto">
      <style>{`
        .alexa-anillo{transform-box:fill-box;transform-origin:center;animation:p321-anillo 1.8s ease-out infinite}
        @keyframes p321-anillo{from{transform:scale(1);opacity:1}to{transform:scale(2.4);opacity:0}}
        .humo{animation:p321-humo 3s ease-out infinite;transform-box:fill-box;transform-origin:center}
        @keyframes p321-humo{0%{transform:translate(0,0) scale(.6);opacity:.7}100%{transform:translate(18px,-70px) scale(1.8);opacity:0}}
        .burbuja{animation:p321-burbuja 1.6s ease-in infinite}
        @keyframes p321-burbuja{0%{transform:translateY(0);opacity:.9}100%{transform:translateY(-16px);opacity:0}}
        .p321-pop{animation:p321-pop .55s cubic-bezier(.34,1.56,.64,1) both;transform-box:fill-box;transform-origin:50% 100%}
        @keyframes p321-pop{from{transform:scale(.92);opacity:.4}to{transform:none;opacity:1}}
        @media (prefers-reduced-motion:reduce){.alexa-anillo,.humo,.burbuja,.p321-pop{animation:none}}
      `}</style>
      <rect width="900" height="560" fill="#fffdf6" />
      <circle cx="110" cy="90" r="42" fill={CALENDULA} />
      <rect y={suelo} width="900" height="100" fill="#ece2cb" />
      <path d={`M0 ${suelo} H900`} stroke={CARBON} strokeWidth="2" />

      {/* Biodigestor bajo tierra */}
      <g style={pieza(ver('biodigestor'), 20)}>
        <path d={`M${x0 + 60} ${suelo} V${suelo + 30} H${x0 + 110}`} stroke={CARBON} strokeWidth="4" fill="none" />
        <rect x={x0 + 110} y={suelo + 14} width="80" height="44" rx="20" fill="#2f6fb0" stroke={CARBON} strokeWidth="3" strokeDasharray="6 4" />
      </g>

      {/* Más unidades: módulos detrás */}
      {Array.from({ length: fantasmas }, (_, k) => (
        <g key={`f${k}`} opacity={0.22 - k * 0.07} transform={`translate(${-46 * (k + 1)} ${-26 * (k + 1)})`}>
          <rect x={x0} y={yTop} width={w} height={h * pisos} rx="4" fill={PINO} />
        </g>
      ))}

      <g key={`${m2}-${acabado}`} className="p321-pop">
        {Array.from({ length: pisos }, (_, p) => modulo(suelo - h * (p + 1), p))}
        {pisos === 2 && <path d={`M${x0 + w + 6} ${suelo} L${x0 + w + 70} ${suelo - h}`} stroke={CARBON} strokeWidth="6" />}
      </g>

      {/* Techo: paneles solares, calentador, chimenea, antena */}
      <g style={pieza(ver('solar'))}>
        {[0, 1, 2].map((i) => (
          <g key={i} transform={`translate(${x0 + 30 + i * 74} ${yTop - 34}) skewX(-18)`}>
            <rect width="64" height="30" fill="#1f3c66" stroke={CARBON} strokeWidth="2.5" />
            <path d="M21 0V30M43 0V30M0 15H64" stroke="#6fa8dc" strokeWidth="1.5" />
          </g>
        ))}
      </g>
      <g style={pieza(ver('calentador'))}>
        <rect x={x0 + w - 150} y={yTop - 46} width="62" height="18" rx="9" fill="#d9d9d9" stroke={CARBON} strokeWidth="2.5" />
        {[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M${x0 + w - 146 + i * 12} ${yTop - 28} l-10 26`} stroke="#555" strokeWidth="4" />)}
      </g>
      <g style={pieza(ver('chimenea'))}>
        <rect x={x0 + w * 0.5 - 8} y={yTop - 54} width="16" height="54" fill="#5a5a5a" stroke={CARBON} strokeWidth="2.5" />
        {[0, 1, 2].map((i) => <circle key={i} className="humo" cx={x0 + w * 0.5} cy={yTop - 62} r="9" fill="#bdb6aa" style={{ animationDelay: `${i}s` }} />)}
      </g>
      <g style={pieza(ver('internet'))}>
        <path d={`M${x0 + w - 30} ${yTop} v-26`} stroke={CARBON} strokeWidth="4" />
        <rect x={x0 + w - 52} y={yTop - 42} width="44" height="18" rx="4" fill="#f4f4f4" stroke={CARBON} strokeWidth="2.5" transform={`rotate(-20 ${x0 + w - 30} ${yTop - 33})`} />
      </g>

      {/* Terraza y pérgola a la derecha */}
      <g style={pieza(terraza)}>
        <rect x={x0 + w} y={suelo - 18} width="190" height="18" fill={MADERA} stroke={CARBON} strokeWidth="3" />
        {[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M${x0 + w + 10 + i * 42} ${suelo - 18} V${suelo - 60}`} stroke={CARBON} strokeWidth="4" />)}
        <path d={`M${x0 + w} ${suelo - 60} H${x0 + w + 190}`} stroke={CARBON} strokeWidth="5" />
      </g>
      <g style={pieza(ver('pergola'))}>
        <rect x={x0 + w + 176} y={suelo - 150} width="8" height="132" fill={CARBON} />
        <rect x={x0 + w - 4} y={suelo - 156} width="194" height="9" fill="#8a5a30" />
        {Array.from({ length: 6 }, (_, i) => <rect key={i} x={x0 + w + 4 + i * 32} y={suelo - 166} width="14" height="10" fill={MADERA} />)}
      </g>
      <g style={pieza(ver('jacuzzi'), 18)}>
        <rect x={terraza ? x0 + w + 40 : x0 - 120} y={terraza ? suelo - 58 : suelo - 40} width="100" height="40" rx="9" fill="#c9c0ae" stroke={CARBON} strokeWidth="3" />
        <path d={`M${(terraza ? x0 + w + 40 : x0 - 120) + 8} ${(terraza ? suelo - 48 : suelo - 30)} q17 -8 34 0 t34 0 t24 0`} stroke="#5aa9d6" strokeWidth="5" fill="none" />
        {[0, 1, 2].map((i) => <circle key={i} className="burbuja" cx={(terraza ? x0 + w + 40 : x0 - 120) + 26 + i * 24} cy={(terraza ? suelo - 54 : suelo - 36)} r="3.5" fill="#9ed2f0" style={{ animationDelay: `${i * 0.45}s` }} />)}
      </g>

      {unidades > 1 && (
        <g>
          <rect x="772" y="24" width="104" height="52" rx="16" fill={CARBON} />
          <text x="824" y="60" textAnchor="middle" fill="#fff" fontSize="28" fontFamily="var(--font-inter)">× {unidades}</text>
        </g>
      )}
    </svg>
  )
}

type Props = { whatsapp: (texto: string) => string; onVerParecido: (slug: string) => void; nombreDe: (slug: string) => string | undefined }
const PARECIDO: Record<Uso, string> = { airbnb: 'glamping-yambo', casa: 'cabina-ayangue', local: 'hamburguseria-riobamba' }

export default function Calculadora({ whatsapp, onVerParecido, nombreDe }: Props) {
  const [lineas, setLineas] = useState<Lineas | null>(null)
  const [ciudades, setCiudades] = useState<Ciudad[]>([])
  const [error, setError] = useState(false)
  const [uso, setUso] = useState<Uso>('airbnb')
  const [m2, setM2] = useState(30)
  const [acabado, setAcabado] = useState<AcabadoId>('medio')
  const [unidades, setUnidades] = useState(2)
  const [ciudadId, setCiudadId] = useState('montanita')
  const [extras, setExtras] = useState<string[]>(['terraza', 'jacuzzi'])
  const [escenario, setEscenario] = useState<'mercado' | 'meta'>('meta')
  const [administra321, setAdministra321] = useState(true)
  const [ajuste, setAjuste] = useState<{ ocupacion: number; tarifa: number } | null>(null)
  const [fuentesAbiertas, setFuentesAbiertas] = useState(false)

  useEffect(() => {
    fetch('/api/publico/calculadora').then((r) => (r.ok ? r.json() : Promise.reject())).then((d) => {
      setLineas(d.lineas); setCiudades(d.ciudades || [])
    }).catch(() => setError(true))
  }, [])

  const todas = useMemo(() => [...CIUDADES_EXTRA.slice(0, 1), ...ciudades, ...CIUDADES_EXTRA.slice(1)], [ciudades])
  const ciudad = todas.find((c) => c.id === ciudadId)
  const zona = ciudad?.zona || ''
  const tams = tamanos(lineas, uso)
  useEffect(() => { if (tams.length && !tams.includes(m2)) setM2(tams.includes(30) ? 30 : tams[0]) }, [tams, m2])
  const estados = estadoAmenidades(uso, acabado, zona)
  const activos = new Set(estados.filter((s) => s.disponible && extras.includes(s.a.id)).map((s) => s.a.id))
  const mercado = mercadoDe(ciudad, ciudades)
  const meta = lineas ? meta321(lineas, m2) : null
  const base: Mercado = escenario === 'meta' ? meta : mercado
  // Si el visitante movió las barras, manda su supuesto (y se dice).
  useEffect(() => { setAjuste(null) }, [escenario, ciudadId, m2])
  const ocupacion = ajuste?.ocupacion ?? base?.ocupacion ?? null
  const tarifa = ajuste?.tarifa ?? base?.tarifa ?? null

  const r = lineas ? calcular({ lineas, uso, m2, acabado, unidades: uso === 'airbnb' ? unidades : 1, ciudadId, zona, extras, ocupacion, tarifa, administra321 }) : null
  // Los dos escenarios a la vez, para mostrarlos lado a lado en los botones.
  const roiDe = (m: Mercado) => (lineas && m ? calcular({ lineas, uso, m2, acabado, unidades, ciudadId, zona, extras, ocupacion: m.ocupacion, tarifa: m.tarifa, administra321 })?.renta?.roi ?? null : null)
  const roiMercado = roiDe(mercado), roiMeta = roiDe(meta)
  const acabadoSel = DATOS.acabados.find((a) => a.id === acabado)!
  const usoSel = USOS.find((u) => u.id === uso)!
  const alternar = (id: string) => setExtras((e) => (e.includes(id) ? e.filter((x) => x !== id) : [...e, id]))
  const anios = (meses: number) => (meses < 24 ? `${meses} meses` : `${(meses / 12).toLocaleString('es-EC', { maximumFractionDigits: 1 })} años`)

  const mensaje = useMemo(() => {
    if (!r) return ''
    const ex = r.extras.map((x) => x.nombre.toLowerCase())
    const lineasMsg = [
      `Hola, armé mi proyecto en su página y quiero la cotización formal:`,
      `• ${usoSel.nombre} · ${uso === 'airbnb' && unidades > 1 ? `${unidades} unidades de ` : ''}${m2} m² · acabado ${acabadoSel.nombre}`,
      ex.length ? `• Extras: ${ex.join(', ')}` : '',
      `• Ciudad: ${ciudad?.label || ''}`,
      `• Inversión estimada: ${usd(r.inversion)}`,
      r.renta ? `• Proyección (${ajuste ? 'mi supuesto' : escenario === 'meta' ? 'Meta 321' : 'promedio del mercado'}): ${usd(r.renta.ganancia)} al mes, ${pct(r.renta.roi)} al año, recupero en ${r.renta.mesRecupera ? anios(r.renta.mesRecupera) : '—'}` : '',
      'Mi terreno está en: ',
    ]
    return lineasMsg.filter(Boolean).join('\n')
  }, [r, usoSel, uso, unidades, m2, acabadoSel, ciudad, escenario, ajuste])

  if (error) return <p className="text-[17px] font-normal">No se pudo cargar la calculadora en este momento. Escríbenos y te cotizamos en minutos.</p>

  const boton = (activo: boolean): React.CSSProperties => (activo ? { background: CARBON, color: '#fff', borderColor: CARBON } : { borderColor: 'rgba(35,33,44,.3)' })
  const puntos = r?.renta ? Array.from({ length: 61 }, (_, mes) => Math.max(0, mes - (r.renta!.mesInicio - 1)) * r.renta!.ganancia) : []
  const tope = r ? Math.max(r.inversion * 1.15, puntos[60] || 0) : 1

  return (
    <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
      {/* Elecciones */}
      <div className="lg:col-span-5 space-y-9">
        {/* En celular, el dibujo queda a la vista mientras se elige */}
        <div className="lg:hidden sticky top-2 z-10 overflow-hidden rounded-[40px_4px_4px_4px] bg-white shadow-[0_8px_24px_rgba(35,33,44,.12)]">
          <Dibujo m2={m2} acabado={acabado} extras={activos} unidades={uso === 'airbnb' ? unidades : 1} />
        </div>
        <fieldset>
          <legend className="text-[13px] font-normal uppercase">1 · Para qué</legend>
          <div className="mt-3 grid gap-2">
            {USOS.map((u) => (
              <button key={u.id} type="button" onClick={() => setUso(u.id)} aria-pressed={uso === u.id} className="flex items-baseline justify-between gap-3 rounded-[14px] border px-4 py-3 text-left transition-colors" style={boton(uso === u.id)}>
                <span className="text-[18px] font-normal">{u.nombre}</span><span className="text-[13px] font-normal opacity-70">{u.detalle}</span>
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="text-[13px] font-normal uppercase">2 · Tamaño</legend>
          <div className="mt-3 flex flex-wrap gap-2">
            {!lineas && <span className="text-[15px] opacity-60">Cargando precios del catálogo…</span>}
            {lineas && tams.map((t) => (
              <button key={t} type="button" onClick={() => setM2(t)} aria-pressed={m2 === t} className="rounded-[14px] border px-4 py-2.5 text-left transition-colors" style={boton(m2 === t)}>
                <span className="block text-[18px] font-normal">{t} m²</span>
                <span className="block text-[12px] font-normal opacity-70">desde {usd(precioUnidad(lineas, uso, t, 'basico') || 0)}</span>
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="text-[13px] font-normal uppercase">3 · Acabados</legend>
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            {DATOS.acabados.map((a) => {
              const p = lineas ? precioUnidad(lineas, uso, m2, a.id as AcabadoId) : null
              return (
                <button key={a.id} type="button" onClick={() => setAcabado(a.id as AcabadoId)} aria-pressed={acabado === a.id} className="rounded-[14px] border px-4 py-3 text-left transition-colors" style={boton(acabado === a.id)}>
                  <span className="block text-[18px] font-normal">{a.nombre}</span>
                  {p && <span className="block text-[13px] font-normal opacity-80">{usd(p)}</span>}
                  <ul className="mt-2 space-y-0.5 text-[12px] font-normal opacity-75">{a.incluye.map((x) => <li key={x}>· {x}</li>)}</ul>
                </button>
              )
            })}
          </div>
        </fieldset>

        <fieldset>
          <legend className="text-[13px] font-normal uppercase">4 · Extras</legend>
          <div className="mt-3 flex flex-wrap gap-2">
            {estados.map(({ a, disponible, incluida, motivo }) => {
              const on = disponible && (incluida || extras.includes(a.id))
              return (
                <button key={a.id} type="button" disabled={!disponible || incluida} onClick={() => alternar(a.id)} aria-pressed={on} title={motivo || a.fuente}
                  className="rounded-full border px-3.5 py-2 text-left text-[14px] font-normal transition-all disabled:cursor-not-allowed"
                  style={!disponible ? { borderColor: 'rgba(35,33,44,.15)', opacity: 0.4 } : on ? { background: CALENDULA, borderColor: CALENDULA } : { borderColor: 'rgba(35,33,44,.3)' }}>
                  {on ? '✓ ' : '+ '}{a.nombre}
                  <span className="ml-1.5 opacity-70">{incluida ? '· incluida' : !disponible ? `· ${motivo}` : `· ${usd(precioAmenidad(a, m2))}${a.por === 'proyecto' ? '' : uso === 'airbnb' && unidades > 1 ? ' c/u' : ''}${a.mensual ? ` + ${usd(a.mensual)}/mes` : ''}`}</span>
                </button>
              )
            })}
          </div>
        </fieldset>

        <fieldset>
          <legend className="text-[13px] font-normal uppercase">5 · Dónde lo construimos</legend>
          <div className="relative mt-3">
            <select value={ciudadId} onChange={(e) => setCiudadId(e.target.value)} className="w-full appearance-none rounded-[14px] border bg-transparent px-4 py-3 text-[18px] font-normal" style={{ borderColor: 'rgba(35,33,44,.3)' }}>
              {todas.map((c) => <option key={c.id} value={c.id}>{c.label}{c.zona && c.id !== 'quito' ? ` · ${c.zona}` : ''}</option>)}
            </select>
            <ChevronDown size={18} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2" />
          </div>
          <p className="mt-2 text-[13px] font-normal opacity-70">{DATOS.flete.sin_flete.includes(ciudadId) ? 'Sin costo de transporte.' : `Incluye ${usd(DATOS.flete.precio)} de transporte e instalación fuera de Quito y los valles.`}</p>
        </fieldset>

        {uso === 'airbnb' && (
          <fieldset>
            <legend className="text-[13px] font-normal uppercase">6 · Cuántas cabañas</legend>
            <div className="mt-3 flex items-center gap-3">
              <button type="button" onClick={() => setUnidades((u) => Math.max(1, u - 1))} className="h-12 w-12 rounded-full border text-[22px]" style={{ borderColor: 'rgba(35,33,44,.3)' }} aria-label="Menos">−</button>
              <span className="min-w-[3ch] text-center text-[34px] tracking-[-0.03em]">{unidades}</span>
              <button type="button" onClick={() => setUnidades((u) => Math.min(10, u + 1))} className="h-12 w-12 rounded-full border text-[22px]" style={{ borderColor: 'rgba(35,33,44,.3)' }} aria-label="Más">+</button>
              <span className="text-[14px] font-normal opacity-70">Más cabañas en el mismo terreno reparten el transporte.</span>
            </div>
          </fieldset>
        )}
      </div>

      {/* Dibujo y resultado */}
      <div className="lg:col-span-7 lg:sticky lg:top-6 space-y-5">
        <div className="hidden lg:block overflow-hidden rounded-[72px_4px_4px_4px] bg-white">
          <Dibujo m2={m2} acabado={acabado} extras={activos} unidades={uso === 'airbnb' ? unidades : 1} />
        </div>

        {r && (
          <div className="rounded-[20px] bg-white p-6 sm:p-8">
            <div className="grid gap-6 sm:grid-cols-2">
              <div>
                <p className="text-[13px] font-normal uppercase">Inversión estimada</p>
                <Cifra valor={r.inversion} className="block text-[48px] sm:text-[60px] leading-[1] tracking-[-0.04em]" />
                <ul className="mt-4 space-y-1 text-[14px] font-normal">
                  <li className="flex justify-between gap-3"><span className="opacity-75">{uso === 'airbnb' && unidades > 1 ? `${unidades} × ` : ''}{m2} m² {acabadoSel.nombre}</span><span>{usd(r.base)}</span></li>
                  {r.extras.map((x) => <li key={x.id} className="flex justify-between gap-3"><span className="opacity-75">{x.nombre}</span><span>{usd(x.total)}</span></li>)}
                  <li className="flex justify-between gap-3"><span className="opacity-75">Transporte e instalación</span><span>{r.flete ? usd(r.flete) : 'Sin costo'}</span></li>
                </ul>
              </div>
              <div>
                <p className="text-[13px] font-normal uppercase">Tiempos</p>
                <ol className="mt-3 space-y-3">
                  {[
                    ['Mes 1', 'Firmas y empezamos'],
                    [`Mes ${DATOS.tiempos.obra_meses}`, 'Tu proyecto está construido'],
                    ...(uso === 'airbnb' && r.renta ? [[`Mes ${r.renta.mesInicio}`, 'Primera renta en tu cuenta']] : []),
                  ].map(([m, t], k) => (
                    <li key={k} className="flex items-baseline gap-3"><span className="min-w-[64px] rounded-full px-2.5 py-1 text-center text-[12px] font-normal" style={{ background: k === 2 ? CALENDULA : '#f2ecdf' }}>{m}</span><span className="text-[15px] font-normal">{t}</span></li>
                  ))}
                </ol>
              </div>
            </div>

            {uso === 'airbnb' && (
              <div className="mt-8 border-t pt-7" style={{ borderColor: 'rgba(35,33,44,.12)' }}>
                <div className="flex flex-wrap gap-2">
                  {([['meta', 'Meta 321 con gestión profesional', roiMeta], ['mercado', 'Promedio del mercado medido', roiMercado]] as const).map(([id, t, roi]) => (
                    <button key={id} type="button" onClick={() => setEscenario(id)} aria-pressed={escenario === id} className="rounded-[14px] border px-4 py-2.5 text-left transition-colors" style={boton(escenario === id)}>
                      <span className="block text-[15px] font-normal">{t}</span>
                      <span className="block text-[12px] font-normal opacity-75">{roi === null ? 'sin dato' : `${pct(roi)} al año`}</span>
                    </button>
                  ))}
                </div>
                {!base && <p className="mt-4 text-[15px] font-normal">{escenario === 'mercado' ? `No hay ocupación medida para ${ciudad?.label} ni para su zona. Elige otra ciudad o mira la Meta 321.` : 'El catálogo no tiene tarifa de referencia para este tamaño.'}</p>}
                {r.renta && (
                  <>
                    <div className="mt-6 grid grid-cols-2 gap-5 sm:grid-cols-4">
                      <div><p className="text-[12px] font-normal uppercase opacity-70">Ganas al mes</p><Cifra valor={r.renta.ganancia} className="block text-[30px] tracking-[-0.03em]" style={{ color: r.renta.ganancia > 0 ? PINO : '#b42318' }} /></div>
                      <div><p className="text-[12px] font-normal uppercase opacity-70">Rentabilidad al año</p><Cifra valor={r.renta.roi} formato={pct} className="block text-[30px] tracking-[-0.03em]" style={{ color: PINO }} /></div>
                      <div><p className="text-[12px] font-normal uppercase opacity-70">Recuperas en</p><span className="block text-[30px] tracking-[-0.03em]">{r.renta.mesRecupera ? anios(r.renta.mesRecupera) : '—'}</span></div>
                      <div><p className="text-[12px] font-normal uppercase opacity-70">Recibes en 5 años</p><Cifra valor={r.renta.cincoAnios} className="block text-[30px] tracking-[-0.03em]" /></div>
                    </div>

                    {/* Curva: lo que acumulas contra lo que pusiste */}
                    <svg viewBox="0 0 600 160" className="mt-6 block w-full" role="img" aria-label="Lo que acumulas mes a mes frente a tu inversión">
                      <path d={`M0 ${150 - (r.inversion / tope) * 140} H600`} stroke={CARBON} strokeDasharray="6 6" strokeWidth="1.5" />
                      <text x="4" y={144 - (r.inversion / tope) * 140} fontSize="13" fill={CARBON} fontFamily="var(--font-inter)">Tu inversión</text>
                      <path d={`M0 150 ${puntos.map((v, i) => `L${i * 10} ${150 - (v / tope) * 140}`).join(' ')}`} stroke={PINO} strokeWidth="3.5" fill="none" style={{ transition: 'd .6s' }} />
                      {r.renta.mesRecupera && r.renta.mesRecupera <= 60 && <circle cx={r.renta.mesRecupera * 10} cy={150 - (r.inversion / tope) * 140} r="7" fill={CALENDULA} stroke={CARBON} strokeWidth="2" />}
                      <text x="596" y="156" textAnchor="end" fontSize="12" fill={CARBON} fontFamily="var(--font-inter)" opacity=".6">5 años</text>
                    </svg>

                    {/* Supuestos ajustables */}
                    <div className="mt-6 grid gap-5 sm:grid-cols-2">
                      {([['ocupacion', 'Ocupación', 5, 90, 1, (v: number) => pct(v)], ['tarifa', 'Tarifa por noche', 20, 300, 5, (v: number) => usd(v)]] as const).map(([k, t, min, max, paso, f]) => {
                        const v = k === 'ocupacion' ? ocupacion! : tarifa!
                        return (
                          <label key={k} className="block">
                            <span className="flex justify-between text-[14px] font-normal"><span>{t}</span><span>{f(v)}</span></span>
                            <input type="range" min={min} max={max} step={paso} value={v} onChange={(e) => setAjuste({ ocupacion: ocupacion!, tarifa: tarifa!, [k]: Number(e.target.value) })} className="mt-2 w-full accent-[#006434]" />
                          </label>
                        )
                      })}
                    </div>
                    <p className="mt-2 text-[13px] font-normal opacity-70">{ajuste ? 'Estás usando tu propio supuesto.' : base?.origen}</p>
                    {acabado !== 'basico' && !ajuste && <p className="mt-1 text-[13px] font-normal" style={{ color: PINO }}>Un acabado {acabadoSel.nombre.toLowerCase()} suele permitir cobrar más por noche. Si tienes una referencia, sube la tarifa.</p>}

                    <div className="mt-5 flex flex-wrap gap-2 text-[14px] font-normal">
                      {[[true, `Lo administra 321 (${DATOS.operacion.gestion_321_pct} % de la ganancia)`], [false, 'Lo administro yo']].map(([v, t]) => (
                        <button key={String(v)} type="button" onClick={() => setAdministra321(v as boolean)} aria-pressed={administra321 === v} className="rounded-full border px-3.5 py-1.5 transition-colors" style={boton(administra321 === v)}>{t as string}</button>
                      ))}
                    </div>

                    <details className="mt-5 text-[14px] font-normal">
                      <summary className="cursor-pointer opacity-80">Cómo se calcula tu ganancia</summary>
                      <ul className="mt-3 space-y-1">
                        <li className="flex justify-between gap-3"><span className="opacity-75">{Math.round(r.renta.noches)} noches al mes × {usd(tarifa || 0)}</span><span>{usd(r.renta.bruto)}</span></li>
                        <li className="flex justify-between gap-3"><span className="opacity-75">Comisión de la plataforma ({DATOS.operacion.comision_plataforma_pct} %)</span><span>−{usd(r.renta.comision)}</span></li>
                        <li className="flex justify-between gap-3"><span className="opacity-75">Limpieza ({usd(DATOS.operacion.limpieza_por_noche)} por noche)</span><span>−{usd(r.renta.limpieza)}</span></li>
                        <li className="flex justify-between gap-3"><span className="opacity-75">Luz, agua y gas</span><span>−{usd(r.renta.servicios)}</span></li>
                        <li className="flex justify-between gap-3"><span className="opacity-75">Mantenimiento</span><span>−{usd(r.renta.mantenimiento)}</span></li>
                        {r.renta.internet > 0 && <li className="flex justify-between gap-3"><span className="opacity-75">Internet</span><span>−{usd(r.renta.internet)}</span></li>}
                        {r.renta.gestion > 0 && <li className="flex justify-between gap-3"><span className="opacity-75">Administración de 321</span><span>−{usd(r.renta.gestion)}</span></li>}
                        <li className="flex justify-between gap-3 border-t pt-1" style={{ borderColor: 'rgba(35,33,44,.12)' }}><span>Ganas al mes</span><span>{usd(r.renta.ganancia)}</span></li>
                      </ul>
                    </details>
                  </>
                )}
              </div>
            )}
            {uso === 'casa' && <p className="mt-7 border-t pt-6 text-[16px] font-normal" style={{ borderColor: 'rgba(35,33,44,.12)' }}>¿Y si una parte la rentas? Cambia a «Cabaña para Airbnb» y mira cuánto podría dejarte.</p>}
            {uso === 'local' && <p className="mt-7 border-t pt-6 text-[16px] font-normal" style={{ borderColor: 'rgba(35,33,44,.12)' }}>La ganancia de un local depende de tu negocio. Escríbenos y armamos contigo las cuentas de ventas y arriendo.</p>}

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <a href={whatsapp(mensaje)} target="_blank" rel="noopener noreferrer" data-iman className="boton inline-flex items-center gap-2 rounded-[16px] px-6 py-4 text-[19px] font-normal" style={{ background: CALENDULA, color: CARBON }}>
                Quiero esta cotización <ArrowRight size={18} />
              </a>
              {nombreDe(PARECIDO[uso]) && (
                <button type="button" onClick={() => onVerParecido(PARECIDO[uso])} className="text-[15px] font-normal underline underline-offset-4" style={{ color: PINO }}>Ver uno real: {nombreDe(PARECIDO[uso])}</button>
              )}
            </div>

            <button type="button" onClick={() => setFuentesAbiertas((v) => !v)} className="mt-6 text-[13px] font-normal underline underline-offset-4 opacity-70">
              {fuentesAbiertas ? 'Ocultar' : 'De dónde salen estos números'}
            </button>
            {fuentesAbiertas && (
              <ul className="mt-3 space-y-1.5 text-[13px] font-normal opacity-80">
                <li>· Precio por tamaño y acabado: Catálogo 321 ({acabadoSel.origen}).</li>
                {AMENIDADES.filter((a) => activos.has(a.id)).map((a) => <li key={a.id}>· {a.nombre}: <a className="underline" href={a.url} target="_blank" rel="noopener noreferrer">{a.fuente}</a>.</li>)}
                <li>· Transporte: {DATOS.flete.fuente}.</li>
                {uso === 'airbnb' && <li>· Costos de operación y tiempos: <a className="underline" href={DATOS.operacion.url} target="_blank" rel="noopener noreferrer">{DATOS.operacion.fuente}</a>.</li>}
                {uso === 'airbnb' && escenario === 'mercado' && base?.fuente && <li>· Ocupación y tarifa: {base.origen}. Fuente: {base.fuente}.</li>}
                {uso === 'airbnb' && escenario === 'meta' && <li>· Meta 321: {DATOS.meta_321.detalle}</li>}
                <li>· {DATOS.supuestos.detalle}</li>
                <li>Es una estimación, no una garantía: la cotización formal confirma cada valor.</li>
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
