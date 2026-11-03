// Informe del predio (compra suelta de la página personal): la ficha completa de un predio de Quito en PDF.
// Todo sale de los datos abiertos del Municipio y del SRI en el momento de generarlo; nada lo escribe una IA (regla C).
// Incluye lo que la consulta de prueba oculta: propietario (nunca la cédula de una persona natural), avalúo municipal,
// valor del suelo, capacidad edificatoria, costo del m² construible, riesgos y, si el dueño es empresa, su ficha del SRI.
import PDFDocument from 'pdfkit'
import { rutaFuente } from '@/lib/vectorial/texto'
import { consultarPredio } from '@/lib/predio-consulta'
import type { NormativaPredio } from '@/lib/geoquito'

const COLOR = { tinta: '#292827', piedra: '#666666', filete: '#e3e3e2', vino: '#421d24', violeta: '#714cb6' }
const usd = (v: number | null | undefined) => (v == null || !Number.isFinite(v) ? '—' : '$' + v.toLocaleString('es-EC', { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 }))
const m2 = (v: number | null | undefined) => (v == null || !Number.isFinite(v) ? '—' : `${v.toLocaleString('es-EC', { maximumFractionDigits: 2 })} m²`)
const t = (v: unknown) => (v == null || v === '' ? '—' : String(v))

export interface DatosInforme { clave?: string; lat?: number; lon?: number; direccion?: string }

