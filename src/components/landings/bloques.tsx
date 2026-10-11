'use client'

// Secciones de datos de cada ángulo (unidades, plan de pagos, avance, planos, amenidades, ubicación, inversión, equipo, documentos).
// Cada diseño llama a <SeccionesAngulo> y le pasa SU propio contenedor de sección y SU tema: la estructura de la página y la caja de cada sección son del diseño;
// lo de adentro se adapta con los tokens del tema (colores, radio, tipografía). Así el mismo proyecto sirve en cualquiera de los 10 diseños.
import { ANGULOS, AVISO_LEGAL_BASE, type BloqueDatos } from '@/lib/landings/tipos'
import { useEffect, useRef, useState } from 'react'
import { Foto, type KitLanding } from './kit'

export interface TemaBloque {
  tinta: string; fondo: string; suave: string; linea: string; acento: string; gris: string
  radius: number
  /** Tipografía de títulos y de números grandes (CSS font-family). */
  fuenteTitulo?: string; fuenteTexto?: string
  mayus?: boolean
}
export type SeccionDiseno = React.ComponentType<{ etiqueta: string; children: React.ReactNode }>

const dinero = (n: number) => new Intl.NumberFormat('es-EC', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n)
const ESTADO_UNIDAD = { disponible: 'Disponible', reservada: 'Reservada', vendida: 'Vendida' }
const ESTADO_HITO = { hecho: 'Hecho', en_curso: 'En curso', proximo: 'Próximo' }

function TablaUnidades({ k, t }: { k: KitLanding; t: TemaBloque }) {
  const u = k.d.landing.unidades || []
  const hayPrecio = u.some((x) => x.precio), hayArea = u.some((x) => x.area), hayDorm = u.some((x) => x.dormitorios), hayBanos = u.some((x) => x.banos)
  const chip = (e: keyof typeof ESTADO_UNIDAD) => <span className="inline-block px-2 py-0.5 text-[11px] font-semibold" style={{ borderRadius: Math.min(t.radius, 999), background: e === 'disponible' ? t.acento : t.suave, color: e === 'disponible' ? '#fff' : t.gris, border: e === 'disponible' ? 'none' : `1px solid ${t.linea}` }}>{ESTADO_UNIDAD[e]}</span>
  return (
    <div style={{ color: t.tinta, fontFamily: t.fuenteTexto }}>
      <div className="hidden overflow-hidden sm:block" style={{ border: `1px solid ${t.linea}`, borderRadius: t.radius }}>
        <table className="w-full text-sm">
          <thead><tr style={{ background: t.suave, color: t.gris }} className="text-left text-[11px] uppercase tracking-[.14em]"><th className="px-4 py-3">Unidad</th>{hayArea && <th className="px-4 py-3">Área</th>}{hayDorm && <th className="px-4 py-3">Dorm.</th>}{hayBanos && <th className="px-4 py-3">Baños</th>}{hayPrecio && <th className="px-4 py-3 text-right">Precio</th>}<th className="px-4 py-3 text-right">Estado</th></tr></thead>
          <tbody>{u.map((x, i) => (
            <tr key={i} style={{ borderTop: `1px solid ${t.linea}`, opacity: x.estado === 'vendida' ? 0.55 : 1 }}>
              <td className="px-4 py-3.5 font-semibold">{x.nombre}{x.nota ? <span className="block text-xs font-normal" style={{ color: t.gris }}>{x.nota}</span> : null}</td>
              {hayArea && <td className="px-4 py-3.5">{x.area || '—'}</td>}{hayDorm && <td className="px-4 py-3.5">{x.dormitorios || '—'}</td>}{hayBanos && <td className="px-4 py-3.5">{x.banos || '—'}</td>}
              {hayPrecio && <td className="px-4 py-3.5 text-right text-base font-semibold" style={{ fontFamily: t.fuenteTitulo }}>{x.precio ? dinero(x.precio) : '—'}</td>}
              <td className="px-4 py-3.5 text-right">{chip(x.estado)}</td>
            </tr>))}</tbody>
        </table>
      </div>
      <div className="grid gap-3 sm:hidden">{u.map((x, i) => (
        <div key={i} className="p-4" style={{ border: `1px solid ${t.linea}`, borderRadius: t.radius, background: t.suave, opacity: x.estado === 'vendida' ? 0.6 : 1 }}>
          <div className="flex items-center justify-between gap-3"><p className="font-semibold">{x.nombre}</p>{chip(x.estado)}</div>
          <p className="mt-1 text-sm" style={{ color: t.gris }}>{[x.area, x.dormitorios && `${x.dormitorios} dorm.`, x.banos && `${x.banos} baños`].filter(Boolean).join(' · ')}</p>
          {x.precio ? <p className="mt-2 text-xl font-semibold" style={{ fontFamily: t.fuenteTitulo }}>{dinero(x.precio)}</p> : null}
        </div>))}</div>
      <button onClick={k.abrir} className="mt-5 inline-flex min-h-[48px] items-center justify-center px-6 text-sm font-semibold text-white" style={{ background: t.acento, borderRadius: Math.min(t.radius, 14) }}>{k.cta}</button>
    </div>
  )
}

