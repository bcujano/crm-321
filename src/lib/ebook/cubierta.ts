// Cubierta completa (contraportada + lomo + portada) para Amazon KDP, tapa blanda de 6×9 in.
// Medidas de KDP: sangrado de 0,125 in (9 pt) por fuera; ancho del lomo = páginas × 0,002252 in (papel blanco) o × 0,0025 in (crema).
// Con menos de 79 páginas KDP no admite texto en el lomo: queda de un color. KDP pone el código de barras en la contraportada
// (abajo a la derecha, 2 × 1,2 in): esa zona se deja libre. Verifica siempre con la plantilla de cubierta del propio KDP antes de enviar.
import PDFDocument from 'pdfkit'
import SVGtoPDF from 'svg-to-pdfkit'
import { rutaFuente } from '@/lib/vectorial/texto'
import type { Look } from '@/lib/vectorial/estilos'
import type { ContenidoEbook } from './tipos'

const PT = 72, SANGRE = 0.125 * PT, W = 6 * PT, H = 9 * PT

export const anchoLomoPt = (paginas: number, papel: 'blanco' | 'crema' = 'blanco') => paginas * (papel === 'crema' ? 0.0025 : 0.002252) * PT

export async function crearCubiertaKdp(c: ContenidoEbook, o: { look: Look; portadaSvg: string; paginasInterior: number; papel?: 'blanco' | 'crema' }): Promise<{ buffer: Buffer; anchoIn: number; altoIn: number; lomoIn: number }> {
  const { look, portadaSvg } = o
  const lomo = anchoLomoPt(o.paginasInterior, o.papel)
  const ancho = SANGRE + W + lomo + W + SANGRE, alto = SANGRE + H + SANGRE
  const doc = new PDFDocument({ size: [ancho, alto], margin: 0, autoFirstPage: true, info: { Title: `Cubierta KDP · ${c.base.titulo}`, Author: c.base.autor.nombre } })
  const trozos: Buffer[] = []
  doc.on('data', (b: Buffer) => trozos.push(b))
  const fin = new Promise<Buffer>((res) => doc.on('end', () => res(Buffer.concat(trozos))))
  doc.registerFont('titulo', rutaFuente(look.titulo)); doc.registerFont('medio', rutaFuente(look.medio)); doc.registerFont('cuerpo', rutaFuente(look.cuerpo))

  // Fondo de toda la cubierta (contraportada y lomo) con el color del estilo.
  doc.rect(0, 0, ancho, alto).fill(look.fondo)
  // Lomo: color de acento liso.
  const xLomo = SANGRE + W
  doc.rect(xLomo, 0, lomo, alto).fill(look.acento)
  // Portada: ocupa su panel y se extiende al sangrado (arriba, abajo y a la derecha).
  const xFrente = xLomo + lomo
  doc.save(); doc.rect(xFrente, 0, W + SANGRE, alto).clip()
  SVGtoPDF(doc, portadaSvg, xFrente, 0, { width: W + SANGRE, height: alto, preserveAspectRatio: 'xMidYMid slice', assumePt: true })
  doc.restore()
  // Contraportada: título, texto y autor, dentro del área segura (0,375 in desde el borde de corte).
  const mx = SANGRE + 0.5 * PT, uw = W - PT
  doc.rect(mx, SANGRE + 0.6 * PT, 44, 4).fill(look.acento)
  doc.font('titulo').fontSize(20 * Math.min(look.escala, 1.1)).fillColor(look.texto).text(look.mayus ? c.base.titulo.toUpperCase() : c.base.titulo, mx, SANGRE + 0.6 * PT + 16, { width: uw, lineGap: 2 })
  if (c.contraportada) doc.font('cuerpo').fontSize(11).fillColor(look.texto).opacity(0.92).text(c.contraportada, mx, doc.y + 18, { width: uw, lineGap: 4 }).opacity(1)
  doc.font('medio').fontSize(10).fillColor(look.acento).text(c.base.autor.nombre, mx, SANGRE + H - 2.1 * PT, { width: uw * 0.6 })
  if (c.base.autor.titulo) doc.font('cuerpo').fontSize(8.5).fillColor(look.texto).opacity(0.75).text(c.base.autor.titulo, mx, doc.y + 2, { width: uw * 0.6, lineGap: 2 }).opacity(1)
  doc.font('medio').fontSize(9).fillColor(look.texto).text(`${c.base.organizacion} · ${c.base.url.replace(/^https?:\/\//, '')}`, mx, SANGRE + H - 0.6 * PT, { width: uw * 0.62, lineBreak: false })
  doc.end()
  const buffer = await fin
  return { buffer, anchoIn: ancho / PT, altoIn: alto / PT, lomoIn: lomo / PT }
}
