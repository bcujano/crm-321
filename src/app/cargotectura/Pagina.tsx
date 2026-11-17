'use client'

// Galería pública de proyectos construidos. Los proyectos y sus fotos viven en src/data/galeria-proyectos.json
// (medios optimizados en public/proyectos/<proyecto>/). Otra empresa cambia ese archivo, no este código.
// Movimiento (GSAP + Lenis, cargados a demanda; nada se anima si el equipo pide «reducir movimiento»):
//   1. Portada: llega el camión, la grúa sube el contenedor y lo baja en sus bases; se abre a la luz como suite de lujo,
//      gana terraza y pérgola, anochece y se abre la foto real.
//   2. Franja de palabras que corre y se inclina con la velocidad del scroll, y «321» gigante con un video adentro.
//   3. Carrusel horizontal a pantalla completa (escritorio): cortina sobre cada foto, contador y nombre letra por letra.
//   4. Antes y después que se arrastra.  5. «Arma tu contenedor».  6. Cursor propio y botones imán.
//   7. «Cómo trabajamos» avanza con el scroll (components/proyectos/ComoTrabajamos) y cierra un llamado final fuerte.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { techoPromesa } from '@/lib/cargotectura-promesa'
import { ArrowDown, ArrowRight, ChevronLeft, ChevronRight, Play, X } from 'lucide-react'
import { EMPRESA, whatsappRedes } from '@/lib/empresa'
import datos from '@/data/galeria-proyectos.json'
import linea from '@/data/cargotectura-productos.json'
import Armado, { VISTA_ABIERTA } from '@/components/proyectos/Armado'
import AntesDespues, { type Par } from '@/components/proyectos/AntesDespues'
import Calculadora from '@/components/proyectos/Calculadora'
import ReservaCargotectura from '@/components/proyectos/ReservaCargotectura'
import ComoTrabajamos from '@/components/proyectos/ComoTrabajamos'
import ResumenPagina from '@/components/proyectos/ResumenPagina'
import BonosCargotectura from '@/components/proyectos/BonosCargotectura'
import type { listaBonos } from '@/lib/bonos-cargotectura'
import Preguntas from '@/components/proyectos/Preguntas'
import { CintaBlackFriday, FranjaBlackFriday, PortadaBlackFriday, RecordatorioBlackFriday, CONDICIONES_HREF, useOferta } from '@/components/proyectos/BlackFriday'
import { descuentoMaximo, marcaOferta, pctModulo, ultimoDia, type OfertaPublica } from '@/lib/oferta-reserva'
import { aplicarPrecios, CIUDADES, PRODUCTOS, precioModulo, type PreciosVivos } from '@/lib/calculadora-proyecto'

type Medio = { tipo: 'foto' | 'video' | string; archivo: string; poster?: string; ancho: number; alto: number }
type Proyecto = { slug: string; nombre: string; lugar: string; categoria: string; descripcion: string; precio?: number
  /** Modelo listo: el módulo de la calculadora que lo construye (su precio sale en vivo del catálogo, no de `precio`). */
  producto?: string; portada?: string; operando?: boolean; medios: Medio[]
  /** Autor de las fotos y del diseño, y su enlace: se muestra solo dentro del visor de fotos. */
  credito?: string; credito_url?: string
  /** Enlace al anuncio real (Airbnb, reservas, Instagram): prueba de que el proyecto recibe huéspedes. */
  reserva_url?: string; reserva_texto?: string }

const PROYECTOS = datos as Proyecto[]
const MODELOS = 'Modelos listos'
const usd = (n: number) => '$' + n.toLocaleString('es-EC', { maximumFractionDigits: 0 })
/** El único número de contacto: el WhatsApp de 321, escrito para leerlo (593963970078 → +593 96 397 0078). */
const telefonoWa = () => { const n = whatsappRedes(); return n.length === 12 ? `+${n.slice(0, 3)} ${n.slice(3, 5)} ${n.slice(5, 8)} ${n.slice(8)}` : `+${n}` }
/** Botón que lleva a la calculadora (#arma): la página está llena de estos, porque cotizar es el siguiente paso. */
function IrACotizar({ texto = 'Quiero cotizar mi proyecto', claro = false, className = '' }: { texto?: string; claro?: boolean; className?: string }) {
  return (
    <a href="#arma" onClick={(e) => { const el = document.getElementById('arma'); if (el) { e.preventDefault(); el.scrollIntoView({ behavior: 'smooth', block: 'start' }) } }} data-iman
      className={`boton inline-flex items-center gap-2.5 rounded-full px-7 py-4 text-[18px] sm:text-[20px] font-normal shadow-[0_10px_30px_rgba(35,33,44,.18)] ${className}`}
      style={claro ? { background: '#fdf8ec', color: '#23212c' } : { background: '#fcbd1c', color: '#23212c' }}>
      {texto} <ArrowRight size={19} />
    </a>
  )
}
/** Black Friday sobre la foto final: letra de revista, filetes de latón y mucho aire (Byron, 2026-11-03: el letrero «se ve cheap»).
 *  `chico`: la versión de celular, que va dentro del bloque de abajo. */
function BloqueBF({ r, chico = false }: { r: { marca: string; fecha: string; pct: number }; chico?: boolean }) {
  return (
    <a href="#black-friday" className={`block text-center ${chico ? '' : 'mx-auto w-fit max-w-[92%]'}`} style={{ color: C.papel }}>
      <span className={`flex items-center justify-center gap-4 font-normal uppercase tracking-[0.5em] ${chico ? 'text-[10px]' : 'text-[13px]'}`} style={{ color: '#c9a35a' }}>
        <span className={`h-px ${chico ? 'w-8' : 'w-20'}`} style={{ background: '#c9a35a' }} />{r.marca}<span className={`h-px ${chico ? 'w-8' : 'w-20'}`} style={{ background: '#c9a35a' }} />
      </span>
      <span className={`flex items-baseline justify-center leading-none ${chico ? 'mt-2 gap-3' : 'mt-6 gap-6'}`} style={serif}>
        <span className={`italic opacity-85 ${chico ? 'text-[22px]' : 'text-[44px]'}`}>Hasta</span>
        <span className={`tracking-[-0.05em] ${chico ? 'text-[min(22vw,15svh)]' : 'text-[170px] xl:text-[210px]'}`} style={{ fontWeight: 200 }}>{r.pct}<span className="text-[0.42em] align-top ml-1" style={{ color: '#e6cf9c' }}>%</span></span>
      </span>
      <span className={`block italic leading-none ${chico ? 'text-[24px]' : '-mt-3 text-[48px]'}`} style={serif}>de descuento</span>
      <span className={`block font-medium uppercase ${chico ? 'mt-3 text-[11px] tracking-[0.22em]' : 'mt-8 text-[14px] tracking-[0.4em]'}`} style={{ color: '#e6cf9c', textShadow: '0 1px 14px rgba(11,10,15,.9)' }}>{r.fecha}</span>
    </a>
  )
}

/** Botones de «Para inversionistas»: mismo alto, mismo ancho y texto centrado. */
const BOTON_INVERTIR = '!h-[60px] w-full sm:w-[250px] justify-center !px-6 !py-0 !text-[18px]'
/** «Desde» de un modelo listo: su módulo en acabado de lujo en la ciudad más barata, sin IVA, con el precio vivo del catálogo. */
function desdeModelo(p: Proyecto): { m2: number; precio: number } | null {
  const prod = PRODUCTOS.find((x) => x.id === p.producto)
  if (!prod) return null
  const precio = Math.min(...CIUDADES.map((c) => precioModulo(prod, 'lujo', c)).filter((v) => v > 0))
  return Number.isFinite(precio) ? { m2: prod.m2, precio } : null
}
const enlaceWa = (texto: string) => `https://wa.me/${whatsappRedes()}?text=${encodeURIComponent(texto)}`
const imagenDe = (m: Medio) => (m.tipo === 'video' ? m.poster || '' : m.archivo)
const portadaDe = (p: Proyecto) =>
  p.medios.find(m => m.tipo === 'foto' && p.portada && m.archivo.endsWith(`/${p.portada}.webp`)) || p.medios.find(m => m.tipo === 'foto') || p.medios[0]
