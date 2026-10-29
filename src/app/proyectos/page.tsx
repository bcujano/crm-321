'use client'

// Galería pública de proyectos construidos. Los proyectos y sus fotos viven en src/data/galeria-proyectos.json
// (medios optimizados en public/proyectos/<proyecto>/). Otra empresa cambia ese archivo, no este código.
// Movimiento (GSAP + Lenis, cargados a demanda; nada se anima si el equipo pide «reducir movimiento»):
//   1. Portada: la grúa baja un contenedor que se abre, gana terraza, pérgola y jacuzzi, anochece y se abre la foto real.
//   2. Franja de palabras que corre y se inclina con la velocidad del scroll, y «321» gigante con un video adentro.
//   3. Carrusel horizontal a pantalla completa (escritorio): cortina sobre cada foto, contador y nombre letra por letra.
//   4. Antes y después que se arrastra.  5. «Arma tu contenedor».  6. Cursor propio y botones imán.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowDown, ArrowRight, ChevronLeft, ChevronRight, Play, X } from 'lucide-react'
import { EMPRESA, inversionUrl, whatsappRedes } from '@/lib/empresa'
import datos from '@/data/galeria-proyectos.json'
import Armado from '@/components/proyectos/Armado'
import AntesDespues, { type Par } from '@/components/proyectos/AntesDespues'
import Calculadora from '@/components/proyectos/Calculadora'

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
const videoDe = (p?: Proyecto) => p?.medios.find(m => m.tipo === 'video')
const porSlug = (s: string) => PROYECTOS.find(p => p.slug === s)

const C = { pino: '#006434', calendula: '#fcbd1c', cielo: '#a6dfff', brasa: '#dd5000', carbon: '#23212c', papel: '#fdf8ec' }
const serif = { fontFamily: 'var(--font-newsreader), Georgia, serif', fontWeight: 300 }
const marcaFuente = { fontFamily: 'var(--font-bricolage), var(--font-inter), sans-serif', fontWeight: 800 }
const MARCO = 'rounded-[72px_4px_4px_4px]'
const PALABRAS = ['Cabañas', 'Glampings', 'Casas', 'Locales', 'Oficinas', 'Hospedaje', 'Terrazas']
const PASOS_ARMADO = ['Llega el contenedor', 'Se abre a la luz', 'Terraza y pérgola', 'Se encienden las luces', 'Listo para vivirlo']

const ESTILOS = `
.p321 [data-carga] [data-letra]{transform:translateY(110%)}
.p321.arm-ini [data-a="contenedor"],.p321.arm-ini [data-a="cable"],.p321.arm-ini [data-a="pergola"],.p321.arm-ini [data-a="deck"],.p321.arm-ini [data-a="jacuzzi"],.p321.arm-ini [data-a="planta"]{visibility:hidden}
.p321 .boton svg{transition:transform .25s cubic-bezier(.2,.7,.2,1)}
.p321 .boton:hover svg{transform:translateX(4px)}
.p321 .zoom img{transition:transform 1.4s cubic-bezier(.2,.7,.2,1)}
.p321 .zoom:hover img{transform:scale(1.04)}
.p321 .flotante{transform:translateY(140%) scale(.6);opacity:0;transition:transform .7s cubic-bezier(.34,1.56,.64,1),opacity .4s}
.p321 .flotante.ver{transform:none;opacity:1}
@media (prefers-reduced-motion:reduce){ .p321 [data-carga] [data-letra]{transform:none} }
@media (hover:hover) and (pointer:fine){ .p321.con-cursor, .p321.con-cursor *{cursor:none!important} }
`

/** Texto partido en letras (cada palabra recorta a sus letras para que suban desde abajo). */
function Letras({ texto, className = '', style }: { texto: string; className?: string; style?: React.CSSProperties }) {
  const palabras = texto.split(' ')
  return (
    <span className={className} style={style} aria-label={texto} role="text">
      {palabras.map((p, i) => (
        <span key={i} aria-hidden="true" className="inline-block overflow-hidden align-bottom pb-[0.1em] -mb-[0.1em]" style={{ marginRight: i < palabras.length - 1 ? '0.26em' : 0 }}>
          {[...p].map((c, j) => <span key={j} data-letra className="inline-block will-change-transform">{c}</span>)}
        </span>
      ))}
    </span>
  )
}

