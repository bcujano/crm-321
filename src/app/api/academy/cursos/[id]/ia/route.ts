// Asistente de IA del curso. Siempre se puede pedir primero `estimar` (cuánto costaría) y luego generar con `max_usd`,
// el costo que el administrador aceptó: si el trabajo cuesta más, no se hace.
//  · malla y contenido devuelven una propuesta que el editor acepta o corrige (no guardan nada solos).
//  · presentación, manuales y tarjetas se guardan como material del curso (para no perder lo pagado) y se pueden editar.
//  · estilo mira una pieza de la biblioteca y sugiere estilo y colores.
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { sinAcceso, verifyAcademyAuth } from '@/lib/academy/auth'
import { estimar, generarContenido, generarMalla, generarManual, generarPresentacion, generarTarjetas, materialBase, sugerirEstilo, type AccionIA, type NivelModelo, type ParametrosCurso } from '@/lib/academy/ia'
import { fechaLarga } from '@/lib/academy/servidor'
import type { Curso, Modulo } from '@/lib/academy/tipos'

export const maxDuration = 180

const ACCIONES: AccionIA[] = ['malla', 'contenido', 'presentacion', 'manual_instructor', 'manual_alumno', 'tarjetas', 'estilo']

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const u = await verifyAcademyAuth(request)
  if (!u) return sinAcceso()
  if (!u.esAdmin) return sinAcceso(403)
  const { id } = await params
  const b = await request.json().catch(() => ({}))
  const accion = String(b.accion || '') as AccionIA | 'estimar'
  const objetivo: AccionIA | null = accion === 'estimar' ? (ACCIONES.includes(b.para) ? b.para : null) : (ACCIONES.includes(accion as AccionIA) ? (accion as AccionIA) : null)
  if (!objetivo) return NextResponse.json({ error: 'Acción inválida' }, { status: 400 })
  const modelo: NivelModelo = b.modelo === 'premium' ? 'premium' : 'economico'

  const db = getServiceClient()
  const { data: c } = await db.from('academy_cursos').select('*').eq('id', id).single()
  if (!c) return NextResponse.json({ error: 'No encontrado' }, { status: 404 })
  const curso = c as Curso

  // Speaker y fecha, para que los materiales digan quién y cuándo
  let speaker: string | null = null
  if (curso.facilitador_ids?.length) {
    const { data: f } = await db.from('academy_facilitadores').select('nombre').in('id', curso.facilitador_ids).limit(1)
    speaker = f?.[0]?.nombre || null
  }
  const { data: fechas } = await db.from('academy_fechas').select('inicio,fin').eq('curso_id', id).order('inicio').limit(1)
  const fecha = fechas?.[0] ? `${fechaLarga(fechas[0].inicio)}${fechas[0].fin ? ` al ${fechaLarga(fechas[0].fin)}` : ''}` : null

  const p: ParametrosCurso = {
    tema: b.tema || curso.tema || curso.titulo, duracion_horas: Number(b.duracion_horas ?? curso.duracion_horas) || 0, sesiones: Number(b.sesiones ?? curso.sesiones) || 1,
    modalidad: b.modalidad || curso.modalidad, asistentes: Number(b.asistentes ?? curso.cupo) || null, nivel: b.nivel ?? curso.nivel, perfil: b.perfil ?? curso.perfil_asistente,
    objetivo: b.objetivo ?? curso.objetivo, enfoque: b.enfoque || null, dicta: curso.dicta_nombre || 'AiUDA', lugar: curso.lugar,
  }
  const necesitaMalla = ['contenido', 'presentacion', 'manual_instructor', 'manual_alumno', 'tarjetas'].includes(objetivo)
  const malla: Modulo[] = Array.isArray(b.malla) && b.malla.length ? b.malla : curso.malla
  if (objetivo !== 'estilo' && !p.duracion_horas) return NextResponse.json({ error: 'Define primero la duración en horas del curso.' }, { status: 400 })
  if (necesitaMalla && !malla?.length) return NextResponse.json({ error: 'Genera o escribe primero la malla del curso.' }, { status: 400 })

  const base = materialBase({ ...curso, malla }, speaker, fecha)
  const caracteres = objetivo === 'malla' ? 700 + (b.enfoque ? String(b.enfoque).length : 0) : objetivo === 'contenido' ? 900 + JSON.stringify(malla).length : objetivo === 'estilo' ? 200 : base.caracteres

  try {
    if (accion === 'estimar') return NextResponse.json({ estimacion: { economico: await estimar(objetivo, 'economico', caracteres), premium: await estimar(objetivo, 'premium', caracteres) } })

    const o = { modelo, cursoId: id, agentId: u.id, maxUsd: b.max_usd != null ? Number(b.max_usd) : undefined }
    if (objetivo === 'malla') return NextResponse.json({ malla: await generarMalla(p, o) })
    if (objetivo === 'contenido') return NextResponse.json(await generarContenido(p, malla, o))
    if (objetivo === 'estilo') {
      const { data: m } = await db.from('academy_medios').select('url,tipo').eq('id', b.medio_id).single()
      if (!m || m.tipo !== 'imagen') return NextResponse.json({ error: 'Elige una imagen de la biblioteca.' }, { status: 400 })
      const url = /^https?:/.test(m.url) ? m.url : new URL(m.url, request.nextUrl.origin).toString()
      return NextResponse.json({ estilo: await sugerirEstilo(url, o) })
    }
    let contenido: unknown
    if (objetivo === 'presentacion') contenido = await generarPresentacion(base.texto, o)
    else if (objetivo === 'tarjetas') contenido = await generarTarjetas(base.texto, o, Math.round((Number(p.duracion_horas) || 0) * 60))
    else contenido = await generarManual(objetivo, base.texto, o)
    const { error } = await db.from('academy_materiales').upsert({ curso_id: id, tipo: objetivo, contenido, generado_con_ia: true, modelo: modelo, updated_by: u.id, updated_at: new Date().toISOString() }, { onConflict: 'curso_id,tipo' })
    if (error) throw new Error(error.message)
    return NextResponse.json({ ok: true, tipo: objetivo, contenido })
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'No se pudo generar' }, { status: 502 })
  }
}
