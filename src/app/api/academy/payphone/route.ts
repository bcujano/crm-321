// Notificación externa de PayPhone (solo pagos aprobados). La URL que se registra en PayPhone lleva ?k=<secreto>.
// La notificación no trae firma, así que antes de dar nada por pagado se consulta la venta a PayPhone
// y se compara el monto. Si no se puede verificar, queda «por verificar» y se avisa: nunca se marca pagado a ciegas.
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { consultarVenta, secretoNotificacionValido } from '@/lib/academy/payphone'
import { confirmarPago } from '@/lib/academy/pagos'
import { enviarWhatsApp } from '@/lib/notificar'
import { telefonoDireccion } from '@/lib/empresa'
import { confirmarCompra } from '@/lib/pagina/compras'
import { cobroPorReferencia, verificarCobro } from '@/lib/cobros/servidor'

const OK = { Response: true, ErrorCode: '000' }
// La entrega de una compra de la página personal genera un PDF con datos del Municipio: puede tardar.
export const maxDuration = 300 // la entrega puede generar una lista de 1000 lotes o buscar comparables

export async function POST(request: NextRequest) {
  if (!secretoNotificacionValido(new URL(request.url).searchParams.get('k'))) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const b = await request.json().catch(() => null)
  if (!b) return NextResponse.json({ Response: false, ErrorCode: '111' })
  const referencia = String(b.ClientTransactionId || b.clientTransactionId || '')
  const estado = Number(b.StatusCode ?? b.statusCode)
  const db = getServiceClient()
  const { data: pago } = await db.from('academy_pagos').select('*').eq('referencia', referencia).maybeSingle()
  if (!pago) {
    // Compras sueltas de la página personal (referencia «PG…»): mismo PayPhone, otra tabla.
    if (referencia.startsWith('PG')) await compraDePagina(referencia, estado, b)
    // Cobros del CRM (referencia «CB…», lib/cobros): se verifica con la consulta a PayPhone, nunca con la notificación sola.
    if (referencia.startsWith('CB') && estado === 3) await cobroDelCrm(referencia)
    return NextResponse.json(OK) // no es de Academy (la tienda puede cobrar otras cosas)
  }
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

/** Compra de la página personal: se verifica con PayPhone (estado y monto) antes de entregar. */
async function compraDePagina(referencia: string, estado: number, b: Record<string, unknown>) {
  const db = getServiceClient()
  const { data: c } = await db.from('pagina_compras').select('id,monto,estado,visitante_id').eq('referencia', referencia).maybeSingle()
  if (!c || ['pagado', 'entregado'].includes(c.estado)) return
  if (estado !== 3) {
    await db.from('pagina_compras').update({ estado: 'cancelado', respuesta: b }).eq('id', c.id)
    const { data: v } = await db.from('pagina_visitantes').select('lead_id').eq('id', c.visitante_id).maybeSingle()
    if (v?.lead_id) await db.from('lead_activities').insert({ lead_id: v.lead_id, type: 'nota', description: `PayPhone no completó el pago (ref. ${referencia}).` })
    return
  }
  const venta = await consultarVenta(referencia)
  if (venta && Number(venta.statusCode) === 3 && Number(venta.amount) === Math.round(Number(c.monto) * 100)) {
    await confirmarCompra(c.id, { pasarelaId: String(b.TransactionId ?? ''), respuesta: b })
    return
  }
  await db.from('pagina_compras').update({ estado: 'por_verificar', respuesta: { notificacion: b, consulta: venta } }).eq('id', c.id)
  void enviarWhatsApp(telefonoDireccion(), `⚠️ Página personal: PayPhone avisó un pago (${referencia}) que no pude verificar. Revísalo en PayPhone y márcalo en Mi página → Compras.`).catch(() => undefined)
}

/** Cobro del CRM (lead, cotización, reserva o acuerdo): `verificarCobro` consulta a PayPhone y registra la venta si cuadra el monto. */
async function cobroDelCrm(referencia: string) {
  const db = getServiceClient()
  const c = await cobroPorReferencia(db, referencia)
  if (!c || c.estado !== 'pendiente') return
  const r = await verificarCobro(db, c)
  if (r.estado === 'pagado') return
  await db.from('cobros').update({ estado: 'por_verificar' }).eq('id', c.id).eq('estado', 'pendiente')
  void enviarWhatsApp(telefonoDireccion(), `⚠️ Cobros: PayPhone avisó un pago (${referencia}) que no pude verificar. Revísalo en PayPhone y en la ficha del lead.`).catch(() => undefined)
}
