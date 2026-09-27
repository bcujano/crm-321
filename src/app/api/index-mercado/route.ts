// Index 321: el termómetro del mercado inmobiliario ecuatoriano.
// Cruza datos macro oficiales (Banco Mundial, API gratuita y sin clave), investigación web citada
// (tasas, IPCO, remesas del BCE), los precios por zona y la demanda real del CRM.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { getServiceClient } from '@/lib/supabase'
import { buscarWeb } from '@/lib/busqueda-web'
import { mediana } from '@/lib/avaluo'
import { frescura, lecturaDelMercado, rentabilidadPorSector, type PrecioSector } from '@/lib/index-lectura'
import { mapaSuelo } from '@/lib/municipio'

export const maxDuration = 300
const r2 = (n: number) => Number(Number(n || 0).toFixed(2))

// Las zonas del Index. Un solo sitio, para que los precios de venta y los de arriendo no se
// desincronicen: la rentabilidad necesita las dos patas de la MISMA zona.
//
// **Quito tiene zonas; el resto del país, ciudades.** Byron lo pidió así el 2026-09-26: un
// inversionista también mira Guayaquil, Cuenca, Manta o Galápagos, y aunque fuera de Quito el dato
// no sea tan fino, tiene que existir. La diferencia de fondo es la FUENTE: en Quito el suelo sale
// del Municipio (dato oficial, gratis); fuera de Quito no hay equivalente abierto, así que todo
// viene de búsqueda con citas. **Eso se dice en pantalla, no se disimula.**
const ZONAS_QUITO = ['Cumbayá', 'Tumbaco', 'Conocoto', 'Valle de los Chillos', 'Quito norte', 'Quito centro', 'Puembo', 'Calderón']
const ZONAS_NACIONALES = ['Guayaquil', 'Samborondón', 'Cuenca', 'Ambato', 'Manta', 'Santa Cruz (Galápagos)']
const ZONAS_INDEX = [...ZONAS_QUITO, ...ZONAS_NACIONALES]

/** La ciudad a la que pertenece cada zona, para preguntar por el lugar correcto y para agrupar. */
const CIUDAD_DE = (zona: string) => {
  const z = zona.toLowerCase()
  if (ZONAS_QUITO.some((q) => q.toLowerCase() === z)) return 'Quito'
  if (z.includes('samborond')) return 'Guayaquil'
  if (z.includes('galápagos') || z.includes('galapagos') || z.includes('santa cruz')) return 'Galápagos'
  return zona
}

// Control de plausibilidad del arriendo residencial en Ecuador, en USD por m² al mes.
// La banda es ancha a propósito: Galápagos y Samborondón están muy por encima de Calderón.
// Fuera de esta banda el dato se descarta: casi siempre es un anual leído como mensual, el precio
// de un local comercial, o una cifra de otra ciudad. Un número malo en el Index vale menos que ninguno.
const ARRIENDO_M2_MIN = 1.5
const ARRIENDO_M2_MAX = 30
// Banda de plausibilidad para el precio de VENTA por m² construido en Ecuador. Atrapa los dos errores
// que se ven en la práctica: que la búsqueda devuelva el precio del TERRENO (decenas de dólares) en
// vez del construido, y que devuelva el precio TOTAL del inmueble en vez del precio por m².
const VENTA_M2_MIN = 250
const VENTA_M2_MAX = 6000
// Debajo de este número de anuncios, la mediana de una zona no se puede presentar como «el precio de
// la zona»: se guarda igual, pero marcada, y las lecturas la tratan como indicio y no como medición.
const MUESTRAS_MINIMAS = 30

// Indicadores del Banco Mundial: gratis, sin clave, serie histórica completa.
const BANCO_MUNDIAL: { clave: string; indicador: string; nombre: string; unidad: string }[] = [
  { clave: 'remesas', indicador: 'BX.TRF.PWKR.CD.DT', nombre: 'Remesas recibidas', unidad: 'USD' },
  { clave: 'pib', indicador: 'NY.GDP.MKTP.KD.ZG', nombre: 'Crecimiento del PIB', unidad: '%' },
  { clave: 'inflacion', indicador: 'FP.CPI.TOTL.ZG', nombre: 'Inflación anual', unidad: '%' },
  { clave: 'ied', indicador: 'BX.KLT.DINV.CD.WD', nombre: 'Inversión extranjera directa', unidad: 'USD' },
  { clave: 'poblacion_urbana', indicador: 'SP.URB.TOTL.IN.ZS', nombre: 'Población urbana', unidad: '%' },
  { clave: 'desempleo', indicador: 'SL.UEM.TOTL.ZS', nombre: 'Desempleo', unidad: '%' },
]

