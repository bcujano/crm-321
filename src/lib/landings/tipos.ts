// Landings: páginas públicas de venta para productos, servicios, propiedades y proyectos. Mismo criterio que las de Academy
// (docs/14-diseno-landings.md y docs/21-landings.md): resultado en el titular, ninguna letra sobre la foto, un solo CTA fuerte,
// urgencia solo si es real, textos y cifras que salen de los datos (nunca de un modelo).
//
// TRES EJES INDEPENDIENTES (no se mezclan):
//   · DISEÑO (estilo): cómo se ve. Diez, cada uno de otro «artista» (src/components/landings/<Diseno>.tsx).
//   · ÁNGULO: qué se quiere lograr y cómo se cuenta (vender unidades, levantar fondos, presentar un proyecto…). Decide el objetivo del botón,
//     qué datos se piden, qué secciones aparecen y cómo redacta la IA.
//   · FUENTE: de dónde salen los datos (Catálogo 321, Propiedades o escritos a mano).
// Así se puede armar «presentación de proyecto en estilo Minimalista para levantar fondos» o «el mismo proyecto en estilo Lujo para vender unidades».

export type TipoLanding = 'producto' | 'servicio' | 'propiedad' | 'proyecto'
export type EstadoLanding = 'borrador' | 'publicado' | 'archivado'
export type ObjetivoLanding = 'cotizar' | 'visita' | 'whatsapp' | 'reservar' | 'dossier'
export type AnguloLanding = 'vender_unidades' | 'levantar_fondos' | 'presentar_proyecto' | 'propiedad' | 'servicio' | 'producto'

export const TIPOS_LANDING: Record<TipoLanding, { nombre: string; plural: string }> = {
  producto: { nombre: 'Producto', plural: 'Productos' },
  servicio: { nombre: 'Servicio', plural: 'Servicios' },
  propiedad: { nombre: 'Propiedad', plural: 'Propiedades' },
  proyecto: { nombre: 'Proyecto', plural: 'Proyectos' },
}
export const OBJETIVOS: Record<ObjetivoLanding, { nombre: string; boton: string; enviar: string; corto: string }> = {
  cotizar: { nombre: 'Pedir cotización', boton: 'Pedir mi cotización', enviar: 'Quiero mi cotización', corto: 'Cotizar' },
  visita: { nombre: 'Agendar visita', boton: 'Agendar una visita', enviar: 'Quiero agendar la visita', corto: 'Agendar' },
  whatsapp: { nombre: 'Escribir por WhatsApp', boton: 'Escribir por WhatsApp', enviar: 'Enviar y escribir por WhatsApp', corto: 'WhatsApp' },
  reservar: { nombre: 'Reservar una unidad', boton: 'Quiero reservar mi unidad', enviar: 'Quiero que me contacten', corto: 'Reservar' },
  dossier: { nombre: 'Recibir el dossier', boton: 'Recibir el dossier', enviar: 'Quiero el dossier', corto: 'Dossier' },
}

/** Secciones de datos propias de un ángulo: las llena una persona (la IA nunca inventa unidades, precios, hitos ni cifras de inversión). */
export type BloqueDatos = 'recorrido' | 'unidades' | 'plan_pagos' | 'avance' | 'amenidades' | 'ubicacion' | 'planos' | 'inversion' | 'equipo' | 'documentos'

export interface AnguloDef {
  nombre: string; descripcion: string; objetivo: ObjetivoLanding; tipos: TipoLanding[]
  /** Secciones de datos que ofrece este ángulo (en el orden en que se muestran en la página). */
  bloques: BloqueDatos[]
  /** Guía para la IA: cómo se cuenta este ángulo. */
  redaccion: string
  /** Qué debe tener para poder publicarse. */
  requisitos: string[]
}

