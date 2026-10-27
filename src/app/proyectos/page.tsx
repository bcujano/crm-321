'use client'

// Galería pública de proyectos: muestra las fotos y videos del Catálogo 321 (única fuente). Sin sesión.
import { useCallback, useEffect, useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, Images, Loader2, MessageCircle, Play, X } from 'lucide-react'
import { EMPRESA, whatsappRedes } from '@/lib/empresa'

type Medio = { url: string; tipo?: string; descripcion?: string }
type Proyecto = {
  id: string; nombre: string; categoria: string | null; subcategoria: string | null
  descripcion_corta: string | null; galeria: Medio[] | null; video_url: string | null
  materiales: string[] | null; tiempo_entrega: string | null; destacado: boolean | null
}

const etiqueta = (v: string | null) => {
  const t = String(v || '').replace(/_/g, ' ').trim()
  return t ? t.charAt(0).toUpperCase() + t.slice(1) : 'Otros'
}
const esVideo = (m: Medio) => m.tipo === 'video' || /\.(mp4|webm|mov)(\?|$)/i.test(m.url)
const fotosDe = (p: Proyecto) => (Array.isArray(p.galeria) ? p.galeria : []).filter(m => m?.url)
const enlaceWa = (texto: string) => `https://wa.me/${whatsappRedes()}?text=${encodeURIComponent(texto)}`

