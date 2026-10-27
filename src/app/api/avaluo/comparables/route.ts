// Búsqueda automática de comparables para el avalúo. La lógica vive en `lib/avaluo-comparables.ts`
// (la usa también la estimación de valor de la página personal).
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { clienteDe } from '@/lib/cliente-empresa'
import { buscarComparables, ErrorComparables } from '@/lib/avaluo-comparables'

export const maxDuration = 300

export async function POST(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const b = await request.json()
  try {
    const db = await clienteDe(auth)
    return NextResponse.json(await buscarComparables({
      sector: String(b.sector || b.sujeto?.sector || ''),
      tipologia: String(b.tipologia || b.sujeto?.tipologia || 'departamento'),
      operacion: b.operacion === 'arriendo' ? 'arriendo' : 'venta',
      metros: Number(b.metros || b.sujeto?.metros_construccion || b.sujeto?.metros_terreno) || 0,
      segunda_vuelta: b.segunda_vuelta,
    }, { agentId: auth.agent.id, registrarUso: async (u) => db.from('ia_uso').insert({ ...u, agent_id: auth.agent.id }) }))
  } catch (e) {
    if (e instanceof ErrorComparables) return NextResponse.json({ error: e.message }, { status: e.estado })
    throw e
  }
}
