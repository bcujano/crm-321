// Motor de avalúos de 321. Todo el cálculo es determinístico y configurable por método.
// Nada aquí lo decide la IA: la IA solo redacta la memoria y hace la segunda verificación.
//
// Métodos: comparativo (homologación), costo o reposición (Ross-Heidecke), renta (capitalización)
// y residual estático (suelo con potencial de desarrollo). Cada uno con su configuración y su peso.

/** Estado de conservación de Heidecke: 9 estados (1 nuevo … 5 sin valor, con los intermedios de medio punto). */
export type Conservacion = 1 | 1.5 | 2 | 2.5 | 3 | 3.5 | 4 | 4.5 | 5

/**
 * Coeficientes de Heidecke: proporción del valor que se pierde por el estado de conservación.
 * Fuentes (coinciden): IGAC de Colombia, Resolución con la tabla de estados de conservación de Ross-Heidecke (Tablas 4 a 6); anexo del Tribunal de Justicia de Paraná
 * (Brasil, Tabla 1); Ordenanza del bienio 2026-2027 del cantón Daule (Ecuador, tablas 16-17). En el estado 1,5 el IGAC y Daule publican 0,032 % y el tribunal de Paraná 0,32 %
 * (se usa 0,032 %); Daule publica además dos factores del estado 3,5 y 4,5 que no cuadran con 100 − c y un 0,20 para «ruina» (aquí 1,00 = sin valor).
 */
export const HEIDECKE: Record<Conservacion, { etiqueta: string; coef: number }> = {
  1: { etiqueta: 'Nuevo o como nuevo', coef: 0 },
  1.5: { etiqueta: 'Muy bueno (entre nuevo y regular)', coef: 0.00032 },
  2: { etiqueta: 'Bueno', coef: 0.0252 },
  2.5: { etiqueta: 'Intermedio (entre regular y reparaciones simples)', coef: 0.0809 },
  3: { etiqueta: 'Regular (reparaciones simples)', coef: 0.181 },
  3.5: { etiqueta: 'Deficiente (entre reparaciones simples e importantes)', coef: 0.332 },
  4: { etiqueta: 'Malo (reparaciones importantes)', coef: 0.526 },
  4.5: { etiqueta: 'Muy malo (entre reparaciones importantes y sin valor)', coef: 0.752 },
  5: { etiqueta: 'Sin valor (demolición)', coef: 1 },
}
export const FUENTE_HEIDECKE = 'Tabla de Ross-Heidecke de 9 estados: IGAC de Colombia (Tablas 4 a 6 de su anexo de depreciación), anexo del Tribunal de Justicia de Paraná (Brasil, Tabla 1) y Ordenanza del bienio 2026-2027 del cantón Daule, Ecuador (tablas 16 y 17). No existe una tabla única obligatoria publicada por la Superintendencia de Bancos, la de Compañías ni la Judicatura.'
/**
 * Versión del motor de cálculo. Se imprime en cada informe y se guarda con él junto a las tablas usadas, para que un perito pueda reproducir el cálculo.
 * Cámbiala CADA VEZ que cambie una fórmula, una tabla o un valor por defecto.
 */
export const MOTOR_VERSION = '2026-11-08.1'
/** Lo que generó el cálculo de un informe: la versión y las tablas con sus valores de ese día. */
export const huellaMotor = () => ({
  version: MOTOR_VERSION,
  heidecke: Object.fromEntries(Object.entries(HEIDECKE).map(([k, e]) => [k, e.coef])) as Record<string, number>,
  config_por_defecto: JSON.parse(JSON.stringify(CONFIG_POR_DEFECTO)) as typeof CONFIG_POR_DEFECTO,
})
/** Fuente de la vida útil por defecto (vivienda en hormigón armado). */
export const FUENTE_VIDA_UTIL = 'Ordenanza del bienio 2026-2027 del cantón Daule (Ecuador), Anexo G: vivienda en hormigón armado, 60 años. Cambia según el sistema constructivo (metálicos 50, madera 50, guadúa 30, oficinas en condominio 80); el perito del caso real usó 65.'

export type ConfigComparativo = {
  peso: number
  alpha_area: number          // elasticidad del precio por m² frente a la superficie
  factor_negociacion: number  // oferta → precio de cierre (p. ej. 0,95)
  usar_mediana: boolean
  tope_factor: number         // límite de ajuste por factor (p. ej. 0,25 = ±25 %)
}
export type ConfigCosto = {
  peso: number
  // 'edad_mantenimiento' es el formato del avalúo particular ecuatoriano: se declara por separado
  // el % de avance de obra y el % de edad-mantenimiento, en vez de una curva de depreciación.
  metodo_depreciacion: 'lineal' | 'ross' | 'ross_heidecke' | 'edad_mantenimiento'
  vida_util: number
  valor_residual_pct: number  // % del VRN que nunca se deprecia
}
export type ConfigRenta = { peso: number; vacancia_pct: number; gastos_pct: number }
export type ConfigResidual = { peso: number; utilidad_promotor_pct: number; gastos_indirectos_pct: number }

