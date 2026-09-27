// PDF del Estudio de mercado (ACM) · D1 del docs/12.
//
// Dos partes:
//   1. El informe, tal como lo escribió el analista, pintado con la base común (`pdf-321.ts`): fuente
//      Unicode, tablas de verdad, cabecera y pie en todas las páginas.
//   2. «Datos del estudio»: los gráficos que pidió Byron, **calculados aquí con los datos del CRM y del
//      Index, no escritos por la IA**. Cada gráfico dice de dónde sale y, si no hay con qué, lo dice en
//      vez de dibujar algo.
//
// Orden pedido por Byron: brecha oferta–demanda, precio por m² por zona, tendencia, mezcla de la
// oferta y tabla de anuncios con enlace.
import type { jsPDF } from 'jspdf'
import { cabeceraYPie, FUENTE, normalizar, pintarMarkdown, prepararFuente } from './pdf-321'
import { respaldo, MUESTRAS_MINIMAS } from './cruces'
import type { PerfilDemanda } from './demanda'

export type FilaIndex = { sector: string; tipo: string; precio_m2: number; muestras?: number; periodo: string; fuente?: string }
export type Fuente = { titulo?: string; url: string }

// Las mismas superficies típicas de Quito que usa el Cruce de datos (`lib/cruces.ts`).
export const PRODUCTOS = [
  { nombre: 'Suite', m2: 45 },
  { nombre: 'Depto. 2 dorm.', m2: 70 },
  { nombre: 'Depto. 3 dorm.', m2: 90 },
  { nombre: 'Casa 3 dorm.', m2: 120 },
]

const norm = (s: string) => String(s || '').trim().toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '')
const titulo = (s: string) => s.replace(/(^|\s)(\p{L})/gu, (_m, sep: string, l: string) => sep + l.toUpperCase())
  .replace(/\s(De|Del|La|Las|Los|Y)(?=\s)/g, (m) => m.toLowerCase())
const usd = (n: number) => '$' + Math.round(n).toLocaleString('es-EC')

/** Las filas de venta más recientes de cada zona del Index. */
export function ultimasVentas(index: FilaIndex[]) {
  const vistos = new Set<string>()
  return [...index]
    .filter((f) => f.tipo === 'venta' && Number(f.precio_m2) > 0)
    .sort((a, b) => String(b.periodo).localeCompare(String(a.periodo)))
    .filter((f) => (vistos.has(f.sector) ? false : (vistos.add(f.sector), true)))
}

/** La zona del estudio dentro del Index, si existe. «Cumbayá centro» encuentra «cumbayá». */
export function zonaEnIndex(zona: string, ventas: FilaIndex[]) {
  const z = norm(zona)
  return ventas.find((f) => norm(f.sector) === z) || ventas.find((f) => z.includes(norm(f.sector)) || norm(f.sector).includes(z)) || null
}

export type DatosGraficos = {
  zona: string
  ventas: (FilaIndex & { firme: boolean; etiqueta: string; esZona: boolean })[]
  fila: FilaIndex | null
  brecha: null | {
    ticket: number
    calidad: string
    precio_m2: number
    firme: boolean
    productos: { nombre: string; m2: number; precio: number; alcanza: boolean }[]
    m2_alcanzables: number
  }
  brechaMotivo: string
  tendencia: { periodo: string; precio_m2: number }[]
  fuentes: Fuente[]
}