/** Cursor propio: punto que sigue al mouse y círculo que crece con una palabra sobre fotos y controles. */
function Cursor() {
  const punto = useRef<HTMLDivElement>(null)
  const aro = useRef<HTMLDivElement>(null)
  const [etiqueta, setEtiqueta] = useState('')
  useEffect(() => {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    document.querySelector('.p321')?.classList.add('con-cursor')
    let x = innerWidth / 2, y = innerHeight / 2, ax = x, ay = y, raf = 0, ultima = ''
    const mover = (e: PointerEvent) => {
      x = e.clientX; y = e.clientY
      const t = (e.target as HTMLElement)?.closest?.('[data-cursor], a, button') as HTMLElement | null
      const nueva = t?.dataset.cursor || (t ? '·' : '')
      if (nueva !== ultima) { ultima = nueva; setEtiqueta(nueva) }
    }
    const tic = () => {
      ax += (x - ax) * 0.16; ay += (y - ay) * 0.16
      if (punto.current) punto.current.style.transform = `translate3d(${x}px, ${y}px, 0)`
      if (aro.current) aro.current.style.transform = `translate3d(${ax}px, ${ay}px, 0)`
      raf = requestAnimationFrame(tic)
    }
    window.addEventListener('pointermove', mover, { passive: true })
    raf = requestAnimationFrame(tic)
    return () => { window.removeEventListener('pointermove', mover); cancelAnimationFrame(raf); document.querySelector('.p321')?.classList.remove('con-cursor') }
  }, [])
  const grande = etiqueta && etiqueta !== '·'
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[60] hidden [@media(hover:hover)_and_(pointer:fine)]:block">
      <div ref={punto} className="absolute left-0 top-0"><span className="block h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ background: C.carbon }} /></div>
      <div ref={aro} className="absolute left-0 top-0">
        <span className="flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full text-[14px] font-normal transition-all duration-300 ease-out"
          style={{ width: grande ? 96 : etiqueta ? 56 : 36, height: grande ? 96 : etiqueta ? 56 : 36, background: grande ? C.calendula : 'transparent', border: grande ? 'none' : `1.5px solid ${C.carbon}`, color: C.carbon, mixBlendMode: grande ? 'normal' : 'difference', borderColor: grande ? 'transparent' : '#fff' }}>
          {grande ? etiqueta : ''}
        </span>
      </div>
    </div>
  )
}

