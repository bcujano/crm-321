// Vigía de precios a pedido (botón «Revisar ahora» de la Lista de precios). El diario corre en /api/cron/vigia.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { empresaDe } from '@/lib/empresa-sesion'
import { vigiaPrecios } from '@/lib/precios/vigia'

export const maxDuration = 60

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  return NextResponse.json(await vigiaPrecios(empresaDe(auth)))
}
