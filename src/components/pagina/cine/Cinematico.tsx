'use client'

// Tema «Del lote al sistema» (docs/35 §12). Mezcla las dos referencias que eligió Byron:
//   · igloo.inc — la escena 3D: un lote que se dibuja con luz, la red que pulsa y el edificio que se enciende desde adentro (escena.ts).
//   · landonorris.com — la historia de la persona: curvas de nivel, collage de fotos flotando, palabras escritas a mano que cambian,
//     tipografía condensada + cursiva y el panel final lima redondeado.
// El scroll manda: Lenis lo desliza con la configuración estándar (velocidad normal de la rueda, sin multiplicador) para que cada clic
// se vea como un deslizamiento continuo y no como un salto; GSAP ScrollTrigger lo convierte en avance de la escena y de los textos.
// Con «reducir movimiento» no hay scroll suavizado ni animaciones: la escena queda quieta y todo el texto a la vista.
import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, ArrowUpRight, ChevronDown, Gift, MessageCircle } from 'lucide-react'
import type { KitPagina } from '../PaginaPublica'
import type { ItemCatalogo } from '@/lib/pagina/tipos'
import { formatoUSD } from '@/lib/pagina/precios'
import { nombreCategoria, rutaProducto } from '@/lib/pagina/producto'
import { CINE as C } from './colores'
import type { Escena as TipoEscena, Punto } from './escena'
import Isometrico from './Isometrico'
import NombreVivo from './NombreVivo'
import FondoOpulento from './FondoOpulento'
import FotoViva from './FotoViva'
import TarjetaRegalo from '../TarjetaRegalo'
import { REGALOS, valorRegalo, valorTotalRegalos } from '@/lib/pagina/regalos-propios'
import { PRODUCTOS } from '@/lib/pagina/pedidos'

const L = {
  es: {
    cap: ['El predio', 'La obra', 'La venta', 'La persona', 'Cada capa, un sistema', 'Tu predio', 'Para usar hoy'],
    lineas: ['Todo empieza en un predio.', 'Lo que la norma permite, se levanta.', 'Y se enciende desde adentro.'],
    bajar: 'Baja', registrarme: 'Regístrate', compras: 'Mis compras', instalacion: 'Instalación', mes: '/mes', usuarios: 'usuarios incluidos',
    loQuiero: 'Lo quiero', estudioTitulo: 'Tu libro y tus reels, hechos en nuestro estudio IA', estudioTexto: 'Tú pones el tema; nosotros escribimos, diseñamos y producimos. Tu nombre en la portada, tu llamada a la acción en cada video.', masCompleto: 'El más completo', teLlega: 'Te llega en', regaloVisita: 'Tu regalo por visitarme', soloInforme: 'Solo el informe de tu predio cuesta', hoyGratis: 'hoy, todo gratis', loQuieroGratis: 'Lo quiero gratis', selloAro: 'REGALO · GRATIS · IA INMOBILIARIA · ', paraTi: 'para ti', mensual: 'Mensual', alDia: (v: string) => `Son ${v} al día`, servicios: 'Servicios', serviciosTexto: 'Lo que hago contigo y con mi equipo, de principio a fin. Un solo pago.', pagoUnico: 'pago único', gratis: 'Gratis', registrado: 'si te registras', promo: 'precio de promoción', modulos: 'Y por módulos',
    curso: 'Ver curso', regalo: 'Descargar', fuente: 'Respaldo', piso: 'Capa', preguntas: 'FAQs', visita: 'Visita presencial', tuLote: 'Tu predio se levanta arriba ↑',
    obra: 'Del predio al edificio', iso: ['Un predio.', 'La norma marca los retiros.', 'Lo verde se queda.', 'Se levanta, piso a piso.', 'Y cobra vida.'], hago: 'Lo que hago',
    ciudad: 'Un proyecto no termina en el edificio: termina en el barrio que lo vive.', invertir: 'Quiero invertir', terreno: 'Tengo un predio',
    msgInvertir: 'Quiero invertir en un proyecto inmobiliario.', msgTerreno: 'Tengo un predio y quiero desarrollarlo.',
    masTerreno: 'Más herramientas para tu predio', contenido: 'Para tu marketing y tu aprendizaje', giro: 'El giro',
    trae: '¿Qué te trae por aquí?', trayectoria: 'Trayectoria', mas: 'Más para tu negocio', clientes: 'Clientes', explorar: 'Explorar', contacto: 'Contacto', redes: 'Redes',
    agendar: 'Diagnóstico gratis', menu: 'Menú', cerrar: 'Cerrar', obras: 'Salón de obras', obraMano: 'Obra', enRedes: 'Lo que pasa en mis redes', clientesMano: 'Clientes', sigueme: 'Sígueme', directorio: 'Directorio del edificio', aulas: 'Aulas abiertas', entrarAula: 'Entrar al aula', biblioteca: 'Biblioteca y estudio', hablemos: 'Hablemos', quienSoy: 'Quién soy', capitulo: 'Capítulo', modulo: 'Módulo', enlaces: ['Lo que hago', 'Del predio al edificio', 'Tu predio', 'Trayectoria', 'Sistemas', 'Más para tu negocio'], derechos: 'Todos los derechos reservados.', privacidad: 'Medimos las visitas para mejorar esta página (incluye el Pixel de Meta). Aviso de privacidad', arriba: 'Volver arriba',
    opciones: [['Quiero invertir', 'Quiero invertir en un proyecto inmobiliario.'], ['Tengo un predio', 'Tengo un predio y quiero desarrollarlo.'], ['Comprar, vender o arrendar', 'Quiero comprar, vender o arrendar un inmueble.'], ['IA para mi empresa', 'Quiero un diagnóstico de IA para mi empresa.'], ['Quiero aprender', '']],
  },
  en: {
    cap: ['The property', 'The build', 'The sale', 'The person', 'Every layer, a system', 'Your property', 'Use it today'],
    lineas: ['It all starts with a lot.', 'What zoning allows, rises.', 'And it lights up from within.'],
    bajar: 'Scroll', registrarme: 'Sign up', compras: 'My purchases', instalacion: 'Setup', mes: '/mo', usuarios: 'users included',
    loQuiero: 'I want it', estudioTitulo: 'Your book and your reels, made in our AI studio', estudioTexto: 'You choose the topic; we write, design and produce. Your name on the cover, your call to action in every video.', masCompleto: 'Most complete', teLlega: 'Delivered in', regaloVisita: 'Your gift for visiting', soloInforme: 'The property report alone costs', hoyGratis: 'today, all free', loQuieroGratis: 'Get it free', selloAro: 'GIFT · FREE · AI REAL ESTATE · ', paraTi: 'for you', mensual: 'Monthly', alDia: (v: string) => `That's ${v} a day`, servicios: 'Services', serviciosTexto: 'What my team and I do with you, start to finish. One payment.', pagoUnico: 'one-time', gratis: 'Free', registrado: 'when you sign up', promo: 'promo price', modulos: 'And by module',
    curso: 'See course', regalo: 'Download', fuente: 'Source', piso: 'Layer', preguntas: 'FAQs', visita: 'On-site visit', tuLote: 'Your property rises above ↑',
    obra: 'From property to building', iso: ['A property.', 'Zoning sets the setbacks.', 'The green stays.', 'It rises, floor by floor.', 'And comes alive.'], hago: 'What I do',
    ciudad: "A project doesn't end at the building: it ends in the neighborhood that lives it.", invertir: 'I want to invest', terreno: 'I have a property',
    msgInvertir: 'I want to invest in a real estate project.', msgTerreno: 'I have a property and want to develop it.',
    masTerreno: 'More tools for your property', contenido: 'For your marketing and your learning', giro: 'The turn',
    trae: 'What brings you here?', trayectoria: 'Track record', mas: 'More for your business', clientes: 'Clients', explorar: 'Explore', contacto: 'Contact', redes: 'Social',
    agendar: 'Free check-up', menu: 'Menu', cerrar: 'Close', obras: 'Hall of works', obraMano: 'Works', enRedes: 'What’s up on my socials', clientesMano: 'Clients', sigueme: 'Follow me', directorio: 'Building directory', aulas: 'Open classrooms', entrarAula: 'Enter the classroom', biblioteca: 'Library and studio', hablemos: 'Let’s talk', quienSoy: 'Who I am', capitulo: 'Chapter', modulo: 'Module', enlaces: ['What I do', 'From property to building', 'Your property', 'Track record', 'Systems', 'More for your business'], derechos: 'All rights reserved.', privacidad: 'We measure visits to improve this page (including the Meta Pixel). Privacy notice', arriba: 'Back to top',
    opciones: [['I want to invest', 'I want to invest in a real estate project.'], ['I have a property', 'I have a property and want to develop it.'], ['Buy, sell or rent', 'I want to buy, sell or rent a property.'], ['AI for my company', 'I want an AI assessment for my company.'], ['I want to learn', '']],
  },
}

// Versión nueva del recorrido (?borrador=1, doc 35 §26). Byron: «nada de capítulos, no es un libro… quiero que mi página sea
// entendible hasta para el más tonto». Mismas animaciones, en el orden en que piensa quien llega (¿quién es? → ¿le creo? → ¿cómo
// trabaja? → ¿qué me ofrece? → ¿cómo empiezo?) y con títulos que se entienden solos.
const L2 = {
  es: {
    cap: ['El predio', 'La obra', 'La venta', 'Mi historia', 'Mi ventaja', 'Consulta tu predio', 'Para usar hoy'],
    obra: 'Mi método', metodoNombre: 'Desarrollo inmobiliario inteligente', loQueTeDoy: 'Lo que te doy en esta fase',
    iso: ['Ronda de fondeo y terreno.', 'Concepto, mercado y norma.', 'Anteproyecto, con lo verde adentro.', 'Preventa y obra, piso a piso.', 'Entrega y cierre: cobra vida.'],
    obras: 'Obras', giro: 'Trayectoria', mas: 'FAQs', directorio: 'Por módulos', aulas: 'Cursos', piso: 'Sistema', modulo: 'Módulo',
    cursos: 'Cursos', ir: 'Ver',
    // Las frases en que se rearma el nombre de la portada («línea 1|línea 2»).
    frasesNombre: ['DE LA IDEA|A LA VENTA', 'DESARROLLO|INTELIGENTE'],
    // El método (Byron: «ese es mi proceso y método; ahí entra todo lo que hago y ofrezco»). Cada producto dice qué es (gratis,
    // informe, sistema de IA o servicio), para qué sirve y cuánto cuesta, dentro de la fase donde se usa.
    fases: 'Lo que te doy', metodoTitulo: 'Lo que te doy en cada fase.',
    metodoTexto: 'Herramientas, informes, sistemas de IA y servicios para cada fase de tu proyecto, cada uno con lo que es, para qué sirve y cuánto cuesta. Muchos son gratis.',
    fase: 'Fase', enTodo: 'Y en toda tu empresa', enTodoTexto: 'Para dirigir, ordenar y formar a tu equipo, en cualquier fase.',
    hablaFase: 'Hablemos de esta fase', verObras: 'Mira las obras', verSistemas: '¿Lo quieres todo junto? Mira los sistemas completos', verEstudio: 'Tu libro y tus reels, hechos en nuestro estudio IA',
    consultaGratis: 'Consulta gratis la normativa de tu predio', chipGratis: 'Gratis', chipInforme: 'Informe', chipIA: 'Sistema de IA', chipServicio: 'Servicio', empezarGratis: 'Empezar gratis', pagoMes: 'al mes',
    sistemaPara: 'Los sistemas de IA con los que vendo mis proyectos, completos y listos para tu inmobiliaria o constructora: atienden, califican y dan seguimiento a cada cliente. La instalación se paga una vez; la mensualidad cubre el servicio.',
    biblioteca: 'Estudio IA', preguntas: 'FAQs',
    regalos: (n: number, v: string) => `${n} regalos gratis en tu camino${v ? ` · ${v} en valor de referencia` : ''}`, regaloFase: 'Regalo de esta fase', valorRef: 'valor de referencia', loQuieroGratis2: 'Lo quiero gratis',
    // Byron: «Consulta tu predio — Diseño?? debe tener coherencia y relacionarse». Cada pilar dice qué hace y qué puedes hacer tú
    // con eso, y el enlace lleva justo ahí (mismo orden que las palabras: Analizo tu predio, Construyo tu obra, Vendo con IA, Te enseño a hacerlo).
    pilarAccion: ['Qué se puede construir en él y cuánto vale, antes de comprarlo.', 'Lo diseño y lo levanto con mi propio equipo. Mira las obras.', 'Sistemas que atienden y venden las 24 horas. Ponlos en tu empresa.', 'Cursos para usar la IA en tu negocio.'],
  },
  en: {
    cap: ['The property', 'The build', 'The sale', 'My story', 'My edge', 'Look up your property', 'Use it today'],
    obra: 'My method', metodoNombre: 'Smart real estate development', loQueTeDoy: 'What I give you in this phase',
    iso: ['Funding round and land.', 'Concept, market and zoning.', 'Preliminary design, green inside.', 'Pre-sale and build, floor by floor.', 'Handover and closing: it comes alive.'],
    obras: 'Works', giro: 'Track record', mas: 'FAQs', directorio: 'By module', aulas: 'Courses', piso: 'System', modulo: 'Module',
    cursos: 'Courses', ir: 'See',
    frasesNombre: ['FROM IDEA|TO SALE', 'SMART|DEVELOPMENT'],
    fases: 'What I give you', metodoTitulo: 'What I give you in each phase.',
    metodoTexto: 'Tools, reports, AI systems and services for every phase of your project, each with what it is, what it is for and what it costs. Many are free.',
    fase: 'Phase', enTodo: 'And across your company', enTodoTexto: 'To lead, organize and train your team, in any phase.',
    hablaFase: 'Let’s talk about this phase', verObras: 'See the works', verSistemas: 'Want it all together? See the complete systems', verEstudio: 'Your book and your reels, made in our AI studio',
    consultaGratis: 'Look up your property’s zoning for free', chipGratis: 'Free', chipInforme: 'Report', chipIA: 'AI system', chipServicio: 'Service', empezarGratis: 'Start free', pagoMes: 'a month',
    sistemaPara: 'The AI systems I use to sell my projects, complete and ready for your real estate firm or builder: they serve, qualify and follow up every client. Setup is paid once; the monthly fee covers the service.',
    biblioteca: 'AI studio', preguntas: 'FAQs',
    regalos: (n: number, v: string) => `${n} free gifts along the way${v ? ` · ${v} in reference value` : ''}`, regaloFase: 'Gift for this phase', valorRef: 'reference value', loQuieroGratis2: 'Get it free',
    pilarAccion: ['What can be built on it and what it is worth, before you buy.', 'I design it and build it with my own team. See the works.', 'Systems that serve and sell around the clock. Put them in your company.', 'Courses to use AI in your business.'],
  },
}

// El orden de las partes. La nueva junta tu historia (la persona, lo que hago y la trayectoria), explica cómo trabajas antes de las
// obras y deja las preguntas para el final, antes de hablar.
const ORDEN_ACTUAL = ['viaje', 'manifiesto', 'persona', 'marquesina', 'hago', 'obra', 'obras', 'lote', 'giro', 'sistema', 'modulos', 'servicios', 'mas', 'academy', 'biblioteca', 'redes', 'contacto', 'yo']
// La nueva gira alrededor del método (doc 35 §27): la consulta del predio, los módulos y los servicios viven dentro de su fase.
const ORDEN_NUEVO = ['viaje', 'manifiesto', 'cinta', 'persona', 'marquesina', 'hago', 'giro', 'obra', 'metodo', 'obras', 'cinta2', 'sistema', 'academy', 'biblioteca', 'mas', 'redes', 'contacto', 'yo']

// Qué fases del método (por índice) pasan bajo cada frase del plano isométrico en la versión nueva: fondeo y terreno · concepto y
// mercado · anteproyecto y marketing · preventa, arranque, crédito puente y construcción (los pisos suben) · entrega y cierre.
const GRUPOS_ISO = [[0, 1], [2], [3, 4], [5, 6, 7, 8], [9]]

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

// La cinta de las reglas del método: corre de lado, inclinada como cinta de obra, entre las partes del recorrido. Lo que se
// repite se queda (Byron: «en todo el sitio se debe inyectar en el subconsciente»). Va fuera del componente: si se definiera
// adentro, cada render la volvería a montar y la animación se reiniciaría a la vista (Byron: «se nota que se reinicia»).
function Cinta({ textos, invertida }: { textos: string[]; invertida?: boolean }) {
  return (
  <div aria-label={textos.join(' · ')} className="relative z-10 overflow-hidden py-8" style={{ background: C.noche }}>
    {/* La banda (de borde a borde) es la que se inclina; el texto corre recto dentro de ella. */}
    <div className={`${invertida ? '' : 'pp-lava'} -mx-[5vw] overflow-hidden py-3`} style={{ transform: `rotate(${invertida ? 1.2 : -1.2}deg)`, ...(invertida ? { borderBlock: `1px solid ${C.lima}` } : {}) }}>
      <div className={`pp-cinta flex w-max whitespace-nowrap uppercase leading-none ${invertida ? 'pp-texto-lima' : ''}`} style={{ fontFamily: ANTON, fontSize: 'clamp(22px, 3vw, 40px)', ...(invertida ? { animationDirection: 'reverse' } : {}) }}>
        {Array.from({ length: 4 }, (_, k) => (
          <span key={k} aria-hidden className="flex">
            {textos.map((x) => <span key={x} className="px-6">{x} <span className="pl-6">✦</span></span>)}
          </span>
        ))}
      </div>
    </div>
  </div>
  )
}