export const ANGULOS: Record<AnguloLanding, AnguloDef> = {
  vender_unidades: {
    nombre: 'Vender unidades de un proyecto', descripcion: 'Preventa o venta de departamentos, casas, oficinas o lotes: tipologías con precio y disponibilidad, plan de pagos, avance de obra y ubicación.',
    objetivo: 'reservar', tipos: ['proyecto', 'propiedad'], bloques: ['recorrido', 'unidades', 'plan_pagos', 'planos', 'avance', 'amenidades', 'ubicacion', 'equipo', 'documentos'],
    redaccion: 'Habla de cómo será vivir o usar el lugar (estilo de vida, ubicación, tiempos de entrega que la ficha confirme) y de la tranquilidad de comprar con un plan claro. Una sola acción: reservar o agendar visita al showroom. No inventes amenidades, áreas, plazos ni precios.',
    requisitos: ['Al menos una unidad en la tabla (con su disponibilidad)', 'La ubicación'],
  },
  levantar_fondos: {
    nombre: 'Levantar fondos (inversionistas)', descripcion: 'Presentar un proyecto a inversionistas: tesis, estructura, ticket mínimo, uso de fondos, hitos, equipo, documentos y riesgos. Sin prometer rentabilidades.',
    objetivo: 'dossier', tipos: ['proyecto'], bloques: ['recorrido', 'inversion', 'avance', 'planos', 'ubicacion', 'equipo', 'documentos'],
    redaccion: 'Tono sobrio y verificable, de dossier para inversionistas: la oportunidad, cómo está estructurada, para qué se usan los fondos, quién ejecuta y cuáles son los riesgos. PROHIBIDO prometer, garantizar o sugerir rentabilidades, plazos de retorno o «ausencia de riesgo». No inventes cifras, hitos ni garantías.',
    requisitos: ['Los riesgos (al menos uno)', 'El aviso legal revisado con tu abogado', 'Nada de rentabilidad garantizada'],
  },
  presentar_proyecto: {
    nombre: 'Presentar un proyecto', descripcion: 'Portafolio o memoria de un proyecto de arquitectura, construcción o diseño: concepto, planos, galería, ficha técnica, proceso y equipo.',
    objetivo: 'cotizar', tipos: ['proyecto', 'servicio'], bloques: ['recorrido', 'planos', 'avance', 'ubicacion', 'equipo', 'documentos'],
    redaccion: 'Cuenta el proyecto como una historia de diseño: la necesidad, la idea, las decisiones y el resultado. Lenguaje de arquitecto que se entiende sin ser técnico. La acción es conversar sobre un proyecto propio. No inventes premios, cifras ni clientes.',
    requisitos: ['Al menos 3 fotos o renders'],
  },
  propiedad: {
    nombre: 'Vender o arrendar una propiedad', descripcion: 'Una propiedad concreta: ficha, galería, ubicación y visita agendada.',
    objetivo: 'visita', tipos: ['propiedad'], bloques: ['recorrido', 'planos', 'ubicacion', 'documentos'],
    redaccion: 'Muestra la propiedad por lo que ofrece a quien la habita: espacios, luz, ubicación, cercanías que la ficha confirme. Una sola acción: agendar la visita. No inventes características ni cercanías.',
    requisitos: ['Fotos de la propiedad'],
  },
  servicio: {
    nombre: 'Ofrecer un servicio', descripcion: 'Construcción, remodelación, diseño, avalúos, administración… con proceso claro y cotización.',
    objetivo: 'cotizar', tipos: ['servicio', 'proyecto'], bloques: ['avance', 'equipo', 'documentos'],
    redaccion: 'Habla del resultado para el cliente y de cómo se trabaja paso a paso, con un proceso claro y sin sorpresas. La acción es pedir cotización. No inventes plazos, garantías ni certificaciones.',
    requisitos: [],
  },
  producto: {
    nombre: 'Vender un producto', descripcion: 'Muebles, cabinas container y otros productos del catálogo con ficha técnica y cotización.',
    objetivo: 'cotizar', tipos: ['producto'], bloques: ['planos', 'documentos'],
    redaccion: 'Habla de lo que el producto resuelve y de cómo es tenerlo: materiales, durabilidad y entrega que la ficha confirme. La acción es pedir cotización. No inventes medidas, materiales ni plazos.',
    requisitos: [],
  },
}
export const ANGULO_POR_DEFECTO: Record<TipoLanding, AnguloLanding> = { producto: 'producto', servicio: 'servicio', propiedad: 'propiedad', proyecto: 'presentar_proyecto' }

// ───────── Datos de cada sección (los escribe una persona)
export interface Unidad { nombre: string; area?: string; dormitorios?: string; banos?: string; precio?: number; estado: 'disponible' | 'reservada' | 'vendida'; nota?: string }
export interface Hito { etapa: string; estado: 'hecho' | 'en_curso' | 'proximo'; fecha?: string; detalle?: string }
export interface DatosInversion {
  ticket_minimo?: string; plazo?: string; estructura?: string
  uso_fondos?: { concepto: string; pct: number }[]
  riesgos?: string[]; aviso_legal?: string
}
export interface Persona { nombre: string; cargo?: string; bio?: string; foto?: string }
export interface Enlace { nombre: string; url: string }