function PlanPagos({ k, t }: { k: KitLanding; t: TemaBloque }) {
  const p = k.d.landing.plan_pagos || []
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" style={{ color: t.tinta, fontFamily: t.fuenteTexto }}>
      {p.map((x, i) => <div key={i} className="p-5" style={{ border: `1px solid ${t.linea}`, borderRadius: t.radius, background: t.suave }}><p className="text-[11px] font-semibold uppercase tracking-[.16em]" style={{ color: t.gris }}>{String(i + 1).padStart(2, '0')} · {x.etiqueta}</p><p className="mt-2 text-2xl font-semibold leading-tight" style={{ fontFamily: t.fuenteTitulo, color: t.acento }}>{x.valor}</p></div>)}
    </div>
  )
}

function Avance({ k, t }: { k: KitLanding; t: TemaBloque }) {
  const a = k.d.landing.avance || []
  return (
    <ol className="grid gap-0" style={{ color: t.tinta, fontFamily: t.fuenteTexto }}>
      {a.map((h, i) => (
        <li key={i} className="grid grid-cols-[28px_1fr] gap-4 pb-6 last:pb-0">
          <div className="flex flex-col items-center"><span className="mt-1 h-3.5 w-3.5 shrink-0 rounded-full" style={{ background: h.estado === 'proximo' ? t.fondo : t.acento, border: `2px solid ${t.acento}`, boxShadow: h.estado === 'en_curso' ? `0 0 0 4px ${t.suave}` : 'none' }} />{i < a.length - 1 && <span className="mt-1 w-px flex-1" style={{ background: t.linea }} />}</div>
          <div><p className="text-base font-semibold" style={{ fontFamily: t.fuenteTitulo }}>{h.etapa}</p><p className="mt-0.5 text-xs font-semibold uppercase tracking-[.14em]" style={{ color: h.estado === 'hecho' ? t.acento : t.gris }}>{ESTADO_HITO[h.estado]}{h.fecha ? ` · ${h.fecha}` : ''}</p>{h.detalle && <p className="mt-1 text-sm leading-relaxed" style={{ color: t.gris }}>{h.detalle}</p>}</div>
        </li>))}
    </ol>
  )
}

function Lista({ items, t, columnas = 2 }: { items: string[]; t: TemaBloque; columnas?: number }) {
  return <ul className={`grid gap-x-8 gap-y-2.5 ${columnas === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'}`} style={{ color: t.tinta, fontFamily: t.fuenteTexto }}>{items.map((x, i) => <li key={i} className="flex gap-3 text-[15px] leading-snug"><span style={{ color: t.acento }}>●</span>{x}</li>)}</ul>
}

