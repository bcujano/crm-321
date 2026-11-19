// Vigilancia continua (cada ~10 min, aprovechando el aviso que n8n le hace al CRM para pedir los seguimientos por enviar; el plan de Vercel solo permite tareas diarias).
//  1) Leads que respondieron y llevan más de 10 min sin respuesta → aviso a dirección (nadie debe esperar).
//  2) Recordatorio de cada cita 30 min antes, con su enlace; si la cita no tiene enlace, aviso a dirección para ponerlo a tiempo.
import { limpiarCitasRepetidas, sincronizarCitas } from '@/lib/citas-calendario'
import { createActivity } from '@/lib/leads-service'
import { sincronizarEstados } from '@/lib/sync-estados'
import { evaluarEtapa, HORAS_EN_NUEVO } from '@/lib/pipeline'
import { getServiceClient } from '@/lib/supabase'
import { notificar, enviarWhatsApp, esTelefonoDireccion } from '@/lib/notificar'
import { opcionesDeLinea } from '@/lib/aiuda/canal'
import { telefonoWa } from '@/lib/whatsapp-nativo'
import { traza } from '@/lib/trazabilidad'
import { aplicarPausa, clasificarRespuesta } from '@/lib/cadencia'

const URL_RE = /https?:\/\/[^\s)>"']+/i

/** Los recordatorios salen directo por WhatsApp y no aparecían en la conversación de Chatwoot (Byron, 2026-10-29: «no veo el mensaje»).
 *  Se deja una nota interna con el texto exacto, para el equipo y para el agente. */
async function notaEnChatwoot(telefono: string, texto: string) {
  const { conversacionDe } = await import('@/lib/acciones-lead')
  const { enviarPorChatwoot } = await import('@/lib/chatwoot-envio')
  const conv = await conversacionDe(telefono).catch(() => null)
  if (conv) await enviarPorChatwoot({ cuenta: Number(process.env.CHATWOOT_ACCOUNT_ID || 1), conversacion: conv, private: true, texto }).catch(() => undefined)
}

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
      const todos = (j.payload || []) as { message_type: number; private?: boolean; created_at: number; content?: string }[]
      const ms = todos.filter((m) => (m.message_type === 0 || m.message_type === 1) && !m.private)
      const ult = ms[ms.length - 1]
      if (!ult || ult.message_type !== 0) continue
      // Lo que sale directo por WhatsApp (botones, recordatorios, envíos de Byron) solo deja nota interna: eso también es respuesta (falso aviso de Alex Cajamarca, 2026-10-29).
      if (todos.some((m) => m.private && m.created_at >= ult.created_at && /se le envi|le envió|enviado por whatsapp/i.test(String(m.content || '')))) continue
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
  const { data: citas } = await db.from('citas').select('id,lead_id,fecha_hora,estado,ubicacion,notas,google_calendar_link').in('estado', ['programada', 'confirmada']).gte('fecha_hora', new Date(ahora + 20 * 60e3).toISOString()).lte('fecha_hora', new Date(ahora + 40 * 60e3).toISOString())
  let enviados = 0
  for (const c of citas || []) {
    const { data: ya } = await db.from('trazas').select('id').eq('entidad', 'cita').eq('entidad_id', c.id).eq('evento', 'recordatorio_30').limit(1)
    if (ya?.length) continue
    const { data: l } = await db.from('leads').select('nombre,telefono,es_prueba,familia').eq('id', c.lead_id).maybeSingle()
    if (!l?.telefono || l.es_prueba) continue
    const enlace = String(c.ubicacion || '').match(URL_RE)?.[0] || String(c.notas || '').match(URL_RE)?.[0] || process.env.ENLACE_REUNION || ''   // nunca el enlace de Google Calendar: es la agenda de Byron, no la sala
    const hora = new Date(c.fecha_hora).toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Guayaquil', hour12: false })
    const primer = String(l.nombre || '').split(/\s+/)[0] || ''
    const texto = `Hola${primer ? ' ' + primer : ''}, te recuerdo nuestra reunión de hoy a las ${hora} (hora de Quito).${enlace ? ` Aquí está el enlace para conectarte: ${enlace}` : ' En un momento te envío el enlace.'} Si necesitas cambiarla, respóndeme por aquí.`
    // Por el número de su línea: un cliente de AiUDA recibe el recordatorio por el de AiUDA, nunca por el de 321 (lib/aiuda/canal.ts).
    const r = await enviarWhatsApp(telefonoWa(l.telefono), texto, opcionesDeLinea(l, {}, { nombre: 'aiuda_recordatorio_cita', params: [primer || 'hola', `hoy a las ${hora} (hora de Ecuador)`] }))
    await traza('cita', c.id, r.ok ? 'recordatorio_30' : 'recordatorio_fallido', { lead_id: c.lead_id, enlace: !!enlace, error: r.error }, 'sistema')
    if (r.ok) {
      enviados++
      await createActivity({ lead_id: c.lead_id, type: 'cita', description: `Recordatorio 30 min antes enviado: «${texto}»`, metadata: { origen: 'recordatorio_30' } }).catch(() => undefined)
      await notaEnChatwoot(l.telefono, `⏰ Recordatorio 30 min antes enviado por WhatsApp: «${texto}»`)
    } else await notaEnChatwoot(l.telefono, `⚠️ No salió el recordatorio de las ${hora}: ${r.error || 'error de WhatsApp'}`)
    if (!enlace) await notificar({ nivel: 'importante', departamento: 'ventas', clave: `cita-sin-enlace-${c.id}`, titulo: `🔗 Cita de ${l.nombre || 'un lead'} a las ${hora} sin enlace de reunión`, detalle: 'Faltan menos de 30 minutos. Mándale el enlace ahora: la última vez un enlace tardío fue una de sus quejas.', enlace: `/leads/${c.lead_id}` }).catch(() => undefined)
  }
  return enviados
}

