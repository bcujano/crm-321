// Opciones de los formularios de pedido de la página personal (parroquias con valor del suelo publicado).
import { NextResponse } from 'next/server'
import { parroquias } from '@/lib/municipio'

export async function GET() {
  try {
    const p = await parroquias()
    return NextResponse.json({ parroquias: p.parroquias }, { headers: { 'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=86400' } })
  } catch {
    return NextResponse.json({ parroquias: [], error: 'El Municipio no respondió. Intenta en un momento.' }, { status: 502 })
  }
}
