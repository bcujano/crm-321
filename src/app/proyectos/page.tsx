'use client'

// Galería pública de proyectos construidos. Los proyectos y sus fotos viven en src/data/galeria-proyectos.json
// (medios optimizados en public/proyectos/<proyecto>/). Otra empresa cambia ese archivo, no este código.
// Composición y movimiento medidos sobre la referencia (raus.life): entrada escalonada (marca → menú → titular →
// círculo caléndula que se estira hasta ser la barra → fotos que suben → franja que baja), collage en dos columnas
// con parallax (izquierda más lenta, derecha más rápida), marcos 72/4/4/4 px, fotos que aparecen con fundido.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, ChevronLeft, ChevronRight, ChevronsUpDown, Play, X } from 'lucide-react'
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
const fotoN = (p: Proyecto, n: number) => p.medios.filter(m => m.tipo === 'foto')[n] || portadaDe(p)
// Pie de foto: «Nombre, Lugar.» sin repetir el lugar cuando ya está en el nombre.
const pie = (p: Proyecto) => { const l = p.lugar.split(',')[0].trim(); return p.nombre.toLowerCase().includes(l.toLowerCase()) ? `${p.nombre}.` : `${p.nombre}, ${l}.` }

const C = { pino: '#006434', calendula: '#fcbd1c', cielo: '#a6dfff', brasa: '#dd5000', carbon: '#23212c', papel: '#fdf8ec' }
const serif = { fontFamily: 'var(--font-newsreader), Georgia, serif', fontWeight: 300 }
const marcaFuente = { fontFamily: 'var(--font-bricolage), var(--font-inter), sans-serif', fontWeight: 800 }
const MARCO = 'rounded-[72px_4px_4px_4px]'
const ESTILOS = `
.p321{--curva:cubic-bezier(.2,.7,.2,1)}
.p321 .foto img{opacity:0;transition:opacity .5s cubic-bezier(.4,0,.2,1),transform 1.4s var(--curva)}
.p321 .foto img.lista{opacity:1}
.p321 .foto:hover img{transform:scale(1.035)}
.p321 [data-revelar]{opacity:0;transform:translateY(32px);transition:opacity 1s var(--curva),transform 1s var(--curva)}
.p321 [data-revelar].visto{opacity:1;transform:none}
.p321 .boton{transition:background-color .2s,color .2s,opacity .2s}
.p321 .boton svg{transition:transform .25s var(--curva)}
.p321 .boton:hover svg{transform:translateX(4px)}
@keyframes p321-aparece{from{opacity:0}to{opacity:1}}
@keyframes p321-sube{from{opacity:0;transform:translateY(56px)}to{opacity:1;transform:none}}
@keyframes p321-estira{0%{width:64px;opacity:0}20%{width:64px;opacity:1}100%{width:var(--ancho)}}
@keyframes p321-baja{from{max-height:0}to{max-height:80px}}
.p321 .e-marca{animation:p321-aparece .5s ease both}
.p321 .e-menu{animation:p321-aparece .5s ease .3s both}
.p321 .e-titulo{animation:p321-aparece .6s ease .55s both}
.p321 .e-barra{animation:p321-estira .9s cubic-bezier(.65,0,.35,1) .85s both}
.p321 .e-barra-dentro{animation:p321-aparece .35s ease 1.6s both}
.p321 .e-fotos{animation:p321-sube 1s var(--curva) 1.25s both}
.p321 .e-aviso{overflow:hidden;animation:p321-baja .6s var(--curva) 1.9s both}
@media (prefers-reduced-motion:reduce){
  .p321 *{animation:none!important}
  .p321 [data-revelar]{opacity:1;transform:none}
  .p321 .foto img{opacity:1}
}`

/** Foto que entra con fundido cuando termina de cargar (como en la referencia). */
function Foto({ src, alt, className = '', prioridad = false }: { src: string; alt: string; className?: string; prioridad?: boolean }) {
  const ref = useRef<HTMLImageElement>(null)
  const [lista, setLista] = useState(false)
  useEffect(() => { if (ref.current?.complete) setLista(true) }, [])
  return <img ref={ref} src={src} alt={alt} loading={prioridad ? 'eager' : 'lazy'} fetchPriority={prioridad ? 'high' : 'auto'} onLoad={() => setLista(true)}
    className={`h-full w-full object-cover ${lista ? 'lista' : ''} ${className}`} />
}

