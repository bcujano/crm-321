// Guarda las respuestas del wizard y devuelve el diagnóstico (una cuenta sobre las respuestas, sin IA).
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { guardarDiagnostico } from '@/lib/academy/guardar-diagnostico'
import { limitar } from '@/lib/limite-peticiones'

const UUID = /^[0-9a-f-]{36}$/i

export async function POST(request: NextRequest) {
  const limite = limitar(request, 'academy-diag', 20, 60_000)
  if (limite) return limite
  const b = await request.json().catch(() => ({}))
  if (!UUID.test(String(b.lead_id || ''))) return NextResponse.json({ error: 'Solicitud inválida' }, { status: 400 })
  const db = getServiceClient()
  const { data: lead } = await db.from('academy_leads').select('id,curso_id,notas,created_at,nombre,telefono,email,fbp,fbc').eq('id', b.lead_id).single()
  if (!lead) return NextResponse.json({ error: 'No encontrado' }, { status: 404 })
  // Solo se aceptan respuestas dentro de las 48 h de la inscripción: el identificador no es una contraseña.
  if (Date.now() - new Date(lead.created_at).getTime() > 48 * 3600 * 1000) return NextResponse.json({ error: 'El enlace venció' }, { status: 403 })

  const r = await guardarDiagnostico(lead.id, b.respuestas || {}, 'landing')
  if (!r.ok) return NextResponse.json({ error: r.error }, { status: 400 })
  return NextResponse.json({ ok: true, resultado: r.resultado })
}
