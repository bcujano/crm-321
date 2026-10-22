// Notificación externa de PayPhone (solo pagos aprobados). La URL que se registra en PayPhone lleva ?k=<secreto>.
// La notificación no trae firma, así que antes de dar nada por pagado se consulta la venta a PayPhone
// y se compara el monto. Si no se puede verificar, queda «por verificar» y se avisa: nunca se marca pagado a ciegas.
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { consultarVenta, secretoNotificacionValido } from '@/lib/academy/payphone'
import { confirmarPago } from '@/lib/academy/pagos'
import { enviarWhatsApp } from '@/lib/notificar'
import { telefonoDireccion } from '@/lib/empresa'

const OK = { Response: true, ErrorCode: '000' }

export async function POST(request: NextRequest) {
  if (!secretoNotificacionValido(new URL(request.url).searchParams.get('k'))) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const b = await request.json().catch(() => null)
  if (!b) return NextResponse.json({ Response: false, ErrorCode: '111' })
  const referencia = String(b.ClientTransactionId || b.clientTransactionId || '')
  const estado = Number(b.StatusCode ?? b.statusCode)
  const db = getServiceClient()
  const { data: pago } = await db.from('academy_pagos').select('*').eq('referencia', referencia).maybeSingle()
  if (!pago) return NextResponse.json(OK) // no es de Academy (la tienda puede cobrar otras cosas)
  if (estado !== 3) { await db.from('academy_pagos').update({ estado: 'cancelado', respuesta: b }).eq('id', pago.id); return NextResponse.json(OK) }
  if (pago.estado === 'pagado') return NextResponse.json(OK)

  const venta = await consultarVenta(referencia)
  const centavos = Math.round(Number(pago.monto) * 100)
  const aprobada = venta && Number(venta.statusCode) === 3 && Number(venta.amount) === centavos
  if (!aprobada) {
    await db.from('academy_pagos').update({ estado: 'por_verificar', respuesta: { notificacion: b, consulta: venta } }).eq('id', pago.id)
    void enviarWhatsApp(telefonoDireccion(), `⚠️ Academy: PayPhone avisó un pago (${referencia}) que no pude verificar. Revísalo en PayPhone y márcalo a mano en Academy.`).catch(() => undefined)
    return NextResponse.json(OK)
  }
  await confirmarPago(pago.inscripcion_id, { forma: 'payphone', monto: Number(pago.monto), referencia, payphoneId: String(b.TransactionId ?? ''), autorizacion: String(b.AuthorizationCode ?? ''), respuesta: b })
  return NextResponse.json(OK)
}
