// Textos y ajustes de partida de la página personal. Todo se cambia desde el panel (Marketing → Mi página);
// lo que quede vacío allí usa lo de aquí. Ninguna cifra va en estos textos: las cifras se cargan con su respaldo (regla C).
import type { Ajustes, Contenido, Idioma, Textos } from './tipos'

export const TEXTOS_BASE: Record<Idioma, Textos> = {
  es: {
    nombre: 'Byron Cujano',
    cargo: 'Fundador y CEO · 321 Soluciones Inmobiliarias SAS · AiUDA',
    titular: 'Pon a trabajar la inteligencia artificial en tu negocio inmobiliario',
    subtitulo: 'Construyo, vendo y enseño con sistemas de IA propios que nadie más tiene en el mercado inmobiliario. Entra, míralos funcionar por dentro y descubre cuál necesita tu negocio.',
    boton: 'Entra al Sistema Operativo 321',
    boton_secundario: 'Agenda tu diagnóstico gratis',
    pilares: [
      { titulo: '321 Soluciones Inmobiliarias SAS', texto: 'Construcción, corretaje y desarrollo de proyectos. Donde los sistemas se prueban todos los días con clientes reales.' },
      { titulo: 'Sistemas IA · AiUDA', texto: 'CRM, agentes de WhatsApp, llamadas con IA, marketing y automatizaciones a la medida de tu empresa.' },
      { titulo: 'AiUDA Academy', texto: 'Cursos prácticos para que tu equipo use la IA en el trabajo de todos los días.' },
    ],
    sistema_titulo: 'El Sistema Operativo 321',
    sistema_texto: 'Elige por módulos lo que tu negocio necesita. La instalación se paga una sola vez; la mensualidad cubre el servicio.',
    sueltos_titulo: 'Herramientas para usar hoy',
    sueltos_texto: 'Informes y piezas que se compran sueltas, sin suscripción.',
    regalos_titulo: 'Regalos',
    regalos_texto: 'Material que te sirve desde hoy, sin costo.',
    academy_titulo: 'AiUDA Academy',
    academy_texto: 'Aprende a trabajar con IA en tu negocio.',
    prueba_titulo: 'Lo que dicen quienes ya trabajan con nosotros',
    consultoria_titulo: 'Diseñemos el sistema de tu empresa',
    consultoria_texto: 'La primera sesión es un diagnóstico online gratis: vemos si podemos ayudarte y cómo. Si prefieres que vayamos a tu empresa, la visita presencial es una consulta pagada.',
    consultoria_boton: 'Agendar diagnóstico gratis',
    preguntas: [
      { p: '¿Qué pasa en el diagnóstico gratis?', r: 'Una videollamada para entender tu negocio y decirte con franqueza si un sistema de IA te conviene y cuál.' },
      { p: '¿Puedo comprar solo un módulo?', r: 'Sí. Cada módulo tiene su precio y se suma a lo que ya tengas.' },
      { p: '¿Qué hacen con mis datos?', r: 'Los usamos solo para contactarte y preparar tu diagnóstico. No los vendemos ni los compartimos.' },
    ],
    lote_titulo: 'Consulta tu lote',
    lote_texto: 'La normativa de cualquier predio de Quito en segundos: zonificación, pisos, altura y retiros. El informe completo trae el propietario, el avalúo, el valor del suelo y lo que puedes construir.',
    aviso: '¿Buscas los cursos de AiUDA Academy?',
    aviso_enlace: 'Ver cursos',
    logos_titulo: 'Empresas que ya trabajan con nuestros sistemas',
    cierre_titulo: 'La IA trabajando en tu negocio, todos los días',
    cierre_boton: 'Entra al Sistema Operativo 321',
    pie: 'Quito, Ecuador',
    palabras: ['Construyo', 'Vendo', 'Enseño', 'Automatizo'],
    historia: 'Empecé levantando obras y vendiendo proyectos. Ninguna herramienta del mercado estaba a la altura, así que creé las mías: inteligencia artificial que atiende, vende, analiza lotes y enseña. Hoy mueven a 321 Soluciones Inmobiliarias SAS y las instalo en empresas que quieren jugar en otra liga.',
  },
  en: {
    nombre: 'Byron Cujano',
    cargo: 'Founder & CEO · 321 Soluciones Inmobiliarias SAS · AiUDA',
    titular: 'Put artificial intelligence to work in your real estate business',
    subtitulo: 'I build, sell and teach with proprietary AI systems no one else in real estate has. Step inside, see them work and find out which one your business needs.',
    boton: 'Enter the 321 Operating System',
    boton_secundario: 'Book your free assessment',
    pilares: [
      { titulo: '321 Soluciones Inmobiliarias SAS', texto: 'Construction, brokerage and project development. Where the systems are tested every day with real clients.' },
      { titulo: 'AI Systems · AiUDA', texto: 'CRM, WhatsApp agents, AI calls, marketing and automations tailored to your company.' },
      { titulo: 'AiUDA Academy', texto: 'Hands-on courses so your team uses AI in everyday work.' },
    ],
    sistema_titulo: 'The 321 Operating System',
    sistema_texto: 'Pick the modules your business needs. Setup is a one-time payment; the monthly fee covers the service.',
    sueltos_titulo: 'Tools you can use today',
    sueltos_texto: 'Reports and assets you can buy one at a time, no subscription.',
    regalos_titulo: 'Gifts',
    regalos_texto: 'Material you can use today, free.',
    academy_titulo: 'AiUDA Academy',
    academy_texto: 'Learn to work with AI in your business.',
    prueba_titulo: 'What people who work with us say',
    consultoria_titulo: "Let's design your company's system",
    consultoria_texto: 'The first session is a free online assessment: we see whether and how we can help. If you prefer an on-site visit, it is a paid consultation.',
    consultoria_boton: 'Book free assessment',
    preguntas: [
      { p: 'What happens in the free assessment?', r: 'A video call to understand your business and tell you honestly whether an AI system makes sense and which one.' },
      { p: 'Can I buy a single module?', r: 'Yes. Each module has its own price and adds to what you already have.' },
      { p: 'What do you do with my data?', r: 'We use it only to contact you and prepare your assessment. We never sell or share it.' },
    ],
    lote_titulo: 'Look up your lot',
    lote_texto: 'The zoning of any lot in Quito in seconds: use, floors, height and setbacks. The full report adds the owner, the appraisal, the land value and what you can build.',
    aviso: 'Looking for the AiUDA Academy courses?',
    aviso_enlace: 'See courses',
    logos_titulo: 'Companies already working with our systems',
    cierre_titulo: 'AI working in your business, every day',
    cierre_boton: 'Enter the 321 Operating System',
    pie: 'Quito, Ecuador',
    palabras: ['I build', 'I sell', 'I teach', 'I automate'],
    historia: 'I started out building and selling projects. No tool on the market was up to the job, so I created my own: AI that answers, sells, analyzes lots and teaches. Today they run 321 Soluciones Inmobiliarias SAS, and I install them in companies that want to play in another league.',
  },
}

