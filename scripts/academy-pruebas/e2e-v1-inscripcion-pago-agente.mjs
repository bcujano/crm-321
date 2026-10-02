const B = process.env.BASE || 'http://localhost:3322'
const U = process.env.NEXT_PUBLIC_SUPABASE_URL, K = process.env.SUPABASE_SERVICE_ROLE_KEY, A = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
const H = { apikey: K, Authorization: `Bearer ${K}`, 'Content-Type': 'application/json', Prefer: 'return=representation' }
const ok = (c, m, extra = '') => console.log(c ? 'OK  ' : 'FALLA', m, extra)
const rest = async (path, opts = {}) => (await fetch(`${U}/rest/v1/${path}`, { headers: H, ...opts })).json()

// esperar servidor
for (let i = 0; i < 60; i++) { try { const r = await fetch(B + '/a'); if (r.status === 200) break } catch {} await new Promise((r) => setTimeout(r, 2000)) }

// usuario temporal administrador de Academy
const email = `e2e-academy-${Date.now()}@prueba.invalid`, pass = 'Prueba-' + Math.random().toString(36).slice(2) + 'A1!'
const au = await (await fetch(`${U}/auth/v1/admin/users`, { method: 'POST', headers: H, body: JSON.stringify({ email, password: pass, email_confirm: true }) })).json()
await rest('agents', { method: 'POST', body: JSON.stringify({ auth_user_id: au.id, nombre: 'E2E Prueba', email, role: 'agent', active: true, acceso_inmo: false, acceso_academy: true, academy_rol: 'admin' }) })
const tok = (await (await fetch(`${U}/auth/v1/token?grant_type=password`, { method: 'POST', headers: { apikey: A, 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: pass }) })).json()).access_token
const api = async (path, method = 'GET', body) => { const r = await fetch(B + path, { method, headers: { Authorization: `Bearer ${tok}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined, redirect: 'manual' }); let j = null; try { j = await r.clone().json() } catch {} return { status: r.status, j, r } }
let cursoId, slug
try {
  const me = await (await fetch(B + '/api/auth/me', { headers: { Authorization: `Bearer ${tok}` } })).json()
  ok(me.agent?.acceso_academy === true && me.agent?.acceso_inmo === false, 'usuario solo-Academy se autentica', me.agent?.academy_rol)
  const inmo = await fetch(B + '/api/leads', { headers: { Authorization: `Bearer ${tok}` } })
  ok(inmo.status === 401, 'usuario solo-Academy NO entra a /api/leads de INMO', inmo.status)

  // curso
  let r = await api('/api/academy/cursos', 'POST', { titulo: 'Prueba E2E borrar' })
  ok(r.status === 200, 'crear curso', r.status); cursoId = r.j.curso.id; slug = r.j.curso.slug
  r = await api(`/api/academy/cursos/${cursoId}/estado`, 'POST', { estado: 'publicado' })
  ok(r.status === 422 && r.j.faltan?.length > 3, 'publicar sin completar se rechaza con lista', `${r.j.faltan?.length} faltantes`)
  const en = (d) => new Date(Date.now() + d * 86400000).toISOString()
  r = await api(`/api/academy/cursos/${cursoId}`, 'PATCH', {
    tema: 'Prompting para negocios', duracion_horas: 4, sesiones: 1, modalidad: 'presencial', lugar: 'Quito, sala de prueba', cupo: 2, nivel: 'Principiante',
    perfil_asistente: 'dueños de pymes', dicta_marca: 'aiuda', dicta_nombre: 'AiUDA',
    landing: { hero_titulo: 'Aprende a hablarle a la IA', promesa: 'Sales con 5 instrucciones listas', hero_subtitulo: 'Taller práctico' },
    precios: [
      { nombre: 'Preventa', precio: 49, precio_lista: 89, hasta: en(3), link_pago: 'https://ppls.me/crGPwQkvHas5nfqYjOTE1w' },
      { nombre: 'Normal', precio: 89, desde: en(3), link_pago: 'https://ppls.me/crGPwQkvHas5nfqYjOTE1w' },
    ],
    fechas: [{ inicio: en(14), fin: en(14) }],
  })
  ok(r.status === 200 && r.j.precios.length === 2 && r.j.fechas.length === 1, 'guardar precios y fechas', r.j.error || '')

  r = await api(`/api/academy/cursos/${cursoId}/ia`, 'POST', { accion: 'malla', enfoque: 'práctico' })
  ok(r.status === 200 && r.j.malla?.length >= 3, 'IA propone malla', `${r.j.malla?.length} módulos, horas ${r.j.malla?.map((m) => m.horas)} suma ${r.j.malla?.reduce((t, m) => t + m.horas, 0)}`)
  const malla = r.j.malla
  ok(Math.abs(malla.reduce((t, m) => t + m.horas, 0) - 4) < 1e-9, 'las horas de la malla suman exacto 4')
  await api(`/api/academy/cursos/${cursoId}`, 'PATCH', { malla })
  r = await api(`/api/academy/cursos/${cursoId}/ia`, 'POST', { accion: 'contenido', malla })
  ok(r.status === 200 && r.j.landing?.aprenderas?.length > 0, 'IA genera contenido/landing/anuncio', `${r.j.landing?.aprenderas?.length} logros, ${r.j.anuncio?.titulares?.length} titulares`)

  r = await api(`/api/academy/cursos/${cursoId}/estado`, 'POST', { estado: 'publicado' })
  ok(r.status === 200, 'publicar con todo completo', r.j.error || JSON.stringify(r.j.faltan || ''))

  // landing pública
  const html = await (await fetch(`${B}/a/${slug}`)).text()
  ok(html.includes('$49') && html.includes('Pagar ahora') && html.includes('Comprar por WhatsApp'), 'landing pública muestra precio de la etapa vigente y los dos botones')
  ok(!html.includes('sidebar-nav'), 'landing sin barra del CRM')

  // inscripciones
  const post = async (path, body) => { const r = await fetch(B + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); return { status: r.status, j: await r.json() } }
  const personas = []
  for (const [i, n] of ['Ana Prueba', 'Beto Prueba', 'Carla Prueba'].entries()) {
    const x = await post('/api/academy/publico/inscribir', { slug, nombre: n, telefono: `099000000${i + 1}`, email: `p${i}@prueba.invalid`, consentimiento: true, utm: { utm_source: 'facebook', utm_campaign: 'e2e' } })
    ok(x.status === 200 && x.j.lead_id, `inscribir ${n}`, x.j.error || ''); personas.push(x.j)
  }
  let x = await post('/api/academy/publico/inscribir', { slug, nombre: 'Sin permiso', telefono: '0990000009', consentimiento: false })
  ok(x.status === 400, 'sin consentimiento se rechaza')
  x = await post('/api/academy/publico/diagnostico', { lead_id: personas[0].lead_id, respuestas: { perfil: 'empresa', equipo: '6-20', facilitacion: 'x', facturacion: '10k_mas', nivel_ia: 'diario', dolor: 'clientes', giro: 'clínica dental' } })
  ok(x.status === 200 && x.j.resultado.temperatura === 'caliente', 'diagnóstico guardado', `madurez ${x.j.resultado?.madurez} encaje ${x.j.resultado?.ajuste_consultoria}`)
  const seg = await rest(`academy_seguimientos?lead_id=eq.${personas[0].lead_id}&select=tipo,estado,programado_at`)
  ok(seg.length >= 3 && seg.every((s) => s.estado === 'pendiente'), 'seguimientos programados (bienvenida, recordatorio, empuje)', seg.map((s) => s.tipo).join(','))

  let p = await fetch(`${B}/api/academy/pagar/${personas[0].inscripcion_id}`, { redirect: 'manual' })
  ok(p.status === 307 && p.headers.get('location').includes('ppls.me'), 'botón Pagar redirige al link fijo de la etapa vigente (sin PayPhone automático)', p.headers.get('location'))

  // pago manual de Ana y Beto -> cupo 2 lleno
  const leads = (await api('/api/academy/leads')).j.leads
  const ana = leads.find((l) => l.nombre === 'Ana Prueba'), beto = leads.find((l) => l.nombre === 'Beto Prueba'), carla = leads.find((l) => l.nombre === 'Carla Prueba')
  r = await api(`/api/academy/leads/${ana.id}`, 'POST', { accion: 'pagada' }); ok(r.status === 200, 'marcar pagada Ana', r.j.error || '')
  r = await api(`/api/academy/leads/${beto.id}`, 'POST', { accion: 'pagada' }); ok(r.status === 200, 'marcar pagada Beto')
  const a2 = (await api(`/api/academy/leads/${ana.id}`)).j
  ok(a2.lead.etapa === 'pagado' && a2.inscripciones[0].estado === 'pagada', 'Ana pasó a etapa Pagó', a2.lead.etapa)
  ok(a2.seguimientos.some((s) => s.tipo === 'pago_confirmado') && !a2.seguimientos.some((s) => s.tipo === 'recordatorio_pago' && s.estado === 'pendiente'), 'se canceló el recordatorio de pago y se programó la confirmación')
  p = await fetch(`${B}/api/academy/pagar/${personas[2].inscripcion_id}`, { redirect: 'manual' })
  // Carla se inscribió ANTES de llenarse (pendiente): al pagar con cupo lleno debe ir a lista de espera sin decir "lleno"
  ok(p.status === 307 && p.headers.get('location').includes('registrada=1'), 'cupo lleno: Carla recibe «inscripción registrada», no el link de pago', p.headers.get('location'))
  x = await post('/api/academy/publico/inscribir', { slug, nombre: 'Diego Prueba', telefono: '0990000004', consentimiento: true })
  const dseg = await rest(`academy_seguimientos?lead_id=eq.${x.j.lead_id}`)
  ok(x.status === 200 && dseg.length === 0, 'inscripción nueva con cupo lleno: sin mensajes de pago', `seguimientos ${dseg.length}`)
  const lw = (await api('/api/academy/leads?espera=1')).j.leads
  ok(lw.some((l) => l.nombre === 'Diego Prueba') , 'Diego queda en lista de espera interna')

  // asistencia + certificado
  r = await api(`/api/academy/leads/${ana.id}`, 'POST', { accion: 'asistencia', asistio: true }); ok(r.status === 200, 'marcar asistencia')
  const cert = await fetch(`${B}/api/academy/certificado/${personas[0].inscripcion_id}`, { headers: { Authorization: `Bearer ${tok}` } })
  const buf = Buffer.from(await cert.arrayBuffer())
  ok(cert.status === 200 && cert.headers.get('content-type') === 'application/pdf' && buf.slice(0, 4).toString() === '%PDF', 'certificado PDF', `${buf.length} bytes`)
  const cod = (await rest(`academy_inscripciones?id=eq.${personas[0].inscripcion_id}&select=certificado_codigo`))[0].certificado_codigo
  const ver = await (await fetch(`${B}/api/academy/verificar/${cod}`)).json()
  ok(ver.valido && ver.nombre === 'Ana Prueba', 'verificación pública del certificado', cod)
  r = await api(`/api/academy/certificado/${personas[1].inscripcion_id}`); ok(r.status === 409, 'sin asistencia no hay certificado')

  // panel
  r = await api('/api/academy/resumen'); ok(r.status === 200 && r.j.pagados >= 2, 'resumen del panel', `leads ${r.j.leads} pagados ${r.j.pagados} ingresos ${r.j.ingresos}`)

  // agente
  const sec = process.env.N8N_WEBHOOK_SECRET
  const ag = async (b) => (await (await fetch(B + '/api/academy/agente', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-webhook-secret': sec }, body: JSON.stringify(b) })).json())
  let e = await ag({ accion: 'enrutar', telefono: '593990000001', texto: 'hola' })
  ok(e.negocio === 'academy', 'enrutador: persona de Academy → academy', e.motivo)
  e = await ag({ accion: 'enrutar', telefono: '593911111111', texto: 'Hola, quiero inscribirme. Ref: ACA-' + slug })
  ok(e.negocio === 'academy' && e.slug === slug, 'enrutador: referencia del botón → academy', e.motivo)
  e = await ag({ accion: 'enrutar', telefono: '593922222222', texto: 'busco un departamento' })
  ok(e.negocio === 'inmo', 'enrutador: desconocido → INMO', e.motivo)
  const rr = await ag({ accion: 'responder', telefono: '593933333333', nombre: 'Ernesto Prueba', texto: `Hola, quiero inscribirme al curso. Ref: ACA-${slug}. ¿Cuánto cuesta y cuándo es?` })
  console.log('   agente →', rr.respuesta)
  ok(rr.respuesta && /49/.test(rr.respuesta) && !rr.necesita_humano, 'agente responde con el precio vigente de la base', rr.motivo || '')
  const sin = await fetch(B + '/api/academy/agente', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })
  ok(sin.status === 401, 'agente sin secreto → 401')
  // el agente a una persona que ya pagó no debe venderle
  const rp = await ag({ accion: 'responder', telefono: '0990000001', texto: 'Hola, ¿dónde es el curso?' })
  console.log('   agente (ya pagó) →', rp.respuesta)
  ok(!!rp.respuesta, 'agente responde logística a quien ya pagó')
} catch (e) { console.log('ERROR', e) } finally {
  // limpieza
  if (cursoId) {
    await rest(`academy_leads?telefono=like.0990000*&nombre=neq.zzz`, { method: 'DELETE' })
    await rest(`academy_leads?telefono=in.(593990000001,593990000002,593990000003,593990000004,593933333333,593911111111)`, { method: 'DELETE' })
    await rest(`academy_leads?nombre=like.*Prueba*`, { method: 'DELETE' })
    await rest(`academy_cursos?id=eq.${cursoId}`, { method: 'DELETE' })
  }
  await rest(`agents?auth_user_id=eq.${au.id}`, { method: 'DELETE' })
  await fetch(`${U}/auth/v1/admin/users/${au.id}`, { method: 'DELETE', headers: H })
  const resto = await rest('academy_leads?select=id&limit=5'); console.log('limpieza: leads restantes en Academy =', resto.length)
}
