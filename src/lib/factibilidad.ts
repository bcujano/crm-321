// Factibilidad de un proyecto inmobiliario: ¿sale o no sale?
//
// Byron pidió el 2026-09-20 inclinar el sistema hacia el **desarrollo inmobiliario**, y el
// 2026-09-26 lo repitió. Este es el motor: toma un lote, lo que la ordenanza deja construir y los
// precios de la zona, y devuelve si el proyecto se sostiene y con cuánto margen.
//
// Reglas del proyecto que se respetan aquí:
//  · **Todo número sale de una cuenta, no de un modelo de lenguaje.** Este archivo no llama a
//    ninguna IA: son fórmulas. La IA, si acaso, redacta el informe después.
//  · Lo que no se sabe **no se inventa**: si falta un dato el resultado lo dice y no se calcula.
//  · Tres escenarios siempre. Un solo número en factibilidad es una promesa, no un análisis.

export type EntradaFactibilidad = {
  /** Superficie del lote, m². Del catastro o de la escritura. */
  area_terreno_m2: number
  /** Área máxima computable según la ordenanza (COS total × terreno). */
  area_computable_m2: number
  /** Lo no computable (circulación, bodegas, parqueaderos) suele sumar ~25 % de área bruta. */
  factor_area_bruta: number
  /** Qué parte del área bruta se puede vender de verdad. Lo demás es circulación y comunales. */
  eficiencia_vendible_pct: number
  /** Precio de venta por m² en la zona. Del Index o puesto a mano. */
  precio_venta_m2: number
  /** Costo directo de construcción por m² bruto. De la base CAMICON o puesto a mano. */
  costo_construccion_m2: number
  /** Lo que cuesta el terreno. Si ya es tuyo, su valor de mercado igual entra: es capital inmovilizado. */
  costo_terreno: number
  /** Indirectos: diseño, permisos, gerencia, financieros. Porcentaje del costo directo. */
  indirectos_pct: number
  /** Comisión de ventas y marketing, sobre el ingreso. */
  comercializacion_pct: number
  /** Meses de obra. */
  meses_obra: number
  /** Unidades vendidas por mes una vez arrancada la venta. Es LA variable que mata proyectos. */
  absorcion_unidades_mes: number
  /** Tamaño medio de la unidad, m² vendibles. */
  area_unidad_m2: number
  /** Cuántos meses antes de terminar la obra se empieza a vender (preventa). */
  meses_preventa: number
  /** Tasa de descuento anual para el VAN: el costo de oportunidad del promotor. */
  tasa_descuento_anual_pct: number
}

export type Escenario = {
  nombre: 'Pesimista' | 'Base' | 'Optimista'
  unidades: number
  ingreso_total: number
  costo_total: number
  utilidad: number
  margen_pct: number
  /** Meses desde el arranque hasta vender la última unidad. */
  meses_total: number
  van: number
  tir_anual_pct: number | null
  /** Lo máximo que hay que tener puesto de bolsillo antes de que el proyecto se pague solo. */
  exposicion_maxima: number
  /** En qué mes se recupera lo invertido. */
  mes_equilibrio: number | null
  flujo: { mes: number; ingreso: number; egreso: number; neto: number; acumulado: number }[]
}

const r2 = (n: number) => Number(Number(n || 0).toFixed(2))

/** Valor actual neto de un flujo mensual, con la tasa anual convertida a mensual. */
function van(flujo: number[], tasaAnualPct: number) {
  const i = Math.pow(1 + tasaAnualPct / 100, 1 / 12) - 1
  return flujo.reduce((t, f, m) => t + f / Math.pow(1 + i, m), 0)
}

/**
 * TIR por bisección. Se prefiere a Newton porque no se dispara con flujos raros y aquí basta con
 * dos decimales. Devuelve null cuando el flujo no cambia de signo: sin inversión inicial o sin
 * retorno no hay TIR, y devolver un número ahí sería inventarlo.
 */
