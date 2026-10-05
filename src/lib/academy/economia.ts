import { totalTarjeta } from './precios'
// Economía de un curso: cuánto cuesta dictarlo y cuánto deja. Todo es una cuenta sobre lo que el administrador cargó
// (lugar, speaker, otros costos, comisión, recargo, precios) y lo que ya se vendió; ningún modelo de lenguaje escribe un número (regla C).
// Se guarda en `academy_cursos.contenido.economia`. Es información de dirección: nunca sale a la landing ni al facilitador.
//
// Cómo se cobra un costo (`tipo`):
//   fijo               → un monto, vengan los que vengan
//   por_alumno         → monto × alumnos
//   porcentaje_ventas  → % de las VENTAS (precio publicado × alumnos, sin recargo de tarjeta)
//   por_sesion         → monto × número de sesiones
//   por_hora           → monto × horas del curso
//   porcentaje_utilidad→ % de la utilidad antes de este costo (solo en «otros costos»; ej. regalías o reparto de socios)

export type BaseCosto = 'fijo' | 'por_alumno' | 'porcentaje_ventas' | 'por_sesion' | 'por_hora'
export type BaseExtra = BaseCosto | 'porcentaje_utilidad'

export interface Concepto { tipo: BaseCosto; valor: number }
export interface CostoExtra { concepto: string; tipo: BaseExtra; monto: number }

export interface Economia {
  lugar?: Concepto
  speaker?: Concepto | number          // número = formato antiguo (monto fijo)
  costo_lugar?: number                 // formato antiguo (monto fijo)
  comision_pasarela_pct?: number       // lo que cobra el medio de pago sobre lo que pasa por el link
  pago_link_pct?: number               // % de alumnos que pagan por el link (el resto: transferencia o efectivo). Por defecto 100
  costos?: CostoExtra[]
  mezcla?: Record<string, number>      // alumnos esperados por etapa de precio (id de la etapa)
  notas?: string
}

export interface Contexto { sesiones: number; horas: number; recargo_pct: number }
export interface EtapaEco { id: string; nombre: string; precio: number; orden: number }
export interface Linea { concepto: string; monto: number }

export interface Escenario {
  alumnos: number
  ventas: number                        // precio publicado × alumnos
  recargo: number                       // recargo de tarjeta cobrado al cliente
  ingresos: number                      // ventas + recargo
  comision: number
  lineas: Linea[]                       // cada costo con su monto (sin la comisión)
  costos_fijos: number
  costos_variables: number
  costos: number                        // todo, con comisión
  utilidad: number
  margen_pct: number | null
  utilidad_por_alumno: number | null
}

const n = (v: unknown) => (Number.isFinite(Number(v)) ? Number(v) : 0)
const pct = (v: unknown) => Math.min(100, Math.max(0, n(v)))

export const NOMBRE_BASE: Record<BaseExtra, string> = {
  fijo: 'Monto fijo', por_alumno: 'Por alumno', porcentaje_ventas: '% de las ventas', por_sesion: 'Por sesión', por_hora: 'Por hora', porcentaje_utilidad: '% de la utilidad',
}
export const UNIDAD_BASE: Record<BaseExtra, string> = {
  fijo: 'USD', por_alumno: 'USD / alumno', porcentaje_ventas: '% ventas', por_sesion: 'USD / sesión', por_hora: 'USD / hora', porcentaje_utilidad: '% utilidad',
}

/** Lleva el formato antiguo al nuevo (lugar y speaker como concepto con tipo). */
export function normalizar(e: Economia | null | undefined): Required<Pick<Economia, 'costos'>> & Economia & { lugar?: Concepto; speaker?: Concepto } {
  const x = e || {}
  const lugar = x.lugar ?? (n(x.costo_lugar) > 0 ? { tipo: 'fijo' as const, valor: n(x.costo_lugar) } : undefined)
  const speaker = typeof x.speaker === 'number' ? (x.speaker > 0 ? { tipo: 'fijo' as const, valor: x.speaker } : undefined) : x.speaker
  return { ...x, lugar, speaker, costos: x.costos || [] }
}

function montoConcepto(tipo: BaseExtra, valor: number, ctx: Contexto, alumnos: number, ventas: number): number {
  const v = n(valor)
  switch (tipo) {
    case 'fijo': return v
    case 'por_alumno': return v * alumnos
    case 'porcentaje_ventas': return (v / 100) * ventas
    case 'por_sesion': return v * Math.max(0, n(ctx.sesiones))
    case 'por_hora': return v * Math.max(0, n(ctx.horas))
    default: return 0
  }
}

