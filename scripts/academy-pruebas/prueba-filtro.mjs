// Prueba el filtro automático de asistentes y el wizard sin respuestas vacías, contra PRODUCCIÓN, con un curso y personas temporales (se borran).
// No toca el Pixel ni WhatsApp (escribe en la base y llama solo a /diagnostico y /pagar con personas ya creadas).
//   node --env-file=.env.local scripts/academy-pruebas/prueba-filtro.mjs
const B = process.env.BASE || 'https://crm.321archlab.com'
const U = process.env.NEXT_PUBLIC_SUPABASE_URL, K = process.env.SUPABASE_SERVICE_ROLE_KEY
const H = { apikey: K, Authorization: `Bearer ${K}`, 'Content-Type': 'application/json', Prefer: 'return=representation' }
const rest = async (p, o = {}) => { const r = await fetch(`${U}/rest/v1/${p}`, { headers: H, ...o }); const t = await r.text(); try { return JSON.parse(t) } catch { return t } }
const ok = (c, m, x = '') => console.log(c ? 'OK  ' : 'FALLA', m, x)
// Diagnóstico de dos preguntas (desde 2026-10-06): ¿tiene negocio?, ¿sabe usar IA?, y si sí «¿cómo y en qué?».
const N = {
  nunca: { tiene_negocio: 'si', usa_ia: 'no' },
  basico: { tiene_negocio: 'si', usa_ia: 'si', como_ia: 'Uso ChatGPT todos los días para conversar, redactar mensajes y generar imágenes con instrucciones simples' },
  intermedio: { tiene_negocio: 'si', usa_ia: 'si', como_ia: 'Creo páginas web con Lovable y ChatGPT' },
  avanzado: { tiene_negocio: 'si', usa_ia: 'si', como_ia: 'Automatizo procesos con n8n, Supabase y Vercel' },
}
let cid
try {
  const [c] = await rest('academy_cursos', { method: 'POST', body: JSON.stringify({ titulo: 'Prueba filtro borrar', slug: 'prueba-filtro-borrar', estado: 'publicado', publicado_at: new Date().toISOString(), cupo: 5 }) })
  cid = c.id
  const [pr] = await rest('academy_precios', { method: 'POST', body: JSON.stringify({ curso_id: cid, nombre: 'Prueba', orden: 1, precio: 1, precio_lista: 1, iva_pct: 0, desde: new Date(Date.now() - 86400000).toISOString(), hasta: new Date(Date.now() + 86400000).toISOString(), activo: true }) })
  const persona = async (n, tel) => {
    const [l] = await rest('academy_leads', { method: 'POST', body: JSON.stringify({ nombre: n, telefono: tel, curso_id: cid, consentimiento: true, fuente: 'prueba' }) })
    const [i] = await rest('academy_inscripciones', { method: 'POST', body: JSON.stringify({ lead_id: l.id, curso_id: cid, estado: 'pendiente', precio_id: pr.id }) })
    return { l, i }
  }
  const diag = async (l, respuestas) => { const r = await fetch(`${B}/api/academy/publico/diagnostico`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ lead_id: l.id, respuestas }) }); return { status: r.status, j: await r.json().catch(() => null) } }
  const pagar = async (i) => (await fetch(`${B}/api/academy/pagar/${i.id}`, { redirect: 'manual' })).headers.get('location') || ''

  const nov = await persona('Prueba Novato', '593990000101'), avz = await persona('Prueba Avanzado', '593990000102'), vac = await persona('Prueba Vacio', '593990000103')

  let r = await diag(vac.l, {}); ok(r.status === 400, 'diagnóstico vacío se rechaza', String(r.status))
  r = await diag(vac.l, { ...N.basico, como_ia: 'a' }); ok(r.status === 400, 'texto de 1 letra se rechaza', String(r.status))
  r = await diag(vac.l, { ...N.nunca, usa_ia: '' }); ok(r.status === 400, 'pregunta de opción sin responder se rechaza', String(r.status))
  ok(/diagnostico=1/.test(await pagar(vac.i)), '/pagar sin diagnóstico manda a completarlo')

  r = await diag(avz.l, { ...N.avanzado }); ok(r.status === 200 && r.j.resultado.apto === false, 'nivel avanzado (100/100): NO apto', `madurez ${r.j?.resultado?.madurez}`)
  const [la] = await rest(`academy_leads?id=eq.${avz.l.id}&select=etapa,motivo_perdida`); ok(['otro_nivel', 'perdido'].includes(la.etapa) && /Fuera de perfil/.test(la.motivo_perdida || ''), `queda en el pipeline (${la.etapa}) con su motivo, NO se descarta`, la.motivo_perdida?.slice(0, 50))
  ok(/fuera_perfil=1/.test(await pagar(avz.i)), '/pagar de un avanzado se bloquea')

  r = await diag(avz.l, { ...N.intermedio }); ok(r.status === 200 && r.j.resultado.apto === false, 'intermedio (páginas web, 60/100): NO apto (máximo 30)', `madurez ${r.j?.resultado?.madurez}`)

  r = await diag(nov.l, { ...N.basico }); ok(r.status === 200 && r.j.resultado.apto === true, 'uso básico (chat, textos, imágenes simples, 25/100): SÍ apto, es su cliente', `madurez ${r.j?.resultado?.madurez}`)
  ok(/escribe=1/.test(await pagar(nov.i)), '/pagar exige que la persona escriba primero por WhatsApp')
  await rest(`academy_leads?id=eq.${nov.l.id}`, { method: 'PATCH', body: JSON.stringify({ ultimo_inbound_at: new Date().toISOString() }) })
  const loc = await pagar(nov.i); ok(!/diagnostico=1|fuera_perfil=1/.test(loc) && loc !== '', '/pagar de un novato queda habilitado', loc.slice(0, 60))
  // Bienvenida y empujes de pago: solo tras aprobar el diagnóstico (no al dejar los datos ni si queda fuera de perfil)
  await new Promise((r) => setTimeout(r, 4000))
  const segNov = await rest(`academy_seguimientos?lead_id=eq.${nov.l.id}&select=tipo`), segAvz = await rest(`academy_seguimientos?lead_id=eq.${avz.l.id}&select=tipo`), segVac = await rest(`academy_seguimientos?lead_id=eq.${vac.l.id}&select=tipo`)
  ok(segNov.length === 0, 'el novato aprobado NO recibe nada hasta que ÉL escriba por WhatsApp (costo cero)', String(segNov.length))
  ok(segAvz.length === 0, 'quien queda fuera de perfil NO recibe mensajes de pago', String(segAvz.length))
  ok(segVac.length === 0, 'quien no completó el diagnóstico NO recibe bienvenida', String(segVac.length))
  // Nivel admitido por curso: con máximo 67, quien la usa de vez en cuando (33) entra; con 100 entra cualquiera.
  await rest(`academy_cursos?id=eq.${cid}`, { method: 'PATCH', body: JSON.stringify({ contenido: { madurez_maxima: 67 } }) })
  const mid = await persona('Prueba Medio', '593990000104')
  await rest(`academy_leads?id=eq.${mid.l.id}`, { method: 'PATCH', body: JSON.stringify({ ultimo_inbound_at: new Date().toISOString() }) })
  r = await diag(mid.l, { ...N.intermedio }); ok(r.status === 200 && r.j.resultado.apto === true, 'curso con máximo 67: intermedio (60) SÍ entra', `madurez ${r.j?.resultado?.madurez}`)
  ok(!/fuera_perfil=1|diagnostico=1/.test(await pagar(mid.i)), '/pagar habilitado con ese máximo')
  r = await diag(mid.l, { ...N.avanzado }); ok(r.status === 200 && r.j.resultado.apto === false, 'curso con máximo 67: avanzado (100) NO entra')
  await rest(`academy_cursos?id=eq.${cid}`, { method: 'PATCH', body: JSON.stringify({ contenido: { madurez_maxima: 100 } }) })
  r = await diag(mid.l, { ...N.avanzado }); ok(r.status === 200 && r.j.resultado.apto === true, 'curso con máximo 100 (sin filtro): entra cualquiera')
} finally {
  if (cid) {
    const ins = await rest(`academy_inscripciones?curso_id=eq.${cid}&select=id`)
    if (ins.length) await rest(`academy_pagos?inscripcion_id=in.(${ins.map((x) => x.id).join(',')})`, { method: 'DELETE' })
    await rest(`academy_leads?curso_id=eq.${cid}`, { method: 'DELETE' })
    await rest(`academy_cursos?id=eq.${cid}`, { method: 'DELETE' })
  }
  console.log('limpio · cursos temporales restantes:', (await rest('academy_cursos?slug=eq.prueba-filtro-borrar&select=id')).length)
}
