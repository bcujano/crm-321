// Estima o genera un material de un curso con IA, usando un administrador temporal (se borra al terminar).
//   node --env-file=.env.local scripts/academy-pruebas/material-ia.mjs estimar <curso_id> <manual_alumno|presentacion|...>
//   node --env-file=.env.local scripts/academy-pruebas/material-ia.mjs generar <curso_id> <accion> <economico|premium> <max_usd>
// BASE por defecto = producción. El costo SIEMPRE se estima primero; generar exige el tope aceptado (max_usd).
const B = process.env.BASE || 'https://crm.321archlab.com'
const U = process.env.NEXT_PUBLIC_SUPABASE_URL, K = process.env.SUPABASE_SERVICE_ROLE_KEY, A = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
const H = { apikey: K, Authorization: `Bearer ${K}`, 'Content-Type': 'application/json', Prefer: 'return=representation' }
const [, , modo, cursoId, accion, modelo, maxUsd] = process.argv
const email = `ia-${Date.now()}@prueba.invalid`, pass = 'Prueba-' + Math.random().toString(36).slice(2) + 'A1!'
const au = await (await fetch(`${U}/auth/v1/admin/users`, { method: 'POST', headers: H, body: JSON.stringify({ email, password: pass, email_confirm: true }) })).json()
try {
  await fetch(`${U}/rest/v1/agents`, { method: 'POST', headers: H, body: JSON.stringify({ auth_user_id: au.id, nombre: 'IA temporal', email, role: 'superadmin', active: true, acceso_inmo: true, acceso_academy: true, academy_rol: 'admin' }) })
  const tok = (await (await fetch(`${U}/auth/v1/token?grant_type=password`, { method: 'POST', headers: { apikey: A, 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: pass }) })).json()).access_token
  const post = async (body) => { const r = await fetch(`${B}/api/academy/cursos/${cursoId}/ia`, { method: 'POST', headers: { Authorization: `Bearer ${tok}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); return { status: r.status, j: await r.json().catch(() => null) } }
  if (modo === 'estimar') {
    const r = await post({ accion: 'estimar', para: accion }); console.log(r.status, JSON.stringify(r.j?.estimacion || r.j))
  } else if (modo === 'generar') {
    const r = await post({ accion, modelo, max_usd: Number(maxUsd) })
    console.log(r.status, r.j?.error || 'generado y guardado', JSON.stringify(r.j?.uso || r.j?.costo_usd || ''))
  }
} finally {
  await fetch(`${U}/rest/v1/agents?auth_user_id=eq.${au.id}`, { method: 'DELETE', headers: H })
  await fetch(`${U}/auth/v1/admin/users/${au.id}`, { method: 'DELETE', headers: H })
  console.log('usuario temporal borrado')
}