/**
 * Fuente del castigo inicial del valor de realización. NO existe un porcentaje fijado por la norma ecuatoriana (la Superintendencia de Bancos,
 * Libro I, Tít. XVII, Cap. IV, Anexo 1, num. 2.1.7 a 2.1.9, solo pide definir el tipo de valor concluido) ni por las Normas Internacionales de Valuación
 * (IVS), que exigen declarar la premisa: venta ordenada con plazo normal o venta forzada con plazo corto, y descontar los costos de la venta.
 * El 5 % es el criterio de un perito calificado en un caso real; es provisional hasta calcularlo con el plazo de venta, el costo del dinero y los costos de venta.
 */
export const FUENTE_CASTIGO_INICIAL = 'Práctica de valuación en Ecuador con realización buena: 5 % en las tasaciones de Tinsa para la CFN (2018, «grado de realización buena») y en el avalúo de un perito calificado de Quito (2019). Es un criterio profesional, no una fórmula: sustitúyelo por el cálculo del plazo de venta, el costo del dinero y los costos de venta, o por el 15 % si la realización es regular (ver el glosario).'

/** Escala de práctica verificada en avalúos públicos de Ecuador. Solo hay dos anclas confirmadas; el 15 % es el máximo que declaran, no un punto fijo. */
export const ESCALA_CASTIGO_PRACTICA = [
  { clave: 'bueno', etiqueta: 'Realización buena: buena ubicación y comercialización alta', pct: 5, fuente: 'Tinsa para la CFN, terreno en Portoviejo (2018): grado de realización buena, calidad de la garantía buena, nivel de comercialización alto → 5 % (valor de realización $66.025 sobre $69.500); y avalúo de un perito calificado de Quito (2019): 5 %.' },
  { clave: 'regular', etiqueta: 'Realización regular: ubicación periférica, demanda moderada, venta a largo plazo', pct: 15, fuente: 'Avaluac para CONAFIPS, Cuenca (2022): «descuento de hasta el 15 % del valor comercial» para una venta a corto plazo de un inmueble de ubicación regular; Tinsa para la CFN, galpones industriales en Guayaquil (2018): $1.062.934 sobre $1.250.510 (15 %).' },
] as const

export const CONFIG_POR_DEFECTO = {
  // Valor central = promedio aritmético: es lo que usan los tres avalúos revisados (Tinsa para la CFN 2018, Avaluac para CONAFIPS 2022 y el perito de Quito 2019).
  comparativo: { peso: 55, alpha_area: 0.1, factor_negociacion: 0.95, usar_mediana: false, tope_factor: 0.25 } as ConfigComparativo,
  costo: { peso: 30, metodo_depreciacion: 'ross_heidecke', vida_util: 60, valor_residual_pct: 20 } as ConfigCosto,
  renta: { peso: 15, vacancia_pct: 8, gastos_pct: 12 } as ConfigRenta,
  residual: { peso: 0, utilidad_promotor_pct: 18, gastos_indirectos_pct: 12 } as ConfigResidual,
  // Castigo del valor de realización (venta rápida). Siempre con su fuente: un porcentaje sin fuente no se acepta. 0 % = no se calcula.
  realizacion: { castigo_pct: 5, fuente: FUENTE_CASTIGO_INICIAL },
}

/** Error de datos del avalúo: la ruta lo devuelve como 400 con el mensaje, para que el usuario corrija. Nunca se rellena un dato. */
export class ErrorAvaluo extends Error {}
/** Tasa de capitalización admitida, en % (se escribe 7, no 0,07). */
export const TASA_MIN = 1, TASA_MAX = 30
/** Estados de conservación admitidos: los 9 de la tabla de Heidecke. */
export const ESTADOS_VALIDOS: number[] = [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5]

/** Redondea a 2 decimales. Un valor que no es número es un error: antes se convertía en 0 y escondía datos faltantes. */
const r2 = (n: number) => {
  const x = Number(n)
  if (!Number.isFinite(x)) throw new ErrorAvaluo('El cálculo recibió un valor que no es un número: revisa los datos del avalúo.')
  return Number(x.toFixed(2))
}
const r4 = (n: number) => { const x = Number(n); if (!Number.isFinite(x)) throw new ErrorAvaluo('El cálculo recibió un valor que no es un número: revisa los datos del avalúo.'); return Number(x.toFixed(4)) }
const exigirNumero = (v: unknown, nombre: string): number => {
  if (typeof v !== 'number' || !Number.isFinite(v)) throw new ErrorAvaluo(`${nombre} debe ser un número.`)
  return v
}
const acotar = (f: number, tope: number) => {
  const t = exigirNumero(tope, 'El tope de factor')
  return Math.min(1 + t, Math.max(1 - t, f))
}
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
  // Un estado que no está en la tabla es un dato mal escrito: antes se tomaba como «sin castigo» en silencio.
  if (!HEIDECKE[estado]) throw new ErrorAvaluo(`El estado de conservación ${estado} no está en la tabla de Heidecke (1 a 5, de medio en medio punto).`)
  const k = HEIDECKE[estado].coef
  const d = cfg.metodo_depreciacion === 'ross_heidecke' ? base + k * (1 - base) : base
  const tope = 1 - Math.max(0, cfg.valor_residual_pct) / 100
  return Math.min(tope, Math.max(0, d))
}

