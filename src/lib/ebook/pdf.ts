// PDF vectorial del ebook (pdfkit): tipografías incrustadas, texto seleccionable, portada del generador vectorial y recuadros dibujados.
// Tamaño 400×600 pt (relación 2:3, cómodo en celular y en Kindle) o 432×648 pt (6×9 in, Amazon KDP). Los cuatro niveles comparten este maquetador:
// el 2 agrega bienvenida, ideas clave, listas y reflexiones; el 3 (Pro), infografías vectoriales, ejercicios, plantillas y glosario;
// el 4 (Premium), portadilla, página legal, aperturas de capítulo, bonos, foto del autor y contraportada.
import PDFDocument from 'pdfkit'
import SVGtoPDF from 'svg-to-pdfkit'
import { rutaFuente, type FuenteId } from '@/lib/vectorial/texto'
import { contraste, mezclar } from '@/lib/vectorial/color'
import type { Look } from '@/lib/vectorial/estilos'
import type { ContenidoEbook, NivelEbook } from './tipos'

const TEXTO = '#1f2937', SUAVE = '#6b7280'

const tildes = (s: string) => s
const dosDig = (n: number) => String(n).padStart(2, '0')
const horasTxt = (h: number) => (h ? `${String(h).replace('.', ',')} h` : '')

export interface OpcionesPdf { nivel: NivelEbook; look: Look; portadaSvg: string; kdp?: boolean; autorFoto?: Buffer }

