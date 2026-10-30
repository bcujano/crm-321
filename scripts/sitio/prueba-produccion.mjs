// Prueba del panel «Sitio web» contra producción, sin navegador (el navegador de pruebas dispararía el Pixel).
// Crea un usuario temporal, pide su sesión por password grant, prueba la API y borra todo al terminar.
//   node --env-file=.env.local scripts/sitio/prueba-produccion.mjs
// No publica: «Publicar» cambia lo que verá el público y eso es decisión de Byron.
const U = process.env.NEXT_PUBLIC_SUPABASE_URL, K = process.env.SUPABASE_SERVICE_ROLE_KEY, A = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
const BASE = process.env.BASE || 'https://crm.321archlab.com'
const H = { apikey: K, Authorization: `Bearer ${K}`, 'Content-Type': 'application/json', Prefer: 'return=representation' }
let ok = 0, mal = 0
const ver = (n, c, extra = '') => { if (c) ok++; else mal++; console.log(c ? 'OK ' : 'MAL', n, extra) }

const email = `recorrido-${Date.now()}@prueba.invalid`, pass = 'Prueba-' + Math.random().toString(36).slice(2) + 'A1!'
const au = await (await fetch(`${U}/auth/v1/admin/users`, { method: 'POST', headers: H, body: JSON.stringify({ email, password: pass, email_confirm: true }) })).json()
let subido = null
try {
  const ag = await fetch(`${U}/rest/v1/agents`, { method: 'POST', headers: H, body: JSON.stringify({ auth_user_id: au.id, nombre: 'Recorrido temporal', email, role: 'superadmin', active: true, acceso_inmo: true }) })
  if (!ag.ok) throw new Error('agents ' + await ag.text())
  const tok = (await (await fetch(`${U}/auth/v1/token?grant_type=password`, { method: 'POST', headers: { apikey: A, 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: pass }) })).json()).access_token
  const api = async (body) => { const r = await fetch(`${BASE}/api/sitio`, { method: body ? 'POST' : 'GET', headers: { Authorization: `Bearer ${tok}`, ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined }); return { s: r.status, j: await r.json().catch(() => ({})) } }

  ver('sin sesión responde 401', (await fetch(`${BASE}/api/sitio`)).status === 401)
  const g = await api()
  ver('GET trae el sitio de 321', g.s === 200 && g.j.sitio?.borrador?.negocios?.items?.length === 8, `(${g.s})`)
  ver('trae «qué falta»', Array.isArray(g.j.falta) && g.j.falta.length > 0, `(${g.j.falta?.length})`)
  const antes = JSON.stringify(g.j.sitio.borrador)
  const s1 = await api({ accion: 'guardar', borrador: g.j.sitio.borrador })
  ver('guardar el mismo borrador no pierde nada', s1.s === 200 && JSON.stringify(s1.j.sitio.borrador) === antes)
  ver('guardar no publica', s1.j.sitio.publicado === false)
  const f = await api({ accion: 'foto_firmar', nombre: 'prueba.png', mime: 'image/png' })
  ver('firma la subida de una foto', f.s === 200 && !!f.j.token)
  if (f.j.token) {
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64')
    const up = await fetch(`${U}/storage/v1/object/upload/sign/${f.j.bucket}/${f.j.path}?token=${f.j.token}`, { method: 'PUT', headers: { 'Content-Type': 'image/png' }, body: png })
    subido = f.j.path
    ver('sube la foto con la URL firmada', up.ok, `(${up.status})`)
    ver('la foto se ve por su enlace público', (await fetch(f.j.url)).ok)
  }
  ver('rechaza un archivo que no es imagen', (await api({ accion: 'foto_firmar', nombre: 'x.exe', mime: 'application/x-msdownload' })).s === 400)
} finally {
  if (subido) await fetch(`${U}/storage/v1/object/academy-medios/${subido}`, { method: 'DELETE', headers: { apikey: K, Authorization: `Bearer ${K}` } })
  await fetch(`${U}/rest/v1/agents?auth_user_id=eq.${au.id}`, { method: 'DELETE', headers: H })
  await fetch(`${U}/auth/v1/admin/users/${au.id}`, { method: 'DELETE', headers: H })
  console.log('usuario temporal y foto de prueba borrados')
}
console.log(`\n${ok}/${ok + mal}`)
process.exit(mal ? 1 : 0)
