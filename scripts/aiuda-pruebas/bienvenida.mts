// Prueba de la bienvenida de AiUDA con datos reales (texto en academy_config, estado de la plantilla en Meta) y un teléfono de demo (prefijo
// 999: nunca se envía nada real). Crea un cliente TEMPORAL de AiUDA, le prepara la bienvenida con los entregables en bruto de CREATOR,
// la aprueba, simula la corrida de las 7:00 y lo borra al final.
//   npx --yes tsx --env-file=.env.local scripts/aiuda-pruebas/bienvenida.mts
import { getServiceClient } from '../../src/lib/supabase'
import { enviarBienvenidas, guardarBienvenida, leerBienvenida, prepararBienvenida, vistaPrevia } from '../../src/lib/aiuda/bienvenida'

const db = getServiceClient()
const TEL = '+999000004346'
const limpiar = async () => {
  const { data: l } = await db.from('leads').select('id').like('telefono', `%${TEL.slice(-9)}`)
  for (const x of l || []) { await db.from('lead_activities').delete().eq('lead_id', x.id); await db.from('leads').delete().eq('id', x.id) }
}
await limpiar()
try {
  const { data: lead, error } = await db.from('leads').insert({ nombre: 'PRUEBA BIENVENIDA · EMPRESA DEMO', telefono: TEL, stage: 'cerrado_ganado', familia: 'servicios_ia', source: 'whatsapp', es_prueba: true, tags: ['aiuda'] }).select('id').single()
  if (error) throw error
  const desde = new Date('2026-11-09T02:00:00Z') // domingo 21:00 en Ecuador
  const r = await prepararBienvenida({ lead_id: lead.id, componentes: ['CONTENIDO', 'PUBLICIDAD', 'FABRICA DE REELS', 'FABRICA DE CARRUSELES', 'EBOOK', 'CURSOS', 'iAgente WA', 'ebook'], desde, propuesta: 'AIU-PRUEBA' })
  console.log('Preparada:', JSON.stringify(r))
  const segunda = await prepararBienvenida({ lead_id: lead.id, componentes: ['x'] })
  console.log('Segunda vez:', segunda.omitida)
  const sim1 = await enviarBienvenidas({ simular: true, ahora: new Date('2026-11-09T12:05:00Z') })
  console.log('Sin aprobar →', JSON.stringify(sim1.plan?.find((p) => p.lead_id === lead.id)))
  await guardarBienvenida(lead.id, { componentes: ['iAgente de WhatsApp', 'sistema de marketing y ventas', 'fábrica de reels', 'fábrica de carruseles', 'plataforma de contenido y anuncios automatizados', 'academia digital', 'plataforma de cursos', 'fábrica de ebooks'], aprobada: true }, 'prueba')
  const b = await leerBienvenida(lead.id)
  console.log('Aprobada:', b?.aprobada, b?.enviar_en)
  console.log('\nTexto:\n' + (await vistaPrevia(lead.id, b!.componentes)))
  const antes = await enviarBienvenidas({ simular: true, ahora: new Date('2026-11-09T11:55:00Z') })
  console.log('\n6:55 →', JSON.stringify(antes.plan?.find((p) => p.lead_id === lead.id)))
  const sim2 = await enviarBienvenidas({ simular: true, ahora: new Date('2026-11-09T12:05:00Z') })
  console.log('7:05 →', JSON.stringify(sim2.plan?.find((p) => p.lead_id === lead.id)))
  const { data: l321 } = await db.from('leads').select('id').eq('familia', 'modular').limit(1).single()
  console.log('Cliente de 321 →', JSON.stringify(await prepararBienvenida({ lead_id: l321!.id, componentes: ['x'] })))
} finally {
  await limpiar()
  console.log('\nLimpio.')
}
