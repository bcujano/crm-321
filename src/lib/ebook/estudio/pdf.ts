// PDF del Estudio de ebooks: libros de no ficción con capítulos en bloques (texto, cifras, gráficos, tablas, casos, pasos, ejercicios).
// Mismo lenguaje visual que los ebooks de curso (estilo elegido, portada vectorial, tipografías incrustadas), con un maquetador propio para contenido editorial.
import PDFDocument from 'pdfkit'
import SVGtoPDF from 'svg-to-pdfkit'
import { rutaFuente, type FuenteId } from '@/lib/vectorial/texto'
import { contraste, mezclar } from '@/lib/vectorial/color'
import type { Look } from '@/lib/vectorial/estilos'
import type { Bloque, Brief, Fuente, Libro, Regalo, Tipografia } from './tipos'

const TEXTO = '#1f2937', SUAVE = '#6b7280'
const dosDig = (n: number) => String(n).padStart(2, '0')
const num = (v: number) => (Math.abs(v) >= 1000 ? v.toLocaleString('es-EC') : String(v).replace('.', ','))

export interface MetaLibro {
  autor: { nombre: string; titulo: string; bio: string; foto?: Buffer }
  organizacion: string; url: string; whatsapp: string; slug: string
}
export interface RegaloPdf { regalo: Regalo; url: string; qr: Buffer }
export interface OpcionesLibro { look: Look; portadaSvg: string; kdp?: boolean; imagenes?: (Buffer | undefined)[]; regalos?: RegaloPdf[]; imagenesBloque?: Map<string, Buffer>; tipografia?: Tipografia }

