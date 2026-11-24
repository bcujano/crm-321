// Lista única de precios: todo lo que se vende, de las tres fuentes, escrito siempre igual (docs/47 §3).
//
// Byron, 2026-11-02: «alinear precios y que nunca se desfasen… desde lo más barato hasta lo más caro».
// Regla: un precio se edita en UN solo lugar y todo lo demás lo lee de ahí en vivo.
//   · 321 (inmobiliario, construcción, cargotectura) → catalogo_321. La cargotectura la calcula
//     scripts/presupuesto/cargotectura.py y la publica scripts/presupuesto/publicar-cargotectura.mjs.
//   · AiUDA / Byron Cujano (todo lo de IA, informes, ebooks) → catalogo_aiuda.
//   · Cursos → academy_precios.
// Aquí no se lee la base: son funciones puras (las usan el agente, la pantalla, la ruta pública y el vigía).

export type Marca = '321' | 'AiUDA' | 'Byron Cujano' | 'Academy'
export type Fuente = 'catalogo_321' | 'catalogo_aiuda' | 'academy_precios'
/** Cómo se cobra. «fijo» y «rango» se ordenan en dólares; el resto tiene su propia escala. */
export type Modalidad = 'fijo' | 'rango' | 'm2' | 'pct_obra' | 'pct_venta' | 'pct_avaluo' | 'pct_renta' | 'mensual'

export const MODALIDADES: Record<Modalidad, { nombre: string; ayuda: string }> = {
  fijo: { nombre: 'Precio fijo', ayuda: 'precio_fijo' },
  rango: { nombre: 'Desde / hasta', ayuda: 'precio_rango' },
  m2: { nombre: 'Por m²', ayuda: 'precio_por_m2' },
  pct_obra: { nombre: '% del costo de obra', ayuda: 'precio_pct_obra' },
  pct_venta: { nombre: '% de la venta', ayuda: 'precio_pct_venta' },
  pct_avaluo: { nombre: '% del valor avaluado', ayuda: 'precio_pct_obra' },
  pct_renta: { nombre: '% de la renta', ayuda: 'precio_pct_venta' },
  mensual: { nombre: 'Mensual', ayuda: 'precio_mensual' },
}

export const ZONAS = { sierra: 'Sierra', costa: 'Costa', oriente: 'Amazonía' } as const
export type Zona = keyof typeof ZONAS

export interface FilaPrecio {
  id: string
  /** Código estable para buscarlo desde otro lugar (sitio, vigía, cotiza.321). */
  codigo: string
  nombre: string
  marca: Marca
  /** Todas las marcas que lo ofrecen (la propia primero). Una sola fila y un solo precio aunque se muestre en dos marcas. */
  marcas: Marca[]
  fuente: Fuente
  categoria: string
  modalidad: Modalidad
  /** Monto principal en USD (fijo, desde, por m², mensual) o el porcentaje (pct_*). */
  valor: number
  hasta: number | null
  /** Mensualidad que se suma a una instalación (paquetes de AiUDA). */
  mensual: number | null
  /** Cobro mínimo en USD de un precio en porcentaje («1 %, mínimo $150»). */
  minimo: number | null
  /** Precio por región (cargotectura). */
  regiones: Partial<Record<Zona, number>> | null
  /** Id del producto en el cálculo de cargotectura (src/data/cargotectura-productos.json); null si no es calculado. */
  producto: string | null
  /** Acabado de la cargotectura calculada (alto o lujo); no aplica al resto. */
  acabado?: 'alto' | 'lujo' | null
  /** m² del producto, si los tiene (para comparar precios por m² escritos en piezas). */
  metros: number | null
  mas_iva: boolean
  etiqueta: string
  /** De dónde sale la cifra (cálculo, arancel, mercado con enlace, decisión de Byron). */
  origen: string
  fecha: string | null
  /** Pantalla del CRM donde se edita (el único lugar). */
  editar: string
  /** true si la cifra no se edita a mano: la publica un cálculo. */
  calculado: boolean
}

