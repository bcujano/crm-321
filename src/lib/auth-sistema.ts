// Autorización de las rutas «de sistema»: tareas programadas (CRON_SECRET), n8n (x-webhook-secret) o el superadministrador de la
// plataforma. Estas rutas trabajan con todas las empresas a la vez (reordenar el pipeline, reactivar, noticias): por eso usan el
// cliente de servicio y no el de una empresa. Los leads de las empresas demo ya llegan marcados «de prueba» y «no contactar»
// (migración 095): quien recorra leads aquí debe saltarlos.
import { verifyAuth } from '@/lib/auth-helpers'

export async function autorizadoSistema(request: Request): Promise<boolean> {
  const bearer = request.headers.get('authorization')?.replace('Bearer ', '')
  const cabecera = request.headers.get('x-webhook-secret')
  if (bearer && bearer === process.env.CRON_SECRET) return true
  if (cabecera && [process.env.N8N_WEBHOOK_SECRET, process.env.N8N_WEBHOOK_SECRET_NUEVO].includes(cabecera)) return true
  const auth = await verifyAuth(request)
  return auth?.agent.role === 'superadmin'
}
