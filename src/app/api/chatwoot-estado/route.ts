// Estados de entrega de los mensajes de WhatsApp, vía el webhook de Chatwoot (un segundo webhook, aparte del que alimenta a los agentes).
// Chatwoot avisa cuando un mensaje saliente pasa a entregado/leído/fallido y cuando el cliente escribe. Con eso se mide cada seguimiento:
// ¿llegó?, ¿lo leyeron?, ¿falló y por qué?, ¿respondió y cuánto tardó? No envía nada ni responde a nadie.
import { createHmac, timingSafeEqual } from 'crypto'
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { responderConRecurso } from '@/lib/recursos-seguimiento'
import { notificar } from '@/lib/notificar'
import { aplicarBaja, aplicarPausa, clasificarRespuesta } from '@/lib/cadencia'
import { actualizarEstadoEnvio, marcarRespuesta, traza, type EstadoEnvio } from '@/lib/trazabilidad'

export const maxDuration = 30

const iguales = (a: string, b: string) => { try { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y) } catch { return false } }

/** Chatwoot firma cada entrega con HMAC-SHA256 (secreto del webhook). Se aceptan las dos formas que usan sus versiones. */
function firmaValida(raw: string, request: NextRequest): boolean {
  const secreto = process.env.CHATWOOT_WEBHOOK_SECRET
  if (!secreto) return false
  const recibida = (request.headers.get('x-chatwoot-signature') || '').replace(/^sha256=/, '')
  const ts = request.headers.get('x-chatwoot-timestamp') || ''
  const candidatas = [createHmac('sha256', secreto).update(`${ts}.${raw}`).digest('hex'), createHmac('sha256', secreto).update(raw).digest('hex')]
  return !!recibida && candidatas.some((c) => iguales(c, recibida))
}

const ESTADOS: Record<string, EstadoEnvio> = { sent: 'enviado', delivered: 'entregado', read: 'leido', failed: 'fallido', '0': 'enviado', '1': 'entregado', '2': 'leido', '3': 'fallido' }

export async function POST(request: NextRequest) {
  const raw = await request.text()
  if (!firmaValida(raw, request)) return NextResponse.json({ error: 'Firma inválida' }, { status: 401 })
  let b: Record<string, any>
  try { b = JSON.parse(raw) } catch { return NextResponse.json({ error: 'Cuerpo inválido' }, { status: 400 }) }
  const evento = String(b.event || '')
  const tipo = String(b.message_type ?? '')
  try {
    // 1) Un mensaje saliente cambió de estado
    if ((evento === 'message_updated' || evento === 'message_created') && (tipo === 'outgoing' || tipo === '1') && b.id) {
      const estado = ESTADOS[String(b.status ?? '').toLowerCase()]
      if (estado) {
        const error = b.content_attributes?.external_error || b.external_error || null
        await actualizarEstadoEnvio(Number(b.id), estado, error ? String(error) : null)
      }
      return NextResponse.json({ ok: true })
    }
    // 2) El cliente escribió: se marca la respuesta del último seguimiento y, si fue un botón, cuál
    if (evento === 'message_created' && (tipo === 'incoming' || tipo === '0')) {
      const tel = String(b.sender?.phone_number || b.conversation?.meta?.sender?.phone_number || '').replace(/\D/g, '')
      if (tel.length >= 9) {
        const { data: lead } = await getServiceClient().from('leads').select('id,nombre,es_prueba').like('telefono', `%${tel.slice(-9)}`).order('created_at', { ascending: false }).limit(1).maybeSingle()
        if (lead) {
          const texto = String(b.content || '')
          // El botón de una plantilla pide un recurso (audio, video, PDF…): se responde antes de marcar la respuesta.
          await responderConRecurso({ leadId: lead.id, texto, cuenta: Number(b.account?.id) || null, conversacion: Number(b.conversation?.id ?? b.conversation_id) || null }).catch(() => false)
          await marcarRespuesta(lead.id, texto)
          // Baja expresa → se apaga todo; «ahora no / más adelante» → 45 días de pausa; cualquier otra respuesta → 3 días para que hable una persona.
          const clase = clasificarRespuesta(texto)
          // Aviso a dirección: un lead respondió a un seguimiento. Es lo más caliente que hay; si la conversación está en modo humano el agente NO responde y hay que contestarle.
          if (!lead.es_prueba && clase !== 'baja' && clase !== 'pausa' && clase !== 'larga') {
            const { data: reciente } = await getServiceClient().from('seguimiento_envios').select('id').eq('lead_id', lead.id).gte('enviado_at', new Date(Date.now() - 72 * 3600e3).toISOString()).limit(1)
            if (reciente?.length) {
              const humano = ((b.conversation?.labels || []) as string[]).includes('humano')
              const hora = new Date().toISOString().slice(0, 13)
              await notificar({ nivel: 'importante', departamento: 'ventas', clave: `resp-seg-${lead.id}-${hora}`, titulo: `${lead.nombre || 'Un lead'} respondió al seguimiento`, detalle: `«${texto.slice(0, 160)}»${humano ? '\n⚠️ La conversación está en modo humano: el agente NO responde. Contéstale tú.' : ''}`, enlace: `/leads/${lead.id}` }).catch(() => undefined)
            }
          }
          if (clase === 'baja') await aplicarBaja(lead.id, texto)
          else if (clase === 'larga') await aplicarPausa(lead.id, 90, texto)
          else if (clase === 'pausa') await aplicarPausa(lead.id, 45, texto)
          else await aplicarPausa(lead.id, 3, texto)
        }
      }
      return NextResponse.json({ ok: true })
    }
  } catch (e) {
    await traza('chatwoot', String(b.id || ''), 'error_procesando_evento', { evento, error: e instanceof Error ? e.message : String(e) })
  }
  return NextResponse.json({ ok: true, ignorado: true })
}
