// Base común de los PDF del CRM (Estudio ACM, Avalúos, Documentos).
//
// El bug que la originó (D1 del docs/12): jsPDF con Helvetica estándar solo entiende WinAnsi, así que
// todo carácter tipográfico se rompía. «casas de 3–5 dormitorios» salió «casas de 35 dormitorios» y
// «US$ 6.000–30.000» salió «US$/6/000 30/000»: el PDF le entregaba a un cliente un número distinto
// del que decía el estudio. Por eso aquí:
//   1. Se incrusta **Inter** (la fuente del CRM, licencia OFL), que sí tiene guiones, tildes, ², ≈, etc.
//   2. Si la fuente no carga, se **normaliza** el texto a caracteres seguros en vez de romperlo.
//   3. Cabecera y pie con número de página en **todas** las páginas.
//   4. El markdown se pinta de verdad: títulos, viñetas, negritas y tablas con jspdf-autotable.
import type { jsPDF } from 'jspdf'

export const FUENTE = 'Inter'
const cacheFuente: Record<string, string> = {}

async function base64(url: string) {
  if (cacheFuente[url]) return cacheFuente[url]
  const buf = await (await fetch(url)).arrayBuffer()
  let bin = ''
  const bytes = new Uint8Array(buf)
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  cacheFuente[url] = btoa(bin)
  return cacheFuente[url]
}

/** Incrusta Inter. Devuelve el nombre de la fuente a usar; si falla, 'helvetica' y hay que normalizar. */
export async function prepararFuente(doc: jsPDF): Promise<string> {
  try {
    const [reg, neg] = await Promise.all([base64('/fonts/Inter_400Regular.ttf'), base64('/fonts/Inter_700Bold.ttf')])
    doc.addFileToVFS('Inter-Regular.ttf', reg)
    doc.addFont('Inter-Regular.ttf', FUENTE, 'normal')
    doc.addFileToVFS('Inter-Bold.ttf', neg)
    doc.addFont('Inter-Bold.ttf', FUENTE, 'bold')
    doc.setFont(FUENTE, 'normal')
    return FUENTE
  } catch {
    return 'helvetica'
  }
}

/**
 * Deja el texto en caracteres que cualquier fuente del PDF pinta bien. Se usa siempre sobre lo que
 * no es texto de idioma (emojis, símbolos raros) y, si la fuente no cargó, también sobre guiones y
 * comillas: mejor un guion corto que un número pegado a otro.
 */
export function normalizar(t: string, fuenteCargada = true) {
  let s = String(t ?? '')
    .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, '') // emojis: Inter no los tiene
    .replace(/ /g, ' ')
  if (!fuenteCargada) {
    s = s
      .replace(/[–—−]/g, '-')
      .replace(/[‘’]/g, "'")
      .replace(/[“”]/g, '"')
      .replace(/…/g, '...')
      .replace(/≈/g, '~')
      .replace(/²/g, '2')
      .replace(/[^\x20-\xFF\n]/g, '')
  }
  return s
}

export type Marca = { titulo: string; subtitulo?: string }

