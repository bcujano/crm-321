'use client'

// Landing de aportantes de terreno. Mismo patrón que /cargotectura: scroll suave (Lenis, a demanda), recorrido pegado que avanza con el
// scroll (components/aportantes/Recorrido), entradas al llegar a la vista, botón fijo en celular y UN solo camino para el contacto: todo
// enlace a wa.me pasa por el Embudo del layout (medición, Pixel, UTM, lead en el CRM y mensaje ya escrito). Respeta «reducir movimiento».
// Ninguna cifra sobre lo que recibe el dueño (regla C): lo único numérico son los requisitos, que vienen de datos con su fuente.
import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, Check, Plus, X } from 'lucide-react'
import { EMPRESA, whatsappRedes } from '@/lib/empresa'
import { MENSAJE_APORTANTES } from '@/lib/aportantes-embudo'
import requisitos from '@/data/aportantes-requisitos.json'
import datos from '@/data/galeria-proyectos.json'
import Recorrido from '@/components/aportantes/Recorrido'

const C = { pino: '#006434', calendula: '#fcbd1c', cielo: '#a6dfff', brasa: '#dd5000', carbon: '#23212c', papel: '#fdf8ec' }
const serif = { fontFamily: 'var(--font-newsreader), Georgia, serif', fontWeight: 300 }
const WA = () => `https://wa.me/${whatsappRedes()}?text=${encodeURIComponent(MENSAJE_APORTANTES)}`

type Proyecto = { slug: string; nombre: string; lugar: string; categoria: string; descripcion: string; operando?: boolean; reserva_url?: string; reserva_texto?: string; portada?: string; medios: { tipo: string; archivo: string }[] }
const PROYECTOS = datos as Proyecto[]
/** Obras de 321 ya construidas (las mismas de /cargotectura): prueba que se puede verificar. */
const OBRAS = ['la-aldea-olon', 'gas-plaza-riobamba'].map((s) => PROYECTOS.find((p) => p.slug === s)).filter(Boolean) as Proyecto[]
const fotoDe = (p: Proyecto, n: number) => p.medios.filter((m) => m.tipo === 'foto')[n]?.archivo || p.medios[0].archivo

function Boton({ texto, origen, claro = false, className = '' }: { texto: string; origen: string; claro?: boolean; className?: string }) {
  return (
    <a href={WA()} data-origen={origen} target="_blank" rel="noopener noreferrer"
      className={`ap-boton inline-flex items-center justify-center gap-2.5 rounded-full px-7 py-4 text-[18px] sm:text-[20px] font-normal shadow-[0_10px_30px_rgba(35,33,44,.18)] min-h-[56px] ${className}`}
      style={claro ? { background: C.papel, color: C.carbon } : { background: C.calendula, color: C.carbon }}>
      {texto} <ArrowRight size={19} />
    </a>
  )
}

const SITUACIONES: [string, string][] = [
  ['Años pagando predial por un lote vacío', 'Cada año el terreno cuesta y no produce. Se hereda, se guarda y se va quedando.'],
  ['Hermanos, un terreno y nadie se pone de acuerdo', 'Partirlo en tres lo deja chico para todos. Un proyecto en conjunto puede dar a cada uno su parte.'],
  ['Te ofrecieron menos de lo que crees que vale', 'Antes de firmar una venta, mira qué se puede construir ahí y qué otras salidas tienes.'],
]

const PREGUNTAS: [string, string][] = [
  ['¿Tengo que vender mi terreno?', 'No. Vender es una opción tuya y asociarte es otra. En la revisión te explicamos cada camino con los datos de tu lote para que elijas con información.'],
  ['¿Cuánto voy a recibir?', 'No damos una cifra sin ver tu terreno: depende de lo que permite construir la normativa, del avalúo y del precio que esperas. Por eso empezamos con la revisión y no con una promesa.'],
  ['¿Y si aporto mi terreno y no me pagan?', 'Es la duda más importante y por eso va primero por escrito: cómo se reparte y cómo queda protegido tu aporte se define en un acuerdo que firmas solo después de entenderlo, con tu abogado si quieres. En la primera llamada no firmas ni pagas nada.'],
  ['¿Qué terrenos sirven?', `Terrenos en ${requisitos.zonas} de ${requisitos.m2_minimo} m² o más, con escrituras ${requisitos.escrituras}. Si tiene una construcción, también lo analizamos (puede entrar a análisis de demolición).`],
  ['¿Cuánto cuesta la revisión?', 'Nada. Es una videollamada de ' + requisitos.revision_minutos + ' minutos donde vemos qué se puede construir en tu terreno y cómo te pagarían si te asocias.'],
  ['¿Quién se encarga de los permisos y de la obra?', 'Nosotros. 321 gestiona el diseño, los permisos, la construcción y la venta del proyecto. Tú no manejas la obra.'],
  ['¿Qué necesito para empezar?', 'Escribirnos por WhatsApp con la ubicación de tu terreno (un pin o la dirección), su tamaño, si tienes las escrituras a tu nombre y el precio que esperas por él.'],
]

