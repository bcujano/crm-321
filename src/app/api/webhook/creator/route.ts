// CREATOR avisa que un diagnóstico pedido desde la página personal está listo (doc 35 §21). Clave de CREATOR (x-webhook-secret).
import { NextRequest, NextResponse } from 'next/server'
import { verifyWebhookSecret } from '@/lib/webhook-secreto'
import { recibirDiagnostico } from '@/lib/pagina/diagnostico-servidor'

export const maxDuration = 60

export async function POST(request: NextRequest) {
  if (!verifyWebhookSecret(request.headers.get('x-webhook-secret'))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const b = await request.json().catch(() => ({}))
  if (b.accion !== 'diagnostico_listo' || typeof b.ref !== 'string') return NextResponse.json({ error: 'Solicitud inválida' }, { status: 400 })
  try {
    return NextResponse.json(await recibirDiagnostico({ ...b, ok: b.ok === true }))
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Error' }, { status: 500 })
  }
}
