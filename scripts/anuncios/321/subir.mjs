// Sube los creativos de pauta de 321 a Storage (bucket público ai-generated-ads) para que Meta los descargue por URL.
// Uso: node scripts/anuncios/321/subir.mjs scripts/anuncios/321/black-friday/salida campanas/anuncios-321/black-friday
// Lee las llaves de C:\dev\crm-321\.env.local (nunca se copian al repo). Imprime la URL pública de cada archivo.
import fs from 'fs'
import path from 'path'

const env = Object.fromEntries(
  fs.readFileSync(process.env.CRM_ENV || 'C:/dev/crm-321/.env.local', 'utf8').split(/\r?\n/)
    .filter((l) => l.includes('=') && !l.startsWith('#'))
    .map((l) => { const i = l.indexOf('='); return [l.slice(0, i), l.slice(i + 1).replace(/^"|"$/g, '')] }),
)
const [carpeta, destino] = process.argv.slice(2)
if (!carpeta || !destino) { console.error('uso: subir.mjs <carpeta> <destino>'); process.exit(1) }
const url = env.NEXT_PUBLIC_SUPABASE_URL
const key = env.SUPABASE_SERVICE_ROLE_KEY
for (const f of fs.readdirSync(carpeta).filter((x) => x.endsWith('.jpg') && !x.startsWith('_'))) {
  const ruta = `ai-generated-ads/${destino}/${f}`
  const r = await fetch(`${url}/storage/v1/object/${ruta}`, {
    method: 'POST',
    headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'image/jpeg', 'x-upsert': 'true', 'Cache-Control': 'no-cache' },
    body: fs.readFileSync(path.join(carpeta, f)),
  })
  console.log(r.ok ? 'ok' : `error ${r.status} ${await r.text()}`, `${url}/storage/v1/object/public/${ruta}`)
}
