// Exportación de materiales: presentación → PowerPoint (.pptx, con notas del orador), manuales → Word (.docx),
// tarjetas del speaker → PDF listo para imprimir. Se genera en el servidor a partir de lo que está guardado y editado en el sistema.
import PptxGenJS from 'pptxgenjs'
import { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType, PageBreak } from 'docx'
import { jsPDF } from 'jspdf'
import type { Diapositiva, Tarjeta } from './tipos'

export interface MarcaExport { nombre: string; color_acento: string; color_primario: string; logo?: { data: string } | null }

const hexSin = (h: string, def: string) => (/^#[0-9a-fA-F]{6}$/.test(h || '') ? h.slice(1) : def)

const TEMA_PPT: Record<string, { fondo: string; texto: string; suave: string }> = {
  kraft: { fondo: 'D8BB92', texto: '1B1410', suave: '5B4636' },
  claro: { fondo: 'FFFFFF', texto: '0F172A', suave: '64748B' },
  oscuro: { fondo: '0B1020', texto: 'FFFFFF', suave: '9AA6D0' },
}

/** Presentación para proyectar (16:9). `estilo` = estilo de landing del curso, para que la sala se vea igual que la landing. */
export async function construirPptx(titulo: string, diapositivas: Diapositiva[], marca: MarcaExport, estilo: string): Promise<Buffer> {
  const pptx = new PptxGenJS()
  pptx.layout = 'LAYOUT_WIDE' // 13.33 x 7.5 in
  pptx.title = titulo
  pptx.company = marca.nombre
  const t = TEMA_PPT[estilo === 'kraft' ? 'kraft' : ['tecnologico', 'conversion'].includes(estilo) ? 'oscuro' : 'claro']
  const acento = hexSin(marca.color_acento, 'E8501C')
  const fuenteTitulo = estilo === 'kraft' || estilo === 'conversion' ? 'Impact' : 'Calibri'

  diapositivas.forEach((d, i) => {
    const s = pptx.addSlide()
    s.background = { color: t.fondo }
    const portada = d.tipo === 'portada', pausa = d.tipo === 'pausa', cierre = d.tipo === 'cierre'
    if (d.tipo === 'ejercicio') s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 13.33, h: 0.55, fill: { color: acento } }), s.addText('EJERCICIO', { x: 0.6, y: 0.08, w: 6, h: 0.4, fontSize: 16, bold: true, color: 'FFFFFF', fontFace: fuenteTitulo })
    else if (!portada) s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 0.25, h: 7.5, fill: { color: acento } })

    if (portada || pausa || cierre) {
      s.addText(d.titulo, { x: 0.8, y: portada ? 2.0 : 2.4, w: 11.7, h: 2.2, fontSize: portada ? 54 : 48, bold: true, color: t.texto, fontFace: fuenteTitulo, valign: 'middle', fit: 'shrink' })
      if (d.subtitulo) s.addText(d.subtitulo, { x: 0.8, y: 4.3, w: 11.7, h: 0.9, fontSize: 24, color: portada ? acento : t.suave, bold: portada })
      if (d.puntos?.length) s.addText(d.puntos.map((p) => ({ text: p, options: { bullet: true, breakLine: true } })), { x: 0.9, y: 5.0, w: 11.5, h: 2.0, fontSize: 22, color: t.texto, valign: 'top', fit: 'shrink' })
      if (portada && marca.logo) s.addImage({ data: marca.logo.data, x: 0.8, y: 0.6, w: 2.6, h: 0.97, sizing: { type: 'contain', w: 2.6, h: 0.97 } })
    } else {
      s.addText(d.titulo, { x: 0.8, y: d.tipo === 'ejercicio' ? 0.9 : 0.5, w: 11.8, h: 1.2, fontSize: 38, bold: true, color: t.texto, fontFace: fuenteTitulo, valign: 'middle', fit: 'shrink' })
      if (d.subtitulo) s.addText(d.subtitulo, { x: 0.8, y: d.tipo === 'ejercicio' ? 2.0 : 1.6, w: 11.8, h: 0.6, fontSize: 20, color: t.suave })
      const lista = d.tipo === 'agenda'
        ? d.puntos.map((p, k) => ({ text: `${k + 1}.  ${p}`, options: { breakLine: true } }))
        : d.puntos.map((p) => ({ text: p, options: { bullet: { code: '25CF' }, breakLine: true } }))
      if (lista.length) s.addText(lista, { x: 0.9, y: d.subtitulo ? 2.6 : 2.2, w: 11.6, h: 4.3, fontSize: 28, color: t.texto, valign: 'top', paraSpaceAfter: 12, fit: 'shrink' })
    }
    // Pie: número de diapositiva y marca (discreto, para no distraer)
    s.addText(`${i + 1} / ${diapositivas.length}`, { x: 11.3, y: 7.0, w: 1.7, h: 0.3, fontSize: 11, color: t.suave, align: 'right' })
    if (!portada) s.addText(marca.nombre, { x: 0.8, y: 7.0, w: 5, h: 0.3, fontSize: 11, color: t.suave })
    if (d.notas) s.addNotes(d.notas)
  })
  const out = await pptx.write({ outputType: 'nodebuffer' })
  return Buffer.from(out as Buffer)
}

