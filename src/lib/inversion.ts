// D2 · SIMULADOR DE INVERSIÓN: «tengo este monto, ¿dónde lo pongo a rentar?».
//
// Distinto del simulador de contenedores (/mercado/simulador, solo cargotectura) y de Factibilidad (un
// proyecto sobre un lote). Aquí entra un monto y sale, zona por zona del Index 321, cuántos m² compra,
// cuánto arriendo daría, la rentabilidad bruta y en cuántos años se repaga.
//
// Todo es una cuenta sobre los precios del Index (venta y arriendo por m², cada uno con su fuente).
// Ningún número lo escribe una IA. Es rentabilidad BRUTA: no descuenta vacancia, alícuota, predial,
// mantenimiento ni gastos de compra, y la pantalla lo dice.
import { MUESTRAS_MINIMAS } from './cruces'
import { urlDe } from './fuente-dato'
import type { PrecioSector } from './index-lectura'

export type FilaZona = PrecioSector & { fuente?: string | null }

export type OpcionInversion = {
  zona: string
  venta_m2: number
  arriendo_m2: number
  m2: number
  renta_mensual: number
  bruta_pct: number
  anios_repago: number
  muestras_venta: number
  muestras_arriendo: number
  /** true si venta Y arriendo tienen el mínimo de anuncios y enlace a su fuente: solo esas se usan para concluir. */
  medida: boolean
  fuente_venta: string | null
  fuente_arriendo: string | null
}

export function opcionesInversion(monto: number, filas: FilaZona[]): OpcionInversion[] {
  if (!(monto > 0)) return []
  const venta = new Map(filas.filter((f) => f.tipo === 'venta' && f.precio_m2 > 0).map((f) => [f.sector, f]))
  return filas
    .filter((a) => a.tipo === 'arriendo' && a.precio_m2 > 0 && venta.has(a.sector))
    .map((a) => {
      const v = venta.get(a.sector)!
      const m2 = monto / v.precio_m2
      const renta = m2 * a.precio_m2
      const bruta = (renta * 12) / monto * 100
      return {
        zona: a.sector, venta_m2: v.precio_m2, arriendo_m2: a.precio_m2,
        m2: Math.round(m2 * 10) / 10, renta_mensual: Math.round(renta), bruta_pct: Math.round(bruta * 100) / 100,
        anios_repago: Math.round((100 / bruta) * 10) / 10,
        muestras_venta: v.muestras || 0, muestras_arriendo: a.muestras || 0,
        // Sin enlace no hay fuente verificable (regla F), aunque traiga un número de anuncios.
        medida: (v.muestras || 0) >= MUESTRAS_MINIMAS && (a.muestras || 0) >= MUESTRAS_MINIMAS && !!urlDe(v.fuente) && !!urlDe(a.fuente),
        fuente_venta: v.fuente || null, fuente_arriendo: a.fuente || null,
      }
    })
    .sort((x, y) => Number(y.medida) - Number(x.medida) || y.bruta_pct - x.bruta_pct)
}
