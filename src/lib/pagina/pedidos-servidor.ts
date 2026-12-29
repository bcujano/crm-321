// Pedidos de la página personal en el servidor: limpiar lo que manda el navegador, revisar ANTES de cobrar que se
// pueda entregar, y generar el entregable. Ningún número lo escribe una IA (regla C): todo sale de capas abiertas
// del Municipio, de CAMICON o de avisos publicados con su enlace.
import * as XLSX from 'xlsx'
import { getServiceClient } from '@/lib/supabase'
import { buscarPredios, mapaSuelo, CAPAS_MUNICIPIO } from '@/lib/municipio'
import { consultarPredio } from '@/lib/predio-consulta'
import { costoReferencial } from '@/lib/costo-construccion'
import { calcularFactibilidad, type EntradaFactibilidad } from '@/lib/factibilidad'
import { CONFIG_POR_DEFECTO, ESTADOS_VALIDOS, metodoComparativo, type Conservacion } from '@/lib/avaluo'
import { DIAS_VIGENCIA_OVR, avisoLegalPlano, hoyQuito, sumarDias } from '@/lib/avaluo-legal'
import { EMPRESA } from '@/lib/empresa'
import { buscarComparables } from '@/lib/avaluo-comparables'
import { limpiarBrief } from '@/lib/ebook/estudio/brief'
import { NIVELES_LIBRO, type NivelLibro } from '@/lib/ebook/estudio/tipos'
import { LOTES_MAXIMOS, LOTES_MINIMOS, PRODUCTOS, precioLotes } from './pedidos'
import { KIT_REELS } from '@/lib/kit-reels/kit'
import { nuevoDocumento, usd, m2, pct } from './documento'

type Detalle = Record<string, unknown>
const num = (v: unknown) => (v === '' || v == null ? NaN : Number(v))

/** Solo pasan los campos que el producto pide, con su tipo y sus límites. */
export function limpiarDetalle(codigo: string, d: Detalle): Detalle {
  const p = PRODUCTOS[codigo]
  if (!p) return {}
  const out: Detalle = {}
  for (const c of p.campos) {
    const v = d[c.id]
    if (c.tipo === 'numero') { const n = num(v); if (Number.isFinite(n)) out[c.id] = Math.min(c.max ?? Infinity, Math.max(c.min ?? -Infinity, n)) }
    else if (c.tipo === 'si_no') out[c.id] = v === true || v === 'true' || v === 'si'
    else if (c.tipo === 'opciones') { const s = String(v ?? ''); if (c.opciones?.some((o) => o.v === s)) out[c.id] = s }
    else if (c.tipo === 'parroquia') { const s = String(v ?? '').trim().toUpperCase().slice(0, 80); if (s) out[c.id] = s }
    else { const s = String(v ?? '').trim().slice(0, c.tipo === 'largo' ? 1500 : 200); if (s) out[c.id] = s }
  }
  return out
}

export function faltantes(codigo: string, d: Detalle): string[] {
  return (PRODUCTOS[codigo]?.campos || []).filter((c) => c.requerido && (d[c.id] == null || d[c.id] === '')).map((c) => c.es)
}

