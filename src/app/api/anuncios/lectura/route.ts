// Marketing → Publicidad → Lectura diaria. GET: la lectura guardada de hoy y los 7 días anteriores (rutinas_informes, SQL 111).
// POST: un administrador la vuelve a leer ahora (solo lectura en Meta; guarda la foto del día).
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { clienteDe } from '@/lib/cliente-empresa'
import { leerPauta } from '@/lib/lectura-anuncios'
import { guardarFoto } from '@/lib/copiloto'

export const maxDuration = 120

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth?.isAdmin) return NextResponse.json({ error: 'Solo un administrador' }, { status: 403 })
  const db = await clienteDe(auth)
  const { data, error } = await db.from('rutinas_informes').select('fecha,datos,updated_at').eq('rutina', 'lectura_anuncios').order('fecha', { ascending: false }).limit(8)
  if (error) return NextResponse.json({ dias: [], falta_sql: true })
  return NextResponse.json({ dias: data || [] })
}

export async function POST(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth?.isAdmin) return NextResponse.json({ error: 'Solo un administrador' }, { status: 403 })
  try {
    const lectura = await leerPauta()
    const g = await guardarFoto(await clienteDe(auth), 'lectura_anuncios', lectura)
    return NextResponse.json({ lectura, guardada: g.ok })
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 })
  }
}