/** Mueve el pipeline en vivo: re-evalúa la etapa de los leads con actividad o cita en los últimos 20 minutos (antes solo ocurría una vez al día). */
export async function moverPipeline() {
  const db = getServiceClient()
  const desde = new Date(Date.now() - 20 * 60e3).toISOString()
  // También los que llevan más de un día en «nuevo» sin actividad reciente: así la columna no se llena de leads que ya contactamos.
  const unDia = new Date(Date.now() - HORAS_EN_NUEVO * 3600e3).toISOString()
  const [{ data: acts }, { data: citas }, { data: viejos }] = await Promise.all([
    db.from('lead_activities').select('lead_id').gte('created_at', desde).limit(300),
    db.from('citas').select('lead_id').gte('created_at', desde).limit(100),
    db.from('leads').select('lead_id:id').eq('stage', 'nuevo').lte('created_at', unDia).order('created_at', { ascending: false }).limit(20),
  ])
  const ids = [...new Set([...(acts || []), ...(citas || []), ...(viejos || [])].map((x) => x.lead_id).filter(Boolean))].slice(0, 60) as string[]
  let movidos = 0
  for (const id of ids) { try { if (await evaluarEtapa(id, { activarSecuencia: true })) movidos++ } catch { /* un lead con error no frena a los demás */ } }
  return movidos
}

/** A primera hora del día de la cita: recordatorio al lead y pedido de confirmación (una vez por cita). */
export async function recordatoriosDelDia() {
  const db = getServiceClient()
  const ahora = Date.now()
  const hoyQuito = new Date(ahora - 5 * 3600e3).toISOString().slice(0, 10)
  const inicioDia = new Date(`${hoyQuito}T05:00:00Z`), finDia = new Date(inicioDia.getTime() + 86400e3)
  const { data: citas } = await db.from('citas').select('id,lead_id,fecha_hora,estado').in('estado', ['programada', 'confirmada']).gte('fecha_hora', new Date(Math.max(ahora + 40 * 60e3, inicioDia.getTime())).toISOString()).lt('fecha_hora', finDia.toISOString())
  let enviados = 0
  for (const c of citas || []) {
    if (!c.lead_id) continue
    const { data: ya } = await db.from('trazas').select('id').eq('entidad', 'cita').eq('entidad_id', c.id).eq('evento', 'recordatorio_dia').limit(1)
    if (ya?.length) continue
    const { data: l } = await db.from('leads').select('nombre,telefono,es_prueba,no_contactar,familia').eq('id', c.lead_id).maybeSingle()
    if (!l?.telefono || l.es_prueba || l.no_contactar) continue
    const hora = new Date(c.fecha_hora).toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Guayaquil', hour12: false })
    const primer = String(l.nombre || '').split(/\s+/)[0] || ''
    const texto = c.estado === 'confirmada'
      ? `Buenos días${primer ? ' ' + primer : ''}. Te recuerdo nuestra videollamada de hoy a las ${hora} (hora de Quito). Media hora antes te envío el enlace para conectarte.`
      : `Buenos días${primer ? ' ' + primer : ''}. Te recuerdo nuestra videollamada de hoy a las ${hora} (hora de Quito). ¿Me confirmas que te conectas? Si necesitas otra hora, dime y la movemos.`
    const r = await enviarWhatsApp(telefonoWa(l.telefono), texto, opcionesDeLinea(l, { plantillaPropia: { nombre: 'crm321_cita_recordatorio', params: [primer || 'buen día', hora] } }, { nombre: 'aiuda_recordatorio_cita', params: [primer || 'hola', `hoy a las ${hora} (hora de Ecuador)`] }))
    await traza('cita', c.id, r.ok ? 'recordatorio_dia' : 'recordatorio_dia_fallido', { lead_id: c.lead_id, error: r.error }, 'sistema')
    if (r.ok) { enviados++; await createActivity({ lead_id: c.lead_id, type: 'cita', description: `Recordatorio del día enviado: «${texto}»`, metadata: { origen: 'recordatorio_dia' } }).catch(() => undefined) }
    await notaEnChatwoot(l.telefono, r.ok ? `📅 Recordatorio del día enviado por WhatsApp: «${texto}»` : `⚠️ No salió el recordatorio del día: ${r.error || 'error de WhatsApp'}`)
  }
  return enviados
}

