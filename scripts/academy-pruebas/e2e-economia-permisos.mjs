const B = process.env.BASE || 'http://localhost:3321'
const U = process.env.NEXT_PUBLIC_SUPABASE_URL, K = process.env.SUPABASE_SERVICE_ROLE_KEY, A = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
const H = { apikey: K, Authorization: `Bearer ${K}`, 'Content-Type': 'application/json', Prefer: 'return=representation' }
const rest = async (p, o = {}) => (await fetch(`${U}/rest/v1/${p}`, { headers: H, ...o })).json()
const ok = (c, m, x = '') => console.log(c ? 'OK  ' : 'FALLA', m, x)
const mk = async (rol) => {
  const email = `e2e-${rol}-${Date.now()}@prueba.invalid`, pass = 'Prueba-' + Math.random().toString(36).slice(2) + 'A1!'
  const au = await (await fetch(`${U}/auth/v1/admin/users`, { method: 'POST', headers: H, body: JSON.stringify({ email, password: pass, email_confirm: true }) })).json()
  const [ag] = await rest('agents', { method: 'POST', body: JSON.stringify({ auth_user_id: au.id, nombre: 'E2E ' + rol, email, role: 'agent', active: true, acceso_inmo: false, acceso_academy: true, academy_rol: rol }) })
  const tok = (await (await fetch(`${U}/auth/v1/token?grant_type=password`, { method: 'POST', headers: { apikey: A, 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: pass }) })).json()).access_token
  return { au, ag, tok }
}
const adm = await mk('admin'), fac = await mk('facilitador')
let cid
try {
  const api = async (u, path, method = 'GET', body) => { const r = await fetch(B + path, { method, headers: { Authorization: `Bearer ${u.tok}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }); return { status: r.status, j: await r.json().catch(() => null) } }
  let r = await api(adm, '/api/academy/cursos', 'POST', { titulo: 'Prueba economía borrar' }); cid = r.j.curso.id
  const eco = { costo_lugar: 600, speaker: 400, comision_pasarela_pct: 5, costos: [{ concepto: 'Refrigerio', monto: 4, tipo: 'por_alumno' }] }
  r = await api(adm, `/api/academy/cursos/${cid}`, 'PATCH', { contenido: { economia: eco, guion: 'x' }, facilitador_ids: [fac.ag.id] })
  ok(r.status === 200 && r.j.curso.contenido.economia?.costo_lugar === 600, 'admin guarda la economía y la ve', r.j?.error || '')
  r = await api(adm, '/api/academy/cursos'); ok(r.j.cursos.find((c) => c.id === cid).contenido.economia?.speaker === 400, 'admin la ve en el listado')
  r = await api(fac, `/api/academy/cursos/${cid}`)
  ok(r.status === 200 && !('economia' in (r.j.curso.contenido || {})) && r.j.curso.contenido.guion === 'x', 'facilitador ve su curso SIN la economía (y sí el resto del contenido)', JSON.stringify(Object.keys(r.j.curso?.contenido || {})))
  ok(r.j.curso.token_vista_previa === '', 'facilitador no recibe el token de vista previa')
  r = await api(fac, '/api/academy/cursos'); const fila = r.j.cursos.find((c) => c.id === cid)
  ok(fila && !('economia' in (fila.contenido || {})), 'en el listado tampoco', JSON.stringify(Object.keys(fila?.contenido || {})))
  r = await api(fac, `/api/academy/cursos/${cid}`, 'PATCH', { contenido: { economia: { speaker: 1 } } }); ok(r.status === 403, 'facilitador no puede editar', r.status)
  const txt = JSON.stringify((await api(fac, '/api/academy/resumen')).j); ok(!/costo_lugar|speaker|honorario/.test(txt), 'el resumen del facilitador no trae economía')
} finally {
  if (cid) await rest(`academy_cursos?id=eq.${cid}`, { method: 'DELETE' })
  for (const u of [adm, fac]) { await rest(`agents?auth_user_id=eq.${u.au.id}`, { method: 'DELETE' }); await fetch(`${U}/auth/v1/admin/users/${u.au.id}`, { method: 'DELETE', headers: H }) }
  console.log('limpio')
}
