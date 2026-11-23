// Autorización de las rutas «de sistema»: tareas programadas (CRON_SECRET), n8n (x-webhook-secret) o el superadministrador de la
// plataforma. Estas rutas trabajan con todas las empresas a la vez (reordenar el pipeline, reactivar, noticias): por eso usan el
// cliente de servicio y no el de una empresa. Los leads de las empresas demo ya llegan marcados «de prueba» y «no contactar»
// (migración 095): quien recorra leads aquí debe saltarlos.
// Los secretos se comparan en tiempo constante (traído de montestechec, 2026-11): con «===» el tiempo de respuesta revela cuántos
// caracteres acertó quien prueba claves.
import { timingSafeEqual } from 'crypto'
import { verifyAuth } from '@/lib/auth-helpers'

/** true solo si los dos textos existen y son iguales; el tiempo no depende de dónde difieren. */
export function igualSeguro(a: string | null | undefined, b: string | null | undefined): boolean {
  if (!a || !b) return false
  const x = Buffer.from(a), y = Buffer.from(b)
  return x.length === y.length && timingSafeEqual(x, y)
}

/** ¿La cabecera x-webhook-secret es la de n8n (la vigente o la nueva, durante la rotación)? */
export const secretoN8n = (cabecera: string | null | undefined) =>
  [process.env.N8N_WEBHOOK_SECRET, process.env.N8N_WEBHOOK_SECRET_NUEVO].some((s) => igualSeguro(cabecera, s))

/** ¿El Bearer es el CRON_SECRET? */
export const esCron = (bearer: string | null | undefined) => igualSeguro(bearer, process.env.CRON_SECRET)

export async function autorizadoSistema(request: Request): Promise<boolean> {
  const bearer = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '') || ''
  if (esCron(bearer)) return true
  if (secretoN8n(request.headers.get('x-webhook-secret'))) return true
  const auth = await verifyAuth(request)
  return auth?.agent.role === 'superadmin'
}
