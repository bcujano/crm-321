// Ebooks como negocio: cuánto deja cada venta en cada plataforma, cuánto se ha ganado de verdad y qué pasaría si.
// Todo son cuentas sobre lo que la persona cargó (precio, ventas, costos) y las reglas de cada plataforma; ningún modelo de lenguaje escribe un número (regla C).
// Las reglas de las plataformas cambian: cada una lleva su fuente y la fecha en que se contrastó, y se pueden sobrescribir en cada publicación.

export type Plataforma = 'kdp_kindle' | 'kdp_tapa_blanda' | 'hotmart' | 'gumroad' | 'payhip' | 'propia' | 'otra'

export interface ReglaPlataforma {
  nombre: string
  /** Cómo se calcula lo que te queda, en palabras. */
  regla: string
  /** Enlace oficial donde confirmarlo: las tarifas cambian. */
  fuente: string
  /** Cuándo se contrastó esta regla con fuentes públicas (no con la cuenta del vendedor). */
  revisada: string
  /** false = no hay una regla cargada: hay que poner la regalía real en la publicación. */
  conRegla: boolean
}

export const PLATAFORMAS: Record<Plataforma, ReglaPlataforma> = {
  kdp_kindle: {
    nombre: 'Amazon Kindle (KDP)', conRegla: true, revisada: '2026-10-10',
    regla: '70 % si el precio está entre $2,99 y $9,99 y el lector está en un país con 70 % (menos el costo de entrega según el peso del archivo; fuentes de terceros hablan de $0,15 por MB); 35 % fuera de esa franja. Algunas fuentes dicen que desde julio de 2026 la franja del 70 % llega a $12,99: se usa la más prudente. Amazon da la franja exacta en su página de precios.',
    fuente: 'https://kdp.amazon.com/es_ES/help/topic/G200644210',
  },
  kdp_tapa_blanda: {
    nombre: 'Amazon tapa blanda (KDP)', conRegla: true, revisada: '2026-10-10',
    regla: 'Regalía de 60 % si el precio es de $9,99 o más (50 % si es menor), menos el costo de impresión. Amazon bajó regalías de impresión en 2025: confirma con el cálculo de tu libro.',
    fuente: 'https://kdp.amazon.com/es_ES/help/topic/G201834330',
  },
  hotmart: {
    nombre: 'Hotmart', conRegla: true, revisada: '2026-10-10',
    regla: '9,9 % más $0,50 por venta si el producto cuesta más de $15 (más $0,10 si cuesta $15 o menos). No cuenta el cobro de retiro ($1) ni el video alojado. Tarifa de terceros: confírmala en tu cuenta de Ecuador.',
    fuente: 'https://help.hotmart.com/es',
  },
  gumroad: { nombre: 'Gumroad', conRegla: false, revisada: '', regla: 'Sin regla cargada: pon la regalía y el cargo fijo reales de tu cuenta en la publicación.', fuente: 'https://gumroad.com/pricing' },
  payhip: { nombre: 'Payhip', conRegla: false, revisada: '', regla: 'Sin regla cargada: pon la regalía y el cargo fijo reales de tu cuenta en la publicación.', fuente: 'https://payhip.com/pricing' },
  propia: { nombre: 'Venta propia (Academy / PayPhone)', conRegla: false, revisada: '', regla: 'Sin regla cargada: pon la comisión de tu pasarela como cargo (ej. regalía 94 %).', fuente: '' },
  otra: { nombre: 'Otra plataforma', conRegla: false, revisada: '', regla: 'Sin regla cargada: pon la regalía real en la publicación.', fuente: '' },
}

export interface Producto { id: string; titulo: string; nivel: number | null; autor: string | null; paginas: number | null; peso_mb: number | null; uso_ia: 'sin_ia' | 'asistida' | 'generada'; costo_produccion_usd: number; curso_id: string | null; notas: string | null }
export interface Publicacion { id: string; producto_id: string; plataforma: Plataforma; url: string | null; precio_usd: number; regalia_pct: number | null; cargo_fijo_usd: number | null; cargo_por_mb_usd: number | null; costo_impresion_usd: number | null; fecha_publicacion: string | null; activo: boolean }
export interface Venta { id: string; publicacion_id: string; periodo: string; unidades: number; devoluciones: number; bruto_usd: number | null; neto_usd: number | null; nota: string | null }

