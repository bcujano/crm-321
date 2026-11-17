// Reserva de cargotectura desde el sitio (docs/47 §4): quien ya armó su configuración deja nombre y WhatsApp y recibe su enlace
// de pago. El monto lo pone SIEMPRE el servidor desde el Catálogo 321 (nunca el navegador). La fuente (utm) queda en el cobro para
// medir reservas y reembolsos por canal; los clics se miden con el rastreo de la página (lib/pagina/rastreo.ts).
//  GET  → si la reserva está disponible y su monto, días y regla de reembolso (para pintar el botón; sin ítem en el catálogo, no hay botón),
//         y la oferta vigente en `promo` (lib/oferta-reserva.ts; null sin oferta). Lo leen la página, el PDF, el sitio, cotiza.321 y el
//         agente de WhatsApp en n8n: los nombres de los campos están en docs/handoff/cargotectura.md (no cambiarlos sin avisar).
//         `bonos`: la lista única de bonos en dos capas (lib/bonos-cargotectura.ts): la permanente y, encima, la de la promo vigente.
//  POST → crea o actualiza el lead por teléfono y el cobro de reserva; devuelve el enlace /cobro/<token>.
import { extraerCodigo } from '@/lib/marketing/atribucion'
import { NextRequest, NextResponse } from 'next/server'
import { ahorroDeConfig, condicionesDe, etiquetaPct, paraPublico } from '@/lib/oferta-reserva'
import { listaBonos } from '@/lib/bonos-cargotectura'
import { getServiceClient } from '@/lib/supabase'
import { createActivity, upsertLeadByPhone } from '@/lib/leads-service'
import { limitar } from '@/lib/limite-peticiones'
import { avisarError, resumirError } from '@/lib/errores'
import { crearCobro, enlaceCobro, formasActivas, leerReserva } from '@/lib/cobros/servidor'
import { CODIGO_RESERVA, usd } from '@/lib/cobros/reglas'
import { redDe } from '@/lib/pagina/servidor'
import { extraerRefPersonal } from '@/lib/redes-lead'
import { unirTelefonoDeRedes } from '@/lib/redes-lead-servidor'

const t = (v: unknown, n: number) => String(v ?? '').trim().slice(0, n)

