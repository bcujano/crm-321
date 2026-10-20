// Factibilidad de un proyecto inmobiliario: ¿sale o no sale?  (motor v2, 2026-10-20)
//
// Reglas que no se negocian:
//  · **Todo número sale de una cuenta, no de un modelo de lenguaje.** Aquí no hay IA: son fórmulas.
//  · **Nada se inventa ni se rellena en silencio.** Un dato inválido o imposible DETIENE el cálculo con un mensaje claro.
//    Los pocos valores de partida que se usan (contingencia, forma de cobro…) se devuelven en `supuestos` para mostrarlos.
//  · **El motor se verifica a sí mismo** en cada cálculo (`verificacion`): la utilidad debe cuadrar con la suma del flujo de caja,
//    el VAN a tasa cero debe ser la utilidad, el margen debe cuadrar con ingresos y costos, y la TIR debe hacer cero el VAN.
//    Si algo no cuadra, el resultado se marca como NO CONFIABLE y la pantalla no lo presenta como bueno.
//  · Tres escenarios siempre, más equilibrio, terreno residual y sensibilidad: un solo número es una promesa, no un análisis.
//
// Métodos (estándar de evaluación de proyectos inmobiliarios):
//  · Flujo de caja mensual descontado: VAN a la tasa del promotor (tasa anual convertida a mensual equivalente) y TIR (bisección).
//  · Cobros por cohorte de venta: entrada al vender, cuotas durante la obra y saldo a la entrega; lo vendido con obra terminada se cobra al vender.
//  · Valor residual del terreno: lo máximo que se puede pagar por el lote para lograr el margen objetivo.
//  · Todo es ANTES de impuestos salvo que se indique un porcentaje de impuestos sobre la utilidad.

export type EntradaFactibilidad = {
  /** Superficie del lote, m². Del catastro o de la escritura. */
  area_terreno_m2: number
  /** Área máxima computable según la ordenanza (COS total × terreno). */
  area_computable_m2: number
  /** Lo no computable (circulación, bodegas, parqueaderos) agrega área bruta: bruta = computable × factor. */
  factor_area_bruta: number
  /** Qué parte del área bruta se vende de verdad. */
  eficiencia_vendible_pct: number
  /** Precio de venta por m² vendible. Del Index o puesto a mano. */
  precio_venta_m2: number
  /** Costo directo de construcción por m² bruto. De CAMICON o puesto a mano. */
  costo_construccion_m2: number
  /** Lo que cuesta el terreno (si ya es tuyo, su valor de mercado: es capital inmovilizado). */
  costo_terreno: number
  /** Indirectos (diseño, permisos, gerencia, financieros), % del costo directo. */
  indirectos_pct: number
  /** Comisión de ventas y marketing, % del ingreso. */
  comercializacion_pct: number
  /** Meses de obra (entero, 1 o más). */
  meses_obra: number
  /** Unidades vendidas por mes una vez arrancada la venta. */
  absorcion_unidades_mes: number
  /** Tamaño medio de la unidad, m² vendibles. */
  area_unidad_m2: number
  /** Cuántos meses antes de terminar la obra se empieza a vender. */
  meses_preventa: number
  /** Tasa de descuento anual para el VAN. */
  tasa_descuento_anual_pct: number
  // ── Opcionales (si faltan se usa el valor de partida y queda escrito en `supuestos`)
  /** Imprevistos de obra, % sobre el costo directo. */
  contingencia_pct?: number
  /** Gastos de compra del terreno (alcabala, notaría, registro, plusvalía), % del costo del terreno. */
  gastos_terreno_pct?: number
  /** Del precio de cada unidad: % que se cobra al vender (reserva y entrada). */
  cobro_entrada_pct?: number
  /** % que se cobra en cuotas repartidas hasta el fin de la obra. El resto (100 − entrada − cuotas) se cobra a la entrega. */
  cobro_cuotas_pct?: number
  /** Cuánto sube el costo directo en el escenario pesimista, %. */
  sobrecosto_pesimista_pct?: number
  /** Margen sobre ventas que se exige al proyecto (para el terreno residual y el precio objetivo). */
  margen_objetivo_pct?: number
  /** Impuestos sobre la utilidad, % (renta y participación). 0 = resultados antes de impuestos. */
  impuestos_utilidad_pct?: number
}

