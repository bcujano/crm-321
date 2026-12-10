// Soporte de plataforma: el superadmin de la plataforma (321) «entra como» una empresa cliente con la cabecera `x-empresa-activa`.
// Módulo liviano (lo usa verifyAuth en cada llamada). Solo vale para el superadmin de la plataforma: a cualquier otro se le ignora.
// Cada escritura estando dentro queda en `plataforma_auditoria`.
import { getServiceClient } from '@/lib/supabase'

export const EMPRESA_PLATAFORMA = '00000000-0000-0000-0000-000000000321'
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const cache = new Map<string, { existe: boolean; hasta: number }>()

/** ¿Es el superadmin de la plataforma (no de una empresa cliente)? */
export const esSuperadminDePlataforma = (a: { role?: string; empresa_id?: string | null }) => a.role === 'superadmin' && (!a.empresa_id || a.empresa_id === EMPRESA_PLATAFORMA)

async function existe(id: string) {
  const g = cache.get(id)
  if (g && g.hasta > Date.now()) return g.existe
  const { data } = await getServiceClient().from('empresas').select('id').eq('id', id).maybeSingle()
  cache.set(id, { existe: !!data, hasta: Date.now() + 60_000 })
  return !!data
}

export async function auditar(empresaId: string, agente: { id?: string; nombre?: string }, accion: string, detalle: Record<string, unknown> = {}) {
  await getServiceClient().from('plataforma_auditoria').insert({ empresa_id: empresaId, agente_id: agente.id || null, agente_nombre: agente.nombre || null, accion, detalle }).then(() => undefined, () => undefined)
}

/** Empresa en la que el superadmin pidió trabajar, o null. Nunca la propia ni una que no exista. */
export async function empresaActiva(request: Request, agente: { id?: string; nombre?: string; role?: string; empresa_id?: string | null }): Promise<string | null> {
  const pedida = request.headers.get('x-empresa-activa') || ''
  if (!UUID.test(pedida) || pedida === (agente.empresa_id || EMPRESA_PLATAFORMA) || !esSuperadminDePlataforma(agente)) return null
  if (!(await existe(pedida))) return null
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    const ruta = new URL(request.url).pathname
    await auditar(pedida, agente, 'cambio', { metodo: request.method, ruta })
  }
  return pedida
}