export const usd = (n: number) => { const r = Math.round(n * 100) / 100; return '$' + r.toLocaleString('es-EC', Number.isInteger(r) ? { maximumFractionDigits: 0 } : { minimumFractionDigits: 2, maximumFractionDigits: 2 }) }
const pct = (n: number) => `${String(n).replace('.', ',')} %`
const num = (v: unknown) => (v === null || v === undefined || v === '' ? null : Number(v))

/** El texto de un precio, siempre igual en el agente, la pantalla, la ruta pública y el vigía. */
export function etiquetaDe(f: Pick<FilaPrecio, 'modalidad' | 'valor' | 'hasta' | 'mensual' | 'regiones' | 'mas_iva'> & { minimo?: number | null; base?: string | null; texto?: string | null; desde?: boolean }): string {
  const iva = f.mas_iva ? ' + IVA' : ''
  const min = f.minimo ? `, mínimo ${usd(f.minimo)}` : ''
  // Un precio que no cabe en una cifra (flipping, split, estudio por alcance) lo escribe Byron tal cual en el catálogo.
  if (f.texto) return `${f.texto}${iva}`
  switch (f.modalidad) {
    case 'fijo': {
      if (f.regiones && Object.keys(f.regiones).length > 1) {
        const partes = (Object.keys(ZONAS) as Zona[]).filter((z) => f.regiones![z]).map((z) => `${ZONAS[z]} ${usd(f.regiones![z]!)}`)
        return `${partes.join(' · ')}${iva}`
      }
      return `${usd(f.valor)}${f.mensual ? ` + ${usd(f.mensual)}/mes` : ''}${iva}`
    }
    case 'rango': return `${usd(f.valor)}${f.hasta ? ` a ${usd(f.hasta)}` : ' en adelante'}${iva}`
    case 'm2': return `${f.desde ? 'desde ' : ''}${usd(f.valor)}${f.hasta ? ` a ${usd(f.hasta)}` : ''} por m²${min}${iva}`
    case 'mensual': return `${usd(f.valor)}${f.hasta ? ` a ${usd(f.hasta)}` : ''} al mes${iva}`
    default: return `${pct(f.valor)}${f.hasta ? ` a ${pct(f.hasta)}` : ''} ${f.base || MODALIDADES[f.modalidad].nombre.replace(/^% /, '')}${min}${iva}`
  }
}

/** Dólares para ordenar del más barato al más caro. Los porcentajes no se pueden comparar en dólares: van al final. */
export function ordenUsd(f: FilaPrecio): number {
  if (f.modalidad === 'fijo' || f.modalidad === 'rango') return f.valor
  if (f.modalidad === 'mensual') return f.valor
  if (f.modalidad === 'm2') return f.valor
  return Number.POSITIVE_INFINITY
}
const rangoModalidad: Record<Modalidad, number> = { fijo: 0, rango: 0, mensual: 1, m2: 2, pct_avaluo: 3, pct_renta: 3, pct_venta: 3, pct_obra: 3 }

export function ordenar(filas: FilaPrecio[]): FilaPrecio[] {
  return [...filas].sort((a, b) => rangoModalidad[a.modalidad] - rangoModalidad[b.modalidad] || ordenUsd(a) - ordenUsd(b) || a.valor - b.valor || a.nombre.localeCompare(b.nombre))
}

// ---------------------------------------------------------------------------------------------
// Catálogo 321. Convención de `especificaciones` (desde 2026-11-02):
//   modalidad: Modalidad · porcentaje / porcentaje_hasta (pct_*) · codigo · mas_iva (por defecto true) · minimo (USD)
//   base (sobre qué se cobra el %: «del costo directo») · texto_precio (precio que no cabe en una cifra, escrito por Byron)
//   nota_precio (lo que el cliente debe saber del precio) · condicion (cuándo el agente puede ofrecerlo)
//   precios_region: { sierra, costa, oriente } y producto_id (cargotectura publicada por el script) · origen
// Las filas migradas de la hoja (2026-09-27) traen unidad_precio, niveles y precio_cerrado: se leen igual.
// ---------------------------------------------------------------------------------------------
export interface Fila321 {
  id: string; nombre: string; categoria?: string | null; subcategoria?: string | null
  precio?: number | string | null; precio_desde?: number | string | null; precio_hasta?: number | string | null
  especificaciones?: Record<string, unknown> | null; precio_fuente?: string | null; precio_actualizado_at?: string | null
  updated_at?: string | null; activo?: boolean | null; roi_unit_id?: string | null; metros_cuadrados?: number | string | null
}

