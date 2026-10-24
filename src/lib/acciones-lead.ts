// Acciones sobre un lead que ejecuta el sistema (y el gerente IA por WhatsApp): enviar un mensaje, fijarle un OBJETIVO al agente, cambiar etapa, pausar, dar de baja…
// Todo queda registrado (actividad del lead + traza) y la conversación de Chatwoot recibe una nota privada para que el agente que continúa vea qué pasó.
import { getServiceClient } from '@/lib/supabase'
import { enviarNativo, telefonoWa } from '@/lib/whatsapp-nativo'
import { enviarPorChatwoot } from '@/lib/chatwoot-envio'
import { createActivity } from '@/lib/leads-service'
import { aplicarBaja, aplicarPausa } from '@/lib/cadencia'
import { traza } from '@/lib/trazabilidad'

const CUENTA = Number(process.env.CHATWOOT_ACCOUNT_ID || 1)
const cw = async (ruta: string, init?: RequestInit) => {
  const base = (process.env.CHATWOOT_URL || '').replace(/\/$/, ''), token = process.env.CHATWOOT_API_TOKEN
  if (!base || !token) throw new Error('Falta CHATWOOT_URL o CHATWOOT_API_TOKEN')
  const r = await fetch(`${base}/api/v1/accounts/${CUENTA}${ruta}`, { ...init, headers: { api_access_token: token, 'Content-Type': 'application/json', ...init?.headers }, signal: AbortSignal.timeout(15000) })
  if (!r.ok) throw new Error(`Chatwoot ${r.status}`)
  return r.json()
}

/** Conversación de Chatwoot de un teléfono (la más reciente). */
export async function conversacionDe(telefono: string): Promise<number | null> {
  const d = telefonoWa(telefono)
  for (const q of [d, d.slice(-9)]) {
    const s = await cw(`/contacts/search?q=${encodeURIComponent(q)}`).catch(() => null)
    const id = s?.payload?.[0]?.id
    if (!id) continue
    const c = await cw(`/contacts/${id}/conversations`).catch(() => null)
    const conv = (c?.payload || []).sort((a: any, b: any) => (b.last_activity_at || 0) - (a.last_activity_at || 0))[0]
    if (conv?.id) return Number(conv.id)
  }
  return null
}

export async function etiquetarConversacion(conversacion: number, etiqueta: string) {
  const act = await cw(`/conversations/${conversacion}/labels`).catch(() => ({ payload: [] }))
  const todas = [...new Set([...(act.payload || []), etiqueta])]
  await cw(`/conversations/${conversacion}/labels`, { method: 'POST', body: JSON.stringify({ labels: todas }) })
}

export async function quitarEtiqueta(conversacion: number, etiqueta: string) {
  const act = await cw(`/conversations/${conversacion}/labels`).catch(() => ({ payload: [] }))
  await cw(`/conversations/${conversacion}/labels`, { method: 'POST', body: JSON.stringify({ labels: (act.payload || []).filter((x: string) => x !== etiqueta) }) })
}

/** Modo humano: con la etiqueta «humano» el agente de WhatsApp NO responde esa conversación (la atiende una persona). */
export async function modoHumano(leadId: string, activar: boolean) {
  const l = await lead(leadId)
  if (!l.telefono) throw new Error('El lead no tiene teléfono')
  const conv = await conversacionDe(l.telefono)
  if (!conv) throw new Error('No encontré su conversación en Chatwoot')
  if (activar) await etiquetarConversacion(conv, 'humano'); else await quitarEtiqueta(conv, 'humano')
  const { payload } = await cw(`/conversations/${conv}/labels`)
  await traza('lead', leadId, activar ? 'modo_humano_on' : 'modo_humano_off', { conversacion: conv }, 'sistema')
  return { ok: true, nombre: l.nombre, etiquetas: payload }
}

async function lead(id: string) {
  const { data } = await getServiceClient().from('leads').select('id,nombre,telefono,stage,es_prueba,no_contactar').eq('id', id).maybeSingle()
  if (!data) throw new Error('No existe ese lead')
  return data
}

