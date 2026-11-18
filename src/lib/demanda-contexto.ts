// Contexto de demanda: lo que `perfilDemanda` necesita saber del resto del sistema. Solo servidor.
//
// Un solo lugar junta los precios publicados (para descartar los presupuestos que los repiten) y el dato
// de mercado que cubre el hueco de vivienda. Todas las rutas lo piden aquí; ninguna arma su propia lista.
import { getServiceClient } from './supabase'
import { urlDe } from './fuente-dato'
import type { MercadoVivienda } from './demanda'

/** Columnas de un lead que necesitan la clasificación y la demanda. */
export const COLUMNAS_DEMANDA =
  'nombre,stage,source,service_type,servicio_detalle,tipo_proyecto,notas,tags,presupuesto_estimado,cotizacion_monto,monto_cerrado,created_at,ubicacion_proyecto,temperature,presupuesto_origen,es_prueba,familia,clasificacion'

export async function contextoDemanda(): Promise<{ publicados: number[]; mercado: MercadoVivienda }> {
  const s = getServiceClient()
  // A propósito incluye precios viejos (fichas apagadas, simulador, anuncios de 2024): sirven para reconocer el presupuesto de un
  // lead que solo repite un precio que vio publicado. Los precios VIGENTES están en lib/precios (Lista de precios).
  const [{ data: catalogo }, { data: roi }, anuncios, { data: series }] = await Promise.all([
    s.from('catalogo_321').select('precio,precio_desde,precio_hasta'),
    s.from('roi_unit_types').select('precio'),
    // La tabla de anuncios nace con la migración 040; antes de aplicarla, simplemente no hay precios de anuncio.
    Promise.resolve(s.from('anuncios').select('precio_anuncio')).then((r) => r.data || []).catch(() => []),
    s.from('index_series').select('clave,valor,periodo,fuente')
      .in('clave', ['ingreso_hogar_quito', 'ingreso_hogar_urbano', 'tasa_hipotecaria_banca'])
      .order('periodo', { ascending: false }),
  ])

  const publicados = [
    ...(catalogo || []).flatMap((c) => [c.precio, c.precio_desde, c.precio_hasta]),
    ...(roi || []).map((r) => r.precio),
    ...(anuncios as { precio_anuncio: number | null }[]).map((a) => a.precio_anuncio),
  ].map(Number).filter((v) => v > 0)

  // El último valor de cada serie que tenga enlace: sin enlace no es una fuente, es un rumor.
  const ultimo = (clave: string) => {
    const f = (series || []).find((x) => x.clave === clave && urlDe(x.fuente))
    return f ? { valor: Number(f.valor), fuente: String(f.fuente) } : null
  }
  return {
    publicados: [...new Set(publicados)],
    mercado: { ingreso_hogar: ultimo('ingreso_hogar_quito') || ultimo('ingreso_hogar_urbano'), tasa: ultimo('tasa_hipotecaria_banca') },
  }
}
