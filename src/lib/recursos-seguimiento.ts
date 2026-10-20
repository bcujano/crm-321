// Respuesta automática al botón de una plantilla: cuando el lead toca «Escuchar audio», «Envíamela», «Quiero verlo»…, WhatsApp abre la ventana de 24 h
// y el sistema le manda el recurso guardado para esa plantilla (audio, video, PDF, imagen o texto) por la misma conversación de Chatwoot.
// Solo responde si hay un recurso activo para esa plantilla; si no, no hace nada y la conversación sigue con una persona.
import { getServiceClient } from '@/lib/supabase'
import { PLANTILLAS_INMO } from '@/lib/inmo-plantillas-copy'
import { enviarPorChatwoot } from '@/lib/chatwoot-envio'
import { enviarNativo } from '@/lib/whatsapp-nativo'
import { traza } from '@/lib/trazabilidad'

export type TipoRecurso = 'audio' | 'video' | 'documento' | 'imagen' | 'texto'
export interface RecursoSeguimiento { id: string; plantilla: string; tipo: TipoRecurso; titulo: string | null; url: string | null; texto: string | null; activo: boolean }

/** Botones que NO piden nada: no se les responde con recurso. */
const NO_PIDE = /^(ahora no|a[uú]n no|m[aá]s adelante|ya no|no m[aá]s|no por ahora|prefiero|tengo (otra )?duda|cambi[oó] algo|solo estoy|el precio|los tiempos|la confianza|el presupuesto|el terreno|los tr[aá]mites|ya tengo|busco)/i

export async function responderConRecurso(a: { leadId: string; texto: string; cuenta: number | null; conversacion: number | null }) {
  if (!a.cuenta || !a.conversacion) return false
  const texto = a.texto.trim()
  if (!texto || NO_PIDE.test(texto)) return false
  const db = getServiceClient()
  const desde = new Date(Date.now() - 24 * 3600e3).toISOString()
  const { data: envio } = await db.from('seguimiento_envios').select('id,plantilla').eq('lead_id', a.leadId).not('plantilla', 'is', null).neq('estado', 'fallido').gte('enviado_at', desde).order('enviado_at', { ascending: false }).limit(1).maybeSingle()
  if (!envio?.plantilla) return false
  const botones = PLANTILLAS_INMO.find((p) => p.nombre === envio.plantilla)?.botones || []
  if (!botones.some((b) => b.toLowerCase() === texto.toLowerCase())) return false      // solo un toque de botón, no cualquier mensaje
  const { data: rec, error } = await db.from('recursos_seguimiento').select('*').eq('plantilla', envio.plantilla).eq('activo', true).maybeSingle()
  if (error || !rec) return false
  const { data: ya } = await db.from('trazas').select('id').eq('entidad', 'envio').eq('entidad_id', envio.id).eq('evento', 'recurso_enviado').limit(1)
  if (ya?.length) return false                                                          // un recurso por envío: nada de duplicados si tocan dos veces
  // Primero NATIVO (nota de voz real, imagen con vista previa…) directo por la API de WhatsApp; si falla, por Chatwoot como archivo adjunto.
  const { data: lead } = await db.from('leads').select('telefono').eq('id', a.leadId).maybeSingle()
  let r = lead?.telefono ? await enviarNativo({ telefono: lead.telefono, tipo: rec.tipo as TipoRecurso, url: rec.tipo === 'texto' ? null : rec.url, texto: rec.texto, nombreArchivo: rec.titulo || undefined }) : { ok: false, error: 'Lead sin teléfono' }
  const via = r.ok ? 'nativo' : 'chatwoot'
  if (r.ok) await enviarPorChatwoot({ cuenta: a.cuenta, conversacion: a.conversacion, texto: `📎 Recurso enviado al tocar el botón (${rec.tipo}${rec.titulo ? `: ${rec.titulo}` : ''})`, private: true }).catch(() => undefined)
  else r = await enviarPorChatwoot({ cuenta: a.cuenta, conversacion: a.conversacion, texto: rec.texto, url: rec.tipo === 'texto' ? null : rec.url, tipo: rec.tipo as TipoRecurso })
  await traza('envio', envio.id, r.ok ? 'recurso_enviado' : 'recurso_fallido', { plantilla: envio.plantilla, tipo: rec.tipo, via, error: r.error }, 'sistema')
  return r.ok
}
