// Rendimiento de los seguimientos: ¿llegan?, ¿responden?, ¿qué falta para poder decidir? Solo administradores (es de dirección).
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { calcularRendimiento } from '@/lib/rendimiento-seguimientos'

export const maxDuration = 30

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth?.isAdmin) return NextResponse.json({ error: 'Solo administradores' }, { status: 403 })
  return NextResponse.json(await calcularRendimiento())
}
