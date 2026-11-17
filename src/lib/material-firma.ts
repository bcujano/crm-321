// Banco de material propio (2026-11-11): los archivos viven en Drive y el CRM los entrega por /api/marketing/estudio/material/archivo.
// Una etiqueta <img> o <video> no puede mandar la sesión, así que el servidor firma cada enlace al listarlos (vence en 1-2 días;
// el vencimiento se redondea al día para que el navegador guarde la foto en caché).
import { createHash, createHmac, timingSafeEqual } from 'crypto'

export const PROXY_MATERIAL = '/api/marketing/estudio/material/archivo?a='
const secreto = () => createHash('sha256').update(`material-propio:${process.env.SUPABASE_SERVICE_ROLE_KEY || ''}`).digest()
const firma = (texto: string) => createHmac('sha256', secreto()).update(texto).digest('base64url')

export function firmarUrlMaterial(url: string, ahora = Date.now()): string {
  if (!url.startsWith(PROXY_MATERIAL)) return url
  const a = decodeURIComponent(url.slice(PROXY_MATERIAL.length).split('&')[0])
  const vence = (Math.floor(ahora / 86400000) + 2) * 86400
  return `${PROXY_MATERIAL}${encodeURIComponent(a)}&v=${vence}&f=${firma(`${a}.${vence}`)}`
}

export function firmaMaterialValida(a: string, vence: string | null, f: string | null, ahora = Date.now()): boolean {
  if (!vence || !f || !/^\d+$/.test(vence) || Number(vence) * 1000 < ahora) return false
  const esperada = Buffer.from(firma(`${a}.${vence}`))
  const dada = Buffer.from(f)
  return esperada.length === dada.length && timingSafeEqual(esperada, dada)
}

/** Firma todas las URL del banco dentro de una fila de estudio_biblioteca (preview_url y contenido.url*). */
export function firmarFilaMaterial<T extends { preview_url?: string | null; contenido?: unknown }>(fila: T, ahora = Date.now()): T {
  const c = { ...((fila.contenido as Record<string, unknown>) || {}) }
  for (const k of ['url', 'url_clip', 'url_vertical', 'url_horizontal']) if (typeof c[k] === 'string') c[k] = firmarUrlMaterial(c[k] as string, ahora)
  return { ...fila, preview_url: fila.preview_url ? firmarUrlMaterial(fila.preview_url, ahora) : fila.preview_url, contenido: c }
}
