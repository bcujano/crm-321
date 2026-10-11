// Estudio de ebooks: lista y alta de libros. Solo administradores de Academy.
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { sinAcceso, verifyAcademyAuth } from '@/lib/academy/auth'
import type { Brief } from '@/lib/ebook/estudio/tipos'
import { limpiarBrief } from '@/lib/ebook/estudio/brief'
import { estimarLibroCompleto } from '@/lib/ebook/estudio/ia'
import { numerosDe, puntajeCalidad, revisarCalidad } from '@/lib/ebook/estudio/calidad'
import type { LibroFila } from '@/lib/ebook/estudio/tipos'

const SIN_TABLA = (e: { code?: string; message?: string } | null) => !!e && (e.code === '42P01' || /does not exist|schema cache/i.test(e.message || ''))

export async function GET(request: NextRequest) {
  const u = await verifyAcademyAuth(request)
  if (!u) return sinAcceso()
  if (!u.esAdmin) return sinAcceso(403)
  const { data, error } = await getServiceClient().from('ebook_libros').select('*').order('updated_at', { ascending: false })
  if (SIN_TABLA(error)) return NextResponse.json({ sin_tabla: true })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  // Cada fila trae lo importante a la vista (progreso, palabras, calidad) para no tener que abrir el libro. Son cuentas sobre el contenido (regla C).
  return NextResponse.json({
    libros: (data || []).map((l) => {
      const f = l as LibroFila, n = numerosDe(f), b = f.brief as Brief
      return {
        id: f.id, titulo: f.titulo, estado: f.estado, updated_at: f.updated_at, created_at: f.created_at, costo_ia_usd: f.costo_ia_usd, paginas: f.paginas, nivel: b?.nivel, tema: b?.tema || '', curso_id: b?.curso_id || null,
        capitulos: n.capitulos, redactados: n.redactados, palabras: n.palabras, minutos: n.minutos, paginas_aprox: n.paginas_aprox, calidad: puntajeCalidad(revisarCalidad(f)),
        archivos: (f.archivos || []).length, etiquetas: f.extras?.pro?.etiquetas || [], autor: b?.autor_nombre || '',
      }
    }),
  })
}

export async function POST(request: NextRequest) {
  const u = await verifyAcademyAuth(request)
  if (!u) return sinAcceso()
  if (!u.esAdmin) return sinAcceso(403)
  const b = await request.json().catch(() => ({}))
  if (b.accion === 'duplicar') {
    const db = getServiceClient()
    const { data: o } = await db.from('ebook_libros').select('*').eq('id', String(b.id)).maybeSingle()
    if (!o) return NextResponse.json({ error: 'Libro no encontrado' }, { status: 404 })
    const pro = { ...(o.extras?.pro || {}), versiones: [] }
    const { data, error } = await db.from('ebook_libros').insert({ titulo: `${o.titulo || 'Libro'} (copia)`.slice(0, 100), brief: o.brief, esquema: o.esquema, hechos: o.hechos, capitulos: o.capitulos, extras: { ...(o.extras || {}), pro }, estado: o.estado === 'listo' ? 'redaccion' : o.estado, created_by: u.id }).select('id').single()
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ id: data.id })
  }
  const brief = limpiarBrief(b.brief || {})
  if (b.accion === 'estimar') return NextResponse.json({ estimacion: estimarLibroCompleto(brief, true) })
  if (brief.tema.length < 8) return NextResponse.json({ error: 'Cuéntame de qué trata el libro (al menos una frase).' }, { status: 400 })
  const { data, error } = await getServiceClient().from('ebook_libros').insert({ titulo: brief.tema.slice(0, 80), brief, estado: 'idea', created_by: u.id }).select('id').single()
  if (SIN_TABLA(error)) return NextResponse.json({ error: 'Falta aplicar la migración 049 en Supabase.' }, { status: 400 })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ id: data.id })
}
