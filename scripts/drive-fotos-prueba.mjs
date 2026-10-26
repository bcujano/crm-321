// Prueba de solo lectura: ¿la cuenta de servicio del CRM ve la carpeta de fotos de Byron en Drive? Lista subcarpetas e imágenes.
// Uso: node --env-file=.env.local scripts/drive-fotos-prueba.mjs <id-de-carpeta>
import { google } from 'googleapis'

const carpeta = process.argv[2]
const auth = new google.auth.JWT({
  email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
  key: (process.env.GOOGLE_PRIVATE_KEY || '').replace(/\\n/g, '\n'),
  scopes: ['https://www.googleapis.com/auth/drive.readonly'],
})
const drive = google.drive({ version: 'v3', auth })

async function listar(id, ruta) {
  const r = await drive.files.list({ q: `'${id}' in parents and trashed = false`, fields: 'files(id,name,mimeType,size,imageMediaMetadata(width,height))', pageSize: 200 })
  for (const f of r.data.files || []) {
    if (f.mimeType === 'application/vnd.google-apps.folder') await listar(f.id, `${ruta}/${f.name}`)
    else console.log(`${ruta}/${f.name}`, f.mimeType, f.size, f.imageMediaMetadata ? `${f.imageMediaMetadata.width}x${f.imageMediaMetadata.height}` : '')
  }
}
listar(carpeta, '').catch((e) => { console.error('ERROR', e.code || '', e.message); process.exit(1) })
