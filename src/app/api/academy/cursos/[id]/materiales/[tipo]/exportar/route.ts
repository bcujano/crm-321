// Descarga de un material: presentación → .pptx, manuales → .docx, tarjetas → .pdf. Sale de lo guardado (con tus ediciones).
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { puedeVerMateriales, sinAcceso, verifyAcademyAuth } from '@/lib/academy/auth'
import { getMarca } from '@/lib/academy/servidor'
import { construirDocx, construirPdfTarjetas, construirPptx } from '@/lib/academy/exportar'
import type { Diapositiva, Tarjeta } from '@/lib/academy/tipos'

export const maxDuration = 60

async function logo(origin: string, url: string): Promise<{ data: string } | null> {
  try {
    const r = await fetch(/^https?:/.test(url) ? url : origin + url, { signal: AbortSignal.timeout(8000) })
    const tipo = r.headers.get('content-type') || ''
    if (!r.ok || !/png|jpe?g/.test(tipo)) return null
    return { data: `${tipo};base64,${Buffer.from(await r.arrayBuffer()).toString('base64')}` }
  } catch { return null }
}
const limpio = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase().slice(0, 50) || 'curso'

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string; tipo: string }> }) {
  const u = await verifyAcademyAuth(request)
  if (!u) return sinAcceso()
  const { id, tipo } = await params
  if (!(await puedeVerMateriales(u, id))) return sinAcceso(403)
  const db = getServiceClient()
  const [{ data: curso }, { data: mat }, marca] = await Promise.all([
    db.from('academy_cursos').select('titulo,estilo,landing').eq('id', id).single(),
    db.from('academy_materiales').select('contenido').eq('curso_id', id).eq('tipo', tipo).maybeSingle(),
    getMarca(),
  ])
  if (!curso || !mat) return NextResponse.json({ error: 'Todavía no hay este material. Genéralo primero.' }, { status: 404 })
  const origen = request.nextUrl.origin
  const acento = (curso.landing as { color_acento?: string })?.color_acento || marca.color_acento
  const m = { nombre: marca.nombre, color_acento: acento, color_primario: marca.color_primario, logo: await logo(origen, marca.logo_url) }
  const c = mat.contenido as Record<string, unknown>
  const archivo = limpio(curso.titulo)
  const cabeceras = (mime: string, nombre: string) => ({ 'Content-Type': mime, 'Content-Disposition': `attachment; filename="${nombre}"` })

  if (tipo === 'presentacion') {
    const buf = await construirPptx(curso.titulo, (c.diapositivas || []) as Diapositiva[], m, curso.estilo)
    return new NextResponse(new Uint8Array(buf), { headers: cabeceras('application/vnd.openxmlformats-officedocument.presentationml.presentation', `presentacion-${archivo}.pptx`) })
  }
  if (tipo === 'manual_instructor' || tipo === 'manual_alumno') {
    const buf = await construirDocx(curso.titulo, tipo === 'manual_instructor' ? 'Manual del instructor' : 'Manual del alumno', String(c.markdown || ''), m)
    return new NextResponse(new Uint8Array(buf), { headers: cabeceras('application/vnd.openxmlformats-officedocument.wordprocessingml.document', `${tipo === 'manual_instructor' ? 'manual-instructor' : 'manual-alumno'}-${archivo}.docx`) })
  }
  if (tipo === 'tarjetas') {
    const buf = construirPdfTarjetas(curso.titulo, (c.tarjetas || []) as Tarjeta[], m)
    return new NextResponse(new Uint8Array(buf), { headers: cabeceras('application/pdf', `tarjetas-${archivo}.pdf`) })
  }
  return NextResponse.json({ error: 'Tipo inválido' }, { status: 400 })
}