function Ubicacion({ k, t }: { k: KitLanding; t: TemaBloque }) {
  const u = k.d.landing.ubicacion || {}
  const embed = u.mapa_url && /^https:\/\/www\.google\.com\/maps\/embed/.test(u.mapa_url)
  return (
    <div className="grid gap-6 lg:grid-cols-2" style={{ color: t.tinta, fontFamily: t.fuenteTexto }}>
      <div>
        {(u.texto || k.d.ficha.ubicacion) && <p className="text-lg leading-relaxed">{u.texto || k.d.ficha.ubicacion}</p>}
        {(u.puntos || []).length > 0 && <ul className="mt-4 grid gap-0">{(u.puntos || []).map((p, i) => <li key={i} className="flex justify-between gap-4 py-2.5 text-sm" style={{ borderTop: `1px solid ${t.linea}` }}><span>{p.lugar}</span><b>{p.distancia}</b></li>)}</ul>}
        {u.mapa_url && !embed && <a href={u.mapa_url} target="_blank" rel="noopener" className="mt-4 inline-flex min-h-[44px] items-center text-sm font-semibold underline" style={{ color: t.acento }}>Ver en el mapa</a>}
      </div>
      {embed && <iframe src={u.mapa_url} title="Mapa" loading="lazy" className="h-72 w-full border-0" style={{ borderRadius: t.radius }} />}
    </div>
  )
}

function Planos({ k, t }: { k: KitLanding; t: TemaBloque }) {
  const f = k.d.fotos.planos
  return <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">{f.map((u, i) => <figure key={u + i} className="overflow-hidden" style={{ borderRadius: t.radius, border: `1px solid ${t.linea}`, background: t.suave }}><Foto src={u} className="h-auto w-full object-contain" /></figure>)}</div>
}

function Inversion({ k, t }: { k: KitLanding; t: TemaBloque }) {
  const i = k.d.landing.inversion || {}
  const fondos = (i.uso_fondos || []).filter((x) => x.pct > 0), max = Math.max(...fondos.map((x) => x.pct), 1), suma = fondos.reduce((a, x) => a + x.pct, 0)
  const datos = [['Ticket mínimo', i.ticket_minimo], ['Plazo', i.plazo]].filter(([, v]) => v) as [string, string][]
  return (
    <div className="grid gap-8" style={{ color: t.tinta, fontFamily: t.fuenteTexto }}>
      {(datos.length > 0 || i.estructura) && (
        <div className="grid gap-4 lg:grid-cols-[1fr_1.4fr]">
          {datos.length > 0 && <dl className="grid gap-3">{datos.map(([a, b]) => <div key={a} className="p-5" style={{ border: `1px solid ${t.linea}`, borderRadius: t.radius, background: t.suave }}><dt className="text-[11px] font-semibold uppercase tracking-[.16em]" style={{ color: t.gris }}>{a}</dt><dd className="mt-1 text-2xl font-semibold" style={{ fontFamily: t.fuenteTitulo }}>{b}</dd></div>)}</dl>}
          {i.estructura && <div className="p-5" style={{ border: `1px solid ${t.linea}`, borderRadius: t.radius }}><p className="text-[11px] font-semibold uppercase tracking-[.16em]" style={{ color: t.gris }}>Cómo está estructurada</p><p className="mt-2 whitespace-pre-line text-[15px] leading-relaxed">{i.estructura}</p></div>}
        </div>
      )}
      {fondos.length > 0 && (
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[.16em]" style={{ color: t.gris }}>Uso de los fondos</p>
          <div className="mt-3 grid gap-2.5">{fondos.map((x, j) => <div key={j} className="grid grid-cols-[minmax(110px,1fr)_3fr_44px] items-center gap-3 text-sm"><span>{x.concepto}</span><span className="h-3 overflow-hidden" style={{ background: t.suave, borderRadius: 99 }}><span className="block h-full" style={{ width: `${(x.pct / max) * 100}%`, background: t.acento, borderRadius: 99 }} /></span><b className="text-right">{x.pct} %</b></div>)}</div>
          {Math.round(suma) !== 100 && <p className="mt-2 text-xs" style={{ color: t.gris }}>Los porcentajes suman {Math.round(suma)} %.</p>}
        </div>
      )}
      {(i.riesgos || []).length > 0 && (
        <div className="p-5" style={{ border: `2px solid ${t.tinta}`, borderRadius: t.radius }}>
          <p className="text-sm font-bold uppercase tracking-[.14em]">Riesgos que debes conocer</p>
          <ul className="mt-3 grid gap-2">{(i.riesgos || []).map((r, j) => <li key={j} className="flex gap-3 text-[15px] leading-snug"><span className="font-bold">!</span>{r}</li>)}</ul>
        </div>
      )}
      <p className="text-xs leading-relaxed" style={{ color: t.gris }}>{i.aviso_legal || AVISO_LEGAL_BASE}</p>
    </div>
  )
}

