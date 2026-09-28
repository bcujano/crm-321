// D3 · HISTÓRICO DEL SUELO con los puntos de investigación de mercado del Municipio de Quito.
//
// Para fijar cada AIVA, el Municipio investiga precios reales de terrenos y publica esos puntos, con su
// valor por m² de terreno, en capas abiertas de GeoQuito (sin token, sin costo). Hay cinco rondas:
// 2017, 2018-2019, 2020-2021, 2022-2023 y 2024-2025. Juntas dan la serie del precio del suelo que el
// Index no tenía y que no depende de ninguna búsqueda web.
//
// Cómo se calcula (sin IA, reproducible): cada punto se ubica en su parroquia con los polígonos oficiales
// de parroquias del mismo Municipio, y por parroquia y ronda se toma la MEDIANA del valor por m². Los
// valores del Municipio llegan tal cual: no se corrigen, no se topan, no se inflactan.
//
// Límite que se dice en pantalla: cada ronda investigó predios DISTINTOS. La mediana de una parroquia
// compara muestras distintas, no el mismo terreno en el tiempo. Por eso se exige un mínimo de puntos y,
// con pocos, el dato es un indicio.

const BASE = 'https://geoquito.quito.gob.ec/server/rest/services/Hosted'

export const RONDAS_INVESTIGACION = [
  { periodo: '2017', capa: `${BASE}/1_puntos_investig_2017_bienio_2018_2019/FeatureServer/0`, campo: 'valor', bienio: '2018-2019' },
  { periodo: '2018-2019', capa: `${BASE}/2_puntos_investig_2018_2019_bienio_2020_2021/FeatureServer/0`, campo: 'valor', bienio: '2020-2021' },
  { periodo: '2020-2021', capa: `${BASE}/3_puntos_investig_2020_2021_bienio_2022_2023/FeatureServer/0`, campo: 'valor', bienio: '2022-2023' },
  // Esta ronda viene en polígonos (el predio entero): se usa su centro.
  { periodo: '2022-2023', capa: `${BASE}/4_puntos_investig_2022_2023_bienio_2024_2025/FeatureServer/0`, campo: 'valor_mues', bienio: '2024-2025' },
  { periodo: '2024-2025', capa: `${BASE}/puntos_investigacion_2024_2025_p/FeatureServer/0`, campo: 'valor_m2', bienio: '2026-2027' },
] as const

const PARROQUIAS = [
  `${BASE}/mb_poblacion_por_parroquia_urr_v2_082026_WFL1/FeatureServer/0`, // urbanas
  `${BASE}/mb_poblacion_por_parroquia_urr_v2_082026_WFL1/FeatureServer/1`, // rurales
]

/** Mínimo de puntos para que la mediana de una parroquia en una ronda sea una medición y no un indicio. */
export const MIN_PUNTOS_SUELO = 30

export type PuntoSerie = { periodo: string; mediana: number | null; puntos: number }
export type SerieParroquia = { parroquia: string; zonal: string; serie: PuntoSerie[] }
export type HistoricoSuelo = {
  ciudad: PuntoSerie[]
  parroquias: SerieParroquia[]
  fuente: { nombre: string; url: string; consultado_en: string; rondas: { periodo: string; bienio: string; puntos: number; sin_parroquia: number }[] }
}

type Anillo = number[][]
type Poligono = { nombre: string; zonal: string; anillos: Anillo[]; caja: [number, number, number, number] }

async function pedir(capa: string, params: Record<string, string>) {
  const url = new URL(`${capa}/query`)
  for (const [k, v] of Object.entries({ f: 'json', where: '1=1', outSR: '4326', ...params })) url.searchParams.set(k, v)
  // Reintenta: el servidor del Municipio corta consultas seguidas.
  for (let intento = 0; intento < 3; intento++) {
    try {
      const r = await fetch(url.toString(), { signal: AbortSignal.timeout(40000), cache: 'no-store' })
      const d = await r.json()
      if (d?.error) throw new Error(d.error.message || 'Consulta rechazada por el Municipio')
      return d as { features: { attributes: Record<string, unknown>; geometry?: any; centroid?: { x: number; y: number } }[]; exceededTransferLimit?: boolean }
    } catch (e) {
      if (intento === 2) throw e
      await new Promise((ok) => setTimeout(ok, 1500 * (intento + 1)))
    }
  }
  throw new Error('El Municipio no respondió')
}

async function todo(capa: string, params: Record<string, string>) {
  const filas: Awaited<ReturnType<typeof pedir>>['features'] = []
  for (let desde = 0; desde < 50000; desde += 2000) {
    const d = await pedir(capa, { ...params, resultOffset: String(desde), resultRecordCount: '2000', orderByFields: 'fid' })
    filas.push(...(d.features || []))
    if (!d.exceededTransferLimit && (d.features || []).length < 2000) break
  }
  return filas
}