export function datosGraficos(zona: string, index: FilaIndex[], perfil: PerfilDemanda | null, fuentes: Fuente[]): DatosGraficos {
  const ventas = ultimasVentas(index)
  const fila = zonaEnIndex(zona, ventas)
  const vivienda = perfil?.familias.find((f) => f.familia === 'vivienda') || null

  let brecha: DatosGraficos['brecha'] = null
  let brechaMotivo = ''
  if (!fila) brechaMotivo = `La zona «${zona}» no está medida en el Index 321: no hay precio por m² con qué comparar.`
  else if (!vivienda?.ticket) brechaMotivo = vivienda?.explicacion || 'No hay presupuestos de vivienda suficientes en el CRM.'
  else {
    const r = respaldo(fila)
    brecha = {
      ticket: vivienda.ticket,
      calidad: vivienda.calidad,
      precio_m2: Number(fila.precio_m2),
      firme: r.firme,
      productos: PRODUCTOS.map((p) => ({ ...p, precio: p.m2 * Number(fila.precio_m2), alcanza: vivienda.ticket! >= p.m2 * Number(fila.precio_m2) })),
      m2_alcanzables: vivienda.ticket / Number(fila.precio_m2),
    }
  }

  const tendencia = fila
    ? index.filter((f) => f.tipo === 'venta' && f.sector === fila.sector).map((f) => ({ periodo: String(f.periodo).slice(0, 7), precio_m2: Number(f.precio_m2) }))
      .sort((a, b) => a.periodo.localeCompare(b.periodo))
    : []

  return {
    zona,
    ventas: ventas.map((f) => ({ ...f, ...respaldo(f), esZona: !!fila && f.sector === fila.sector })).sort((a, b) => b.precio_m2 - a.precio_m2),
    fila, brecha, brechaMotivo, tendencia, fuentes,
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Dibujo. Todo vectorial con jsPDF: nítido al imprimir y sin depender del navegador.
// ─────────────────────────────────────────────────────────────────────────────
type Ctx = { doc: jsPDF; f: string; y: number }
const ANCHO = 182
const nueva = (c: Ctx, h: number) => { if (c.y + h > c.doc.internal.pageSize.getHeight() - 20) { c.doc.addPage(); c.y = 22 } }

function tituloSeccion(c: Ctx, t: string, sub?: string) {
  nueva(c, 22)
  c.y += 4
  c.doc.setFont(c.f, 'bold'); c.doc.setFontSize(11.5); c.doc.setTextColor(17, 24, 39)
  c.doc.text(normalizar(t, c.f === FUENTE), 14, c.y); c.y += 5
  if (sub) {
    c.doc.setFont(c.f, 'normal'); c.doc.setFontSize(8); c.doc.setTextColor(110, 110, 110)
    for (const l of c.doc.splitTextToSize(normalizar(sub, c.f === FUENTE), ANCHO) as string[]) { c.doc.text(l, 14, c.y); c.y += 3.6 }
    c.doc.setTextColor(17, 24, 39)
  }
  c.y += 2
}

function nota(c: Ctx, t: string) {
  c.doc.setFont(c.f, 'normal'); c.doc.setFontSize(8); c.doc.setTextColor(110, 110, 110)
  for (const l of c.doc.splitTextToSize(normalizar(t, c.f === FUENTE), ANCHO) as string[]) { nueva(c, 4); c.doc.text(l, 14, c.y); c.y += 3.6 }
  c.doc.setTextColor(17, 24, 39); c.y += 1
}

/** Barras horizontales: etiqueta, barra y valor. */
function barras(c: Ctx, filas: { etiqueta: string; valor: number; color: [number, number, number]; texto: string }[], linea?: { valor: number; texto: string }) {
  const max = Math.max(...filas.map((x) => x.valor), linea?.valor || 0, 1)
  const x0 = 58, w = ANCHO - (x0 - 14) - 50, h = 5 // 50 mm a la derecha para el valor y su etiqueta
  nueva(c, filas.length * (h + 2) + 8)
  const yIni = c.y
  c.doc.setFontSize(8)
  for (const x of filas) {
    c.doc.setFont(c.f, 'normal'); c.doc.setTextColor(40, 40, 40)
    c.doc.text(normalizar(x.etiqueta, c.f === FUENTE), x0 - 2, c.y + 3.7, { align: 'right' })
    c.doc.setFillColor(...x.color); c.doc.rect(x0, c.y, Math.max(0.5, (x.valor / max) * w), h, 'F')
    c.doc.text(normalizar(x.texto, c.f === FUENTE), x0 + (x.valor / max) * w + 1.5, c.y + 3.7)
    c.y += h + 2
  }
  if (linea) {
    const lx = x0 + (linea.valor / max) * w
    c.doc.setDrawColor(220, 38, 38); c.doc.setLineWidth(0.5)
    c.doc.line(lx, yIni - 2, lx, c.y)
    c.doc.setLineWidth(0.2)
    c.doc.setTextColor(220, 38, 38); c.doc.setFont(c.f, 'bold')
    c.doc.text(normalizar(linea.texto, c.f === FUENTE), Math.min(lx + 1, 14 + ANCHO - 40), yIni - 3)
    c.doc.setFont(c.f, 'normal')
  }
  c.doc.setTextColor(17, 24, 39)
  c.y += 3
}

export function pintarGraficos(c: Ctx, g: DatosGraficos, estadistica: any, autoTable: (d: jsPDF, o: any) => void) {
  c.doc.addPage(); c.y = 24
  c.doc.setFont(c.f, 'bold'); c.doc.setFontSize(14)
  c.doc.text('Datos del estudio', 14, c.y); c.y += 5
  nota(c, 'Estos gráficos los calcula el CRM con sus propios datos y los del Index 321. No los escribe el analista: cada uno dice de dónde sale y, si falta el dato, lo dice.')

  // 1. Brecha oferta–demanda.
  tituloSeccion(c, '1. Brecha entre la oferta y tu demanda',
    'Precio de cada producto típico en la zona (superficie típica de Quito × precio por m² del Index) contra el presupuesto de vivienda de tus leads, depurado por producto.')
  if (g.brecha) {
    const b = g.brecha
    barras(c, b.productos.map((p) => ({
      etiqueta: `${p.nombre} (${p.m2} m²)`, valor: p.precio,
      color: p.alcanza ? [16, 185, 129] : [148, 163, 184], texto: usd(p.precio),
    })), { valor: b.ticket, texto: `Tus leads: ${usd(b.ticket)}` })
    nota(c, `Con ${usd(b.ticket)} alcanzan ${Math.round(b.m2_alcanzables)} m² en ${titulo(g.fila!.sector)} a ${usd(b.precio_m2)}/m². ` +
      `Presupuesto: ${b.calidad === 'cotizado' ? 'cotizaciones emitidas' : b.calidad === 'confirmado' ? 'leads que avanzaron de etapa' : 'presupuestos declarados'} de vivienda, sin el precio repetido de la campaña.` +
      (b.firme ? '' : ` Ojo: el precio de la zona es un indicio (${respaldo(g.fila!).etiqueta}), no una medición.`))
  } else nota(c, `No se puede dibujar: ${g.brechaMotivo}`)

  // 2. Precio por m² por zona.
  tituloSeccion(c, '2. Precio de venta por m² por zona',
    `Index 321, última medición de cada zona. En gris las zonas con menos de ${MUESTRAS_MINIMAS} anuncios o sin enlace: son indicios, no mediciones.`)
  if (g.ventas.length) {
    barras(c, g.ventas.map((v) => ({
      etiqueta: titulo(v.sector) + (v.esZona ? ' (esta zona)' : ''), valor: v.precio_m2,
      color: v.esZona ? [15, 118, 110] : v.firme ? [100, 116, 139] : [214, 219, 226],
      texto: `${usd(v.precio_m2)}${v.firme ? '' : ` · ${v.etiqueta}`}`,
    })))
    if (!g.fila) nota(c, `«${g.zona}» no está en el Index: no se marca en el gráfico.`)
  } else nota(c, 'El Index 321 no tiene precios de venta cargados.')

  // 3. Tendencia.
  tituloSeccion(c, '3. Tendencia del precio en la zona')
  if (g.tendencia.length >= 2) {
    barras(c, g.tendencia.map((t) => ({ etiqueta: t.periodo, valor: t.precio_m2, color: [15, 118, 110], texto: usd(t.precio_m2) })))
  } else {
    nota(c, g.fila
      ? `El Index tiene ${g.tendencia.length === 1 ? 'una sola medición' : 'ninguna medición'} de ${titulo(g.fila.sector)}. Una tendencia necesita al menos dos: se dibuja cuando exista la siguiente medición.`
      : 'La zona no está medida en el Index, así que no hay serie de precios.')
  }

  // 4. Mezcla de la oferta.
  tituloSeccion(c, '4. Oferta propia en la zona')
  const fichas = Number(estadistica?.fichas_crm) || 0
  const comps = Number(estadistica?.comparables) || 0
  if (fichas + comps > 0) {
    autoTable(c.doc, {
      startY: c.y, margin: { left: 14, right: 14, top: 22, bottom: 20 },
      head: [['Origen', 'Cantidad', 'Precio por m² mediano']],
      body: [
        ['Fichas del CRM', String(fichas), estadistica?.precio_m2_mediano_crm ? usd(estadistica.precio_m2_mediano_crm) : '—'],
        ['Comparables de avalúos', String(comps), estadistica?.precio_m2_mediano_comparables ? usd(estadistica.precio_m2_mediano_comparables) : '—'],
      ],
      styles: { font: c.f, fontSize: 8 }, headStyles: { font: c.f, fontStyle: 'bold', fillColor: [241, 245, 249], textColor: [17, 24, 39] },
    })
    c.y = ((c.doc as any).lastAutoTable?.finalY || c.y) + 4
  } else nota(c, 'No hay fichas propias ni comparables de avalúos en esta zona. La mezcla de la oferta queda sin dibujar hasta que exista inventario propio.')

  // 5. Fuentes con enlace.
  tituloSeccion(c, '5. Anuncios y fuentes consultadas', 'Cada enlace que usó la investigación, para verificarlo.')
  if (g.fuentes.length) {
    autoTable(c.doc, {
      startY: c.y, margin: { left: 14, right: 14, top: 22, bottom: 20 },
      head: [['#', 'Fuente', 'Enlace']],
      body: g.fuentes.map((x, i) => [String(i + 1), normalizar(x.titulo || '—', c.f === FUENTE), x.url]),
      styles: { font: c.f, fontSize: 7.5, overflow: 'linebreak' },
      columnStyles: { 0: { cellWidth: 8 }, 1: { cellWidth: 70 }, 2: { textColor: [15, 118, 110] } },
      headStyles: { font: c.f, fontStyle: 'bold', fillColor: [241, 245, 249], textColor: [17, 24, 39] },
      didDrawCell: (d: any) => {
        if (d.section === 'body' && d.column.index === 2) c.doc.link(d.cell.x, d.cell.y, d.cell.width, d.cell.height, { url: String(d.cell.raw) })
      },
    })
    c.y = ((c.doc as any).lastAutoTable?.finalY || c.y) + 4
  } else nota(c, 'Este estudio no guardó enlaces de la investigación.')
}

export async function exportarEstudioPDF(opts: {
  zona: string; operacion: string; producto?: string
  informe: string; estadistica: any; fuentes: Fuente[]
  index: FilaIndex[]; perfil: PerfilDemanda | null
}) {
  const { jsPDF } = await import('jspdf')
  const autoTable = (await import('jspdf-autotable')).default as unknown as (d: jsPDF, o: any) => void
  const doc = new jsPDF()
  const f = await prepararFuente(doc)

  let y = 26
  doc.setFont(f, 'bold'); doc.setFontSize(18); doc.setTextColor(17, 24, 39)
  for (const l of doc.splitTextToSize(normalizar(`Estudio de mercado · ${opts.zona}`, f === FUENTE), 182) as string[]) { doc.text(l, 14, y); y += 8 }
  doc.setFont(f, 'normal'); doc.setFontSize(9); doc.setTextColor(110, 110, 110)
  const op: Record<string, string> = { venta: 'Venta', renta: 'Arriendo mensual', renta_corta: 'Alquiler corto', desarrollo: 'Desarrollo de proyecto', todas: 'Todas las operaciones' }
  doc.text(normalizar(`${op[opts.operacion] || opts.operacion}${opts.producto ? ` · ${opts.producto}` : ''}`, f === FUENTE), 14, y)
  y += 8
  doc.setTextColor(17, 24, 39)

  // El título del informe ya está arriba: no se repite.
  const cuerpo = String(opts.informe || '').replace(/^#\s+Estudio de mercado[^\n]*\n/, '')
  pintarMarkdown(doc, cuerpo, y, f, autoTable)

  pintarGraficos({ doc, f, y: 0 }, datosGraficos(opts.zona, opts.index, opts.perfil, opts.fuentes || []), opts.estadistica, autoTable)

  cabeceraYPie(doc, f, { titulo: `Estudio de mercado · ${opts.zona}` })
  doc.save(`estudio-mercado-${opts.zona.replace(/\s+/g, '-').toLowerCase()}.pdf`)
}
