// Panel de Control → Ejecución → Embudo de conversaciones: el de ahora (cuenta en vivo) y la foto guardada de las 18:00 de hace 7 días.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { clienteDe } from '@/lib/cliente-empresa'
import { fotoDeHace } from '@/lib/copiloto'
import { leerEmbudoDiario } from '@/lib/marketing/embudo-diario-servidor'
import { leerPorIntencion } from '@/lib/marketing/por-intencion-servidor'
import type { EmbudoDiario } from '@/lib/marketing/embudo-diario'

export const maxDuration = 60

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth?.isAdmin) return NextResponse.json({ error: 'Solo un administrador' }, { status: 403 })
  try {
    const db = await clienteDe(auth)
    const [hoy, semana, intenciones] = await Promise.all([leerEmbudoDiario(db), fotoDeHace(db, 'embudo_diario', 7).catch(() => null), leerPorIntencion(db).catch(() => null)])
    return NextResponse.json({ hoy, intenciones, semana_pasada: semana as { fecha: string; datos: EmbudoDiario } | null, calculado: new Date().toISOString() })
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 })
  }
}