export default function GaleriaProyectos() {
  const raiz = useRef<HTMLDivElement>(null)
  const [abierto, setAbierto] = useState<{ p: Proyecto; i: number } | null>(null)
  const [paso, setPaso] = useState(0)
  const [quieto, setQuieto] = useState(false)
  const [flotante, setFlotante] = useState(false)

  const construidos = useMemo(() => PROYECTOS.filter(p => p.categoria !== MODELOS), [])
  const modelos = PROYECTOS.filter(p => p.categoria === MODELOS)
  const operando = construidos.filter(p => p.operando).length
  const urlInversion = inversionUrl()
  const final = porSlug('glamping-yambo') || construidos[0]
  const videoMascara = videoDe(porSlug('glamping-yambo')) || videoDe(construidos.find(p => videoDe(p)))
  const pares = useMemo(() => {
    const ay = porSlug('cabina-ayangue'), al = porSlug('la-aldea-olon')
    const r: Par[] = []
    if (ay) r.push({ nombre: ay.nombre, antes: fotoN(ay, 0).archivo, despues: fotoN(ay, 1).archivo, textoAntes: 'En obra', textoDespues: 'Terminado' })
    if (al) r.push({ nombre: al.nombre, antes: fotoN(al, 3).archivo, despues: fotoN(al, 0).archivo, textoAntes: 'Llega el contenedor', textoDespues: 'Terminado' })
    // El de Cargotectura: varios contenedores unidos en una casa. Es una ilustración, no una obra de 321, y se dice.
    r.push({ nombre: 'Casa de varios contenedores', antes: '/proyectos/ilustracion/antes.webp', despues: '/proyectos/ilustracion/despues.webp', textoAntes: 'Montaje', textoDespues: 'Terminada', nota: 'Ilustración de cómo se arma' })
    return r
  }, [])

  const abrir = useCallback((p: Proyecto) => setAbierto({ p, i: Math.max(0, p.medios.indexOf(portadaDe(p))) }), [])
  const mover = useCallback((d: number) => setAbierto(a => (a ? { p: a.p, i: (a.i + d + a.p.medios.length) % a.p.medios.length } : a)), [])

  // Toda la coreografía: se carga a demanda para no pesar en la primera pintura.
  useEffect(() => {
    const reducir = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reducir) { raiz.current?.classList.remove('arm-ini'); setQuieto(true); setFlotante(true); return }
    let vivo = true
    const limpiar: (() => void)[] = []
    // El CRM pone overflow-x: hidden en html y body; eso rompe las vistas pegadas (sticky). «clip» corta igual.
    const antes = [document.documentElement.style.overflowX, document.body.style.overflowX]
    document.documentElement.style.overflowX = 'clip'; document.body.style.overflowX = 'clip'
    limpiar.push(() => { document.documentElement.style.overflowX = antes[0]; document.body.style.overflowX = antes[1] })

    ;(async () => {
      const [gsapMod, stMod, lenisMod] = await Promise.all([import('gsap'), import('gsap/ScrollTrigger'), import('lenis')])
      if (!vivo || !raiz.current) return
      const gsap = gsapMod.gsap || gsapMod.default
      const ScrollTrigger = stMod.ScrollTrigger
      gsap.registerPlugin(ScrollTrigger)

      // Scroll suave con inercia, a velocidad normal de rueda (como la página personal).
      const lenis = new lenisMod.default({ lerp: 0.1, wheelMultiplier: 1, smoothWheel: true, anchors: true, prevent: (n: HTMLElement) => !!n.closest?.('[role="dialog"]') })
      let velocidad = 0
      lenis.on('scroll', (e: { velocity: number }) => { velocidad = e.velocity; ScrollTrigger.update() })
      const tic = (s: number) => lenis.raf(s * 1000)
      gsap.ticker.add(tic); gsap.ticker.lagSmoothing(0)
      limpiar.push(() => { gsap.ticker.remove(tic); lenis.destroy() })

      const ctx = gsap.context(() => {
        const r = raiz.current!
        const a = (n: string) => r.querySelectorAll(`[data-a="${n}"]`)

        // Entrada del titular: letras que suben.
        gsap.fromTo('[data-carga] [data-letra]', { y: 0, yPercent: 110 }, { y: 0, yPercent: 0, duration: 1.1, ease: 'power4.out', stagger: 0.025, delay: 0.15 })
        gsap.from('[data-c="cabecera"] > *', { opacity: 0, y: -20, duration: 0.8, stagger: 0.12, ease: 'power3.out' })

        // 1 · El contenedor se arma con el scroll.
        gsap.set(a('contenedor'), { y: -260 })
        gsap.set(a('cable'), { attr: { y2: 120 } })
        gsap.set([...a('tapa1'), ...a('tapa2')], { transformOrigin: '50% 0%' })
        gsap.set(a('deck'), { scaleX: 0, transformOrigin: '0% 50%' })
        gsap.set(a('baranda'), { scaleY: 0, transformOrigin: '50% 100%' })
        gsap.set(a('jacuzzi'), { scale: 0, transformOrigin: '50% 100%' })
        gsap.set(a('pergola'), { opacity: 0 })
        gsap.set(a('viga'), { scaleX: 0, transformOrigin: '0% 50%' })
        gsap.set(a('liston'), { y: -240, opacity: 0 })
        gsap.set(a('planta'), { scale: 0, transformOrigin: '50% 100%' })
        r.classList.remove('arm-ini') // ya están en su posición inicial: se pueden ver
        // Mientras nadie baja, el contenedor se mece colgado de la grúa.
        const mece = gsap.to(a('contenedor'), { rotation: 1.6, svgOrigin: '600 120', duration: 1.6, ease: 'sine.inOut', yoyo: true, repeat: -1 })
        let pasoActual = 0
        const tl = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: {
            trigger: '#armado', start: 'top top', end: 'bottom bottom', scrub: 0.7,
            onUpdate: (s) => {
              if (s.progress > 0.01 && mece.isActive()) { mece.pause(); gsap.to(a('contenedor'), { rotation: 0, svgOrigin: '600 120', duration: 0.6 }) }
              const n = s.progress < 0.24 ? 0 : s.progress < 0.47 ? 1 : s.progress < 0.62 ? 2 : s.progress < 0.8 ? 3 : 4
              if (n !== pasoActual) { pasoActual = n; setPaso(n) }
              setFlotante(s.progress > 0.9)
            },
          },
        })
        tl.to(a('contenedor'), { y: 0, ease: 'power2.inOut', duration: 18 }, 0)
          .to(a('cable'), { attr: { y2: 380 }, ease: 'power2.inOut', duration: 18 }, 0)
          .to(a('contenedor'), { y: 8, duration: 1.2, ease: 'power1.out' }, 18)
          .to(a('contenedor'), { y: 0, duration: 1.6, ease: 'bounce.out' }, 19.2)
          .to(a('cable'), { attr: { y2: 110 }, duration: 5 }, 21)
          .to(a('grua'), { x: 460, opacity: 0, duration: 8, ease: 'power2.in' }, 23)
          .to(a('tapa1'), { scaleY: 0, duration: 7, ease: 'power2.inOut' }, 26)
          .to(a('tapa2'), { scaleY: 0, duration: 7, ease: 'power2.inOut' }, 29.5)
          .to(a('deck'), { scaleX: 1, duration: 7, ease: 'power3.out' }, 38)
          .to(a('baranda'), { scaleY: 1, duration: 4, ease: 'back.out(2)' }, 43)
          .to(a('pergola'), { opacity: 1, duration: 1 }, 47)
          .to(a('viga'), { scaleX: 1, duration: 4, ease: 'power3.out' }, 47)
          .to(a('liston'), { y: 0, opacity: 1, duration: 3, stagger: 0.55, ease: 'bounce.out' }, 49)
          .to(a('jacuzzi'), { scale: 1, duration: 3, ease: 'back.out(2.2)' }, 55)
          .to(a('planta'), { scale: 1, duration: 3, stagger: 1, ease: 'back.out(2.2)' }, 56)
          .to(a('sol'), { y: 460, duration: 10 }, 62)
          .to(a('noche'), { opacity: 0.93, duration: 10 }, 62)
          .to('[data-c="sobre-armado"]', { color: C.papel, duration: 6 }, 63)
          .to(a('estrellas'), { opacity: 1, duration: 6 }, 68)
          .to(a('luz'), { opacity: 0.92, duration: 4 }, 68)
          .to(a('resplandor'), { opacity: 1, duration: 5 }, 69)
          .fromTo('[data-c="foto-final"]', { clipPath: 'circle(0% at 50% 72%)' }, { clipPath: 'circle(150% at 50% 72%)', duration: 16, ease: 'power2.in' }, 80)
          .fromTo('[data-c="foto-final"] img', { scale: 1.35 }, { scale: 1, duration: 20, ease: 'power2.out' }, 80)
          .fromTo('[data-c="texto-final"]', { opacity: 0, y: 50 }, { opacity: 1, y: 0, duration: 4 }, 93)
          .to('[data-c="pasos-armado"]', { opacity: 0, duration: 3 }, 90)
          .to('[data-carga]', { opacity: 0, y: -50, duration: 6, ease: 'power2.in' }, 80)

        // 2 · Franjas de palabras: corren solas y se aceleran e inclinan con la velocidad del scroll.
        const filas = gsap.utils.toArray<HTMLElement>('[data-marquesina]').map((el, k) => ({ el, x: 0, dir: k % 2 ? 1 : -1 }))
        const correr = () => {
          const v = Math.max(-60, Math.min(60, velocidad))
          for (const f of filas) {
            const mitad = f.el.scrollWidth / 2
            f.x += f.dir * (0.6 + Math.abs(v) * 0.5)
            if (f.x <= -mitad) f.x += mitad
            if (f.x > 0) f.x -= mitad
            f.el.style.transform = `translate3d(${f.x}px,0,0) skewX(${(-v * 0.35).toFixed(2)}deg)`
          }
        }
        gsap.ticker.add(correr)
        limpiar.push(() => gsap.ticker.remove(correr))

        // «321» con video: entra grande y se asienta.
        gsap.fromTo('[data-c="mascara"]', { scale: 2.2 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '#mascara', start: 'top bottom', end: 'center center', scrub: true } })

        // 3 · Carrusel horizontal (escritorio). En celular, los proyectos van uno debajo de otro con su entrada.
        const mm = gsap.matchMedia()
        mm.add('(min-width: 1024px)', () => {
          const pista = r.querySelector<HTMLElement>('[data-c="pista"]')
          if (!pista) return
          const paneles = gsap.utils.toArray<HTMLElement>('[data-panel]')
          const recorrido = gsap.to(pista, {
            x: () => -(pista.scrollWidth - window.innerWidth), ease: 'none',
            scrollTrigger: { trigger: '#carrusel', start: 'top top', end: 'bottom bottom', scrub: 0.6, invalidateOnRefresh: true },
          })
          gsap.fromTo('[data-c="progreso"]', { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: '#carrusel', start: 'top top', end: 'bottom bottom', scrub: true } })
          paneles.forEach((pn) => {
            const foto = pn.querySelector('[data-c="panel-foto"]')
            const img = pn.querySelector('[data-c="panel-foto"] img')
            gsap.fromTo(foto, { clipPath: 'inset(0% 0% 0% 100%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'none', scrollTrigger: { trigger: pn, containerAnimation: recorrido, start: 'left 95%', end: 'left 25%', scrub: true } })
            gsap.fromTo(img, { xPercent: -10, scale: 1.25 }, { xPercent: 8, scale: 1.05, ease: 'none', scrollTrigger: { trigger: pn, containerAnimation: recorrido, start: 'left right', end: 'right left', scrub: true } })
            gsap.fromTo(pn.querySelectorAll('[data-letra]'), { yPercent: 115 }, { yPercent: 0, stagger: 0.025, duration: 0.9, ease: 'power4.out', scrollTrigger: { trigger: pn, containerAnimation: recorrido, start: 'left 55%', toggleActions: 'play none none reverse' } })
            gsap.fromTo(pn.querySelector('[data-c="numero"]'), { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, ease: 'power3.out', duration: 1, scrollTrigger: { trigger: pn, containerAnimation: recorrido, start: 'left 60%', toggleActions: 'play none none reverse' } })
            gsap.fromTo(pn.querySelectorAll('[data-c="panel-dato"]'), { y: 30, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.1, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: pn, containerAnimation: recorrido, start: 'left 45%', toggleActions: 'play none none reverse' } })
          })
        })

        // Títulos de sección: letras que suben al entrar. Bloques: suben y aparecen.
        gsap.utils.toArray<HTMLElement>('[data-titulo]').forEach((el) => {
          gsap.fromTo(el.querySelectorAll('[data-letra]'), { yPercent: 115 }, { yPercent: 0, stagger: 0.018, duration: 1, ease: 'power4.out', scrollTrigger: { trigger: el, start: 'top 85%' } })
        })
        gsap.utils.toArray<HTMLElement>('[data-entra]').forEach((el) => {
          gsap.from(el, { y: 70, opacity: 0, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 88%' } })
        })
        // Fotos de los modelos: entran con cortina de abajo hacia arriba.
        gsap.utils.toArray<HTMLElement>('[data-cortina]').forEach((el) => {
          gsap.fromTo(el, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.4, ease: 'power4.inOut', scrollTrigger: { trigger: el, start: 'top 85%' } })
        })

        // 6 · Botones imán: se acercan al cursor.
        if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
          gsap.utils.toArray<HTMLElement>('[data-iman]').forEach((el) => {
            const xTo = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3.out' })
            const yTo = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3.out' })
            const dentro = (e: PointerEvent) => { const b = el.getBoundingClientRect(); xTo((e.clientX - b.left - b.width / 2) * 0.35); yTo((e.clientY - b.top - b.height / 2) * 0.45) }
            const fuera = () => { gsap.to(el, { x: 0, y: 0, duration: 0.9, ease: 'elastic.out(1, 0.35)' }) }
            el.addEventListener('pointermove', dentro); el.addEventListener('pointerleave', fuera)
            limpiar.push(() => { el.removeEventListener('pointermove', dentro); el.removeEventListener('pointerleave', fuera) })
          })
        }
      }, raiz)
      limpiar.push(() => ctx.revert())
      ScrollTrigger.refresh()
    })()
    return () => { vivo = false; limpiar.forEach(f => f()) }
  }, [])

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
    <div ref={raiz} className="p321 arm-ini min-h-screen font-light tracking-[-0.01em]" style={{ background: C.papel, color: C.carbon }}>
      <style>{ESTILOS}</style>
      <Cursor />

      {/* Franja de aviso */}
      <div className="relative z-30 flex items-center justify-center gap-3 px-4 py-2.5 text-[14px] sm:text-[16px] font-normal" style={{ background: C.cielo, color: C.brasa }}>
        <span>{operando > 0 ? `${operando} de nuestros proyectos ya reciben huéspedes.` : 'Proyectos construidos en Ecuador.'}</span>
        {urlInversion && (
          <a href={urlInversion} target="_blank" rel="noopener noreferrer" className="boton shrink-0 inline-flex items-center gap-1.5 rounded-[10px] px-3 py-1 text-white" style={{ background: C.brasa }}>
            Invertir <ArrowRight size={15} />
          </a>
        )}
      </div>

      {/* 1 · Portada: el contenedor se arma mientras bajas */}
      <section id="armado" className={quieto ? 'relative h-[100svh]' : 'relative h-[520vh]'}>
        <div className="sticky top-0 h-[100svh] overflow-hidden">
          <div data-a="noche" className="absolute inset-0" style={{ background: '#1c1a25', opacity: 0 }} />
          <Armado />

          <div data-c="sobre-armado" className="absolute inset-0 z-20 pointer-events-none" style={{ color: quieto ? C.papel : C.carbon }}>
            <header data-c="cabecera" className="pointer-events-auto flex items-start justify-between gap-6 px-4 sm:px-8 pt-5">
              <a href="#" aria-label={EMPRESA.nombre} className="leading-[0.8] tracking-[-0.04em] text-[88px] sm:text-[130px]" style={{ ...marcaFuente, color: 'inherit' }}>{EMPRESA.marca}</a>
              <nav className="hidden md:flex flex-wrap justify-end gap-x-6 gap-y-1 pt-2 text-[19px] font-normal">
                <a href="#carrusel" className="hover:opacity-60 transition-opacity">Proyectos</a>
                <a href="#arma" className="hover:opacity-60 transition-opacity">Arma el tuyo</a>
                {modelos.length > 0 && <a href="#modelos" className="hover:opacity-60 transition-opacity">Modelos listos</a>}
                {urlInversion && <a href={urlInversion} target="_blank" rel="noopener noreferrer" className="hover:opacity-60 transition-opacity">Invertir</a>}
              </nav>
            </header>
            <h1 data-carga className="mt-5 px-4 sm:px-8 max-w-[760px] text-[40px] sm:text-[64px] lg:text-[76px] leading-[0.95] tracking-[-0.03em]" style={{ fontWeight: 300 }}>
              <Letras texto="De contenedor industrial a tu próximo lugar." />
            </h1>
            <ol data-c="pasos-armado" hidden={quieto} className="absolute left-4 sm:left-8 bottom-6 sm:bottom-10 space-y-1 text-[14px] sm:text-[16px] font-normal">
              {PASOS_ARMADO.map((t, k) => (
                <li key={t} className={`${k === paso ? 'flex' : 'hidden sm:flex'} items-center gap-3 transition-all duration-500`} style={{ opacity: k === paso ? 1 : 0.35, transform: k === paso ? 'translateX(10px)' : 'none' }}>
                  <span className="inline-block h-[2px] transition-all duration-500" style={{ width: k === paso ? 36 : 14, background: 'currentColor' }} />
                  {String(k + 1).padStart(2, '0')} · {t}
                </li>
              ))}
            </ol>
            {!quieto && (
              <p className="absolute right-4 sm:right-8 bottom-6 sm:bottom-10 hidden sm:inline-flex items-center gap-2 text-[14px] font-normal">
                Baja para armarlo <ArrowDown size={16} className="animate-bounce" />
              </p>
            )}
          </div>

          {/* Final: se abre la foto real */}
          {final && (
            <div data-c="foto-final" className="absolute inset-0 z-10" style={{ clipPath: quieto ? 'none' : 'circle(0% at 50% 72%)' }}>
              <img src={imagenDe(portadaDe(final))} alt={final.nombre} className="h-full w-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/0 to-black/30" />
              <div data-c="texto-final" className="absolute left-4 sm:left-8 right-4 bottom-8 sm:bottom-12 z-20 text-white pointer-events-auto" style={quieto ? undefined : { opacity: 0 }}>
                <p className="text-[13px] font-normal uppercase opacity-80">Así termina un contenedor</p>
                <p className="mt-2 text-[34px] sm:text-[56px] leading-[1]" style={serif}>{final.nombre}, {final.lugar.split(',')[0]}.</p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <button onClick={() => abrir(final)} data-cursor="Ver" className="boton inline-flex items-center gap-2 rounded-[14px] bg-white px-5 py-3 text-[18px] font-normal" style={{ color: C.carbon }}>Ver sus fotos <ArrowRight size={17} /></button>
                  <a href="#carrusel" className="boton inline-flex items-center gap-2 rounded-[14px] border border-white px-5 py-3 text-[18px] font-normal">Todos los proyectos <ArrowDown size={17} /></a>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 2 · Franjas de palabras */}
      <section aria-hidden="true" className="py-14 sm:py-20 overflow-hidden select-none" style={{ background: C.pino, color: C.papel }}>
        {[0, 1].map((f) => (
          <div key={f} className="overflow-hidden">
            <div data-marquesina className="flex w-max whitespace-nowrap will-change-transform">
              {[0, 1].map((copia) => (
                <span key={copia} className="flex">
                  {PALABRAS.map((w) => (
                    <span key={w} className="px-6 text-[64px] sm:text-[120px] leading-[1.05] tracking-[-0.03em]" style={f ? { ...serif, fontStyle: 'italic', color: C.calendula } : { ...marcaFuente }}>
                      {w} <span style={{ color: f ? C.papel : C.calendula }}>✺</span>
                    </span>
                  ))}
                </span>
              ))}
            </div>
          </div>
        ))}
      </section>

      {/* «321» gigante con video adentro */}
      {videoMascara && (
        <section id="mascara" className="relative h-[70vh] sm:h-[100vh] overflow-hidden">
          <video src={videoMascara.archivo} poster={videoMascara.poster} autoPlay muted loop playsInline preload="metadata" className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 flex items-center justify-center" style={{ background: C.papel, mixBlendMode: 'screen' }}>
            <span data-c="mascara" className="block leading-[0.78] tracking-[-0.06em] text-[52vw]" style={{ ...marcaFuente, color: '#000' }}>{EMPRESA.marca}</span>
          </div>
          <p className="absolute left-4 sm:left-8 bottom-6 max-w-sm text-[15px] font-normal">Todo lo que ves dentro lo construimos nosotros.</p>
        </section>
      )}

      {/* 3 · Carrusel de proyectos */}
      <section id="carrusel" className="relative lg:h-[calc(var(--n)*100vh)]" style={{ ['--n' as string]: construidos.length + 0.6 }}>
        <div className="lg:sticky lg:top-0 lg:h-screen lg:overflow-hidden">
          <div className="px-4 sm:px-8 pt-24 pb-10 lg:hidden">
            <h2 data-titulo className="text-[42px] leading-[1] tracking-[-0.03em]"><Letras texto="Lo que ya construimos" /></h2>
          </div>
          <div data-c="pista" className="flex flex-col lg:flex-row lg:h-full lg:w-max will-change-transform">
            {construidos.map((p, k) => (
              <article key={p.slug} data-panel className="relative lg:h-screen lg:w-screen shrink-0 px-4 sm:px-8 pb-24 lg:pb-0 lg:grid lg:grid-cols-12 lg:gap-8 lg:items-center">
                <button data-c="panel-foto" data-cursor="Ver" data-entra onClick={() => abrir(p)} className={`block w-full lg:col-span-7 aspect-[4/5] lg:aspect-auto lg:h-[78vh] overflow-hidden ${MARCO}`} aria-label={`Ver fotos de ${p.nombre}`}>
                  <img src={imagenDe(portadaDe(p))} alt={p.nombre} loading={k < 2 ? 'eager' : 'lazy'} className="h-full w-full object-cover will-change-transform" />
                </button>
                <div className="mt-6 lg:mt-0 lg:col-span-5 relative">
                  <span data-c="numero" className="block leading-[0.8] tracking-[-0.05em] text-[110px] lg:text-[22vh]" style={{ ...marcaFuente, color: 'transparent', WebkitTextStroke: `2px ${C.pino}` }}>
                    {String(k + 1).padStart(2, '0')}
                  </span>
                  <p data-c="panel-dato" className="mt-4 text-[13px] font-normal uppercase">{p.categoria} · {p.lugar}{p.operando ? ' · Recibe huéspedes' : ''}</p>
                  <h3 className="mt-2 text-[44px] lg:text-[64px] leading-[0.98] tracking-[-0.02em]" style={serif}><Letras texto={p.nombre} /></h3>
                  <p data-c="panel-dato" className="mt-4 max-w-md text-[17px] leading-[1.4] font-normal opacity-80">{p.descripcion}</p>
                  <div data-c="panel-dato" className="mt-7 flex flex-wrap gap-3">
                    <a href={enlaceWa(`Hola, me interesa un proyecto como «${p.nombre}».`)} target="_blank" rel="noopener noreferrer" data-iman
                      className="boton inline-flex items-center gap-2 rounded-[14px] px-5 py-3 text-[18px] font-normal text-white" style={{ background: C.carbon }}>Quiero uno así <ArrowRight size={17} /></a>
                    <button onClick={() => abrir(p)} className="boton inline-flex items-center gap-2 rounded-[14px] border px-5 py-3 text-[18px] font-normal" style={{ borderColor: C.carbon }}>
                      {p.medios.length} fotos y videos
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
          <div className="hidden lg:block absolute left-8 right-8 bottom-6 h-[3px] bg-black/10">
            <div data-c="progreso" className="h-full origin-left" style={{ background: C.pino, transform: 'scaleX(0)' }} />
          </div>
        </div>
      </section>

      {/* 4 · Antes y después */}
      {pares.length > 0 && (
        <section className="px-4 sm:px-8 pt-28 sm:pt-36">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-4">
              <p className="text-[13px] font-normal uppercase">Antes y después</p>
              <h2 data-titulo className="mt-3 text-[42px] sm:text-[56px] leading-[0.98] tracking-[-0.03em]" style={serif}><Letras texto="Arrastra y mira la transformación." /></h2>
              <p data-entra className="mt-5 max-w-sm text-[17px] leading-[1.4] font-normal opacity-80">Así llegan los contenedores y así los entregamos.</p>
            </div>
            <div className="lg:col-span-8" data-entra><AntesDespues pares={pares} /></div>
          </div>
        </section>
      )}

      {/* 5 · Arma tu contenedor */}
      <section id="arma" className="mt-28 sm:mt-36 px-4 sm:px-8 py-20 sm:py-28 scroll-mt-6" style={{ background: '#f4ecd9' }}>
        <p className="text-[13px] font-normal uppercase">Arma el tuyo</p>
        <h2 data-titulo className="mt-3 mb-12 max-w-4xl text-[42px] sm:text-[64px] leading-[0.95] tracking-[-0.03em]"><Letras texto="Arma el tuyo y mira cuánto puede ganar." /></h2>
        <Calculadora whatsapp={enlaceWa} onVerParecido={(s) => { const p = porSlug(s); if (p) abrir(p) }} nombreDe={(s) => porSlug(s)?.nombre} />
      </section>

      {/* Modelos listos, al estilo «del diario» */}
      {modelos.length > 0 && (
        <section id="modelos" className="pt-28 sm:pt-36 scroll-mt-6">
          <h2 data-titulo className="px-4 sm:px-8 text-[42px] sm:text-[56px] tracking-[-0.03em]"><Letras texto="Modelos listos para construir" /></h2>
          <div className="mt-10 grid gap-1 sm:grid-cols-2">
            {modelos.map((p) => (
              <article key={p.slug} className="zoom relative overflow-hidden">
                <button data-cortina data-cursor="Ver" onClick={() => abrir(p)} className="block w-full aspect-[464/603] sm:aspect-[5/6] overflow-hidden" aria-label={`Ver fotos de ${p.nombre}`}>
                  <img src={imagenDe(portadaDe(p))} alt={p.nombre} loading="lazy" className="h-full w-full object-cover" />
                </button>
                <div data-entra className="absolute left-4 right-4 bottom-4 sm:right-auto sm:max-w-[360px] rounded-[16px] bg-white p-5">
                  <p className="text-[13px] font-normal uppercase">{p.precio ? `Desde ${usd(p.precio)}` : 'Modelo listo'}</p>
                  <h3 className="mt-2 text-[32px] sm:text-[38px] leading-[1.02]" style={serif}>{p.nombre}</h3>
                  <a href={enlaceWa(`Hola, me interesa el modelo «${p.nombre}».`)} target="_blank" rel="noopener noreferrer" data-iman
                    className="boton mt-4 inline-flex items-center gap-1.5 rounded-[12px] px-4 py-2 text-[15px] font-normal text-white" style={{ background: C.carbon }}>
                    Quiero uno así <ArrowRight size={15} />
                  </a>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Para inversionistas */}
      {urlInversion && (
        <section className="px-4 sm:px-8 pt-28 sm:pt-36">
          <div data-entra className="rounded-[40px] px-6 py-14 sm:px-20 sm:py-24 grid gap-12 lg:grid-cols-12 lg:items-center" style={{ background: C.carbon, color: C.papel }}>
            <div className="lg:col-span-7">
              <p className="text-[13px] font-normal uppercase" style={{ color: C.calendula }}>Para inversionistas</p>
              <h2 data-titulo className="mt-3 text-[36px] sm:text-[52px] leading-[1]" style={serif}><Letras texto="¿Tienes capital o un terreno parado? Hagamos que te genere renta." /></h2>
              <a href={urlInversion} target="_blank" rel="noopener noreferrer" data-iman className="boton mt-9 inline-flex items-center gap-2 rounded-[14px] px-6 py-3.5 text-[19px] font-normal" style={{ background: C.calendula, color: C.carbon }}>Ver cómo invertir <ArrowRight size={18} /></a>
            </div>
            {construidos[0] && (
              <div className={`zoom lg:col-start-9 lg:col-span-4 aspect-square overflow-hidden ${MARCO}`}><img src={imagenDe(fotoN(construidos[0], 3))} alt="" loading="lazy" className="h-full w-full object-cover" /></div>
            )}
          </div>
        </section>
      )}

      {/* Cómo trabajamos */}
      <section className="px-4 sm:px-8 pt-28 sm:pt-36">
        <h2 data-titulo className="text-[42px] sm:text-[56px] tracking-[-0.03em]"><Letras texto="Cómo trabajamos" /></h2>
        <ol className="mt-12 grid gap-12 sm:grid-cols-3">
          {[
            ['Nos cuentas tu idea', 'Terreno, uso y presupuesto. Si aún no tienes terreno, también te ayudamos.'],
            ['Diseño y cotización', 'Te mostramos el diseño y la cotización antes de empezar la obra.'],
            ['Construimos y entregamos', 'Fabricamos el módulo, lo instalamos en tu terreno y te lo entregamos terminado.'],
          ].map(([t, d], k) => (
            <li key={t} data-entra className="border-t pt-6" style={{ borderColor: 'rgba(35,33,44,.25)' }}>
              <span className="text-[13px] font-normal uppercase">Paso {k + 1}</span>
              <h3 className="mt-3 text-[30px] leading-[1.05]" style={serif}>{t}</h3>
              <p className="mt-3 text-[16px] leading-[1.45] font-normal opacity-80">{d}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Pie con la marca enorme */}
      <footer className="mt-36 px-4 sm:px-8 pb-36 grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-5 leading-[0.78] tracking-[-0.05em] text-[40vw] sm:text-[220px] lg:text-[250px]" style={{ ...marcaFuente, color: C.pino }}>{EMPRESA.marca}</div>
        <div className="lg:col-span-7 grid gap-10 sm:grid-cols-2 content-start">
          <p className="text-[30px] leading-[1.08]" style={serif}>¿Cuál es el tuyo? Escríbenos y te respondemos con una propuesta.</p>
          <div>
            <a href={waGeneral} target="_blank" rel="noopener noreferrer" data-iman className="boton inline-flex items-center gap-2 rounded-[12px] px-4 py-2.5 text-[17px] font-normal" style={{ background: C.cielo, color: '#1a5b86' }}>Escribir por WhatsApp <ArrowRight size={16} /></a>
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

      {/* Botón caléndula flotante: aparece cuando termina la portada */}
      <div className={`flotante fixed right-4 bottom-4 sm:right-8 sm:bottom-8 z-40 ${flotante ? 'ver' : ''}`}>
        <a href={waGeneral} target="_blank" rel="noopener noreferrer" data-iman className="boton flex items-center gap-2 rounded-[18px] px-6 py-4 text-[18px] sm:text-[20px] font-normal" style={{ background: C.calendula, color: C.carbon }}>
          Cotizar mi proyecto <ArrowRight size={18} />
        </a>
      </div>

      {/* Visor del proyecto */}
      {abierto && medio && (
        <div role="dialog" aria-modal="true" aria-label={abierto.p.nombre} className="fixed inset-0 z-[70] flex flex-col" style={{ background: 'rgba(35,33,44,.97)' }} onClick={() => setAbierto(null)}>
          <div className="flex items-start justify-between gap-3 p-4 sm:px-8 text-white" onClick={e => e.stopPropagation()}>
            <div className="min-w-0">
              <p className="text-[22px] sm:text-[26px] leading-[1.1]" style={serif}>{abierto.p.nombre}, {abierto.p.lugar}.</p>
              <p className="mt-1 max-w-2xl text-[14px] font-normal text-white/60">{abierto.p.descripcion} · {abierto.i + 1}/{abierto.p.medios.length}</p>
            </div>
            <button onClick={() => setAbierto(null)} aria-label="Cerrar" className="rounded-full bg-white/10 p-2.5 text-white hover:bg-white/20"><X size={20} /></button>
          </div>
          <div className="relative flex flex-1 items-center justify-center px-2 min-h-0" onClick={e => e.stopPropagation()}>
            {medio.tipo === 'video'
              ? <video key={medio.archivo} src={medio.archivo} poster={medio.poster} controls autoPlay muted playsInline loop className="max-h-full max-w-full rounded-[4px]" />
              : <img key={medio.archivo} src={medio.archivo} alt={abierto.p.nombre} className="max-h-full max-w-full object-contain rounded-[4px]" />}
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
