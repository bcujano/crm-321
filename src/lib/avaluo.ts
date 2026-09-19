// Motor de avalúos de 321. Todo el cálculo es determinístico y configurable por método.
// Nada aquí lo decide la IA: la IA solo redacta la memoria y hace la segunda verificación.
//
// Métodos: comparativo (homologación), costo o reposición (Ross-Heidecke), renta (capitalización)
// y residual estático (suelo con potencial de desarrollo). Cada uno con su configuración y su peso.

export type Conservacion = 1 | 2 | 3 | 4 | 5 // 1 nuevo · 2 muy bueno · 3 bueno · 4 regular · 5 malo

/** Coeficientes de Heidecke: castigo por estado de conservación (proporción del valor perdido). */
export const HEIDECKE: Record<Conservacion, { etiqueta: string; coef: number }> = {
  1: { etiqueta: 'Nuevo o como nuevo', coef: 0.0 },
  2: { etiqueta: 'Muy bueno, sin reparaciones', coef: 0.0032 },
  3: { etiqueta: 'Bueno, reparaciones simples', coef: 0.1834 },
  4: { etiqueta: 'Regular, reparaciones importantes', coef: 0.5238 },
  5: { etiqueta: 'Malo, reparaciones muy importantes', coef: 0.7520 },
}

export type ConfigComparativo = {
  peso: number
  alpha_area: number          // elasticidad del precio por m² frente a la superficie
  factor_negociacion: number  // oferta → precio de cierre (p. ej. 0,95)
  usar_mediana: boolean
  tope_factor: number         // límite de ajuste por factor (p. ej. 0,25 = ±25 %)
}
export type ConfigCosto = {
  peso: number
  metodo_depreciacion: 'lineal' | 'ross' | 'ross_heidecke'
  vida_util: number
  valor_residual_pct: number  // % del VRN que nunca se deprecia
}
export type ConfigRenta = { peso: number; vacancia_pct: number; gastos_pct: number }
export type ConfigResidual = { peso: number; utilidad_promotor_pct: number; gastos_indirectos_pct: number }

export const CONFIG_POR_DEFECTO = {
  comparativo: { peso: 55, alpha_area: 0.1, factor_negociacion: 0.95, usar_mediana: true, tope_factor: 0.25 } as ConfigComparativo,
  costo: { peso: 30, metodo_depreciacion: 'ross_heidecke', vida_util: 60, valor_residual_pct: 20 } as ConfigCosto,
  renta: { peso: 15, vacancia_pct: 8, gastos_pct: 12 } as ConfigRenta,
  residual: { peso: 0, utilidad_promotor_pct: 18, gastos_indirectos_pct: 12 } as ConfigResidual,
}

const r2 = (n: number) => Number(Number(n || 0).toFixed(2))
const acotar = (f: number, tope: number) => Math.min(1 + tope, Math.max(1 - tope, f))
export const mediana = (xs: number[]) => {
  if (!xs.length) return 0
  const o = [...xs].sort((a, b) => a - b)
  return o.length % 2 ? o[(o.length - 1) / 2] : (o[o.length / 2 - 1] + o[o.length / 2]) / 2
}

/** Depreciación acumulada (0-1) según el método elegido. */
export function depreciacion(edad: number, cfg: ConfigCosto, estado: Conservacion = 3) {
  const vida = Math.max(1, cfg.vida_util)
  const x = Math.min(1, Math.max(0, edad / vida))
  const base = cfg.metodo_depreciacion === 'lineal' ? x : (x + x * x) / 2 // Ross
  const k = HEIDECKE[estado]?.coef ?? 0
  const d = cfg.metodo_depreciacion === 'ross_heidecke' ? base + k * (1 - base) : base
  const tope = 1 - Math.max(0, cfg.valor_residual_pct) / 100
  return Math.min(tope, Math.max(0, d))
}

export type Comparable = {
  id?: string; fuente?: string; url?: string; ubicacion?: string; descripcion?: string
  metros: number; precio: number; edad?: number; estado?: Conservacion
  es_oferta?: boolean            // true = precio de lista; se aplica el factor de negociación
  factor_ubicacion?: number      // 1 = igual que el sujeto; 0,9 = peor; 1,1 = mejor
  factor_otros?: number          // frente, vista, piso, esquina…
}

export type Sujeto = {
  metros_construccion: number; metros_terreno: number
  edad: number; estado: Conservacion
  tipologia?: string; sector?: string; direccion?: string
}

