import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { cursosVisibles, sinAcceso, sinEconomia, verifyAcademyAuth } from '@/lib/academy/auth'
import { completar } from '@/lib/academy/servidor'
import { payphoneConfigurado } from '@/lib/academy/payphone'
import { verificarPublicacion } from '@/lib/academy/servidor'
import type { Curso } from '@/lib/academy/tipos'
import { refrescarPrecios } from '@/lib/precios/servidor'

type Ctx = { params: Promise<{ id: string }> }

// Campos del curso que se pueden editar desde el editor.
const EDITABLES = ['titulo', 'tema', 'estilo', 'duracion_horas', 'sesiones', 'modalidad', 'lugar', 'cupo', 'nivel', 'perfil_asistente', 'objetivo',
  'dicta_marca', 'dicta_nombre', 'facilitador_ids', 'auspiciantes', 'malla', 'contenido', 'landing', 'wizard', 'anuncio', 'wa_mensaje',
  'objetivo_negocio', 'meta_negocio', 'recargo_tarjeta_pct', 'organizacion_id']

export async function GET(request: NextRequest, { params }: Ctx) {
  const u = await verifyAcademyAuth(request)
  if (!u) return sinAcceso()
  const { id } = await params
  const visibles = await cursosVisibles(u)
  if (visibles !== 'todos' && !visibles.includes(id)) return sinAcceso(403)
  const { data: curso } = await getServiceClient().from('academy_cursos').select('*').eq('id', id).single()
  if (!curso) return NextResponse.json({ error: 'No encontrado' }, { status: 404 })
  const c = await completar(curso as Curso)
  const verificacion = verificarPublicacion(c, payphoneConfigurado())
  if (!u.esAdmin) c.curso.token_vista_previa = ''
  c.curso = sinEconomia(c.curso, u)
  return NextResponse.json({ ...c, verificacion, payphone_auto: payphoneConfigurado() })
}

export async function PATCH(request: NextRequest, { params }: Ctx) {
  const u = await verifyAcademyAuth(request)
  if (!u) return sinAcceso()
  if (!u.esAdmin) return sinAcceso(403)
  const { id } = await params
  const b = await request.json().catch(() => ({}))
  const db = getServiceClient()
  const cambios: Record<string, unknown> = { updated_at: new Date().toISOString() }
  // Solo se guardan las columnas que existen: si todavía no se aplicó el SQL 044, el resto del curso se guarda igual.
  const { data: fila } = await db.from('academy_cursos').select('*').eq('id', id).single()
  for (const k of EDITABLES) if (b[k] !== undefined && fila && k in fila) cambios[k] = b[k]
  if (b.organizacion_id === '') cambios.organizacion_id = null
  if (cambios.titulo !== undefined && !String(cambios.titulo).trim()) return NextResponse.json({ error: 'El título no puede estar vacío' }, { status: 400 })
  const { error } = await db.from('academy_cursos').update(cambios).eq('id', id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  // Etapas de precio y fechas: se reemplazan en bloque (el editor manda la lista completa).
  if (Array.isArray(b.precios)) {
    const filas = b.precios.map((p: Record<string, unknown>, i: number) => ({
      ...(p.id ? { id: p.id } : {}), curso_id: id, nombre: String(p.nombre || `Etapa ${i + 1}`).slice(0, 60), orden: i,
      precio: Number(p.precio) || 0, precio_lista: p.precio_lista === '' || p.precio_lista == null ? null : Number(p.precio_lista),
      iva_pct: Number(p.iva_pct) || 0, desde: p.desde || null, hasta: p.hasta || null,
      cupo_etapa: p.cupo_etapa === '' || p.cupo_etapa == null ? null : Number(p.cupo_etapa), link_pago: String(p.link_pago || '').trim() || null, activo: p.activo !== false,
    }))
    const conservar = filas.filter((f: { id?: string }) => f.id).map((f: { id?: string }) => f.id as string)
    const { data: actuales } = await db.from('academy_precios').select('id').eq('curso_id', id)
    const borrar = (actuales || []).map((a) => a.id).filter((x) => !conservar.includes(x))
    if (borrar.length) await db.from('academy_precios').delete().in('id', borrar)
    if (filas.length) { const { error: e2 } = await db.from('academy_precios').upsert(filas); if (e2) return NextResponse.json({ error: e2.message }, { status: 500 }) }
    refrescarPrecios()
  }
  if (Array.isArray(b.fechas)) {
    const filas = b.fechas.filter((f: Record<string, unknown>) => f.inicio).map((f: Record<string, unknown>) => ({
      ...(f.id ? { id: f.id } : {}), curso_id: id, inicio: f.inicio, fin: f.fin || null, lugar: f.lugar || null, cupo: f.cupo === '' || f.cupo == null ? null : Number(f.cupo),
    }))
    const conservar = filas.filter((f: { id?: string }) => f.id).map((f: { id?: string }) => f.id as string)
    const { data: actuales } = await db.from('academy_fechas').select('id').eq('curso_id', id)
    const borrar = (actuales || []).map((a) => a.id).filter((x) => !conservar.includes(x))
    if (borrar.length) await db.from('academy_fechas').delete().in('id', borrar)
    if (filas.length) { const { error: e3 } = await db.from('academy_fechas').upsert(filas); if (e3) return NextResponse.json({ error: e3.message }, { status: 500 }) }
  }
  const { data: curso } = await db.from('academy_cursos').select('*').eq('id', id).single()
  const c = await completar(curso as Curso)
  return NextResponse.json({ ...c, verificacion: verificarPublicacion(c, payphoneConfigurado()), payphone_auto: payphoneConfigurado() })
}

export async function DELETE(request: NextRequest, { params }: Ctx) {
  const u = await verifyAcademyAuth(request)
  if (!u) return sinAcceso()
  if (!u.esAdmin) return sinAcceso(403)
  const { id } = await params
  const db = getServiceClient()
  const { data: c } = await db.from('academy_cursos').select('id').eq('id', id).single()
  if (!c) return NextResponse.json({ error: 'No encontrado' }, { status: 404 })
  // Lo único que protege un curso: tener pagos confirmados o asistentes (hay dinero y certificados de por medio). Ahí se archiva.
  const { count: pagadas } = await db.from('academy_inscripciones').select('id', { count: 'exact', head: true }).eq('curso_id', id).in('estado', ['pagada', 'asistio', 'no_asistio'])
  if (pagadas) return NextResponse.json({ error: `Este curso tiene ${pagadas} pago(s) confirmado(s). No se borra: archívalo para conservar el registro.` }, { status: 409 })
  // Las inscripciones sin pago se van con el curso; las personas se conservan (quedan sin curso).
  const { data: ins } = await db.from('academy_inscripciones').select('id').eq('curso_id', id)
  const insIds = (ins || []).map((x) => x.id)
  if (insIds.length) await db.from('academy_pagos').delete().in('inscripcion_id', insIds)
  await db.from('academy_inscripciones').delete().eq('curso_id', id)
  await db.from('academy_leads').update({ curso_id: null }).eq('curso_id', id)
  const { error } = await db.from('academy_cursos').delete().eq('id', id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true })
}
