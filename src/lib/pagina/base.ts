// Textos y ajustes de partida de la página personal. Todo se cambia desde el panel (Marketing → Mi página);
// lo que quede vacío allí usa lo de aquí. Ninguna cifra va en estos textos: las cifras se cargan con su respaldo (regla C).
import { HORARIO_BASE, horarioDe } from './agenda'
import { AVISO_BASE, avisoDe } from './aviso-banco'
import { DIAGNOSTICO_BASE, diagnosticoDe } from './diagnostico'
import type { Ajustes, Contenido, Idioma, Textos } from './tipos'

export const TEXTOS_BASE: Record<Idioma, Textos> = {
  es: {
    nombre: 'Byron Cujano',
    cargo: 'Fundador y CEO · 321 Soluciones Inmobiliarias SAS · AiUDA · iAcademy',
    titular: 'Desarrollo inmobiliario con inteligencia artificial propia. Vendo antes de construir.',
    subtitulo: 'Analizo el predio, diseño, construyo y vendo con sistemas de inteligencia artificial que creé para mi propia operación. Hoy los pongo a trabajar en tu empresa.',
    boton: 'Entra al Sistema Operativo 321',
    boton_secundario: 'Tu diagnóstico gratis',
    pilares: [
      { titulo: 'Arquitectura y corretaje', credencial: 'Formación en Arquitectura · Corredor profesional de bienes raíces, licencia ACBR-B 280', texto: 'Mi trabajo empieza en el plano: diseño, modelado BIM y normativa municipal. Con la licencia profesional de corredor de bienes raíces gestiono compraventas, tasaciones comerciales, promesas de compraventa y fideicomisos. Antes de recomendar un predio, sé qué se puede construir en él y cuánto vale.', boton: 'Consulta tu predio', destino: '#lote' },
      { titulo: 'Construcción y desarrollo', credencial: 'Maestro en Construcción Civil · 321 Soluciones Inmobiliarias SAS', texto: 'Conduzco cada proyecto desde la adquisición del predio hasta la entrega de llaves: presupuesto por análisis de precios unitarios, cronograma financiero, obra civil y construcción modular. Desarrollo proyectos inmobiliarios residenciales y comerciales, y proyectos turísticos con contenedores habitables.', boton: 'Invierte o aporta tu predio', destino: 'whatsapp' },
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
    consultoria_texto: 'Empieza con tu diagnóstico gratis: respondes unas preguntas desde el celular y en minutos recibes lo que tu negocio pierde hoy, la solución con inteligencia artificial y tres propuestas con precio. Con eso contratas en línea o lo revisas conmigo en una sesión 1 a 1.',
    consultoria_boton: 'Hacer mi diagnóstico gratis',
    preguntas: [
      { p: '¿Qué recibo en el diagnóstico gratis?', r: 'Respondes unos 5 minutos de preguntas y el sistema analiza tu negocio: lo que te está costando dinero (con la cuenta de cada cifra), la solución con IA y tres paquetes con precio. Te llega por WhatsApp y desde ahí contratas o agendas una sesión conmigo para revisarlo.' },
      { p: '¿Puedo comprar solo un módulo?', r: 'Sí. Cada módulo tiene su precio y se suma a lo que ya tengas.' },
      { p: '¿Qué hacen con mis datos?', r: 'Los usamos solo para contactarte y preparar tu diagnóstico. No los vendemos ni los compartimos.' },
    ],
    lote_titulo: 'Consulta tu predio',
    lote_texto: 'La normativa de cualquier predio de Quito en segundos: zonificación, pisos, altura y retiros. El informe completo trae el propietario, el avalúo, el valor del suelo y lo que puedes construir.',
    aviso: '¿Buscas los cursos de iAcademy?',
    aviso_enlace: 'Ver cursos',
    logos_titulo: 'Empresas que ya trabajan con nuestros sistemas',
    cierre_titulo: 'Tu empresa, operando con inteligencia artificial todos los días',
    cierre_boton: 'Entra al Sistema Operativo 321',
    pie: 'Quito, Ecuador',
    // Lo que hago por quien llega, en el orden de un proyecto (Byron: «Diseño, Construyo, Gobierno con IA, Enseño… no tiene sentido»).
    palabras: ['Analizo tu predio', 'Construyo tu obra', 'Vendo con IA', 'Te enseño a hacerlo'],
    // Las reglas del método (Byron, 2026-10-30: «en todo el sitio se debe inyectar en el subconsciente»). Se repiten en la cinta.
    principios: ['Primero vendemos, después construimos', 'Mitigamos el riesgo', 'Tu dinero, en fideicomiso', 'Alto ticket, altísima absorción: nichos'],
    historia: 'Mi formación comenzó en la arquitectura. Continuó en la obra, en los proyectos de mi padre como desarrollador inmobiliario, y en la comercialización, como corredor profesional de bienes raíces. Hoy integro esas tres disciplinas con inteligencia artificial para desarrollar activos inmobiliarios de alta rentabilidad.',
    trayectoria: [
      { titulo: 'Arquitectura', texto: 'Aprendo a pensar en planos: diseño, normativa municipal y la lógica del espacio.' },
      { titulo: 'Maestro en Construcción Civil', texto: 'Del plano a la obra: estructura, cuadrillas y presupuesto por análisis de precios unitarios.' },
      { titulo: 'Corredor profesional de bienes raíces', texto: 'Licencia ACBR-B 280: compraventas, tasaciones comerciales, promesas y fideicomisos.' },
      { titulo: '321 Soluciones Inmobiliarias SAS', texto: 'Fundo la empresa para desarrollar de punta a punta: predio, diseño, obra y venta.' },
      { titulo: 'Desarrollo residencial, comercial y turístico', texto: 'Conjuntos en el Valle de Tumbaco y proyectos turísticos con contenedores habitables.' },
      { titulo: 'Mis propios sistemas de IA', texto: 'Agentes de WhatsApp y de voz, CRM y seguimiento que atienden a los clientes de 321 las 24 horas.' },
      { titulo: 'AiUDA', texto: 'Llevo esos sistemas a otras empresas: comercializadoras, consultoras y empresas de servicios.' },
      { titulo: 'iAcademy', texto: 'Formación continua: empresarios y equipos aprenden a trabajar con IA.' },
    ],
    proyecto_titulo: 'Tu próximo proyecto empieza aquí',
    proyecto_texto: '¿Tienes un predio, capital para invertir o un inmueble para vender? Antes de poner un dólar analizo normativa, factibilidad y rentabilidad. Primero validamos, después construimos.',
    quien_soy: 'Empresario, constructor y corredor de bienes raíces.|Llevo cada proyecto *de la idea a la venta y la entrega* con sistemas de inteligencia artificial que *yo mismo diseñé*. Así trabajo, y así lo enseño.',
    manifiesto: 'Del plano a la llave y de la llave a la *venta*. Un solo responsable para *diseñar*, *construir*, *vender con inteligencia artificial* y *enseñar* a hacerlo.',
    promesa: 'Diez fases, del fondeo a la entrega. *Yo las recorro todas*, y en cada una trabaja *mi propia inteligencia artificial*.',
    pie_frase: 'Siempre construyendo *lo que sigue*.',
    // El método (Byron, 2026-10-29): «desde el fondeo, adquisición del terreno, diseño del concepto, estudios técnicos y proyecto
    // definitivo, aprobación, marketing, ventas en planos, fondeo banca, construcción, venta y entrega. Ese es mi proceso y método».
    metodo: [
      { titulo: 'Ronda de fondeo', texto: 'Levanto el capital para arrancar: socios, inversionistas y el aporte del dueño del terreno.', productos: 'PITCH_SITE' },
      { titulo: 'Terreno', texto: 'Antes de comprar sé qué se puede construir, cuánto vale y cuánto conviene pagar.', productos: 'INFORME_LOTE, LISTA_LOTES, VALOR_SUELO, ESTIMACION_VALOR, INMO_AVALUOS, VISITA_PRESENCIAL' },
      { titulo: 'Concepto y mercado', texto: 'Elijo el nicho: segmentos de alto ticket y altísima absorción. Defino qué se construye, para quién y a qué precio, con datos del mercado y no a ojo.', productos: 'FACTIBILIDAD, INMO_MERCADO' },
      { titulo: 'Anteproyectos', texto: 'Diseño el proyecto en BIM: arquitectura, áreas y presupuesto preliminar, listo para mostrar, vender y aprobar.', productos: '' },
      { titulo: 'Marketing y testeo', texto: 'Lanzo marca, contenido y anuncios para medir la demanda real antes de poner un ladrillo.', productos: 'MARKETING, ADSBOOM' },
      { titulo: 'Preventa en planos (30 %)', texto: 'Primero vendemos, después construimos: vendo en planos hasta validar el proyecto con el 30 % de las unidades. Cada interesado es atendido, calificado y seguido por mis sistemas de IA, las 24 horas.', productos: 'PROSPECCION, CITAS, SEGUIMIENTOS, LLAMADAS, COTIZADOR' },
      { titulo: 'Arranque de obra', texto: 'Con el proyecto validado y el dinero de los compradores en fideicomiso, arranco la obra con mi propio equipo, presupuesto por precios unitarios y cronograma. El riesgo, mitigado.', productos: '' },
      { titulo: 'Ronda de fondeo · banca', texto: 'Con las preventas como respaldo, gestiono el crédito puente con la banca para terminar la obra.', productos: '' },
      { titulo: 'Construcción y ventas', texto: 'Construyo y sigo vendiendo: la obra con el presupuesto bajo control y las ventas que no se detienen.', productos: '' },
      { titulo: 'Entrega y cierre', texto: 'Escrituro, entrego las llaves y cierro el proyecto con sus números.', productos: 'DOCUMENTOS' },
    ],
    obras: [
      { titulo: 'Residencial Tumbaco', lugar: 'Valle de Tumbaco', texto: '22 casas en conjunto privado, en propiedad horizontal.' },
      { titulo: 'Viviendas modulares', lugar: 'Los Ilinizas', texto: 'Contenedores habitables reforzados con perfiles UPN y tubo estructural, sobre dados en pendiente.' },
      { titulo: 'Talleres presenciales de IA', lugar: 'Quito', texto: 'Empresarios y equipos aprenden a trabajar con inteligencia artificial.' },
    ],
    giro: 'Ninguna herramienta del mercado estaba a la altura de mi operación. Así que construí las mías.',
    // «|» separa el golpe (letra grande) del resto; *palabras* en lima.
    viaje: ['Antes de comprar un predio,|ya sé qué se puede construir en él y cuál es su *valor real*.', 'Lo diseño con metodología BIM,|lo presupuesto con precisión y lo construyo con *mi propio equipo*.', 'Y lo vendo con inteligencia artificial:|sistemas que atienden y califican a cada cliente, *las 24 horas*.'],
  },
  en: {
    nombre: 'Byron Cujano',
    cargo: 'Founder & CEO · 321 Soluciones Inmobiliarias SAS · AiUDA · iAcademy',
    titular: 'Real estate development powered by my own AI. I sell before I build.',
    subtitulo: 'I analyze the land, design, build and sell with artificial intelligence systems I created for my own operation. Now I put them to work in your company.',
    boton: 'Enter the 321 Operating System',
    boton_secundario: 'Your free check-up',
    pilares: [
      { titulo: 'Architecture and brokerage', credencial: 'Architecture studies · Licensed professional real estate broker, ACBR-B 280', texto: 'My work begins on the drawing board: design, BIM modeling and municipal zoning. As a licensed professional real estate broker I handle sales, market valuations, purchase agreements and trusts. Before recommending a property, I know what can be built on it and what it is worth.', boton: 'Look up your property', destino: '#lote' },
      { titulo: 'Construction and development', credencial: 'Master in Civil Construction · 321 Soluciones Inmobiliarias SAS', texto: 'I lead every project from property acquisition to handing over the keys: unit-price budgets, financial scheduling, civil works and modular construction. I develop residential and commercial real estate projects, and tourism projects built with habitable containers.', boton: 'Invest or contribute your property', destino: 'whatsapp' },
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
    consultoria_texto: 'Start with your free check-up: answer a few questions from your phone and within minutes you get what your business is losing today, the AI solution and three priced proposals. Then hire online or review it with me in a 1-on-1 session.',
    consultoria_boton: 'Get my free check-up',
    preguntas: [
      { p: 'What do I get in the free check-up?', r: 'You answer about 5 minutes of questions and the system analyzes your business: what is costing you money (with the math behind each figure), the AI solution and three priced packages. It reaches you on WhatsApp, and from there you hire or book a session with me to review it.' },
      { p: 'Can I buy a single module?', r: 'Yes. Each module has its own price and adds to what you already have.' },
      { p: 'What do you do with my data?', r: 'We use it only to contact you and prepare your assessment. We never sell or share it.' },
    ],
    lote_titulo: 'Look up your property',
    lote_texto: 'The zoning of any lot in Quito in seconds: use, floors, height and setbacks. The full report adds the owner, the appraisal, the land value and what you can build.',
    aviso: 'Looking for the iAcademy courses?',
    aviso_enlace: 'See courses',
    logos_titulo: 'Companies already working with our systems',
    cierre_titulo: 'Your company, running on artificial intelligence every day',
    cierre_boton: 'Enter the 321 Operating System',
    pie: 'Quito, Ecuador',
    palabras: ['I analyze your property', 'I build your project', 'I sell with AI', 'I teach you how'],
    principios: ['First we sell, then we build', 'We mitigate the risk', 'Your money, held in trust', 'High ticket, very high absorption: niches'],
    historia: 'My training began in architecture. It continued on the job site, on my father’s projects as a real estate developer, and in sales, as a licensed professional real estate broker. Today I bring those three disciplines together with artificial intelligence to develop high-yield real estate assets.',
    trayectoria: [
      { titulo: 'Architecture', texto: 'I learn to think in plans: design, municipal zoning and the logic of space.' },
      { titulo: 'Master in Civil Construction', texto: 'From plan to site: structure, crews and unit-price budgeting.' },
      { titulo: 'Licensed professional real estate broker', texto: 'License ACBR-B 280: sales, market valuations, purchase agreements and trusts.' },
      { titulo: '321 Soluciones Inmobiliarias SAS', texto: 'I found the company to develop end to end: property, design, construction and sales.' },
      { titulo: 'Residential, commercial and tourism development', texto: 'Communities in the Tumbaco Valley and tourism projects built with habitable containers.' },
      { titulo: 'My own AI systems', texto: 'WhatsApp and voice agents, CRM and follow-up that serve 321 clients around the clock.' },
      { titulo: 'AiUDA', texto: 'I take those systems to other companies: distributors, consultancies and service firms.' },
      { titulo: 'iAcademy', texto: 'Continuing education: business owners and teams learn to work with AI.' },
    ],
    proyecto_titulo: 'Your next project starts here',
    proyecto_texto: 'Do you have land, capital to invest or a property to sell? Before a single dollar goes in, I analyze zoning, feasibility and profitability. First we validate, then we build.',
    quien_soy: 'Entrepreneur, builder and licensed real estate broker.|I take every project *from the idea to the sale and handover* with artificial intelligence systems *I designed myself*. That is how I work, and how I teach it.',
    manifiesto: 'From blueprint to keys, and from keys to the *sale*. One person in charge of *designing*, *building*, *selling with artificial intelligence* and *teaching* how.',
    promesa: 'Ten phases, from funding to handover. *I go through all of them*, and *my own artificial intelligence* works in every one.',
    pie_frase: 'Always building *what comes next*.',
    metodo: [
      { titulo: 'Funding round', texto: 'I raise the capital to start: partners, investors and the landowner’s contribution.', productos: 'PITCH_SITE' },
      { titulo: 'Land', texto: 'Before buying I know what can be built, what it is worth and how much it makes sense to pay.', productos: 'INFORME_LOTE, LISTA_LOTES, VALOR_SUELO, ESTIMACION_VALOR, INMO_AVALUOS, VISITA_PRESENCIAL' },
      { titulo: 'Concept and market', texto: 'I pick the niche: high-ticket segments with very high absorption. I define what gets built, for whom and at what price, with market data, not guesswork.', productos: 'FACTIBILIDAD, INMO_MERCADO' },
      { titulo: 'Preliminary design', texto: 'I design the project in BIM: architecture, areas and preliminary budget, ready to show, sell and approve.', productos: '' },
      { titulo: 'Marketing and testing', texto: 'I launch brand, content and ads to measure real demand before laying a brick.', productos: 'MARKETING, ADSBOOM' },
      { titulo: 'Off-plan pre-sale (30%)', texto: 'First we sell, then we build: I sell off-plan until 30% of the units validate the project. Every lead is served, qualified and followed up by my AI systems, around the clock.', productos: 'PROSPECCION, CITAS, SEGUIMIENTOS, LLAMADAS, COTIZADOR' },
      { titulo: 'Construction start', texto: 'With the project validated and the buyers’ money held in a trust (fideicomiso), I start construction with my own team, unit-price budget and schedule. Risk, mitigated.', productos: '' },
      { titulo: 'Funding round · bank', texto: 'Backed by the pre-sales, I arrange the bridge loan with the bank to finish the build.', productos: '' },
      { titulo: 'Construction and sales', texto: 'I build and keep selling: the site on budget and sales that never stop.', productos: '' },
      { titulo: 'Handover and closing', texto: 'I sign the deeds, hand over the keys and close the project with its numbers.', productos: 'DOCUMENTOS' },
    ],
    obras: [
      { titulo: 'Tumbaco Residential', lugar: 'Tumbaco Valley', texto: '22 houses in a private gated community.' },
      { titulo: 'Modular homes', lugar: 'Los Ilinizas', texto: 'Livable containers reinforced with UPN channels and structural tube, on footings over the slope.' },
      { titulo: 'In-person AI workshops', lugar: 'Quito', texto: 'Business owners and teams learn to work with artificial intelligence.' },
    ],
    giro: 'No tool on the market was up to the level of my operation. So I built my own.',
    viaje: ['Before buying a property,|I already know what can be built on it and what it is *truly worth*.', 'I design it with BIM,|budget it with precision and build it with *my own team*.', 'And I sell it with artificial intelligence:|systems that answer and qualify every client, *around the clock*.'],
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
  mensaje_whatsapp: 'Hola Byron, vengo de tu página y quiero mi diagnóstico.',
  pixel_id: '',
  iva_pct: 15,
  recargo_tarjeta_pct: 0,
  demos_abiertas: false,
  agenda: HORARIO_BASE,
  aviso_banco: AVISO_BASE,
  diagnostico: DIAGNOSTICO_BASE,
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
    diagnostico: diagnosticoDe(g.diagnostico),
  }
}

/** Píxel de Meta de la página: el suyo (ajustes) o, si no tiene, el de las landings. Un solo lugar para el navegador y la CAPI. */
export function pixelDePagina(ajustes: Pick<Ajustes, 'pixel_id'> | undefined | null): string | undefined {
  return ajustes?.pixel_id || process.env.LANDINGS_PIXEL_ID || process.env.META_PIXEL_ID || undefined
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
    borrador: g.borrador && typeof g.borrador === 'object' ? g.borrador : undefined,
  }
}