export const CONTENIDO_BASE: Contenido = { es: {}, en: {}, fotos: { posicion: 'center 30%' }, regalos: [], testimonios: [], cifras: [], logos: [], galeria: [] }

export const AJUSTES_BASE: Ajustes = {
  secciones: ['logos', 'lote', 'pilares', 'cifras', 'sistema', 'sueltos', 'regalos', 'academy', 'prueba', 'consultoria', 'preguntas'],
  // Cortes de Byron (2026-10-26). Se editan en el panel.
  cortes: { constructor_obras: 3, agente_ventas: 6, agente_ingresos: 24000, empresario_empleados: 3, inversionista_monto: 10000 },
  // Descuentos sobre la instalación (nunca sobre la mensualidad). Se suman con tope.
  descuentos: { autoservicio: 15, anual: 10, bienal: 20, trienal: 30, tope: 50 },
  whatsapp: '',
  mensaje_whatsapp: 'Hola Byron, vengo de tu página y quiero agendar mi diagnóstico.',
  iva_pct: 15,
  recargo_tarjeta_pct: 0,
  demos_abiertas: false,
}

/** Une lo guardado con lo de partida: lo vacío o lo que falte toma el valor base. */
export function textosDe(guardado: Partial<Textos> | undefined, idioma: Idioma): Textos {
  const base = TEXTOS_BASE[idioma]
  const g = guardado || {}
  const out = { ...base } as Textos
  for (const k of Object.keys(base) as (keyof Textos)[]) {
    const v = g[k]
    if (Array.isArray(v) ? v.length > 0 : typeof v === 'string' ? v.trim() !== '' : v != null) (out as unknown as Record<string, unknown>)[k] = v
  }
  return out
}

export function ajustesDe(guardado: Partial<Ajustes> | undefined): Ajustes {
  const g = guardado || {}
  return {
    ...AJUSTES_BASE, ...g,
    cortes: { ...AJUSTES_BASE.cortes, ...(g.cortes || {}) },
    descuentos: { ...AJUSTES_BASE.descuentos, ...(g.descuentos || {}) },
    secciones: Array.isArray(g.secciones) ? g.secciones : AJUSTES_BASE.secciones,
  }
}

export function contenidoDe(guardado: Partial<Contenido> | undefined): Contenido {
  const g = guardado || {}
  return {
    es: g.es || {}, en: g.en || {},
    fotos: { ...CONTENIDO_BASE.fotos, ...(g.fotos || {}) },
    regalos: Array.isArray(g.regalos) ? g.regalos : [],
    testimonios: Array.isArray(g.testimonios) ? g.testimonios : [],
    cifras: Array.isArray(g.cifras) ? g.cifras : [],
    logos: Array.isArray(g.logos) ? g.logos : [],
    galeria: Array.isArray(g.galeria) ? g.galeria : [],
  }
}