// cotiza.321archlab.com (otro dominio) la lee desde el navegador: solo lectura, sin datos personales.
const CORS = { 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store' }

export async function GET() {
  const r = await leerReserva().catch(() => null)
  const formas = await formasActivas()
  // La oferta se publica aunque el botón de pago no esté (el agente y el sitio la anuncian igual).
  // Sin tandas ni conteos: son internos (lib/oferta-reserva.ts → paraPublico).
  const promo = r?.promo ? paraPublico(r.promo) : null
  const ahora = new Date().toISOString()
  if (!r) return NextResponse.json({ disponible: false, promo_activa: false, promo: null, bonos: [], ahora }, { headers: CORS })
  // `disponible`: se puede pagar con tarjeta en línea (PayPhone). La reserva existe igual: con transferencia o por WhatsApp.
  // Fuera de la promo no hay reserva (`reservable` false: sin monto ni botón) y vale `condiciones` (60 % de anticipo, cotización de 30 días).
  if (!r.reservable) return NextResponse.json({ disponible: false, tarjeta: false, transferencia: false, reservable: false, monto: null, dias: null, reembolso: null, condiciones: r.condiciones, condiciones_detalle: r.condiciones_detalle, promo_activa: false, promo: null, bonos: listaBonos(r.bonos, null), ahora }, { headers: CORS })
  return NextResponse.json({ disponible: formas.includes('payphone'), tarjeta: formas.includes('payphone'), transferencia: true, reservable: true, monto: r.monto, dias: r.dias, reembolso: r.reembolso, condiciones: r.condiciones, condiciones_detalle: r.condiciones_detalle, promo_activa: r.abierta, promo, bonos: listaBonos(r.bonos, promo), ahora }, { headers: CORS })
}

export async function POST(request: NextRequest) {
  const limite = limitar(request, 'reserva-cargotectura', 5, 10 * 60_000)
  if (limite) return limite
  const b = await request.json().catch(() => ({}))
  if (b.sitio) return NextResponse.json({ ok: true }) // trampa para bots
  const nombre = t(b.nombre, 120), telefono = t(b.telefono, 20).replace(/[^\d+]/g, '')
  if (!nombre || telefono.replace(/\D/g, '').length < 7) return NextResponse.json({ error: 'Escribe tu nombre y un WhatsApp válido.' }, { status: 400 })
  if (!b.consentimiento) return NextResponse.json({ error: 'Necesitamos tu autorización para contactarte.' }, { status: 400 })
  const reserva = await leerReserva()
  if (!reserva || !reserva.reservable) return NextResponse.json({ error: 'La reserva en línea no está disponible ahora. Escríbenos por WhatsApp.' }, { status: 409 })

  const utm = (b.utm && typeof b.utm === 'object' ? b.utm : {}) as Record<string, string>
  // El mismo canal que guarda el rastreo de la visita (instagram, facebook, google, directo…): clics y reservas se comparan igual.
  const fuente = redDe(t(utm.utm_source, 40), t(b.referer, 300))
  const config = (b.config && typeof b.config === 'object' ? b.config : {}) as Record<string, unknown>

  const precio = Number(config.total) || Number(config.precio_con_iva) || null
  const proyecto = t(config.proyecto || config.unidades, 200) || 'Proyecto en contenedor'
  try {
    const db = getServiceClient()
    const { data: adm } = await db.from('agents').select('id').eq('active', true).in('role', ['superadmin', 'admin']).order('created_at', { ascending: true }).limit(1)
    // Quien llega desde un privado de Instagram o Facebook trae su referencia personal en utm_content: el teléfono se une a ese lead
    // de redes, así el cobro de la reserva cae en el mismo lead y se mide «comentario → reserva pagada» (sesión del agente, 2026-11-03).
    if (extraerRefPersonal(utm.utm_content)) await unirTelefonoDeRedes(telefono, String(utm.utm_content), db).catch(() => null)
    const { lead } = await upsertLeadByPhone({
      nombre, telefono, email: t(b.email, 120) || null, source: /instagram|\big\b/.test(fuente) ? 'instagram' : /facebook|\bfb\b|meta/.test(fuente) ? 'facebook' : 'sitio_web',
      service_type: 'cargotectura', servicio_detalle: proyecto, presupuesto_estimado: precio, presupuesto_origen: precio ? 'simulador' : null,
      stage: 'negociacion', temperature: 'caliente', agent_id: adm?.[0]?.id ?? undefined, pieza_codigo: extraerCodigo(utm.utm_content) ?? undefined, pieza_via: 'enlace',
      notas: [['Origen', 'Página de cargotectura · Reserva'], ['Proyecto', proyecto], ['Precio de su configuración', precio ? usd(precio) : '']].filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join('\n'),
    })
    const cobro = await crearCobro(db, {
      leadId: lead.id, linea: '321', tipo: 'reserva', concepto: `Reserva de cargotectura · ${proyecto}`.slice(0, 200), monto: reserva.monto, montoBase: reserva.monto,
      forma: 'payphone', codigoCatalogo: CODIGO_RESERVA, fuente,
      // La foto de la oferta queda con el cobro: quien reservó dentro del plazo conserva sus condiciones.
      detalle: { config, utm, precio_congelado: precio, dias: reserva.dias, sesion: t(b.sesion, 36) || null,
        promo: reserva.abierta && reserva.promo ? condicionesDe(reserva.promo) : null },
    }, { creadoPor: 'Sitio' })
    await createActivity({ lead_id: lead.id, type: 'nota', description: `Pidió reservar su cargotectura desde la página (${usd(reserva.monto)}, fuente ${fuente}).${precio ? ` Precio de su configuración: ${usd(precio)}.` : ''}${reserva.abierta && reserva.promo ? ((a) => a ? ` ${reserva.promo!.nombre} ${etiquetaPct(a.pcts)}: ahorra ${usd(a.ahorro)} + IVA.` : ` ${reserva.promo!.nombre}.`)(ahorroDeConfig(reserva.promo.descuentos, config)) : ''}`, metadata: { cobro_id: cobro.id, utm } }).catch(() => undefined)
    return NextResponse.json({ ok: true, url: enlaceCobro(cobro), pagar: `/api/publico/cobro/${cobro.token}` })
  } catch (e) {
    await avisarError(resumirError(e, '/api/publico/reserva', 'POST')).catch(() => undefined)
    return NextResponse.json({ error: 'No pudimos preparar tu reserva. Escríbenos por WhatsApp.' }, { status: 500 })
  }
}
