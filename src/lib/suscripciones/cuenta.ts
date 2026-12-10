// Estado de la cuenta de una empresa cliente (¿puede usar el sistema?). Módulo liviano: lo usa verifyAuth en cada llamada con sesión,
// por eso no importa nada pesado. 321 y las instalaciones propias (cuenta «activa» sin vencimiento) nunca se bloquean.
import { getServiceClient } from '@/lib/supabase'
import { puedeEntrar, type EstadoCuenta } from './reglas'

const cache = new Map<string, { estado: EstadoCuenta; hasta: number }>()
export const olvidarCuenta = (empresaId: string) => cache.delete(empresaId)

/** Estado de la cuenta, con caché de 60 s. Sin la migración 120 (columna ausente) o con la base caída no se bloquea a nadie. */
export async function cuentaDe(empresaId: string | null | undefined): Promise<EstadoCuenta> {
  if (!empresaId) return 'activa'
  const g = cache.get(empresaId)
  if (g && g.hasta > Date.now()) return g.estado
  let estado: EstadoCuenta = 'activa'
  try {
    const { data, error } = await getServiceClient().from('empresas').select('estado_cuenta').eq('id', empresaId).maybeSingle()
    if (!error && data?.estado_cuenta) estado = data.estado_cuenta as EstadoCuenta
  } catch { /* sin respuesta: no se bloquea por una falla pasajera */ }
  cache.set(empresaId, { estado, hasta: Date.now() + 60_000 })
  return estado
}

/** Rutas que una cuenta suspendida o cancelada SÍ puede llamar: ver su estado, pagar, exportar sus datos. */
export const rutaSinCuenta = (pathname: string) => pathname === '/api/auth/me' || pathname === '/api/suscripcion' || pathname.startsWith('/api/suscripcion/')

/** ¿Hay que cortar esta llamada por falta de pago? */
export async function bloqueadaPorPago(empresaId: string | null | undefined, pathname: string): Promise<boolean> {
  if (!empresaId || rutaSinCuenta(pathname)) return false
  return !puedeEntrar(await cuentaDe(empresaId))
}
