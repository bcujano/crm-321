// Envío NATIVO por la API de WhatsApp (Cloud API de Meta), directo y sin pasar por Chatwoot, para que el recurso se vea como lo envía una persona desde la app:
//  · audio OGG/Opus con `voice: true` → llega como NOTA DE VOZ (micrófono, onda y reproducción en el chat), no como un archivo de audio adjunto;
//  · imagen → vista previa en el chat; video → miniatura con reproducción; documento → tarjeta con nombre.
// Solo funciona dentro de las 24 h desde que la persona escribió (el toque de un botón abre esa ventana).
// Cuenta: INMO_WA_WABA_ID (+ INMO_WA_PHONE_ID si se quiere fijar; si no, se toma el primer número de la cuenta). Token: INMO_WA_TOKEN o META_PAGE_ACCESS_TOKEN.
import type { TipoRecurso } from '@/lib/recursos-seguimiento'
import { ENVIO_DEMO, esTelefonoDemo } from '@/lib/demo'
import { sinEnlacesDelProveedor } from '@/lib/enlace-propio'

const V = 'https://graph.facebook.com/v22.0'
let cacheNumero: { id: string; en: number } | null = null

const token = () => process.env.INMO_WA_TOKEN || process.env.META_PAGE_ACCESS_TOKEN

async function numeroId(): Promise<string | null> {
  if (process.env.INMO_WA_PHONE_ID) return process.env.INMO_WA_PHONE_ID
  if (cacheNumero && Date.now() - cacheNumero.en < 3600e3) return cacheNumero.id
  const waba = process.env.INMO_WA_WABA_ID, t = token()
  if (!waba || !t) return null
  const r = await fetch(`${V}/${waba}/phone_numbers?fields=id,display_phone_number&access_token=${t}`, { signal: AbortSignal.timeout(10000) })
  const j = await r.json()
  const id = j.data?.[0]?.id as string | undefined
  if (id) cacheNumero = { id, en: Date.now() }
  return id || null
}

/** Teléfono en el formato de WhatsApp: solo dígitos con el código de país (Ecuador: 09… → 5939…). */
export function telefonoWa(tel: string) {
  const d = String(tel || '').replace(/\D/g, '')
  if (d.startsWith('593')) return d
  if (d.startsWith('0') && d.length === 10) return '593' + d.slice(1)
  return d
}

export async function enviarNativo(a: { telefono: string; tipo: TipoRecurso; url?: string | null; texto?: string | null; nombreArchivo?: string }): Promise<{ ok: boolean; error?: string; wamid?: string }> {
  // Candado de las demos: a un teléfono ficticio (999…) nunca se le envía nada (migración 094).
  if (esTelefonoDemo(a.telefono)) return ENVIO_DEMO
  const t = token(), id = await numeroId()
  if (!t || !id) return { ok: false, error: 'Falta la cuenta de WhatsApp de ventas (INMO_WA_WABA_ID y el token de Meta).' }
  const to = telefonoWa(a.telefono)
  if (to.length < 10) return { ok: false, error: 'Teléfono inválido' }
  const cuerpo: Record<string, unknown> = { messaging_product: 'whatsapp', recipient_type: 'individual', to }
  const esOgg = !!a.url && /\.(ogg|opus)(\?|$)/i.test(a.url)
  if (a.tipo === 'texto' || !a.url) { if (!a.texto) return { ok: false, error: 'Mensaje vacío' }; cuerpo.type = 'text'; cuerpo.text = { body: sinEnlacesDelProveedor(a.texto), preview_url: false } }
  else if (a.tipo === 'audio') { cuerpo.type = 'audio'; cuerpo.audio = esOgg ? { link: a.url, voice: true } : { link: a.url } }
  else if (a.tipo === 'imagen') { cuerpo.type = 'image'; cuerpo.image = { link: a.url, ...(a.texto ? { caption: a.texto.slice(0, 1000) } : {}) } }
  else if (a.tipo === 'video') { cuerpo.type = 'video'; cuerpo.video = { link: a.url, ...(a.texto ? { caption: a.texto.slice(0, 1000) } : {}) } }
  else { cuerpo.type = 'document'; cuerpo.document = { link: a.url, filename: a.nombreArchivo || 'documento.pdf', ...(a.texto ? { caption: a.texto.slice(0, 1000) } : {}) } }
  try {
    const r = await fetch(`${V}/${id}/messages`, { method: 'POST', headers: { Authorization: `Bearer ${t}`, 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo), signal: AbortSignal.timeout(20000) })
    const j = await r.json()
    if (!r.ok) return { ok: false, error: j.error?.error_data?.details || j.error?.message || `Meta respondió ${r.status}` }
    // Un audio con texto: la nota de voz va sola (WhatsApp no admite pie en audios) y el texto va justo después.
    if (a.tipo === 'audio' && a.texto) {
      await fetch(`${V}/${id}/messages`, { method: 'POST', headers: { Authorization: `Bearer ${t}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ messaging_product: 'whatsapp', to, type: 'text', text: { body: a.texto } }), signal: AbortSignal.timeout(20000) }).catch(() => undefined)
    }
    return { ok: true, wamid: j.messages?.[0]?.id }
  } catch (e) { return { ok: false, error: e instanceof Error ? e.message : 'Error de red' } }
}
