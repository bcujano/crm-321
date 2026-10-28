import { timingSafeEqual } from 'crypto'

export type OrigenWebhook = 'n8n' | 'creator'

/** Quién llama a un webhook según su clave `x-webhook-secret`: n8n (todo) o CREATOR (lo que cada ruta le permita). */
export function verifyWebhookSecret(secret: string | null): OrigenWebhook | null {
  // Rotación sin corte: se acepta el secreto nuevo (credencial de n8n) y, mientras se migran los workflows, el viejo.
  // Cuando todos usen la credencial, borrar N8N_WEBHOOK_SECRET en Vercel y renombrar el nuevo.
  if (!secret) return null
  const coincide = (expected: string | undefined) => {
    if (!expected) return false
    try { return timingSafeEqual(Buffer.from(secret), Buffer.from(expected)) } catch { return false }
  }
  if ([process.env.N8N_WEBHOOK_SECRET_NUEVO, process.env.N8N_WEBHOOK_SECRET].some(coincide)) return 'n8n'
  if (coincide(process.env.CREATOR_WEBHOOK_SECRET)) return 'creator'
  return null
}
