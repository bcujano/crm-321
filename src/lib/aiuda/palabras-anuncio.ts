// Palabras de los anuncios de AiUDA (parte pura). Cada anuncio abre el WhatsApp de AiUDA con una palabra como primer mensaje (DIAGNOSTICO,
// 2AM, KIT…). El agente la reconoce, manda el regalo de ese anuncio, guarda la etiqueta «palabra:XXX» para medir por anuncio y sigue
// calificando. La lista vive en la base (academy_config · «aiuda_palabras_anuncio»), no aquí: la carga y edita la sesión de anuncios.

export type TipoPalabra = 'regalo' | 'curso' | 'producto'
export interface PalabraAnuncio {
  palabra: string
  tipo: TipoPalabra
  /** Nombre del regalo, tal cual se le dice a la persona. */
  titulo: string
  /** Enlace del regalo o de la ficha (regalo y producto). */
  url?: string
  /** Curso gratis: slug del curso en Academy; lo inscribe la parte de Academy del agente. */
  curso_slug?: string
  /** Producto: código del catálogo de AiUDA; el precio sale de ahí, nunca de esta lista. */
  catalogo_codigo?: string
  /** Producto: además se ofrece este diagnóstico gratis. */
  diagnostico_url?: string
  diagnostico_titulo?: string
  /** Producto: el enlace es la página donde se paga (venta directa) → «pídelo y págalo aquí» con el título del anuncio. */
  pago?: boolean
  /** Etiqueta extra para la línea del anuncio (p. ej. «colegas_inmobiliarios»). */
  etiqueta?: string
}

const normal = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase()

/**
 * ¿El mensaje es la palabra de un anuncio? Sí si el mensaje es la palabra (con o sin espacios, tildes o mayúsculas: «2 am», «Diagnóstico»), o
 * si es un mensaje corto (hasta 60 letras, como el texto que Meta escribe por la persona) que la trae como palabra suelta. Un mensaje largo
 * nunca se toma por una palabra de anuncio.
 */
export function detectarPalabra(texto: string, lista: PalabraAnuncio[], o: { enFrase?: boolean } = {}): PalabraAnuncio | null {
  const t = normal(String(texto || '')).trim()
  if (!t || !lista?.length) return null
  const compacto = t.replace(/[^A-Z0-9]/g, '')
  const exacta = lista.find((p) => normal(p.palabra).replace(/[^A-Z0-9]/g, '') === compacto)
  if (exacta) return exacta
  // Dentro de una frase solo cuenta en el primer mensaje o si viene de un anuncio: «me interesa el ebook» a mitad de una conversación
  // no es la palabra de un anuncio (REELS, EBOOK, FICHAS… son palabras comunes).
  if (o.enFrase === false || t.length > 60) return null
  const palabras = new Set(t.split(/[^A-Z0-9]+/).filter(Boolean))
  return lista.find((p) => palabras.has(normal(p.palabra).replace(/[^A-Z0-9]/g, ''))) || null
}

export const etiquetaPalabra = (p: Pick<PalabraAnuncio, 'palabra'>) => `palabra:${normal(p.palabra).replace(/[^A-Z0-9]/g, '')}`

/** Etiquetas que deja el anuncio en la ficha del lead (sin repetir las que ya tiene). */
export function etiquetasDePalabra(p: PalabraAnuncio, actuales: string[] | null | undefined): string[] {
  const t = new Set(actuales || [])
  t.add('aiuda'); t.add(etiquetaPalabra(p))
  if (p.tipo === 'curso') t.add('academy')
  if (p.etiqueta) t.add(p.etiqueta)
  return [...t]
}

/** Palabras que ya trae el lead en sus etiquetas (para volver a darle su enlace si lo pide). */
export const palabrasDelLead = (tags: string[] | null | undefined, lista: PalabraAnuncio[]) =>
  lista.filter((p) => (tags || []).includes(etiquetaPalabra(p)))

/** $2.500 · $190 · $379,99 (formato de Ecuador, sin depender del idioma del servidor). */
export function dinero(n: number) {
  const [e, d] = n.toFixed(2).split('.')
  return `$${e.replace(/\B(?=(\d{3})+(?!\d))/g, '.')}${d === '00' ? '' : `,${d}`}`
}

/**
 * Respuesta fija (sin IA) al mensaje con la palabra: el regalo con su enlace y la primera pregunta del setter. Para un producto, el precio
 * sale del catálogo (`precio`); si no hay precio publicado, no se dice ninguno.
 */
export interface PrecioCatalogo { nombre: string; setup: number; mensual: number; unitario?: number | null; promo?: number | null }

/** «Precio publicado: …» con lo que dice el catálogo; sin precio publicado, nada. */
export function lineaPrecio(pr: PrecioCatalogo | null | undefined): string {
  if (!pr) return ''
  if (pr.setup || pr.mensual) return `Precio publicado: ${[pr.setup ? `implementación ${dinero(pr.setup)}` : '', pr.mensual ? `${dinero(pr.mensual)} al mes` : ''].filter(Boolean).join(' + ')}.`
  if (pr.promo && pr.unitario && pr.promo < pr.unitario) return `Precio publicado: ${dinero(pr.promo)} de promoción (normal ${dinero(pr.unitario)}).`
  const unico = pr.promo || pr.unitario
  return unico ? `Precio publicado: ${dinero(unico)}.` : ''
}

export function respuestaPalabra(p: PalabraAnuncio, o: { nombre?: string; precio?: PrecioCatalogo | null }): string {
  const hola = `¡Hola${o.nombre ? `, ${o.nombre}` : ''}!`
  const pregunta = '¿A qué se dedica tu negocio y qué te gustaría resolver con IA?'
  if (p.tipo === 'producto') {
    const precio = lineaPrecio(o.precio)
    const diag = p.diagnostico_url ? `\nAntes de decidir, te regalamos ${p.diagnostico_titulo || 'un diagnóstico gratis de tu negocio'}: ${p.diagnostico_url}` : ''
    const enlace = p.pago ? `Aquí pides y pagas ${p.titulo} en línea: ${p.url}` : `Aquí tienes la ficha de ${o.precio?.nombre || p.titulo}: ${p.url}`
    return `${hola} ${enlace}${precio ? `\n${precio}` : ''}${diag}\n\n${pregunta}`
  }
  return `${hola} Aquí tienes tu regalo, ${p.titulo}: ${p.url}\n\n${pregunta}`
}
