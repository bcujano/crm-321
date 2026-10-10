// Plantillas de WhatsApp de ventas (321 INMO): estado en Meta y dónde se usa cada una. Lectura directa de Meta; no cuesta nada.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { plantillasInmo, usoDePlantillas } from '@/lib/inmo-whatsapp'

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const [r, uso] = await Promise.all([plantillasInmo(), usoDePlantillas()])
  return NextResponse.json({ ...r, uso, editable: auth.isAdmin })
}