const fotoN = (p: Proyecto, n: number) => p.medios.filter(m => m.tipo === 'foto')[n] || portadaDe(p)
const videoDe = (p?: Proyecto) => p?.medios.find(m => m.tipo === 'video')
const porSlug = (s: string) => PROYECTOS.find(p => p.slug === s)

const C = { pino: '#006434', calendula: '#fcbd1c', cielo: '#a6dfff', brasa: '#dd5000', carbon: '#23212c', papel: '#fdf8ec' }
/** Video que no se descarga hasta que está por entrar en pantalla (el de «321» pesa más que el resto de la portada junto). */
function VideoPerezoso({ src, poster, className }: { src: string; poster?: string; className?: string }) {
  const ref = useRef<HTMLVideoElement>(null)
  const [listo, setListo] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || !('IntersectionObserver' in window)) { setListo(true); return }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setListo(true); io.disconnect() } }, { rootMargin: '700px 0px' })
    io.observe(el); return () => io.disconnect()
  }, [])
  return <video ref={ref} src={listo ? src : undefined} poster={poster} autoPlay muted loop playsInline preload="none" className={className} />
}

const serif = { fontFamily: 'var(--font-newsreader), Georgia, serif', fontWeight: 300 }
const marcaFuente = { fontFamily: 'var(--font-bricolage), var(--font-inter), sans-serif', fontWeight: 800 }
const MARCO = 'rounded-[72px_4px_4px_4px]'
/** Carrusel del proyecto dentro de la misma pantalla (nada se abre): todas sus fotos y videos, con el texto sobre la imagen.
 *  Flechas, puntos, teclado y deslizar con el dedo. Solo la imagen activa y la siguiente se cargan. */
