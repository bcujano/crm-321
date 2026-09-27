// FUENTE DEL DATO · la regla que decide de dónde sale cada número del CRM.
//
// Byron, 2026-09-27: «toda la data del sistema debe estar acorde al mercado… si la data 321 aún no es
// suficiente para entregar valor, consistencia o conclusiones, debemos cubrir esos huecos con data real
// pública, y en cuanto 321 tenga data suficiente automáticamente entregue data real».
//
// Tres niveles, siempre en este orden:
//   1. «Dato 321»: lo propio, si pasa el mínimo de su tipo (MINIMOS).
//   2. «Dato de mercado»: fuente pública con enlace, si lo propio no alcanza.
//   3. «Sin dato»: si no hay ninguno de los dos. Nunca se estima ni se rellena.
// El cambio de 2 a 1 es automático: el día que 321 pasa el mínimo, el número pasa a ser suyo.
// Cada número se muestra con su etiqueta (`components/FuenteDato.tsx`).

export type TipoFuente = '321' | 'mercado' | 'sin_dato'

export type Fuente = {
  tipo: TipoFuente
  /** Lo que se lee en la etiqueta: «Dato 321 · 12 cotizaciones», «INEC · 2026». */
  etiqueta: string
  /** Una frase para el usuario: de dónde sale y qué tan firme es. */
  detalle: string
  url?: string
  n?: number
}

export type Dato<T = number> = { valor: T | null; fuente: Fuente }

/** Cuántos datos propios hacen falta para que un número sea de 321 y no un accidente. */
export const MINIMOS = {
  /** Presupuesto de una familia de producto: cotizaciones emitidas (el dato más firme). */
  cotizaciones: 3,
  /** Presupuestos confirmados, sin ecos de precios publicados. */
  presupuestos: 15,
  /** Anuncios detrás de un precio de zona. */
  anuncios_zona: 30,
  /** Noches reales (con monto) para medir ocupación propia. */
  noches_ocupacion: 90,
  /** Ventas cerradas para medir conversión por canal. */
  ventas_canal: 5,
} as const

export const sinDato = (detalle: string): Fuente => ({ tipo: 'sin_dato', etiqueta: 'Sin dato suficiente', detalle })

/** Extrae el enlace de un campo `fuente` guardado como «Organismo · fecha · https://…». */
export const urlDe = (fuente?: string | null) => String(fuente || '').match(/https?:\/\/\S+/)?.[0]

/**
 * Elige entre lo propio y lo público. `propio.n` es cuántos datos hay detrás; si no llega a `minimo`,
 * manda el dato público —solo si trae enlace—. Si ninguno sirve, devuelve «sin dato» con el motivo.
 */
export function elegirFuente<T>(
  propio: { valor: T | null; n: number; minimo: number; que: string },
  publico?: { valor: T | null; etiqueta: string; detalle: string; url?: string } | null,
): Dato<T> {
  if (propio.valor !== null && propio.n >= propio.minimo) {
    return { valor: propio.valor, fuente: { tipo: '321', etiqueta: `Dato 321 · ${propio.n} ${propio.que}`, detalle: `Sale de ${propio.n} ${propio.que} propios de 321.`, n: propio.n } }
  }
  if (publico && publico.valor !== null && publico.url) {
    return {
      valor: publico.valor,
      fuente: {
        tipo: 'mercado', etiqueta: publico.etiqueta, url: publico.url,
        detalle: `${publico.detalle} Se usa porque 321 tiene ${propio.n} ${propio.que} y hacen falta ${propio.minimo}; cambia sola a dato propio cuando llegue a ese mínimo.`,
      },
    }
  }
  return { valor: null, fuente: sinDato(`321 tiene ${propio.n} ${propio.que} (hacen falta ${propio.minimo}) y no hay dato público con enlace para cubrirlo.`) }
}