const n = (v: unknown) => (Number.isFinite(Number(v)) ? Number(v) : 0)
export const r2 = (x: number) => Math.round(x * 100) / 100

export interface NetoUnidad { neto: number; porcentaje: number | null; cargos: number; fuente: 'tu_regalia' | 'regla_plataforma' | 'sin_regla'; detalle: string }

/** Lo que te queda por cada unidad vendida a ese precio, en esa plataforma. */
export function netoPorUnidad(pub: Publicacion, prod: Pick<Producto, 'peso_mb'> | null): NetoUnidad {
  const p = n(pub.precio_usd), mb = n(prod?.peso_mb)
  if (pub.regalia_pct != null) {
    const cargos = n(pub.cargo_fijo_usd) + n(pub.cargo_por_mb_usd) * mb + n(pub.costo_impresion_usd)
    return { neto: r2(Math.max(0, p * n(pub.regalia_pct) / 100 - cargos)), porcentaje: n(pub.regalia_pct), cargos: r2(cargos), fuente: 'tu_regalia', detalle: `${n(pub.regalia_pct)} % de $${p}${cargos ? ` menos $${r2(cargos)} de cargos` : ''}` }
  }
  if (pub.plataforma === 'kdp_kindle') {
    const alta = p >= 2.99 && p <= 9.99
    const cargos = alta ? 0.15 * mb : 0
    return { neto: r2(Math.max(0, p * (alta ? 0.7 : 0.35) - cargos)), porcentaje: alta ? 70 : 35, cargos: r2(cargos), fuente: 'regla_plataforma', detalle: alta ? `70 % de $${p} menos $${r2(cargos)} por el peso del archivo (${mb || 0} MB)` : `35 %: el precio está fuera de la franja del 70 %` }
  }
  if (pub.plataforma === 'kdp_tapa_blanda') {
    const pct = p >= 9.99 ? 0.6 : 0.5, imp = n(pub.costo_impresion_usd)
    return { neto: r2(Math.max(0, p * pct - imp)), porcentaje: pct * 100, cargos: r2(imp), fuente: 'regla_plataforma', detalle: `${pct * 100} % de $${p} menos $${r2(imp)} de impresión${imp ? '' : ' (falta el costo de impresión de tu libro)'}` }
  }
  if (pub.plataforma === 'hotmart') {
    const fijo = p > 15 ? 0.5 : 0.1, com = p * 0.099
    return { neto: r2(Math.max(0, p - com - fijo)), porcentaje: null, cargos: r2(com + fijo), fuente: 'regla_plataforma', detalle: `$${p} menos 9,9 % ($${r2(com)}) y $${fijo} fijos` }
  }
  return { neto: r2(p), porcentaje: 100, cargos: 0, fuente: 'sin_regla', detalle: 'Sin regla de la plataforma: se muestra el precio completo. Pon tu regalía real para que la cuenta sea honesta.' }
}

export interface FilaProducto {
  producto: Producto; publicaciones: Publicacion[]
  unidades: number; devoluciones: number; neto: number; netoEstimado: boolean
  utilidad: number; recuperado: boolean; falta: number
}

/** Cuánto se vendió y se ganó de cada ebook. El neto que la plataforma informó manda; si falta, se estima con la regla. */
export function resumenPorProducto(productos: Producto[], pubs: Publicacion[], ventas: Venta[]): FilaProducto[] {
  return productos.map((producto) => {
    const mias = pubs.filter((x) => x.producto_id === producto.id)
    let unidades = 0, devol = 0, neto = 0, estimado = false
    for (const pub of mias) {
      const u = netoPorUnidad(pub, producto)
      for (const v of ventas.filter((x) => x.publicacion_id === pub.id)) {
        unidades += n(v.unidades); devol += n(v.devoluciones)
        if (v.neto_usd != null) neto += n(v.neto_usd)
        else { neto += Math.max(0, n(v.unidades) - n(v.devoluciones)) * u.neto; if (n(v.unidades) > 0) estimado = true }
      }
    }
    const costo = n(producto.costo_produccion_usd)
    return { producto, publicaciones: mias, unidades, devoluciones: devol, neto: r2(neto), netoEstimado: estimado, utilidad: r2(neto - costo), recuperado: neto >= costo, falta: r2(Math.max(0, costo - neto)) }
  })
}

