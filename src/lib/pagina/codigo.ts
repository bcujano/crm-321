// Código de verificación por WhatsApp para la página personal. Sale por el número de AiUDA (Academy) con una plantilla
// de autenticación aprobada por Meta. Si la plantilla no está configurada (PAGINA_PLANTILLA_CODIGO), no se envía nada
// y el registro queda «sin verificar»: nada sale a Meta sin el «dale» de Byron.
import { createHash, randomInt } from 'crypto'

export const plantillaCodigo = () => process.env.PAGINA_PLANTILLA_CODIGO || ''
export const nuevoCodigo = () => String(randomInt(0, 1_000_000)).padStart(6, '0')
export const hashCodigo = (codigo: string, visitanteId: string) => createHash('sha256').update(`${visitanteId}:${codigo}`).digest('hex')
export const VIGENCIA_MIN = 10
export const MAX_INTENTOS = 5

export async function enviarCodigo(telefono: string, codigo: string, idioma: 'es' | 'en'): Promise<{ ok: boolean; error?: string }> {
  const plantilla = plantillaCodigo()
  const phoneId = process.env.ACADEMY_WA_PHONE_ID, token = process.env.ACADEMY_WA_TOKEN
  if (!plantilla || !phoneId || !token) return { ok: false, error: 'Verificación por WhatsApp no configurada' }
  const r = await fetch(`https://graph.facebook.com/v22.0/${phoneId}/messages`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      messaging_product: 'whatsapp', to: telefono.replace(/\D/g, ''), type: 'template',
      template: { name: plantilla, language: { code: process.env.PAGINA_PLANTILLA_IDIOMA || (idioma === 'en' ? 'en' : 'es') },
        components: [
          { type: 'body', parameters: [{ type: 'text', text: codigo }] },
          { type: 'button', sub_type: 'url', index: '0', parameters: [{ type: 'text', text: codigo }] },
        ] },
    }),
    signal: AbortSignal.timeout(15000),
  }).then((x) => x.json()).catch((e) => ({ error: { message: String(e) } }))
  return r?.error ? { ok: false, error: r.error.message } : { ok: true }
}
