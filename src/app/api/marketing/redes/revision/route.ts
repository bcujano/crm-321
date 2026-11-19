// Marketing → Respuestas en redes → Revisión: las calificaciones de los últimos 7 días y el último informe de la semana (rutinas_informes).
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { clienteDe } from '@/lib/cliente-empresa'

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth?.isAdmin) return NextResponse.json({ error: 'Solo administradores' }, { status: 403 })
  const db = await clienteDe(auth)
  const [dias, semana] = await Promise.all([
    db.from('rutinas_informes').select('fecha,datos,updated_at').eq('rutina', 'revision_redes').order('fecha', { ascending: false }).limit(7),
    db.from('rutinas_informes').select('fecha,datos').eq('rutina', 'revision_redes_semana').order('fecha', { ascending: false }).limit(1),
  ])
  if (dias.error) return NextResponse.json({ dias: [], semana: null, falta_sql: true })
  return NextResponse.json({ dias: dias.data || [], semana: semana.data?.[0] || null })
}
