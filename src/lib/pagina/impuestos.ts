// Impuestos y recargos de lo que se publica «+ imp.» (Byron, 2026-12-30): 15 % de IVA y, con tarjeta (PayPhone o PayPal),
// 6 % de servicio; la transferencia paga solo IVA. Fuera de Ecuador (precio USA) no se suma nada.
// Los porcentajes salen de los ajustes de la página (Mi página → Ajustes); el 6 % es el de partida si allí está en 0.
export const SERVICIO_TARJETA_BASE = 6

/** Productos cuyo precio se publica sin impuestos («+ imp.»): los de reels. El resto se publica con todo incluido. */
export const masImpuestos = (codigo: string) => codigo === 'KIT_REELS_INMO' || codigo === 'PACK_REELS_5' || codigo.startsWith('REELS_')

export interface Cobro { base: number; servicio_pct: number; servicio: number; iva_pct: number; iva: number; total: number }

/** En centavos enteros para que el redondeo sea exacto. El IVA se calcula sobre el precio más el servicio. */
export function cobroDe(base: number, forma: string, ajustes: { iva_pct?: number; recargo_tarjeta_pct?: number } | null | undefined, usa = false): Cobro {
  const b = Math.round(base * 100)
  const servicio_pct = usa || forma === 'transferencia' ? 0 : Number(ajustes?.recargo_tarjeta_pct) || SERVICIO_TARJETA_BASE
  const iva_pct = usa ? 0 : Number(ajustes?.iva_pct) || 0
  const s = Math.round((b * servicio_pct) / 100)
  const i = Math.round(((b + s) * iva_pct) / 100)
  return { base: b / 100, servicio_pct, servicio: s / 100, iva_pct, iva: i / 100, total: (b + s + i) / 100 }
}

/** «precio $25.00 + servicio 6 % $1.50 + IVA 15 % $3.98», para las notas del lead. */
export function desglose(c: Cobro): string {
  return [`precio $${c.base.toFixed(2)}`, c.servicio ? `servicio ${c.servicio_pct} % $${c.servicio.toFixed(2)}` : '', c.iva ? `IVA ${c.iva_pct} % $${c.iva.toFixed(2)}` : ''].filter(Boolean).join(' + ')
}
