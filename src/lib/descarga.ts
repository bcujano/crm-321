// Descargar lo que genera el sistema (reels, imágenes, carruseles, creativos). Una sola pieza se baja tal cual; varias (un carrusel) en un ZIP.
// Primero se pide el archivo directo al almacenamiento; si el navegador lo bloquea (CORS), se pide por la ruta del sistema, que solo
// acepta direcciones del almacenamiento de la empresa. Todo ocurre en el navegador: no pasa por el servidor salvo en ese respaldo.
import { getAuthHeaders } from '@/lib/auth-context'
import { crearZip } from '@/lib/zip'

const EXT_POR_MIME: Record<string, string> = { 'video/mp4': 'mp4', 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'audio/mpeg': 'mp3', 'audio/wav': 'wav', 'application/pdf': 'pdf' }

/** Nombre apto para archivo: sin tildes raras, sin símbolos, corto. */
export function nombreSeguro(texto: string, defecto = 'pieza'): string {
  const n = (texto || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60)
  return n || defecto
}

export function extensionDe(url: string, mime?: string): string {
  const deUrl = /\.([a-z0-9]{2,4})(?:[?#]|$)/i.exec(url.split('?')[0] + '?')?.[1]?.toLowerCase()
  if (deUrl && ['mp4', 'jpg', 'jpeg', 'png', 'webp', 'mp3', 'wav', 'pdf'].includes(deUrl)) return deUrl === 'jpeg' ? 'jpg' : deUrl
  return (mime && EXT_POR_MIME[mime.split(';')[0]]) || 'bin'
}

async function traer(url: string): Promise<{ datos: Uint8Array; mime: string }> {
  let res: Response | null = null
  try { res = await fetch(url) } catch { res = null }   // CORS o red: se prueba por el sistema
  if (!res || !res.ok) {
    res = await fetch(`/api/marketing/descargar?url=${encodeURIComponent(url)}`, { headers: await getAuthHeaders() })
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'No se pudo bajar el archivo')
  }
  return { datos: new Uint8Array(await res.arrayBuffer()), mime: res.headers.get('content-type') || '' }
}

function guardar(datos: Uint8Array, nombre: string, mime: string) {
  const enlace = document.createElement('a')
  enlace.href = URL.createObjectURL(new Blob([datos as BlobPart], { type: mime || 'application/octet-stream' }))
  enlace.download = nombre
  document.body.appendChild(enlace)
  enlace.click()
  enlace.remove()
  setTimeout(() => URL.revokeObjectURL(enlace.href), 30_000)
}

export type ArchivoDescarga = string | { url: string; nombre: string }
const urlDe = (a: ArchivoDescarga) => (typeof a === 'string' ? a : a.url)
export const esVideoUrl = (u: string) => /\.(mp4|mov|webm)(\?|$)/i.test(u)

const NOMBRE_PORTADA: Record<string, string> = { foto: 'con-tu-foto', editada: 'editada', estilo: 'del-estilo' }

/** Todo lo que se baja de una pieza: sus archivos y, si es un reel con portadas, el video y cada portada (todo en un ZIP). */
export function mediosDePieza(p: { media_urls?: string[] | null; generacion?: unknown }): ArchivoDescarga[] {
  const medios = (p.media_urls || []).filter(Boolean)
  const portadas = ((p.generacion as { estudio?: { portadas?: { tipo?: string; url?: string }[] } } | null | undefined)?.estudio?.portadas || []).filter((x) => x?.url)
  if (!medios.length || !portadas.length || !esVideoUrl(medios[0])) return medios
  const vistas = new Set<string>(medios)
  const extra: ArchivoDescarga[] = []
  for (const x of portadas) {
    if (vistas.has(x.url!)) continue
    vistas.add(x.url!)
    extra.push({ url: x.url!, nombre: `portada-${NOMBRE_PORTADA[x.tipo || ''] || (x.tipo ? nombreSeguro(x.tipo) : extra.length + 1)}` })
  }
  return [{ url: medios[0], nombre: 'reel' }, ...medios.slice(1), ...extra]
}

/** Baja una pieza: un archivo tal cual, o varios en un ZIP (`base` = nombre sin extensión). */
export async function descargarMedios(items: ArchivoDescarga[], base: string): Promise<void> {
  const lista = items.filter((a) => a && urlDe(a))
  if (!lista.length) throw new Error('Esta pieza todavía no tiene archivos')
  const nombre = nombreSeguro(base)
  if (lista.length === 1) {
    const u = urlDe(lista[0])
    const { datos, mime } = await traer(u)
    return guardar(datos, `${nombre}.${extensionDe(u, mime)}`, mime)
  }
  const baja = await Promise.all(lista.map((a) => traer(urlDe(a))))
  const archivos = baja.map((b, i) => {
    const a = lista[i], u = urlDe(a)
    const propio = typeof a === 'string' ? '' : nombreSeguro(a.nombre, '')
    return { nombre: `${propio || `${nombre}-${String(i + 1).padStart(2, '0')}`}.${extensionDe(u, b.mime)}`, datos: b.datos }
  })
  guardar(crearZip(archivos), `${nombre}.zip`, 'application/zip')
}
