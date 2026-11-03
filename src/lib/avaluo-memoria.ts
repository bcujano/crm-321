// Memoria técnica del informe: la redacta un modelo de lenguaje, pero NINGUNA cifra es suya (regla C del proyecto). Este módulo arma lo que se le entrega,
// comprueba que la memoria salió completa y detecta cualquier cifra que no salga del cálculo.

/** Secciones que la memoria debe traer siempre (las demás dependen de qué métodos se aplicaron). La 3 la arma el sistema. */
export const SECCIONES_OBLIGATORIAS = [1, 2, 4, 9, 10, 11]

export function seccionesFaltantes(memoria: string, obligatorias = SECCIONES_OBLIGATORIAS): number[] {
  return obligatorias.filter((n) => !new RegExp(`^## *${n}\\.`, 'm').test(memoria))
}

/**
 * Arma el JSON que recibe el modelo sin cortarlo a la mitad. Lo esencial siempre entra; lo opcional entra por orden de importancia mientras quepa.
 * Antes se hacía `JSON.stringify(...).slice(0, 28000)`: un corte arbitrario dejaba sin normativa ni fecha un JSON roto. Lo que no cabe se declara en `omitido`.
 */
export function armarPayloadMemoria(esencial: Record<string, unknown>, opcionales: [string, unknown][], limite = 28000) {
  const incluido: Record<string, unknown> = { ...esencial }
  const omitidos: string[] = []
  for (const [clave, valor] of opcionales) {
    if (valor === undefined || valor === null) continue
    const prueba = JSON.stringify({ ...incluido, [clave]: valor, omitido: omitidos })
    if (prueba.length <= limite) incluido[clave] = valor
    else omitidos.push(clave)
  }
  const json = JSON.stringify({ ...incluido, ...(omitidos.length ? { omitido_por_tamano: omitidos } : {}) })
  return { json, omitidos, payload: incluido }
}

/** Interpreta una cifra escrita en español de Ecuador: «150.000», «150.000,50», «1500,5», «$ 2.345». Devuelve null si no es una cantidad. */
export function aNumeroEs(token: string): number | null {
  const t = token.replace(/[$\s]/g, '')
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(t)) return Number(t.replace(/\./g, '').replace(',', '.'))
  if (/^\d+(,\d+)?$/.test(t)) return Number(t.replace(',', '.'))
  if (/^\d+(\.\d+)?$/.test(t)) return Number(t)
  return null
}

/** Cantidades de 1.000 o más que aparecen en un texto (sin contar años). */
export function cifrasEnTexto(texto: string): number[] {
  const out: number[] = []
  for (const m of texto.matchAll(/\d[\d.,]*\d|\d/g)) {
    const t = m[0]
    const n = aNumeroEs(t)
    if (n === null || n < 1000) continue
    if (/^(19|20)\d{2}$/.test(t)) continue            // un año
    out.push(n)
  }
  return out
}

function numerosDe(v: unknown, acc: Set<number>) {
  if (typeof v === 'number' && Number.isFinite(v)) { acc.add(v); acc.add(Math.round(v)) }
  else if (typeof v === 'string') cifrasEnTexto(v).forEach((n) => acc.add(n))
  else if (Array.isArray(v)) v.forEach((x) => numerosDe(x, acc))
  else if (v && typeof v === 'object') Object.values(v).forEach((x) => numerosDe(x, acc))
}

/** Cifras de la memoria que NO están en lo que se le entregó al modelo (tolerancia de redondeo: 1 USD o 0,5 %). */
export function cifrasNoRespaldadas(memoria: string, entregado: unknown): number[] {
  const permitidas = new Set<number>()
  numerosDe(entregado, permitidas)
  const lista = [...permitidas]
  return [...new Set(cifrasEnTexto(memoria))].filter((n) => !lista.some((p) => Math.abs(p - n) <= Math.max(1, Math.abs(p) * 0.005)))
}
