'use client'

// Reserva de cargotectura (docs/47 §4, «Que la reserva se use de verdad»). Va justo después de la calculadora de /cargotectura.
// Junto al botón, la confianza que hace falta para pagar sin haber visto el producto: el precio cerrado de SU configuración,
// qué compra la reserva, quién construye, obras y planos, garantía, forma de pago y preguntas frecuentes. Al lado, el camino de
// quien todavía no reserva en frío: ver una obra o una videollamada con Byron (después de la llamada recibe el mismo enlace).
// El monto, los días y la regla de reembolso vienen del Catálogo 321 (GET /api/publico/reserva); sin ítem en el catálogo, no hay
// botón de reservar y solo queda la videollamada. Los clics se miden con el rastreo de la página; las reservas, en `cobros`.
import { useEffect, useState } from 'react'
import { ShieldCheck, CalendarClock, Hammer, Video, ArrowRight, Loader2, ChevronDown, CreditCard, Landmark } from 'lucide-react'
import { marcar } from '@/lib/pagina/rastreo'
import { cotizacionArmada } from '@/lib/cotizacion-cargotectura-pdf'
import { EMPRESA, whatsappRedes } from '@/lib/empresa'
import { DATOS } from '@/lib/calculadora-proyecto'
import { porEtapa, valorBono, type BonoListo } from '@/lib/bonos-cargotectura'
import { cuentaDeCotizacion, fraseDescuento, marcaOferta, promoVigente, textoTramos, type OfertaPublica } from '@/lib/oferta-reserva'
import { CuentaRegresiva, Cupos, CONDICIONES_HREF } from '@/components/proyectos/BlackFriday'
import Ayuda from '@/components/Ayuda'

const CARBON = '#23212c', CALENDULA = '#fcbd1c', PAPEL = '#f6f5f1'
const usd = (n: number) => '$' + n.toLocaleString('es-EC', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })

type Reserva = { disponible: boolean; tarjeta?: boolean; reservable?: boolean; monto?: number | null; dias?: number | null; reembolso?: string | null; condiciones?: string | null; promo?: OfertaPublica | null; bonos?: BonoListo[] }
// Los UTM de la visita los guarda el embudo de /cargotectura con esta clave (los primeros que trajo).
const utmGuardado = (): Record<string, string> => { try { return JSON.parse(localStorage.getItem('cargotectura_utm') || '{}') } catch { return {} } }