const modalidadDeUnidad = (u: string): Modalidad | null => {
  const t = u.toLowerCase()
  if (/m2|m²/.test(t)) return 'm2'
  if (/mes/.test(t)) return 'mensual'
  if (/avalu/.test(t)) return 'pct_avaluo'
  if (/venta/.test(t)) return 'pct_venta'
  if (/renta|arriendo|alquiler/.test(t)) return 'pct_renta'
  if (/%/.test(t)) return 'pct_obra'
  return null
}

/** Una fila del Catálogo 321 en la forma única. null si no tiene precio (se cotiza). */
export function desde321(p: Fila321): FilaPrecio | null {
  const e = (p.especificaciones || {}) as Record<string, any>
  const precio = num(p.precio), desde = num(p.precio_desde), hasta = num(p.precio_hasta)
  const regiones = e.precios_region && typeof e.precios_region === 'object' ? (e.precios_region as Partial<Record<Zona, number>>) : null
  let modalidad: Modalidad | null = (e.modalidad as Modalidad) || null
  let valor: number | null = null, tope: number | null = null
  if (modalidad && modalidad.startsWith('pct')) { valor = num(e.porcentaje); tope = num(e.porcentaje_hasta) }
  else if (modalidad === 'm2' || modalidad === 'mensual') { valor = precio ?? desde; tope = precio ? null : hasta }
  else if (regiones) { modalidad = 'fijo'; const v = Object.values(regiones).map(Number).filter((x) => x > 0); valor = Math.min(...v) }
  else if (precio) { modalidad = 'fijo'; valor = precio }
  else if (desde) { modalidad = 'rango'; valor = desde; tope = hasta }
  else {
    // Formato de la hoja migrada: «niveles» (básico…premium) o «precio_cerrado» con su unidad.
    const m = modalidadDeUnidad(String(e.unidad_precio || ''))
    const niveles = e.niveles && typeof e.niveles === 'object' ? Object.values(e.niveles as Record<string, number>).map(Number).filter((x) => x > 0) : []
    if (niveles.length) { modalidad = m || 'rango'; valor = Math.min(...niveles); tope = niveles.length > 1 ? Math.max(...niveles) : null }
    else if (e.precio_cerrado != null) { modalidad = m || 'fijo'; valor = Number(e.precio_cerrado) }
  }
  if (!modalidad || valor === null || !(valor > 0)) return null
  const fila: FilaPrecio = {
    id: p.id, codigo: String(e.codigo || e.producto_id || p.id), nombre: p.nombre, marca: '321', fuente: 'catalogo_321',
    categoria: String(p.categoria || ''), modalidad, valor, hasta: tope && tope > valor ? tope : null, mensual: num(e.fee_mensual), minimo: num(e.minimo),
    regiones, producto: e.producto_id ? String(e.producto_id) : null, acabado: e.origen === 'cargotectura.py' ? (e.acabado === 'alto' ? 'alto' : 'lujo') : null, metros: num(p.metros_cuadrados), mas_iva: e.mas_iva !== false, etiqueta: '', marcas: ['321'],
    origen: String(e.origen_precio || p.precio_fuente || e.origen || ''), fecha: p.precio_actualizado_at || p.updated_at || null,
    editar: `/catalogo-321?id=${p.id}`, calculado: e.origen === 'cargotectura.py',
  }
  fila.etiqueta = etiquetaDe({ ...fila, base: e.base, texto: e.texto_precio, desde: !!e.desde })
  return fila
}

