// Landings de 321: páginas públicas de venta para productos, servicios y propiedades. Mismo criterio que las de Academy
// (docs/14-diseno-landings.md y docs/21-landings-321.md): resultado en el titular, ninguna letra sobre la foto, un solo CTA fuerte,
// urgencia solo si es real, textos y cifras que salen de los datos (nunca de un modelo).

export type TipoLanding = 'producto' | 'servicio' | 'propiedad' | 'proyecto'
export type EstadoLanding = 'borrador' | 'publicado' | 'archivado'
export type ObjetivoLanding = 'cotizar' | 'visita' | 'whatsapp'

export const TIPOS_LANDING: Record<TipoLanding, { nombre: string; plural: string }> = {
  producto: { nombre: 'Producto', plural: 'Productos' },
  servicio: { nombre: 'Servicio', plural: 'Servicios' },
  propiedad: { nombre: 'Propiedad', plural: 'Propiedades' },
  proyecto: { nombre: 'Proyecto', plural: 'Proyectos' },
}
export const OBJETIVOS: Record<ObjetivoLanding, { nombre: string; boton: string; enviar: string }> = {
  cotizar: { nombre: 'Pedir cotización', boton: 'Pedir mi cotización', enviar: 'Quiero mi cotización' },
  visita: { nombre: 'Agendar visita', boton: 'Agendar una visita', enviar: 'Quiero agendar la visita' },
  whatsapp: { nombre: 'Escribir por WhatsApp', boton: 'Escribir por WhatsApp', enviar: 'Enviar y escribir por WhatsApp' },
}

export interface TextoPar { titulo: string; texto: string }
export interface LandingTextos {
  hero_titulo?: string; hero_titulos?: string[]; hero_subtitulo?: string; promesa?: string
  beneficios?: TextoPar[]; para_quien?: string[]; no_es_para?: string[]; incluye?: string[]
  proceso?: TextoPar[]; faq?: { q: string; a: string }[]
  testimonios?: { nombre: string; cargo?: string; texto: string }[]
  cifras?: { valor: string; etiqueta: string }[]
  garantia?: string; cta_texto?: string
  fotos?: { hero?: string; cierre?: string; galeria?: string[] }
  video_url?: string
  urgencia?: { texto: string; hasta: string }
  color_acento?: string
}

export interface Ficha {
  titulo: string; descripcion: string; categoria: string
  precio: { valor?: number; desde?: number; hasta?: number; etiqueta: string } | null
  fotos: string[]; video: string | null
  specs: { etiqueta: string; valor: string }[]
  ubicacion: string | null; disponible: boolean
}

export interface Landing321 {
  id: string; created_at: string; updated_at: string; slug: string; tipo: TipoLanding
  fuente_tabla: 'catalogo_321' | 'properties' | null; fuente_id: string | null
  titulo: string; estado: EstadoLanding; estilo: string; objetivo: ObjetivoLanding
  landing: LandingTextos; ficha_manual: Partial<Ficha> & { descripcion?: string }
  wa_mensaje: string | null; token_vista_previa: string; publicado_at: string | null
}

export interface Marca321 {
  nombre: string; whatsapp: string; color_primario: string; color_acento: string
  logo_url: string; logo_blanco_url: string; correo: string; privacidad_url: string; terminos_url: string
}
export const MARCA_321_VACIA: Marca321 = { nombre: '', whatsapp: '', color_primario: '#111827', color_acento: '#e8501c', logo_url: '', logo_blanco_url: '', correo: '', privacidad_url: '', terminos_url: '' }

/** Lo que recibe el navegador para dibujar la landing pública: todo ya resuelto en el servidor. */
export interface DatosLanding321 {
  id: string; slug: string; titulo: string; tipo: TipoLanding; estilo: string; objetivo: ObjetivoLanding
  landing: LandingTextos; ficha: Ficha; marca: Marca321; wa_mensaje: string
  titular_idx: number; titular_n: number
  fotos: { hero: string; cierre: string; galeria: string[] }
  pixel_id: string | null; vista_previa: boolean; vp: string | null
}