/** Consulta el predio (con ficha del SRI si el dueño es empresa) y arma el PDF. Lanza error si el Municipio no responde. */
export async function generarInformeLote(d: DatosInforme, para: { nombre: string }): Promise<{ pdf: Buffer; titulo: string }> {
  const p = new URLSearchParams({ sri: '1' })
  if (d.clave) p.set('clave', d.clave)
  if (d.lat != null && d.lon != null) { p.set('lat', String(d.lat)); p.set('lon', String(d.lon)) }
  if (d.direccion) p.set('direccion', d.direccion)
  const { status, body } = await consultarPredio(p)
  if (status !== 200 || !body.normativa) throw new Error(String(body.error || 'El Municipio no devolvió el predio'))
  const n = body.normativa as NormativaPredio
  const cap = body.capacidad as { area_terreno_m2: number; area_planta_baja_m2: number | null; area_computable_m2: number | null; area_bruta_estimada_m2: number | null } | null
  const empresa = body.empresa as { razon_social?: string; estado?: string; actividad?: string; representantes?: string[]; establecimientos?: { nombre: string; direccion: string }[] } | null
  const c = n.catastro, z = n.zonificacion
  const titulo = `Informe del predio ${c?.clave_catastral || ''}`.trim()

  const doc = new PDFDocument({ size: 'A4', margins: { top: 56, bottom: 56, left: 56, right: 56 }, bufferPages: true, info: { Title: titulo, Author: 'AiUDA · 321 Soluciones Inmobiliarias' } })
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

  // Portada breve
  doc.font('r').fontSize(10).fillColor(COLOR.piedra).text('INFORME DEL PREDIO · QUITO')
  doc.moveDown(0.4).font('b').fontSize(24).fillColor(COLOR.tinta).text(c?.clave_catastral ? `Clave catastral ${c.clave_catastral}` : 'Predio consultado')
  doc.moveDown(0.3).font('r').fontSize(11).fillColor(COLOR.piedra).text([body.ubicado, c?.parroquia, n.valoracion_municipal?.administracion].filter(Boolean).join(' · ') || `${n.punto.lat.toFixed(6)}, ${n.punto.lon.toFixed(6)}`)
  doc.moveDown(0.3).fontSize(9).text(`Preparado para ${para.nombre} · ${new Date().toLocaleString('es-EC', { dateStyle: 'long', timeStyle: 'short', timeZone: 'America/Guayaquil' })}`)

  seccion('Propietario')
  fila('Titular', c?.propietario?.oculto ? 'Reservado (persona natural)' : t(c?.propietario?.nombre))
  fila('Tipo', c?.propietario ? (c.propietario.tipo === 'juridica' ? 'Persona jurídica' : 'Persona natural') : '—')
  if (c?.propietario?.tipo === 'juridica') fila('RUC', t(c.propietario.identificacion))
  if (c?.propietario?.total_propietarios && c.propietario.total_propietarios > 1) fila('Copropietarios', String(c.propietario.total_propietarios))
  if (empresa) {
    fila('Razón social (SRI)', t(empresa.razon_social)); fila('Estado en el SRI', t(empresa.estado)); fila('Actividad', t(empresa.actividad))
    if (empresa.representantes?.length) fila('Representante legal', empresa.representantes.join(', '))
    if (empresa.establecimientos?.length) fila('Establecimientos abiertos', empresa.establecimientos.slice(0, 4).map((e) => `${e.nombre || ''} ${e.direccion || ''}`.trim()).join(' · '))
  }

  seccion('Catastro')
  fila('Número de predio', t(c?.numero_predio)); fila('Parroquia', t(c?.parroquia))
  fila('Área del lote', m2(c?.area_terreno_lote_m2)); fila('Área según escritura', m2(c?.area_terreno_escritura_m2)); fila('Área gráfica', m2(c?.area_terreno_grafica_m2))
  fila('Área de construcción', m2(c?.area_construccion_m2)); fila('Frente', c?.frente_m != null ? `${c.frente_m} m` : '—')
  fila('Destino económico', t(c?.destino_economico)); fila('Derechos y acciones', c?.derechos_y_acciones ? 'Sí (copropiedad sin división material)' : 'No')
  fila('Propiedad horizontal', c?.regimen_propiedad_horizontal == null ? 'No consta' : c.regimen_propiedad_horizontal ? 'Sí' : 'No')

  seccion('Normativa (lo que se puede construir)')
  fila('Zonificación', `${t(z.codigo)}${z.codigo_corto ? ` (${z.codigo_corto})` : ''}`); fila('Clasificación del suelo', [z.clasificacion, z.subclasificacion].filter(Boolean).join(' · ') || '—')
  fila('Uso', t(z.uso_principal || z.uso_general)); fila('Tratamiento', t(z.tratamiento)); fila('Forma de ocupación', t(z.forma_ocupacion))
  fila('COS planta baja', z.cos_pb_pct != null ? `${z.cos_pb_pct} %` : t(z.cos_pb_crudo)); fila('COS total', z.cos_total_pct != null ? `${z.cos_total_pct} %` : t(z.cos_total_crudo))
  if (z.cos_variable) fila('Nota', 'COS variable: la ordenanza lo remite al IRM.')
  fila('Pisos máximos', t(z.pisos_maximos)); fila('Altura máxima', z.altura_maxima_m != null ? `${z.altura_maxima_m} m` : '—')
  fila('Lote mínimo', m2(z.lote_minimo_m2)); fila('Frente mínimo', z.frente_minimo_m != null ? `${z.frente_minimo_m} m` : '—')
  const r = z.retiros as { frontal: number | null; lateral: number | null; posterior: number | null; crudo: string | null }
  fila('Retiros (frontal · lateral · posterior)', r?.frontal != null ? `${r.frontal} · ${r.lateral} · ${r.posterior} m` : t(r?.crudo))
  if (z.maxima_pugs) fila('Edificabilidad máxima PUGS', `${t(z.maxima_pugs.codigo)} · ${t(z.maxima_pugs.pisos)} pisos · COS PB ${t(z.maxima_pugs.cos_pb_pct)} %`)
  if (z.nota_irm) fila('Nota del IRM', z.nota_irm)

  seccion('Capacidad edificatoria')
  fila('Área de planta baja', m2(cap?.area_planta_baja_m2)); fila('Área computable', m2(cap?.area_computable_m2))
  fila('Área bruta estimada (+25 % no computable)', m2(cap?.area_bruta_estimada_m2))

  seccion('Valor')
  fila('Valor del suelo municipal (AIVA)', n.valoracion_municipal?.valor_m2_suelo != null ? `${usd(n.valoracion_municipal.valor_m2_suelo)} por m² · bienio ${n.valoracion_municipal.bienio}` : '—')
  fila('Costo del suelo por m² construible', body.costo_m2_construible != null ? usd(Number(body.costo_m2_construible)) : '—')
  fila('Avalúo municipal del terreno', usd(c?.avaluo_municipal?.terreno)); fila('Avalúo municipal de la construcción', usd(c?.avaluo_municipal?.construccion))
  fila('Avalúo municipal total', usd(c?.avaluo_municipal?.total))

  seccion('Riesgos publicados por el Municipio')
  if (n.riesgos.length) n.riesgos.forEach((x) => fila('•', x)); else fila('—', 'El Municipio no registra amenazas para este punto.')

  seccion('Fuentes y alcance')
  doc.x = 56
  doc.font('r').fontSize(9).fillColor(COLOR.piedra).text(
    `${n.fuente.nombre} (${n.fuente.url}), consultado el ${new Date(n.consultado_en).toLocaleString('es-EC', { timeZone: 'America/Guayaquil' })}.` +
    (empresa ? ' SRI · consulta pública de contribuyente.' : '') +
    ' El avalúo catastral es solo informativo. Este informe no reemplaza el Informe de Regulación Metropolitana (IRM) oficial ni un avalúo firmado por un perito calificado. La cédula de personas naturales nunca se incluye (LOPDP).',
    { width: ancho, lineGap: 2 })

  const paginas = doc.bufferedPageRange()
  for (let i = 0; i < paginas.count; i++) {
    doc.switchToPage(i)
    doc.page.margins.bottom = 0 // el pie va bajo el margen: sin esto pdfkit abre hojas en blanco
    doc.font('r').fontSize(8).fillColor(COLOR.piedra).text(`AiUDA · 321 Soluciones Inmobiliarias · ${i + 1} / ${paginas.count}`, 56, doc.page.height - 36, { width: ancho, align: 'center', lineBreak: false })
  }
  doc.end()
  return { pdf: await fin, titulo }
}
