// Cambia en el BORRADOR del sitio cada foto que tenga versión HD (public/sitio/fotos/hd/, hecha con upscale.py) por esa versión.
// No publica. Solo toca URLs de crm.321archlab.com/{proyectos|pagina}/… y solo si la HD responde 200 en producción.
// Uso: node --env-file=.env.local scripts/sitio/fotos-hd.mjs
import { readdirSync } from 'node:fs'
const U = process.env.NEXT_PUBLIC_SUPABASE_URL, K = process.env.SUPABASE_SERVICE_ROLE_KEY
const H = { apikey: K, Authorization: `Bearer ${K}`, 'Content-Type': 'application/json', Prefer: 'return=representation' }
const EMP = '00000000-0000-0000-0000-000000000321'
const C = 'https://crm.321archlab.com/'
const hechas = new Set(readdirSync(new URL('../../public/sitio/fotos/hd/', import.meta.url)))
const [fila] = await (await fetch(`${U}/rest/v1/sitio_empresa?empresa_id=eq.${EMP}&select=borrador`, { headers: H })).json()

const cambios = []
const vivo = new Map()
const aHd = async (url) => {
  const m = typeof url === 'string' && url.match(/^https:\/\/crm\.321archlab\.com\/((?:proyectos|pagina)\/.+)\.[a-z]+$/i)
  if (!m) return url
  const nombre = m[1].replace(/\//g, '__') + '.webp'
  if (!hechas.has(nombre)) return url
  const nueva = C + 'sitio/fotos/hd/' + nombre
  if (!vivo.has(nueva)) vivo.set(nueva, (await fetch(nueva, { method: 'HEAD' })).ok)
  if (!vivo.get(nueva)) return url
  cambios.push(`${m[1]} → hd`)
  return nueva
}
const recorrer = async (v) => {
  if (Array.isArray(v)) return Promise.all(v.map(recorrer))
  if (v && typeof v === 'object') return Object.fromEntries(await Promise.all(Object.entries(v).map(async ([k, x]) => [k, await recorrer(x)])))
  return aHd(v)
}
const b = await recorrer(fila.borrador)
const sinSubir = [...vivo].filter(([, ok]) => !ok).map(([u]) => u)
if (sinSubir.length) console.log('HD aún no desplegadas (se dejan como estaban):', sinSubir.join(', '))
if (!cambios.length) { console.log('nada que cambiar'); process.exit(0) }
const r = await fetch(`${U}/rest/v1/sitio_empresa?empresa_id=eq.${EMP}`, { method: 'PATCH', headers: H, body: JSON.stringify({ borrador: b, updated_at: new Date().toISOString() }) })
const [d] = await r.json()
console.log(r.ok ? 'ok' : 'ERROR', cambios.length, 'fotos a HD ·', [...new Set(cambios)].join(' · '), '· publicado:', d?.publicado)
