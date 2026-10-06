// Carga una imagen (logo o foto) y la incrusta en el SVG como data URI: el archivo queda autocontenido y se puede renderizar sin red.
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'

const MAX_BYTES = 12 * 1024 * 1024
const TIPOS: Record<string, string> = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp' }

/** Las fotos se reducen a 1080 px de ancho en JPEG: el SVG pasa de varios MB a unos 150 KB y la vista previa responde rápido. */
async function reducir(buf: Buffer): Promise<string> {
  const out = await sharp(buf).rotate().resize({ width: 1080, withoutEnlargement: true }).jpeg({ quality: 84, mozjpeg: true }).toBuffer()
  return `data:image/jpeg;base64,${out.toString('base64')}`
}

const hostPrivado = (h: string) => /^(localhost|127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|0\.|\[?::1)/i.test(h)

/** Devuelve la imagen como data URI. Rutas que empiezan por `/` salen de `public/`; las demás deben ser https públicas. */
export async function cargarImagen(url: string | undefined, opts: { foto?: boolean } = {}): Promise<string | null> {
  if (!url) return null
  try {
    if (url.startsWith('/')) {
      const ruta = path.join(process.cwd(), 'public', path.normalize(url).replace(/^([/\\])+/, ''))
      if (!ruta.startsWith(path.join(process.cwd(), 'public'))) return null
      const tipo = TIPOS[path.extname(ruta).toLowerCase()]
      if (!tipo || !fs.existsSync(ruta)) return null
      const bytes = fs.readFileSync(ruta)
      return opts.foto ? await reducir(bytes) : `data:${tipo};base64,${bytes.toString('base64')}`
    }
    const u = new URL(url)
    if (u.protocol !== 'https:' || hostPrivado(u.hostname)) return null
    const r = await fetch(u, { signal: AbortSignal.timeout(12000) })
    if (!r.ok) return null
    const tipo = (r.headers.get('content-type') || '').split(';')[0]
    if (!Object.values(TIPOS).includes(tipo)) return null
    const buf = Buffer.from(await r.arrayBuffer())
    if (buf.length > MAX_BYTES) return null
    return opts.foto ? await reducir(buf) : `data:${tipo};base64,${buf.toString('base64')}`
  } catch { return null }
}