export type Escenario = {
  nombre: 'Pesimista' | 'Base' | 'Optimista'
  unidades: number
  ingreso_total: number
  costo_total: number
  /** Utilidad antes de impuestos. */
  utilidad: number
  /** Utilidad sobre ventas, %. */
  margen_pct: number
  /** Utilidad sobre el costo total, % (rentabilidad sobre costo). */
  rentabilidad_costo_pct: number
  utilidad_despues_impuestos: number
  meses_total: number
  van: number
  tir_anual_pct: number | null
  exposicion_maxima: number
  mes_equilibrio: number | null
  flujo: { mes: number; ingreso: number; egreso: number; neto: number; acumulado: number }[]
}

export type Verificacion = { ok: boolean; pruebas: { nombre: string; ok: boolean; detalle: string }[] }

const VALORES_PARTIDA = {
  contingencia_pct: 5, gastos_terreno_pct: 0, cobro_entrada_pct: 30, cobro_cuotas_pct: 0,
  sobrecosto_pesimista_pct: 10, margen_objetivo_pct: 20, impuestos_utilidad_pct: 0,
} as const
const ETIQUETA_PARTIDA: Record<keyof typeof VALORES_PARTIDA, string> = {
  contingencia_pct: 'Imprevistos de obra', gastos_terreno_pct: 'Gastos de compra del terreno', cobro_entrada_pct: 'Cobro al vender (entrada)', cobro_cuotas_pct: 'Cobro en cuotas durante la obra',
  sobrecosto_pesimista_pct: 'Sobrecosto del escenario pesimista', margen_objetivo_pct: 'Margen que exiges', impuestos_utilidad_pct: 'Impuestos sobre la utilidad',
}

const r2 = (n: number) => Number(Number(n || 0).toFixed(2))
const ok = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x)

/** Valor actual neto de un flujo mensual; tasa anual → mensual equivalente. */
export function van(flujo: number[], tasaAnualPct: number) {
  const i = Math.pow(1 + tasaAnualPct / 100, 1 / 12) - 1
  return flujo.reduce((t, f, m) => t + f / Math.pow(1 + i, m), 0)
}

/** TIR por bisección. Sin cambio de signo no hay TIR: se devuelve null (no se inventa). */
export function tir(flujo: number[]): number | null {
  if (!flujo.some((f) => f < 0) || !flujo.some((f) => f > 0)) return null
  const vanCon = (i: number) => flujo.reduce((t, f, m) => t + f / Math.pow(1 + i, m), 0)
  let bajo = -0.9, alto = 3
  if (vanCon(bajo) * vanCon(alto) > 0) return null
  for (let k = 0; k < 200; k++) { const medio = (bajo + alto) / 2; if (vanCon(bajo) * vanCon(medio) <= 0) alto = medio; else bajo = medio }
  const anual = r2((Math.pow(1 + (bajo + alto) / 2, 12) - 1) * 100)
  return anual < -50 ? null : anual   // una TIR de −90 % no informa nada: se dice «sin TIR» y el proyecto ya se ve como pérdida
}

/** Completa los opcionales con los valores de partida y dice cuáles se usaron. */
export function completar(e: EntradaFactibilidad) {
  const usados: { clave: string; etiqueta: string; valor: number }[] = []
  const out = { ...e } as Required<EntradaFactibilidad>
  for (const k of Object.keys(VALORES_PARTIDA) as (keyof typeof VALORES_PARTIDA)[]) {
    if (!ok(e[k])) { (out as Record<string, number>)[k] = VALORES_PARTIDA[k]; usados.push({ clave: k, etiqueta: ETIQUETA_PARTIDA[k], valor: VALORES_PARTIDA[k] }) }
  }
  return { e: out, usados }
}

