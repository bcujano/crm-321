// Base común de los PDF que se entregan desde la página personal (valor del suelo, factibilidad, estimación).
// Mismo aspecto que el informe del predio: portada breve, secciones con filete, filas «dato: valor», tablas y pie numerado.
import PDFDocument from 'pdfkit'
import { rutaFuente } from '@/lib/vectorial/texto'

export const COLOR = { tinta: '#292827', piedra: '#666666', filete: '#e3e3e2', vino: '#421d24', violeta: '#714cb6' }
export const usd = (v: number | null | undefined) => (v == null || !Number.isFinite(v) ? '—' : (v < 0 ? '−$' : '$') + Math.abs(v).toLocaleString('es-EC', { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 }))
export const m2 = (v: number | null | undefined) => (v == null || !Number.isFinite(v) ? '—' : `${v.toLocaleString('es-EC', { maximumFractionDigits: 2 })} m²`)
export const pct = (v: number | null | undefined) => (v == null || !Number.isFinite(v) ? '—' : `${v.toLocaleString('es-EC', { maximumFractionDigits: 1 })} %`)
export const fecha = () => new Date().toLocaleString('es-EC', { dateStyle: 'long', timeStyle: 'short', timeZone: 'America/Guayaquil' })

export function nuevoDocumento(o: { titulo: string; etiqueta: string; encabezado: string; bajada: string; para: string }) {
  const doc = new PDFDocument({ size: 'A4', margins: { top: 56, bottom: 56, left: 56, right: 56 }, bufferPages: true, info: { Title: o.titulo, Author: 'AiUDA · 321 Soluciones Inmobiliarias' } })
  doc.registerFont('r', rutaFuente('inter')); doc.registerFont('b', rutaFuente('inter-semi'))
  const partes: Buffer[] = []
  doc.on('data', (x: Buffer) => partes.push(x))
  const fin = new Promise<Buffer>((ok) => doc.on('end', () => ok(Buffer.concat(partes))))
  const ancho = doc.page.width - 112

  const seccion = (titulo: string) => {
    if (doc.y > doc.page.height - 160) doc.addPage()
    doc.x = 56
    doc.moveDown(0.8).font('b').fontSize(13).fillColor(COLOR.vino).text(titulo, 56, doc.y, { width: ancho })
    doc.moveTo(56, doc.y + 4).lineTo(56 + ancho, doc.y + 4).strokeColor(COLOR.filete).lineWidth(1).stroke()
    doc.moveDown(0.6)
  }
  const fila = (k: string, v: string) => {
    if (doc.y > doc.page.height - 90) doc.addPage()
    const y = doc.y
    doc.font('r').fontSize(10).fillColor(COLOR.piedra).text(k, 56, y, { width: 200 })
    const alto1 = doc.y - y
    doc.font('b').fontSize(10).fillColor(COLOR.tinta).text(v, 266, y, { width: ancho - 210 })
    doc.y = Math.max(y + alto1, doc.y) + 4
    doc.x = 56
  }
  const parrafo = (texto: string, o2: { tam?: number; color?: string } = {}) => {
    if (doc.y > doc.page.height - 90) doc.addPage()
    doc.x = 56
    doc.font('r').fontSize(o2.tam || 10).fillColor(o2.color || COLOR.tinta).text(texto, 56, doc.y, { width: ancho, lineGap: 2 })
    doc.moveDown(0.4)
  }
  /** Tabla simple: anchos en fracciones del ancho útil; la primera fila es la cabecera. */
  const tabla = (filas: string[][], anchos: number[], o2: { tam?: number } = {}) => {
    const tam = o2.tam || 9
    filas.forEach((f, i) => {
      if (doc.y > doc.page.height - 80) doc.addPage()
      const y = doc.y
      let x = 56, alto = 0
      f.forEach((celda, j) => {
        const w = anchos[j] * ancho
        doc.font(i === 0 ? 'b' : 'r').fontSize(tam).fillColor(i === 0 ? COLOR.piedra : COLOR.tinta)
        const h = doc.heightOfString(celda, { width: w - 6 })
        doc.text(celda, x, y, { width: w - 6 })
        alto = Math.max(alto, h)
        x += w
      })
      doc.y = y + alto + 4
      doc.moveTo(56, doc.y - 2).lineTo(56 + ancho, doc.y - 2).strokeColor(COLOR.filete).lineWidth(0.5).stroke()
      doc.x = 56
    })
  }

  doc.font('r').fontSize(10).fillColor(COLOR.piedra).text(o.etiqueta.toUpperCase())
  doc.moveDown(0.4).font('b').fontSize(24).fillColor(COLOR.tinta).text(o.encabezado)
  if (o.bajada) doc.moveDown(0.3).font('r').fontSize(11).fillColor(COLOR.piedra).text(o.bajada)
  doc.moveDown(0.3).fontSize(9).text(`Preparado para ${o.para} · ${fecha()}`)

  const cerrar = async () => {
    const paginas = doc.bufferedPageRange()
    for (let i = 0; i < paginas.count; i++) {
      doc.switchToPage(i)
      doc.page.margins.bottom = 0 // el pie va bajo el margen: sin esto pdfkit abre hojas en blanco
      doc.font('r').fontSize(8).fillColor(COLOR.piedra).text(`AiUDA · 321 Soluciones Inmobiliarias · ${i + 1} / ${paginas.count}`, 56, doc.page.height - 36, { width: ancho, align: 'center', lineBreak: false })
    }
    doc.end()
    return fin
  }
  return { doc, ancho, seccion, fila, parrafo, tabla, cerrar }
}