export default function Cinematico({ k }: { k: KitPagina }) {
  const { d, idioma } = k
  const t = d.textos[idioma]
  const nueva = k.borrador
  const l = nueva ? { ...L[idioma], ...L2[idioma] } : { ...L2[idioma], ...L[idioma], cursos: 'iAcademy', ir: '', pilarAccion: [] as string[], metodoNombre: '' }
  const raiz = useRef<HTMLDivElement>(null)
  const lienzo = useRef<HTMLCanvasElement>(null)
  // Capa técnica sobre la escena (llamadas, cotas, ejes, cajetín): solo en la versión nueva (doc 35 §31).
  const capaTec = useRef<HTMLCanvasElement>(null)
  const [nombreVivo, setNombreVivo] = useState(false)
  // El nombre armado y quieto se ve con su letra de siempre (el h1); las partículas solo durante el efecto.
  const [nombreReposo, setNombreReposo] = useState(false)
  const idiomaRef = useRef(idioma)
  useEffect(() => { idiomaRef.current = idioma; escena.current?.idioma(idioma) }, [idioma])
  const escena = useRef<TipoEscena | null>(null)
  const [reducido, setReducido] = useState(false)
  const [sinWebgl, setSinWebgl] = useState(false)
  const [activo, setActivo] = useState(0)
  const [palabra, setPalabra] = useState(0)
  const [moduloActivo, setModuloActivo] = useState(0)
  const [menu, setMenu] = useState(false)
  const capitulosRef = useRef<{ id: string; nombre: string; href: string; n: number }[]>([])
  // La barra de arriba cambia a tinta oscura cuando pasa sobre una sección clara (las marcadas con data-claro).
  const [claro, setClaro] = useState(false)
  useEffect(() => {
    let pend = 0
    const revisar = () => {
      pend = 0
      const bajo = document.elementsFromPoint(window.innerWidth / 2, 34).find((e) => !e.closest('header'))
      setClaro(!!bajo?.closest('[data-claro]'))
    }
    const alMover = () => { if (!pend) pend = requestAnimationFrame(revisar) }
    revisar()
    window.addEventListener('scroll', alMover, { passive: true }); window.addEventListener('resize', alMover)
    return () => { window.removeEventListener('scroll', alMover); window.removeEventListener('resize', alMover); cancelAnimationFrame(pend) }
  }, [])
  // Índice del viaje: en qué capítulo está (por su número) y si la marca va sobre fondo claro. Se calcula en un solo cuadro por scroll.
  const [aqui, setAqui] = useState(0)
  const [aquiClaro, setAquiClaro] = useState(false)
  useEffect(() => {
    let pend = 0
    const revisar = () => {
      pend = 0
      let n = 0
      // Capítulos 1–3: el que tiene su texto a la vista dentro del viaje.
      const op = [0, 1, 2].map((i) => Number(getComputedStyle(document.querySelector(`[data-c="l${i}"]`) || document.body).opacity) || 0)
      const viaje = document.getElementById('viaje')?.getBoundingClientRect()
      // En la nueva el viaje es un solo tramo: cuenta desde que aparece «Quién soy».
      const enQuien = Number(getComputedStyle(document.querySelector('[data-c="quien"]') || document.body).opacity) || 0
      if (viaje && viaje.bottom > window.innerHeight * 0.5) { const m = Math.max(...op); if (nueva) n = Math.max(m, enQuien) > 0.3 ? 1 : 0; else if (m > 0.3) n = op.indexOf(m) + 1 }
      else for (const c of capitulosRef.current.slice(nueva ? 1 : 3)) {
        const el = document.querySelector(c.href)
        if (el && el.getBoundingClientRect().top <= window.innerHeight * 0.45) n = c.n
      }
      setAqui(n)
      const bajo = document.elementsFromPoint(window.innerWidth - 60, window.innerHeight - 30).find((e) => !e.closest('[data-indice]'))
      setAquiClaro(!!bajo?.closest('[data-claro]'))
    }
    const alMover = () => { if (!pend) pend = requestAnimationFrame(revisar) }
    revisar()
    window.addEventListener('scroll', alMover, { passive: true }); window.addEventListener('resize', alMover)
    return () => { window.removeEventListener('scroll', alMover); window.removeEventListener('resize', alMover); cancelAnimationFrame(pend) }
  }, [nueva])
  useEffect(() => {
    if (!menu) return
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenu(false) }
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [menu])
  const [loteListo, setLoteListo] = useState(false)

  const nombre = (x: ItemCatalogo) => (idioma === 'es' ? x.nombre_es : x.nombre_en)
  const desc = (x: ItemCatalogo) => (idioma === 'es' ? x.descripcion_es : x.descripcion_en)
  const carac = (x: ItemCatalogo) => (idioma === 'es' ? x.caracteristicas_es : x.caracteristicas_en) || []
  const ver = (s: string) => d.secciones.includes(s as never)
  const orden = (s: string) => ({ order: d.secciones.indexOf(s as never) + 1 })
  const paquetes = useMemo(() => { const p = d.sistemas.filter((x) => x.tipo === 'paquete'); return (p.length ? p : d.sistemas).slice(0, 8) }, [d.sistemas])
  const modulos = d.sistemas.filter((x) => !paquetes.includes(x) && x.tipo !== 'servicio')
  const servicios = d.sistemas.filter((x) => !paquetes.includes(x) && x.tipo === 'servicio')
  // Cada «Lo quiero» lleva a la landing del producto (Byron, 2026-10-28). La vista previa y el idioma viajan con el enlace.
  const consulta = (() => { const p = new URLSearchParams(); if (k.vp) p.set('vp', k.vp); if (idioma === 'en') p.set('lang', 'en'); const q = p.toString(); return q ? `?${q}` : '' })()
  const landing = (x: ItemCatalogo) => `/${d.slug}/${rutaProducto(x.codigo)}${consulta}`
  // Regalo de una sección (doc 35 §15): banda con botón y QR al final de esa sección.
  const catalogoTodo = [...d.sistemas, ...d.sueltos]
  const kitRegalo = REGALOS.find((r) => r.id === 'kit')
  const regaloEn = (seccion: string) => REGALOS.filter((r) => r.seccion === seccion).map((r) => (
    <TarjetaRegalo key={r.id} r={r} href={`/${d.slug}/regalo-${r.id}${consulta}`} idioma={idioma} catalogo={catalogoTodo} />
  ))
  const visita = d.sueltos.find((x) => x.codigo === 'VISITA_PRESENCIAL')
  const diagnostico = d.sueltos.find((x) => x.codigo === 'DIAGNOSTICO_ONLINE')
  const palabras = t.palabras.length ? t.palabras : ['']
  const topo = useMemo(() => curvas(1440, 1100), [])
  const [nom1, ...nomResto] = t.nombre.split(' ')
  const hayFotos = !!(d.fotos.retrato || d.fotos.retrato_movil || d.galeria.length)
  // Las fotos de Byron acompañan todo el recorrido, no solo su capítulo: retrato + collage, en orden y sin repetir seguidas.
  const fotos = [...new Set([d.fotos.retrato_movil || d.fotos.retrato, ...d.galeria.map((f) => f.url)].filter(Boolean) as string[])]
  const pies = new Map(d.galeria.map((f) => [f.url, f.pie || ''] as const))
  const encuadres = new Map(d.galeria.map((f) => [f.url, f.posicion || ''] as const))
  const foto = (i: number) => (fotos.length ? fotos[i % fotos.length] : null)
  const retrato = d.fotos.retrato_movil || d.fotos.retrato || null
  // Fotos de obra (la galería sin el retrato), en orden: acompañan la línea del tiempo, una por hito.
  const fotosObra = d.galeria.map((f) => f.url).filter((u) => u !== retrato)
  // Reparto de fotos de la nueva, sin repetir y cada una acorde a su lugar (Byron: «todas conmigo en la foto», «coherentes con el
  // contexto»): retrato → «Quién soy»; retratos[0..1] → collage; retratos[2] → final; `hago` → un panel cada una, en orden;
  // galería → un hito cada una, en orden (los hitos sin foto propia van sin foto). Sin retratos extra, el collage es el de siempre.
  // retratos: el primero es el principal del collage, el último es el del final y los del medio (hasta tres) van detrás del
  // principal (Byron: «añade fotos atrás de la principal, que sean tres, bien acomodadas para que se vean todas enteras»).
  const collage = nueva && d.retratos.length
    ? d.retratos.length > 2 ? d.retratos.slice(0, -1).slice(0, 4) : d.retratos.slice(0, 1)
    : [...(retrato ? [{ url: retrato, pie: '' }] : []), ...d.galeria].slice(0, 5)
  const fotosHago = nueva ? d.hago : []
  const retratoFinal = d.retratos.length > 1 ? d.retratos[d.retratos.length - 1].url : null
  // Marcas para la marquesina: lo que va después del cargo («Fundador y CEO · 321 … SAS · AiUDA»).
  const marcas = t.cargo.split('·').slice(1).map((x) => x.trim()).filter(Boolean)
  const pilares = ver('pilares') ? t.pilares : []
  const hitos = t.trayectoria || []
  const credAcademy = t.pilares.find((p) => /academy/i.test(p.titulo))?.credencial || ''
  // Directorio: el módulo i enciende su piso en el edificio (los módulos se reparten entre los pisos).
  const encenderModulo = (i: number) => {
    setModuloActivo(i)
    const total = escena.current?.pisosTotales || 12
    escena.current?.destacar(Math.min(total - 1, Math.floor((i / Math.max(1, modulos.length)) * total)))
  }
  // Las herramientas sueltas se ofrecen donde tienen sentido: las del terreno junto a «Consulta tu lote»,
  // las de contenido junto a Academy y las de consultoría en el cierre.
  const sueltos = ver('sueltos') ? d.sueltos : []
  const deTerreno = sueltos.filter((x) => ['municipio', 'inmobiliario'].includes(x.categoria))
  const deContenido = sueltos.filter((x) => ['ebooks', 'marketing'].includes(x.categoria))
  // El viaje completo, en el orden en que se recorre (doc 35 §24). Byron: «que el viaje sea coherente, fluido y conecte todo con
  // todo». Una sola numeración para los rótulos, el menú, el pie y el índice fijo; los capítulos que no se muestran no cuentan.
  const hayMas = (ver('logos') && d.logos.length > 0) || (ver('regalos') && d.regalos.length > 0) || (ver('prueba') && d.testimonios.length > 0) || (ver('preguntas') && t.preguntas.length > 0)
  // (Byron, 2026-10-29: «devuélveme la sección 5, Lo que hago»: los pilares vuelven; las diez fases van en «Mi método».)
  const panelesHago = pilares
  const conLote = ver('lote') && d.sueltos.some((x) => x.codigo === 'INFORME_LOTE')
  // El método: cada fase con los productos del catálogo que sirven en ella (por código, desde Mi página → Textos). Lo que no cae en
  // ninguna fase, y no se muestra en otra parte (los sistemas completos y lo del estudio IA), va a «Y en toda tu empresa».
  const porCodigo = new Map([...d.sistemas, ...d.sueltos].map((x) => [x.codigo, x]))
  const fases = (t.metodo || []).map((f) => ({ ...f, items: f.productos.split(',').map((c) => porCodigo.get(c.trim())).filter((x): x is ItemCatalogo => !!x) }))
  const enFases = new Set(fases.flatMap((f) => f.items.map((x) => x.codigo)))
  const enTodo = [...modulos, ...servicios, ...d.sueltos.filter((x) => !deContenido.includes(x))].filter((x) => !enFases.has(x.codigo))
  // Regalos del método (doc 35 §29): cada fase con el suyo; el total de valor de referencia sale del catálogo (regla C).
  const regalosFase = (n: number) => REGALOS.filter((r) => r.fase === n)
  const totalRegalos = valorTotalRegalos(catalogoTodo)
  const faseLote = Math.max(0, fases.findIndex((f) => f.items.some((x) => x.codigo === 'INFORME_LOTE')))
  const aSistemas = paquetes.length ? '#sistema' : modulos.length ? '#modulos' : '#servicios'
  // La versión nueva: el viaje es un solo tramo («Quién soy») y cada parte se llama por lo que es, sin números de capítulo.
  const capitulos = nueva ? ([
    ['quien', l.quienSoy, '#viaje', true],
    ['persona', l.cap[3], '#persona', true],
    ['hago', l.hago, '#hago', pilares.length > 0],
    ['giro', l.trayectoria, '#giro', !!t.giro],
    ['obra', l.obra, '#obra', true],
    ['metodo', l.fases, '#metodo', fases.length > 0],
    ['obras', l.obras, '#obras', t.obras.length > 0],
    ['sistema', l.cap[4], '#sistema', ver('sistema') && paquetes.length > 0],
    ['academy', l.cursos, '#academy', ver('academy') && d.cursos.length > 0],
    ['mas', l.mas, '#mas', hayMas],
    ['redes', l.enRedes, '#redes', d.redes.length > 0 && fotos.length >= 3],
    ['hablemos', l.hablemos, '#consultoria', true],
  ] as const).filter((c) => c[3]).map((c, i) => ({ id: c[0] as string, nombre: c[1] as string, href: c[2] as string, n: i + 1 })) : ([
    ['terreno', l.cap[0], '#viaje', true], ['construye', l.cap[1], '#viaje', true], ['venta', l.cap[2], '#viaje', true],
    ['persona', l.cap[3], '#persona', true],
    ['hago', l.hago, '#hago', pilares.length > 0],
    ['obra', l.obra, '#obra', true],
    ['lote', l.cap[5], '#lote', conLote],
    ['giro', l.trayectoria, '#giro', !!t.giro],
    ['sistema', l.cap[4], aSistemas, ver('sistema') && d.sistemas.length > 0],
    ['mas', l.mas, '#mas', hayMas],
    ['academy', 'iAcademy', '#academy', ver('academy') && d.cursos.length > 0],
    ['redes', l.enRedes, '#redes', d.redes.length > 0 && fotos.length >= 3],
    ['hablemos', l.hablemos, '#consultoria', true],
  ] as const).filter((c) => c[3]).map((c, i) => ({ id: c[0] as string, nombre: c[1] as string, href: c[2] as string, n: i + 1 }))
  const num = (id: string) => capitulos.find((c) => c.id === id)?.n ?? 0
  // Los cuatro pilares (las palabras de la portada: Analizo tu predio · Construyo tu obra · Vendo con IA · Te enseño a hacerlo) son la tesis del sitio: «Quién soy»
  // los presenta y cada capítulo lleva la marca del pilar que demuestra, así todo vuelve a la misma idea.
  // En la nueva, cada pilar lleva a donde se ve hecho: Diseño → Consulta tu predio, Construyo → Obras, IA → IA para tu empresa…
  const PILAR_CAP = nueva ? ['metodo', 'obras', 'sistema', 'academy'] : ['terreno', 'obra', 'sistema', 'academy']
  const pilaresSitio = (t.palabras || []).slice(0, 4).map((palabra, i) => ({ palabra, cap: capitulos.find((c) => c.id === PILAR_CAP[i]) }))
  const PILAR_DE: Record<string, number> = { terreno: 0, construye: 1, venta: 2, hago: -1, obra: 1, lote: 0, giro: 2, sistema: 2, mas: nueva ? -1 : 2, academy: 3, obras: 1 }
  const pilar = (id: string) => { const i = PILAR_DE[id]; return i != null && i >= 0 ? t.palabras?.[i] || '' : '' }
  capitulosRef.current = capitulos
  // La nueva tiene su propio manifiesto (Byron: «manifiesto diferente»): lo que gana quien llega, no un resumen de lo de arriba.
  const manifiesto = nueva ? t.promesa || t.manifiesto : t.manifiesto
  const saludo = `Hola, vengo de la página de ${t.nombre}.`
  const irA = (destino?: string) => (destino && destino.startsWith('#') ? { href: destino } : destino && destino !== 'whatsapp' ? { href: destino, target: '_blank', rel: 'noopener' } : null)

  // Palabras escritas a mano que se van cambiando.
  useEffect(() => {
    if (palabras.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const id = setInterval(() => setPalabra((i) => (i + 1) % palabras.length), 2200)
    return () => clearInterval(id)
  }, [palabras.length])

  // Escena 3D + scroll. Todo se carga aquí (three, gsap) para no pesar en los otros temas.
  useEffect(() => {
    let vivo = true
    const limpiar: (() => void)[] = []
    const reducir = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    setReducido(reducir)
    const liviana = window.innerWidth < 768 || (navigator.hardwareConcurrency || 8) <= 4
    // Escritorio con mouse (Byron, 2026-10-29: «el scroll en escritorio tiene saltos muy bruscos, no se aprecia el scroll journey;
    // en celular y tablet está excelente»). La rueda avanza a golpes de ~100 px: con «scrub» directo, cada golpe saltaba una animación
    // entera. En escritorio las animaciones siguen al scroll con un segundo de suavizado y la escena 3D se acerca a su punto sin saltar;
    // con el dedo (celular, tablet) todo queda como está.
    const ratonEscritorio = window.innerWidth >= 1024 && window.matchMedia('(pointer: fine)').matches
    // En la versión nueva el celular también suaviza el scroll y alarga los fundidos (Byron: «en móvil se pasa todo muy rápido»): un
    // deslizón con el dedo cubre mucho camino y, sin suavizado, cada escena se iba de golpe.
    const SC: true | number = ratonEscritorio ? 1 : nueva ? 0.7 : true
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
        try { escena.current = new Escena(lienzo.current, { liviana, quieta: reducir, capa: nueva ? capaTec.current : null }); escena.current.idioma(idiomaRef.current) } catch { setSinWebgl(true) }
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
        if (reducir) e.ponerAvance(1)
        // El final: la foto se vuelve un retrato de partículas (si la foto permite leerse).
        // La nueva no lo usa: el final es la foto real armándose piso por piso (Byron: «no se ve realista… exploremos otra más wow»).
        else if (!nueva) e.cargarRetrato(d.fotos.retrato || d.fotos.retrato_movil || '')
        // Imán: el objeto sigue al cursor (o al dedo) y un clic fuera de botones y enlaces lo hace latir.
        if (!reducir) {
          const mover = (ev: PointerEvent) => e.puntero((ev.clientX / window.innerWidth) * 2 - 1, -(ev.clientY / window.innerHeight) * 2 + 1)
          const salir = () => e.soltar()
          const tocar = (ev: PointerEvent) => { if (!(ev.target as HTMLElement).closest?.('a,button,input,textarea,select,[role="dialog"]')) e.golpe() }
          window.addEventListener('pointermove', mover, { passive: true })
          document.documentElement.addEventListener('pointerleave', salir)
          window.addEventListener('pointerdown', tocar)
          limpiar.push(() => { window.removeEventListener('pointermove', mover); document.documentElement.removeEventListener('pointerleave', salir); window.removeEventListener('pointerdown', tocar) })
        }
      }

      // La ciudad viva (animaciones SVG) solo corre mientras su capítulo está en pantalla.
      const svgCiudad = raiz.current.querySelector<SVGSVGElement>('#obra svg[role="img"]')
      if (svgCiudad && 'IntersectionObserver' in window) {
        const ioC = new IntersectionObserver(([x]) => { if (x.isIntersecting) svgCiudad.unpauseAnimations(); else svgCiudad.pauseAnimations() })
        ioC.observe(raiz.current.querySelector('#obra') as Element)
        limpiar.push(() => ioC.disconnect())
      }

      // El lote que consulta el visitante se levanta en 3D.
      const alLote = (ev: Event) => {
        const det = (ev as CustomEvent<{ forma: Punto[] | null; pisos: number | null }>).detail
        if (!escena.current || !det?.forma) return
        escena.current.construir(det.forma)
        setLoteListo(true)
        if (reducir) { escena.current.ponerAvance(1); return }
        const o = { p: 0.74 }
        gsap.to(o, { p: 0.99, duration: 4.5, ease: 'power2.inOut', onUpdate: () => escena.current?.ponerAvance(o.p) })
      }
      window.addEventListener('lote-consultado', alLote)
      limpiar.push(() => window.removeEventListener('lote-consultado', alLote))

      if (reducir) return

      // Deslizamiento continuo (lerp 0.12) para que un clic de rueda no sea un salto (Byron: «el scroll es brusco, un tic pasa mucha
      // animación»). Medido el 2026-10-28: la página pedía ~355 clics de rueda de punta a punta y en escritorio se sentía lenta
      // (Byron: «el scroll mouse se siente lento»; en celular el dedo recorre varias pantallas por gesto). Se acortaron los capítulos
      // y la escena 3D se frena sola en equipos lentos. Se probó que la rueda avance 1,6 veces y Byron lo descartó («muy rápido en las
      // partes sin 3D… vuelve al scroll mouse normal»): la rueda queda a velocidad normal.
      const lenis = new lenisMod.default({
        lerp: ratonEscritorio ? 0.08 : 0.1, wheelMultiplier: 1, smoothWheel: true, anchors: true, prevent: (n: HTMLElement) => !!n.closest?.('[role="dialog"]'),
      })
      lenis.on('scroll', ScrollTrigger.update)
      const tic = (s: number) => lenis.raf(s * 1000)
      gsap.ticker.add(tic); gsap.ticker.lagSmoothing(0)
      limpiar.push(() => { gsap.ticker.remove(tic); lenis.destroy() })


      const ctx = gsap.context(() => {
        // Capítulos 1–3: el avance del viaje es el avance de la escena; los textos entran y salen sobre él.
        // Encuadre del viaje (Byron: el texto no puede quedar encima del objeto). Escritorio: texto a la izquierda, objeto a la
        // derecha. Celular (composición vertical propia): texto arriba, objeto grande en la mitad de abajo; al final sube para dejar
        // sitio a los botones.
        const encuadre = (p: number) => {
          const w = window.innerWidth, h = window.innerHeight, fin = Math.min(1, Math.max(0, (p - 0.8) / 0.15)), lerp = (a: number, b: number) => a + (b - a) * fin
          if (w < h) return [0, lerp(0.17, -0.2)] as const
          if (w >= 1024) return [lerp(0.22, 0.16), lerp(0.04, 0)] as const
          return [lerp(0.14, 0), 0.04] as const
        }
        // Portada más alta que la pantalla (el celular, con el Kit de regalo debajo del nombre). Byron: «al inicio se desvanece muy
        // rápido, no deja ver la tarjeta de regalo». Primero la portada sube con el dedo hasta mostrar la tarjeta entera (tramo I
        // del viaje) y recién ahí empieza a desvanecerse; el resto del viaje (textos y escena) corre en lo que queda.
        const portada = document.querySelector<HTMLElement>('[data-c="portada"]')
        const viajeEl = document.getElementById('viaje')
        const sobra = portada ? Math.max(0, portada.offsetTop + portada.offsetHeight + 32 - window.innerHeight) : 0
        const recorrido = Math.max(1, (viajeEl?.offsetHeight || 0) - window.innerHeight)
        const I = sobra > 0 ? Math.min(0.3, sobra / recorrido) : 0
        // «Quién soy» (Byron: «necesito algo donde diga quién soy y qué hago, entre el arranque y 01 el terreno»): su propio tramo Q,
        // entre la portada y el viaje; el lote empieza a dibujarse recién cuando se va.
        // En escritorio la portada se queda quieta un tramo antes de irse (Byron: «la transición del hero con mi nombre al quién soy
        // es muy rápida, no deja apreciar»).
        const H = ratonEscritorio ? 0.08 : nueva ? 0.05 : 0
        // F alarga los fundidos en escritorio: un golpe de rueda ya no se come una transición entera.
        const F = ratonEscritorio ? 1.6 : nueva ? 1.5 : 1
        const Q = ratonEscritorio ? 0.3 : nueva ? 0.2 : 0.14, base = I + H + Q
        const q = (p: number) => Math.max(0, (p - base) / (1 - base))
        // La escena arranca un poco antes que los textos: el terreno ya se está dibujando mientras «Quién soy» se va.
        const qEscena = (p: number) => Math.max(0, (p - (base - 0.05)) / (1 - (base - 0.05)))
        const P = (x: number) => base + x * (1 - base), D = (x: number) => x * (1 - base)
        // La capa técnica (lámina de arquitectura) vive en el viaje; fuera de él se apaga para no quedar bajo otros textos.
        ScrollTrigger.create({ trigger: '#viaje', start: 'top bottom', end: 'bottom 40%', onToggle: (x) => escena.current?.tecnico(x.isActive ? 1 : 0) })
        ScrollTrigger.create({ trigger: '#viaje', start: 'top top', end: 'bottom bottom', scrub: SC,
          onUpdate: (s) => { if (ratonEscritorio || nueva) escena.current?.seguirAvance(qEscena(s.progress)); else escena.current?.ponerAvance(qEscena(s.progress)); const [x, y] = encuadre(qEscena(s.progress)); escena.current?.correr(x, y) },
          onLeave: () => escena.current?.correr(0) })
        const tl = gsap.timeline({ scrollTrigger: { trigger: '#viaje', start: 'top top', end: 'bottom bottom', scrub: SC } })
        if (I) tl.to('[data-c="portada"]', { y: -sobra, duration: I, ease: 'none' }, 0)
        tl.to('[data-c="portada"]', { opacity: 0, y: -sobra - 60, filter: 'blur(8px)', duration: 0.05 * F }, I + H + 0.005)
        // El fondo de la portada (guilloché y ciudad) se va con ella: el viaje es de la escena 3D.
        // Se queda a media luz detrás de «Quién soy» y se va con él: así no hay salto de color ni de estilo entre las dos pantallas.
        if (document.querySelector('[data-c="fondo"]')) tl.to('[data-c="fondo"]', { opacity: 0.45, duration: 0.05 * F }, I + H + 0.005).to('[data-c="fondo"]', { opacity: 0, duration: 0.03 * F }, base - 0.03 * F)
        tl.fromTo('[data-c="quien"]', { autoAlpha: 0, y: 50, filter: 'blur(10px)' }, { autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: 0.035 * F }, I + H + 0.035)
          .to('[data-c="quien"]', { autoAlpha: 0, y: -40, filter: 'blur(8px)', duration: 0.03 * F }, base - 0.03 * F)
        ;[0, 1, 2].forEach((i) => {
          // Cada capítulo entra cuando su objeto empieza a crecer (iglú 0,10 · choza 0,38 · casa 0,56 en la escena).
          const a = 0.08 + i * 0.245
          tl.fromTo(`[data-c="l${i}"]`, { opacity: 0, y: 50, filter: 'blur(10px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: D(0.07 * F) }, P(a))
            .to(`[data-c="l${i}"]`, { opacity: 0, y: -40, filter: 'blur(8px)', duration: D(0.06 * F) }, P(a + 0.16))
        })
        tl.to('[data-c="velo"]', { opacity: 1, duration: D(0.08) }, P(0.84))
        tl.fromTo('[data-c="final"]', { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: D(0.08) }, P(0.86))
        tl.to('[data-c="barra"]', { scaleX: 1, ease: 'none', duration: 1 }, 0)

        // Capítulo 4: las fotos flotan a distinta velocidad y los titulares suben al entrar.
        gsap.utils.toArray<HTMLElement>('[data-vel]').forEach((el) => {
          gsap.fromTo(el, { yPercent: Number(el.dataset.vel) * 40 }, { yPercent: -Number(el.dataset.vel) * 40, ease: 'none', scrollTrigger: { trigger: el.closest('section'), start: 'top bottom', end: 'bottom top', scrub: SC } })
        })
        gsap.utils.toArray<HTMLElement>('[data-entra]').forEach((el) => {
          gsap.from(el, { y: 70, opacity: 0, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 88%' } })
        })

        // Encabezados: cada línea sube desde abajo, como en la referencia.
        gsap.utils.toArray<HTMLElement>('[data-desliza]').forEach((el) => {
          const dir = Number(el.dataset.desliza) || 1
          gsap.fromTo(el, { xPercent: -6 * dir }, { xPercent: 6 * dir, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: SC } })
        })
        // Marquesina: corre de lado con el scroll.
        const marq = raiz.current?.querySelector('[data-marquesina]')
        if (marq) gsap.fromTo(marq, { xPercent: 0 }, { xPercent: -50, ease: 'none', scrollTrigger: { trigger: marq, start: 'top bottom', end: '+=2400', scrub: SC } })
        // Lo que hago: la pista se mueve de lado mientras la sección está fijada.
        const pista = raiz.current?.querySelector<HTMLElement>('[data-pista]')
        if (pista) gsap.to(pista, { x: () => -(pista.scrollWidth - window.innerWidth), ease: 'none', scrollTrigger: { trigger: '#hago', start: 'top top', end: 'bottom bottom', scrub: SC, invalidateOnRefresh: true } })
        // Del lote al edificio: una sola línea de tiempo atada al scroll.
        const obra = gsap.timeline({ scrollTrigger: { trigger: '#obra', start: 'top top', end: 'bottom bottom', scrub: SC } })
        const textos = gsap.utils.toArray<HTMLElement>('[data-iso-texto]')
        const fase = (i: number, a: number, b: number) => {
          if (!textos[i]) return
          obra.fromTo(textos[i], { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.04 }, a)
          if (i < textos.length - 1) obra.to(textos[i], { opacity: 0, y: -30, duration: 0.04 }, b)
        }
        // La cámara del plano: al principio el edificio a un lado (al centro en celular); al final se abre a toda la ciudad.
        const cam = raiz.current?.querySelector('[data-iso="camara"]')
        const movil = () => window.innerWidth < 768
        if (cam) obra.fromTo(cam, { x: () => (movil() ? 0 : 380), y: () => (movil() ? 330 : 160), scale: () => (movil() ? 1.25 : 1.5), svgOrigin: '0 0' },
          { x: 0, y: () => (movil() ? 60 : 40), scale: () => (movil() ? 0.42 : 0.62), svgOrigin: '0 0', duration: 0.18, ease: 'power2.inOut' }, 0.64)
        const k6 = 0.62 // el armado del edificio ocupa el primer 62 % del capítulo
        const fasesIso = gsap.utils.toArray<HTMLElement>('[data-iso-fase]')
        if (fasesIso.length) {
          // La nueva: cada fase del método tiene el mismo tramo; cada frase dura lo que duran sus fases y el edificio se arma con ellas
          // (el predio al empezar, la norma, lo verde con el anteproyecto, los pisos durante la preventa y la obra, la luz al entregar).
          const total = GRUPOS_ISO.flat().length, ini = 0.02, fin = 0.66, s = (fin - ini) / total
          const desde = (g: number) => ini + s * GRUPOS_ISO[g][0], hasta = (g: number) => ini + s * (GRUPOS_ISO[g][GRUPOS_ISO[g].length - 1] + 1)
          GRUPOS_ISO.forEach((_, g) => fase(g, desde(g), hasta(g) - 0.02))
          fasesIso.forEach((el) => {
            const fi = Number(el.dataset.isoFase), a = ini + s * fi
            // Se cruzan: la siguiente entra mientras la anterior sale, así nunca queda la frase sola.
            obra.fromTo(el, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: s * 0.15 }, a)
            if (fi < total - 1) obra.to(el, { opacity: 0, y: -16, duration: s * 0.15 }, a + s * 0.85)
          })
          const pisos = gsap.utils.toArray<HTMLElement>('[data-iso="piso"]')
          obra.to('[data-iso="lote"]', { strokeDashoffset: 0, duration: s * 1.2, ease: 'power1.inOut' }, ini)
            .to('[data-iso="lote"]', { fillOpacity: 1, duration: s * 0.5 }, ini + s * 1.2)
            .to('[data-iso="retiro"]', { opacity: 1, duration: s * 0.6 }, desde(1))
            .fromTo('[data-iso="arbol"]', { scale: 0 }, { scale: 1, duration: s * 0.6, stagger: 0.005, ease: 'back.out(2)' }, desde(2))
            .fromTo(pisos, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.03, stagger: (hasta(3) - desde(3) - 0.04) / Math.max(1, pisos.length), ease: 'power2.out' }, desde(3))
            .to('[data-iso="ventana"]', { fillOpacity: 0.9, duration: 0.03, stagger: { each: 0.0015, from: 'random' } }, desde(4))
        } else {
        obra.to('[data-iso="lote"]', { strokeDashoffset: 0, duration: 0.14 * k6, ease: 'power1.inOut' }, 0.02)
          .to('[data-iso="lote"]', { fillOpacity: 1, duration: 0.05 * k6 }, 0.14 * k6)
        fase(0, 0.02, 0.18 * k6)
        obra.to('[data-iso="retiro"]', { opacity: 1, duration: 0.06 * k6 }, 0.22 * k6)
        fase(1, 0.22 * k6, 0.36 * k6)
        obra.fromTo('[data-iso="arbol"]', { scale: 0 }, { scale: 1, duration: 0.05 * k6, stagger: 0.005, ease: 'back.out(2)' }, 0.38 * k6)
        fase(2, 0.4 * k6, 0.54 * k6)
        obra.fromTo('[data-iso="piso"]', { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.03, stagger: 0.012, ease: 'power2.out' }, 0.56 * k6)
        fase(3, 0.58 * k6, 0.78 * k6)
        obra.to('[data-iso="ventana"]', { fillOpacity: 0.9, duration: 0.03, stagger: { each: 0.0015, from: 'random' } }, 0.8 * k6)
        fase(4, 0.82 * k6, 0.66)
        }
        // La ciudad: suelo, cuadras de adelante hacia atrás, árboles, y al final la vida que se mueve.
        obra.to('[data-c="obra-textos"]', { opacity: 0, duration: 0.04 }, 0.66)
          .to('[data-iso="suelo"]', { opacity: 1, duration: 0.06 }, 0.68)
          .fromTo('[data-iso="ciudad"]', { opacity: 0, y: 60 }, { opacity: 1, y: 0, duration: 0.05, stagger: 0.003, ease: 'power2.out' }, 0.72)
          .fromTo('[data-iso="arbol-ciudad"]', { scale: 0 }, { scale: 1, duration: 0.04, stagger: 0.0008, ease: 'back.out(2)' }, 0.8)
          .to('[data-iso="vida"]', { opacity: 1, duration: 0.05, stagger: 0.001 }, 0.86)
          .to('[data-c="obra-cta"]', { opacity: 1, duration: 0.05 }, 0.92)

        // Capítulo 9: nada queda plano. Títulos que suben, tarjetas que entran en 3D por tandas, filas que se deslizan.
        gsap.utils.toArray<HTMLElement>('[data-revela]').forEach((el) => {
          gsap.fromTo(el, { yPercent: 60, opacity: 0, skewY: 3 }, { yPercent: 0, opacity: 1, skewY: 0, duration: 1, ease: 'power4.out', scrollTrigger: { trigger: el, start: 'top 90%' } })
        })
        gsap.set('#mas [data-tarjeta]', { opacity: 0, y: 70, rotateX: -18, transformPerspective: 900, transformOrigin: '50% 100%' })
        ScrollTrigger.batch('#mas [data-tarjeta]', { start: 'top 92%', onEnter: (b) => gsap.to(b, { opacity: 1, y: 0, rotateX: 0, duration: 0.9, ease: 'power3.out', stagger: 0.08, clearProps: 'opacity' }) })
        gsap.set('#mas [data-fila]', { opacity: 0, x: -50 })
        ScrollTrigger.batch('#mas [data-fila]', { start: 'top 94%', onEnter: (b) => gsap.to(b, { opacity: 1, x: 0, duration: 0.7, ease: 'power3.out', stagger: 0.06 }) })
        gsap.fromTo('[data-c="firma"]', { y: 80, opacity: 0 }, { y: 0, opacity: 1, ease: 'none', scrollTrigger: { trigger: '[data-c="firma"]', start: 'top bottom', end: 'top 55%', scrub: SC } })
        // Manifiesto: cada palabra se enciende al pasar; las obras entran en 3D por tandas.
        const mpal = gsap.utils.toArray<HTMLElement>('#manifiesto [data-mpal]')
        if (mpal.length) gsap.fromTo(mpal, { opacity: 0.12 }, { opacity: 1, stagger: 0.6 / mpal.length, ease: 'none', scrollTrigger: { trigger: '#manifiesto', start: 'top 70%', end: 'bottom 70%', scrub: SC } })
        gsap.set('#obras [data-tarjeta]', { opacity: 0, y: 70, rotateX: -16, transformPerspective: 900, transformOrigin: '50% 100%' })
        ScrollTrigger.batch('#obras [data-tarjeta]', { start: 'top 92%', onEnter: (b) => gsap.to(b, { opacity: 1, y: 0, rotateX: 0, duration: 0.9, ease: 'power3.out', stagger: 0.1, clearProps: 'transform' }) })
        gsap.utils.toArray<HTMLElement>('#redes [data-abanico]').forEach((el, i) => gsap.from(el, { y: 160, opacity: 0, duration: 1, delay: i * 0.06, ease: 'power3.out', scrollTrigger: { trigger: '#redes', start: 'top 70%' } }))
        ScrollTrigger.create({ trigger: '#mas', start: 'top 40%', onEnter: () => { escena.current?.separar(0); escena.current?.correr(0); escena.current?.destacar(-1) } })

        // Módulos: el edificio a la izquierda, un poco abierto; cada fila que pasa por el centro enciende su piso.
        const escritorio = () => window.innerWidth >= 1024
        const entrarMod = () => { const x = escena.current; if (!x) return; x.mutar(0); x.ponerAvance(0.99); x.separar(0.2); x.correr(escritorio() ? -0.24 : 0) }
        if (document.getElementById('modulos')) ScrollTrigger.create({ trigger: '#modulos', start: 'top 70%', end: 'bottom 30%', onEnter: entrarMod, onEnterBack: entrarMod,
          onLeave: () => { escena.current?.destacar(-1); escena.current?.correr(0) }, onLeaveBack: () => { escena.current?.destacar(-1); escena.current?.correr(0); escena.current?.separar(0.55) } })
        gsap.utils.toArray<HTMLElement>('#modulos [data-modulo]').forEach((el) => {
          const i = Number(el.dataset.modulo)
          ScrollTrigger.create({ trigger: el, start: 'top 60%', end: 'bottom 60%', onToggle: (x) => { if (x.isActive) encenderModulo(i) } })
          gsap.fromTo(el, { opacity: 0, x: 60 }, { opacity: 1, x: 0, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 92%' } })
        })

        // iAcademy: el edificio se va y sube la universidad; las letras se llenan y las aulas pasan de lado.
        const entrarAcademy = () => { const x = escena.current; if (!x) return; x.ponerAvance(0.99); x.separar(0); x.destacar(-1); x.correr(escritorio() ? 0.22 : 0) }
        ScrollTrigger.create({ trigger: '#academy', start: 'top bottom', end: 'bottom bottom', onEnter: entrarAcademy, onEnterBack: entrarAcademy,
          onLeaveBack: () => { escena.current?.mutar(0); escena.current?.correr(0) },
          onUpdate: (x) => escena.current?.mutar(Math.min(1, Math.max(0, (x.progress - 0.08) * 2.6))) })
        const pistaA = raiz.current?.querySelector<HTMLElement>('[data-pista-a]')
        if (pistaA) {
          gsap.timeline({ scrollTrigger: { trigger: '#academy', start: 'top top', end: 'bottom bottom', scrub: SC, invalidateOnRefresh: true } })
            .to('#academy [data-letra]', { color: C.lima, stagger: 0.02, duration: 0.05, ease: 'none' }, 0)
            .to('[data-c="ac-intro"]', { opacity: 0, y: -70, duration: 0.07 }, 0.32)
            .to('[data-c="ac-aulas"]', { opacity: 1, duration: 0.06 }, 0.36)
            .fromTo('#academy [data-aula]', { y: 80, rotateY: -18, transformPerspective: 1100 }, { y: 0, rotateY: 0, stagger: 0.04, duration: 0.12 }, 0.36)
            .fromTo(pistaA, { x: 0 }, { x: () => -Math.max(0, pistaA.scrollWidth - window.innerWidth * 0.94), ease: 'none', duration: 0.6 }, 0.4)
        }

        // El final: la universidad se deshace en luz y la luz forma a Byron.
        ScrollTrigger.create({ trigger: '#yo', start: 'top bottom', end: 'bottom bottom', onEnter: () => { escena.current?.ponerAvance(0.99); escena.current?.correr(0) }, onEnterBack: () => escena.current?.correr(0),
          onLeaveBack: () => escena.current?.mutar(1), onUpdate: (x) => escena.current?.mutar(1 + Math.min(1, x.progress * 1.5)) })
        gsap.timeline({ scrollTrigger: { trigger: '#yo', start: 'top top', end: 'bottom bottom', scrub: SC } })
          .fromTo('[data-c="yo-nombre"]', { scale: 1.25, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.5, ease: 'none' }, 0)
          .to('[data-c="yo-texto"]', { opacity: 1, duration: 0.2 }, 0.55)
        // La nueva: la foto sube piso por piso, de abajo hacia arriba, como se construye un edificio; cada piso llega con su
        // borde de lava encendido, que se apaga cuando el siguiente se asienta. Al final, un escaneo la recorre entera.
        if (document.querySelector('[data-piso]')) {
          gsap.timeline({ scrollTrigger: { trigger: '#yo', start: 'top top', end: 'bottom bottom', scrub: SC } })
            .fromTo('[data-piso]', { yPercent: 260, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.1, ease: 'power2.out', stagger: { each: 0.035, from: 'end' } }, 0)
            .fromTo('[data-piso-luz]', { opacity: 1 }, { opacity: 0, duration: 0.08, stagger: { each: 0.035, from: 'end' } }, 0.08)
            .fromTo('[data-c="yo-plano"]', { opacity: 0 }, { opacity: 1, duration: 0.2 }, 0)
            .fromTo('[data-c="yo-scan"]', { top: '100%', opacity: 0 }, { top: '0%', opacity: 1, duration: 0.18, ease: 'none' }, 0.62)
            .to('[data-c="yo-scan"]', { opacity: 0, duration: 0.05 }, 0.8)
        }

        // Capítulo 5: cada tramo enciende un piso y muestra su sistema.
        const n = paquetes.length
        let ultimo = -1
        const entrarSistema = () => { escena.current?.ponerAvance(0.99); escena.current?.separar(0.55) }
        const salirSistema = () => { escena.current?.destacar(-1); escena.current?.correr(0) }
        const pistaS = raiz.current?.querySelector<HTMLElement>('[data-pista-s]')
        // La primera tarjeta se queda quieta un momento al fijarse la sección; después pasan todas.
        if (pistaS) gsap.timeline({ scrollTrigger: { trigger: '#sistema', start: 'top top', end: 'bottom bottom', scrub: SC, invalidateOnRefresh: true } })
          .fromTo(pistaS, { x: 0 }, { x: () => -Math.max(0, pistaS.scrollWidth - window.innerWidth * 0.96), ease: 'none', duration: 0.88 }, 0.08)
          .to({}, { duration: 0.04 })
        if (n) ScrollTrigger.create({
          trigger: '#sistema', start: 'top top', end: 'bottom bottom',
          onEnter: () => entrarSistema(), onEnterBack: () => entrarSistema(),
          onLeave: () => salirSistema(), onLeaveBack: () => salirSistema(),
          onUpdate: (s) => {
            // Solo cuando cambia de sistema: si no, React redibuja toda la página en cada movimiento de la rueda.
            const i = Math.min(n - 1, Math.floor(s.progress * n))
            if (i === ultimo) return
            ultimo = i
            setActivo(i)
            const total = escena.current?.pisosTotales || n
            escena.current?.destacar(Math.round(((i + 0.5) / n) * (total - 1)))
          },
        })
        if (document.getElementById('lote')) ScrollTrigger.create({ trigger: '#lote', start: 'top bottom', onEnter: () => { escena.current?.separar(0); escena.current?.ponerAvance(0.99) }, onEnterBack: () => escena.current?.separar(0) })
        // El giro: el edificio se abre mientras la frase se enciende; queda abierto para el capítulo de sistemas.
        // En escritorio el edificio se corre a la derecha durante el giro, para que la frase no le quede encima.
        // En escritorio el edificio va a la derecha de la trayectoria; en el celular, abajo, para que el texto se lea limpio.
        const ladoGiro = () => { if (window.innerWidth >= 1024) escena.current?.correr(0.2); else escena.current?.correr(0, 0.3) }
        ScrollTrigger.create({ trigger: '#giro', start: 'top bottom', end: 'bottom top', onEnter: () => { escena.current?.ponerAvance(0.99); ladoGiro() }, onEnterBack: () => { escena.current?.ponerAvance(0.99); ladoGiro() }, onLeave: () => escena.current?.correr(0), onLeaveBack: () => escena.current?.correr(0) })
        ScrollTrigger.create({ trigger: '#giro', start: 'top top', end: 'bottom bottom', scrub: SC, onUpdate: (s) => escena.current?.separar(gsap.parseEase('power2.inOut')(Math.min(1, s.progress * 1.4)) * 0.75) })
        // El giro en dos fases sobre el mismo scroll: primero la frase, después la línea de tiempo que corre de lado.
        const palabras = gsap.utils.toArray<HTMLElement>('#giro [data-palabra]')
        const pistaT = raiz.current?.querySelector<HTMLElement>('[data-pista-t]')
        const tg = gsap.timeline({ scrollTrigger: { trigger: '#giro', start: 'top top', end: 'bottom bottom', scrub: SC, invalidateOnRefresh: true } })
        if (palabras.length) tg.to(palabras, { opacity: 1, stagger: 0.18 / palabras.length, duration: 0.04, ease: 'none' }, 0)
        if (pistaT) {
          const hitosEl = gsap.utils.toArray<HTMLElement>('#giro [data-hito]')
          tg.to('[data-c="giro-frase"]', { opacity: 0, y: -80, duration: 0.06 }, 0.24)
            .to('[data-c="giro-linea"]', { opacity: 1, duration: 0.05 }, 0.27)
            .fromTo(pistaT, { x: 0 }, { x: () => -(pistaT.scrollWidth - window.innerWidth * 0.85), ease: 'none', duration: 0.7 }, 0.3)
            .fromTo('[data-c="t-progreso"]', { scaleX: 0 }, { scaleX: 1, ease: 'none', duration: 0.7 }, 0.3)
            .fromTo(hitosEl, { opacity: 0.18, y: 24 }, { opacity: 1, y: 0, duration: 0.05, stagger: 0.62 / Math.max(1, hitosEl.length) }, 0.3)
        }
      }, raiz)
      limpiar.push(() => ctx.revert())
      // Las fotos y fuentes cambian la altura: se vuelve a medir cuando termina de cargar.
      const refrescar = () => ScrollTrigger.refresh()
      window.addEventListener('load', refrescar)
      limpiar.push(() => window.removeEventListener('load', refrescar))
    })()

    return () => { vivo = false; limpiar.reverse().forEach((f) => f()) }
  }, [paquetes])

  // El precio se ve: número grande en Anton, la mensualidad en lima y lo que es al día escrito a mano (cuenta sobre el catálogo).
  const Precio = ({ x, claro = false }: { x: ItemCatalogo; claro?: boolean }) => (!x.precio_setup && !x.precio_mensual) ? null : (
    <div>
      <p className="text-[11px] uppercase tracking-[0.18em]" style={{ fontFamily: MONO, color: claro ? 'rgba(21,23,15,.6)' : C.brillo }}>{x.precio_setup > 0 ? (x.precio_mensual > 0 ? l.instalacion : l.pagoUnico) : l.mensual}</p>
      <p className="mt-1 flex flex-wrap items-baseline gap-x-2 leading-none">
        <span className="text-[40px] sm:text-[48px]" style={{ fontFamily: ANTON, color: claro ? C.tinta : C.hielo }}>{formatoUSD(x.precio_setup || x.precio_mensual, idioma)}</span>
        {x.precio_setup > 0 && x.precio_mensual > 0 && <span className="text-[22px]" style={{ fontFamily: ANTON, color: claro ? C.tinta : C.lima }}>+ {formatoUSD(x.precio_mensual, idioma)}<span className="text-[14px]">{l.mes}</span></span>}
        {!x.precio_setup && <span className="text-[16px]" style={{ color: C.suave }}>{l.mes}</span>}
      </p>
      {x.precio_mensual > 0 && <p className="mt-1.5 -rotate-2 text-[22px] leading-none" style={{ fontFamily: MANO, color: claro ? C.tinta : C.lima }}>{l.alDia(formatoUSD(Math.round((x.precio_mensual / 30) * 100) / 100, idioma))}</p>}
      {x.usuarios_incluidos > 0 && <p className="mt-1.5 text-[12px]" style={{ color: claro ? 'rgba(21,23,15,.6)' : C.suave }}>{x.usuarios_incluidos} {l.usuarios}</p>}
    </div>
  )
  // iAcademy se escribe con la i minúscula aunque el texto vaya en mayúsculas (Byron: «iACADEMY, con la i minúscula»).
  const iA = (x: React.ReactNode): React.ReactNode => typeof x !== 'string' || !x.includes('iAcademy') ? x
    : x.split(/(iAcademy)/).map((p, i) => p === 'iAcademy' ? <span key={i}><span style={{ textTransform: 'none' }}>i</span>Academy</span> : p)
  // Rótulo de capítulo: número · nombre y, si el capítulo demuestra un pilar, la marca del pilar escrita a mano (la tesis de «Quién soy»).
  const Rotulo = ({ n, children, oscuro = true, de, mano }: { n: number; children: React.ReactNode; oscuro?: boolean; de?: string; mano?: string }) => {
    const p = mano || (de ? pilar(de) : '')
    return (
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] uppercase tracking-[0.16em]" style={{ fontFamily: MONO, color: oscuro ? C.brillo : C.tinta, fontWeight: 500 }}>
        {nueva ? <span aria-hidden className="h-px w-8" style={{ background: 'currentColor', opacity: 0.5 }} /> : <><span>{String(n).padStart(2, '0')}</span><span aria-hidden className="h-px w-8" style={{ background: 'currentColor', opacity: 0.5 }} /></>}<span>{iA(children)}</span>
        {p && <span className="-rotate-2 normal-case tracking-normal" style={{ fontFamily: MANO, fontSize: 20, lineHeight: 1, color: oscuro ? C.lima : C.tinta, fontWeight: 400 }}>· {p}</span>}
      </p>
    )
  }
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
  // Línea del viaje: «golpe|resto». Sin «|», el golpe es hasta la primera coma (o las 4 primeras palabras).
  const partirLinea = (x: string): [string, string] => {
    const limpio = (s: string) => s.replace(/\*/g, '')
    if (x.includes('|')) { const [a, ...b] = x.split('|'); return [limpio(a.trim()), b.join(' ').trim()] }
    const c = x.indexOf(',')
    if (c > 8 && c < 60) return [limpio(x.slice(0, c + 1)), x.slice(c + 1).trim()]
    const p = x.split(' ')
    return [limpio(p.slice(0, 4).join(' ')), p.slice(4).join(' ')]
  }
  // Texto con *palabras* marcadas: van en lima y cursiva (manifiesto, frase del pie).
  const Marcado = ({ texto, palabra }: { texto: string; palabra?: boolean }) => (
    <>{texto.split(/(\*[^*]+\*)/).filter(Boolean).map((tr, i) => {
      const lima = tr.startsWith('*') && tr.endsWith('*')
      const limpio = lima ? tr.slice(1, -1) : tr
      return palabra
        ? limpio.split(/(\s+)/).map((w, j) => (w.trim() ? <span key={`${i}-${j}`} data-mpal className="inline-block" style={lima ? { fontFamily: SERIF, fontStyle: 'italic', color: C.lima, textTransform: 'none' } : undefined}>{w}</span> : w))
        : <span key={i} style={lima ? { fontFamily: SERIF, fontStyle: 'italic', color: C.lima, textTransform: 'none' } : undefined}>{limpio}</span>
    })}</>
  )
  // Marcas de esquina de plano (como en un dibujo de arquitectura) para las tarjetas.
  const Esquinas = () => (
    <>
      {['left-3 top-3 border-l border-t', 'right-3 top-3 border-r border-t', 'bottom-3 left-3 border-b border-l', 'bottom-3 right-3 border-b border-r'].map((c) => (
        <span key={c} aria-hidden className={`pointer-events-none absolute h-3 w-3 ${c}`} style={{ borderColor: 'rgba(159,216,255,.45)' }} />
      ))}
    </>
  )
  // Inclinación 3D de la tarjeta según dónde está el cursor.
  const inclinar = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse') return
    const r = e.currentTarget.getBoundingClientRect()
    e.currentTarget.style.setProperty('--rx', `${(((e.clientY - r.top) / r.height) - 0.5) * -8}deg`)
    e.currentTarget.style.setProperty('--ry', `${(((e.clientX - r.left) / r.width) - 0.5) * 10}deg`)
  }
  const soltarTarjeta = (e: React.PointerEvent<HTMLElement>) => { e.currentTarget.style.setProperty('--rx', '0deg'); e.currentTarget.style.setProperty('--ry', '0deg') }
  // Foto de Byron como polaroid: marco blanco, pie a máquina, girada y con sombra; flota un poco con el scroll.
  // En la nueva no hay polaroids sueltas: cada foto sale una sola vez, en su lugar (Byron: «las fotos siguen repitiéndose»).
  const Polaroid = ({ url, pie, giro = 0, className = '' }: { url: string; pie?: string; giro?: number; className?: string }) => nueva ? null : (
    <figure data-vel={giro > 0 ? 0.6 : -0.6} className={`bg-white p-2 pb-3 shadow-[0_30px_60px_-20px_rgba(0,0,0,.55)] ${className}`} style={{ transform: `rotate(${giro}deg)` }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={url} alt={pie || t.nombre} loading="lazy" className="aspect-[4/5] w-full object-cover" />
      {pie && <figcaption className="mt-2 text-[12px] uppercase tracking-[0.14em] text-[#15170f]" style={{ fontFamily: MONO }}>{pie}</figcaption>}
    </figure>
  )
  // Un producto dentro de su fase del método: qué es (gratis, informe, sistema de IA, servicio), para qué sirve y cuánto cuesta.
  const FilaOferta = ({ x }: { x: ItemCatalogo }) => {
    const normal = x.precio_unitario ?? 0, promo = x.precio_promo != null && x.precio_promo >= 0 && x.precio_promo < normal, reg = promo ? Math.min(x.precio_promo!, x.precio_registrado ?? normal) : x.precio_registrado ?? normal
    const suelto = x.tipo === 'suelto', gratis = suelto && normal === 0
    const chip = gratis ? l.chipGratis : x.tipo === 'modulo' ? l.chipIA : suelto && ['municipio', 'inmobiliario'].includes(x.categoria) ? l.chipInforme : l.chipServicio
    return (
      <div className="grid gap-3 border-b py-5 sm:grid-cols-[1fr_auto_auto] sm:items-center sm:gap-8" style={{ borderColor: C.filete }}>
        <div>
          <p className="flex flex-wrap items-center gap-3">
            <span className="rounded-full px-2.5 py-0.5 text-[11px] uppercase tracking-[0.14em]" style={{ fontFamily: MONO, background: gratis ? C.lima : 'rgba(232,243,255,.1)', color: gratis ? C.tinta : C.brillo }}>{chip}</span>
            <span className="text-[20px] uppercase leading-none sm:text-[24px]" style={{ fontFamily: ANTON }}>{nombre(x)}</span>
          </p>
          <p className="mt-2 text-[15px]" style={{ color: 'rgba(232,243,255,.75)' }}>{desc(x)}</p>
        </div>
        <div className="text-sm sm:text-right">
          {gratis ? <b className="text-[28px] leading-none" style={{ fontFamily: ANTON, color: C.lima }}>{l.gratis}</b>
            : suelto ? (reg < normal
              ? <><span className="line-through" style={{ color: C.suave }}>{formatoUSD(normal, idioma)}</span> <b className="text-[28px] leading-none" style={{ fontFamily: ANTON, color: C.lima }}>{formatoUSD(reg, idioma)}</b><span className="block text-xs" style={{ color: C.suave }}>{promo ? l.promo : l.registrado}</span></>
              : <b className="text-[28px] leading-none" style={{ fontFamily: ANTON }}>{formatoUSD(normal, idioma)}</b>)
            : <>
              <b className="text-[28px] leading-none" style={{ fontFamily: ANTON }}>{formatoUSD(x.precio_setup || x.precio_mensual, idioma)}</b>
              <span className="block text-xs" style={{ color: C.suave }}>{x.precio_setup > 0 ? (x.precio_mensual > 0 ? `${l.instalacion} + ${formatoUSD(x.precio_mensual, idioma)} ${l.pagoMes}` : l.pagoUnico) : l.pagoMes}</span>
              {x.precio_mensual > 0 && <span className="mt-1 block -rotate-2 text-[18px] leading-none" style={{ fontFamily: MANO, color: C.lima }}>{l.alDia(formatoUSD(Math.round((x.precio_mensual / 30) * 100) / 100, idioma))}</span>}
            </>}
        </div>
        <a href={landing(x)} className="inline-flex min-h-[44px] items-center justify-center rounded-full px-5 text-sm" style={{ background: C.lima, color: C.tinta, fontWeight: 600 }}>{gratis ? l.empezarGratis : l.loQuiero}</a>
      </div>
    )
  }
  // Una herramienta suelta en fila: nombre, para qué sirve, precio (con el descuento de registrado) y su botón.
  const FilaSuelto = ({ x }: { x: ItemCatalogo }) => {
    const normal = x.precio_unitario ?? 0, promo = x.precio_promo != null && x.precio_promo >= 0 && x.precio_promo < normal, reg = promo ? Math.min(x.precio_promo!, x.precio_registrado ?? normal) : x.precio_registrado ?? normal
    return (
      <div className="grid gap-3 border-b py-6 transition-colors hover:bg-white/[.03] sm:grid-cols-[1fr_auto_auto] sm:items-center sm:gap-8" style={{ borderColor: C.filete }}>
        <div>
          <p className="text-[22px] uppercase leading-none sm:text-[26px]" style={{ fontFamily: ANTON }}>{nombre(x)}</p>
          <p className="mt-2 text-[15px]" style={{ color: 'rgba(232,243,255,.75)' }}>{desc(x)}</p>
        </div>
        <p className="text-sm sm:text-right">
          {normal === 0 ? <b>{l.gratis}</b> : reg < normal
            ? <><span className="line-through" style={{ color: C.suave }}>{formatoUSD(normal, idioma)}</span> <b className="text-[34px] leading-none" style={{ fontFamily: ANTON, color: C.lima }}>{formatoUSD(reg, idioma)}</b><span className="block text-xs" style={{ color: C.suave }}>{promo ? l.promo : l.registrado}</span></>
            : <b className="text-[34px] leading-none" style={{ fontFamily: ANTON }}>{formatoUSD(normal, idioma)}</b>}
        </p>
        {normal === 0 && d.whatsapp
          ? <a {...k.wa(x.codigo.toLowerCase())} className="inline-flex min-h-[44px] items-center justify-center rounded-full px-5 text-sm" style={{ background: C.lima, color: C.tinta, fontWeight: 600 }}>{t.consultoria_boton}</a>
          : <a href={landing(x)} className="inline-flex min-h-[44px] items-center justify-center rounded-full px-5 text-sm" style={{ background: C.lima, color: C.tinta, fontWeight: 600 }}>{l.loQuiero}</a>}
      </div>
    )
  }

  // Cada parte del recorrido, por su nombre: la versión actual y la nueva (?borrador=1) las ordenan distinto (doc 35 §26).
  const bloques: Record<string, React.ReactNode> = {
    viaje: (<>
      {/* ── Capítulos 1–3: el viaje. Sección alta con una vista pegada; el scroll mueve la escena. ── */}
      <section id="viaje" data-escena className="relative h-[var(--alto-m)] lg:h-[var(--alto-d)]" style={{ '--alto-m': nueva ? '650vh' : '430vh', '--alto-d': '520vh' } as React.CSSProperties}>
        <div className="sticky top-0 flex h-[100svh] flex-col justify-between overflow-hidden px-5 pb-8 pt-24 sm:px-10">
          {nueva && <div data-c="fondo" aria-hidden className="pointer-events-none absolute inset-0"><FondoOpulento /></div>}
          <div data-c="portada" className="relative mx-auto mt-[8vh] w-full max-w-[1280px]">
            <p className="text-[13px] uppercase tracking-[0.22em]" style={{ fontFamily: MONO, color: C.brillo }}>{iA(t.cargo)}</p>
            {/* La nueva: el nombre en partículas que se arma, estalla y forma otras frases, y esquiva el cursor (NombreVivo). El h1
                sigue debajo, transparente, para lectores de pantalla y buscadores; si no hay animación, se ve el h1. */}
            <div className="relative mt-4 xl:max-w-[calc(100%-430px)]">
              <h1 className="uppercase leading-[0.84] transition-opacity duration-300" style={{ fontFamily: ANTON, fontSize: 'clamp(64px, 15vw, 220px)', textShadow: nueva ? undefined : '0 0 60px rgba(159,216,255,.25)', opacity: nombreVivo && !nombreReposo ? 0 : 1 }}>
                {/* La nueva: el nombre en lava y lima fluorescentes, en movimiento (Byron: «mi nombre usa el lava y el lima»). */}
                <span className={nueva ? 'pp-texto-lava' : undefined}>{nom1}</span><br /><span style={{ WebkitTextStroke: `1.5px ${nueva ? C.lima : C.hielo}`, color: 'transparent', filter: nueva ? 'drop-shadow(0 0 14px rgba(190,255,40,.55))' : undefined }}>{nomResto.join(' ')}</span>
              </h1>
              {nueva && <NombreVivo frases={[`${nom1}|${nomResto.join(' ')}`.toUpperCase(), ...l.frasesNombre]} fuente={ANTON} colores={{ texto: '#ff5a00', segunda: C.lima, acento: '#fff3b0' }} onListo={setNombreVivo} onReposo={setNombreReposo} />}
            </div>
            <p className="mt-6 max-w-[620px] text-[22px] leading-[1.15] sm:text-[30px]" style={{ fontFamily: SERIF, fontStyle: 'italic' }}>{t.titular}</p>
            {/* Regalo por visitarme frente al nombre: el Kit de IA inmobiliaria (doc 35 §17). Byron: «se ve pequeño, irrelevante;
                hazlo importante, que se vea valioso». En pantallas anchas va al lado del nombre; en las demás, debajo de la frase. */}
            {kitRegalo && (
              <a href={`/${d.slug}/regalo-kit${consulta}`} onClick={() => k.clic('clic_regalo')} aria-label={kitRegalo.titulo[idioma]}
                className="group relative mt-8 block w-full max-w-[440px] overflow-hidden rounded-[28px] border p-6 transition-transform duration-500 hover:-translate-y-1 sm:p-7 xl:absolute xl:right-0 xl:top-[4%] xl:mt-0 xl:w-[400px]"
                style={{ borderColor: 'rgba(255,74,20,.7)', background: 'linear-gradient(160deg, rgba(255,74,20,.18), rgba(7,9,13,.92) 55%)', boxShadow: '0 0 80px rgba(255,74,20,.22)', backdropFilter: 'blur(6px)' }}>
                <svg viewBox="0 0 200 200" aria-hidden className="pointer-events-none absolute -right-10 -top-10 h-[150px] w-[150px] animate-[spin_22s_linear_infinite] opacity-80">
                  <defs><path id="aro-kit" d="M100 100 m-78 0 a78 78 0 1 1 156 0 a78 78 0 1 1 -156 0" /></defs>
                  <text style={{ fontFamily: MONO, fontSize: 13, letterSpacing: '0.24em', fill: C.regaloClaro }}><textPath href="#aro-kit">{l.selloAro}</textPath></text>
                </svg>
                <p className="text-[12px] uppercase tracking-[0.2em]" style={{ fontFamily: MONO, color: C.regaloClaro }}>{l.regaloVisita}</p>
                <p className="mt-2 text-[40px] uppercase leading-[0.9] sm:text-[48px]" style={{ fontFamily: ANTON }}>{kitRegalo.titulo[idioma]}</p>
                <ul className="mt-4 space-y-1.5">
                  {kitRegalo.incluye[idioma].map((x) => <li key={x} className="flex gap-2.5 text-[14px] leading-snug" style={{ color: 'rgba(232,243,255,.9)' }}><span aria-hidden style={{ color: C.regaloClaro }}>✓</span>{x}</li>)}
                </ul>
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                  {k.bienvenida.valor > 0 && <p className="text-[13px] leading-tight" style={{ color: C.suave }}>{l.soloInforme} <b className="text-[18px] line-through" style={{ fontFamily: ANTON, color: C.hielo }}>{formatoUSD(k.bienvenida.valor, idioma)}</b><span className="ml-2 inline-block -rotate-3 text-[24px]" style={{ fontFamily: MANO, color: C.regaloClaro }}>{l.hoyGratis}</span></p>}
                  <span className="pp-lava inline-flex min-h-[50px] items-center gap-2 rounded-full px-5 text-[15px] transition-transform duration-500 group-hover:scale-[1.04]" style={{ color: '#140600', fontWeight: 700 }}>{l.loQuieroGratis} <ArrowUpRight size={16} /></span>
                </div>
              </a>
            )}
          </div>

          {/* Velo arriba: los textos del viaje siempre se leen, aunque el iglú esté encendido detrás. */}
          <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[55%]" style={{ background: 'linear-gradient(180deg, rgba(7,9,13,.85) 0%, rgba(7,9,13,.5) 55%, rgba(7,9,13,0) 100%)' }} />
          {t.quien_soy && (() => { const [golpe, resto] = partirLinea(t.quien_soy); return (
            <div data-c="quien" className="absolute inset-x-5 top-[13%] mx-auto max-w-[1280px] sm:inset-x-10 sm:top-[15%]" style={{ opacity: 0, visibility: 'hidden' }}>
              {/* La nueva: aquí apareces tú, escaneado por la IA (Byron: «obvio, aparecer yo debe ser woooow»). */}
              {nueva && retrato && <FotoViva url={retrato} alt={t.nombre} heroe ficha={[t.nombre, t.cargo.split('·')[0].trim()]} posicion={d.fotos.posicion || 'center 30%'} className="absolute right-0 top-0 hidden w-[320px] xl:block" />}
              <p className="flex items-center gap-3 text-[13px] uppercase tracking-[0.16em]" style={{ fontFamily: MONO, color: C.lima, fontWeight: 500 }}>
                <span aria-hidden className="h-px w-8" style={{ background: 'currentColor' }} />{l.quienSoy}
              </p>
              <p className={`mt-4 max-w-[1100px] uppercase leading-[0.88] ${nueva && retrato ? 'xl:max-w-[calc(100%-360px)]' : ''}`} style={{ fontFamily: ANTON, fontSize: 'clamp(40px, 6.6vw, 112px)', textShadow: nueva ? '0 0 60px rgba(255,90,0,.28), 0 4px 30px rgba(0,0,0,.8)' : '0 0 50px rgba(159,216,255,.25), 0 4px 30px rgba(0,0,0,.8)' }}>{golpe}</p>
              {resto && <p className="mt-4 max-w-[820px] leading-[1.15]" style={{ fontFamily: SERIF, fontStyle: 'italic', fontSize: 'clamp(22px, 2.8vw, 40px)', textShadow: '0 2px 30px rgba(0,0,0,.85)' }}><Marcado texto={resto} /></p>}
              {/* Los pilares: la tesis de todo el sitio. Cada uno lleva al capítulo donde se demuestra (y esos capítulos llevan su marca). */}
              {/* La nueva: el método en diez pasos, cada uno lleva a lo que se ofrece en esa fase (Byron: «esa es la metodología a la
                  que sirve esta página»). */}
              {nueva && fases.length > 0 && (
                <div className="mt-6 max-w-[1100px]">
                  <p className="flex flex-wrap items-center gap-x-3 text-[12px] uppercase tracking-[0.16em]" style={{ fontFamily: MONO, color: C.suave }}>
                    {l.obra}<span className="-rotate-2 normal-case tracking-normal" style={{ fontFamily: MANO, fontSize: 20, color: C.lima }}>· {l.metodoNombre}</span>
                  </p>
                  <ol className="mt-3 grid grid-cols-2 gap-1.5 sm:grid-cols-5 sm:gap-2">
                    {fases.map((f, i) => (
                      <li key={f.titulo}>
                        <a href={`#fase-${i + 1}`} className="flex h-full items-baseline gap-2 rounded-xl border px-2.5 py-1.5 text-[12px] leading-tight transition-colors hover:border-[#d4ff3a] sm:px-3 sm:py-2 sm:text-[13px]" style={{ borderColor: 'rgba(212,255,58,.3)', background: 'rgba(7,9,13,.6)', backdropFilter: 'blur(6px)' }}>
                          <span className="tabular-nums" style={{ fontFamily: MONO, color: C.lima }}>{String(i + 1).padStart(2, '0')}</span><span>{f.titulo}</span>
                        </a>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
              {!nueva && pilaresSitio.length > 0 && (
                <ol className="mt-8 grid max-w-[1100px] grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
                  {pilaresSitio.map((x, i) => (
                    <li key={x.palabra}>
                      <a href={nueva && i === 0 ? '#lote' : x.cap?.href || '#viaje'} className="group flex h-full flex-col justify-between gap-4 rounded-2xl border p-4 transition-colors hover:border-[#d4ff3a] sm:p-5" style={{ borderColor: 'rgba(212,255,58,.35)', background: 'rgba(7,9,13,.55)', backdropFilter: 'blur(6px)' }}>
                        {nueva && l.pilarAccion[i] ? <>
                          {/* La nueva: lo que hago (a mano) y lo que puedes hacer tú con eso, que es justo a donde lleva el enlace. */}
                          <span className="flex items-start justify-between gap-2"><span className="leading-[0.95]" style={{ fontFamily: MANO, color: C.lima, fontSize: 'clamp(24px, 2.6vw, 36px)' }}>{x.palabra}</span><ArrowUpRight size={16} className="mt-1 shrink-0 transition-transform group-hover:rotate-45" style={{ color: C.lima }} /></span>
                          <span className="text-[13px] leading-snug sm:text-[15px]" style={{ color: 'rgba(232,243,255,.85)' }}>{l.pilarAccion[i]}</span>
                        </> : <>
                        <span className="flex items-center justify-between text-[11px] uppercase tracking-[0.16em]" style={{ fontFamily: MONO, color: C.suave }}>
                          <span>{x.cap ? `${l.capitulo} ${String(x.cap.n).padStart(2, '0')}` : ''}</span><ArrowUpRight size={14} className="transition-transform group-hover:rotate-45" style={{ color: C.lima }} />
                        </span>
                        <span className="leading-[0.95]" style={{ fontFamily: MANO, color: C.lima, fontSize: 'clamp(24px, 2.6vw, 36px)' }}>{x.palabra}</span>
                        </>}
                      </a>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          ) })()}
          {(t.viaje.length ? t.viaje : l.lineas).map((x, i) => (
            <div key={i} data-c={`l${i}`} className="pointer-events-none absolute inset-x-5 top-[15%] mx-auto max-w-[1280px] opacity-0 sm:inset-x-10 sm:top-[17%]">
              {/* Byron: «muy tímido; prácticamente esto pasa en el hero, debe ser fuerte, con personalidad». El golpe va en letra de
                  cartel; el resto en serif cursiva con lo importante en lima; el número del capítulo, gigante y calado detrás. */}
              <span aria-hidden className="absolute -top-[0.32em] right-0 select-none leading-none opacity-40 sm:opacity-60 lg:-left-[0.06em] lg:right-auto lg:opacity-25" style={{ fontFamily: ANTON, fontSize: 'clamp(150px, 30vw, 440px)', WebkitTextStroke: `1.5px ${C.lima}`, color: 'transparent' }}>{String(i + 1).padStart(2, '0')}</span>
              <Rotulo n={i + 1} de={['terreno', 'construye', 'venta'][i]}>{l.cap[i]}</Rotulo>
              {(() => { const [golpe, resto] = partirLinea(x); return (
                <div className="relative mt-5 max-w-[1100px] lg:max-w-[56%]">
                  <p className="uppercase leading-[0.86]" style={{ fontFamily: ANTON, fontSize: 'clamp(46px, 7.4vw, 124px)', textShadow: '0 0 50px rgba(159,216,255,.28), 0 4px 30px rgba(0,0,0,.8)' }}>{golpe}</p>
                  <span aria-hidden className="mt-4 block h-[6px] w-28 sm:w-40" style={{ background: C.lima, boxShadow: '0 0 24px rgba(212,255,58,.6)' }} />
                  {resto && <p className="mt-5 max-w-[860px] leading-[1.1]" style={{ fontFamily: SERIF, fontStyle: 'italic', fontSize: 'clamp(24px, 3.4vw, 50px)', textShadow: '0 2px 30px rgba(0,0,0,.85)' }}><Marcado texto={resto} /></p>}
                </div>
              ) })()}
              {foto(i) && <Polaroid url={foto(i)!} pie={pies.get(foto(i)!)} giro={i % 2 ? 4 : -4} className="relative mt-8 hidden w-[160px] xl:block" />}
            </div>
          ))}

          <div aria-hidden data-c="velo" className="pointer-events-none absolute inset-x-0 bottom-0 h-[62%] opacity-0" style={{ background: 'linear-gradient(0deg, rgba(7,9,13,.92), rgba(7,9,13,0))' }} />
          <div data-c="final" className="absolute inset-x-5 bottom-24 mx-auto max-w-[1280px] opacity-0 sm:inset-x-10">
            <p className="max-w-[680px] text-lg leading-snug sm:text-[22px]" style={{ color: C.hielo, textShadow: '0 2px 20px rgba(0,0,0,.8)' }}>{t.subtitulo}</p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <BotonLima onClick={() => k.abrirRegistro('portada')}>{t.boton}</BotonLima>
              {d.whatsapp && <BotonLinea {...k.wa('portada')}><MessageCircle size={16} /> {t.boton_secundario}</BotonLinea>}
            </div>
          </div>

          {/* Indicador del viaje: capítulo y barra de avance. */}
          <div className="relative mx-auto flex w-full max-w-[1280px] items-end justify-between gap-6 text-[13px] uppercase tracking-[0.18em]" style={{ fontFamily: MONO, color: C.suave }}>
            <span className="flex items-center gap-2"><ChevronDown size={14} className="animate-bounce" /> {l.bajar}</span>
            <div className="hidden flex-1 items-center gap-3 sm:flex">
              {l.cap.slice(0, 3).map((x) => <span key={x}>{x}</span>)}
              <span className="relative h-px flex-1" style={{ background: C.filete }}><span data-c="barra" className="absolute inset-0 origin-left scale-x-0" style={{ background: C.lima }} /></span>
            </div>
          </div>
        </div>
      </section>
    </>),
    manifiesto: (<>
      {/* ── Manifiesto (como el «Redefining limits» de Lando): palabras grandes que se encienden con el scroll; las marcadas, en lima. ── */}
      {manifiesto && (
        <section id="manifiesto" className="relative flex min-h-[100svh] items-center overflow-hidden py-24" style={{ background: C.noche }}>
          <svg aria-hidden viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full opacity-30">
            {topo.slice(0, 14).map((pth, i) => <path key={i} d={pth} fill="none" stroke="rgba(159,216,255,.35)" strokeWidth={0.7} />)}
          </svg>
          <p className="relative mx-auto max-w-[1300px] px-5 text-center uppercase leading-[0.98] sm:px-10" style={{ fontFamily: ANTON, fontSize: 'clamp(40px, 6.4vw, 108px)' }}>
            <Marcado texto={manifiesto} palabra />
          </p>
          {foto(1) && <Polaroid url={foto(1)!} pie={pies.get(foto(1)!)} giro={6} className="absolute bottom-6 right-[3%] hidden w-[130px] xl:block" />}
        </section>
      )}
    </>),
    persona: (<>
      {/* ── Capítulo 4: la persona (claro, curvas de nivel, collage y palabras a mano) ── */}
      <section id="persona" data-claro className="relative overflow-hidden rounded-t-[28px] py-24 sm:rounded-t-[44px] sm:py-36" style={{ background: C.caqui, color: C.tinta }}>
        <svg aria-hidden viewBox="0 0 1440 1100" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full">
          {topo.map((p, i) => <path key={i} d={p} fill="none" stroke={C.caquiLinea} strokeWidth={i % 4 === 0 ? 1.4 : 0.8} />)}
        </svg>
        <div className={`${sec} relative`}>
          <Rotulo n={num('persona')} oscuro={false}>{l.cap[3]}</Rotulo>
          <div className="relative mt-8">
            <h2 data-desliza="1" className="uppercase leading-[0.82]" style={{ fontFamily: ANTON, fontSize: 'clamp(72px, 17vw, 260px)' }}>{nom1}</h2>
            {palabras[0] && (
              <p aria-live="polite" className="absolute -bottom-6 right-0 -rotate-6 sm:bottom-2 sm:right-[6%]" style={{ fontFamily: MANO, color: '#7f9c00', fontSize: 'clamp(44px, 8vw, 120px)', lineHeight: 1.35 }}>
                {/* Con aire abajo y a los lados: las letras con cola (y, g, j) no se cortan. */}
                <span key={palabra} className="inline-block px-[0.15em] pb-[0.2em] animate-[escribir_0.9s_cubic-bezier(.6,0,.2,1)_both]">{palabras[palabra]}</span>
              </p>
            )}
            <h2 data-desliza="-1" className="uppercase leading-[0.82]" style={{ fontFamily: ANTON, fontSize: 'clamp(72px, 17vw, 260px)', WebkitTextStroke: `2px ${C.tinta}`, color: 'transparent' }}>{nomResto.join(' ')}</h2>
          </div>

          <div className={`mt-16 grid gap-12 lg:gap-20 ${hayFotos ? 'lg:grid-cols-[1.1fr_1fr]' : ''}`}>
            <div>
              <p data-entra className={`text-[28px] leading-[1.15] sm:text-[40px] ${hayFotos ? '' : 'max-w-[1000px]'}`} style={{ fontFamily: SERIF }}>{t.historia}</p>
              <p data-entra className="mt-6 text-[13px] uppercase tracking-[0.2em]" style={{ fontFamily: MONO }}>{iA(t.cargo)}</p>
            </div>
            {/* Collage: el retrato y las fotos de la galería flotando a distinta velocidad. */}
            {hayFotos && <div className={`relative ${nueva ? 'aspect-[1/1.1] w-full' : 'min-h-[420px] sm:min-h-[560px]'}`}>
              {collage.map((f, i) => {
                // La nueva: el principal al centro y tres detrás, uno en cada esquina libre, apenas montados en su borde para que
                // cada foto se vea entera.
                const pos = nueva
                  ? [{ l: '28%', t: '12%', w: '46%', r: -3 }, { l: '0%', t: '0%', w: '31%', r: -6 }, { l: '73%', t: '3%', w: '27%', r: 5 }, { l: '2%', t: '62%', w: '30%', r: 4 }][i]
                  : [{ l: '18%', t: '4%', w: '58%', r: -3 }, { l: '0%', t: '52%', w: '40%', r: 4 }, { l: '62%', t: '38%', w: '38%', r: -6 }, { l: '44%', t: '72%', w: '30%', r: 3 }, { l: '70%', t: '0%', w: '28%', r: 7 }][i]
                const ficha: [string, string] = [t.nombre, t.cargo.split('·')[0].trim()]
                if (nueva) return (
                  <div key={f.url} className="absolute" style={{ left: pos.l, top: pos.t, width: pos.w, zIndex: i ? 5 - i : 6 }}>
                    <FotoViva url={f.url} pie={f.pie} alt={f.pie || t.nombre} giro={pos.r} vel={(i % 2 ? 1 : -0.6) * (1 + i * 0.3)} heroe={i === 0} ficha={ficha} claro posicion={i ? f.posicion || 'center' : d.fotos.posicion || 'center 30%'} />
                  </div>
                )
                return (
                  <figure key={f.url} data-vel={(i % 2 ? 1 : -0.6) * (1 + i * 0.3)} className="absolute shadow-[0_30px_60px_-20px_rgba(0,0,0,.45)]" style={{ left: pos.l, top: pos.t, width: pos.w, transform: `rotate(${pos.r}deg)`, zIndex: i ? 5 - i : 6 }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={f.url} alt={f.pie || t.nombre} loading="lazy" className="aspect-[4/5] w-full object-cover" style={{ objectPosition: i ? 'center' : d.fotos.posicion || 'center 30%' }} />
                    {f.pie && <figcaption className="bg-white px-2 py-1.5 text-[13px] uppercase tracking-[0.14em]" style={{ fontFamily: MONO }}>{f.pie}</figcaption>}
                  </figure>
                )
              })}
            </div>}
          </div>

          {ver('cifras') && d.cifras.length > 0 && (
            <div className="mt-16 grid grid-cols-2 gap-8 lg:grid-cols-4">
              {d.cifras.map((x) => (
                <div key={x.etiqueta} data-entra title={`${l.fuente}: ${x.fuente}`}>
                  <p className="leading-none" style={{ fontFamily: ANTON, fontSize: 'clamp(48px, 7vw, 96px)' }}>{x.valor}</p>
                  <p className="mt-2 text-sm">{x.etiqueta}</p>
                  <p className="mt-1 text-[13px] uppercase tracking-[0.12em]" style={{ fontFamily: MONO, color: 'rgba(21,23,15,.55)' }}>{l.fuente}: {x.fuente}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </>),
    marquesina: (<>
      {/* ── Marquesina: las marcas, enormes, corriendo con el scroll (Lando). ── */}
      {marcas.length > 0 && (
        <section data-claro aria-label={marcas.join(' · ')} className="relative overflow-hidden py-10 sm:py-16" style={{ background: C.caqui, color: C.tinta }}>
          <div data-marquesina className="flex w-max whitespace-nowrap uppercase leading-none" style={{ fontFamily: ANTON, fontSize: 'clamp(72px, 13vw, 200px)' }}>
            {Array.from({ length: 4 }, (_, i) => (
              <span key={i} aria-hidden={i > 0} className="pr-10">
                {marcas.map((m, j) => <span key={j} style={j % 2 ? { WebkitTextStroke: `2px ${C.tinta}`, color: 'transparent' } : undefined}>{iA(m)}<span className="px-8" style={{ color: '#7f9c00' }}>✦</span></span>)}
              </span>
            ))}
          </div>
        </section>
      )}
    </>),
    hago: (<>
      {/* ── Lo que hago: paneles que pasan de lado mientras bajas (scroll horizontal fijado). En la nueva son las diez fases del
          método (Byron: «en toda la sección lo que hago debe ir mi metodología»). ── */}
      {panelesHago.length > 0 && (
        <section data-claro id="hago" className="relative h-[var(--alto-m)] lg:h-[var(--alto-d)]" style={{ '--alto-m': `${panelesHago.length * (nueva ? 85 : 60) + 20}vh`, '--alto-d': `${panelesHago.length * 50 + 20}vh`, background: C.caqui } as React.CSSProperties}>
          <div className="sticky top-0 h-[100svh] overflow-hidden">
            <div data-pista className="flex h-full" style={{ width: `${panelesHago.length * 100}vw` }}>
              {panelesHago.map((p, i) => {
                const temas = [{ bg: C.noche, fg: C.hielo, ac: C.lima }, { bg: C.caqui, fg: C.tinta, ac: '#7f9c00' }, { bg: C.lima, fg: C.tinta, ac: C.tinta }]
                const tm = temas[i % 3]
                const foto = nueva ? fotosHago[i] : d.galeria[i]
                return (
                  <article key={p.titulo} className="relative flex h-full w-screen shrink-0 items-center overflow-hidden" style={{ background: tm.bg, color: tm.fg }}>
                    {/* La nueva: la foto no flota como tarjeta, ocupa su lado del panel y se funde con su color (Byron: «no se ajusta a
                        nada, es un objeto fuera del diseño»). En el celular queda de fondo, tenue, para que el texto se lea. */}
                    {foto && nueva && <>
                      <FotoViva sangrado url={foto.url} pie={foto.pie} alt={foto.pie || p.titulo} aspecto="h-full" posicion={foto.posicion || 'center 30%'} className="absolute inset-y-0 right-0 hidden w-[48%] lg:block" mascara="linear-gradient(90deg, transparent 0%, #000 38%)" />
                      <FotoViva sangrado url={foto.url} alt="" aspecto="h-full" posicion={foto.posicion || 'center 25%'} className="absolute inset-0 opacity-25 lg:hidden" mascara="linear-gradient(180deg, transparent 10%, #000 55%, transparent)" />
                    </>}
                    <span aria-hidden className="pointer-events-none absolute -bottom-[0.18em] -right-[0.05em] select-none leading-none" style={{ fontFamily: ANTON, fontSize: '42vw', WebkitTextStroke: `2px ${tm.fg}`, color: 'transparent', opacity: 0.14 }}>{String(i + 1).padStart(2, '0')}</span>
                    <div className={`${sec} relative grid items-center gap-10 lg:grid-cols-[1.2fr_1fr]`}>
                      <div>
                        <Rotulo n={num('hago')} oscuro={tm.bg === C.noche}>{l.hago} · {String(i + 1).padStart(2, '0')}/{String(panelesHago.length).padStart(2, '0')}</Rotulo>
                        {p.credencial && <p className="mt-4 text-[13px] uppercase tracking-[0.14em]" style={{ fontFamily: MONO, opacity: 0.8 }}>{p.credencial}</p>}
                        <h3 className="mt-6 uppercase leading-[0.86]" style={{ fontFamily: ANTON, fontSize: 'clamp(52px, 8vw, 128px)' }}>{iA(p.titulo)}</h3>
                        {palabras[i] && <p className="mt-4 -rotate-3 leading-[1.3]" style={{ fontFamily: MANO, color: tm.ac, fontSize: 'clamp(40px, 5vw, 76px)' }}>{palabras[i]}</p>}
                        <p className="mt-6 max-w-[560px] text-lg leading-relaxed sm:text-xl">{p.texto}</p>
                        {p.boton && (() => {
                          const destino = irA(p.destino)
                          const props = destino || (d.whatsapp ? k.wa(`hago-${i + 1}`, `${saludo} ${p.boton}.`) : { onClick: () => k.abrirRegistro(`hago-${i + 1}`) })
                          return (
                            <a {...props} className="group mt-8 inline-flex min-h-[52px] items-center gap-3 rounded-full px-6 text-[15px]" style={{ background: tm.bg === C.lima ? C.tinta : C.lima, color: tm.bg === C.lima ? C.lima : C.tinta, fontWeight: 600, cursor: 'pointer' }}>
                              {p.boton} <ArrowUpRight size={16} className="transition-transform group-hover:rotate-45" />
                            </a>
                          )
                        })()}
                        {p.enlace && <a href={p.enlace} target="_blank" rel="noopener" className="ml-4 mt-6 inline-flex items-center gap-2 text-base underline underline-offset-4">{p.titulo} <ArrowRight size={16} /></a>}
                      </div>
                      {foto && !nueva && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={foto.url} alt={foto.pie || p.titulo} loading="lazy" className="hidden aspect-[4/5] w-full max-w-[420px] justify-self-end object-cover shadow-[0_40px_80px_-30px_rgba(0,0,0,.6)] lg:block" style={{ transform: `rotate(${i % 2 ? 3 : -3}deg)` }} />
                      )}
                    </div>
                  </article>
                )
              })}
            </div>
          </div>
        </section>
      )}
    </>),
    obra: (<>
      {/* ── Del lote al edificio: el plano isométrico se arma con el scroll (lote → retiros → árboles → pisos → luz) y al final
           la vista se abre y la pantalla entera se vuelve la ciudad viva alrededor del edificio. ── */}
      <section data-claro id="obra" className="relative h-[var(--alto-m)] lg:h-[var(--alto-d)]" style={{ '--alto-m': nueva ? '1150vh' : '400vh', '--alto-d': nueva ? '960vh' : '560vh', background: C.caqui, color: C.tinta } as React.CSSProperties}>
        <div className="sticky top-0 h-[100svh] overflow-hidden">
          <svg aria-hidden viewBox="0 0 1440 1100" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full">
            {topo.map((p, i) => <path key={i} d={p} fill="none" stroke={C.caquiLinea} strokeWidth={i % 4 === 0 ? 1.2 : 0.7} />)}
          </svg>
          <div className="absolute inset-0"><Isometrico /></div>
          <div data-c="obra-textos" className="absolute inset-x-0 top-[14%] sm:top-1/2 sm:-translate-y-1/2">
            <div className={sec}>
              <div className="relative min-h-[150px] max-w-[560px] sm:min-h-[240px]">
                <Rotulo n={num('obra')} oscuro={false} de="obra" mano={l.metodoNombre}>{l.obra}</Rotulo>
                {l.iso.map((x, i) => (
                  <div key={i} data-iso-texto={i} className={`absolute inset-x-0 opacity-0 ${nueva ? 'top-16 sm:top-10' : 'top-10'}`}>
                    <p className="uppercase leading-[0.9]" style={{ fontFamily: ANTON, fontSize: nueva ? 'clamp(38px, 4.6vw, 76px)' : 'clamp(44px, 6vw, 96px)' }}>{x}</p>
                    {/* La nueva: bajo cada frase pasan, una a una, las fases del método que le tocan (Byron: «las 10 fases en la animación
                        del edificio, con el mismo contenido y sin quitar los textos que pasan en Mi método»). */}
                    {nueva ? (
                      <div className="relative mt-5 min-h-[150px] sm:mt-8">
                        {(GRUPOS_ISO[i] || []).map((fi) => fases[fi] && (
                          <div key={fi} data-iso-fase={fi} className="absolute inset-x-0 top-0 opacity-0">
                            <p className="text-[12px] uppercase tracking-[0.18em]" style={{ fontFamily: MONO, color: '#5c7300' }}>{l.fase} {String(fi + 1).padStart(2, '0')} / {String(fases.length).padStart(2, '0')}</p>
                            <p className="mt-1 text-[26px] uppercase leading-none sm:text-[34px]" style={{ fontFamily: ANTON }}>{fases[fi].titulo}</p>
                            <p className="mt-2 max-w-[480px] text-[15px] leading-snug sm:text-[17px]" style={{ color: 'rgba(21,23,15,.85)' }}>{fases[fi].texto}</p>
                            <a href={`#fase-${fi + 1}`} className="pointer-events-auto mt-3 inline-flex items-center gap-1.5 text-[14px] underline underline-offset-4" style={{ fontWeight: 600 }}>{l.loQueTeDoy} ↓</a>
                          </div>
                        ))}
                      </div>
                    ) : i % 2 === 0 && foto(i + 3) && <Polaroid url={foto(i + 3)!} pie={pies.get(foto(i + 3)!)} giro={i ? 3 : -3} className="mt-6 hidden w-[200px] lg:block" />}
                  </div>
                ))}
              </div>
            </div>
          </div>
          {/* Al final, sobre la ciudad: la oferta de desarrollo inmobiliario. */}
          <div data-c="obra-cta" className="pointer-events-none absolute inset-x-0 bottom-6 opacity-0 sm:bottom-10">
            <div className={sec}>
              <div className="pointer-events-auto max-w-[560px] rounded-[22px] border p-6 shadow-[0_30px_60px_-30px_rgba(0,0,0,.35)] sm:p-8" style={{ background: 'rgba(233,231,223,.92)', borderColor: 'rgba(21,23,15,.2)', backdropFilter: 'blur(8px)' }}>
                <p className="text-[24px] leading-[1.15] sm:text-[30px]" style={{ fontFamily: SERIF }}>{l.ciudad}</p>
                <div className="mt-5 flex flex-wrap gap-3">
                  {d.whatsapp ? (
                    <>
                      <a {...k.wa('obra-invertir', `${saludo} ${l.msgInvertir}`)} className="inline-flex min-h-[48px] items-center gap-2 rounded-full px-5 text-[15px]" style={{ background: C.tinta, color: C.lima, fontWeight: 600 }}>{l.invertir} <ArrowUpRight size={16} /></a>
                      <a {...k.wa('obra-terreno', `${saludo} ${l.msgTerreno}`)} className="inline-flex min-h-[48px] items-center gap-2 rounded-full border-2 px-5 text-[15px]" style={{ borderColor: C.tinta, fontWeight: 600 }}>{l.terreno} <ArrowUpRight size={16} /></a>
                    </>
                  ) : <button onClick={() => k.abrirRegistro('obra')} className="inline-flex min-h-[48px] items-center gap-2 rounded-full px-5 text-[15px]" style={{ background: C.tinta, color: C.lima, fontWeight: 600 }}>{l.invertir}</button>}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>),
    cinta: (<>{t.principios.length > 0 && <Cinta textos={t.principios} />}</>),
    cinta2: (<>{t.principios.length > 0 && <Cinta textos={t.principios} invertida />}</>),
    metodo: (<>
      {/* ── El método (doc 35 §27): las fases de un proyecto inmobiliario, de la idea a la venta. En cada una, lo que hago y lo que se
          puede usar o contratar para esa fase, con qué es (gratis, informe, sistema de IA, servicio), para qué sirve y su precio. ── */}
      {fases.length > 0 && (
        <section id="metodo" data-escena className="relative py-24 sm:py-32" style={{ background: 'linear-gradient(180deg, rgba(7,9,13,.9) 0%, rgba(7,9,13,.82) 40%, rgba(7,9,13,.92) 100%)' }}>
          <div className={`${sec} relative`}>
            <Rotulo n={num('metodo')} mano={l.metodoNombre}>{l.fases}</Rotulo>
            <h2 data-revela className="mt-4 max-w-[1100px] uppercase leading-[0.9]" style={{ fontFamily: ANTON, fontSize: 'clamp(40px, 6vw, 96px)' }}>{l.metodoTitulo}</h2>
            <p data-entra className="mt-5 max-w-[760px] text-[17px] leading-relaxed sm:text-[19px]" style={{ color: 'rgba(232,243,255,.82)' }}>{l.metodoTexto}</p>
            {/* Las reglas del método, grandes y antes de las fases (Byron: «primero vendemos, después construimos; mitigamos el riesgo;
                fideicomiso; segmentos de alto ticket y altísima absorción por nicho»). */}
            {t.principios.length > 0 && (
              <ol className="mt-10 grid gap-px overflow-hidden rounded-[24px] border sm:grid-cols-2" style={{ borderColor: 'rgba(212,255,58,.25)', background: 'rgba(212,255,58,.18)' }}>
                {t.principios.map((x, i) => (
                  <li key={x} data-entra className="flex items-baseline gap-4 p-6 sm:p-8" style={{ background: C.noche }}>
                    <span className="text-[13px] tabular-nums" style={{ fontFamily: MONO, color: C.lima }}>{String(i + 1).padStart(2, '0')}</span>
                    <span className={`uppercase leading-[0.92] ${i === 0 ? 'pp-texto-lava' : ''}`} style={{ fontFamily: ANTON, fontSize: 'clamp(28px, 3.4vw, 52px)' }}>{x}</span>
                  </li>
                ))}
              </ol>
            )}
            <p className="pp-lava mt-6 inline-flex flex-wrap items-center gap-3 rounded-full px-5 py-2.5 text-[15px]" style={{ color: '#140600', fontWeight: 700 }}>
              <Gift size={17} /> {l.regalos(REGALOS.filter((r) => r.fase).length, totalRegalos > 0 ? formatoUSD(totalRegalos, idioma) : '')}
            </p>
            <ol className="mt-14">
              {[...fases, ...(enTodo.length ? [{ titulo: l.enTodo, texto: l.enTodoTexto, productos: '', items: enTodo }] : [])].map((f, i) => {
                const transversal = i >= fases.length
                return (
                  <li key={f.titulo} id={transversal ? 'en-toda' : `fase-${i + 1}`} className="grid gap-6 border-t py-10 sm:py-14 lg:grid-cols-[minmax(260px,0.8fr)_1.6fr] lg:gap-14" style={{ borderColor: C.filete }}>
                    <div className="lg:sticky lg:top-24 lg:self-start">
                      <p className="text-[13px] uppercase tracking-[0.18em]" style={{ fontFamily: MONO, color: C.lima }}>{transversal ? '+' : `${l.fase} ${String(i + 1).padStart(2, '0')}`}</p>
                      <h3 className="mt-2 uppercase leading-[0.92]" style={{ fontFamily: ANTON, fontSize: 'clamp(30px, 3.4vw, 52px)' }}>{f.titulo}</h3>
                    </div>
                    <div>
                      {i === faseLote && <span id="lote" aria-hidden className="block" />}
                      {transversal && <p data-entra className="text-[22px] leading-[1.25] sm:text-[26px]" style={{ fontFamily: SERIF }}>{f.texto}</p>}
                      {i === faseLote && conLote && (
                        <div className="mt-8">
                          <p className="text-[13px] uppercase tracking-[0.16em]" style={{ fontFamily: MONO, color: C.brillo }}>{l.chipGratis} · {l.consultaGratis}</p>
                          <div className="mt-3">{k.lote}</div>
                          {loteListo && <p className="mt-3 text-sm" style={{ color: C.lima }}>{l.tuLote}</p>}
                        </div>
                      )}
                      {regalosFase(transversal ? 11 : i + 1).map((rg) => {
                        const v = valorRegalo(rg, catalogoTodo)
                        return (
                          <a key={rg.id} href={`/${d.slug}/regalo-${rg.id}${consulta}`} onClick={() => k.clic('clic_regalo')} className="group mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-5 transition-colors hover:border-[#ff7a33]" style={{ borderColor: 'rgba(255,74,20,.5)', background: 'linear-gradient(120deg, rgba(255,74,20,.14), rgba(7,9,13,.6) 60%)' }}>
                            <span>
                              <span className="inline-flex items-center gap-2 text-[12px] uppercase tracking-[0.16em]" style={{ fontFamily: MONO, color: C.regaloClaro }}><Gift size={14} /> {l.regaloFase}</span>
                              <span className="mt-1 block text-[22px] uppercase leading-[0.95] sm:text-[26px]" style={{ fontFamily: ANTON }}>{rg.titulo[idioma]}</span>
                              <span className="mt-1 block text-[14px]" style={{ color: 'rgba(232,243,255,.75)' }}>{rg.bajada[idioma]}</span>
                            </span>
                            <span className="flex items-center gap-4">
                              {v && <span className="text-right text-[12px]" style={{ color: C.suave }}><b className="block text-[22px] leading-none line-through" style={{ fontFamily: ANTON, color: C.hielo }}>{formatoUSD(v.precio, idioma)}</b>{l.valorRef}</span>}
                              <span className="pp-lava inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 text-sm" style={{ color: '#140600', fontWeight: 700 }}>{l.loQuieroGratis2} <ArrowUpRight size={15} className="transition-transform group-hover:rotate-45" /></span>
                            </span>
                          </a>
                        )
                      })}
                      {f.items.length > 0 && <div className="mt-6">{f.items.map((x) => <FilaOferta key={x.codigo} x={x} />)}</div>}
                      <div className="mt-6 flex flex-wrap gap-x-6 gap-y-3 text-[15px]">
                        {/^PROSPECCION|SEGUIMIENTOS/.test(f.productos) && paquetes.length > 0 && <a href="#sistema" className="underline underline-offset-4" style={{ color: C.lima }}>{l.verSistemas} ↓</a>}
                        {/MARKETING|ADSBOOM/.test(f.productos) && deContenido.length > 0 && <a href="#estudio" className="underline underline-offset-4" style={{ color: C.lima }}>{l.verEstudio} ↓</a>}
                        {!transversal && f.items.length === 0 && t.obras.length > 0 && /constru/i.test(f.titulo) && <a href="#obras" className="underline underline-offset-4" style={{ color: C.lima }}>{l.verObras} ↓</a>}
                        {!transversal && f.items.length === 0 && d.whatsapp && <a {...k.wa(`fase-${i + 1}`, `${saludo} Quiero hablar de mi proyecto: ${f.titulo}.`)} className="underline underline-offset-4" style={{ color: C.hielo }}>{l.hablaFase} ↗</a>}
                      </div>
                    </div>
                  </li>
                )
              })}
            </ol>
          </div>
        </section>
      )}
    </>),
    obras: (<>
      {/* ── Salón de obras (el «Helmets hall of fame» de Lando): los proyectos reales en tarjetas con esquinas cortadas. ── */}
      {t.obras.length > 0 && (
        <section id="obras" className="relative overflow-hidden py-24" style={{ background: C.grafito }}>
          <div className={`${sec} relative`}>
            <p aria-hidden className="pointer-events-none absolute -top-10 right-0 -rotate-6 leading-none sm:right-[8%]" style={{ fontFamily: MANO, color: C.lima, fontSize: 'clamp(90px, 14vw, 220px)', opacity: 0.9 }}>{l.obraMano}</p>
            <Rotulo n={num('obra')} de="obra">{l.obras}</Rotulo>
            <h2 data-revela className="relative mt-3 text-[48px] uppercase leading-[0.88] sm:text-[96px]" style={{ fontFamily: ANTON }}>{l.obras}</h2>
            <div className="relative mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {t.obras.map((o, i) => (
                <article key={`${o.titulo}-${i}`} data-tarjeta className="group relative flex min-h-[360px] flex-col justify-end overflow-hidden p-6 transition-transform duration-500 hover:-translate-y-1"
                  style={{ background: '#0b0f14', clipPath: 'polygon(0 0, calc(100% - 34px) 0, 100% 34px, 100% 100%, 34px 100%, 0 calc(100% - 34px))', boxShadow: 'inset 0 0 0 1px rgba(232,243,255,.12)' }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {o.foto ? <img src={o.foto} alt={o.titulo} loading="lazy" className={`absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105 ${nueva ? 'opacity-90 group-hover:opacity-100' : 'opacity-60 grayscale group-hover:opacity-80 group-hover:grayscale-0'}`} style={{ objectPosition: 'center 35%' }} />
                    : <svg aria-hidden viewBox="0 0 400 400" className="absolute inset-0 h-full w-full opacity-40">{topo.slice(i * 3, i * 3 + 8).map((pth, j) => <path key={j} d={pth} fill="none" stroke="rgba(212,255,58,.5)" strokeWidth={1} transform="scale(.3)" />)}</svg>}
                  <span aria-hidden className="absolute inset-0" style={{ background: 'linear-gradient(180deg, rgba(7,9,13,.1), rgba(7,9,13,.9))' }} />
                  <span aria-hidden className="absolute right-5 top-4 leading-none transition-colors duration-500 group-hover:text-[#d4ff3a]" style={{ fontFamily: ANTON, fontSize: '96px', color: 'rgba(232,243,255,.08)' }}>{String(i + 1).padStart(2, '0')}</span>
                  <div className="relative">
                    <p className="text-[12px] uppercase tracking-[0.16em]" style={{ fontFamily: MONO, color: C.lima }}>{[o.lugar, o.anio].filter(Boolean).join(' · ')}</p>
                    <h3 className="mt-2 text-[30px] uppercase leading-[0.95] sm:text-[36px]" style={{ fontFamily: ANTON }}>{o.titulo}</h3>
                    {o.texto && <p className="mt-2 text-[15px] leading-relaxed" style={{ color: 'rgba(232,243,255,.78)' }}>{o.texto}</p>}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}
    </>),
    lote: (<>
      {/* ── Capítulo 6: tu lote. La escena levanta el lote que consulta el visitante. ── */}
      {ver('lote') && d.sueltos.some((x) => x.codigo === 'INFORME_LOTE') && (
        <section id="lote" data-escena className="relative py-24 sm:py-32" style={{ background: 'linear-gradient(180deg, rgba(7,9,13,0) 0%, rgba(7,9,13,.55) 30%, rgba(7,9,13,.75) 100%)' }}>
          <div className={sec}>
            <Rotulo n={num('lote')} de="lote">{l.cap[5]}</Rotulo>
            <h2 data-entra className="mt-5 max-w-[900px] text-[44px] leading-[0.95] sm:text-[72px]" style={{ fontFamily: SERIF }}>{t.lote_titulo}</h2>
            <p className="mt-4 max-w-[640px] text-lg" style={{ color: C.suave }}>{t.lote_texto}</p>
            {loteListo && <p className="mt-3 text-[12px] uppercase tracking-[0.18em]" style={{ fontFamily: MONO, color: C.lima }}>{l.tuLote}</p>}
            <div className="mt-10 max-w-[980px] text-left" style={{ color: '#0b0f14' }}>{k.lote}</div>
            {deTerreno.filter((x) => x.codigo !== 'INFORME_LOTE').length > 0 && (
              <div className="mt-16 max-w-[980px]">
                <h3 className="text-[32px] uppercase leading-none sm:text-[44px]" style={{ fontFamily: ANTON }}>{l.masTerreno}</h3>
                <div className="mt-6 border-t" style={{ borderColor: C.filete }}>{deTerreno.filter((x) => x.codigo !== 'INFORME_LOTE').map((x) => <FilaSuelto key={x.id} x={x} />)}</div>
              </div>
            )}
          </div>
        </section>
      )}
    </>),
    giro: (<>
      {/* ── El giro: de la obra a la IA. La vista queda fija: el edificio se abre piso por piso (despiece) con haces de luz,
           y la frase se enciende palabra por palabra. Por dentro, el edificio son los sistemas. ── */}
      {t.giro && (
        <section id="giro" data-escena className="relative h-[var(--alto-m)] lg:h-[var(--alto-d)]" style={{ '--alto-m': `${nueva ? 130 + hitos.length * 42 : 100 + hitos.length * 30}vh`, '--alto-d': `${90 + hitos.length * 28}vh` } as React.CSSProperties}>
          <div className="sticky top-0 h-[100svh] overflow-hidden">
            <div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: 'radial-gradient(70% 70% at 30% 45%, rgba(7,9,13,.86), rgba(7,9,13,.45) 60%, rgba(7,9,13,.15))' }} />
            {/* Fase 1: la frase se enciende palabra por palabra mientras el edificio se abre. */}
            <div data-c="giro-frase" className="absolute inset-0 flex items-center">
              <div className={`${sec} relative`}>
                {foto(1) && <Polaroid url={foto(1)!} pie={pies.get(foto(1)!)} giro={-5} className="mb-8 hidden w-[180px] lg:block" />}
                <Rotulo n={num('giro')} de={nueva ? undefined : 'giro'}>{l.giro}</Rotulo>
                <p className="mt-6 max-w-[760px] text-[38px] leading-[1.04] sm:text-[68px]" style={{ fontFamily: SERIF, textShadow: '0 2px 30px rgba(0,0,0,.6)' }}>
                  {t.giro.split(' ').map((w, i) => <span key={i} data-palabra className="inline-block pr-[0.25em]" style={{ opacity: reducido ? 1 : 0.14 }}>{w}</span>)}
                </p>
              </div>
            </div>
            {/* Fase 2: la trayectoria en una línea de tiempo que corre de lado; cada hito se enciende cuando la línea lo alcanza. */}
            {hitos.length > 0 && (
              <div data-c="giro-linea" className="absolute inset-0 flex flex-col justify-center" style={{ opacity: reducido ? 1 : 0 }}>
                <div className={sec}><Rotulo n={num('giro')} de={nueva ? undefined : 'giro'}>{l.trayectoria}</Rotulo></div>
                <div className="relative mt-6 h-[62svh]">
                  <span aria-hidden className="absolute inset-x-0 top-1/2 h-px" style={{ background: C.filete }} />
                  <span aria-hidden data-c="t-progreso" className="absolute inset-x-0 top-1/2 h-[2px] origin-left" style={{ background: `linear-gradient(90deg, ${C.lima}, ${C.brillo})`, boxShadow: `0 0 18px ${C.lima}`, transform: reducido ? 'none' : 'scaleX(0)' }} />
                  <ol data-pista-t className="relative flex h-full w-max pl-[8vw] pr-[12vw]">
                    {hitos.map((h, i) => (
                      <li key={i} data-hito className="relative h-full w-[290px] shrink-0 sm:w-[380px]">
                        <span aria-hidden data-nodo className="absolute left-0 top-1/2 z-10 grid h-5 w-5 -translate-y-1/2 place-items-center rounded-full border-2" style={{ borderColor: C.lima, background: C.noche, boxShadow: `0 0 0 6px rgba(212,255,58,.08)` }}><span className="h-1.5 w-1.5 rounded-full" style={{ background: C.lima }} /></span>
                        <span aria-hidden className="absolute left-[9px] w-px" style={{ background: 'rgba(212,255,58,.5)', ...(i % 2 ? { top: 'calc(50% + 12px)', height: '28px' } : { bottom: 'calc(50% + 12px)', height: '28px' }) }} />
                        <div className="absolute -left-4 right-6 rounded-2xl border p-4" style={{ borderColor: C.filete, background: 'rgba(7,9,13,.82)', boxShadow: '0 20px 60px -20px rgba(0,0,0,.8)', ...(i % 2 ? { top: 'calc(50% + 48px)' } : { bottom: 'calc(50% + 48px)' }) }}>
                          <p className="text-[13px] uppercase tracking-[0.16em]" style={{ fontFamily: MONO, color: C.lima }}>{h.anio || String(i + 1).padStart(2, '0')}</p>
                          <p className="mt-2 text-[24px] uppercase leading-[0.98] sm:text-[30px]" style={{ fontFamily: ANTON }}>{iA(h.titulo)}</p>
                          <p className="mt-2 text-[15px] leading-relaxed" style={{ color: 'rgba(232,243,255,.78)' }}>{h.texto}</p>
                          {!nueva && i % 3 === 1 && foto(i + 2) && <Polaroid url={foto(i + 2)!} giro={i % 2 ? 4 : -4} className="mt-4 hidden w-[120px] sm:block" />}
                        </div>
                        {nueva && fotosObra[i] && (() => { const u = fotosObra[i]; return (
                          <div className="absolute -left-4 right-6" style={i % 2 ? { bottom: 'calc(50% + 40px)' } : { top: 'calc(50% + 40px)' }}>
                            {/* Tirante del nodo a la foto: la foto cuelga de su hito, no flota suelta. */}
                            <span aria-hidden className="absolute left-[25px] w-px" style={{ background: 'rgba(212,255,58,.5)', height: 40, ...(i % 2 ? { bottom: -40 } : { top: -40 }) }} />
                            <FotoViva url={u} pie={pies.get(u)} alt={pies.get(u) || h.titulo} aspecto="aspect-[16/9]" posicion={encuadres.get(u) || 'center 22%'} />
                          </div>
                        ) })()}
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
            )}
          </div>
        </section>
      )}
    </>),
    sistema: (<>
      {/* ── Capítulo 5: cada capa, un sistema. Los niveles pasan de lado como tarjetas mientras el edificio enciende su piso;
           cada tarjeta lleva a la landing del nivel (Byron, 2026-10-28: «tarjetas enfiladas horizontalmente que van pasando con el scroll»). ── */}
      {ver('sistema') && paquetes.length > 0 && (
        <section id="sistema" data-escena className="relative h-[var(--alto-m)] lg:h-[var(--alto-d)]" style={{ '--alto-m': `${110 + paquetes.length * 40}vh`, '--alto-d': `${110 + paquetes.length * 40}vh` } as React.CSSProperties}>
          <div className="sticky top-0 flex h-[100svh] flex-col justify-center overflow-hidden">
            <div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: 'linear-gradient(180deg, rgba(7,9,13,.8) 0%, rgba(7,9,13,.25) 45%, rgba(7,9,13,.85) 100%)' }} />
            <div className={`${sec} relative flex flex-wrap items-end justify-between gap-4`}>
              <div>
                <Rotulo n={num('sistema')} de="sistema">{l.cap[4]}</Rotulo>
                <h2 className="mt-3 max-w-[760px] text-[38px] leading-[0.98] sm:text-[60px]" style={{ fontFamily: SERIF, textShadow: '0 4px 30px rgba(0,0,0,.6)' }}>{t.sistema_titulo}</h2>
                {nueva && <p className="mt-3 max-w-[640px] text-[15px] leading-relaxed sm:text-[17px]" style={{ color: 'rgba(232,243,255,.85)', textShadow: '0 2px 18px rgba(0,0,0,.8)' }}>{l.sistemaPara}</p>}
              </div>
              <p className="text-[13px] uppercase tracking-[0.18em] tabular-nums" style={{ fontFamily: MONO, color: C.lima }}>{l.piso} {String(activo + 1).padStart(2, '0')} / {String(paquetes.length).padStart(2, '0')}</p>
            </div>
            <div data-pista-s className={`relative mt-8 flex gap-5 pl-[5vw] pr-[10vw] sm:gap-7 ${reducido ? 'overflow-x-auto pb-4' : 'w-max'}`}>
              {paquetes.map((x, i) => (
                <a key={x.id} data-nivel href={landing(x)} onClick={() => k.clic('clic_registro')}
                  className="group relative flex h-[min(64svh,580px)] w-[84vw] max-w-[440px] shrink-0 flex-col justify-between overflow-hidden rounded-[28px] border p-6 transition-colors duration-500 sm:p-8"
                  style={{ borderColor: i === activo ? 'rgba(212,255,58,.7)' : 'rgba(232,243,255,.16)', background: 'rgba(11,15,20,.9)', boxShadow: i === activo ? '0 0 60px rgba(212,255,58,.12)' : undefined }}>
                  <span aria-hidden className="absolute inset-0 origin-bottom scale-y-0 transition-transform duration-700 ease-out group-hover:scale-y-100" style={{ background: 'linear-gradient(180deg, rgba(212,255,58,0), rgba(212,255,58,.16))' }} />
                  <Esquinas />
                  <div className="relative">
                    <div className="flex items-start justify-between gap-4">
                      <p className="text-[13px] uppercase tracking-[0.18em]" style={{ fontFamily: MONO, color: C.lima }}>{l.piso} {String(i + 1).padStart(2, '0')}</p>
                      <p className="text-[12px] uppercase tracking-[0.14em]" style={{ fontFamily: MONO, color: C.brillo }}>{nombreCategoria(x.categoria, idioma)}</p>
                    </div>
                    <h3 className="mt-4 text-[34px] uppercase leading-[0.92] transition-colors duration-300 group-hover:text-[#d4ff3a] sm:text-[44px]" style={{ fontFamily: ANTON }}>{nombre(x)}</h3>
                    <p className="mt-3 line-clamp-3 text-[15px] leading-relaxed" style={{ color: 'rgba(232,243,255,.78)' }}>{desc(x)}</p>
                    <ul className="mt-4 space-y-1.5 max-sm:hidden">
                      {carac(x).slice(0, 4).map((c) => <li key={c} className="flex gap-3 text-[14px]"><span aria-hidden className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: C.lima, boxShadow: `0 0 10px ${C.lima}` }} />{c}</li>)}
                    </ul>
                  </div>
                  <div className="relative flex flex-wrap items-end justify-between gap-4 border-t pt-5" style={{ borderColor: C.filete }}>
                    <Precio x={x} />
                    <span className="inline-flex min-h-[48px] items-center gap-2 rounded-full px-5 text-[15px] transition-transform duration-500 group-hover:translate-x-1" style={{ background: C.lima, color: C.tinta, fontWeight: 600 }}>{l.loQuiero} <ArrowUpRight size={16} /></span>
                  </div>
                </a>
              ))}
            </div>
          </div>
        </section>
      )}

      {ver('sistema') && paquetes.length > 0 && <div data-escena className="relative" style={{ background: 'rgba(7,9,13,.75)' }}>{regaloEn('sistema')}</div>}
    </>),
    modulos: (<>
      {/* ── Módulos: el directorio del edificio. Cada módulo es un piso: al pasar por él, ese piso se enciende en lima en el 3D. ── */}
      {ver('sistema') && modulos.length > 0 && (
        <section id="modulos" data-escena className="relative py-24">
          <div aria-hidden className="pointer-events-none absolute inset-0 lg:hidden" style={{ background: 'rgba(7,9,13,.84)' }} />
          <div aria-hidden className="pointer-events-none absolute inset-0 max-lg:hidden" style={{ background: 'linear-gradient(90deg, rgba(7,9,13,0) 0%, rgba(7,9,13,.35) 34%, rgba(7,9,13,.93) 52%)' }} />
          <div className="relative mx-auto grid max-w-[1400px] gap-12 px-5 sm:px-10 lg:grid-cols-[0.95fr_1.05fr]">
            <div className="flex flex-col justify-between lg:sticky lg:top-24 lg:h-[calc(100svh-8rem)] lg:self-start">
              <div>
                <Rotulo n={num('sistema')} de="sistema">{l.directorio}</Rotulo>
                <h2 data-revela className="mt-3 text-[48px] uppercase leading-[0.88] sm:text-[84px]" style={{ fontFamily: ANTON, textShadow: '0 4px 30px rgba(0,0,0,.6)' }}>{l.modulos}</h2>
                <p className="mt-4 max-w-md text-[17px] leading-relaxed" style={{ color: 'rgba(232,243,255,.8)', textShadow: '0 2px 18px rgba(0,0,0,.8)' }}>{t.sistema_texto}</p>
              </div>
              <div className="max-lg:hidden">
                <p className="text-[13px] uppercase tracking-[0.18em]" style={{ fontFamily: MONO, color: C.lima }}>{nueva ? l.modulo : l.piso} {String(moduloActivo + 1).padStart(2, '0')} / {String(modulos.length).padStart(2, '0')}</p>
                <p className="mt-2 max-w-sm text-[34px] uppercase leading-[0.95]" style={{ fontFamily: ANTON }}>{nombre(modulos[moduloActivo] || modulos[0])}</p>
              </div>
            </div>
            {/* Los 16 a la vista: una fila por módulo, como el directorio de un edificio. */}
            <ol>
              {modulos.map((x, i) => (
                <li key={x.id} data-modulo={i} onPointerEnter={() => encenderModulo(i)} onFocus={() => encenderModulo(i)}
                  className="group relative grid grid-cols-[auto_1fr] gap-x-5 border-b py-7 sm:grid-cols-[auto_1fr_auto] sm:gap-x-8" style={{ borderColor: C.filete }}>
                  <span aria-hidden className="absolute -left-4 top-0 h-full w-[3px] origin-top scale-y-0 transition-transform duration-500 group-hover:scale-y-100" style={{ background: C.lima, boxShadow: `0 0 18px ${C.lima}`, transform: moduloActivo === i ? 'scaleY(1)' : undefined }} />
                  <span className="pt-1 text-[13px] tracking-[0.14em]" style={{ fontFamily: MONO, color: moduloActivo === i ? C.lima : C.suave }}>{nueva ? '' : 'P·'}{String(i + 1).padStart(2, '0')}</span>
                  <div>
                    <p className="text-[12px] uppercase tracking-[0.16em]" style={{ fontFamily: MONO, color: C.brillo }}>{nombreCategoria(x.categoria, idioma)}</p>
                    <h3 className="mt-1 text-[30px] uppercase leading-[0.95] transition-colors duration-300 group-hover:text-[#d4ff3a] sm:text-[40px]" style={{ fontFamily: ANTON }}>{nombre(x)}</h3>
                    <p className="mt-2 max-w-xl text-[15px] leading-relaxed" style={{ color: 'rgba(232,243,255,.72)' }}>{desc(x)}</p>
                    <div className="mt-3"><Precio x={x} /></div>
                  </div>
                  <div className="col-start-2 mt-4 sm:col-start-auto sm:mt-0 sm:self-center">
                    <a href={landing(x)} className="grid h-12 w-12 place-items-center rounded-full transition-transform duration-500 group-hover:rotate-45" style={{ background: C.lima, color: C.tinta }} aria-label={`${l.loQuiero}: ${nombre(x)}`}><ArrowUpRight size={18} /></a>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}

      {ver('sistema') && modulos.length > 0 && <div data-escena className="relative" style={{ background: 'rgba(7,9,13,.85)' }}>{regaloEn('modulos')}</div>}
    </>),
    servicios: (<>
      {/* ── Servicios: lo que hago a mano con el equipo (pago único). Fondo claro para cortar la noche; cada uno a su landing. ── */}
      {ver('sistema') && servicios.length > 0 && (
        <section data-claro id="servicios" className="relative overflow-hidden rounded-t-[28px] py-20 sm:rounded-t-[44px] sm:py-28" style={{ background: C.caqui, color: C.tinta }}>
          <div className={sec}>
            <Rotulo n={num('sistema')} oscuro={false} de="obra">{l.servicios}</Rotulo>
            <div className="mt-3 flex flex-wrap items-end justify-between gap-6">
              <h2 data-revela className="text-[56px] uppercase leading-[0.86] sm:text-[104px]" style={{ fontFamily: ANTON }}>{l.servicios}</h2>
              <p className="max-w-md text-[17px] leading-relaxed" style={{ color: 'rgba(21,23,15,.72)' }}>{l.serviciosTexto}</p>
            </div>
            <div className="mt-10 border-t" style={{ borderColor: C.caquiLinea }}>
              {servicios.map((x, i) => (
                <a key={x.id} href={landing(x)} data-entra className="group grid gap-4 border-b py-8 sm:grid-cols-[80px_1fr_auto_auto] sm:items-center sm:gap-8" style={{ borderColor: C.caquiLinea }}>
                  <span className="text-[13px] tracking-[0.14em]" style={{ fontFamily: MONO, color: 'rgba(21,23,15,.55)' }}>{nueva ? '' : 'S·'}{String(i + 1).padStart(2, '0')}</span>
                  <div>
                    <h3 className="text-[34px] uppercase leading-[0.95] transition-transform duration-500 group-hover:translate-x-2 sm:text-[48px]" style={{ fontFamily: ANTON }}>{nombre(x)}</h3>
                    <p className="mt-2 max-w-2xl text-[16px] leading-relaxed" style={{ color: 'rgba(21,23,15,.72)' }}>{desc(x)}</p>
                  </div>
                  <p className="text-[15px] sm:text-right">{x.precio_setup > 0 && <><b className="block text-[44px] leading-none sm:text-[56px]" style={{ fontFamily: ANTON }}>{formatoUSD(x.precio_setup, idioma)}</b><span className="text-[12px] uppercase tracking-[0.16em]" style={{ fontFamily: MONO, color: 'rgba(21,23,15,.6)' }}>{l.pagoUnico}</span></>}</p>
                  <span className="grid h-14 w-14 place-items-center rounded-full transition-transform duration-500 group-hover:rotate-45" style={{ background: C.tinta, color: C.lima }} aria-label={`${l.loQuiero}: ${nombre(x)}`}><ArrowUpRight size={20} /></span>
                </a>
              ))}
            </div>
          </div>
        </section>
      )}
    </>),
    mas: (<>
      {/* ── Capítulo 9: lo demás, en orden según el panel. Fondo translúcido sobre la escena (profundidad) con retícula de plano. ── */}
      <div id="mas" data-escena className="relative flex flex-col" style={{ background: 'linear-gradient(180deg, rgba(9,12,17,.86) 0%, rgba(9,12,17,.93) 30%, rgba(9,12,17,.97) 100%)' }}>
        <div aria-hidden className="pointer-events-none absolute inset-0" style={{ backgroundImage: 'linear-gradient(rgba(159,216,255,.045) 1px, transparent 1px), linear-gradient(90deg, rgba(159,216,255,.045) 1px, transparent 1px)', backgroundSize: '56px 56px', maskImage: 'linear-gradient(180deg, transparent, #000 12%, #000 88%, transparent)' }} />
        <div className={`${sec} relative pt-24`}><Rotulo n={num('mas')} de="mas">{l.mas}</Rotulo></div>

        {ver('logos') && d.logos.length > 0 && (
          <section className="relative overflow-hidden py-16" style={orden('logos')}>
            <div className={sec}>
              <p className="text-[13px] uppercase tracking-[0.16em]" style={{ fontFamily: MONO, color: C.brillo }}>{l.clientes}</p>
              <h2 data-revela className="relative mt-3 max-w-[900px] text-[36px] leading-[1] sm:text-[52px]" style={{ fontFamily: SERIF }}>{t.logos_titulo}</h2>
              <p aria-hidden className="pointer-events-none absolute right-5 top-0 -rotate-12 leading-none sm:right-10" style={{ fontFamily: MANO, color: C.lima, fontSize: 'clamp(80px, 12vw, 180px)', opacity: 0.85 }}>{l.clientesMano}</p>
            </div>
            {/* Dos filas de logos en sentidos opuestos, entre filetes, como una cinta de obra. */}
            {[0, 1].map((fila) => (
              <div key={fila} className="mt-6 overflow-hidden border-y py-6" style={{ borderColor: C.filete }}>
                <div className={`flex w-max gap-20 px-10 ${fila ? 'animate-[desfile_46s_linear_infinite_reverse]' : 'animate-[desfile_40s_linear_infinite]'}`}>
                  {[...d.logos, ...d.logos, ...d.logos].map((x, i) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={i} src={x.imagen} alt={i < d.logos.length && !fila ? x.nombre : ''} aria-hidden={i >= d.logos.length || fila > 0} loading="lazy" className="h-12 w-auto object-contain opacity-60 brightness-0 invert transition-opacity hover:opacity-100" />
                  ))}
                </div>
              </div>
            ))}
          </section>
        )}

        {ver('regalos') && d.regalos.length > 0 && (
          <section className={`${sec} py-14`} style={orden('regalos')}>
            <h2 data-revela className="text-[44px] uppercase leading-[0.9] sm:text-[72px]" style={{ fontFamily: ANTON }}>{t.regalos_titulo}</h2>
            <p className="mt-3 max-w-xl" style={{ color: C.suave }}>{t.regalos_texto}</p>
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {d.regalos.map((r, i) => (
                <a key={r.url} href={r.url} target="_blank" rel="noopener" onClick={() => k.clic('clic_regalo')} data-tarjeta className="group relative overflow-hidden rounded-2xl border p-5 transition-transform hover:-translate-y-1" style={{ borderColor: C.filete, transform: `rotate(${[-1.5, 1, -0.5, 1.5][i % 4]}deg)` }}>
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

        {ver('prueba') && d.testimonios.length > 0 && (
          <section className="relative py-16" style={orden('prueba')}>
            <div className={sec}>
              <p className="text-[13px] uppercase tracking-[0.16em]" style={{ fontFamily: MONO, color: C.brillo }}>{l.clientes}</p>
              <h2 data-revela className="mt-3 max-w-[900px] text-[36px] leading-[1] sm:text-[52px]" style={{ fontFamily: SERIF }}>{t.prueba_titulo}</h2>
            </div>
            {/* Reseñas en una fila que se desliza de lado (también con el dedo), cada una como ficha con comillas grandes. */}
            <div className="mt-10 flex snap-x snap-mandatory gap-5 overflow-x-auto px-5 pb-6 sm:px-10 [scrollbar-width:none]">
              {d.testimonios.map((x) => (
                <figure key={x.nombre} data-tarjeta className="relative w-[86vw] shrink-0 snap-start overflow-hidden rounded-[24px] border p-7 sm:w-[520px] sm:p-9" style={{ borderColor: C.filete, background: 'linear-gradient(160deg, rgba(232,243,255,.07), rgba(232,243,255,.015))' }}>
                  <Esquinas />
                  <span aria-hidden className="absolute -top-6 right-6 leading-none" style={{ fontFamily: SERIF, fontSize: '160px', color: 'rgba(212,255,58,.18)' }}>“</span>
                  <blockquote className="relative text-[22px] leading-snug sm:text-[26px]" style={{ fontFamily: SERIF }}>{x.texto}</blockquote>
                  <figcaption className="relative mt-7 flex items-center gap-4 border-t pt-5 text-[15px]" style={{ borderColor: C.filete }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {x.foto ? <img src={x.foto} alt="" loading="lazy" className="h-14 w-14 rounded-full object-cover ring-2 ring-[#d4ff3a]/40" /> : <span className="grid h-14 w-14 place-items-center rounded-full text-[22px]" style={{ fontFamily: ANTON, background: 'rgba(212,255,58,.12)', color: C.lima }}>{x.nombre.slice(0, 1)}</span>}
                    <span><b className="block text-[17px]">{x.nombre}</b>{x.cargo && <span style={{ color: C.suave }}>{x.cargo}</span>}</span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </section>
        )}

        {ver('preguntas') && t.preguntas.length > 0 && (
          <section className={`${sec} py-14`} style={orden('preguntas')}>
            <h2 data-revela className="text-[44px] uppercase leading-[0.9] sm:text-[72px]" style={{ fontFamily: ANTON }}>{l.preguntas}</h2>
            <div className="mt-8 border-t" style={{ borderColor: C.filete }}>
              {t.preguntas.map((q) => (
                <details key={q.p} data-fila className="group border-b py-5" style={{ borderColor: C.filete }}>
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg">{q.p}<span className="text-2xl transition-transform group-open:rotate-45" style={{ color: C.lima }}>+</span></summary>
                  <p className="mt-3 max-w-3xl" style={{ color: C.suave }}>{q.r}</p>
                </details>
              ))}
            </div>
          </section>
        )}

      </div>
    </>),
    academy: (<>
      {/* ── iAcademy: el edificio se convierte en universidad y se abren las aulas (cursos) una tras otra. ── */}
      {ver('academy') && d.cursos.length > 0 && (
        <section id="academy" data-escena className="relative h-[var(--alto-m)] lg:h-[var(--alto-d)]" style={{ '--alto-m': `${170 + d.cursos.length * 45}vh`, '--alto-d': `${140 + d.cursos.length * 38}vh` } as React.CSSProperties}>
          <div className="sticky top-0 h-[100svh] overflow-hidden">
            <div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: 'radial-gradient(80% 90% at 18% 50%, rgba(7,9,13,.9), rgba(7,9,13,.35) 60%, rgba(7,9,13,0))' }} />
            <div data-c="ac-intro" className="absolute inset-0 flex items-center">
              <div className={sec}>
                <p className="text-[13px] uppercase tracking-[0.18em]" style={{ fontFamily: MONO, color: C.lima }}>{iA(credAcademy || 'iAcademy')}</p>
                <h2 aria-label="iAcademy" className="mt-4 leading-[0.86]" style={{ fontFamily: ANTON, fontSize: 'clamp(72px, 10.5vw, 180px)' }}>
                  {'iAcademy'.split('').map((ch, i) => <span key={i} data-letra className="inline-block" style={{ color: 'transparent', WebkitTextStroke: `1.5px ${C.lima}`, textTransform: i === 0 ? 'none' : undefined }}>{ch}</span>)}
                </h2>
                <p className="mt-4 max-w-[640px] text-[30px] leading-[1.05] sm:text-[44px]" style={{ fontFamily: SERIF }}>{t.academy_titulo}</p>
                <p className="mt-4 max-w-[560px] text-[17px] leading-relaxed" style={{ color: 'rgba(232,243,255,.8)' }}>{t.academy_texto}</p>
              </div>
            </div>
            <div data-c="ac-aulas" className="absolute inset-0 flex flex-col justify-center" style={{ opacity: reducido ? 1 : 0 }}>
              <div className={sec}><Rotulo n={num('academy')} de="academy">{l.aulas}</Rotulo></div>
              <div data-pista-a className="mt-6 flex w-max gap-5 pl-[6vw] pr-[12vw] sm:gap-8">
                {d.cursos.map((c, i) => (
                  <a key={c.slug} data-aula href={c.url} target="_blank" rel="noopener" onClick={() => k.clic('clic_academy')}
                    className="group relative flex h-[60svh] w-[80vw] max-w-[460px] shrink-0 flex-col justify-between overflow-hidden rounded-[28px] border p-6 sm:p-8" style={{ borderColor: 'rgba(212,255,58,.35)', background: '#0b0f14' }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {c.imagen && <img src={c.imagen} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-55 transition-transform duration-[1.2s] ease-out group-hover:scale-110" />}
                    <span aria-hidden className="absolute inset-0" style={{ background: 'linear-gradient(180deg, rgba(7,9,13,.55) 0%, rgba(7,9,13,.1) 40%, rgba(7,9,13,.92) 100%)' }} />
                    <span aria-hidden className="absolute inset-0 origin-bottom scale-y-0 mix-blend-multiply transition-transform duration-700 ease-out group-hover:scale-y-100" style={{ background: C.lima }} />
                    <Esquinas />
                    <div className="relative flex items-start justify-between gap-4">
                      <p className="text-[13px] uppercase tracking-[0.18em]" style={{ fontFamily: MONO, color: C.lima }}>Aula {String(i + 1).padStart(2, '0')}</p>
                      {c.detalle && <p className="text-right text-[12px] uppercase tracking-[0.12em]" style={{ fontFamily: MONO, color: 'rgba(232,243,255,.75)' }}>{c.detalle}</p>}
                    </div>
                    <div className="relative">
                      <p className="text-[32px] leading-[1.02] sm:text-[42px]" style={{ fontFamily: SERIF }}>{c.titulo}</p>
                      {c.subtitulo && <p className="mt-3 line-clamp-3 text-[15px] leading-relaxed" style={{ color: 'rgba(232,243,255,.8)' }}>{c.subtitulo}</p>}
                      <span className="mt-6 inline-flex min-h-[48px] items-center gap-2 rounded-full px-5 text-[15px] transition-transform duration-500 group-hover:translate-x-1" style={{ background: C.lima, color: C.tinta, fontWeight: 600 }}>{l.entrarAula} <ArrowUpRight size={16} /></span>
                    </div>
                  </a>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}
    </>),
    biblioteca: (<>
      {deContenido.length > 0 && (
        <section id="estudio" className="relative py-16" style={{ background: C.grafito }}>
          <div className={sec}>
            {/* Biblioteca y estudio como ofertas (Byron: «eleva el nivel, explica de qué se trata, debe vender, parecer una ganga»):
                qué es, qué trae, en cuánto llega y el precio en grande. Los textos salen del catálogo. */}
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div>
                <p className="text-[13px] uppercase tracking-[0.18em]" style={{ fontFamily: MONO, color: C.brillo }}>{l.biblioteca}</p>
                <h2 data-revela className="mt-3 max-w-[900px] text-[44px] uppercase leading-[0.9] sm:text-[80px]" style={{ fontFamily: ANTON }}>{l.estudioTitulo}</h2>
              </div>
              <p className="max-w-md text-[17px] leading-relaxed" style={{ color: 'rgba(232,243,255,.8)' }}>{l.estudioTexto}</p>
            </div>
            <div className="mt-10 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {deContenido.map((x, i) => {
                const normal = x.precio_unitario ?? 0, promo = x.precio_promo != null && x.precio_promo >= 0 && x.precio_promo < normal, reg = promo ? Math.min(x.precio_promo!, x.precio_registrado ?? normal) : x.precio_registrado ?? normal
                const plazo = PRODUCTOS[x.codigo]?.[idioma === 'es' ? 'plazo_es' : 'plazo_en']
                const top = i === deContenido.filter((y) => y.categoria === 'ebooks').length - 1 && x.categoria === 'ebooks'
                return (
                  <a key={x.id} href={landing(x)} className="group relative flex flex-col overflow-hidden rounded-[24px] border p-6 transition-transform duration-500 hover:-translate-y-1"
                    style={{ borderColor: top ? 'rgba(212,255,58,.6)' : C.filete, background: top ? 'linear-gradient(170deg, rgba(212,255,58,.12), rgba(11,15,20,.95) 45%)' : 'rgba(11,15,20,.9)' }}>
                    <Esquinas />
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-[12px] uppercase tracking-[0.16em]" style={{ fontFamily: MONO, color: C.lima }}>{nombreCategoria(x.categoria, idioma)}</p>
                      {top && <span className="rounded-full px-3 py-1 text-[11px] uppercase tracking-[0.12em]" style={{ background: C.lima, color: C.tinta, fontWeight: 700 }}>{l.masCompleto}</span>}
                    </div>
                    <h3 className="mt-3 text-[30px] uppercase leading-[0.95] transition-colors group-hover:text-[#d4ff3a]" style={{ fontFamily: ANTON }}>{nombre(x)}</h3>
                    <p className="mt-3 text-[15px] leading-relaxed" style={{ color: 'rgba(232,243,255,.82)' }}>{desc(x)}</p>
                    {carac(x).length > 0 && (
                      <ul className="mt-4 space-y-1.5">
                        {carac(x).map((c) => <li key={c} className="flex gap-2.5 text-[14px]"><span aria-hidden style={{ color: C.lima }}>✓</span><span>{c}</span></li>)}
                      </ul>
                    )}
                    <div className="mt-auto pt-6">
                      {plazo && <p className="text-[12px] uppercase tracking-[0.14em]" style={{ fontFamily: MONO, color: C.brillo }}>{l.teLlega} {plazo}</p>}
                      <p className="mt-2 flex items-baseline gap-2 leading-none">
                        {reg < normal && <span className="text-[20px] line-through" style={{ fontFamily: ANTON, color: C.suave }}>{formatoUSD(normal, idioma)}</span>}
                        <span className="text-[56px]" style={{ fontFamily: ANTON, color: C.lima, textShadow: '0 0 40px rgba(212,255,58,.3)' }}>{formatoUSD(Math.min(normal, reg), idioma)}</span>
                      </p>
                      {reg < normal && <p className="text-[12px]" style={{ color: C.suave }}>{promo ? l.promo : l.registrado}</p>}
                      <span className="mt-4 flex min-h-[50px] items-center justify-center gap-2 rounded-full text-[15px] transition-transform duration-500 group-hover:scale-[1.02]" style={{ background: C.lima, color: C.tinta, fontWeight: 600 }}>{l.loQuiero} <ArrowUpRight size={16} /></span>
                    </div>
                  </a>
                )
              })}
            </div>
          </div>
        </section>
      )}
    </>),
    redes: (<>
      {/* ── En mis redes (el «What's up on socials» de Lando): abanico de fotos y las redes. ── */}
      {d.redes.length > 0 && fotos.length >= 3 && (
        <section data-claro id="redes" className="relative overflow-hidden py-24" style={{ background: C.caqui, color: C.tinta }}>
          <svg aria-hidden viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full opacity-60">
            {topo.slice(0, 12).map((pth, i) => <path key={i} d={pth} fill="none" stroke={C.caquiLinea} strokeWidth={0.8} />)}
          </svg>
          <div className="relative text-center">
            <div className="flex justify-center"><Rotulo n={num('redes')} oscuro={false}>{l.redes}</Rotulo></div>
            <h2 data-revela className="mx-auto mt-3 max-w-[700px] text-[44px] uppercase leading-[0.9] sm:text-[72px]" style={{ fontFamily: ANTON }}>{l.enRedes}</h2>
            <div className="relative mx-auto mt-14 h-[340px] max-w-[900px] sm:h-[420px]">
              {fotos.slice(0, 7).map((u, i, arr) => {
                const c = (i - (arr.length - 1) / 2)
                return (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={u} data-abanico src={u} alt="" loading="lazy" className="absolute bottom-0 left-1/2 h-[280px] w-[190px] rounded-[18px] object-cover shadow-2xl transition-transform duration-500 hover:z-10 hover:-translate-y-4 sm:h-[360px] sm:w-[240px]"
                    style={{ transform: `translateX(calc(-50% + ${c * 92}px)) rotate(${c * 7}deg)`, transformOrigin: '50% 120%', zIndex: 10 - Math.abs(Math.round(c)) }} />
                )
              })}
            </div>
            <p className="mt-10 text-[13px] uppercase tracking-[0.16em]" style={{ fontFamily: MONO }}>{l.sigueme}</p>
            <div className="mt-3 flex flex-wrap justify-center gap-3">
              {d.redes.map((x) => <a key={x.url} href={x.url} target="_blank" rel="noopener" className="rounded-full border-2 px-5 py-2 text-[14px] uppercase tracking-[0.1em] transition-colors hover:bg-[#15170f] hover:text-[#d4ff3a]" style={{ borderColor: C.tinta, fontWeight: 600 }}>{x.nombre}</a>)}
            </div>
          </div>
        </section>
      )}
    </>),
    contacto: (<>
      <div className="relative" style={{ background: C.grafito }}>
        {/* ── Cierre: el panel lima redondeado (Lando), con la consultoría como acción grande. ── */}
        <section id="consultoria" className="px-3 pb-3 pt-14 sm:px-5 sm:pb-5">
          {/* Cierre inmobiliario: invertir, aportar terreno, comprar o vender. */}
          <div id="proyecto" data-claro className="relative mb-3 overflow-hidden rounded-[28px] px-6 py-16 sm:mb-5 sm:rounded-[44px] sm:px-14 sm:py-24" style={{ background: C.caqui, color: C.tinta }}>
            <svg aria-hidden viewBox="0 0 1440 1100" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full opacity-60">
              {topo.map((p, i) => <path key={i} d={p} fill="none" stroke={C.caquiLinea} strokeWidth={i % 4 === 0 ? 1.2 : 0.7} />)}
            </svg>
            <div className="relative">
              <Rotulo n={num('hablemos')} oscuro={false}>{l.hablemos}</Rotulo>
              <h2 className="mt-3 max-w-[1100px] uppercase leading-[0.86]" style={{ fontFamily: ANTON, fontSize: 'clamp(52px, 9vw, 150px)' }}>{t.proyecto_titulo}</h2>
              <p className="mt-6 max-w-[680px] text-lg leading-snug">{t.proyecto_texto}</p>
              {foto(2) && <Polaroid url={foto(2)!} pie={pies.get(foto(2)!)} giro={5} className="absolute right-0 top-0 hidden w-[240px] xl:block" />}
              <div className="mt-10 grid gap-2 sm:grid-cols-3">
                {l.opciones.slice(0, 3).map(([titulo, msg], i) => {
                  const props = d.whatsapp ? k.wa(`proyecto-${i + 1}`, `${saludo} ${msg}`) : { onClick: () => k.abrirRegistro(`proyecto-${i + 1}`) }
                  return (
                    <a key={titulo} {...props} className="group flex min-h-[72px] cursor-pointer items-center justify-between gap-3 rounded-2xl px-5 text-[16px] transition-colors hover:bg-[#d4ff3a]" style={{ background: C.tinta, color: C.lima, fontWeight: 600 }}>
                      <span className="transition-colors group-hover:text-[#15170f]">{titulo}</span> <ArrowUpRight size={18} className="shrink-0 transition-transform group-hover:rotate-45 group-hover:text-[#15170f]" />
                    </a>
                  )
                })}
              </div>
            </div>
          </div>
          <div className="relative overflow-hidden rounded-[28px] px-6 py-16 sm:rounded-[44px] sm:px-14 sm:py-24" style={{ background: C.lima, color: C.tinta }}>
            <svg aria-hidden viewBox="0 0 1440 1100" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full opacity-30">
              {topo.slice(0, 16).map((p, i) => <path key={i} d={p} fill="none" stroke={C.tinta} strokeWidth={0.6} />)}
            </svg>
            <div className="relative">
              <h2 className="max-w-[1100px] uppercase leading-[0.86]" style={{ fontFamily: ANTON, fontSize: 'clamp(52px, 9vw, 150px)' }}>{ver('consultoria') ? t.consultoria_titulo : t.cierre_titulo}</h2>
              {ver('consultoria') && <p className="mt-6 max-w-[640px] text-lg leading-snug">{t.consultoria_texto}</p>}
              <p className="mt-12 text-[13px] uppercase tracking-[0.16em]" style={{ fontFamily: MONO, fontWeight: 500 }}>{l.trae}</p>
              <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:max-w-[760px]">
                {l.opciones.slice(3).map(([titulo, msg], i) => {
                  const props = !msg ? { href: '#academy' } : d.whatsapp ? k.wa(`trae-${i + 4}`, `${saludo} ${msg}`) : { onClick: () => k.abrirRegistro(`trae-${i + 4}`) }
                  return (
                    <a key={titulo} {...props} className="group flex min-h-[64px] cursor-pointer items-center justify-between gap-3 rounded-2xl border-2 px-4 text-[15px] transition-colors hover:bg-[#15170f] hover:text-[#d4ff3a]" style={{ borderColor: C.tinta, fontWeight: 600 }}>
                      {titulo} <ArrowUpRight size={16} className="shrink-0 transition-transform group-hover:rotate-45" />
                    </a>
                  )
                })}
              </div>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                {/* El diagnóstico gratis con IA (CREATOR) se pide desde su landing; sin él en el catálogo, a WhatsApp. */}
                {ver('consultoria') && (diagnostico ? (
                  <a href={landing(diagnostico)} className="group inline-flex min-h-[56px] items-center justify-center gap-3 rounded-full px-7 text-base" style={{ background: C.tinta, color: C.lima, fontWeight: 600 }}>
                    {t.consultoria_boton}{(diagnostico.precio_unitario ?? 0) > 0 ? ` · ${formatoUSD(diagnostico.precio_unitario ?? 0, idioma)}` : ''} <ArrowUpRight size={18} />
                  </a>
                ) : d.whatsapp && (
                  <a {...k.wa('consultoria')} className="group inline-flex min-h-[56px] items-center justify-center gap-3 rounded-full px-7 text-base" style={{ background: C.tinta, color: C.lima, fontWeight: 600 }}>
                    <MessageCircle size={18} /> {t.consultoria_boton}
                  </a>
                ))}
                <button onClick={() => k.abrirRegistro('cierre')} className="inline-flex min-h-[56px] items-center justify-center gap-2 rounded-full border-2 px-7 text-base" style={{ borderColor: C.tinta, fontWeight: 600 }}>{t.cierre_boton} <ArrowRight size={17} /></button>
                {visita && <a href={landing(visita)} className="text-sm underline underline-offset-4 sm:ml-2">{l.visita} · {formatoUSD(visita.precio_unitario ?? 0, idioma)}</a>}
              </div>
              <p className="mt-16 -rotate-3 text-right leading-none" style={{ fontFamily: MANO, fontSize: 'clamp(48px, 7vw, 104px)' }}>{t.nombre}</p>
            </div>
          </div>
        </section>
      </div>
    </>),
    yo: (<>
      {/* ── Final: el objeto termina siendo Byron, hecho de luz (al estilo del retrato de Lando Norris). ── */}
      <section id="yo" data-escena className={`relative ${nueva ? 'h-[260vh]' : 'h-[170vh]'}`}>
        <div className="sticky top-0 h-[100svh] overflow-hidden">
          <div aria-hidden data-c="yo-nombre" className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center leading-[0.8]" style={{ fontFamily: ANTON, fontSize: 'clamp(90px, 21vw, 360px)', color: 'transparent', WebkitTextStroke: '1px rgba(212,255,58,.22)' }}>
            {t.nombre.split(' ').slice(0, 2).map((w) => <span key={w} className="block uppercase">{w}</span>)}
          </div>
          {nueva && retratoFinal && (() => {
            const N = 14
            return (
              // Tú, de cuerpo entero, saliendo de la noche detrás de tu nombre (como el retrato del cierre de Lando): sin marco, los bordes
              // se disuelven en el fondo y una luz de lava te recorta desde atrás. Los pisos suben igual que el edificio.
              <div aria-hidden className="pointer-events-none absolute bottom-0 left-1/2 aspect-[9/16] h-[86svh] -translate-x-1/2 sm:h-[92svh]">
                <span className="absolute inset-x-[8%] bottom-[8%] top-[18%] rounded-full blur-3xl" style={{ background: 'radial-gradient(closest-side, rgba(255,90,0,.55), rgba(255,60,0,.15) 60%, transparent)' }} />
                {/* La regla de niveles a un lado: el plano de la obra, sin cerrar ningún marco. */}
                <div data-c="yo-plano" className="absolute -left-8 bottom-[12%] top-[8%] w-4" style={{ opacity: reducido ? 1 : 0 }}>
                  <span className="absolute bottom-0 left-2 top-0 w-px" style={{ background: 'rgba(212,255,58,.4)' }} />
                  {Array.from({ length: N + 1 }, (_, i) => <span key={i} className="absolute left-0 h-px w-4" style={{ top: `${(i * 100) / N}%`, background: 'rgba(212,255,58,.55)' }} />)}
                </div>
                <div className="absolute inset-0" style={{ maskImage: 'radial-gradient(ellipse 62% 58% at 50% 42%, #000 62%, transparent 100%), linear-gradient(180deg, #000 70%, transparent 96%)', WebkitMaskImage: 'radial-gradient(ellipse 62% 58% at 50% 42%, #000 62%, transparent 100%)', maskComposite: 'intersect' }}>
                  {Array.from({ length: N }, (_, i) => (
                    <div key={i} data-piso className="absolute inset-x-0" style={{ top: `${(i * 100) / N}%`, height: `${100 / N + 0.4}%`, backgroundImage: `url(${retratoFinal})`, backgroundSize: `100% ${N * 100}%`, backgroundPosition: `0 ${(i / (N - 1)) * 100}%`, opacity: reducido ? 1 : 0 }}>
                      <span data-piso-luz className="pp-lava absolute inset-x-0 top-0 h-[2px]" style={{ opacity: 0 }} />
                    </div>
                  ))}
                </div>
                <span data-c="yo-scan" className="absolute inset-x-[-8%] h-[3px]" style={{ top: '100%', opacity: 0, background: 'linear-gradient(90deg, transparent, #d4ff3a, #ff6a00, transparent)', boxShadow: '0 0 24px #ff6a00, 0 0 50px rgba(212,255,58,.6)' }} />
              </div>
            )
          })()}
          <div data-c="yo-texto" className="absolute inset-x-0 bottom-0 px-5 pb-10 sm:px-10" style={{ opacity: reducido ? 1 : 0 }}>
            <div className="mx-auto flex max-w-[1400px] flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-[13px] uppercase tracking-[0.18em]" style={{ fontFamily: MONO, color: C.brillo }}>{iA(t.cargo)}</p>
                {palabras.length > 0 && <p aria-live="polite" className="mt-2 -rotate-3 leading-[1.2]" style={{ fontFamily: MANO, color: C.lima, fontSize: 'clamp(46px, 7vw, 104px)' }}>{palabras[palabra % palabras.length]}</p>}
              </div>
              <div className="flex flex-wrap gap-3">
                {d.whatsapp ? <BotonLima {...k.wa('yo')}>{l.hablemos} <ArrowUpRight size={16} /></BotonLima> : <BotonLima onClick={() => k.abrirRegistro('yo')}>{l.hablemos}</BotonLima>}
              </div>
            </div>
          </div>
        </div>
      </section>
    </>),
  }
  return (
    <div ref={raiz} className="relative antialiased" style={{ background: C.noche, color: C.hielo, fontFamily: 'var(--font-inter), Inter, system-ui, sans-serif' }}>
      {/* La escena vive fija detrás de todo; las secciones opacas la tapan. */}
      <canvas ref={lienzo} aria-hidden className="fixed inset-0 h-[100lvh] w-full" style={{ display: sinWebgl ? 'none' : 'block' }} />
      {nueva && <canvas ref={capaTec} aria-hidden className="pointer-events-none fixed inset-0 h-[100lvh] w-full" style={{ display: sinWebgl ? 'none' : 'block' }} />}
      {sinWebgl && <div aria-hidden className="fixed inset-0" style={{ background: `radial-gradient(60% 50% at 50% 60%, rgba(159,216,255,.25), transparent 70%), ${C.noche}` }} />}

      {/* Barra de arriba: blanca sobre lo oscuro y tinta sobre las secciones claras. */}
      <header className="fixed inset-x-0 top-0 z-40 flex items-center justify-between px-5 py-4 transition-colors duration-300 sm:px-10" style={{ color: claro ? C.tinta : C.hielo }}>
        <a href="#viaje" className="text-[13px] uppercase tracking-[0.2em]" style={{ fontFamily: MONO, fontWeight: claro ? 600 : 400 }}>{t.nombre}</a>
        <div className="flex items-center gap-2 sm:gap-4">
          <div className="flex text-[12px]" style={{ fontFamily: MONO }}>
            {(['es', 'en'] as const).map((i) => <button key={i} onClick={() => k.cambiarIdioma(i)} className="px-1.5 py-1 uppercase" style={{ opacity: idioma === i ? 1 : 0.5 }} aria-pressed={idioma === i}>{i}</button>)}
          </div>
          {k.pase && <button onClick={k.abrirCompras} className="hidden text-[13px] sm:inline">{l.compras}</button>}
          <button onClick={() => k.abrirRegistro('menu')} className="min-h-[38px] rounded-full px-4 text-[13px]" style={{ background: C.lima, color: C.tinta, fontWeight: 600, boxShadow: '0 0 0 1px rgba(21,23,15,.35)' }}>{l.registrarme}</button>
          <button onClick={() => setMenu(true)} aria-label={l.menu} aria-expanded={menu} className="grid h-[38px] w-[38px] place-items-center rounded-full border transition-colors duration-300" style={claro ? { borderColor: C.tinta, background: C.tinta, color: C.lima } : { borderColor: 'rgba(232,243,255,.45)', background: 'rgba(7,9,13,.55)', color: C.hielo }}>
            <span aria-hidden className="flex flex-col gap-[5px]"><span className="block h-px w-4 bg-current" /><span className="block h-px w-4 bg-current" /></span>
          </button>
        </div>
      </header>

      {/* Índice del viaje (doc 35 §24): dónde estás y qué sigue, siempre a la mano. Escritorio: a la derecha, con todos los capítulos;
          celular: una línea bajo la barra que aparece al cambiar de capítulo y se recoge sola. */}
      {aqui > 0 && (() => {
        const actual = capitulos[aqui - 1], sig = capitulos[aqui]
        const tinta = aquiClaro ? C.tinta : C.hielo, acento = aquiClaro ? C.tinta : C.lima
        return (
          <>
            <nav data-indice aria-label={l.explorar} className="group/indice fixed bottom-5 right-5 z-30 hidden lg:block" style={{ fontFamily: MONO, color: tinta }}>
              {/* Al pasar el mouse se abre la lista completa hacia arriba; quieta, es una sola línea: dónde estás y qué sigue. */}
              <ol className="pointer-events-none absolute bottom-full right-0 mb-2 w-max translate-y-2 rounded-2xl px-4 py-3 opacity-0 transition-all duration-300 group-hover/indice:pointer-events-auto group-hover/indice:translate-y-0 group-hover/indice:opacity-100"
                style={{ background: aquiClaro ? 'rgba(244,240,232,.92)' : 'rgba(7,9,13,.82)', backdropFilter: 'blur(10px)', border: `1px solid ${aquiClaro ? C.caquiLinea : C.filete}` }}>
                {capitulos.map((c) => (
                  <li key={c.id}><a href={c.href} aria-current={c.n === aqui ? 'step' : undefined} className="flex items-center gap-3 py-1 text-[11px] uppercase tracking-[0.14em] hover:opacity-100" style={{ opacity: c.n === aqui ? 1 : 0.6 }}>
                    <span className="tabular-nums" style={{ color: c.n === aqui ? acento : undefined, fontWeight: c.n === aqui ? 700 : 400 }}>{nueva ? (c.n === aqui ? '●' : '·') : String(c.n).padStart(2, '0')}</span>{iA(c.nombre)}
                  </a></li>
                ))}
              </ol>
              <div className="flex items-center gap-3 rounded-full px-4 py-2 text-[11px] uppercase tracking-[0.14em]"
                style={{ background: aquiClaro ? 'rgba(244,240,232,.85)' : 'rgba(7,9,13,.7)', backdropFilter: 'blur(10px)', border: `1px solid ${aquiClaro ? C.caquiLinea : C.filete}` }}>
                {!nueva && <span className="tabular-nums"><b style={{ color: acento }}>{String(aqui).padStart(2, '0')}</b> / {String(capitulos.length).padStart(2, '0')}</span>}
                <span>{iA(actual.nombre)}</span>
                <span aria-hidden className="relative h-px w-16" style={{ background: aquiClaro ? C.caquiLinea : C.filete }}><span className="absolute inset-y-0 left-0" style={{ width: `${(aqui / capitulos.length) * 100}%`, background: acento }} /></span>
                {sig && <a href={sig.href} className="opacity-70 transition-opacity hover:opacity-100">↓ {iA(sig.nombre)}</a>}
              </div>
            </nav>
            <p data-indice aria-live="polite" key={aqui} className="pointer-events-none fixed left-5 top-[64px] z-30 text-[11px] uppercase tracking-[0.16em] lg:hidden"
              style={{ fontFamily: MONO, color: tinta, opacity: 0, animation: 'indice-sale 3.2s ease forwards' }}>
              {nueva ? <span style={{ color: acento, fontWeight: 700 }}>{iA(actual.nombre)}</span> : <><span style={{ color: acento, fontWeight: 700 }}>{String(actual.n).padStart(2, '0')}</span> / {String(capitulos.length).padStart(2, '0')} · {iA(actual.nombre)}</>}
            </p>
          </>
        )
      })()}

      {/* Menú a pantalla completa (como el de Lando): los capítulos en grande, las redes y la acción. */}
      {menu && (
        <div role="dialog" aria-modal="true" aria-label={l.menu} className="fixed inset-0 z-[55] flex flex-col overflow-y-auto px-5 pb-8 pt-5 sm:px-10" style={{ background: C.noche }}>
          <div aria-hidden className="pointer-events-none absolute inset-0 opacity-50" style={{ backgroundImage: 'linear-gradient(rgba(159,216,255,.05) 1px, transparent 1px), linear-gradient(90deg, rgba(159,216,255,.05) 1px, transparent 1px)', backgroundSize: '56px 56px' }} />
          <div className="relative flex items-center justify-between">
            <span className="text-[13px] uppercase tracking-[0.2em]" style={{ fontFamily: MONO }}>{t.nombre}</span>
            <button onClick={() => setMenu(false)} className="min-h-[38px] rounded-full border px-4 text-[13px] uppercase tracking-[0.14em]" style={{ borderColor: 'rgba(232,243,255,.45)', fontFamily: MONO }}>{l.cerrar} ✕</button>
          </div>
          <div className="relative mt-10 grid flex-1 gap-10 lg:grid-cols-[1.4fr_1fr]">
            <nav aria-label={l.explorar}>
              <ol>
                {capitulos.map((c) => (
                  <li key={c.id} className="border-b" style={{ borderColor: C.filete }}>
                    <a href={c.href} onClick={() => setMenu(false)} className="group flex items-baseline gap-5 py-2.5">
                      {!nueva && <span className="text-[13px]" style={{ fontFamily: MONO, color: C.lima }}>{String(c.n).padStart(2, '0')}</span>}
                      <span className="uppercase leading-[0.95] transition-colors group-hover:text-[#d4ff3a]" style={{ fontFamily: ANTON, fontSize: 'clamp(28px, 4vw, 60px)' }}>{iA(c.nombre)}</span>
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
            <div className="flex flex-col justify-between gap-8">
              {palabras.length > 0 && <p className="-rotate-3 leading-[1.2]" style={{ fontFamily: MANO, color: C.lima, fontSize: 'clamp(44px, 6vw, 90px)' }}>{palabras[palabra % palabras.length]}</p>}
              <div>
                {d.redes.length > 0 && <p className="text-[13px] uppercase tracking-[0.16em]" style={{ fontFamily: MONO, color: C.brillo }}>{l.redes}</p>}
                <div className="mt-3 flex flex-wrap gap-2">
                  {d.redes.map((x) => <a key={x.url} href={x.url} target="_blank" rel="noopener" className="rounded-full border px-4 py-2 text-[13px] uppercase tracking-[0.12em] hover:text-[#d4ff3a]" style={{ borderColor: C.filete, fontFamily: MONO }}>{x.nombre} ↗</a>)}
                </div>
                <div className="mt-6 flex flex-wrap gap-3">
                  {d.whatsapp ? <BotonLima {...k.wa('menu')}>{l.agendar} <ArrowUpRight size={16} /></BotonLima> : <BotonLima onClick={() => { setMenu(false); k.abrirRegistro('menu') }}>{l.agendar}</BotonLima>}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {(nueva ? ORDEN_NUEVO : ORDEN_ACTUAL).map((id) => <Fragment key={id}>{bloques[id]}</Fragment>)}


        {/* ── Pie de página (como el de Lando): panel oscuro redondeado sobre lima, firma a mano sobre la frase, la foto al centro,
             el recorrido a un lado y las redes al otro, y los logos de clientes abajo. ── */}
        <footer className="relative px-3 pb-3 pt-24 sm:px-5 sm:pb-5" style={{ background: `linear-gradient(180deg, ${C.noche} 0%, ${C.noche} 35%, ${C.lima} 100%)` }}>
          <div className="relative overflow-hidden rounded-[32px] px-5 pb-6 pt-16 sm:rounded-[56px] sm:px-10" style={{ background: C.grafito }}>
            <svg aria-hidden viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full opacity-20">
              {topo.slice(0, 12).map((pth, i) => <path key={i} d={pth} fill="none" stroke="rgba(212,255,58,.5)" strokeWidth={0.7} />)}
            </svg>
            <div data-c="firma" className="relative mx-auto max-w-[1100px] text-center">
              <p aria-hidden className="mb-2 -rotate-3 leading-none" style={{ fontFamily: MANO, color: C.lima, fontSize: 'clamp(44px, 6vw, 92px)' }}>{t.nombre}</p>
              <p className="uppercase leading-[0.92]" style={{ fontFamily: ANTON, fontSize: 'clamp(44px, 7vw, 112px)' }}><Marcado texto={t.pie_frase || t.nombre} /></p>
            </div>
            <div className="relative mx-auto mt-10 grid max-w-[1300px] items-end gap-10 md:grid-cols-[1fr_auto_1fr]">
              <nav aria-label={l.explorar} className="text-center md:text-left">
                <p className="text-[12px] uppercase tracking-[0.18em]" style={{ fontFamily: MONO, color: C.brillo }}>{l.explorar}</p>
                <ul className="mt-3 space-y-1">
                  {capitulos.slice(3, -1).map((c) => (
                    <li key={c.id}><a href={c.href} className="text-[18px] uppercase transition-colors hover:text-[#d4ff3a]" style={{ fontFamily: ANTON }}>{!nueva && <span className="mr-2 text-[12px]" style={{ fontFamily: MONO, color: C.lima }}>{String(c.n).padStart(2, '0')}</span>}{iA(c.nombre)}</a></li>
                  ))}
                </ul>
              </nav>
              <div className="flex flex-col items-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {!nueva && foto(0) && <img src={foto(0)!} alt={t.nombre} loading="lazy" className="h-[260px] w-[220px] object-cover sm:h-[320px] sm:w-[260px]" style={{ objectPosition: d.fotos.posicion || 'center 30%', maskImage: 'linear-gradient(180deg, #000 70%, transparent)', WebkitMaskImage: 'linear-gradient(180deg, #000 70%, transparent)' }} />}
                {d.whatsapp
                  ? <a {...k.wa('pie')} className="-mt-6 inline-flex min-h-[48px] items-center gap-2 rounded-full px-6 text-[15px]" style={{ background: C.lima, color: C.tinta, fontWeight: 600 }}>{l.agendar} <ArrowUpRight size={16} /></a>
                  : <button onClick={() => k.abrirRegistro('pie')} className="-mt-6 inline-flex min-h-[48px] items-center gap-2 rounded-full px-6 text-[15px]" style={{ background: C.lima, color: C.tinta, fontWeight: 600 }}>{l.agendar} <ArrowUpRight size={16} /></button>}
              </div>
              <div className="text-center md:text-right">
                {d.redes.length > 0 && <>
                  <p className="text-[12px] uppercase tracking-[0.18em]" style={{ fontFamily: MONO, color: C.brillo }}>{l.redes}</p>
                  <ul className="mt-3 space-y-1">
                    {d.redes.map((x) => <li key={x.url}><a href={x.url} target="_blank" rel="noopener" className="text-[18px] uppercase transition-colors hover:text-[#d4ff3a]" style={{ fontFamily: ANTON }}>{x.nombre}</a></li>)}
                  </ul>
                </>}
                <p className="mt-5 text-[12px] uppercase tracking-[0.18em]" style={{ fontFamily: MONO, color: C.brillo }}>{l.contacto}</p>
                <ul className="mt-2 space-y-1 text-[15px]">
                  {d.whatsapp && <li><a {...k.wa('pie-contacto')} className="hover:text-[#d4ff3a]">WhatsApp</a></li>}
                  <li><button onClick={() => k.abrirRegistro('pie-registro')} className="hover:text-[#d4ff3a]">{l.registrarme}</button></li>
                  {k.pase && <li><button onClick={k.abrirCompras} className="hover:text-[#d4ff3a]">{l.compras}</button></li>}
                </ul>
              </div>
            </div>
            {d.logos.length > 0 && (
              <div className="relative mt-12 flex flex-wrap items-center justify-center gap-x-10 gap-y-4 border-t pt-6" style={{ borderColor: C.filete }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {d.logos.slice(0, 10).map((x) => <img key={x.imagen} src={x.imagen} alt={x.nombre} loading="lazy" className="h-6 w-auto object-contain opacity-70 brightness-0 invert" />)}
              </div>
            )}
            <div className="relative mt-8 flex flex-col gap-3 border-t pt-5 text-[12px] uppercase tracking-[0.14em] sm:flex-row sm:items-center sm:justify-between" style={{ borderColor: C.filete, fontFamily: MONO, color: C.lima }}>
              <span>© {new Date().getFullYear()} {t.nombre} · {t.pie} · {l.derechos} · <a href="/privacidad" className="underline">{l.privacidad}</a></span>
              <a href="#top" onClick={(e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: reducido ? 'auto' : 'smooth' }) }} className="inline-flex items-center gap-2 hover:text-white">{l.arriba} ↑</a>
            </div>
          </div>
        </footer>

      <style>{`
        @keyframes escribir { from { clip-path: inset(-20% 100% -40% -10%); opacity: .2 } to { clip-path: inset(-20% -10% -40% -10%); opacity: 1 } }
        @keyframes aparecer { from { opacity: 0; transform: translateY(18px) } to { opacity: 1; transform: none } }
        @keyframes desfile { to { transform: translateX(-50%) } }
        @keyframes indice-sale { 0% { opacity: 0; transform: translateY(-4px) } 12%, 75% { opacity: .9; transform: none } 100% { opacity: 0 } }
        [data-iso="ciudad"], [data-iso="vida"], [data-iso="suelo"] { opacity: 0 }
        @media (prefers-reduced-motion: reduce) {
          [data-iso="ciudad"], [data-iso="vida"], [data-iso="suelo"], [data-c="obra-cta"] { opacity: 1 !important }
          [data-c^="l"], [data-c="final"], [data-c="velo"] { position: relative !important; opacity: 1 !important; transform: none !important; inset: auto !important; margin-top: 40px }
          #viaje { height: auto !important } #viaje > div { position: relative !important; height: auto !important; min-height: 100svh }
          #sistema { height: auto !important } #sistema > div { position: relative !important; height: auto !important; padding: 80px 0 }
          #hago, #obra { height: auto !important } #hago > div { position: relative !important; height: auto !important; margin: 0 !important }
          #obra > div { position: relative !important; height: 100svh !important }
          #hago [data-pista] { flex-direction: column; width: 100% !important } #hago article { width: 100%; min-height: 100svh }
          #obra > svg { display: none } #obra [data-iso-texto] { position: relative !important; opacity: 1 !important; top: 0 !important }
          [data-iso] { opacity: 1 !important; stroke-dashoffset: 0 !important } [data-iso="ventana"] { fill-opacity: .9 }
          #giro { height: auto !important } #giro > div { position: relative !important; height: auto !important; overflow: visible }
          #giro [data-c^="giro"] { position: relative !important; inset: auto !important; padding: 80px 0 }
          #giro [data-pista-t] { flex-direction: column; width: 100% !important; gap: 48px } #giro [data-hito] { width: 100%; height: auto } #giro [data-hito] > * { position: relative !important; inset: auto !important }
          #academy, #yo { height: auto !important } #academy > div, #yo > div { position: relative !important; height: auto !important; overflow: visible }
          #academy [data-c^="ac-"] { position: relative !important; inset: auto !important; padding: 60px 0 } #academy [data-pista-a] { flex-wrap: wrap; width: 100% !important }
          #yo [data-c="yo-nombre"] { position: relative !important } #yo [data-c="yo-texto"] { position: relative !important }
          * { animation: none !important }
        }
      `}</style>
    </div>
  )
}