/** Homologación de un comparable al sujeto. Cada factor queda registrado para la memoria. */
export function homologar(c: Comparable, s: Sujeto, cfg: ConfigComparativo) {
  const metrosSujeto = s.metros_construccion > 0 ? s.metros_construccion : s.metros_terreno
  const precio_m2 = c.precio / Math.max(1, c.metros)
  const f_negociacion = c.es_oferta === false ? 1 : cfg.factor_negociacion
  const f_area = acotar(Math.pow(Math.max(1, c.metros) / Math.max(1, metrosSujeto), cfg.alpha_area), cfg.tope_factor)
  // Edad y estado: se comparan las depreciaciones de ambos (misma escala Ross-Heidecke).
  const cfgDep: ConfigCosto = { ...CONFIG_POR_DEFECTO.costo, metodo_depreciacion: 'ross_heidecke' }
  const dSujeto = depreciacion(s.edad || 0, cfgDep, s.estado || 3)
  const dComp = depreciacion(c.edad ?? s.edad ?? 0, cfgDep, c.estado ?? s.estado ?? 3)
  const f_edad_estado = acotar((1 - dSujeto) / Math.max(0.05, 1 - dComp), cfg.tope_factor)
  const f_ubicacion = acotar(c.factor_ubicacion ?? 1, cfg.tope_factor)
  const f_otros = acotar(c.factor_otros ?? 1, cfg.tope_factor)
  const factor_total = f_negociacion * f_area * f_edad_estado * f_ubicacion * f_otros
  return {
    ...c, precio_m2: r2(precio_m2),
    factores: { negociacion: r2(f_negociacion), area: r2(f_area), edad_estado: r2(f_edad_estado), ubicacion: r2(f_ubicacion), otros: r2(f_otros), total: r2(factor_total) },
    precio_m2_homologado: r2(precio_m2 * factor_total),
  }
}

export function metodoComparativo(s: Sujeto, comparables: Comparable[], cfg: ConfigComparativo) {
  const validos = comparables.filter((c) => Number(c.metros) > 0 && Number(c.precio) > 0)
  if (validos.length < 3) return { aplicable: false, motivo: `Se necesitan al menos 3 comparables válidos (hay ${validos.length}).` }
  const homologados = validos.map((c) => homologar(c, s, cfg))
  const valores = homologados.map((h) => h.precio_m2_homologado)
  const central = cfg.usar_mediana ? mediana(valores) : valores.reduce((a, b) => a + b, 0) / valores.length
  const desv = Math.sqrt(valores.reduce((t, v) => t + (v - central) ** 2, 0) / valores.length)
  const cv = central ? desv / central : 0
  const metros = s.metros_construccion > 0 ? s.metros_construccion : s.metros_terreno
  return {
    aplicable: true, precio_m2: r2(central), desviacion: r2(desv), coef_variacion: r2(cv * 100),
    valor: r2(central * metros), comparables: homologados,
    // Un coeficiente de variación alto significa comparables dispares: el rango se abre.
    amplitud: Number(Math.min(0.2, Math.max(0.04, cv)).toFixed(3)),
  }
}

export type EntradaCosto = {
  vrn_m2: number                 // valor de reposición a nuevo por m²
  precio_m2_terreno: number
  factores_terreno?: Record<string, number>   // frente, fondo, forma, topografía, esquina…
  obras_exteriores?: { concepto: string; valor: number }[]
  instalaciones_especiales?: { concepto: string; valor: number }[]
}

export function metodoCosto(s: Sujeto, e: EntradaCosto, cfg: ConfigCosto) {
  if (!(e.vrn_m2 > 0) && !(e.precio_m2_terreno > 0)) return { aplicable: false, motivo: 'Falta el valor de reposición por m² o el precio del terreno.' }
  const dep = depreciacion(s.edad || 0, cfg, s.estado || 3)
  const vrn = r2(s.metros_construccion * (e.vrn_m2 || 0))
  const construccion = r2(vrn * (1 - dep))
  const fTerreno = Object.values(e.factores_terreno || {}).reduce((t, f) => t * (Number(f) || 1), 1)
  const terreno = r2(s.metros_terreno * (e.precio_m2_terreno || 0) * fTerreno)
  const extras = [...(e.obras_exteriores || []), ...(e.instalaciones_especiales || [])].reduce((t, x) => t + Number(x.valor || 0), 0)
  return {
    aplicable: true, depreciacion_pct: r2(dep * 100), metodo_depreciacion: cfg.metodo_depreciacion,
    vrn, valor_construccion: construccion, factor_terreno: r2(fTerreno), valor_terreno: terreno,
    valor_extras: r2(extras), valor: r2(construccion + terreno + extras), amplitud: 0.08,
  }
}

