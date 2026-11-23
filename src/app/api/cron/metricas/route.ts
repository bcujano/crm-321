// Métricas de cada pieza (cada 6 h, vercel.json): reels, carruseles, imágenes e historias de las cuentas de las marcas → metricas_piezas (SQL 108).
// Cada 6 h para alcanzar a leer las historias mientras están vivas (24 h). Lógica en src/lib/marketing/metricas-piezas.ts.
import { esCron } from '@/lib/auth-sistema'
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { clienteDeOServicio } from '@/lib/cliente-empresa'
import { medirYGuardar } from '@/lib/marketing/metricas-piezas'

export const maxDuration = 300

export async function GET(request: NextRequest) {
  const bearer = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '')
  const ok = esCron(bearer) || (await verifyAuth(request))?.agent.role === 'superadmin'
  if (!ok) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  // Sin sesión de empresa: el cron mide las cuentas de las marcas con el cliente de servicio a propósito (igual que el radar diario)
  const r = await medirYGuardar(await clienteDeOServicio(null))
  return NextResponse.json(r)
}
