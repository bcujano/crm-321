const B = process.env.BASE || 'https://academy.321archlab.com'
const U = process.env.NEXT_PUBLIC_SUPABASE_URL, K = process.env.SUPABASE_SERVICE_ROLE_KEY, A = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
const H = { apikey: K, Authorization: `Bearer ${K}`, 'Content-Type': 'application/json', Prefer: 'return=representation' }
const rest = async (p, o = {}) => { const r = await fetch(`${U}/rest/v1/${p}`, { headers: H, ...o }); return r.json().catch(() => null) }
const ok = (c, m, x = '') => console.log(c ? 'OK  ' : 'FALLA', m, x)
const usuarios = []
const mk = async (rol) => {
  const email = `e2e-${rol}-${Date.now()}@prueba.invalid`, pass = 'Prueba-' + Math.random().toString(36).slice(2) + 'A1!'
  const au = await (await fetch(`${U}/auth/v1/admin/users`, { method: 'POST', headers: H, body: JSON.stringify({ email, password: pass, email_confirm: true }) })).json()
  const [ag] = await rest('agents', { method: 'POST', body: JSON.stringify({ auth_user_id: au.id, nombre: 'E2E ' + rol, email, role: 'agent', active: true, acceso_inmo: false, acceso_academy: true, academy_rol: rol }) })
  const tok = (await (await fetch(`${U}/auth/v1/token?grant_type=password`, { method: 'POST', headers: { apikey: A, 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: pass }) })).json()).access_token
  const u = { au, ag, tok }; usuarios.push(u); return u
}
const api = async (u, path, method = 'GET', body) => { const r = await fetch(B + path, { method, headers: { Authorization: `Bearer ${u.tok}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }); const tipo = r.headers.get('content-type') || ''; return { status: r.status, tipo, j: tipo.includes('json') ? await r.json().catch(() => null) : null, buf: tipo.includes('json') ? null : Buffer.from(await r.arrayBuffer()) } }
let cid, fid, oid, mid
const adm = await mk('admin'), fac = await mk('facilitador'), ase = await mk('asesor')
try {
  // Organización y facilitador (con usuario)
  let r = await api(adm, '/api/academy/organizaciones', 'POST', { nombre: 'Aliado E2E', es_propia: false, logo_url: '/academy/auspiciantes/web-SIP.png' }); ok(r.status === 200, 'crear organización', r.j?.error || ''); oid = r.j?.organizacion?.id
  r = await api(adm, '/api/academy/facilitadores', 'POST', { nombre: 'Facilitador E2E', titulo: 'Instructor', credenciales: ['Una', 'Dos'], stats: [{ valor: '9', etiqueta: 'años' }], honorario_tipo: 'por_hora', honorario_valor: 40, agent_id: fac.ag.id, organizacion_id: oid }); ok(r.status === 200, 'crear facilitador con usuario', r.j?.error || ''); fid = r.j?.facilitador?.id
  r = await api(ase, '/api/academy/facilitadores'); ok(r.status === 200 && !('honorario_valor' in (r.j.facilitadores[0] || {})) && !('contacto' in (r.j.facilitadores[0] || {})), 'el asesor ve a los facilitadores SIN honorario ni contacto')
  r = await api(adm, `/api/academy/facilitadores/${fid}`, 'PATCH', { titulo: 'Instructor senior' }); ok(r.status === 200, 'editar facilitador')

  // Curso con objetivo, recargo y facilitador
  r = await api(adm, '/api/academy/cursos', 'POST', { titulo: 'Prueba v2 borrar' }); cid = r.j.curso.id
  const malla = [{ titulo: 'Módulo A', horas: 1, objetivos: ['a'], temas: ['x'], practica: 'p' }, { titulo: 'Módulo B', horas: 1, objetivos: ['b'], temas: ['y'], practica: 'q' }]
  r = await api(adm, `/api/academy/cursos/${cid}`, 'PATCH', { duracion_horas: 2, sesiones: 1, cupo: 20, lugar: 'Sala', tema: 'Tema de prueba', malla, objetivo_negocio: 'fondos', meta_negocio: { siguiente_paso: 'Aporta a la causa.', conversion_pct: 10, ticket_usd: 50 }, recargo_tarjeta_pct: 6, organizacion_id: oid, facilitador_ids: [fid], contenido: { economia: { lugar: { tipo: 'porcentaje_ventas', valor: 10 }, speaker: { tipo: 'por_hora', valor: 40 } } },
    precios: [{ nombre: 'Normal', precio: 100, hasta: new Date(Date.now() + 5 * 86400000).toISOString(), link_pago: 'https://ppls.me/x' }] })
  ok(r.status === 200 && r.j.curso.objetivo_negocio === 'fondos' && Number(r.j.curso.recargo_tarjeta_pct) === 6 && r.j.curso.organizacion_id === oid, 'guardar objetivo, recargo, organización y facilitador', r.j?.error || '')

  // Facilitador: ve su curso por su perfil, sin economía
  r = await api(fac, `/api/academy/cursos/${cid}`); ok(r.status === 200 && !('economia' in (r.j.curso.contenido || {})), 'el facilitador ve su curso (por su perfil) sin la economía', String(r.status))
  r = await api(ase, `/api/academy/cursos/${cid}/materiales`); ok(r.status === 403, 'el asesor NO ve materiales', String(r.status))

  // IA: estimar y generar tarjetas (económico), con tope aceptado
  r = await api(adm, `/api/academy/cursos/${cid}/ia`, 'POST', { accion: 'estimar', para: 'tarjetas' }); ok(r.status === 200 && r.j.estimacion.economico.costo_tipico_usd > 0, 'estimar costo', `≈ $${r.j?.estimacion?.economico?.costo_tipico_usd}`)
  const est = r.j.estimacion.economico
  r = await api(adm, `/api/academy/cursos/${cid}/ia`, 'POST', { accion: 'tarjetas', modelo: 'economico', max_usd: 0.0001 }); ok(r.status === 502 && /costo máximo/i.test(r.j?.error || ''), 'tope de costo: si cuesta más de lo aceptado, no genera', r.j?.error?.slice(0, 80))
  r = await api(adm, `/api/academy/cursos/${cid}/ia`, 'POST', { accion: 'tarjetas', modelo: 'economico', max_usd: est.costo_maximo_usd }); ok(r.status === 200 && r.j.contenido.tarjetas.length > 0, 'generar tarjetas con IA y guardarlas', r.j?.error || `${r.j?.contenido?.tarjetas?.length} tarjetas`)
  const tj = r.j?.contenido?.tarjetas || []
  ok(tj.reduce((a, x) => a + x.minutos, 0) === 120, 'los minutos de las tarjetas suman exacto los 120 del curso', String(tj.reduce((a, x) => a + x.minutos, 0)))
  r = await api(adm, `/api/academy/cursos/${cid}/materiales/tarjetas`); ok(r.status === 200 && r.j.material?.generado_con_ia, 'el material quedó guardado')
  const uso = await rest(`ia_uso?curso_id=eq.${cid}&select=accion,modulo,costo_usd`); ok(Array.isArray(uso) && uso.some((x) => x.accion === 'tarjetas'), 'el gasto quedó registrado por curso y acción', JSON.stringify(uso))

  // Facilitador ve y edita sus tarjetas; no edita manuales ni presentación
  r = await api(fac, `/api/academy/cursos/${cid}/materiales/tarjetas`); ok(r.status === 200 && r.j.material, 'el facilitador ve las tarjetas de su curso')
  tj[0].titulo = 'Editada por el facilitador'
  r = await api(fac, `/api/academy/cursos/${cid}/materiales/tarjetas`, 'PUT', { contenido: { tarjetas: tj } }); ok(r.status === 200, 'el facilitador edita sus tarjetas')
  r = await api(fac, `/api/academy/cursos/${cid}/materiales/manual_alumno`, 'PUT', { contenido: { markdown: 'x' } }); ok(r.status === 403, 'el facilitador NO edita el manual del alumno')
  r = await api(adm, `/api/academy/cursos/${cid}/materiales/manual_alumno`, 'PUT', { contenido: { markdown: '# Manual\n\n## Módulo A\n\n- punto **uno**\n\n1. paso' } }); ok(r.status === 200, 'el admin guarda un manual escrito a mano')
  r = await api(adm, `/api/academy/cursos/${cid}/materiales/presentacion`, 'PUT', { contenido: { diapositivas: [{ tipo: 'portada', titulo: 'Hola', puntos: [], notas: 'n' }, { tipo: 'contenido', titulo: 'Idea', puntos: ['a', 'b'] }] } }); ok(r.status === 200, 'el admin guarda una presentación')
  r = await api(adm, `/api/academy/cursos/${cid}/materiales/presentacion`, 'PUT', { contenido: { malo: true } }); ok(r.status === 400, 'una presentación mal formada se rechaza')

  // Exportaciones
  for (const [t, mime, mag] of [['presentacion', 'presentationml', 'PK'], ['manual_alumno', 'wordprocessingml', 'PK'], ['tarjetas', 'pdf', '%PDF']]) {
    r = await api(fac.ag.id && t !== 'tarjetas' ? adm : fac, `/api/academy/cursos/${cid}/materiales/${t}/exportar`)
    ok(r.status === 200 && r.tipo.includes(mime) && r.buf.subarray(0, mag.length).toString() === mag, `exportar ${t}`, `${r.buf?.length} bytes`)
  }

  // Biblioteca: firmar subida, subir, registrar, usar y borrar
  r = await api(adm, '/api/academy/medios', 'POST', { accion: 'firmar', curso_id: cid, nombre: 'prueba e2e.png', mime: 'image/png', bytes: 100 }); ok(r.status === 200 && r.j.token, 'firmar subida a la biblioteca', r.j?.error || '')
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64')
  const fd = new FormData(); fd.append('cacheControl', '3600'); fd.append('', new Blob([png], { type: 'image/png' }))
  const up = await fetch(`${U}/storage/v1/object/upload/sign/${r.j.bucket}/${r.j.path}?token=${r.j.token}`, { method: 'PUT', headers: { apikey: A }, body: fd }); ok(up.status === 200, 'subir el archivo con la URL firmada', String(up.status))
  const reg = await api(adm, '/api/academy/medios', 'POST', { accion: 'registrar', curso_id: cid, uso: 'hero', nombre: 'prueba e2e', path: r.j.path, mime: 'image/png', bytes: png.length }); ok(reg.status === 200, 'registrar el archivo', reg.j?.error || ''); mid = reg.j?.medio?.id
  const pub = await fetch(reg.j.medio.url); ok(pub.status === 200 && pub.headers.get('content-type')?.includes('image'), 'el archivo se sirve públicamente', String(pub.status))
  r = await api(adm, `/api/academy/medios?curso_id=${cid}`); ok(r.j.medios.length === 1, 'listar la biblioteca del curso')
  r = await api(fac, `/api/academy/medios?curso_id=${cid}`); ok(r.status === 200 && r.j.medios.length === 1, 'el facilitador ve la biblioteca de su curso')
  r = await api(fac, '/api/academy/medios', 'POST', { accion: 'firmar', curso_id: cid, nombre: 'x.png', mime: 'image/png', bytes: 10 }); ok(r.status === 403, 'el facilitador NO sube archivos')
  r = await api(adm, '/api/academy/medios', 'POST', { accion: 'firmar', curso_id: cid, nombre: 'x.svg', mime: 'image/svg+xml', bytes: 10 }); ok(r.status === 400, 'SVG rechazado (riesgo de scripts)')
  r = await api(adm, '/api/academy/medios', 'POST', { accion: 'firmar', curso_id: cid, nombre: 'x.mp4', mime: 'video/mp4', bytes: 80 * 1024 * 1024 }); ok(r.status === 413, 'archivo de más de 50 MB rechazado con explicación', r.j?.error?.slice(0, 60))
  r = await api(adm, `/api/academy/medios?id=${mid}`, 'DELETE'); ok(r.status === 200, 'borrar archivo (storage y registro)')
  const sigue = await fetch(reg.j.medio.url); ok(sigue.status !== 200, 'el archivo ya no se sirve', String(sigue.status))

  // Uso de IA
  r = await api(adm, '/api/academy/uso-ia'); ok(r.status === 200 && r.j.por_curso.some((x) => x.clave === cid), 'pantalla de uso de IA muestra el gasto del curso', `Academy $${r.j?.total_academy?.toFixed(4)}`)
  r = await api(fac, '/api/academy/uso-ia'); ok(r.status === 403, 'el facilitador NO ve el uso de IA')

  // Landing: facilitador del perfil, organización aliada, recargo
  const vp = (await rest(`academy_cursos?id=eq.${cid}&select=token_vista_previa`))[0].token_vista_previa
  await rest(`academy_fechas`, { method: 'POST', body: JSON.stringify({ curso_id: cid, inicio: new Date(Date.now() + 9 * 86400000).toISOString() }) })
  const html = await (await fetch(`${B}/prueba-v2-borrar?vp=${vp}`)).text()
  ok(html.includes('Facilitador E2E') && html.includes('Instructor senior') && html.includes('Aliado E2E') || html.includes('web-SIP'), 'landing usa el perfil del facilitador y el logo del aliado')
  ok(/6% de recargo/.test(html) && html.includes('106'), 'landing anuncia el recargo y el total con tarjeta ($106)')
} catch (e) { console.log('ERROR', e) } finally {
  if (mid) await rest(`academy_medios?id=eq.${mid}`, { method: 'DELETE' })
  if (cid) await rest(`academy_cursos?id=eq.${cid}`, { method: 'DELETE' })
  if (fid) await rest(`academy_facilitadores?id=eq.${fid}`, { method: 'DELETE' })
  if (oid) await rest(`academy_organizaciones?id=eq.${oid}`, { method: 'DELETE' })
  for (const u of usuarios) { await rest(`agents?auth_user_id=eq.${u.au.id}`, { method: 'DELETE' }); await fetch(`${U}/auth/v1/admin/users/${u.au.id}`, { method: 'DELETE', headers: H }) }
  const resto = await rest('academy_cursos?select=slug'); console.log('limpio. cursos que quedan:', JSON.stringify(resto.map((c) => c.slug)))
}