/**
 * Fallas de entrega resueltas solas (2026-10-26, «seguimiento totalmente automatizado»): nadie tiene que entrar a Control.
 *  · 131049 (WhatsApp no entrega marketing a quien lleva tiempo sin responder) → el lead descansa 30 días y sigue después.
 *  · 131026 (número sin WhatsApp o inválido) dos veces → etiqueta «whatsapp_invalido», 90 días de pausa y aviso en la campana (no se paga por números muertos).
 *  · 130472 (número en experimento de Meta) → 7 días.
 */
export async function tratarFallosEntrega(dias = 3) {
  const db = getServiceClient()
  const { data: fallos } = await db.from('seguimiento_envios').select('id,lead_id,error_detalle').eq('estado', 'fallido').gte('enviado_at', new Date(Date.now() - dias * 86400e3).toISOString()).limit(200)
  let tratados = 0
  for (const f of fallos || []) {
    if (!f.lead_id) continue
    const { data: ya } = await db.from('trazas').select('id').eq('entidad', 'envio').eq('entidad_id', f.id).eq('evento', 'fallo_tratado').limit(1)
    if (ya?.length) continue
    const codigo = String(f.error_detalle || '').match(/\b(1[0-9]{5})\b/)?.[1] || ''
    const { data: l } = await db.from('leads').select('nombre,tags,pausa_hasta').eq('id', f.lead_id).maybeSingle()
    const enPausa = !!(l?.pausa_hasta && new Date(l.pausa_hasta).getTime() > Date.now() + 6 * 86400e3)
    let accion = 'ninguna'
    if (codigo === '131049' && !enPausa) { await aplicarPausa(f.lead_id, 30, 'WhatsApp no entregó (131049): descansa 30 días'); accion = 'pausa_30' }
    else if (codigo === '130472' && !enPausa) { await aplicarPausa(f.lead_id, 7, 'Número en experimento de Meta (130472)'); accion = 'pausa_7' }
    else if (codigo === '131026') {
      const { count } = await db.from('seguimiento_envios').select('id', { count: 'exact', head: true }).eq('lead_id', f.lead_id).eq('estado', 'fallido').ilike('error_detalle', '%131026%')
      if ((count || 0) >= 2) {
        const tags = [...new Set([...(l?.tags || []), 'whatsapp_invalido'])]
        await db.from('leads').update({ tags }).eq('id', f.lead_id)
        if (!enPausa) await aplicarPausa(f.lead_id, 90, 'Número sin WhatsApp (131026, dos veces)')
        await notificar({ nivel: 'info', departamento: 'ventas', clave: `wa-invalido-${f.lead_id}`, titulo: `📵 ${l?.nombre || 'Un lead'}: su número no recibe WhatsApp`, detalle: 'Falló dos veces con «mensaje no entregable». Se pausó 90 días para no pagar plantillas a un número muerto. Si tienes otro número, actualízalo en su ficha.', enlace: `/leads/${f.lead_id}` }).catch(() => undefined)
        accion = 'whatsapp_invalido'
      }
    }
    await traza('envio', f.id, 'fallo_tratado', { lead_id: f.lead_id, codigo, accion }, 'sistema')
    tratados++
  }
  return tratados
}

/**
 * Conversaciones «trabadas» en modo humano: si el lead escribió y nadie le respondió en 48 h, se quita la etiqueta «humano»
 * para que el agente retome (con objetivo: disculparse y avanzar), y dirección recibe el aviso. Nunca se toca la conversación de dirección.
 */
