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

  // 3. Precio por m² por sector: investigación web citada + comparables propios.
  if (b.parte === 'sectores' || !b.parte) {
    const sectores: string[] = b.sectores?.length ? b.sectores
      : ['Cumbayá', 'Tumbaco', 'Conocoto', 'Valle de los Chillos', 'Quito norte', 'Quito centro', 'Puembo', 'Calderón']
    const periodo = new Date().toISOString().slice(0, 8) + '01'
    const filas: any[] = []
    for (const sector of sectores.slice(0, 10)) {
      try {
        const { texto } = await buscarWeb(
          `Precio por m² de departamentos y casas en ${sector} (Quito, Ecuador) hoy, en venta y en arriendo.
Devuelve SOLO JSON: {"venta_m2_min":0,"venta_m2_medio":0,"venta_m2_max":0,"arriendo_m2":0,"muestras":0,"comentario":"1 frase"}`,
          { modulo: 'index_sectores', agentId: auth.agent.id, modelo: 'gpt-4.1' },
        )
        const j = JSON.parse((texto.match(/\{[\s\S]*\}/) || ['{}'])[0])
        if (Number(j.venta_m2_medio) > 0) {
          filas.push({ periodo, sector: sector.toLowerCase(), tipo: 'venta', precio_m2: r2(j.venta_m2_medio), muestras: Number(j.muestras) || 0, fuente: 'investigación web' })
          if (Number(j.arriendo_m2) > 0) filas.push({ periodo, sector: sector.toLowerCase(), tipo: 'arriendo', precio_m2: r2(j.arriendo_m2), muestras: Number(j.muestras) || 0, fuente: 'investigación web' })
        }
      } catch { /* sector sin datos: se salta */ }
    }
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

  return NextResponse.json(resultado)
}
