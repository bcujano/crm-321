// Subir un archivo desde el dispositivo (celular, PC, tableta) al almacenamiento del CRM (dueño, 2026-12-05: «en clipping, yapping… ahora solo recibe urls»).
// Hasta 50 MB va directo al Storage; más grande (un video largo, una toma del celular) va directo a R2 con una dirección firmada, hasta 2 GB.
// Nada pasa por el servidor del CRM: solo se pide la firma. Devuelve la dirección pública que el estudio usa para bajarlo.
import { acaFetch } from '@/lib/academy/cliente'
import { supabase } from '@/lib/supabase'

/** Error ya explicado (qué falló en R2 y qué hacer): se muestra tal cual. */
export class ErrorSubida extends Error {}
export interface ArchivoSubido { url: string; nombre: string; clase: string; bytes: number }
interface Firma { modo?: 'r2'; path: string; token?: string; bucket?: string; url_subida?: string; url_publica: string; clase: string }

const MIME_POR_EXTENSION: Record<string, string> = { mp4: 'video/mp4', mov: 'video/quicktime', m4v: 'video/mp4', webm: 'video/webm', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', heic: 'image/heic', heif: 'image/heif' }
/** El tipo del archivo: el que dice el navegador o, si viene vacío (pasa con .mov y .heic en algunos equipos), el de su extensión. */
export const mimeDe = (f: File) => f.type || MIME_POR_EXTENSION[f.name.split('.').pop()?.toLowerCase() || ''] || 'application/octet-stream'

function putConProgreso(url: string, f: File, mime: string, alProgreso?: (pct: number) => void): Promise<void> {
  return new Promise((ok, mal) => {
    const x = new XMLHttpRequest()
    x.open('PUT', url)
    x.setRequestHeader('Content-Type', mime)
    x.upload.onprogress = (e) => { if (e.lengthComputable) alProgreso?.(Math.round((e.loaded / e.total) * 100)) }
    x.onload = () => (x.status >= 200 && x.status < 300 ? ok() : mal(new Error(`El almacenamiento respondió ${x.status}`)))
    x.onerror = () => mal(new Error('No se pudo subir el archivo grande. Revisa tu conexión; si pasa siempre, falta permitir las subidas desde el CRM en el almacenamiento R2 (CORS).'))
    x.send(f)
  })
}

interface PruebaR2 { ok: boolean; causa?: string; detalle?: string; origen?: string; bucket?: string; firma?: { status?: number; cuerpo?: string; error?: string }; cors?: { status?: number; permite_origen?: string | null; permite_metodos?: string | null; permite_cabeceras?: string | null; error?: string } }
/** Si el PUT directo a R2 falla, el servidor prueba la firma y el CORS y se dice cuál de los dos falló (el navegador solo ve «error de red»). */
async function explicarFallaR2(e: Error): Promise<string> {
  try {
    const r = await acaFetch<PruebaR2>('/api/marketing/estudio', { body: { accion: 'probar_r2', origen: typeof window !== 'undefined' ? window.location.origin : undefined } })
    if (r.causa === 'sin_r2') return r.detalle || e.message
    if (r.firma?.error || (r.firma?.status && r.firma.status >= 300)) return `R2 rechazó la subida (código ${r.firma.status ?? 'sin respuesta'}): ${r.firma.cuerpo || r.firma.error || ''}. Revisa la llave de R2 del servidor.`.trim()
    if (!r.cors || r.cors.error || !r.cors.permite_origen) return `Falta configurar CORS: en Cloudflare → R2 → el bucket «${r.bucket}» → Settings → CORS, agrega el origen ${r.origen} con el método PUT (y cabeceras *). Con ese origen R2 no respondió el visto bueno de CORS.`
    return `R2 acepta la firma y el origen (${r.origen}), pero el navegador no pudo subir: ${e.message}`
  } catch { return e.message }
}

export async function subirArchivo(f: File, alProgreso?: (pct: number) => void, temporal = false): Promise<ArchivoSubido> {
  const mime = mimeDe(f)
  const firma = await acaFetch<Firma>('/api/marketing/estudio', { body: { accion: 'firmar', nombre: f.name, mime, bytes: f.size, temporal } })
  if (firma.modo === 'r2' && firma.url_subida) {
    try { await putConProgreso(firma.url_subida, f, mime, alProgreso) }
    catch (e) { throw new ErrorSubida(await explicarFallaR2(e as Error)) }
  }
  else {
    alProgreso?.(5)
    const { error } = await supabase.storage.from(firma.bucket!).uploadToSignedUrl(firma.path, firma.token!, f, { contentType: mime })
    if (error) throw new Error(error.message)
    alProgreso?.(100)
  }
  return { url: firma.url_publica, nombre: f.name, clase: firma.clase, bytes: f.size }
}

export const pesoLegible = (b: number) => (b >= 1e9 ? `${(b / 1e9).toFixed(1)} GB` : `${Math.max(1, Math.round(b / 1e6))} MB`)
