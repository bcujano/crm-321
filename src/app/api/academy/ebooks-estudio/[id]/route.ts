// Estudio de ebooks: un libro. GET = leerlo; PATCH = guardar lo que editó la persona; POST = pasos de IA y generación.
// Cada paso de IA muestra su costo antes (accion 'estimar') y recibe `max_usd`: si el costo real máximo lo supera, no se hace.
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { sinAcceso, verifyAcademyAuth } from '@/lib/academy/auth'
import { limpiarBrief } from '@/lib/ebook/estudio/brief'
import { estimarCapitulo, estimarExtras, estimarInvestigacion, estimarLibroCompleto, estimarPlan, ilustrarCapitulo, investigarCapitulo, planificar, redactarCapitulo, redactarExtras, COSTO_IMAGEN_USD } from '@/lib/ebook/estudio/ia'
import { generarArchivos, libroDe, subirImagenCapitulo, vistaPrevia } from '@/lib/ebook/estudio/servicio'
import type { CapituloLibro, Esquema, Hecho, LibroFila } from '@/lib/ebook/estudio/tipos'

export const maxDuration = 300

async function cargar(id: string): Promise<LibroFila | null> {
  const { data } = await getServiceClient().from('ebook_libros').select('*').eq('id', id).maybeSingle()
  return (data as LibroFila | null) || null
}
async function guardar(id: string, cambios: Record<string, unknown>, sumaCosto = 0) {
  const db = getServiceClient()
  if (sumaCosto) { const { data } = await db.from('ebook_libros').select('costo_ia_usd').eq('id', id).maybeSingle(); cambios.costo_ia_usd = Math.round((Number(data?.costo_ia_usd || 0) + sumaCosto) * 10000) / 10000 }
  const { error } = await db.from('ebook_libros').update({ ...cambios, updated_at: new Date().toISOString() }).eq('id', id)
  if (error) throw new Error(error.message)
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const u = await verifyAcademyAuth(request)
  if (!u) return sinAcceso()
  if (!u.esAdmin) return sinAcceso(403)
  const f = await cargar((await params).id)
  if (!f) return NextResponse.json({ error: 'Libro no encontrado' }, { status: 404 })
  return NextResponse.json({ libro: f, estimaciones: { plan: estimarPlan(f.brief), extras: estimarExtras(f.brief), imagen_usd: COSTO_IMAGEN_USD, completo: estimarLibroCompleto(f.brief, true) } })
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const u = await verifyAcademyAuth(request)
  if (!u) return sinAcceso()
  if (!u.esAdmin) return sinAcceso(403)
  const { id } = await params
  const b = await request.json().catch(() => ({}))
  const c: Record<string, unknown> = {}
  if (b.brief) c.brief = limpiarBrief(b.brief)
  if (b.esquema) { const e = b.esquema as Esquema; c.esquema = e; c.titulo = String(e.titulo || '').slice(0, 100) }
  if (Array.isArray(b.hechos)) c.hechos = (b.hechos as Hecho[]).map((h) => ({ ...h, aprobado: !!h.aprobado }))
  if (Array.isArray(b.capitulos)) c.capitulos = b.capitulos as CapituloLibro[]
  if (b.extras) c.extras = b.extras
  if (b.estado) c.estado = b.estado
  try { await guardar(id, c) } catch (e) { return NextResponse.json({ error: (e as Error).message }, { status: 400 }) }
  return NextResponse.json({ ok: true })
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const u = await verifyAcademyAuth(request)
  if (!u) return sinAcceso()
  if (!u.esAdmin) return sinAcceso(403)
  const { error } = await getServiceClient().from('ebook_libros').delete().eq('id', (await params).id)
  return error ? NextResponse.json({ error: error.message }, { status: 400 }) : NextResponse.json({ ok: true })
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const u = await verifyAcademyAuth(request)
  if (!u) return sinAcceso()
  if (!u.esAdmin) return sinAcceso(403)
  const { id } = await params
  const b = await request.json().catch(() => ({}))
  const f = await cargar(id)
  if (!f) return NextResponse.json({ error: 'Libro no encontrado' }, { status: 404 })
  const o = { agentId: u.id, maxUsd: typeof b.max_usd === 'number' ? b.max_usd : undefined }
  const i = Number(b.capitulo)
  try {
    switch (b.accion) {
      case 'estimar_paso': {
        const h = (f.hechos || []).filter((x) => x.aprobado && x.capitulo === i).length
        const conDato = (f.esquema?.capitulos || []).filter((c) => c.dato_a_buscar).length
        return NextResponse.json({ plan: estimarPlan(f.brief), investigar_todo: estimarInvestigacion(conDato), investigar_uno: estimarInvestigacion(1), capitulo: estimarCapitulo(f.brief, h), extras: estimarExtras(f.brief), imagen_usd: COSTO_IMAGEN_USD })
      }
      case 'planificar': {
        const r = await planificar(f.brief, o)
        const caps: CapituloLibro[] = r.esquema.capitulos.map((c) => ({ titulo: c.titulo, bajada: '', bloques: [], redactado: false }))
        await guardar(id, { esquema: r.esquema, titulo: r.esquema.titulo, capitulos: caps, hechos: [], extras: {}, estado: 'esquema' }, r.costo_usd)
        return NextResponse.json({ ok: true, costo_usd: r.costo_usd })
      }
      case 'investigar': {
        if (!f.esquema) return NextResponse.json({ error: 'Primero arma el esquema.' }, { status: 400 })
        const r = await investigarCapitulo(f.brief, f.esquema, i, o)
        const previos = (f.hechos || []).filter((h) => h.capitulo !== i)
        const nuevos: Hecho[] = r.hechos.map((h, k) => ({ ...h, id: `${i}-${Date.now().toString(36)}-${k}`, aprobado: false }))
        await guardar(id, { hechos: [...previos, ...nuevos], estado: 'datos' }, r.costo_usd)
        return NextResponse.json({ ok: true, encontrados: nuevos.length, costo_usd: r.costo_usd })
      }
      case 'redactar': {
        if (!f.esquema) return NextResponse.json({ error: 'Primero arma el esquema.' }, { status: 400 })
        const r = await redactarCapitulo(f.brief, f.esquema, i, f.hechos || [], o)
        const caps = [...f.capitulos]; caps[i] = { ...r.capitulo, imagen_url: caps[i]?.imagen_url }
        await guardar(id, { capitulos: caps, estado: 'redaccion' }, r.costo_usd)
        return NextResponse.json({ ok: true, costo_usd: r.costo_usd })
      }
      case 'extras': {
        if (!f.esquema) return NextResponse.json({ error: 'Primero arma el esquema.' }, { status: 400 })
        const r = await redactarExtras(f.brief, f.esquema, f.capitulos, o)
        await guardar(id, { extras: r.extras }, r.costo_usd)
        return NextResponse.json({ ok: true, costo_usd: r.costo_usd })
      }
      case 'ilustrar': {
        if (!f.esquema) return NextResponse.json({ error: 'Primero arma el esquema.' }, { status: 400 })
        if (o.maxUsd != null && COSTO_IMAGEN_USD > o.maxUsd * 1.5) return NextResponse.json({ error: 'El costo de la imagen pasa de lo que aceptaste.' }, { status: 400 })
        const r = await ilustrarCapitulo(f.brief, f.esquema, i, { agentId: u.id })
        const url = await subirImagenCapitulo(id, i, r.png)
        const caps = [...f.capitulos]; caps[i] = { ...caps[i], imagen_url: url }
        await guardar(id, { capitulos: caps }, r.costo_usd)
        return NextResponse.json({ ok: true, url, costo_usd: r.costo_usd })
      }
      case 'vista_previa': {
        const r = await vistaPrevia(f)
        return NextResponse.json({ pdf_base64: r.buffer.toString('base64'), paginas: r.paginas, avisos: r.avisos })
      }
      case 'generar': {
        const r = await generarArchivos(f)
        await guardar(id, { archivos: r.archivos, paginas: r.paginas, estado: 'listo' })
        return NextResponse.json({ ok: true, archivos: r.archivos, paginas: r.paginas, avisos: r.avisos, fuentes: libroDe(f).fuentes.length })
      }
      default: return NextResponse.json({ error: 'Acción desconocida' }, { status: 400 })
    }
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Error' }, { status: 500 })
  }
}