/** Valida la entrada. Los errores detienen el cálculo; las advertencias se muestran junto al resultado. */
export function validar(e: Required<EntradaFactibilidad>) {
  const errores: string[] = [], adv: string[] = []
  const num = (k: keyof EntradaFactibilidad, nombre: string, min: number, max: number, unidad = '') => {
    const v = e[k] as unknown
    if (!ok(v)) { errores.push(`${nombre}: escribe un número.`); return }
    if (v < min || v > max) errores.push(`${nombre}: ${v}${unidad} está fuera de lo posible (de ${min} a ${max}${unidad}).`)
  }
  num('area_terreno_m2', 'Terreno', 0, 5_000_000, ' m²')
  num('area_computable_m2', 'Área computable', 1, 10_000_000, ' m²')
  num('factor_area_bruta', 'Factor de área bruta', 1, 2.5)
  num('eficiencia_vendible_pct', 'Eficiencia vendible', 30, 100, ' %')
  num('precio_venta_m2', 'Precio de venta', 1, 50_000, ' $/m²')
  num('costo_construccion_m2', 'Costo de construcción', 1, 20_000, ' $/m²')
  num('costo_terreno', 'Costo del terreno', 0, 1e10, ' $')
  num('indirectos_pct', 'Indirectos', 0, 80, ' %')
  num('comercializacion_pct', 'Comercialización', 0, 20, ' %')
  num('meses_obra', 'Meses de obra', 1, 120)
  num('absorcion_unidades_mes', 'Unidades por mes', 0.01, 500)
  num('area_unidad_m2', 'm² por unidad', 5, 100_000, ' m²')
  num('meses_preventa', 'Meses de preventa', 0, 120)
  num('tasa_descuento_anual_pct', 'Tasa de descuento', 0, 100, ' %')
  num('contingencia_pct', 'Imprevistos', 0, 50, ' %')
  num('gastos_terreno_pct', 'Gastos de compra del terreno', 0, 30, ' %')
  num('cobro_entrada_pct', 'Cobro al vender', 0, 100, ' %')
  num('cobro_cuotas_pct', 'Cobro en cuotas', 0, 100, ' %')
  num('sobrecosto_pesimista_pct', 'Sobrecosto pesimista', 0, 100, ' %')
  num('margen_objetivo_pct', 'Margen exigido', 0, 80, ' %')
  num('impuestos_utilidad_pct', 'Impuestos', 0, 60, ' %')
  if (errores.length) return { errores, advertencias: adv }
  if (!Number.isInteger(e.meses_obra)) errores.push('Meses de obra: debe ser un número entero.')
  if (e.cobro_entrada_pct + e.cobro_cuotas_pct > 100) errores.push('El cobro al vender más el cobro en cuotas no puede pasar de 100 %.')
  const bruta = e.area_computable_m2 * e.factor_area_bruta, vendible = bruta * (e.eficiencia_vendible_pct / 100)
  if (e.area_unidad_m2 > vendible) errores.push(`Ni una unidad de ${e.area_unidad_m2} m² cabe en ${Math.round(vendible)} m² vendibles. Revisa el área computable o el tamaño de la unidad.`)
  if (errores.length) return { errores, advertencias: adv }

  const unidades = Math.floor(vendible / e.area_unidad_m2)
  if (Math.ceil(unidades / (e.absorcion_unidades_mes * 0.6)) > 240) errores.push('Al ritmo de venta indicado (y más lento en el escenario pesimista) tardarías más de 20 años en vender todo. Revisa las unidades por mes o el tamaño del proyecto.')
  if (errores.length) return { errores, advertencias: adv }
  if (e.area_terreno_m2 > 0 && e.area_computable_m2 / e.area_terreno_m2 > 15) adv.push('El área computable es más de 15 veces el terreno: revisa el COS total y los pisos (puede estar mal copiado).')
  if (e.area_terreno_m2 > 0 && e.area_computable_m2 < e.area_terreno_m2 * 0.2) adv.push('El área computable es menos de la quinta parte del terreno: revisa el COS total.')
  const razon = e.precio_venta_m2 / (e.costo_construccion_m2 * e.factor_area_bruta / (e.eficiencia_vendible_pct / 100))
  if (razon < 1.1) adv.push('El precio de venta apenas cubre el costo de construir por m² vendible: el proyecto no deja espacio para terreno ni utilidad.')
  if (razon > 4) adv.push('El precio de venta es más de 4 veces el costo de construir: confirma que el precio y el costo estén en la misma unidad ($/m² vendible y $/m² bruto).')
  if (e.costo_terreno === 0) adv.push('El costo del terreno es cero. Si el lote ya es tuyo, pon su valor de mercado: es capital inmovilizado.')
  if (e.gastos_terreno_pct === 0 && e.costo_terreno > 0) adv.push('No incluiste gastos de compra del terreno (alcabala, notaría, registro, plusvalía): suelen sumar unos puntos del precio.')
  if (e.meses_preventa > e.meses_obra) adv.push('La preventa empieza antes del primer mes de obra: se asume que la venta arranca en el mes 0.')
  if (e.meses_obra < 6 && unidades > 10) adv.push('Menos de 6 meses de obra para más de 10 unidades es poco realista: revisa el plazo.')
  if (Math.ceil(unidades / e.absorcion_unidades_mes) > 72) adv.push('Al ritmo de venta indicado tardarías más de 6 años en vender todo: revisa la absorción.')
  if (unidades < 4) adv.push('Con menos de 4 unidades un solo comprador mueve el resultado: tómalo como indicio, no como estudio.')
  if (e.cobro_entrada_pct >= 100 && e.meses_preventa > 0) adv.push('Asumes cobrar el 100 % al vender aunque vendas en preventa: es optimista. Lo habitual es entrada, cuotas y saldo a la entrega.')
  return { errores, advertencias: adv }
}