/** Resultado de vender `porEtapa` alumnos en cada etapa de precio. */
export function escenario(eco: Economia | null | undefined, ctx: Contexto, etapas: EtapaEco[], porEtapa: Record<string, number>): Escenario {
  const e = normalizar(eco)
  const alumnos = etapas.reduce((t, x) => t + Math.max(0, n(porEtapa[x.id])), 0)
  const ventas = etapas.reduce((t, x) => t + Math.max(0, n(porEtapa[x.id])) * n(x.precio), 0)
  const compartePorLink = (e.pago_link_pct == null ? 100 : pct(e.pago_link_pct)) / 100
  // Un solo costo de cobro con tarjeta (comisión + extras): se traslada al precio publicado y lo descuenta la pasarela.
  const costoCobro = pct(ctx.recargo_pct) || pct(e.comision_pasarela_pct)
  let recargo = 0, porLink = 0
  for (const x of etapas) {
    const k = Math.max(0, n(porEtapa[x.id])) * compartePorLink
    const conTarjeta = ctx.recargo_pct > 0 ? totalTarjeta(n(x.precio), ctx.recargo_pct) : n(x.precio)
    recargo += k * (conTarjeta - n(x.precio)); porLink += k * conTarjeta
  }
  const ingresos = ventas + recargo
  const comision = porLink * (costoCobro / 100)

  const lineas: Linea[] = []
  let fijos = 0, variables = 0
  const agrega = (concepto: string, tipo: BaseExtra, valor: number) => {
    if (tipo === 'porcentaje_utilidad' || !n(valor)) return
    const m = montoConcepto(tipo, valor, ctx, alumnos, ventas)
    lineas.push({ concepto, monto: m })
    if (tipo === 'fijo' || tipo === 'por_sesion' || tipo === 'por_hora') fijos += m; else variables += m
  }
  if (e.lugar) agrega('Lugar', e.lugar.tipo, e.lugar.valor)
  if (e.speaker) agrega('Speaker', e.speaker.tipo, e.speaker.valor)
  for (const c of e.costos) agrega(c.concepto || 'Otro costo', c.tipo, c.monto)

  // Los costos sobre la utilidad se calculan al final, sobre lo que queda antes de ellos.
  let costos = fijos + variables + comision
  const antes = ingresos - costos
  for (const c of e.costos) {
    if (c.tipo === 'porcentaje_utilidad' && n(c.monto)) {
      const m = (pct(c.monto) / 100) * Math.max(0, antes)
      lineas.push({ concepto: c.concepto || 'Reparto de utilidad', monto: m })
      variables += m
    }
  }
  costos = fijos + variables + comision
  const utilidad = ingresos - costos
  return {
    alumnos, ventas, recargo, ingresos, comision, lineas, costos_fijos: fijos, costos_variables: variables, costos, utilidad,
    margen_pct: ingresos > 0 ? (utilidad / ingresos) * 100 : null,
    utilidad_por_alumno: alumnos > 0 ? utilidad / alumnos : null,
  }
}

/** Alumnos que hay que vender, a un precio dado, para no perder. null si nunca se cubre. */
export function puntoEquilibrio(eco: Economia | null | undefined, ctx: Contexto, precio: number, tope = 5000): number | null {
  const unica: EtapaEco[] = [{ id: 'x', nombre: 'x', precio: n(precio), orden: 0 }]
  for (let k = 1; k <= tope; k++) if (escenario(eco, ctx, unica, { x: k }).utilidad >= 0) return k
  return null
}

/** Precio por persona que cubre todo llenando el cupo (biseccionando). null si no hay cupo o no se logra. */
export function precioMinimoLleno(eco: Economia | null | undefined, ctx: Contexto, cupo: number): number | null {
  if (!cupo || cupo <= 0) return null
  const util = (p: number) => escenario(eco, ctx, [{ id: 'x', nombre: 'x', precio: p, orden: 0 }], { x: cupo }).utilidad
  let hi = 100000
  if (util(hi) < 0) return null
  let lo = 0
  for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (util(m) >= 0) hi = m; else lo = m }
  return hi
}

/** Sin datos de ventas esperadas se asume lo prudente: todo el cupo al precio de la última etapa (la normal). */
export function mezclaPorDefecto(etapas: EtapaEco[], cupo: number): Record<string, number> {
  const orden = [...etapas].sort((a, b) => a.orden - b.orden)
  const ultima = orden[orden.length - 1]
  return ultima && cupo ? { [ultima.id]: cupo } : {}
}

export const hayEconomia = (eco: Economia | null | undefined) => {
  const e = normalizar(eco)
  return n(e.lugar?.valor) > 0 || n(e.speaker?.valor) > 0 || e.costos.some((c) => n(c.monto) > 0)
}

/** Lo que se cobra por el link de pago: el precio más el recargo de tarjeta, a centavos. */
export const montoLink = (precio: number, costoPct: number) => totalTarjeta(precio, costoPct)

/**
 * Valor del OBJETIVO de negocio: lo que se espera ganar por lo que viene después del curso
 * (consultorías, aportes, ventas…): alumnos × conversión × valor promedio.
 */
export function valorObjetivo(alumnos: number, conversionPct: number, ticketUsd: number) {
  const unidades = Math.max(0, n(alumnos)) * (pct(conversionPct) / 100)
  return { unidades, valor: unidades * Math.max(0, n(ticketUsd)) }
}
