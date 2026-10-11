// Detección automática de lo que subes a mano a Hotmart: compara los productos de tu cuenta de Hotmart con los ebooks del sistema (Negocio y Estudio) por título y los empareja
// para que no se dupliquen. Reglas de seguridad: solo empareja solo cuando el parecido es alto y hay un único ganador claro; si hay duda, pide confirmación; nunca crea dos
// publicaciones de Hotmart para el mismo ebook ni vincula el mismo producto de Hotmart dos veces.
import { getServiceClient } from '@/lib/supabase'
import { listarProductos, precioPrincipal, type ProductoHotmart } from './hotmart'
import { guardarVinculos, leerVinculos } from './hotmart-sync'

const VACIAS = new Set('de la el los las un una y o en para con por del al a e su sus tu tus mi mis ebook libro guia guía curso pdf digital version versión edicion edición completo completa'.split(' '))
export const normalizar = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9ñ ]+/g, ' ').split(/\s+/).filter((w) => w && !VACIAS.has(w)).map((w) => (w.length > 4 ? w.replace(/(es|s)$/, '') : w))

/** Parecido entre dos títulos, de 0 a 1: el mayor entre Jaccard y «cuánto del más corto está dentro del más largo». */
export function similitud(a: string, b: string): number {
  const A = new Set(normalizar(a)), B = new Set(normalizar(b))
  if (!A.size || !B.size) return 0
  let inter = 0; for (const x of A) if (B.has(x)) inter++
  const jac = inter / (A.size + B.size - inter), cont = inter / Math.min(A.size, B.size)
  return Math.max(jac, cont * 0.9)
}

export interface Candidato { tipo: 'producto' | 'libro'; id: string; titulo: string; puntaje: number }
export interface ResultadoDeteccion {
  emparejados: { hotmart: string; ebook: string; creado_producto: boolean; creada_publicacion: boolean }[]
  por_confirmar: { product_id: number; nombre: string; candidatos: Candidato[] }[]
  sin_candidato: { product_id: number; nombre: string }[]
  ya_vinculados: number
}

const AUTO = 0.6, MARGEN = 0.15, MINIMO = 0.3

async function candidatos(): Promise<{ productos: { id: string; titulo: string }[]; libros: { id: string; titulo: string; brief: { nivel?: number; autor_nombre?: string } | null; paginas: number | null }[]; pubs: { id: string; producto_id: string }[] }> {
  const db = getServiceClient()
  const [p, l, pub] = await Promise.all([
    db.from('ebook_productos').select('id,titulo,libro_id'),
    db.from('ebook_libros').select('id,titulo,brief,paginas'),
    db.from('ebook_publicaciones').select('id,producto_id').eq('plataforma', 'hotmart'),
  ])
  const conProducto = new Set((p.data || []).map((x) => x.libro_id).filter(Boolean))
  return { productos: (p.data || []).map((x) => ({ id: x.id as string, titulo: x.titulo as string })), libros: (l.data || []).filter((x) => !conProducto.has(x.id)).map((x) => ({ id: x.id as string, titulo: (x.titulo as string) || '', brief: x.brief as { nivel?: number; autor_nombre?: string } | null, paginas: x.paginas as number | null })), pubs: (pub.data || []) as { id: string; producto_id: string }[] }
}