type Cohorte = { mes: number; unidades: number }

function escenario(e: Required<EntradaFactibilidad>, nombre: Escenario['nombre'], factorPrecio: number, factorAbsorcion: number, factorCosto: number): Escenario {
  const areaBruta = e.area_computable_m2 * e.factor_area_bruta
  const areaVendible = areaBruta * (e.eficiencia_vendible_pct / 100)
  const unidades = Math.floor(areaVendible / e.area_unidad_m2)
  const precioUnidad = e.area_unidad_m2 * e.precio_venta_m2 * factorPrecio
  const ingresoTotal = unidades * precioUnidad

  const costoDirecto = areaBruta * e.costo_construccion_m2 * factorCosto * (1 + e.contingencia_pct / 100)
  const indirectos = areaBruta * e.costo_construccion_m2 * factorCosto * (e.indirectos_pct / 100)
  const comision = ingresoTotal * (e.comercializacion_pct / 100)
  const terreno = e.costo_terreno * (1 + e.gastos_terreno_pct / 100)
  const costoTotal = terreno + costoDirecto + indirectos + comision
  const utilidad = ingresoTotal - costoTotal

  // Ventas por mes: arrancan en la preventa y siguen al ritmo de absorción hasta vender todo.
  const absorcion = e.absorcion_unidades_mes * factorAbsorcion
  const inicioVenta = Math.max(0, e.meses_obra - e.meses_preventa)
  const entrega = e.meses_obra + 1   // se escritura y se cobra el saldo un mes después de terminar la obra
  const cohortes: Cohorte[] = []
  let restante = unidades
  for (let m = inicioVenta; restante > 1e-9 && m < inicioVenta + 2000; m++) { const n = Math.min(absorcion, restante); cohortes.push({ mes: m, unidades: n }); restante -= n }
  const ultimaVenta = cohortes.length ? cohortes[cohortes.length - 1].mes : 0
  const mesesTotal = Math.max(entrega, ultimaVenta)

  const ingresoMes = new Array(mesesTotal + 1).fill(0), egresoMes = new Array(mesesTotal + 1).fill(0)
  egresoMes[0] += terreno
  for (let m = 1; m <= e.meses_obra; m++) egresoMes[m] += (costoDirecto + indirectos) / e.meses_obra
  const entradaF = e.cobro_entrada_pct / 100, cuotasF = e.cobro_cuotas_pct / 100
  for (const c of cohortes) {
    const valor = c.unidades * precioUnidad
    egresoMes[c.mes] += valor * (e.comercializacion_pct / 100)
    if (c.mes >= entrega) { ingresoMes[c.mes] += valor; continue }            // obra terminada: se cobra todo al vender
    ingresoMes[c.mes] += valor * entradaF
    const mesesCuotas = e.meses_obra - c.mes                                   // meses entre la venta y el fin de obra
    if (cuotasF > 0 && mesesCuotas > 0) for (let k = 1; k <= mesesCuotas; k++) ingresoMes[c.mes + k] += (valor * cuotasF) / mesesCuotas
    else ingresoMes[entrega] += valor * cuotasF                                // sin meses para cuotas: se suman al saldo
    ingresoMes[entrega] += valor * (1 - entradaF - cuotasF)
  }

  const flujo: Escenario['flujo'] = []
  let acumulado = 0
  for (let m = 0; m <= mesesTotal; m++) {
    const neto = ingresoMes[m] - egresoMes[m]; acumulado += neto
    flujo.push({ mes: m, ingreso: r2(ingresoMes[m]), egreso: r2(egresoMes[m]), neto: r2(neto), acumulado: r2(acumulado) })
  }
  const serie = ingresoMes.map((x, m) => x - egresoMes[m])
  const exposicion = Math.abs(Math.min(0, ...flujo.map((f) => f.acumulado)))
  const equilibrio = flujo.find((f) => f.acumulado >= 0 && f.mes > 0)?.mes ?? null
  const imp = Math.max(0, utilidad) * (e.impuestos_utilidad_pct / 100)

  return {
    nombre, unidades, ingreso_total: r2(ingresoTotal), costo_total: r2(costoTotal), utilidad: r2(utilidad),
    margen_pct: ingresoTotal > 0 ? r2((utilidad / ingresoTotal) * 100) : 0,
    rentabilidad_costo_pct: costoTotal > 0 ? r2((utilidad / costoTotal) * 100) : 0,
    utilidad_despues_impuestos: r2(utilidad - imp), meses_total: mesesTotal,
    van: r2(van(serie, e.tasa_descuento_anual_pct)), tir_anual_pct: tir(serie),
    exposicion_maxima: r2(exposicion), mes_equilibrio: equilibrio, flujo,
  }
}

