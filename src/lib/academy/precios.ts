// Etapas de precio de un curso (preventa, lanzamiento, normal…). El precio vigente se decide solo por
// la fecha de hoy, el cupo de la etapa y su orden: nadie tiene que cambiar el botón a mano.
import type { Precio } from './tipos'

export interface EtapaVigente {
  vigente: Precio | null
  siguiente: Precio | null
  /** Segundos que le quedan a la etapa vigente (null = sin fecha límite). */
  restante_s: number | null
  /** Precio normal contra el que se compara (la etapa más cara o la lista). */
  precio_lista: number | null
}

export function resolverEtapa(precios: Precio[], vendidosPorEtapa: Record<string, number> = {}, ahora = new Date()): EtapaVigente {
  const activos = precios.filter((p) => p.activo).sort((a, b) => a.orden - b.orden)
  // Una etapa se agota por fecha o por cupo. Si se agota por cupo, la siguiente entra de inmediato aunque
  // su fecha de inicio no haya llegado: «lanzamiento: los primeros 20» deja pasar a «normal» al vender el 20.
  let vigente: Precio | null = null
  let anteriorAgotada = false
  for (const p of activos) {
    const agotada = p.cupo_etapa != null && (vendidosPorEtapa[p.id] || 0) >= p.cupo_etapa
    const vencida = !!p.hasta && new Date(p.hasta) <= ahora
    const empezada = !p.desde || new Date(p.desde) <= ahora || anteriorAgotada
    if (!vigente && empezada && !vencida && !agotada) vigente = p
    anteriorAgotada = agotada
  }
  const siguiente = activos.find((p) => p !== vigente && p.desde && new Date(p.desde) > ahora && (!vigente || p.orden > vigente.orden)) || null
  const restante_s = vigente?.hasta ? Math.max(0, Math.floor((new Date(vigente.hasta).getTime() - ahora.getTime()) / 1000)) : null
  const lista = vigente?.precio_lista ?? (activos.length ? Math.max(...activos.map((p) => p.precio_lista ?? p.precio)) : null)
  return { vigente, siguiente, restante_s, precio_lista: lista }
}

/** Desglose para PayPhone, en centavos enteros. El precio publicado es el que paga la persona. */
export function desglosePayphone(precio: number, ivaPct: number) {
  const total = Math.round(precio * 100)
  if (!ivaPct) return { amount: total, amountWithoutTax: total, amountWithTax: 0, tax: 0 }
  const base = Math.round(total / (1 + ivaPct / 100))
  return { amount: total, amountWithoutTax: 0, amountWithTax: base, tax: total - base }
}

/** Un curso es gratuito cuando su etapa de precio vigente vale $0: no hay link de pago, la inscripción se confirma al pasar el diagnóstico y escribir por WhatsApp. */
export const esGratis = (precio: number | string | null | undefined) => precio != null && Number(precio) === 0

export const dinero = (n: number | null | undefined) =>
  n == null ? '—' : (n < 0 ? '−' : '') + new Intl.NumberFormat('es-EC', { style: 'currency', currency: 'USD', minimumFractionDigits: Number.isInteger(n) ? 0 : 2 }).format(Math.abs(n))

/** Precio publicado con tarjeta (UNA sola función: landing, agente, economía, pago y anuncios). Decisión de Byron del 2026-10-05:
 *  entrada × (1 + costo %), con centavos. Ej.: entrada $65 y costo 6 % → $68,90; $75 → $79,50; $120 → $127,20.
 *  El efectivo o la transferencia paga la entrada y se presenta como descuento. Lo que se publica es exactamente lo que cobra PayPhone. */
export const totalTarjeta = (precio: number, costoPct: number) => {
  const f = Math.min(50, Math.max(0, Number(costoPct) || 0))
  return f > 0 ? Math.round(Number(precio) * (1 + f / 100) * 100) / 100 : Number(precio)
}
