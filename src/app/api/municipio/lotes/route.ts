// Buscador de lotes y predios del catastro municipal, con los filtros de un desarrollador.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { buscarPredios, consultarSRI, lotesReciclaje, parroquias } from '@/lib/municipio'

export const maxDuration = 60

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  try { return NextResponse.json(await parroquias()) }
  catch (e) { return NextResponse.json({ error: (e as Error).message }, { status: 502 }) }
}

export async function POST(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const b = await request.json()
  try {
    if (b.accion === 'sri') return NextResponse.json({ empresa: await consultarSRI(String(b.ruc || '')) })
    if (b.accion === 'reciclaje') return NextResponse.json(await lotesReciclaje(b))
    return NextResponse.json(await buscarPredios({ ...b, ocultar_personas: true }))
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 })
  }
}
