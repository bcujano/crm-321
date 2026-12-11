// De dónde salen los datos de una landing de 321: el Catálogo 321 (productos y servicios), las propiedades y, si no hay fuente, lo que se escribe a mano.
// Una función, un lugar (regla E): el precio y las fotos se leen de la fila de origen cada vez, así que si cambian en el catálogo cambian en la landing.
import { getServiceClient } from '@/lib/supabase'
import type { Ficha, Landing, TipoLanding } from './tipos'

const dinero = (n: number) => new Intl.NumberFormat('es-EC', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n)
const urls = (g: unknown): string[] => (Array.isArray(g) ? g : []).map((x) => (typeof x === 'string' ? x : (x as { tipo?: string })?.tipo === 'video' ? '' : (x as { url?: string })?.url || '')).filter((u) => /^https:\/\//.test(u))
/** «cabinas_container» → «Cabinas container». */
const humano = (s: string) => { const t = String(s || '').replace(/_/g, ' ').trim(); return t ? t.charAt(0).toUpperCase() + t.slice(1) : '' }
const par = (etiqueta: string, v: unknown) => (v == null || v === '' ? null : { etiqueta, valor: String(v) })
const sinNulos = <T,>(xs: (T | null)[]): T[] => xs.filter((x): x is T => !!x)

/** Una fuente de datos para crear una landing (Catálogo 321 o Propiedades), con lo que se traería de ahí. */
export interface FuenteListada { tabla: 'catalogo_321' | 'properties'; id: string; titulo: string; tipo: TipoLanding; categoria: string; foto: string | null; precio: string | null; n_fotos: number; descripcion: boolean; ubicacion: string | null }

/** Las fuentes de la EMPRESA de la sesión (su catálogo y sus propiedades): el cliente ya viene acotado a ella. */
export async function listarFuentes(db: ReturnType<typeof getServiceClient>): Promise<FuenteListada[]> {
  const [c, p] = await Promise.all([
    db.from('catalogo_321').select('id,nombre,categoria,subcategoria,galeria,precio,precio_desde,precio_hasta,descripcion,descripcion_corta').eq('activo', true).order('orden'),
    db.from('properties').select('id,ref,titulo,tipo,ubicacion,sector,ciudad,galeria,estado,operacion,precio_venta,precio_alquiler,descripcion').order('created_at', { ascending: false }).limit(300),
  ])
  return [
    ...(c.data || []).map((x) => ({
      tabla: 'catalogo_321' as const, id: x.id as string, titulo: x.nombre as string, tipo: (x.categoria === 'servicios' ? 'servicio' : 'producto') as TipoLanding, categoria: humano(String(x.subcategoria || x.categoria || '')), foto: urls(x.galeria)[0] || null,
      precio: x.precio ? dinero(Number(x.precio)) : x.precio_desde ? `Desde ${dinero(Number(x.precio_desde))}` : null, n_fotos: urls(x.galeria).length, descripcion: !!(x.descripcion || x.descripcion_corta), ubicacion: null,
    })),
    ...(p.data || []).map((x) => {
      const venta = x.precio_venta ? Number(x.precio_venta) : 0, alq = x.precio_alquiler ? Number(x.precio_alquiler) : 0
      return {
        tabla: 'properties' as const, id: x.id as string, titulo: (x.titulo || [x.tipo, x.ubicacion].filter(Boolean).join(' · ') || x.ref || 'Propiedad') as string, tipo: 'propiedad' as TipoLanding, categoria: [x.operacion, x.estado].filter(Boolean).join(' · '), foto: urls(x.galeria)[0] || null,
        precio: venta ? dinero(venta) : alq ? `${dinero(alq)} al mes` : null, n_fotos: urls(x.galeria).length, descripcion: !!x.descripcion, ubicacion: [x.sector, x.ciudad || x.ubicacion].filter(Boolean).join(', ') || null,
      }
    }),
  ]
}

function objetoAPares(o: unknown): { etiqueta: string; valor: string }[] {
  if (!o || typeof o !== 'object' || Array.isArray(o)) return []
  return sinNulos(Object.entries(o as Record<string, unknown>).map(([k, v]) => (typeof v === 'string' || typeof v === 'number' ? par(k.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase()), v) : null))).slice(0, 8)
}

export async function fichaDe(l: Pick<Landing, 'fuente_tabla' | 'fuente_id' | 'ficha_manual' | 'titulo'>): Promise<Ficha> {
  const db = getServiceClient()
  if (l.fuente_tabla === 'catalogo_321' && l.fuente_id) {
    const { data: x } = await db.from('catalogo_321').select('*').eq('id', l.fuente_id).maybeSingle()
    if (x) {
      const precio = x.precio ? { valor: Number(x.precio), etiqueta: dinero(Number(x.precio)) } : x.precio_desde ? { desde: Number(x.precio_desde), hasta: x.precio_hasta ? Number(x.precio_hasta) : undefined, etiqueta: x.precio_hasta ? `${dinero(Number(x.precio_desde))} a ${dinero(Number(x.precio_hasta))}` : `Desde ${dinero(Number(x.precio_desde))}` } : null
      const dim = x.dimensiones && typeof x.dimensiones === 'object' ? objetoAPares(x.dimensiones) : []
      return {
        titulo: x.nombre, descripcion: x.descripcion || x.descripcion_corta || '', categoria: humano(x.subcategoria || x.categoria || ''), precio,
        fotos: urls(x.galeria), video: x.video_url || null,
        specs: [...dim, ...sinNulos([par('Materiales', Array.isArray(x.materiales) ? x.materiales.join(', ') : null), par('Tiempo de entrega', x.tiempo_entrega)]), ...objetoAPares(x.especificaciones)].slice(0, 10),
        ubicacion: null, disponible: x.activo !== false,
      }
    }
  }
  if (l.fuente_tabla === 'properties' && l.fuente_id) {
    const { data: x } = await db.from('properties').select('*').eq('id', l.fuente_id).maybeSingle()
    if (x) {
      const venta = x.precio_venta ? Number(x.precio_venta) : 0, alq = x.precio_alquiler ? Number(x.precio_alquiler) : 0
      return {
        titulo: x.titulo || [x.tipo, x.ubicacion].filter(Boolean).join(' en ') || l.titulo, descripcion: x.descripcion || '', categoria: x.operacion || x.tipo || '',
        precio: venta ? { valor: venta, etiqueta: dinero(venta) } : alq ? { valor: alq, etiqueta: `${dinero(alq)} al mes` } : null,
        fotos: urls(x.galeria), video: x.link_video || null,
        specs: sinNulos([par('Construcción', x.metros_construidos ? `${x.metros_construidos} m²` : null), par('Terreno', x.metros_terreno ? `${x.metros_terreno} m²` : null), par('Dormitorios', x.dormitorios), par('Baños', x.banos), par('Parqueaderos', x.parqueaderos), par('Pisos', x.pisos), par('Año', x.anio_construccion)]),
        ubicacion: [x.sector, x.ciudad || x.ubicacion].filter(Boolean).join(', ') || null, disponible: !['vendido', 'arrendado', 'inactivo'].includes(String(x.estado || '').toLowerCase()),
      }
    }
  }
  const m = l.ficha_manual || {}
  return {
    titulo: m.titulo || l.titulo, descripcion: m.descripcion || '', categoria: m.categoria || '', precio: m.precio || null,
    fotos: (m.fotos || []).filter((u) => /^https:\/\//.test(u)), video: m.video || null, specs: m.specs || [], ubicacion: m.ubicacion || null, disponible: true,
  }
}
