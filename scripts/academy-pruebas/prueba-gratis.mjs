// Curso GRATUITO (precio $0): diagnóstico → /pagar confirma el lugar sin cobrar. Persona temporal que se borra.
// Usa el servidor local seguro (sin Pixel): BASE=http://localhost:3322 node --env-file=.env.local scripts/academy-pruebas/prueba-gratis.mjs [slug]
const B = process.env.BASE || 'http://localhost:3322'
const U = process.env.NEXT_PUBLIC_SUPABASE_URL, K = process.env.SUPABASE_SERVICE_ROLE_KEY
const H = { apikey: K, Authorization: `Bearer ${K}`, 'Content-Type': 'application/json', Prefer: 'return=representation' }
const rest = async (p, o = {}) => { const r = await fetch(`${U}/rest/v1/${p}`, { headers: H, ...o }); const t = await r.text(); try { return JSON.parse(t) } catch { return t } }
const ok = (c, m, x = '') => console.log(c ? 'OK  ' : 'FALLA', m, x)
const slug = process.argv[2] || 'ordena-tus-clientes-sin-excel'
let leadId
try {
  const [c] = await rest(`academy_cursos?slug=eq.${slug}&select=id,titulo`)
  const [pr] = await rest(`academy_precios?curso_id=eq.${c.id}&select=id,precio`)
  ok(Number(pr.precio) === 0, 'el curso tiene etapa de precio $0', c.titulo)
  const [l] = await rest('academy_leads', { method: 'POST', body: JSON.stringify({ nombre: 'Prueba Gratis', telefono: '593990000777', curso_id: c.id, consentimiento: true, fuente: 'prueba' }) })
  leadId = l.id
  const [i] = await rest('academy_inscripciones', { method: 'POST', body: JSON.stringify({ lead_id: l.id, curso_id: c.id, estado: 'pendiente', precio_id: pr.id }) })
  const pagar = async () => (await fetch(`${B}/api/academy/pagar/${i.id}`, { redirect: 'manual' })).headers.get('location') || ''
  ok(/diagnostico=1/.test(await pagar()), 'sin diagnóstico no confirma')
  const d = await fetch(`${B}/api/academy/publico/diagnostico`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ lead_id: l.id, respuestas: { tiene_negocio: 'si', usa_ia: 'no' } }) })
  const dj = await d.json(); ok(d.status === 200 && dj.resultado.apto, 'diagnóstico apto', `IA ${dj.resultado?.madurez}/100 · encaje ${dj.resultado?.ajuste_consultoria}`)
  ok(/escribe=1/.test(await pagar()), 'exige que la persona escriba primero por WhatsApp')
  await rest(`academy_leads?id=eq.${l.id}`, { method: 'PATCH', body: JSON.stringify({ ultimo_inbound_at: new Date().toISOString() }) })
  const loc = await pagar()
  ok(/gratis=1/.test(loc), '/pagar confirma el lugar sin cobrar y vuelve con el aviso', loc.slice(0, 80))
  const [ins] = await rest(`academy_inscripciones?id=eq.${i.id}&select=estado,monto,forma_pago`)
  ok(ins.estado === 'pagada' && Number(ins.monto) === 0 && ins.forma_pago === 'gratis', 'inscripción confirmada con monto 0 y forma «gratis»', JSON.stringify(ins))
  const pagos = await rest(`academy_pagos?inscripcion_id=eq.${i.id}&select=id`)
  ok(Array.isArray(pagos) && pagos.length === 0, 'no se creó ningún cobro ni link de PayPhone')
  const [le] = await rest(`academy_leads?id=eq.${l.id}&select=etapa`)
  ok(le.etapa === 'pagado', 'la persona pasa a «Pagó» (inscrita) en el pipeline', le.etapa)
  const html = await (await fetch(`${B}/a/${slug}?vp=x`)).text()
  ok(html.length > 1000, 'la landing responde', String(html.length))
} finally {
  if (leadId) await rest(`academy_leads?id=eq.${leadId}`, { method: 'DELETE' })
  const sobran = leadId ? await rest(`academy_leads?id=eq.${leadId}&select=id`) : []
  console.log('limpio · personas temporales restantes:', sobran.length)
}