export async function renderLibro(libro: Libro, brief: Brief, meta: MetaLibro, o: OpcionesLibro): Promise<{ buffer: Buffer; paginas: number }> {
  const { look } = o, kdp = !!o.kdp, premium = brief.nivel >= 4
  const W = kdp ? 432 : 400, H = kdp ? 648 : 600
  const ML = kdp ? 45 : 46, MR = ML, MT = kdp ? 62 : 58, MB = kdp ? 62 : 58, UTIL = W - ML - MR
  const acentoTxt = contraste(look.acento, '#ffffff') >= 3 ? look.acento : mezclar(look.acento, '#000000', 0.45)
  const fondoSuave = mezclar(look.acento, '#ffffff', 0.9), lineaSuave = mezclar(look.acento, '#ffffff', 0.6)
  const M = (s: string) => (look.mayus ? s.toUpperCase() : s)
  const titulo = libro.esquema.titulo, sub = libro.esquema.subtitulo
  // Tipografía ajustable (Diseño → Texto): tamaño base del cuerpo, interlineado y alineación. ESC escala también listas y pasos.
  const TIPO = o.tipografia || {}
  const ESC = (TIPO.texto || 10.2) / 10.2
  const GAP = TIPO.interlineado === 'compacto' ? 2.6 : TIPO.interlineado === 'amplio' ? 4.7 : 3.4
  const ALINEA = TIPO.alinear === 'justificado' ? 'justify' : 'left'

  const doc = new PDFDocument({ size: [W, H], margins: { top: MT, bottom: MB, left: ML, right: MR }, bufferPages: true, autoFirstPage: false,
    info: { Title: `${titulo}${sub ? ': ' + sub : ''}`, Author: meta.autor.nombre, Subject: `Libro de ${meta.organizacion}`, Keywords: 'ebook' } })
  const trozos: Buffer[] = []
  doc.on('data', (b: Buffer) => trozos.push(b))
  const fin = new Promise<Buffer>((res) => doc.on('end', () => res(Buffer.concat(trozos))))
  const reg = (n: string, id: FuenteId) => doc.registerFont(n, rutaFuente(id))
  reg('titulo', look.titulo); reg('medio', look.medio); reg('cuerpo', look.cuerpo)
  if (look.nota) reg('nota', look.nota)

  let numerar = false, marco = true
  let encabezadoCap = ''
  doc.on('pageAdded', () => {
    if (!numerar || !marco) return
    const n = doc.bufferedPageRange().count, p = doc.page, mb = p.margins.bottom, mt = p.margins.top
    p.margins.bottom = 0; p.margins.top = 0
    doc.save()
    doc.font('medio').fontSize(7.5).fillColor(SUAVE).text(M((encabezadoCap || titulo).length > 56 ? (encabezadoCap || titulo).slice(0, 54).trimEnd() + '…' : (encabezadoCap || titulo)), ML, 26, { width: UTIL * 0.85, lineBreak: false })
    doc.moveTo(ML, 40).lineTo(W - MR, 40).lineWidth(0.6).strokeColor(look.acento).stroke()
    doc.font('medio').fontSize(8).fillColor(SUAVE).text(String(n), ML, H - 34, { width: UTIL, align: 'center', lineBreak: false })
    doc.restore()
    p.margins.bottom = mb; p.margins.top = mt
    doc.x = ML; doc.y = MT
  })
  const nueva = () => doc.addPage({ size: [W, H], margins: { top: MT, bottom: MB, left: ML, right: MR } })
  const hay = (alto: number) => doc.y + alto <= H - MB
  const salto = (alto: number) => { if (!hay(alto)) nueva() }
  const hh = (t: string, f: string, tam: number, ancho: number, gap = 3) => doc.font(f).fontSize(tam).heightOfString(t, { width: ancho, lineGap: gap })

  const etiqueta = (t: string) => { doc.font('medio').fontSize(8).fillColor(acentoTxt).text(M(t), ML, doc.y, { width: UTIL, characterSpacing: 1.1 }); doc.moveDown(0.35) }
  const parrafo = (t: string, tam = 10.2, color = TEXTO, fuente = 'cuerpo') => {
    const h = hh(t, fuente, tam * ESC, UTIL, GAP)
    salto(Math.min(h, 60))
    doc.font(fuente).fontSize(tam * ESC).fillColor(color).text(t, ML, doc.y, { width: UTIL, lineGap: GAP, align: ALINEA }); doc.moveDown(0.75)
  }
  const tituloSeccion = (t: string) => {
    doc.font('titulo').fontSize(22 * Math.min(look.escala, 1.1)).fillColor(TEXTO).text(M(t), ML, MT, { width: UTIL })
    doc.rect(ML, doc.y + 6, 40, 3.5).fill(look.acento); doc.y += 28
  }
  const fuenteCaption = (t: string) => { doc.font('cuerpo').fontSize(7.6).fillColor(SUAVE).text(t, ML, doc.y, { width: UTIL }); doc.moveDown(0.9) }

  const lista = (items: string[], numerada = false) => {
    items.forEach((it, j) => {
      const h = hh(it, 'cuerpo', 10 * ESC, UTIL - 18, 2.8); salto(h + 6)
      const y = doc.y
      if (numerada) doc.font('medio').fontSize(9).fillColor(acentoTxt).text(`${j + 1}.`, ML, y + 0.5, { width: 14, lineBreak: false })
      else doc.circle(ML + 3, y + 5.4, 1.9).fill(look.acento)
      doc.font('cuerpo').fontSize(10 * ESC).fillColor(TEXTO).text(it, ML + 16, y, { width: UTIL - 16, lineGap: 2.8 })
      doc.y = Math.max(doc.y, y + h) + 3.5
    })
    doc.moveDown(0.4)
  }
  const casillas = (items: string[]) => {
    etiqueta('Lista de verificación')
    for (const it of items) {
      const h = hh(it, 'cuerpo', 10 * ESC, UTIL - 22, 2.8); salto(h + 6)
      const y = doc.y
      doc.roundedRect(ML, y + 1, 9, 9, 1.5).lineWidth(1).strokeColor(look.acento).stroke()
      doc.font('cuerpo').fontSize(10 * ESC).fillColor(TEXTO).text(it, ML + 20, y, { width: UTIL - 20, lineGap: 2.8 })
      doc.y = Math.max(doc.y, y + h) + 4.5
    }
    doc.moveDown(0.4)
  }
  const pasos = (items: string[], rot?: string) => {
    etiqueta(rot || 'Paso a paso')
    items.forEach((t, j) => {
      const h = Math.max(24, hh(t, 'cuerpo', 10 * ESC, UTIL - 36, 2.6) + 8); salto(h + 4)
      const y = doc.y
      if (j < items.length - 1) doc.moveTo(ML + 10, y + 21).lineTo(ML + 10, y + h + 1).lineWidth(1.4).strokeColor(lineaSuave).stroke()
      doc.circle(ML + 10, y + 11, 10).fill(look.acento)
      doc.font('titulo').fontSize(10).fillColor(contraste(look.acento, '#ffffff') >= contraste(look.acento, '#111111') ? '#ffffff' : '#111111').text(String(j + 1), ML, y + 6.4, { width: 20, align: 'center', lineBreak: false })
      doc.font('cuerpo').fontSize(10 * ESC).fillColor(TEXTO).text(t, ML + 32, y + 5, { width: UTIL - 32, lineGap: 2.6 })
      doc.y = y + h
    })
    doc.moveDown(0.8)
  }
  const destacado = (tipo: 'idea' | 'cuidado' | 'dato', t: string, rot?: string) => {
    const color = tipo === 'cuidado' ? '#b45309' : look.acento, fondo = tipo === 'cuidado' ? '#fef3c7' : fondoSuave
    const etiq = rot || (tipo === 'idea' ? 'Idea clave' : tipo === 'cuidado' ? 'Cuidado' : 'Dato')
    const fuente = look.nota && tipo === 'idea' ? 'cuerpo' : 'medio', tam = 10.8
    const h = hh(t, fuente, tam, UTIL - 30); salto(h + 42)
    const y = doc.y
    doc.roundedRect(ML, y, UTIL, h + 34, 5).fill(fondo); doc.rect(ML, y, 3.5, h + 34).fill(color)
    doc.font('medio').fontSize(7.6).fillColor(tipo === 'cuidado' ? '#92400e' : acentoTxt).text(M(etiq), ML + 16, y + 10, { width: UTIL - 30, characterSpacing: 1.1 })
    doc.font(fuente).fontSize(tam).fillColor(TEXTO).text(t, ML + 16, y + 22, { width: UTIL - 30, lineGap: 3 })
    doc.y = y + h + 34 + 12
  }
  const cita = (t: string, autor?: string) => {
    const f = look.nota ? 'nota' : 'cuerpo', h = hh(`«${t}»`, f, 12.5, UTIL - 26, 3.4); salto(h + 40)
    const y = doc.y
    doc.rect(ML, y, 3, h + (autor ? 16 : 2)).fill(look.acento)
    doc.font(f).fontSize(12.5).fillColor(TEXTO).text(`«${t}»`, ML + 16, y, { width: UTIL - 26, lineGap: 3.4 })
    if (autor) doc.font('medio').fontSize(8.4).fillColor(SUAVE).text(`— ${autor}`, ML + 16, doc.y + 3, { width: UTIL - 26 })
    doc.y += 14
  }
  const cifras = (items: { valor: string; etiqueta: string; fuente?: string }[]) => {
    const n = items.length, gap = 8, w = (UTIL - gap * (n - 1)) / n
    const alto = Math.max(...items.map((c) => 36 + hh(c.etiqueta, 'cuerpo', 8.4, w - 14, 2) + (c.fuente ? 12 : 0))) + 8
    salto(alto + 12)
    const y = doc.y
    items.forEach((c, j) => {
      const x = ML + j * (w + gap)
      doc.roundedRect(x, y, w, alto, 5).fill(fondoSuave)
      doc.font('titulo').fontSize(Math.min(24, 150 / Math.max(6, c.valor.length * 1.15)) * Math.min(look.escala, 1)).fillColor(acentoTxt).text(c.valor, x + 7, y + 9, { width: w - 14, align: 'left', lineBreak: false })
      doc.font('cuerpo').fontSize(8.4).fillColor(TEXTO).text(c.etiqueta, x + 7, y + 36, { width: w - 14, lineGap: 2 })
      if (c.fuente) doc.font('medio').fontSize(6.8).fillColor(SUAVE).text(c.fuente.slice(0, 40), x + 7, y + alto - 14, { width: w - 14, lineBreak: false })
    })
    doc.y = y + alto + 12
  }

  // ───── Gráficos vectoriales (con los valores que pasaron el filtro de cifras)
  const grafico = (g: Extract<Bloque, { t: 'grafico' }>) => {
    const rotOrigen = g.origen === 'propio' ? 'Datos propios' : 'Fuente'
    if (g.tipo === 'barras') {
      const fila = 24, alto = g.datos.length * fila + 52; salto(alto)
      const y0 = doc.y
      doc.font('medio').fontSize(9.4).fillColor(TEXTO).text(g.titulo, ML, y0, { width: UTIL })
      const max = Math.max(...g.datos.map((d) => d.valor), 1), etw = 96, bw = UTIL - etw - 52
      g.datos.forEach((d, j) => {
        const y = y0 + 26 + j * fila
        doc.font('cuerpo').fontSize(8.4).fillColor(TEXTO).text(d.etiqueta, ML, y + 3, { width: etw - 6, lineBreak: false, ellipsis: true })
        doc.roundedRect(ML + etw, y, bw, 15, 2).fill('#eef2f7')
        doc.roundedRect(ML + etw, y, Math.max(3, (d.valor / max) * bw), 15, 2).fill(j % 2 ? mezclar(look.acento, '#000000', 0.15) : look.acento)
        doc.font('medio').fontSize(8.4).fillColor(TEXTO).text(`${num(d.valor)}${g.unidad ? ' ' + g.unidad : ''}`, ML + etw + bw + 6, y + 3, { width: 48, lineBreak: false })
      })
      doc.y = y0 + 26 + g.datos.length * fila + 4
    } else if (g.tipo === 'lineas') {
      const alto = 168; salto(alto + 28)
      const y0 = doc.y
      doc.font('medio').fontSize(9.4).fillColor(TEXTO).text(g.titulo, ML, y0, { width: UTIL })
      const ax = ML + 8, ay = y0 + 24, aw = UTIL - 16, ah = 100
      const vals = g.datos.map((d) => d.valor), max = Math.max(...vals), min = Math.min(0, ...vals), rango = max - min || 1
      for (let k = 0; k <= 3; k++) { const yy = ay + (ah * k) / 3; doc.moveTo(ax, yy).lineTo(ax + aw, yy).lineWidth(0.4).strokeColor('#e2e8f0').stroke() }
      const pts = g.datos.map((d, j) => ({ x: ax + (g.datos.length === 1 ? aw / 2 : (j * aw) / (g.datos.length - 1)), y: ay + ah - ((d.valor - min) / rango) * ah, d }))
      doc.moveTo(pts[0].x, pts[0].y); pts.slice(1).forEach((p) => doc.lineTo(p.x, p.y)); doc.lineWidth(2).strokeColor(look.acento).stroke()
      pts.forEach((p, j) => {
        doc.circle(p.x, p.y, 3.2).fillAndStroke('#ffffff', look.acento)
        doc.font('medio').fontSize(7.6).fillColor(TEXTO).text(num(p.d.valor), p.x - 20, p.y - 13, { width: 40, align: 'center', lineBreak: false })
        doc.font('cuerpo').fontSize(7.4).fillColor(SUAVE).text(p.d.etiqueta, p.x - 24 + (j === 0 ? 14 : j === pts.length - 1 ? -14 : 0), ay + ah + 8, { width: 48, align: 'center', lineBreak: false, ellipsis: true })
      })
      doc.y = ay + ah + 26
    } else {
      const total = g.datos.reduce((t, d) => t + d.valor, 0) || 1, r = 52, alto = Math.max(r * 2 + 40, g.datos.length * 18 + 40); salto(alto)
      const y0 = doc.y, cx = ML + r + 6, cy = y0 + 30 + r
      doc.font('medio').fontSize(9.4).fillColor(TEXTO).text(g.titulo, ML, y0, { width: UTIL })
      let ang = -Math.PI / 2
      const col = (j: number) => mezclar(look.acento, j % 2 ? '#000000' : '#ffffff', Math.min(0.7, 0.12 + j * 0.13))
      g.datos.forEach((d, j) => {
        const a2 = ang + (d.valor / total) * Math.PI * 2, big = a2 - ang > Math.PI ? 1 : 0
        const p1 = [cx + r * Math.cos(ang), cy + r * Math.sin(ang)], p2 = [cx + r * Math.cos(a2), cy + r * Math.sin(a2)]
        if (g.datos.length === 1) doc.circle(cx, cy, r).fill(col(j))
        else doc.path(`M ${cx} ${cy} L ${p1[0]} ${p1[1]} A ${r} ${r} 0 ${big} 1 ${p2[0]} ${p2[1]} Z`).fill(col(j))
        ang = a2
        doc.rect(cx + r + 26, y0 + 34 + j * 18, 9, 9).fill(col(j))
        doc.font('cuerpo').fontSize(8.6).fillColor(TEXTO).text(`${d.etiqueta}: ${num(d.valor)}${g.unidad ? ' ' + g.unidad : ''}`, cx + r + 42, y0 + 33 + j * 18, { width: UTIL - (r * 2 + 50), lineBreak: false, ellipsis: true })
      })
      doc.circle(cx, cy, r * 0.5).fill('#ffffff')
      doc.y = y0 + alto
    }
    doc.moveDown(0.2); fuenteCaption(`${rotOrigen}: ${g.fuente}`)
  }

  const tabla = (t: Extract<Bloque, { t: 'tabla' }>) => {
    const w = UTIL / t.columnas.length, pad = 6
    const alto = (fila: string[]) => Math.max(...fila.map((c) => hh(c, 'cuerpo', 8.8, w - pad * 2, 2))) + 10
    if (t.titulo) { salto(40); doc.font('medio').fontSize(9.4).fillColor(TEXTO).text(t.titulo, ML, doc.y, { width: UTIL }); doc.moveDown(0.5) }
    salto(alto(t.columnas) + alto(t.filas[0]) + 4)
    let y = doc.y
    doc.rect(ML, y, UTIL, alto(t.columnas)).fill(look.acento)
    const tinta = contraste(look.acento, '#ffffff') >= contraste(look.acento, '#111111') ? '#ffffff' : '#111111'
    t.columnas.forEach((c, j) => doc.font('medio').fontSize(8.4).fillColor(tinta).text(c, ML + j * w + pad, y + 5, { width: w - pad * 2, lineGap: 2 }))
    y += alto(t.columnas)
    t.filas.forEach((f, k) => {
      const a = alto(f)
      if (y + a > H - MB) { nueva(); y = doc.y }
      if (k % 2 === 0) doc.rect(ML, y, UTIL, a).fill('#f6f8fb')
      f.forEach((c, j) => doc.font(j === 0 ? 'medio' : 'cuerpo').fontSize(8.8).fillColor(TEXTO).text(c, ML + j * w + pad, y + 5, { width: w - pad * 2, lineGap: 2 }))
      y += a
    })
    doc.moveTo(ML, y).lineTo(W - MR, y).lineWidth(0.6).strokeColor(look.acento).stroke()
    doc.y = y + 8
    if (t.fuente) fuenteCaption(`Fuente: ${t.fuente}`); else doc.moveDown(0.6)
  }

  const caso = (c: Extract<Bloque, { t: 'caso' }>) => {
    const partes: [string, string][] = [['Contexto', c.contexto], ['Qué hicieron', c.accion], ['Resultado', c.resultado], ['Lo que aprendemos', c.aprendizaje]].filter((p) => p[1]) as [string, string][]
    const aviso = c.tipo === 'ilustrativo' ? 'Caso ilustrativo: escenario construido para enseñar, no es un cliente real.' : ''
    salto(120)
    let y = doc.y
    doc.roundedRect(ML, y, UTIL, 34, 5).fill(fondoSuave)
    doc.font('medio').fontSize(7.6).fillColor(acentoTxt).text(M(c.tipo === 'real' ? 'Caso de estudio' : 'Caso ilustrativo'), ML + 14, y + 8, { width: UTIL - 28, characterSpacing: 1.1, lineBreak: false })
    doc.font('titulo').fontSize(11).fillColor(TEXTO).text(c.titulo, ML + 14, y + 19, { width: UTIL - 28, lineBreak: false, ellipsis: true })
    doc.y = y + 42
    partes.forEach(([rot, tx]) => {
      const h = hh(tx, 'cuerpo', 9.8, UTIL - 18, 2.8) + 22
      salto(h)
      const yy = doc.y
      doc.rect(ML, yy, 2.5, h - 8).fill(lineaSuave)
      doc.font('medio').fontSize(7.4).fillColor(SUAVE).text(M(rot), ML + 12, yy, { width: UTIL - 18, characterSpacing: 0.9, lineBreak: false })
      doc.font('cuerpo').fontSize(9.8).fillColor(TEXTO).text(tx, ML + 12, yy + 11, { width: UTIL - 18, lineGap: 2.8 })
      doc.y = yy + h
    })
    if (aviso) { doc.font('cuerpo').fontSize(7.8).fillColor(SUAVE).text(aviso, ML, doc.y - 4, { width: UTIL }); doc.moveDown(0.8) }
    doc.moveDown(0.4)
  }

  const ejercicio = (e: { consigna: string; lineas: number }) => {
    const h = hh(e.consigna, 'cuerpo', 10.2, UTIL - 28)
    salto(h + 44 + e.lineas * 22)
    const y = doc.y
    doc.roundedRect(ML, y, UTIL, h + 34, 5).lineWidth(1).strokeColor(look.acento).stroke()
    doc.font('medio').fontSize(7.6).fillColor(acentoTxt).text(M('Ejercicio'), ML + 14, y + 10, { width: UTIL - 28, characterSpacing: 1.1 })
    doc.font('cuerpo').fontSize(10.2).fillColor(TEXTO).text(e.consigna, ML + 14, y + 22, { width: UTIL - 28, lineGap: 3 })
    doc.y = y + h + 34 + 8
    for (let r = 0; r < e.lineas; r++) { doc.moveTo(ML, doc.y + 14).lineTo(W - MR, doc.y + 14).lineWidth(0.5).strokeColor('#cbd5e1').stroke(); doc.y += 22 }
    doc.y += 8
  }

  const textoBoton = contraste(look.acento, '#ffffff') >= contraste(look.acento, '#111111') ? '#ffffff' : '#111111'
  /** Imagen dentro del texto (a todo el ancho, con pie opcional). Si no se pudo descargar, no se dibuja nada. */
  const imagenBloque = (b: Extract<Bloque, { t: 'imagen' }>) => {
    const buf = o.imagenesBloque?.get(b.url)
    if (!buf) return
    try {
      const dim = (doc as unknown as { openImage: (x: Buffer) => { width: number; height: number } }).openImage(buf)
      const h = Math.min(UTIL * (dim.height / dim.width), H - MT - MB - 60, 300)
      salto(h + (b.pie ? 34 : 18)); const y = doc.y
      doc.image(buf, ML, y, { fit: [UTIL, h], align: 'center' }); doc.y = y + h + 6
      if (b.pie) doc.font('cuerpo').fontSize(8).fillColor(SUAVE).text(b.pie, ML, doc.y, { width: UTIL, align: 'center', lineGap: 2 })
      doc.moveDown(0.9)
    } catch { /* imagen ilegible: se omite */ }
  }
  /** Botón clicable (los lectores de PDF abren el enlace). */
  const botonLink = (texto: string, url: string) => {
    salto(56); const y = doc.y + 4, w = Math.min(UTIL, 230), x = ML + (UTIL - w) / 2
    doc.roundedRect(x, y, w, 32, look.boton === 'pill' ? 16 : 4).fill(look.acento)
    doc.font('medio').fontSize(10).fillColor(textoBoton).text(texto, x + 6, y + 11, { width: w - 12, align: 'center', lineBreak: false })
    doc.link(x, y, w, 32, url); doc.y = y + 42
  }
  /** Aviso de un regalo: título, descripción, botón y QR. Solo se abre desde el libro. */
  const cajaRegalo = (r: RegaloPdf) => {
    const alto = 112, q = 84, ancho = UTIL - q - 44
    salto(alto + 14); const y = doc.y
    doc.roundedRect(ML, y, UTIL, alto, 6).fill(fondoSuave); doc.rect(ML, y, 4, alto).fill(look.acento)
    doc.font('medio').fontSize(7.4).fillColor(acentoTxt).text(M('Regalo para ti'), ML + 16, y + 12, { width: ancho, characterSpacing: 1.1 })
    doc.font('titulo').fontSize(12.5).fillColor(TEXTO).text(r.regalo.titulo, ML + 16, y + 24, { width: ancho, lineGap: 1, height: 30, ellipsis: true })
    doc.font('cuerpo').fontSize(8.6).fillColor(TEXTO).text(r.regalo.descripcion, ML + 16, y + 52, { width: ancho, lineGap: 2, height: 28, ellipsis: true })
    const by = y + alto - 30
    doc.roundedRect(ML + 16, by, 120, 22, 11).fill(look.acento)
    doc.font('medio').fontSize(8.6).fillColor(textoBoton).text('Abrir el regalo', ML + 16, by + 7, { width: 120, align: 'center', lineBreak: false })
    doc.link(ML + 16, by, 120, 22, r.url)
    const qx = W - MR - q - 12
    doc.image(r.qr, qx, y + 12, { width: q }); doc.link(qx, y + 12, q, q, r.url)
    doc.font('cuerpo').fontSize(6.4).fillColor(SUAVE).text('Escanea el QR', qx, y + 12 + q + 3, { width: q, align: 'center', lineBreak: false })
    doc.y = y + alto + 14
  }

  const bloque = (b: Bloque) => {
    switch (b.t) {
      case 'p': parrafo(b.texto); break
      case 'h': salto(96); doc.moveDown(0.3); doc.font('titulo').fontSize(13 * Math.min(look.escala, 1.1)).fillColor(TEXTO).text(M(b.texto), ML, doc.y, { width: UTIL, lineGap: 2 }); doc.moveDown(0.5); break
      case 'lista': lista(b.items, b.numerada); break
      case 'checklist': casillas(b.items); break
      case 'pasos': pasos(b.items, b.titulo); break
      case 'destacado': destacado(b.tipo, b.texto, b.titulo); break
      case 'cita': cita(b.texto, b.autor); break
      case 'cifras': cifras(b.items); break
      case 'grafico': grafico(b); break
      case 'tabla': tabla(b); break
      case 'caso': caso(b); break
      case 'ejercicio': ejercicio(b); break
      case 'imagen': imagenBloque(b); break
      case 'boton': if (/^https:\/\//.test(b.url)) botonLink(b.texto, b.url); break
    }
  }

  // ───── Portada
  if (!kdp) { doc.addPage({ size: [W, H], margin: 0 }); SVGtoPDF(doc, o.portadaSvg, 0, 0, { width: W, height: H, preserveAspectRatio: 'xMidYMid slice', assumePt: true }) }
  numerar = true

  if (premium) {
    marco = false
    nueva(); doc.font('titulo').fontSize(24 * Math.min(look.escala, 1.1)).fillColor(TEXTO).text(M(titulo), ML, H * 0.36, { width: UTIL, align: 'center', lineGap: 2 })
    if (sub) doc.font('cuerpo').fontSize(10.5).fillColor(SUAVE).text(sub, ML + 10, doc.y + 8, { width: UTIL - 20, align: 'center', lineGap: 3 })
    doc.rect(W / 2 - 20, doc.y + 18, 40, 3).fill(look.acento)
    nueva()
    doc.font('medio').fontSize(8.4).fillColor(SUAVE).text(`${titulo}${sub ? ': ' + sub : ''}`, ML, H - 210, { width: UTIL, lineGap: 3 }); doc.moveDown(0.6)
    doc.font('cuerpo').fontSize(8).fillColor(SUAVE).text(`© ${new Date().getFullYear()} ${meta.organizacion}. Todos los derechos reservados.\nNinguna parte de esta obra puede reproducirse ni distribuirse sin autorización por escrito del titular.\nEste libro es material educativo: no sustituye asesoría profesional personalizada. Las cifras citadas indican su fuente; los casos rotulados como ilustrativos son escenarios construidos para enseñar.\n\nAutor: ${meta.autor.nombre}\n${meta.url.replace(/^https?:\/\//, '')}`, ML, doc.y, { width: UTIL, lineGap: 3 })
    marco = true
  }

  // ───── Índice
  nueva(); const pagIndice = doc.bufferedPageRange().count - 1
  tituloSeccion('Contenido')
  const filasIndice: { y: number; pagina: number }[] = []
  const entradas = [...(libro.introduccion ? ['Bienvenida'] : []), ...libro.capitulos.map((c, i) => `${dosDig(i + 1)}  ${c.titulo}`), ...(o.regalos?.length ? ['Zona de regalos'] : []), ...(libro.glosario?.length ? ['Glosario'] : []), ...(libro.fuentes.length ? ['Fuentes'] : []), 'Sobre el autor', 'Tu siguiente paso']
  for (const e of entradas) {
    const h = hh(e, 'medio', 10.5, UTIL - 34, 0)
    // Si la fila no cabe, el índice sigue en otra página y su número se escribe en esa página.
    if (doc.y + h > H - MB - 6) { nueva(); doc.y = MT }
    filasIndice.push({ y: doc.y, pagina: doc.bufferedPageRange().count - 1 }); doc.font('medio').fontSize(10.5).fillColor(TEXTO).text(e, ML, doc.y, { width: UTIL - 34 }); doc.y += Math.max(h, 12) + 9
  }
  const paginas: number[] = []
  const marca = () => { paginas.push(doc.bufferedPageRange().count) }

  if (libro.introduccion) {
    nueva(); marca(); encabezadoCap = 'Bienvenida'
    tituloSeccion('Bienvenida')
    for (const p of libro.introduccion.split(/\n+/).filter(Boolean)) parrafo(p, 10.8)
  }

  // ───── Capítulos
  libro.capitulos.forEach((c, i) => {
    encabezadoCap = `${dosDig(i + 1)} · ${c.titulo}`
    const img = o.imagenes?.[i]
    nueva(); marca()
    if (premium) {
      doc.font('titulo').fontSize(110 * Math.min(look.escala, 1)).fillColor(mezclar(look.acento, '#ffffff', 0.62)).text(dosDig(i + 1), ML, MT + 4, { width: UTIL, lineBreak: false })
      doc.y = MT + 138
    } else {
      doc.font('titulo').fontSize(54 * Math.min(look.escala, 1)).fillColor(mezclar(look.acento, '#ffffff', 0.55)).text(dosDig(i + 1), ML, MT - 4, { width: UTIL, lineBreak: false })
      doc.y = MT + 58
    }
    doc.font('titulo').fontSize((premium ? 23 : 20) * Math.min(look.escala, 1.12)).fillColor(TEXTO).text(M(c.titulo), ML, doc.y, { width: UTIL, lineGap: 2 })
    doc.rect(ML, doc.y + 8, 44, 4).fill(look.acento); doc.y += 26
    if (c.bajada) { doc.font(look.nota ? 'nota' : 'cuerpo').fontSize(look.nota ? 13 : 11).fillColor(SUAVE).text(c.bajada, ML, doc.y, { width: UTIL, lineGap: 3 }); doc.moveDown(0.9) }
    if (img) { try { const hI = Math.min(UTIL * 0.62, H - MB - doc.y - 60); if (hI > 90) { doc.image(img, ML, doc.y, { cover: [UTIL, hI], align: 'center', valign: 'center' }); doc.y += hI + 14 } } catch { /* sin imagen */ } }
    if (premium) nueva()
    for (const b of c.bloques) bloque(b)
    for (const r of o.regalos || []) if (r.regalo.capitulo === i) cajaRegalo(r)
  })

  if (o.regalos?.length) {
    nueva(); marca(); encabezadoCap = 'Zona de regalos'
    tituloSeccion('Zona de regalos')
    parrafo('Por llegar hasta aquí, esto es tuyo. Cada regalo vive en nuestra plataforma y se abre solo desde este libro: toca el botón o escanea el QR con la cámara de tu celular. Vuelve a este PDF cuando quieras entrar de nuevo.', 10)
    for (const r of o.regalos) cajaRegalo(r)
  }

  if (libro.glosario?.length) {
    nueva(); marca(); encabezadoCap = 'Glosario'
    tituloSeccion('Glosario')
    for (const g of libro.glosario) {
      const h = hh(g.definicion, 'cuerpo', 9.8, UTIL, 2.6) + 22; salto(h)
      doc.font('medio').fontSize(10.6).fillColor(acentoTxt).text(g.termino, ML, doc.y, { width: UTIL })
      doc.font('cuerpo').fontSize(9.8).fillColor(TEXTO).text(g.definicion, ML, doc.y + 1, { width: UTIL, lineGap: 2.6 }); doc.moveDown(0.9)
    }
  }
  if (libro.fuentes.length) {
    nueva(); marca(); encabezadoCap = 'Fuentes'
    tituloSeccion('Fuentes')
    parrafo('Cada cifra del libro se tomó de estas fuentes públicas. Consulta el enlace para ver el dato completo y su contexto.', 9.6, SUAVE)
    for (const f of libro.fuentes) { const t = `${f.texto}\n${f.url}`; const h = hh(t, 'cuerpo', 8.6, UTIL, 2) + 8; salto(h); doc.font('cuerpo').fontSize(8.6).fillColor(TEXTO).text(f.texto, ML, doc.y, { width: UTIL, lineGap: 2 }); doc.font('cuerpo').fontSize(7.8).fillColor(acentoTxt).text(f.url, ML, doc.y, { width: UTIL, link: f.url, underline: true }); doc.moveDown(0.7) }
  }

  nueva(); marca(); encabezadoCap = 'Sobre el autor'
  tituloSeccion('Sobre el autor')
  if (meta.autor.foto) { try { const r = 38, cx = ML + r, cy = doc.y + r; doc.save(); doc.circle(cx, cy, r).clip(); doc.image(meta.autor.foto, cx - r, cy - r, { cover: [r * 2, r * 2], align: 'center', valign: 'center' }); doc.restore(); doc.circle(cx, cy, r).lineWidth(1.5).strokeColor(look.acento).stroke(); doc.y = cy + r + 14 } catch { /* sin foto */ } }
  doc.font('titulo').fontSize(15).fillColor(TEXTO).text(meta.autor.nombre, ML, doc.y, { width: UTIL }); doc.moveDown(0.3)
  if (meta.autor.titulo) { doc.font('medio').fontSize(9.5).fillColor(acentoTxt).text(meta.autor.titulo, ML, doc.y, { width: UTIL, lineGap: 2 }); doc.moveDown(0.9) }
  if (meta.autor.bio) parrafo(meta.autor.bio, 10.2)

  nueva(); marca(); encabezadoCap = 'Tu siguiente paso'
  tituloSeccion('Tu siguiente paso')
  parrafo(libro.cierre || `Lo aprendido solo sirve si lo aplicas. Si quieres hacerlo con acompañamiento, ${meta.organizacion} te ayuda a llevarlo a la práctica.`, 11)
  const boton = (txt: string, url: string, lleno: boolean) => {
    salto(48); const y = doc.y + 4
    if (lleno) doc.roundedRect(ML, y, UTIL, 36, look.boton === 'pill' ? 18 : 4).fill(look.acento); else doc.roundedRect(ML, y, UTIL, 36, look.boton === 'pill' ? 18 : 4).lineWidth(1.2).strokeColor(look.acento).stroke()
    doc.font('medio').fontSize(10.5).fillColor(lleno ? (contraste(look.acento, '#ffffff') >= contraste(look.acento, '#111111') ? '#ffffff' : '#111111') : acentoTxt).text(txt, ML, y + 12, { width: UTIL, align: 'center', lineBreak: false })
    doc.link(ML, y, UTIL, 36, url); doc.y = y + 48
  }
  const wa = `https://wa.me/${meta.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(`Hola, leí el libro «${titulo}» (ACA-${meta.slug})`)}`
  boton(brief.cta_texto ? brief.cta_texto.slice(0, 40) : 'Escríbenos por WhatsApp', brief.cta_url || wa, true)
  if (brief.cta_url) boton('Escríbenos por WhatsApp', wa, false)

  if (premium && !kdp) {
    marco = false
    doc.addPage({ size: [W, H], margin: 0 })
    doc.rect(0, 0, W, H).fill(look.fondo); doc.rect(ML, MT + 6, 44, 4).fill(look.acento)
    doc.font('titulo').fontSize(19 * Math.min(look.escala, 1.1)).fillColor(look.texto).text(M(titulo), ML, MT + 26, { width: UTIL, lineGap: 2 })
    if (libro.contraportada) doc.font('cuerpo').fontSize(10.6).fillColor(look.texto).opacity(0.9).text(libro.contraportada, ML, doc.y + 16, { width: UTIL, lineGap: 4 }).opacity(1)
    doc.font('medio').fontSize(9.5).fillColor(look.acento).text(meta.autor.nombre, ML, H - 100, { width: UTIL })
    doc.font('medio').fontSize(8.6).fillColor(look.texto).text(`${meta.organizacion}  ·  ${meta.url.replace(/^https?:\/\//, '')}`, ML, H - 54, { width: UTIL, link: meta.url, lineBreak: false })
    marco = true
  }

  filasIndice.forEach((f, i) => {
    doc.switchToPage(f.pagina)
    const mb = doc.page.margins.bottom; doc.page.margins.bottom = 0
    doc.font('medio').fontSize(10.5).fillColor(acentoTxt).text(String(paginas[i] ?? ''), W - MR - 28, f.y, { width: 28, align: 'right', lineBreak: false })
    doc.page.margins.bottom = mb
  })
  const total = doc.bufferedPageRange().count
  doc.flushPages(); doc.end()
  return { buffer: await fin, paginas: total }
}

/** Fuentes del libro: los datos investigados aprobados, con enlace. */
export function fuentesDe(hechos: { aprobado: boolean; fuente: string; url: string; anio: string; dato: string }[]): Fuente[] {
  const vistos = new Set<string>(), out: Fuente[] = []
  for (const h of hechos.filter((x) => x.aprobado)) { if (vistos.has(h.url)) continue; vistos.add(h.url); out.push({ texto: `${h.fuente}${h.anio ? ` (${h.anio})` : ''} — ${h.dato}`, url: h.url }) }
  return out
}
