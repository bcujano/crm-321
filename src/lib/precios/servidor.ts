// Lectura de la lista única de precios desde la base (las tres fuentes). Formato y orden: ./lista.ts.
// Caché con la etiqueta «precios»: guardar en el Catálogo 321, en el de AiUDA o publicar la cargotectura la invalida
// (refrescarPrecios), así que un cambio se ve en todos lados sin desplegar. Por si nadie la invalida, dura 5 minutos.
import { revalidateTag, unstable_cache } from 'next/cache'
import { getServiceClient } from '@/lib/supabase'
import { EMPRESA_321 } from '@/lib/empresa-solicitud'
import { desde321, desdeAiuda, desdeCurso, ordenar, type FilaPrecio, type Fila321, type FilaAiuda, type Zona } from './lista'

// Si cambia la forma de FilaPrecio, subir la versión de la clave: la caché de Vercel sobrevive a los despliegues.
export const ETIQUETA_PRECIOS = 'precios'
const COLS_321 = 'id,nombre,categoria,subcategoria,precio,precio_desde,precio_hasta,metros_cuadrados,especificaciones,precio_fuente,precio_actualizado_at,updated_at,activo,roi_unit_id'

async function leer(empresaId: string): Promise<FilaPrecio[]> {
  const s = getServiceClient()
  const [c321, aiuda, precios] = await Promise.all([
    s.from('catalogo_321').select(COLS_321).eq('activo', true).eq('empresa_id', empresaId),
    // `*` y no una lista: la columna `marca` llega con la migración 098 y antes de pegarla no debe romper la lectura.
    s.from('catalogo_aiuda').select('*').eq('activo', true),
    s.from('academy_precios').select('id,curso_id,nombre,precio,iva_pct,activo,created_at,academy_cursos!inner(titulo,estado)').eq('activo', true).eq('academy_cursos.estado', 'publicado'),
  ])
  if (c321.error) throw new Error(c321.error.message)
  const cursos = (precios.data || []).map((p: any) => ({ ...p, curso_titulo: (Array.isArray(p.academy_cursos) ? p.academy_cursos[0] : p.academy_cursos)?.titulo || 'Curso' }))
  return ordenar([
    // Un precio sin fuente (fichas viejas del simulador) no es oficial: no entra.
    ...((c321.data || []) as Fila321[]).filter((p) => !p.roi_unit_id && p.precio_fuente).map(desde321),
    ...((aiuda.data || []) as FilaAiuda[]).map(desdeAiuda),
    ...cursos.map(desdeCurso),
  ].filter((f): f is FilaPrecio => !!f))
}

/** Condiciones de venta de AiUDA (categoría «condicion»: no se venden, se escriben en el acuerdo). Ej.: PAUTA_MINIMA = USD/mes de anuncios
 *  que paga el cliente en su propia cuenta. Las lee Creator en /api/publico/precios → condiciones. Si no hay fila, no aparece. */
export async function condicionesAiuda(): Promise<{ codigo: string; nombre: string; monto: number; unidad: string | null; descripcion: string | null }[]> {
  const { data } = await getServiceClient().from('catalogo_aiuda').select('codigo,nombre_es,descripcion_es,precio_unitario,unidad_es').eq('activo', true).eq('categoria', 'condicion')
  return (data || []).filter((x) => Number(x.precio_unitario) > 0)
    .map((x) => ({ codigo: x.codigo, nombre: x.nombre_es, monto: Number(x.precio_unitario), unidad: x.unidad_es || null, descripcion: x.descripcion_es || null }))
}

/** Toda la lista, del más barato al más caro. */
export async function listaDePrecios(empresaId: string = EMPRESA_321): Promise<FilaPrecio[]> {
  try {
    return await unstable_cache(() => leer(empresaId), ['lista-precios-v5', empresaId], { tags: [ETIQUETA_PRECIOS], revalidate: 300 })()
  } catch (e) {
    // Fuera de Next (scripts, pruebas) no hay caché: se lee directo.
    if (e instanceof Error && /incrementalCache/.test(e.message)) return leer(empresaId)
    throw e
  }
}

/** Precios de la cargotectura publicados (id del producto del script → acabado → precio por región). Vacío si aún no se publicó. */
export async function preciosCargotectura(empresaId: string = EMPRESA_321): Promise<Record<string, Partial<Record<'alto' | 'lujo', Partial<Record<Zona, number>>>>>> {
  const filas = await listaDePrecios(empresaId).catch(() => [] as FilaPrecio[])
  const out: Record<string, Partial<Record<'alto' | 'lujo', Partial<Record<Zona, number>>>>> = {}
  for (const f of filas.filter((x) => x.calculado && x.regiones && x.producto)) {
    (out[f.producto!] ||= {})[f.acabado === 'alto' ? 'alto' : 'lujo'] = { ...f.regiones! }
  }
  return out
}

/** Tras guardar un precio: que todos los lugares lo lean de nuevo. */
export function refrescarPrecios() {
  try { revalidateTag(ETIQUETA_PRECIOS, { expire: 0 }) } catch { /* fuera de una petición (scripts): vence solo a los 5 min */ }
}