export async function renderPdf(c: ContenidoEbook, o: OpcionesPdf): Promise<{ buffer: Buffer; paginas: number }> {
  const { look, nivel } = o
  const { base } = c
  const kdp = !!o.kdp
  // KDP: 6×9 in (432×648 pt), sin portada (se sube aparte) y márgenes de 0,625 in a los lados (el mínimo de KDP es 0,375 in de lado interior y 0,25 in de exterior).
  const W = kdp ? 432 : 400, H = kdp ? 648 : 600
  const ML = kdp ? 45 : 46, MR = ML, MT = kdp ? 62 : 58, MB = kdp ? 62 : 58
  const UTIL = W - ML - MR
  const pro = nivel >= 3, premium = nivel >= 4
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
  let numerar = false, marco = true
  doc.on('pageAdded', () => {
    if (!numerar || !marco) return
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

  // ───── Piezas del nivel Pro: infografías vectoriales dibujadas con los datos del curso (cuentas, no estimaciones)
  const plural = (n: number, uno: string, varios: string) => (n === 1 ? uno : varios)
  const tituloSeccion = (t: string) => {
    doc.font('titulo').fontSize(22 * Math.min(look.escala, 1.1)).fillColor(TEXTO).text(M(t), ML, MT, { width: UTIL })
    doc.rect(ML, doc.y + 6, 40, 3.5).fill(look.acento); doc.y += 28
  }
  /** Recorrido del curso: un punto por módulo, el actual resaltado (sale de la malla). */
  const recorrido = (i: number, n: number) => {
    if (n < 2) return
    const y = doc.y + 8, x0 = ML + 6, x1 = W - MR - 6, claro = mezclar(look.acento, '#ffffff', 0.35)
    doc.moveTo(x0, y).lineTo(x1, y).lineWidth(1).strokeColor(mezclar(look.acento, '#ffffff', 0.6)).stroke()
    for (let j = 0; j < n; j++) {
      const x = x0 + (j * (x1 - x0)) / (n - 1)
      if (j === i) doc.circle(x, y, 6).fill(look.acento)
      else if (j < i) doc.circle(x, y, 3.6).fill(claro)
      else doc.circle(x, y, 3.6).lineWidth(1).fillAndStroke('#ffffff', claro)
    }
    doc.y = y + 16
  }
  /** Tres cifras del módulo: horas, temas y objetivos (conteos reales de la malla). */
  const cifras = (k: ContenidoEbook['capitulos'][number]) => {
    const datos: [string, string][] = [[k.horas ? String(k.horas).replace('.', ',') : '—', plural(Number(k.horas), 'hora', 'horas')], [String(k.temas.length), plural(k.temas.length, 'tema', 'temas')], [String(k.objetivos.length), plural(k.objetivos.length, 'objetivo', 'objetivos')]]
    salto(66)
    const gap = 8, w = (UTIL - gap * 2) / 3, y = doc.y
    datos.forEach(([num, rot], j) => {
      const x = ML + j * (w + gap)
      doc.roundedRect(x, y, w, 52, 5).fill(fondoSuave)
      doc.font('titulo').fontSize(21 * Math.min(look.escala, 1)).fillColor(acentoTxt).text(num, x, y + 8, { width: w, align: 'center', lineBreak: false })
      doc.font('medio').fontSize(7).fillColor(SUAVE).text(M(rot), x, y + 36, { width: w, align: 'center', characterSpacing: 1, lineBreak: false })
    })
    doc.y = y + 52 + 14
  }
  /** Proceso en pasos: círculos numerados unidos por una línea. */
  const proceso = (pasos: string[]) => {
    etiqueta('Cómo se hace')
    const filas = pasos.map((t) => ({ t, h: Math.max(22, doc.font('cuerpo').fontSize(10).heightOfString(t, { width: UTIL - 36, lineGap: 2.4 }) + 8) }))
    salto(Math.min(filas.reduce((t, f) => t + f.h, 0) + 8, H - MT - MB - 40))
    filas.forEach((f, j) => {
      salto(f.h + 4)
      const y = doc.y
      if (j < filas.length - 1) doc.moveTo(ML + 10, y + 21).lineTo(ML + 10, y + f.h + 1).lineWidth(1.4).strokeColor(mezclar(look.acento, '#ffffff', 0.55)).stroke()
      doc.circle(ML + 10, y + 11, 10).fill(look.acento)
      doc.font('titulo').fontSize(10).fillColor(contraste(look.acento, '#ffffff') >= contraste(look.acento, '#111111') ? '#ffffff' : '#111111').text(String(j + 1), ML, y + 6.4, { width: 20, align: 'center', lineBreak: false })
      doc.font('cuerpo').fontSize(10).fillColor(TEXTO).text(f.t, ML + 32, y + 5, { width: UTIL - 32, lineGap: 2.4 })
      doc.y = y + f.h
    })
    doc.moveDown(0.8)
  }
  /** Sin el método / con el método, en dos columnas. */
  const comparacion = (cmp: { antes: string[]; despues: string[] }) => {
    const gap = 10, w = (UTIL - gap) / 2, pad = 10
    const alto = (items: string[]) => items.reduce((t, x) => t + doc.font('cuerpo').fontSize(9.2).heightOfString(x, { width: w - pad * 2 - 12, lineGap: 2 }) + 6, 0)
    const h = Math.max(alto(cmp.antes), alto(cmp.despues)) + 34
    salto(h + 8)
    const y = doc.y
    const col = (x: number, rot: string, items: string[], bg: string, tinta: string, punto: string) => {
      doc.roundedRect(x, y, w, h, 5).fill(bg)
      doc.font('medio').fontSize(7.4).fillColor(tinta).text(M(rot), x + pad, y + 10, { width: w - pad * 2, characterSpacing: 1 })
      let yy = y + 26
      for (const it of items) {
        const th = doc.font('cuerpo').fontSize(9.2).heightOfString(it, { width: w - pad * 2 - 12, lineGap: 2 })
        doc.circle(x + pad + 2.5, yy + 5, 2.2).fill(punto)
        doc.font('cuerpo').fontSize(9.2).fillColor(TEXTO).text(it, x + pad + 12, yy, { width: w - pad * 2 - 12, lineGap: 2 })
        yy += th + 6
      }
    }
    col(ML, 'Sin el método', cmp.antes, '#f3f4f6', '#6b7280', '#9ca3af')
    col(ML + w + gap, 'Con el método', cmp.despues, fondoSuave, acentoTxt, look.acento)
    doc.y = y + h + 14
  }
  /** Hoja para escribir: consigna y renglones. */
  const ejercicio = (e: { consigna: string; lineas: number }) => {
    const h = doc.font('cuerpo').fontSize(10.2).heightOfString(e.consigna, { width: UTIL - 30, lineGap: 3 })
    salto(h + 44 + e.lineas * 22)
    const y = doc.y
    doc.roundedRect(ML, y, UTIL, h + 34, 5).lineWidth(1).strokeColor(look.acento).stroke()
    doc.font('medio').fontSize(7.6).fillColor(acentoTxt).text(M('Ejercicio'), ML + 14, y + 10, { width: UTIL - 28, characterSpacing: 1.1 })
    doc.font('cuerpo').fontSize(10.2).fillColor(TEXTO).text(e.consigna, ML + 14, y + 22, { width: UTIL - 28, lineGap: 3 })
    doc.y = y + h + 34 + 8
    for (let r = 0; r < e.lineas; r++) { doc.moveTo(ML, doc.y + 14).lineTo(W - MR, doc.y + 14).lineWidth(0.5).strokeColor('#cbd5e1').stroke(); doc.y += 22 }
    doc.y += 8
  }
  /** Plantilla imprimible: campos con renglón para completar. */
  const plantilla = (t: { titulo: string; campos: string[] }) => {
    const h = 48 + t.campos.length * 36
    salto(h + 10)
    const y = doc.y
    doc.roundedRect(ML, y, UTIL, h, 5).lineWidth(1).strokeColor('#cbd5e1').stroke()
    doc.rect(ML, y, UTIL, 34).fill(fondoSuave)
    doc.font('medio').fontSize(7.6).fillColor(acentoTxt).text(M('Plantilla para imprimir'), ML + 14, y + 6, { width: UTIL - 28, characterSpacing: 1.1, lineBreak: false })
    doc.font('titulo').fontSize(10.5).fillColor(TEXTO).text(t.titulo, ML + 14, y + 18, { width: UTIL - 28, lineBreak: false })
    t.campos.forEach((cp, j) => {
      const yy = y + 46 + j * 36
      doc.font('medio').fontSize(8.4).fillColor(SUAVE).text(cp, ML + 14, yy, { width: UTIL - 28, lineBreak: false })
      doc.moveTo(ML + 14, yy + 24).lineTo(W - MR - 14, yy + 24).lineWidth(0.5).strokeColor('#94a3b8').stroke()
    })
    doc.y = y + h + 12
  }

  // ───── Portada (a sangre, vectorial). El PDF de KDP no lleva portada: Amazon pide la cubierta como archivo aparte.
  if (!kdp) {
    doc.addPage({ size: [W, H], margin: 0 })
    SVGtoPDF(doc, o.portadaSvg, 0, 0, { width: W, height: H, preserveAspectRatio: 'xMidYMid slice', assumePt: true })
  }
  numerar = true

  // ───── Premium: portadilla y página legal (sin encabezado)
  if (premium) {
    marco = false
    doc.addPage({ size: [W, H], margins: { top: MT, bottom: MB, left: ML, right: MR } })
    doc.font('titulo').fontSize(24 * Math.min(look.escala, 1.1)).fillColor(TEXTO).text(M(base.titulo), ML, H * 0.36, { width: UTIL, align: 'center', lineGap: 2 })
    if (base.subtitulo) doc.font('cuerpo').fontSize(10.5).fillColor(SUAVE).text(base.subtitulo, ML + 10, doc.y + 8, { width: UTIL - 20, align: 'center', lineGap: 3 })
    doc.rect(W / 2 - 20, doc.y + 18, 40, 3).fill(look.acento)
    doc.addPage({ size: [W, H], margins: { top: MT, bottom: MB, left: ML, right: MR } })
    const anio = new Date().getFullYear()
    doc.font('medio').fontSize(8.4).fillColor(SUAVE).text(`${base.titulo}${base.subtitulo ? ': ' + base.subtitulo : ''}`, ML, H - 200, { width: UTIL, lineGap: 3 })
    doc.moveDown(0.6)
    doc.font('cuerpo').fontSize(8).fillColor(SUAVE).text(`© ${anio} ${base.organizacion}. Todos los derechos reservados.\nNinguna parte de esta obra puede reproducirse ni distribuirse sin autorización por escrito del titular.\nEste ebook es material educativo: no sustituye asesoría profesional personalizada.\n\nAutor: ${base.autor.nombre}\n${base.url.replace(/^https?:\/\//, '')}`, ML, doc.y, { width: UTIL, lineGap: 3 })
    marco = true
  }

  // ───── Índice (se completa al final con las páginas reales)
  doc.addPage({ size: [W, H], margins: { top: MT, bottom: MB, left: ML, right: MR } })
  const paginaIndice = doc.bufferedPageRange().count - 1
  tituloSeccion('Contenido')
  const filasIndice: { y: number; titulo: string; pagina: number }[] = []
  const entradas = [
    ...(c.introduccion ? ['Bienvenida'] : []), ...(premium ? ['Cómo usar este ebook'] : []),
    ...c.capitulos.map((k, i) => `${dosDig(i + 1)}  ${k.titulo}`),
    ...(c.glosario?.length ? ['Glosario'] : []), ...(premium ? ['Bonos'] : []), 'Sobre el autor', 'Tu siguiente paso',
  ]
  for (const e of entradas) {
    const h = doc.font('medio').fontSize(10.5).heightOfString(e, { width: UTIL - 34 })
    // Si la fila no cabe, el índice sigue en una página nueva (y los números de página se escriben en la página de cada fila, no solo en la primera).
    if (doc.y + h > H - MB - 6) { doc.addPage({ size: [W, H], margins: { top: MT, bottom: MB, left: ML, right: MR } }); doc.y = MT }
    filasIndice.push({ y: doc.y, titulo: e, pagina: doc.bufferedPageRange().count - 1 })
    doc.font('medio').fontSize(10.5).fillColor(TEXTO).text(e, ML, doc.y, { width: UTIL - 34 })
    doc.y += Math.max(h, 12) + 9
  }
  const paginas: number[] = []
  const marca = () => { paginas.push(doc.bufferedPageRange().count) }
  const nueva = () => doc.addPage({ size: [W, H], margins: { top: MT, bottom: MB, left: ML, right: MR } })

  // ───── Bienvenida (nivel 2 en adelante)
  if (c.introduccion) {
    nueva(); marca()
    tituloSeccion('Bienvenida')
    for (const p of c.introduccion.split(/\n+/).filter(Boolean)) parrafo(p, 10.6)
    if (base.aprenderas.length) { doc.moveDown(0.5); etiqueta('En este ebook'); vinetas(base.aprenderas.slice(0, 6)) }
  }
  if (premium) {
    nueva(); marca()
    tituloSeccion('Cómo usar este ebook')
    parrafo('Cada capítulo corresponde a un módulo del curso y sigue el mismo orden: una idea clave, el método paso a paso, una práctica y una lista de verificación.', 10.4)
    vinetas(['Lee un capítulo por sesión y detente en cada ejercicio: es donde se aprende de verdad.', 'Imprime las plantillas o completa los renglones en tu pantalla.', 'Cierra cada capítulo marcando la lista de verificación antes de pasar al siguiente.', 'Al final encontrarás el glosario, dos bonos y el plan para llevarlo a tu negocio.'])
  }

  // ───── Capítulos
  const nCap = c.capitulos.length
  c.capitulos.forEach((k, i) => {
    if (premium) {
      // Apertura: una página entera con el número, el título, lo que lograrás y la idea clave.
      nueva(); marca()
      doc.font('titulo').fontSize(110 * Math.min(look.escala, 1)).fillColor(mezclar(look.acento, '#ffffff', 0.62)).text(dosDig(i + 1), ML, MT + 10, { width: UTIL, lineBreak: false })
      doc.y = MT + 150
      doc.font('titulo').fontSize(23 * Math.min(look.escala, 1.12)).fillColor(TEXTO).text(M(tildes(k.titulo)), ML, doc.y, { width: UTIL, lineGap: 2 })
      doc.rect(ML, doc.y + 8, 44, 4).fill(look.acento); doc.y += 28
      doc.font('medio').fontSize(8).fillColor(SUAVE).text([`Módulo ${i + 1} de ${nCap}`, horasTxt(k.horas)].filter(Boolean).join('  ·  '), ML, doc.y, { width: UTIL }); doc.moveDown(1.4)
      if (k.objetivos.length) { etiqueta('Lo que lograrás'); vinetas(k.objetivos) }
      if (k.idea_clave) { doc.y = Math.max(doc.y + 6, H - MB - 120); recuadro('Idea clave', k.idea_clave, look.nota ? 'cuerpo' : 'medio', 11) }
      nueva()
      doc.font('medio').fontSize(8).fillColor(acentoTxt).text(M(`Capítulo ${i + 1}`), ML, MT - 8, { width: UTIL, characterSpacing: 1.1 })
      doc.font('titulo').fontSize(15 * Math.min(look.escala, 1.1)).fillColor(TEXTO).text(M(tildes(k.titulo)), ML, doc.y + 2, { width: UTIL, lineGap: 1.5 })
      doc.y += 12
    } else {
      nueva(); marca()
      doc.font('titulo').fontSize(54 * Math.min(look.escala, 1)).fillColor(mezclar(look.acento, '#ffffff', 0.55)).text(dosDig(i + 1), ML, MT - 4, { width: UTIL, lineBreak: false })
      doc.y = MT + 58
      doc.font('titulo').fontSize(20 * Math.min(look.escala, 1.12)).fillColor(TEXTO).text(M(tildes(k.titulo)), ML, doc.y, { width: UTIL, lineGap: 1.5 })
      doc.rect(ML, doc.y + 6, 40, 3.5).fill(look.acento)
      doc.y += 20
      const meta = [`Módulo ${i + 1} de ${nCap}`, horasTxt(k.horas)].filter(Boolean).join('  ·  ')
      doc.font('medio').fontSize(8).fillColor(SUAVE).text(meta, ML, doc.y, { width: UTIL }); doc.moveDown(1.1)
    }
    if (pro) { recorrido(i, nCap); cifras(k) }
    if (k.idea_clave && !premium) recuadro('Idea clave', k.idea_clave)
    if (k.resumen) parrafo(k.resumen)
    if (k.proceso?.length) proceso(k.proceso)
    if (k.objetivos.length && !premium) { etiqueta('Lo que lograrás'); vinetas(k.objetivos) }
    if (k.temas.length) { etiqueta('Temas'); vinetas(k.temas) }
    if (k.comparacion) comparacion(k.comparacion)
    if (k.practica) recuadro('Práctica', k.practica, 'cuerpo', 10.2)
    if (k.checklist?.length) { etiqueta('Lista de verificación'); casillas(k.checklist) }
    if (k.ejercicio || k.plantilla) {
      salto(k.ejercicio ? 220 : 190)
      etiqueta(`Taller del capítulo ${i + 1}`)
      if (k.ejercicio) ejercicio(k.ejercicio)
      if (k.plantilla) plantilla(k.plantilla)
    }
    if (k.reflexion) {
      const h = doc.font(look.nota ? 'nota' : 'cuerpo').fontSize(11).heightOfString(k.reflexion, { width: UTIL })
      salto(h + 64)
      etiqueta('Para pensar')
      doc.font(look.nota ? 'nota' : 'cuerpo').fontSize(look.nota ? 14 : 10.6).fillColor(TEXTO).text(`«${k.reflexion}»`, ML, doc.y, { width: UTIL, lineGap: 3 }); doc.moveDown(0.6)
      for (let r = 0; r < 3 && hay(20); r++) { doc.moveTo(ML, doc.y + 10).lineTo(W - MR, doc.y + 10).lineWidth(0.5).strokeColor('#d1d5db').stroke(); doc.y += 20 }
    }
  })

  // ───── Glosario (nivel 3 en adelante)
  if (c.glosario?.length) {
    nueva(); marca()
    tituloSeccion('Glosario')
    for (const g of c.glosario) {
      const h = doc.font('cuerpo').fontSize(9.8).heightOfString(g.definicion, { width: UTIL, lineGap: 2.6 }) + 22
      salto(h)
      doc.font('medio').fontSize(10.6).fillColor(acentoTxt).text(g.termino, ML, doc.y, { width: UTIL })
      doc.font('cuerpo').fontSize(9.8).fillColor(TEXTO).text(g.definicion, ML, doc.y + 1, { width: UTIL, lineGap: 2.6 })
      doc.moveDown(0.9)
    }
  }

  // ───── Bonos (Premium): material armado con lo que ya dice el curso
  if (premium) {
    nueva(); marca()
    tituloSeccion('Bonos')
    etiqueta('Bono 1 · Tarjeta de ideas clave')
    parrafo('Una idea por capítulo. Imprímela o déjala a la vista mientras trabajas.', 9.6, SUAVE)
    for (const [i, k] of c.capitulos.entries()) {
      if (!k.idea_clave) continue
      const h = doc.font('medio').fontSize(10).heightOfString(k.idea_clave, { width: UTIL - 46, lineGap: 2.4 }) + 16
      salto(h + 6)
      const y = doc.y
      doc.roundedRect(ML, y, UTIL, h, 5).fill(fondoSuave)
      doc.font('titulo').fontSize(13).fillColor(acentoTxt).text(dosDig(i + 1), ML + 10, y + 7, { width: 26, lineBreak: false })
      doc.font('medio').fontSize(10).fillColor(TEXTO).text(k.idea_clave, ML + 36, y + 8, { width: UTIL - 46, lineGap: 2.4 })
      doc.y = y + h + 6
    }
    nueva()
    etiqueta('Bono 2 · Plan de acción')
    parrafo('Una acción por capítulo para llevar lo aprendido a tu negocio. Marca cada una cuando la termines.', 9.6, SUAVE)
    const acciones = c.capitulos.map((k, i) => ({ n: i + 1, t: k.titulo, a: k.checklist?.[0] || k.practica || '' })).filter((x) => x.a)
    for (const x of acciones) {
      const h = doc.font('cuerpo').fontSize(10).heightOfString(x.a, { width: UTIL - 24, lineGap: 2.4 }) + 24
      salto(h + 6)
      const y = doc.y
      doc.font('medio').fontSize(7.6).fillColor(acentoTxt).text(M(`Paso ${x.n} · ${x.t}`.slice(0, 70)), ML + 24, y, { width: UTIL - 24, characterSpacing: 0.8, lineBreak: false })
      doc.roundedRect(ML, y + 1, 12, 12, 2).lineWidth(1).strokeColor(look.acento).stroke()
      doc.font('cuerpo').fontSize(10).fillColor(TEXTO).text(x.a, ML + 24, y + 13, { width: UTIL - 24, lineGap: 2.4 })
      doc.y = y + h + 4
    }
  }

  // ───── Sobre el autor
  nueva(); marca()
  tituloSeccion('Sobre el autor')
  if (premium && o.autorFoto) {
    try {
      const r = 38, cx = ML + r, cy = doc.y + r
      doc.save(); doc.circle(cx, cy, r).clip(); doc.image(o.autorFoto, cx - r, cy - r, { cover: [r * 2, r * 2], align: 'center', valign: 'center' }); doc.restore()
      doc.circle(cx, cy, r).lineWidth(1.5).strokeColor(look.acento).stroke()
      doc.y = cy + r + 14
    } catch { /* sin foto */ }
  }
  doc.font('titulo').fontSize(15).fillColor(TEXTO).text(base.autor.nombre, ML, doc.y, { width: UTIL }); doc.moveDown(0.3)
  if (base.autor.titulo) { doc.font('medio').fontSize(9.5).fillColor(acentoTxt).text(base.autor.titulo, ML, doc.y, { width: UTIL, lineGap: 2 }); doc.moveDown(0.9) }
  if (base.autor.bio) parrafo(base.autor.bio, 10.2)
  doc.font('medio').fontSize(9).fillColor(SUAVE).text(base.organizacion, ML, doc.y, { width: UTIL })

  // ───── Siguiente paso
  nueva(); marca()
  tituloSeccion('Tu siguiente paso')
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

  // ───── Contraportada (Premium, solo en el PDF de lectura): color de marca a sangre, texto y datos del autor
  if (premium && !kdp) {
    marco = false
    doc.addPage({ size: [W, H], margin: 0 })
    doc.rect(0, 0, W, H).fill(look.fondo)
    doc.rect(ML, MT + 6, 44, 4).fill(look.acento)
    doc.font('titulo').fontSize(19 * Math.min(look.escala, 1.1)).fillColor(look.texto).text(M(base.titulo), ML, MT + 26, { width: UTIL, lineGap: 2 })
    if (c.contraportada) doc.font('cuerpo').fontSize(10.6).fillColor(look.texto).opacity(0.9).text(c.contraportada, ML, doc.y + 16, { width: UTIL, lineGap: 4 }).opacity(1)
    doc.font('medio').fontSize(9.5).fillColor(look.acento).text(base.autor.nombre, ML, H - 118, { width: UTIL })
    if (base.autor.titulo) doc.font('cuerpo').fontSize(8.4).fillColor(look.texto).opacity(0.75).text(base.autor.titulo, ML, doc.y + 2, { width: UTIL, lineGap: 2 }).opacity(1)
    doc.font('medio').fontSize(8.6).fillColor(look.texto).text(`${base.organizacion}  ·  ${base.url.replace(/^https?:\/\//, '')}`, ML, H - 54, { width: UTIL, link: base.url, lineBreak: false })
    marco = true
  }

  // ───── Completar el índice con las páginas reales
  filasIndice.forEach((f, i) => {
    doc.switchToPage(f.pagina)
    const mb = doc.page.margins.bottom
    doc.page.margins.bottom = 0
    doc.font('medio').fontSize(10.5).fillColor(acentoTxt).text(String(paginas[i] ?? ''), W - MR - 28, f.y, { width: 28, align: 'right', lineBreak: false })
    doc.page.margins.bottom = mb
  })
  const total = doc.bufferedPageRange().count
  doc.flushPages()
  doc.end()
  return { buffer: await fin, paginas: total }
}
