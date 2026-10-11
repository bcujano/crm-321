import { NextRequest, NextResponse } from 'next/server'
import { hotmartConfigurado } from '@/lib/ebook/hotmart'
import { detectarYEmparejar } from '@/lib/ebook/hotmart-match'
import { leerVinculos, mesesAtras, sincronizarPublicacion } from '@/lib/ebook/hotmart-sync'

export const maxDuration = 120

// Diario (10:30 Ecuador): detecta lo nuevo que subiste a mano a Hotmart, lo empareja con tus ebooks y recalcula las ventas de los últimos 2 meses.
// Es la red de seguridad del webhook: si un aviso se pierde, esto lo corrige solo.
export async function GET(request: NextRequest) {
  const bearer = request.headers.get('authorization')?.replace('Bearer ', '')
  const cabecera = request.headers.get('x-webhook-secret')
  const valido = (bearer && bearer === process.env.CRON_SECRET) || (cabecera && [process.env.N8N_WEBHOOK_SECRET, process.env.N8N_WEBHOOK_SECRET_NUEVO].includes(cabecera))
  if (!valido) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!hotmartConfigurado()) return NextResponse.json({ ok: true, omitido: 'Hotmart sin configurar' })
  try {
    const det = await detectarYEmparejar()
    const v = await leerVinculos(); let meses = 0
    for (const [id, x] of Object.entries(v)) { try { meses += (await sincronizarPublicacion(id, x.product_id, mesesAtras(2))).filter((m) => m.estado === 'guardado').length } catch { /* sigue con la siguiente */ } }
    return NextResponse.json({ ok: true, emparejados: det.emparejados.length, por_confirmar: det.por_confirmar.length, meses_sincronizados: meses })
  } catch (e) { return NextResponse.json({ ok: false, error: e instanceof Error ? e.message : 'Error' }, { status: 502 }) }
}
