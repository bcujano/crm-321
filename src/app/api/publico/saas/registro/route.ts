// Registro de una empresa nueva (autoservicio): crea su empresa y su usuario administrador y devuelve el paso de pago
// (aprobar en PayPal, o el enlace de cobro de PayPhone / transferencia). La cuenta queda «por pagar» hasta el primer pago confirmado.
// Trampa para bots (campo `sitio`), límite por IP y lista blanca de campos.
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { limitar } from '@/lib/limite-peticiones'
import { eventoRegistro, guardarAtribucion, sanearMedicion } from '@/lib/suscripciones/medicion'
import { mercadoDe } from '@/lib/suscripciones/mercado'
import { iniciarPago, leerPlan, registrarEmpresa } from '@/lib/suscripciones/servidor'
import { errorDelRegistro, type Periodo, type FormaSuscripcion } from '@/lib/suscripciones/reglas'

const t = (v: unknown, n: number) => String(v ?? '').trim().slice(0, n)

export async function POST(request: NextRequest) {
  const limite = limitar(request, 'saas-registro', 5, 30 * 60_000)
  if (limite) return limite
  const b = await request.json().catch(() => ({}))
  if (b.sitio) return NextResponse.json({ ok: true }) // bot: se finge éxito
  const datos = {
    empresa: t(b.empresa, 120), nombre: t(b.nombre, 120), email: t(b.email, 120), password: String(b.password ?? '').slice(0, 100), telefono: t(b.telefono, 30),
    plan: t(b.plan, 40), periodo: t(b.periodo, 10) as Periodo, forma: t(b.forma, 20) as FormaSuscripcion, consentimiento: b.consentimiento === true,
  }
  const db = getServiceClient()
  // Plan sin costo (demo): no hay período ni forma de pago que elegir.
  const mercado = mercadoDe(request.headers)
  const elegido = await leerPlan(db, datos.plan, mercado).catch(() => null)
  if (elegido && elegido.publicado && elegido.precio_mensual === 0) { datos.forma = 'gratis'; datos.periodo = 'mensual' }
  const error = errorDelRegistro(datos)
  if (error) return NextResponse.json({ error }, { status: 400 })
  try {
    const { empresaId, suscripcion, plan } = await registrarEmpresa(db, datos, mercado)
    // Medición de la publicidad: de qué anuncio llegó y aviso del registro a Meta (mismo event_id que el Pixel del navegador).
    const medicion = sanearMedicion(b.medicion), eventId = t(b.event_id, 80) || `reg-${empresaId}`
    await guardarAtribucion(db, empresaId, medicion, { plan: datos.plan, periodo: datos.periodo, forma: datos.forma, event_id: eventId })
    void eventoRegistro({ eventId, email: datos.email.toLowerCase(), telefono: datos.telefono, nombre: datos.nombre, plan: datos.plan, valor: plan.precio_mensual, a: medicion, ip: request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || null, ua: request.headers.get('user-agent') })
    if (datos.forma === 'gratis') return NextResponse.json({ ok: true, gratis: true, aviso: 'Tu demo está lista. Inicia sesión y empieza a probar.' })
    try {
      const paso = await iniciarPago(db, suscripcion, { plan, nombre: datos.nombre, email: datos.email.toLowerCase() })
      return NextResponse.json({ ok: true, paso })
    } catch (e) {
      // Quedó registrada pero no se pudo armar el pago (PayPal caído, etc.): puede entrar y pagar desde «Mi suscripción».
      console.error('[saas] iniciarPago', e)
      return NextResponse.json({ ok: true, paso: null, aviso: 'Tu cuenta quedó creada. Inicia sesión y paga desde «Mi suscripción».' })
    }
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'No se pudo registrar.' }, { status: 400 })
  }
}