/** Crea (o reutiliza) la publicación de Hotmart del ebook y la vincula con el producto de Hotmart. */
export async function vincularCon(prod: ProductoHotmart, cand: Candidato): Promise<{ creado_producto: boolean; creada_publicacion: boolean; publicacion_id: string }> {
  const db = getServiceClient()
  const base = await candidatos()
  let productoId = cand.id, creadoProducto = false
  if (cand.tipo === 'libro') {
    const l = base.libros.find((x) => x.id === cand.id)
    // Si el libro ya tiene producto (otra carrera), se reutiliza; si no, se crea.
    const { data: ya } = await db.from('ebook_productos').select('id').eq('libro_id', cand.id).maybeSingle()
    if (ya) productoId = ya.id
    else {
      const { data, error } = await db.from('ebook_productos').insert({ titulo: (l?.titulo || cand.titulo).slice(0, 200), libro_id: cand.id, nivel: l?.brief?.nivel ?? null, autor: l?.brief?.autor_nombre || null, paginas: l?.paginas ?? null, uso_ia: 'asistida' }).select('id').single()
      if (error) throw new Error(error.message)
      productoId = data.id; creadoProducto = true
    }
  }
  const vinculos = await leerVinculos()
  let pub = (await db.from('ebook_publicaciones').select('id').eq('producto_id', productoId).eq('plataforma', 'hotmart').order('created_at').limit(1).maybeSingle()).data
  let creada = false
  if (!pub) {
    const precio = await precioPrincipal(prod.ucode).catch(() => 0)
    const { data, error } = await db.from('ebook_publicaciones').insert({ producto_id: productoId, plataforma: 'hotmart', precio_usd: precio, fecha_publicacion: new Date().toLocaleDateString('en-CA', { timeZone: 'America/Guayaquil' }), activo: true }).select('id').single()
    if (error) throw new Error(error.message)
    pub = data; creada = true
  }
  const previo = vinculos[pub.id]
  if (previo && previo.product_id !== prod.id) throw new Error('Ese ebook ya está vinculado a otro producto de Hotmart. Desvincúlalo primero para evitar duplicados.')
  vinculos[pub.id] = { product_id: prod.id, nombre: prod.name }
  await guardarVinculos(vinculos)
  return { creado_producto: creadoProducto, creada_publicacion: creada, publicacion_id: pub.id }
}

/** Recorre los productos de Hotmart que aún no están vinculados y los empareja con tus ebooks. */
export async function detectarYEmparejar(productosHotmart?: ProductoHotmart[]): Promise<ResultadoDeteccion> {
  const productos = productosHotmart || (await listarProductos())
  const vinculos = await leerVinculos()
  const yaIds = new Set(Object.values(vinculos).map((v) => v.product_id))
  const base = await candidatos()
  const out: ResultadoDeteccion = { emparejados: [], por_confirmar: [], sin_candidato: [], ya_vinculados: 0 }
  // Un ebook se empareja con un solo producto de Hotmart: si ya tiene publicación vinculada, no vuelve a ser candidato.
  const ocupadosPorPub = new Set(Object.keys(vinculos))
  for (const hp of productos) {
    if (/delet|inactiv|cancel/i.test(hp.status)) continue
    if (yaIds.has(hp.id)) { out.ya_vinculados++; continue }
    const todos: Candidato[] = [
      ...base.productos.filter((p) => { const pubs = base.pubs.filter((x) => x.producto_id === p.id); return !pubs.some((x) => ocupadosPorPub.has(x.id)) }).map((p) => ({ tipo: 'producto' as const, id: p.id, titulo: p.titulo, puntaje: similitud(hp.name, p.titulo) })),
      ...base.libros.map((l) => ({ tipo: 'libro' as const, id: l.id, titulo: l.titulo, puntaje: similitud(hp.name, l.titulo) })),
    ].filter((c) => c.puntaje >= MINIMO).sort((a, b) => b.puntaje - a.puntaje)
    const [m1, m2] = todos
    if (!m1) { out.sin_candidato.push({ product_id: hp.id, nombre: hp.name }); continue }
    if (m1.puntaje >= AUTO && (!m2 || m1.puntaje - m2.puntaje >= MARGEN)) {
      try { const r = await vincularCon(hp, m1); out.emparejados.push({ hotmart: hp.name, ebook: m1.titulo, creado_producto: r.creado_producto, creada_publicacion: r.creada_publicacion }); yaIds.add(hp.id); ocupadosPorPub.add(r.publicacion_id) }
      catch { out.por_confirmar.push({ product_id: hp.id, nombre: hp.name, candidatos: todos.slice(0, 3) }) }
    } else out.por_confirmar.push({ product_id: hp.id, nombre: hp.name, candidatos: todos.slice(0, 3) })
  }
  return out
}
