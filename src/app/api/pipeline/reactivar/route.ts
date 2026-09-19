// Reactivación de leads dormidos: los que nunca conversaron o llevan meses sin contacto.
// No envía nada por su cuenta: encola seguimientos que escribe el Seguimiento V6 y valida el supervisor.
// Ritmo bajo por día (config en el Panel de Control) para no quemar el número de WhatsApp.
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { verifyAuth } from '@/lib/auth-helpers'
import { activa, config, registrarEjecucion } from '@/lib/automatizaciones'

export const maxDuration = 60
const INSTRUCCION = 'Reactivación: el cliente escribió hace tiempo y no avanzó. Mensaje corto y cordial, recordar quiénes somos, preguntar si sigue interesado y ofrecer resolver dudas. Sin precios ni promesas.'

async function autorizado(request: NextRequest) {
  const bearer = request.headers.get('authorization')?.replace('Bearer ', '')
  const cabecera = request.headers.get('x-webhook-secret')
  if (bearer && bearer === process.env.CRON_SECRET) return true
  if (cabecera && [process.env.N8N_WEBHOOK_SECRET, process.env.N8N_WEBHOOK_SECRET_NUEVO].includes(cabecera)) return true
  return (await verifyAuth(request))?.agent.role === 'superadmin'
}

async function reactivar(limite: number, simular: boolean) {
  const s = getServiceClient()
  const hace45 = new Date(Date.now() - 45 * 86400e3).toISOString()
  // Candidatos: abiertos, con teléfono, sin seguimiento pendiente y sin contacto reciente.
  const { data: leads } = await s.from('leads')
    .select('id,nombre,telefono,stage,temperature,ultimo_contacto,ultimo_inbound_at,servicio_detalle,created_at')
    .filter('stage', 'in', '(nuevo,contactado,calificado,cotizado)')
    .not('telefono', 'is', null)
    .or(`ultimo_contacto.is.null,ultimo_contacto.lt.${hace45}`)
    .order('presupuesto_estimado', { ascending: false, nullsFirst: false })
    .limit(limite * 4)

  const ids = (leads || []).map((l) => l.id)
  if (!ids.length) return { candidatos: 0, encolados: 0, leads: [] }
  const [{ data: pendientes }, { data: recientes }] = await Promise.all([
    s.from('scheduled_follow_ups').select('lead_id').in('lead_id', ids).eq('status', 'pending'),
    s.from('lead_activities').select('lead_id').in('lead_id', ids).eq('type', 'seguimiento_auto').gte('created_at', hace45),
  ])
  const excluidos = new Set([...(pendientes || []), ...(recientes || [])].map((x: any) => x.lead_id))
  const elegidos = (leads || []).filter((l) => !excluidos.has(l.id)).slice(0, limite)

  if (!simular && elegidos.length) {
    const ahora = new Date()
    const filas = elegidos.map((l, i) => {
      const cuando = new Date(ahora)
      cuando.setMinutes(cuando.getMinutes() + i * 12)   // uno cada 12 minutos: nada de ráfagas
      return { lead_id: l.id, sequence_id: 'reactivacion', step_number: 1, scheduled_at: cuando.toISOString(), message_template: INSTRUCCION, message_type: 'whatsapp', status: 'pending' }
    })
    const { error } = await s.from('scheduled_follow_ups').insert(filas)
    if (error) throw error
    await registrarEjecucion('reactivacion', `${filas.length} leads encolados`)
  }
  return { candidatos: (leads || []).length, encolados: elegidos.length, leads: elegidos.map((l) => ({ id: l.id, nombre: l.nombre, stage: l.stage, temperature: l.temperature, ultimo_contacto: l.ultimo_contacto })) }
}

export async function GET(request: NextRequest) {
  if (!(await autorizado(request))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!(await activa('reactivacion'))) return NextResponse.json({ apagada: true })
  const max = Number((await config('reactivacion')).max_por_dia) || 15
  return NextResponse.json(await reactivar(max, false))
}

export async function POST(request: NextRequest) {
  if (!(await autorizado(request))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const b = await request.json().catch(() => ({}))
  const max = Math.min(Number(b.limite) || Number((await config('reactivacion')).max_por_dia) || 15, 50)
  return NextResponse.json(await reactivar(max, b.simular !== false ? b.simular === true : false))
}
