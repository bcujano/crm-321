// Panel «Aprendizaje»: informes diarios con sus propuestas y las reglas del agente. Aprobar una propuesta de regla la activa; las reglas se pueden apagar.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { getServiceClient } from '@/lib/supabase'
import { analizarYGuardar } from '@/lib/aprendizaje'
import { clienteDe } from '@/lib/cliente-empresa'

export const maxDuration = 120
const SIN_TABLA = (e: { code?: string; message?: string } | null) => !!e && (e.code === '42P01' || /does not exist|schema cache/i.test(e.message || ''))

export async function GET(request: NextRequest) {
  if (!(await verifyAuth(request))) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const db = getServiceClient()
  const [a, b] = await Promise.all([db.from('mejoras_diarias').select('*').order('fecha', { ascending: false }).limit(30), db.from('agente_reglas').select('*').order('created_at', { ascending: false }).limit(60)])
  return NextResponse.json({ sin_tabla: SIN_TABLA(a.error) || SIN_TABLA(b.error), informes: a.data || [], reglas: b.data || [] })
}

export async function POST(request: NextRequest) {
  const u = await verifyAuth(request)
  if (!u) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  if (!u.isAdmin) return NextResponse.json({ error: 'Solo un administrador.' }, { status: 403 })
  const b = await request.json().catch(() => ({}))
  const db = await clienteDe(u)
  if (b.accion === 'analizar') return NextResponse.json(await analizarYGuardar())
  if (b.accion === 'regla_activa') { const { error } = await db.from('agente_reglas').update({ activa: !!b.activa }).eq('id', String(b.id)); return error ? NextResponse.json({ error: error.message }, { status: 400 }) : NextResponse.json({ ok: true }) }
  if (b.accion === 'regla_nueva') {
    const texto = String(b.texto || '').trim().slice(0, 600); if (texto.length < 10) return NextResponse.json({ error: 'Escribe la regla.' }, { status: 400 })
    const { error } = await db.from('agente_reglas').insert({ texto, activa: true, origen: 'manual' }); return error ? NextResponse.json({ error: error.message }, { status: 400 }) : NextResponse.json({ ok: true })
  }
  if (b.accion === 'propuesta') {
    // Aprobar o rechazar una propuesta de un informe. Aprobar una regla del agente la activa al instante.
    const { data: inf } = await db.from('mejoras_diarias').select('propuestas,fecha').eq('id', String(b.informe_id)).maybeSingle()
    if (!inf) return NextResponse.json({ error: 'Informe no encontrado.' }, { status: 404 })
    const props = (inf.propuestas as { id: string; tipo: string; propuesta: string; evidencia: string; estado: string }[]).map((p) => (p.id === b.id ? { ...p, estado: b.estado === 'aprobar' ? 'aplicada' : 'rechazada' } : p))
    const p = (inf.propuestas as { id: string; tipo: string; propuesta: string; evidencia: string }[]).find((x) => x.id === b.id)
    if (b.estado === 'aprobar' && p?.tipo === 'regla_agente') await db.from('agente_reglas').insert({ texto: p.propuesta, activa: true, origen: 'ia_aprobada', evidencia: p.evidencia, fecha_informe: inf.fecha })
    const { error } = await db.from('mejoras_diarias').update({ propuestas: props }).eq('id', String(b.informe_id))
    return error ? NextResponse.json({ error: error.message }, { status: 400 }) : NextResponse.json({ ok: true })
  }
  return NextResponse.json({ error: 'Acción desconocida' }, { status: 400 })
}