function Equipo({ k, t }: { k: KitLanding; t: TemaBloque }) {
  const e = k.d.landing.equipo || []
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3" style={{ color: t.tinta, fontFamily: t.fuenteTexto }}>
      {e.map((p, i) => <div key={i} className="flex gap-4">{p.foto ? <Foto src={p.foto} className="h-20 w-20 shrink-0 object-cover" style={{ borderRadius: Math.min(t.radius, 999) }} /> : null}<div><p className="text-base font-semibold" style={{ fontFamily: t.fuenteTitulo }}>{p.nombre}</p>{p.cargo && <p className="text-xs font-semibold uppercase tracking-[.12em]" style={{ color: t.acento }}>{p.cargo}</p>}{p.bio && <p className="mt-1.5 text-sm leading-relaxed" style={{ color: t.gris }}>{p.bio}</p>}</div></div>)}
    </div>
  )
}

function Documentos({ k, t }: { k: KitLanding; t: TemaBloque }) {
  return <ul className="grid gap-2 sm:grid-cols-2" style={{ fontFamily: t.fuenteTexto }}>{(k.d.landing.documentos || []).map((d, i) => <li key={i}><a href={d.url} target="_blank" rel="noopener" className="flex min-h-[48px] items-center justify-between gap-3 px-4 py-3 text-sm font-semibold" style={{ border: `1px solid ${t.linea}`, borderRadius: t.radius, color: t.tinta }}><span>{d.nombre}</span><span style={{ color: t.acento }}>↗</span></a></li>)}</ul>
}