function dentro(x: number, y: number, anillo: Anillo) {
  let c = false
  for (let i = 0, j = anillo.length - 1; i < anillo.length; j = i++) {
    const [xi, yi] = anillo[i], [xj, yj] = anillo[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c
  }
  return c
}

/** Regla par-impar sobre todos los anillos: respeta los huecos de un polígono. */
function enPoligono(x: number, y: number, p: Poligono) {
  const [a, b, c, d] = p.caja
  if (x < a || x > c || y < b || y > d) return false
  let n = 0
  for (const r of p.anillos) if (dentro(x, y, r)) n++
  return n % 2 === 1
}

const mediana = (v: number[]) => {
  if (!v.length) return null
  const o = [...v].sort((a, b) => a - b), m = Math.floor(o.length / 2)
  return o.length % 2 ? o[m] : (o[m - 1] + o[m]) / 2
}
const r2 = (n: number | null) => (n === null ? null : Math.round(n * 100) / 100)

export async function calcularHistoricoSuelo(): Promise<HistoricoSuelo> {
  const poligonos: Poligono[] = []
  for (const capa of PARROQUIAS) {
    const fs = await todo(capa, { outFields: '*', returnGeometry: 'true' })
    for (const f of fs) {
      const anillos: Anillo[] = f.geometry?.rings || []
      if (!anillos.length) continue
      const xs = anillos.flat().map((p) => p[0]), ys = anillos.flat().map((p) => p[1])
      poligonos.push({
        nombre: String(f.attributes.dpa_despar ?? '').trim().toUpperCase(),
        zonal: String(f.attributes.ad_zonal ?? f.attributes.a_zonal ?? '').trim().toUpperCase(),
        anillos, caja: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)],
      })
    }
  }
  if (poligonos.length < 60) throw new Error(`El Municipio devolvió ${poligonos.length} parroquias; se esperaban 65`)

  const valores = new Map<string, Map<string, number[]>>() // parroquia → periodo → valores
  const ciudad = new Map<string, number[]>()
  const rondas: HistoricoSuelo['fuente']['rondas'] = []
  for (const r of RONDAS_INVESTIGACION) {
    const esPoligono = r.periodo === '2022-2023'
    const fs = await todo(r.capa, esPoligono
      ? { outFields: r.campo, returnGeometry: 'false', returnCentroid: 'true' }
      : { outFields: r.campo, returnGeometry: 'true' })
    let fuera = 0, n = 0
    for (const f of fs) {
      const v = Number(f.attributes[r.campo])
      const pt = esPoligono ? f.centroid : f.geometry
      if (!(v > 0) || !pt) continue
      n++
      ciudad.set(r.periodo, [...(ciudad.get(r.periodo) || []), v])
      const p = poligonos.find((q) => enPoligono(pt.x, pt.y, q))
      if (!p) { fuera++; continue }
      const porPeriodo = valores.get(p.nombre) || new Map<string, number[]>()
      porPeriodo.set(r.periodo, [...(porPeriodo.get(r.periodo) || []), v])
      valores.set(p.nombre, porPeriodo)
    }
    rondas.push({ periodo: r.periodo, bienio: r.bienio, puntos: n, sin_parroquia: fuera })
  }

  const zonal = new Map(poligonos.map((p) => [p.nombre, p.zonal]))
  return {
    ciudad: RONDAS_INVESTIGACION.map((r) => {
      const v = ciudad.get(r.periodo) || []
      return { periodo: r.periodo, mediana: r2(mediana(v)), puntos: v.length }
    }),
    parroquias: [...valores.entries()].map(([parroquia, porPeriodo]) => ({
      parroquia, zonal: zonal.get(parroquia) || '',
      serie: RONDAS_INVESTIGACION.map((r) => {
        const v = porPeriodo.get(r.periodo) || []
        return { periodo: r.periodo, mediana: r2(mediana(v)), puntos: v.length }
      }),
    })).sort((a, b) => a.parroquia.localeCompare(b.parroquia)),
    fuente: {
      nombre: 'Municipio de Quito · puntos de investigación de mercado para el AIVA (5 rondas, 2017-2025)',
      url: 'https://geoquito.quito.gob.ec/server/rest/services/Hosted',
      consultado_en: new Date().toISOString(),
      rondas,
    },
  }
}

/**
 * Variación anual compuesta entre la primera y la última ronda con medición (≥ MIN_PUNTOS_SUELO).
 * Los años se toman del final de cada ronda (2017 → 2025 = 8 años). null si no hay dos mediciones
 * separadas por al menos `MIN_ANIOS`: entre dos rondas seguidas, dos muestras distintas de terrenos
 * dan saltos que no son tendencia (San Bartolo salía «+5,5 % al año» comparando solo 2023 con 2025).
 */
export const MIN_ANIOS_SUELO = 4
export function variacionAnual(serie: PuntoSerie[]) {
  const ok = serie.filter((s) => s.mediana !== null && s.puntos >= MIN_PUNTOS_SUELO)
  if (ok.length < 2) return null
  const anio = (p: string) => Number(p.slice(-4))
  const a = ok[0], b = ok[ok.length - 1]
  const anios = anio(b.periodo) - anio(a.periodo)
  if (anios < MIN_ANIOS_SUELO) return null
  return {
    desde: a.periodo, hasta: b.periodo, anios,
    anual_pct: Math.round((Math.pow(b.mediana! / a.mediana!, 1 / anios) - 1) * 1000) / 10,
    total_pct: Math.round((b.mediana! / a.mediana! - 1) * 1000) / 10,
  }
}
