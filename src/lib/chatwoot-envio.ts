// Envío de un mensaje (texto o archivo) a una conversación de Chatwoot. Variables: CHATWOOT_URL y CHATWOOT_API_TOKEN (ya están en el servidor).
import { sinEnlacesDelProveedor } from '@/lib/enlace-propio'
export async function enviarPorChatwoot(a: { cuenta: number; conversacion: number; texto?: string | null; url?: string | null; tipo?: string; private?: boolean }): Promise<{ ok: boolean; error?: string }> {
  const base = (process.env.CHATWOOT_URL || '').replace(/\/$/, ''), token = process.env.CHATWOOT_API_TOKEN
  if (!base || !token) return { ok: false, error: 'Falta CHATWOOT_URL o CHATWOOT_API_TOKEN' }
  const ruta = `${base}/api/v1/accounts/${a.cuenta}/conversations/${a.conversacion}/messages`
  try {
    let res: Response
    if (a.url) {
      const f = await fetch(a.url, { signal: AbortSignal.timeout(30000) })
      if (!f.ok) return { ok: false, error: `No se pudo leer el archivo (${f.status})` }
      const buf = await f.arrayBuffer()
      if (buf.byteLength > 16 * 1024 * 1024) return { ok: false, error: 'El archivo pasa de 16 MB (límite de WhatsApp)' }
      const nombre = decodeURIComponent(new URL(a.url).pathname.split('/').pop() || 'recurso')
      const fd = new FormData()
      fd.append('content', sinEnlacesDelProveedor(a.texto || ''))
      fd.append('message_type', 'outgoing')
      fd.append('private', String(!!a.private))
      fd.append('attachments[]', new Blob([buf], { type: f.headers.get('content-type') || 'application/octet-stream' }), nombre)
      res = await fetch(ruta, { method: 'POST', headers: { api_access_token: token }, body: fd, signal: AbortSignal.timeout(40000) })
    } else {
      if (!a.texto) return { ok: false, error: 'Mensaje vacío' }
      res = await fetch(ruta, { method: 'POST', headers: { api_access_token: token, 'Content-Type': 'application/json' }, body: JSON.stringify({ content: sinEnlacesDelProveedor(a.texto), message_type: 'outgoing', private: !!a.private }), signal: AbortSignal.timeout(20000) })
    }
    if (!res.ok) return { ok: false, error: `Chatwoot respondió ${res.status}: ${(await res.text()).slice(0, 200)}` }
    return { ok: true }
  } catch (e) { return { ok: false, error: e instanceof Error ? e.message : 'Error de red' } }
}