/** Entrada de la factibilidad: el lote sale del catastro, el costo de CAMICON y el resto lo pone quien compra. */
async function entradaFactibilidad(d: Detalle) {
  const clave = String(d.clave || '').replace(/\D/g, '')
  if (clave.length < 8) throw new Error('Escribe la clave catastral completa del lote.')
  const { status, body } = await consultarPredio(new URLSearchParams({ clave }))
  if (status !== 200 || !body.normativa) throw new Error(String(body.error || 'El Municipio no devolvió ese predio. Revisa la clave catastral.'))
  const cap = body.capacidad as { area_terreno_m2: number; area_computable_m2: number | null } | null
  if (!cap?.area_terreno_m2 || !cap.area_computable_m2) throw new Error('El Municipio no publica la edificabilidad de ese lote (COS): no se puede calcular la factibilidad.')
  const costo = await costoReferencial()
  if (!costo?.costo_m2) throw new Error('Falta el costo de construcción de referencia (CAMICON). Escríbenos por WhatsApp.')
  const entrada: EntradaFactibilidad = {
    area_terreno_m2: cap.area_terreno_m2, area_computable_m2: cap.area_computable_m2,
    // Mismos valores de partida que la herramienta del CRM; quedan escritos en el informe.
    factor_area_bruta: 1.25, eficiencia_vendible_pct: 75, indirectos_pct: 18, comercializacion_pct: 4,
    precio_venta_m2: num(d.precio_venta_m2), costo_construccion_m2: costo.costo_m2, costo_terreno: num(d.costo_terreno),
    meses_obra: Math.round(num(d.meses_obra)), absorcion_unidades_mes: num(d.absorcion_unidades_mes), area_unidad_m2: num(d.area_unidad_m2),
    meses_preventa: Math.round(num(d.meses_preventa)), tasa_descuento_anual_pct: num(d.tasa_descuento_anual_pct),
  }
  const r = calcularFactibilidad(entrada)
  if (r.errores.length) throw new Error(r.errores.join(' '))
  if (!r.verificacion?.ok) throw new Error('El cálculo no pasó su propia verificación con esos datos. Revisa los valores.')
  const n = body.normativa as { zonificacion?: { codigo?: string; pisos_maximos?: number }; catastro?: { parroquia?: string } }
  return { entrada, costo: { valor: costo.costo_m2, fuente: costo.fuente, periodo: costo.periodo_precios }, lote: { clave, zonificacion: n.zonificacion?.codigo || null, pisos: n.zonificacion?.pisos_maximos ?? null, parroquia: n.catastro?.parroquia || null } }
}

/**
 * Antes de cobrar: confirma que se puede entregar y fija el precio final.
 * Devuelve el detalle completo (lo que se va a entregar) y el precio base sin recargo.
 */
export async function prepararPedido(codigo: string, detalle: Detalle, precioBase: number): Promise<{ detalle: Detalle; precio: number; resumen: string }> {
  const falta = faltantes(codigo, detalle)
  if (falta.length) throw new Error(`Falta: ${falta.join(', ')}.`)
  if (codigo === 'VALOR_SUELO') {
    const m = await mapaSuelo()
    const p = m.parroquias.find((x) => x.nombre === detalle.parroquia)
    if (!p) throw new Error('El Municipio no publica valores del suelo suficientes para esa parroquia.')
    return { detalle, precio: precioBase, resumen: `${p.nombre}: ${p.aivas} zonas de valor del ${m.fuente.vigencia}.` }
  }
  if (codigo === 'LISTA_LOTES') {
    const f = filtroLotes(detalle)
    const r = await buscarPredios({ ...f, limite: 1 })
    if (!r.total) throw new Error('El catastro no tiene lotes con esos filtros. Prueba con un rango de terreno más amplio.')
    const cantidad = Math.min(Number(detalle.cantidad) || LOTES_MINIMOS, r.total, LOTES_MAXIMOS)
    return { detalle: { ...detalle, cantidad, disponibles: r.total }, precio: precioLotes(precioBase, cantidad), resumen: `${r.total.toLocaleString('es-EC')} lotes cumplen tus filtros; recibes ${cantidad}.` }
  }
  if (codigo === 'FACTIBILIDAD') {
    const f = await entradaFactibilidad(detalle)
    return { detalle: { ...detalle, clave: f.lote.clave }, precio: precioBase, resumen: `Lote ${f.lote.clave}: ${m2(f.entrada.area_terreno_m2)} de terreno y ${m2(f.entrada.area_computable_m2)} computables.` }
  }
  if (codigo === KIT_REELS) return { detalle: {}, precio: precioBase, resumen: 'Después del pago eliges la versión A o B. Es una sola, definitiva, y la descargas enseguida.' }
  return { detalle, precio: precioBase, resumen: '' }
}

