import { getServiceClient } from '@/lib/supabase'
import type { AuthContext } from '@/lib/auth-helpers'
import { empresaDe } from '@/lib/empresa-sesion'
import { EMPRESA_DEMO_ID } from '@/lib/suscripciones/reglas'

// Cliente de base de datos que solo ve y escribe filas de la empresa de la sesión (multiempresa).
// Lee con .eq('empresa_id'), y en insert/upsert fija el empresa_id de la sesión (lo que mande el navegador se descarta).
// Solo aísla las tablas que ya tienen la columna (función tablas_con_empresa de la migración 061). Los .rpc() y los datos
// públicos/webhooks no se acotan aquí.
// Falla cerrado (traído de montestechec, 2026-11): si no puede acotar (la sesión no trae empresa o falta la función de la 061),
// lanza un error en vez de devolver el cliente sin filtro, que vería las filas de todas las empresas. Una instalación de UNA sola
// empresa puede conservar el comportamiento anterior declarándolo con EMPRESA_UNICA=1.

type Cliente = ReturnType<typeof getServiceClient>

const VIGENCIA_MS = 5 * 60 * 1000
let cache: { tablas: Set<string> | null; hasta: number } | null = null

async function tablasConEmpresa(db: Cliente): Promise<Set<string> | null> {
  if (cache && cache.hasta > Date.now()) return cache.tablas
  let tablas: Set<string> | null = null
  try {
    const { data, error } = await db.rpc('tablas_con_empresa')
    if (!error && Array.isArray(data)) tablas = new Set(data as string[])
    else console.warn('[multiempresa] falta la migración 061 (tablas_con_empresa)')
  } catch { /* sin función o la base no respondió */ }
  // Solo se guarda una respuesta buena: una falla pasajera no deja el aislamiento apagado 5 minutos.
  if (tablas) cache = { tablas, hasta: Date.now() + VIGENCIA_MS }
  return tablas
}

/** Pone el empresa_id de la sesión en cada fila a escribir. */
export function ponerEmpresa<T>(filas: T, empresaId: string): T {
  const poner = (f: unknown) => ({ ...(f as Record<string, unknown>), empresa_id: empresaId })
  return (Array.isArray(filas) ? filas.map(poner) : poner(filas)) as T
}

type Funcion = (...args: unknown[]) => unknown

/** Envuelve el cliente para que las tablas con empresa queden acotadas a `empresaId`. */
/** Datos de mercado de la plataforma (series, índice y noticias): en el demo se LEEN de la plataforma aunque el resto sea de la empresa de demostración. Solo lectura. */
export const COMPARTIDAS_EN_DEMO: Record<string, string> = { index_321: '00000000-0000-0000-0000-000000000321', index_series: '00000000-0000-0000-0000-000000000321', noticias: '00000000-0000-0000-0000-000000000321' }

export function acotar(db: Cliente, empresaId: string, tablas: Set<string>, compartidas?: Record<string, string>, opciones?: { sinGaleriaVisitante?: boolean }): Cliente {
  return new Proxy(db, {
    get(destino, prop) {
      const valor = Reflect.get(destino, prop, destino)
      if (prop !== 'from') return typeof valor === 'function' ? (valor as Funcion).bind(destino) : valor
      return (tabla: string) => {
        const q = (valor as Funcion).call(destino, tabla) as object
        if (!tablas.has(tabla)) return q
        return new Proxy(q, {
          get(qd, p) {
            const f = Reflect.get(qd, p, qd)
            if (typeof f !== 'function') return f
            const fn = f as Funcion
            if (p === 'select') return (...a: unknown[]) => {
              const q2 = (fn.apply(qd, a) as { eq: Funcion }).eq('empresa_id', compartidas?.[tabla] ?? empresaId) as { or: Funcion }
              // La galería de reels reales es solo del visitante del demo: quien se registró y explora un módulo cerrado no la ve.
              return opciones?.sinGaleriaVisitante && tabla === 'publicaciones_programadas' ? q2.or('parametros->>galeria.is.null,parametros->>galeria.neq.visitante') : q2
            }
            if (p === 'update' || p === 'delete') {
              return (...a: unknown[]) => (fn.apply(qd, a) as { eq: Funcion }).eq('empresa_id', empresaId)
            }
            if (p === 'insert' || p === 'upsert') return (filas: unknown, ...resto: unknown[]) => fn.call(qd, ponerEmpresa(filas, empresaId), ...resto)
            return fn.bind(qd)
          },
        })
      }
    },
  }) as Cliente
}

/** Con sesión del CRM: el cliente de su empresa. Sin ella (la pidió otro sistema ya autorizado por la ruta, p. ej. Academy de 321,
 *  n8n o una tarea programada): el cliente de servicio. Para rutas que sirven a los dos. */
export async function clienteDeOServicio(auth: AuthContext | null): Promise<Cliente> {
  return auth ? clienteDe(auth) : getServiceClient()
}

/** Instalación de una sola empresa declarada a propósito (EMPRESA_UNICA=1): ahí no acotar no expone datos de otra. */
export const esEmpresaUnica = () => (process.env.EMPRESA_UNICA || '').trim() === '1'

export class SinAislamientoError extends Error {
  constructor(motivo: string) {
    super(`No se pudo aislar los datos por empresa (${motivo}). Avisa a soporte.`)
    this.name = 'SinAislamientoError'
  }
}

/** Cliente de servicio acotado a la empresa de quien inició sesión. Falla cerrado si no puede acotar (salvo EMPRESA_UNICA=1). */
export async function clienteDe(auth: AuthContext): Promise<Cliente> {
  const empresaId = empresaDe(auth)
  if (!empresaId) {
    if (esEmpresaUnica()) return getServiceClient()
    throw new SinAislamientoError('la sesión no trae empresa')
  }
  const registradoExplorando = !!auth.agent.demo && auth.agent.empresa_propia_id !== EMPRESA_DEMO_ID
  return clienteDeEmpresa(empresaId, auth.agent.demo ? COMPARTIDAS_EN_DEMO : undefined, registradoExplorando ? { sinGaleriaVisitante: true } : undefined)
}

/** Cliente de servicio acotado a una empresa dada (crons que recorren todas las empresas sin sesión). Falla cerrado igual. */
export async function clienteDeEmpresa(empresaId: string, compartidas?: Record<string, string>, opciones?: { sinGaleriaVisitante?: boolean }): Promise<Cliente> {
  const db = getServiceClient()
  const tablas = await tablasConEmpresa(db)
  if (tablas) return acotar(db, empresaId, tablas, compartidas, opciones)
  if (esEmpresaUnica()) return db
  throw new SinAislamientoError('falta la función tablas_con_empresa de la migración 061')
}
