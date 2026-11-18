// Consulta de predio: toda la normativa y la ficha municipal de un lote.
// Cuatro formas de buscar, porque cada una sirve en un momento distinto:
//   coordenadas   → siempre funciona, es la más exacta
//   número de predio → el que sale en la carta del impuesto predial
//   clave catastral  → el código largo del plano y las escrituras
//   dirección        → por nombre de calle contra el callejero del Municipio
// Datos abiertos del Municipio de Quito. Costo: $0. No usa IA. La lógica vive en lib/predio-consulta.ts.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { consultarPredio } from '@/lib/predio-consulta'
import { puedeVerTitularNatural } from '@/lib/titular-catastro'

export const maxDuration = 60

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const { status, body } = await consultarPredio(new URL(request.url).searchParams, { verTitularNatural: puedeVerTitularNatural(auth) })
  return NextResponse.json(body, { status })
}
