// Condición normal de cargotectura (fuera de una promoción no hay reserva; Byron, 2026-11-11). Se arma de UN solo lugar: la forma de
// pago de src/data/calculadora-proyecto.json → pago (la misma de la calculadora, la tarjeta de pago y el PDF; Byron: «50.30.10.10 es lo
// correcto»), más lo que solo está en el catálogo (validez de la cotización y si hay descuentos). Ningún número escrito aquí.

export type PagoCargotectura = { desembolsos: number[]; hitos: string[] }
export type CondicionesCatalogo = { validez_cotizacion_dias?: unknown; descuentos?: unknown } | null | undefined

const minuscula = (s: string) => s.charAt(0).toLowerCase() + s.slice(1)
const unir = (l: string[]) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} y ${l[l.length - 1]}` : l[0] || '')

/** Texto y datos de la condición normal. null si la forma de pago no suma 100 % o falta (regla C: mejor nada que algo a medias). */
export function condicionesNormales(pago: PagoCargotectura, cat: CondicionesCatalogo) {
  const pagos = pago.desembolsos.map((pct, i) => ({ pct: Number(pct), hito: String(pago.hitos[i] || '').trim() })).filter((x) => x.pct > 0 && x.hito)
  if (!pagos.length || Math.abs(pagos.reduce((s, x) => s + x.pct, 0) - 100) > 0.001) return null
  const [primero, ...resto] = pagos
  // Pagos seguidos con el mismo hito van juntos: «30 % y 10 % al avance de obra».
  const grupos: { pcts: number[]; hito: string }[] = []
  for (const x of resto) { const u = grupos[grupos.length - 1]; if (u && u.hito === x.hito) u.pcts.push(x.pct); else grupos.push({ pcts: [x.pct], hito: x.hito }) }
  const dias = Number(cat?.validez_cotizacion_dias)
  const descuentos = cat?.descuentos === true
  const texto = [
    `Arrancamos con el ${primero.pct} % ${minuscula(primero.hito)}${grupos.length ? ` y el resto por avance de obra: ${unir(grupos.map((g) => `${unir(g.pcts.map((p) => `${p} %`))} ${minuscula(g.hito)}`))}` : ''}.`,
    descuentos ? '' : 'Sin descuentos.',
    dias > 0 ? `Tu cotización vale ${dias} días.` : '',
  ].filter(Boolean).join(' ')
  return {
    texto,
    detalle: { anticipo_pct: primero.pct, resto: grupos.length ? 'por avance de obra' : null, pagos, descuentos, validez_cotizacion_dias: dias > 0 ? dias : null },
  }
}
