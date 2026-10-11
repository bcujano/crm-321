// API de Conversiones de Meta para Academy: manda al servidor de Meta lo que el navegador puede perder
// (bloqueadores, cookies). Cada evento lleva el mismo `event_id` que el Pixel del navegador para que
// Meta no lo cuente dos veces. Si falta el Pixel o el token, no hace nada y no rompe el flujo.
import { createHash } from 'crypto'

const sha = (v?: string | null) => v ? createHash('sha256').update(v.trim().toLowerCase()).digest('hex') : undefined

export type EventoMeta = 'PageView' | 'ViewContent' | 'Lead' | 'LeadCalificado' | 'Contact' | 'InitiateCheckout' | 'Purchase' | 'CompleteRegistration'

export async function enviarEventoMeta(p: {
  evento: EventoMeta; eventId: string; url: string
  email?: string | null; telefono?: string | null; nombre?: string | null
  fbp?: string | null; fbc?: string | null; ip?: string | null; ua?: string | null
  valor?: number; contenido?: string; contenidoId?: string
  /** Otro Pixel (p. ej. el de las landings de 321). Sin esto se usa el de Academy. */
  pixelId?: string; categoria?: string
}): Promise<{ ok: boolean; error?: string }> {
  const pixel = p.pixelId || process.env.ACADEMY_PIXEL_ID, token = process.env.META_PAGE_ACCESS_TOKEN
  if (!pixel || !token) return { ok: false, error: 'Pixel no configurado' }
  const partes = (p.nombre || '').trim().split(/\s+/)
  const body = {
    data: [{
      event_name: p.evento, event_time: Math.floor(Date.now() / 1000), event_id: p.eventId,
      action_source: 'website', event_source_url: p.url,
      user_data: {
        em: p.email ? [sha(p.email)] : undefined,
        ph: p.telefono ? [sha(p.telefono.replace(/\D/g, ''))] : undefined,
        fn: sha(partes[0]), ln: partes.length > 1 ? sha(partes[partes.length - 1]) : undefined,
        fbp: p.fbp || undefined, fbc: p.fbc || undefined,
        client_ip_address: p.ip || undefined, client_user_agent: p.ua || undefined,
      },
      custom_data: {
        ...(p.valor != null ? { currency: 'USD', value: p.valor } : {}),
        ...(p.contenido ? { content_name: p.contenido, content_type: 'product', content_category: p.categoria || 'curso' } : {}),
        ...(p.contenidoId ? { content_ids: [p.contenidoId] } : {}),
      },
    }],
    // Para ver los eventos en «Probar eventos» de Meta: poner META_TEST_EVENT_CODE (y quitarla al terminar).
    ...(process.env.META_TEST_EVENT_CODE ? { test_event_code: process.env.META_TEST_EVENT_CODE } : {}),
  }
  try {
    const r = await fetch(`https://graph.facebook.com/v22.0/${pixel}/events?access_token=${token}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(10000),
    })
    const d = await r.json()
    return r.ok ? { ok: true } : { ok: false, error: d.error?.message || `Meta ${r.status}` }
  } catch (e) { return { ok: false, error: e instanceof Error ? e.message : 'error' } }
}
