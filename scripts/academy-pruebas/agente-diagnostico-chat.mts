// Prueba del agente de Academy como agente de toda la academia: saludo sin contexto, botón de la landing,
// diagnóstico completo por chat (debe terminar con el link de pago) y un tema que no es de la academia.
// Teléfono falso; todo se borra al final. Gasta ≈ $0,02 de IA.
//   DIRECCION_TELEFONO=+593000000000 ACADEMY_PIXEL_ID= npx --yes tsx --env-file=.env.local scripts/academy-pruebas/agente-diagnostico-chat.mts
import { turnoAcademy } from '../../src/lib/academy/agente'
import { getServiceClient } from '../../src/lib/supabase'

const TEL = '593000000077'
const db = getServiceClient()
const decir = async (texto: string) => {
  const r = await turnoAcademy({ telefono: TEL, nombre: 'Prueba Chat Borrar', texto })
  console.log(`\n> ${texto}\n< ${r.respuesta}${r.necesita_humano ? `  [PERSONA: ${r.motivo}]` : ''}`)
  return r
}
try {
  await decir('Hola, buenas tardes')
  await decir('Hola, quiero inscribirme al Taller de Prompting (21 al 23 de octubre). Quiero hacer mi diagnóstico. Ref: ACA-taller-prompting')
  const respuestas = ['Sí, tengo un estudio contable', 'No, todavía no sé usarla', 'Sí, un estudio contable pequeño']
  let ultimo = ''
  for (const x of respuestas) { ultimo = (await decir(x)).respuesta; if (/\/pagar\//.test(ultimo)) break }
  console.log('\n¿Terminó con link de pago?', /\/pagar\//.test(ultimo) ? 'SÍ' : 'NO')
  await decir('Quiero construir mi casa en Santo Domingo')
} finally {
  const { data } = await db.from('academy_leads').select('id').like('telefono', `%${TEL.slice(-9)}`)
  for (const l of data || []) await db.from('academy_leads').delete().eq('id', l.id)
  console.log(`\nBorradas ${data?.length || 0} filas de prueba.`)
}
