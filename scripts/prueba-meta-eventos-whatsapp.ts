// Prueba sin base ni red de lib/meta-eventos-whatsapp.ts (qué etapas le toca contar a Meta).
// Uso: npx tsx scripts/prueba-meta-eventos-whatsapp.ts
import assert from 'node:assert/strict'
import { eventosEsperados, normalizarCtwa } from '../src/lib/meta-eventos-whatsapp'

const clic = '2026-11-08T10:00:00.000Z'
const lead = { id: 'L1', stage: 'nuevo', monto_cerrado: null, ctwa_clid: 'ARAkLkA8rmlFeiCktEJQ-QTwRiyYHAFDLMNDBH0CD3qpjd0HR4irJ6LEkR7JwFF4XvnO', ctwa_at: clic, ctwa_canal: 'inmo', created_at: clic, es_prueba: false }

assert.equal(normalizarCtwa(''), null)
assert.equal(normalizarCtwa('con espacio no'), null)
assert.equal(normalizarCtwa(lead.ctwa_clid, clic, 'aiuda')?.ctwa_canal, 'aiuda')
assert.equal(normalizarCtwa(lead.ctwa_clid, clic, 'x')?.ctwa_canal, 'inmo')

assert.deepEqual(eventosEsperados(lead, []).map((e) => e.evento), ['LeadSubmitted'])
assert.deepEqual(eventosEsperados({ ...lead, stage: 'calificado' }, []).map((e) => e.evento), ['LeadSubmitted', 'QualifiedLead'])
assert.deepEqual(eventosEsperados({ ...lead, es_prueba: true }, []), [])
assert.deepEqual(eventosEsperados({ ...lead, ctwa_clid: '' }, []), [])

const cobros = [
  { id: 'C1', lead_id: 'L1', monto: 600, pagado_at: '2026-11-09T10:00:00.000Z', estado: 'pagado' },
  { id: 'C2', lead_id: 'OTRO', monto: 900, pagado_at: null, estado: 'pagado' },
]
const conPago = eventosEsperados({ ...lead, stage: 'negociacion' }, cobros)
assert.deepEqual(conPago.map((e) => `${e.evento}:${e.clave}:${e.valor}`), ['LeadSubmitted:lead-L1:null', 'QualifiedLead:cal-L1:null', 'Purchase:cobro-C1:600'])

// Ganado sin cobro registrado: compra por el monto cerrado. Con cobro: no se duplica.
assert.deepEqual(eventosEsperados({ ...lead, stage: 'cerrado_ganado', monto_cerrado: 45000 }, []).filter((e) => e.evento === 'Purchase').map((e) => e.clave), ['venta-L1'])
assert.equal(eventosEsperados({ ...lead, stage: 'cerrado_ganado', monto_cerrado: 45000 }, cobros).filter((e) => e.evento === 'Purchase').length, 1)

// Ningún evento antes del clic (Meta lo descarta).
const antes = eventosEsperados({ ...lead, stage: 'calificado' }, [{ id: 'C3', lead_id: 'L1', monto: 10, pagado_at: '2026-01-01T00:00:00.000Z', estado: 'pagado' }])
assert.ok(antes.every((e) => e.event_time >= Math.floor(new Date(clic).getTime() / 1000)))

console.log('OK · meta-eventos-whatsapp')
