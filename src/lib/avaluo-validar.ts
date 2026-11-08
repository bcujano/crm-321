// Validación de lo que llega a /api/avaluo. La pantalla guarda los números como texto («40») y el motor suma pesos y topes:
// un texto aquí daba un valor final de $25 (A1) o borraba el tope de un factor (A2). Esta capa convierte, completa con los valores por
// defecto y RECHAZA lo que no se puede interpretar, con un mensaje que el usuario entiende. Un dato faltante nunca pasa como 0.
import { CONFIG_POR_DEFECTO, ESTADOS_VALIDOS, ErrorAvaluo, FUENTE_CASTIGO_INICIAL, TASA_MAX, TASA_MIN, calcularCastigo, type Comparable, type Sujeto } from '@/lib/avaluo'
import { hoyQuito } from '@/lib/avaluo-legal'

/** Texto o número → número. Acepta «0,3» y «0.3». Vacío, no numérico o con dos separadores («1.234,5») → null. */
export function aNumero(v: unknown): number | null {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null
  if (typeof v !== 'string') return null
  const t = v.trim().replace(/\s/g, '')
  if (!t || (t.includes('.') && t.includes(','))) return null
  const n = t.replace(',', '.')
  return /^-?(\d+\.?\d*|\.\d+)$/.test(n) ? Number(n) : null
}

type Reglas = Record<string, { etiqueta: string; min: number; max: number; pista?: string }>
const RANGOS: Record<string, Reglas> = {
  comparativo: {
    peso: { etiqueta: 'El peso del comparativo', min: 0, max: 100 },
    alpha_area: { etiqueta: 'La elasticidad por área', min: 0, max: 1, pista: 'entre 0 y 1, p. ej. 0,10' },
    factor_negociacion: { etiqueta: 'El factor de negociación', min: 0.5, max: 1, pista: 'es la proporción que se paga sobre el precio publicado, p. ej. 0,95 (no 95)' },
    tope_factor: { etiqueta: 'El tope por factor', min: 0.05, max: 0.5, pista: 'p. ej. 0,25 para ±25 %' },
  },
  costo: {
    peso: { etiqueta: 'El peso del costo', min: 0, max: 100 },
    vida_util: { etiqueta: 'La vida útil', min: 10, max: 150, pista: 'en años' },
    valor_residual_pct: { etiqueta: 'El valor residual', min: 0, max: 60, pista: 'en %' },
  },
  renta: {
    peso: { etiqueta: 'El peso de la renta', min: 0, max: 100 },
    vacancia_pct: { etiqueta: 'La vacancia', min: 0, max: 60, pista: 'en %' },
    gastos_pct: { etiqueta: 'Los gastos', min: 0, max: 60, pista: 'en %' },
  },
  residual: {
    peso: { etiqueta: 'El peso del residual', min: 0, max: 100 },
    utilidad_promotor_pct: { etiqueta: 'La utilidad del promotor', min: 0, max: 60, pista: 'en %' },
    gastos_indirectos_pct: { etiqueta: 'Los gastos indirectos', min: 0, max: 60, pista: 'en %' },
  },
  realizacion: {
    castigo_pct: { etiqueta: 'El castigo del valor de realización', min: 0, max: 60, pista: 'en %' },
  },
}
const METODOS_DEPRECIACION = ['lineal', 'ross', 'ross_heidecke', 'edad_mantenimiento']

export type DatosValidados = {
  config: typeof CONFIG_POR_DEFECTO
  sujeto: Sujeto
  comparables: Comparable[]
  costo: Record<string, any>
  renta: { renta_mensual: number; tasa_capitalizacion_pct: number; gastos_mensuales?: number }
  residual: { ventas_proyectadas: number; costo_construccion: number; plazo_meses?: number }
}