/** Proyecto del collage: foto con marco 72/4/4/4 y pie de foto «Proyecto 01 · Nombre, lugar.». */
function Tarjeta({ p, n, prioridad, onAbrir }: { p: Proyecto; n: number; prioridad: boolean; onAbrir: (p: Proyecto) => void }) {
  return (
    <figure>
      <button onClick={() => onAbrir(p)} className={`foto block w-full aspect-[6/7] overflow-hidden ${MARCO}`} style={{ background: '#efe7d6' }} aria-label={`Ver fotos de ${p.nombre}`}>
        <Foto src={imagenDe(portadaDe(p))} alt={p.nombre} prioridad={prioridad} />
      </button>
      <figcaption className="mt-4 px-5 flex flex-wrap items-baseline gap-x-3 gap-y-2" data-revelar>
        <span className="text-[13px] font-normal uppercase">Proyecto {String(n).padStart(2, '0')}</span>
        <span className="text-[21px] leading-[1.2]" style={serif}>{pie(p)}</span>
        <a href={enlaceWa(`Hola, me interesa un proyecto como «${p.nombre}».`)} target="_blank" rel="noopener noreferrer"
          className="boton ml-auto inline-flex items-center gap-1.5 rounded-[12px] px-3.5 py-1.5 text-[14px] font-normal text-white" style={{ background: C.carbon }}>
          Quiero uno así <ArrowRight size={14} />
        </a>
      </figcaption>
    </figure>
  )
}