export interface MesTotal { periodo: string; unidades: number; neto: number }
export function totalesPorMes(productos: Producto[], pubs: Publicacion[], ventas: Venta[]): MesTotal[] {
  const por: Record<string, MesTotal> = {}
  for (const v of ventas) {
    const pub = pubs.find((x) => x.id === v.publicacion_id); if (!pub) continue
    const prod = productos.find((x) => x.id === pub.producto_id) || null
    const u = netoPorUnidad(pub, prod)
    const m = (por[v.periodo.slice(0, 7)] ||= { periodo: v.periodo.slice(0, 7), unidades: 0, neto: 0 })
    m.unidades += n(v.unidades)
    m.neto += v.neto_usd != null ? n(v.neto_usd) : Math.max(0, n(v.unidades) - n(v.devoluciones)) * u.neto
  }
  return Object.values(por).map((m) => ({ ...m, neto: r2(m.neto) })).sort((a, b) => a.periodo.localeCompare(b.periodo))
}

/** Tendencia real: recta por mínimos cuadrados sobre los meses con ventas. Necesita al menos 3 meses; con menos, no hay proyección (regla C). */
export function tendencia(meses: MesTotal[], horizonte = 6): { pendiente: number; proyeccion: { periodo: string; neto: number }[] } | null {
  if (meses.length < 3) return null
  const xs = meses.map((_, i) => i), ys = meses.map((m) => m.neto)
  const mx = xs.reduce((a, b) => a + b, 0) / xs.length, my = ys.reduce((a, b) => a + b, 0) / ys.length
  const den = xs.reduce((t, x) => t + (x - mx) ** 2, 0)
  const pend = den ? xs.reduce((t, x, i) => t + (x - mx) * (ys[i] - my), 0) / den : 0
  const ult = meses[meses.length - 1].periodo
  const proy = Array.from({ length: horizonte }, (_, k) => {
    const [a, m] = ult.split('-').map(Number), d = new Date(a, m - 1 + k + 1, 1)
    return { periodo: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`, neto: r2(Math.max(0, my + pend * (xs.length + k - mx))) }
  })
  return { pendiente: r2(pend), proyeccion: proy }
}

export interface SupuestosProyeccion { visitas_mes: number; conversion_pct: number; gasto_ads_mes: number; costo_clic_usd: number; meta_mensual_usd: number }
export const SUPUESTOS_VACIOS: SupuestosProyeccion = { visitas_mes: 0, conversion_pct: 0, gasto_ads_mes: 0, costo_clic_usd: 0, meta_mensual_usd: 0 }

export interface Proyeccion {
  netoUnidad: number | null
  escenarios: { etiqueta: string; conversion: number; ventas: number; neto: number; gastoAds: number; utilidad: number }[]
  ventasParaMeta: number | null
  /** Cuánto puedes pagar como máximo por cada venta sin perder dinero, y la conversión mínima que necesita tu clic para no perder. */
  costoMaximoPorVenta: number | null
  conversionMinima: number | null
}

/** «Y si…»: con los supuestos que pone la persona (no se inventan) y lo que deja cada venta. La conversión se prueba a la mitad, tal cual y al doble. */
export function proyectar(netoUnidad: number | null, s: SupuestosProyeccion): Proyeccion {
  const clics = s.costo_clic_usd > 0 ? s.gasto_ads_mes / s.costo_clic_usd : 0
  const tráfico = s.visitas_mes + clics
  const esc = [['La mitad de tu conversión', 0.5], ['Tu conversión', 1], ['El doble de tu conversión', 2]].map(([etiqueta, f]) => {
    const conv = s.conversion_pct * (f as number)
    const ventas = tráfico * conv / 100
    const neto = netoUnidad != null ? ventas * netoUnidad : 0
    return { etiqueta: etiqueta as string, conversion: r2(conv), ventas: r2(ventas), neto: r2(neto), gastoAds: r2(s.gasto_ads_mes), utilidad: r2(neto - s.gasto_ads_mes) }
  })
  return {
    netoUnidad,
    escenarios: netoUnidad != null && s.conversion_pct > 0 && tráfico > 0 ? esc : [],
    ventasParaMeta: netoUnidad && s.meta_mensual_usd > 0 ? Math.ceil(s.meta_mensual_usd / netoUnidad) : null,
    costoMaximoPorVenta: netoUnidad && s.conversion_pct > 0 ? r2(netoUnidad) : null,
    conversionMinima: netoUnidad && s.costo_clic_usd > 0 ? r2((s.costo_clic_usd / netoUnidad) * 100) : null,
  }
}
