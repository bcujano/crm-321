// Notificaciones del sistema y escalamiento a dirección (Byron y admins).
//   info       → campana del CRM
//   importante → campana + WhatsApp
//   critica    → campana + LLAMADA del gerente IA (Retell por Twilio); si no contesta, WhatsApp
// Todo queda en `notificaciones`; las llamadas, en `reuniones_direccion` (registro de reuniones).
import Retell from 'retell-sdk'
import { getServiceClient } from '@/lib/supabase'
import { GERENTES, type Departamento } from '@/lib/agente/gerentes'
import { appHost, telefonoDireccion } from '@/lib/empresa'
import { activa } from '@/lib/automatizaciones'
import { ENVIO_DEMO, esTelefonoDemo } from '@/lib/demo'
import { sinEnlacesDelProveedor } from '@/lib/enlace-propio'

const WA_PHONE_ID = process.env.META_WHATSAPP_PHONE_ID || '937260122807094'
const DIRECCION = telefonoDireccion()
const db = () => getServiceClient()
const NUMERO_LLAMADAS = process.env.TWILIO_FROM_NUMBER || '+1 858 298 3992'
// Las llamadas salientes volvieron a funcionar el 2026-09-20 (troncal SIP recreada + número importado en Retell).
// Se pueden apagar con LLAMADA_SALIENTE_ACTIVA=0 si alguna vez vuelve a fallar la ruta.
const LLAMADA_SALIENTE = process.env.LLAMADA_SALIENTE_ACTIVA !== '0'

export type Nivel = 'info' | 'importante' | 'critica'

// A dirección se le avisa SIEMPRE: dentro de 24 h en texto libre; fuera, con la plantilla general (Byron, 2026-10-26: «mantén plantillas»; cuesta < 1 USD al mes).
// Cola de respaldo: si algún aviso quedó guardado sin entregar (trazas `direccion_cola`), se entrega cuando Byron escribe al número.
const ult9 = (t: string) => String(t || '').replace(/\D/g, '').slice(-9)
export function esTelefonoDireccion(t: string) {
  const propios = [DIRECCION, ...(process.env.COMANDANTE_TELEFONOS || '').split(',')].map(ult9).filter((x) => x.length === 9)
  return propios.includes(ult9(t))
}

/** Entrega en un solo mensaje (texto libre) los avisos que quedaron en cola mientras la ventana de dirección estaba cerrada. */
export async function entregarColaDireccion(telefono: string) {
  const { data: cola } = await db().from('trazas').select('id,detalle,created_at').eq('entidad', 'direccion_cola').eq('evento', 'pendiente').gte('created_at', new Date(Date.now() - 4 * 86400e3).toISOString()).order('created_at').limit(40)
  if (!cola?.length) return 0
  const hora = (iso: string) => new Date(iso).toLocaleString('es-EC', { weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'America/Guayaquil' })
  const cuerpo = `📥 Mientras tu ventana de WhatsApp estaba cerrada quedaron ${cola.length} aviso(s):\n\n` + cola.map((c) => `• ${hora(c.created_at)} · ${String((c.detalle as { texto?: string })?.texto || '').replace(/\s+/g, ' ').slice(0, 300)}`).join('\n')
  const r = await enviarWhatsApp(telefono, cuerpo.slice(0, 3900), { plantilla: false })
  if (r.ok) await db().from('trazas').update({ evento: 'entregado' }).in('id', cola.map((c) => c.id))
  return r.ok ? cola.length : 0
}

