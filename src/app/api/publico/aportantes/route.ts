// Contacto desde la landing /aportantes (botón de WhatsApp): registra al dueño de terreno en el CRM y devuelve el enlace de WhatsApp
// con el mensaje ya escrito. La lógica vive en lib/aportantes-lead.ts (la comparte con la precalificación).
import { NextRequest, NextResponse } from 'next/server'
import { limitar } from '@/lib/limite-peticiones'
import { registrarAportante } from '@/lib/aportantes-lead'

export async function POST(request: NextRequest) {
  const limite = limitar(request, 'aportantes-lead', 6, 10 * 60_000)
  if (limite) return limite
  const b = await request.json().catch(() => ({}))
  const r = await registrarAportante(request, b)
  return NextResponse.json(r.json, { status: r.status })
}
