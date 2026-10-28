'use client'

// Galería pública de proyectos construidos. Los proyectos y sus fotos viven en src/data/galeria-proyectos.json
// (medios optimizados en public/proyectos/<proyecto>/). Otra empresa cambia ese archivo, no este código.
// Composición «diario de cabaña» (referencia Raus): marca grande, fotos escalonadas con pie de foto, barra caléndula
// flotante como único acento, tarjeta blanca, «diario» con recuadro sobre la foto y pie con la marca enorme.
import { useCallback, useEffect, useMemo, useState } from 'react'
import { ArrowRight, ChevronLeft, ChevronRight, Play, X } from 'lucide-react'
import { EMPRESA, inversionUrl, whatsappRedes } from '@/lib/empresa'
import datos from '@/data/galeria-proyectos.json'

type Medio = { tipo: 'foto' | 'video' | string; archivo: string; poster?: string; ancho: number; alto: number }
type Proyecto = { slug: string; nombre: string; lugar: string; categoria: string; descripcion: string; precio?: number; portada?: string; operando?: boolean; medios: Medio[] }

const PROYECTOS = datos as Proyecto[]
const MODELOS = 'Modelos listos'
const usd = (n: number) => '$' + n.toLocaleString('es-EC', { maximumFractionDigits: 0 })
const enlaceWa = (texto: string) => `https://wa.me/${whatsappRedes()}?text=${encodeURIComponent(texto)}`
const imagenDe = (m: Medio) => (m.tipo === 'video' ? m.poster || '' : m.archivo)
const portadaDe = (p: Proyecto) =>
  p.medios.find(m => m.tipo === 'foto' && p.portada && m.archivo.endsWith(`/${p.portada}.webp`)) || p.medios.find(m => m.tipo === 'foto') || p.medios[0]
// Pie de foto: «Nombre, Lugar.» sin repetir el lugar cuando ya está en el nombre.
const pie = (p: Proyecto) => { const l = p.lugar.split(',')[0].trim(); return p.nombre.toLowerCase().includes(l.toLowerCase()) ? `${p.nombre}.` : `${p.nombre}, ${l}.` }
const fotoN = (p: Proyecto, n: number) => p.medios.filter(m => m.tipo === 'foto')[n] || portadaDe(p)

const C = { pino: '#006434', calendula: '#fcbd1c', cielo: '#a6dfff', brasa: '#dd5000', carbon: '#23212c', papel: '#fdf8ec', blanco: '#ffffff' }
const serif = { fontFamily: 'var(--font-newsreader), Georgia, serif' }
const marcaFuente = { fontFamily: 'var(--font-bricolage), var(--font-inter), sans-serif', fontWeight: 800 }
const meta = 'text-[12px] sm:text-[13px] font-normal uppercase tracking-[0.02em]'
const pastilla = 'inline-flex items-center gap-2 rounded-[14px] px-5 py-3 text-[17px] font-normal transition-opacity hover:opacity-90'

// Posiciones del collage escalonado (12 columnas en escritorio): se repite cada cuatro fotos.
const LUGAR = [
  'lg:col-start-3 lg:col-span-5 lg:mt-[200px]',
  'lg:col-start-8 lg:col-span-5',
  'lg:col-start-1 lg:col-span-5 lg:-mt-[60px]',
  'lg:col-start-7 lg:col-span-5 lg:mt-[160px]',
]
const PROPORCION = ['aspect-[4/5]', 'aspect-[3/4]', 'aspect-[3/4]', 'aspect-[4/5]']

