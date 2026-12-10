// Página pública de un cobro: /cobro/<token>. Es el enlace que Byron manda por WhatsApp (o que entrega la reserva del sitio).
// Al abrirla, si el cobro con tarjeta sigue por pagar, se le pregunta a PayPhone: quien vuelve de pagar ve su pago confirmado.
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { CheckCircle2, CreditCard, Landmark, ShieldCheck, MessageCircle } from 'lucide-react'
import { getServiceClient } from '@/lib/supabase'
import { getTransferencia, textoTransferencia, transferenciaLista } from '@/lib/academy/plantillas'
import { leerReserva, verificarCobro } from '@/lib/cobros/servidor'
import { ahorroDeConfig, condicionesDe, condicionesDeCobro, cuentaOferta, etiquetaPct, fraseDescuento } from '@/lib/oferta-reserva'
import { TIPOS_COBRO, usd, type Cobro } from '@/lib/cobros/reglas'
import { whatsappRedes } from '@/lib/empresa'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Tu pago', robots: { index: false, follow: false } }

const CARBON = '#23212c', CALENDULA = '#fcbd1c'

export default async function PaginaCobro({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ error?: string }> }) {
  const { token } = await params
  const { error } = await searchParams
  const db = getServiceClient()
  const { data } = await db.from('cobros').select('*').eq('token', token).maybeSingle()
  if (!data) notFound()
  let c = data as Cobro
  if (c.forma === 'payphone' && c.estado === 'pendiente' && c.intentos?.length) c = await verificarCobro(db, c)
  const marca = c.linea === 'aiuda' ? 'AiUDA · Byron Cujano' : '321 Soluciones Inmobiliarias'
  const reserva = c.tipo === 'reserva' ? await leerReserva(db) : null
  // Condiciones de oferta: las que guardó este cobro (quien reservó dentro del plazo las conserva) o, si no, la oferta vigente.
  const oferta = c.tipo === 'reserva' ? condicionesDeCobro(c) ?? (reserva?.abierta && reserva.promo ? condicionesDe(reserva.promo) : null) : null
  const tr = c.forma === 'transferencia' ? await getTransferencia() : null
  const precio = Number((c.detalle as { precio_congelado?: number }).precio_congelado) || 0
  const wa = `https://wa.me/${whatsappRedes()}?text=${encodeURIComponent(`Hola, tengo una pregunta sobre mi pago «${c.concepto}» (${c.referencia}).`)}`

  return (
    <main className="min-h-screen px-4 py-10" style={{ background: '#f6f5f1', color: CARBON }}>
      <div className="mx-auto max-w-md">
        <p className="text-xs tracking-[0.2em] uppercase opacity-60 mb-6">{marca}</p>
        <div className="rounded-2xl bg-white p-6 shadow-sm border border-black/5">
          <p className="text-sm opacity-70">{TIPOS_COBRO[c.tipo]}{c.cuota_n ? ` ${c.cuota_n} de ${c.cuotas_total}` : ''}</p>
          <h1 className="text-xl font-semibold mt-1 leading-snug">{c.concepto}</h1>
          <p className="text-4xl font-bold mt-4">{usd(c.monto)}</p>

          {c.estado === 'pagado' && (
            <div className="mt-6 rounded-xl bg-emerald-50 p-4 text-emerald-900 flex gap-3">
              <CheckCircle2 className="shrink-0" size={20} />
              <div><p className="font-medium">Pago recibido</p><p className="text-sm">{c.tipo === 'suscripcion' ? <>Gracias. Tu suscripción quedó al día. <a className="underline" href="/login">Entra a tu sistema</a>.</> : 'Gracias. Te escribimos por WhatsApp para el siguiente paso.'}</p></div>
            </div>
          )}
          {c.estado === 'reembolsado' && <p className="mt-6 rounded-xl bg-neutral-100 p-4 text-sm">Este pago fue reembolsado.</p>}
          {c.estado === 'cancelado' && <p className="mt-6 rounded-xl bg-neutral-100 p-4 text-sm">Este enlace ya no está activo. Escríbenos si necesitas uno nuevo.</p>}
          {c.estado === 'por_verificar' && <p className="mt-6 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">Recibimos el aviso de tu pago y lo estamos verificando. Te confirmamos por WhatsApp.</p>}

          {c.estado === 'pendiente' && c.tipo === 'reserva' && (oferta ? (
            // Oferta vigente (lib/oferta-reserva.ts): el texto aprobado va tal cual, con lo que vale la reserva al firmar.
            <div className="mt-6 rounded-xl p-4 text-sm" style={{ background: '#0b0a0f', color: '#fff' }}>
              <p className="text-xs tracking-[0.2em] uppercase" style={{ color: CALENDULA }}>{oferta.nombre}</p>
              {/* El descuento de SU proyecto, con los módulos que guardó la reserva; sin ellos, solo el «hasta» (regla C) */}
              {(() => { const a = ahorroDeConfig(oferta.descuentos, (c.detalle as { config?: unknown }).config); const k = a && precio > 0 ? cuentaOferta(precio, c.monto, a.conIva) : null; return k ? <>
                <p className="mt-2 text-lg font-semibold">Black Friday {etiquetaPct(a!.pcts)} · Ahorras {usd(a!.ahorro)} + IVA</p>
                <p className="mt-1 opacity-90">Precio total de tu proyecto: <s className="opacity-60">{usd(precio)}</s> <b>{usd(k.precioTotal)}</b>. Tu reserva de {usd(c.monto)} se descuenta completa al firmar: saldo {usd(k.saldo)}.</p>
              </> : <p className="mt-2 text-lg font-semibold">{fraseDescuento(oferta)} en tu proyecto. Tu reserva de {usd(c.monto)} se descuenta completa del total al firmar.</p> })()}
              <p className="mt-2 opacity-80">{oferta.texto_reserva}</p>
            </div>
          ) : (
            <ul className="mt-6 space-y-2 text-sm">
              {precio > 0 && <li className="flex gap-2"><ShieldCheck size={16} className="shrink-0 mt-0.5" style={{ color: CALENDULA }} />Congela el precio de tu configuración ({usd(precio)}) por {reserva?.dias || 30} días.</li>}
              {!precio && <li className="flex gap-2"><ShieldCheck size={16} className="shrink-0 mt-0.5" style={{ color: CALENDULA }} />Congela el precio de tu cotización por {reserva?.dias || 30} días.</li>}
              <li className="flex gap-2"><ShieldCheck size={16} className="shrink-0 mt-0.5" style={{ color: CALENDULA }} />Separa tu cupo de fabricación.</li>
              <li className="flex gap-2"><ShieldCheck size={16} className="shrink-0 mt-0.5" style={{ color: CALENDULA }} />Se descuenta del valor total al firmar.</li>
              {reserva?.reembolso && <li className="flex gap-2"><ShieldCheck size={16} className="shrink-0 mt-0.5" style={{ color: CALENDULA }} />{reserva.reembolso}</li>}
            </ul>
          ))}

          {c.estado === 'pendiente' && c.forma === 'payphone' && (
            <>
              {error && <p className="mt-6 text-sm text-red-700">No pudimos abrir el pago con tarjeta en este momento. Intenta de nuevo en unos minutos o escríbenos.</p>}
              <a href={`/api/publico/cobro/${c.token}`} className="mt-6 flex items-center justify-center gap-2 rounded-xl py-3.5 font-semibold" style={{ background: CALENDULA, color: CARBON }}>
                <CreditCard size={18} /> Pagar con tarjeta
              </a>
              <p className="mt-2 text-center text-xs opacity-60">Pago seguro con PayPhone. Débito o crédito.</p>
            </>
          )}
          {c.estado === 'pendiente' && c.forma === 'transferencia' && tr && transferenciaLista(tr) && (
            <div className="mt-6 rounded-xl border border-black/10 p-4 text-sm">
              <p className="font-medium flex items-center gap-2 mb-2"><Landmark size={16} /> Transferencia</p>
              <p>{textoTransferencia(tr)}</p>
              <p className="mt-2">Escribe esta referencia en la descripción: <strong>{c.referencia}</strong></p>
            </div>
          )}
        </div>
        <a href={wa} className="mt-4 flex items-center justify-center gap-2 text-sm opacity-80 hover:opacity-100"><MessageCircle size={16} /> ¿Dudas? Escríbenos por WhatsApp</a>
        <p className="mt-6 text-center text-[11px] opacity-50">Referencia {c.referencia}</p>
      </div>
    </main>
  )
}
