// Notificaciones del sistema y escalamiento a dirección (Byron y admins).
//   info       → campana del CRM
//   importante → campana + WhatsApp
//   critica    → campana + LLAMADA del gerente IA (Retell por Twilio); si no contesta, WhatsApp
// Todo queda en `notificaciones`; las llamadas, en `reuniones_direccion` (registro de reuniones).
import Retell from 'retell-sdk'
import { getServiceClient } from '@/lib/supabase'
import { GERENTES, type Departamento } from '@/lib/agente/gerentes'

const WA_PHONE_ID = process.env.META_WHATSAPP_PHONE_ID || '937260122807094'
const DIRECCION = process.env.DIRECCION_TELEFONO || '+593963987124'
const db = () => getServiceClient()
const NUMERO_LLAMADAS = process.env.TWILIO_FROM_NUMBER || '+1 858 298 3992'
const LLAMADA_SALIENTE = process.env.LLAMADA_SALIENTE_ACTIVA === '1'

export type Nivel = 'info' | 'importante' | 'critica'

/** WhatsApp a un número. Si la ventana de 24 h está cerrada, usa la plantilla aprobada `seguimiento_personalizado_321`. */
export async function enviarWhatsApp(telefono: string, texto: string): Promise<{ ok: boolean; error?: string }> {
  const token = process.env.META_PAGE_ACCESS_TOKEN
  const to = telefono.replace(/\D/g, '')
  const url = `https://graph.facebook.com/v22.0/${WA_PHONE_ID}/messages?access_token=${token}`
  const enviar = (cuerpo: object) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messaging_product: 'whatsapp', to, ...cuerpo }) }).then((r) => r.json())
  let r = await enviar({ type: 'text', text: { body: texto.slice(0, 4000) } })
  if (r.error && [131047, 131026, 470].includes(r.error.code)) {
    // Fuera de la ventana de 24 h: plantilla con un solo parámetro (sin saltos de línea, regla de Meta).
    r = await enviar({
      type: 'template',
      template: { name: 'seguimiento_personalizado_321', language: { code: 'es' },
        components: [{ type: 'body', parameters: [{ type: 'text', text: texto.replace(/[\n\r\t]+/g, ' · ').replace(/ {2,}/g, ' ').slice(0, 1000) }] }] },
    })
  }
  return r.error ? { ok: false, error: r.error.message } : { ok: true }
}

/** Deja el tema listo y pide a dirección que llame por WhatsApp al número del CRM.
 *  Las llamadas SALIENTES por Twilio a Ecuador se entregan mal (2026-09-19: contestó un tercero);
 *  las ENTRANTES por WhatsApp al +1 858 298 3992 funcionan. Cuando Byron llama, el gerente ya tiene el tema. */
export async function citarPorWhatsApp(p: { departamento: Departamento; asunto: string; detalle: string; opciones?: string; notificacionId?: string; telefono?: string }) {
  const s = db()
  const cargo = GERENTES[p.departamento]?.cargo.replace(/\s*\(.*\)/, '') || 'Gerente General IA'
  const telefono = p.telefono || DIRECCION
  const { data: reunion, error } = await s.from('reuniones_direccion').insert({
    canal: 'llamada', departamento: p.departamento, cargo, asunto: p.asunto, detalle: p.detalle,
    estado: 'pendiente', para_telefono: telefono, notificacion_id: p.notificacionId || null,
  }).select('id').single()
  if (error) throw error
  const cuerpo = [`🔴 ${p.asunto}`, '', p.detalle, p.opciones || '', '',
    `Respóndeme por aquí, o llámame por WhatsApp al ${NUMERO_LLAMADAS} y lo resolvemos hablando (ya tengo el tema).`].filter((l) => l !== undefined).join('\n')
  const w = await enviarWhatsApp(telefono, cuerpo)
  if (!w.ok) await s.from('reuniones_direccion').update({ estado: 'error', error_mensaje: w.error?.slice(0, 400) }).eq('id', reunion.id)
  return { reunionId: reunion.id, whatsapp: w.ok }
}

