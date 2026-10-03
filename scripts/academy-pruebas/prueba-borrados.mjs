// Prueba el borrado de cursos (protegido si hay pagos) y de personas en lote, contra PRODUCCIÓN, con datos temporales y un admin temporal.
//   node --env-file=.env.local scripts/academy-pruebas/prueba-borrados.mjs
const B = process.env.BASE || 'https://crm.321archlab.com'
const U = process.env.NEXT_PUBLIC_SUPABASE_URL, K = process.env.SUPABASE_SERVICE_ROLE_KEY, A = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
const H = { apikey: K, Authorization: `Bearer ${K}`, 'Content-Type': 'application/json', Prefer: 'return=representation' }
const rest = async (p, o = {}) => { const r = await fetch(`${U}/rest/v1/${p}`, { headers: H, ...o }); const t = await r.text(); try { return JSON.parse(t) } catch { return t } }
const ok = (c, m, x = '') => console.log(c ? 'OK  ' : 'FALLA', m, x)
const email = `borrados-${Date.now()}@prueba.invalid`, pass = 'Prueba-' + Math.random().toString(36).slice(2) + 'A1!'
const au = await (await fetch(`${U}/auth/v1/admin/users`, { method: 'POST', headers: H, body: JSON.stringify({ email, password: pass, email_confirm: true }) })).json()
const cursos = []
try {
  await rest('agents', { method: 'POST', body: JSON.stringify({ auth_user_id: au.id, nombre: 'Borrados temporal', email, role: 'superadmin', active: true, acceso_inmo: true, acceso_academy: true, academy_rol: 'admin' }) })
  const tok = (await (await fetch(`${U}/auth/v1/token?grant_type=password`, { method: 'POST', headers: { apikey: A, 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: pass }) })).json()).access_token
  const api = async (path, method = 'GET') => { const r = await fetch(B + path, { method, headers: { Authorization: `Bearer ${tok}` } }); return { status: r.status, j: await r.json().catch(() => null) } }
  const curso = async (slug, estado) => { const [c] = await rest('academy_cursos', { method: 'POST', body: JSON.stringify({ titulo: 'Prueba ' + slug, slug, estado }) }); cursos.push(c.id); return c }
  const persona = async (n, tel, c, estadoIns) => { const [l] = await rest('academy_leads', { method: 'POST', body: JSON.stringify({ nombre: n, telefono: tel, curso_id: c.id, consentimiento: true, fuente: 'prueba' }) }); await rest('academy_inscripciones', { method: 'POST', body: JSON.stringify({ lead_id: l.id, curso_id: c.id, estado: estadoIns }) }); return l }

  // 1. Curso publicado, con una inscripción pendiente: se puede borrar y la persona se conserva
  const c1 = await curso('prueba-borrado-uno', 'publicado'); const l1 = await persona('Prueba Uno', '593990000201', c1, 'pendiente')
  let r = await api(`/api/academy/cursos/${c1.id}`, 'DELETE'); ok(r.status === 200, 'curso publicado sin pagos se borra', JSON.stringify(r.j))
  ok((await rest(`academy_cursos?id=eq.${c1.id}&select=id`)).length === 0, 'el curso ya no existe')
  const [vivo] = await rest(`academy_leads?id=eq.${l1.id}&select=id,curso_id`); ok(vivo && vivo.curso_id === null, 'la persona se conserva (sin curso)')

  // 2. Curso con un pago confirmado: se protege
  const c2 = await curso('prueba-borrado-dos', 'publicado'); await persona('Prueba Dos', '593990000202', c2, 'pagada')
  r = await api(`/api/academy/cursos/${c2.id}`, 'DELETE'); ok(r.status === 409 && /pago/i.test(r.j?.error || ''), 'curso con pagos NO se borra', r.j?.error?.slice(0, 70))

  // 3. Borrado de personas en lote
  const l3 = await persona('Prueba Tres', '593990000203', c2, 'pendiente'), l4 = await persona('Prueba Cuatro', '593990000204', c2, 'pendiente')
  r = await api(`/api/academy/leads?ids=${l3.id},${l4.id}`, 'DELETE'); ok(r.status === 200 && r.j.borradas === 2, 'borrado en lote', JSON.stringify(r.j))
  ok((await rest(`academy_leads?id=in.(${l3.id},${l4.id})&select=id`)).length === 0, 'las dos personas ya no existen')
} finally {
  for (const id of cursos) {
    const ins = await rest(`academy_inscripciones?curso_id=eq.${id}&select=id`)
    if (Array.isArray(ins) && ins.length) await rest(`academy_pagos?inscripcion_id=in.(${ins.map((x) => x.id).join(',')})`, { method: 'DELETE' })
    await rest(`academy_leads?curso_id=eq.${id}`, { method: 'DELETE' })
    await rest(`academy_inscripciones?curso_id=eq.${id}`, { method: 'DELETE' })
    await rest(`academy_cursos?id=eq.${id}`, { method: 'DELETE' })
  }
  await rest(`academy_leads?telefono=in.(593990000201,593990000202,593990000203,593990000204)`, { method: 'DELETE' })
  await rest(`agents?auth_user_id=eq.${au.id}`, { method: 'DELETE' }); await fetch(`${U}/auth/v1/admin/users/${au.id}`, { method: 'DELETE', headers: H })
  console.log('limpio · cursos «prueba-borrado» restantes:', (await rest('academy_cursos?slug=like.prueba-borrado*&select=id')).length)
}