const filtroLotes = (d: Detalle) => ({
  parroquia: String(d.parroquia || ''), terreno_min: Number(d.terreno_min) || undefined, terreno_max: Number(d.terreno_max) || undefined,
  solo_sin_construir: d.solo_sin_construir === true, excluir_derechos_acciones: false, ocultar_personas: true,
})

export interface Archivo { buffer: Buffer; ext: string; tipo: string }

/** Genera el entregable de los productos automáticos y de revisión. */
export async function generarEntregable(codigo: string, d: Detalle, para: { nombre: string }): Promise<Archivo> {
  if (codigo === 'VALOR_SUELO') return { buffer: await pdfValorSuelo(String(d.parroquia), para), ext: 'pdf', tipo: 'application/pdf' }
  if (codigo === 'LISTA_LOTES') return { buffer: await excelLotes(d), ext: 'xlsx', tipo: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }
  if (codigo === 'FACTIBILIDAD') return { buffer: await pdfFactibilidad(d, para), ext: 'pdf', tipo: 'application/pdf' }
  if (codigo === 'ESTIMACION_VALOR') return { buffer: await pdfEstimacion(d, para), ext: 'pdf', tipo: 'application/pdf' }
  throw new Error(`«${codigo}» no se genera solo.`)
}

async function pdfValorSuelo(parroquia: string, para: { nombre: string }) {
  const m = await mapaSuelo()
  const p = m.parroquias.find((x) => x.nombre === parroquia)
  if (!p) throw new Error('El Municipio no publica valores para esa parroquia.')
  const puesto = m.parroquias.findIndex((x) => x.nombre === parroquia) + 1
  const d = nuevoDocumento({ titulo: `Valor del suelo · ${p.nombre}`, etiqueta: 'Valor del suelo por zona · Quito', encabezado: p.nombre, bajada: `Valor oficial del suelo (AIVA) · ${m.fuente.vigencia}`, para: para.nombre })
  d.seccion('Valor oficial del suelo')
  d.fila('Valor mediano del m² de suelo', `${usd(p.valor_m2)} por m²`)
  d.fila('Rango dentro de la parroquia', `${usd(p.minimo)} a ${usd(p.maximo)} por m²`)
  d.fila('Zonas de valor (AIVA) que lo forman', String(p.aivas))
  d.fila('Valor mediano del bienio anterior', p.valor_m2_anterior != null ? `${usd(p.valor_m2_anterior)} por m² (${CAPAS_MUNICIPIO.aiva_anterior.vigencia})` : 'El bienio anterior no tiene datos para esta parroquia.')
  d.fila('Variación entre bienios', p.variacion_pct != null ? `${p.variacion_pct > 0 ? '+' : ''}${pct(p.variacion_pct)}` : '—')
  d.seccion('Frente a la ciudad')
  d.fila('Valor mediano de Quito', `${usd(m.resumen.valor_m2_ciudad)} por m²`)
  d.fila('Posición entre las parroquias', `${puesto} de ${m.parroquias.length} (de mayor a menor valor)`)
  d.fila('Parroquias que suben · bajan', `${m.resumen.suben} · ${m.resumen.bajan} de ${m.resumen.parroquias_comparables} comparables`)
  d.seccion('Cómo leerlo')
  d.parrafo(p.variacion_pct == null ? 'Sin el dato del bienio anterior no se puede medir la variación de esta parroquia.'
    : p.variacion_pct > 0.5 ? `El Municipio subió el valor del suelo de ${p.nombre} un ${pct(p.variacion_pct)} entre bienios: el suelo aquí se valoriza, y el impuesto predial y el costo de comprar lote suben con él.`
      : p.variacion_pct < -0.5 ? `El Municipio bajó el valor del suelo de ${p.nombre} un ${pct(Math.abs(p.variacion_pct))}: es una oportunidad de compra si la zona tiene demanda, y una alerta si ya tienes suelo aquí.`
        : `El valor del suelo de ${p.nombre} se mantuvo entre bienios.`)
  d.parrafo(`Cruza este valor con el informe de un lote concreto: el valor que el Municipio aplica a cada predio puede bajar mucho respecto del de la zona en lotes grandes o rurales.`, { color: '#666666' })
  d.seccion('Fuentes y alcance')
  d.parrafo(`${m.fuente.nombre}. ${m.fuente.url}, consultado el ${new Date(m.fuente.consultado_en).toLocaleDateString('es-EC', { dateStyle: 'long', timeZone: 'America/Guayaquil' })}. Es el valor catastral oficial del suelo, no el precio de mercado: para el valor de un inmueble se necesita un avalúo con comparables.`, { tam: 9, color: '#666666' })
  return d.cerrar()
}