export type Comparable = {
  id?: string; fuente?: string; url?: string; ubicacion?: string; descripcion?: string
  /** Día (YYYY-MM-DD) en que se observó el aviso: obligatoria, un precio sin fecha no se puede comprobar. */
  fecha_observacion?: string
  metros: number; precio: number; edad?: number; estado?: Conservacion
  es_oferta?: boolean            // true = precio de lista; se aplica el factor de negociación
  // UNA convención para los dos factores: cuánto MEJOR es el comparable que el inmueble que se valora.
  // 1 = igual · 1,10 = el comparable es 10 % mejor (su precio se ajusta hacia abajo, ÷ 1,10) · 0,90 = es peor (su precio sube).
  factor_ubicacion?: number
  factor_otros?: number          // frente, vista, piso, esquina…
  /** Factor de negociación propio de este aviso (los tasadores usan 0,90 y 0,85 según el aviso). Si falta, se usa el de la configuración. */
  factor_negociacion?: number
  /** Qué mide el aviso: m² de construcción o de lote. El $/m² de una casa y el de un terreno no son comparables. */
  superficie_tipo?: 'construccion' | 'terreno'
}

export type Sujeto = {
  metros_construccion: number; metros_terreno: number
  edad: number; estado: Conservacion
  tipologia?: string; sector?: string; direccion?: string
}

/** Homologación de un comparable al sujeto. Cada factor queda registrado para la memoria. */
export function homologar(c: Comparable, s: Sujeto, cfg: ConfigComparativo, dep?: Pick<ConfigCosto, 'vida_util' | 'valor_residual_pct'>) {
  exigirNumero(cfg.tope_factor, 'El tope de factor'); exigirNumero(cfg.alpha_area, 'La elasticidad por área'); exigirNumero(cfg.factor_negociacion, 'El factor de negociación')
  const metrosSujeto = s.metros_construccion > 0 ? s.metros_construccion : s.metros_terreno
  const precio_m2 = c.precio / Math.max(1, c.metros)
  const fn = c.factor_negociacion ?? cfg.factor_negociacion
  if (!(typeof fn === 'number' && Number.isFinite(fn) && fn >= 0.5 && fn <= 1)) throw new ErrorAvaluo('El factor de negociación de un comparable debe estar entre 0,5 y 1 (p. ej. 0,90).')
  const f_negociacion = c.es_oferta === false ? 1 : fn
  const f_area = acotar(Math.pow(Math.max(1, c.metros) / Math.max(1, metrosSujeto), cfg.alpha_area), cfg.tope_factor)
  // Edad y estado: se comparan las depreciaciones de ambos (misma escala Ross-Heidecke).
  // Con la vida útil y el residual que el usuario configuró para el costo (antes se ignoraban y se usaban los de fábrica).
  const cfgDep: ConfigCosto = { ...CONFIG_POR_DEFECTO.costo, ...(dep || {}), metodo_depreciacion: 'ross_heidecke' }
  // Un dato que el aviso no trae NO es 0: el comparable se toma igual al sujeto en ese punto (factor neutro) y queda marcado «sin dato».
  const sin_dato: string[] = []
  const edadComp = typeof c.edad === 'number' && Number.isFinite(c.edad) ? c.edad : null
  const estadoComp = typeof c.estado === 'number' && Number.isFinite(c.estado) ? c.estado : null
  if (edadComp === null) sin_dato.push('edad')
  if (estadoComp === null) sin_dato.push('estado')
  const dSujeto = depreciacion(s.edad, cfgDep, s.estado)
  const dComp = depreciacion(edadComp ?? s.edad, cfgDep, (estadoComp ?? s.estado) as Conservacion)
  const f_edad_estado = acotar((1 - dSujeto) / Math.max(0.05, 1 - dComp), cfg.tope_factor)
  // El factor describe al COMPARABLE frente al inmueble; el ajuste es su inverso (un comparable mejor se rebaja).
  const inverso = (f: number | undefined, nombre: string) => {
    const x = f ?? 1
    if (!(typeof x === 'number' && x > 0 && Number.isFinite(x))) throw new ErrorAvaluo(`${nombre} debe ser un número mayor a 0.`)
    return 1 / x
  }
  const f_ubicacion = acotar(inverso(c.factor_ubicacion, 'El factor de ubicación'), cfg.tope_factor)
  const f_otros = acotar(inverso(c.factor_otros, 'El factor de otros'), cfg.tope_factor)
  const factor_total = f_negociacion * f_area * f_edad_estado * f_ubicacion * f_otros
  return {
    ...c, precio_m2: r2(precio_m2), sin_dato,
    // Con 4 decimales el producto de los factores impresos reproduce el $/m² homologado (con 2 no coincidía).
    factores: { negociacion: r4(f_negociacion), area: r4(f_area), edad_estado: r4(f_edad_estado), ubicacion: r4(f_ubicacion), otros: r4(f_otros), total: r4(factor_total) },
    precio_m2_homologado: r2(precio_m2 * factor_total),
  }
}