export default function GaleriaProyectos() {
  const [filtro, setFiltro] = useState('Todos')
  const [abierto, setAbierto] = useState<{ p: Proyecto; i: number } | null>(null)
  const [aviso, setAviso] = useState(true)
  const izq = useRef<HTMLDivElement>(null)
  const der = useRef<HTMLDivElement>(null)

  const construidos = useMemo(() => PROYECTOS.filter(p => p.categoria !== MODELOS), [])
  const modelos = PROYECTOS.filter(p => p.categoria === MODELOS)
  const tipos = useMemo(() => ['Todos', ...Array.from(new Set(construidos.map(p => p.categoria)))], [construidos])
  const visibles = construidos.filter(p => filtro === 'Todos' || p.categoria === filtro)
  const operando = construidos.filter(p => p.operando).length
  const urlInversion = inversionUrl()

  const abrir = (p: Proyecto) => setAbierto({ p, i: Math.max(0, p.medios.indexOf(portadaDe(p))) })
  const mover = useCallback((d: number) => setAbierto(a => (a ? { p: a.p, i: (a.i + d + a.p.medios.length) % a.p.medios.length } : a)), [])

  // Parallax del collage: la columna izquierda baja respecto al scroll (va más lenta) y la derecha sube (va más rápida).
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let raf = 0
    const pintar = () => {
      raf = 0
      const escritorio = window.innerWidth >= 1024
      const y = window.scrollY
      if (izq.current) izq.current.style.transform = escritorio ? `translate3d(0, ${(y * 0.12).toFixed(1)}px, 0)` : ''
      if (der.current) der.current.style.transform = escritorio ? `translate3d(0, ${(-y * 0.1).toFixed(1)}px, 0)` : ''
    }
    const pedir = () => { if (!raf) raf = requestAnimationFrame(pintar) }
    pintar()
    window.addEventListener('scroll', pedir, { passive: true })
    window.addEventListener('resize', pedir)
    return () => { window.removeEventListener('scroll', pedir); window.removeEventListener('resize', pedir); if (raf) cancelAnimationFrame(raf) }
  }, [])

  // Textos que aparecen al entrar en pantalla.
  useEffect(() => {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visto'); io.unobserve(e.target) } }), { rootMargin: '0px 0px -12% 0px' })
    document.querySelectorAll('.p321 [data-revelar]:not(.visto)').forEach(e => io.observe(e))
    return () => io.disconnect()
  }, [filtro])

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
  const colIzq = visibles.filter((_, k) => k % 2 === 0)
  const colDer = visibles.filter((_, k) => k % 2 === 1)

  return (
    <div className="p321 min-h-screen font-light tracking-[-0.01em] overflow-x-clip" style={{ background: C.papel, color: C.carbon }}>
      <style>{ESTILOS}</style>

      {/* Franja de aviso: baja al final de la entrada */}
      {aviso && (
        <div className="e-aviso" style={{ background: C.cielo }}>
          <div className="relative flex items-center justify-center gap-3 px-10 py-2.5 text-[14px] sm:text-[17px] font-normal" style={{ color: C.brasa }}>
            <span>{operando > 0 ? `${operando} de nuestros proyectos ya reciben huéspedes.` : 'Proyectos construidos en Ecuador.'}</span>
            {urlInversion && (
              <a href={urlInversion} target="_blank" rel="noopener noreferrer" className="boton shrink-0 inline-flex items-center gap-1.5 rounded-[10px] px-3 py-1 text-white" style={{ background: C.brasa }}>
                Invertir <ArrowRight size={15} />
              </a>
            )}
            <button onClick={() => setAviso(false)} aria-label="Cerrar aviso" className="absolute right-4 opacity-70 hover:opacity-100"><X size={16} /></button>
          </div>
        </div>
      )}

      {/* Cabecera */}
      <header className="px-4 sm:px-8 pt-6">
        <div className="flex items-start justify-between gap-6">
          <a href="#" aria-label={EMPRESA.nombre} className="e-marca leading-[0.8] tracking-[-0.04em] text-[112px] sm:text-[150px]" style={{ ...marcaFuente, color: C.pino }}>{EMPRESA.marca}</a>
          <nav className="e-menu hidden md:flex flex-wrap justify-end gap-x-6 gap-y-1 pt-2 text-[20px] font-normal">
            <a href="#proyectos" className="hover:opacity-60 transition-opacity">Proyectos</a>
            {modelos.length > 0 && <a href="#modelos" className="hover:opacity-60 transition-opacity">Modelos listos</a>}
            <a href="#como" className="hover:opacity-60 transition-opacity">Cómo trabajamos</a>
            {urlInversion && <a href={urlInversion} target="_blank" rel="noopener noreferrer" className="hover:opacity-60 transition-opacity">Invertir</a>}
          </nav>
        </div>
        <h1 className="e-titulo mt-7 max-w-[440px] text-[30px] sm:text-[36px] leading-[1] tracking-[-0.02em]" style={{ color: C.pino }}>
          Construimos espacios para descansar, vivir o abrir tu negocio.
        </h1>
      </header>

      {/* Filtro en celular (en escritorio va en la barra) */}
      <div className="e-titulo lg:hidden mt-8 px-4 flex gap-2 overflow-x-auto">
        {tipos.map(t => (
          <button key={t} onClick={() => setFiltro(t)} className="boton shrink-0 rounded-full border px-4 py-1.5 text-[14px] font-normal"
            style={filtro === t ? { background: C.carbon, color: '#fff', borderColor: C.carbon } : { borderColor: C.carbon }}>{t}</button>
        ))}
      </div>

      {/* Collage en dos columnas con parallax */}
      <section id="proyectos" className="e-fotos px-4 sm:px-8 pt-10 lg:pt-0 lg:pb-[420px] scroll-mt-6">
        <div className="lg:hidden space-y-20">
          {visibles.map(p => <Tarjeta key={p.slug} p={p} n={construidos.indexOf(p) + 1} prioridad={construidos.indexOf(p) < 1} onAbrir={abrir} />)}
        </div>
        <div className="hidden lg:grid lg:grid-cols-12 lg:gap-x-3">
          <div ref={izq} className="lg:col-start-3 lg:col-span-5 lg:mt-[180px] space-y-20 lg:space-y-[200px] will-change-transform">
            {colIzq.map(p => <Tarjeta key={p.slug} p={p} n={construidos.indexOf(p) + 1} prioridad={construidos.indexOf(p) < 2} onAbrir={abrir} />)}
          </div>
          <div ref={der} className="lg:col-start-8 lg:col-span-5 space-y-20 lg:space-y-[200px] will-change-transform">
            {colDer.map(p => <Tarjeta key={p.slug} p={p} n={construidos.indexOf(p) + 1} prioridad={construidos.indexOf(p) < 2} onAbrir={abrir} />)}
          </div>
        </div>
      </section>

      {/* Texto + imagen */}
      <section className="px-4 sm:px-8 pt-36 lg:pt-12 grid gap-12 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-6" data-revelar>
          <h2 className="text-[34px] sm:text-[42px] leading-[1.02] tracking-[-0.01em]" style={serif}>¿No sabes cuál se parece al tuyo? Cuéntanos tu idea en un minuto.</h2>
          <p className="mt-6 max-w-[560px] text-[17px] leading-[1.35] font-normal">
            Dinos qué quieres construir, dónde está tu terreno y cuánto quieres invertir. Te respondemos con los proyectos que más se parecen y una cotización.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <a href={waGeneral} target="_blank" rel="noopener noreferrer" className="boton inline-flex items-center gap-2 rounded-[14px] px-5 py-3 text-[19px] font-normal text-white" style={{ background: C.carbon }}>Escríbenos <ArrowRight size={18} /></a>
            {modelos.length > 0 && <a href="#modelos" className="boton inline-flex items-center gap-2 rounded-[14px] border px-5 py-3 text-[19px] font-normal hover:bg-black/5" style={{ borderColor: C.carbon }}>Ver modelos listos <ArrowRight size={18} /></a>}
          </div>
        </div>
        {construidos[3] && (
          <button onClick={() => abrir(construidos[3])} className="foto lg:col-start-8 lg:col-span-5 bg-white p-5 sm:p-7 rounded-[4px]" data-revelar>
            <span className="block aspect-[11/10] overflow-hidden"><Foto src={imagenDe(fotoN(construidos[3], 4))} alt={construidos[3].nombre} /></span>
          </button>
        )}
      </section>

      {/* Tarjeta blanca para inversionistas */}
      {urlInversion && (
        <section className="px-4 sm:px-8 pt-36">
          <div className="rounded-[40px] bg-white px-6 py-14 sm:px-24 sm:py-28 grid gap-12 lg:grid-cols-12 lg:items-center" data-revelar>
            <div className="lg:col-span-7">
              <h2 className="text-[32px] sm:text-[40px] leading-[1.02]" style={serif}>¿Tienes capital o un terreno parado? Hagamos que te genere renta cada mes.</h2>
              <a href={urlInversion} target="_blank" rel="noopener noreferrer" className="boton mt-9 inline-flex items-center gap-2 rounded-[14px] px-5 py-3 text-[19px] font-normal text-white" style={{ background: C.carbon }}>Ver cómo invertir <ArrowRight size={18} /></a>
            </div>
            {construidos[0] && (
              <div className={`foto lg:col-start-9 lg:col-span-4 aspect-square overflow-hidden ${MARCO}`}><Foto src={imagenDe(fotoN(construidos[0], 3))} alt="" /></div>
            )}
          </div>
        </section>
      )}

      {/* Modelos listos, al estilo «del diario» */}
      {modelos.length > 0 && (
        <section id="modelos" className="pt-36 scroll-mt-6">
          <h2 className="px-4 sm:px-8 text-[34px] sm:text-[40px] tracking-[-0.02em]" data-revelar>Modelos listos para construir</h2>
          <div className="mt-10 grid gap-1 sm:grid-cols-2 lg:grid-cols-3">
            {[...modelos, null].map((p, k) => {
              const ref = p || construidos[1]
              if (!ref) return null
              return (
                <article key={p ? p.slug : 'a-medida'} className="foto relative overflow-hidden">
                  <button onClick={() => (p ? abrir(p) : abrir(ref))} className="block w-full aspect-[464/603] overflow-hidden" aria-label={`Ver fotos de ${ref.nombre}`}>
                    <Foto src={imagenDe(p ? portadaDe(p) : fotoN(ref, 2))} alt={ref.nombre} />
                  </button>
                  <div className="absolute left-4 right-4 bottom-4 sm:right-auto sm:max-w-[330px] rounded-[16px] bg-white p-5" data-revelar style={{ transitionDelay: `${k * 120}ms` }}>
                    <p className="text-[13px] font-normal uppercase">{p ? (p.precio ? `Desde ${usd(p.precio)}` : 'Modelo listo') : 'A tu medida'}</p>
                    <h3 className="mt-2 text-[30px] sm:text-[34px] leading-[1.02]" style={serif}>{p ? p.nombre : 'Diseñamos el tuyo desde cero'}</h3>
                    <a href={enlaceWa(p ? `Hola, me interesa el modelo «${p.nombre}».` : 'Hola, quiero diseñar un proyecto a mi medida.')} target="_blank" rel="noopener noreferrer"
                      className="boton mt-4 inline-flex items-center gap-1.5 rounded-[12px] px-3.5 py-1.5 text-[14px] font-normal text-white" style={{ background: C.carbon }}>
                      Quiero uno así <ArrowRight size={14} />
                    </a>
                  </div>
                </article>
              )
            })}
          </div>
        </section>
      )}

      {/* Cómo trabajamos */}
      <section id="como" className="px-4 sm:px-8 pt-36 scroll-mt-6">
        <h2 className="text-[34px] sm:text-[40px] tracking-[-0.02em]" data-revelar>Cómo trabajamos</h2>
        <ol className="mt-12 grid gap-12 sm:grid-cols-3">
          {[
            ['Nos cuentas tu idea', 'Terreno, uso y presupuesto. Si aún no tienes terreno, también te ayudamos.'],
            ['Diseño y cotización', 'Te mostramos el diseño y la cotización antes de empezar la obra.'],
            ['Construimos y entregamos', 'Fabricamos el módulo, lo instalamos en tu terreno y te lo entregamos terminado.'],
          ].map(([t, d], k) => (
            <li key={t} className="border-t pt-6" style={{ borderColor: 'rgba(35,33,44,.25)', transitionDelay: `${k * 120}ms` }} data-revelar>
              <span className="text-[13px] font-normal uppercase">Paso {k + 1}</span>
              <h3 className="mt-3 text-[28px] leading-[1.07]" style={serif}>{t}</h3>
              <p className="mt-3 text-[16px] leading-[1.45] font-normal opacity-80">{d}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Pie con la marca enorme */}
      <footer className="mt-40 px-4 sm:px-8 pb-40 lg:pb-40 grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-5 leading-[0.78] tracking-[-0.05em] text-[40vw] sm:text-[220px] lg:text-[250px]" style={{ ...marcaFuente, color: C.pino }}>{EMPRESA.marca}</div>
        <div className="lg:col-span-7 grid gap-10 sm:grid-cols-2 content-start">
          <p className="text-[28px] leading-[1.1]" style={serif}>¿Cuál es el tuyo? Escríbenos y te respondemos con una propuesta.</p>
          <div>
            <a href={waGeneral} target="_blank" rel="noopener noreferrer" className="boton inline-flex items-center gap-2 rounded-[12px] px-4 py-2.5 text-[17px] font-normal" style={{ background: C.cielo, color: '#1a5b86' }}>Escribir por WhatsApp <ArrowRight size={16} /></a>
          </div>
          <div className="grid grid-cols-2 gap-6 sm:col-span-2 text-[15px] font-normal">
            <div>
              <p className="text-[12px] uppercase opacity-70">Contacto</p>
              <p className="mt-3">{EMPRESA.telefonoVisible}</p>
              <p className="mt-1">{EMPRESA.ciudad}</p>
              <p className="mt-1">{EMPRESA.sitio}</p>
            </div>
            <div>
              <p className="text-[12px] uppercase opacity-70">Proyectos</p>
              <ul className="mt-3 space-y-1">
                {PROYECTOS.map(p => <li key={p.slug}><button onClick={() => abrir(p)} className="hover:opacity-60 transition-opacity text-left">{p.nombre}</button></li>)}
              </ul>
            </div>
          </div>
          <p className="text-[12px] font-normal opacity-60 sm:col-span-2">© {EMPRESA.nombre}</p>
        </div>
      </footer>

      {/* Barra caléndula (escritorio): nace como círculo y se estira */}
      <div className="hidden lg:block fixed bottom-8 z-40" style={{ left: 'calc(50% - min(500px, 50vw - 32px))' }}>
        <div className="e-barra overflow-hidden rounded-[32px]" style={{ background: C.calendula, ['--ancho' as string]: 'min(1000px, calc(100vw - 64px))', width: 'min(1000px, calc(100vw - 64px))' }}>
          <div className="e-barra-dentro flex items-center gap-6 px-12 py-6" style={{ width: 'min(1000px, calc(100vw - 64px))' }}>
            <label className="flex-1 min-w-0">
              <span className="block text-[12px] font-normal uppercase">Tipo de proyecto</span>
              <span className="relative mt-1 flex items-center border-b" style={{ borderColor: C.carbon }}>
                <select value={filtro} onChange={e => { setFiltro(e.target.value); document.getElementById('proyectos')?.scrollIntoView({ behavior: 'smooth' }) }}
                  className="w-full appearance-none bg-transparent pb-1 pr-6 text-[22px] font-normal outline-none cursor-pointer">
                  {tipos.map(t => <option key={t} value={t}>{t === 'Todos' ? 'Todos los proyectos' : t}</option>)}
                </select>
                <ChevronsUpDown size={16} className="pointer-events-none absolute right-0" />
              </span>
            </label>
            <label className="flex-1 min-w-0">
              <span className="block text-[12px] font-normal uppercase">Ver un proyecto</span>
              <span className="relative mt-1 flex items-center border-b" style={{ borderColor: C.carbon }}>
                <select value="" onChange={e => { const p = PROYECTOS.find(x => x.slug === e.target.value); if (p) abrir(p) }}
                  className="w-full appearance-none bg-transparent pb-1 pr-6 text-[22px] font-normal outline-none cursor-pointer">
                  <option value="" disabled>Elegir…</option>
                  {PROYECTOS.map(p => <option key={p.slug} value={p.slug}>{p.nombre}</option>)}
                </select>
                <ChevronsUpDown size={16} className="pointer-events-none absolute right-0" />
              </span>
            </label>
            <a href={waGeneral} target="_blank" rel="noopener noreferrer" className="boton shrink-0 rounded-[16px] px-6 py-3 text-[20px] font-normal text-white hover:opacity-90" style={{ background: C.carbon }}>
              Cotizar
            </a>
          </div>
        </div>
      </div>

      {/* Botón caléndula fijo (celular): también nace como círculo */}
      <div className="lg:hidden fixed left-4 bottom-4 z-40">
        <a href={waGeneral} target="_blank" rel="noopener noreferrer" className="e-barra flex h-16 items-center justify-center overflow-hidden rounded-[18px] text-[20px] font-normal whitespace-nowrap"
          style={{ background: C.calendula, color: C.carbon, ['--ancho' as string]: 'min(300px, calc(100vw - 32px))', width: 'min(300px, calc(100vw - 32px))' }}>
          <span className="e-barra-dentro">Cotizar mi proyecto</span>
        </a>
      </div>

      {/* Visor del proyecto */}
      {abierto && medio && (
        <div className="fixed inset-0 z-50 flex flex-col" style={{ background: 'rgba(35,33,44,.97)', animation: 'p321-aparece .3s ease both' }} onClick={() => setAbierto(null)}>
          <div className="flex items-start justify-between gap-3 p-4 sm:px-8 text-white" onClick={e => e.stopPropagation()}>
            <div className="min-w-0">
              <p className="text-[22px] sm:text-[26px] leading-[1.1]" style={serif}>{abierto.p.nombre}, {abierto.p.lugar}.</p>
              <p className="mt-1 max-w-2xl text-[14px] font-normal text-white/60">{abierto.p.descripcion} · {abierto.i + 1}/{abierto.p.medios.length}</p>
            </div>
            <button onClick={() => setAbierto(null)} aria-label="Cerrar" className="rounded-full bg-white/10 p-2.5 hover:bg-white/20"><X size={20} /></button>
          </div>
          <div className="relative flex flex-1 items-center justify-center px-2 min-h-0" onClick={e => e.stopPropagation()}>
            {medio.tipo === 'video'
              ? <video key={medio.archivo} src={medio.archivo} poster={medio.poster} controls autoPlay muted playsInline loop className="max-h-full max-w-full rounded-[4px]" />
              : <img key={medio.archivo} src={medio.archivo} alt={abierto.p.nombre} className="max-h-full max-w-full object-contain rounded-[4px]" style={{ animation: 'p321-aparece .4s ease both' }} />}
            {abierto.p.medios.length > 1 && (<>
              <button onClick={() => mover(-1)} aria-label="Anterior" className="absolute left-2 rounded-full bg-white p-3" style={{ color: C.carbon }}><ChevronLeft size={22} /></button>
              <button onClick={() => mover(1)} aria-label="Siguiente" className="absolute right-2 rounded-full bg-white p-3" style={{ color: C.carbon }}><ChevronRight size={22} /></button>
            </>)}
          </div>
          <div className="px-4 pt-3 pb-5" onClick={e => e.stopPropagation()}>
            <div className="flex gap-2 overflow-x-auto pb-4 justify-start sm:justify-center">
              {abierto.p.medios.map((m, k) => (
                <button key={m.archivo} onClick={() => setAbierto({ p: abierto.p, i: k })}
                  className={`relative h-14 w-14 shrink-0 overflow-hidden rounded-[4px] border-2 transition-opacity ${k === abierto.i ? 'border-white' : 'border-transparent opacity-50 hover:opacity-100'}`}>
                  <img src={imagenDe(m)} alt="" loading="lazy" className="h-full w-full object-cover" />
                  {m.tipo === 'video' && <Play size={16} className="absolute inset-0 m-auto text-white" />}
                </button>
              ))}
            </div>
            <div className="flex justify-center">
              <a href={enlaceWa(`Hola, me interesa un proyecto como «${abierto.p.nombre}».`)} target="_blank" rel="noopener noreferrer"
                className="boton inline-flex items-center gap-2 rounded-[14px] px-5 py-3 text-[18px] font-normal" style={{ background: C.calendula, color: C.carbon }}>
                Quiero uno así <ArrowRight size={17} />
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
