// Subida a Cloudflare R2 desde el CRM (2026-11-23, orden de dirección: los guardados de Instagram llenaron 685 MB del Storage gratis de
// Supabase; Byron decidió el 13-nov que lo pesado va en R2). Igual que el motor (postpro-321 motor/r2.py): firma S3 v4 sin librerías, llave
// `<bucket>/<ruta>` y dirección pública `${R2_PUBLIC_URL}/<bucket>/<ruta>`, comprobada con 200. En la base solo queda el enlace.
// Variables: R2_ENDPOINT, R2_BUCKET, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_PUBLIC_URL.
import { createHash, createHmac } from 'crypto'

const VARIABLES = ['R2_ENDPOINT', 'R2_BUCKET', 'R2_ACCESS_KEY_ID', 'R2_SECRET_ACCESS_KEY', 'R2_PUBLIC_URL'] as const
export const r2Configurado = () => VARIABLES.every((v) => !!process.env[v])

/** La dirección pública del bucket, aunque la variable se haya pegado sin «https://», entre comillas o con «/» al final. */
export const baseR2Publica = () => {
  const v = String(process.env.R2_PUBLIC_URL || '').replace(/[^\x21-\x7E]/g, '').replace(/^["']+|["']+$/g, '').replace(/\/+$/, '')   // sin espacios ni caracteres invisibles
  return v && !/^https?:\/\//i.test(v) ? `https://${v}` : v
}

const sha = (d: Buffer | string) => createHash('sha256').update(d).digest('hex')
const hmac = (k: Buffer | string, t: string) => createHmac('sha256', k).update(t).digest()
const codificar = (llave: string) => llave.split('/').map((p) => encodeURIComponent(p)).join('/')

/** Sube `datos` a `<bucket>/<ruta>` en R2 y devuelve la dirección pública (comprobada). Lanza error si falla. */
export async function subirR2(bucket: string, ruta: string, datos: Buffer, tipo: string): Promise<string> {
  if (!r2Configurado()) throw new Error('R2 no está configurado en el servidor')
  const e = process.env as Record<string, string>
  const endpoint = e.R2_ENDPOINT.replace(/\/$/, ''), llave = `${bucket}/${ruta.replace(/^\//, '')}`
  const camino = `/${e.R2_BUCKET}/${codificar(llave)}`
  const ahora = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')   // 20261123T120000Z
  const fecha = ahora.slice(0, 8), carga = sha(datos)
  const cab: Record<string, string> = { 'content-type': tipo, host: new URL(endpoint).host, 'x-amz-content-sha256': carga, 'x-amz-date': ahora }
  const nombres = Object.keys(cab).sort(), firmadas = nombres.join(';')
  const canonica = ['PUT', camino, '', nombres.map((k) => `${k}:${cab[k]}\n`).join(''), firmadas, carga].join('\n')
  const alcance = `${fecha}/auto/s3/aws4_request`
  const texto = ['AWS4-HMAC-SHA256', ahora, alcance, sha(canonica)].join('\n')
  const k = hmac(hmac(hmac(hmac(`AWS4${e.R2_SECRET_ACCESS_KEY}`, fecha), 'auto'), 's3'), 'aws4_request')
  const firma = createHmac('sha256', k).update(texto).digest('hex')
  const { host: _h, ...enviar } = cab
  const r = await fetch(endpoint + camino, { method: 'PUT', body: new Uint8Array(datos), signal: AbortSignal.timeout(120000),
    headers: { ...enviar, Authorization: `AWS4-HMAC-SHA256 Credential=${e.R2_ACCESS_KEY_ID}/${alcance}, SignedHeaders=${firmadas}, Signature=${firma}` } })
  if (!r.ok) throw new Error(`R2 respondió ${r.status}: ${(await r.text()).slice(0, 160)}`)
  const publica = `${baseR2Publica()}/${codificar(llave)}`
  const h = await fetch(publica, { method: 'HEAD', signal: AbortSignal.timeout(30000) })
  if (h.status !== 200) throw new Error(`R2 no sirve ${publica} después de subirlo (${h.status})`)
  return publica
}

/** Dirección para que el NAVEGADOR suba un archivo grande directo a R2 (PUT firmado, vale `expira` segundos) y la dirección pública que tendrá.
 *  El archivo no pasa por el servidor (Vercel limita el cuerpo a 4,5 MB). Requiere que el bucket permita PUT desde el dominio del CRM (CORS). */
export function firmarSubidaR2(bucket: string, ruta: string, expira = 3600, ahoraMs = Date.now()): { url_subida: string; url_publica: string } {
  if (!r2Configurado()) throw new Error('R2 no está configurado en el servidor')
  const e = process.env as Record<string, string>
  const endpoint = e.R2_ENDPOINT.replace(/\/$/, ''), llave = `${bucket}/${ruta.replace(/^\//, '')}`
  const camino = `/${e.R2_BUCKET}/${codificar(llave)}`
  const ahora = new Date(ahoraMs).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''), fecha = ahora.slice(0, 8)
  const alcance = `${fecha}/auto/s3/aws4_request`, host = new URL(endpoint).host
  const q: Record<string, string> = { 'X-Amz-Algorithm': 'AWS4-HMAC-SHA256', 'X-Amz-Credential': `${e.R2_ACCESS_KEY_ID}/${alcance}`, 'X-Amz-Date': ahora, 'X-Amz-Expires': String(expira), 'X-Amz-SignedHeaders': 'host' }
  const consulta = Object.keys(q).sort().map((k) => `${encodeURIComponent(k)}=${encodeURIComponent(q[k])}`).join('&')
  const canonica = ['PUT', camino, consulta, `host:${host}\n`, 'host', 'UNSIGNED-PAYLOAD'].join('\n')
  const texto = ['AWS4-HMAC-SHA256', ahora, alcance, sha(canonica)].join('\n')
  const k = hmac(hmac(hmac(hmac(`AWS4${e.R2_SECRET_ACCESS_KEY}`, fecha), 'auto'), 's3'), 'aws4_request')
  const firma = createHmac('sha256', k).update(texto).digest('hex')
  return { url_subida: `${endpoint}${camino}?${consulta}&X-Amz-Signature=${firma}`, url_publica: `${baseR2Publica()}/${codificar(llave)}` }
}