/** WhatsApp a un número. Si la ventana de 24 h está cerrada, usa la plantilla aprobada `seguimiento_personalizado_321`. */
export async function enviarWhatsApp(telefono: string, texto: string, opts: { phoneId?: string; token?: string; plantilla?: boolean; plantillaPropia?: { nombre: string; params: string[] } } = {}): Promise<{ ok: boolean; error?: string; sinVentana?: boolean }> {
  if (esTelefonoDemo(telefono)) return ENVIO_DEMO // demo: nunca se envía nada real (migración 094)
  const token = opts.token || process.env.META_PAGE_ACCESS_TOKEN
  const to = telefono.replace(/\D/g, '')
  const url = `https://graph.facebook.com/v22.0/${opts.phoneId || WA_PHONE_ID}/messages?access_token=${token}`
  const enviar = (cuerpo: object) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messaging_product: 'whatsapp', to, ...cuerpo }) }).then((r) => r.json())
  let r = await enviar({ type: 'text', text: { body: sinEnlacesDelProveedor(texto).slice(0, 4000) } })
  if (r.error && [131047, 131026, 470].includes(r.error.code) && opts.plantilla === false && opts.plantillaPropia) {
    // Sin plantilla general (p. ej. el número de AiUDA): solo la plantilla propia del caso, en ese mismo número.
    const p = await enviar({ type: 'template', template: { name: opts.plantillaPropia.nombre, language: { code: 'es' }, components: [{ type: 'body', parameters: opts.plantillaPropia.params.map((t) => ({ type: 'text', text: t })) }] } })
    return p.error ? { ok: false, sinVentana: true, error: p.error.message } : { ok: true }
  }
  if (r.error && [131047, 131026, 470].includes(r.error.code) && opts.plantilla === false) return { ok: false, sinVentana: true, error: 'Sin ventana de 24 h: la persona no ha escrito y no se usa plantilla' }
  if (r.error && [131047, 131026, 470].includes(r.error.code) && opts.plantillaPropia) {
    // Fuera de la ventana: primero la plantilla propia del caso (p. ej. el recordatorio de cita, de utilidad); si no sale, la general.
    const p = await enviar({ type: 'template', template: { name: opts.plantillaPropia.nombre, language: { code: 'es' }, components: [{ type: 'body', parameters: opts.plantillaPropia.params.map((t) => ({ type: 'text', text: t })) }] } })
    if (!p.error) return { ok: true }
  }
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

/** Respaldo: deja el tema listo y pide a dirección que llame por WhatsApp.
 *  Se usa solo si la llamada saliente está apagada o falla. */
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

/** El gerente IA llama a dirección por la troncal SIP de Twilio registrada en Retell. */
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
    const desde = process.env.TWILIO_FROM_NUMBER || '+18582983992'
    if (!agentId || !process.env.RETELL_API_KEY) throw new Error('Falta configurar Retell')

    // Ruta correcta: el número está importado en Retell con la troncal SIP de Twilio.
    // Retell marca, detecta si no contestan y avisa por webhook (call_ended).
    const llamada: any = await new Retell({ apiKey: process.env.RETELL_API_KEY }).call.createPhoneCall({
      from_number: desde,
      to_number: telefono,
      override_agent_id: agentId,
      retell_llm_dynamic_variables: {
        cargo, asunto: p.asunto, detalle: p.detalle.slice(0, 1500), opciones: (p.opciones || 'Pide su decisión.').slice(0, 800),
        current_date: new Date().toLocaleDateString('es-EC', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', timeZone: 'America/Guayaquil' }),
      },
      metadata: { tipo: 'gerente', reunion_id: reunion.id },
    } as any)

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
      const r = await enviarWhatsApp(DIRECCION, `🔔 ${n.titulo}\n\n${n.detalle || ''}${n.enlace ? `\n\n👉 ${appHost()}${n.enlace}` : ''}`)
      await s.from('notificaciones').update({ entrega: r.ok ? 'enviada' : 'fallida' }).eq('id', notif.id)
    } else if (n.nivel === 'critica') {
      // Las llamadas se encienden y apagan en Panel de Control → Automatizaciones; apagadas, el aviso crítico llega por WhatsApp.
      const escalar = LLAMADA_SALIENTE && await activa('llamadas_gerente', false) ? llamarDireccion : citarPorWhatsApp
      const { reunionId } = await escalar({ departamento: n.departamento, asunto: n.titulo, detalle: n.detalle || '', opciones: n.opciones, notificacionId: notif.id })
      await s.from('notificaciones').update({ entrega: 'enviada', reunion_id: reunionId }).eq('id', notif.id)
    }
  } catch (e) {
    await s.from('notificaciones').update({ entrega: 'fallida' }).eq('id', notif.id)
    console.error('notificar:', e)
  }
  return { id: notif.id }
}
