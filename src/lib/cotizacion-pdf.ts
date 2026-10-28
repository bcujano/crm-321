// PDF de la cotización formal. Una sola función: la usan la pantalla de cotización y la ficha del lead.
// Solo navegador (jsPDF se carga al pedir el PDF). Lo interno —origen de cada precio, pendientes, notas— no se imprime.
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { EMPRESA } from '@/lib/empresa'
import { SERVICE_LABELS, type Lead } from '@/types'
import { IVA_RATE, totalesOpcion, usd, type Cotizacion } from '@/lib/cotizacion'

// Las fuentes estándar de jsPDF solo traen Latin-1 (más «•»): lo demás se cambia por su equivalente.
const limpio = (s: string) => String(s || '')
  .replace(/[−–—]/g, '-').replace(/→/g, '->').replace(/≈/g, '~').replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/…/g, '...')

const fechaLarga = (iso: string) => {
  try { return format(new Date(`${iso.slice(0, 10)}T12:00:00`), "d 'de' MMMM 'de' yyyy", { locale: es }) } catch { return iso }
}

export async function descargarCotizacionPDF(c: Cotizacion, lead: Lead) {
  const { default: jsPDF } = await import('jspdf')
  const doc = new jsPDF('p', 'mm', 'a4')
  const W = doc.internal.pageSize.getWidth()
  const M = 15
  const ANCHO = W - 2 * M
  let y = 20

  const salto = (alto: number) => { if (y + alto > 279) { doc.addPage(); y = 20 } }
  const texto = (t: string, x: number, ancho: number, tam = 9, color: [number, number, number] = [71, 85, 105], negrita = false) => {
    doc.setFont('helvetica', negrita ? 'bold' : 'normal'); doc.setFontSize(tam); doc.setTextColor(...color)
    const lineas: string[] = doc.splitTextToSize(limpio(t), ancho)
    const alto = tam * 0.42
    for (const l of lineas) { salto(alto + 1); doc.text(l, x, y); y += alto }
  }

  // Encabezado
  doc.setFont('helvetica', 'bold'); doc.setFontSize(24); doc.setTextColor(30, 41, 59)
  doc.text('321', M, y)
  doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(100)
  doc.text(limpio(EMPRESA.nombre), M, y + 6)
  doc.text(limpio(EMPRESA.ciudad), M, y + 11)
  doc.setFont('helvetica', 'bold'); doc.setFontSize(16); doc.setTextColor(245, 158, 11)
  doc.text('PROPUESTA ECONÓMICA', W - M, y, { align: 'right' })
  doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(70)
  doc.text(`Nº ${limpio(c.numero)}`, W - M, y + 7, { align: 'right' })
  doc.text(`Fecha: ${fechaLarga(c.fecha)}`, W - M, y + 13, { align: 'right' })
  doc.text(`Válida por: ${c.validez_dias} días`, W - M, y + 19, { align: 'right' })
  y += 26
  doc.setDrawColor(245, 158, 11); doc.setLineWidth(0.8); doc.line(M, y, W - M, y)
  y += 8

  // Cliente y proyecto
  const caja = (ANCHO - 8) / 2
  doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5)
  const tituloProyecto = (doc.splitTextToSize(limpio(c.titulo || SERVICE_LABELS[lead.service_type] || 'Proyecto'), caja - 10) as string[]).slice(0, 2)
  const extra = (tituloProyecto.length - 1) * 4.5
  doc.setFillColor(248, 250, 252)
  doc.roundedRect(M, y, caja, 28 + extra, 3, 3, 'F'); doc.roundedRect(M + caja + 8, y, caja, 28 + extra, 3, 3, 'F')
  const linea = (t: string, x: number, yy: number, tam: number, negrita = false, color: [number, number, number] = [71, 85, 105]) => {
    doc.setFont('helvetica', negrita ? 'bold' : 'normal'); doc.setFontSize(tam); doc.setTextColor(...color)
    doc.text((doc.splitTextToSize(limpio(t), caja - 10) as string[])[0] || '', x, yy)
  }
  linea('CLIENTE', M + 5, y + 6, 7, true, [148, 163, 184])
  linea(lead.nombre, M + 5, y + 13, 11, true, [30, 41, 59])
  if (lead.telefono) linea(`Tel: ${lead.telefono}`, M + 5, y + 19, 9)
  if (lead.email) linea(`Email: ${lead.email}`, M + 5, y + 24, 9)
  const px = M + caja + 13
  linea('PROYECTO', px, y + 6, 7, true, [148, 163, 184])
  tituloProyecto.forEach((t, i) => linea(t, px, y + 13 + i * 4.5, 10.5, true, [30, 41, 59]))
  if (lead.ubicacion_proyecto) linea(`Ubicación: ${lead.ubicacion_proyecto}`, px, y + 19 + extra, 9)
  if (lead.metros_cuadrados) linea(`Área: ${lead.metros_cuadrados} m²`, px, y + 24 + extra, 9)
  y += 36 + extra

  // Opciones
  c.opciones.forEach((o, n) => {
    const t = totalesOpcion(o, c)
    salto(30)
    doc.setFillColor(30, 41, 59); doc.rect(M, y, ANCHO, 9, 'F')
    doc.setFont('helvetica', 'bold'); doc.setFontSize(11); doc.setTextColor(255)
    const letra = c.opciones.length > 1 ? `Opción ${String.fromCharCode(65 + n)} · ` : ''
    doc.text(limpio(`${letra}${o.nombre}`), M + 3, y + 6.2)
    if (o.recomendada && c.opciones.length > 1) { doc.setTextColor(245, 158, 11); doc.text('RECOMENDADA', W - M - 3, y + 6.2, { align: 'right' }) }
    y += 14
    if (o.resumen) { texto(o.resumen, M, ANCHO, 9.5, [51, 65, 85]); y += 2 }

    // Ítems
    salto(10)
    doc.setFont('helvetica', 'bold'); doc.setFontSize(8); doc.setTextColor(100)
    doc.text('CONCEPTO', M, y); doc.text('CANT.', W - M - 52, y, { align: 'right' }); doc.text('P. UNIT.', W - M - 28, y, { align: 'right' }); doc.text('TOTAL', W - M, y, { align: 'right' })
    y += 2; doc.setDrawColor(226, 232, 240); doc.setLineWidth(0.3); doc.line(M, y, W - M, y); y += 4.5
    for (const i of o.items) {
      salto(10)
      const yi = y
      doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(30, 41, 59)
      doc.text(String(i.cantidad), W - M - 52, yi, { align: 'right' })
      doc.text(usd(Number(i.precio_unitario) || 0), W - M - 28, yi, { align: 'right' })
      doc.setFont('helvetica', 'bold')
      doc.text(usd((Number(i.cantidad) || 0) * (Number(i.precio_unitario) || 0)), W - M, yi, { align: 'right' })
      texto(i.concepto || '-', M, ANCHO - 62, 9, [30, 41, 59], true)
      if (i.descripcion) texto(i.descripcion, M, ANCHO - 62, 8, [100, 116, 139])
      y += 2; doc.line(M, y, W - M, y); y += 4.5
    }

    // Totales
    salto(26)
    const tx = W - M - 75
    const filaTot = (et: string, v: string, negrita = false, tam = 9, color: [number, number, number] = [30, 41, 59]) => {
      doc.setFont('helvetica', negrita ? 'bold' : 'normal'); doc.setFontSize(tam); doc.setTextColor(...color)
      doc.text(limpio(et), tx, y); doc.text(v, W - M, y, { align: 'right' }); y += tam * 0.5 + 1.5
    }
    filaTot(c.iva_modo === 'incluido' ? 'Subtotal (sin IVA)' : 'Subtotal', usd(t.subtotal))
    filaTot(`IVA ${Math.round(IVA_RATE * 100)} %${c.iva_modo === 'incluido' ? ' (incluido)' : ''}`, usd(t.iva))
    doc.setDrawColor(30, 41, 59); doc.setLineWidth(0.5); doc.line(tx, y - 2, W - M, y - 2); y += 2
    if (t.tarjeta != null) {
      filaTot('PRECIO', usd(t.tarjeta), true, 12, [245, 158, 11])
      filaTot('Pago en efectivo o transferencia', usd(t.total), true, 9)
      filaTot('Descuento por efectivo o transferencia', usd(t.descuento_efectivo || 0), false, 8.5, [22, 163, 74])
    } else {
      filaTot('TOTAL', usd(t.total), true, 12, [245, 158, 11])
    }
    y += 2

    // Hitos de pago de esta opción
    if (t.hitos.length) {
      salto(8 + t.hitos.length * 5)
      doc.setFont('helvetica', 'bold'); doc.setFontSize(8); doc.setTextColor(100)
      doc.text('FORMA DE PAGO', M, y); y += 4.5
      for (const h of t.hitos) {
        doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(71, 85, 105)
        doc.text(limpio(`${h.pct} % · ${h.nombre}`), M, y); doc.text(usd(h.monto), M + 120, y, { align: 'right' }); y += 4.8
      }
    }
    y += 6
  })

  // Alcance, condiciones y demás secciones
  for (const s of c.secciones) {
    if (!s.texto?.trim()) continue
    salto(14)
    doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5); doc.setTextColor(30, 41, 59)
    doc.text(limpio(s.titulo).toUpperCase(), M, y); y += 1.8
    doc.setDrawColor(245, 158, 11); doc.setLineWidth(0.4); doc.line(M, y, M + 22, y); y += 4.5
    texto(s.texto, M, ANCHO, 9)
    y += 3
  }

  // Firmas
  salto(24); y += 12
  doc.setDrawColor(148, 163, 184); doc.setLineWidth(0.3)
  doc.line(M + 5, y, M + 70, y); doc.line(W - M - 70, y, W - M - 5, y)
  doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.setTextColor(30, 41, 59)
  doc.text(limpio(EMPRESA.nombre), M + 37.5, y + 5, { align: 'center' }); doc.text(limpio(lead.nombre), W - M - 37.5, y + 5, { align: 'center' })
  doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(100)
  doc.text('Firma autorizada', M + 37.5, y + 9.5, { align: 'center' }); doc.text('Cliente', W - M - 37.5, y + 9.5, { align: 'center' })

  // Pie en cada página
  const paginas = doc.getNumberOfPages()
  for (let p = 1; p <= paginas; p++) {
    doc.setPage(p)
    doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(148, 163, 184)
    doc.text(limpio(`${EMPRESA.nombre} · ${EMPRESA.ciudad} · ${EMPRESA.sitio}   ·   ${c.numero}   ·   Página ${p} de ${paginas}`), W / 2, 289, { align: 'center' })
  }
  doc.save(`${c.numero}.pdf`)
}