// ───────── Markdown → Word ─────────
function runs(texto: string, base: { size?: number } = {}): TextRun[] {
  // **negrita** y *cursiva* básicas
  const partes = texto.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g).filter(Boolean)
  return partes.map((p) => {
    if (p.startsWith('**') && p.endsWith('**')) return new TextRun({ text: p.slice(2, -2), bold: true, ...base })
    if (p.startsWith('*') && p.endsWith('*') && p.length > 2) return new TextRun({ text: p.slice(1, -1), italics: true, ...base })
    return new TextRun({ text: p, ...base })
  })
}

export function markdownAParrafos(md: string): Paragraph[] {
  const out: Paragraph[] = []
  for (const cruda of md.replace(/\r/g, '').split('\n')) {
    const l = cruda.trimEnd()
    if (!l.trim()) { out.push(new Paragraph({ spacing: { after: 80 } })); continue }
    const h = l.match(/^(#{1,3})\s+(.*)$/)
    if (h) {
      const nivel = h[1].length
      out.push(new Paragraph({ heading: [HeadingLevel.HEADING_1, HeadingLevel.HEADING_2, HeadingLevel.HEADING_3][nivel - 1], spacing: { before: nivel === 1 ? 360 : 240, after: 120 }, children: [new TextRun({ text: h[2].replace(/\*\*/g, ''), bold: true })] }))
      continue
    }
    const vi = l.match(/^\s*[-*•]\s+(.*)$/)
    if (vi) { out.push(new Paragraph({ bullet: { level: l.match(/^\s+/) ? 1 : 0 }, spacing: { after: 60 }, children: runs(vi[1]) })); continue }
    const nu = l.match(/^\s*(\d+)[.)]\s+(.*)$/)
    if (nu) { out.push(new Paragraph({ indent: { left: 360, hanging: 360 }, spacing: { after: 60 }, children: [new TextRun({ text: `${nu[1]}.  `, bold: true }), ...runs(nu[2])] })); continue }
    if (/^---+$/.test(l.trim())) { out.push(new Paragraph({ children: [new PageBreak()] })); continue }
    out.push(new Paragraph({ spacing: { after: 100 }, children: runs(l) }))
  }
  return out
}

export async function construirDocx(titulo: string, subtitulo: string, markdown: string, marca: MarcaExport): Promise<Buffer> {
  const doc = new Document({
    creator: marca.nombre, title: `${titulo} · ${subtitulo}`,
    styles: { default: { document: { run: { font: 'Calibri', size: 22 } } } },
    sections: [{
      children: [
        new Paragraph({ alignment: AlignmentType.LEFT, spacing: { before: 2400, after: 120 }, children: [new TextRun({ text: subtitulo.toUpperCase(), color: hexSin(marca.color_acento, 'E8501C'), bold: true, size: 26 })] }),
        new Paragraph({ spacing: { after: 240 }, children: [new TextRun({ text: titulo, bold: true, size: 64 })] }),
        new Paragraph({ children: [new TextRun({ text: marca.nombre, color: '666666', size: 26 })] }),
        new Paragraph({ children: [new PageBreak()] }),
        ...markdownAParrafos(markdown),
      ],
    }],
  })
  return Buffer.from(await Packer.toBuffer(doc))
}

/** Tarjetas del speaker: una por hoja horizontal grande, para imprimir y llevar en la mano. */
export function construirPdfTarjetas(titulo: string, tarjetas: Tarjeta[], marca: MarcaExport): Buffer {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a5' })
  const W = 210, H = 148
  tarjetas.forEach((t, i) => {
    if (i) doc.addPage()
    doc.setFillColor(15, 23, 42); doc.rect(0, 0, W, 14, 'F')
    doc.setTextColor(255); doc.setFont('helvetica', 'bold'); doc.setFontSize(10)
    doc.text(`${i + 1} / ${tarjetas.length}`, 8, 9); doc.text(`${t.minutos} min`, W - 8, 9, { align: 'right' })
    doc.setFont('helvetica', 'normal'); doc.text((t.modulo || titulo).slice(0, 70), W / 2, 9, { align: 'center' })
    doc.setTextColor(20); doc.setFont('helvetica', 'bold'); doc.setFontSize(22)
    doc.text(doc.splitTextToSize(t.titulo, W - 20), 10, 26)
    let y = 40
    doc.setFont('helvetica', 'normal'); doc.setFontSize(15)
    for (const p of t.puntos) { const l = doc.splitTextToSize(`•  ${p}`, W - 24); doc.text(l, 12, y); y += l.length * 7 + 2 }
    y = Math.max(y + 2, 92)
    const bloque = (rot: string, txt?: string) => { if (!txt) return; doc.setFont('helvetica', 'bold'); doc.setFontSize(10); doc.setTextColor(232, 80, 28); doc.text(rot, 10, y); doc.setFont('helvetica', 'normal'); doc.setFontSize(12); doc.setTextColor(40); const l = doc.splitTextToSize(txt, W - 20); doc.text(l, 10, y + 5); y += 5 + l.length * 5 + 3 }
    bloque('FRASE', t.frase); bloque('PREGUNTA', t.pregunta); bloque('PASAR A LA SIGUIENTE', t.transicion)
    if (t.alerta) { doc.setFillColor(254, 243, 199); doc.rect(0, H - 12, W, 12, 'F'); doc.setTextColor(120, 53, 15); doc.setFontSize(10); doc.setFont('helvetica', 'bold'); doc.text(`ATENCIÓN: ${t.alerta}`.slice(0, 120), 8, H - 4.5) }
  })
  return Buffer.from(doc.output('arraybuffer'))
}
