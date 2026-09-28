// D3 · Histórico del suelo 2017-2025 con los puntos de investigación del Municipio (lib/municipio-historico.ts).
// Las cinco rondas son históricas y no cambian: el cálculo se guarda 7 días en la caché de Vercel y no
// escribe nada en la base (Disk IO de Supabase).
import { NextRequest, NextResponse } from 'next/server'
import { unstable_cache } from 'next/cache'
import { verifyAuth } from '@/lib/auth-helpers'
import { calcularHistoricoSuelo } from '@/lib/municipio-historico'

export const maxDuration = 120

const historico = unstable_cache(calcularHistoricoSuelo, ['historico-suelo-v1'], { revalidate: 7 * 86400 })

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  try { return NextResponse.json(await historico()) }
  catch (e) { return NextResponse.json({ error: `El servicio del Municipio no respondió: ${(e as Error).message}` }, { status: 502 }) }
}
