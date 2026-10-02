// Economía de un curso: cuánto cuesta dictarlo y cuánto deja. Todo es una cuenta sobre lo que el administrador
// cargó (aforo, lugar, speaker, otros costos, precios) y lo que ya se vendió; ningún modelo de lenguaje escribe un número (regla C).
// Se guarda en `academy_cursos.contenido.economia`. Es información de dirección: nunca sale a la landing ni al facilitador.

export interface CostoExtra { concepto: string; monto: number; tipo: 'fijo' | 'por_alumno' }

export interface Economia {
  costo_lugar?: number              // alquiler del lugar (fijo)
  speaker?: number                  // honorario del speaker (fijo)
  comision_pasarela_pct?: number    // lo que cobra el medio de pago sobre cada cobro
  costos?: CostoExtra[]             // refrigerio, material, publicidad, certificados…
  mezcla?: Record<string, number>   // alumnos esperados por etapa de precio (id de la etapa)
  notas?: string
}

export interface EtapaEco { id: string; nombre: string; precio: number; orden: number }

export interface Escenario {
  alumnos: number
  ingresos: number
  costos_fijos: number
  costos_variables: number
  comision: number
  costos: number
  utilidad: number
  margen_pct: number | null
  utilidad_por_alumno: number | null
}

const n = (v: unknown) => (Number.isFinite(Number(v)) ? Number(v) : 0)

export const costosFijos = (e: Economia) =>
  n(e.costo_lugar) + n(e.speaker) + (e.costos || []).filter((c) => c.tipo === 'fijo').reduce((t, c) => t + n(c.monto), 0)

export const costoPorAlumno = (e: Economia) =>
  (e.costos || []).filter((c) => c.tipo === 'por_alumno').reduce((t, c) => t + n(c.monto), 0)

/** Resultado de vender `porEtapa` alumnos en cada etapa de precio. */
export function escenario(e: Economia, etapas: EtapaEco[], porEtapa: Record<string, number>): Escenario {
  const alumnos = etapas.reduce((t, x) => t + Math.max(0, n(porEtapa[x.id])), 0)
  const ingresos = etapas.reduce((t, x) => t + Math.max(0, n(porEtapa[x.id])) * n(x.precio), 0)
  const fijos = costosFijos(e)
  const variables = costoPorAlumno(e) * alumnos
  const comision = ingresos * (n(e.comision_pasarela_pct) / 100)
  const costos = fijos + variables + comision
  const utilidad = ingresos - costos
  return {
    alumnos, ingresos, costos_fijos: fijos, costos_variables: variables, comision, costos, utilidad,
    margen_pct: ingresos > 0 ? (utilidad / ingresos) * 100 : null,
    utilidad_por_alumno: alumnos > 0 ? utilidad / alumnos : null,
  }
}

/** Alumnos que hay que vender, a un precio dado, para no perder. null si con ese precio nunca se cubre. */
export function puntoEquilibrio(e: Economia, precio: number): number | null {
  const neto = n(precio) * (1 - n(e.comision_pasarela_pct) / 100) - costoPorAlumno(e)
  if (neto <= 0) return null
  return Math.ceil(costosFijos(e) / neto)
}

/** Precio por persona que cubre todo llenando el cupo. null si no hay cupo. */
export function precioMinimoLleno(e: Economia, cupo: number): number | null {
  if (!cupo || cupo <= 0) return null
  const f = 1 - n(e.comision_pasarela_pct) / 100
  if (f <= 0) return null
  return (costosFijos(e) + costoPorAlumno(e) * cupo) / (cupo * f)
}

/** Reparte un total de alumnos entre las etapas, de la más barata a la más cara, respetando el tope de cada una (si lo hay). */
export function mezclaPorDefecto(etapas: EtapaEco[], cupo: number): Record<string, number> {
  // Sin datos de ventas esperadas se asume lo conservador: todo el cupo al precio de la etapa más cara (la normal).
  const orden = [...etapas].sort((a, b) => a.orden - b.orden)
  const ultima = orden[orden.length - 1]
  return ultima && cupo ? { [ultima.id]: cupo } : {}
}

export const hayEconomia = (e: Economia | undefined | null) =>
  !!e && (n(e.costo_lugar) > 0 || n(e.speaker) > 0 || (e.costos || []).some((c) => n(c.monto) > 0))
