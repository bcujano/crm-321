// Kit «Reels Inmo IA» (doc: docs/handoff/comercial.md, 2026-11-19). Se vende como compra suelta de AiUDA (catalogo_aiuda, KIT_REELS_INMO).
// Byron (19-nov): dos versiones; «que el usuario elija cuál le conviene. Una sola vez. No puede tener las dos». La persona paga, elige,
// confirma y recién ahí recibe el ZIP de esa versión. Este archivo no importa nada del servidor: lo usa también la página.

export const KIT_REELS = 'KIT_REELS_INMO'
export type VersionKit = 'a' | 'b'

export interface InfoVersion {
  letra: 'A' | 'B'; nombre: string; para: string; necesitas: string[]; sale: string; limites: string; archivo: string
}

export const VERSIONES_KIT: Record<VersionKit, InfoVersion> = {
  a: {
    letra: 'A', nombre: 'En tu computadora, con doble clic',
    para: 'Si no programas y quieres armar el reel en un solo archivo que abres con doble clic, con tu Claude (plan o llave) y la voz de Gemini.',
    necesitas: ['Computadora con Chrome o Edge actualizados', 'Tu plan de Claude.ai (Pro o Max) o una llave de la API de Anthropic', 'Una llave de Google (gratis) para la voz de Gemini', 'Los datos de la propiedad y sus fotos'],
    sale: 'Tu Claude (Opus o Sonnet, el que elijas) escribe el guion con el director: gancho, escenas, cámara, transiciones y sonidos. El armador dibuja una sola toma con foto en movimiento, plano animado, cifras y comparativa, con voz de Gemini, música y efectos, y descarga un MP4 vertical 1080 × 1920.',
    limites: 'Un reel a la vez. Con el plan de Claude.ai copias y pegas el guion; con llave de API se genera dentro del armador. Las cuentas de Claude y de Google son tuyas.',
    archivo: 'reels-inmo-ia-computadora.zip',
  },
  b: {
    letra: 'B', nombre: 'Skill para Claude Code',
    para: 'Si ya pagas Claude Pro o superior y usas Claude Code (la pestaña Code de la app de Claude o la terminal): lo hace todo tu Claude, con tu plan.',
    necesitas: ['Claude Pro o superior con Claude Code', 'Computadora con Windows o Mac', 'Una llave de Google (gratis) para la voz de Gemini', 'Las fotos de la propiedad'],
    sale: 'Le pides el reel a Claude: investiga la zona con fuentes, el director (Opus o Sonnet, el que elijas) escribe el guion, graba la voz con tu llave de Gemini, suma música y efectos, renderiza con HyperFrames y revisa los cuadros. Entrega un MP4 vertical 1080 × 1920 y el texto para publicar.',
    limites: 'Un reel a la vez. Claude instala lo que falte (Node.js, ffmpeg, Python) con tu permiso. Las cuentas de Claude y de Google son tuyas.',
    archivo: 'reels-inmo-ia-claude-code.zip',
  },
}

export const esVersionKit = (v: unknown): v is VersionKit => v === 'a' || v === 'b'
/** Versión ya elegida en la compra (se guarda en `detalle.version_kit` y no cambia). */
export const versionElegida = (detalle: unknown): VersionKit | null => {
  const v = (detalle as { version_kit?: unknown } | null)?.version_kit
  return esVersionKit(v) ? v : null
}