function tir(flujo: number[]): number | null {
  const hayNegativo = flujo.some((f) => f < 0)
  const hayPositivo = flujo.some((f) => f > 0)
  if (!hayNegativo || !hayPositivo) return null
  const vanCon = (i: number) => flujo.reduce((t, f, m) => t + f / Math.pow(1 + i, m), 0)
  let bajo = -0.9, alto = 3
  if (vanCon(bajo) * vanCon(alto) > 0) return null
  for (let k = 0; k < 200; k++) {
    const medio = (bajo + alto) / 2
    if (vanCon(bajo) * vanCon(medio) <= 0) alto = medio; else bajo = medio
  }
  const mensual = (bajo + alto) / 2
  return r2((Math.pow(1 + mensual, 12) - 1) * 100)
}

/**
 * Un escenario completo, con su flujo de caja mes a mes.
 *
 * El modelo de caja, en simple: el terreno se paga el mes 0; la obra se reparte pareja durante los
 * meses de obra; las ventas empiezan en la preventa y entran al ritmo de absorción. Los indirectos
 * siguen a la obra y la comisión sigue a las ventas, que es como se pagan de verdad.
 */
function escenario(e: EntradaFactibilidad, nombre: Escenario['nombre'], factorPrecio: number, factorAbsorcion: number): Escenario {
  const areaBruta = e.area_computable_m2 * e.factor_area_bruta
  const areaVendible = areaBruta * (e.eficiencia_vendible_pct / 100)
  const unidades = Math.max(1, Math.floor(areaVendible / Math.max(1, e.area_unidad_m2)))
  const precioUnidad = e.area_unidad_m2 * e.precio_venta_m2 * factorPrecio
  const ingresoTotal = unidades * precioUnidad

  const costoDirecto = areaBruta * e.costo_construccion_m2
  const indirectos = costoDirecto * (e.indirectos_pct / 100)
  const comision = ingresoTotal * (e.comercializacion_pct / 100)
  const costoTotal = e.costo_terreno + costoDirecto + indirectos + comision

  const absorcion = Math.max(0.1, e.absorcion_unidades_mes * factorAbsorcion)
  const mesesVenta = Math.ceil(unidades / absorcion)
  const inicioVenta = Math.max(0, e.meses_obra - e.meses_preventa)
  const mesesTotal = Math.max(e.meses_obra, inicioVenta + mesesVenta)

  const flujo: Escenario['flujo'] = []
  let acumulado = 0
  let vendidas = 0
  for (let m = 0; m <= mesesTotal; m++) {
    let egreso = 0
    if (m === 0) egreso += e.costo_terreno
    if (m >= 1 && m <= e.meses_obra) egreso += (costoDirecto + indirectos) / e.meses_obra
    let ingreso = 0
    if (m >= inicioVenta && vendidas < unidades) {
      const n = Math.min(absorcion, unidades - vendidas)
      vendidas += n
      ingreso = n * precioUnidad
      egreso += ingreso * (e.comercializacion_pct / 100)
    }
    const neto = ingreso - egreso
    acumulado += neto
    flujo.push({ mes: m, ingreso: r2(ingreso), egreso: r2(egreso), neto: r2(neto), acumulado: r2(acumulado) })
  }

  const serie = flujo.map((f) => f.neto)
  const exposicion = Math.abs(Math.min(0, ...flujo.map((f) => f.acumulado)))
  const equilibrio = flujo.find((f) => f.acumulado >= 0 && f.mes > 0)?.mes ?? null
  const utilidad = ingresoTotal - costoTotal

  return {
    nombre, unidades,
    ingreso_total: r2(ingresoTotal), costo_total: r2(costoTotal),
    utilidad: r2(utilidad),
    margen_pct: ingresoTotal > 0 ? r2((utilidad / ingresoTotal) * 100) : 0,
    meses_total: mesesTotal,
    van: r2(van(serie, e.tasa_descuento_anual_pct)),
    tir_anual_pct: tir(serie),
    exposicion_maxima: r2(exposicion),
    mes_equilibrio: equilibrio,
    flujo,
  }
}

