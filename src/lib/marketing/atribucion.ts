// Atribución de contenido orgánico (Byron, 2026-11-02: «las redes tienen que ser una fuente de dólares medible»): cada pieza lleva un código
// corto y estable (R-4F7K reel · C-… carrusel · Q-… post). El código viaja en el mensaje de WhatsApp «(Ref: R-4F7K)» o en el enlace
// (`utm_content`) y el lead guarda la PRIMERA pieza que lo trajo. Plan: docs/handoff/marketing-atribucion-plan.md.
// No toca el anuncio de Meta (`anuncio_id`, solo números): un lead puede venir de un anuncio y haber visto antes un reel.

export const PREFIJOS_PIEZA = { reel: 'R', carrusel: 'C', post: 'Q' } as const
export type TipoPieza = keyof typeof PREFIJOS_PIEZA
export type ViaPieza = 'codigo_whatsapp' | 'enlace' | 'palabra_clave'

// Sin 0/O/1/I/L: el cliente puede tener que leerlo o copiarlo.
const ALFABETO = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'
const FORMA = /^[RCQ]-[2-9A-HJKMNP-Z]{4}$/

export const esCodigoPieza = (c: unknown): c is string => typeof c === 'string' && FORMA.test(c)

/** Código nuevo que no esté en `usados`. Con 31⁴ ≈ 923 mil combinaciones por tipo, los choques son raros; si pasan, se reintenta. */
export function generarCodigo(tipo: TipoPieza, usados: Iterable<string> = [], azar: () => number = Math.random): string {
  const ocupados = new Set(usados)
  for (let i = 0; i < 50; i++) {
    let s = ''
    for (let k = 0; k < 4; k++) s += ALFABETO[Math.floor(azar() * ALFABETO.length)]
    const c = `${PREFIJOS_PIEZA[tipo]}-${s}`
    if (!ocupados.has(c)) return c
  }
  throw new Error('No se pudo generar un código de pieza libre')
}

/** El código de pieza dentro de un texto («Hola… (Ref: R-4F7K)»). Ignora las referencias de páginas (P-slug-origen, L-…, ACA-…). */
export function extraerCodigo(texto: unknown): string | null {
  const m = /(?<![A-Z0-9-])([RCQ]-[2-9A-HJKMNP-Z]{4})(?![A-Z0-9-])/i.exec(String(texto ?? ''))
  const c = m?.[1].toUpperCase()
  return c && FORMA.test(c) ? c : null
}

/** Tipo de pieza según cómo la crea la fábrica. */
export const tipoDeParametros = (p: { motor_imagen?: unknown; tipo?: unknown }): TipoPieza =>
  p.motor_imagen === 'carrusel' || p.tipo === 'carrusel' ? 'carrusel' : p.tipo === 'post' ? 'post' : 'reel'

/** Enlace de la pieza con su código: WhatsApp lleva «(Ref: …)» en el texto; cualquier otro, las etiquetas utm. */
export function enlaceConCodigo(url: string, codigo: string, o: { marca?: string; red?: string; mensaje?: string } = {}): string {
  if (!esCodigoPieza(codigo)) return url
  try {
    const u = new URL(url)
    if (/(^|\.)wa\.me$/.test(u.hostname)) {
      const base = (o.mensaje || u.searchParams.get('text') || 'Hola, vi tu contenido y quiero información').replace(/\s*\(Ref: [^)]*\)\s*$/, '')
      u.search = `?text=${encodeURIComponent(`${base} (Ref: ${codigo})`)}`   // %20 y no «+»: WhatsApp lo lee igual en todos los celulares
    } else {
      u.searchParams.set('utm_source', o.red || 'instagram')
      u.searchParams.set('utm_medium', 'organico')
      if (o.marca) u.searchParams.set('utm_campaign', o.marca)
      u.searchParams.set('utm_content', codigo)
    }
    return u.toString()
  } catch { return url }
}

export interface PiezaDeLead { pieza_codigo: string; pieza_via: ViaPieza; pieza_at: string }

/** Lo que se guarda en el lead. Un código con forma rara se descarta (nunca se inventa un origen). */
export function normalizarPieza(codigo: unknown, via: ViaPieza, cuando: Date = new Date()): PiezaDeLead | null {
  const c = extraerCodigo(codigo)
  return c ? { pieza_codigo: c, pieza_via: via, pieza_at: cuando.toISOString() } : null
}