/** Recorrido por scroll: las fotos del proyecto se suceden mientras se baja la página (solo imágenes; sin video). Con «reducir movimiento» se muestran en fila. */
function Recorrido({ k, t }: { k: KitLanding; t: TemaBloque }) {
  const pasos = k.d.landing.recorrido || []
  const caja = useRef<HTMLDivElement>(null)
  const [activo, setActivo] = useState(0)
  const [quieto, setQuieto] = useState(false)
  // La escena se «clava» con position: fixed mientras el recorrido está en pantalla (position: sticky no funciona aquí: el <body> del sistema tiene overflow).
  const [escena, setEscena] = useState<{ modo: 'antes' | 'durante' | 'despues'; left: number; width: number }>({ modo: 'antes', left: 0, width: 0 })
  useEffect(() => { setQuieto(window.matchMedia('(prefers-reduced-motion: reduce)').matches) }, [])
  useEffect(() => {
    if (quieto) return
    const alScroll = () => {
      const el = caja.current; if (!el) return
      const r = el.getBoundingClientRect(), vh = window.innerHeight, total = r.height - vh
      if (total <= 0) return
      const modo = r.top > 0 ? 'antes' : r.bottom < vh ? 'despues' : 'durante'
      setEscena((x) => (x.modo === modo && Math.abs(x.left - r.left) < 1 && Math.abs(x.width - r.width) < 1 ? x : { modo, left: r.left, width: r.width }))
      setActivo(Math.floor(Math.min(0.9999, Math.max(0, -r.top / total)) * pasos.length))
    }
    alScroll(); window.addEventListener('scroll', alScroll, { passive: true }); window.addEventListener('resize', alScroll)
    return () => { window.removeEventListener('scroll', alScroll); window.removeEventListener('resize', alScroll) }
  }, [quieto, pasos.length])
  if (quieto) return <div className="grid gap-5 sm:grid-cols-2">{pasos.map((p, i) => <figure key={i}><Foto src={p.foto} className="aspect-[4/3] w-full object-cover" style={{ borderRadius: t.radius }} />{(p.titulo || p.texto) && <figcaption className="mt-2" style={{ color: t.tinta, fontFamily: t.fuenteTexto }}><b style={{ fontFamily: t.fuenteTitulo }}>{p.titulo}</b>{p.texto ? <span className="block text-sm" style={{ color: t.gris }}>{p.texto}</span> : null}</figcaption>}</figure>)}</div>
  return (
    <div ref={caja} className="relative" style={{ height: `${pasos.length * 80}vh` }}>
      <div className="flex h-screen flex-col justify-center gap-4 py-6" style={escena.modo === 'durante' ? { position: 'fixed', top: 0, left: escena.left, width: escena.width, zIndex: 5 } : escena.modo === 'despues' ? { position: 'absolute', bottom: 0, left: 0, right: 0 } : { position: 'absolute', top: 0, left: 0, right: 0 }}>
        <div className="relative w-full flex-1 overflow-hidden" style={{ borderRadius: t.radius, background: t.suave, maxHeight: '72vh' }}>
          {pasos.map((p, i) => <Foto key={i} src={p.foto} className="absolute inset-0 h-full w-full object-cover" style={{ opacity: i === activo ? 1 : 0, transform: i === activo ? 'scale(1)' : 'scale(1.06)', transition: 'opacity .9s ease, transform 1.6s ease' }} />)}
        </div>
        <div className="flex items-end justify-between gap-4" style={{ color: t.tinta, fontFamily: t.fuenteTexto }}>
          <div className="min-w-0"><p className="text-[11px] font-semibold uppercase tracking-[.16em]" style={{ color: t.acento }}>{String(activo + 1).padStart(2, '0')} / {String(pasos.length).padStart(2, '0')}</p>
            <p className="mt-1 text-xl font-semibold leading-snug" style={{ fontFamily: t.fuenteTitulo }}>{pasos[activo]?.titulo}</p>{pasos[activo]?.texto && <p className="mt-1 max-w-xl text-sm leading-relaxed" style={{ color: t.gris }}>{pasos[activo].texto}</p>}</div>
          <div className="flex shrink-0 gap-1.5" aria-hidden>{pasos.map((_, i) => <span key={i} className="h-1.5 rounded-full transition-all" style={{ width: i === activo ? 28 : 8, background: i === activo ? t.acento : t.linea }} />)}</div>
        </div>
      </div>
    </div>
  )
}


/** Scroll journey: el recorrido a pantalla completa, como un viaje por el proyecto. Solo imágenes (sin video).
 *  La escena se clava con position: fixed mientras dura el viaje; cada foto avanza con un zoom lento y una barra de progreso lateral. Sale del ancho del diseño para ocupar toda la pantalla. */
