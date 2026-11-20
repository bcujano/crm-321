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
    para: 'Si no programas, usas ChatGPT o Claude (la versión gratis sirve) y quieres el video terminado sin instalar nada.',
    necesitas: ['Computadora con Chrome o Edge actualizados', 'ChatGPT o Claude, gratis o pagado', 'Los datos de la propiedad (y sus fotos, si quieres)', 'Tu voz (micrófono) o un audio hecho con IA'],
    sale: 'Tu IA investiga la zona y escribe el guion con nuestras instrucciones. El armador hace el reel con motion graphics (plano animado, recorrido, cifras o comparativa) o con tus fotos, y lo descarga en segundos.',
    limites: 'Un reel a la vez, 4 estilos animados y 3 de fotos. La voz es la tuya o un audio que subes.',
    archivo: 'reels-inmo-ia-computadora.zip',
  },
  b: {
    letra: 'B', nombre: 'Skill para Claude Code',
    para: 'Si ya pagas Claude Pro o superior y usas Claude Code (la pestaña Code de la app de Claude o la terminal).',
    necesitas: ['Claude Pro o superior con Claude Code', 'Computadora con Windows o Mac', 'Las fotos de la propiedad'],
    sale: 'Le pides el reel a Claude: investiga la zona, te propone el guion, pone voz gratis (o la tuya) y lo renderiza con motion graphics en HyperFrames (plano animado, recorrido, cifras o comparativa) o con tus fotos.',
    limites: 'Un reel a la vez, 4 estilos animados y 3 de fotos. Claude instala lo que falte (Node.js, ffmpeg) en tu computadora, con tu permiso.',
    archivo: 'reels-inmo-ia-claude-code.zip',
  },
}

export const esVersionKit = (v: unknown): v is VersionKit => v === 'a' || v === 'b'
/** Versión ya elegida en la compra (se guarda en `detalle.version_kit` y no cambia). */
export const versionElegida = (detalle: unknown): VersionKit | null => {
  const v = (detalle as { version_kit?: unknown } | null)?.version_kit
  return esVersionKit(v) ? v : null
}
