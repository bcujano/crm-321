// Crea o borra un usuario temporal (superadmin con acceso a INMO y Academy) para recorrer las pantallas en el navegador.
//   node --env-file=.env.local scripts/academy-pruebas/usuario-temporal.mjs crear  <archivo-donde-guardar-credenciales>
//   node --env-file=.env.local scripts/academy-pruebas/usuario-temporal.mjs borrar <archivo-con-credenciales>
// Las credenciales NO se imprimen: quedan solo en el archivo (que se borra con «borrar»).
import { readFileSync, writeFileSync, unlinkSync } from 'node:fs'
const U = process.env.NEXT_PUBLIC_SUPABASE_URL, K = process.env.SUPABASE_SERVICE_ROLE_KEY
const H = { apikey: K, Authorization: `Bearer ${K}`, 'Content-Type': 'application/json', Prefer: 'return=representation' }
const [, , modo, archivo] = process.argv
if (modo === 'crear') {
  const email = `recorrido-${Date.now()}@prueba.invalid`, pass = 'Prueba-' + Math.random().toString(36).slice(2) + 'A1!'
  const au = await (await fetch(`${U}/auth/v1/admin/users`, { method: 'POST', headers: H, body: JSON.stringify({ email, password: pass, email_confirm: true }) })).json()
  const r = await fetch(`${U}/rest/v1/agents`, { method: 'POST', headers: H, body: JSON.stringify({ auth_user_id: au.id, nombre: 'Recorrido temporal', email, role: 'superadmin', active: true, acceso_inmo: true, acceso_academy: true, academy_rol: 'admin' }) })
  if (!r.ok) { console.log('ERROR agents', await r.text()); await fetch(`${U}/auth/v1/admin/users/${au.id}`, { method: 'DELETE', headers: H }); process.exit(1) }
  writeFileSync(archivo, JSON.stringify({ id: au.id, email, pass }))
  console.log('creado (credenciales en el archivo)')
} else if (modo === 'borrar') {
  const { id } = JSON.parse(readFileSync(archivo, 'utf8'))
  await fetch(`${U}/rest/v1/agents?auth_user_id=eq.${id}`, { method: 'DELETE', headers: H })
  await fetch(`${U}/auth/v1/admin/users/${id}`, { method: 'DELETE', headers: H })
  unlinkSync(archivo)
  console.log('borrado')
}
