// Diagnóstico gratis con IA (doc 35 §21). Byron, 2026-10-28: «el diagnóstico es gratis y debería ser automático en línea usando
// creator; se entrega todo lo que entrega creator. Ahí paga lo que lanza el creator o agenda una cita conmigo para conversar al
// respecto, pero le cuesta. Depende del perfil, desde 60 hasta 450».
// La persona llena el formulario de CREATOR, el análisis corre solo y la propuesta le llega; el siguiente paso se paga aquí:
// la sesión 1 a 1 para revisarlo (precio según su perfil) o el anticipo del paquete que eligió (lo calculó CREATOR).

export const DIAGNOSTICO_IA = 'DIAGNOSTICO_ONLINE'
export const REVISION = 'REVISION_DIAGNOSTICO'
export const PAQUETE = 'PAQUETE_AIUDA'

/** Las opciones del formulario de CREATOR, en el orden en que aparecen (español e inglés: se guarda la que vio la persona). */
export const EQUIPO = [['Solo yo', 'Just me'], ['2 a 5', '2 to 5'], ['6 a 15', '6 to 15'], ['16 a 50', '16 to 50'], ['Más de 50', 'More than 50']]
export const INVERSION = [['Menos de $3.000', 'Under $3,000'], ['$3.000 a $6.000', '$3,000 to $6,000'], ['$6.000 a $12.000', '$6,000 to $12,000'], ['Más de $12.000', 'Over $12,000']]

export interface AjustesDiagnostico {
  /** Dónde vive CREATOR (el formulario y la propuesta). */
  creator_url: string
  /** Precio de la sesión para revisar el diagnóstico según cuántas personas trabajan en el negocio (uno por opción de EQUIPO). */
  precio_equipo: number[]
  /** …y según cuánto piensa invertir (uno por opción de INVERSION). Se cobra el mayor de los dos. */
  precio_inversion: number[]
}
export const DIAGNOSTICO_BASE: AjustesDiagnostico = {
  creator_url: 'https://creator.emprendimientum.com',
  precio_equipo: [60, 120, 200, 300, 450],
  precio_inversion: [60, 120, 200, 300],
}

export function diagnosticoDe(v: unknown): AjustesDiagnostico {
  const x = (v && typeof v === 'object' ? v : {}) as Partial<AjustesDiagnostico>
  const lista = (l: unknown, base: number[]) => base.map((b, i) => {
    const n = Array.isArray(l) ? Number(l[i]) : NaN
    return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : b
  })
  const url = typeof x.creator_url === 'string' && /^https:\/\/[\w.-]+(:\d+)?$/.test(x.creator_url.trim().replace(/\/$/, '')) ? x.creator_url.trim().replace(/\/$/, '') : DIAGNOSTICO_BASE.creator_url
  return { creator_url: url, precio_equipo: lista(x.precio_equipo, DIAGNOSTICO_BASE.precio_equipo), precio_inversion: lista(x.precio_inversion, DIAGNOSTICO_BASE.precio_inversion) }
}

export interface Perfil { equipo: string; inversion: string }
const posicion = (opciones: string[][], valor: string) => opciones.findIndex((o) => o.some((x) => x.toLowerCase() === valor.trim().toLowerCase()))

/**
 * Precio de la sesión 1 a 1 para revisar el diagnóstico: el mayor entre el que toca por el tamaño del equipo y el que toca por lo
 * que piensa invertir. Si no respondió ninguna de las dos, el menor de la tabla. Devuelve también de dónde salió (regla C).
 */
export function precioRevision(perfil: Perfil | null | undefined, a: AjustesDiagnostico): { precio: number; por: string } {
  const e = perfil ? posicion(EQUIPO, perfil.equipo) : -1
  const i = perfil ? posicion(INVERSION, perfil.inversion) : -1
  const pe = e >= 0 ? a.precio_equipo[e] : null
  const pi = i >= 0 ? a.precio_inversion[i] : null
  if (pe == null && pi == null) return { precio: Math.min(...a.precio_equipo), por: 'sin datos de tamaño ni de inversión' }
  if (pi == null || (pe != null && pe >= pi)) return { precio: pe as number, por: `equipo: ${EQUIPO[e][0]}` }
  return { precio: pi, por: `inversión: ${INVERSION[i][0]}` }
}

export interface PaqueteDiagnostico { nivel: string; nombre: string; setup_total: number; mensual_total: number; semanas: number }
/** Anticipo del paquete: el porcentaje de CREATOR sobre la implementación con IVA, al centavo. */
export const anticipo = (p: PaqueteDiagnostico, pct: number) => Math.round(p.setup_total * pct) / 100
