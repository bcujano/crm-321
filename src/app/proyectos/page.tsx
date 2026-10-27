'use client'

// Galería pública de proyectos construidos. Los proyectos y sus fotos viven en src/data/galeria-proyectos.json
// (medios optimizados en public/proyectos/<proyecto>/). Otra empresa cambia ese archivo, no este código.
import { useCallback, useEffect, useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, ExternalLink, Images, MapPin, MessageCircle, Play, TrendingUp, X } from 'lucide-react'
import { EMPRESA, inversionUrl, whatsappRedes } from '@/lib/empresa'
import datos from '@/data/galeria-proyectos.json'

type Medio = { tipo: 'foto' | 'video' | string; archivo: string; poster?: string; ancho: number; alto: number }
type Proyecto = { slug: string; nombre: string; lugar: string; categoria: string; descripcion: string; precio?: number; portada?: string; operando?: boolean; enlace?: { texto: string; url: string }; medios: Medio[] }

const PROYECTOS = datos as Proyecto[]
const usd = (n: number) => '$' + n.toLocaleString('es-EC', { maximumFractionDigits: 0 })
const enlaceWa = (texto: string) => `https://wa.me/${whatsappRedes()}?text=${encodeURIComponent(texto)}`
const imagenDe = (m: Medio) => (m.tipo === 'video' ? m.poster || '' : m.archivo)
const portadaDe = (p: Proyecto) =>
  p.medios.find(m => m.tipo === 'foto' && p.portada && m.archivo.endsWith(`/${p.portada}.webp`)) || p.medios.find(m => m.tipo === 'foto') || p.medios[0]

