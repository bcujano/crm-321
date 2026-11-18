// Cotización en PDF que se lleva el visitante de /cargotectura después de dejar sus datos: lo que armó en la calculadora, con
// precio, comparación, tiempos y renta. Todos los números vienen de la calculadora (regla C); aquí solo se ordenan y se pintan.
import { normalizar, prepararFuente } from '@/lib/pdf-321'
import { POR_QUE_CHICOS } from '@/lib/cargotectura-promesa'
import datos from '@/data/calculadora-proyecto.json'
import { porEtapa, valorBono, type BonoListo } from '@/lib/bonos-cargotectura'
import { cuentaDeCotizacion, fraseDescuento, marcaOferta, textoTramos, ultimoDia, ofertaAbierta, type OfertaPublica } from '@/lib/oferta-reserva'

export type DatosCotizacion = {
  ciudad: string; uso: string; acabado: string; incluye: string[]
  /** `m2`: m² de un módulo de la línea (define su descuento en la oferta). */
  lineas: { texto: string; monto: number; m2?: number }[]; extras: { texto: string; monto: number }[]; porCotizar: string[]
  flete: number; subtotal: number; iva: number; total: number; m2: number; unidades: string
  /** Contenedores (cuentan los cupos de fabricación de la oferta). */
  contenedores?: number
  obraM2: number; tradicionalM2: number; difTradPct: number; semanas: number | null
  renta: null | { ganancia: number; roi: number; recupera: string; diezAnios: number; mesInicio: number; administra: string; supuesto: string; tipos: { texto: string; ocupacion: number; tarifa: number }[] }
  fuentes: string[]
  pago: { medios: string[]; recargoTarjetaPct: number; totalTarjeta: number; desembolsos: { pct: number; hito: string; monto: number }[]; garantia: string }
}

// Lo último que armó el visitante: la calculadora lo deja aquí y el formulario de contacto lo usa para ofrecer su PDF.
let ultima: DatosCotizacion | null = null
export const guardarCotizacion = (d: DatosCotizacion | null) => { ultima = d }
export const cotizacionArmada = () => ultima

const usd = (n: number) => '$' + Math.round(n).toLocaleString('es-EC')
const CARBON: [number, number, number] = [35, 33, 44], PINO: [number, number, number] = [0, 100, 52], CREMA: [number, number, number] = [246, 241, 230], CALENDULA: [number, number, number] = [252, 189, 28]

