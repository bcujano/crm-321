'use client'

// «Arma el tuyo»: el cliente arma su proyecto con varios módulos de la línea de 321 (por ejemplo 2 módulos de 30 con
// 2 suites de 15, 3 módulos de 60 con 2 suites de 30 y una suite de 30) y ve inversión, tiempos y renta, con el dibujo
// que cambia en vivo. Las cuentas viven en lib/calculadora-proyecto.ts; aquí solo se elige y se muestra.
import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import {
  ACABADOS, AMENIDADES, CIUDADES, DATOS, LINEA, MERCADO, OTRA, PRODUCTOS, USOS, calcular, estadoAmenidades, precioAmenidad, usoDe,
  zonaModelo, type AcabadoId, type Ajuste, type Seleccion, type Uso,
} from '@/lib/calculadora-proyecto'
import ElegirCiudad from './ElegirCiudad'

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

/** El dibujo: cambia con el módulo más grande, el acabado, los extras y cuántos módulos lleva el proyecto. */
function Dibujo({ m2, acabado, extras, unidades, uso }: { m2: number; acabado: AcabadoId; extras: Set<string>; unidades: number; uso: Uso }) {
  const pisos = m2 >= 60 || uso === 'hotel' ? 2 : 1
  const w = m2 <= 15 ? 280 : 500
  const h = 150
  const ver = (id: string) => extras.has(id) || (id === 'alexa' && acabado === 'lujo')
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
        {/* Alto: ventanal de aluminio */}
        <g style={pieza(acabado === 'alto', 0)}>
          <rect x={x0 + 24} y={y + 30} width={w * 0.46} height="78" fill="#cfe7f2" stroke={CARBON} strokeWidth="4" />
          <path d={`M${x0 + 24 + w * 0.23} ${y + 30} V${y + 108}`} stroke={CARBON} strokeWidth="3" />
        </g>
        {/* Lujo: ventanal de piso a techo con luz cálida */}
        <g style={pieza(acabado === 'lujo', 0)}>
          <rect x={x0 + 20} y={y + 16} width={w * 0.66} height={h - 22} fill="#ffe7a8" stroke={CARBON} strokeWidth="5" />
          {[1, 2].map((i) => <path key={i} d={`M${x0 + 20 + (w * 0.66 / 3) * i} ${y + 16} V${y + h - 6}`} stroke={CARBON} strokeWidth="3" />)}
          <rect x={x0 + 44} y={y + h - 46} width="70" height="20" rx="5" fill="#fdf8ec" stroke={CARBON} strokeWidth="3" />
          <path d={`M${x0 + 20 + w * 0.5} ${y + 22} V${y + 56} m-14 0 h28 l-6 14 h-16 z`} stroke={CARBON} strokeWidth="3" fill={CALENDULA} />
        </g>
        {/* Termopanel: doble línea en el vidrio */}
        <g style={pieza(ver('termopanel'), 0)}>
          <rect x={x0 + (acabado === 'lujo' ? 27 : 31)} y={y + (acabado === 'lujo' ? 23 : 37)} width={acabado === 'lujo' ? w * 0.66 - 14 : w * 0.46 - 14} height={acabado === 'lujo' ? h - 36 : 64} fill="none" stroke="#fff" strokeWidth="2.5" strokeDasharray="10 5" />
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
        .llama{animation:p321-llama .9s ease-in-out infinite alternate;transform-box:fill-box;transform-origin:50% 100%}
        @keyframes p321-llama{from{transform:scaleY(.85) skewX(-4deg)}to{transform:scaleY(1.1) skewX(4deg)}}
        .p321-pop{animation:p321-pop .55s cubic-bezier(.34,1.56,.64,1) both;transform-box:fill-box;transform-origin:50% 100%}
        @keyframes p321-pop{from{transform:scale(.92);opacity:.4}to{transform:none;opacity:1}}
        @media (prefers-reduced-motion:reduce){.alexa-anillo,.humo,.burbuja,.llama,.p321-pop{animation:none}}
      `}</style>
      <rect width="900" height="560" fill="#fffdf6" />
      <circle cx="110" cy="90" r="42" fill={CALENDULA} />
      <rect y={suelo} width="900" height="100" fill="#ece2cb" />
      <path d={`M0 ${suelo} H900`} stroke={CARBON} strokeWidth="2" />

      {/* Glamping: bosque detrás y fogata al frente */}
      <g style={pieza(uso === 'glamping', 16)}>
        {[[40, 0.9], [100, 0.7], [800, 1.15], [865, 0.85]].map(([x, k], i) => (
          <g key={i} transform={`translate(${x} ${suelo}) scale(${k})`}>
            <rect x="-5" y="-40" width="10" height="40" fill="#6b4a2b" />
            <path d="M0 -150 L-44 -40 H44 Z" fill="#2e6b3f" stroke={CARBON} strokeWidth="3" />
            <path d="M0 -190 L-34 -100 H34 Z" fill="#3a8050" stroke={CARBON} strokeWidth="3" />
          </g>
        ))}
        <g transform={`translate(${x0 - 70} ${suelo})`}>
          <path d="M-26 0 L26 -10 M-26 -10 L26 0" stroke="#6b4a2b" strokeWidth="7" strokeLinecap="round" />
          <path className="llama" d="M0 -12 C-14 -30 -4 -44 0 -58 C6 -44 16 -30 0 -12 Z" fill={CALENDULA} stroke="#e07a1f" strokeWidth="3" />
        </g>
      </g>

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

      {/* Hotel: letrero en el techo */}
      <g style={pieza(uso === 'hotel')}>
        <rect x={x0 + w / 2 - 70} y={yTop - 52} width="140" height="40" rx="6" fill={CARBON} />
        <text x={x0 + w / 2} y={yTop - 24} textAnchor="middle" fill={CALENDULA} fontSize="24" letterSpacing="6" fontFamily="var(--font-inter)">HOTEL</text>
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
const PARECIDO: Record<Uso, string> = { airbnb: 'cabina-chimborazo', glamping: 'glamping-yambo', hotel: 'la-aldea-olon', casa: 'cabina-ayangue', local: 'hamburguseria-riobamba' }
const semanasTexto = (s: number) => (s <= 1 ? '1 semana' : `${s} semanas`)
const rango = (r: [number, number]) => (Math.round(r[0]) === Math.round(r[1]) ? usd(r[0]) : `${usd(r[0])} – ${usd(r[1])}`)
const MAX_POR_PRODUCTO = 10
// Cada uso arranca con una combinación típica de la línea; el cliente la cambia como quiera.
const INICIAL: Record<Uso, Seleccion> = {
  airbnb: { 'm60-2x30': 1, 'm30-2x15': 1 }, glamping: { 'm30-suite': 3 }, hotel: { 'm30-2x15': 4 }, casa: { 's60-1d': 1 }, local: { 'm30-suite': 1 },
}

export default function Calculadora({ whatsapp, onVerParecido, nombreDe }: Props) {
  const [uso, setUsoBase] = useState<Uso>('airbnb')
  const [sel, setSel] = useState<Seleccion>(INICIAL.airbnb)
  const [acabado, setAcabado] = useState<AcabadoId>('lujo')
  const [ciudadId, setCiudadId] = useState('montanita')
  const [extras, setExtras] = useState<string[]>(['terraza'])
  const [administra321, setAdministra321] = useState(true)
  const [ajuste, setAjuste] = useState<Ajuste | null>(null)
  const [fuentesAbiertas, setFuentesAbiertas] = useState(false)

  const usoSel = usoDe(uso)
  const setUso = (u: Uso) => {
    setUsoBase(u); setSel(INICIAL[u])
    if (u === 'hotel') setExtras(['camara'])
    if (u === 'glamping') setExtras(['terraza', 'jacuzzi'])
    if (u === 'airbnb') setExtras(['terraza'])
  }
  const cambiar = (id: string, d: number) => setSel((s) => ({ ...s, [id]: Math.min(MAX_POR_PRODUCTO, Math.max(0, (s[id] || 0) + d)) }))
  const todas = useMemo(() => [...CIUDADES, OTRA], [])
  const ciudad = todas.find((c) => c.id === ciudadId) || OTRA
  const zona = ciudad.zona
  const region = zonaModelo(ciudad)
  const estados = estadoAmenidades(uso, acabado, zona)
  const activos = new Set(estados.filter((s) => s.disponible && (s.incluida || extras.includes(s.a.id))).map((s) => s.a.id))
  useEffect(() => { setAjuste(null) }, [ciudadId, uso])

  const entrada = (admin: boolean, aj = ajuste) => calcular({ sel, uso, acabado, ciudad, extras, administra321: admin, ajuste: aj })
  const r = entrada(administra321)
  const r321 = entrada(true)?.renta || null, rYo = entrada(false)?.renta || null
  const acabadoSel = ACABADOS.find((a) => a.id === acabado)!
  const alternar = (id: string) => setExtras((e) => (e.includes(id) ? e.filter((x) => x !== id) : [...e, id]))
  const anios = (meses: number) => (meses < 24 ? `${meses} meses` : `${(meses / 12).toLocaleString('es-EC', { maximumFractionDigits: 1 })} años`)
  const opciones = useMemo(() => todas.map((c) => ({
    id: c.id, label: c.label, zona: c.zona || 'Otras',
    detalle: c.id === 'otra' ? `Promedio de Ecuador · ocupación ${pct(c.ocupacion)} · ${usd(c.tarifa)} por noche` : `Ocupación ${pct(c.ocupacion)} · ${usd(c.tarifa)} por noche`,
  })), [todas])
  const mayor = r ? Math.max(...PRODUCTOS.filter((p) => (sel[p.id] || 0) > 0).map((p) => p.m2)) : 30
  const suitesTexto = (k: number) => `${k} ${k === 1 ? 'suite' : 'suites'}`

  const mensaje = useMemo(() => {
    if (!r) return ''
    const ex = r.extras.map((x) => x.nombre.toLowerCase())
    return [
      `Hola, armé mi proyecto en su página y quiero la cotización formal:`,
      `• ${usoSel.nombre} · acabado ${acabadoSel.nombre}`,
      ...r.lineas.map((l) => `• ${l.cant} × ${l.nombre}`),
      `• Total: ${r.m2} m², ${suitesTexto(r.suites.length)}`,
      ex.length ? `• Extras: ${ex.join(', ')}` : '',
      `• Ciudad: ${ciudad.label}`,
      `• Inversión estimada: ${rango(r.inversion)} más IVA`,
      r.semanas ? `• Obra: ${semanasTexto(r.semanas)}` : '',
      r.renta ? `• Proyección (${administra321 ? 'lo administra 321' : 'lo administro yo'}${ajuste ? ', con mi supuesto' : ''}): ${usd(r.renta.ganancia)} al mes, ${pct(r.renta.roi)} al año, recupero en ${r.renta.mesRecupera ? anios(r.renta.mesRecupera) : '—'}` : '',
      'Mi terreno está en: ',
    ].filter(Boolean).join('\n')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [r, usoSel, acabadoSel, ciudad, administra321, ajuste])

  const boton = (activo: boolean): React.CSSProperties => (activo ? { background: CARBON, color: '#fff', borderColor: CARBON } : { borderColor: 'rgba(35,33,44,.3)' })
  const total = r ? r.inversionConIva[1] : 0
  const puntos = r?.renta ? Array.from({ length: 61 }, (_, mes) => Math.max(0, mes - (r.renta!.mesInicio - 1)) * r.renta!.ganancia) : []
  const tope = r ? Math.max(total * 1.15, puntos[60] || 0) : 1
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
  const medidaOcup = r?.renta ? r.renta.porTipo.reduce((s, t) => s + t.medido.ocupacion * t.cant, 0) / Math.max(1, r.renta.porTipo.reduce((s, t) => s + t.cant, 0)) : 0

  return (
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
      {/* Elecciones */}
      <div className="min-w-0 lg:col-span-5 space-y-9">
        <div className="lg:hidden sticky top-2 z-10 overflow-hidden rounded-[40px_4px_4px_4px] bg-white shadow-[0_8px_24px_rgba(35,33,44,.12)]">
          <Dibujo m2={mayor} acabado={acabado} extras={activos} unidades={r?.modulos || 1} uso={uso} />
        </div>
        <fieldset className="min-w-0">
          <legend className="text-[13px] font-normal uppercase">1 · Para qué</legend>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {USOS.map((u) => (
              <button key={u.id} type="button" onClick={() => setUso(u.id)} aria-pressed={uso === u.id} className="rounded-[14px] border px-4 py-3 text-left transition-colors" style={boton(uso === u.id)}>
                <span className="block text-[18px] font-normal">{u.nombre}</span><span className="block text-[13px] font-normal opacity-70">{u.detalle}</span>
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="min-w-0">
          <legend className="text-[13px] font-normal uppercase">2 · Arma tu proyecto con nuestros módulos</legend>
          <p className="mt-2 text-[14px] font-normal opacity-75">Suma los que quieras y combínalos. Cada suite tiene su baño, su cocineta y su puerta propia.</p>
          <ul className="mt-3 space-y-2">
            {PRODUCTOS.map((p) => {
              const k = sel[p.id] || 0
              const pr = p.precios[acabado][region].precio
              return (
                <li key={p.id} className="flex items-center gap-3 rounded-[14px] border px-4 py-3 transition-colors" style={k ? { borderColor: CARBON, background: '#fff' } : { borderColor: 'rgba(35,33,44,.2)' }}>
                  <div className="min-w-0 flex-1">
                    <span className="block text-[17px] font-normal">{p.nombre}</span>
                    <span className="block text-[13px] font-normal opacity-70">{p.detalle}</span>
                    <span className="block text-[13px] font-normal opacity-80">{rango([pr[0], pr[1]])} más IVA</span>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <button type="button" onClick={() => cambiar(p.id, -1)} disabled={!k} className="h-10 w-10 rounded-full border text-[20px] disabled:opacity-30" style={{ borderColor: 'rgba(35,33,44,.3)' }} aria-label={`Quitar un ${p.nombre}`}>−</button>
                    <span className="min-w-[2ch] text-center text-[24px] tracking-[-0.03em]" aria-live="polite">{k}</span>
                    <button type="button" onClick={() => cambiar(p.id, 1)} disabled={k >= MAX_POR_PRODUCTO} className="h-10 w-10 rounded-full border text-[20px] disabled:opacity-30" style={{ borderColor: 'rgba(35,33,44,.3)' }} aria-label={`Agregar un ${p.nombre}`}>+</button>
                  </div>
                </li>
              )
            })}
            <li className="rounded-[14px] px-4 py-3" style={{ background: '#f6f1e6' }}>
              <span className="block text-[17px] font-normal">¿Más de 60 m² en una sola casa?</span>
              <span className="block text-[13px] font-normal opacity-80">La armamos con estos mismos módulos unidos (por ejemplo, una suite de 60 más una de 30 da una casa de 90 m²) y ajustamos la distribución a tu gusto. Súmalos aquí para ver el precio y escríbenos para el diseño.</span>
            </li>
          </ul>
        </fieldset>

        <fieldset className="min-w-0">
          <legend className="text-[13px] font-normal uppercase">3 · Acabados</legend>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {ACABADOS.map((a) => {
              const x = calcular({ sel, uso, acabado: a.id, ciudad, extras: [], administra321 })
              return (
                <button key={a.id} type="button" onClick={() => setAcabado(a.id)} aria-pressed={acabado === a.id} className="rounded-[14px] border px-4 py-3 text-left transition-colors" style={boton(acabado === a.id)}>
                  <span className="block text-[18px] font-normal">{a.nombre}</span>
                  {x && <span className="block text-[13px] font-normal opacity-80">{rango(x.base)} más IVA</span>}
                  <ul className="mt-2 space-y-0.5 text-[12px] font-normal opacity-75">{a.incluye.map((t) => <li key={t}>· {t}</li>)}</ul>
                </button>
              )
            })}
          </div>
        </fieldset>

        <fieldset className="min-w-0">
          <legend className="text-[13px] font-normal uppercase">4 · Extras</legend>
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

        <fieldset className="min-w-0">
          <legend className="text-[13px] font-normal uppercase">5 · Dónde lo construimos</legend>
          <div className="mt-3"><ElegirCiudad opciones={opciones} valor={ciudadId} onCambiar={setCiudadId} /></div>
          <p className="mt-2 text-[13px] font-normal opacity-70">
            {region === 'costa' ? 'En la Costa el precio ya incluye el transporte, la pintura que refleja el sol en el techo y la base elevada.'
              : region === 'oriente' ? 'En la Amazonía el precio ya incluye el transporte, la protección contra la humedad y un segundo techo con aleros.'
              : r?.flete ? `Incluye ${usd(r.flete)} de transporte e instalación fuera de Quito y los valles.` : 'Sin costo de transporte.'}
          </p>
        </fieldset>
      </div>

      {/* Dibujo y resultado */}
      <div className="min-w-0 lg:col-span-7 lg:sticky lg:top-6 space-y-5">
        <div className="hidden lg:block overflow-hidden rounded-[72px_4px_4px_4px] bg-white">
          <Dibujo m2={mayor} acabado={acabado} extras={activos} unidades={r?.modulos || 1} uso={uso} />
        </div>

        {!r && <div className="rounded-[20px] bg-white p-6 sm:p-8 text-[17px] font-normal">Suma al menos un módulo para ver la inversión, los tiempos y cuánto te deja.</div>}
        {r && (
          <div className="rounded-[20px] bg-white p-6 sm:p-8">
            <p className="text-[14px] font-normal opacity-80">
              Tu proyecto: {r.modulos} {r.modulos === 1 ? 'módulo' : 'módulos'} · {r.m2} m² · {suitesTexto(r.suites.length)} · {r.contenedores} {r.contenedores === 1 ? 'contenedor' : 'contenedores'}
            </p>
            <div className="mt-4 grid gap-6 sm:grid-cols-2">
              <div>
                <p className="text-[13px] font-normal uppercase">Inversión estimada, más IVA</p>
                <span className="block text-[34px] sm:text-[42px] leading-[1.05] tracking-[-0.04em]">
                  <Cifra valor={r.inversion[0]} />{Math.round(r.inversion[0]) !== Math.round(r.inversion[1]) && <> – <Cifra valor={r.inversion[1]} /></>}
                </span>
                <p className="mt-1 text-[13px] font-normal opacity-70">{usd(r.inversion[0] / r.m2)} a {usd(r.inversion[1] / r.m2)} por m² · con IVA {rango(r.inversionConIva)}</p>
                <ul className="mt-4 space-y-1 text-[14px] font-normal">
                  {r.lineas.map((l) => <li key={l.id} className="flex justify-between gap-3"><span className="opacity-75">{l.cant} × {l.nombre} · {acabadoSel.nombre}</span><span className="whitespace-nowrap">{rango(l.precio)}</span></li>)}
                  {r.ahorroAcometida[1] > 0 && <li className="flex justify-between gap-3"><span className="opacity-75">Una sola acometida eléctrica para todo el terreno</span><span className="whitespace-nowrap" style={{ color: PINO }}>−{rango(r.ahorroAcometida)}</span></li>}
                  {r.extras.map((x) => <li key={x.id} className="flex justify-between gap-3"><span className="opacity-75">{x.nombre}</span><span>{usd(x.total)}</span></li>)}
                  {r.porCotizar.map((x) => <li key={x} className="flex justify-between gap-3"><span className="opacity-75">{x}</span><span className="opacity-75">Se cotiza</span></li>)}
                  <li className="flex justify-between gap-3"><span className="opacity-75">Transporte e instalación</span><span>{r.flete ? usd(r.flete) : region === 'sierra' ? 'Sin costo' : 'Incluido'}</span></li>
                  <li className="flex justify-between gap-3 border-t pt-1" style={{ borderColor: 'rgba(35,33,44,.12)' }}><span className="opacity-75">IVA ({Math.round(LINEA.iva * 100)} %)</span><span className="whitespace-nowrap">{rango(r.iva)}</span></li>
                </ul>
              </div>
              <div>
                <p className="text-[13px] font-normal uppercase">Tiempos</p>
                <ol className="mt-3 space-y-3">
                  {[
                    ['Semana 1', 'Firmas y empezamos'],
                    ...(r.semanas ? [[`Semana ${r.semanas}`, r.modulos > 1 ? `Tus ${r.modulos} módulos están construidos e instalados` : 'Tu proyecto está construido e instalado']] : []),
                    ...(r.renta && r.semanaRenta ? [[`Mes ${r.renta.mesInicio}`, 'Primera renta en tu cuenta']] : []),
                  ].map(([m, t], k) => (
                    <li key={k} className="flex items-baseline gap-3"><span className="min-w-[84px] rounded-full px-2.5 py-1 text-center text-[12px] font-normal" style={{ background: k === 2 ? CALENDULA : '#f2ecdf' }}>{m}</span><span className="text-[15px] font-normal">{t}</span></li>
                  ))}
                </ol>
                {r.modulos > DATOS.tiempos.unidades_a_la_vez && <p className="mt-3 text-[13px] font-normal opacity-70">El taller arma {DATOS.tiempos.unidades_a_la_vez} módulos a la vez: tu proyecto sale en {Math.ceil(r.modulos / DATOS.tiempos.unidades_a_la_vez)} tandas.</p>}
              </div>
            </div>

            {usoSel.renta && (
              <div className="mt-8 border-t pt-7" style={{ borderColor: 'rgba(35,33,44,.12)' }}>
                {!r.renta && <p className="text-[15px] font-normal">No hay ocupación medida para {ciudad.label}. Elige otra ciudad.</p>}
                {r.renta && r321 && rYo && (
                  <>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {([[true, 'Lo administra 321', `Nos quedamos con el ${DATOS.gestion_321.pct} % de la ganancia`, r321], [false, 'Lo administro yo', 'Te encargas de todo', rYo]] as const).map(([v, t, d, x]) => (
                        <button key={String(v)} type="button" onClick={() => setAdministra321(v)} aria-pressed={administra321 === v} className="rounded-[16px] border px-4 py-3 text-left transition-colors" style={boton(administra321 === v)}>
                          <span className="flex items-baseline justify-between gap-2"><span className="text-[16px] font-normal">{t}</span><span className="text-[16px] font-normal">{usd(x.ganancia)}<span className="text-[12px] opacity-70"> /mes</span></span></span>
                          <span className="block text-[12px] font-normal opacity-75">{d} · {pct(x.roi)} al año</span>
                        </button>
                      ))}
                    </div>
                    {ventaja !== null && ventaja > 0 && (
                      <p className="mt-3 text-[14px] font-normal" style={{ color: PINO }}>
                        Con 321 ganas {usd(ventaja)} más al mes aunque pagues el {DATOS.gestion_321.pct} %: una gestión profesional cobra {DATOS.gestion_321.tarifa_pct} % más por noche que un dueño que administra solo (mediana medida por AirROI).
                      </p>
                    )}
                    {mejores.length > 0 && (
                      <div className="mt-4 rounded-[14px] px-4 py-3 text-[14px] font-normal" style={{ background: '#f6f1e6' }}>
                        En {ciudad.label} el alquiler por noches de este proyecto rinde {pct(r.renta.roi)} al año. Con lo mismo, rinde más en:{' '}
                        {mejores.map((x, k) => (
                          <span key={x.c.id}>{k > 0 ? ', ' : ''}<button type="button" className="underline underline-offset-2" style={{ color: PINO }} onClick={() => setCiudadId(x.c.id)}>{x.c.label} ({pct(x.roi)})</button></span>
                        ))}.
                      </div>
                    )}

                    <div className="mt-6 grid grid-cols-2 gap-5 sm:grid-cols-4">
                      <div><p className="text-[12px] font-normal uppercase opacity-70">Ganas al mes</p><Cifra valor={r.renta.ganancia} className="block text-[30px] tracking-[-0.03em]" style={{ color: r.renta.ganancia > 0 ? PINO : '#b42318' }} /></div>
                      <div><p className="text-[12px] font-normal uppercase opacity-70">Rentabilidad al año</p><Cifra valor={r.renta.roi} formato={pct} className="block text-[30px] tracking-[-0.03em]" style={{ color: PINO }} /></div>
                      <div><p className="text-[12px] font-normal uppercase opacity-70">Recuperas en</p><span className="block text-[30px] tracking-[-0.03em]">{r.renta.mesRecupera ? anios(r.renta.mesRecupera) : '—'}</span></div>
                      <div><p className="text-[12px] font-normal uppercase opacity-70">Recibes en 5 años</p><Cifra valor={r.renta.cincoAnios} className="block text-[30px] tracking-[-0.03em]" /></div>
                    </div>
                    <p className="mt-2 text-[12px] font-normal opacity-60">La rentabilidad se calcula sobre el precio más alto con IVA ({usd(total)}), para no prometer de más.</p>

                    <svg viewBox="0 0 600 160" className="mt-6 block w-full" role="img" aria-label="Lo que acumulas mes a mes frente a tu inversión">
                      <path d={`M0 ${150 - (total / tope) * 140} H600`} stroke={CARBON} strokeDasharray="6 6" strokeWidth="1.5" />
                      <text x="4" y={144 - (total / tope) * 140} fontSize="13" fill={CARBON} fontFamily="var(--font-inter)">Tu inversión</text>
                      <path d={`M0 150 ${puntos.map((v, i) => `L${i * 10} ${150 - (v / tope) * 140}`).join(' ')}`} stroke={PINO} strokeWidth="3.5" fill="none" style={{ transition: 'd .6s' }} />
                      {r.renta.mesRecupera && r.renta.mesRecupera <= 60 && <circle cx={r.renta.mesRecupera * 10} cy={150 - (total / tope) * 140} r="7" fill={CALENDULA} stroke={CARBON} strokeWidth="2" />}
                      <text x="596" y="156" textAnchor="end" fontSize="12" fill={CARBON} fontFamily="var(--font-inter)" opacity=".6">5 años</text>
                    </svg>

                    {/* El mercado de la ciudad por tipo de suite, con el supuesto propio */}
                    <p className="mt-6 text-[12px] font-normal uppercase opacity-70">El mercado en {ciudad.label}</p>
                    <ul className="mt-2 space-y-1 text-[14px] font-normal">
                      {r.renta.porTipo.map((t) => (
                        <li key={t.etiqueta} className="flex justify-between gap-3">
                          <span className="opacity-75">{t.cant} × {t.etiqueta}</span>
                          <span className="whitespace-nowrap">{pct(t.mercado.ocupacion)} · {usd(t.mercado.tarifa)}/noche{administra321 ? <span className="opacity-60"> con 321</span> : null}</span>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-4 grid gap-5 sm:grid-cols-2">
                      <label className="block">
                        <span className="flex justify-between text-[14px] font-normal"><span>Ocupación</span><span>{pct(ajuste?.ocupacion ?? medidaOcup)}</span></span>
                        <input type="range" min={5} max={90} step={1} value={Math.round(ajuste?.ocupacion ?? medidaOcup)} onChange={(e) => setAjuste({ ocupacion: Number(e.target.value), tarifaPct: ajuste?.tarifaPct ?? 0 })} className="mt-2 w-full accent-[#006434]" />
                      </label>
                      <label className="block">
                        <span className="flex justify-between text-[14px] font-normal"><span>Tarifa frente a la medida</span><span>{(ajuste?.tarifaPct ?? 0) > 0 ? '+' : ''}{ajuste?.tarifaPct ?? 0} %</span></span>
                        <input type="range" min={-40} max={80} step={5} value={ajuste?.tarifaPct ?? 0} onChange={(e) => setAjuste({ ocupacion: ajuste?.ocupacion ?? null, tarifaPct: Number(e.target.value) })} className="mt-2 w-full accent-[#006434]" />
                      </label>
                    </div>
                    <p className="mt-2 text-[13px] font-normal opacity-70">
                      {ajuste ? <>Estás usando tu propio supuesto. <button type="button" className="underline" onClick={() => setAjuste(null)}>Volver al dato medido</button></>
                        : <>{r.renta.porTipo.map((t) => t.medido.origen).filter((v, i, a) => a.indexOf(v) === i).join(' · ')} · <a className="underline" href={ciudad.url} target="_blank" rel="noopener noreferrer">{MERCADO.fuente}, {MERCADO.periodo}</a></>}
                    </p>

                    <details className="mt-5 text-[14px] font-normal">
                      <summary className="cursor-pointer opacity-80">Cómo se calcula tu ganancia</summary>
                      <ul className="mt-3 space-y-1">
                        {r.renta.porTipo.map((t) => <li key={t.etiqueta} className="flex justify-between gap-3"><span className="opacity-75">{t.cant} × {t.etiqueta}: {Math.round(t.noches)} noches × {usd(t.mercado.tarifa)}</span><span>{usd(t.bruto)}</span></li>)}
                        <li className="flex justify-between gap-3"><span className="opacity-75">Comisión de Airbnb ({DATOS.operacion.comision_plataforma_pct.toLocaleString('es-EC')} %)</span><span>−{usd(r.renta.comision)}</span></li>
                        <li className="flex justify-between gap-3"><span className="opacity-75">Limpieza ({usd(DATOS.operacion.limpieza_por_noche)} por noche)</span><span>−{usd(r.renta.limpieza)}</span></li>
                        <li className="flex justify-between gap-3"><span className="opacity-75">Luz, agua y gas ({usd(DATOS.operacion.servicios_mes_unidad)} por suite)</span><span>−{usd(r.renta.servicios)}</span></li>
                        <li className="flex justify-between gap-3"><span className="opacity-75">Mantenimiento ({usd(DATOS.operacion.mantenimiento_mes_unidad)} por suite)</span><span>−{usd(r.renta.mantenimiento)}</span></li>
                        {r.renta.internet > 0 && <li className="flex justify-between gap-3"><span className="opacity-75">Internet</span><span>−{usd(r.renta.internet)}</span></li>}
                        {r.renta.gestion > 0 && <li className="flex justify-between gap-3"><span className="opacity-75">Administración de 321 ({DATOS.gestion_321.pct} %)</span><span>−{usd(r.renta.gestion)}</span></li>}
                        <li className="flex justify-between gap-3 border-t pt-1" style={{ borderColor: 'rgba(35,33,44,.12)' }}><span>Ganas al mes</span><span>{usd(r.renta.ganancia)}</span></li>
                      </ul>
                    </details>
                  </>
                )}
              </div>
            )}
            {uso === 'casa' && <p className="mt-7 border-t pt-6 text-[16px] font-normal" style={{ borderColor: 'rgba(35,33,44,.12)' }}>¿Y si una parte la rentas? Cambia a «Suites para Airbnb» y mira cuánto podría dejarte.</p>}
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
                <li>· Precio de cada módulo: {LINEA.fuente}, con la protección y el transporte de cada región. El rango va del contenedor usado en mejor precio con 20 % de utilidad al de mejor estado con 30 %. <a className="underline" href="/proyectos/costos">Ver el informe de costos completo</a>.</li>
                <li>· Varios módulos en el mismo terreno comparten una sola acometida eléctrica: se descuenta la de los demás.</li>
                {AMENIDADES.filter((a) => activos.has(a.id)).map((a) => <li key={a.id}>· {a.nombre}: <a className="underline" href={a.url} target="_blank" rel="noopener noreferrer">{a.fuente}</a>.</li>)}
                {region === 'sierra' && <li>· Transporte en la Sierra: {DATOS.flete.fuente}.</li>}
                <li>· Tiempos de obra: {DATOS.tiempos.fuente}.</li>
                {usoSel.renta && <li>· Ocupación y tarifa de cada suite según su número de dormitorios: <a className="underline" href={ciudad.url || MERCADO.pais.url} target="_blank" rel="noopener noreferrer">{MERCADO.fuente}</a>, {MERCADO.periodo}. {MERCADO.detalle}</li>}
                {usoSel.renta && <li>· Gestión de 321: <a className="underline" href={DATOS.gestion_321.url} target="_blank" rel="noopener noreferrer">{DATOS.gestion_321.fuente}</a>. {DATOS.gestion_321.detalle}</li>}
                {usoSel.renta && <li>· Comisión: <a className="underline" href={DATOS.operacion.comision_url} target="_blank" rel="noopener noreferrer">{DATOS.operacion.comision_fuente}</a>. Limpieza, servicios y mantenimiento: {DATOS.operacion.fuente}.</li>}
                {uso === 'hotel' && <li>· Hotel: cada habitación se cuenta con los anuncios de 1 dormitorio de la ciudad. El Ministerio de Turismo solo publica la ocupación hotelera de los feriados, que no sirve como promedio del año.</li>}
                {uso === 'glamping' && <li>· Glamping: no hay una medición pública de ocupación de glamping en Ecuador; se usan los datos de la ciudad para ese tipo de suite. Un glamping bien hecho suele cobrar más: si tienes una referencia, sube la tarifa.</li>}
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
