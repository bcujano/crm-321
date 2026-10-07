// Ebooks de un curso (4 niveles, ver docs/18-ebooks.md). Solo administradores y facilitadores del curso.
//   GET  → niveles, estilos, costo estimado por nivel y los ebooks ya generados (biblioteca, uso «ebook»)
//   POST {accion:'generar', nivel, estilo?, max_usd?} → genera el PDF, lo guarda y lo registra en la biblioteca
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { puedeVerMateriales, sinAcceso, verifyAcademyAuth } from '@/lib/academy/auth'
import { ESTILOS } from '@/lib/vectorial/estilos'
import { estimarEbook, generarEbook, NIVELES_EBOOK, type NivelEbook } from '@/lib/ebook'
import { CHECKLIST_PUBLICACION, estimarFicha, generarFicha } from '@/lib/ebook/ficha'

export const runtime = 'nodejs'
export const maxDuration = 120

type Ctx = { params: Promise<{ id: string }> }

export async function GET(request: NextRequest, { params }: Ctx) {
  const u = await verifyAcademyAuth(request)
  if (!u) return sinAcceso()
  const { id } = await params
  if (!(await puedeVerMateriales(u, id))) return sinAcceso(403)
  const db = getServiceClient()
  const [{ data: ebooks }, { data: curso }, est1, est2, est3, est4] = await Promise.all([
    db.from('academy_medios').select('id,nombre,url,bytes,etiquetas,created_at').eq('curso_id', id).eq('uso', 'ebook').order('created_at', { ascending: false }),
    db.from('academy_cursos').select('estilo,malla,contenido').eq('id', id).maybeSingle(),
    estimarEbook(id, 1), estimarEbook(id, 2), estimarEbook(id, 3), estimarEbook(id, 4),
  ])
  return NextResponse.json({
    niveles: NIVELES_EBOOK, ebooks: ebooks || [], estilo_curso: curso?.estilo && ESTILOS[curso.estilo] ? curso.estilo : 'editorial',
    capitulos: Array.isArray(curso?.malla) ? curso!.malla.length : 0,
    estilos: Object.values(ESTILOS).map((e) => ({ id: e.id, nombre: e.nombre, concepto: e.concepto, fondo: e.fondo, acento: e.acento, panel: e.panel })),
    costos: { 1: est1, 2: est2, 3: est3, 4: est4 },
    ficha: (curso?.contenido as { ebook_ficha?: unknown } | null)?.ebook_ficha || null, costo_ficha: estimarFicha(), checklist: CHECKLIST_PUBLICACION,
  })
}

export async function POST(request: NextRequest, { params }: Ctx) {
  const u = await verifyAcademyAuth(request)
  if (!u) return sinAcceso()
  const { id } = await params
  if (!(await puedeVerMateriales(u, id))) return sinAcceso(403)
  const b = await request.json().catch(() => ({}))
  if (b.accion === 'ficha') {
    try { return NextResponse.json(await generarFicha(id, { agentId: u.id, maxUsd: b.max_usd != null ? Number(b.max_usd) : undefined })) } catch (e) { return NextResponse.json({ error: e instanceof Error ? e.message : 'No se pudo generar la ficha' }, { status: 400 }) }
  }
  if (b.accion !== 'generar') return NextResponse.json({ error: 'Acción inválida' }, { status: 400 })
  const nivel = Number(b.nivel) as NivelEbook
  if (![1, 2, 3, 4].includes(nivel)) return NextResponse.json({ error: 'Nivel inválido' }, { status: 400 })
  try {
    const r = await generarEbook({ cursoId: id, nivel, estilo: typeof b.estilo === 'string' ? b.estilo : undefined, agentId: u.id, maxUsd: b.max_usd != null ? Number(b.max_usd) : undefined })
    return NextResponse.json(r)
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'No se pudo generar el ebook' }, { status: 400 })
  }
}