function Viaje({ k, t }: { k: KitLanding; t: TemaBloque }) {
  const pasos = k.d.landing.recorrido || []
  const caja = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState({ activo: 0, local: 0, modo: 'antes' as 'antes' | 'durante' | 'despues' })
  const [quieto, setQuieto] = useState(false)
  useEffect(() => { setQuieto(window.matchMedia('(prefers-reduced-motion: reduce)').matches) }, [])
  useEffect(() => {
    if (quieto) return
    let raf = 0
    const calc = () => {
      raf = 0
      const el = caja.current; if (!el) return
      const r = el.getBoundingClientRect(), vh = window.innerHeight, total = r.height - vh
      if (total <= 0) return
      const modo = r.top > 0 ? 'antes' : r.bottom < vh ? 'despues' : 'durante'
      const prog = Math.min(0.9999, Math.max(0, -r.top / total)) * pasos.length
      const activo = Math.floor(prog), local = Math.round((prog - activo) * 50) / 50
      setPos((x) => (x.activo === activo && x.local === local && x.modo === modo ? x : { activo, local, modo }))
    }
    const alScroll = () => { if (!raf) raf = requestAnimationFrame(calc) }
    calc(); window.addEventListener('scroll', alScroll, { passive: true }); window.addEventListener('resize', alScroll)
    return () => { window.removeEventListener('scroll', alScroll); window.removeEventListener('resize', alScroll); if (raf) cancelAnimationFrame(raf) }
  }, [quieto, pasos.length])
  const salir: React.CSSProperties = { width: '100vw', marginLeft: 'calc(50% - 50vw)' }
  if (quieto) return (
    <section className="grid gap-px" style={{ ...salir, background: t.linea }}>
      {pasos.map((p, i) => <figure key={i} className="relative m-0 h-[70vh]"><Foto src={p.foto} className="absolute inset-0 h-full w-full object-cover" /><figcaption className="absolute inset-x-0 bottom-0 p-6 text-white" style={{ background: 'linear-gradient(transparent, rgba(0,0,0,.65))', fontFamily: t.fuenteTexto }}><b className="block text-xl" style={{ fontFamily: t.fuenteTitulo }}>{p.titulo}</b>{p.texto}</figcaption></figure>)}
    </section>
  )
  const { activo, local, modo } = pos
  const estilo: React.CSSProperties = modo === 'durante' ? { position: 'fixed', top: 0, left: 0, width: '100vw', zIndex: 5 } : modo === 'despues' ? { position: 'absolute', bottom: 0, left: 0, width: '100%' } : { position: 'absolute', top: 0, left: 0, width: '100%' }
  const p = pasos[activo]
  return (
    <section ref={caja} className="relative" style={{ ...salir, height: `${pasos.length * 100}vh`, background: '#0b0b0c' }} aria-label="Recorrido por el proyecto">
      <div className="h-screen overflow-hidden" style={estilo}>
        {pasos.map((x, i) => (
          <Foto key={i} src={x.foto} alta={i < 2} className="absolute inset-0 h-full w-full object-cover"
            style={{ opacity: i === activo ? 1 : 0, transform: `scale(${i === activo ? 1 + local * 0.1 : i < activo ? 1.1 : 1})`, transition: 'opacity .8s ease', willChange: 'opacity, transform' }} />
        ))}
        <div className="absolute inset-0" style={{ background: 'linear-gradient(180deg, rgba(0,0,0,.35) 0%, rgba(0,0,0,0) 28%, rgba(0,0,0,.72) 100%)' }} />
        <div className="absolute inset-x-0 bottom-0 px-6 pb-14 sm:px-12 sm:pb-16" style={{ color: '#fff', fontFamily: t.fuenteTexto }}>
          <div className="mx-auto flex max-w-6xl items-end justify-between gap-6">
            <div key={activo} className="min-w-0 max-w-2xl">
              <p className="text-[11px] font-semibold uppercase tracking-[.2em]" style={{ color: t.acento, filter: 'brightness(1.35)' }}>{String(activo + 1).padStart(2, '0')} / {String(pasos.length).padStart(2, '0')}</p>
              {p?.titulo && <h3 className="mt-2 text-3xl font-semibold leading-tight sm:text-5xl" style={{ fontFamily: t.fuenteTitulo }}>{p.titulo}</h3>}
              {p?.texto && <p className="mt-3 max-w-xl text-base leading-relaxed text-white/85 sm:text-lg">{p.texto}</p>}
            </div>
            <div className="hidden shrink-0 flex-col items-center gap-2 sm:flex" aria-hidden>
              {pasos.map((_, i) => <span key={i} className="w-1 rounded-full transition-all duration-500" style={{ height: i === activo ? 34 : 12, background: i === activo ? t.acento : 'rgba(255,255,255,.4)', filter: i === activo ? 'brightness(1.35)' : undefined }} />)}
            </div>
          </div>
          {activo === 0 && local < 0.2 && <p className="mx-auto mt-8 max-w-6xl text-[11px] uppercase tracking-[.3em] text-white/70">Desliza para recorrer ↓</p>}
        </div>
        <div className="absolute inset-x-0 top-0 h-0.5 bg-white/20 sm:hidden" aria-hidden><div className="h-full" style={{ width: `${((activo + local) / pasos.length) * 100}%`, background: t.acento }} /></div>
      </div>
    </section>
  )
}

