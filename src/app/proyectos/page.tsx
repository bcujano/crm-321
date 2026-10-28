'use client'

// Galería pública de proyectos construidos. Los proyectos y sus fotos viven en src/data/galeria-proyectos.json
// (medios optimizados en public/proyectos/<proyecto>/). Otra empresa cambia ese archivo, no este código.
import { useCallback, useEffect, useMemo, useState } from 'react'
import { ArrowUpRight, ChevronLeft, ChevronRight, Images, MessageCircle, Play, X } from 'lucide-react'
import { EMPRESA, inversionUrl, whatsappRedes } from '@/lib/empresa'
import datos from '@/data/galeria-proyectos.json'

type Medio = { tipo: 'foto' | 'video' | string; archivo: string; poster?: string; ancho: number; alto: number }
type Proyecto = { slug: string; nombre: string; lugar: string; categoria: string; descripcion: string; precio?: number; portada?: string; operando?: boolean; enlace?: { texto: string; url: string }; medios: Medio[] }

const PROYECTOS = datos as Proyecto[]

// Estilo «diario de cabaña» (referencia Raus): papel crema, pino solo para marca/títulos/enlaces, caléndula como única
// superficie de acento, letra fina con tracking negativo, esquinas amplias y sin sombras.
const C = { pino: '#006434', calendula: '#fcbd1c', cielo: '#a6dfff', brasa: '#dd5000', carbon: '#23212c', papel: '#f7f0e1', papel2: '#eee4cf' }
const meta = 'text-[12px] font-normal uppercase tracking-[0.06em]'
const titulo = 'font-light tracking-[-0.02em]'
const pastilla = 'inline-flex items-center justify-center gap-2 rounded-[20px] px-6 py-3.5 text-[15px] font-normal transition-colors'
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
    <div className="min-h-screen font-light" style={{ background: C.papel, color: C.carbon }}>
      {/* Franja de aviso */}
      <div className="px-4 py-2.5 text-center text-[13px] font-normal" style={{ background: C.cielo }}>
        {operando > 0 ? `${operando} de nuestros proyectos ya reciben huéspedes. ` : ''}
        {urlInversion
          ? <a href={urlInversion} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">¿Quieres que el tuyo te genere renta?</a>
          : 'Cotiza el tuyo por WhatsApp.'}
      </div>

      {/* Navegación */}
      <nav className="max-w-[1280px] mx-auto px-4 sm:px-6 py-5 flex items-center justify-between gap-4">
        <a href="#" className={`text-[20px] ${titulo}`} style={{ color: C.pino }}>{EMPRESA.nombre}</a>
        <div className="hidden md:flex items-center gap-2 text-[14px] font-normal">
          <a href="#galeria" className="rounded-full px-4 py-2 hover:bg-black/5">Proyectos</a>
          <a href="#como" className="rounded-full px-4 py-2 hover:bg-black/5">Cómo trabajamos</a>
          {urlInversion && <a href={urlInversion} target="_blank" rel="noopener noreferrer" className="rounded-full px-4 py-2 hover:bg-black/5">Invertir</a>}
        </div>
        <a href={enlaceWa('Hola, vi sus proyectos y quiero cotizar el mío.')} target="_blank" rel="noopener noreferrer"
          className="hidden sm:inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-[14px] font-normal text-white" style={{ background: C.carbon }}>
          <MessageCircle size={15} /> Cotizar
        </a>
      </nav>

      {/* Hero: texto al lado de un par asimétrico de fotos */}
      <header className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-6 pb-16 grid gap-10 lg:grid-cols-[1fr_1.15fr] lg:items-end">
        <div className="lg:pb-6">
          <p className={meta}>Proyectos construidos · Ecuador</p>
          <h1 className={`mt-4 text-[40px] sm:text-[52px] lg:text-[60px] leading-[0.95] ${titulo}`} style={{ color: C.pino }}>
            Lo construimos. Puedes visitarlo, dormir ahí o abrir tu negocio.
          </h1>
          <p className="mt-6 text-[18px] leading-[1.45] max-w-xl opacity-80">
            Cabañas, glampings, casas y locales en contenedor hechos por nuestro equipo. Algunos ya reciben huéspedes: puedes reservarlos. Elige el que más se parece al tuyo y te cotizamos.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href={enlaceWa('Hola, vi sus proyectos y quiero cotizar el mío.')} target="_blank" rel="noopener noreferrer"
              className={`${pastilla} text-white hover:opacity-90`} style={{ background: C.carbon }}>
              <MessageCircle size={17} /> Cotizar por WhatsApp
            </a>
            <a href="#galeria" className={`${pastilla} border hover:bg-black/5`} style={{ borderColor: C.carbon }}>
              Ver los proyectos
            </a>
          </div>
        </div>
        <div className="grid grid-cols-[1.25fr_1fr] gap-4 items-end">
          {collage.slice(0, 2).map((m, k) => (
            <button key={m.archivo} onClick={() => abrir(PROYECTOS[k])} aria-label={PROYECTOS[k].nombre}
              className={`overflow-hidden rounded-[40px] ${k === 0 ? 'h-[380px] sm:h-[540px]' : 'h-[260px] sm:h-[380px]'}`} style={{ background: C.papel2 }}>
              <img src={imagenDe(m)} alt={PROYECTOS[k].nombre} fetchPriority={k === 0 ? 'high' : 'auto'} className="h-full w-full object-cover transition-transform duration-700 hover:scale-[1.03]" />
            </button>
          ))}
        </div>
      </header>

      {/* Barra caléndula: cifras y filtros */}
      <section id="galeria" className="max-w-[1280px] mx-auto px-4 sm:px-6 scroll-mt-4">
        <div className="rounded-[20px] p-3 sm:p-4 flex flex-col lg:flex-row lg:items-center gap-4 justify-between" style={{ background: C.calendula }}>
          <div className="flex gap-2 overflow-x-auto">
            {categorias.map(c => (
              <button key={c} onClick={() => setFiltro(c)}
                className={`shrink-0 rounded-full px-4 py-2 text-[14px] font-normal transition-colors ${filtro === c ? 'text-white' : 'hover:bg-black/10'}`}
                style={filtro === c ? { background: C.carbon } : undefined}>
                {c}
              </button>
            ))}
          </div>
          <dl className="flex flex-wrap gap-x-5 gap-y-1 px-2 text-[14px] font-normal whitespace-nowrap">
            <div className="flex items-baseline gap-1.5"><dd className={`text-[22px] ${titulo}`}>{construidos.length}</dd><dt>construidos</dt></div>
            <div className="flex items-baseline gap-1.5"><dd className={`text-[22px] ${titulo}`}>{ciudades}</dd><dt>ciudades</dt></div>
            <div className="flex items-baseline gap-1.5"><dd className={`text-[22px] ${titulo}`}>{totalMedios}</dd><dt>fotos y videos</dt></div>
          </dl>
        </div>

        {/* Proyectos como páginas de diario: foto y texto sobre el papel */}
        <div className="mt-10 grid gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
          {visibles.map(p => {
            const portada = portadaDe(p)
            const videos = p.medios.filter(m => m.tipo === 'video').length
            return (
              <article key={p.slug} className="group">
                <button onClick={() => abrir(p)} className="relative block w-full aspect-[4/5] overflow-hidden rounded-[20px]" style={{ background: C.papel2 }}>
                  <img src={imagenDe(portada)} alt={p.nombre} loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]" />
                  {p.operando && <span className={`absolute top-4 left-4 rounded-[12px] px-3 py-1.5 ${meta}`} style={{ background: C.calendula }}>Recibe huéspedes</span>}
                  <span className="absolute bottom-4 right-4 inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-[12px] font-normal">
                    <Images size={12} /> {p.medios.length - videos}{videos > 0 && <><Play size={11} /> {videos}</>}
                  </span>
                </button>
                <div className="pt-5 px-1">
                  <p className={`${meta} opacity-70`}>{p.categoria} · {p.lugar}</p>
                  <h2 className={`mt-2 text-[28px] leading-[1.07] ${titulo}`}>{p.nombre}</h2>
                  <p className="mt-2 text-[15px] leading-[1.45] opacity-80">{p.descripcion}</p>
                  <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3">
                    {p.precio && <p className={`text-[22px] ${titulo}`}>{usd(p.precio)}</p>}
                    <a href={enlaceWa(`Hola, me interesa un proyecto como «${p.nombre}».`)} target="_blank" rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-[20px] px-4 py-2 text-[14px] font-normal text-white hover:opacity-90" style={{ background: C.carbon }}>
                      <MessageCircle size={14} /> Quiero uno así
                    </a>
                    {p.enlace && (
                      <a href={p.enlace.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[14px] font-normal underline underline-offset-4" style={{ color: C.pino }}>
                        {p.enlace.texto} <ArrowUpRight size={14} />
                      </a>
                    )}
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      </section>

      {/* Para inversionistas */}
      {urlInversion && (
        <section className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-24">
          <div className="grid gap-6 rounded-[40px] p-8 sm:p-12 lg:grid-cols-[1.4fr_1fr] lg:items-center" style={{ background: C.papel2 }}>
            <div>
              <p className={meta}>Para inversionistas</p>
              <h2 className={`mt-3 text-[32px] sm:text-[40px] leading-[1] ${titulo}`} style={{ color: C.pino }}>¿Tienes capital o un terreno parado?</h2>
              <p className="mt-4 text-[17px] leading-[1.45] opacity-80">Construimos el alojamiento, lo operamos en Airbnb y tú recibes tu parte de la renta cada mes.</p>
            </div>
            <a href={urlInversion} target="_blank" rel="noopener noreferrer" className={`${pastilla} text-white hover:opacity-90 lg:justify-self-end`} style={{ background: C.brasa }}>
              Ver cómo invertir <ArrowUpRight size={17} />
            </a>
          </div>
        </section>
      )}

      {/* Cómo trabajamos */}
      <section id="como" className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-24 scroll-mt-4">
        <p className={meta}>Cómo trabajamos</p>
        <h2 className={`mt-3 text-[32px] sm:text-[40px] leading-[1] ${titulo}`}>Del primer mensaje a la llave en tu mano</h2>
        <ol className="mt-10 grid gap-4 sm:grid-cols-3">
          {[
            ['Nos cuentas tu idea', 'Terreno, uso y presupuesto. Si aún no tienes terreno, también te ayudamos.'],
            ['Diseño y cotización', 'Te mostramos el diseño y la cotización antes de empezar la obra.'],
            ['Construimos y entregamos', 'Fabricamos el módulo, lo instalamos en tu terreno y te lo entregamos terminado.'],
          ].map(([t, d], k) => (
            <li key={t} className="rounded-[20px] p-6" style={{ background: C.papel2 }}>
              <span className={meta}>Paso {k + 1}</span>
              <h3 className={`mt-3 text-[22px] leading-[1.18] ${titulo}`}>{t}</h3>
              <p className="mt-2 text-[15px] leading-[1.45] opacity-80">{d}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Cierre */}
      <section className="max-w-3xl mx-auto px-4 py-28 text-center">
        <h2 className={`text-[40px] sm:text-[52px] leading-[0.95] ${titulo}`} style={{ color: C.pino }}>¿Cuál es el tuyo?</h2>
        <p className="mt-5 text-[18px] opacity-80">Escríbenos y te respondemos con ideas y una cotización para tu terreno.</p>
        <a href={enlaceWa('Hola, quiero cotizar un proyecto con ustedes.')} target="_blank" rel="noopener noreferrer"
          className={`${pastilla} mt-8 text-white hover:opacity-90`} style={{ background: C.carbon }}>
          <MessageCircle size={18} /> Escríbenos por WhatsApp
        </a>
      </section>

      <footer className="border-t py-8 pb-24 sm:pb-8 text-center text-[13px] font-normal" style={{ borderColor: 'rgba(35,33,44,.15)' }}>
        <p style={{ color: C.pino }}>{EMPRESA.nombre}</p>
        <p className="mt-1 opacity-70">{EMPRESA.ciudad} · {EMPRESA.sitio}</p>
      </footer>

      {/* Barra fija en móvil */}
      <div className="fixed inset-x-0 bottom-0 z-40 p-3 sm:hidden" style={{ background: C.papel }}>
        <a href={enlaceWa('Hola, vi sus proyectos y quiero cotizar el mío.')} target="_blank" rel="noopener noreferrer"
          className={`${pastilla} w-full text-white`} style={{ background: C.carbon }}>
          <MessageCircle size={18} /> Cotizar mi proyecto
        </a>
      </div>

      {/* Visor del proyecto */}
      {abierto && medio && (
        <div className="fixed inset-0 z-50 flex flex-col" style={{ background: 'rgba(35,33,44,.97)' }} onClick={() => setAbierto(null)}>
          <div className="flex items-center justify-between gap-3 p-4 text-white" onClick={e => e.stopPropagation()}>
            <div className="min-w-0">
              <p className={`truncate text-[22px] ${titulo}`}>{abierto.p.nombre}</p>
              <p className={`${meta} text-white/60`}>{abierto.p.lugar} · {abierto.i + 1} de {abierto.p.medios.length}</p>
            </div>
            <button onClick={() => setAbierto(null)} aria-label="Cerrar" className="rounded-full bg-white/10 p-2.5 text-white hover:bg-white/20"><X size={20} /></button>
          </div>
          <div className="relative flex flex-1 items-center justify-center px-2 min-h-0" onClick={e => e.stopPropagation()}>
            {medio.tipo === 'video'
              ? <video key={medio.archivo} src={medio.archivo} poster={medio.poster} controls autoPlay muted playsInline loop className="max-h-full max-w-full rounded-[20px]" />
              : <img key={medio.archivo} src={medio.archivo} alt={abierto.p.nombre} className="max-h-full max-w-full object-contain rounded-[20px]" />}
            {abierto.p.medios.length > 1 && (<>
              <button onClick={() => mover(-1)} aria-label="Anterior" className="absolute left-2 rounded-full bg-white p-3 hover:opacity-90" style={{ color: C.carbon }}><ChevronLeft size={22} /></button>
              <button onClick={() => mover(1)} aria-label="Siguiente" className="absolute right-2 rounded-full bg-white p-3 hover:opacity-90" style={{ color: C.carbon }}><ChevronRight size={22} /></button>
            </>)}
          </div>
          <div className="px-4 pt-3 pb-4" onClick={e => e.stopPropagation()}>
            <div className="flex gap-2 overflow-x-auto pb-3 justify-start sm:justify-center">
              {abierto.p.medios.map((m, k) => (
                <button key={m.archivo} onClick={() => setAbierto({ p: abierto.p, i: k })}
                  className={`relative h-14 w-14 shrink-0 overflow-hidden rounded-[12px] border-2 ${k === abierto.i ? 'border-white' : 'border-transparent opacity-50 hover:opacity-100'}`}>
                  <img src={imagenDe(m)} alt="" loading="lazy" className="h-full w-full object-cover" />
                  {m.tipo === 'video' && <Play size={16} className="absolute inset-0 m-auto text-white" />}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap justify-center gap-3">
              {abierto.p.enlace && (
                <a href={abierto.p.enlace.url} target="_blank" rel="noopener noreferrer" className={`${pastilla} bg-white/10 text-white hover:bg-white/20`}>
                  {abierto.p.enlace.texto} <ArrowUpRight size={17} />
                </a>
              )}
              <a href={enlaceWa(`Hola, me interesa un proyecto como «${abierto.p.nombre}».`)} target="_blank" rel="noopener noreferrer"
                className={`${pastilla} hover:opacity-90`} style={{ background: C.calendula, color: C.carbon }}>
                <MessageCircle size={17} /> Quiero uno así
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
