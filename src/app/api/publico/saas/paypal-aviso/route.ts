// Avisos (webhook) de PayPal sobre suscripciones. Se verifica la firma con PayPal; sin PAYPAL_WEBHOOK_ID se rechaza todo.
// Cada aviso se procesa una sola vez (tabla suscripcion_eventos). Configura en PayPal: BILLING.SUBSCRIPTION.ACTIVATED / CANCELLED /
// SUSPENDED / EXPIRED y PAYMENT.SALE.COMPLETED apuntando a /api/publico/saas/paypal-aviso.
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { avisoPaypalValido } from '@/lib/suscripciones/paypal'
import { avisoReels } from '@/lib/pagina/plan-reels'
import { confirmarRetornoExtra, confirmarRetornoPaypal, paypalDejoDeCobrar, paypalDejoDeCobrarExtra, registrarPagoPaypal, registrarPagoPaypalExtra } from '@/lib/suscripciones/servidor'

export async function POST(request: NextRequest) {
  const texto = await request.text()
  let evento: { id?: string; event_type?: string; resource?: Record<string, unknown> }
  try { evento = JSON.parse(texto) } catch { return NextResponse.json({ error: 'JSON inválido' }, { status: 400 }) }
  if (!(await avisoPaypalValido(request.headers, evento))) return NextResponse.json({ error: 'Firma no válida' }, { status: 401 })
  const db = getServiceClient()
  const id = String(evento.id || '')
  if (!id) return NextResponse.json({ error: 'Sin id' }, { status: 400 })
  const { error: dup } = await db.from('suscripcion_eventos').insert({ id, tipo: String(evento.event_type || '').slice(0, 80) })
  if (dup) return NextResponse.json({ ok: true, repetido: true }) // ya procesado
  const r = evento.resource || {}
  try {
    // Plan mensual de reels de aiuda. INMO (no es una empresa del CRM): lo atiende su propio módulo.
    if (await avisoReels(evento)) return NextResponse.json({ ok: true })
    switch (evento.event_type) {
      case 'BILLING.SUBSCRIPTION.ACTIVATED': {
        const sus = String(r.custom_id || '')
        if (sus.startsWith('x:')) await confirmarRetornoExtra(db, sus.slice(2))
        else if (sus) await confirmarRetornoPaypal(db, sus)
        break
      }
      case 'PAYMENT.SALE.COMPLETED': {
        const monto = Number((r.amount as { total?: string } | undefined)?.total)
        if (r.billing_agreement_id && monto > 0) {
          const pago = { suscripcionPaypalId: String(r.billing_agreement_id), ventaId: String(r.id), monto }
          if (!(await registrarPagoPaypalExtra(db, pago))) await registrarPagoPaypal(db, pago)
        }
        break
      }
      case 'BILLING.SUBSCRIPTION.SUSPENDED': case 'BILLING.SUBSCRIPTION.PAYMENT.FAILED':
        { const pid = String(r.id || r.billing_agreement_id || ''); if (!(await paypalDejoDeCobrarExtra(db, pid, 'suspendida'))) await paypalDejoDeCobrar(db, pid, 'suspendida') } break
      case 'BILLING.SUBSCRIPTION.CANCELLED': case 'BILLING.SUBSCRIPTION.EXPIRED':
        { const pid = String(r.id || ''); if (!(await paypalDejoDeCobrarExtra(db, pid, 'cancelada'))) await paypalDejoDeCobrar(db, pid, 'cancelada') } break
    }
  } catch (e) {
    // Si falla, se borra el registro para que PayPal reintente el aviso.
    await db.from('suscripcion_eventos').delete().eq('id', id)
    console.error('[saas] aviso PayPal', evento.event_type, e)
    return NextResponse.json({ error: 'No se pudo procesar' }, { status: 500 })
  }
  return NextResponse.json({ ok: true })
}
