// Prueba el botón «Pagar ahora» contra PRODUCCIÓN con un curso, persona e inscripción temporales (todo se borra al final).
// Comprueba que PayPhone crea el link con el monto de la etapa vigente + recargo, y que reutiliza el link. NO cobra nada.
// Dispara UN evento InitiateCheckout al Pixel real (con datos falsos): es la única huella.
//   node --env-file=.env.local scripts/academy-pruebas/prueba-payphone.mjs
const B = process.env.BASE || 'https://crm.321archlab.com'
const U = process.env.NEXT_PUBLIC_SUPABASE_URL, K = process.env.SUPABASE_SERVICE_ROLE_KEY
const H = { apikey: K, Authorization: `Bearer ${K}`, 'Content-Type': 'application/json', Prefer: 'return=representation' }
const rest = async (p, o = {}) => { const r = await fetch(`${U}/rest/v1/${p}`, { headers: H, ...o }); const t = await r.text(); try { return JSON.parse(t) } catch { return t } }
const ok = (c, m, x = '') => console.log(c ? 'OK  ' : 'FALLA', m, x)
let cid
try {
  const [c] = await rest('academy_cursos', { method: 'POST', body: JSON.stringify({ titulo: 'Prueba PayPhone borrar', slug: 'prueba-payphone-borrar', estado: 'publicado', publicado_at: new Date().toISOString(), cupo: 5, recargo_tarjeta_pct: 6 }) })
  cid = c.id
  await rest('academy_precios', { method: 'POST', body: JSON.stringify({ curso_id: cid, nombre: 'Prueba', orden: 1, precio: 1, precio_lista: 1, iva_pct: 0, desde: new Date(Date.now() - 86400000).toISOString(), hasta: new Date(Date.now() + 86400000).toISOString(), activo: true }) })
  const [l] = await rest('academy_leads', { method: 'POST', body: JSON.stringify({ nombre: 'Prueba PayPhone', telefono: '593990000099', email: 'prueba-payphone@prueba.invalid', curso_id: cid, consentimiento: true, fuente: 'prueba' }) })
  const [i] = await rest('academy_inscripciones', { method: 'POST', body: JSON.stringify({ lead_id: l.id, curso_id: cid, estado: 'pendiente' }) })
  if (!i?.id) throw new Error('no se creó la inscripción: ' + JSON.stringify(i))
  // /pagar exige diagnóstico apto y que la persona haya escrito primero por WhatsApp (reglas posteriores a la primera versión de esta prueba).
  await rest('academy_diagnosticos', { method: 'POST', body: JSON.stringify({ lead_id: l.id, respuestas: {}, resultado: { madurez: 0, apto: true } }) })
  await rest(`academy_leads?id=eq.${l.id}`, { method: 'PATCH', body: JSON.stringify({ ultimo_inbound_at: new Date().toISOString() }) })
  const pedir = async () => { const r = await fetch(`${B}/api/academy/pagar/${i.id}`, { redirect: 'manual' }); return r.headers.get('location') || '' }
  const loc = await pedir()
  ok(/pay\.payphone|payphonetodoesposible|ppls\.me|payp\.page\.link/i.test(loc), 'el botón redirige a un link de PayPhone', loc.slice(0, 70))
  const pagos = await rest(`academy_pagos?inscripcion_id=eq.${i.id}&select=referencia,monto,estado,link`)
  ok(pagos.length === 1 && Number(pagos[0].monto) === 1.06, 'monto = $1 × 1,06 = $1,06 (fórmula única del precio publicado)', JSON.stringify(pagos.map((p) => ({ monto: p.monto, ref: p.referencia }))))
  ok((await pedir()) === loc, 'una segunda pulsación reutiliza el mismo link')
  const [ins] = await rest(`academy_inscripciones?id=eq.${i.id}&select=monto,precio_id`)
  ok(Number(ins.monto) === 1, 'la inscripción guarda el precio de la etapa vigente')
  const k = process.env.PAYPHONE_NOTIF_SECRET
  let r = await fetch(`${B}/api/academy/payphone?k=mala`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ clientTransactionId: pagos[0]?.referencia }) })
  ok(r.status === 401 || r.status === 403, 'la notificación sin el secreto correcto se rechaza', String(r.status))
  r = await fetch(`${B}/api/academy/payphone?k=${k}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ clientTransactionId: pagos[0]?.referencia, statusCode: 3, transactionStatus: 'Approved', amount: 106 }) })
  const [despues] = await rest(`academy_inscripciones?id=eq.${i.id}&select=estado`)
  ok(despues.estado !== 'pagada', 'una notificación falsa (sin pago real en PayPhone) NO marca como pagada', `${r.status} · estado=${despues.estado}`)
} finally {
  if (cid) {
    await rest(`academy_pagos?inscripcion_id=in.(${(await rest(`academy_inscripciones?curso_id=eq.${cid}&select=id`)).map((x) => x.id).join(',') || '00000000-0000-0000-0000-000000000000'})`, { method: 'DELETE' })
    await rest(`academy_leads?curso_id=eq.${cid}`, { method: 'DELETE' })
    await rest(`academy_cursos?id=eq.${cid}`, { method: 'DELETE' })
  }
  const sobran = await rest('academy_cursos?slug=eq.prueba-payphone-borrar&select=id')
  console.log('limpio · cursos temporales restantes:', sobran.length)
}
