// Cuentas de precio de la página personal (sin IA). Los precios salen de catalogo_aiuda; aquí solo se aplican reglas de Byron (2026-10-26).
import type { Descuentos } from './tipos'

export type Contrato = 'mensual' | 'anual' | 'bienal' | 'trienal'

/** Descuento sobre la INSTALACIÓN (nunca sobre la mensualidad): por contrato + autoservicio, sumados y con tope. */
export function descuentoInstalacion(contrato: Contrato, autoservicio: boolean, d: Descuentos): number {
  const porContrato = contrato === 'anual' ? d.anual : contrato === 'bienal' ? d.bienal : contrato === 'trienal' ? d.trienal : 0
  return Math.min(d.tope, porContrato + (autoservicio ? d.autoservicio : 0))
}

export function instalacionConDescuento(precio: number, contrato: Contrato, autoservicio: boolean, d: Descuentos): number {
  return Math.round(precio * (1 - descuentoInstalacion(contrato, autoservicio, d) / 100) * 100) / 100
}

/** Lista de lotes: mínimo 50 lotes por el precio base; cada lote adicional a precio base / 50. */
export function precioLotes(cantidad: number, base = 25, minimo = 50): number {
  const n = Math.max(minimo, Math.ceil(Number(cantidad) || 0))
  return Math.round((base + (n - minimo) * (base / minimo)) * 100) / 100
}

export const formatoUSD = (n: number, idioma: 'es' | 'en' = 'es') =>
  new Intl.NumberFormat(idioma === 'es' ? 'es-EC' : 'en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: n % 1 ? 2 : 0 }).format(n)