export default function GaleriaProyectos() {
  const [proyectos, setProyectos] = useState<Proyecto[]>([])
  const [cargando, setCargando] = useState(true)
  const [filtro, setFiltro] = useState('todos')
  const [abierto, setAbierto] = useState<{ p: Proyecto; i: number } | null>(null)

  useEffect(() => {
    fetch('/api/catalogo-publico')
      .then(r => r.json())
      .then(d => setProyectos((d.products || []).filter((p: Proyecto) => fotosDe(p).length > 0)))
      .catch(() => setProyectos([]))
      .finally(() => setCargando(false))
  }, [])

  const categorias = useMemo(() => Array.from(new Set(proyectos.map(p => p.categoria || 'otros'))), [proyectos])
  const visibles = proyectos.filter(p => filtro === 'todos' || (p.categoria || 'otros') === filtro)
  const portada = proyectos.find(p => p.destacado) || proyectos[0]
  const totalFotos = proyectos.reduce((s, p) => s + fotosDe(p).length, 0)

  const mover = useCallback((d: number) => setAbierto(a => {
    if (!a) return a
    const n = fotosDe(a.p).length
    return { p: a.p, i: (a.i + d + n) % n }
  }), [])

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

  if (cargando) return <div className="min-h-screen flex items-center justify-center bg-stone-50"><Loader2 size={32} className="animate-spin text-stone-400" /></div>

  const medioAbierto = abierto ? fotosDe(abierto.p)[abierto.i] : null

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900">
      {/* Hero: foto limpia a un lado, texto al otro (guía de landings §1) */}
      <header className="max-w-7xl mx-auto px-4 pt-10 pb-12 grid gap-8 lg:grid-cols-2 lg:items-center">
        <div>
          <p className="text-xs font-semibold tracking-[0.2em] uppercase text-stone-500">{EMPRESA.nombre}</p>
          <h1 className="mt-3 text-4xl sm:text-5xl font-black leading-tight">Proyectos que ya construimos, listos para el tuyo</h1>
          <p className="mt-4 text-lg text-stone-600 max-w-xl">
            Mira el trabajo real de nuestro equipo en {EMPRESA.ciudad}. Elige el que te guste y te cotizamos por WhatsApp.
          </p>
          {proyectos.length > 0 && (
            <p className="mt-5 text-sm text-stone-500">{proyectos.length} proyectos · {totalFotos} fotos y videos</p>
          )}
          <div className="mt-6 flex flex-wrap gap-3">
            <a href="#galeria" className="inline-flex items-center gap-2 rounded-xl bg-stone-900 text-white px-6 py-3.5 font-semibold hover:bg-stone-800">
              <Images size={18} /> Ver la galería
            </a>
            <a href={enlaceWa('Hola, vi su galería de proyectos y quiero cotizar el mío.')} target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl bg-green-600 text-white px-6 py-3.5 font-semibold hover:bg-green-700">
              <MessageCircle size={18} /> Cotizar por WhatsApp
            </a>
          </div>
        </div>
        {portada && (
          <button onClick={() => setAbierto({ p: portada, i: 0 })} className="block aspect-[4/5] sm:aspect-[4/3] w-full overflow-hidden rounded-3xl bg-stone-200">
            <img src={fotosDe(portada)[0].url} alt={portada.nombre} fetchPriority="high" className="h-full w-full object-cover" />
          </button>
        )}
      </header>

      {/* Filtros */}
      <section id="galeria" className="max-w-7xl mx-auto px-4 scroll-mt-4">
        {categorias.length > 1 && (
          <div className="flex gap-2 overflow-x-auto pb-2">
            {['todos', ...categorias].map(c => (
              <button key={c} onClick={() => setFiltro(c)}
                className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium border transition ${filtro === c ? 'bg-stone-900 text-white border-stone-900' : 'bg-white text-stone-700 border-stone-200 hover:border-stone-400'}`}>
                {c === 'todos' ? 'Todos' : etiqueta(c)}
              </button>
            ))}
          </div>
        )}

        {/* Galería en mosaico */}
        {visibles.length === 0 ? (
          <p className="py-24 text-center text-stone-400">Todavía no hay proyectos con fotos publicados.</p>
        ) : (
          <div className="mt-6 columns-1 sm:columns-2 lg:columns-3 gap-5 [column-fill:_balance]">
            {visibles.map(p => {
              const fotos = fotosDe(p)
              const primera = fotos[0]
              return (
                <article key={p.id} className="mb-5 break-inside-avoid overflow-hidden rounded-2xl bg-white shadow-sm hover:shadow-lg transition">
                  <button onClick={() => setAbierto({ p, i: 0 })} className="group relative block w-full bg-stone-100">
                    {esVideo(primera)
                      ? <video src={primera.url} muted playsInline preload="metadata" className="w-full object-cover" />
                      : <img src={primera.url} alt={p.nombre} loading="lazy" className="w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />}
                    {esVideo(primera) && <span className="absolute inset-0 flex items-center justify-center"><Play size={44} className="text-white drop-shadow" /></span>}
                    {fotos.length > 1 && (
                      <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full bg-black/60 px-2.5 py-1 text-xs text-white">
                        <Images size={12} /> {fotos.length}
                      </span>
                    )}
                  </button>
                  <div className="p-4">
                    <p className="text-xs font-medium uppercase tracking-wide text-stone-500">{etiqueta(p.categoria)}{p.subcategoria ? ` · ${etiqueta(p.subcategoria)}` : ''}</p>
                    <h2 className="mt-1 text-lg font-bold">{p.nombre}</h2>
                    {p.descripcion_corta && <p className="mt-1 text-sm text-stone-600 line-clamp-3">{p.descripcion_corta}</p>}
                    <a href={enlaceWa(`Hola, me interesa un proyecto como «${p.nombre}».`)} target="_blank" rel="noopener noreferrer"
                      className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-green-700 hover:text-green-800">
                      <MessageCircle size={15} /> Quiero uno así
                    </a>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </section>

      {/* Cierre */}
      <section className="max-w-3xl mx-auto px-4 py-20 text-center">
        <h2 className="text-3xl font-black">¿Tienes un proyecto en mente?</h2>
        <p className="mt-3 text-stone-600">Cuéntanos qué quieres construir y te respondemos con una propuesta.</p>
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
        <a href={enlaceWa('Hola, vi su galería de proyectos y quiero cotizar el mío.')} target="_blank" rel="noopener noreferrer"
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-green-600 py-3.5 font-semibold text-white">
          <MessageCircle size={18} /> Cotizar mi proyecto
        </a>
      </div>

      {/* Visor */}
      {abierto && medioAbierto && (
        <div className="fixed inset-0 z-50 flex flex-col bg-black/95" onClick={() => setAbierto(null)}>
          <div className="flex items-center justify-between gap-3 p-4 text-white" onClick={e => e.stopPropagation()}>
            <div className="min-w-0">
              <p className="truncate font-semibold">{abierto.p.nombre}</p>
              <p className="text-xs text-white/60">{abierto.i + 1} de {fotosDe(abierto.p).length}</p>
            </div>
            <button onClick={() => setAbierto(null)} aria-label="Cerrar" className="rounded-full bg-white/10 p-2 hover:bg-white/20"><X size={20} /></button>
          </div>
          <div className="relative flex flex-1 items-center justify-center px-2 min-h-0" onClick={e => e.stopPropagation()}>
            {esVideo(medioAbierto)
              ? <video key={medioAbierto.url} src={medioAbierto.url} controls autoPlay playsInline className="max-h-full max-w-full" />
              : <img key={medioAbierto.url} src={medioAbierto.url} alt={medioAbierto.descripcion || abierto.p.nombre} className="max-h-full max-w-full object-contain" />}
            {fotosDe(abierto.p).length > 1 && (<>
              <button onClick={() => mover(-1)} aria-label="Anterior" className="absolute left-2 rounded-full bg-white/10 p-3 text-white hover:bg-white/20"><ChevronLeft size={24} /></button>
              <button onClick={() => mover(1)} aria-label="Siguiente" className="absolute right-2 rounded-full bg-white/10 p-3 text-white hover:bg-white/20"><ChevronRight size={24} /></button>
            </>)}
          </div>
          <div className="p-4 text-center" onClick={e => e.stopPropagation()}>
            {medioAbierto.descripcion && <p className="mb-3 text-sm text-white/70">{medioAbierto.descripcion}</p>}
            <a href={enlaceWa(`Hola, me interesa un proyecto como «${abierto.p.nombre}».`)} target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl bg-green-600 px-6 py-3 font-semibold text-white hover:bg-green-700">
              <MessageCircle size={18} /> Quiero uno así
            </a>
          </div>
        </div>
      )}
    </div>
  )
}
