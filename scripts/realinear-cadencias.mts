// Realinea la cadencia de los leads cuya secuencia no corresponde a su etapa (p. ej. etapa «calificado» pero siguiendo «post_nuevo»).
// Cancela lo pendiente y arma la secuencia de su etapa actual, SIN repetir el primer toque: el primer envío sale 7 días después de hoy.
// Respeta bajas, pausas, pruebas, prioritarios y clientes de AiUDA. Simulacro por defecto.
//   npx tsx --env-file=.env.local scripts/realinear-cadencias.mts [--aplicar]
import { getServiceClient } from '../src/lib/supabase'
import { autoActivateSequence } from '../src/lib/leads-service'
import { leadsPrioritarios, esClienteAiuda, secuenciaDeEtapa } from '../src/lib/cadencia'
const aplicar = process.argv.includes('--aplicar')
const db = getServiceClient()
const { data: leads } = await db.from('leads').select('*').not('secuencia_activa', 'is', null)
const prioritarios = await leadsPrioritarios()
const ahora = Date.now()
// Una fila con plantilla fijada a mano («plantilla:crm321_…») es una decisión de Byron: ese lead no se toca.
const { data: fijadas } = await db.from('scheduled_follow_ups').select('lead_id').eq('status', 'pending').like('message_template', 'plantilla:%')
const fijados = new Set((fijadas || []).map((f) => f.lead_id))
const lote: { id: string; nombre: string; stage: string; de: string; a: string }[] = []
for (const l of leads || []) {
  if (fijados.has(l.id) || l.es_prueba || l.no_contactar || esClienteAiuda(l) || prioritarios.has(l.id) || (l.pausa_hasta && new Date(l.pausa_hasta).getTime() > ahora)) continue
  if (l.secuencia_activa === 'reactivacion' || String(l.stage).startsWith('cerrado')) continue
  const seq = await secuenciaDeEtapa(l.stage, l.familia)
  if (seq && seq.id !== l.secuencia_activa) lote.push({ id: l.id, nombre: l.nombre, stage: l.stage, de: l.secuencia_activa, a: seq.id })
}
console.log(`${aplicar ? 'APLICANDO' : 'SIMULACRO'}: ${lote.length} leads con secuencia que no es la de su etapa`)
for (const x of lote) console.log(`- ${x.nombre} [${x.stage}] ${x.de} → ${x.a}`)
if (aplicar) {
  let ok = 0
  for (const x of lote) {
    if (await autoActivateSequence(x.id, x.stage, { corrimientoDias: 7 })) ok++
    await new Promise((r) => setTimeout(r, 600))   // regla H: disco limitado, con pausa
  }
  console.log(`listo: ${ok}/${lote.length} realineados`)
}