// ---------------------------------------------------------------------------------------------
// Catálogo de AiUDA: paquetes y módulos (instalación + mensual) y sueltos (precio por unidad).
// Guarda dos marcas (Byron, 2026-11-02: «aiuda y 321 no tienen nada que ver excepto el dueño»):
//   · AiUDA: sistemas genéricos, ebooks, reels, para empresas que no son inmobiliarias;
//   · Byron Cujano: IA inmobiliaria (avalúos, mercado, predio, factibilidad, suelo, lotes, estimación) y consultoría con Byron.
// La columna `marca` (migración 098) lo dice; sin ella se aplica la misma regla que usa la migración.
// ---------------------------------------------------------------------------------------------
const CONSULTORIA_BYRON = new Set(['DIAGNOSTICO_ONLINE', 'REVISION_DIAGNOSTICO', 'VISITA_PRESENCIAL', 'MENTORIA_1A1'])
/** Byron, 2026-11-02: Factibilidad y Consulta de tu lote son de 321 y de Byron Cujano (una fila, un precio). Columna `marcas_extra` (migración 099). */
const TAMBIEN_321 = new Set(['FACTIBILIDAD', 'INFORME_LOTE'])
export function marcasAiuda(p: { marca?: string | null; categoria?: string | null; codigo: string; marcas_extra?: string[] | null }): Marca[] {
  const extra = Array.isArray(p.marcas_extra) ? p.marcas_extra : TAMBIEN_321.has(p.codigo) ? ['321'] : []
  return [marcaAiuda(p), ...extra.filter((m): m is Marca => m === '321' || m === 'AiUDA' || m === 'Byron Cujano')]
}
export function marcaAiuda(p: { marca?: string | null; categoria?: string | null; codigo: string }): 'AiUDA' | 'Byron Cujano' {
  if (p.marca === 'AiUDA' || p.marca === 'Byron Cujano') return p.marca
  return p.categoria === 'inmobiliario' || p.categoria === 'municipio' || CONSULTORIA_BYRON.has(p.codigo) ? 'Byron Cujano' : 'AiUDA'
}
export interface FilaAiuda {
  id: string; codigo: string; tipo: string; categoria?: string | null; nombre_es: string; marca?: string | null; marcas_extra?: string[] | null
  precio_setup?: number | string | null; precio_mensual?: number | string | null
  precio_unitario?: number | string | null; precio_registrado?: number | string | null; unidad_es?: string | null
  actualizado_en?: string | null; activo?: boolean | null
}

export function desdeAiuda(p: FilaAiuda): FilaPrecio | null {
  const setup = num(p.precio_setup) || 0, mensual = num(p.precio_mensual) || 0, unit = num(p.precio_unitario) || 0
  const valor = p.tipo === 'suelto' ? unit : setup || mensual
  if (!(valor > 0)) return null
  const modalidad: Modalidad = p.tipo !== 'suelto' && !setup && mensual ? 'mensual' : 'fijo'
  const fila: FilaPrecio = {
    id: p.id, codigo: p.codigo, nombre: p.nombre_es, marca: marcaAiuda(p), marcas: marcasAiuda(p), fuente: 'catalogo_aiuda', categoria: String(p.categoria || p.tipo),
    modalidad, valor, hasta: null, mensual: p.tipo !== 'suelto' && setup && mensual ? mensual : null, minimo: null, regiones: null, producto: null, metros: null, mas_iva: true,
    etiqueta: '', origen: p.tipo === 'suelto' && p.unidad_es ? `Por ${p.unidad_es}` : 'Catálogo de AiUDA', fecha: p.actualizado_en || null,
    editar: '/marketing/mi-pagina?pestana=precios', calculado: false,
  }
  fila.etiqueta = etiquetaDe(fila)
  return fila
}

// ---------------------------------------------------------------------------------------------
// Cursos: cada etapa de precio activa de un curso publicado.
// ---------------------------------------------------------------------------------------------
export interface FilaCurso { id: string; curso_id: string; nombre: string; precio: number | string | null; iva_pct?: number | null; activo?: boolean | null; created_at?: string | null; curso_titulo: string }

export function desdeCurso(p: FilaCurso): FilaPrecio | null {
  const valor = num(p.precio) || 0
  if (!(valor > 0)) return null
  const fila: FilaPrecio = {
    id: p.id, codigo: `curso:${p.curso_id}:${p.nombre}`, nombre: `${p.curso_titulo} · ${p.nombre}`, marca: 'Academy', marcas: ['Academy'], fuente: 'academy_precios',
    categoria: 'cursos', modalidad: 'fijo', valor, hasta: null, mensual: null, minimo: null, regiones: null, producto: null, metros: null, mas_iva: !!p.iva_pct,
    etiqueta: '', origen: 'Precio del curso', fecha: p.created_at || null, editar: `/academy/cursos/${p.curso_id}`, calculado: false,
  }
  fila.etiqueta = etiquetaDe(fila)
  return fila
}

