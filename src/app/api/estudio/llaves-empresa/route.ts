// Las APIs de IA de UNA empresa cliente, para el motor (postpro-321) mientras hace SU pieza en la nube: se piden en cada trabajo, viajan por TLS y no se guardan en la pieza.
// Solo con la llave de servicio (la misma que ya usa el motor). Nunca devuelve las de la plataforma: para 321 no hay nada que pedir.
import { NextRequest, NextResponse } from 'next/server'
import { esCron, igualSeguro } from '@/lib/auth-sistema'
import { esPlataforma, llavesDe } from '@/lib/ia-llaves'
import { limitar } from '@/lib/limite-peticiones'

/** Nombre de cada API como lo lee el motor (variables de entorno). */
export const VARIABLES_MOTOR: Record<string, string[]> = {
  openai: ['OPENAI_API_KEY'], anthropic: ['ANTHROPIC_API_KEY'], google: ['GOOGLE_AI_API_KEY', 'GEMINI_API_KEY'],
  elevenlabs: ['ELEVENLABS_API_KEY'], groq: ['GROQ_API_KEY'], xai: ['XAI_API_KEY'],
}

export async function POST(request: NextRequest) {
  const llave = request.headers.get('x-service-key')
  const bearer = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '')
  if (!igualSeguro(llave, process.env.SUPABASE_SERVICE_ROLE_KEY) && !esCron(bearer)) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const limite = limitar(request, 'estudio-llaves-empresa', 120, 60_000)
  if (limite) return limite
  const b = await request.json().catch(() => ({}))
  const empresaId = String(b.empresa_id || '')
  if (!/^[0-9a-f-]{36}$/i.test(empresaId) || esPlataforma(empresaId)) return NextResponse.json({ error: 'Empresa no válida' }, { status: 400 })
  const propias = await llavesDe(empresaId)
  const llaves: Record<string, string> = {}
  for (const [proveedor, valor] of Object.entries(propias)) if (valor) for (const v of VARIABLES_MOTOR[proveedor] || []) llaves[v] = valor
  return NextResponse.json({ llaves })
}
