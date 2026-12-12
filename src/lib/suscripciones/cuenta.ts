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

const cacheModulos = new Map<string, { modulos: string[] | null; hasta: number }>()
/**
 * Módulos que incluye el plan de la empresa (caché de 60 s). null = sin límites: 321, instalaciones propias, o una base sin la migración 123.
 * Una empresa con suscripción vigente solo usa lo que su plan abre; si la lectura falla, NO se abre todo: se queda con Ventas.
 */
export async function modulosDe(empresaId: string | null | undefined): Promise<string[] | null> {
  if (!empresaId || empresaId === '00000000-0000-0000-0000-000000000321') return null
  const g = cacheModulos.get(empresaId)
  if (g && g.hasta > Date.now()) return g.modulos
  let modulos: string[] | null = null
  try {
    const db = getServiceClient()
    const { data: s, error } = await db.from('suscripciones').select('plan_id,estado').eq('empresa_id', empresaId).neq('estado', 'cancelada').limit(1)
    // Sin primer pago confirmado (pendiente) no se abre nada más que Ventas: un plan de pago se abre al pagar, no al elegirlo.
    if (!error && s?.[0] && s[0].estado === 'pendiente') modulos = ['ventas']
    else if (!error && s?.[0]) {
      const { data: p, error: e2 } = await db.from('planes_saas').select('modulos').eq('id', s[0].plan_id).maybeSingle()
      modulos = !e2 && p && Array.isArray(p.modulos) && p.modulos.length ? (p.modulos as string[]) : ['ventas']
    }
    // Herramientas sueltas que la empresa activó (y mantiene al día): cada una abre sus pantallas y APIs.
    if (modulos) {
      const db = getServiceClient()
      const { data: act } = await db.from('empresa_extras').select('extra_codigo').eq('empresa_id', empresaId).eq('estado', 'activo')
      const codigos = (act || []).map((x) => x.extra_codigo as string)
      if (codigos.length) {
        const { data: ex } = await db.from('extras_saas').select('rutas').in('codigo', codigos)
        for (const e of ex || []) for (const r of (e.rutas as string[]) || []) modulos.push('ruta:' + r)
      }
    }
  } catch { modulos = modulos || ['ventas'] }
  cacheModulos.set(empresaId, { modulos, hasta: Date.now() + 60_000 })
  return modulos
}
export const olvidarModulos = (empresaId: string) => cacheModulos.delete(empresaId)

/**
 * Gasta una consulta gratis del demo de una herramienta. Repetir la misma consulta en 10 minutos (recargar, volver a la pantalla) no gasta otra.
 * Si la función de la base no existe todavía (falta pegar la migración 126), NO se regala nada: devuelve false.
 */
export async function consumirDemo(empresaId: string | null | undefined, herramienta: string, clave: string, tope: number): Promise<boolean> {
  if (!empresaId) return false
  try {
    const { data, error } = await getServiceClient().rpc('demo_consumir', { p_empresa: empresaId, p_herramienta: herramienta, p_clave: clave.slice(0, 300), p_tope: tope })
    return !error && data === true
  } catch { return false }
}