/** El gerente IA llama a dirección (Twilio → SIP → Retell). Desactivada por defecto: ver citarPorWhatsApp. */
export async function llamarDireccion(p: { departamento: Departamento; asunto: string; detalle: string; opciones?: string; notificacionId?: string; telefono?: string }) {
  const s = db()
  const cargo = GERENTES[p.departamento]?.cargo.replace(/\s*\(.*\)/, '') || 'Gerente General IA'
  const telefono = p.telefono || DIRECCION
  const { data: reunion, error } = await s.from('reuniones_direccion').insert({
    canal: 'llamada', departamento: p.departamento, cargo, asunto: p.asunto, detalle: p.detalle,
    estado: 'llamando', para_telefono: telefono, notificacion_id: p.notificacionId || null,
  }).select('id').single()
  if (error) throw error
  try {
    const agentId = process.env.RETELL_GERENTE_AGENT_ID
    const sid = process.env.TWILIO_ACCOUNT_SID, tok = process.env.TWILIO_AUTH_TOKEN
    const desde = process.env.TWILIO_FROM_NUMBER || '+18582983992'
    if (!agentId || !sid || !tok || !process.env.RETELL_API_KEY) throw new Error('Falta configurar Retell o Twilio')
    const llamada = await new Retell({ apiKey: process.env.RETELL_API_KEY }).call.registerPhoneCall({
      agent_id: agentId, from_number: desde, to_number: telefono, direction: 'outbound',
      retell_llm_dynamic_variables: {
        cargo, asunto: p.asunto, detalle: p.detalle.slice(0, 1500), opciones: (p.opciones || 'Pide su decisión.').slice(0, 800),
        current_date: new Date().toLocaleDateString('es-EC', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', timeZone: 'America/Guayaquil' }),
      },
      metadata: { tipo: 'gerente', reunion_id: reunion.id },
    })
    const sip = `sip:${llamada.call_id}@5t4n6j0wnrl.sip.livekit.cloud;transport=tcp`
    const twiml = `<?xml version="1.0" encoding="UTF-8"?><Response><Dial timeout="30"><Sip>${sip}</Sip></Dial></Response>`
    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Calls.json`, {
      method: 'POST',
      headers: { Authorization: `Basic ${Buffer.from(`${sid}:${tok}`).toString('base64')}`, 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        To: telefono, From: desde, Twiml: twiml, Timeout: '30',
        // Si nadie contesta, Twilio avisa y la reunión se cierra con WhatsApp (Retell no se entera de esos casos).
        StatusCallback: `https://crm.321archlab.com/api/reuniones/twilio-estado?r=${reunion.id}`, StatusCallbackEvent: 'completed',
        // Detecta buzón de voz: si contesta una grabación, la reunión no cuenta como hablada (pasó el 2026-09-19).
        MachineDetection: 'DetectMessageEnd', MachineDetectionTimeout: '15',
      }),
    })
    if (!res.ok) throw new Error((await res.json().catch(() => ({})))?.message || `Twilio ${res.status}`)
    await s.from('reuniones_direccion').update({ retell_call_id: llamada.call_id, updated_at: new Date().toISOString() }).eq('id', reunion.id)
    return { reunionId: reunion.id, callId: llamada.call_id }
  } catch (e: any) {
    // Si la llamada no se pudo hacer, el aviso sale igual por WhatsApp.
    await s.from('reuniones_direccion').update({ estado: 'error', error_mensaje: String(e.message).slice(0, 400) }).eq('id', reunion.id)
    await enviarWhatsApp(telefono, `📞 Intenté llamarte (${cargo}) y no pude.\n\n${p.asunto}\n${p.detalle}\n\n${p.opciones || ''}`.trim())
    throw e
  }
}

/** Crea una notificación y la escala según su nivel. `clave` evita repetir el mismo aviso (p. ej. uno por día). */
export async function notificar(n: { nivel: Nivel; departamento: Departamento; titulo: string; detalle?: string; enlace?: string; clave?: string; opciones?: string; paraAgentId?: string }) {
  const s = db()
  const canal = n.nivel === 'critica' ? 'llamada' : n.nivel === 'importante' ? 'whatsapp' : 'campana'
  const { data: notif, error } = await s.from('notificaciones').insert({
    para_agent_id: n.paraAgentId || null, nivel: n.nivel, departamento: n.departamento, titulo: n.titulo,
    detalle: n.detalle || null, enlace: n.enlace || null, clave: n.clave || null, canal, entrega: canal === 'campana' ? 'enviada' : 'pendiente',
  }).select('id').single()
  if (error) {
    if (error.code === '23505') return { duplicada: true } // ya se avisó con esta clave
    throw error
  }
  try {
    if (n.nivel === 'importante') {
      const r = await enviarWhatsApp(DIRECCION, `🔔 ${n.titulo}\n\n${n.detalle || ''}${n.enlace ? `\n\n👉 crm.321archlab.com${n.enlace}` : ''}`)
      await s.from('notificaciones').update({ entrega: r.ok ? 'enviada' : 'fallida' }).eq('id', notif.id)
    } else if (n.nivel === 'critica') {
      const escalar = LLAMADA_SALIENTE ? llamarDireccion : citarPorWhatsApp
      const { reunionId } = await escalar({ departamento: n.departamento, asunto: n.titulo, detalle: n.detalle || '', opciones: n.opciones, notificacionId: notif.id })
      await s.from('notificaciones').update({ entrega: 'enviada', reunion_id: reunionId }).eq('id', notif.id)
    }
  } catch (e) {
    await s.from('notificaciones').update({ entrega: 'fallida' }).eq('id', notif.id)
    console.error('notificar:', e)
  }
  return { id: notif.id }
}
