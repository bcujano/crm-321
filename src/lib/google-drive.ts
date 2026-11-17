import { google } from 'googleapis'

// Lectura de Drive con la misma cuenta de servicio del CRM (GOOGLE_SERVICE_ACCOUNT_EMAIL). Solo lee carpetas que el dueño compartió
// con esa cuenta (Byron, 2026-10-26: «compartir carpeta listo» — fotos para las portadas de los reels).
function auth() {
  const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL
  let key = (process.env.GOOGLE_PRIVATE_KEY || '').trim()
  if (!email || !key) throw new Error('Google Drive no configurado. Faltan GOOGLE_SERVICE_ACCOUNT_EMAIL o GOOGLE_PRIVATE_KEY.')
  if ((key.startsWith('"') && key.endsWith('"')) || (key.startsWith("'") && key.endsWith("'"))) key = key.slice(1, -1)
  key = key.replace(/\\n/g, '\n')
  if (!key.includes('-----BEGIN')) {
    const d = Buffer.from(key, 'base64').toString('utf-8')
    if (d.includes('-----BEGIN')) key = d
  }
  return new google.auth.JWT({ email, key, scopes: ['https://www.googleapis.com/auth/drive.readonly'] })
}

export interface ArchivoDrive { id: string; nombre: string; mime: string; carpeta: string; bytes: number }

/** Saca el id de una carpeta de un enlace de Drive (o lo devuelve tal cual si ya es un id). */
export function idCarpeta(enlace: string): string | null {
  const m = enlace.match(/folders\/([\w-]{10,})/) || enlace.match(/[?&]id=([\w-]{10,})/)
  if (m) return m[1]
  return /^[\w-]{10,}$/.test(enlace.trim()) ? enlace.trim() : null
}

/** Todas las imágenes de una carpeta y sus subcarpetas (con el nombre de la subcarpeta para etiquetarlas). */
export async function imagenesDeCarpeta(id: string, carpeta = '', profundidad = 0): Promise<ArchivoDrive[]> {
  const drive = google.drive({ version: 'v3', auth: auth() })
  const salida: ArchivoDrive[] = []
  let pageToken: string | undefined
  do {
    const r = await drive.files.list({ q: `'${id}' in parents and trashed = false`, fields: 'nextPageToken, files(id,name,mimeType,size)', pageSize: 200, pageToken })
    for (const f of r.data.files || []) {
      if (f.mimeType === 'application/vnd.google-apps.folder' && profundidad < 3) salida.push(...await imagenesDeCarpeta(f.id!, f.name || carpeta, profundidad + 1))
      else if (/^image\/(jpeg|png|webp)$/.test(f.mimeType || '')) salida.push({ id: f.id!, nombre: f.name || f.id!, mime: f.mimeType!, carpeta, bytes: Number(f.size || 0) })
    }
    pageToken = r.data.nextPageToken || undefined
  } while (pageToken)
  return salida
}

/** Banco de material propio (2026-11-11): los archivos procesados viven en Drive (`Material 321/_procesado`), no en Supabase.
 *  Busca el archivo por su nombre (único: lleva la huella) entre lo que la cuenta de servicio puede leer y lo pide a Drive tal cual,
 *  con el rango que pida el navegador (los videos se adelantan sin bajarlos enteros). null si no existe o la carpeta no está compartida. */
export async function flujoPorNombre(nombre: string, rango?: string | null): Promise<Response | null> {
  const a = auth()
  const drive = google.drive({ version: 'v3', auth: a })
  const r = await drive.files.list({ q: `name = '${nombre.replace(/['\\]/g, '')}' and trashed = false`, fields: 'files(id)', pageSize: 1 })
  const id = r.data.files?.[0]?.id
  if (!id) return null
  const { token } = await a.getAccessToken()
  return fetch(`https://www.googleapis.com/drive/v3/files/${id}?alt=media`, { headers: { Authorization: `Bearer ${token}`, ...(rango ? { Range: rango } : {}) } })
}

export async function descargar(id: string): Promise<Buffer> {
  const drive = google.drive({ version: 'v3', auth: auth() })
  const r = await drive.files.get({ fileId: id, alt: 'media' }, { responseType: 'arraybuffer' })
  return Buffer.from(r.data as ArrayBuffer)
}