export async function pdfCotizacion(d: DatosCotizacion, o: { cliente: string; marca: string; contacto: string; web: string; reserva?: { monto: number; dias: number; promo?: OfertaPublica | null } | null
  /** La lista única de bonos (lib/bonos-cargotectura.ts), tal como la da /api/publico/reserva. */
  bonos?: BonoListo[]
  /** Sin promoción no hay reserva: cómo se arranca (lib/condiciones-cargotectura.ts: la forma de pago única y la validez de la cotización). */
  condiciones?: string | null }): Promise<Blob> {
  // Oferta vigente al descargar (lib/oferta-reserva.ts): el descuento por tamaño de módulo en el resumen, en el total y en la reserva.
  const promo = ofertaAbierta(o.reserva?.promo) ? o.reserva!.promo! : null
  // La cuenta honesta: precio total que de verdad paga con el descuento y el saldo después de la reserva.
  const bf = promo ? cuentaDeCotizacion(promo, d) : null
  const k = bf?.k ?? null
  const { jsPDF } = await import('jspdf')
  const doc = new jsPDF({ unit: 'mm', format: 'a4' })
  const f = await prepararFuente(doc)
  const ok = f !== 'helvetica'
  const t = (s: string) => normalizar(s, ok)
  const W = 210, M = 16
  let y = 0
  const salto = (alto: number) => { if (y + alto > 280) { doc.addPage(); y = 20 } }
  const titulo = (s: string) => { salto(14); y += 4; doc.setFont(f, 'bold'); doc.setFontSize(12); doc.setTextColor(...PINO); doc.text(t(s.toUpperCase()), M, y); y += 6; doc.setTextColor(...CARBON) }
  const fila = (a: string, b: string, negrita = false) => {
    salto(7); doc.setFont(f, negrita ? 'bold' : 'normal'); doc.setFontSize(10.5)
    // El texto de la izquierda deja siempre lugar al valor de la derecha (un valor largo ya no se monta encima).
    const lineas = doc.splitTextToSize(t(a), Math.min(130, W - 2 * M - doc.getTextWidth(t(b)) - 6)); doc.text(lineas, M, y); doc.text(t(b), W - M, y, { align: 'right' }); y += 5.2 * lineas.length
  }
  const parrafo = (s: string, tam = 9.5) => { doc.setFont(f, 'normal'); doc.setFontSize(tam); const l = doc.splitTextToSize(t(s), W - 2 * M); salto(l.length * 4.6); doc.text(l, M, y); y += l.length * 4.6 + 1 }

  // Cabecera
  doc.setFillColor(...CARBON); doc.rect(0, 0, W, 38, 'F')
  doc.setTextColor(255, 255, 255); doc.setFont(f, 'bold'); doc.setFontSize(26); doc.text(t(o.marca), M, 20)
  doc.setFont(f, 'normal'); doc.setFontSize(11); doc.text(t(`Cargotectura ${d.acabado.toLowerCase() === 'lujo' ? 'de lujo' : 'acabado Alto'} · Cotización preliminar`), M, 28)
  const hoy = new Date()
  doc.setFontSize(9); doc.text(t(`${hoy.toLocaleDateString('es-EC', { day: '2-digit', month: 'long', year: 'numeric' })}`), W - M, 20, { align: 'right' })
  doc.text(t(`Para: ${o.cliente}`), W - M, 28, { align: 'right' })
  y = 48; doc.setTextColor(...CARBON)

  // Resumen
  doc.setFillColor(...CREMA); doc.roundedRect(M, y, W - 2 * M, 30, 3, 3, 'F')
  doc.setFont(f, 'normal'); doc.setFontSize(9); doc.text(t('PRECIO FINAL CON IVA'), M + 5, y + 8)
  doc.setFont(f, 'bold'); doc.setFontSize(24); doc.text(t(usd(d.total)), M + 5, y + 19)
  doc.setFont(f, 'normal'); doc.setFontSize(9); doc.text(t(`Subtotal ${usd(d.subtotal)} + IVA ${usd(d.iva)}`), M + 5, y + 25)
  doc.text(t(`${d.uso} · ${d.acabado} · ${d.ciudad}`), W - M - 5, y + 8, { align: 'right' })
  doc.text(t(`${d.m2} m² · ${d.unidades}`), W - M - 5, y + 14, { align: 'right' })
  if (d.difTradPct < 0) { doc.setTextColor(...PINO); doc.setFont(f, 'bold'); doc.text(t(`${Math.round(-d.difTradPct)} % menos que construir tradicional`), W - M - 5, y + 20, { align: 'right' }); doc.setTextColor(...CARBON) }
  if (d.semanas) { doc.setFont(f, 'normal'); doc.text(t(`Listo en ${d.semanas} semanas`), W - M - 5, y + 26, { align: 'right' }) }
  y += 38
  if (promo && k) {
    doc.setFillColor(11, 10, 15); doc.roundedRect(M, y - 4, W - 2 * M, 22, 3, 3, 'F')
    doc.setTextColor(...CALENDULA); doc.setFont(f, 'bold'); doc.setFontSize(9); doc.text(t(`${promo.nombre.toUpperCase()} · HASTA EL ${promo.termina_texto.toUpperCase()}`), M + 5, y + 3)
    doc.setTextColor(255, 255, 255); doc.setFont(f, 'normal'); doc.setFontSize(10)
    doc.text(t(`${bf!.etiqueta} sobre tus módulos: ahorras ${usd(bf!.ahorro)} + IVA. Tu reserva de ${usd(k.reserva)} se descuenta al firmar.`), M + 5, y + 10)
    doc.setFont(f, 'bold'); doc.setFontSize(13); doc.text(t(`Precio total ${usd(k.precioTotal)}`), W - M - 5, y + 11, { align: 'right' })
    doc.setTextColor(...CARBON); y += 26
  }

  titulo('Tu proyecto')
  d.lineas.forEach((l) => fila(l.texto, usd(l.monto)))
  d.extras.forEach((l) => fila(l.texto, usd(l.monto)))
  d.porCotizar.forEach((l) => fila(l, 'Se cotiza'))
  parrafo(POR_QUE_CHICOS, 8.5)
  fila(d.flete ? `Transporte, logística y maniobras (${usd(d.flete)}, ya sumados en cada módulo)` : 'Transporte, logística y maniobras', d.flete ? 'Incluido' : 'Sin costo')
  doc.setDrawColor(200, 196, 186); doc.line(M, y - 2, W - M, y - 2); y += 2
  fila('Subtotal sin IVA', usd(d.subtotal)); fila('IVA (15 %)', usd(d.iva)); fila('Total con IVA', usd(d.total), true)
  if (promo && k) {
    fila(`${promo.nombre} ${bf!.etiqueta} sobre el precio de tus módulos`, `-${usd(bf!.ahorro)} + IVA`)
    fila(`Precio total con ${promo.nombre}`, usd(k.precioTotal), true)
    fila('· Reserva hoy (se descuenta del total al firmar)', usd(k.reserva)); fila('· Saldo después de la reserva', usd(k.saldo))
  }

  titulo(`Acabado ${d.acabado}: incluye`)
  d.incluye.forEach((x) => parrafo(`· ${x}`, 10))

  titulo('Frente a la construcción tradicional (bloque, cemento, hierro)')
  fila('Tu obra en contenedor (sin extras ni IVA)', `${usd(d.obraM2)}/m²`)
  fila(`Construcción tradicional ${d.acabado.toLowerCase() === 'lujo' ? 'de lujo' : 'de gama alta'} en tu región`, `${usd(d.tradicionalM2)}/m²`)
  parrafo(d.difTradPct <= 0 ? `Construyes lo mismo ${Math.round(-d.difTradPct)} % más barato y en semanas, no en meses.` : `Por m² queda ${Math.round(d.difTradPct)} % sobre la construcción tradicional; lo compensa el tiempo de obra y la renta que empieza antes.`)

  if (d.renta) {
    titulo('Cuánto te deja')
    fila('Quién lo administra', d.renta.administra)
    fila('Ganancia al mes', usd(d.renta.ganancia), true)
    fila('Rentabilidad al año (sobre lo que pagas con IVA)', `${d.renta.roi.toLocaleString('es-EC', { maximumFractionDigits: 1 })} %`)
    fila('Recuperas tu inversión en', d.renta.recupera)
    fila('Recibes en 10 años', usd(d.renta.diezAnios))
    fila('Primera renta', `mes ${d.renta.mesInicio}`)
    d.renta.tipos.forEach((x) => fila(`· ${x.texto}`, `${x.ocupacion.toLocaleString('es-EC', { maximumFractionDigits: 1 })} % · ${usd(x.tarifa)}/noche`))
    parrafo(d.renta.supuesto)
  }

  titulo('Forma de pago')
  d.pago.desembolsos.forEach((x, i) => fila(`${i + 1}. ${x.pct} % · ${x.hito}`, usd(x.monto)))
  parrafo(`Medios de pago: ${d.pago.medios.join(', ')}. Con tarjeta de crédito o débito hay un recargo de ${d.pago.recargoTarjetaPct} %: el total con tarjeta sería ${usd(d.pago.totalTarjeta)}. Efectivo y transferencia, sin recargo.`)

  titulo('Garantía')
  parrafo(d.pago.garantia)

  // Reserva: monto y días del Catálogo 321 (los trae quien pide el PDF); sin ítem en el catálogo, no se ofrece.
  if (o.reserva) {
    titulo('Reserva tu precio')
    if (promo) {
      fila(`Reserva ${promo.nombre} (se descuenta del total al firmar)`, usd(o.reserva.monto), true)
      parrafo(`${fraseDescuento(promo)}: ${textoTramos(promo)}, sobre el precio de cada módulo con el transporte incluido.`)
      parrafo(promo.texto_reserva)
      if (promo.precio_siguiente) parrafo(promo.precio_siguiente)
      if (promo.plazos) parrafo(promo.plazos)
      parrafo(`Condiciones completas: ${o.web}/cargotectura/black-friday. Se paga con tarjeta por PayPhone en ${o.web}/cargotectura#reservar, por el enlace que te enviamos por WhatsApp o por transferencia.`)
    } else {
      fila('Reserva (se descuenta del total al firmar)', usd(o.reserva.monto), true)
      parrafo(`Con la reserva congelamos el precio de esta cotización durante ${o.reserva.dias} días. Se paga con tarjeta por PayPhone en ${o.web}/cargotectura#reservar, por el enlace que te enviamos por WhatsApp o por transferencia.`)
    }
    const c = datos.pago.cuenta
    parrafo(`Transferencia: ${c.banco}, ${c.tipo.toLowerCase()} ${c.numero}, a nombre de ${c.titular} (RUC ${c.ruc}). Envía el comprobante por WhatsApp para confirmar tu reserva.`)
  }

  // Sin reserva (fuera de una promoción): cómo arrancamos.
  if (!o.reserva && o.condiciones) {
    titulo('Cómo arrancamos')
    parrafo(o.condiciones, 10)
  }

  // Lo que recibes con 321, por etapa: la capa permanente y, si la oferta sigue vigente, la de promoción (con su fin).
  const bonos = (o.bonos || []).filter((b) => b.capa === 'permanente' || !!promo)
  if (bonos.length) {
    titulo('Lo que recibes con 321')
    for (const e of porEtapa(bonos)) {
      salto(12); doc.setFont(f, 'bold'); doc.setFontSize(10); doc.setTextColor(...CARBON); doc.text(t(e.titulo.toUpperCase()), M, y); y += 5.5
      for (const b of e.bonos) {
        const marca = b.capa === 'promocion' && b.promo ? ` (${marcaOferta(b.promo)}${b.termina ? `, hasta el ${ultimoDia(b.termina)}` : ''})` : ''
        fila(`· ${b.texto}${b.condicion ? ` (${b.condicion})` : ''}${marca}`, b.precio ? `vale ${b.precio}` : valorBono(b))
        if (b.puntos?.length) b.puntos.forEach((x) => parrafo(`   – ${x}`, 8.5))
      }
      y += 1.5
    }
    parrafo('Valores de la lista vigente de 321.', 8.5)
  }

  titulo('Próximos pasos')
  ;['Visitamos o revisamos tu terreno (acceso, suelo, servicios).', 'Te enviamos el diseño y la cotización formal con lo propio de tu terreno.', 'Firmamos y empezamos: la obra se termina en tu terreno en semanas.', 'Si lo quieres para rentar, lo administramos y tú recibes el depósito cada mes.'].forEach((x, i) => parrafo(`${i + 1}. ${x}`, 10))

  titulo('De dónde salen los números')
  d.fuentes.forEach((x) => parrafo(`· ${x}`, 8.5))
  parrafo('Es una cotización preliminar con precios de 321 a la fecha. La cotización formal confirma lo propio de tu terreno. La renta es una proyección con datos del mercado, no una garantía.', 8.5)

  // Pie de contacto en todas las páginas
  const n = doc.getNumberOfPages()
  for (let i = 1; i <= n; i++) {
    doc.setPage(i); doc.setFillColor(...CALENDULA); doc.rect(0, 287, W, 10, 'F')
    doc.setFont(f, 'bold'); doc.setFontSize(9); doc.setTextColor(...CARBON)
    doc.text(t(`WhatsApp ${o.contacto} · ${o.web}`), M, 293.5); doc.text(t(`${i} / ${n}`), W - M, 293.5, { align: 'right' })
  }
  return doc.output('blob')
}