const ETIQUETA: Record<BloqueDatos, string> = {
  recorrido: 'Recorrido', unidades: 'Unidades disponibles', plan_pagos: 'Plan de pagos', planos: 'Planos y renders', avance: 'Avance', amenidades: 'Amenidades', ubicacion: 'Ubicación',
  inversion: 'La oportunidad', equipo: 'Quién lo hace', documentos: 'Documentos',
}

/** ¿Hay datos cargados para esta sección? (una sección vacía no se muestra). */
export function hayBloque(k: KitLanding, b: BloqueDatos): boolean {
  const l = k.d.landing
  switch (b) {
    case 'recorrido': return (l.recorrido || []).length >= 2
    case 'unidades': return (l.unidades || []).length > 0
    case 'plan_pagos': return (l.plan_pagos || []).length > 0
    case 'avance': return (l.avance || []).length > 0
    case 'amenidades': return (l.amenidades || []).length > 0
    case 'ubicacion': return !!(l.ubicacion?.texto || l.ubicacion?.mapa_url || (l.ubicacion?.puntos || []).length)
    case 'planos': return k.d.fotos.planos.length > 0
    case 'inversion': { const i = l.inversion; return !!(i && (i.ticket_minimo || i.plazo || i.estructura || (i.uso_fondos || []).length || (i.riesgos || []).length || i.aviso_legal)) || k.d.angulo === 'levantar_fondos' }
    case 'equipo': return (l.equipo || []).length > 0
    case 'documentos': return (l.documentos || []).length > 0
  }
}

/** Las secciones de datos del ángulo, en su orden, cada una dentro del contenedor de sección del diseño. */
export function SeccionesAngulo({ k, tema, Seccion }: { k: KitLanding; tema: TemaBloque; Seccion: SeccionDiseno }) {
  const orden = ANGULOS[k.d.angulo]?.bloques || []
  const viaje = !!k.d.landing.viaje && hayBloque(k, 'recorrido')
  return (
    <>
      {viaje && <Viaje k={k} t={tema} />}
      {orden.filter((b) => !(viaje && b === 'recorrido') && hayBloque(k, b)).map((b) => {
        const etiqueta = b === 'avance' && k.d.angulo === 'levantar_fondos' ? 'Hitos del proyecto' : b === 'avance' && k.d.angulo === 'servicio' ? 'Cómo trabajamos' : ETIQUETA[b]
        return (
          <Seccion key={b} etiqueta={etiqueta}>
            {b === 'recorrido' && <Recorrido k={k} t={tema} />}
            {b === 'unidades' && <TablaUnidades k={k} t={tema} />}
            {b === 'plan_pagos' && <PlanPagos k={k} t={tema} />}
            {b === 'avance' && <Avance k={k} t={tema} />}
            {b === 'amenidades' && <Lista items={k.d.landing.amenidades || []} t={tema} columnas={3} />}
            {b === 'ubicacion' && <Ubicacion k={k} t={tema} />}
            {b === 'planos' && <Planos k={k} t={tema} />}
            {b === 'inversion' && <Inversion k={k} t={tema} />}
            {b === 'equipo' && <Equipo k={k} t={tema} />}
            {b === 'documentos' && <Documentos k={k} t={tema} />}
          </Seccion>
        )
      })}
    </>
  )
}