/** Cabecera y pie en todas las páginas. Se llama al final, cuando ya se sabe cuántas hay. */
export function cabeceraYPie(doc: jsPDF, fuente: string, marca: Marca) {
  const total = doc.getNumberOfPages()
  const ancho = doc.internal.pageSize.getWidth()
  const alto = doc.internal.pageSize.getHeight()
  const fecha = new Date().toLocaleDateString('es-EC', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Guayaquil' })
  for (let i = 1; i <= total; i++) {
    doc.setPage(i)
    doc.setFillColor(17, 24, 39); doc.rect(0, 0, ancho, 14, 'F')
    doc.setTextColor(255, 255, 255); doc.setFont(fuente, 'bold'); doc.setFontSize(9)
    doc.text('321 SOLUCIONES INMOBILIARIAS', 14, 9)
    doc.setFont(fuente, 'normal'); doc.setFontSize(8)
    doc.text(normalizar(marca.titulo, fuente === FUENTE), ancho - 14, 9, { align: 'right' })
    doc.setDrawColor(220, 220, 220); doc.line(14, alto - 12, ancho - 14, alto - 12)
    doc.setTextColor(120, 120, 120); doc.setFontSize(7.5)
    doc.text(normalizar(marca.subtitulo || `Emitido el ${fecha}`, fuente === FUENTE), 14, alto - 7)
    doc.text(`Página ${i} de ${total}`, ancho - 14, alto - 7, { align: 'right' })
  }
  doc.setTextColor(17, 24, 39)
}

type AutoTable = (doc: jsPDF, opts: any) => void

/**
 * Pinta markdown sencillo: títulos (#, ##, ###), viñetas (-, *, 1.), separadores (---), negritas y
 * tablas con barras verticales. Devuelve la altura donde terminó.
 */
export function pintarMarkdown(doc: jsPDF, md: string, y: number, fuente: string, autoTable: AutoTable) {
  const ok = fuente === FUENTE
  const ancho = doc.internal.pageSize.getWidth() - 28
  const limite = doc.internal.pageSize.getHeight() - 20
  const salto = (h: number) => { if (y + h > limite) { doc.addPage(); y = 22 } }
  const lineas = String(md || '').split('\n')

  for (let i = 0; i < lineas.length; i++) {
    const cruda = lineas[i]
    const linea = cruda.trim()
    if (!linea) { y += 2.5; continue }

    // Tabla: bloque de líneas que empiezan con «|».
    if (linea.startsWith('|')) {
      const bloque: string[] = []
      while (i < lineas.length && lineas[i].trim().startsWith('|')) bloque.push(lineas[i++].trim())
      i--
      const filas = bloque
        .filter((l) => l.replace(/[|\-:\s]/g, '') !== '') // la fila |---|---| no es dato
        .map((l) => l.replace(/^\||\|$/g, '').split('|').map((c) => normalizar(c.replace(/\*\*/g, '').trim(), ok)))
      if (filas.length) {
        autoTable(doc, {
          startY: y + 1,
          head: [filas[0]],
          body: filas.slice(1),
          margin: { left: 14, right: 14, top: 22, bottom: 20 },
          styles: { font: fuente, fontSize: 8, cellPadding: 1.6, overflow: 'linebreak' },
          headStyles: { font: fuente, fontStyle: 'bold', fillColor: [241, 245, 249], textColor: [17, 24, 39] },
        })
        y = ((doc as any).lastAutoTable?.finalY || y) + 4
      }
      continue
    }

    // Separador.
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(linea)) {
      salto(4); doc.setDrawColor(225, 225, 225); doc.line(14, y, 14 + ancho, y); y += 4
      continue
    }

    const nivel = (linea.match(/^#+/)?.[0].length) || 0
    const vineta = /^([-*•]|\d+[.)])\s+/.test(linea)
    let texto = linea.replace(/^#+\s*/, '').replace(/^([-*•])\s+/, '')
    const negritaEntera = /^\*\*[^*]+\*\*:?$/.test(texto)
    texto = normalizar(texto.replace(/\*\*/g, '').replace(/`/g, '').replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1 ($2)'), ok)

    const tam = nivel === 1 ? 14 : nivel === 2 ? 12 : nivel >= 3 ? 10.5 : 9.5
    const alto = nivel ? tam * 0.5 : 4.6
    doc.setFont(fuente, nivel || negritaEntera ? 'bold' : 'normal')
    doc.setFontSize(tam)
    if (nivel) y += nivel <= 2 ? 3 : 1.5
    const sangria = vineta ? 5 : 0
    const partes = doc.splitTextToSize(texto, ancho - sangria) as string[]
    salto(alto * Math.min(partes.length, 2))
    if (vineta && !/^\d/.test(linea)) { doc.setFont(fuente, 'bold'); doc.text('•', 15, y); doc.setFont(fuente, 'normal') }
    for (const p of partes) {
      salto(alto)
      doc.text(p, 14 + sangria, y)
      y += alto
    }
    if (nivel) {
      if (nivel <= 2) { doc.setDrawColor(230, 230, 230); doc.line(14, y - 2.5, 14 + ancho, y - 2.5) }
      y += 1.5
    }
  }
  doc.setFont(fuente, 'normal')
  return y
}