export function metodoComparativo(s: Sujeto, comparables: Comparable[], cfg: ConfigComparativo, dep?: Pick<ConfigCosto, 'vida_util' | 'valor_residual_pct'>) {
  const validos = comparables.filter((c) => Number(c.metros) > 0 && Number(c.precio) > 0)
  if (validos.length < 3) return { aplicable: false, motivo: `Se necesitan al menos 3 comparables válidos (hay ${validos.length}).` }
  const homologados = validos.map((c) => homologar(c, s, cfg, dep))
  const valores = homologados.map((h) => h.precio_m2_homologado)
  const media = valores.reduce((a, b) => a + b, 0) / valores.length
  const central = cfg.usar_mediana ? mediana(valores) : media
  // Desviación MUESTRAL (n − 1): con 3 a 5 comparables la poblacional subestima la dispersión. CV = s / media.
  const desv = Math.sqrt(valores.reduce((t, v) => t + (v - media) ** 2, 0) / (valores.length - 1))
  const cv = media ? desv / media : 0
  const metros = s.metros_construccion > 0 ? s.metros_construccion : s.metros_terreno
  return {
    aplicable: true, precio_m2: r2(central), desviacion: r2(desv), coef_variacion: r2(cv * 100),
    sin_edad: homologados.filter((h) => h.sin_dato.includes('edad')).length,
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
  // Formato del avalúo particular: la reposición se declara con dos porcentajes explícitos.
  avance_obra_pct?: number       // 100 = terminada; menos = construcción en proceso
  mantenimiento_pct?: number     // 100 = impecable; 60 = descuidado
  // Propiedad horizontal: qué parte del terreno y de las áreas comunales le toca a la unidad.
  alicuota_pct?: number
  areas_comunales_valor?: number
}

/**
 * Factor de vida de la construcción con el formato "% de avance · % de edad-mantenimiento".
 * Es como lo presenta el avalúo particular ecuatoriano: el lector ve los dos porcentajes por separado
 * en vez de una curva de depreciación. Si no se declara mantenimiento, se deduce del estado.
 */
export function factorEdadMantenimiento(edad: number, cfg: ConfigCosto, estado: Conservacion, mantenimiento_pct?: number) {
  const vida = Math.max(1, cfg.vida_util)
  const residual = Math.max(0, cfg.valor_residual_pct) / 100
  const f_edad = Math.max(residual, 1 - Math.min(1, Math.max(0, edad / vida)))
  // Si el técnico no declaró el mantenimiento se deduce de la tabla de Heidecke (1 − c), no de números sueltos sin fuente.
  if (!HEIDECKE[estado]) throw new ErrorAvaluo(`El estado de conservación ${estado} no está en la tabla de Heidecke.`)
  const porEstado = (1 - HEIDECKE[estado].coef) * 100
  const f_mant = Math.min(1, Math.max(0, (mantenimiento_pct ?? porEstado) / 100))
  // El valor residual es un piso del conjunto: el mantenimiento no puede llevar la construcción por debajo de él.
  return { f_edad: r2(f_edad), f_mantenimiento: r2(f_mant), factor: r2(Math.max(residual, f_edad * f_mant)) }
}

export function metodoCosto(s: Sujeto, e: EntradaCosto, cfg: ConfigCosto) {
  if (!(s.metros_construccion > 0) && !(s.metros_terreno > 0)) return { aplicable: false, motivo: 'Falta la superficie de construcción o de terreno.' }
  // Cada dato se exige si su superficie existe: antes bastaba con uno de los dos y el otro se contaba como 0 (una casa valía solo su terreno).
  if (s.metros_construccion > 0 && !(e.vrn_m2 > 0)) return { aplicable: false, motivo: 'Falta el valor de reposición por m²: sin él la construcción no se puede valorar por costo.' }
  if (s.metros_terreno > 0 && !(e.precio_m2_terreno > 0)) return { aplicable: false, motivo: 'Falta el precio del terreno por m²: sin él el terreno no se puede valorar por costo.' }
  const advertencias: string[] = []
  if (!(s.metros_terreno > 0)) advertencias.push('No se declaró superficie de terreno: el valor por costo incluye solo la construcción (en propiedad horizontal falta además el terreno que le corresponde por alícuota).')

  const avance = Math.min(100, Math.max(0, e.avance_obra_pct ?? 100)) / 100
  const vrn = r2(s.metros_construccion * (e.vrn_m2 || 0))
  const vrn_ejecutado = r2(vrn * avance)

  // Dos caminos para llegar al valor de la construcción, según el método elegido.
  let construccion: number, dep: number, edad_mant: ReturnType<typeof factorEdadMantenimiento> | null = null
  if (cfg.metodo_depreciacion === 'edad_mantenimiento') {
    edad_mant = factorEdadMantenimiento(s.edad || 0, cfg, s.estado || 3, e.mantenimiento_pct)
    construccion = r2(vrn_ejecutado * edad_mant.factor)
    dep = 1 - edad_mant.factor
  } else {
    dep = depreciacion(s.edad || 0, cfg, s.estado || 3)
    construccion = r2(vrn_ejecutado * (1 - dep))
  }

  const fTerreno = Object.values(e.factores_terreno || {}).reduce((t, f) => t * (Number(f) || 1), 1)
  // En propiedad horizontal la unidad solo es dueña de su alícuota del terreno.
  const alicuota = e.alicuota_pct && e.alicuota_pct > 0 ? Math.min(100, e.alicuota_pct) / 100 : 1
  const terreno_total = r2(s.metros_terreno * (e.precio_m2_terreno || 0) * fTerreno)
  const terreno = r2(terreno_total * alicuota)
  const comunales = r2(Number(e.areas_comunales_valor || 0) * alicuota)
  const extras = [...(e.obras_exteriores || []), ...(e.instalaciones_especiales || [])].reduce((t, x) => t + Number(x.valor || 0), 0)

  if (s.edad > 0 && extras > 0) advertencias.push(`Las obras exteriores e instalaciones especiales (${Math.round(extras).toLocaleString('es-EC')} USD) entran al valor sin depreciar: si tienen años de uso, rebaja su valor antes de ingresarlas.`)
  return {
    aplicable: true, advertencias, depreciacion_pct: r2(dep * 100), metodo_depreciacion: cfg.metodo_depreciacion,
    avance_obra_pct: r2(avance * 100), edad_mantenimiento: edad_mant,
    vrn, vrn_ejecutado, valor_construccion: construccion,
    factor_terreno: r2(fTerreno), valor_terreno_total: terreno_total,
    alicuota_pct: alicuota < 1 ? r2(alicuota * 100) : null, valor_terreno: terreno, valor_areas_comunales: comunales,
    valor_extras: r2(extras), valor: r2(construccion + terreno + comunales + extras), amplitud: 0.08,
  }
}

export function metodoRenta(e: { renta_mensual: number; tasa_capitalizacion_pct: number; gastos_mensuales?: number }, cfg: ConfigRenta) {
  // Gastos declarados (aunque sean 0) mandan; solo si no se declararon se usa el porcentaje configurado.
  if (!(e.renta_mensual > 0 && e.tasa_capitalizacion_pct > 0)) return { aplicable: false, motivo: 'Falta la renta mensual o la tasa de capitalización.' }
  if (!(e.tasa_capitalizacion_pct >= TASA_MIN && e.tasa_capitalizacion_pct <= TASA_MAX)) return { aplicable: false, motivo: `La tasa de capitalización debe estar entre ${TASA_MIN} % y ${TASA_MAX} % y escribirse en porcentaje (7, no 0,07).` }
  const bruto = e.renta_mensual * 12
  const efectivo = bruto * (1 - cfg.vacancia_pct / 100)
  const gastos = typeof e.gastos_mensuales === 'number' ? e.gastos_mensuales * 12 : efectivo * (cfg.gastos_pct / 100)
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

/**
 * Pesos que realmente se usan. El residual valora SOLO EL SUELO (lo que se podría construir y vender); promediarlo con métodos que valoran el
 * inmueble completo da un número sin sentido, así que solo pesa cuando el inmueble es un lote sin construcción.
 */
export function pesosEfectivos(resultados: Record<string, any>, s: Sujeto, pesos: Record<string, number>) {
  const avisos: string[] = []
  const ef = { ...pesos }
  if (resultados.residual?.aplicable && ef.residual > 0 && s.metros_construccion > 0) {
    ef.residual = 0
    avisos.push(`El residual valora solo el suelo (${Math.round(resultados.residual.valor).toLocaleString('es-EC')} USD): no se pondera con métodos que valoran el inmueble completo. Queda como referencia del suelo.`)
  }
  return { pesos: ef, avisos }
}

// ───────── Supuestos de la herramienta (C3): cada valor que cambia el resultado dice de dónde sale

type Cfg = typeof CONFIG_POR_DEFECTO
export type FilaSupuesto = { parametro: string; valor: string; origen: 'Con fuente' | 'Supuesto de la herramienta' | 'Fijado por quien emite'; fuente: string | null }
const SUPUESTOS: { metodo: string; clave: string; etiqueta: string; leer: (c: Cfg) => unknown; mostrar: (v: unknown) => string; fuente: string | null }[] = [
  { metodo: 'comparativo', clave: 'usar_mediana', etiqueta: 'Valor central de los comparables', leer: (c) => c.comparativo.usar_mediana, mostrar: (v) => (v ? 'mediana' : 'promedio aritmético'), fuente: 'Promedio aritmético: lo usan los avalúos públicos y periciales revisados (Tinsa para la CFN, 2018; Avaluac para CONAFIPS, 2022; perito de Quito, 2019).' },
  { metodo: 'comparativo', clave: 'alpha_area', etiqueta: 'Elasticidad del precio por superficie', leer: (c) => c.comparativo.alpha_area, mostrar: (v) => String(v).replace('.', ','), fuente: null },
  { metodo: 'comparativo', clave: 'factor_negociacion', etiqueta: 'Factor de negociación (oferta → cierre)', leer: (c) => c.comparativo.factor_negociacion, mostrar: (v) => String(v).replace('.', ','), fuente: null },
  { metodo: 'comparativo', clave: 'tope_factor', etiqueta: 'Tope de ajuste por factor', leer: (c) => c.comparativo.tope_factor, mostrar: (v) => `±${Number(v) * 100} %`, fuente: null },
  { metodo: 'costo', clave: 'metodo_depreciacion', etiqueta: 'Tabla de depreciación', leer: (c) => c.costo.metodo_depreciacion, mostrar: (v) => (v === 'ross_heidecke' ? 'Ross-Heidecke, 9 estados' : String(v)), fuente: FUENTE_HEIDECKE },
  { metodo: 'costo', clave: 'vida_util', etiqueta: 'Vida útil de la construcción', leer: (c) => c.costo.vida_util, mostrar: (v) => `${v} años`, fuente: FUENTE_VIDA_UTIL },
  { metodo: 'costo', clave: 'valor_residual_pct', etiqueta: 'Valor residual de la construcción', leer: (c) => c.costo.valor_residual_pct, mostrar: (v) => `${v} %`, fuente: null },
  { metodo: 'renta', clave: 'vacancia_pct', etiqueta: 'Vacancia', leer: (c) => c.renta.vacancia_pct, mostrar: (v) => `${v} %`, fuente: null },
  { metodo: 'renta', clave: 'gastos_pct', etiqueta: 'Gastos de operación', leer: (c) => c.renta.gastos_pct, mostrar: (v) => `${v} %`, fuente: null },
  { metodo: 'residual', clave: 'utilidad_promotor_pct', etiqueta: 'Utilidad del promotor', leer: (c) => c.residual.utilidad_promotor_pct, mostrar: (v) => `${v} %`, fuente: null },
  { metodo: 'residual', clave: 'gastos_indirectos_pct', etiqueta: 'Gastos indirectos', leer: (c) => c.residual.gastos_indirectos_pct, mostrar: (v) => `${v} %`, fuente: null },
]
const POR_DEFECTO_DE: Record<string, (c: Cfg) => unknown> = Object.fromEntries(SUPUESTOS.map((s) => [`${s.metodo}.${s.clave}`, s.leer]))

/** Los valores que se usaron en este informe y su origen: con fuente, supuesto de la herramienta, o fijado por quien emite (sin fuente registrada). */
export function supuestosUsados(cfg: Cfg, metodos: string[]): FilaSupuesto[] {
  const filas: FilaSupuesto[] = SUPUESTOS.filter((s) => metodos.includes(s.metodo)).map((s) => {
    const valor = s.leer(cfg)
    const igual = String(valor) === String(POR_DEFECTO_DE[`${s.metodo}.${s.clave}`](CONFIG_POR_DEFECTO))
    return { parametro: s.etiqueta, valor: s.mostrar(valor), origen: !igual ? 'Fijado por quien emite' : s.fuente ? 'Con fuente' : 'Supuesto de la herramienta', fuente: igual ? s.fuente : null }
  })
  filas.push(
    { parametro: 'Rango de cada método (±4 a 20 % según la dispersión de los comparables; ±8 % costo; ±10 % renta; ±15 % residual)', valor: 'criterio', origen: 'Supuesto de la herramienta', fuente: null },
    { parametro: 'Índice de confianza (0 a 100)', valor: 'índice', origen: 'Supuesto de la herramienta', fuente: null },
  )
  return filas
}

/** Conciliación: pondera con los pesos configurados (solo los métodos aplicables) y arma el rango. */
export function conciliar(resultados: Record<string, any>, pesos: Record<string, number>) {
  // Un peso en texto («40») hacía que reduce concatenara en vez de sumar y el valor final saliera en $25: ahora es un error.
  for (const [k, p] of Object.entries(pesos)) if (p !== undefined && (typeof p !== 'number' || !Number.isFinite(p) || p < 0)) throw new ErrorAvaluo(`El peso del método ${k} debe ser un número mayor o igual a 0.`)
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

/**
 * Castigo (en %) del valor de realización calculado, no supuesto:
 *   castigo = 1 − (1 − costos de venta) / (1 + i)^(meses / 12)
 * · meses = cuánto se acorta la venta (plazo normal de exposición menos el de venta rápida);
 * · i = costo anual del dinero (tasa de vivienda del BCE);
 * · costos de venta = comisión, gastos legales e impuestos de la venta, como % del precio.
 * Cada insumo debe traer su fuente (ver `validarEntrada`). Es el método de descontar el costo del tiempo y de la transacción; las IVS no fijan un porcentaje.
 */
export function calcularCastigo(e: { meses_acortados: number; tasa_anual_pct: number; costos_venta_pct: number }) {
  const { meses_acortados: m, tasa_anual_pct: i, costos_venta_pct: c } = e
  if (![m, i, c].every((x) => typeof x === 'number' && Number.isFinite(x))) throw new ErrorAvaluo('Los datos del castigo deben ser números.')
  if (m < 0 || m > 24) throw new ErrorAvaluo('Los meses que se acorta la venta deben estar entre 0 y 24.')
  if (i < 0 || i > 40) throw new ErrorAvaluo('La tasa anual debe estar entre 0 y 40 %.')
  if (c < 0 || c > 20) throw new ErrorAvaluo('Los costos de venta deben estar entre 0 y 20 %.')
  return r2((1 - (1 - c / 100) / Math.pow(1 + i / 100, m / 12)) * 100)
}

/**
 * Valor de realización: lo que se obtendría en una venta rápida, con un plazo de exposición más corto que el normal.
 * Se presenta siempre junto al valor comercial y SIEMPRE con la fuente de su porcentaje (nada de números sin respaldo).
 */
export function valorRealizacion(valor_comercial: number, castigo_pct: number, fuente?: string) {
  const castigo = Math.min(60, Math.max(0, Number(castigo_pct) || 0))
  if (!castigo) return null
  if (!String(fuente || '').trim()) throw new ErrorAvaluo('El castigo del valor de realización necesita su fuente: escribe de dónde sale el porcentaje.')
  if (!(valor_comercial > 0)) return null
  return { castigo_pct: castigo, valor: r2(valor_comercial * (1 - castigo / 100)), fuente: String(fuente).trim() }
}

/** Verificación automática: coherencia entre métodos, dispersión y datos faltantes. */
export function verificar(resultados: Record<string, any>, total: any, s: Sujeto, normativa?: any) {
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
  if (comp?.aplicable && comp.sin_edad > 0) avisos.push(`${comp.sin_edad} de ${comp.comparables.length} comparables vienen sin edad: no se ajustaron por edad (se tomaron iguales al inmueble). Pide ese dato o descártalos.`)
  for (const a of costo?.advertencias || []) avisos.push(a)
  if (comp?.aplicable && comp.comparables.length < 4) avisos.push('Con 3 comparables el resultado es aceptable pero frágil: suma uno o dos más.')
  // Menos de 3 comparables: el marco legal (docs/09 §6.4 punto 8) manda derivar a un perito calificado; el valor sale solo con los otros métodos.
  const sinComparables = !!comp && comp.aplicable === false
  if (sinComparables) avisos.push('Hay menos de 3 comparables válidos: el valor se apoya solo en los demás métodos. Con tan pocos comparables se requiere un perito calificado (marco legal, docs/09 §6.4).')
  // Unidad de superficie: el $/m² de construcción y el de lote no se mezclan.
  if (comp?.aplicable) {
    const usaConstruccion = s.metros_construccion > 0
    const propio = usaConstruccion ? 'construccion' : 'terreno'
    const otro = comp.comparables.filter((c: any) => c.superficie_tipo && c.superficie_tipo !== propio).length
    if (otro) avisos.push(`${otro === 1 ? '1 comparable mide' : `${otro} comparables miden`} ${usaConstruccion ? 'terreno' : 'construcción'} y el inmueble se valora por ${usaConstruccion ? 'construcción' : 'terreno'}: su $/m² no es comparable.`)
    if (s.metros_construccion > 0 && s.metros_terreno > 0 && comp.comparables.some((c: any) => !c.superficie_tipo)) avisos.push('No se indicó si los m² de los comparables son de construcción o de terreno y el inmueble tiene ambos: indícalo, porque el $/m² de una casa y el de un lote no son comparables.')
  }
  if (resultados.residual?.aplicable && !(resultados.residual.valor > 0)) avisos.push('El método residual dio cero o negativo: con esos supuestos el proyecto no deja valor al suelo. No se usó en la conciliación.')

  // Contraste con los datos del Municipio: no fijan el valor, pero sí delatan errores gruesos.
  // Ojo con la propiedad horizontal: el catastro describe el EDIFICIO y el avalúo es de UNA unidad.
  // Comparar la unidad contra el edificio entero da falsas alarmas, así que se compara contra su alícuota.
  const contrastes: string[] = []
  const alicuota = costo?.alicuota_pct ? costo.alicuota_pct / 100 : null
  const enPH = !!alicuota || normativa?.catastro?.regimen_propiedad_horizontal
  const catastralPredio = normativa?.catastro?.avaluo_municipal?.total
  const catastral = catastralPredio > 0 && alicuota ? catastralPredio * alicuota : catastralPredio
  if (enPH && !alicuota) avisos.push('El catastro lo registra en propiedad horizontal pero no se declaró la alícuota: no se puede contrastar la unidad con el avalúo municipal (que es del edificio entero). Anota la alícuota de la escritura.')
  if (catastral > 0 && total?.valor_sugerido > 0 && !(enPH && !alicuota)) {
    const razon = total.valor_sugerido / catastral
    contrastes.push(alicuota
      ? `El avalúo municipal del edificio es ${Math.round(catastralPredio).toLocaleString('es-EC')} USD; por la alícuota del ${r2(alicuota * 100)} % a la unidad le corresponden ${Math.round(catastral).toLocaleString('es-EC')} USD, y el valor comercial calculado es ${r2(razon)} veces ese monto (dato informativo, norma SB Anexo 1 num. 2.2).`
      : `El avalúo municipal del predio es ${Math.round(catastral).toLocaleString('es-EC')} USD; el valor comercial calculado es ${r2(razon)} veces ese monto (dato informativo, norma SB Anexo 1 num. 2.2).`)
    if (razon < 0.8) avisos.push(`El valor calculado queda POR DEBAJO del avalúo municipal (${r2(razon)}×). Revisa comparables y superficies: el catastral suele ser conservador.`)
    if (razon > 6) avisos.push(`El valor calculado es ${r2(razon)} veces el avalúo municipal. Verifica que las superficies y los comparables correspondan al mismo inmueble.`)
  }
  const aivaM2 = normativa?.valoracion_municipal?.valor_m2_suelo
  const terrenoM2 = costo?.aplicable && s.metros_terreno > 0 ? costo.valor_terreno_total / s.metros_terreno : 0
  if (aivaM2 > 0 && terrenoM2 > 0) {
    const razon = terrenoM2 / aivaM2
    contrastes.push(`Suelo: se usó ${Math.round(terrenoM2).toLocaleString('es-EC')} USD/m² frente a ${Math.round(aivaM2).toLocaleString('es-EC')} USD/m² del AIVA municipal (${r2(razon)}×).`)
    if (razon < 0.7 || razon > 3) avisos.push(`El precio del terreno usado está a ${r2(razon)}× del valor municipal del sector (AIVA ${Math.round(aivaM2)} USD/m²). Justifícalo en la memoria o corrígelo.`)
  }
  // Superficie declarada contra la catastral: la causa más común de un avalúo equivocado.
  // En propiedad horizontal el catastro da el total del edificio, así que solo se informa.
  const areaCat = normativa?.catastro?.area_terreno_escritura_m2
  if (areaCat > 0 && s.metros_terreno > 0 && Math.abs(areaCat - s.metros_terreno) / areaCat > 0.1) {
    avisos.push(`El terreno declarado (${s.metros_terreno} m²) difiere del catastral (${areaCat} m²) en más del 10 %. Verifica con la escritura.`)
  }
  const areaConsCat = normativa?.catastro?.area_construccion_m2
  if (areaConsCat > 0 && s.metros_construccion > 0) {
    const dif = Math.abs(areaConsCat - s.metros_construccion) / areaConsCat
    if (enPH) contrastes.push(`El catastro registra ${areaConsCat} m² de construcción para todo el edificio; la unidad valorada declara ${s.metros_construccion} m².`)
    else if (dif > 0.15) avisos.push(`La construcción declarada (${s.metros_construccion} m²) difiere de la catastral (${areaConsCat} m²) en más del 15 %. Puede haber ampliación no regularizada: dilo en el informe.`)
  }
  if (normativa?.catastro?.derechos_y_acciones) avisos.push('El predio consta en DERECHOS Y ACCIONES: no hay división material. El valor corresponde a una cuota, no a un lote individualizado.')
  // Solo alarma si el grado publicado por el Municipio no es bajo; los niveles bajos van al informe sin castigar.
  const riesgosAltos = (normativa?.riesgos || []).filter((r: string) => !/nivel (bajo|baja|nulo|ninguno)/i.test(r))
  if (riesgosAltos.length) avisos.push(`El predio está en zona con amenaza registrada por el Municipio: ${riesgosAltos.join(' · ')}. Debe constar en el informe y justificarse si afecta el valor.`)
  else if ((normativa?.riesgos || []).length) contrastes.push(`Amenazas municipales registradas en grado bajo: ${normativa.riesgos.join(' · ')}.`)

  // La normativa municipal del predio sube la confianza: deja de haber supuestos sobre el suelo.
  const bonoNormativa = normativa?.cobertura?.zonificacion ? 6 : 0
  const bonoCatastro = normativa?.cobertura?.catastro ? 6 : 0
  const bonoValoracion = normativa?.cobertura?.valoracion ? 4 : 0
  const confianza = Math.max(10, Math.min(sinComparables ? 40 : 98, 60
    + (comp?.aplicable ? Math.min(20, comp.comparables.length * 3) - Math.min(20, Math.max(0, comp.coef_variacion - 8)) : -10)
    + (costo?.aplicable ? 10 : 0) + (resultados.renta?.aplicable ? 6 : 0)
    + bonoNormativa + bonoCatastro + bonoValoracion - avisos.length * 4))
  return { avisos, contrastes, confianza: Math.round(confianza), metodos: total?.ponderacion?.map((p: any) => p.metodo) || [] }
}
