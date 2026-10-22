import { getServiceClient } from '@/lib/supabase'

// ¿De qué empresa es esta llamada? Para webhooks y páginas públicas, que no traen sesión.
// Un solo mecanismo: la clave única de la empresa (empresas.clave_api), en la cabecera `x-empresa-clave` o en `?e=`.
// Sin clave, la llamada es de la empresa 321 (así nada cambia mientras haya una sola). Con una clave que no existe: se rechaza.

export const EMPRESA_321 = '00000000-0000-0000-0000-000000000321'

type Buscar = (clave: string) => Promise<string | null>

const VIGENCIA_MS = 5 * 60 * 1000
const cache = new Map<string, { id: string | null; hasta: number }>()

export function claveDe(request: Request): string | null {
  const c = request.headers.get('x-empresa-clave') || new URL(request.url).searchParams.get('e') || ''
  return /^[0-9a-f]{32,64}$/i.test(c) ? c.toLowerCase() : null
}

async function buscarEnBase(clave: string): Promise<string | null> {
  const { data } = await getServiceClient().from('empresas').select('id').eq('clave_api', clave).eq('activa', true).maybeSingle()
  return (data?.id as string | undefined) ?? null
}

/** id de la empresa de la llamada, o null si trae una clave que no existe (responder 401). */
export async function empresaDeSolicitud(request: Request, buscar: Buscar = buscarEnBase): Promise<string | null> {
  const clave = claveDe(request)
  if (!clave) return EMPRESA_321
  const guardado = cache.get(clave)
  if (guardado && guardado.hasta > Date.now()) return guardado.id
  const id = await buscar(clave).catch(() => null)
  cache.set(clave, { id, hasta: Date.now() + VIGENCIA_MS })
  return id
}
