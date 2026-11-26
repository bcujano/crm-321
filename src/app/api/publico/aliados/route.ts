// Registro de un aliado desde la landing /aliados (formulario y botón de WhatsApp). La lógica vive en lib/aliados.ts.
import { NextRequest, NextResponse } from 'next/server'
import { limitar } from '@/lib/limite-peticiones'
import { registrarAliado } from '@/lib/aliados'

export async function POST(request: NextRequest) {
  const limite = limitar(request, 'aliados-registro', 6, 10 * 60_000)
  if (limite) return limite
  const r = await registrarAliado(await request.json().catch(() => ({})))
  return NextResponse.json(r.json, { status: r.status })
}