async function serieBancoMundial(indicador: string) {
  const url = `https://api.worldbank.org/v2/country/ECU/indicator/${indicador}?format=json&per_page=25`
  const r = await fetch(url, { signal: AbortSignal.timeout(20000) })
  const d = await r.json()
  if (!Array.isArray(d) || !d[1]) return []
  return d[1].filter((x: any) => x.value != null).map((x: any) => ({ periodo: x.date, valor: Number(x.value) })).reverse()
}

/** Guarda una serie en `index_series` (si la tabla existe). */
async function guardarSerie(clave: string, nombre: string, unidad: string, fuente: string, puntos: { periodo: string; valor: number }[]) {
  const s = getServiceClient()
  if (!puntos.length) return
  await s.from('index_series').upsert(
    puntos.map((p) => ({ clave, nombre, unidad, fuente, periodo: p.periodo, valor: p.valor })),
    { onConflict: 'clave,periodo' },
  )
}

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const s = getServiceClient()
  const [{ data: series, error }, { data: sectores }, { data: leads }, { data: noticias }] = await Promise.all([
    s.from('index_series').select('*').order('periodo'),
    s.from('index_321').select('*').order('periodo', { ascending: false }).order('precio_m2', { ascending: false }).limit(120),
    s.from('leads').select('created_at,presupuesto_estimado,service_type,ubicacion_proyecto,temperature,stage').limit(1000),
    s.from('noticias').select('titulo,categoria,relevancia,fecha,url').order('fecha', { ascending: false }).limit(8),
  ])
  if (error) return NextResponse.json({ falta_sql: true, sectores: sectores || [] })

  // Demanda propia: leads por mes y presupuesto mediano (lo único de precios reales que controlamos).
  const porMes: Record<string, { leads: number; presupuestos: number[] }> = {}
  for (const l of leads || []) {
    const m = String(l.created_at).slice(0, 7)
    porMes[m] = porMes[m] || { leads: 0, presupuestos: [] }
    porMes[m].leads++
    if (Number(l.presupuesto_estimado) > 0) porMes[m].presupuestos.push(Number(l.presupuesto_estimado))
  }
  const demanda = Object.entries(porMes).sort().slice(-14).map(([periodo, v]) => ({
    periodo, leads: v.leads, presupuesto_mediano: v.presupuestos.length ? r2(mediana(v.presupuestos)) : null,
  }))

  const porClave: Record<string, any[]> = {}
  for (const x of series || []) (porClave[x.clave] = porClave[x.clave] || []).push(x)
  /** Ultimo valor de una serie. Las series vienen ordenadas por periodo ascendente. */
  const ultimo = (clave: string) => {
    const v = porClave[clave]
    return v?.length ? Number(v[v.length - 1].valor) : null
  }

  // Demanda por zona: sirve para cruzar con los precios y ver donde hay gente buscando.
  const zonas: Record<string, { leads: number; presupuestos: number[] }> = {}
  for (const l of leads || []) {
    const z = String(l.ubicacion_proyecto || '').trim().toLowerCase()
    if (!z) continue
    zonas[z] = zonas[z] || { leads: 0, presupuestos: [] }
    zonas[z].leads++
    if (Number(l.presupuesto_estimado) > 0) zonas[z].presupuestos.push(Number(l.presupuesto_estimado))
  }
  const leadsPorZona = Object.entries(zonas)
    .map(([zona, v]) => ({ zona, leads: v.leads, presupuesto_mediano: v.presupuestos.length ? r2(mediana(v.presupuestos)) : null }))
    .sort((a, b) => b.leads - a.leads).slice(0, 15)

  // El suelo del Municipio esta cacheado 24 h. Si tarda, el Index igual responde y la pantalla
  // lo pide aparte: nunca se deja al usuario esperando por un bloque.
  const suelo = await Promise.race([
    mapaSuelo().catch(() => null),
    new Promise<null>((r) => setTimeout(() => r(null), 25000)),
  ])

  const precios = (sectores || []) as PrecioSector[]
  const rentabilidad = rentabilidadPorSector(precios)
  const conclusiones = lecturaDelMercado({ sectores: precios, ultimo, demanda, suelo, leadsPorZona })

  const ultimaFecha = (clave: string) => {
    const v = porClave[clave]
    if (!v?.length) return null
    const p = String(v[v.length - 1].periodo)
    return p.length === 7 ? `${p}-01` : p
  }
  const estadoFrescura = frescura([
    { bloque: 'Suelo oficial', fuente: 'Municipio de Quito (AIVA)', fecha: suelo?.fuente?.consultado_en || null, vence_en_dias: 1 },
    { bloque: 'Precios por sector', fuente: 'Investigacion web con citas', fecha: precios[0]?.periodo || null, vence_en_dias: 31 },
    { bloque: 'Tasas y coyuntura', fuente: 'BCE, BIESS, INEC', fecha: ultimaFecha('tasa_hipotecaria_banca'), vence_en_dias: 31 },
    // El Banco Mundial publica una vez al ano y con rezago: dos anios es lo normal, no un descuido.
    { bloque: 'Macro anual', fuente: 'Banco Mundial', fecha: ultimaFecha('remesas'), vence_en_dias: 760 },
    { bloque: 'Tu demanda', fuente: 'CRM 321', fecha: demanda.length ? demanda[demanda.length - 1].periodo + '-01' : null, vence_en_dias: 31 },
  ])

  return NextResponse.json({
    series: porClave, sectores: precios, demanda, noticias: noticias || [],
    leadsPorZona, rentabilidad, conclusiones, suelo, frescura: estadoFrescura,
  })
}