async function excelLotes(d: Detalle) {
  const f = filtroLotes(d)
  const cantidad = Math.min(Number(d.cantidad) || LOTES_MINIMOS, LOTES_MAXIMOS)
  const filas: Awaited<ReturnType<typeof buscarPredios>>['predios'] = []
  let fuente: Awaited<ReturnType<typeof buscarPredios>>['fuente'] | null = null
  while (filas.length < cantidad) {
    const r = await buscarPredios({ ...f, limite: Math.min(1000, cantidad - filas.length), desde: filas.length })
    fuente = r.fuente
    if (!r.predios.length) break
    filas.push(...r.predios)
  }
  if (!filas.length) throw new Error('El catastro no devolvió lotes con esos filtros.')
  const hoja = XLSX.utils.json_to_sheet(filas.slice(0, cantidad).map((p) => ({
    'Clave catastral': p.clave_catastral, Parroquia: p.parroquia, 'Administración zonal': p.administracion, Dirección: p.direccion,
    'Terreno (m²)': p.area_terreno_m2, 'Construcción (m²)': p.area_construccion_m2, 'Frente (m)': p.frente_m,
    'Avalúo terreno (USD)': p.avaluo_terreno, 'Avalúo construcción (USD)': p.avaluo_construccion, 'Avalúo total (USD)': p.avaluo_total,
    'Valor del suelo AIVA (USD/m²)': p.valor_m2_aiva, 'Referencia oficial del suelo (USD)': p.valor_referencial_aiva,
    'Destino económico': p.destino, 'Tipo de propietario': p.tipo_propietario,
    // LOPDP: el nombre de una persona natural no se entrega; el de una empresa sí, con su RUC.
    Propietario: p.propietario || (p.propietario_oculto ? 'Persona natural (protegido)' : ''), RUC: p.ruc || '',
    'Derechos y acciones': p.derechos_y_acciones ? 'Sí' : 'No', 'Propiedad horizontal': p.propiedad_horizontal ? 'Sí' : 'No',
  })))
  const libro = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(libro, hoja, 'Lotes')
  XLSX.utils.book_append_sheet(libro, XLSX.utils.aoa_to_sheet([
    ['Fuente', `${fuente?.nombre || 'Catastro'} · Municipio del Distrito Metropolitano de Quito (GeoQuito)`],
    ['Consultado', new Date().toLocaleString('es-EC', { timeZone: 'America/Guayaquil' })],
    ['Filtros', [f.parroquia, f.terreno_min ? `terreno desde ${f.terreno_min} m²` : '', f.terreno_max ? `hasta ${f.terreno_max} m²` : '', f.solo_sin_construir ? 'solo sin construcción' : ''].filter(Boolean).join(' · ')],
    ['Orden', 'De mayor a menor avalúo total'],
    ['Alcance', 'El avalúo catastral es informativo: no es el precio de mercado. Los nombres de personas naturales no se entregan (LOPDP).'],
  ]), 'Fuente')
  return XLSX.write(libro, { type: 'buffer', bookType: 'xlsx' }) as Buffer
}