/** Envía un mensaje de texto al lead (por la API de WhatsApp; si la ventana de 24 h está cerrada, no sale: no se usan plantillas aquí). */
export async function enviarALead(leadId: string, texto: string, quien = 'Dirección (gerente IA)') {
  const l = await lead(leadId)
  if (!l.telefono) throw new Error('El lead no tiene teléfono')
  if (l.no_contactar) throw new Error('El lead pidió no ser contactado')
  const r = await enviarNativo({ telefono: l.telefono, tipo: 'texto', texto })
  if (!r.ok) {
    const conv = await conversacionDe(l.telefono)
    if (!conv) throw new Error(r.error || 'No se pudo enviar')
    const c = await enviarPorChatwoot({ cuenta: CUENTA, conversacion: conv, texto })
    if (!c.ok) throw new Error(c.error || r.error || 'No se pudo enviar')
  } else {
    const conv = await conversacionDe(l.telefono).catch(() => null)
    if (conv) await enviarPorChatwoot({ cuenta: CUENTA, conversacion: conv, private: true, texto: `✉️ ${quien} le envió: «${texto}»` }).catch(() => undefined)
  }
  await createActivity({ lead_id: leadId, type: 'seguimiento_auto', description: `Mensaje del agente (${quien}): ${texto}`, metadata: { origen: 'acciones_lead' } }).catch(() => undefined)
  await traza('lead', leadId, 'mensaje_enviado', { texto: texto.slice(0, 300), quien }, 'sistema')
  return { ok: true, nombre: l.nombre }
}

/** Le fija un objetivo al agente de WhatsApp para este lead: lo lee en cada mensaje (ficha del lead) y no cierra hasta cumplirlo. */
export async function fijarObjetivo(leadId: string, objetivo: string) {
  const l = await lead(leadId)
  await createActivity({ lead_id: leadId, type: 'nota', description: `🎯 OBJETIVO DEL AGENTE: ${objetivo}`, metadata: { origen: 'objetivo_agente', objetivo } })
  if (l.telefono) { const conv = await conversacionDe(l.telefono).catch(() => null); if (conv) await enviarPorChatwoot({ cuenta: CUENTA, conversacion: conv, private: true, texto: `🎯 OBJETIVO DEL AGENTE: ${objetivo}` }).catch(() => undefined) }
  await traza('lead', leadId, 'objetivo_agente', { objetivo }, 'sistema')
  return { ok: true, nombre: l.nombre }
}

export async function cambiarEtapa(leadId: string, etapa: string) {
  const ETAPAS = ['nuevo', 'contactado', 'calificado', 'cotizado', 'videollamada', 'negociacion', 'cerrado_ganado', 'cerrado_perdido']
  if (!ETAPAS.includes(etapa)) throw new Error(`Etapa inválida. Opciones: ${ETAPAS.join(', ')}`)
  const l = await lead(leadId)
  await getServiceClient().from('leads').update({ stage: etapa }).eq('id', leadId)
  await createActivity({ lead_id: leadId, type: 'cambio_etapa', description: `Etapa: ${l.stage} → ${etapa} (por orden de dirección)`, metadata: { from: l.stage, to: etapa, origen: 'comandante' } })
  return { ok: true, nombre: l.nombre, de: l.stage, a: etapa }
}

export async function pausarLead(leadId: string, dias: number, motivo: string) { const l = await lead(leadId); await aplicarPausa(leadId, dias, motivo); return { ok: true, nombre: l.nombre } }
export async function bajaLead(leadId: string, motivo: string) { const l = await lead(leadId); await aplicarBaja(leadId, motivo, true); return { ok: true, nombre: l.nombre } }
export async function notaLead(leadId: string, texto: string) { const l = await lead(leadId); await createActivity({ lead_id: leadId, type: 'nota', description: texto, metadata: { origen: 'comandante' } }); return { ok: true, nombre: l.nombre } }

export async function buscarLeads(q: string) {
  const db = getServiceClient()
  const d = q.replace(/\D/g, '')
  const { data } = d.length >= 6
    ? await db.from('leads').select('id,nombre,telefono,stage,temperature').like('telefono', `%${d.slice(-9)}`).limit(5)
    : await db.from('leads').select('id,nombre,telefono,stage,temperature').ilike('nombre', `%${q.trim()}%`).limit(6)
  return data || []
}

export async function fichaLead(leadId: string) {
  const db = getServiceClient()
  const [{ data: l }, { data: acts }, { count: pend }] = await Promise.all([
    db.from('leads').select('id,nombre,telefono,stage,temperature,servicio_detalle,ubicacion_proyecto,metros_cuadrados,presupuesto_estimado,tiene_terreno,resumen_historia,tags,no_contactar,secuencia_activa').eq('id', leadId).maybeSingle(),
    db.from('lead_activities').select('type,description,created_at').eq('lead_id', leadId).order('created_at', { ascending: false }).limit(12),
    db.from('scheduled_follow_ups').select('id', { count: 'exact', head: true }).eq('lead_id', leadId).eq('status', 'pending'),
  ])
  return { lead: l, seguimientos_pendientes: pend || 0, actividad_reciente: (acts || []).map((a) => `${a.created_at.slice(0, 16)} ${a.type}: ${String(a.description).replace(/\s+/g, ' ').slice(0, 220)}`) }
}

export async function reglaAgente(texto: string) {
  const { error } = await getServiceClient().from('agente_reglas').insert({ texto, activa: true, origen: 'manual' })
  if (error) throw new Error(error.message)
  return { ok: true }
}