export function metodoRenta(e: { renta_mensual: number; tasa_capitalizacion_pct: number; gastos_mensuales?: number }, cfg: ConfigRenta) {
  if (!(e.renta_mensual > 0 && e.tasa_capitalizacion_pct > 0)) return { aplicable: false, motivo: 'Falta la renta mensual o la tasa de capitalización.' }
  const bruto = e.renta_mensual * 12
  const efectivo = bruto * (1 - cfg.vacancia_pct / 100)
  const gastos = e.gastos_mensuales ? e.gastos_mensuales * 12 : efectivo * (cfg.gastos_pct / 100)
  const noi = efectivo - gastos
  return { aplicable: true, ingreso_bruto: r2(bruto), ingreso_efectivo: r2(efectivo), gastos: r2(gastos), noi: r2(noi), valor: r2(noi / (e.tasa_capitalizacion_pct / 100)), amplitud: 0.1 }
}

/** Residual estático: cuánto vale el suelo según lo que se puede construir y vender en él. */
export function metodoResidual(e: { ventas_proyectadas: number; costo_construccion: number; plazo_meses?: number }, cfg: ConfigResidual) {
  if (!(e.ventas_proyectadas > 0 && e.costo_construccion > 0)) return { aplicable: false, motivo: 'Faltan las ventas proyectadas o el costo de construcción.' }
  const indirectos = e.ventas_proyectadas * (cfg.gastos_indirectos_pct / 100)
  const utilidad = e.ventas_proyectadas * (cfg.utilidad_promotor_pct / 100)
  const valor = e.ventas_proyectadas - e.costo_construccion - indirectos - utilidad
  return { aplicable: true, gastos_indirectos: r2(indirectos), utilidad_promotor: r2(utilidad), valor: r2(valor), amplitud: 0.15 }
}

/** Conciliación: pondera con los pesos configurados (solo los métodos aplicables) y arma el rango. */
export function conciliar(resultados: Record<string, any>, pesos: Record<string, number>) {
  const usables = Object.entries(resultados).filter(([, r]) => r?.aplicable && Number(r.valor) > 0)
  const activos = usables.filter(([k]) => (pesos[k] ?? 0) > 0)
  const lista = activos.length ? activos : usables
  if (!lista.length) return null
  const suma = lista.reduce((t, [k]) => t + (pesos[k] || 1), 0)
  const valor = lista.reduce((t, [k, r]) => t + r.valor * ((pesos[k] || 1) / suma), 0)
  const amplitud = lista.reduce((t, [k, r]) => t + (r.amplitud || 0.1) * ((pesos[k] || 1) / suma), 0)
  return {
    valor_sugerido: r2(valor), valor_min: r2(valor * (1 - amplitud)), valor_max: r2(valor * (1 + amplitud)),
    amplitud_pct: r2(amplitud * 100),
    ponderacion: lista.map(([k, r]) => ({ metodo: k, valor: r.valor, peso: r2(((pesos[k] || 1) / suma) * 100) })),
  }
}

/** Verificación automática: coherencia entre métodos, dispersión y datos faltantes. */
export function verificar(resultados: Record<string, any>, total: any, s: Sujeto) {
  const avisos: string[] = []
  const comp = resultados.comparativo, costo = resultados.costo
  if (comp?.aplicable && comp.coef_variacion > 20) avisos.push(`Los comparables están muy dispersos (coeficiente de variación ${comp.coef_variacion} %). Revisa si son realmente comparables.`)
  if (comp?.aplicable && costo?.aplicable) {
    const dif = Math.abs(comp.valor - costo.valor) / Math.max(comp.valor, costo.valor)
    if (dif > 0.25) avisos.push(`El método comparativo y el de costo difieren ${r2(dif * 100)} %. Justifica la conciliación en la memoria.`)
  }
  if (costo?.aplicable && costo.valor_terreno > 0 && costo.valor_construccion > 0) {
    const incidencia = costo.valor_terreno / (costo.valor_terreno + costo.valor_construccion)
    if (incidencia > 0.6) avisos.push(`La incidencia del terreno es ${r2(incidencia * 100)} % del valor: alta para una edificación en uso.`)
  }
  if (!s.metros_terreno && !s.metros_construccion) avisos.push('Falta la superficie: sin ella ningún método es confiable.')
  if (comp?.aplicable && comp.comparables.length < 4) avisos.push('Con 3 comparables el resultado es aceptable pero frágil: suma uno o dos más.')
  const confianza = Math.max(10, Math.min(98, 60
    + (comp?.aplicable ? Math.min(20, comp.comparables.length * 3) - Math.min(20, Math.max(0, comp.coef_variacion - 8)) : -10)
    + (costo?.aplicable ? 10 : 0) + (resultados.renta?.aplicable ? 6 : 0) - avisos.length * 4))
  return { avisos, confianza: Math.round(confianza), metodos: total?.ponderacion?.map((p: any) => p.metodo) || [] }
}
