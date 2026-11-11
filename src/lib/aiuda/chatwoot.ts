// Deja a la vista en Chatwoot (bandeja de AiUDA) lo que el sistema envía directo por la API de Meta (plantillas): sin esto, el contacto no
// existe en Chatwoot hasta que la persona responde y nadie ve qué se le mandó (Byron, 2026-11-09: «en chatwoot no lo encuentro»).
// Solo crea el contacto y la conversación y escribe una NOTA PRIVADA: nunca envía nada al cliente.
import { getServiceClient } from '@/lib/supabase'

const base = () => (process.env.CHATWOOT_URL || '').replace(/\/$/, '')
const cuenta = () => Number(process.env.CHATWOOT_ACCOUNT_ID || 1)

async function cw<T>(ruta: string, metodo = 'GET', cuerpo?: unknown): Promise<T> {
  const r = await fetch(`${base()}/api/v1/accounts/${cuenta()}${ruta}`, {
    method: metodo, headers: { api_access_token: process.env.CHATWOOT_API_TOKEN || '', 'Content-Type': 'application/json' },
    body: cuerpo ? JSON.stringify(cuerpo) : undefined, signal: AbortSignal.timeout(15000),
  })
  const j = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(`Chatwoot ${r.status}: ${JSON.stringify(j).slice(0, 200)}`)
  return j as T
}

type Contacto = { id: number; phone_number?: string | null }
type Conversacion = { id: number; inbox_id: number }

/** Conversación de este teléfono en la bandeja indicada (la crea si no existe, sin mensaje). */
export async function conversacionEnBandeja(p: { telefono: string; nombre: string; bandeja: number }): Promise<number> {
  const digitos = p.telefono.replace(/\D/g, ''), ult9 = digitos.slice(-9)
  const busqueda = await cw<{ payload: Contacto[] }>(`/contacts/search?q=${ult9}`)
  let contacto = (busqueda.payload || []).find((c) => String(c.phone_number || '').replace(/\D/g, '').endsWith(ult9))
  if (!contacto) {
    const nuevo = await cw<{ payload: { contact: Contacto } }>('/contacts', 'POST', { name: p.nombre.slice(0, 80), phone_number: `+${digitos}`, inbox_id: p.bandeja })
    contacto = nuevo.payload.contact
  }
  const convs = await cw<{ payload: Conversacion[] }>(`/contacts/${contacto.id}/conversations`)
  const abierta = (convs.payload || []).find((c) => c.inbox_id === p.bandeja)
  if (abierta) return abierta.id
  const conv = await cw<Conversacion>('/conversations', 'POST', { source_id: digitos, inbox_id: p.bandeja, contact_id: contacto.id })
  return conv.id
}

/** Bandeja de AiUDA en Chatwoot: un solo lugar, `academy_config` · `aiuda_bienvenida.chatwoot_bandeja`. Sin dato, null (no se anota). */
export async function bandejaAiuda(): Promise<number | null> {
  const { data } = await getServiceClient().from('academy_config').select('valor').eq('clave', 'aiuda_bienvenida').maybeSingle()
  return Number((data?.valor as { chatwoot_bandeja?: unknown } | null)?.chatwoot_bandeja) || null
}

/** Nota privada (no la recibe el cliente) en la conversación de este teléfono en la bandeja de AiUDA. */
export async function notaEnChatwoot(p: { telefono: string; nombre: string; bandeja: number; texto: string }) {
  if (!base() || !process.env.CHATWOOT_API_TOKEN) return { ok: false, error: 'Falta CHATWOOT_URL o CHATWOOT_API_TOKEN' }
  try {
    const conversacion = await conversacionEnBandeja(p)
    await cw(`/conversations/${conversacion}/messages`, 'POST', { content: p.texto, message_type: 'outgoing', private: true })
    return { ok: true, conversacion }
  } catch (e) { return { ok: false, error: e instanceof Error ? e.message : String(e) } }
}
