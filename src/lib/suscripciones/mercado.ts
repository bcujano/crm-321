// Precio de la suscripción según desde dónde entra la persona (Byron, 2026-12-30). El país lo pone Vercel (ver lib/pagina/precio-pais.ts):
// Estados Unidos y Canadá usan las columnas `_usa` (migración 142); el resto, las de siempre. Si la columna no está, vale el precio de siempre.
import { esMercadoUsa } from '@/lib/pagina/precio-pais'

export type Mercado = 'local' | 'usa'
export const mercadoDe = (h: Headers): Mercado => (esMercadoUsa(h) ? 'usa' : 'local')

/** Lo que solo sirve en Ecuador (datos del Municipio de Quito y registros ecuatorianos): no se anuncia en EE. UU. ni Canadá. */
export const esSoloEcuador = (texto: string) => /predio|lotes|valor del suelo|factibilidad|registro de la propiedad|quito/i.test(texto)

interface PlanConUsa { precio_mensual: number; precio_anual: number | null; cuota_inicial: number; caracteristicas: string[]; precio_usa_mensual?: unknown; precio_usa_anual?: unknown; cuota_usa?: unknown }
const n = (v: unknown) => (v == null || v === '' ? null : Number(v))

export function planEnMercado<T extends PlanConUsa>(p: T, m: Mercado): T {
  if (m !== 'usa') return p
  const mensual = n(p.precio_usa_mensual)
  const cuota = n(p.cuota_usa)
  return {
    ...p,
    ...(mensual != null ? { precio_mensual: mensual, precio_anual: n(p.precio_usa_anual) } : {}),
    ...(cuota != null ? { cuota_inicial: cuota } : {}),
    caracteristicas: p.caracteristicas.filter((c) => !esSoloEcuador(c) || /desde \$/i.test(c))
      .map((c) => (mensual != null && /desde \$/i.test(c) && cuota != null ? c.replace(/desde \$[\d.,]+ de instalación/i, `desde $${cuota.toLocaleString('es-EC')} de instalación`).replace(/desde \$[\d.,]+ al mes/i, `desde $${mensual} al mes`) : c)),
  }
}

/** Precio de una herramienta suelta en el mercado, o null si ahí no se ofrece. */
export function precioDeExtra(e: { precio_mensual: unknown; precio_usa?: unknown }, m: Mercado): number | null {
  if (m !== 'usa' || e.precio_usa === undefined) return Number(e.precio_mensual)
  return n(e.precio_usa)
}

/** PayPhone y transferencia son de Ecuador: fuera solo PayPal. */
export const formasEnMercado = <F extends string>(formas: F[], m: Mercado) => (m === 'usa' ? formas.filter((f) => f === 'paypal' || f === 'gratis') : formas)
