// Lectura del Index: convierte los números en conclusiones de negocio.
//
// Regla dura: cada conclusión sale de una cuenta sobre datos que el sistema ya tiene, y lleva
// su fuente. Nada se infiere, nada se redondea "a ojo" y nada lo escribe un modelo de lenguaje.
// Si falta el dato, la conclusión no aparece.

export type Conclusion = {
  titulo: string
  texto: string
  fuente: string
  tono: 'oportunidad' | 'alerta' | 'dato'
  /** Para quién es útil en una conversación. */
  para: string
}

export type PrecioSector = { sector: string; tipo: string; precio_m2: number; muestras: number; variacion_pct: number | null; periodo?: string }

const usd = (n: number) => '$' + Math.round(n).toLocaleString('es-EC')
// El arriendo por m² al mes va con centavos: entre $4,34 y $4 hay 8 % de rentabilidad de diferencia.
const usdc = (n: number) => '$' + Number(n || 0).toLocaleString('es-EC', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const pct = (n: number) => `${n > 0 ? '+' : ''}${n.toFixed(1)} %`
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/**
 * Rentabilidad bruta por sector: renta anual dividida para el precio de compra.
 * Es la misma cuenta que publica el índice de Plusvalía, hecha con nuestros propios precios.
 */
export function rentabilidadPorSector(sectores: PrecioSector[]) {
  const venta = new Map(sectores.filter((s) => s.tipo === 'venta').map((s) => [s.sector, s]))
  const arriendo = sectores.filter((s) => s.tipo === 'arriendo')
  return arriendo
    .map((a) => {
      const v = venta.get(a.sector)
      if (!v || !(v.precio_m2 > 0) || !(a.precio_m2 > 0)) return null
      const bruta = (a.precio_m2 * 12) / v.precio_m2 * 100
      return {
        sector: a.sector,
        venta_m2: v.precio_m2,
        arriendo_m2: a.precio_m2,
        renta_anual_m2: Number((a.precio_m2 * 12).toFixed(2)),
        bruta_pct: Number(bruta.toFixed(2)),
        anios_repago: Number((100 / bruta).toFixed(1)),
        muestras: Math.min(v.muestras || 0, a.muestras || 0),
      }
    })
    .filter(Boolean)
    .sort((x, y) => (y!.bruta_pct) - (x!.bruta_pct)) as {
      sector: string; venta_m2: number; arriendo_m2: number; renta_anual_m2: number
      bruta_pct: number; anios_repago: number; muestras: number
    }[]
}

type Entrada = {
  sectores: PrecioSector[]
  ultimo: (clave: string) => number | null
  suelo?: { zonales?: { nombre: string; valor_m2: number; variacion_pct: number | null }[]; parroquias?: { nombre: string; valor_m2: number; variacion_pct: number | null }[]; resumen?: { suben: number; bajan: number; parroquias_comparables: number; valor_m2_ciudad: number } } | null
  demanda: { periodo: string; leads: number; presupuesto_mediano: number | null }[]
  leadsPorZona?: { zona: string; leads: number; presupuesto_mediano: number | null }[]
}

/** Arma las conclusiones que sirven para hablar con un inversionista, un constructor o un cliente. */
export function lecturaDelMercado(e: Entrada): Conclusion[] {
  const c: Conclusion[] = []
  const ventas = e.sectores.filter((s) => s.tipo === 'venta' && s.precio_m2 > 0).sort((a, b) => b.precio_m2 - a.precio_m2)
  const rent = rentabilidadPorSector(e.sectores)

  // 1. Dónde rinde más la plata puesta en renta.
  if (rent.length) {
    const mejor = rent[0]
    c.push({
      titulo: 'Dónde rinde más el arriendo',
      texto: `${cap(mejor.sector)} da ${mejor.bruta_pct.toFixed(2)} % bruto anual: se compra a ${usd(mejor.venta_m2)}/m² y se arrienda a ${usdc(mejor.arriendo_m2)}/m² al mes. La compra se repaga en ${mejor.anios_repago} años de arriendo.`,
      fuente: 'Index 321 · precios de oferta investigados con fuentes citadas',
      tono: 'oportunidad',
      para: 'Inversionista que busca renta',
    })
    if (rent.length > 1) {
      const peor = rent[rent.length - 1]
      c.push({
        titulo: 'Dónde NO conviene comprar para arrendar',
        texto: `${cap(peor.sector)} rinde ${peor.bruta_pct.toFixed(2)} % y tarda ${peor.anios_repago} años en repagarse, ${(peor.anios_repago - rent[0].anios_repago).toFixed(1)} años más que ${cap(rent[0].sector)}. Ahí se compra por plusvalía, no por renta.`,
        fuente: 'Index 321 · cálculo propio sobre precios investigados',
        tono: 'alerta',
        para: 'Inversionista y corredor',
      })
    }
  }

  // 2. El rango de precios de la ciudad, para encuadrar cualquier conversación.
  if (ventas.length >= 2) {
    const caro = ventas[0], barato = ventas[ventas.length - 1]
    const veces = (caro.precio_m2 / barato.precio_m2).toFixed(1)
    c.push({
      titulo: 'La brecha entre zonas',
      texto: `El m² en ${cap(caro.sector)} (${usd(caro.precio_m2)}) cuesta ${veces} veces lo que en ${cap(barato.sector)} (${usd(barato.precio_m2)}). Entre los dos extremos hay ${ventas.length} zonas medidas.`,
      fuente: 'Index 321 · precios por sector',
      tono: 'dato',
      para: 'Cualquier conversación de precio',
    })
  }

  // 3. Suelo oficial: la única variación de precio con respaldo del Municipio.
  if (e.suelo?.resumen && e.suelo.parroquias?.length) {
    const r = e.suelo.resumen
    // Se descartan las parroquias de valor ínfimo: pasar de $2 a $3 el m² es +70 %, pero es ruido,
    // no una señal de mercado. Con un piso de $30/m² la lectura habla de zonas donde de verdad se opera.
    const PISO = 30
    const comparables = [...e.suelo.parroquias].filter((p) => p.variacion_pct !== null && p.valor_m2 >= PISO)
    const suben = comparables.sort((a, b) => (b.variacion_pct || 0) - (a.variacion_pct || 0))
    if (suben.length >= 3) {
      c.push({
        titulo: 'Dónde está subiendo el suelo, según el Municipio',
        texto: `De ${r.parroquias_comparables} parroquias comparables, ${r.suben} suben y ${r.bajan} bajan. Entre las que tienen mercado real (suelo sobre ${usd(PISO)}/m²), las que más suben: ${suben.slice(0, 3).map((p) => `${cap(p.nombre.toLowerCase())} ${pct(p.variacion_pct || 0)} (${usd(p.valor_m2)}/m²)`).join(', ')}. El suelo mediano de Quito está en ${usd(r.valor_m2_ciudad)}/m².`,
        fuente: 'Municipio de Quito · AIVA bienio 2026-2027 contra 2024-2025',
        tono: 'oportunidad',
        para: 'Desarrollador que busca dónde comprar suelo',
      })
    }
    const bajan = suben.filter((p) => (p.variacion_pct || 0) < -0.5).slice(-3).reverse()
    if (bajan.length) {
      c.push({
        titulo: 'Parroquias que el Municipio bajó de valor',
        texto: `${bajan.map((p) => `${cap(p.nombre.toLowerCase())} ${pct(p.variacion_pct || 0)} (${usd(p.valor_m2)}/m²)`).join(', ')}. Bajar el valor catastral abarata el impuesto, pero también señala menos presión de demanda.`,
        fuente: 'Municipio de Quito · AIVA, comparación entre bienios',
        tono: 'alerta',
        para: 'Inversionista y avaluador',
      })
    }
  }

  // 4. Financiamiento: lo que decide si el cliente cierra o no.
  const banca = e.ultimo('tasa_hipotecaria_banca'), biess = e.ultimo('tasa_biess')
  if (banca && biess) {
    const dif = banca - biess
    // Cuota estimada de un crédito de 100.000 a 20 años, para que la diferencia se vea en dinero.
    const cuota = (tasa: number) => { const i = tasa / 100 / 12, n = 240; return (100000 * i) / (1 - Math.pow(1 + i, -n)) }
    const ahorro = cuota(banca) - cuota(biess)
    c.push({
      titulo: 'El BIESS sigue siendo la puerta barata',
      texto: `La banca presta al ${banca} % y el BIESS al ${biess} %: ${dif.toFixed(2)} puntos de diferencia. En un crédito de ${usd(100000)} a 20 años son ${usd(ahorro)} menos de cuota al mes. Si tu cliente es afiliado, la conversación cambia.`,
      fuente: 'Banco Central del Ecuador y BIESS · investigación con fuentes citadas',
      tono: 'oportunidad',
      para: 'Cerrar una venta con financiamiento',
    })
  }

  // 5. Costo de construir contra inflación: define si el margen del promotor se aguanta.
  const ipco = e.ultimo('ipco_variacion_anual'), infl = e.ultimo('inflacion')
  if (ipco !== null) {
    const comparado = infl !== null
      ? ` La inflación general va en ${infl.toFixed(2)} %, así que construir ${ipco > infl ? 'se está encareciendo más rápido que todo lo demás' : 'sube por debajo del resto de la economía'}.`
      : ''
    c.push({
      titulo: 'Cuánto se está encareciendo construir',
      texto: `El índice de costos de construcción (IPCO) sube ${pct(ipco)} al año.${comparado} Un presupuesto de obra firmado hoy aguanta, pero uno de hace un año ya se quedó corto.`,
      fuente: 'INEC · IPCO',
      tono: ipco > (infl ?? 0) ? 'alerta' : 'dato',
      para: 'Constructor y promotor',
    })
  }

  // 6. Remesas: de dónde sale buena parte del pago inicial en Ecuador.
  const remesas = e.ultimo('remesas')
  if (remesas) {
    c.push({
      titulo: 'La plata que llega de afuera',
      texto: `Ecuador recibió ${usd(remesas / 1e6)} millones en remesas el último año medido. Es la fuente del pago inicial de una parte grande de los compradores, sobre todo del migrante que compra desde Estados Unidos o España.`,
      fuente: 'Banco Mundial · indicador BX.TRF.PWKR.CD.DT',
      tono: 'oportunidad',
      para: 'Marketing hacia la diáspora',
    })
  }

  // 7. Brecha entre lo que tus leads pueden pagar y lo que el mercado pide.
  const conPresupuesto = e.demanda.filter((d) => d.presupuesto_mediano)
  if (conPresupuesto.length && ventas.length) {
    const presupuesto = conPresupuesto[conPresupuesto.length - 1].presupuesto_mediano!
    const medio = ventas[Math.floor(ventas.length / 2)]
    // Con el presupuesto del lead y el precio medio del m², cuántos metros alcanzan.
    const metros = Math.round(presupuesto / medio.precio_m2)
    c.push({
      titulo: 'Qué alcanza a comprar tu cliente real',
      texto: `El presupuesto mediano de tus leads es ${usd(presupuesto)}. A ${usd(medio.precio_m2)}/m² de ${cap(medio.sector)}, eso alcanza para ${metros} m². Si lo que ofreces es más grande, el problema no es el precio: es el producto.`,
      fuente: 'Tus leads del CRM cruzados con el Index 321',
      tono: metros < 60 ? 'alerta' : 'dato',
      para: 'Decidir qué producto vender',
    })
  }

  // 8. Ritmo de la demanda propia.
  if (e.demanda.length >= 4) {
    const ult3 = e.demanda.slice(-3).reduce((t, d) => t + d.leads, 0)
    const prev3 = e.demanda.slice(-6, -3).reduce((t, d) => t + d.leads, 0)
    if (prev3 > 0) {
      const v = ((ult3 - prev3) / prev3) * 100
      c.push({
        titulo: 'Tu propia demanda',
        texto: `En los últimos 3 meses entraron ${ult3} leads, contra ${prev3} de los 3 meses anteriores: ${pct(v)}. Es el único dato de demanda que nadie más tiene.`,
        fuente: 'CRM 321 · tabla de leads',
        tono: v >= 0 ? 'oportunidad' : 'alerta',
        para: 'Dirección',
      })
    }
  }

  return c
}

/** Semáforo de frescura: qué tan viejo es cada bloque del Index. */
export function frescura(bloques: { bloque: string; fuente: string; fecha: string | null; vence_en_dias: number }[]) {
  const hoy = Date.now()
  return bloques.map((b) => {
    if (!b.fecha) return { ...b, dias: null, estado: 'sin datos' as const }
    const dias = Math.floor((hoy - new Date(b.fecha).getTime()) / 86400000)
    return { ...b, dias, estado: dias <= b.vence_en_dias ? ('al día' as const) : dias <= b.vence_en_dias * 2 ? ('por actualizar' as const) : ('vencido' as const) }
  })
}
