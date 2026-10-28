// Textos y ajustes de partida de la página personal. Todo se cambia desde el panel (Marketing → Mi página);
// lo que quede vacío allí usa lo de aquí. Ninguna cifra va en estos textos: las cifras se cargan con su respaldo (regla C).
import { HORARIO_BASE, horarioDe } from './agenda'
import { AVISO_BASE, avisoDe } from './aviso-banco'
import type { Ajustes, Contenido, Idioma, Textos } from './tipos'

export const TEXTOS_BASE: Record<Idioma, Textos> = {
  es: {
    nombre: 'Byron Cujano',
    cargo: 'Fundador y CEO · 321 Soluciones Inmobiliarias SAS · AiUDA · iAcademy',
    titular: 'Inteligencia artificial aplicada al desarrollo y la comercialización inmobiliaria',
    subtitulo: 'Construyo, comercializo y formo equipos con sistemas de inteligencia artificial propios, sin equivalente en el mercado inmobiliario. Conócelos por dentro y descubre cuál necesita tu empresa.',
    boton: 'Entra al Sistema Operativo 321',
    boton_secundario: 'Agenda tu diagnóstico',
    pilares: [
      { titulo: 'Arquitectura y corretaje', credencial: 'Formación en Arquitectura · Corredor profesional de bienes raíces, licencia ACBR-B 280', texto: 'Mi trabajo empieza en el plano: diseño, modelado BIM y normativa municipal. Con la licencia profesional de corredor de bienes raíces gestiono compraventas, tasaciones comerciales, promesas de compraventa y fideicomisos. Antes de recomendar un terreno, sé qué se puede construir en él y cuánto vale.', boton: 'Consulta tu lote', destino: '#lote' },
      { titulo: 'Construcción y desarrollo', credencial: 'Máster en Construcción Civil · 321 Soluciones Inmobiliarias SAS', texto: 'Conduzco cada proyecto desde la adquisición del terreno hasta la entrega de llaves: presupuesto por análisis de precios unitarios, cronograma financiero, obra civil y construcción modular. Desarrollo proyectos inmobiliarios residenciales y comerciales, y proyectos turísticos con contenedores habitables.', boton: 'Invierte o aporta tu terreno', destino: 'whatsapp' },
      { titulo: 'Sistemas IA · AiUDA', credencial: 'IA inmobiliaria a la medida', texto: 'Agentes de WhatsApp y de voz, CRM, seguimiento comercial y marketing que operan de forma autónoma. Impulsan la operación de 321 Soluciones Inmobiliarias SAS y los implemento en inmobiliarias, constructoras y empresas de servicios.', boton: 'Conoce los sistemas por dentro', destino: '#sistema' },
      { titulo: 'iAcademy', credencial: 'Formación continua', texto: 'Formo a empresarios y equipos para incorporar la inteligencia artificial en su trabajo diario: criterio para usarla bien y automatizaciones que les devuelven tiempo.', boton: 'Ver cursos', destino: '#academy' },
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
    consultoria_texto: 'Empezamos con un diagnóstico de 60 minutos por videollamada: entiendo tu negocio y te digo con franqueza qué te conviene. Si después contratas la mentoría o un sistema, ese pago se descuenta. Si prefieres que vayamos a tu empresa, agenda la visita presencial.',
    consultoria_boton: 'Agendar mi diagnóstico',
    preguntas: [
      { p: '¿Qué pasa en el diagnóstico?', r: '60 minutos de videollamada para entender tu negocio y decirte con franqueza si un sistema de IA te conviene y cuál. Si después lo contratas, el diagnóstico se descuenta.' },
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
    palabras: ['Diseño', 'Construyo', 'Gobierno con IA', 'Enseño a hacerlo'],
    historia: 'Mi formación comenzó en la arquitectura. Continuó en la obra, en los proyectos de mi padre como desarrollador inmobiliario, y en la comercialización, como corredor profesional de bienes raíces. Hoy integro esas tres disciplinas con inteligencia artificial para desarrollar activos inmobiliarios de alta rentabilidad.',
    trayectoria: [
      { titulo: 'Arquitectura', texto: 'Aprendo a pensar en planos: diseño, normativa municipal y la lógica del espacio.' },
      { titulo: 'Máster en Construcción Civil', texto: 'Del plano a la obra: estructura, cuadrillas y presupuesto por análisis de precios unitarios.' },
      { titulo: 'Corredor profesional de bienes raíces', texto: 'Licencia ACBR-B 280: compraventas, tasaciones comerciales, promesas y fideicomisos.' },
      { titulo: '321 Soluciones Inmobiliarias SAS', texto: 'Fundo la empresa para desarrollar de punta a punta: terreno, diseño, obra y venta.' },
      { titulo: 'Desarrollo residencial, comercial y turístico', texto: 'Conjuntos en el Valle de Tumbaco y proyectos turísticos con contenedores habitables.' },
      { titulo: 'Mis propios sistemas de IA', texto: 'Agentes de WhatsApp y de voz, CRM y seguimiento que atienden a los clientes de 321 las 24 horas.' },
      { titulo: 'AiUDA', texto: 'Llevo esos sistemas a otras empresas: comercializadoras, consultoras y empresas de servicios.' },
      { titulo: 'iAcademy', texto: 'Formación continua: empresarios y equipos aprenden a trabajar con IA.' },
    ],
    proyecto_titulo: 'Empecemos un proyecto inmobiliario',
    proyecto_texto: 'Si tienes un terreno, capital para invertir o un inmueble para comprar o vender, conversemos. Antes de dar el primer paso analizo la normativa, la factibilidad y la rentabilidad del proyecto.',
    manifiesto: 'Del plano a la llave y de la llave a la *venta*. Un solo responsable para *diseñar*, *construir*, *vender con inteligencia artificial* y *enseñar* a hacerlo.',
    pie_frase: 'Siempre construyendo *lo que sigue*.',
    obras: [
      { titulo: 'Residencial Tumbaco', lugar: 'Valle de Tumbaco', texto: '22 casas en conjunto privado, en propiedad horizontal.' },
      { titulo: 'Viviendas modulares', lugar: 'Los Ilinizas', texto: 'Contenedores habitables reforzados con perfiles UPN y tubo estructural, sobre dados en pendiente.' },
      { titulo: 'Talleres presenciales de IA', lugar: 'Quito', texto: 'Empresarios y equipos aprenden a trabajar con inteligencia artificial.' },
    ],
    giro: 'Ninguna herramienta del mercado respondía al nivel de exigencia de mi operación. Por eso desarrollé las mías.',
    viaje: ['Antes de adquirir un terreno, ya sé qué se puede edificar en él y cuál es su valor real.', 'Lo diseño con metodología BIM, lo presupuesto con precisión y lo construyo con mi propio equipo.', 'Y lo comercializo con sistemas de inteligencia artificial que atienden y califican a cada cliente, las 24 horas.'],
  },
  en: {
    nombre: 'Byron Cujano',
    cargo: 'Founder & CEO · 321 Soluciones Inmobiliarias SAS · AiUDA · iAcademy',
    titular: 'Artificial intelligence applied to real estate development and sales',
    subtitulo: 'I build, sell and train teams with proprietary artificial intelligence systems that have no equivalent in the real estate market. See them from the inside and find out which one your company needs.',
    boton: 'Enter the 321 Operating System',
    boton_secundario: 'Book your assessment',
    pilares: [
      { titulo: 'Architecture and brokerage', credencial: 'Architecture studies · Licensed professional real estate broker, ACBR-B 280', texto: 'My work begins on the drawing board: design, BIM modeling and municipal zoning. As a licensed professional real estate broker I handle sales, market valuations, purchase agreements and trusts. Before recommending a lot, I know what can be built on it and what it is worth.', boton: 'Look up your lot', destino: '#lote' },
      { titulo: 'Construction and development', credencial: 'Master in Civil Construction · 321 Soluciones Inmobiliarias SAS', texto: 'I lead every project from land acquisition to handing over the keys: unit-price budgets, financial scheduling, civil works and modular construction. I develop residential and commercial real estate projects, and tourism projects built with habitable containers.', boton: 'Invest or contribute your land', destino: 'whatsapp' },
      { titulo: 'AI Systems · AiUDA', credencial: 'Custom-built real estate AI', texto: 'WhatsApp and voice agents, CRM, sales follow-up and marketing that operate autonomously. They power 321 Soluciones Inmobiliarias SAS and I implement them in real estate firms, builders and service companies.', boton: 'See the systems from the inside', destino: '#sistema' },
      { titulo: 'iAcademy', credencial: 'Continuing education', texto: 'I train business owners and teams to bring artificial intelligence into their daily work: the judgment to use it well and automations that give them their time back.', boton: 'See courses', destino: '#academy' },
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
    consultoria_texto: 'We start with a 60-minute video assessment: I understand your business and tell you honestly what fits. If you then hire the mentoring or a system, that payment is credited. If you prefer we come to your company, book the on-site visit.',
    consultoria_boton: 'Book my assessment',
    preguntas: [
      { p: 'What happens in the assessment?', r: 'A 60-minute video call to understand your business and tell you honestly whether an AI system makes sense and which one. If you then hire it, the assessment is credited.' },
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
    palabras: ['I design', 'I build', 'I govern with AI', 'I teach how'],
    historia: 'My training began in architecture. It continued on the job site, on my father’s projects as a real estate developer, and in sales, as a licensed professional real estate broker. Today I bring those three disciplines together with artificial intelligence to develop high-yield real estate assets.',
    trayectoria: [
      { titulo: 'Architecture', texto: 'I learn to think in plans: design, municipal zoning and the logic of space.' },
      { titulo: 'Master in Civil Construction', texto: 'From plan to site: structure, crews and unit-price budgeting.' },
      { titulo: 'Licensed professional real estate broker', texto: 'License ACBR-B 280: sales, market valuations, purchase agreements and trusts.' },
      { titulo: '321 Soluciones Inmobiliarias SAS', texto: 'I found the company to develop end to end: land, design, construction and sales.' },
      { titulo: 'Residential, commercial and tourism development', texto: 'Communities in the Tumbaco Valley and tourism projects built with habitable containers.' },
      { titulo: 'My own AI systems', texto: 'WhatsApp and voice agents, CRM and follow-up that serve 321 clients around the clock.' },
      { titulo: 'AiUDA', texto: 'I take those systems to other companies: distributors, consultancies and service firms.' },
      { titulo: 'iAcademy', texto: 'Continuing education: business owners and teams learn to work with AI.' },
    ],
    proyecto_titulo: "Let's start a real estate project",
    proyecto_texto: 'If you have land, capital to invest or a property to buy or sell, let us talk. Before the first step I analyze the zoning, feasibility and profitability of the project.',
    manifiesto: 'From blueprint to keys, and from keys to the *sale*. One person in charge of *designing*, *building*, *selling with artificial intelligence* and *teaching* how.',
    pie_frase: 'Always building *what comes next*.',
    obras: [
      { titulo: 'Tumbaco Residential', lugar: 'Tumbaco Valley', texto: '22 houses in a private gated community.' },
      { titulo: 'Modular homes', lugar: 'Los Ilinizas', texto: 'Livable containers reinforced with UPN channels and structural tube, on footings over the slope.' },
      { titulo: 'In-person AI workshops', lugar: 'Quito', texto: 'Business owners and teams learn to work with artificial intelligence.' },
    ],
    giro: 'No tool on the market met the standards of my operation. So I developed my own.',
    viaje: ['Before acquiring a lot, I already know what can be built on it and what it is truly worth.', 'I design it with BIM, budget it with precision and build it with my own team.', 'And I sell it with artificial intelligence systems that answer and qualify every client, around the clock.'],
  },
}

export const CONTENIDO_BASE: Contenido = { es: {}, en: {}, fotos: { posicion: 'center 30%' }, regalos: [], testimonios: [], cifras: [], logos: [], galeria: [], redes: [], enlaces: [] }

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
  agenda: HORARIO_BASE,
  aviso_banco: AVISO_BASE,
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
    agenda: horarioDe(g.agenda),
    aviso_banco: avisoDe(g.aviso_banco),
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
    redes: Array.isArray(g.redes) ? g.redes : [],
    enlaces: Array.isArray(g.enlaces) ? g.enlaces : [],
  }
}
