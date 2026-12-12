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
    letra: 'A', nombre: 'Armador en tu navegador (con puente a tu Claude)',
    para: 'Si prefieres un programa con pantallas: llenas los datos, eliges un estilo y el armador hace todo, con tu Claude (Opus) y tu voz de Gemini. Se abre con doble clic y se conecta a tu plan de Claude en un clic.',
    necesitas: ['Chrome o Edge actualizados', 'Tu plan de Claude con Claude Code (un clic), o tu llave de Anthropic, o claude.ai con copiar y pegar', 'Una llave de Google (gratis) para la voz de Gemini', 'Tus fotos y los datos de la propiedad'],
    sale: 'Opus escribe el guion y anima cada plano a mano con los tiempos exactos de la voz; el armador graba la voz de Gemini, mezcla música y efectos, revisa solo el texto cortado y los tramos quietos, y descarga un MP4 vertical 1080 × 1920 con subtítulos sincronizados. Trae 4 estilos y un instalador tipo skill.',
    limites: 'Un reel a la vez. Fotos como base (el video como base está en la versión Estudio). Las cuentas de Claude y de Google son tuyas.',
    archivo: 'reels-inmo-armador.zip',
  },
  b: {
    letra: 'B', nombre: 'Estudio: carpeta para tu agente de IA',
    para: 'Si usas Claude Code, Codex u otro agente con consola: una carpeta (SKILL.md y AGENTS.md) que tu agente sigue de punta a punta, con fotos y videos tuyos como base y la posibilidad de crear tu propio estilo.',
    necesitas: ['Claude Pro o Max con Claude Code (Opus), o un agente con consola que lea SKILL.md/AGENTS.md', 'Windows o Mac, Chrome', 'Una llave de Google (gratis) para la voz de Gemini', 'Tus fotos o videos y los datos de la propiedad'],
    sale: 'El agente (Opus) investiga la zona con fuentes, escribe la historia y el guion, graba la voz de Gemini, escribe el reel a mano plano por plano, mezcla música y efectos con los cortes, lo revisa cuadro por cuadro y entrega un MP4 vertical 1080 × 1920, el texto para publicar y la nota de revisión. Trae 4 estilos, ejemplo completo e instalador con prueba.',
    limites: 'Un reel a la vez. El agente instala lo que falte (Node.js, ffmpeg, Python) con tu permiso. Las cuentas de Claude y de Google son tuyas.',
    archivo: 'reels-inmo-estudio.zip',
  },
}

export const esVersionKit = (v: unknown): v is VersionKit => v === 'a' || v === 'b'
/** Versión ya elegida en la compra (se guarda en `detalle.version_kit` y no cambia). */
export const versionElegida = (detalle: unknown): VersionKit | null => {
  const v = (detalle as { version_kit?: unknown } | null)?.version_kit
  return esVersionKit(v) ? v : null
}
