// Mapa de valores del suelo: mediana por zona y por parroquia, con la variación oficial entre bienios.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { mapaSuelo } from '@/lib/municipio'

export const maxDuration = 120

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  try { return NextResponse.json(await mapaSuelo()) }
  catch (e) { return NextResponse.json({ error: `El servicio del Municipio no respondió: ${(e as Error).message}` }, { status: 502 }) }
}
