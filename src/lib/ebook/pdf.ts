// PDF vectorial del ebook (pdfkit): tipografías incrustadas, texto seleccionable, portada del generador vectorial y recuadros dibujados.
// Tamaño 400×600 pt (relación 2:3, cómodo en celular y en Kindle). Los niveles 1 y 2 comparten este maquetador; el 2 agrega bienvenida,
// ideas clave, listas de verificación y reflexiones.
import PDFDocument from 'pdfkit'
import SVGtoPDF from 'svg-to-pdfkit'
import { rutaFuente, type FuenteId } from '@/lib/vectorial/texto'
import { contraste, mezclar } from '@/lib/vectorial/color'
import type { Look } from '@/lib/vectorial/estilos'
import type { ContenidoEbook, NivelEbook } from './tipos'

const W = 400, H = 600
const ML = 46, MR = 46, MT = 58, MB = 58
const UTIL = W - ML - MR
const TEXTO = '#1f2937', SUAVE = '#6b7280'

const tildes = (s: string) => s
const dosDig = (n: number) => String(n).padStart(2, '0')
const horasTxt = (h: number) => (h ? `${String(h).replace('.', ',')} h` : '')

export async function renderPdf(c: ContenidoEbook, o: { nivel: NivelEbook; look: Look; portadaSvg: string }): Promise<{ buffer: Buffer; paginas: number }> {
  const { look, nivel } = o
  const { base } = c
  const acentoTxt = contraste(look.acento, '#ffffff') >= 3 ? look.acento : mezclar(look.acento, '#000000', 0.45)
  const fondoSuave = mezclar(look.acento, '#ffffff', 0.9)
  const M = (s: string) => (look.mayus ? s.toUpperCase() : s)

  const doc = new PDFDocument({ size: [W, H], margins: { top: MT, bottom: MB, left: ML, right: MR }, bufferPages: true, autoFirstPage: false,
    info: { Title: `${base.titulo}${base.subtitulo ? ': ' + base.subtitulo : ''}`, Author: base.autor.nombre, Subject: `Ebook de ${base.organizacion}`, Keywords: 'ebook, curso, IA' } })
  const trozos: Buffer[] = []
  doc.on('data', (b: Buffer) => trozos.push(b))
  const fin = new Promise<Buffer>((res) => doc.on('end', () => res(Buffer.concat(trozos))))

  const reg = (nombre: string, id: FuenteId) => doc.registerFont(nombre, rutaFuente(id))
  reg('titulo', look.titulo); reg('medio', look.medio); reg('cuerpo', look.cuerpo)
  if (look.nota) reg('nota', look.nota)

  // Encabezado y número de página en todas las hojas salvo la portada. Se escribe con el margen inferior en 0 para no provocar un salto de página.
  let numerar = false
  doc.on('pageAdded', () => {
    if (!numerar) return
    const n = doc.bufferedPageRange().count
    const p = doc.page, mb = p.margins.bottom, mt = p.margins.top
    p.margins.bottom = 0; p.margins.top = 0
    doc.save()
    doc.font('medio').fontSize(7.5).fillColor(SUAVE).text(M(base.titulo).slice(0, 60), ML, 26, { width: UTIL * 0.8, lineBreak: false })
    doc.moveTo(ML, 40).lineTo(W - MR, 40).lineWidth(0.6).strokeColor(look.acento).stroke()
    doc.font('medio').fontSize(8).fillColor(SUAVE).text(String(n), ML, H - 34, { width: UTIL, align: 'center', lineBreak: false })
    doc.restore()
    p.margins.bottom = mb; p.margins.top = mt
    doc.x = ML; doc.y = MT
  })

  const hay = (alto: number) => doc.y + alto <= H - MB
  const salto = (alto: number) => { if (!hay(alto)) doc.addPage() }
  const etiqueta = (t: string) => { doc.font('medio').fontSize(8).fillColor(acentoTxt).text(M(t), ML, doc.y, { width: UTIL, characterSpacing: 1.1 }); doc.moveDown(0.35) }
  const parrafo = (t: string, tam = 10.2, color = TEXTO, fuente = 'cuerpo') => { doc.font(fuente).fontSize(tam).fillColor(color).text(t, ML, doc.y, { width: UTIL, lineGap: 3.2, align: 'left' }); doc.moveDown(0.7) }
  const vinetas = (items: string[]) => {
    for (const it of items.filter(Boolean)) {
      const h = doc.font('cuerpo').fontSize(10).heightOfString(it, { width: UTIL - 16, lineGap: 2.6 })
      salto(h + 6)
      const y = doc.y
      doc.circle(ML + 3, y + 5.2, 1.9).fill(look.acento)
      doc.font('cuerpo').fontSize(10).fillColor(TEXTO).text(it, ML + 14, y, { width: UTIL - 14, lineGap: 2.6 })
      doc.y = Math.max(doc.y, y + h) + 3.5
    }
    doc.moveDown(0.4)
  }
  const recuadro = (rot: string, t: string, fuente = 'medio', tam = 10.8) => {
    const h = doc.font(fuente).fontSize(tam).heightOfString(t, { width: UTIL - 30, lineGap: 3 })
    salto(h + 42)
    const y = doc.y
    doc.roundedRect(ML, y, UTIL, h + 34, 5).fill(fondoSuave)
    doc.rect(ML, y, 3.5, h + 34).fill(look.acento)
    doc.font('medio').fontSize(7.6).fillColor(acentoTxt).text(M(rot), ML + 16, y + 10, { width: UTIL - 30, characterSpacing: 1.1 })
    doc.font(fuente).fontSize(tam).fillColor(TEXTO).text(t, ML + 16, y + 22, { width: UTIL - 30, lineGap: 3 })
    doc.y = y + h + 34 + 12
  }
  const casillas = (items: string[]) => {
    for (const it of items.filter(Boolean)) {
      const h = doc.font('cuerpo').fontSize(10).heightOfString(it, { width: UTIL - 22, lineGap: 2.6 })
      salto(h + 6)
      const y = doc.y
      doc.roundedRect(ML, y + 1, 9, 9, 1.5).lineWidth(1).strokeColor(look.acento).stroke()
      doc.font('cuerpo').fontSize(10).fillColor(TEXTO).text(it, ML + 20, y, { width: UTIL - 20, lineGap: 2.6 })
      doc.y = Math.max(doc.y, y + h) + 4.5
    }
    doc.moveDown(0.4)
  }

  // ───── Portada (a sangre, vectorial)
  doc.addPage({ size: [W, H], margin: 0 })
  SVGtoPDF(doc, o.portadaSvg, 0, 0, { width: W, height: H, preserveAspectRatio: 'xMidYMid slice', assumePt: true })
  numerar = true

  // ───── Índice (se completa al final con las páginas reales)
  doc.addPage()
  const paginaIndice = doc.bufferedPageRange().count - 1
  doc.font('titulo').fontSize(22 * Math.min(look.escala, 1.1)).fillColor(TEXTO).text(M('Contenido'), ML, MT, { width: UTIL })
  doc.rect(ML, doc.y + 6, 40, 3.5).fill(look.acento)
  doc.y += 28
  const filasIndice: { y: number; titulo: string }[] = []
  const entradas = [...(c.introduccion ? ['Bienvenida'] : []), ...c.capitulos.map((k, i) => `${dosDig(i + 1)}  ${k.titulo}`), 'Sobre el autor', 'Tu siguiente paso']
  for (const e of entradas) {
    const h = doc.font('medio').fontSize(10.5).heightOfString(e, { width: UTIL - 34 })
    filasIndice.push({ y: doc.y, titulo: e })
    doc.font('medio').fontSize(10.5).fillColor(TEXTO).text(e, ML, doc.y, { width: UTIL - 34 })
    doc.y += Math.max(h, 12) + 9
  }
  const paginas: number[] = []
  const marca = () => { paginas.push(doc.bufferedPageRange().count) }

  // ───── Bienvenida (nivel 2)
  if (c.introduccion) {
    doc.addPage(); marca()
    doc.font('titulo').fontSize(22 * Math.min(look.escala, 1.1)).fillColor(TEXTO).text(M('Bienvenida'), ML, MT, { width: UTIL })
    doc.rect(ML, doc.y + 6, 40, 3.5).fill(look.acento); doc.y += 28
    for (const p of c.introduccion.split(/\n+/).filter(Boolean)) parrafo(p, 10.6)
    if (base.aprenderas.length) { doc.moveDown(0.5); etiqueta('En este ebook'); vinetas(base.aprenderas.slice(0, 6)) }
  }

  // ───── Capítulos
  c.capitulos.forEach((k, i) => {
    doc.addPage(); marca()
    doc.font('titulo').fontSize(54 * Math.min(look.escala, 1)).fillColor(mezclar(look.acento, '#ffffff', 0.55)).text(dosDig(i + 1), ML, MT - 4, { width: UTIL, lineBreak: false })
    doc.y = MT + 58
    doc.font('titulo').fontSize(20 * Math.min(look.escala, 1.12)).fillColor(TEXTO).text(M(tildes(k.titulo)), ML, doc.y, { width: UTIL, lineGap: 1.5 })
    doc.rect(ML, doc.y + 6, 40, 3.5).fill(look.acento)
    doc.y += 20
    const meta = [`Módulo ${i + 1} de ${c.capitulos.length}`, horasTxt(k.horas)].filter(Boolean).join('  ·  ')
    doc.font('medio').fontSize(8).fillColor(SUAVE).text(meta, ML, doc.y, { width: UTIL }); doc.moveDown(1.1)
    if (k.idea_clave) recuadro('Idea clave', k.idea_clave)
    if (k.resumen) parrafo(k.resumen)
    if (k.objetivos.length) { etiqueta('Lo que lograrás'); vinetas(k.objetivos) }
    if (k.temas.length) { etiqueta('Temas'); vinetas(k.temas) }
    if (k.practica) recuadro('Práctica', k.practica, 'cuerpo', 10.2)
    if (k.checklist?.length) { etiqueta('Lista de verificación'); casillas(k.checklist) }
    if (k.reflexion) {
      const h = doc.font(look.nota ? 'nota' : 'cuerpo').fontSize(11).heightOfString(k.reflexion, { width: UTIL })
      salto(h + 64)
      etiqueta('Para pensar')
      doc.font(look.nota ? 'nota' : 'cuerpo').fontSize(look.nota ? 14 : 10.6).fillColor(TEXTO).text(`«${k.reflexion}»`, ML, doc.y, { width: UTIL, lineGap: 3 }); doc.moveDown(0.6)
      for (let r = 0; r < 3 && hay(20); r++) { doc.moveTo(ML, doc.y + 10).lineTo(W - MR, doc.y + 10).lineWidth(0.5).strokeColor('#d1d5db').stroke(); doc.y += 20 }
    }
  })

  // ───── Sobre el autor
  doc.addPage(); marca()
  doc.font('titulo').fontSize(22 * Math.min(look.escala, 1.1)).fillColor(TEXTO).text(M('Sobre el autor'), ML, MT, { width: UTIL })
  doc.rect(ML, doc.y + 6, 40, 3.5).fill(look.acento); doc.y += 28
  doc.font('titulo').fontSize(15).fillColor(TEXTO).text(base.autor.nombre, ML, doc.y, { width: UTIL }); doc.moveDown(0.3)
  if (base.autor.titulo) { doc.font('medio').fontSize(9.5).fillColor(acentoTxt).text(base.autor.titulo, ML, doc.y, { width: UTIL, lineGap: 2 }); doc.moveDown(0.9) }
  if (base.autor.bio) parrafo(base.autor.bio, 10.2)
  doc.font('medio').fontSize(9).fillColor(SUAVE).text(base.organizacion, ML, doc.y, { width: UTIL })

  // ───── Siguiente paso
  doc.addPage(); marca()
  doc.font('titulo').fontSize(22 * Math.min(look.escala, 1.1)).fillColor(TEXTO).text(M('Tu siguiente paso'), ML, MT, { width: UTIL })
  doc.rect(ML, doc.y + 6, 40, 3.5).fill(look.acento); doc.y += 28
  parrafo(c.cierre || `Lo aprendido solo sirve si lo aplicas en tu negocio. Si quieres hacerlo con acompañamiento, ${base.organizacion} te ayuda a llevarlo a la práctica.`, 11)
  const wa = `https://wa.me/${base.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(`Hola, leí el ebook «${base.titulo}» (ACA-${base.slug})`)}`
  const boton = (txt: string, url: string, lleno: boolean) => {
    salto(48)
    const y = doc.y + 4
    if (lleno) doc.roundedRect(ML, y, UTIL, 36, look.boton === 'pill' ? 18 : 4).fill(look.acento)
    else doc.roundedRect(ML, y, UTIL, 36, look.boton === 'pill' ? 18 : 4).lineWidth(1.2).strokeColor(look.acento).stroke()
    const texto = lleno ? (contraste(look.acento, '#ffffff') >= contraste(look.acento, '#111111') ? '#ffffff' : '#111111') : acentoTxt
    doc.font('medio').fontSize(10.5).fillColor(texto).text(txt, ML, y + 12, { width: UTIL, align: 'center', link: url, lineBreak: false })
    doc.link(ML, y, UTIL, 36, url)
    doc.y = y + 48
  }
  boton('Escríbenos por WhatsApp', wa, true)
  boton('Conoce el curso', base.url, false)
  doc.font('cuerpo').fontSize(8).fillColor(SUAVE).text(base.url.replace(/^https?:\/\//, ''), ML, doc.y + 2, { width: UTIL, align: 'center', link: base.url })

  // ───── Completar el índice con las páginas reales
  doc.switchToPage(paginaIndice)
  const mb = doc.page.margins.bottom
  doc.page.margins.bottom = 0
  filasIndice.forEach((f, i) => {
    doc.font('medio').fontSize(10.5).fillColor(acentoTxt).text(String(paginas[i] ?? ''), W - MR - 28, f.y, { width: 28, align: 'right', lineBreak: false })
  })
  doc.page.margins.bottom = mb
  const total = doc.bufferedPageRange().count
  doc.flushPages()
  doc.end()
  return { buffer: await fin, paginas: total }
}
