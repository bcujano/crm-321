'use client'

// Tema «Del lote al sistema» (docs/35 §12). Mezcla las dos referencias que eligió Byron:
//   · igloo.inc — la escena 3D: un lote que se dibuja con luz, la red que pulsa y el edificio que se enciende desde adentro (escena.ts).
//   · landonorris.com — la historia de la persona: curvas de nivel, collage de fotos flotando, palabras escritas a mano que cambian,
//     tipografía condensada + cursiva y el panel final lima redondeado.
// El scroll manda: Lenis lo suaviza y GSAP ScrollTrigger lo convierte en avance de la escena y de los textos.
// Con «reducir movimiento» no hay scroll suavizado ni animaciones: la escena queda quieta y todo el texto a la vista.
import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, ArrowUpRight, ChevronDown, MessageCircle } from 'lucide-react'
import type { KitPagina } from '../PaginaPublica'
import type { ItemCatalogo } from '@/lib/pagina/tipos'
import { formatoUSD } from '@/lib/pagina/precios'
import { CINE as C } from './colores'
import type { Escena as TipoEscena, Punto } from './escena'

const L = {
  es: {
    cap: ['El lote', 'La estructura', 'El sistema', 'La persona', 'Cada capa, un sistema', 'Tu lote', 'Para usar hoy'],
    lineas: ['Todo empieza en un lote.', 'Lo que la norma permite, se levanta.', 'Y se enciende desde adentro.'],
    bajar: 'Baja', registrarme: 'Regístrate', compras: 'Mis compras', instalacion: 'Instalación', mes: '/mes', usuarios: 'usuarios incluidos',
    loQuiero: 'Lo quiero', avisame: 'Avísame', gratis: 'Gratis', registrado: 'si te registras', pronto: 'Muy pronto', modulos: 'Y por módulos',
    curso: 'Ver curso', regalo: 'Descargar', fuente: 'Respaldo', piso: 'Capa', preguntas: 'Preguntas', visita: 'Visita presencial', tuLote: 'Tu lote se levanta arriba ↑',
  },
  en: {
    cap: ['The lot', 'The structure', 'The system', 'The person', 'Every layer, a system', 'Your lot', 'Use it today'],
    lineas: ['It all starts with a lot.', 'What zoning allows, rises.', 'And it lights up from within.'],
    bajar: 'Scroll', registrarme: 'Sign up', compras: 'My purchases', instalacion: 'Setup', mes: '/mo', usuarios: 'users included',
    loQuiero: 'I want it', avisame: 'Notify me', gratis: 'Free', registrado: 'when you sign up', pronto: 'Coming soon', modulos: 'And by module',
    curso: 'See course', regalo: 'Download', fuente: 'Source', piso: 'Layer', preguntas: 'Questions', visita: 'On-site visit', tuLote: 'Your lot rises above ↑',
  },
}

const ANTON = 'var(--font-anton), Impact, sans-serif'
const SERIF = 'var(--font-serif-cine), Georgia, serif'
const MANO = 'var(--font-mano), cursive'
const MONO = 'var(--font-mono-cine), ui-monospace, monospace'

/** Curvas de nivel dibujadas en SVG (para el capítulo claro): anillos deformados alrededor de dos cerros. */
function curvas(ancho: number, alto: number): string[] {
  const cerros = [{ x: ancho * 0.22, y: alto * 0.3, s: 1 }, { x: ancho * 0.8, y: alto * 0.72, s: 0.8 }]
  const out: string[] = []
  for (const [ci, c] of cerros.entries()) {
    for (let i = 1; i <= 16; i++) {
      const r = i * 34 * c.s
      let d = ''
      for (let k = 0; k <= 96; k++) {
        const a = (k / 96) * Math.PI * 2
        const w = 1 + 0.16 * Math.sin(a * 3 + i * 0.35 + ci) + 0.08 * Math.sin(a * 5 - i * 0.2) + 0.05 * Math.cos(a * 7 + i * 0.6)
        d += `${k ? 'L' : 'M'}${(c.x + Math.cos(a) * r * w).toFixed(1)} ${(c.y + Math.sin(a) * r * w * 0.82).toFixed(1)}`
      }
      out.push(d + 'Z')
    }
  }
  return out
}

