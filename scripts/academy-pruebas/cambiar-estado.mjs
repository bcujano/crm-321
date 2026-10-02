// Cambia el estado de un curso por la API (con su lista de verificación) usando un administrador temporal que se borra al terminar.
//   node --env-file=.env.local scripts/academy-pruebas/cambiar-estado.mjs <curso_id> <publicado|borrador|cerrado|archivado>
const B = process.env.BASE || 'https://crm.321archlab.com'
const U = process.env.NEXT_PUBLIC_SUPABASE_URL, K = process.env.SUPABASE_SERVICE_ROLE_KEY, A = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
const H = { apikey: K, Authorization: `Bearer ${K}`, 'Content-Type': 'application/json', Prefer: 'return=representation' }
const [, , cursoId, estado] = process.argv
const email = `estado-${Date.now()}@prueba.invalid`, pass = 'Prueba-' + Math.random().toString(36).slice(2) + 'A1!'
const au = await (await fetch(`${U}/auth/v1/admin/users`, { method: 'POST', headers: H, body: JSON.stringify({ email, password: pass, email_confirm: true }) })).json()
try {
  await fetch(`${U}/rest/v1/agents`, { method: 'POST', headers: H, body: JSON.stringify({ auth_user_id: au.id, nombre: 'Estado temporal', email, role: 'superadmin', active: true, acceso_inmo: true, acceso_academy: true, academy_rol: 'admin' }) })
  const tok = (await (await fetch(`${U}/auth/v1/token?grant_type=password`, { method: 'POST', headers: { apikey: A, 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: pass }) })).json()).access_token
  const r = await fetch(`${B}/api/academy/cursos/${cursoId}/estado`, { method: 'POST', headers: { Authorization: `Bearer ${tok}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ estado }) })
  console.log(r.status, JSON.stringify(await r.json().catch(() => null)))
} finally {
  await fetch(`${U}/rest/v1/agents?auth_user_id=eq.${au.id}`, { method: 'DELETE', headers: H })
  await fetch(`${U}/auth/v1/admin/users/${au.id}`, { method: 'DELETE', headers: H })
  console.log('usuario temporal borrado')
}