async function pdfFactibilidad(d: Detalle, para: { nombre: string }) {
  const { entrada, costo, lote } = await entradaFactibilidad(d)
  const r = calcularFactibilidad(entrada)
  if (!r.extra || !r.escenarios.length) throw new Error(r.errores.join(' ') || 'No se pudo calcular la factibilidad.')
  const doc = nuevoDocumento({ titulo: `Factibilidad · lote ${lote.clave}`, etiqueta: 'Factibilidad del proyecto · Quito', encabezado: `Lote ${lote.clave}`, bajada: [lote.parroquia, lote.zonificacion ? `Zonificación ${lote.zonificacion}` : '', lote.pisos ? `${lote.pisos} pisos` : ''].filter(Boolean).join(' · '), para: para.nombre })
  const base = r.escenarios.find((e) => e.nombre === 'Base') || r.escenarios[0]
  doc.seccion('Respuesta corta')
  r.lecturas.slice(0, 3).forEach((l) => doc.parrafo(l))
  doc.seccion('Escenarios')
  doc.tabla([
    ['', ...r.escenarios.map((e) => e.nombre)],
    ['Unidades', ...r.escenarios.map((e) => String(e.unidades))],
    ['Ingreso total', ...r.escenarios.map((e) => usd(Math.round(e.ingreso_total)))],
    ['Costo total', ...r.escenarios.map((e) => usd(Math.round(e.costo_total)))],
    ['Utilidad', ...r.escenarios.map((e) => usd(Math.round(e.utilidad)))],
    ['Margen sobre ventas', ...r.escenarios.map((e) => pct(e.margen_pct))],
    ['TIR anual', ...r.escenarios.map((e) => (e.tir_anual_pct == null ? '—' : pct(e.tir_anual_pct)))],
    ['VAN', ...r.escenarios.map((e) => usd(Math.round(e.van)))],
    ['Capital propio máximo', ...r.escenarios.map((e) => usd(Math.round(e.exposicion_maxima)))],
    ['Duración (meses)', ...r.escenarios.map((e) => String(e.meses_total))],
  ], [0.31, 0.23, 0.23, 0.23])
  doc.seccion('Precios clave')
  doc.fila('Precio de equilibrio (margen 0)', `${usd(r.extra.precio_equilibrio_m2)} por m²`)
  doc.fila(`Precio para tu margen del ${r.extra.margen_objetivo_pct} %`, r.extra.precio_objetivo_m2 ? `${usd(r.extra.precio_objetivo_m2)} por m²` : '—')
  doc.fila('Lo máximo a pagar por el terreno', r.extra.terreno_residual > 0 ? `${usd(Math.round(r.extra.terreno_residual))}${r.extra.terreno_residual_por_m2 ? ` (${usd(r.extra.terreno_residual_por_m2)}/m²)` : ''}` : 'No hay valor posible con este margen')
  doc.seccion('Lo que pasa en cada escenario')
  r.lecturas.slice(3).forEach((l) => doc.parrafo(l))
  if (r.advertencias.length) { doc.seccion('Advertencias'); r.advertencias.forEach((a) => doc.parrafo(`• ${a}`)) }
  doc.seccion('Datos usados')
  doc.fila('Terreno (catastro)', m2(entrada.area_terreno_m2)); doc.fila('Área computable (normativa)', m2(entrada.area_computable_m2))
  doc.fila('Área bruta · vendible', `${m2(r.extra.area_bruta_m2)} · ${m2(r.extra.area_vendible_m2)}`)
  doc.fila('Costo de construcción por m²', `${usd(entrada.costo_construccion_m2)} · ${costo.fuente}${costo.periodo ? ` (${costo.periodo})` : ''}`)
  doc.fila('Precio de venta por m² (tuyo)', usd(entrada.precio_venta_m2)); doc.fila('Costo del terreno (tuyo)', usd(entrada.costo_terreno))
  doc.fila('Unidad media · ventas por mes', `${m2(entrada.area_unidad_m2)} · ${entrada.absorcion_unidades_mes}`)
  doc.fila('Obra · preventa', `${entrada.meses_obra} meses · ${entrada.meses_preventa} meses`)
  doc.fila('Tasa de descuento', pct(entrada.tasa_descuento_anual_pct))
  doc.fila('Área no computable (factor)', `${entrada.factor_area_bruta} × computable`); doc.fila('Eficiencia vendible', pct(entrada.eficiencia_vendible_pct))
  doc.fila('Indirectos · comercialización', `${pct(entrada.indirectos_pct)} del costo · ${pct(entrada.comercializacion_pct)} del ingreso`)
  r.supuestos.forEach((s) => doc.fila(`${s.etiqueta} (valor de partida)`, pct(s.valor)))
  doc.fila('Margen base', pct(base.margen_pct))
  doc.seccion('Fuentes y alcance')
  doc.parrafo('Terreno y normativa: catastro y zonificación del Municipio de Quito (GeoQuito), consultados al generar este informe. Costo de construcción: presupuesto referencial de CAMICON con precios vigentes. Precio de venta, costo del terreno, tamaño de unidades, ritmo de venta y plazos: los indicó quien pidió el informe. Es un análisis de prefactibilidad: no reemplaza el IRM, los estudios de suelo ni un presupuesto de obra.', { tam: 9, color: '#666666' })
  return doc.cerrar()
}