export function calcularFactibilidad(e: EntradaFactibilidad) {
  const faltan: string[] = []
  if (!(e.area_computable_m2 > 0)) faltan.push('el área computable del lote (sale de la consulta de predio)')
  if (!(e.precio_venta_m2 > 0)) faltan.push('el precio de venta por m² de la zona')
  if (!(e.costo_construccion_m2 > 0)) faltan.push('el costo de construcción por m²')
  if (faltan.length) return { faltan, escenarios: [] as Escenario[], lecturas: [] as string[] }

  // Los tres escenarios mueven las dos variables que de verdad deciden: a cuánto se vende y a qué
  // ritmo. Los costos casi nunca son la sorpresa; el ritmo de venta, siempre.
  const escenarios = [
    escenario(e, 'Pesimista', 0.9, 0.6),
    escenario(e, 'Base', 1, 1),
    escenario(e, 'Optimista', 1.08, 1.4),
  ]

  const base = escenarios[1]
  const peor = escenarios[0]
  const lecturas: string[] = []

  // Las lecturas son cuentas sobre los escenarios, no opiniones. Misma regla que el Index y Hoy.
  const usd = (n: number) => '$' + Math.round(n).toLocaleString('es-EC')
  lecturas.push(
    base.margen_pct >= 20
      ? `Con ${base.unidades} unidades el margen base es ${base.margen_pct} %, por encima del 20 % que suele exigirse a un proyecto inmobiliario para compensar el riesgo. El proyecto se sostiene.`
      : base.margen_pct >= 12
        ? `El margen base es ${base.margen_pct} %. Está en la franja donde un proyecto solo funciona si el costo del terreno baja o el precio de venta sube: no hay colchón para imprevistos.`
        : `El margen base es ${base.margen_pct} %. A ese nivel el proyecto no compensa el riesgo: cualquier atraso o sobrecosto lo vuelve pérdida.`,
  )
  lecturas.push(
    `Tienes que poner ${usd(base.exposicion_maxima)} de tu bolsillo antes de que el proyecto empiece a pagarse solo` +
    (base.mes_equilibrio ? `, y recuperas lo invertido en el mes ${base.mes_equilibrio} de ${base.meses_total}.` : `, y en el plazo modelado no llega a recuperarse.`) +
    ` Esa cifra, no la utilidad, es la que decide si puedes tomar el proyecto.`,
  )
  if (peor.margen_pct < 0) {
    lecturas.push(
      `En el escenario pesimista —vender 10 % más barato y a un ritmo 40 % más lento— el proyecto pierde ${usd(Math.abs(peor.utilidad))}. ` +
      `Ese es el riesgo real que estás tomando, y es el número que hay que poder soportar.`,
    )
  } else {
    lecturas.push(
      `Aun en el escenario pesimista el proyecto deja ${usd(peor.utilidad)} (${peor.margen_pct} % de margen). ` +
      `Eso es lo que lo vuelve financiable: aguanta vender más barato y más lento.`,
    )
  }
  if (base.tir_anual_pct !== null) {
    lecturas.push(
      `La TIR base es ${base.tir_anual_pct} % anual. Compárala contra lo que te cuesta la plata: si el banco te presta al 11 % y el proyecto rinde menos, ` +
      `es mejor negocio pagar la deuda que construir.`,
    )
  }
  lecturas.push(
    `El ritmo de venta manda: entre el escenario pesimista y el optimista el proyecto pasa de ${peor.meses_total} a ${escenarios[2].meses_total} meses. ` +
    `Cada mes de más es costo financiero y gerencia que nadie presupuesta.`,
  )

  return { faltan: [], escenarios, lecturas }
}
