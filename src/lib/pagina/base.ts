// Textos y ajustes de partida de la página personal. Todo se cambia desde el panel (Marketing → Mi página);
// lo que quede vacío allí usa lo de aquí. Ninguna cifra va en estos textos: las cifras se cargan con su respaldo (regla C).
import type { Ajustes, Contenido, Idioma, Textos } from './tipos'

export const TEXTOS_BASE: Record<Idioma, Textos> = {
  es: {
    nombre: 'Byron Cujano',
    cargo: 'Fundador y CEO · 321 Soluciones Inmobiliarias SAS · AiUDA · iAcademy',
    titular: 'Pon a trabajar la inteligencia artificial en tu negocio inmobiliario',
    subtitulo: 'Construyo, vendo y enseño con sistemas de IA propios que nadie más tiene en el mercado inmobiliario. Entra, míralos funcionar por dentro y descubre cuál necesita tu negocio.',
    boton: 'Entra al Sistema Operativo 321',
    boton_secundario: 'Agenda tu diagnóstico gratis',
    pilares: [
      { titulo: 'Arquitecto y corredor', credencial: 'Arquitectura · Corredor de Bienes Raíces, licencia ACBR-B 280', texto: 'Empecé en el plano: diseño, BIM y normativa del Municipio. Con la licencia de corredor intermedio, hago tasaciones comerciales, promesas de compraventa y fideicomisos. Antes de comprar un lote, sé qué se puede construir y cuánto vale.', boton: 'Consulta tu lote', destino: '#lote' },
      { titulo: 'Constructor y desarrollador', credencial: 'Maestro Artesano en Construcción Civil · 321 Soluciones Inmobiliarias SAS', texto: 'Llevo los proyectos de la tierra a la entrega de llaves: presupuesto con APU, cronograma con curva S, obra civil y modular. Desarrollo conjuntos residenciales en el Valle de Tumbaco y viviendas modulares en contenedores en Los Ilinizas.', boton: 'Invierte o aporta tu terreno', destino: 'whatsapp' },
      { titulo: 'Sistemas de IA · AiUDA', credencial: 'Tecnología Superior en Inteligencia Artificial', texto: 'Agentes de WhatsApp y de voz, CRM, seguimientos y marketing que trabajan solos. Mueven a 321 Soluciones Inmobiliarias SAS y los instalo en inmobiliarias, constructoras y empresas de servicios.', boton: 'Mira los sistemas por dentro', destino: '#sistema' },
      { titulo: 'iAcademy', credencial: 'Talleres presenciales en Quito', texto: 'Enseño a empresarios y equipos a trabajar con IA en el día a día: instrucciones que funcionan y automatizaciones que les devuelven tiempo.', boton: 'Ver cursos', destino: '#academy' },
    ],
    sistema_titulo: 'El Sistema Operativo 321',
    sistema_texto: 'Elige por módulos lo que tu negocio necesita. La instalación se paga una sola vez; la mensualidad cubre el servicio.',
    sueltos_titulo: 'Herramientas para usar hoy',
    sueltos_texto: 'Informes y piezas que se compran sueltas, sin suscripción.',
    regalos_titulo: 'Regalos',
    regalos_texto: 'Material que te sirve desde hoy, sin costo.',
    academy_titulo: 'iAcademy',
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
    aviso: '¿Buscas los cursos de iAcademy?',
    aviso_enlace: 'Ver cursos',
    logos_titulo: 'Empresas que ya trabajan con nuestros sistemas',
    cierre_titulo: 'La IA trabajando en tu negocio, todos los días',
    cierre_boton: 'Entra al Sistema Operativo 321',
    pie: 'Quito, Ecuador',
    palabras: ['Construyo', 'Vendo', 'Enseño', 'Automatizo'],
    historia: 'Empecé en el plano, estudiando arquitectura. Seguí en la obra, con mi padre y las cuadrillas, y en la venta, con licencia de corredor. Hoy uno las tres cosas con inteligencia artificial para crear activos inmobiliarios de alta rentabilidad.',
    giro: 'Ninguna herramienta del mercado estaba a la altura de cómo trabajo. Así que construí las mías.',
    viaje: ['Antes de comprar un lote, ya sé qué se puede construir y cuánto vale.', 'Lo diseño en BIM, lo presupuesto al centavo y lo levanto con mi propio equipo.', 'Y lo vendo con sistemas de IA que atienden y califican a cada cliente las 24 horas.'],
  },
  en: {
    nombre: 'Byron Cujano',
    cargo: 'Founder & CEO · 321 Soluciones Inmobiliarias SAS · AiUDA · iAcademy',
    titular: 'Put artificial intelligence to work in your real estate business',
    subtitulo: 'I build, sell and teach with proprietary AI systems no one else in real estate has. Step inside, see them work and find out which one your business needs.',
    boton: 'Enter the 321 Operating System',
    boton_secundario: 'Book your free assessment',
    pilares: [
      { titulo: 'Architect and broker', credencial: 'Architecture · Licensed Real Estate Broker, ACBR-B 280', texto: 'I started on the drawing board: design, BIM and municipal zoning. As a licensed broker I handle brokerage, market valuations, purchase agreements and trusts. Before buying a lot, I know what can be built and what it is worth.', boton: 'Look up your lot', destino: '#lote' },
      { titulo: 'Builder and developer', credencial: 'Certified Master Builder · 321 Soluciones Inmobiliarias SAS', texto: 'I take projects from raw land to handing over the keys: unit-price budgets, S-curve schedules, civil and modular construction. I develop residential communities in the Tumbaco Valley and container-based modular homes in Los Ilinizas.', boton: 'Invest or contribute your land', destino: 'whatsapp' },
      { titulo: 'AI Systems · AiUDA', credencial: 'Higher Technical Degree in Artificial Intelligence', texto: 'WhatsApp and voice agents, CRM, follow-ups and marketing that run on their own. They power 321 Soluciones Inmobiliarias SAS and I install them in real estate firms, builders and service companies.', boton: 'See the systems from the inside', destino: '#sistema' },
      { titulo: 'iAcademy', credencial: 'In-person workshops in Quito', texto: 'I teach business owners and teams to work with AI every day: instructions that work and automations that give them their time back.', boton: 'See courses', destino: '#academy' },
    ],
    sistema_titulo: 'The 321 Operating System',
    sistema_texto: 'Pick the modules your business needs. Setup is a one-time payment; the monthly fee covers the service.',
    sueltos_titulo: 'Tools you can use today',
    sueltos_texto: 'Reports and assets you can buy one at a time, no subscription.',
    regalos_titulo: 'Gifts',
    regalos_texto: 'Material you can use today, free.',
    academy_titulo: 'iAcademy',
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
    aviso: 'Looking for the iAcademy courses?',
    aviso_enlace: 'See courses',
    logos_titulo: 'Companies already working with our systems',
    cierre_titulo: 'AI working in your business, every day',
    cierre_boton: 'Enter the 321 Operating System',
    pie: 'Quito, Ecuador',
    palabras: ['I build', 'I sell', 'I teach', 'I automate'],
    historia: 'I started on the drawing board, studying architecture. Then came the job site, with my father and the crews, and sales, as a licensed broker. Today I bring all three together with artificial intelligence to create high-yield real estate assets.',
    giro: 'No tool on the market kept up with the way I work. So I built my own.',
    viaje: ['Before buying a lot, I already know what can be built and what it is worth.', 'I design it in BIM, budget it to the cent and build it with my own crew.', 'And I sell it with AI systems that answer and qualify every client around the clock.'],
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
