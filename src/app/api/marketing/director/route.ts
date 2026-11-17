// Director de marketing: los informes semanales por marca (lo medido y lo decidido) y las acciones sobre cada decisión (deshacer, aprobar,
// descartar, marcar hecha). Leer: con sesión. Cambiar o correr: solo dirección (superadmin). Lógica en src/lib/marketing/director.ts.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { clienteDe } from '@/lib/cliente-empresa'
import { cambiarDecision, correrDirector } from '@/lib/marketing/director'

export const maxDuration = 300

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'Inicia sesión' }, { status: 401 })
  const db = await clienteDe(auth)
  const { data, error } = await db.from('director_informes').select('id,marca_id,marca,semana,datos,decisiones,enviado_at,created_at').order('semana', { ascending: false }).limit(24)
  if (error) return NextResponse.json({ informes: [], falta_sql: /director_informes/.test(error.message) || error.code === '42P01' })
  return NextResponse.json({ informes: data || [], puede: auth.agent.role === 'superadmin' })
}

export async function POST(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (auth?.agent.role !== 'superadmin') return NextResponse.json({ error: 'Solo dirección' }, { status: 403 })
  const db = await clienteDe(auth)
  const b = await request.json().catch(() => ({}))
  try {
    if (b.accion === 'correr') return NextResponse.json({ ok: true, informes: (await correrDirector(db)).length })
    if (['deshacer', 'aprobar', 'descartar', 'hecha'].includes(b.accion)) return NextResponse.json({ ok: true, decision: await cambiarDecision(db, String(b.informe_id), Number(b.idx), b.accion) })
    return NextResponse.json({ error: 'Acción desconocida' }, { status: 400 })
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 })
  }
}