export default function GaleriaProyectos() {
  const [filtro, setFiltro] = useState('Todos')
  const [abierto, setAbierto] = useState<{ p: Proyecto; i: number } | null>(null)

  const categorias = useMemo(() => ['Todos', ...Array.from(new Set(PROYECTOS.map(p => p.categoria)))], [])
  const visibles = PROYECTOS.filter(p => filtro === 'Todos' || p.categoria === filtro)
  const construidos = PROYECTOS.filter(p => p.categoria !== 'Modelos listos')
  const ciudades = new Set(construidos.map(p => p.lugar.split(',')[0].trim())).size
  const totalMedios = PROYECTOS.reduce((s, p) => s + p.medios.length, 0)
  const collage = PROYECTOS.slice(0, 3).map(portadaDe)
  const operando = PROYECTOS.filter(p => p.operando).length
  const urlInversion = inversionUrl()

  const abrir = (p: Proyecto) => setAbierto({ p, i: Math.max(0, p.medios.indexOf(portadaDe(p))) })
  const mover = useCallback((d: number) => setAbierto(a => (a ? { p: a.p, i: (a.i + d + a.p.medios.length) % a.p.medios.length } : a)), [])

  useEffect(() => {
    if (!abierto) return
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAbierto(null)
      if (e.key === 'ArrowRight') mover(1)
      if (e.key === 'ArrowLeft') mover(-1)
    }
    window.addEventListener('keydown', tecla)
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', tecla); document.body.style.overflow = '' }
  }, [abierto, mover])

  const medio = abierto ? abierto.p.medios[abierto.i] : null

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900">
      {/* Hero: texto a un lado, fotos limpias al otro (guía de landings §1) */}
      <header className="max-w-7xl mx-auto px-4 pt-10 pb-14 grid gap-10 lg:grid-cols-[1.05fr_1fr] lg:items-center">
        <div>
          <p className="text-xs font-semibold tracking-[0.2em] uppercase text-amber-700">{EMPRESA.nombre}</p>
          <h1 className="mt-3 text-4xl sm:text-5xl lg:text-6xl font-black leading-[1.05] tracking-tight">Lo construimos. Puedes visitarlo, dormir ahí o abrir tu negocio.</h1>
          <p className="mt-5 text-lg text-stone-600 max-w-xl">
            Cabañas, glampings, casas y locales comerciales en contenedor, hechos por nuestro equipo en Ecuador. Algunos ya reciben huéspedes: puedes reservarlos. Elige el que más se parece al tuyo y te cotizamos.
          </p>
          <dl className="mt-7 flex flex-wrap gap-x-8 gap-y-3">
            <div><dt className="text-xs uppercase tracking-wide text-stone-500">Proyectos construidos</dt><dd className="text-3xl font-black">{construidos.length}</dd></div>
            {operando > 0 && <div><dt className="text-xs uppercase tracking-wide text-stone-500">Recibiendo huéspedes</dt><dd className="text-3xl font-black">{operando}</dd></div>}
            <div><dt className="text-xs uppercase tracking-wide text-stone-500">Ciudades</dt><dd className="text-3xl font-black">{ciudades}</dd></div>
            <div><dt className="text-xs uppercase tracking-wide text-stone-500">Fotos y videos</dt><dd className="text-3xl font-black">{totalMedios}</dd></div>
          </dl>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#galeria" className="inline-flex items-center gap-2 rounded-xl bg-stone-900 text-white px-6 py-3.5 font-semibold hover:bg-stone-800">
              <Images size={18} /> Ver los proyectos
            </a>
            <a href={enlaceWa('Hola, vi sus proyectos y quiero cotizar el mío.')} target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl bg-green-600 text-white px-6 py-3.5 font-semibold hover:bg-green-700">
              <MessageCircle size={18} /> Cotizar por WhatsApp
            </a>
          </div>
        </div>
        <div className="grid grid-cols-2 grid-rows-2 gap-3 h-[420px] sm:h-[520px]">
          {collage.map((m, k) => (
            <button key={m.archivo} onClick={() => abrir(PROYECTOS[k])} aria-label={PROYECTOS[k].nombre}
              className={`overflow-hidden rounded-3xl bg-stone-200 ${k === 0 ? 'row-span-2' : ''}`}>
              <img src={imagenDe(m)} alt={PROYECTOS[k].nombre} fetchPriority={k === 0 ? 'high' : 'auto'} className="h-full w-full object-cover hover:scale-[1.03] transition-transform duration-700" />
            </button>
          ))}
        </div>
      </header>

      {/* Proyectos */}
      <section id="galeria" className="max-w-7xl mx-auto px-4 scroll-mt-4">
        <div className="flex gap-2 overflow-x-auto pb-2">
          {categorias.map(c => (
            <button key={c} onClick={() => setFiltro(c)}
              className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium border transition ${filtro === c ? 'bg-stone-900 text-white border-stone-900' : 'bg-white text-stone-700 border-stone-200 hover:border-stone-400'}`}>
              {c}
            </button>
          ))}
        </div>

        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {visibles.map(p => {
            const portada = portadaDe(p)
            const videos = p.medios.filter(m => m.tipo === 'video').length
            return (
              <article key={p.slug} className="group overflow-hidden rounded-2xl bg-white shadow-sm hover:shadow-xl transition">
                <button onClick={() => abrir(p)} className="relative block w-full aspect-[4/3] overflow-hidden bg-stone-100">
                  <img src={imagenDe(portada)} alt={p.nombre} loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
                  {p.operando && <span className="absolute top-3 left-3 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-emerald-700">● Recibiendo huéspedes</span>}
                  <span className="absolute bottom-3 right-3 inline-flex items-center gap-2 rounded-full bg-black/65 px-3 py-1 text-xs text-white">
                    <Images size={12} /> {p.medios.length - videos}{videos > 0 && <><Play size={11} /> {videos}</>}
                  </span>
                </button>
                <div className="p-5">
                  <p className="text-xs font-semibold uppercase tracking-wide text-amber-700">{p.categoria}</p>
                  <h2 className="mt-1 text-xl font-bold">{p.nombre}</h2>
                  <p className="mt-1 inline-flex items-center gap-1 text-sm text-stone-500"><MapPin size={13} /> {p.lugar}</p>
                  <p className="mt-2 text-sm text-stone-600">{p.descripcion}</p>
                  {p.enlace && (
                    <a href={p.enlace.url} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-amber-700 hover:text-amber-800">
                      <ExternalLink size={13} /> {p.enlace.texto}
                    </a>
                  )}
                  <div className="mt-4 flex items-center justify-between gap-3">
                    {p.precio ? <p className="text-lg font-black">{usd(p.precio)}</p> : <button onClick={() => abrir(p)} className="text-sm font-semibold text-stone-900 underline underline-offset-4">Ver fotos</button>}
                    <a href={enlaceWa(`Hola, me interesa un proyecto como «${p.nombre}».`)} target="_blank" rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-green-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-green-700">
                      <MessageCircle size={15} /> Quiero uno así
                    </a>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      </section>

      {/* Para inversionistas */}
      {urlInversion && (
        <section className="max-w-7xl mx-auto px-4 pt-16">
          <div className="grid gap-6 rounded-3xl bg-stone-900 p-8 sm:p-10 text-white lg:grid-cols-[1.4fr_1fr] lg:items-center">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-400">Para inversionistas</p>
              <h2 className="mt-2 text-3xl font-black">¿Tienes capital o un terreno parado?</h2>
              <p className="mt-3 text-stone-300">Construimos el alojamiento, lo operamos en Airbnb y tú recibes tu parte de la renta cada mes.</p>
            </div>
            <a href={urlInversion} target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-6 py-4 font-semibold text-stone-900 hover:bg-amber-400">
              <TrendingUp size={18} /> Ver cómo invertir
            </a>
          </div>
        </section>
      )}

      {/* Cómo trabajamos */}
      <section className="max-w-7xl mx-auto px-4 pt-20">
        <h2 className="text-3xl font-black">Del primer mensaje a la llave en tu mano</h2>
        <ol className="mt-8 grid gap-4 sm:grid-cols-3">
          {[
            ['Nos cuentas tu idea', 'Terreno, uso y presupuesto. Si aún no tienes terreno, también te ayudamos.'],
            ['Diseño y cotización', 'Te mostramos el diseño y la cotización antes de empezar la obra.'],
            ['Construimos y entregamos', 'Fabricamos el módulo, lo instalamos en tu terreno y te lo entregamos terminado.'],
          ].map(([t, d], k) => (
            <li key={t} className="rounded-2xl border border-stone-200 bg-white p-6">
              <span className="text-sm font-black text-amber-700">0{k + 1}</span>
              <h3 className="mt-2 text-lg font-bold">{t}</h3>
              <p className="mt-1 text-sm text-stone-600">{d}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Cierre */}
      <section className="max-w-3xl mx-auto px-4 py-20 text-center">
        <h2 className="text-3xl sm:text-4xl font-black">¿Cuál es el tuyo?</h2>
        <p className="mt-3 text-stone-600">Escríbenos y te respondemos con ideas y una cotización para tu terreno.</p>
        <a href={enlaceWa('Hola, quiero cotizar un proyecto con ustedes.')} target="_blank" rel="noopener noreferrer"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-green-600 text-white px-8 py-4 text-lg font-semibold hover:bg-green-700">
          <MessageCircle size={20} /> Escríbenos por WhatsApp
        </a>
      </section>

      <footer className="bg-stone-900 py-8 pb-24 sm:pb-8 text-center text-sm text-stone-400">
        <p>{EMPRESA.nombre} · {EMPRESA.ciudad}</p>
        <p className="mt-1">{EMPRESA.sitio}</p>
      </footer>

      {/* Barra fija en móvil */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-stone-200 bg-white/95 p-3 backdrop-blur sm:hidden">
        <a href={enlaceWa('Hola, vi sus proyectos y quiero cotizar el mío.')} target="_blank" rel="noopener noreferrer"
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-green-600 py-3.5 font-semibold text-white">
          <MessageCircle size={18} /> Cotizar mi proyecto
        </a>
      </div>

      {/* Visor del proyecto */}
      {abierto && medio && (
        <div className="fixed inset-0 z-50 flex flex-col bg-black/95" onClick={() => setAbierto(null)}>
          <div className="flex items-center justify-between gap-3 p-4 text-white" onClick={e => e.stopPropagation()}>
            <div className="min-w-0">
              <p className="truncate font-semibold">{abierto.p.nombre}</p>
              <p className="text-xs text-white/60">{abierto.p.lugar} · {abierto.i + 1} de {abierto.p.medios.length}</p>
            </div>
            <button onClick={() => setAbierto(null)} aria-label="Cerrar" className="rounded-full bg-white/10 p-2 hover:bg-white/20"><X size={20} /></button>
          </div>
          <div className="relative flex flex-1 items-center justify-center px-2 min-h-0" onClick={e => e.stopPropagation()}>
            {medio.tipo === 'video'
              ? <video key={medio.archivo} src={medio.archivo} poster={medio.poster} controls autoPlay muted playsInline loop className="max-h-full max-w-full" />
              : <img key={medio.archivo} src={medio.archivo} alt={abierto.p.nombre} className="max-h-full max-w-full object-contain" />}
            {abierto.p.medios.length > 1 && (<>
              <button onClick={() => mover(-1)} aria-label="Anterior" className="absolute left-2 rounded-full bg-white/10 p-3 text-white hover:bg-white/20"><ChevronLeft size={24} /></button>
              <button onClick={() => mover(1)} aria-label="Siguiente" className="absolute right-2 rounded-full bg-white/10 p-3 text-white hover:bg-white/20"><ChevronRight size={24} /></button>
            </>)}
          </div>
          <div className="px-4 pt-3 pb-4" onClick={e => e.stopPropagation()}>
            <div className="flex gap-2 overflow-x-auto pb-3 justify-start sm:justify-center">
              {abierto.p.medios.map((m, k) => (
                <button key={m.archivo} onClick={() => setAbierto({ p: abierto.p, i: k })}
                  className={`relative h-14 w-14 shrink-0 overflow-hidden rounded-lg border-2 ${k === abierto.i ? 'border-white' : 'border-transparent opacity-60 hover:opacity-100'}`}>
                  <img src={imagenDe(m)} alt="" loading="lazy" className="h-full w-full object-cover" />
                  {m.tipo === 'video' && <Play size={16} className="absolute inset-0 m-auto text-white drop-shadow" />}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap justify-center gap-3">
              {abierto.p.enlace && (
                <a href={abierto.p.enlace.url} target="_blank" rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-6 py-3 font-semibold text-white hover:bg-white/20">
                  <ExternalLink size={18} /> {abierto.p.enlace.texto}
                </a>
              )}
              <a href={enlaceWa(`Hola, me interesa un proyecto como «${abierto.p.nombre}».`)} target="_blank" rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-green-600 px-6 py-3 font-semibold text-white hover:bg-green-700">
                <MessageCircle size={18} /> Quiero uno así
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
