// Un aliado registra a un cliente que refiere (landing /aliados). La lógica y la regla «el primero que lo registra» viven en lib/aliados.ts.
import { NextRequest, NextResponse } from 'next/server'
import { limitar } from '@/lib/limite-peticiones'
import { registrarReferido } from '@/lib/aliados'

export async function POST(request: NextRequest) {
  const limite = limitar(request, 'aliados-referido', 10, 10 * 60_000)
  if (limite) return limite
  const r = await registrarReferido(await request.json().catch(() => ({})))
  return NextResponse.json(r.json, { status: r.status })
}
