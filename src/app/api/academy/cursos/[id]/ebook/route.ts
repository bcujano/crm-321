// Ebooks de un curso (4 niveles, ver docs/18-ebooks.md). Solo administradores y facilitadores del curso.
//   GET  → niveles, estilos, costo estimado por nivel y los ebooks ya generados (biblioteca, uso «ebook»)
//   POST {accion:'generar', nivel, estilo?, max_usd?} → genera el PDF, lo guarda y lo registra en la biblioteca
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { puedeVerMateriales, sinAcceso, verifyAcademyAuth } from '@/lib/academy/auth'
import { ESTILOS } from '@/lib/vectorial/estilos'
import { estadoRedacciones, estimarEbook, generarEbook, NIVELES_EBOOK, origenMarcaEbook, redactarBorrador, vistaPrevia, type EbookMarcaCfg, type NivelEbook } from '@/lib/ebook'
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
  const [{ data: ebooks }, { data: curso }, est1, est2, est3, est4, redacciones, origen] = await Promise.all([
    db.from('academy_medios').select('id,nombre,url,bytes,etiquetas,created_at').eq('curso_id', id).eq('uso', 'ebook').order('created_at', { ascending: false }),
    db.from('academy_cursos').select('estilo,malla,contenido').eq('id', id).maybeSingle(),
    estimarEbook(id, 1), estimarEbook(id, 2), estimarEbook(id, 3), estimarEbook(id, 4), estadoRedacciones(id), origenMarcaEbook(id),
  ])
  return NextResponse.json({
    niveles: NIVELES_EBOOK, ebooks: ebooks || [], estilo_curso: curso?.estilo && ESTILOS[curso.estilo] ? curso.estilo : 'editorial',
    capitulos: Array.isArray(curso?.malla) ? curso!.malla.length : 0,
    estilos: Object.values(ESTILOS).map((e) => ({ id: e.id, nombre: e.nombre, concepto: e.concepto, fondo: e.fondo, acento: e.acento, panel: e.panel })),
    costos: { 1: est1, 2: est2, 3: est3, 4: est4 },
    es_super: u.role === 'superadmin', redacciones, origen, config: (curso?.contenido as { ebook_marca?: EbookMarcaCfg } | null)?.ebook_marca || null,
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
  if (b.accion === 'config') {
    // Autor y logo del ebook. El superadmin puede dejar un autor personalizado y un logo propio; los demás solo eligen entre el facilitador
    // del curso y la marca de la academia, y el logo siempre es el del sistema (o el que asignó el superadmin).
    const super_ = u.role === 'superadmin'
    const db = getServiceClient()
    const { data: cr } = await db.from('academy_cursos').select('contenido').eq('id', id).maybeSingle()
    const cont = (cr?.contenido || {}) as { ebook_marca?: EbookMarcaCfg } & Record<string, unknown>
    const previa: EbookMarcaCfg = cont.ebook_marca || {}
    const nueva: EbookMarcaCfg = { ...previa }
    const a = b.autor
    if (a && ['facilitador', 'marca', 'personalizado'].includes(a.modo)) {
      if (a.modo === 'personalizado' && !super_) return NextResponse.json({ error: 'Solo el superadmin puede poner un autor personalizado' }, { status: 403 })
      nueva.autor = a.modo === 'personalizado'
        ? { modo: 'personalizado', nombre: String(a.nombre || '').trim().slice(0, 80), titulo: String(a.titulo || '').trim().slice(0, 160), bio: String(a.bio || '').trim().slice(0, 700), foto_url: /^https:\/\//.test(String(a.foto_url || '')) ? String(a.foto_url) : undefined }
        : { ...(previa.autor || {}), modo: a.modo } // al volver al facilitador o a la marca se conservan los datos personalizados por si el superadmin vuelve a usarlos
      if (a.modo === 'personalizado' && !nueva.autor.nombre) return NextResponse.json({ error: 'Escribe el nombre del autor' }, { status: 400 })
    }
    const l = b.logo
    if (l && ['sistema', 'personalizado'].includes(l.modo)) {
      if (!super_) return NextResponse.json({ error: 'Solo el superadmin cambia el logo del ebook: sale con el del sistema' }, { status: 403 })
      const url = (v: unknown) => (/^(https:\/\/|\/academy\/)/.test(String(v || '')) ? String(v).slice(0, 500) : undefined)
      nueva.logo = l.modo === 'personalizado' ? { modo: 'personalizado', logo_fondo_claro: url(l.logo_fondo_claro), logo_fondo_oscuro: url(l.logo_fondo_oscuro) } : { modo: 'sistema' }
      if (l.modo === 'personalizado' && !nueva.logo.logo_fondo_claro && !nueva.logo.logo_fondo_oscuro) return NextResponse.json({ error: 'Sube al menos un logo' }, { status: 400 })
    }
    await db.from('academy_cursos').update({ contenido: { ...cont, ebook_marca: nueva }, updated_at: new Date().toISOString() }).eq('id', id)
    return NextResponse.json({ ok: true, config: nueva })
  }
  const nivelDe = () => Number(b.nivel) as NivelEbook
  if (b.accion === 'redactar') {
    if (![2, 3, 4].includes(nivelDe())) return NextResponse.json({ error: 'Nivel inválido' }, { status: 400 })
    try { return NextResponse.json(await redactarBorrador({ cursoId: id, nivel: nivelDe(), agentId: u.id, maxUsd: b.max_usd != null ? Number(b.max_usd) : undefined })) } catch (e) { return NextResponse.json({ error: e instanceof Error ? e.message : 'No se pudo redactar' }, { status: 400 }) }
  }
  if (b.accion === 'vista_previa') {
    if (![1, 2, 3, 4].includes(nivelDe())) return NextResponse.json({ error: 'Nivel inválido' }, { status: 400 })
    try { return NextResponse.json(await vistaPrevia({ cursoId: id, nivel: nivelDe(), estilo: typeof b.estilo === 'string' ? b.estilo : undefined })) } catch (e) { return NextResponse.json({ error: e instanceof Error ? e.message : 'No se pudo armar la vista previa' }, { status: 400 }) }
  }
  if (b.accion !== 'generar') return NextResponse.json({ error: 'Acción inválida' }, { status: 400 })
  const nivel = nivelDe()
  if (![1, 2, 3, 4].includes(nivel)) return NextResponse.json({ error: 'Nivel inválido' }, { status: 400 })
  try {
    const r = await generarEbook({ cursoId: id, nivel, estilo: typeof b.estilo === 'string' ? b.estilo : undefined, agentId: u.id, maxUsd: b.max_usd != null ? Number(b.max_usd) : undefined, rehacer: !!b.rehacer })
    return NextResponse.json(r)
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'No se pudo generar el ebook' }, { status: 400 })
  }
}
