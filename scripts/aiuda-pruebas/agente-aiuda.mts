// Prueba del agente de AiUDA con datos reales (catálogo, calendario, cursos) y un teléfono de demo (prefijo 999: nunca se envía nada real).
// No agenda: ningún mensaje elige horario. Crea un lead y un alumno TEMPORALES y los borra al final. Gasta ≈ $0,01 de IA.
//   $env:DIRECCION_TELEFONO='+999000000000'; npx --yes tsx --env-file=.env.local scripts/aiuda-pruebas/agente-aiuda.mts
import { getServiceClient } from '../../src/lib/supabase'
import { turnoAiuda } from '../../src/lib/aiuda/agente'

if (!String(process.env.DIRECCION_TELEFONO || '').replace(/\D/g, '').startsWith('999')) throw new Error('Pon DIRECCION_TELEFONO=+999… para que ningún aviso le llegue a Byron.')
const db = getServiceClient()
const TEL = '+999000004242'
const limpiar = async () => {
  const { data: l } = await db.from('leads').select('id').like('telefono', '%000004242')
  for (const x of l || []) { await db.from('lead_activities').delete().eq('lead_id', x.id); await db.from('citas').delete().eq('lead_id', x.id); await db.from('scheduled_follow_ups').delete().eq('lead_id', x.id); await db.from('notificaciones').delete().like('enlace', `%${x.id}%`); await db.from('leads').delete().eq('id', x.id) }
  const { data: a } = await db.from('academy_leads').select('id').like('telefono', '%000004242')
  for (const x of a || []) { await db.from('academy_seguimientos').delete().eq('lead_id', x.id); await db.from('academy_actividades').delete().eq('lead_id', x.id); await db.from('academy_inscripciones').delete().eq('lead_id', x.id); await db.from('academy_leads').delete().eq('id', x.id) }
}
await limpiar()
try {
  const turnos = [
    'Hola, necesito un agente de WhatsApp que atienda a los pacientes de mi clínica',
    'Somos Clínica Demo en Quito, tenemos 3 sedes. Podríamos invertir unos 3000 dólares y lo queremos para diciembre. Decido yo con mi socio.',
    'Y también quisiera un curso de prompts para mi equipo, ¿tienen talleres?',
  ]
  for (const t of turnos) {
    const r = await turnoAiuda({ telefono: TEL, nombre: 'Prueba AiUDA', texto: t })
    console.log(`\n👤 ${t}\n🤖 ${r.respuesta}\n   necesita_humano=${r.necesita_humano}${r.motivo ? ` · ${r.motivo}` : ''}`)
  }
  const { data: l } = await db.from('leads').select('nombre,familia,service_type,stage,temperature,tags,presupuesto_estimado,servicio_detalle').like('telefono', '%000004242').single()
  console.log('\nFicha en el CRM:', JSON.stringify(l))
  const { count } = await db.from('citas').select('id', { count: 'exact', head: true }).in('lead_id', [((await db.from('leads').select('id').like('telefono', '%000004242').single()).data?.id) || ''])
  console.log('Citas creadas (debe ser 0):', count)
} finally {
  await limpiar()
  console.log('Limpio.')
}