export function validarEntrada(b: any): { ok: true; datos: DatosValidados } | { ok: false; errores: string[] } {
  const errores: string[] = []
  const falla = (m: string) => { errores.push(m) }
  const entrada = b && typeof b === 'object' ? b : {}

  // ── Configuración: se completa con los valores por defecto POR CAMPO (antes {peso:50} borraba el resto y el comparativo daba 0).
  const config: any = {}
  for (const [metodo, base] of Object.entries(CONFIG_POR_DEFECTO)) {
    const dado = (entrada.config || {})[metodo]
    config[metodo] = { ...base }
    if (dado === undefined || dado === null) continue
    if (typeof dado !== 'object') { falla(`La configuración de ${metodo} no es válida.`); continue }
    for (const [campo, valor] of Object.entries(dado)) {
      const regla = RANGOS[metodo]?.[campo]
      if (regla) {
        const n = aNumero(valor)
        if (n === null) { falla(`${regla.etiqueta} debe ser un número${regla.pista ? ` (${regla.pista})` : ''}.`); continue }
        if (n < regla.min || n > regla.max) { falla(`${regla.etiqueta} está fuera de rango (${String(regla.min).replace('.', ',')} a ${String(regla.max).replace('.', ',')})${regla.pista ? `: ${regla.pista}` : ''}.`); continue }
        config[metodo][campo] = n
      } else if (metodo === 'realizacion' && campo === 'fuente') config[metodo][campo] = String(valor ?? '').trim().slice(0, 400)
      else if (campo === 'usar_mediana') config[metodo][campo] = valor !== false && valor !== 'false'
      else if (campo === 'metodo_depreciacion') {
        if (!METODOS_DEPRECIACION.includes(String(valor))) falla('El método de depreciación no es válido.')
        else config[metodo][campo] = String(valor)
      }
    }
  }
  // Castigo calculado: tres insumos, cada uno con su fuente. El resultado reemplaza al porcentaje y la fuente se arma con las tres.
  const calc = ((entrada.config || {}) as any).realizacion?.calculo
  if (calc && typeof calc === 'object') {
    const meses = aNumero(calc.meses_acortados), tasa = aNumero(calc.tasa_anual_pct), costos = aNumero(calc.costos_venta_pct)
    const f = (v: unknown) => String(v ?? '').trim().slice(0, 200)
    const faltan = [['la fuente de los meses', f(calc.fuente_meses)], ['la fuente de la tasa', f(calc.fuente_tasa)], ['la fuente de los costos de venta', f(calc.fuente_costos)]].filter(([, v]) => !v).map(([k]) => k)
    if (meses === null || tasa === null || costos === null) falla('El cálculo del castigo necesita los meses que se acorta la venta, la tasa anual y los costos de venta, todos como números.')
    else if (faltan.length) falla(`El cálculo del castigo necesita ${faltan.join(', ')}.`)
    else {
      try {
        const castigo = calcularCastigo({ meses_acortados: meses, tasa_anual_pct: tasa, costos_venta_pct: costos })
        config.realizacion.castigo_pct = castigo
        config.realizacion.fuente = `Cálculo: castigo = 1 − (1 − costos de venta) / (1 + i)^(meses/12) = ${String(castigo).replace('.', ',')} %. Meses que se acorta la venta: ${meses} (${f(calc.fuente_meses)}). Costo anual del dinero: ${tasa} % (${f(calc.fuente_tasa)}). Costos de venta: ${costos} % (${f(calc.fuente_costos)}).`
      } catch (e) { falla(e instanceof ErrorAvaluo ? e.message : 'El cálculo del castigo no es válido.') }
    }
  }
  // El castigo de realización no se acepta sin fuente; y si cambió el porcentaje, la fuente inicial (que habla de 5 %) ya no lo respalda.
  const rz = config.realizacion
  if (rz.castigo_pct > 0 && !rz.fuente) falla('El castigo del valor de realización necesita su fuente: escribe de dónde sale el porcentaje.')
  else if (rz.castigo_pct > 0 && rz.castigo_pct !== 5 && rz.fuente === FUENTE_CASTIGO_INICIAL) falla('Cambiaste el porcentaje del castigo del valor de realización: cambia también su fuente (la inicial respalda solo el 5 %).')
  const pesos = ['comparativo', 'costo', 'renta', 'residual'].map((k) => config[k].peso as number)
  if (!pesos.some((p) => p > 0)) falla('Todos los pesos están en 0: activa al menos un método.')
  const usa = (k: string) => (config[k].peso as number) > 0

  // ── Sujeto
  const sj = entrada.sujeto || {}
  const metrosC = aNumero(sj.metros_construccion) ?? (sj.metros_construccion === '' || sj.metros_construccion == null ? 0 : NaN)
  const metrosT = aNumero(sj.metros_terreno) ?? (sj.metros_terreno === '' || sj.metros_terreno == null ? 0 : NaN)
  if (Number.isNaN(metrosC) || metrosC < 0) falla('La superficie de construcción no es un número válido.')
  if (Number.isNaN(metrosT) || metrosT < 0) falla('La superficie de terreno no es un número válido.')
  if (!(metrosC > 0) && !(metrosT > 0)) falla('Falta la superficie: declara los m² de construcción o de terreno.')
  const edad = aNumero(sj.edad)
  const estado = aNumero(sj.estado)
  if (usa('comparativo') || usa('costo')) {
    if (edad === null) falla('Falta la edad del inmueble en años (si es nuevo, escribe 0): sin ella no se puede depreciar.')
    else if (edad < 0 || edad > 200) falla('La edad del inmueble debe estar entre 0 y 200 años.')
    if (estado === null) falla('Falta el estado de conservación del inmueble.')
    else if (!ESTADOS_VALIDOS.includes(estado)) falla('El estado de conservación no es válido.')
  }
  const sujeto: Sujeto = {
    metros_construccion: metrosC || 0, metros_terreno: metrosT || 0, edad: edad ?? 0, estado: (estado ?? 3) as Sujeto['estado'],
    tipologia: sj.tipologia, sector: sj.sector, direccion: sj.direccion,
  }

  // ── Comparables: cada fila se revisa y el error dice cuál es.
  const lista: any[] = Array.isArray(entrada.comparables) ? entrada.comparables : []
  const comparables: Comparable[] = []
  lista.forEach((c, i) => {
    const fila = `Comparable ${i + 1}`
    const metros = aNumero(c?.metros), precio = aNumero(c?.precio)
    if (metros === null || metros <= 0) return falla(`${fila}: la superficie debe ser un número mayor a 0.`)
    if (precio === null || precio <= 0) return falla(`${fila}: el precio debe ser un número mayor a 0.`)
    const e = aNumero(c?.edad), est = aNumero(c?.estado)
    if (c?.edad !== '' && c?.edad != null && (e === null || e < 0 || e > 200)) return falla(`${fila}: la edad debe estar entre 0 y 200 años (o déjala vacía si el aviso no la trae).`)
    if (c?.estado !== '' && c?.estado != null && (est === null || !ESTADOS_VALIDOS.includes(est))) return falla(`${fila}: el estado de conservación no es válido.`)
    let negociacion: number | undefined
    if (c?.factor_negociacion !== '' && c?.factor_negociacion != null) {
      const n = aNumero(c.factor_negociacion)
      if (n === null || n < 0.5 || n > 1) return falla(`${fila}: el factor de negociación debe estar entre 0,5 y 1 (p. ej. 0,90).`)
      negociacion = n
    }
    const factor = (v: unknown, nombre: string) => {
      if (v === '' || v == null) return 1
      const n = aNumero(v)
      if (n === null || n < 0.5 || n > 2) { falla(`${fila}: ${nombre} debe estar entre 0,5 y 2.`); return 1 }
      return n
    }
    // Fuente y fecha de cada comparable (docs/09 §6.3 y §6.5): sin ellas el dato no se puede comprobar.
    const url = String(c?.url ?? '').trim(), fuenteTxt = String(c?.fuente ?? '').trim()
    if (!(/^https?:\/\/\S+$/i.test(url) || (fuenteTxt.length >= 8 && !/^(portal|b[uú]squeda web)$/i.test(fuenteTxt)))) return falla(`${fila}: falta el enlace del aviso o una fuente verificable (quién lo publicó y cómo contactarlo).`)
    const fechaObs = String(c?.fecha_observacion ?? '').trim()
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fechaObs)) return falla(`${fila}: falta la fecha en que se observó el aviso.`)
    if (fechaObs > hoyQuito()) return falla(`${fila}: la fecha de observación no puede ser futura.`)
    const tipoSup = c?.superficie_tipo === '' || c?.superficie_tipo == null ? undefined : String(c.superficie_tipo)
    if (tipoSup !== undefined && tipoSup !== 'construccion' && tipoSup !== 'terreno') return falla(`${fila}: indica si la superficie es de construcción o de terreno.`)
    comparables.push({
      ...c, factor_negociacion: negociacion, fecha_observacion: fechaObs, superficie_tipo: tipoSup as Comparable['superficie_tipo'], metros, precio, edad: e ?? undefined, estado: (est ?? undefined) as Comparable['estado'], es_oferta: c?.es_oferta !== false,
      factor_ubicacion: factor(c?.factor_ubicacion, 'el factor de ubicación'), factor_otros: factor(c?.factor_otros, 'el factor de otros'),
    })
  })

  // ── Costo, renta y residual. Un campo vacío es «sin dato» (0): el método lo dirá; un texto que no es número es un error.
  const opcional = (v: unknown, nombre: string, min = 0, max = Infinity): number => {
    if (v === '' || v == null) return 0
    const n = aNumero(v)
    if (n === null || n < min || n > max) { falla(`${nombre} no es un número válido.`); return 0 }
    return n
  }
  const co = entrada.costo || {}
  const costo: Record<string, any> = {
    vrn_m2: opcional(co.vrn_m2, 'El valor de reposición por m²'), precio_m2_terreno: opcional(co.precio_m2_terreno, 'El precio del terreno por m²'),
    areas_comunales_valor: opcional(co.areas_comunales_valor, 'El valor de las áreas comunales'),
    obras_exteriores: co.obras_exteriores, instalaciones_especiales: co.instalaciones_especiales,
  }
  if (co.factores_terreno && typeof co.factores_terreno === 'object') {
    const f: Record<string, number> = {}
    for (const [k, val] of Object.entries(co.factores_terreno)) {
      const n = aNumero(val)
      if (n === null || n < 0.5 || n > 1.5) falla(`El factor de terreno «${k}» debe estar entre 0,5 y 1,5.`); else f[k] = n
    }
    costo.factores_terreno = f
  }
  for (const campo of ['obras_exteriores', 'instalaciones_especiales'] as const) {
    if (!Array.isArray(co[campo])) continue
    costo[campo] = co[campo].map((x: any, i: number) => {
      const n = aNumero(x?.valor)
      if (n === null || n < 0) { falla(`${campo === 'obras_exteriores' ? 'Obra exterior' : 'Instalación especial'} ${i + 1}: el valor debe ser un número mayor o igual a 0.`); return { concepto: String(x?.concepto ?? ''), valor: 0 } }
      return { concepto: String(x?.concepto ?? ''), valor: n }
    })
  }
  if (co.avance_obra_pct !== '' && co.avance_obra_pct != null) {
    const n = aNumero(co.avance_obra_pct)
    if (n === null || n < 0 || n > 100) falla('El avance de obra debe estar entre 0 y 100 %.'); else costo.avance_obra_pct = n
  }
  if (co.mantenimiento_pct !== '' && co.mantenimiento_pct != null) {
    const n = aNumero(co.mantenimiento_pct)
    if (n === null || n < 0 || n > 100) falla('El mantenimiento debe estar entre 0 y 100 %.'); else costo.mantenimiento_pct = n
  }
  if (co.alicuota_pct !== '' && co.alicuota_pct != null) {
    const n = aNumero(co.alicuota_pct)
    if (n === null || n <= 0 || n > 100) falla('La alícuota debe estar entre 0 y 100 %.')
    else if (n < 1) falla(`La alícuota se escribe en porcentaje (p. ej. 17,28 para 17,28 %): ${String(co.alicuota_pct)} equivale a menos del 1 %. Si es una fracción, multiplícala por 100.`)
    else costo.alicuota_pct = n
  }
  const re = entrada.renta || {}
  const renta = {
    renta_mensual: opcional(re.renta_mensual, 'La renta mensual'),
    tasa_capitalizacion_pct: opcional(re.tasa_capitalizacion_pct, 'La tasa de capitalización'),
    // Vacío = no declarados (se usa el % configurado). 0 declarado = cero gastos.
    gastos_mensuales: re.gastos_mensuales === '' || re.gastos_mensuales == null ? undefined : opcional(re.gastos_mensuales, 'Los gastos mensuales'),
  }
  if (usa('renta') && renta.renta_mensual > 0 && renta.tasa_capitalizacion_pct > 0 && !(renta.tasa_capitalizacion_pct >= TASA_MIN && renta.tasa_capitalizacion_pct <= TASA_MAX))
    falla(`La tasa de capitalización debe estar entre ${TASA_MIN} % y ${TASA_MAX} % y escribirse en porcentaje (7, no 0,07).`)
  const rs = entrada.residual || {}
  const residual = {
    ventas_proyectadas: opcional(rs.ventas_proyectadas, 'Las ventas proyectadas'), costo_construccion: opcional(rs.costo_construccion, 'El costo de construcción'),
    ...(rs.plazo_meses ? { plazo_meses: opcional(rs.plazo_meses, 'El plazo del proyecto') } : {}),
  }

  if (errores.length) return { ok: false, errores }
  return { ok: true, datos: { config, sujeto, comparables, costo, renta, residual } }
}
