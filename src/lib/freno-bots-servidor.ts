// Freno de bots en WhatsApp (Byron, 2026-11-04: «si alguien que escribe también tiene agente, no debe pasar esto»). Lo llama el supervisor
// en vivo en cada respuesta del agente INMO. Lee la conversación de Chatwoot y, si quien escribe es un bot (lib/freno-bots.ts), le pone la
// etiqueta «humano»: el flujo de n8n («Filtro Humano») deja de responder esa conversación hasta que una persona quite la etiqueta. Sin
// cambios en n8n. Se avisa a Byron una vez.
import { notificar } from '@/lib/notificar'
import { telefonoWa } from '@/lib/whatsapp-nativo'
import { evaluarHistorial } from '@/lib/freno-bots'

type Msg = { message_type: number; content?: string | null; private?: boolean; created_at: number }
export type Conversacion = { id: number; labels: string[]; msgs: { at: number; entrante: boolean; texto: string }[] }

const cw = () => {
  const base = (process.env.CHATWOOT_URL || '').replace(/\/$/, ''), token = process.env.CHATWOOT_API_TOKEN
  if (!base || !token) return null
  const cuenta = Number(process.env.CHATWOOT_ACCOUNT_ID || 1)
  return (ruta: string, init?: RequestInit) => fetch(`${base}/api/v1/accounts/${cuenta}${ruta}`, { ...init, headers: { api_access_token: token, 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(5000) })
    .then((r) => (r.ok ? r.json() : null)).catch(() => null)
}

/** La conversación más reciente de ese teléfono en Chatwoot, con sus mensajes (sin notas privadas), de más viejo a más nuevo. */
export async function conversacionChatwoot(telefono: string): Promise<Conversacion | null> {
  const api = cw()
  if (!api || !telefono) return null
  const d = telefonoWa(telefono)
  for (const q of [d, d.slice(-9)]) {
    const s = await api(`/contacts/search?q=${encodeURIComponent(q)}`)
    const id = s?.payload?.[0]?.id
    if (!id) continue
    const c = await api(`/contacts/${id}/conversations`)
    const conv = (c?.payload || []).sort((a: { last_activity_at?: number }, b: { last_activity_at?: number }) => (b.last_activity_at || 0) - (a.last_activity_at || 0))[0]
    if (!conv?.id) return null
    const m = await api(`/conversations/${conv.id}/messages`)
    const msgs = ((m?.payload || []) as Msg[]).filter((x) => !x.private && (x.message_type === 0 || x.message_type === 1)).sort((a, b) => a.created_at - b.created_at)
      .map((x) => ({ at: x.created_at * 1000, entrante: x.message_type === 0, texto: x.content || '' }))
    return { id: conv.id, labels: Array.isArray(conv.labels) ? conv.labels : [], msgs }
  }
  return null
}

/** Si quien escribe es un bot: etiqueta «humano» en su conversación, aviso a Byron y el motivo. Si no, null. */
export async function frenarBotWhatsapp(a: { telefono: string; conv?: Conversacion | null; lead?: { id?: string; nombre?: string | null } | null }): Promise<string | null> {
  const conv = a.conv === undefined ? await conversacionChatwoot(a.telefono) : a.conv
  if (!conv) return null
  const f = evaluarHistorial(conv.msgs)
  if (!f.frenar) return null
  const api = cw()
  if (api && !conv.labels.includes('humano')) await api(`/conversations/${conv.id}/labels`, { method: 'POST', body: JSON.stringify({ labels: [...conv.labels, 'humano'] }) })
  await notificar({ nivel: 'importante', departamento: 'ventas', clave: `wa-bot-${telefonoWa(a.telefono)}`, titulo: `WhatsApp: se frenó una conversación con un bot (${a.lead?.nombre || `+${telefonoWa(a.telefono)}`})`,
    detalle: `${f.frenar}. El agente deja de responder esta conversación (etiqueta «humano» en Chatwoot). Si es una persona, quita la etiqueta y escríbele.`,
    enlace: a.lead?.id ? `/leads/${a.lead.id}` : undefined }).catch(() => undefined)
  return f.frenar
}