export default function GaleriaProyectos() {
  const [filtro, setFiltro] = useState('Todos')
  const [abierto, setAbierto] = useState<{ p: Proyecto; i: number } | null>(null)

  const construidos = useMemo(() => PROYECTOS.filter(p => p.categoria !== MODELOS), [])
  const modelos = PROYECTOS.filter(p => p.categoria === MODELOS)
  const tipos = useMemo(() => ['Todos', ...Array.from(new Set(construidos.map(p => p.categoria)))], [construidos])
  const visibles = construidos.filter(p => filtro === 'Todos' || p.categoria === filtro)
  const operando = construidos.filter(p => p.operando).length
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
  const waGeneral = enlaceWa('Hola, vi sus proyectos y quiero cotizar el mío.')

  return (
    <div className="min-h-screen font-light tracking-[-0.01em]" style={{ background: C.papel, color: C.carbon }}>
      {/* Franja de aviso */}
      <div className="flex items-center justify-center gap-3 px-4 py-2 text-[14px] sm:text-[16px] font-normal" style={{ background: C.cielo, color: C.brasa }}>
        <span>{operando > 0 ? `${operando} de nuestros proyectos ya reciben huéspedes.` : 'Proyectos construidos en Ecuador.'}</span>
        {urlInversion && (
          <a href={urlInversion} target="_blank" rel="noopener noreferrer" className="shrink-0 inline-flex items-center gap-1.5 rounded-[10px] px-3 py-1 text-white" style={{ background: C.brasa }}>
            Invertir <ArrowRight size={15} />
          </a>
        )}
      </div>

      {/* Cabecera: marca grande y menú en texto */}
      <header className="px-4 sm:px-8 pt-5">
        <div className="flex items-start justify-between gap-6">
          <a href="#" aria-label={EMPRESA.nombre} className="leading-[0.8] tracking-[-0.04em] text-[120px] sm:text-[170px]" style={{ ...marcaFuente, color: C.pino }}>{EMPRESA.marca}</a>
          <nav className="hidden md:flex flex-wrap justify-end gap-x-6 gap-y-1 pt-2 text-[20px] font-normal">
            <a href="#proyectos" className="hover:opacity-70">Proyectos</a>
            {modelos.length > 0 && <a href="#modelos" className="hover:opacity-70">Modelos listos</a>}
            <a href="#como" className="hover:opacity-70">Cómo trabajamos</a>
            {urlInversion && <a href={urlInversion} target="_blank" rel="noopener noreferrer" className="hover:opacity-70">Invertir</a>}
          </nav>
        </div>
        <h1 className="mt-6 max-w-[460px] text-[28px] sm:text-[36px] leading-[1.02] tracking-[-0.02em]" style={{ color: C.pino }}>
          Construimos espacios para descansar, vivir o abrir tu negocio.
        </h1>
      </header>

      {/* Filtro en celular (en escritorio va en la barra flotante) */}
      <div className="lg:hidden mt-8 px-4 flex gap-2 overflow-x-auto">
        {tipos.map(t => (
          <button key={t} onClick={() => setFiltro(t)} className="shrink-0 rounded-full border px-4 py-1.5 text-[14px] font-normal"
            style={filtro === t ? { background: C.carbon, color: C.blanco, borderColor: C.carbon } : { borderColor: C.carbon }}>{t}</button>
        ))}
      </div>

      {/* Collage escalonado de proyectos */}
      <section id="proyectos" className="px-4 sm:px-8 pt-8 lg:pt-0 scroll-mt-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-x-3 gap-y-16 lg:gap-y-0">
          {visibles.map((p, k) => {
            const n = construidos.indexOf(p) + 1
            return (
              <figure key={p.slug} className={`${LUGAR[k % 4]} ${k % 2 ? 'ml-10' : 'mr-10'} lg:ml-0 lg:mr-0 lg:mb-24`}>
                <button onClick={() => abrir(p)} className={`block w-full overflow-hidden rounded-tl-[80px] ${PROPORCION[k % 4]}`} aria-label={`Ver fotos de ${p.nombre}`}>
                  <img src={imagenDe(portadaDe(p))} alt={p.nombre} loading={k < 2 ? 'eager' : 'lazy'} className="h-full w-full object-cover transition-transform duration-[1200ms] hover:scale-[1.03]" />
                </button>
                <figcaption className="mt-3 px-1 sm:px-5">
                  <p className="flex items-baseline gap-3">
                    <span className={meta}>N.º {String(n).padStart(2, '0')}</span>
                    <span className="text-[19px] sm:text-[21px] leading-[1.2]" style={serif}>{pie(p)}</span>
                  </p>
                  <p className="mt-1 text-[15px] leading-[1.45] opacity-75 max-w-md">{p.descripcion}{p.operando ? ' Ya recibe huéspedes.' : ''}</p>
                  <a href={enlaceWa(`Hola, me interesa un proyecto como «${p.nombre}».`)} target="_blank" rel="noopener noreferrer"
                    className="mt-3 inline-flex items-center gap-1.5 rounded-[12px] px-4 py-2 text-[15px] font-normal text-white hover:opacity-90" style={{ background: C.carbon }}>
                    Quiero uno así <ArrowRight size={15} />
                  </a>
                </figcaption>
              </figure>
            )
          })}
        </div>
      </section>

      {/* Texto + imagen */}
      <section className="px-4 sm:px-8 pt-32 grid gap-10 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-6">
          <h2 className="text-[32px] sm:text-[40px] leading-[1.02] tracking-[-0.01em]" style={serif}>¿No sabes cuál se parece al tuyo? Cuéntanos tu idea en un minuto.</h2>
          <p className="mt-6 max-w-xl text-[17px] leading-[1.4] font-normal">
            Dinos qué quieres construir, dónde está tu terreno y cuánto quieres invertir. Te respondemos con los proyectos que más se parecen y una cotización.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href={waGeneral} target="_blank" rel="noopener noreferrer" className={`${pastilla} text-white`} style={{ background: C.carbon }}>Escríbenos <ArrowRight size={17} /></a>
            {modelos.length > 0 && <a href="#modelos" className={`${pastilla} border`} style={{ borderColor: C.carbon }}>Ver modelos listos <ArrowRight size={17} /></a>}
          </div>
        </div>
        {construidos[3] && (
          <button onClick={() => abrir(construidos[3])} className="lg:col-start-8 lg:col-span-5 overflow-hidden bg-white p-4 sm:p-6">
            <img src={imagenDe(fotoN(construidos[3], 4))} alt={construidos[3].nombre} loading="lazy" className="w-full aspect-[5/4] object-cover" />
          </button>
        )}
      </section>

      {/* Tarjeta blanca para inversionistas */}
      {urlInversion && (
        <section className="px-4 sm:px-8 pt-28">
          <div className="rounded-[40px] bg-white px-6 py-12 sm:px-16 sm:py-20 grid gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7">
              <h2 className="text-[30px] sm:text-[40px] leading-[1.02]" style={serif}>¿Tienes capital o un terreno parado? Hagamos que te genere renta cada mes.</h2>
              <a href={urlInversion} target="_blank" rel="noopener noreferrer" className={`${pastilla} mt-8 text-white`} style={{ background: C.carbon }}>Ver cómo invertir <ArrowRight size={17} /></a>
            </div>
            {construidos[0] && (
              <img src={imagenDe(fotoN(construidos[0], 3))} alt="" loading="lazy" className="lg:col-start-9 lg:col-span-4 w-full aspect-square object-cover rounded-tl-[80px]" />
            )}
          </div>
        </section>
      )}

      {/* Modelos listos, al estilo «del diario» */}
      {modelos.length > 0 && (
        <section id="modelos" className="pt-28 scroll-mt-6">
          <h2 className="px-4 sm:px-8 text-[32px] sm:text-[40px] tracking-[-0.02em]">Modelos listos para construir</h2>
          <div className="mt-8 grid gap-1 sm:grid-cols-2">
            {modelos.map(p => (
              <article key={p.slug} className="relative">
                <button onClick={() => abrir(p)} className="block w-full aspect-[4/5] sm:aspect-[5/6] overflow-hidden" aria-label={`Ver fotos de ${p.nombre}`}>
                  <img src={imagenDe(portadaDe(p))} alt={p.nombre} loading="lazy" className="h-full w-full object-cover" />
                </button>
                <div className="absolute left-4 bottom-4 right-4 sm:right-auto sm:max-w-[360px] rounded-[16px] bg-white p-5">
                  <p className={meta}>{p.lugar}</p>
                  <h3 className="mt-2 text-[28px] sm:text-[34px] leading-[1.02]" style={serif}>{p.nombre}</h3>
                  <p className="mt-2 text-[15px] leading-[1.4] opacity-75">{p.descripcion}</p>
                  <div className="mt-4 flex items-center justify-between gap-3">
                    {p.precio ? <span className="text-[22px] tracking-[-0.02em]">{usd(p.precio)}</span> : <span />}
                    <a href={enlaceWa(`Hola, me interesa el modelo «${p.nombre}».`)} target="_blank" rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-[12px] px-4 py-2 text-[15px] font-normal text-white" style={{ background: C.carbon }}>
                      Quiero uno así <ArrowRight size={15} />
                    </a>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Cómo trabajamos */}
      <section id="como" className="px-4 sm:px-8 pt-28 scroll-mt-6">
        <h2 className="text-[32px] sm:text-[40px] tracking-[-0.02em]">Cómo trabajamos</h2>
        <ol className="mt-10 grid gap-10 sm:grid-cols-3">
          {[
            ['Nos cuentas tu idea', 'Terreno, uso y presupuesto. Si aún no tienes terreno, también te ayudamos.'],
            ['Diseño y cotización', 'Te mostramos el diseño y la cotización antes de empezar la obra.'],
            ['Construimos y entregamos', 'Fabricamos el módulo, lo instalamos en tu terreno y te lo entregamos terminado.'],
          ].map(([t, d], k) => (
            <li key={t} className="border-t pt-5" style={{ borderColor: C.carbon }}>
              <span className={meta}>Paso {k + 1}</span>
              <h3 className="mt-3 text-[26px] leading-[1.07]" style={serif}>{t}</h3>
              <p className="mt-2 text-[16px] leading-[1.45] font-normal opacity-80">{d}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Pie con la marca enorme */}
      <footer className="mt-32 px-4 sm:px-8 pb-40 lg:pb-36 grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-5 leading-[0.78] tracking-[-0.05em] text-[42vw] sm:text-[220px] lg:text-[260px]" style={{ ...marcaFuente, color: C.pino }}>{EMPRESA.marca}</div>
        <div className="lg:col-span-7 grid gap-10 sm:grid-cols-2 content-start">
          <p className="text-[28px] leading-[1.1] sm:col-span-2" style={serif}>¿Cuál es el tuyo? Escríbenos y te respondemos con una propuesta.</p>
          <div>
            <a href={waGeneral} target="_blank" rel="noopener noreferrer" className={pastilla} style={{ background: C.cielo, color: '#1a5b86' }}>Escribir por WhatsApp <ArrowRight size={17} /></a>
          </div>
          <div className="grid grid-cols-2 gap-6 sm:col-span-2 text-[15px] font-normal">
            <div>
              <p className={`${meta} opacity-70`}>Contacto</p>
              <p className="mt-3">{EMPRESA.telefonoVisible}</p>
              <p className="mt-1">{EMPRESA.ciudad}</p>
              <p className="mt-1">{EMPRESA.sitio}</p>
            </div>
            <div>
              <p className={`${meta} opacity-70`}>Proyectos</p>
              <ul className="mt-3 space-y-1">
                {PROYECTOS.map(p => <li key={p.slug}><button onClick={() => abrir(p)} className="hover:opacity-70 text-left">{p.nombre}</button></li>)}
              </ul>
            </div>
          </div>
          <p className="text-[12px] font-normal opacity-60 sm:col-span-2">© {EMPRESA.nombre}</p>
        </div>
      </footer>

      {/* Barra caléndula flotante: filtro + cotizar (escritorio) */}
      <div className="hidden lg:flex fixed bottom-8 left-1/2 -translate-x-1/2 z-40 w-[min(1000px,calc(100vw-64px))] items-center gap-6 rounded-[32px] px-12 py-6" style={{ background: C.calendula }}>
        <label className="flex-1 min-w-0">
          <span className="block text-[12px] font-normal uppercase">Tipo de proyecto</span>
          <select value={filtro} onChange={e => { setFiltro(e.target.value); document.getElementById('proyectos')?.scrollIntoView({ behavior: 'smooth' }) }}
            className="mt-1 w-full appearance-none bg-transparent border-b pb-1 text-[22px] font-normal outline-none cursor-pointer" style={{ borderColor: C.carbon }}>
            {tipos.map(t => <option key={t} value={t}>{t === 'Todos' ? 'Todos los proyectos' : t}</option>)}
          </select>
        </label>
        <div className="flex-1 min-w-0">
          <span className="block text-[12px] font-normal uppercase">Mostrando</span>
          <p className="mt-1 border-b pb-1 text-[22px] font-normal" style={{ borderColor: C.carbon }}>{visibles.length} {visibles.length === 1 ? 'proyecto' : 'proyectos'}</p>
        </div>
        <a href={waGeneral} target="_blank" rel="noopener noreferrer" className="shrink-0 rounded-[16px] px-6 py-3 text-[20px] font-normal text-white hover:opacity-90" style={{ background: C.carbon }}>
          Cotizar
        </a>
      </div>

      {/* Botón caléndula fijo (celular) */}
      <div className="lg:hidden fixed inset-x-0 bottom-0 z-40 p-4">
        <a href={waGeneral} target="_blank" rel="noopener noreferrer" className="flex w-full items-center justify-center rounded-[18px] py-4 text-[20px] font-normal" style={{ background: C.calendula, color: C.carbon }}>
          Cotizar mi proyecto
        </a>
      </div>

      {/* Visor del proyecto */}
      {abierto && medio && (
        <div className="fixed inset-0 z-50 flex flex-col" style={{ background: 'rgba(35,33,44,.97)' }} onClick={() => setAbierto(null)}>
          <div className="flex items-center justify-between gap-3 p-4 sm:px-8 text-white" onClick={e => e.stopPropagation()}>
            <p className="min-w-0 truncate text-[20px] sm:text-[24px]" style={serif}>{abierto.p.nombre}, {abierto.p.lugar}. <span className="opacity-60">{abierto.i + 1}/{abierto.p.medios.length}</span></p>
            <button onClick={() => setAbierto(null)} aria-label="Cerrar" className="rounded-full bg-white/10 p-2.5 hover:bg-white/20"><X size={20} /></button>
          </div>
          <div className="relative flex flex-1 items-center justify-center px-2 min-h-0" onClick={e => e.stopPropagation()}>
            {medio.tipo === 'video'
              ? <video key={medio.archivo} src={medio.archivo} poster={medio.poster} controls autoPlay muted playsInline loop className="max-h-full max-w-full" />
              : <img key={medio.archivo} src={medio.archivo} alt={abierto.p.nombre} className="max-h-full max-w-full object-contain" />}
            {abierto.p.medios.length > 1 && (<>
              <button onClick={() => mover(-1)} aria-label="Anterior" className="absolute left-2 rounded-full bg-white p-3" style={{ color: C.carbon }}><ChevronLeft size={22} /></button>
              <button onClick={() => mover(1)} aria-label="Siguiente" className="absolute right-2 rounded-full bg-white p-3" style={{ color: C.carbon }}><ChevronRight size={22} /></button>
            </>)}
          </div>
          <div className="px-4 pt-3 pb-5" onClick={e => e.stopPropagation()}>
            <div className="flex gap-2 overflow-x-auto pb-4 justify-start sm:justify-center">
              {abierto.p.medios.map((m, k) => (
                <button key={m.archivo} onClick={() => setAbierto({ p: abierto.p, i: k })}
                  className={`relative h-14 w-14 shrink-0 overflow-hidden rounded-[10px] border-2 ${k === abierto.i ? 'border-white' : 'border-transparent opacity-50 hover:opacity-100'}`}>
                  <img src={imagenDe(m)} alt="" loading="lazy" className="h-full w-full object-cover" />
                  {m.tipo === 'video' && <Play size={16} className="absolute inset-0 m-auto text-white" />}
                </button>
              ))}
            </div>
            <div className="flex justify-center">
              <a href={enlaceWa(`Hola, me interesa un proyecto como «${abierto.p.nombre}».`)} target="_blank" rel="noopener noreferrer"
                className={pastilla} style={{ background: C.calendula, color: C.carbon }}>
                Quiero uno así <ArrowRight size={17} />
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