/** Pruebas internas: si alguna falla, el resultado no es confiable. */
function verificar(e: Required<EntradaFactibilidad>, esc: Escenario[]): Verificacion {
  const pruebas: Verificacion['pruebas'] = []
  const cerca = (a: number, b: number, tol: number) => Math.abs(a - b) <= tol
  for (const x of esc) {
    const sumaFlujo = x.flujo.reduce((t, f) => t + f.neto, 0)
    pruebas.push({ nombre: `${x.nombre}: la suma del flujo de caja es la utilidad`, ok: cerca(sumaFlujo, x.utilidad, 1 + x.flujo.length * 0.01), detalle: `flujo ${r2(sumaFlujo)} · utilidad ${x.utilidad}` })
    pruebas.push({ nombre: `${x.nombre}: el VAN a tasa 0 es la utilidad`, ok: cerca(van(x.flujo.map((f) => f.neto), 0), x.utilidad, 1 + x.flujo.length * 0.01), detalle: '' })
    pruebas.push({ nombre: `${x.nombre}: ingreso − costo = utilidad`, ok: cerca(x.ingreso_total - x.costo_total, x.utilidad, 0.05), detalle: '' })
    pruebas.push({ nombre: `${x.nombre}: el margen cuadra`, ok: x.ingreso_total === 0 || cerca((x.utilidad / x.ingreso_total) * 100, x.margen_pct, 0.02), detalle: '' })
    if (x.tir_anual_pct !== null) {
      // La TIR está redondeada a centésimas de punto: se comprueba que el VAN cambie de signo alrededor de ella (o sea casi cero).
      const vanA = (pct: number) => { const m = Math.pow(1 + pct / 100, 1 / 12) - 1; return x.flujo.reduce((t, f, k) => t + f.neto / Math.pow(1 + m, k), 0) }
      const lo = vanA(x.tir_anual_pct - 0.02), hi = vanA(x.tir_anual_pct + 0.02)
      pruebas.push({ nombre: `${x.nombre}: la TIR hace cero el VAN`, ok: lo * hi <= 0 || Math.abs(lo) <= Math.max(5, x.costo_total * 0.0005), detalle: `VAN alrededor de la TIR: ${r2(lo)} / ${r2(hi)}` })
    }
    pruebas.push({ nombre: `${x.nombre}: sin números inválidos`, ok: [x.ingreso_total, x.costo_total, x.utilidad, x.van].every(Number.isFinite), detalle: '' })
  }
  const [p, b, o] = esc
  pruebas.push({ nombre: 'Orden de escenarios: pesimista ≤ base ≤ optimista (utilidad)', ok: p.utilidad <= b.utilidad + 0.01 && b.utilidad <= o.utilidad + 0.01, detalle: '' })
  void e
  return { ok: pruebas.every((x) => x.ok), pruebas }
}

