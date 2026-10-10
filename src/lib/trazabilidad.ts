// Trazabilidad del seguimiento: de punta a punta, qué se envió, si llegó, si lo leyeron, si falló y si la persona respondió.
// Escribe en `seguimiento_envios` y `trazas` (SQL 047). Si esas tablas todavía no existen, NO rompe nada: deja el rastro en la Actividad del lead
// y avisa en el registro del servidor, para que el flujo de seguimiento nunca se detenga por falta de una migración.
import { getServiceClient } from '@/lib/supabase'
import { createActivity } from '@/lib/leads-service'
import { PLANTILLAS_INMO } from '@/lib/inmo-plantillas-copy'

export type EstadoEnvio = 'enviado' | 'entregado' | 'leido' | 'fallido'

export interface EnvioNuevo {
  follow_up_id?: string | null; lead_id?: string | null; secuencia?: string | null; paso?: number | null
  modo: 'libre' | 'plantilla'; plantilla?: string | null; variante?: string | null; texto?: string | null
  chatwoot_conversation_id?: number | null; chatwoot_message_id?: number | null; wamid?: string | null
  estado?: EstadoEnvio; error_detalle?: string | null; detalle?: Record<string, unknown>
}

const tablaFalta = (e: { code?: string; message?: string } | null) => !!e && (e.code === '42P01' || /does not exist|schema cache/i.test(e.message || ''))

/** Una bitácora general: cualquier parte del sistema puede dejar rastro aquí. Nunca lanza error. */
export async function traza(entidad: string, entidadId: string | null | undefined, evento: string, detalle: Record<string, unknown> = {}, actor = 'sistema') {
  try { await getServiceClient().from('trazas').insert({ entidad, entidad_id: entidadId ? String(entidadId) : null, evento, actor, detalle }) } catch { /* sin bitácora */ }
}

export async function registrarEnvio(e: EnvioNuevo): Promise<{ ok: boolean; id?: string; sinTabla?: boolean }> {
  const db = getServiceClient()
  const fila = {
    follow_up_id: e.follow_up_id || null, lead_id: e.lead_id || null, secuencia: e.secuencia || null, paso: e.paso ?? null, modo: e.modo, plantilla: e.plantilla || null,
    variante: e.variante || null, texto: (e.texto || '').slice(0, 1500) || null, chatwoot_conversation_id: e.chatwoot_conversation_id ?? null, chatwoot_message_id: e.chatwoot_message_id ?? null,
    wamid: e.wamid || null, estado: e.estado || 'enviado', error_detalle: e.error_detalle || null, fallido_at: e.estado === 'fallido' ? new Date().toISOString() : null, detalle: e.detalle || {},
  }
  const { data, error } = await db.from('seguimiento_envios').insert(fila).select('id').single()
  if (error) {
    if (tablaFalta(error)) console.warn('[trazabilidad] falta aplicar sql/047_trazabilidad.sql: el envío queda solo en la Actividad del lead')
    else console.error('[trazabilidad] registrarEnvio', error.message)
    if (e.lead_id) await createActivity({ lead_id: e.lead_id, type: 'seguimiento_auto', description: `Envío ${e.modo}${e.plantilla ? ` «${e.plantilla}»` : ''}: ${e.estado === 'fallido' ? 'falló' : 'enviado'}`, metadata: { ...fila, texto: undefined } }).catch(() => undefined)
    return { ok: false, sinTabla: tablaFalta(error) }
  }
  await traza('envio', data.id, e.estado === 'fallido' ? 'envio_fallido' : 'envio_creado', { lead_id: e.lead_id, plantilla: e.plantilla, variante: e.variante, secuencia: e.secuencia, paso: e.paso }, 'n8n')
  return { ok: true, id: data.id as string }
}

const ORDEN: Record<EstadoEnvio, number> = { enviado: 0, entregado: 1, leido: 2, fallido: 3 }

/** Cambia el estado de un envío (entregado, leído, fallido) a partir de lo que reporta WhatsApp vía Chatwoot. Nunca retrocede de «leído» a «entregado». */
export async function actualizarEstadoEnvio(chatwootMessageId: number, estado: EstadoEnvio, error?: string | null): Promise<boolean> {
  const db = getServiceClient()
  const { data: envio, error: e1 } = await db.from('seguimiento_envios').select('id,estado,lead_id').eq('chatwoot_message_id', chatwootMessageId).maybeSingle()
  if (e1 || !envio) return false
  if (estado !== 'fallido' && ORDEN[estado] <= ORDEN[envio.estado as EstadoEnvio]) return true
  const ahora = new Date().toISOString()
  await db.from('seguimiento_envios').update({ estado, ...(estado === 'entregado' ? { entregado_at: ahora } : {}), ...(estado === 'leido' ? { leido_at: ahora } : {}), ...(estado === 'fallido' ? { fallido_at: ahora, error_detalle: (error || 'WhatsApp no pudo entregarlo').slice(0, 500) } : {}) }).eq('id', envio.id)
  await traza('envio', envio.id, `estado_${estado}`, { error: error || undefined }, 'whatsapp')
  return true
}

/** La persona escribió: se marca la respuesta del último envío reciente (7 días) y, si tocó un botón, cuál. */
export async function marcarRespuesta(leadId: string, texto: string): Promise<boolean> {
  const db = getServiceClient()
  const desde = new Date(Date.now() - 7 * 86400000).toISOString()
  const { data: envio, error } = await db.from('seguimiento_envios').select('id,enviado_at,plantilla').eq('lead_id', leadId).is('respondio_at', null).neq('estado', 'fallido').gte('enviado_at', desde).order('enviado_at', { ascending: false }).limit(1).maybeSingle()
  if (error || !envio) return false
  const horas = Math.round(((Date.now() - new Date(envio.enviado_at).getTime()) / 3600000) * 10) / 10
  const botones = PLANTILLAS_INMO.find((p) => p.nombre === envio.plantilla)?.botones || []
  const boton = botones.find((b) => b.toLowerCase() === texto.trim().toLowerCase()) || null
  await db.from('seguimiento_envios').update({ respondio_at: new Date().toISOString(), respuesta_horas: horas, boton }).eq('id', envio.id)
  await traza('envio', envio.id, boton ? 'respuesta_boton' : 'respuesta', { horas, boton, lead_id: leadId }, 'persona')
  return true
}
