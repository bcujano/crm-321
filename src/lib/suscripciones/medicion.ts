// MEDICIÓN DE LA PUBLICIDAD (servidor): guarda de qué anuncio llegó cada empresa y manda a Meta, por la API de Conversiones, el registro y la compra
// con el mismo event_id que el Pixel del navegador (Meta no los cuenta dos veces). Si falta el Pixel o el token, no hace nada y no rompe el flujo.
import { appUrl } from '@/lib/empresa'
import { enviarEventoMeta } from '@/lib/academy/capi'
import { getServiceClient } from '@/lib/supabase'

type Cliente = ReturnType<typeof getServiceClient>
const PERMITIDOS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid', 'fbp', 'fbc', 'primera_visita', 'pagina'] as const
export const pixelInmo = () => process.env.INMO_PIXEL_ID || process.env.ACADEMY_PIXEL_ID || ''

/** Solo los campos esperados y cortos: lo que manda el navegador nunca se guarda tal cual. */
export function sanearMedicion(m: unknown): Record<string, string> {
  const o = (m && typeof m === 'object' ? m : {}) as Record<string, unknown>
  const out: Record<string, string> = {}
  for (const k of PERMITIDOS) { const v = o[k]; if (typeof v === 'string' && v.trim()) out[k] = v.trim().slice(0, 160) }
  return out
}
const fbcDe = (a: Record<string, string>) => a.fbc || (a.fbclid ? `fb.1.${Date.now()}.${a.fbclid}` : undefined)

export async function guardarAtribucion(db: Cliente, empresaId: string, a: Record<string, string>, extra: Record<string, unknown>) {
  // Sin la migración 127 (columna ausente) no se guarda y el registro sigue igual.
  await db.from('empresas').update({ atribucion: { ...a, ...extra } }).eq('id', empresaId).then(() => undefined, () => undefined)
}

export async function eventoRegistro(p: { eventId: string; email: string; telefono: string; nombre: string; plan: string; valor: number; a: Record<string, string>; ip?: string | null; ua?: string | null }) {
  const pixel = pixelInmo()
  if (!pixel) return
  await enviarEventoMeta({ evento: 'CompleteRegistration', eventId: p.eventId, url: `${appUrl()}/registro`, email: p.email, telefono: p.telefono, nombre: p.nombre, fbp: p.a.fbp, fbc: fbcDe(p.a), ip: p.ip, ua: p.ua, valor: p.valor, contenido: `aiuda INMO · ${p.plan}`, categoria: 'suscripcion', pixelId: pixel }).catch(() => undefined)
}

/** Un pago confirmado de una suscripción: evento de compra a Meta con su valor real (la base para optimizar los anuncios por dinero, no por registros). */
export async function eventoCompra(db: Cliente, empresaId: string, monto: number, eventId: string) {
  const pixel = pixelInmo()
  if (!pixel || !(monto > 0)) return
  const { data: emp } = await db.from('empresas').select('nombre,email_contacto,telefono_contacto').eq('id', empresaId).maybeSingle()
  if (!emp) return
  const { data: at } = await db.from('empresas').select('atribucion').eq('id', empresaId).maybeSingle().then((r) => r, () => ({ data: null }))
  const a = ((at as { atribucion?: Record<string, string> } | null)?.atribucion || {}) as Record<string, string>
  await enviarEventoMeta({ evento: 'Purchase', eventId, url: `${appUrl()}/registro`, email: emp.email_contacto as string | null, telefono: emp.telefono_contacto as string | null, nombre: emp.nombre as string | null, fbp: a.fbp, fbc: fbcDe(a), valor: monto, contenido: 'aiuda INMO', categoria: 'suscripcion', pixelId: pixel }).catch(() => undefined)
}
