// Modelo de viralidad (cada lunes, vercel.json): se reentrena solo con las métricas reales de la semana y guarda su validación
// (lib/marketing/modelo-viral.ts, docs/50-clipping-y-yapping.md §7). Sin Claude: es código del CRM.
import { esCron } from '@/lib/auth-sistema'
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { clienteDeOServicio } from '@/lib/cliente-empresa'
import { reentrenar } from '@/lib/marketing/modelo-viral-datos'

export const maxDuration = 300

export async function GET(request: NextRequest) {
  const bearer = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '')
  const ok = esCron(bearer) || (await verifyAuth(request))?.agent.role === 'superadmin'
  if (!ok) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  // Sin sesión de empresa: lee las métricas de las cuentas de las marcas con el cliente de servicio (igual que el cron de métricas)
  const m = await reentrenar(await clienteDeOServicio(null))
  return NextResponse.json({ entrenado_at: m.entrenado_at, piezas: m.piezas,
    objetivos: Object.fromEntries(Object.entries(m.objetivos).map(([k, v]) => [k, { n: v!.n, usar: v!.validacion.usar, motivo: v!.validacion.motivo }])) })
}
