// Aviso de transferencia que llega al correo de la empresa (doc 35 §20). Lo manda n8n (Gmail → este webhook) con la clave de n8n.
// Cuerpo: { id, de, asunto, texto, autenticacion } — `autenticacion` es la primera cabecera Authentication-Results (la de Gmail).
import { NextRequest, NextResponse } from 'next/server'
import { verifyWebhookSecret } from '@/lib/webhook-secreto'
import { procesarAviso } from '@/lib/pagina/aviso-servidor'

export const maxDuration = 120

export async function POST(request: NextRequest) {
  if (verifyWebhookSecret(request.headers.get('x-webhook-secret')) !== 'n8n') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const b = await request.json().catch(() => ({}))
  const s = (v: unknown, max: number) => (typeof v === 'string' ? v : '').slice(0, max)
  const aviso = { id: s(b.id, 100), de: s(b.de, 300), asunto: s(b.asunto, 500), texto: s(b.texto, 20000), autenticacion: s(b.autenticacion, 4000) }
  if (!aviso.id || !aviso.de) return NextResponse.json({ error: 'Faltan id y remitente' }, { status: 400 })
  try {
    return NextResponse.json(await procesarAviso(aviso))
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Error' }, { status: 500 })
  }
}