// ---------------------------------------------------------------------------------------------
// Vigía: los montos escritos en un texto y si cada uno sale de la lista.
// ---------------------------------------------------------------------------------------------
/** Montos en dólares de un texto: «$22.451», «$22,451.00», «USD 600», «$350/m²». Ignora porcentajes y números sueltos. */
export function montosEn(texto: string): { valor: number; m2: boolean; texto: string }[] {
  const out: { valor: number; m2: boolean; texto: string }[] = []
  const re = /(?:US\$|USD\s?|\$)\s?(\d{1,3}(?:[.,]\d{3})+|\d+)(?:([.,])(\d{1,2}))?(?![\d])(\s*(?:\/|por|x)\s*m(?:2|²|etro))?/gi
  for (const m of texto.matchAll(re)) {
    const entero = Number(m[1].replace(/[.,]/g, ''))
    const valor = m[3] ? entero + Number(m[3].padEnd(2, '0')) / 100 : entero
    if (valor > 0) out.push({ valor, m2: !!m[4], texto: m[0].trim() })
  }
  return out
}

/** Todos los montos válidos de la lista (con tolerancia de redondeo) para comparar textos. */
export function montosValidos(filas: FilaPrecio[]): { exactos: number[]; rangos: [number, number][]; m2: [number, number][] } {
  const exactos: number[] = [], rangos: [number, number][] = [], m2: [number, number][] = []
  for (const f of filas) {
    // Todo monto que la propia etiqueta escribe es válido (mínimos, «$3.500 medio» de un precio por alcance).
    exactos.push(...montosEn(f.etiqueta).filter((m) => !m.m2).map((m) => m.valor))
    if (f.minimo) exactos.push(f.minimo)
    if (f.modalidad === 'm2') m2.push([f.valor, f.hasta || f.valor])
    else if (f.modalidad.startsWith('pct')) continue
    else {
      exactos.push(f.valor); if (f.hasta) { exactos.push(f.hasta); rangos.push([f.valor, f.hasta]) }
      if (f.mensual) exactos.push(f.mensual)
      const reg = Object.values(f.regiones || {}).map(Number).filter((x) => x > 0)
      exactos.push(...reg)
      // Precio por m² de un producto con regiones (cargotectura): «Lujo desde $633 por m²».
      if (f.metros && reg.length) m2.push([Math.min(...reg) / f.metros, Math.max(...reg) / f.metros])
    }
  }
  return { exactos, rangos, m2 }
}

/** ¿El monto sale de la lista? Solo tolera el redondeo a dólares ($22.451 de $22.450,84): «$22.000» ya es otro precio. */
export function montoValido(valor: number, esM2: boolean, v: ReturnType<typeof montosValidos>): boolean {
  if (esM2) return v.m2.some(([a, b]) => valor >= Math.floor(a) - 1 && valor <= Math.ceil(b) + 1)
  return v.exactos.some((x) => Math.abs(x - valor) <= 1)
}

/**
 * Agente en vivo (A2, traído de montestechec): quita las oraciones con un monto de $100 o más (o por m²) que no sale de la lista y
 * agrega que el valor lo confirma una persona. Devuelve el texto y los montos quitados (vacío si no tocó nada).
 */
export function quitarMontosSinLista(texto: string, v: ReturnType<typeof montosValidos>): { texto: string; quitados: string[] } {
  const malos = montosEn(texto).filter((m) => (m.m2 || m.valor >= 100) && !montoValido(m.valor, m.m2, v))
  if (!malos.length) return { texto, quitados: [] }
  const limpio = texto.split(/(?<=[.!?\n])\s*/).filter((o) => !malos.some((m) => o.includes(m.texto))).join(' ').replace(/\s{2,}/g, ' ').trim()
  return { texto: `${limpio}${limpio ? ' ' : ''}El valor exacto se lo confirma una persona del equipo.`, quitados: malos.map((m) => m.texto) }
}
