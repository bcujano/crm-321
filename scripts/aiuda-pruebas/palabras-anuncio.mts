// Prueba de las palabras de los anuncios de AiUDA con datos reales (lista en academy_config, catálogo, cursos) y teléfonos de demo (prefijo
// 999: nunca se envía nada real; el agente solo devuelve el texto). Crea leads y alumnos TEMPORALES y los borra al final. Gasta ≈ $0,01 de IA.
//   $env:DIRECCION_TELEFONO='+999000000000'; npx --yes tsx --env-file=.env.local scripts/aiuda-pruebas/palabras-anuncio.mts
import { getServiceClient } from '../../src/lib/supabase'
import { turnoAiuda } from '../../src/lib/aiuda/agente'

if (!String(process.env.DIRECCION_TELEFONO || '').replace(/\D/g, '').startsWith('999')) throw new Error('Pon DIRECCION_TELEFONO=+999… para que ningún aviso le llegue a Byron.')
const db = getServiceClient()
const TELS = ['+999000004343', '+999000004344', '+999000004345']
const limpiar = async () => {
  for (const t of TELS) {
    const u = t.slice(-9)
    const { data: l } = await db.from('leads').select('id').like('telefono', `%${u}`)
    for (const x of l || []) { await db.from('lead_activities').delete().eq('lead_id', x.id); await db.from('citas').delete().eq('lead_id', x.id); await db.from('scheduled_follow_ups').delete().eq('lead_id', x.id); await db.from('notificaciones').delete().like('enlace', `%${x.id}%`); await db.from('leads').delete().eq('id', x.id) }
    const { data: a } = await db.from('academy_leads').select('id').like('telefono', `%${u}`)
    for (const x of a || []) { await db.from('academy_seguimientos').delete().eq('lead_id', x.id); await db.from('academy_actividades').delete().eq('lead_id', x.id); await db.from('academy_inscripciones').delete().eq('lead_id', x.id); await db.from('academy_leads').delete().eq('id', x.id) }
  }
}
await limpiar()
try {
  const casos: [string, string[]][] = [
    [TELS[0], ['DIAGNOSTICO', 'Tengo una ferretería en Quito y no alcanzo a responder los WhatsApp. ¿Me pasas otra vez el enlace del diagnóstico?']],
    [TELS[1], ['Hola, quiero info del IAGENTE']],
    [TELS[2], ['2AM']],
  ]
  for (const [tel, turnos] of casos) {
    for (const t of turnos) {
      const r = await turnoAiuda({ telefono: tel, nombre: 'Prueba Anuncio', texto: t, referral: { source_id: 'demo-anuncio', headline: 'Anuncio de prueba' } })
      console.log(`\n👤 ${t}\n🤖 ${r.respuesta}\n   necesita_humano=${r.necesita_humano}${r.motivo ? ` · ${r.motivo}` : ''}`)
    }
    const { data: l } = await db.from('leads').select('nombre,familia,stage,tags').like('telefono', `%${tel.slice(-9)}`).maybeSingle()
    console.log('Ficha en el CRM:', JSON.stringify(l))
  }
} finally {
  await limpiar()
  console.log('\nLimpio.')
}