export async function destrabarHumano() {
  const base = (process.env.CHATWOOT_URL || '').replace(/\/$/, ''), token = process.env.CHATWOOT_API_TOKEN
  if (!base || !token) return 0
  const h = { api_access_token: token, 'Content-Type': 'application/json' }
  const r = await fetch(`${base}/api/v1/accounts/1/conversations?status=open&labels[]=humano`, { headers: h, signal: AbortSignal.timeout(15000) }).then((x) => x.json()).catch(() => null)
  const convs = (r?.data?.payload || []) as { id: number; labels?: string[]; meta?: { sender?: { phone_number?: string; name?: string } } }[]
  const db = getServiceClient()
  let destrabadas = 0
  for (const c of convs) {
    const tel = String(c.meta?.sender?.phone_number || '')
    if (!tel || esTelefonoDireccion(tel)) continue
    const m = await fetch(`${base}/api/v1/accounts/1/conversations/${c.id}/messages`, { headers: h, signal: AbortSignal.timeout(15000) }).then((x) => x.json()).catch(() => null)
    const msgs = ((m?.payload || []) as { message_type: number; created_at: number; private?: boolean }[]).filter((x) => !x.private && (x.message_type === 0 || x.message_type === 1))
    const ultLead = Math.max(0, ...msgs.filter((x) => x.message_type === 0).map((x) => x.created_at * 1000))
    const ultNuestro = Math.max(0, ...msgs.filter((x) => x.message_type === 1).map((x) => x.created_at * 1000))
    if (!ultLead || ultNuestro > ultLead || Date.now() - ultLead < 48 * 3600e3) continue
    await fetch(`${base}/api/v1/accounts/1/conversations/${c.id}/labels`, { method: 'POST', headers: h, body: JSON.stringify({ labels: (c.labels || []).filter((x) => x !== 'humano') }) }).catch(() => undefined)
    const { data: l } = await db.from('leads').select('id,nombre').like('telefono', `%${tel.replace(/\D/g, '').slice(-9)}`).order('created_at', { ascending: false }).limit(1).maybeSingle()
    if (l) await createActivity({ lead_id: l.id, type: 'nota', description: '🎯 OBJETIVO DEL AGENTE: Esta persona escribió y nadie le respondió por más de 48 h. Cuando vuelva a escribir: discúlpate en una línea, responde lo que preguntó y avanza al siguiente paso (calificar o agendar). Si pide hablar con alguien, escala.', metadata: { origen: 'objetivo_agente', objetivo: 'Retomar tras 48 h sin respuesta: disculpa breve, responder lo que preguntó y avanzar.' } }).catch(() => undefined)
    await notificar({ nivel: 'importante', departamento: 'ventas', clave: `destrabado-${c.id}`, titulo: `🔓 ${c.meta?.sender?.name || 'Un lead'} esperaba en modo humano más de 48 h`, detalle: 'Nadie le respondió. Se quitó la etiqueta «humano» para que el agente lo retome cuando escriba. Si prefieres atenderlo tú, escríbele hoy.', enlace: l ? `/leads/${l.id}` : undefined }).catch(() => undefined)
    destrabadas++
  }
  return destrabadas
}

export async function vigilar() {
  const a = await sinResponder().catch(() => 0)
  const b = await recordatoriosCitas().catch(() => 0)
  const c = await moverPipeline().catch(() => 0)
  // Lo recién enviado se revisa cada pulso: si WhatsApp no lo entregó (p. ej. 131049), el motivo aparece en Seguimientos → Control en minutos, no al día siguiente.
  const d = await sincronizarEstados({ horas: 3, estados: ['enviado'] }).catch(() => null)
  // Una persona = una cita: si reagendó y el evento anterior sigue en el calendario, se borra.
  const e = await limpiarCitasRepetidas().catch(() => null)
  // Lo que agendó el agente en el calendario pasa al CRM (aviso a dirección) y, a primera hora del día, se recuerda y se pide confirmar.
  const f = await sincronizarCitas().catch(() => null)
  const g = await recordatoriosDelDia().catch(() => 0)
  // Fallas de entrega y conversaciones trabadas se resuelven solas.
  const h = await tratarFallosEntrega().catch(() => 0)
  const i = await destrabarHumano().catch(() => 0)
  // Filtro de 24 h (Byron, 2026-11-11): al lead nuevo que no responde la pregunta del filtro, recordatorios y último aviso dentro de la ventana; luego, baja.
  const j = await import('@/lib/filtro-24h').then((m) => m.filtro24h()).then((r) => r.length).catch((e) => { console.error('[filtro24h]', e); return 0 })
  // «Cierre» (Byron, 2026-11-19): desde las 8:00 de Quito, un aviso al día en la campana con los leads para cerrar hoy (clave por día).
  await import('@/lib/cierre-servidor').then((m) => m.avisoCierreDiario(getServiceClient() as never)).catch((e) => console.error('[cierre]', e))
  return { avisos: a, recordatorios: b, pipeline_movidos: c, estados: d, citas_repetidas_borradas: e?.borrados ?? 0, citas: f, recordatorios_dia: g, fallos_tratados: h, humano_destrabadas: i, filtro_24h: j }
}
