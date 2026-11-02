// Unidades del simulador de ROI = productos del Catálogo 321 con metros (catálogo único de precios).
// Hasta el 2026-09-27 el simulador tenía su propia tabla (roi_unit_types) con precios que no coincidían
// con el catálogo ni con los anuncios. Ahora la API del simulador conserva su forma, pero lee y escribe
// aquí: un precio se cambia en un solo lugar.
import { getServiceClient } from './supabase'

export const TABLA = 'catalogo_321'
const CAMPOS = 'id,nombre,precio,precio_desde,metros_cuadrados,tarifa_noche_referencia,orden,activo,galeria,created_at,updated_at'

/** Forma que espera el simulador. */
export const aUnidad = (p: any) => p && ({
  id: p.id, nombre: p.nombre, precio: Number(p.precio ?? p.precio_desde) || 0, metros_cuadrados: Number(p.metros_cuadrados) || 0,
  tarifa_noche_sugerida: p.tarifa_noche_referencia ?? null, orden: p.orden ?? 0, activo: p.activo,
  imagenes: Array.isArray(p.galeria) ? p.galeria : [], created_at: p.created_at, updated_at: p.updated_at,
})

/** De la forma del simulador a columnas del catálogo. El precio NO se cambia desde el simulador: se edita solo en el
 *  Catálogo 321 (y la cargotectura, en su cálculo). Dos pantallas editando el mismo precio es lo que los desfasó. */
export function aProducto(b: Record<string, unknown>) {
  const out: Record<string, unknown> = {}
  if (b.nombre !== undefined) out.nombre = b.nombre
  if (b.metros_cuadrados !== undefined) out.metros_cuadrados = b.metros_cuadrados
  if (b.tarifa_noche_sugerida !== undefined) out.tarifa_noche_referencia = b.tarifa_noche_sugerida
  if (b.orden !== undefined) out.orden = b.orden
  if (b.activo !== undefined) out.activo = b.activo
  if (b.imagenes !== undefined) out.galeria = b.imagenes
  return out
}

export function consultaUnidades() {
  return getServiceClient().from(TABLA).select(CAMPOS).eq('categoria', 'cargotectura').not('metros_cuadrados', 'is', null)
}
export const camposUnidad = CAMPOS
