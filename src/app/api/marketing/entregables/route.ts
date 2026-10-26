// Lista de entregables reales para el panel de reels (qué se manda a quien comente la palabra clave).
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { clienteDe } from '@/lib/cliente-empresa'
import { listarEntregables } from '@/lib/entregables'

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  return NextResponse.json({ entregables: await listarEntregables(await clienteDe(auth)) })
}