export function calcularFactibilidad(entrada: EntradaFactibilidad) {
  const { e, usados } = completar(entrada)
  const v = validar(e)
  if (v.errores.length) return { faltan: v.errores, errores: v.errores, advertencias: [] as string[], supuestos: usados, escenarios: [] as Escenario[], lecturas: [] as string[], extra: null, verificacion: null as Verificacion | null }

  const escenarios = [
    escenario(e, 'Pesimista', 0.9, 0.6, 1 + e.sobrecosto_pesimista_pct / 100),
    escenario(e, 'Base', 1, 1, 1),
    escenario(e, 'Optimista', 1.08, 1.4, 1),
  ]
  const [peor, base, mejor] = escenarios
  const verificacion = verificar(e, escenarios)

  // Equilibrio, terreno residual y sensibilidad (forma cerrada sobre el escenario base: mismos supuestos que `margen_pct`).
  const bruta = e.area_computable_m2 * e.factor_area_bruta
  const unidades = base.unidades, m2Vendibles = unidades * e.area_unidad_m2
  const c = e.comercializacion_pct / 100, g = e.gastos_terreno_pct / 100
  const directo = bruta * e.costo_construccion_m2 * (1 + e.contingencia_pct / 100), indir = bruta * e.costo_construccion_m2 * (e.indirectos_pct / 100)
  const terreno = e.costo_terreno * (1 + g)
  const precioParaMargen = (m: number) => (terreno + directo + indir) / (1 - c - m) / m2Vendibles
  const mObj = e.margen_objetivo_pct / 100
  const ingresoObj = m2Vendibles * e.precio_venta_m2
  const terrenoResidual = (ingresoObj * (1 - c - mObj) - directo - indir) / (1 + g)
  const margenCon = (fp: number, fc: number) => {
    const ing = ingresoObj * fp, d = bruta * e.costo_construccion_m2 * fc * (1 + e.contingencia_pct / 100), i = bruta * e.costo_construccion_m2 * fc * (e.indirectos_pct / 100)
    return ing > 0 ? r2(((ing * (1 - c) - terreno - d - i) / ing) * 100) : 0
  }
  const pasosPrecio = [-20, -10, 0, 10], pasosCosto = [-10, 0, 10, 20]
  const extra = {
    precio_equilibrio_m2: r2(precioParaMargen(0)), precio_objetivo_m2: mObj < 1 - c ? r2(precioParaMargen(mObj)) : null,
    margen_objetivo_pct: e.margen_objetivo_pct,
    terreno_residual: r2(terrenoResidual), terreno_residual_por_m2: e.area_terreno_m2 > 0 ? r2(terrenoResidual / e.area_terreno_m2) : null,
    sensibilidad: { precio_pct: pasosPrecio, costo_pct: pasosCosto, margen: pasosPrecio.map((p) => pasosCosto.map((k) => margenCon(1 + p / 100, 1 + k / 100))) },
    area_bruta_m2: r2(bruta), area_vendible_m2: r2(m2Vendibles),
  }

  const usd = (n: number) => '$' + Math.round(n).toLocaleString('es-EC')
  const lecturas: string[] = []
  lecturas.push(
    base.margen_pct >= e.margen_objetivo_pct
      ? `Con ${base.unidades} unidades el margen base es ${base.margen_pct} % sobre ventas (${base.rentabilidad_costo_pct} % sobre el costo), igual o por encima del ${e.margen_objetivo_pct} % que exiges. El proyecto se sostiene en el escenario base.`
      : base.margen_pct >= e.margen_objetivo_pct * 0.6
        ? `El margen base es ${base.margen_pct} %, por debajo del ${e.margen_objetivo_pct} % que exiges. Funciona solo si baja el costo del terreno o sube el precio: no hay colchón para imprevistos.`
        : `El margen base es ${base.margen_pct} %, muy por debajo del ${e.margen_objetivo_pct} % que exiges. A ese nivel el proyecto no compensa el riesgo.`,
  )
  lecturas.push(`Para llegar a tu margen del ${e.margen_objetivo_pct} % con este costo de terreno, el precio de venta tendría que ser de ${extra.precio_objetivo_m2 ? usd(extra.precio_objetivo_m2) : '—'}/m² (hoy ${usd(e.precio_venta_m2)}). Para no perder, ${usd(extra.precio_equilibrio_m2)}/m².`)
  lecturas.push(extra.terreno_residual > 0
    ? `Para lograr ese margen, lo máximo que puedes pagar por el terreno es ${usd(extra.terreno_residual)}${extra.terreno_residual_por_m2 ? ` (${usd(extra.terreno_residual_por_m2)}/m²)` : ''}. Hoy cuenta ${usd(e.costo_terreno)}${e.costo_terreno > extra.terreno_residual ? ': pagas de más para tu margen.' : ': estás por debajo de ese tope.'}`
    : 'Con estos precios y costos no hay valor posible para el terreno que deje el margen exigido: el proyecto no cierra ni con el lote gratis.')
  lecturas.push(`Tienes que poner ${usd(base.exposicion_maxima)} de tu bolsillo antes de que el proyecto empiece a pagarse solo` + (base.mes_equilibrio ? `, y recuperas lo invertido en el mes ${base.mes_equilibrio} de ${base.meses_total}.` : ', y en el plazo modelado no llega a recuperarse.') + ' Esa cifra, no la utilidad, decide si puedes tomar el proyecto.')
  lecturas.push(peor.margen_pct < 0
    ? `En el pesimista —vender 10 % más barato, 40 % más lento y ${e.sobrecosto_pesimista_pct} % de sobrecosto— el proyecto pierde ${usd(Math.abs(peor.utilidad))}. Ese es el riesgo real que tomas.`
    : `Aun en el pesimista (10 % más barato, 40 % más lento, ${e.sobrecosto_pesimista_pct} % de sobrecosto) deja ${usd(peor.utilidad)} (${peor.margen_pct} %). Eso lo vuelve financiable.`)
  if (base.tir_anual_pct !== null) lecturas.push(`La TIR base es ${base.tir_anual_pct} % anual y el VAN a tu tasa del ${e.tasa_descuento_anual_pct} % es ${usd(base.van)}. ${base.van >= 0 ? 'Rinde más que tu costo de oportunidad.' : 'Rinde menos que tu costo de oportunidad: sería mejor negocio otra alternativa.'}`)
  lecturas.push(`El ritmo de venta manda: del pesimista al optimista el proyecto pasa de ${peor.meses_total} a ${mejor.meses_total} meses.`)
  if (e.impuestos_utilidad_pct > 0) lecturas.push(`Con ${e.impuestos_utilidad_pct} % de impuestos sobre la utilidad, la utilidad base queda en ${usd(base.utilidad_despues_impuestos)}.`)
  else lecturas.push('Todos los resultados son ANTES de impuestos (renta, participación a trabajadores): indica el porcentaje si quieres verlos después.')

  return { faltan: [] as string[], errores: [] as string[], advertencias: v.advertencias, supuestos: usados, escenarios, lecturas, extra, verificacion }
}
