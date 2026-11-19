// Panel de Control → Ejecución: el tablero del copiloto en vivo (cuentas sobre el CRM) y la comparación con la foto de hace 7 días.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { clienteDe } from '@/lib/cliente-empresa'
import { fotoDeHace, leerTablero, tareasDelDia } from '@/lib/copiloto'

export const maxDuration = 60

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (auth?.agent.role !== 'superadmin') return NextResponse.json({ error: 'Solo el superadmin' }, { status: 403 })
  const db = await clienteDe(auth)
  try {
    const [hoy, semana] = await Promise.all([leerTablero(db), fotoDeHace(db, 'copiloto', 7)])
    return NextResponse.json({ hoy, tareas: tareasDelDia(hoy), semana_pasada: semana })
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 })
  }
}
