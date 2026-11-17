// Prueba con grupo de control del seguimiento con plantillas (Byron, 2026-11-16: «¿algún fundamento técnico o estás inventando?»).
// Desde INICIO, 1 de cada 5 leads nuevos de 321 (al azar, por su id) NO recibe plantillas de las secuencias: sí lo atienden el agente,
// el filtro de 24 h y las personas. Comparando los dos grupos se sabe cuánto aporta de verdad el seguimiento con plantillas.
// Nada de esto lo escribe un modelo: es una cuenta sobre datos del CRM (regla C).

export const INICIO_PRUEBA = '2026-11-17T05:00:00Z'
/** Por grupo, antes de concluir. Con ~40 leads nuevos al mes llega en meses: hasta entonces la pantalla dice que no alcanza. */
export const MINIMO_POR_GRUPO = 100
export const PORCENTAJE_CONTROL = 20

export type GrupoPrueba = 'control' | 'seguimiento'

/** Hash estable del id (FNV-1a), distinto del que rota plantillas, para que el grupo no se cruce con la variante. */
function hash(s: string) { let h = 0x811c9dc5; for (const c of `prueba:${s}`) { h ^= c.charCodeAt(0); h = Math.imul(h, 0x01000193) >>> 0 } return h }

/** Grupo de un lead en la prueba; `null` si entró antes de que empezara (sigue como siempre). */
export function grupoPrueba(leadId: string, creadoEn: string | null | undefined): GrupoPrueba | null {
  if (!creadoEn || creadoEn < INICIO_PRUEBA) return null
  return hash(leadId) % 100 < PORCENTAJE_CONTROL ? 'control' : 'seguimiento'
}

const AVANCE = new Set(['calificado', 'cotizado', 'videollamada', 'negociacion', 'cerrado_ganado'])
export const esAvance = (etapa: string | null | undefined) => !!etapa && AVANCE.has(etapa)

/** Etapa destino de una actividad «Cambió de X a Y». */
export const etapaDestino = (descripcion: string) => descripcion.match(/a ([a-z_]+)\s*$/)?.[1] ?? null
