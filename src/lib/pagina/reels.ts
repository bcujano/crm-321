// Los productos de la fábrica de reels (aiuda. INMO): su precio publicado es el final (Byron, 2026-12-30).
export const esReels = (codigo: string) => codigo === 'KIT_REELS_INMO' || codigo === 'PACK_REELS_5' || codigo.startsWith('REELS_')

/** Pixel de aiuda. INMO (el mismo de /sistema y /demo). Solo en el servidor: navegador y API de Conversiones usan este. */
export const pixelReels = () => process.env.INMO_PIXEL_ID || process.env.ACADEMY_PIXEL_ID || undefined
