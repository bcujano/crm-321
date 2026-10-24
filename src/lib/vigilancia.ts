// Vigilancia continua (cada ~10 min, aprovechando el aviso que n8n le hace al CRM para pedir los seguimientos por enviar; el plan de Vercel solo permite tareas diarias).
//  1) Leads que respondieron y llevan más de 10 min sin respuesta → aviso a dirección (nadie debe esperar).
//  2) Recordatorio de cada cita 30 min antes, con su enlace; si la cita no tiene enlace, aviso a dirección para ponerlo a tiempo.
import { limpiarCitasRepetidas } from '@/lib/citas-calendario'
import { sincronizarEstados } from '@/lib/sync-estados'
import { evaluarEtapa } from '@/lib/pipeline'
import { getServiceClient } from '@/lib/supabase'
import { notificar, enviarWhatsApp } from '@/lib/notificar'
import { telefonoWa } from '@/lib/whatsapp-nativo'
import { traza } from '@/lib/trazabilidad'
import { clasificarRespuesta } from '@/lib/cadencia'

const URL_RE = /https?:\/\/[^\s)>"']+/i

export async function sinResponder() {
  const base = (process.env.CHATWOOT_URL || '').replace(/\/$/, ''), token = process.env.CHATWOOT_API_TOKEN
  if (!base || !token) return 0
  const db = getServiceClient()
  const { data: envios } = await db.from('seguimiento_envios').select('lead_id,chatwoot_conversation_id').not('chatwoot_conversation_id', 'is', null).gte('enviado_at', new Date(Date.now() - 72 * 3600e3).toISOString()).limit(300)
  const porConv = new Map<number, string>()
  for (const e of envios || []) if (e.lead_id) porConv.set(Number(e.chatwoot_conversation_id), e.lead_id)
  let avisos = 0
  for (const [conv, leadId] of [...porConv].slice(0, 40)) {
    try {
      const r = await fetch(`${base}/api/v1/accounts/1/conversations/${conv}/messages`, { headers: { api_access_token: token }, signal: AbortSignal.timeout(8000) })
      const j = await r.json()
      const ms = ((j.payload || []) as { message_type: number; private?: boolean; created_at: number; content?: string }[]).filter((m) => (m.message_type === 0 || m.message_type === 1) && !m.private)
      const ult = ms[ms.length - 1]
      if (!ult || ult.message_type !== 0) continue
      const min = (Date.now() / 1000 - ult.created_at) / 60
      if (min < 10 || min > 24 * 60) continue
      if (clasificarRespuesta(String(ult.content || ''))) continue   // pausa o baja: el sistema ya la aplicó, no hay nada que contestar
      const { data: l } = await db.from('leads').select('nombre,es_prueba,no_contactar').eq('id', leadId).maybeSingle()
      if (!l || l.es_prueba || l.no_contactar) continue
      const franja = Math.floor(Date.now() / (3 * 3600e3))
      const x = await notificar({ nivel: 'importante', departamento: 'ventas', clave: `espera-${leadId}-${franja}`, titulo: `⏱️ ${l.nombre || 'Un lead'} lleva ${Math.round(min)} min sin respuesta`, detalle: `Escribió: «${String(ult.content || '').slice(0, 140)}». Nadie le ha contestado: respóndele o revisa por qué el agente no lo hizo.`, enlace: `/leads/${leadId}` }).catch(() => null)
      if (x && !(x as { duplicada?: boolean }).duplicada) avisos++
    } catch { /* una conversación que no responde no frena a las demás */ }
  }
  return avisos
}

export async function recordatoriosCitas() {
  const db = getServiceClient()
  const ahora = Date.now()
  const { data: citas } = await db.from('citas').select('id,lead_id,fecha_hora,estado,ubicacion,notas,google_calendar_link').in('estado', ['agendada', 'confirmada', 'pendiente']).gte('fecha_hora', new Date(ahora + 20 * 60e3).toISOString()).lte('fecha_hora', new Date(ahora + 40 * 60e3).toISOString())
  let enviados = 0
  for (const c of citas || []) {
    const { data: ya } = await db.from('trazas').select('id').eq('entidad', 'cita').eq('entidad_id', c.id).eq('evento', 'recordatorio_30').limit(1)
    if (ya?.length) continue
    const { data: l } = await db.from('leads').select('nombre,telefono,es_prueba').eq('id', c.lead_id).maybeSingle()
    if (!l?.telefono || l.es_prueba) continue
    const enlace = String(c.ubicacion || '').match(URL_RE)?.[0] || String(c.notas || '').match(URL_RE)?.[0] || c.google_calendar_link || ''
    const hora = new Date(c.fecha_hora).toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Guayaquil', hour12: false })
    const primer = String(l.nombre || '').split(/\s+/)[0] || ''
    const texto = `Hola${primer ? ' ' + primer : ''}, te recuerdo nuestra reunión de hoy a las ${hora} (hora de Quito).${enlace ? ` Aquí está el enlace para conectarte: ${enlace}` : ' En un momento te envío el enlace.'} Si necesitas cambiarla, respóndeme por aquí.`
    const r = await enviarWhatsApp(telefonoWa(l.telefono), texto)
    await traza('cita', c.id, r.ok ? 'recordatorio_30' : 'recordatorio_fallido', { lead_id: c.lead_id, enlace: !!enlace, error: r.error }, 'sistema')
    if (r.ok) enviados++
    if (!enlace) await notificar({ nivel: 'importante', departamento: 'ventas', clave: `cita-sin-enlace-${c.id}`, titulo: `🔗 Cita de ${l.nombre || 'un lead'} a las ${hora} sin enlace de reunión`, detalle: 'Faltan menos de 30 minutos. Mándale el enlace ahora: la última vez un enlace tardío fue una de sus quejas.', enlace: `/leads/${c.lead_id}` }).catch(() => undefined)
  }
  return enviados
}

/** Mueve el pipeline en vivo: re-evalúa la etapa de los leads con actividad o cita en los últimos 20 minutos (antes solo ocurría una vez al día). */
export async function moverPipeline() {
  const db = getServiceClient()
  const desde = new Date(Date.now() - 20 * 60e3).toISOString()
  const [{ data: acts }, { data: citas }] = await Promise.all([
    db.from('lead_activities').select('lead_id').gte('created_at', desde).limit(300),
    db.from('citas').select('lead_id').gte('created_at', desde).limit(100),
  ])
  const ids = [...new Set([...(acts || []), ...(citas || [])].map((x) => x.lead_id).filter(Boolean))].slice(0, 60) as string[]
  let movidos = 0
  for (const id of ids) { try { if (await evaluarEtapa(id, { activarSecuencia: true })) movidos++ } catch { /* un lead con error no frena a los demás */ } }
  return movidos
}

export async function vigilar() {
  const a = await sinResponder().catch(() => 0)
  const b = await recordatoriosCitas().catch(() => 0)
  const c = await moverPipeline().catch(() => 0)
  // Lo recién enviado se revisa cada pulso: si WhatsApp no lo entregó (p. ej. 131049), el motivo aparece en Seguimientos → Control en minutos, no al día siguiente.
  const d = await sincronizarEstados({ horas: 3, estados: ['enviado'] }).catch(() => null)
  // Una persona = una cita: si reagendó y el evento anterior sigue en el calendario, se borra.
  const e = await limpiarCitasRepetidas().catch(() => null)
  return { avisos: a, recordatorios: b, pipeline_movidos: c, estados: d, citas_repetidas_borradas: e?.borrados ?? 0 }
}