async function pdfEstimacion(d: Detalle, para: { nombre: string }) {
  const metros = Number(d.metros) || 0
  // Edad y estado los declara quien pide: antes se rellenaban en silencio con 0 años y estado «bueno» (un dato que falta no es 0).
  const edad = num(d.edad), estado = num(d.estado)
  if (!Number.isFinite(edad) || edad < 0) throw new Error('Falta la antigüedad del inmueble: sin ella no se puede ajustar por edad. Pídesela a quien hizo el pedido.')
  if (!ESTADOS_VALIDOS.includes(estado)) throw new Error('Falta el estado de conservación del inmueble. Pídeselo a quien hizo el pedido.')
  const sujeto = {
    metros_construccion: d.tipologia === 'terreno' ? 0 : metros, metros_terreno: d.tipologia === 'terreno' ? metros : Number(d.metros_terreno) || 0,
    edad, estado: estado as Conservacion, tipologia: String(d.tipologia || 'departamento'), sector: String(d.sector || ''),
  }
  const b = await buscarComparables({ sector: sujeto.sector, tipologia: sujeto.tipologia, operacion: 'venta', metros })
  const r = metodoComparativo(sujeto, b.comparables as never, CONFIG_POR_DEFECTO.comparativo)
  if (!r.aplicable || !('valor' in r)) throw new Error(`No hay suficientes avisos comparables publicados en ${sujeto.sector} (${b.comparables.length}). Cárgalos a mano o entrega la estimación como visita.`)
  const bajo = Math.round(r.valor! * (1 - r.amplitud!)), alto = Math.round(r.valor! * (1 + r.amplitud!))
  const hoy = hoyQuito()
  const doc = nuevoDocumento({ titulo: `Estimación de valor referencial · ${sujeto.sector}`, etiqueta: 'Opinión de valor referencial · Quito', encabezado: `${usd(bajo)} a ${usd(alto)}`, bajada: `${sujeto.tipologia} de ${m2(metros)} en ${sujeto.sector}`, para: para.nombre })
  doc.seccion('Resultado')
  doc.fila('Punto medio del rango', usd(Math.round(r.valor!)))
  doc.fila('Vigencia', `${DIAS_VIGENCIA_OVR} días, hasta el ${sumarDias(hoy, DIAS_VIGENCIA_OVR)}`)
  doc.fila('Rango', `${usd(bajo)} a ${usd(alto)} (±${pct(r.amplitud! * 100)})`)
  doc.fila('Precio por m² homologado', `${usd(r.precio_m2!)} (mediana de ${r.comparables!.length} comparables)`)
  doc.fila('Dispersión de los comparables', `${pct(r.coef_variacion!)}${r.coef_variacion! > 15 ? ' · alta: los avisos son dispares y el rango se abre' : ''}`)
  doc.seccion('Comparables (avisos publicados)')
  doc.tabla([
    ['Ubicación', 'm²', 'Precio', '$/m²', 'Factor', '$/m² homologado'],
    ...r.comparables!.map((c) => [`${c.ubicacion || ''}${c.fuente ? ` · ${c.fuente}` : ''}${c.fecha_observacion ? ` · visto el ${c.fecha_observacion}` : ''}`, String(c.metros), usd(c.precio), usd(Math.round(c.precio_m2)), String(c.factores.total), usd(Math.round(c.precio_m2_homologado))]),
  ], [0.34, 0.09, 0.15, 0.12, 0.12, 0.18], { tam: 8 })
  doc.seccion('Enlaces de los avisos')
  r.comparables!.forEach((c, i) => c.url && doc.parrafo(`${i + 1}. ${c.url}`, { tam: 8, color: '#666666' }))
  doc.seccion('Cómo se calculó')
  doc.parrafo(`Método comparativo: cada aviso se ajusta al inmueble por negociación (los avisos son precios de oferta), tamaño, antigüedad y estado (Ross-Heidecke). El valor central es la mediana de los precios por m² ajustados por los ${m2(metros)} del inmueble; el rango se abre según qué tan parecidos son los avisos entre sí.`)
  doc.seccion('Aviso legal')
  avisoLegalPlano({ nombre: EMPRESA.nombre, contacto: EMPRESA.telefonoVisible }).forEach((linea) => doc.parrafo(linea, { tam: 8, color: '#444444' }))
  doc.parrafo('Los avisos se buscaron en portales públicos el día de este informe; cada uno tiene su enlace para verificarlo.', { tam: 9, color: '#666666' })
  return doc.cerrar()
}

