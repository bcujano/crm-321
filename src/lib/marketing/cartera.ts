// Cartera de contenido por cuenta (dirección general 2026-11-22, «dale» de Byron: «meter todos los huevos en una sola canasta me parece de
// novato»). De cada 10 turnos de una cuenta: 7 van a lo que ya rinde, 2 a variaciones de reels ganadores y 1 a una apuesta nueva (estilo en
// prueba, formato o tema sin probar). Ninguna oferta (palabra clave) ni estilo pasa del 40 % de las piezas del día.
// Cuentas puras: las usa la producción continua (lib/marketing/produccion-continua.ts). Los números salen de la ficha de la marca si los tiene.

export type Ranura = 'rinde' | 'variacion' | 'apuesta'
export interface CarteraMarca { rinde: number; variacion: number; apuesta: number }   // de cada 10 turnos
export const CARTERA_DEFECTO: CarteraMarca = { rinde: 7, variacion: 2, apuesta: 1 }
export const TOPE_DIA = 0.4   // ninguna oferta ni estilo pasa del 40 % de las piezas del día de la cuenta

/** La ranura de la cartera que le toca al turno número `k` de la cuenta (contador continuo: día × turnos + turno). Las apuestas y las
 *  variaciones se reparten a lo largo de las 10, no juntas al final. */
export function ranuraCartera(k: number, c: Partial<CarteraMarca> = CARTERA_DEFECTO): Ranura {
  const v = Math.max(0, Math.round(c.variacion ?? CARTERA_DEFECTO.variacion)), a = Math.max(0, Math.round(c.apuesta ?? CARTERA_DEFECTO.apuesta))
  const i = ((k % 10) + 10) % 10
  // Posiciones fijas dentro de cada bloque de 10: apuesta en la 4 (y la 9 si hay 2); variaciones en la 2 y la 7 (y la 5 si hay 3)
  const apuestas = [4, 9, 6].slice(0, Math.min(3, a)), variaciones = [2, 7, 5, 0].filter((x) => !apuestas.includes(x)).slice(0, Math.min(4, v))
  return apuestas.includes(i) ? 'apuesta' : variaciones.includes(i) ? 'variacion' : 'rinde'
}

/** Cuántas piezas del día puede tener una misma oferta o un mismo estilo (al menos 1). */
export const topeDelDia = (piezasDelDia: number) => Math.max(1, Math.floor(piezasDelDia * TOPE_DIA))

/** La palabra clave (oferta) para una pieza «captar» nueva: la menos usada ese día que todavía no llegó al tope. null = todas en el tope
 *  (la pieza cambia a una intención sin palabra). `usadas`: palabra → piezas del día que ya la piden. */
export function palabraConTope(palabras: string[], usadas: Record<string, number>, piezasDelDia: number, giro = 0): string | null {
  const tope = topeDelDia(piezasDelDia)
  const lista = palabras.map((p) => p.toUpperCase())
  const libres = lista.map((p, i) => ({ p, n: usadas[p] || 0, orden: (i - giro % Math.max(1, lista.length) + lista.length) % Math.max(1, lista.length) }))
    .filter((x) => x.n < tope).sort((a, b) => a.n - b.n || a.orden - b.orden)
  return libres[0]?.p ?? null
}

/** Las intenciones sin palabra que toman las piezas que no caben en el tope de ofertas, en rotación (guardar y compartir traen alcance y
 *  referencia; conversar, comentarios). */
export const INTENCIONES_SIN_OFERTA = ['compartir', 'guardar', 'conversar'] as const
