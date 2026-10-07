// Registra UNA vez cada evento en el Pixel de Academy (para que Ads Manager lo ofrezca como evento de conversión) y crea las
// audiencias y la conversión personalizada. Los eventos llevan datos falsos y valor simbólico ($1) y se identifican como «activación».
//   node --env-file=.env.local scripts/academy-pruebas/meta-activar-eventos.mjs [eventos|audiencias|registro]
//   «registro» = solo CompleteRegistration (inscripción a un curso gratuito; Byron lo pidió activo el 2026-10-07).
import { createHash, randomBytes } from 'node:crypto'
const T = process.env.META_PAGE_ACCESS_TOKEN, P = process.env.ACADEMY_PIXEL_ID
const AD = (process.env.META_AD_ACCOUNT_ID || '').startsWith('act_') ? process.env.META_AD_ACCOUNT_ID : 'act_' + process.env.META_AD_ACCOUNT_ID
const V = 'https://graph.facebook.com/v22.0'
const sha = (v) => createHash('sha256').update(v.trim().toLowerCase()).digest('hex')
const [, , que = 'todo'] = process.argv
const post = async (path, body) => { const r = await fetch(`${V}/${path}?access_token=${T}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); return { s: r.status, j: await r.json() } }

if (que === 'todo' || que === 'eventos') {
  const base = { action_source: 'website', event_source_url: 'https://academy.321archlab.com/taller-prompting', user_data: { em: [sha('activacion-pixel@321archlab.com')], ph: [sha('593990000000')] } }
  const eventos = [
    { event_name: 'Purchase', custom_data: { currency: 'USD', value: 1, content_name: 'Activación del Pixel', content_type: 'product', content_ids: ['taller-prompting'] } },
    { event_name: 'LeadCalificado', custom_data: { content_name: 'Activación del Pixel', content_ids: ['taller-prompting'] } },
    { event_name: 'Contact', custom_data: { content_name: 'Activación del Pixel', content_ids: ['taller-prompting'] } },
    { event_name: 'ViewContent', custom_data: { content_name: 'Activación del Pixel', content_ids: ['taller-prompting'], content_type: 'product' } },
  ].map((e) => ({ ...base, ...e, event_time: Math.floor(Date.now() / 1000), event_id: `activacion-${e.event_name}-${randomBytes(3).toString('hex')}` }))
  const r = await post(`${P}/events`, { data: eventos })
  console.log('eventos enviados:', r.s, JSON.stringify(r.j))
}

if (que === 'registro') {
  const e = { action_source: 'website', event_source_url: 'https://academy.321archlab.com/taller-prompting', user_data: { em: [sha('activacion-pixel@321archlab.com')], ph: [sha('593990000000')] }, event_name: 'CompleteRegistration', custom_data: { content_name: 'Activación del Pixel', content_ids: ['taller-prompting'], content_type: 'product', content_category: 'curso' }, event_time: Math.floor(Date.now() / 1000), event_id: `activacion-CompleteRegistration-${randomBytes(3).toString('hex')}` }
  const r = await post(`${P}/events`, { data: [e] })
  console.log('registro enviado:', r.s, JSON.stringify(r.j))
}

if (que === 'todo' || que === 'audiencias') {
  const regla = (eventos, dias, extra) => ({ inclusions: { operator: 'or', rules: [{ event_sources: [{ id: P, type: 'pixel' }], retention_seconds: dias * 86400, filter: { operator: 'and', filters: eventos } }] }, ...(extra ? { exclusions: extra } : {}) })
  const ev = (nombre) => ({ field: 'event', operator: 'eq', value: nombre })
  const excluyeCompra = (dias) => ({ operator: 'or', rules: [{ event_sources: [{ id: P, type: 'pixel' }], retention_seconds: dias * 86400, filter: { operator: 'and', filters: [ev('Purchase')] } }] })
  const audiencias = [
    ['Academy · Abandonaron el pago (14 d, sin compra)', 'Entraron a pagar y no compraron: para remarketing.', regla([ev('InitiateCheckout')], 14, excluyeCompra(14))],
    ['Academy · Visitaron la landing (30 d, sin inscribirse)', 'Vieron el curso y no dejaron sus datos.', regla([ev('ViewContent')], 30, { operator: 'or', rules: [{ event_sources: [{ id: P, type: 'pixel' }], retention_seconds: 30 * 86400, filter: { operator: 'and', filters: [ev('Lead')] } }] })],
    ['Academy · Calificados sin pagar (30 d)', 'Pasaron el diagnóstico y no pagaron.', regla([ev('LeadCalificado')], 30, excluyeCompra(30))],
    ['Academy · Compradores (180 d)', 'Para excluirlos de anuncios de captación o hacerles ofertas nuevas.', regla([ev('Purchase')], 180)],
  ]
  for (const [name, description, rule] of audiencias) {
    const r = await post(`${AD}/customaudiences`, { name, description, rule: JSON.stringify(rule), prefill: true })
    console.log('audiencia', name, '→', r.s, JSON.stringify(r.j).slice(0, 220))
  }
  const cc = await post(`${AD}/customconversions`, { name: 'Academy · Lead calificado', event_source_id: P, custom_event_type: 'LEAD', rule: JSON.stringify({ and: [{ event: { eq: 'LeadCalificado' } }] }) })
  console.log('conversión personalizada:', cc.s, JSON.stringify(cc.j).slice(0, 260))
}