const PREGUNTAS_JSON_LD = {
  '@context': 'https://schema.org', '@type': 'FAQPage',
  mainEntity: PREGUNTAS.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
}

const ESTILOS = `
@keyframes ap321-sube{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
@keyframes ap321-corre{from{transform:translateX(0)}to{transform:translateX(-50%)}}
@keyframes ap321-levanta{from{transform:translateY(60px);opacity:0}to{transform:none;opacity:1}}
.ap321 .ap-boton svg{transition:transform .25s cubic-bezier(.2,.7,.2,1)}
.ap321 .ap-boton:hover svg{transform:translateX(4px)}
.ap321 [data-entra]{opacity:0;transform:translateY(28px);transition:opacity .8s ease,transform .8s cubic-bezier(.2,.7,.2,1)}
.ap321 [data-entra].ver{opacity:1;transform:none}
.ap321 .hero-letra{display:inline-block;animation:ap321-levanta .9s cubic-bezier(.2,.7,.2,1) both}
.ap321 .cinta{animation:ap321-corre 38s linear infinite}
@media (prefers-reduced-motion:reduce){
  .ap321 [data-entra]{opacity:1;transform:none;transition:none}
  .ap321 .hero-letra,.ap321 .cinta{animation:none}
}
`

export default function Pagina() {
  const [fijo, setFijo] = useState(false)
  const [enPie, setEnPie] = useState(false)
  const obras = useMemo(() => OBRAS, [])

  // Scroll suave + entradas + botón fijo (se enciende cuando la portada sale de pantalla y se apaga en el cierre).
  useEffect(() => {
    const reducir = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const limpiar: (() => void)[] = []
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('ver'); io.unobserve(e.target) } }), { rootMargin: '0px 0px -8% 0px' })
    document.querySelectorAll('.ap321 [data-entra]').forEach((el) => io.observe(el))
    limpiar.push(() => io.disconnect())

    const portada = document.getElementById('portada'), cierre = document.getElementById('cierre'), ruta = document.getElementById('como-funciona')
    const vistos = new Map<Element, boolean>()
    const io2 = new IntersectionObserver((es) => {
      es.forEach((e) => vistos.set(e.target, e.isIntersecting))
      setFijo(!(vistos.get(portada!) ?? true))
      setEnPie(!!vistos.get(cierre!) || !!vistos.get(ruta!))
    }, { threshold: 0 })
    if (portada) io2.observe(portada)
    if (cierre) io2.observe(cierre)
    if (ruta) io2.observe(ruta)
    limpiar.push(() => io2.disconnect())

    if (!reducir) {
      let vivo = true
      // El CRM pone overflow-x: hidden en html y body; eso rompe las vistas pegadas (sticky). «clip» corta igual.
      const antes = [document.documentElement.style.overflowX, document.body.style.overflowX]
      document.documentElement.style.overflowX = 'clip'; document.body.style.overflowX = 'clip'
      limpiar.push(() => { document.documentElement.style.overflowX = antes[0]; document.body.style.overflowX = antes[1] })
      import('lenis').then((m) => {
        if (!vivo) return
        const lenis = new m.default({ lerp: 0.1, wheelMultiplier: 1, smoothWheel: true, anchors: true, prevent: (n: HTMLElement) => !!n.closest?.('[role="dialog"]') })
        let raf = 0
        const tic = (t: number) => { lenis.raf(t); raf = requestAnimationFrame(tic) }
        raf = requestAnimationFrame(tic)
        limpiar.push(() => { cancelAnimationFrame(raf); lenis.destroy() })
      }).catch(() => undefined)
      limpiar.push(() => { vivo = false })
    }
    return () => limpiar.forEach((f) => f())
  }, [])

  const titular = 'Tu terreno parado puede ser un proyecto.'.split(' ')

  return (
    <div className="ap321 min-h-screen font-light tracking-[-0.01em]" style={{ background: C.papel, color: C.carbon }}>
      <style>{ESTILOS}</style>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(PREGUNTAS_JSON_LD) }} />

      {/* Cabecera */}
      <header className="relative z-20 flex items-center justify-between px-4 sm:px-8 py-4">
        <span className="text-[22px] tracking-[-0.03em]" style={{ fontFamily: 'var(--font-bricolage), var(--font-inter), sans-serif', fontWeight: 800 }}>{EMPRESA.marca}</span>
        <a href="#como-funciona" className="text-[15px] font-normal underline underline-offset-4">Cómo funciona</a>
      </header>

      {/* 1 · Portada: la promesa y el único paso siguiente */}
      <section id="portada" className="px-4 sm:px-8 pt-8 sm:pt-16 pb-16 sm:pb-24 grid gap-10 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-7">
          <p className="text-[13px] font-normal uppercase tracking-[0.06em]" style={{ color: C.pino }}>Para dueños de terreno · {requisitos.zonas}</p>
          <h1 className="mt-4 text-[44px] sm:text-[72px] lg:text-[84px] leading-[0.98] tracking-[-0.035em]" style={serif} aria-label="Tu terreno parado puede ser un proyecto.">
            {titular.map((w, i) => <span key={i} aria-hidden="true" className="hero-letra mr-[0.22em]" style={{ animationDelay: `${0.1 + i * 0.09}s` }}>{w}</span>)}
          </h1>
          <p className="mt-6 text-[22px] sm:text-[28px] leading-[1.2]" style={{ ...serif, color: C.pino }}>Tú pones el terreno. Nosotros, todo lo demás.</p>
          <p className="mt-5 max-w-[56ch] text-[17px] sm:text-[19px] leading-[1.5] font-normal opacity-85">
            En vez de venderlo barato o construir solo, aporta tu terreno a un proyecto de {EMPRESA.marca} y asóciate. Antes de decidir, revisamos contigo qué se puede construir ahí y cómo te pagan, sin costo.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row sm:items-center gap-4">
            <Boton texto="Quiero mi revisión sin costo" origen="Portada · Quiero mi revisión" className="w-full sm:w-auto" />
            <a href="#como-funciona" className="text-[16px] font-normal underline underline-offset-4 text-center">Ver cómo funciona</a>
          </div>
          <p className="mt-4 text-[14px] font-normal opacity-70">Videollamada de {requisitos.revision_minutos} minutos · desde {requisitos.m2_minimo} m² · {requisitos.zonas}</p>
        </div>
        <div className="lg:col-span-5">
          {/* Terreno que se vuelve proyecto: ilustración quieta, con el edificio dibujado «a lápiz» */}
          <div className="overflow-hidden rounded-[72px_4px_4px_4px] bg-white" style={{ aspectRatio: '4 / 3' }}>
            <svg viewBox="0 0 400 300" className="block h-full w-full" role="img" aria-label="Un terreno vacío con el dibujo de un edificio encima">
              <rect width="400" height="300" fill="#f6ecd0" />
              <circle cx="320" cy="62" r="26" fill={C.calendula} stroke={C.carbon} strokeWidth="3.5" />
              <rect y="240" width="400" height="60" fill="#ece2cb" /><path d="M0 240 H400" stroke={C.carbon} strokeWidth="2" />
              <path d="M30 240 l56 -40 h290 l-30 40 z" fill="#d6e8c8" stroke={C.carbon} strokeWidth="3" />
              <path d="M120 232 V120 H250 V232 M120 120 L185 86 L250 120" stroke={C.brasa} strokeWidth="3.5" strokeDasharray="7 6" fill="none" strokeLinejoin="round" />
              {[150, 190, 225].flatMap((x) => [140, 172, 204].map((y) => <rect key={`${x}-${y}`} x={x} y={y} width="16" height="16" fill="none" stroke={C.carbon} strokeWidth="2" strokeDasharray="4 3" opacity=".55" />))}
              {[70, 300, 335].map((x) => <path key={x} d={`M${x} 240 q-2 -14 -6 -22 M${x} 240 q1 -18 2 -28 M${x} 240 q3 -12 8 -20`} stroke="#4a8a3c" strokeWidth="3.5" strokeLinecap="round" fill="none" />)}
            </svg>
          </div>
          <p className="mt-3 text-[13px] font-normal opacity-60">Ilustración: así puede cambiar un terreno parado. No es un proyecto aprobado.</p>
        </div>
      </section>

      {/* Franja de palabras que corre */}
      <div className="overflow-hidden border-y py-3" style={{ borderColor: 'rgba(35,33,44,.2)', background: C.carbon, color: C.papel }} aria-hidden="true">
        <div className="cinta flex w-max gap-10 whitespace-nowrap text-[18px] sm:text-[22px]" style={serif}>
          {Array.from({ length: 2 }).flatMap((_, k) => ['Tu terreno', 'Un proyecto', 'Diseño', 'Permisos', 'Obra', 'Ventas', requisitos.zonas, 'Tú participas'].map((t, i) => <span key={`${k}-${i}`} className="flex gap-10">{t}<span style={{ color: C.calendula }}>◆</span></span>))}
        </div>
      </div>

      {/* 2 · El problema */}
      <section id="problema" className="px-4 sm:px-8 pt-24 sm:pt-32">
        <p data-entra className="text-[13px] font-normal uppercase tracking-[0.06em]" style={{ color: C.pino }}>¿Te suena?</p>
        <h2 data-entra className="mt-3 max-w-[18ch] text-[38px] sm:text-[56px] leading-[1] tracking-[-0.03em]" style={serif}>Un terreno parado no es un terreno seguro.</h2>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {SITUACIONES.map(([t, d], i) => (
            <div key={t} data-entra className="rounded-[28px] border p-6 sm:p-8" style={{ borderColor: 'rgba(35,33,44,.2)', background: '#fff', transitionDelay: `${i * 90}ms` }}>
              <X size={22} style={{ color: C.brasa }} aria-hidden="true" />
              <h3 className="mt-4 text-[26px] leading-[1.08]" style={serif}>{t}</h3>
              <p className="mt-3 text-[16px] leading-[1.5] font-normal opacity-80">{d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 3 · Cómo funciona la alianza: el recorrido que avanza con el scroll */}
      <Recorrido />

      {/* 4 · Qué recibe el dueño: las tres formas de participar */}
      <section id="salidas" className="px-4 sm:px-8 pt-24 sm:pt-32">
        <p data-entra className="text-[13px] font-normal uppercase tracking-[0.06em]" style={{ color: C.pino }}>Qué recibes</p>
        <h2 data-entra className="mt-3 max-w-[20ch] text-[38px] sm:text-[56px] leading-[1] tracking-[-0.03em]" style={serif}>Tres formas de participar. Se negocian con tu terreno.</h2>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {requisitos.salidas.map((s, i) => (
            <div key={s.clave} data-entra className="rounded-[28px] p-6 sm:p-8" style={{ background: i === 2 ? C.carbon : '#fff', color: i === 2 ? C.papel : C.carbon, border: i === 2 ? 'none' : '1px solid rgba(35,33,44,.2)', transitionDelay: `${i * 90}ms` }}>
              <span className="text-[13px] font-normal uppercase opacity-70">Opción {i + 1}</span>
              <h3 className="mt-3 text-[28px] leading-[1.05]" style={serif}>{s.titulo}</h3>
              <p className="mt-3 text-[16px] leading-[1.5] font-normal opacity-80">{s.texto}</p>
            </div>
          ))}
        </div>
        <p data-entra className="mt-6 max-w-[62ch] text-[16px] leading-[1.5] font-normal opacity-80">
          No ponemos una cifra sin ver tu terreno: lo que recibes se define con el avalúo, con lo que permite construir la normativa y con el precio que esperas por él, y queda por escrito antes de firmar.
        </p>
      </section>

      {/* 5 · El regalo: la revisión sin costo */}
      <section id="revision" className="px-4 sm:px-8 pt-24 sm:pt-32">
        <div data-entra className="rounded-[40px] px-6 py-12 sm:px-16 sm:py-20 grid gap-10 lg:grid-cols-12 lg:items-center" style={{ background: C.carbon, color: C.papel }}>
          <div className="lg:col-span-7">
            <p className="text-[13px] font-normal uppercase" style={{ color: C.calendula }}>Para empezar, sin costo</p>
            <h2 className="mt-3 text-[34px] sm:text-[52px] leading-[1]" style={serif}>Revisamos tu terreno en una videollamada de {requisitos.revision_minutos} minutos.</h2>
            <ul className="mt-8 space-y-4 text-[17px] leading-[1.45] font-normal">
              {['Qué se puede construir en tu terreno: usos, alturas y edificabilidad que permite la normativa.', 'Cómo te pagarían si te asocias, entre las tres formas de participar.', 'Si conviene más asociarte, permutarlo o venderlo, con los datos de tu lote.'].map((t) => (
                <li key={t} className="flex gap-3"><Check size={22} className="mt-0.5 shrink-0" style={{ color: C.calendula }} aria-hidden="true" />{t}</li>
              ))}
            </ul>
            <p className="mt-6 max-w-[60ch] text-[14px] leading-[1.5] font-normal opacity-70">Se hace con la ubicación de tu terreno o su clave catastral. Si está en Quito la revisamos con la normativa del Municipio; si está en los valles, lo conversamos en la llamada.</p>
          </div>
          <div className="lg:col-span-5">
            <Boton texto="Pedir mi revisión" origen="Revisión · Pedir mi revisión" claro className="w-full" />
            <p className="mt-3 text-[14px] font-normal opacity-70 text-center">Te respondemos por WhatsApp.</p>
          </div>
        </div>
      </section>

      {/* 6 · ¿Es para ti? El filtro, a la vista antes del contacto */}
      <section id="para-ti" className="px-4 sm:px-8 pt-24 sm:pt-32">
        <h2 data-entra className="max-w-[18ch] text-[38px] sm:text-[56px] leading-[1] tracking-[-0.03em]" style={serif}>¿Tu terreno califica?</h2>
        <div className="mt-10 grid gap-5 md:grid-cols-2">
          <div data-entra className="rounded-[28px] border p-6 sm:p-8" style={{ borderColor: C.pino, background: '#fff' }}>
            <p className="text-[13px] font-normal uppercase" style={{ color: C.pino }}>Es para ti si…</p>
            <ul className="mt-5 space-y-3 text-[17px] leading-[1.4] font-normal">
              {[`Tu terreno está en ${requisitos.zonas}.`, `Mide ${requisitos.m2_minimo} m² o más.`, `Las escrituras están ${requisitos.escrituras}.`, 'Sabes qué precio esperas por él.', 'Está vacío o tiene una construcción: también la analizamos.'].map((t) => (
                <li key={t} className="flex gap-3"><Check size={20} className="mt-0.5 shrink-0" style={{ color: C.pino }} aria-hidden="true" />{t}</li>
              ))}
            </ul>
          </div>
          <div data-entra className="rounded-[28px] border p-6 sm:p-8" style={{ borderColor: 'rgba(35,33,44,.2)', background: '#fff' }}>
            <p className="text-[13px] font-normal uppercase opacity-70">Todavía no es para ti si…</p>
            <ul className="mt-5 space-y-3 text-[17px] leading-[1.4] font-normal opacity-85">
              {[`Tu terreno mide menos de ${requisitos.m2_minimo} m².`, `Está fuera de ${requisitos.zonas}.`, 'Las escrituras no están a tu nombre o tienen problemas por resolver.'].map((t) => (
                <li key={t} className="flex gap-3"><X size={20} className="mt-0.5 shrink-0" style={{ color: C.brasa }} aria-hidden="true" />{t}</li>
              ))}
            </ul>
            <p className="mt-5 text-[14px] font-normal opacity-70">Te lo decimos sin vueltas, para que no pierdas tiempo.</p>
          </div>
        </div>
      </section>

      {/* 7 · Prueba: obras reales de 321, con enlace para verificarlas */}
      <section id="obras" className="px-4 sm:px-8 pt-24 sm:pt-32">
        <p data-entra className="text-[13px] font-normal uppercase tracking-[0.06em]" style={{ color: C.pino }}>Quién construye</p>
        <h2 data-entra className="mt-3 max-w-[20ch] text-[38px] sm:text-[56px] leading-[1] tracking-[-0.03em]" style={serif}>Obras de {EMPRESA.marca} que puedes ver.</h2>
        <p data-entra className="mt-5 max-w-[62ch] text-[17px] leading-[1.5] font-normal opacity-80">
          {EMPRESA.directorNombre}, {EMPRESA.directorCargo}. {EMPRESA.directorApoyo} Estas son obras ya construidas (no son proyectos de aportantes); cada proyecto en tu terreno se define según su normativa.
        </p>
        <div className="mt-10 grid gap-5 sm:grid-cols-2">
          {obras.map((p) => (
            <figure key={p.slug} data-entra className="overflow-hidden rounded-[28px] bg-white border" style={{ borderColor: 'rgba(35,33,44,.2)' }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={fotoDe(p, 1)} alt={`${p.nombre}, ${p.lugar}`} loading="lazy" className="h-[300px] sm:h-[380px] w-full object-cover" />
              <figcaption className="p-5 sm:p-6">
                <p className="text-[12px] font-normal uppercase opacity-70">{p.categoria} · {p.lugar}</p>
                <p className="mt-1 text-[26px] leading-[1.05]" style={serif}>{p.nombre}</p>
                <p className="mt-2 text-[15px] leading-[1.45] font-normal opacity-80">{p.descripcion}</p>
                {p.reserva_url && <a href={p.reserva_url} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block text-[15px] font-normal underline underline-offset-4">{p.reserva_texto || 'Verlo en línea'}</a>}
              </figcaption>
            </figure>
          ))}
        </div>
        <p data-entra className="mt-6 text-[15px] font-normal"><a href="/cargotectura" className="underline underline-offset-4">Ver todas las obras de {EMPRESA.marca}</a></p>
      </section>

      {/* 8 · Preguntas frecuentes */}
      <section id="preguntas" className="px-4 sm:px-8 pt-24 sm:pt-32">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <p className="text-[13px] font-normal uppercase tracking-[0.06em]" style={{ color: C.pino }}>Preguntas frecuentes</p>
            <h2 className="mt-3 text-[36px] sm:text-[50px] leading-[0.98] tracking-[-0.03em]" style={serif}>Lo que todo dueño pregunta antes de aportar.</h2>
          </div>
          <div className="lg:col-span-8 divide-y" style={{ borderColor: 'rgba(35,33,44,.15)' }}>
            {PREGUNTAS.map(([q, a]) => (
              <details key={q} className="group py-5">
                <summary className="flex cursor-pointer list-none items-start justify-between gap-6 text-[20px] sm:text-[22px] leading-[1.2] [&::-webkit-details-marker]:hidden">
                  {q}<Plus size={22} className="mt-1 shrink-0 transition-transform group-open:rotate-45" aria-hidden="true" />
                </summary>
                <p className="mt-3 max-w-[70ch] text-[17px] leading-[1.55] font-normal opacity-80">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* 9 · Cierre */}
      <section id="cierre" className="px-4 sm:px-8 pt-24 sm:pt-32 pb-16">
        <div data-entra className="rounded-[40px] px-6 py-14 sm:px-20 sm:py-24 text-center" style={{ background: C.pino, color: C.papel }}>
          <h2 className="mx-auto max-w-[18ch] text-[40px] sm:text-[68px] leading-[0.98] tracking-[-0.03em]" style={serif}>Antes de venderlo barato, mira lo que cabe en tu terreno.</h2>
          <p className="mx-auto mt-6 max-w-[48ch] text-[17px] sm:text-[19px] leading-[1.5] font-normal opacity-90">Escríbenos por WhatsApp con la ubicación de tu terreno y agendamos tu revisión sin costo.</p>
          <div className="mt-9 flex justify-center"><Boton texto="Quiero mi revisión sin costo" origen="Cierre · Quiero mi revisión" className="w-full sm:w-auto" /></div>
        </div>
        <footer className="mt-10 text-[13px] leading-[1.5] font-normal opacity-70 max-w-[80ch]">
          <p>{EMPRESA.nombre} · {EMPRESA.ciudad}. Esta página no es una oferta ni promete ganancias: las condiciones de cada alianza se definen por escrito y con los datos de cada terreno.</p>
          <p className="mt-2"><a href="/privacidad" className="underline underline-offset-2">Política de privacidad</a></p>
        </footer>
      </section>

      {/* Botón fijo en celular: aparece cuando la portada sale de pantalla y se esconde en el cierre */}
      <div className={`fixed inset-x-0 bottom-0 z-40 px-4 pb-4 pt-3 sm:hidden transition-transform duration-300 ${fijo && !enPie ? 'translate-y-0' : 'translate-y-full'}`} style={{ background: 'linear-gradient(to top, rgba(253,248,236,.96) 60%, rgba(253,248,236,0))' }} aria-hidden={!(fijo && !enPie)}>
        <a href={WA()} data-origen="Barra fija · Quiero mi revisión" target="_blank" rel="noopener noreferrer" tabIndex={fijo && !enPie ? 0 : -1}
          className="ap-boton flex min-h-[56px] w-full items-center justify-center gap-2.5 rounded-full px-6 text-[18px] font-normal shadow-[0_10px_30px_rgba(35,33,44,.25)]" style={{ background: C.calendula, color: C.carbon }}>
          Quiero mi revisión sin costo <ArrowRight size={19} />
        </a>
      </div>
    </div>
  )
}
