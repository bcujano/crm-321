// Biblioteca de ebooks de Academy: todos los ebooks en un solo lugar, vengan de un curso (pestaña Ebooks del curso) o del Estudio (creados desde cero),
// con su estado en el negocio (publicaciones y lo ganado). Una sola mirada para todo lo que tiene que ver con ebooks. Solo administradores.
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { sinAcceso, verifyAcademyAuth } from '@/lib/academy/auth'
import { resumenPorProducto, type Producto, type Publicacion, type Venta } from '@/lib/academy/ebooks-negocio'

const NIVEL = ['', 'Básico', 'Estándar', 'Pro', 'Premium']

export async function GET(request: NextRequest) {
  const u = await verifyAcademyAuth(request)
  if (!u) return sinAcceso()
  if (!u.esAdmin) return sinAcceso(403)
  const db = getServiceClient()
  const [medios, cursos, libros, prods, pubs, ventas] = await Promise.all([
    db.from('academy_medios').select('curso_id,nombre,url,mime,bytes,etiquetas,created_at').eq('uso', 'ebook').order('created_at', { ascending: false }).limit(600),
    db.from('academy_cursos').select('id,titulo,estado'),
    db.from('ebook_libros').select('id,titulo,estado,brief,paginas,archivos,costo_ia_usd,updated_at').order('updated_at', { ascending: false }),
    db.from('ebook_productos').select('*'),
    db.from('ebook_publicaciones').select('*'),
    db.from('ebook_ventas').select('*'),
  ])
  const hayNegocio = !prods.error
  const filas = hayNegocio ? resumenPorProducto((prods.data || []) as Producto[], (pubs.data || []) as Publicacion[], (ventas.data || []) as Venta[]) : []
  const negocioDe = (campo: 'curso_id' | 'libro_id', id: string) => {
    const f = filas.find((x) => (x.producto as unknown as Record<string, unknown>)[campo] === id)
    return f ? { producto_id: f.producto.id, publicaciones: f.publicaciones.length, unidades: f.unidades, neto: f.neto, utilidad: f.utilidad } : null
  }
  const tituloCurso = new Map((cursos.data || []).map((c) => [c.id as string, c.titulo as string]))
  // Ebooks de cursos: el último lote generado de cada curso (cada lote trae varios archivos).
  const porCurso = new Map<string, { lote: string; items: NonNullable<typeof medios.data> }>()
  for (const m of medios.data || []) {
    if (!m.curso_id) continue
    const et = (m.etiquetas || []) as string[]
    if (!et.includes('ebook') || et.includes('estudio')) continue
    const lote = et.find((e) => e.startsWith('lote-')) || 'sin-lote'
    const cur = porCurso.get(m.curso_id)
    if (!cur) porCurso.set(m.curso_id, { lote, items: [m] })
    else if (cur.lote === lote) cur.items.push(m)
  }
  const deCursos = [...porCurso.entries()].map(([curso_id, v]) => {
    const et = (v.items[0].etiquetas || []) as string[]
    const nivel = Number(et.find((e) => e.startsWith('nivel-'))?.slice(6)) || null
    return {
      curso_id, titulo: tituloCurso.get(curso_id) || 'Curso', nivel, nivel_nombre: nivel ? NIVEL[nivel] : null, paginas: Number(et.find((e) => e.startsWith('paginas-'))?.slice(9)) || null,
      creado: v.items[0].created_at, archivos: v.items.map((m) => ({ nombre: m.nombre, url: m.url, bytes: m.bytes })), negocio: hayNegocio ? negocioDe('curso_id', curso_id) : null,
    }
  })
  const delEstudio = (libros.data || []).map((l) => ({
    id: l.id, titulo: l.titulo || 'Libro sin título', estado: l.estado, nivel: (l.brief as { nivel?: number })?.nivel ?? null, nivel_nombre: NIVEL[(l.brief as { nivel?: number })?.nivel ?? 0] || null,
    paginas: l.paginas, archivos: (l.archivos || []) as { nombre: string; url: string; bytes: number }[], costo_ia_usd: Number(l.costo_ia_usd || 0), actualizado: l.updated_at, negocio: hayNegocio ? negocioDe('libro_id', l.id) : null,
  }))
  return NextResponse.json({ cursos: deCursos, estudio: delEstudio, hay_negocio: hayNegocio, hay_estudio: !libros.error })
}