export default function ReservaCargotectura({ obrasHref = '#obras', planosHref, utm = {}, onPdf }: {
  /** Ancla o página con fotos y video de obras reales. */
  obrasHref?: string
  /** Ancla o PDF de planos de la configuración. Sin él no se muestra la tarjeta de planos. */
  planosHref?: string
  utm?: Record<string, string>
  /** Descarga el PDF de su cotización (lo da el embudo de la página). */
  onPdf?: () => void
}) {
  const [r, setR] = useState<Reserva | null>(null)
  const [d, setD] = useState(() => cotizacionArmada())
  const [form, setForm] = useState(false)
  // Un solo botón que despliega los dos medios de pago, tarjeta y transferencia (Byron, 2026-11-03, noche).
  const [menu, setMenu] = useState(false)
  const [transf, setTransf] = useState(false)
  const [f, setF] = useState({ nombre: '', telefono: '', consentimiento: false, sitio: '' })
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => { fetch('/api/publico/reserva').then((x) => x.json()).then(setR).catch(() => setR({ disponible: false })) }, [])
  // La calculadora guarda la última configuración; se relee al abrir el formulario por si cambió.
  useEffect(() => {
    const id = window.setInterval(() => setD(cotizacionArmada()), 1500)
    return () => window.clearInterval(id)
  }, [])

  // Reloj para apagar la oferta al vencer sin recargar (con la oferta, los días y el reembolso del servidor ya son los de la oferta;
  // al vencer, se vuelve a pedir la reserva y llegan los normales).
  const [ahora, setAhora] = useState<number | null>(null)
  useEffect(() => { setAhora(Date.now()); const id = window.setInterval(() => setAhora(Date.now()), 1000); return () => window.clearInterval(id) }, [])
  const vencida = !!r?.promo && ahora != null && !promoVigente(r.promo, ahora)
  useEffect(() => { if (vencida) fetch('/api/publico/reserva').then((x) => x.json()).then(setR).catch(() => undefined) }, [vencida])
  const promo = r?.promo && !vencida ? r.promo : null
  // Fuera de una promoción no hay reserva (Byron, 2026-11-11: «esta metodología solo por Black Friday; normalmente arrancamos con el
  // 60 % de anticipo y sin descuentos»; luego: «50.30.10.10 es lo correcto»): sin botón de reserva y con la condición normal
  // (lib/condiciones-cargotectura.ts, armada con la forma de pago única).
  const sinReserva = !!r && r.reservable === false
  const dias = r?.dias || 30
  // La lista única de bonos que trae el endpoint; la capa de promoción se descarta si la oferta ya venció en este navegador.
  const bonos = (r?.bonos || []).filter((b) => b.capa === 'permanente' || !!promo)
  const conReserva = bonos.filter((b) => b.etapa === 'reserva')
  const masAdelante = bonos.filter((b) => b.etapa === 'firma' || b.etapa === 'despues')
  // La cuenta honesta: el descuento de sus módulos, el precio total que de verdad paga y lo que falta después de la reserva.
  const bf = promo && d ? cuentaDeCotizacion(promo, d) : null
  const k = bf?.k ?? null
  const detalle = d ? ` (${d.unidades}, ${d.m2} m², acabado ${d.acabado}, ${usd(d.total)})` : ''
  const waComprobante = `https://wa.me/${whatsappRedes()}?text=${encodeURIComponent(`Hola Byron, hice la transferencia de mi reserva de cargotectura${d ? ` (${d.unidades}, ${d.m2} m², acabado ${d.acabado}, ${usd(d.total)})` : ''}. Te envío el comprobante.`)}`
  const wa = `https://wa.me/${whatsappRedes()}?text=${encodeURIComponent(`Hola, quiero ver una obra o agendar una videollamada antes de ${sinReserva ? 'arrancar' : 'reservar'} mi cargotectura${detalle}.`)}`
  // La forma de pago única (calculadora-proyecto.json → pago): la misma de la tarjeta «Forma de pago», el PDF y la condición normal.
  const formaDePago = DATOS.pago.desembolsos.map((p, i) => `${p} % ${DATOS.pago.hitos[i].toLowerCase()}`).join(' · ')
  const waArrancar = `https://wa.me/${whatsappRedes()}?text=${encodeURIComponent(`Hola, quiero arrancar mi cargotectura${detalle}.`)}`

  const reservar = async () => {
    setEnviando(true); setError('')
    try {
      const res = await fetch('/api/publico/reserva', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...f, utm: Object.keys(utm).length ? utm : utmGuardado(), referer: document.referrer, config: d ? { total: d.total, subtotal: d.subtotal, iva: d.iva, modulos: d.lineas.map((l) => ({ m2: l.m2, monto: l.monto })), unidades: d.unidades, contenedores: d.contenedores, m2: d.m2, acabado: d.acabado, ciudad: d.ciudad, uso: d.uso, proyecto: `${d.unidades} · ${d.m2} m² · ${d.acabado}` } : {} }),
      })
      const j = await res.json()
      if (!res.ok) throw new Error(j.error || 'No pudimos preparar tu reserva.')
      marcar('pedido', 'reserva')
      window.location.href = j.pagar || j.url
    } catch (e) { setError(e instanceof Error ? e.message : 'No pudimos preparar tu reserva.'); setEnviando(false) }
  }

  const confianza = [
    // El foco es el servicio, no «hablar con el CEO» (Byron, 2026-11-11).
    { t: 'Te acompaña el equipo de 321', x: 'Diseño, fabricación en taller e instalación en tu terreno, con el avance de tu obra a la vista. Y después de la entrega, te ayudamos a lanzarla en Airbnb.' },
    { t: 'Obras reales', x: 'Fotos y video de proyectos terminados.', href: obrasHref, cta: 'Ver obras' },
    planosHref ? { t: 'Planos', x: 'La distribución de tu configuración.', href: planosHref, cta: 'Ver planos' } : null,
    d?.pago.garantia ? { t: 'Garantía', x: d.pago.garantia } : null,
    { t: 'Forma de pago', x: formaDePago },
  ].filter(Boolean) as { t: string; x: string; href?: string; cta?: string }[]

  const preguntas = sinReserva ? [
    ...(r?.condiciones ? [{ p: '¿Cómo arrancamos?', r: r.condiciones }] : []),
    { p: '¿Qué precio me respetan?', r: d ? `El de tu cotización de hoy: ${usd(d.total)}.${r?.condiciones ? ` ${r.condiciones}` : ''}` : 'El de la cotización que armes en la calculadora.' },
    ...(bonos.length ? [{ p: '¿Qué recibo además?', r: porEtapa(bonos).filter((x) => x.id !== 'antes').map((x) => `${x.titulo}:\n${x.bonos.map((b) => `· ${b.texto}${b.condicion ? ` (${b.condicion})` : ''}: ${valorBono(b)}`).join('\n')}`).join('\n\n') }] : []),
    { p: '¿Cómo pago?', r: `${formaDePago}.\nPor transferencia o con tarjeta de débito o crédito.\n${DATOS.pago.cuenta.banco} · ${DATOS.pago.cuenta.tipo} ${DATOS.pago.cuenta.numero}\n${DATOS.pago.cuenta.titular} · RUC ${DATOS.pago.cuenta.ruc}` },
    { p: '¿Puedo verlo antes?', r: `Sí: agenda una videollamada gratis con ${EMPRESA.directorNombre} o visita una obra.` },
  ] : [
    { p: '¿Qué pasa si al final no firmo?', r: r?.reembolso || 'Escríbenos antes de pagar y te explicamos la regla de reembolso por escrito.' },
    { p: '¿La reserva es un pago extra?', r: `No. Se descuenta completa del valor de tu proyecto al firmar.` },
    ...(promo ? [{ p: '¿Cuánto es el descuento?', r: `${fraseDescuento(promo)}: ${textoTramos(promo)}, sobre el precio de cada módulo con el transporte incluido. Reservando hasta el ${promo.termina_texto}.` }] : []),
    { p: '¿Qué precio me respetan?', r: promo ? `${d ? `El de tu configuración de hoy: ${usd(d.total)}. ` : ''}${promo.precio_siguiente}` : d ? `El de tu configuración de hoy: ${usd(d.total)}, durante ${dias} días.` : `El de la cotización que armes en la calculadora, durante ${dias} días.` },
    ...(bonos.length ? [{ p: '¿Qué recibo además?', r: porEtapa(bonos).filter((x) => x.id !== 'antes').map((x) => `${x.titulo}:\n${x.bonos.map((b) => `· ${b.texto}${b.condicion ? ` (${b.condicion})` : ''}${b.capa === 'promocion' && b.promo ? ` · ${marcaOferta(b.promo)}` : ''}: ${valorBono(b)}`).join('\n')}`).join('\n\n') }] : []),
    ...(promo?.plazos ? [{ p: '¿Cuándo estaría listo?', r: promo.plazos }] : []),
    { p: '¿Cómo pago?', r: `Con tarjeta de débito o crédito por PayPhone, desde tu teléfono, o por transferencia.\n${DATOS.pago.cuenta.banco} · ${DATOS.pago.cuenta.tipo} ${DATOS.pago.cuenta.numero}\n${DATOS.pago.cuenta.titular} · RUC ${DATOS.pago.cuenta.ruc}\nEnvía el comprobante por WhatsApp para confirmar tu reserva.` },
    { p: '¿Puedo verlo antes?', r: `Sí: agenda una videollamada gratis con ${EMPRESA.directorNombre} o visita una obra. Después te mandamos este mismo enlace de reserva por WhatsApp.` },
  ]

  return (
    <section id="reservar" className="px-4 py-16" style={{ background: PAPEL, color: CARBON }}>
      <div className="mx-auto max-w-5xl">
        <p className="text-xs tracking-[0.25em] uppercase opacity-60">{sinReserva ? 'Cómo arrancamos' : 'Reserva'}</p>
        <h2 className="mt-2 text-3xl md:text-4xl font-semibold leading-tight">{promo ? `${fraseDescuento(promo)} reservando en ${marcaOferta(promo.nombre)}` : sinReserva ? 'Así arrancamos tu proyecto' : 'Separa tu cargotectura con el precio de hoy'}</h2>
        {sinReserva && r?.condiciones && <p className="mt-3 max-w-3xl text-[17px] leading-relaxed opacity-80">{r.condiciones}</p>}

        {/* Oferta vigente: el texto aprobado tal cual, la cuenta regresiva y los cupos (lib/oferta-reserva.ts) */}
        {promo && (
          <div className="mt-8 grid gap-6 rounded-2xl p-6 md:grid-cols-[1.3fr_1fr] md:items-center md:p-8" style={{ background: '#0b0a0f', color: '#fdf8ec' }}>
            <div>
              <p className="text-xs font-semibold tracking-[0.28em] uppercase" style={{ color: CALENDULA }}>{promo.nombre} · hasta el {promo.termina_texto}</p>
              <p className="mt-3 text-[15px] leading-relaxed opacity-90">{promo.texto_reserva}</p>
              <p className="mt-3 flex flex-wrap items-center gap-2 text-sm"><b>{promo.dias_firma} días para firmar</b> <Ayuda termino="plazo_firma" /> · <a href={CONDICIONES_HREF} className="underline underline-offset-4">Condiciones completas</a></p>
            </div>
            <div className="space-y-4">
              <CuentaRegresiva termina={promo.termina} ahora={ahora} />
              <div className="text-sm"><Cupos o={promo} /></div>
            </div>
          </div>
        )}

        <div className="mt-10 grid gap-8 md:grid-cols-[1.1fr_1fr]">
          <div className="flex flex-col justify-center rounded-2xl bg-white p-6 md:p-8 border border-black/5 text-center">
            {d ? (
              <>
                <p className="text-sm opacity-70">Tu configuración</p>
                <p className="mt-1 font-medium">{d.unidades} · {d.m2} m² · acabado {d.acabado} · {d.ciudad}</p>
                <p className="mt-4 text-sm opacity-70">{k ? 'Precio normal con IVA' : sinReserva ? 'Precio con IVA' : 'Precio cerrado con IVA'}</p>
                <p className={`text-3xl font-bold ${k ? 'opacity-50 line-through decoration-1' : ''}`}>{usd(d.total)}</p>
                {promo && k && (
                  <>
                    <p className="mt-3 flex items-center justify-center gap-1.5 text-sm opacity-70">Precio total con Black Friday <Ayuda termino="oferta_reserva" /></p>
                    <p className="text-4xl font-bold">{usd(k.precioTotal)}</p>
                    <p className="mt-1 text-sm font-semibold" style={{ color: '#0b7a3e' }}>Black Friday {bf!.etiqueta} · Ahorras {usd(bf!.ahorro)} + IVA</p>
                    <ul className="mx-auto mt-3 w-full max-w-[300px] space-y-1 text-left text-sm">
                      <li className="flex justify-between gap-3"><span className="opacity-70">Reserva hoy (se descuenta al firmar)</span><span>{usd(k.reserva)}</span></li>
                      <li className="flex justify-between gap-3 border-t border-black/10 pt-1"><span className="opacity-70">Saldo después de la reserva</span><span className="font-semibold">{usd(k.saldo)}</span></li>
                    </ul>
                  </>
                )}
                {onPdf && <button onClick={onPdf} className="mt-2 text-sm underline underline-offset-4 opacity-80 hover:opacity-100">Descargar mi cotización en PDF</button>}
              </>
            ) : <p className="text-sm opacity-80">{sinReserva ? 'Arma tu proyecto en la calculadora de arriba y mira su precio con IVA.' : 'Arma tu proyecto en la calculadora de arriba: el precio que te dé es el que congela la reserva.'}</p>}

            {/* Lo que trae la reserva: de la lista única de bonos (lib/bonos-cargotectura.ts, etapa «al reservar»). Sin la lista, lo de siempre. */}
            {conReserva.length ? (
              <ul className="mx-auto mt-6 w-fit space-y-3 text-left text-sm">
                {conReserva.map((b, i) => { const Icono = [ShieldCheck, Hammer, CalendarClock, Video][i % 4]; return (
                  <li key={b.id} className="flex gap-3"><Icono size={18} className="shrink-0" style={{ color: CALENDULA }} /><span>{b.texto}.{b.detalle ? <span className="opacity-70"> {b.detalle}</span> : null}</span></li>
                ) })}
              </ul>
            ) : sinReserva ? null : (
              <ul className="mx-auto mt-6 w-fit space-y-3 text-left text-sm">
                <li className="flex gap-3"><ShieldCheck size={18} className="shrink-0" style={{ color: CALENDULA }} />Congela el precio de tu configuración {dias} días.</li>
                <li className="flex gap-3"><CalendarClock size={18} className="shrink-0" style={{ color: CALENDULA }} />Se descuenta completa del valor al firmar.</li>
                {r?.reembolso && <li className="flex gap-3"><ShieldCheck size={18} className="shrink-0" style={{ color: CALENDULA }} />{r.reembolso}</li>}
              </ul>
            )}
            {masAdelante.length > 0 && <p className="mx-auto mt-3 max-w-[340px] text-center text-xs opacity-70">Al firmar y después de la entrega recibes {masAdelante.length} cosas más. <a href="#bonos" className="underline underline-offset-4">Mira lo que recibes</a></p>}

            <div className="mx-auto mt-8 flex w-full max-w-[340px] flex-col gap-3">
              {sinReserva && (
                <a href={waArrancar} onClick={() => marcar('arrancar_clic', d ? `${d.m2} m²` : 'sin configuración')} className="flex h-14 w-full items-center justify-center gap-2 rounded-xl px-5 font-semibold" style={{ background: CALENDULA, color: CARBON }}>
                  Quiero arrancar mi proyecto <ArrowRight size={16} />
                </a>
              )}
              {r?.monto ? (
                <>
                  <button onClick={() => { if (!menu) marcar('reserva_clic', d ? `${d.m2} m²` : 'sin configuración'); setMenu((v) => !v); if (menu) { setForm(false); setTransf(false) } }} aria-expanded={menu}
                    className="flex h-14 w-full items-center justify-center gap-2 rounded-xl px-5 font-semibold" style={{ background: CALENDULA, color: CARBON }}>
                    Reservar {usd(r.monto)} <ChevronDown size={16} className={`transition-transform ${menu ? 'rotate-180' : ''}`} />
                  </button>
                  {menu && (
                    <>
                      {/* Sin PayPhone disponible (p. ej. en local), el pago con tarjeta se pide por WhatsApp: el botón nunca desaparece. */}
                      {!r.disponible ? (
                        <a href={`https://wa.me/${whatsappRedes()}?text=${encodeURIComponent(`Hola, quiero pagar con tarjeta mi reserva de cargotectura de ${usd(r.monto)}${detalle}.`)}`} onClick={() => marcar('reserva_tarjeta_wa', 'tarjeta')} className="flex h-14 w-full items-center justify-center gap-2 rounded-xl border px-5 font-medium" style={{ borderColor: 'rgba(0,0,0,.15)' }}>
                          <CreditCard size={16} /> Pago con tarjeta
                        </a>
                      ) : <button onClick={() => { if (!form) marcar('reserva_clic', d ? `${d.m2} m²` : 'sin configuración'); setForm(true); setTransf(false) }} aria-pressed={form} className="flex h-14 w-full items-center justify-center gap-2 rounded-xl border px-5 font-medium" style={form ? { borderColor: CARBON, background: '#fff' } : { borderColor: 'rgba(0,0,0,.15)' }}>
                        <CreditCard size={16} /> Pago con tarjeta
                      </button>}
                      <button onClick={() => { setTransf(true); setForm(false); marcar('reserva_transferencia', 'transferencia') }} aria-pressed={transf} className="flex h-14 w-full items-center justify-center gap-2 rounded-xl border px-5 font-medium" style={transf ? { borderColor: CARBON, background: '#fff' } : { borderColor: 'rgba(0,0,0,.15)' }}>
                        <Landmark size={16} /> Pago con transferencia
                      </button>
                    </>
                  )}
                </>
              ) : null}
              <a href={wa} onClick={() => marcar('reserva_videollamada', 'videollamada')} className="flex h-14 w-full items-center justify-center gap-2 rounded-xl border border-black/15 px-5 font-medium">
                <Video size={16} /> Videollamada
              </a>
            </div>

            {transf && r?.monto && (
              <div className="mx-auto mt-6 w-full max-w-[340px] space-y-3 border-t border-black/10 pt-6 text-sm">
                <p className="font-semibold">{DATOS.pago.cuenta.banco} · {DATOS.pago.cuenta.tipo}</p>
                <p className="text-2xl font-bold tracking-wide">{DATOS.pago.cuenta.numero}</p>
                <p className="opacity-80">{DATOS.pago.cuenta.titular}<br />RUC {DATOS.pago.cuenta.ruc}</p>
                <a href={waComprobante} onClick={() => marcar('reserva_comprobante', 'transferencia')} className="flex h-14 w-full items-center justify-center gap-2 rounded-xl px-5 font-semibold" style={{ background: CARBON, color: '#fff' }}>
                  Enviar comprobante <ArrowRight size={16} />
                </a>
              </div>
            )}

            {form && r?.disponible && (
              <div className="mx-auto mt-6 w-full max-w-[340px] space-y-3 border-t border-black/10 pt-6 text-left">
                <input value={f.nombre} onChange={(e) => setF({ ...f, nombre: e.target.value })} placeholder="Tu nombre" className="w-full rounded-lg border border-black/15 px-4 py-3 text-sm" autoComplete="name" />
                <input value={f.telefono} onChange={(e) => setF({ ...f, telefono: e.target.value })} placeholder="Tu WhatsApp" inputMode="tel" className="w-full rounded-lg border border-black/15 px-4 py-3 text-sm" autoComplete="tel" />
                <input value={f.sitio} onChange={(e) => setF({ ...f, sitio: e.target.value })} className="hidden" tabIndex={-1} aria-hidden autoComplete="off" />
                <label className="flex gap-2 text-xs opacity-80"><input type="checkbox" checked={f.consentimiento} onChange={(e) => setF({ ...f, consentimiento: e.target.checked })} />Autorizo que 321 me escriba por WhatsApp sobre mi reserva.</label>
                {error && <p className="text-sm text-red-700">{error}</p>}
                <button onClick={reservar} disabled={enviando || !f.nombre.trim() || f.telefono.replace(/\D/g, '').length < 7 || !f.consentimiento} className="flex h-14 w-full items-center justify-center gap-2 rounded-xl px-5 font-semibold disabled:opacity-50" style={{ background: CARBON, color: '#fff' }}>
                  {enviando ? <Loader2 size={16} className="animate-spin" /> : null} Ir a pagar {usd(r.monto || 0)} con tarjeta
                </button>
              </div>
            )}
          </div>

          <div className="space-y-4">
            {confianza.map((c) => (
              <div key={c.t} className="rounded-2xl border border-black/10 p-5">
                <p className="text-sm font-semibold">{c.t}</p>
                <p className="mt-1 text-sm opacity-80">{c.x}</p>
                {c.href && <a href={c.href} className="mt-2 inline-block text-sm underline underline-offset-4">{c.cta}</a>}
              </div>
            ))}
          </div>
        </div>

        <div className="mt-12 max-w-3xl">
          <p className="text-sm font-semibold mb-3">{sinReserva ? 'Preguntas frecuentes' : 'Preguntas frecuentes sobre la reserva'}</p>
          {preguntas.map((q) => (
            <details key={q.p} className="group border-b border-black/10 py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-medium">{q.p}<ChevronDown size={16} className="transition group-open:rotate-180" /></summary>
              <p className="mt-2 text-sm opacity-80 whitespace-pre-line">{q.r}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}
