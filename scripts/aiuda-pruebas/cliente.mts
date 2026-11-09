// Prueba del agente de AiUDA con un CLIENTE que ya compró (etapa cerrado_ganado), con datos reales del sistema (configuración, IA, calendario)
// y un teléfono de demo (prefijo 999: nunca se envía nada real). Crea un cliente TEMPORAL con su propuesta aceptada y su bienvenida enviada,
// conversa y lo borra al final. Gasta ≈ $0,01 de IA.
//   $env:DIRECCION_TELEFONO='+999000000000'; npx --yes tsx --env-file=.env.local scripts/aiuda-pruebas/cliente.mts
import { getServiceClient } from '../../src/lib/supabase'
import { turnoAiuda } from '../../src/lib/aiuda/agente'

if (!String(process.env.DIRECCION_TELEFONO || '').replace(/\D/g, '').startsWith('999')) throw new Error('Pon DIRECCION_TELEFONO=+999… para que ningún aviso le llegue a Byron.')
const db = getServiceClient()
const TEL = '+999000004347'
const limpiar = async () => {
  const { data: l } = await db.from('leads').select('id').like('telefono', `%${TEL.slice(-9)}`)
  for (const x of l || []) { await db.from('lead_activities').delete().eq('lead_id', x.id); await db.from('citas').delete().eq('lead_id', x.id); await db.from('notificaciones').delete().like('enlace', `%${x.id}%`); await db.from('leads').delete().eq('id', x.id) }
  await db.from('academy_leads').delete().like('telefono', `%${TEL.slice(-9)}`)
}
await limpiar()
try {
  const { data: lead, error } = await db.from('leads').insert({ nombre: 'PEDRO DEMO · COLEGIO DEMO', telefono: TEL, stage: 'cerrado_ganado', familia: 'servicios_ia', source: 'whatsapp', es_prueba: true, tags: ['creator', 'aiuda'], cotizacion_numero: 'AIU-PRUEBA', cotizacion_monto: 3450 }).select('id').single()
  if (error) throw error
  const componentes = ['iAgente de WhatsApp', 'fábrica de reels', 'academia digital', 'plataforma de cursos']
  const bienvenida = 'Hola Pedro, le escribe AiUDA… Ya estamos desarrollando los componentes de su sistema: iAgente de WhatsApp, fábrica de reels, academia digital y plataforma de cursos.'
  await db.from('lead_activities').insert([
    { lead_id: lead.id, type: 'cotizacion', description: 'Propuesta ACEPTADA', metadata: { origen: 'creator', estado: 'aceptada', numero: 'AIU-PRUEBA', setup_total: 3450, mensual_total: 172.5, pagos: [{ concepto: 'al aprobar el diseño de la solución', monto: 1725 }, { concepto: 'a la entrega y puesta en marcha', monto: 1725 }] } },
    { lead_id: lead.id, type: 'nota', description: 'Bienvenida', metadata: { canal: 'aiuda', bienvenida: 'enviada', componentes, enviar_en: new Date().toISOString(), aprobada: true } },
    { lead_id: lead.id, type: 'mensaje', description: 'Bienvenida enviada', metadata: { canal: 'aiuda', direccion: 'out', rol: 'agente', texto: bienvenida } },
  ])
  for (const t of ['Muchas gracias, qué buena noticia 🙌', '¿Para cuándo estaría lista la academia digital?', '¿Cuánto me toca pagar y cuándo?', 'Quiero una reunión para ver los cursos de mi academia']) {
    const r = await turnoAiuda({ telefono: TEL, nombre: 'Pedro', texto: t })
    console.log(`\n👤 ${t}\n🤖 ${r.respuesta}\n   necesita_humano=${r.necesita_humano}${r.motivo ? ` · ${r.motivo}` : ''}`)
  }
  const { data: l } = await db.from('leads').select('stage,tags').eq('id', lead.id).single()
  const { count } = await db.from('academy_leads').select('id', { count: 'exact', head: true }).like('telefono', `%${TEL.slice(-9)}`)
  console.log('\nFicha:', JSON.stringify(l), '· alumnos de Academy creados:', count)
} finally {
  await limpiar()
  console.log('Limpio.')
}