function CarruselProyecto({ p, prioridad }: { p: Proyecto; prioridad: boolean }) {
  const [i, setI] = useState(0)
  const x0 = useRef<number | null>(null)
  const n = p.medios.length
  const ir = useCallback((d: number) => setI((v) => (v + d + n) % n), [n])
  const m = p.medios[i]
  return (
    <div data-c="panel-foto" data-entra role="group" aria-roledescription="carrusel" aria-label={`Fotos de ${p.nombre}`} tabIndex={0}
      onKeyDown={(e) => { if (e.key === 'ArrowLeft') ir(-1); if (e.key === 'ArrowRight') ir(1) }}
      onPointerDown={(e) => { x0.current = e.clientX }}
      onPointerUp={(e) => { if (x0.current !== null && Math.abs(e.clientX - x0.current) > 40) ir(e.clientX < x0.current ? 1 : -1); x0.current = null }}
      className={`relative block overflow-hidden bg-[#23212c] outline-none ${MARCO}`} style={{ touchAction: 'pan-y', aspectRatio: '1 / 1', width: 'min(100%, 780px, 78vh)' }}>
      {p.medios.map((x, k) => {
        const cerca = k === i || k === (i + 1) % n
        const activo = k === i
        return (
          <div key={x.archivo} className="absolute inset-0 transition-opacity duration-500" style={{ opacity: activo ? 1 : 0 }} aria-hidden={!activo}>
            {x.tipo === 'video'
              ? (activo ? <video src={x.archivo} poster={x.poster} autoPlay muted loop playsInline className="h-full w-full object-cover" /> : null)
              : (cerca ? <img src={x.archivo} alt={activo ? `${p.nombre}, foto ${k + 1} de ${n}` : ''} loading={prioridad && k === 0 ? 'eager' : 'lazy'} draggable={false} className="h-full w-full object-cover" /> : null)}
          </div>
        )
      })}
      {/* Texto sobre la imagen */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 px-5 pb-12 pt-24 text-white" style={{ background: 'linear-gradient(to top, rgba(11,10,15,.78), rgba(11,10,15,0))' }}>
        <p className="text-[12px] font-normal uppercase tracking-[0.08em] opacity-85">{p.categoria} · {p.lugar}</p>
        <p className="mt-1 text-[24px] sm:text-[30px] leading-[1.05]" style={serif}>{p.nombre}</p>
        <p className="mt-1 text-[12px] font-normal opacity-70">{m.tipo === 'video' ? 'Video' : 'Foto'} {i + 1} de {n}{p.credito ? ` · ${p.credito}` : ''}</p>
      </div>
      {n > 1 && (<>
        <button type="button" onClick={() => ir(-1)} aria-label="Foto anterior" className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2.5" style={{ color: C.carbon }}><ChevronLeft size={20} /></button>
        <button type="button" onClick={() => ir(1)} aria-label="Foto siguiente" className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2.5" style={{ color: C.carbon }}><ChevronRight size={20} /></button>
        <div className="absolute inset-x-0 bottom-4 flex justify-center gap-1.5">
          {p.medios.map((x, k) => <button key={x.archivo} type="button" onClick={() => setI(k)} aria-label={`Ir a la foto ${k + 1}`} aria-current={k === i} className="h-2 rounded-full transition-all" style={{ width: k === i ? 22 : 8, background: k === i ? '#fff' : 'rgba(255,255,255,.55)' }} />)}
        </div>
      </>)}
    </div>
  )
}

const PALABRAS = ['Suites', 'Glampings', 'Hoteles', 'Casas', 'Oficinas', 'Locales', 'Terrazas', 'Autosustentable']
const FRASES = ['Cargotectura de lujo', 'Semanas, no meses', 'Energía propia', 'Sierra · Costa · Amazonía', 'Acero que vuelve a usarse', 'Espacio, luz y orden', 'Lo administramos por ti']
// Lo sostenible del sistema, sin cifras: cada punto es algo que el sistema hace (íconos planos en la paleta de la página).
const SOSTENIBLE: [string, string, React.ReactNode][] = [
  ['Acero que vuelve a usarse', 'Cada suite nace de un contenedor marítimo que ya cruzó el mundo y ahora vive otra vida.',
    <g key="a"><rect x="6" y="14" width="36" height="22" rx="2" fill="#006434" stroke="#23212c" strokeWidth="2.5" />{[12, 18, 24, 30, 36].map((x) => <path key={x} d={`M${x} 17v16`} stroke="#0b7a45" strokeWidth="2" />)}<path d="M34 8a10 10 0 0 1 8 8m0-6v6h-6" stroke="#fcbd1c" strokeWidth="2.5" fill="none" /></g>],
  ['Casi sin hormigón', 'Sin cimientos corridos: solo plintos en las esquinas. Mucho menos cemento y escombro.',
    <g key="b"><path d="M4 38h40" stroke="#23212c" strokeWidth="2.5" /><rect x="8" y="16" width="32" height="16" rx="2" fill="#23212c" /><rect x="8" y="32" width="7" height="6" fill="#8a8794" /><rect x="33" y="32" width="7" height="6" fill="#8a8794" /></g>],
  ['Obra en semanas', 'Menos días de obra: menos ruido, menos camiones y menos desperdicio en tu terreno.',
    <g key="c"><circle cx="24" cy="24" r="16" fill="#fdf8ec" stroke="#23212c" strokeWidth="2.5" /><path d="M24 14v10l7 5" stroke="#23212c" strokeWidth="2.5" fill="none" strokeLinecap="round" /></g>],
  ['Energía propia', 'Paneles solares y calentador solar de agua: la suite produce lo que consume de día.',
    <g key="d"><circle cx="14" cy="13" r="6" fill="#fcbd1c" /><g transform="translate(10 24) skewX(-15)"><rect width="30" height="14" fill="#1f3c66" stroke="#23212c" strokeWidth="2" /><path d="M10 0v14M20 0v14M0 7h30" stroke="#6fa8dc" strokeWidth="1.5" /></g></g>],
  ['Agua resuelta', 'Biodigestor donde no hay alcantarillado: el agua se trata en tu propio terreno.',
    <g key="e"><path d="M4 22h40" stroke="#23212c" strokeWidth="2" /><rect x="12" y="26" width="24" height="14" rx="7" fill="#2f6fb0" stroke="#23212c" strokeWidth="2" strokeDasharray="4 3" /><path d="M24 6c4 6 6 9 6 12a6 6 0 0 1-12 0c0-3 2-6 6-12z" fill="#9ed2f0" stroke="#23212c" strokeWidth="2" /></g>],
  ['Gasta menos', 'Aislamiento pegado al acero e iluminación LED: menos frío, menos calor y menos luz pagada.',
    <g key="f"><path d="M18 30a10 10 0 1 1 12 0v6H18z" fill="#fcbd1c" stroke="#23212c" strokeWidth="2.5" /><path d="M19 40h10" stroke="#23212c" strokeWidth="2.5" /></g>],
]
// Pasos de la portada: [momento de la línea de tiempo, título, qué pasa].
const PASOS_ARMADO: [number, string, string][] = [
  [0, 'Llega el camión', 'Compramos el contenedor más conveniente para tu ciudad; en la Costa, junto al puerto de Guayaquil.'],
  [16, 'La grúa lo baja sobre sus bases', 'Tu terreno ya lo espera con plintos de hormigón: se asienta, se nivela y se ancla.'],
  [56, 'Se abre a la luz', 'Vidrio de piso a techo, madera, terraza y pérgola. La obra se termina en tu terreno.'],
  [80, 'Conectada y con energía propia', 'Internet satelital, Alexa, paneles y calentador solar, biodigestor y luces afuera.'],
  [99, 'Cae la noche', 'Se encienden las luces. Así se ve tu suite.'],
  [110, 'Suite para Airbnb o glamping', 'Llegan tus huéspedes; la misma suite también va en medio del bosque, con fogata.'],
  [135, 'Hotel y varias unidades', 'Varias habitaciones en un mismo terreno: nosotros las administramos y tú recibes la renta.'],
  [157, 'Listo para rentar', 'En semanas, no en meses, con energía propia y por menos de lo que cuesta construir tradicional.'],
]
const FIN_ARMADO = 176
/** Cómo entra Black Friday en la portada: 'a' contenedor rotulado, 'b' cierre en grande, 'ab' las dos. */
const PORTADA_BF: 'a' | 'b' | 'ab' = 'ab'
// «Lujo a menos de $X por m²»: $X es el tope por m² del cálculo redondeado ($699 → $700). Byron, 2026-11-02: el titular no lleva
// IVA ni excepciones; el IVA y por qué las unidades pequeñas cuestan más se ven solo en la calculadora y en el PDF.
const techoLujo = techoPromesa
let LUJO_M2_TECHO = techoLujo()

const ESTILOS = `
.p321 [data-carga] [data-letra]{transform:translateY(110%)}
.p321.arm-ini [data-a="contenedor"],.p321.arm-ini [data-a="camion"],.p321.arm-ini [data-a="grua"],.p321.arm-ini [data-a="pergola"],.p321.arm-ini [data-a="deck"],.p321.arm-ini [data-a="jacuzzi"],.p321.arm-ini [data-a="planta"],.p321.arm-ini [data-a="solar"],.p321.arm-ini [data-a="calentador"],.p321.arm-ini [data-a="antena"],.p321.arm-ini [data-a="alexa"],.p321.arm-ini [data-a="biodigestor"],.p321.arm-ini [data-a="lucesext"],.p321.arm-ini [data-a="bosque"],.p321.arm-ini [data-a="fogata"],.p321.arm-ini [data-a="unidad"],.p321.arm-ini [data-a="pareja"]{visibility:hidden}
.p321 .boton svg{transition:transform .25s cubic-bezier(.2,.7,.2,1)}
.p321 .boton:hover svg{transform:translateX(4px)}
.p321 .zoom img{transition:transform 1.4s cubic-bezier(.2,.7,.2,1)}
.p321 .zoom:hover img{transform:scale(1.04)}
.p321 .flotante{transform:translateY(140%) scale(.6);opacity:0;transition:transform .7s cubic-bezier(.34,1.56,.64,1),opacity .4s}
.p321 .flotante.ver{transform:none;opacity:1}
@keyframes p321-sube{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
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

export default function GaleriaProyectos({ precios, oferta = null, bonos = [] }: { precios: PreciosVivos; oferta?: OfertaPublica | null; bonos?: Parameters<typeof listaBonos>[0] }) {
  // Precio vivo del Catálogo 321 (lo publica el cálculo): la calculadora, el PDF y los textos lo leen desde aquí.
  aplicarPrecios(precios)
  LUJO_M2_TECHO = techoLujo()
  const raiz = useRef<HTMLDivElement>(null)
  // La oferta tal como la ve el visitante: se apaga sola al vencer (el pie también la deja de nombrar).
  const { oferta: ofertaViva } = useOferta(oferta)
  // Black Friday dentro de la animación de la portada (Byron, 2026-11-03), sin cambiar nada más de ella:
  //  A · el contenedor llega rotulado con la oferta;  B · al final, sobre la foto real, la oferta en grande con su fecha.
  // Se apagan solas con la oferta. `?bf=a` o `?bf=b` muestra una sola (para comparar).
  const [variante, setVariante] = useState<'a' | 'b' | 'ab'>(PORTADA_BF)
  useEffect(() => { const v = new URLSearchParams(location.search).get('bf'); if (v === 'a' || v === 'b' || v === 'ab') setVariante(v) }, [])
  const rotuloBF = ofertaViva ? { marca: marcaOferta(ofertaViva.nombre), fecha: `Hasta el ${ultimoDia(ofertaViva.termina)}`, pct: descuentoMaximo(ofertaViva) } : null
  const [abierto, setAbierto] = useState<{ p: Proyecto; i: number } | null>(null)
  const [paso, setPaso] = useState(0)
  const [quieto, setQuieto] = useState(false)
  const [flotante, setFlotante] = useState(false)
  // La foto final de la portada (216 KB) se pide cuando la portada ya se pintó, no antes: así no compite con lo primero que se ve.
  const [fotoFinalLista, setFotoFinalLista] = useState(false)
  useEffect(() => { const t = window.setTimeout(() => setFotoFinalLista(true), 3500); return () => window.clearTimeout(t) }, [])
  // Mientras la calculadora, la reserva o la portada de la oferta están en pantalla, el botón flotante se esconde: tienen sus propios botones.
  const [enCalculadora, setEnCalculadora] = useState(false)
  useEffect(() => {
    const els = ['arma', 'reservar', 'black-friday'].map((id) => document.getElementById(id)).filter(Boolean) as HTMLElement[]
    if (!els.length || !('IntersectionObserver' in window)) return
    const vistos = new Set<Element>()
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => { if (e.isIntersecting) vistos.add(e.target); else vistos.delete(e.target) })
      setEnCalculadora(vistos.size > 0)
    }, { rootMargin: '-20% 0px -20% 0px' })
    els.forEach((el) => io.observe(el)); return () => io.disconnect()
  }, [])

  const construidos = useMemo(() => PROYECTOS.filter(p => p.categoria !== MODELOS), [])
  const modelos = PROYECTOS.filter(p => p.categoria === MODELOS)
  const operando = construidos.filter(p => p.operando).length
  const final = construidos[0]
  const videoMascara = videoDe(construidos.find(p => videoDe(p)))
  // Antes y después: por ahora solo la casa de varios contenedores (ilustración) hasta tener fotos de obra a la altura.
  const pares: Par[] = useMemo(() => [
    { nombre: 'Casa de varios contenedores', antes: '/proyectos/ilustracion/antes.webp', despues: '/proyectos/ilustracion/despues.webp', textoAntes: 'Montaje', textoDespues: 'Terminada', nota: 'Ilustración' },
  ], [])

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

        // 1 · Portada: llega el camión, la grúa levanta el contenedor y lo baja sobre sus bases; se abre a la luz, gana
        //     madera, terraza y pérgola; anochece y se encienden las luces. El dibujo sin mover nada es el estado final.
        const DX = -270, DY = -70           // el contenedor sobre la plataforma del camión, respecto a su lugar final
        const TOPE = 420                    // borde de arriba del contenedor en su lugar (cable hasta ahí)
        gsap.set(a('camion'), { x: -1700 })
        a('rueda').forEach((el) => gsap.set(el, { svgOrigin: (el as HTMLElement).dataset.o }))
        gsap.set(a('contenedor'), { x: DX - 1700, y: DY })
        gsap.set(a('carro'), { x: DX })
        gsap.set(a('cable'), { attr: { y2: -380 } })
        gsap.set(a('piel'), { transformOrigin: '50% 0%' })
        gsap.set(a('alero'), { scaleX: 0, transformOrigin: '50% 50%' })
        gsap.set(a('led'), { opacity: 0 })
        gsap.set(a('deck'), { scaleX: 0, transformOrigin: '0% 50%' })
        gsap.set(a('baranda'), { scaleY: 0, transformOrigin: '50% 100%' })
        gsap.set(a('jacuzzi'), { scale: 0, transformOrigin: '50% 100%' })
        gsap.set(a('pergola'), { opacity: 0 })
        gsap.set(a('viga'), { scaleX: 0, transformOrigin: '0% 50%' })
        gsap.set(a('liston'), { y: -240, opacity: 0 })
        gsap.set(a('planta'), { scale: 0, transformOrigin: '50% 100%' })
        // Extras, usos y gente: escondidos hasta su paso
        gsap.set([...a('solar'), ...a('calentador'), ...a('antena')], { y: -60, opacity: 0 })
        gsap.set(a('alexa'), { scale: 0, transformOrigin: '50% 50%' })
        gsap.set(a('biodigestor'), { opacity: 0, y: 30 })
        gsap.set(a('lucesext'), { opacity: 0 })
        gsap.set(a('arbol'), { scaleY: 0, transformOrigin: '50% 100%' })
        gsap.set(a('fogata'), { opacity: 0 })
        gsap.set(a('unidad'), { opacity: 0, y: -260 })
        gsap.set(a('pareja'), { opacity: 0 })
        gsap.set(a('llega'), { x: -1100, opacity: 1 })
        gsap.set(a('sale'), { opacity: 0, x: 0 })
        gsap.set(a('hotel'), { opacity: 0, y: -40 })
        const lienzo = r.querySelector('[data-a="lienzo"]')
        r.classList.remove('arm-ini') // ya están en su posición inicial: se pueden ver
        let pasoActual = 0
        const tl = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: {
            trigger: '#armado', start: 'top top', end: 'bottom bottom', scrub: 0.7,
            onUpdate: (st) => {
              const t = st.progress * FIN_ARMADO
              let n = 0
              PASOS_ARMADO.forEach(([desde], k) => { if (t >= desde) n = k })
              if (n !== pasoActual) { pasoActual = n; setPaso(n) }
              setFlotante(st.progress > 0.9)
            },
          },
        })
        tl.to(a('camion'), { x: 0, duration: 16, ease: 'power2.out' }, 0)
          .to(a('contenedor'), { x: DX, duration: 16, ease: 'power2.out' }, 0)
          .to(a('rueda'), { rotation: 1080, duration: 16, ease: 'power2.out' }, 0)
          // La grúa baja el cable, lo engancha y lo sube fuera del cuadro
          .to(a('cable'), { attr: { y2: TOPE + DY }, duration: 4, ease: 'power1.inOut' }, 16)
          .to(a('contenedor'), { y: -800, duration: 10, ease: 'power2.in' }, 21)
          .to(a('cable'), { attr: { y2: TOPE - 800 }, duration: 10, ease: 'power2.in' }, 21)
          .to(a('camion'), { x: 1800, duration: 8, ease: 'power2.in' }, 29)
          .to(a('rueda'), { rotation: 2520, duration: 8, ease: 'power2.in' }, 29)
          // La lleva sobre sus bases y la baja
          .to([...a('carro'), ...a('contenedor')], { x: 0, duration: 6, ease: 'power1.inOut' }, 31)
          .to(a('contenedor'), { y: 0, duration: 11, ease: 'power2.inOut' }, 37)
          .to(a('cable'), { attr: { y2: TOPE }, duration: 11, ease: 'power2.inOut' }, 37)
          .to(a('contenedor'), { y: 5, duration: 1, ease: 'power1.out' }, 48)
          .to(a('contenedor'), { y: 0, duration: 1.5, ease: 'bounce.out' }, 49)
          .to(a('cable'), { attr: { y2: -380 }, duration: 4 }, 50)
          .to(a('grua'), { x: 700, opacity: 0, duration: 6, ease: 'power2.in' }, 51)
          // Se abre a la luz: la piel de acero se enrolla y aparece la suite de lujo
          .to(a('piel'), { scaleY: 0, duration: 6, ease: 'power2.inOut' }, 56)
          .to(a('alero'), { scaleX: 1, duration: 3, ease: 'power3.out' }, 62)
          .to(a('led'), { opacity: 1, duration: 2 }, 64)
          .to(a('deck'), { scaleX: 1, duration: 5, ease: 'power3.out' }, 64)
          .to(a('baranda'), { scaleY: 1, duration: 3, ease: 'back.out(2)' }, 68)
          .to(a('pergola'), { opacity: 1, duration: 1 }, 69)
          .to(a('viga'), { scaleX: 1, duration: 3, ease: 'power3.out' }, 69)
          .to(a('liston'), { y: 0, opacity: 1, duration: 3, stagger: 0.4, ease: 'bounce.out' }, 71)
          .to(a('jacuzzi'), { scale: 1, duration: 3, ease: 'back.out(2.2)' }, 75)
          .to(a('planta'), { scale: 1, duration: 3, stagger: 0.8, ease: 'back.out(2.2)' }, 76)
          // Los extras, uno por uno
          .to(a('antena'), { y: 0, opacity: 1, duration: 3, ease: 'back.out(2)' }, 80)
          .to(a('solar'), { y: 0, opacity: 1, duration: 3, ease: 'back.out(2)' }, 82.5)
          .to(a('calentador'), { y: 0, opacity: 1, duration: 3, ease: 'back.out(2)' }, 85)
          .to(a('alexa'), { scale: 1, duration: 2, ease: 'back.out(3)' }, 87.5)
          .to(a('biodigestor'), { y: 0, opacity: 1, duration: 3, ease: 'power3.out' }, 91)
          .to(a('lucesext'), { opacity: 1, duration: 3 }, 94)
          // Se hace de noche, igual que antes
          .to(a('sol'), { y: 460, duration: 10 }, 99)
          .to(a('noche'), { opacity: 0.93, duration: 10 }, 99)
          .to('[data-c="sobre-armado"]', { color: C.papel, duration: 6 }, 100)
          .to(a('estrellas'), { opacity: 1, duration: 6 }, 104)
          .to(a('luz'), { opacity: 0.92, duration: 4 }, 104)
          .to(a('brillo'), { opacity: 1, duration: 4 }, 105)
          .to(a('resplandor'), { opacity: 1, duration: 5 }, 105)
          // Airbnb: llegan los huéspedes con maleta y entran; la pareja en la terraza
          .to(a('llega'), { x: 0, duration: 9, ease: 'power1.inOut' }, 110)
          .to(a('llega'), { opacity: 0, duration: 1.5 }, 119)
          .to(a('pareja'), { opacity: 1, duration: 2 }, 116)
          // Glamping: crece el bosque y se prende la fogata
          .to(a('arbol'), { scaleY: 1, duration: 4, stagger: 0.8, ease: 'back.out(1.6)' }, 123)
          .to(a('fogata'), { opacity: 1, duration: 2 }, 127)
          // Hotel: la cámara se abre, llegan más unidades y el letrero
          .to(lienzo, { attr: { viewBox: VISTA_ABIERTA }, duration: 7, ease: 'power2.inOut' }, 135)
          .to(a('unidad'), { y: 0, opacity: 1, duration: 4, stagger: 2, ease: 'bounce.out' }, 137)
          .to(a('hotel'), { y: 0, opacity: 1, duration: 3, ease: 'back.out(2)' }, 143)
          // Varias unidades: el letrero se va y alguien sale con su maleta
          .to(a('hotel'), { opacity: 0, duration: 2 }, 148)
          .to(a('sale'), { opacity: 1, duration: 1 }, 148)
          .to(a('sale'), { x: 700, duration: 8, ease: 'power1.in' }, 149)
          // Final: se abre la foto real
          .fromTo('[data-c="foto-final"]', { clipPath: 'circle(0% at 50% 72%)' }, { clipPath: 'circle(150% at 50% 72%)', duration: 14, ease: 'power2.in' }, 159)
          .fromTo('[data-c="texto-final"]', { opacity: 0, y: 50 }, { opacity: 1, y: 0, duration: 4 }, 170)
          .to('[data-c="pasos-armado"]', { opacity: 0, duration: 3 }, 168)
          .to('[data-carga]', { opacity: 0, y: -50, duration: 6, ease: 'power2.in' }, 159)
          .fromTo('[data-c="bf-final"]', { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 5, ease: 'power2.out' }, 164)
          .to({}, { duration: 1 }, FIN_ARMADO - 1)

        // 2 · Franjas de palabras: corren solas y se aceleran e inclinan con la velocidad del scroll.
        const filas = gsap.utils.toArray<HTMLElement>('[data-marquesina]').map((el, k) => ({ el, x: 0, dir: k % 2 ? 1 : -1 }))
        const correr = () => {
          const v = Math.max(-60, Math.min(60, velocidad))
          for (const f of filas) {
            const mitad = f.el.scrollWidth / 2
            f.x += f.dir * (0.35 + Math.abs(v) * 0.25)
            if (f.x <= -mitad) f.x += mitad
            if (f.x > 0) f.x -= mitad
            f.el.style.transform = `translate3d(${f.x}px,0,0) skewX(${(-v * 0.12).toFixed(2)}deg)`
          }
        }
        gsap.ticker.add(correr)
        limpiar.push(() => gsap.ticker.remove(correr))

        // «321» con video: entra grande y se asienta.
        gsap.fromTo('[data-c="mascara"]', { scale: 1.9, letterSpacing: '0.04em' }, { scale: 1, letterSpacing: '-0.055em', ease: 'power2.out', scrollTrigger: { trigger: '#mascara', start: 'top 85%', end: 'center 55%', scrub: 0.6 } })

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
            gsap.fromTo(foto, { clipPath: 'inset(0% 0% 0% 100%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'none', scrollTrigger: { trigger: pn, containerAnimation: recorrido, start: 'left 95%', end: 'left 25%', scrub: true } })
            gsap.fromTo(pn.querySelectorAll('[data-letra]'), { yPercent: 115 }, { yPercent: 0, stagger: 0.025, duration: 0.9, ease: 'power4.out', scrollTrigger: { trigger: pn, containerAnimation: recorrido, start: 'left 55%', toggleActions: 'play none none reverse' } })
            gsap.fromTo(pn.querySelector('[data-c="numero"]'), { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, ease: 'power3.out', duration: 1, scrollTrigger: { trigger: pn, containerAnimation: recorrido, start: 'left 60%', toggleActions: 'play none none reverse' } })
            gsap.fromTo(pn.querySelectorAll('[data-c="panel-dato"]'), { y: 30, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.1, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: pn, containerAnimation: recorrido, start: 'left 45%', toggleActions: 'play none none reverse' } })
          })
        })

        // Títulos de sección: letras que suben al entrar. Bloques: suben y aparecen.
        gsap.utils.toArray<HTMLElement>('[data-titulo]').forEach((el) => {
          gsap.fromTo(el.querySelectorAll('[data-letra]'), { yPercent: 115 }, { yPercent: 0, stagger: 0.018, duration: 1, ease: 'power4.out', scrollTrigger: { trigger: el, start: 'top 85%', once: true } })
        })
        gsap.utils.toArray<HTMLElement>('[data-entra]').forEach((el) => {
          gsap.from(el, { y: 70, opacity: 0, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 88%' } })
        })
        // Fotos de los modelos: entran con cortina de abajo hacia arriba.
        gsap.utils.toArray<HTMLElement>('[data-cortina]').forEach((el) => {
          gsap.fromTo(el, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.4, ease: 'power4.inOut', scrollTrigger: { trigger: el, start: 'top 85%', once: true } })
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
      // La página cambia de alto después de cargar (fotos, calculadora): se recalculan las posiciones para que ninguna
      // foto quede tapada por su cortina ni ninguna animación se dispare en el lugar equivocado.
      let espera = 0
      const recalcular = () => { window.clearTimeout(espera); espera = window.setTimeout(() => ScrollTrigger.refresh(), 200) }
      const ro = new ResizeObserver(recalcular)
      ro.observe(document.body)
      window.addEventListener('load', recalcular)
      limpiar.push(() => { ro.disconnect(); window.removeEventListener('load', recalcular); window.clearTimeout(espera) })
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
  const waGeneral = enlaceWa('Hola, vi su página de cargotectura y quiero cotizar mi proyecto.')

  return (
    <div ref={raiz} className="p321 arm-ini min-h-screen font-light tracking-[-0.01em]" style={{ background: C.papel, color: C.carbon }}>
      <style>{ESTILOS}</style>
      <Cursor />
      {/* La página en 20 segundos: a los 4 s, una vez por visitante */}
      <ResumenPagina operando={operando} oferta={ofertaViva} />

      {/* Black Friday (lib/oferta-reserva.ts): cinta que se desplaza arriba de todo y franja fija que aparece al terminar la animación;
          las dos se apagan solas al vencer */}
      <CintaBlackFriday inicial={oferta} />
      <FranjaBlackFriday inicial={oferta} />

      {/* Franja de aviso */}
      <div className="relative z-30 flex items-center justify-center gap-3 px-4 py-2.5 text-[14px] sm:text-[16px] font-normal" style={{ background: C.cielo, color: C.brasa }}>
        <span>{operando > 0 ? `${operando} proyectos ya reciben huéspedes.` : 'Proyectos en contenedor en Ecuador.'}</span>
        <a href="#invertir" className="boton shrink-0 inline-flex items-center gap-1.5 rounded-[10px] px-3 py-1 text-white" style={{ background: C.brasa }}>
          Invertir <ArrowRight size={15} />
        </a>
      </div>

      {/* 1 · Portada: el contenedor se arma mientras bajas */}
      <section id="armado" className={quieto ? 'relative h-[100svh]' : 'relative h-[720vh]'}>
        <div className="sticky top-0 h-[100svh] overflow-hidden">
          <div data-a="noche" className="absolute inset-0" style={{ background: '#1c1a25', opacity: 0 }} />
          {/* El dibujo ocupa la parte de abajo y se ve entero en cualquier pantalla (no se recorta). */}
          <div className="absolute inset-x-0 bottom-0 top-[30%] lg:top-[36%] [@media(orientation:landscape)_and_(max-height:820px)]:top-[50%] 2xl:top-[40%]"><Armado abierta={quieto} rotulo={variante !== 'b' ? rotuloBF : null} /></div>

          <div data-c="sobre-armado" className="absolute inset-0 z-20 pointer-events-none" style={{ color: quieto ? C.papel : C.carbon }}>
            <header data-c="cabecera" className="pointer-events-auto flex items-start justify-between gap-6 px-4 sm:px-8 pt-5">
              <a href="#" aria-label={`${EMPRESA.nombre} · cargotectura`} className="flex items-baseline gap-3 sm:gap-4" style={{ color: 'inherit' }}>
                <span className="leading-[0.8] tracking-[-0.04em] text-[88px] sm:text-[130px] 2xl:text-[170px] [@media(orientation:landscape)_and_(max-height:820px)]:text-[96px]" style={marcaFuente}>{EMPRESA.marca}</span>
                <span className="text-[22px] sm:text-[34px] italic tracking-[0.01em] leading-none" style={serif}>cargotectura</span>
              </a>
              <nav className="relative z-10 hidden md:flex flex-wrap justify-end gap-x-5 gap-y-1 mt-2 text-[14px] font-normal opacity-70 hover:opacity-100 transition-opacity" style={{ color: 'inherit' }}>
                <a href="#carrusel" className="hover:underline underline-offset-4">Proyectos</a>
                <a href="#arma" className="hover:underline underline-offset-4">Arma el tuyo</a>
                {modelos.length > 0 && <a href="#modelos" className="hover:underline underline-offset-4">Modelos listos</a>}
                <a href="/cargotectura/costos" className="hover:underline underline-offset-4">Costos</a>
                <a href="#invertir" className="hover:underline underline-offset-4">Invertir</a>
              </nav>
            </header>
            <div data-carga className="mt-4 sm:mt-5 px-4 sm:px-8 max-w-[720px] 2xl:max-w-[1000px]">
              <h1 className="mb-2 text-[12px] sm:text-[13px] 2xl:text-[16px] font-normal uppercase tracking-[0.08em] opacity-75">Cargotectura de lujo en Ecuador</h1>
              <p className="text-[36px] sm:text-[56px] lg:text-[64px] 2xl:text-[92px] leading-[0.95] tracking-[-0.03em] [@media(orientation:landscape)_and_(max-height:820px)]:text-[48px]" style={{ fontWeight: 300 }}>
                <Letras texto="De contenedor industrial a tu próximo lugar." />
              </p>
              <p className="mt-3 sm:mt-4 text-[20px] sm:text-[26px] 2xl:text-[34px] leading-[1.15]" style={serif}>
                Lujo a menos de <b className="font-normal" style={{ color: quieto ? C.calendula : C.brasa }}>{usd(LUJO_M2_TECHO)} por m²</b>. En semanas.
              </p>
            </div>
            {/* Paso actual de la portada: qué está pasando en el dibujo */}
            <div data-c="pasos-armado" hidden={quieto} className="absolute left-4 right-4 sm:right-auto sm:left-8 bottom-[56vw] landscape:bottom-8 max-w-[440px] 2xl:max-w-[560px]" aria-live="polite">
              <div className="flex gap-1.5 lg:hidden" aria-hidden="true">
                {PASOS_ARMADO.map((_, k) => <span key={k} className="h-[3px] flex-1 max-w-6 rounded-full transition-all duration-500" style={{ background: 'currentColor', opacity: k <= paso ? 1 : 0.25 }} />)}
              </div>
              <p className="mt-3 lg:mt-0 text-[12px] font-normal uppercase opacity-70">{String(paso + 1).padStart(2, '0')} / {String(PASOS_ARMADO.length).padStart(2, '0')}</p>
              <p key={paso} className="mt-1 text-[22px] sm:text-[28px] leading-[1.05] animate-[p321-sube_.5s_ease-out]" style={serif}>{PASOS_ARMADO[paso][1]}</p>
              <p className="mt-1.5 text-[14px] sm:text-[15px] leading-[1.4] font-normal opacity-80">{PASOS_ARMADO[paso][2]}</p>
            </div>
            {!quieto && (
              <p className="absolute right-4 sm:right-8 bottom-6 sm:bottom-10 hidden sm:inline-flex items-center gap-2 text-[14px] font-normal">
                Baja para armarlo <ArrowDown size={16} className="animate-bounce" />
              </p>
            )}
          </div>

          {/* Final: se abre la foto real */}
          {final && (
            <div data-c="foto-final" className="absolute inset-0 z-10 flex items-center justify-center" style={{ background: '#1c1a25', clipPath: quieto ? 'none' : 'circle(0% at 50% 72%)' }}>
              {/* La foto a su tamaño natural como máximo: nunca agrandada */}
              <img src={fotoFinalLista || quieto ? imagenDe(portadaDe(final)) : undefined} alt={fotoFinalLista || quieto ? final.nombre : ''} className="max-h-full max-w-full object-contain" style={{ maxWidth: `min(100%, ${portadaDe(final).ancho}px)`, maxHeight: `min(100%, ${portadaDe(final).alto}px)` }} />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/0 to-black/30" />
              {/* B · Black Friday sobre la foto real, en clave editorial (Byron, 2026-11-03: el letrero «se ve cheap»): sin caja, un velo
                  oscuro desde arriba, letra de revista, filetes de latón y mucho aire. Se apaga sola con la oferta. */}
              <div data-c="bf-final" className="pointer-events-none absolute inset-0 z-20" style={quieto ? undefined : { opacity: 0 }}>
                {variante !== 'a' && rotuloBF && (<>
                  <div className="absolute inset-x-0 top-0 h-[90%]" style={{ background: 'linear-gradient(to bottom, rgba(11,10,15,.94) 0%, rgba(11,10,15,.84) 45%, rgba(11,10,15,.55) 70%, rgba(11,10,15,0) 100%)' }} />
                  {/* En pantallas anchas flota en la parte de arriba; en celular va dentro del bloque de abajo (no se monta nunca) */}
                  <div className="pointer-events-auto absolute inset-x-0 top-[21%] hidden sm:block"><BloqueBF r={rotuloBF} /></div>
                </>)}
              </div>
              <div data-c="texto-final" className="absolute left-4 sm:left-8 right-4 bottom-6 sm:bottom-12 z-20 text-white pointer-events-auto" style={quieto ? undefined : { opacity: 0 }}>
                {variante !== 'a' && rotuloBF && <div className="mb-6 sm:hidden"><BloqueBF r={rotuloBF} chico /></div>}
                <p className="text-[12px] sm:text-[13px] font-normal uppercase opacity-80">Así termina un contenedor</p>
                <p className="mt-1.5 sm:mt-2 text-[28px] sm:text-[56px] leading-[1]" style={serif}>{final.nombre}, {final.lugar.split(',')[0]}.</p>
                <div className="mt-4 sm:mt-6 flex flex-wrap gap-2 sm:gap-3">
                  <button onClick={() => abrir(final)} data-cursor="Ver" className="boton inline-flex items-center gap-2 rounded-[14px] bg-white px-4 py-2.5 sm:px-5 sm:py-3 text-[15px] sm:text-[18px] font-normal" style={{ color: C.carbon }}>Ver sus fotos <ArrowRight size={16} /></button>
                  <a href="#carrusel" className="boton inline-flex items-center gap-2 rounded-[14px] border border-white px-4 py-2.5 sm:px-5 sm:py-3 text-[15px] sm:text-[18px] font-normal">Todos los proyectos <ArrowDown size={16} /></a>
                  {/* En celular el botón flotante «Cotizar mi proyecto» ya aparece aquí: no se repite */}
                  <IrACotizar texto="Quiero cotizar" className="!hidden sm:!inline-flex sm:!py-3 sm:!text-[18px]" />
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Black Friday: la oferta completa, justo después de la portada */}
      <PortadaBlackFriday inicial={oferta} />

      {/* 2 · Franjas de palabras: papel, filetes finos y letra de revista; corre lento y se inclina apenas con el scroll */}
      <section aria-hidden="true" className="select-none overflow-hidden border-y py-10 sm:py-14" style={{ background: C.papel, color: C.carbon, borderColor: 'rgba(35,33,44,.14)' }}>
        <div className="overflow-hidden">
          <div data-marquesina className="flex w-max whitespace-nowrap will-change-transform">
            {[0, 1].map((copia) => (
              <span key={copia} className="flex items-center">
                {PALABRAS.map((w) => (
                  <span key={w} className="flex items-center px-6 sm:px-10 text-[56px] sm:text-[104px] leading-[1.05] tracking-[-0.02em]" style={serif}>
                    {w}<span className="ml-6 sm:ml-10 inline-block h-2 w-2 sm:h-3 sm:w-3 rotate-45" style={{ background: C.calendula }} />
                  </span>
                ))}
              </span>
            ))}
          </div>
        </div>
        <div className="mt-6 sm:mt-8 overflow-hidden border-t pt-6 sm:pt-8" style={{ borderColor: 'rgba(35,33,44,.10)' }}>
          <div data-marquesina className="flex w-max whitespace-nowrap will-change-transform">
            {[0, 1, 2].map((copia) => (
              <span key={copia} className="flex items-center">
                {FRASES.map((w) => (
                  <span key={w} className="flex items-center px-6 sm:px-8 text-[12px] sm:text-[14px] font-normal uppercase tracking-[0.32em]" style={{ color: C.pino }}>
                    {w}<span className="ml-6 sm:ml-8 opacity-40">/</span>
                  </span>
                ))}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* «321» gigante con video adentro: fondo oscuro, el video solo se ve dentro de las letras (bordes limpios) */}
      {videoMascara && (
        <section id="mascara" className="relative overflow-hidden px-4 sm:px-8 pt-16 pb-12 sm:pt-24 sm:pb-16" style={{ background: '#0b0a0f', color: C.papel }}>
          <div className="relative mx-auto aspect-[2.25/1] w-full max-w-[1500px] overflow-hidden">
            <VideoPerezoso src={videoMascara.archivo} poster={videoMascara.poster} className="absolute inset-0 h-full w-full object-cover" />
            {/* Negro × video = negro; blanco × video = video: así el video queda recortado por las letras */}
            <div className="absolute inset-0 flex items-center justify-center" style={{ background: '#0b0a0f', mixBlendMode: 'multiply' }}>
              <span data-c="mascara" className="block leading-[0.8] tracking-[-0.055em] text-[44vw] xl:text-[640px] will-change-transform" style={{ ...marcaFuente, color: '#fff' }}>{EMPRESA.marca}</span>
            </div>
          </div>
          <div className="mx-auto mt-8 flex max-w-[1500px] flex-wrap items-baseline justify-between gap-4 border-t pt-5" style={{ borderColor: 'rgba(253,248,236,.18)' }}>
            <p className="text-[22px] sm:text-[30px] italic" style={serif}>Cargotectura de lujo, hecha en Ecuador.</p>
            <p className="text-[12px] sm:text-[13px] font-normal uppercase tracking-[0.28em] opacity-60">Espacio · Luz · Orden</p>
          </div>
        </section>
      )}

      {/* 3 · Carrusel de proyectos */}
      <section id="carrusel" className="relative lg:h-[calc(var(--n)*100vh)]" style={{ ['--n' as string]: construidos.length + 0.6 }}>
        <div className="lg:sticky lg:top-0 lg:h-screen lg:overflow-hidden">
          <div className="px-4 sm:px-8 pt-24 pb-10 lg:absolute lg:left-8 lg:top-6 lg:z-10 lg:p-0">
            <h2 data-titulo className="text-[42px] lg:text-[15px] lg:font-normal lg:uppercase lg:tracking-[0.06em] leading-[1] tracking-[-0.03em]"><Letras texto="Proyectos que ya funcionan" /></h2>
          </div>
          <div data-c="pista" className="flex flex-col lg:flex-row lg:h-full lg:w-max will-change-transform">
            {construidos.map((p, k) => (
              <article key={p.slug} data-panel className="relative lg:h-screen lg:w-screen shrink-0 px-4 sm:px-8 pb-24 lg:pb-0 lg:grid lg:grid-cols-12 lg:gap-8 lg:items-center">
                <div className="lg:col-span-7 flex justify-center">
                  <CarruselProyecto p={p} prioridad={k < 2} />
                </div>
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
                    {p.reserva_url && <a href={p.reserva_url} target="_blank" rel="noopener noreferrer"
                      className="boton inline-flex items-center gap-2 rounded-[14px] border px-5 py-3 text-[18px] font-normal" style={{ borderColor: C.carbon }}>{p.reserva_texto || 'Ver el anuncio'} <ArrowRight size={17} /></a>}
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

      <div className="px-4 sm:px-8 pt-16 sm:pt-20 flex flex-wrap items-center gap-x-6 gap-y-3">
        <IrACotizar texto="Quiero uno así: cotizar mi proyecto" />
        <a href="/cargotectura/costos" className="boton inline-flex items-center gap-2 rounded-full border px-6 py-3.5 text-[18px] font-normal" style={{ borderColor: C.carbon, color: C.carbon }}>Ver cómo calculamos los precios <ArrowRight size={17} /></a>
        <p className="w-full text-[15px] font-normal opacity-70">Arma tu proyecto en la calculadora y recibe el precio al instante, o mira de dónde sale cada número.</p>
      </div>

      <div className="mt-20 sm:mt-28"><RecordatorioBlackFriday inicial={oferta} texto="Arma tu proyecto: el descuento de Black Friday aparece en tu precio." href="#arma" cta="Armar mi proyecto" /></div>

      {/* 4 · Antes y después */}
      {pares.length > 0 && (
        <section className="px-4 sm:px-8 pt-28 sm:pt-36">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-4">
              <p className="text-[13px] font-normal uppercase">Antes y después</p>
              <h2 data-titulo className="mt-3 text-[42px] sm:text-[56px] leading-[0.98] tracking-[-0.03em]" style={serif}><Letras texto="Arrastra y mira la transformación." /></h2>
              <p data-entra className="mt-5 max-w-sm text-[17px] leading-[1.4] font-normal opacity-80">Así llegan los contenedores y así los entregamos.</p>
              <div className="mt-7"><IrACotizar texto="Arma tu cotización" /></div>
            </div>
            <div className="lg:col-span-8" data-entra><AntesDespues pares={pares} /></div>
          </div>
        </section>
      )}

      {/* Sostenible por diseño: lo que el sistema constructivo cumple (sin cifras: nada inventado) */}
      <section className="px-4 sm:px-8 pt-28 sm:pt-36">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <p className="text-[13px] font-normal uppercase" style={{ color: C.pino }}>Sostenible por diseño</p>
            <h2 data-titulo className="mt-3 text-[38px] sm:text-[52px] leading-[0.98] tracking-[-0.03em]" style={serif}><Letras texto="Lujo que se sostiene solo." /></h2>
            <p data-entra className="mt-5 max-w-sm text-[17px] leading-[1.45] font-normal opacity-80">Construir con contenedores gasta menos, ensucia menos y, con su equipo, la suite produce su propia energía.</p>
          </div>
          <ul className="lg:col-span-8 grid gap-3 sm:grid-cols-2">
            {SOSTENIBLE.map(([t, d, icono]) => (
              <li key={t} data-entra className="flex gap-4 rounded-[20px] bg-white p-5">
                <svg viewBox="0 0 48 48" className="h-12 w-12 shrink-0" aria-hidden="true">{icono}</svg>
                <div><p className="text-[19px] leading-[1.15]">{t}</p><p className="mt-1 text-[15px] leading-[1.4] font-normal opacity-75">{d}</p></div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 5 · Arma tu contenedor */}
      <section id="arma" className="mt-28 sm:mt-36 px-4 sm:px-8 py-20 sm:py-28 scroll-mt-6" style={{ background: '#f4ecd9' }}>
        <p className="text-[13px] font-normal uppercase">Calculadora de inversión</p>
        <h2 data-titulo className="mt-3 mb-12 max-w-4xl text-[42px] sm:text-[64px] leading-[0.95] tracking-[-0.03em]"><Letras texto="Arma tu proyecto y mira cuánto te deja." /></h2>
        <Calculadora whatsapp={enlaceWa} onVerParecido={(s) => { const p = porSlug(s); if (p) abrir(p) }} nombreDe={(s) => porSlug(s)?.nombre} />
      </section>

      {/* Lo que recibes con 321: la lista única de bonos por etapa (capa permanente + la promo vigente) */}
      <BonosCargotectura permanentes={bonos} oferta={oferta} />

      {/* Reserva con el precio de hoy (monto del Catálogo 321) y, al lado, ver una obra o una videollamada con el equipo */}
      <ReservaCargotectura obrasHref="#carrusel" />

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
                  {(() => {
                    // Precio vivo del catálogo (Byron, 2026-11-04) y, en la oferta, el mismo descuento por tamaño de la calculadora (ahorro sin IVA).
                    const d = desdeModelo(p)
                    const pc = d && ofertaViva ? pctModulo(ofertaViva.descuentos, d.m2) : 0
                    if (!d) return <p className="text-[13px] font-normal uppercase">Modelo listo</p>
                    return <>
                      <p className={`text-[13px] font-normal uppercase ${pc ? 'line-through opacity-50' : ''}`}>Desde {usd(d.precio)} + IVA</p>
                      {pc > 0 && <p className="mt-0.5 text-[14px] font-medium"><span className="rounded px-1.5 py-0.5 text-[11px] uppercase tracking-[0.12em]" style={{ background: '#0b0a0f', color: C.calendula }}>Black Friday −{pc} %</span> desde {usd(d.precio - Math.round(d.precio * pc / 100))} + IVA</p>}
                    </>
                  })()}
                  <h3 className="mt-2 text-[32px] sm:text-[38px] leading-[1.02]" style={serif}>{p.nombre}</h3>
                  <a href={enlaceWa(`Hola, me interesa el modelo «${p.nombre}».`)} target="_blank" rel="noopener noreferrer" data-iman
                    className="boton mt-4 inline-flex items-center gap-1.5 rounded-[12px] px-4 py-2 text-[15px] font-normal text-white" style={{ background: C.carbon }}>
                    Quiero uno así <ArrowRight size={15} />
                  </a>
                </div>
              </article>
            ))}
          </div>
          <div className="px-4 sm:px-8 pt-10 flex justify-center"><IrACotizar texto="Cotizar el mío a mi medida" /></div>
        </section>
      )}

      <div className="mt-20 sm:mt-28"><RecordatorioBlackFriday inicial={oferta} /></div>

      {/* Invertir: con capital o con un terreno (lo que traía la presentación para inversionistas, sin cifras ni promesas) */}
      <section id="invertir" className="px-4 sm:px-8 pt-28 sm:pt-36 scroll-mt-6">
        <div data-entra className="rounded-[40px] px-6 py-14 sm:px-20 sm:py-24 grid gap-12 lg:grid-cols-12 lg:items-center" style={{ background: C.carbon, color: C.papel }}>
          <div className="lg:col-span-7">
            <p className="text-[13px] font-normal uppercase" style={{ color: C.calendula }}>Para inversionistas</p>
            <h2 data-titulo className="mt-3 text-[36px] sm:text-[52px] leading-[1]" style={serif}><Letras texto="¿Tienes capital o un terreno parado? Hagamos que te genere renta." /></h2>
            {/* Las dos columnas estiran al mismo alto y el botón va al pie: los dos quedan alineados y del mismo tamaño (Byron, 2026-11-03) */}
            <div className="mt-9 grid gap-10 sm:gap-6 sm:grid-cols-2">
              <div className="flex flex-col">
                <p className="text-[20px]" style={serif}>Con capital</p>
                <p className="mt-2 text-[16px] leading-[1.45] font-normal opacity-80">Arma el proyecto en la calculadora: precio de lujo, ocupación y tarifa medidas en tu ciudad, y en cuántos años se paga.</p>
                <div className="mt-auto pt-5"><IrACotizar texto="Calcular mi renta" className={BOTON_INVERTIR} /></div>
              </div>
              <div className="flex flex-col">
                <p className="text-[20px]" style={serif}>Con un terreno</p>
                <p className="mt-2 text-[16px] leading-[1.45] font-normal opacity-80">Tu terreno entra al proyecto como aporte: 321 diseña, construye y opera. La forma de participar se define con los números de tu lote.</p>
                <div className="mt-auto pt-5"><a href={enlaceWa('Hola 321, tengo un terreno y quiero saber cómo aportarlo a un proyecto de cargotectura. ¿Podemos conversar?')} target="_blank" rel="noopener noreferrer"
                  className={`boton inline-flex items-center gap-2.5 rounded-full border font-normal ${BOTON_INVERTIR}`} style={{ borderColor: 'rgba(253,248,236,.4)' }}>Tengo un terreno <ArrowRight size={19} /></a></div>
              </div>
            </div>
          </div>
          {construidos[0] && (
            <div className={`lg:col-start-9 lg:col-span-4 aspect-square overflow-hidden ${MARCO}`}><img src={imagenDe(fotoN(construidos[0], 3))} alt="" loading="lazy" className="h-full w-full object-cover" /></div>
          )}
        </div>
      </section>

      {/* Preguntas frecuentes (dudas de compra + datos estructurados para buscadores) */}
      <Preguntas onCotizar={() => document.getElementById('arma')?.scrollIntoView({ behavior: 'smooth', block: 'start' })} />

      <RecordatorioBlackFriday inicial={oferta} />

      {/* Cómo trabajamos: avanza con el scroll */}
      <ComoTrabajamos />
      <div className="px-4 sm:px-8 pt-6 flex justify-center"><IrACotizar texto="Empezar con mi cotización" /></div>

      {/* Llamado final: duro, orgulloso, una sola acción */}
      <section className="mt-28 sm:mt-36 px-4 sm:px-8 py-20 sm:py-28" style={{ background: C.carbon, color: C.papel }}>
        <p className="text-[13px] font-normal uppercase tracking-[0.08em]" style={{ color: C.calendula }}>{EMPRESA.marca} · Cargotectura de lujo</p>
        <h2 className="mt-5 max-w-[16ch] text-[52px] sm:text-[96px] lg:text-[120px] leading-[0.9] tracking-[-0.045em]" style={marcaFuente}>
          Lujo de verdad. <span style={{ color: C.calendula }}>En semanas.</span>
        </h2>
        <div className="mt-10 grid gap-8 lg:grid-cols-12 lg:items-end">
          <p className="lg:col-span-6 max-w-[38ch] text-[22px] sm:text-[28px] leading-[1.2]" style={serif}>
            Lujo a menos de {usd(LUJO_M2_TECHO)} por m². Sin esperar meses de obra. No vendemos casas baratas: vendemos espacio, luz y orden.
          </p>
          <div className="lg:col-span-6 lg:justify-self-end">
            <IrACotizar texto="Quiero mi cotización" className="!px-8 !py-6 !text-[22px] sm:!text-[28px]" />
            <p className="mt-3 text-[14px] font-normal opacity-70">O escríbenos: <a href={enlaceWa('Hola, quiero mi proyecto de lujo en contenedor. ¿Cuándo empezamos?')} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">te respondemos por WhatsApp con una propuesta</a>.</p>
          </div>
        </div>
      </section>

      {/* Pie con la marca enorme */}
      <footer className="mt-24 px-4 sm:px-8 pb-36 grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-5 leading-[0.78] tracking-[-0.05em] text-[40vw] sm:text-[220px] lg:text-[250px]" style={{ ...marcaFuente, color: C.pino }}>{EMPRESA.marca}</div>
        <div className="lg:col-span-7 grid gap-10 sm:grid-cols-2 content-start">
          <p className="text-[30px] leading-[1.08]" style={serif}>¿Cuál es el tuyo? Escríbenos y te respondemos con una propuesta.</p>
          <div>
            <a href={waGeneral} target="_blank" rel="noopener noreferrer" data-iman className="boton inline-flex items-center gap-2 rounded-[12px] px-4 py-2.5 text-[17px] font-normal" style={{ background: C.cielo, color: '#1a5b86' }}>Escribir por WhatsApp <ArrowRight size={16} /></a>
          </div>
          <div className="grid grid-cols-2 gap-6 sm:col-span-2 text-[15px] font-normal">
            <div>
              <p className="text-[12px] uppercase opacity-70">Contacto</p>
              <a href={waGeneral} target="_blank" rel="noopener noreferrer" className="mt-3 block underline-offset-4 hover:underline">{telefonoWa()}</a>
              <p className="mt-1">{EMPRESA.ciudad}</p>
              <p className="mt-1">{EMPRESA.sitio}</p>
            </div>
            <div>
              <p className="text-[12px] uppercase opacity-70">Proyectos</p>
              <ul className="mt-3 space-y-1">
                {PROYECTOS.map(p => <li key={p.slug}><button onClick={() => abrir(p)} className="hover:opacity-60 transition-opacity text-left">{p.nombre}</button></li>)}
                <li className="pt-2"><a href="/cargotectura/costos" className="underline underline-offset-4 hover:opacity-60 transition-opacity">Costos y precios</a></li>
                {ofertaViva && <li><a href={CONDICIONES_HREF} className="underline underline-offset-4 hover:opacity-60 transition-opacity">Condiciones de Black Friday</a></li>}
              </ul>
            </div>
          </div>
          <p className="text-[12px] font-normal opacity-60 sm:col-span-2">© {EMPRESA.nombre} · <a href="/privacidad" className="underline underline-offset-2">Política de privacidad</a> · <a href="/terminos" className="underline underline-offset-2">Términos y condiciones</a></p>
        </div>
      </footer>

      {/* Botón caléndula flotante: aparece cuando termina la portada */}
      <div className={`flotante fixed right-4 bottom-4 sm:right-8 sm:bottom-8 z-40 ${flotante && !enCalculadora ? 'ver' : ''}`}>
        <a href="#arma" onClick={(e) => { const el = document.getElementById('arma'); if (el) { e.preventDefault(); el.scrollIntoView({ behavior: 'smooth', block: 'start' }) } }} data-iman className="boton flex items-center gap-2 rounded-[18px] px-6 py-4 text-[18px] sm:text-[20px] font-normal" style={{ background: C.calendula, color: C.carbon }}>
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
              {abierto.p.credito && (
                <p className="mt-1 text-[12px] font-normal text-white/50">
                  Fuente: {abierto.p.credito_url ? <a href={abierto.p.credito_url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">{abierto.p.credito}</a> : abierto.p.credito}. Derechos reservados.
                </p>
              )}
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