export interface TextoPar { titulo: string; texto: string }
export interface LandingTextos {
  hero_titulo?: string; hero_titulos?: string[]; hero_subtitulo?: string; promesa?: string
  beneficios?: TextoPar[]; para_quien?: string[]; no_es_para?: string[]; incluye?: string[]
  proceso?: TextoPar[]; faq?: { q: string; a: string }[]
  testimonios?: { nombre: string; cargo?: string; texto: string }[]
  cifras?: { valor: string; etiqueta: string }[]
  garantia?: string; cta_texto?: string
  fotos?: { hero?: string; cierre?: string; galeria?: string[]; planos?: string[] }
  video_url?: string
  urgencia?: { texto: string; hasta: string }
  color_acento?: string; color_primario?: string
  // Secciones por ángulo
  unidades?: Unidad[]
  plan_pagos?: { etiqueta: string; valor: string }[]
  avance?: Hito[]
  amenidades?: string[]
  ubicacion?: { texto?: string; puntos?: { lugar: string; distancia: string }[]; mapa_url?: string }
  inversion?: DatosInversion
  equipo?: Persona[]
  documentos?: Enlace[]
  /** Recorrido por scroll: fotos del proyecto que se suceden mientras se baja la página (solo imágenes). */
  recorrido?: { foto: string; titulo?: string; texto?: string }[]
  /** Modo «Scroll journey»: el recorrido se muestra a pantalla completa, como un viaje por el proyecto, en cualquier diseño y ángulo. */
  viaje?: boolean
  /** Brief de venta (lo que la IA necesita saber para redactar bien). */
  brief?: { publico?: string; oferta?: string; diferencial?: string; objecion?: string; prueba?: string }
}

export interface Ficha {
  titulo: string; descripcion: string; categoria: string
  precio: { valor?: number; desde?: number; hasta?: number; etiqueta: string } | null
  fotos: string[]; video: string | null
  specs: { etiqueta: string; valor: string }[]
  ubicacion: string | null; disponible: boolean
}

export interface Landing {
  id: string; created_at: string; updated_at: string; slug: string; tipo: TipoLanding; angulo: AnguloLanding
  fuente_tabla: 'catalogo_321' | 'properties' | null; fuente_id: string | null
  titulo: string; estado: EstadoLanding; estilo: string; objetivo: ObjetivoLanding
  landing: LandingTextos; ficha_manual: Partial<Ficha> & { descripcion?: string }
  wa_mensaje: string | null; token_vista_previa: string; publicado_at: string | null
}

export interface MarcaLanding {
  nombre: string; whatsapp: string; color_primario: string; color_acento: string
  logo_url: string; logo_blanco_url: string; correo: string; privacidad_url: string; terminos_url: string
}
export const MARCA_VACIA: MarcaLanding = { nombre: '', whatsapp: '', color_primario: '#111827', color_acento: '#e8501c', logo_url: '', logo_blanco_url: '', correo: '', privacidad_url: '', terminos_url: '' }

/** Lo que recibe el navegador para dibujar la landing pública: todo ya resuelto en el servidor. */
export interface DatosLanding {
  id: string; slug: string; titulo: string; tipo: TipoLanding; angulo: AnguloLanding; estilo: string; objetivo: ObjetivoLanding
  landing: LandingTextos; ficha: Ficha; marca: MarcaLanding; wa_mensaje: string
  titular_idx: number; titular_n: number
  fotos: { hero: string; cierre: string; galeria: string[]; planos: string[] }
  pixel_id: string | null; vista_previa: boolean; vp: string | null
}

/** Aviso legal de partida para el ángulo «levantar fondos». Es un texto genérico: debe revisarlo un abogado antes de publicar. */
export const AVISO_LEGAL_BASE = 'Esta página es informativa y no constituye una oferta pública de valores, una recomendación de inversión ni asesoría financiera, legal o tributaria. Toda inversión implica riesgos, incluida la pérdida parcial o total del capital; los resultados pasados o proyectados no garantizan resultados futuros. Antes de decidir, revisa la documentación completa y consulta a tus propios asesores.'
/** Frases que no pueden aparecer en una página de captación de fondos. */
export const PROHIBIDO_INVERSION = /garantizad|asegurad[ao]s?\s+(la\s+)?(rentabilidad|retorno|ganancia)|sin\s+riesgo|riesgo\s+cero|rentabilidad\s+(segura|asegurada|garantizada)|ganancias?\s+seguras?|duplica\s+tu\s+dinero|retorno\s+garantizado/i