/** Encargos: al confirmarse el pago se abre el trabajo en el sistema para que Byron lo produzca y lo apruebe. */
export async function abrirEncargo(codigo: string, d: Detalle): Promise<string> {
  if (codigo.startsWith('EBOOK_N')) {
    const nivel = Number(codigo.slice(-1)) as NivelLibro
    const brief = limpiarBrief({
      tema: String(d.tema || ''), publico: String(d.publico || ''), promesa: String(d.promesa || ''), tono: (String(d.tono || 'cercano')) as 'cercano',
      nivel, autor_nombre: String(d.autor_nombre || ''), datos_propios: String(d.datos_propios || ''),
    })
    const { data, error } = await getServiceClient().from('ebook_libros').insert({ titulo: brief.tema.slice(0, 80), brief, estado: 'idea' }).select('id').single()
    if (error || !data) throw new Error(`No se pudo abrir el libro en el Estudio: ${error?.message || ''}`)
    return `Libro ${NIVELES_LIBRO[nivel]?.nombre || ''} abierto en Academy → Estudio de ebooks (${data.id}).`
  }
  if (codigo === 'REELS_SUELTO' || codigo === 'REELS_PACK_PROPIEDAD' || codigo === 'REELS_PLAN_10') return `${codigo === 'REELS_PLAN_10' ? 'Plan mensual: 10 reels al mes + calendario de ideas y el Kit incluido (entregar ambos). Reels' : codigo === 'REELS_SUELTO' ? 'Un reel' : 'Pack de 5 reels'} de propiedades. Estilo: ${d.estilo || 'recomiéndame'}. Objetivo: ${d.objetivo || 'agendar visita'}. Contacto: ${d.contacto}. Fotos: ${d.fotos}. Propiedades: ${String(d.propiedades || '').slice(0, 600)}${d.marca ? `. Marca: ${d.marca}` : ''}.`
  if (codigo === 'ESTILO_PROPIO') return `Crear un estilo propio. Referencia: ${d.referencia}. Le gusta: ${String(d.que_gusta || '').slice(0, 400)}. Marca: ${d.marca}. Contacto: ${d.contacto}${d.fotos ? `. Fotos para la muestra: ${d.fotos}` : ''}.`
  if (codigo === 'PACK_REELS_5') return `Producir 5 reels sobre «${d.tema}» para ${d.publico}${d.cta ? `; llamada a la acción: ${d.cta}` : ''}${d.marca ? `; marca: ${d.marca}` : ''}.`
  return ''
}