export default function Cinematico({ k }: { k: KitPagina }) {
  const { d, idioma } = k
  const t = d.textos[idioma]
  const l = L[idioma]
  const raiz = useRef<HTMLDivElement>(null)
  const lienzo = useRef<HTMLCanvasElement>(null)
  const escena = useRef<TipoEscena | null>(null)
  const [reducido, setReducido] = useState(false)
  const [sinWebgl, setSinWebgl] = useState(false)
  const [activo, setActivo] = useState(0)
  const [palabra, setPalabra] = useState(0)
  const [verModulos, setVerModulos] = useState(false)
  const [loteListo, setLoteListo] = useState(false)

  const nombre = (x: ItemCatalogo) => (idioma === 'es' ? x.nombre_es : x.nombre_en)
  const desc = (x: ItemCatalogo) => (idioma === 'es' ? x.descripcion_es : x.descripcion_en)
  const carac = (x: ItemCatalogo) => (idioma === 'es' ? x.caracteristicas_es : x.caracteristicas_en) || []
  const ver = (s: string) => d.secciones.includes(s as never)
  const orden = (s: string) => ({ order: d.secciones.indexOf(s as never) + 1 })
  const paquetes = useMemo(() => { const p = d.sistemas.filter((x) => x.tipo === 'paquete'); return (p.length ? p : d.sistemas).slice(0, 8) }, [d.sistemas])
  const modulos = d.sistemas.filter((x) => !paquetes.includes(x))
  const visita = d.sueltos.find((x) => x.codigo === 'VISITA_PRESENCIAL')
  const palabras = t.palabras.length ? t.palabras : ['']
  const topo = useMemo(() => curvas(1440, 1100), [])
  const [nom1, ...nomResto] = t.nombre.split(' ')

  // Palabras escritas a mano que se van cambiando.
  useEffect(() => {
    if (palabras.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const id = setInterval(() => setPalabra((i) => (i + 1) % palabras.length), 2200)
    return () => clearInterval(id)
  }, [palabras.length])

  // Escena 3D + scroll. Todo se carga aquí (three, gsap, lenis) para no pesar en los otros temas.
  useEffect(() => {
    let vivo = true
    const limpiar: (() => void)[] = []
    const reducir = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    setReducido(reducir)
    const liviana = window.innerWidth < 768 || (navigator.hardwareConcurrency || 8) <= 4
    // El CRM pone overflow-x: hidden en html y body; eso convierte al body en contenedor de scroll y las vistas
    // pegadas (sticky) dejan de pegarse. «clip» corta igual sin crear contenedor. Se devuelve al salir.
    const antes = [document.documentElement.style.overflowX, document.body.style.overflowX]
    document.documentElement.style.overflowX = 'clip'; document.body.style.overflowX = 'clip'
    limpiar.push(() => { document.documentElement.style.overflowX = antes[0]; document.body.style.overflowX = antes[1] })

    ;(async () => {
      const [{ Escena }, gsapMod, stMod, lenisMod] = await Promise.all([import('./escena'), import('gsap'), import('gsap/ScrollTrigger'), import('lenis')])
      if (!vivo || !raiz.current) return
      const gsap = gsapMod.gsap || gsapMod.default
      const ScrollTrigger = stMod.ScrollTrigger
      gsap.registerPlugin(ScrollTrigger)

      // Escena: si el equipo no tiene WebGL, queda el fondo dibujado en CSS.
      if (lienzo.current) {
        try { escena.current = new Escena(lienzo.current, { liviana, quieta: reducir }) } catch { setSinWebgl(true) }
      }
      const e = escena.current
      if (e) {
        const medir = () => e.medir()
        window.addEventListener('resize', medir)
        limpiar.push(() => window.removeEventListener('resize', medir), () => { e.dispose(); escena.current = null })
        // Solo se dibuja mientras alguna sección transparente está a la vista (las opacas la tapan).
        const vistas = new Set<Element>()
        const io = new IntersectionObserver((es) => { for (const x of es) { if (x.isIntersecting) vistas.add(x.target); else vistas.delete(x.target) } e.pausar(vistas.size === 0) }, { threshold: 0 })
        raiz.current.querySelectorAll('[data-escena]').forEach((el) => io.observe(el))
        limpiar.push(() => io.disconnect())
        if (reducir) e.ponerAvance(0.82)
      }

      // El lote que consulta el visitante se levanta en 3D.
      const alLote = (ev: Event) => {
        const det = (ev as CustomEvent<{ forma: Punto[] | null; pisos: number | null }>).detail
        if (!escena.current || !det?.forma) return
        escena.current.construir(det.forma)
        setLoteListo(true)
        if (reducir) { escena.current.ponerAvance(0.82); return }
        const o = { p: 0.05 }
        gsap.to(o, { p: 0.86, duration: 4.5, ease: 'power2.inOut', onUpdate: () => escena.current?.ponerAvance(o.p) })
      }
      window.addEventListener('lote-consultado', alLote)
      limpiar.push(() => window.removeEventListener('lote-consultado', alLote))

      if (reducir) return

      const lenis = new lenisMod.default({ duration: 1.15, smoothWheel: true, prevent: (n: HTMLElement) => !!n.closest?.('[role="dialog"]') })
      lenis.on('scroll', ScrollTrigger.update)
      const tic = (s: number) => lenis.raf(s * 1000)
      gsap.ticker.add(tic); gsap.ticker.lagSmoothing(0)
      limpiar.push(() => { gsap.ticker.remove(tic); lenis.destroy() })

      const ctx = gsap.context(() => {
        // Capítulos 1–3: el avance del viaje es el avance de la escena; los textos entran y salen sobre él.
        ScrollTrigger.create({ trigger: '#viaje', start: 'top top', end: 'bottom bottom', scrub: true, onUpdate: (s) => escena.current?.ponerAvance(s.progress) })
        const tl = gsap.timeline({ scrollTrigger: { trigger: '#viaje', start: 'top top', end: 'bottom bottom', scrub: 0.6 } })
        tl.to('[data-c="portada"]', { opacity: 0, y: -60, filter: 'blur(8px)', duration: 0.1 }, 0.06)
        ;[0, 1, 2].forEach((i) => {
          const a = 0.18 + i * 0.22
          tl.fromTo(`[data-c="l${i}"]`, { opacity: 0, y: 50, filter: 'blur(10px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.07 }, a)
            .to(`[data-c="l${i}"]`, { opacity: 0, y: -40, filter: 'blur(8px)', duration: 0.06 }, a + 0.14)
        })
        tl.to('[data-c="velo"]', { opacity: 1, duration: 0.08 }, 0.84)
        tl.fromTo('[data-c="final"]', { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.08 }, 0.86)
        tl.to('[data-c="barra"]', { scaleX: 1, ease: 'none', duration: 1 }, 0)

        // Capítulo 4: las fotos flotan a distinta velocidad y los titulares suben al entrar.
        gsap.utils.toArray<HTMLElement>('[data-vel]').forEach((el) => {
          gsap.fromTo(el, { yPercent: Number(el.dataset.vel) * 40 }, { yPercent: -Number(el.dataset.vel) * 40, ease: 'none', scrollTrigger: { trigger: el.closest('section'), start: 'top bottom', end: 'bottom top', scrub: true } })
        })
        gsap.utils.toArray<HTMLElement>('[data-entra]').forEach((el) => {
          gsap.from(el, { y: 70, opacity: 0, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 88%' } })
        })

        // Capítulo 5: cada tramo enciende un piso y muestra su sistema.
        const n = paquetes.length
        // En escritorio el edificio se corre a la izquierda para dejar la ficha del sistema a la derecha.
        const entrarSistema = () => { escena.current?.ponerAvance(0.82); }
        const salirSistema = () => { escena.current?.destacar(-1); escena.current?.correr(0) }
        if (n) ScrollTrigger.create({
          trigger: '#sistema', start: 'top top', end: 'bottom bottom',
          onEnter: () => entrarSistema(), onEnterBack: () => entrarSistema(),
          onLeave: () => salirSistema(), onLeaveBack: () => salirSistema(),
          onUpdate: (s) => {
            const i = Math.min(n - 1, Math.floor(s.progress * n))
            setActivo(i)
            const total = escena.current?.pisosTotales || n
            escena.current?.destacar(Math.round(((i + 0.5) / n) * (total - 1)))
          },
        })
        ScrollTrigger.create({ trigger: '#lote', start: 'top bottom', onEnter: () => escena.current?.ponerAvance(0.86) })
      }, raiz)
      limpiar.push(() => ctx.revert())
      // Las fotos y fuentes cambian la altura: se vuelve a medir cuando termina de cargar.
      const refrescar = () => ScrollTrigger.refresh()
      window.addEventListener('load', refrescar)
      limpiar.push(() => window.removeEventListener('load', refrescar))
    })()

    return () => { vivo = false; limpiar.reverse().forEach((f) => f()) }
  }, [paquetes])

  const Precio = ({ x }: { x: ItemCatalogo }) => (!x.precio_setup && !x.precio_mensual) ? null : (
    <p className="text-sm" style={{ color: C.suave }}>
      {x.precio_setup > 0 && <>{l.instalacion} <b style={{ color: C.hielo, fontWeight: 600 }}>{formatoUSD(x.precio_setup, idioma)}</b></>}
      {x.precio_setup > 0 && x.precio_mensual > 0 && ' · '}
      {x.precio_mensual > 0 && <><b style={{ color: C.hielo, fontWeight: 600 }}>{formatoUSD(x.precio_mensual, idioma)}</b>{l.mes}</>}
      {x.usuarios_incluidos > 0 && <span className="block text-xs">{x.usuarios_incluidos} {l.usuarios}</span>}
    </p>
  )
  const Rotulo = ({ n, children, oscuro = true }: { n: number; children: React.ReactNode; oscuro?: boolean }) => (
    <p className="flex items-center gap-3 text-[11px] uppercase tracking-[0.18em]" style={{ fontFamily: MONO, color: oscuro ? C.brillo : C.tinta }}>
      <span>{String(n).padStart(2, '0')}</span><span aria-hidden className="h-px w-8" style={{ background: 'currentColor', opacity: 0.5 }} /><span>{children}</span>
    </p>
  )
  const BotonLima = ({ children, onClick, href, ...a }: { children: React.ReactNode; onClick?: () => void; href?: string; target?: string; rel?: string }) => {
    const cls = 'group inline-flex min-h-[52px] items-center justify-center gap-3 rounded-full px-6 text-[15px] transition-transform hover:scale-[1.03]'
    const st = { background: C.lima, color: C.tinta, fontWeight: 600 }
    const flecha = <span className="grid h-7 w-7 place-items-center rounded-full transition-transform group-hover:rotate-45" style={{ background: C.tinta, color: C.lima }}><ArrowUpRight size={15} /></span>
    return href ? <a href={href} onClick={onClick} {...a} className={cls} style={st}>{children}{flecha}</a> : <button onClick={onClick} className={cls} style={st}>{children}{flecha}</button>
  }
  const BotonLinea = ({ children, ...a }: { children: React.ReactNode; onClick?: () => void; href?: string; target?: string; rel?: string }) => (
    <a {...a} className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full border px-6 text-[15px] transition-colors hover:bg-white/10" style={{ borderColor: 'rgba(232,243,255,.4)', color: C.hielo }}>{children}</a>
  )
  const sec = 'mx-auto w-full max-w-[1280px] px-5 sm:px-10'

  return (
    <div ref={raiz} className="relative antialiased" style={{ background: C.noche, color: C.hielo, fontFamily: 'var(--font-inter), Inter, system-ui, sans-serif' }}>
      {/* La escena vive fija detrás de todo; las secciones opacas la tapan. */}
      <canvas ref={lienzo} aria-hidden className="fixed inset-0 h-[100lvh] w-full" style={{ display: sinWebgl ? 'none' : 'block' }} />
      {sinWebgl && <div aria-hidden className="fixed inset-0" style={{ background: `radial-gradient(60% 50% at 50% 60%, rgba(159,216,255,.25), transparent 70%), ${C.noche}` }} />}

      {/* Barra de arriba: el nombre se invierte solo sobre el fondo claro u oscuro. */}
      <header className="fixed inset-x-0 top-0 z-40 flex items-center justify-between px-5 py-4 sm:px-10">
        <a href="#viaje" className="text-[13px] uppercase tracking-[0.2em] text-white mix-blend-difference" style={{ fontFamily: MONO }}>{t.nombre}</a>
        <div className="flex items-center gap-2 sm:gap-4">
          <div className="flex text-[12px] text-white mix-blend-difference" style={{ fontFamily: MONO }}>
            {(['es', 'en'] as const).map((i) => <button key={i} onClick={() => k.cambiarIdioma(i)} className="px-1.5 py-1 uppercase" style={{ opacity: idioma === i ? 1 : 0.5 }} aria-pressed={idioma === i}>{i}</button>)}
          </div>
          {k.pase && <button onClick={k.abrirCompras} className="hidden text-[13px] text-white mix-blend-difference sm:inline">{l.compras}</button>}
          <button onClick={() => k.abrirRegistro('menu')} className="min-h-[38px] rounded-full px-4 text-[13px]" style={{ background: C.lima, color: C.tinta, fontWeight: 600 }}>{l.registrarme}</button>
        </div>
      </header>

      {/* ── Capítulos 1–3: el viaje. Sección alta con una vista pegada; el scroll mueve la escena. ── */}
      <section id="viaje" data-escena className="relative" style={{ height: '520vh' }}>
        <div className="sticky top-0 flex h-[100svh] flex-col justify-between overflow-hidden px-5 pb-8 pt-24 sm:px-10">
          <div data-c="portada" className="relative mx-auto mt-[8vh] w-full max-w-[1280px]">
            <p className="text-[11px] uppercase tracking-[0.22em]" style={{ fontFamily: MONO, color: C.brillo }}>{t.cargo}</p>
            <h1 className="mt-4 uppercase leading-[0.84]" style={{ fontFamily: ANTON, fontSize: 'clamp(64px, 15vw, 220px)', textShadow: '0 0 60px rgba(159,216,255,.25)' }}>
              {nom1}<br /><span style={{ WebkitTextStroke: `1.5px ${C.hielo}`, color: 'transparent' }}>{nomResto.join(' ')}</span>
            </h1>
            <p className="mt-6 max-w-[620px] text-[22px] leading-[1.15] sm:text-[30px]" style={{ fontFamily: SERIF, fontStyle: 'italic' }}>{t.titular}</p>
          </div>

          {l.lineas.map((x, i) => (
            <div key={i} data-c={`l${i}`} className="pointer-events-none absolute inset-x-5 top-[16%] mx-auto max-w-[1280px] opacity-0 sm:inset-x-10 sm:top-1/2 sm:-translate-y-1/2">
              <Rotulo n={i + 1}>{l.cap[i]}</Rotulo>
              <p className="mt-4 max-w-[900px] text-[44px] leading-[0.95] sm:text-[88px]" style={{ fontFamily: SERIF }}>{x}</p>
            </div>
          ))}

          <div aria-hidden data-c="velo" className="pointer-events-none absolute inset-x-0 bottom-0 h-[45%] opacity-0" style={{ background: 'linear-gradient(0deg, rgba(7,9,13,.92), rgba(7,9,13,0))' }} />
          <div data-c="final" className="absolute inset-x-5 bottom-24 mx-auto max-w-[1280px] opacity-0 sm:inset-x-10">
            <p className="max-w-[640px] text-lg leading-snug sm:text-xl" style={{ color: C.hielo }}>{t.subtitulo}</p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <BotonLima onClick={() => k.abrirRegistro('portada')}>{t.boton}</BotonLima>
              {d.whatsapp && <BotonLinea {...k.wa('portada')}><MessageCircle size={16} /> {t.boton_secundario}</BotonLinea>}
            </div>
          </div>

          {/* Indicador del viaje: capítulo y barra de avance. */}
          <div className="relative mx-auto flex w-full max-w-[1280px] items-end justify-between gap-6 text-[11px] uppercase tracking-[0.18em]" style={{ fontFamily: MONO, color: C.suave }}>
            <span className="flex items-center gap-2"><ChevronDown size={14} className="animate-bounce" /> {l.bajar}</span>
            <div className="hidden flex-1 items-center gap-3 sm:flex">
              {l.cap.slice(0, 3).map((x) => <span key={x}>{x}</span>)}
              <span className="relative h-px flex-1" style={{ background: C.filete }}><span data-c="barra" className="absolute inset-0 origin-left scale-x-0" style={{ background: C.lima }} /></span>
            </div>
          </div>
        </div>
      </section>

      {/* ── Capítulo 4: la persona (claro, curvas de nivel, collage y palabras a mano) ── */}
      <section className="relative overflow-hidden rounded-t-[28px] py-24 sm:rounded-t-[44px] sm:py-36" style={{ background: C.caqui, color: C.tinta }}>
        <svg aria-hidden viewBox="0 0 1440 1100" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full">
          {topo.map((p, i) => <path key={i} d={p} fill="none" stroke={C.caquiLinea} strokeWidth={i % 4 === 0 ? 1.4 : 0.8} />)}
        </svg>
        <div className={`${sec} relative`}>
          <Rotulo n={4} oscuro={false}>{l.cap[3]}</Rotulo>
          <div className="relative mt-8">
            <h2 data-entra className="uppercase leading-[0.82]" style={{ fontFamily: ANTON, fontSize: 'clamp(72px, 17vw, 260px)' }}>{nom1}</h2>
            {palabras[0] && (
              <p aria-live="polite" className="absolute -bottom-2 right-0 -rotate-6 sm:bottom-6 sm:right-[8%]" style={{ fontFamily: MANO, color: '#8aa800', fontSize: 'clamp(44px, 8vw, 120px)', lineHeight: 1 }}>
                <span key={palabra} className="inline-block animate-[escribir_0.9s_cubic-bezier(.6,0,.2,1)_both]">{palabras[palabra]}</span>
              </p>
            )}
            <h2 data-entra className="uppercase leading-[0.82]" style={{ fontFamily: ANTON, fontSize: 'clamp(72px, 17vw, 260px)', WebkitTextStroke: `2px ${C.tinta}`, color: 'transparent' }}>{nomResto.join(' ')}</h2>
          </div>

          <div className="mt-16 grid gap-12 lg:grid-cols-[1.1fr_1fr] lg:gap-20">
            <div>
              <p data-entra className="text-[28px] leading-[1.12] sm:text-[40px]" style={{ fontFamily: SERIF }}>{t.historia}</p>
              <p data-entra className="mt-6 text-[11px] uppercase tracking-[0.2em]" style={{ fontFamily: MONO }}>{t.cargo}</p>
            </div>
            {/* Collage: el retrato y las fotos de la galería flotando a distinta velocidad. */}
            <div className="relative min-h-[420px] sm:min-h-[560px]">
              {[...(d.fotos.retrato_movil || d.fotos.retrato ? [{ url: (d.fotos.retrato_movil || d.fotos.retrato)!, pie: '' }] : []), ...d.galeria].slice(0, 5).map((f, i) => {
                const pos = [{ l: '18%', t: '4%', w: '58%', r: -3 }, { l: '0%', t: '52%', w: '40%', r: 4 }, { l: '62%', t: '38%', w: '38%', r: -6 }, { l: '44%', t: '72%', w: '30%', r: 3 }, { l: '70%', t: '0%', w: '28%', r: 7 }][i]
                return (
                  <figure key={f.url} data-vel={(i % 2 ? 1 : -0.6) * (1 + i * 0.3)} className="absolute shadow-[0_30px_60px_-20px_rgba(0,0,0,.45)]" style={{ left: pos.l, top: pos.t, width: pos.w, transform: `rotate(${pos.r}deg)`, zIndex: i ? 5 - i : 6 }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={f.url} alt={f.pie || t.nombre} loading="lazy" className="aspect-[4/5] w-full object-cover" style={{ objectPosition: i ? 'center' : d.fotos.posicion || 'center 30%' }} />
                    {f.pie && <figcaption className="bg-white px-2 py-1.5 text-[11px] uppercase tracking-[0.14em]" style={{ fontFamily: MONO }}>{f.pie}</figcaption>}
                  </figure>
                )
              })}
              {!d.fotos.retrato && !d.galeria.length && (
                // Sin fotos todavía: un plano del lote, para que el espacio no quede vacío.
                <svg aria-hidden viewBox="-20 -20 40 40" className="absolute inset-0 m-auto h-full w-full max-w-[460px]">
                  <path d="M-11 -14 L12 -12.5 L13.5 9 L4 15 L-12.5 12 Z" fill="none" stroke={C.tinta} strokeWidth="0.25" />
                  <path d="M-8 -10 L9 -9 L10 6.5 L3 11 L-9 9 Z" fill="none" stroke={C.tinta} strokeWidth="0.15" strokeDasharray="0.6 0.6" />
                </svg>
              )}
            </div>
          </div>

          {ver('pilares') && t.pilares.length > 0 && (
            <div className="mt-24 grid border-t sm:grid-cols-3" style={{ borderColor: C.tinta }}>
              {t.pilares.map((p, i) => (
                <div key={p.titulo} data-entra className="border-b py-8 sm:border-b-0 sm:border-r sm:px-6 sm:first:pl-0 sm:last:border-r-0" style={{ borderColor: 'rgba(21,23,15,.25)' }}>
                  <p className="text-[11px] tracking-[0.2em]" style={{ fontFamily: MONO }}>{String(i + 1).padStart(2, '0')}</p>
                  <p className="mt-3 text-[30px] uppercase leading-none" style={{ fontFamily: ANTON }}>{p.titulo}</p>
                  <p className="mt-3 text-[15px] leading-relaxed" style={{ color: 'rgba(21,23,15,.75)' }}>{p.texto}</p>
                  {p.enlace && <a href={p.enlace} target="_blank" rel="noopener" className="mt-3 inline-flex items-center gap-1 text-sm underline underline-offset-4">{p.titulo} <ArrowRight size={14} /></a>}
                </div>
              ))}
            </div>
          )}

          {ver('cifras') && d.cifras.length > 0 && (
            <div className="mt-16 grid grid-cols-2 gap-8 lg:grid-cols-4">
              {d.cifras.map((x) => (
                <div key={x.etiqueta} data-entra title={`${l.fuente}: ${x.fuente}`}>
                  <p className="leading-none" style={{ fontFamily: ANTON, fontSize: 'clamp(48px, 7vw, 96px)' }}>{x.valor}</p>
                  <p className="mt-2 text-sm">{x.etiqueta}</p>
                  <p className="mt-1 text-[11px] uppercase tracking-[0.12em]" style={{ fontFamily: MONO, color: 'rgba(21,23,15,.55)' }}>{l.fuente}: {x.fuente}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ── Capítulo 5: cada piso, un sistema. La escena vuelve a verse y enciende el piso del sistema en pantalla. ── */}
      {ver('sistema') && paquetes.length > 0 && (
        <section id="sistema" data-escena className="relative" style={{ height: `${paquetes.length * 80 + 40}vh` }}>
          <div className="sticky top-0 flex h-[100svh] items-end pb-10 sm:items-center sm:pb-0">
            <div className={`${sec} grid gap-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1fr)_minmax(0,1.05fr)]`}>
              <div className="hidden lg:block">
                <Rotulo n={5}>{l.cap[4]}</Rotulo>
                <h2 className="mt-5 text-[48px] leading-[0.95]" style={{ fontFamily: SERIF }}>{t.sistema_titulo}</h2>
                <ol className="mt-8 space-y-1">
                  {paquetes.map((x, i) => (
                    <li key={x.id} onClick={() => setActivo(i)} className="flex cursor-pointer items-baseline gap-4 transition-all duration-500" style={{ opacity: i === activo ? 1 : 0.35, transform: `translateX(${i === activo ? 12 : 0}px)` }}>
                      <span className="text-[11px]" style={{ fontFamily: MONO, color: i === activo ? C.lima : C.suave }}>{l.piso} {String(i + 1).padStart(2, '0')}</span>
                      <span className="text-[19px] uppercase leading-tight" style={{ fontFamily: ANTON }}>{nombre(x)}</span>
                    </li>
                  ))}
                </ol>
              </div>
              {/* Columna vacía: ahí se ve el edificio con el piso encendido. */}
              <div aria-hidden className="hidden lg:block" />
              <div className="space-y-6">{(reducido ? paquetes : [paquetes[activo] || paquetes[0]]).map((x) => {
                return (
                  <div key={x.id} className="animate-[aparecer_.6s_ease_both] rounded-[22px] border p-6 sm:p-8" style={{ borderColor: C.filete, background: 'rgba(7,9,13,.62)', backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)' }}>
                    <p className="text-[11px] uppercase tracking-[0.18em] lg:hidden" style={{ fontFamily: MONO, color: C.brillo }}>{l.cap[4]} · {activo + 1}/{paquetes.length}</p>
                    <p className="mt-2 text-[11px] uppercase tracking-[0.18em] max-lg:hidden" style={{ fontFamily: MONO, color: C.lima }}>{l.piso} {String(activo + 1).padStart(2, '0')}</p>
                    <h3 className="mt-2 text-[34px] uppercase leading-none sm:text-[48px]" style={{ fontFamily: ANTON }}>{nombre(x)}{x.estado === 'proximamente' && <span className="ml-3 align-middle text-[12px] normal-case" style={{ fontFamily: MONO, color: C.lima }}>{l.pronto}</span>}</h3>
                    <p className="mt-4 text-[15px] leading-relaxed sm:text-base" style={{ color: C.suave }}>{desc(x)}</p>
                    <ul className="mt-5 hidden space-y-2 sm:block">
                      {carac(x).slice(0, 5).map((c) => <li key={c} className="flex gap-3 text-sm"><span aria-hidden className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: C.lima, boxShadow: `0 0 10px ${C.lima}` }} />{c}</li>)}
                    </ul>
                    <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
                      <Precio x={x} />
                      {d.whatsapp
                        ? <BotonLima {...k.wa(x.codigo.toLowerCase(), `${d.mensajeWhatsapp} Me interesa: ${nombre(x)}.`)}>{l.loQuiero}</BotonLima>
                        : <BotonLima onClick={() => k.abrirRegistro(x.codigo.toLowerCase())}>{l.loQuiero}</BotonLima>}
                    </div>
                  </div>
                )
              })}</div>
            </div>
          </div>
        </section>
      )}

      {/* ── Capítulo 6: tu lote. La escena levanta el lote que consulta el visitante. ── */}
      {ver('lote') && d.sueltos.some((x) => x.codigo === 'INFORME_LOTE') && (
        <section id="lote" data-escena className="relative py-24 sm:py-32" style={{ background: 'linear-gradient(180deg, rgba(7,9,13,0) 0%, rgba(7,9,13,.55) 30%, rgba(7,9,13,.75) 100%)' }}>
          <div className={sec}>
            <Rotulo n={6}>{l.cap[5]}</Rotulo>
            <h2 data-entra className="mt-5 max-w-[900px] text-[44px] leading-[0.95] sm:text-[72px]" style={{ fontFamily: SERIF }}>{t.lote_titulo}</h2>
            <p className="mt-4 max-w-[640px] text-lg" style={{ color: C.suave }}>{t.lote_texto}</p>
            {loteListo && <p className="mt-3 text-[12px] uppercase tracking-[0.18em]" style={{ fontFamily: MONO, color: C.lima }}>{l.tuLote}</p>}
            <div className="mt-10 max-w-[980px] text-left" style={{ color: '#0b0f14' }}>{k.lote}</div>
          </div>
        </section>
      )}

      {/* ── Capítulo 7: lo demás, en orden según el panel. Fondo opaco. ── */}
      <div className="relative flex flex-col" style={{ background: C.grafito }}>
        <div className={`${sec} pt-24`}><Rotulo n={7}>{l.cap[6]}</Rotulo></div>

        {ver('logos') && d.logos.length > 0 && (
          <section className="overflow-hidden py-14" style={orden('logos')}>
            <p className={`${sec} text-sm`} style={{ color: C.suave }}>{t.logos_titulo}</p>
            <div className="mt-8 flex w-max animate-[desfile_40s_linear_infinite] gap-16 px-8">
              {[...d.logos, ...d.logos].map((x, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={i} src={x.imagen} alt={i < d.logos.length ? x.nombre : ''} aria-hidden={i >= d.logos.length} loading="lazy" className="h-10 w-auto object-contain opacity-70 brightness-0 invert" />
              ))}
            </div>
          </section>
        )}

        {ver('sistema') && modulos.length > 0 && (
          <section className={`${sec} py-14`} style={orden('sistema')}>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="text-[40px] uppercase leading-none sm:text-[56px]" style={{ fontFamily: ANTON }}>{l.modulos}</h2>
                <p className="mt-3 max-w-xl" style={{ color: C.suave }}>{t.sistema_texto}</p>
              </div>
              <button onClick={() => setVerModulos((v) => !v)} className="min-h-[44px] rounded-full border px-5 text-sm" style={{ borderColor: C.filete }} aria-expanded={verModulos}>{verModulos ? '−' : '+'} {modulos.length}</button>
            </div>
            {verModulos && (
              <div className="mt-8 grid gap-px overflow-hidden rounded-2xl border sm:grid-cols-2 lg:grid-cols-3" style={{ borderColor: C.filete, background: C.filete }}>
                {modulos.map((x) => (
                  <div key={x.id} className="flex flex-col p-6" style={{ background: C.grafito }}>
                    <p className="text-[17px]" style={{ fontWeight: 600 }}>{nombre(x)}{x.estado === 'proximamente' && <span className="ml-2 text-[11px]" style={{ fontFamily: MONO, color: C.lima }}>{l.pronto}</span>}</p>
                    <p className="mt-2 flex-1 text-sm" style={{ color: C.suave }}>{desc(x)}</p>
                    <div className="mt-4 flex items-end justify-between gap-3">
                      <Precio x={x} />
                      {d.whatsapp && <a {...k.wa(x.codigo.toLowerCase(), `${d.mensajeWhatsapp} Me interesa: ${nombre(x)}.`)} className="shrink-0 text-sm underline underline-offset-4" style={{ color: C.lima }}>{l.loQuiero}</a>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {ver('sueltos') && d.sueltos.length > 0 && (
          <section id="herramientas" className={`${sec} py-14`} style={orden('sueltos')}>
            <h2 className="text-[40px] uppercase leading-none sm:text-[56px]" style={{ fontFamily: ANTON }}>{t.sueltos_titulo}</h2>
            <p className="mt-3 max-w-xl" style={{ color: C.suave }}>{t.sueltos_texto}</p>
            <div className="mt-8 border-t" style={{ borderColor: C.filete }}>
              {d.sueltos.filter((x) => x.codigo !== 'VISITA_PRESENCIAL').map((x) => {
                const normal = x.precio_unitario ?? 0, reg = x.precio_registrado ?? normal
                return (
                  <div key={x.id} className="group grid gap-3 border-b py-6 transition-colors hover:bg-white/[.03] sm:grid-cols-[1fr_auto_auto] sm:items-center sm:gap-8" style={{ borderColor: C.filete }}>
                    <div>
                      <p className="text-[22px] uppercase leading-none sm:text-[26px]" style={{ fontFamily: ANTON }}>{nombre(x)}{x.estado === 'proximamente' && <span className="ml-3 align-middle text-[11px] normal-case" style={{ fontFamily: MONO, color: C.lima }}>{l.pronto}</span>}</p>
                      <p className="mt-2 text-sm" style={{ color: C.suave }}>{desc(x)}</p>
                    </div>
                    <p className="text-sm sm:text-right">
                      {normal === 0 ? <b>{l.gratis}</b> : reg < normal
                        ? <><span className="line-through" style={{ color: C.suave }}>{formatoUSD(normal, idioma)}</span> <b className="text-lg" style={{ color: C.lima }}>{formatoUSD(reg, idioma)}</b><span className="block text-xs" style={{ color: C.suave }}>{l.registrado}</span></>
                        : <b className="text-lg">{formatoUSD(normal, idioma)}</b>}
                    </p>
                    {normal === 0 && d.whatsapp
                      ? <a {...k.wa(x.codigo.toLowerCase())} className="inline-flex min-h-[44px] items-center justify-center rounded-full px-5 text-sm" style={{ background: C.lima, color: C.tinta, fontWeight: 600 }}>{t.consultoria_boton}</a>
                      : <button onClick={() => k.abrirRegistro(x.codigo.toLowerCase())} className="min-h-[44px] rounded-full border px-5 text-sm" style={{ borderColor: 'rgba(232,243,255,.35)' }}>{x.estado === 'proximamente' ? l.avisame : l.loQuiero}</button>}
                  </div>
                )
              })}
            </div>
          </section>
        )}

        {ver('regalos') && d.regalos.length > 0 && (
          <section className={`${sec} py-14`} style={orden('regalos')}>
            <h2 className="text-[40px] uppercase leading-none sm:text-[56px]" style={{ fontFamily: ANTON }}>{t.regalos_titulo}</h2>
            <p className="mt-3 max-w-xl" style={{ color: C.suave }}>{t.regalos_texto}</p>
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {d.regalos.map((r, i) => (
                <a key={r.url} href={r.url} target="_blank" rel="noopener" onClick={() => k.clic('clic_regalo')} className="group relative overflow-hidden rounded-2xl border p-5 transition-transform hover:-translate-y-1" style={{ borderColor: C.filete, transform: `rotate(${[-1.5, 1, -0.5, 1.5][i % 4]}deg)` }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {r.portada && <img src={r.portada} alt="" loading="lazy" className="mb-4 aspect-[3/4] w-full rounded-lg object-cover" />}
                  <p className="text-lg" style={{ fontWeight: 600 }}>{r.titulo}</p>
                  {r.texto && <p className="mt-1 text-sm" style={{ color: C.suave }}>{r.texto}</p>}
                  <p className="mt-4 text-[26px] -rotate-3" style={{ fontFamily: MANO, color: C.lima }}>{l.regalo} →</p>
                </a>
              ))}
            </div>
          </section>
        )}

        {ver('academy') && d.cursos.length > 0 && (
          <section id="academy" className={`${sec} py-14`} style={orden('academy')}>
            <h2 className="text-[40px] uppercase leading-none sm:text-[56px]" style={{ fontFamily: ANTON }}>{t.academy_titulo}</h2>
            <p className="mt-3 max-w-xl" style={{ color: C.suave }}>{t.academy_texto}</p>
            <div className="mt-8 border-t" style={{ borderColor: C.filete }}>
              {d.cursos.map((c) => (
                <a key={c.slug} href={c.url} target="_blank" rel="noopener" onClick={() => k.clic('clic_academy')} className="group flex items-center justify-between gap-6 border-b py-6" style={{ borderColor: C.filete }}>
                  <div>
                    <p className="text-[26px] leading-tight transition-colors group-hover:text-[#d4ff3a] sm:text-[34px]" style={{ fontFamily: SERIF }}>{c.titulo}</p>
                    <p className="mt-1 text-sm" style={{ color: C.suave }}>{c.subtitulo || c.detalle}</p>
                  </div>
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full border transition-transform group-hover:rotate-45" style={{ borderColor: C.filete }}><ArrowUpRight size={18} /></span>
                </a>
              ))}
            </div>
          </section>
        )}

        {ver('prueba') && d.testimonios.length > 0 && (
          <section className={`${sec} py-14`} style={orden('prueba')}>
            <h2 className="max-w-[900px] text-[36px] leading-[1] sm:text-[52px]" style={{ fontFamily: SERIF }}>{t.prueba_titulo}</h2>
            <div className="mt-8 grid gap-4 md:grid-cols-2">
              {d.testimonios.map((x) => (
                <figure key={x.nombre} className="rounded-2xl border p-6" style={{ borderColor: C.filete }}>
                  <blockquote className="text-[20px] leading-snug" style={{ fontFamily: SERIF, fontStyle: 'italic' }}>«{x.texto}»</blockquote>
                  <figcaption className="mt-5 flex items-center gap-3 text-sm">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {x.foto && <img src={x.foto} alt="" loading="lazy" className="h-10 w-10 rounded-full object-cover" />}
                    <span><b>{x.nombre}</b>{x.cargo && <span className="block" style={{ color: C.suave }}>{x.cargo}</span>}</span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </section>
        )}

        {ver('preguntas') && t.preguntas.length > 0 && (
          <section className={`${sec} py-14`} style={orden('preguntas')}>
            <h2 className="text-[40px] uppercase leading-none sm:text-[56px]" style={{ fontFamily: ANTON }}>{l.preguntas}</h2>
            <div className="mt-8 border-t" style={{ borderColor: C.filete }}>
              {t.preguntas.map((q) => (
                <details key={q.p} className="group border-b py-5" style={{ borderColor: C.filete }}>
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg">{q.p}<span className="text-2xl transition-transform group-open:rotate-45" style={{ color: C.lima }}>+</span></summary>
                  <p className="mt-3 max-w-3xl" style={{ color: C.suave }}>{q.r}</p>
                </details>
              ))}
            </div>
          </section>
        )}

        {/* ── Cierre: el panel lima redondeado (Lando), con la consultoría como acción grande. ── */}
        <section id="consultoria" className="px-3 pb-3 pt-14 sm:px-5 sm:pb-5" style={{ order: 99 }}>
          <div className="relative overflow-hidden rounded-[28px] px-6 py-16 sm:rounded-[44px] sm:px-14 sm:py-24" style={{ background: C.lima, color: C.tinta }}>
            <svg aria-hidden viewBox="0 0 1440 1100" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full opacity-30">
              {topo.slice(0, 16).map((p, i) => <path key={i} d={p} fill="none" stroke={C.tinta} strokeWidth={0.6} />)}
            </svg>
            <div className="relative">
              <h2 className="max-w-[1100px] uppercase leading-[0.86]" style={{ fontFamily: ANTON, fontSize: 'clamp(52px, 9vw, 150px)' }}>{ver('consultoria') ? t.consultoria_titulo : t.cierre_titulo}</h2>
              {ver('consultoria') && <p className="mt-6 max-w-[640px] text-lg leading-snug">{t.consultoria_texto}</p>}
              <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:items-center">
                {d.whatsapp && ver('consultoria') && (
                  <a {...k.wa('consultoria')} className="group inline-flex min-h-[56px] items-center justify-center gap-3 rounded-full px-7 text-base" style={{ background: C.tinta, color: C.lima, fontWeight: 600 }}>
                    <MessageCircle size={18} /> {t.consultoria_boton}
                  </a>
                )}
                <button onClick={() => k.abrirRegistro('cierre')} className="inline-flex min-h-[56px] items-center justify-center gap-2 rounded-full border-2 px-7 text-base" style={{ borderColor: C.tinta, fontWeight: 600 }}>{t.cierre_boton} <ArrowRight size={17} /></button>
                {visita && <button onClick={() => k.abrirRegistro('visita')} className="text-sm underline underline-offset-4 sm:ml-2">{l.visita} · {formatoUSD(visita.precio_unitario ?? 0, idioma)}</button>}
              </div>
              <p className="mt-16 -rotate-3 text-right leading-none" style={{ fontFamily: MANO, fontSize: 'clamp(48px, 7vw, 104px)' }}>{t.nombre}</p>
            </div>
          </div>
          <footer className="flex flex-col gap-2 px-3 py-6 text-[11px] uppercase tracking-[0.16em] sm:flex-row sm:justify-between" style={{ fontFamily: MONO, color: C.suave }}>
            <span>{t.nombre} · {t.pie}</span>
            {k.pase && <button onClick={k.abrirCompras} className="text-left uppercase">{l.compras}</button>}
          </footer>
        </section>
      </div>

      <style>{`
        @keyframes escribir { from { clip-path: inset(0 100% 0 0); opacity: .2 } to { clip-path: inset(0 0 0 0); opacity: 1 } }
        @keyframes aparecer { from { opacity: 0; transform: translateY(18px) } to { opacity: 1; transform: none } }
        @keyframes desfile { to { transform: translateX(-50%) } }
        @media (prefers-reduced-motion: reduce) {
          [data-c^="l"], [data-c="final"], [data-c="velo"] { position: relative !important; opacity: 1 !important; transform: none !important; inset: auto !important; margin-top: 40px }
          #viaje { height: auto !important } #viaje > div { position: relative !important; height: auto !important; min-height: 100svh }
          #sistema { height: auto !important } #sistema > div { position: relative !important; height: auto !important; padding: 80px 0 }
          * { animation: none !important }
        }
      `}</style>
    </div>
  )
}