export async function POST(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth?.isAdmin) return NextResponse.json({ error: 'Solo administradores actualizan el Index' }, { status: 403 })
  const b = await request.json().catch(() => ({}))
  const s = getServiceClient()
  const resultado: Record<string, unknown> = {}

  // 1. Macro oficial (Banco Mundial): remesas, PIB, inflación, IED, urbanización y desempleo.
  if (b.parte === 'macro' || !b.parte) {
    let puntos = 0
    for (const ind of BANCO_MUNDIAL) {
      try {
        const serie = await serieBancoMundial(ind.indicador)
        await guardarSerie(ind.clave, ind.nombre, ind.unidad, 'Banco Mundial', serie)
        puntos += serie.length
      } catch { /* si un indicador falla, seguimos con el resto */ }
    }
    resultado.macro = `${puntos} datos de ${BANCO_MUNDIAL.length} indicadores`
  }

  // 2. Coyuntura ecuatoriana que el Banco Mundial no tiene al día: tasas, IPCO y remesas del trimestre.
  if (b.parte === 'coyuntura' || !b.parte) {
    try {
      const { texto, fuentes } = await buscarWeb(
        `Necesito datos ACTUALES de Ecuador, con cifra y fecha, en JSON:
{"tasa_hipotecaria_banca":0,"tasa_biess":0,"ipco_variacion_anual":0,"inflacion_mensual":0,"remesas_ultimo_trimestre_musd":0,"credito_vivienda_variacion":0,"comentario":"2 frases sobre el momento del mercado inmobiliario"}
Fuentes preferidas: Banco Central del Ecuador, BIESS, INEC (IPCO), Superintendencia de Bancos.
Si un dato no lo encuentras, pon null. Devuelve SOLO el JSON.`,
        { modulo: 'index_coyuntura', agentId: auth.agent.id },
      )
      const json = JSON.parse((texto.match(/\{[\s\S]*\}/) || ['{}'])[0])
      const hoy = new Date().toISOString().slice(0, 7)
      for (const [clave, nombre, unidad] of [
        ['tasa_hipotecaria_banca', 'Tasa hipotecaria banca', '%'],
        ['tasa_biess', 'Tasa BIESS', '%'],
        ['ipco_variacion_anual', 'IPCO variación anual', '%'],
        ['inflacion_mensual', 'Inflación mensual', '%'],
        ['remesas_ultimo_trimestre_musd', 'Remesas del trimestre', 'M USD'],
        ['credito_vivienda_variacion', 'Crédito de vivienda', '%'],
      ] as const) {
        if (json[clave] != null) await guardarSerie(clave, nombre, unidad, 'Investigación web (BCE, INEC, BIESS)', [{ periodo: hoy, valor: Number(json[clave]) }])
      }
      await s.from('index_series').upsert([{ clave: 'comentario', nombre: 'Lectura del momento', unidad: 'texto', fuente: JSON.stringify(fuentes.slice(0, 5)), periodo: hoy, valor: 0, nota: String(json.comentario || '').slice(0, 800) }], { onConflict: 'clave,periodo' })
      resultado.coyuntura = json
    } catch (e: any) { resultado.coyuntura_error = String(e.message).slice(0, 200) }
  }

  // 3. Precio de VENTA por m² por sector, con la cita real de dónde salió.
  //
  // Reescrita el 2026-09-27. La versión anterior tenía dos fallas que Byron detectó mirando el
  // resultado: pedía `{ texto }` a la búsqueda y **descartaba las citas**, así que todas las filas
  // quedaban con la fuente «investigación web» a secas —imposible de verificar, que es justo lo
  // contrario de la regla del sistema—; y no validaba nada, así que un precio de terreno o un total
  // mal leído entraba como si fuera precio por m² construido.
  // Ahora: se guarda el enlace, se exige el portal, se valida la banda y se registra el rango.
  if (b.parte === 'sectores' || !b.parte) {
    const sectores: string[] = b.sectores?.length ? b.sectores : ZONAS_INDEX
    const periodo = new Date().toISOString().slice(0, 8) + '01'
    const filas: any[] = []
    const descartados: { sector: string; motivo: string }[] = []
    const lote = async (sector: string) => {
      try {
        const { texto, fuentes } = await buscarWeb(
          `Precio de VENTA por m² CONSTRUIDO de departamentos y casas en ${sector}${CIUDAD_DE(sector) === sector ? '' : `, ${CIUDAD_DE(sector)}`} (Ecuador), a la fecha de hoy.
Devuelve SOLO JSON:
{"venta_m2_min":0,"venta_m2_medio":0,"venta_m2_max":0,"muestras":0,"portal":"nombre del portal o fuente de donde sale la mediana","comentario":"1 frase"}
Fuentes preferidas, EN ESTE ORDEN (usa la primera que publique la cifra de esa zona):
1. Los índices de precios que publican los portales grandes: **Plusvalía** (Índice de Precios de Plusvalia.com),
   **Properati** (reportes y datos de mercado), Mercado Libre Inmuebles (informes), Bienes Online.
2. Informes de la Asociación de Promotores Inmobiliarios (APIVE), cámaras de la construcción, BIESS, INEC.
3. Portales de datos de mercado tipo TuLugar o GeoPropiedades.
Usa lo que esos sitios PUBLICAN como estadística o informe. No hace falta recorrer sus anuncios uno por uno.

Reglas:
- Tiene que ser precio por m² CONSTRUIDO de vivienda terminada. NO el precio del terreno, NO el precio total del inmueble.
- "muestras" es cuántos anuncios o registros respaldan esa mediana. Si no lo sabes, pon 0; no lo inventes.
- "portal" tiene que decir de qué fuente concreta salió la mediana (p. ej. «Plusvalía · Índice de Precios sep-2026»).
- Prefiere la fuente con MÁS muestras detrás, aunque la cifra sea distinta de la de otra fuente.
- Si no hallas dato confiable de esa zona, pon todo en 0. Es preferible vacío a un número inventado.`,
          { modulo: 'index_sectores', agentId: auth.agent.id, modelo: 'gpt-4.1' },
        )
        const j = JSON.parse((texto.match(/\{[\s\S]*\}/) || ['{}'])[0])
        const medio = Number(j.venta_m2_medio) || 0
        if (!(medio > 0)) { descartados.push({ sector, motivo: 'la búsqueda no devolvió precio de venta por m²' }); return }
        if (medio < VENTA_M2_MIN || medio > VENTA_M2_MAX) {
          descartados.push({ sector, motivo: `${r2(medio)} USD/m² está fuera de la banda ${VENTA_M2_MIN}–${VENTA_M2_MAX}: probablemente es precio de terreno o el total del inmueble` })
          return
        }
        const min = Number(j.venta_m2_min) || 0
        const max = Number(j.venta_m2_max) || 0
        const rango = min > 0 && max > 0 ? ` · rango ${r2(min)}–${r2(max)}` : ''
        const portal = String(j.portal || '').trim()
        const enlace = fuentes?.[0]?.url ? ` · ${fuentes[0].url}` : ''
        filas.push({
          periodo, sector: sector.toLowerCase(), tipo: 'venta', precio_m2: r2(medio),
          muestras: Number(j.muestras) || 0,
          // La fuente se guarda para poder verificarla, no para adornar: portal, rango y enlace.
          fuente: `investigación web · venta · ${CIUDAD_DE(sector)}${portal ? ` · ${portal}` : ''}${rango}${enlace}`.slice(0, 500),
        })
      } catch { descartados.push({ sector, motivo: 'error de la búsqueda' }) }
    }
    const pendientes = sectores.slice(0, 12)
    for (let i = 0; i < pendientes.length; i += 4) {
      await Promise.all(pendientes.slice(i, i + 4).map(lote))
    }
    if (descartados.length) resultado.sectores_descartados = descartados
    resultado.sectores_con_pocas_muestras = filas.filter((f) => f.muestras > 0 && f.muestras < MUESTRAS_MINIMAS).map((f) => f.sector)
    if (filas.length) {
      const { data: previos } = await s.from('index_321').select('sector,tipo,precio_m2').lt('periodo', periodo).order('periodo', { ascending: false }).limit(300)
      const conVariacion = filas.map((f) => {
        const ant = (previos || []).find((p: any) => p.sector === f.sector && p.tipo === f.tipo)
        return { ...f, variacion_pct: ant ? r2(((f.precio_m2 - Number(ant.precio_m2)) / Number(ant.precio_m2)) * 100) : null }
      })
      await s.from('index_321').upsert(conVariacion, { onConflict: 'periodo,sector,tipo' })
    }
    resultado.sectores = filas.length
  }


  // 4. Arriendo por zona, con consulta propia. Va aparte de la parte 3 a propósito.
  // Por qué: pedir venta y arriendo en la misma pregunta devolvía arriendo en 0 en casi todas las zonas
  // (el precio de arriendo por m² casi no se publica, mientras el de venta está en todos lados), y el
  // upsert de la parte 3 pisaba los precios de venta buenos para volver a fallar en el arriendo.
  // Aquí se pregunta por el arriendo MENSUAL de un departamento tipo y su área, que sí se publica, y
  // el USD/m² se calcula aquí. Solo se escriben filas tipo 'arriendo': la venta no se toca.
  if (b.parte === 'arriendos') {
    const sectores: string[] = b.sectores?.length ? b.sectores : ZONAS_INDEX
    const periodo = new Date().toISOString().slice(0, 8) + '01'
    const filas: any[] = []
    const descartados: { sector: string; motivo: string }[] = []
    // De a 4 en paralelo: ocho búsquedas en serie no entran en los 300 s de la función.
    const lote = async (sector: string) => {
      try {
        const { texto, fuentes } = await buscarWeb(
          `Arriendo residencial en ${sector}${CIUDAD_DE(sector) === sector ? '' : `, ${CIUDAD_DE(sector)}`} (Ecuador), a la fecha de hoy. Necesito USD por m² al mes.
Devuelve SOLO JSON:
{"arriendo_mensual_tipico_usd":0,"area_tipica_m2":0,"arriendo_m2_mes":0,"anuncios":[{"arriendo_mensual_usd":0,"area_m2":0}],"muestras":0,"comentario":"1 frase con la fuente principal"}
Cómo llenarlo, en este orden:
1. Si hallas el USD/m² al mes publicado, ponlo en "arriendo_m2_mes".
2. Si hallas la mediana de arriendo mensual Y el área mediana de esos mismos inmuebles, ponlas en
   "arriendo_mensual_tipico_usd" y "area_tipica_m2". El USD/m² lo calculo yo.
3. Si la fuente publica el arriendo mensual pero NO el área, entonces dame en "anuncios" al menos 3
   arriendos concretos de departamentos de esa zona, cada uno con su arriendo mensual y su área en m².
   Esto es lo más importante: no dejes la zona vacía solo porque no se publique el área mediana.
Si de verdad no hay ningún dato de esa zona, pon todo en 0. No estimes ni inventes áreas.`,
          { modulo: 'index_arriendos', agentId: auth.agent.id, modelo: 'gpt-4.1' },
        )
        const j = JSON.parse((texto.match(/\{[\s\S]*\}/) || ['{}'])[0])
        // Tres vías, de la más directa a la más trabajosa. Todas son divisiones sobre datos publicados,
        // no estimaciones. La tercera existe porque la mediana de arriendo mensual sí se publica pero el
        // área mediana casi nunca: sin ella se perdían zonas enteras con el dato bueno en la mano.
        const mensual = Number(j.arriendo_mensual_tipico_usd) || 0
        const area = Number(j.area_tipica_m2) || 0
        const directo = Number(j.arriendo_m2_mes) || 0
        const porAnuncio = (Array.isArray(j.anuncios) ? j.anuncios : [])
          .map((x: any) => (Number(x?.arriendo_mensual_usd) > 0 && Number(x?.area_m2) > 0 ? Number(x.arriendo_mensual_usd) / Number(x.area_m2) : 0))
          .filter((x: number) => x >= ARRIENDO_M2_MIN && x <= ARRIENDO_M2_MAX)
        let via = ''
        let m2 = 0
        if (directo > 0) { m2 = directo; via = 'USD/m² publicado' }
        else if (mensual > 0 && area > 0) { m2 = mensual / area; via = `${r2(mensual)} USD/mes ÷ ${r2(area)} m²` }
        else if (porAnuncio.length >= 2) { m2 = mediana(porAnuncio); via = `mediana de ${porAnuncio.length} anuncios con área` }
        if (!(m2 > 0)) { descartados.push({ sector, motivo: 'la búsqueda no devolvió ni USD/m², ni arriendo con área, ni anuncios con área' }); return }
        if (m2 < ARRIENDO_M2_MIN || m2 > ARRIENDO_M2_MAX) {
          descartados.push({ sector, motivo: `${r2(m2)} USD/m² al mes está fuera de la banda ${ARRIENDO_M2_MIN}–${ARRIENDO_M2_MAX}` })
          return
        }
        filas.push({
          periodo, sector: sector.toLowerCase(), tipo: 'arriendo', precio_m2: r2(m2),
          muestras: Number(j.muestras) || 0,
          fuente: `investigación web · arriendo · ${CIUDAD_DE(sector)} (${via})${fuentes[0]?.url ? ` · ${fuentes[0].url}` : ''}`.slice(0, 500),
        })
      } catch { descartados.push({ sector, motivo: 'error de la búsqueda' }) }
    }
    const pendientes = sectores.slice(0, 10)
    for (let i = 0; i < pendientes.length; i += 4) {
      await Promise.all(pendientes.slice(i, i + 4).map(lote))
    }
    if (filas.length) {
      const { data: previos } = await s.from('index_321').select('sector,tipo,precio_m2').eq('tipo', 'arriendo').lt('periodo', periodo).order('periodo', { ascending: false }).limit(300)
      const conVariacion = filas.map((f) => {
        const ant = (previos || []).find((pv: any) => pv.sector === f.sector)
        return { ...f, variacion_pct: ant ? r2(((f.precio_m2 - Number(ant.precio_m2)) / Number(ant.precio_m2)) * 100) : null }
      })
      await s.from('index_321').upsert(conVariacion, { onConflict: 'periodo,sector,tipo' })
    }
    resultado.arriendos = { guardados: filas.length, zonas: filas.map((f) => `${f.sector}: ${f.precio_m2} USD/m² mes`), descartados }
  }

  return NextResponse.json(resultado)
}
