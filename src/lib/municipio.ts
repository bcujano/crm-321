// Herramientas construidas sobre los datos abiertos del Municipio de Quito (GeoQuito, ArcGIS REST).
// Sin token, sin costo y sin scraping: es el servicio REST que el DMQ publica para consulta pública.
//
// LOPDP: se devuelve el NOMBRE del propietario (dato del predio, de base de acceso público, Art. 7.7)
// y el RUC solo cuando es persona jurídica, porque sirve para consultar al SRI. La cédula de una
// persona natural NUNCA sale del servidor.
//
// Frescura: cada respuesta lleva de qué capa salió, su vigencia y cuándo se consultó. Las consultas
// pesadas se cachean 24 h, así ningún dato mostrado tiene más de un día.

const BASE = 'https://geoquito.quito.gob.ec/server/rest/services'

export const CAPAS_MUNICIPIO = {
  predio: { url: `${BASE}/web_reference_dmc/catastro_dmc_view/MapServer/14`, nombre: 'Catastro · Predio regularizado', vigencia: 'viva' },
  aiva_actual: { url: `${BASE}/web_reference_dmc/valoracion_del_suelo/MapServer/0`, nombre: 'Valoración del suelo · AIVA', vigencia: 'bienio 2026-2027' },
  aiva_anterior: { url: `${BASE}/Hosted/ly_AIVAS_2024_2025/FeatureServer/0`, nombre: 'Valoración del suelo · AIVA', vigencia: 'bienio 2024-2025' },
  reciclaje: { url: `${BASE}/Hosted/8369lotes_reciclaje_edif_a_062025/FeatureServer/0`, nombre: 'Lotes aptos para reciclaje edificatorio', vigencia: 'junio 2025' },
  investigacion: { url: `${BASE}/Hosted/puntos_investigacion_2024_2025_p/FeatureServer/0`, nombre: 'Puntos de investigación de mercado', vigencia: '2024-2025' },
  vias: { url: `${BASE}/Hosted/ap030_via_l_shp/FeatureServer/0`, nombre: 'Sistema vial', vigencia: 'vigente' },
  poblacion_urbana: { url: `${BASE}/Hosted/mb_poblacion_por_parroquia_urr_v2_082026_WFL1/FeatureServer/0`, nombre: 'Población por parroquia (urbanas)', vigencia: 'agosto 2026' },
  poblacion_rural: { url: `${BASE}/Hosted/mb_poblacion_por_parroquia_urr_v2_082026_WFL1/FeatureServer/1`, nombre: 'Población por parroquia (rurales)', vigencia: 'agosto 2026' },
} as const

type Attrs = Record<string, unknown>

/** Consulta cruda a una capa. `revalidar` en segundos activa la caché de Vercel. */
export async function consultar(capa: string, params: Record<string, string>, revalidar = 0): Promise<Attrs[]> {
  const url = new URL(`${capa}/query`)
  for (const [k, v] of Object.entries({ returnGeometry: 'false', f: 'json', ...params })) url.searchParams.set(k, v)
  const res = await fetch(url.toString(), {
    signal: AbortSignal.timeout(30000),
    ...(revalidar > 0 ? { next: { revalidate: revalidar } } : { cache: 'no-store' as RequestCache }),
  })
  if (!res.ok) throw new Error(`El servicio del Municipio respondió ${res.status}`)
  const d = await res.json()
  if (d?.error) throw new Error(d.error.message || 'Consulta rechazada por el Municipio')
  return (d.features || []).map((f: { attributes: Attrs }) => f.attributes)
}

/** Trae todas las filas de una capa paginando. Se usa solo para capas de pocos miles de filas. */
async function consultarTodo(capa: string, params: Record<string, string>, revalidar: number, tope = 6000) {
  const filas: Attrs[] = []
  for (let off = 0; off < tope; off += 1000) {
    const p = await consultar(capa, { ...params, resultOffset: String(off), resultRecordCount: '1000' }, revalidar)
    filas.push(...p)
    if (p.length < 1000) break
  }
  return filas
}

export async function contar(capa: string, where: string): Promise<number> {
  const url = new URL(`${capa}/query`)
  url.searchParams.set('where', where)
  url.searchParams.set('returnCountOnly', 'true')
  url.searchParams.set('f', 'json')
  const res = await fetch(url.toString(), { signal: AbortSignal.timeout(30000), cache: 'no-store' })
  const d = await res.json()
  return Number(d?.count) || 0
}

const n = (v: unknown) => { const x = Number(v); return Number.isFinite(x) ? x : null }
const t = (v: unknown) => { const s = String(v ?? '').trim(); return s && s !== 'null' ? s : null }
/**
 * El catastro guarda el identificador de 10 dígitos de la compañía; su RUC es ese número + "001".
 * Solo se construye para personas jurídicas: la cédula de una persona natural nunca sale de aquí.
 */
export const rucEmpresa = (id: unknown, tipo: unknown) => {
  const s = String(id ?? '').trim()
  const esJuridico = /JUR|COMPA|CONSTRUCT|BANCO|COOPERATIVA|INDUSTRIA|RELIGIOSO|MUNICIPAL/i.test(String(tipo ?? ''))
  if (!esJuridico || /^0+$/.test(s)) return null
  if (/^\d{13}$/.test(s) && s.endsWith('001')) return s
  if (/^\d{10}$/.test(s)) return s + '001'
  return null
}

export type FiltroPredios = {
  parroquia?: string; administracion?: string; destino?: string; tipo_propietario?: string
  terreno_min?: number; terreno_max?: number
  construccion_max?: number; avaluo_min?: number; avaluo_max?: number
  solo_sin_construir?: boolean; excluir_derechos_acciones?: boolean
  limite?: number; desde?: number
  /** No devolver el nombre de propietarios personas naturales (se ve aparte, con finalidad registrada). */
  ocultar_personas?: boolean
}

/** Arma el WHERE de ArcGIS. Las comillas simples se escapan para que nadie pueda inyectar. */
function whereDe(f: FiltroPredios) {
  const lim = (s: string) => `'${String(s).replace(/'/g, "''").slice(0, 80)}'`
  const c: string[] = ["estado='ACTIVO'"]
  if (f.parroquia) c.push(`parroquia=${lim(f.parroquia)}`)
  if (f.administracion) c.push(`admzonal=${lim(f.administracion)}`)
  if (f.destino) c.push(`desteconomico=${lim(f.destino)}`)
  if (f.tipo_propietario) c.push(`tippropietario LIKE ${lim('%' + f.tipo_propietario + '%')}`)
  if (f.terreno_min) c.push(`arterrpredio>=${Number(f.terreno_min)}`)
  if (f.terreno_max) c.push(`arterrpredio<=${Number(f.terreno_max)}`)
  if (f.solo_sin_construir) c.push('arconstruccion=0')
  else if (f.construccion_max) c.push(`arconstruccion<=${Number(f.construccion_max)}`)
  if (f.avaluo_min) c.push(`valtotal>=${Number(f.avaluo_min)}`)
  if (f.avaluo_max) c.push(`valtotal<=${Number(f.avaluo_max)}`)
  if (f.excluir_derechos_acciones) c.push("deraccion<>'SI'")
  return c.join(' AND ')
}

const JURIDICO = /JUR|COMPA|CONSTRUCT|BANCO|COOPERATIVA|INDUSTRIA|RELIGIOSO|MUNICIPAL/i
export const esPersonaNatural = (tipo: unknown) => !!String(tipo ?? '').trim() && !JURIDICO.test(String(tipo ?? ''))

const CAMPOS_PREDIO = 'clavcatastral,parroquia,admzonal,nomenclatura,arterrpredio,arterrlote,arconstruccion,frente,valterreno,valconstruccion,valtotal,aivavalor,desteconomico,deraccion,propiedad,denominacion,identificacion,tippropietario'

function filaPredio(a: Attrs, ocultar = false) {
  const terreno = n(a.arterrpredio) || 0, avaluoTerreno = n(a.valterreno) || 0, aiva = n(a.aivavalor), tipo = t(a.tippropietario)
  const oculto = ocultar && esPersonaNatural(tipo)
  return {
    clave_catastral: t(a.clavcatastral),
    parroquia: t(a.parroquia), administracion: t(a.admzonal), direccion: t(a.nomenclatura),
    area_terreno_m2: terreno, area_lote_m2: n(a.arterrlote), area_construccion_m2: n(a.arconstruccion),
    frente_m: n(a.frente),
    avaluo_terreno: n(a.valterreno), avaluo_construccion: n(a.valconstruccion), avaluo_total: n(a.valtotal),
    valor_m2_aiva: aiva,
    // Referencia OFICIAL del suelo: el valor unitario AIVA del sector por el área del terreno. No es el precio de mercado (eso lo da un avalúo con comparables).
    valor_referencial_aiva: aiva && terreno ? Math.round(aiva * terreno) : null,
    // El valor unitario que el Municipio aplicó REALMENTE a este predio. En lotes grandes o rurales baja mucho respecto del AIVA del sector.
    valor_m2_terreno_municipal: terreno > 0 && avaluoTerreno > 0 ? Number((avaluoTerreno / terreno).toFixed(2)) : null,
    destino: t(a.desteconomico),
    propietario: oculto ? null : t(a.denominacion),
    propietario_oculto: oculto,
    tipo_propietario: tipo,
    ruc: rucEmpresa(a.identificacion, a.tippropietario),
    derechos_y_acciones: String(a.deraccion ?? '').toUpperCase() === 'SI',
    propiedad_horizontal: String(a.propiedad ?? '').toUpperCase() === 'HOR',
  }
}

/** Varios predios del catastro por clave (para completar el reciclaje con avalúo y propietario). */
export async function prediosPorClaves(claves: string[], ocultar = true) {
  const ok = [...new Set(claves.map((c) => c.replace(/\D/g, '')).filter((c) => c.length >= 8 && c.length <= 14))].slice(0, 220)
  if (!ok.length) return new Map<string, ReturnType<typeof filaPredio>>()
  const filas = await consultar(CAPAS_MUNICIPIO.predio.url, { where: `clavcatastral IN (${ok.map((c) => `'${c}'`).join(',')})`, outFields: CAMPOS_PREDIO, resultRecordCount: '300' })
  return new Map(filas.map((a) => { const f = filaPredio(a, ocultar); return [f.clave_catastral || '', f] as const }))
}

/** El nombre del propietario de UN predio (para cuando la persona lo pide con su finalidad registrada). */
export async function propietarioDe(clave: string) {
  const c = clave.replace(/\D/g, '')
  if (c.length < 8 || c.length > 14) return null
  const [a] = await consultar(CAPAS_MUNICIPIO.predio.url, { where: `clavcatastral='${c}'`, outFields: 'clavcatastral,denominacion,tippropietario', resultRecordCount: '1' })
  return a ? { propietario: t(a.denominacion), tipo_propietario: t(a.tippropietario) } : null
}

/** Busca predios en el catastro con los filtros de un desarrollador o un corredor. */
export async function buscarPredios(f: FiltroPredios) {
  const where = whereDe(f)
  const capa = CAPAS_MUNICIPIO.predio
  const campos = CAMPOS_PREDIO
  const [filas, total] = await Promise.all([
    consultar(capa.url, {
      where, outFields: campos, orderByFields: 'valtotal DESC',
      resultRecordCount: String(Math.min(1000, f.limite || 100)), resultOffset: String(Math.max(0, f.desde || 0)),
    }),
    contar(capa.url, where),
  ])
  return {
    total, desde: Math.max(0, f.desde || 0),
    predios: filas.map((a) => filaPredio(a, !!f.ocultar_personas)),
    fuente: { ...capa, consultado_en: new Date().toISOString(), filtro: where },
  }
}

/** Los lotes que el propio Municipio marcó como aptos para reciclaje edificatorio. */
export async function lotesReciclaje(f: { parroquia?: string; administracion?: string; tipo?: string; aiva?: string; solo_uniprop?: boolean; terreno_min?: number; terreno_max?: number; frente_min?: number; fondo_min?: number; limite?: number; desde?: number }) {
  const capa = CAPAS_MUNICIPIO.reciclaje
  const lim = (s: string) => `'${String(s).replace(/'/g, "''").slice(0, 80)}'`
  const c: string[] = ['1=1']
  if (f.parroquia) c.push(`parroquia=${lim(f.parroquia)}`)
  if (f.administracion) c.push(`administ=${lim(f.administracion)}`)
  // Propiedad horizontal = el lote ya está dividido en unidades (casi siempre un edificio ya construido): se excluye por defecto desde la pantalla.
  if (f.solo_uniprop) c.push("propiedad='UNIPROPIEDAD'")
  if (f.tipo) c.push(`tipo=${lim(f.tipo)}`)
  if (f.aiva) c.push(`UPPER(nom_aiva) LIKE ${lim('%' + String(f.aiva).toUpperCase() + '%')}`)
  if (f.terreno_min) c.push(`area_terre>=${Number(f.terreno_min)}`)
  if (f.terreno_max) c.push(`area_terre<=${Number(f.terreno_max)}`)
  if (f.frente_min) c.push(`frente>=${Number(f.frente_min)}`)
  if (f.fondo_min) c.push(`fondo>=${Number(f.fondo_min)}`)
  const where = c.join(' AND ')
  const [filas, total] = await Promise.all([
    consultar(capa.url, {
      where, outFields: 'clave_cata,area_terre,propiedad,estado,administ,parroquia,nom_aiva,frente,fondo,tipo',
      orderByFields: 'area_terre DESC', resultRecordCount: String(Math.min(1000, f.limite || 100)), resultOffset: String(Math.max(0, f.desde || 0)),
    }),
    contar(capa.url, where),
  ])
  const catastro = await prediosPorClaves(filas.map((a) => String(a.clave_cata ?? '')), true).catch(() => new Map<string, ReturnType<typeof filaPredio>>())
  return {
    total, desde: Math.max(0, f.desde || 0),
    lotes: filas.map((a) => {
      const clave = t(a.clave_cata) || ''
      const p = catastro.get(clave.replace(/\D/g, '')) || catastro.get(clave)
      return {
        clave_catastral: clave, area_terreno_m2: n(a.area_terre),
        parroquia: t(a.parroquia), administracion: t(a.administ), aiva: t(a.nom_aiva),
        frente_m: n(a.frente), fondo_m: n(a.fondo), tipo: t(a.tipo), estado: t(a.estado),
        // Lo que el catastro dice del mismo predio: avalúo, valor referencial del suelo, destino y dueño (las personas naturales, ocultas).
        direccion: p?.direccion ?? null, area_construccion_m2: p?.area_construccion_m2 ?? null,
        avaluo_total: p?.avaluo_total ?? null, avaluo_terreno: p?.avaluo_terreno ?? null, avaluo_construccion: p?.avaluo_construccion ?? null,
        valor_m2_aiva: p?.valor_m2_aiva ?? null, valor_referencial_aiva: p?.valor_referencial_aiva ?? (p?.valor_m2_aiva && n(a.area_terre) ? Math.round(p.valor_m2_aiva * (n(a.area_terre) || 0)) : null),
        valor_m2_terreno_municipal: p?.valor_m2_terreno_municipal ?? null, destino: p?.destino ?? null,
        propietario: p?.propietario ?? null, propietario_oculto: p?.propietario_oculto ?? false, tipo_propietario: p?.tipo_propietario ?? null, ruc: p?.ruc ?? null,
        derechos_y_acciones: p?.derechos_y_acciones ?? false, propiedad_horizontal: /HORIZONTAL/i.test(t(a.propiedad) || '') || (p?.propiedad_horizontal ?? false),
        // Qué tanto está construido hoy (catastro vivo) sobre el lote: la capa de reciclaje es de junio 2025 y puede haber edificios ya levantados desde entonces.
        coef_construido: p?.area_construccion_m2 != null && n(a.area_terre) ? Number((p.area_construccion_m2 / (n(a.area_terre) || 1)).toFixed(2)) : null,
      }
    }),
    fuente: { ...capa, consultado_en: new Date().toISOString(), filtro: where },
  }
}

/**
 * Ubica un predio por número de predio o por clave catastral, y devuelve su punto.
 * El "número de predio" es el que sale en la carta del impuesto; la "clave catastral" es el código
 * largo del plano. Byron usa los dos, así que se aceptan ambos.
 */
export async function ubicarPredio(valor: string) {
  const v = String(valor).replace(/\D/g, '')
  if (!v) return null
  const campo = v.length >= 9 ? 'clavcatastral' : 'predio'
  const where = campo === 'clavcatastral' ? `clavcatastral='${v}'` : `predio=${Number(v)}`
  const url = `${CAPAS_MUNICIPIO.predio.url}/query?where=${encodeURIComponent(where)}&outFields=clavcatastral,predio,parroquia,nomenclatura&returnGeometry=true&outSR=4326&resultRecordCount=1&f=json`
  const d = await fetch(url, { signal: AbortSignal.timeout(30000), cache: 'no-store' }).then((r) => r.json()).catch(() => null)
  const f = d?.features?.[0]
  if (f) return puntoDe(f, where)
  {
    // Si buscó por uno y no está, se intenta con el otro campo antes de rendirse.
    const otro = campo === 'clavcatastral' ? `predio=${Number(v)}` : `clavcatastral='${v}'`
    const d2 = await fetch(`${CAPAS_MUNICIPIO.predio.url}/query?where=${encodeURIComponent(otro)}&outFields=clavcatastral,predio,parroquia,nomenclatura&returnGeometry=true&outSR=4326&resultRecordCount=1&f=json`, { signal: AbortSignal.timeout(30000), cache: 'no-store' })
      .then((r) => r.json()).catch(() => null)
    const f2 = d2?.features?.[0]
    if (!f2) return null
    return puntoDe(f2, otro)
  }
}

/**
 * `criterio` es el WHERE exacto con el que se hallo el predio. Hace falta porque la clave catastral
 * NO es unica: hay predios distintos que la comparten (copropiedad sin division material). Si luego
 * se relee la ficha por clave, puede salir el hermano equivocado.
 */
function puntoDe(f: { attributes: Attrs; geometry?: { rings?: number[][][] } }, criterio: string) {
  const anillo = f.geometry?.rings?.[0]
  if (!anillo?.length) return null
  const lon = anillo.reduce((s, c) => s + c[0], 0) / anillo.length
  const lat = anillo.reduce((s, c) => s + c[1], 0) / anillo.length
  const a = f.attributes
  return {
    lat, lon,
    // El contorno real del lote, para dibujarlo en el mapa. Es lo que deja ver de un vistazo si el
    // punto cayó en el predio correcto: el centro de un lote irregular cae dentro del vecino.
    poligono: anillo.map(([x, y]) => ({ lat: y, lng: x })),
    etiqueta: `Predio ${a.predio ?? ''} · clave ${a.clavcatastral ?? ''}${a.parroquia ? ' · ' + a.parroquia : ''}${a.nomenclatura ? ' · ' + a.nomenclatura : ''}`,
    clave_catastral: String(a.clavcatastral ?? ''),
    numero_predio: a.predio ? String(Math.round(Number(a.predio))) : '',
    criterio,
  }
}

/** Quita tildes para poder comparar nombres de calle escritos de cualquier forma. */
const sinTildes = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase()

/**
 * Busca una dirección por el nombre de la calle en el sistema vial del Municipio.
 * Nominatim casi nunca conoce las direcciones de Quito; el callejero municipal sí.
 * Devuelve los tramos encontrados para que el usuario elija el suyo.
 */
export async function buscarCalle(texto: string) {
  // Se queda con las palabras que pueden ser nombre de calle: nada de números ni conectores.
  const basura = new Set(['Y', 'DE', 'DEL', 'LA', 'EL', 'LOS', 'LAS', 'CALLE', 'AV', 'AVENIDA', 'PSJE', 'PASAJE', 'N', 'S', 'E', 'OE'])
  const palabras = sinTildes(texto).replace(/[^A-Z0-9 ]/g, ' ').split(/\s+/)
    .filter((p) => p.length >= 4 && !/\d/.test(p) && !basura.has(p))
  if (!palabras.length) return []
  const termino = palabras[0].replace(/'/g, '')
  const url = `${CAPAS_MUNICIPIO.vias.url}/query?where=${encodeURIComponent(`UPPER(nam) LIKE '%${termino}%'`)}&outFields=nam,na2,typ&returnGeometry=true&outSR=4326&resultRecordCount=40&f=json`
  const d = await fetch(url, { signal: AbortSignal.timeout(30000), cache: 'no-store' }).then((r) => r.json()).catch(() => null)
  const vistos = new Set<string>()
  return (d?.features || []).flatMap((f: { attributes: Attrs; geometry?: { paths?: number[][][] } }) => {
    const p = f.geometry?.paths?.[0]
    if (!p?.length) return []
    const medio = p[Math.floor(p.length / 2)]
    const nombre = String(f.attributes.nam ?? '').trim()
    const clave = `${nombre}|${medio[0].toFixed(3)}|${medio[1].toFixed(3)}`
    if (vistos.has(clave)) return []
    vistos.add(clave)
    return [{ nombre, tipo: t(f.attributes.typ), lat: medio[1], lon: medio[0] }]
  }).slice(0, 10)
}

const mediana = (v: number[]) => { const o = [...v].sort((a, b) => a - b); return o.length ? o[Math.floor(o.length / 2)] : 0 }

/**
 * Mapa de valores del suelo: mediana por parroquia y por administración zonal, comparando
 * el bienio vigente contra el anterior. Es la variación OFICIAL del precio del suelo.
 * Se cachea 24 h: la fuente cambia una vez cada dos años, pero así nunca queda obsoleta.
 */
export async function mapaSuelo() {
  const campos = 'administ,parroquia,valor_m2'
  const [actual, anterior] = await Promise.all([
    consultarTodo(CAPAS_MUNICIPIO.aiva_actual.url, { where: 'valor_m2>0', outFields: campos }, 86400),
    consultarTodo(CAPAS_MUNICIPIO.aiva_anterior.url, { where: 'valor_m2>0', outFields: campos }, 86400),
  ])
  const agrupar = (filas: Attrs[], clave: 'administ' | 'parroquia') => {
    const g = new Map<string, number[]>()
    for (const a of filas) {
      const k = String(a[clave] ?? '').trim().toUpperCase()
      const v = Number(a.valor_m2)
      if (!k || !(v > 0)) continue
      g.set(k, [...(g.get(k) || []), v])
    }
    return g
  }
  const armar = (clave: 'administ' | 'parroquia', minimo: number) => {
    const a = agrupar(actual, clave), b = agrupar(anterior, clave)
    return [...a.entries()]
      .filter(([, v]) => v.length >= minimo)
      .map(([nombre, v]) => {
        const hoy = mediana(v), antes = b.has(nombre) ? mediana(b.get(nombre)!) : null
        return {
          nombre, aivas: v.length,
          valor_m2: Math.round(hoy),
          valor_m2_anterior: antes ? Math.round(antes) : null,
          variacion_pct: antes ? Number(((hoy / antes - 1) * 100).toFixed(1)) : null,
          minimo: Math.round(Math.min(...v)), maximo: Math.round(Math.max(...v)),
        }
      })
      .sort((x, y) => y.valor_m2 - x.valor_m2)
  }
  const parroquias = armar('parroquia', 3)
  const conVar = parroquias.filter((p) => p.variacion_pct !== null)
  return {
    zonales: armar('administ', 3),
    parroquias,
    resumen: {
      aivas_vigentes: actual.length, aivas_anteriores: anterior.length,
      parroquias_comparables: conVar.length,
      suben: conVar.filter((p) => (p.variacion_pct || 0) > 0.5).length,
      bajan: conVar.filter((p) => (p.variacion_pct || 0) < -0.5).length,
      valor_m2_ciudad: Math.round(mediana(actual.map((a) => Number(a.valor_m2)).filter((v) => v > 0))),
    },
    fuente: {
      nombre: `${CAPAS_MUNICIPIO.aiva_actual.nombre} · ${CAPAS_MUNICIPIO.aiva_actual.vigencia} contra ${CAPAS_MUNICIPIO.aiva_anterior.vigencia}`,
      url: 'https://geoquito.quito.gob.ec/server/rest/services',
      vigencia: CAPAS_MUNICIPIO.aiva_actual.vigencia,
      consultado_en: new Date().toISOString(),
    },
  }
}

/** Lista de parroquias con dato, para los desplegables. Cacheada 24 h. */
export async function parroquias() {
  const filas = await consultar(CAPAS_MUNICIPIO.aiva_actual.url, { where: 'valor_m2>0', outFields: 'parroquia,administ', returnDistinctValues: 'true' }, 86400)
  const p = [...new Set(filas.map((a) => String(a.parroquia ?? '').trim().toUpperCase()).filter(Boolean))].sort()
  const z = [...new Set(filas.map((a) => String(a.administ ?? '').trim().toUpperCase()).filter(Boolean))].sort()
  return { parroquias: p, zonales: z }
}

/**
 * SRI: consulta pública de contribuyente. Convierte el RUC del propietario en datos de contacto
 * profesional: razón social, estado, actividad, representante legal y direcciones.
 * Gratis y sin clave. Solo se usa con personas jurídicas.
 */
export async function consultarSRI(ruc: string) {
  if (!/^\d{13}$/.test(ruc)) throw new Error('El RUC debe tener 13 dígitos.')
  const cab = { 'User-Agent': 'CRM321/1.0', Accept: 'application/json' }
  const [datos, establecimientos] = await Promise.all([
    fetch(`https://srienlinea.sri.gob.ec/sri-catastro-sujeto-servicio-internet/rest/ConsolidadoContribuyente/obtenerPorNumerosRuc?&ruc=${ruc}`, { headers: cab, signal: AbortSignal.timeout(30000), cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null)).catch(() => null),
    fetch(`https://srienlinea.sri.gob.ec/sri-catastro-sujeto-servicio-internet/rest/Establecimiento/consultarPorNumeroRuc?numeroRuc=${ruc}`, { headers: cab, signal: AbortSignal.timeout(30000), cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null)).catch(() => null),
  ])
  const d = Array.isArray(datos) ? datos[0] : null
  if (!d) return null
  return {
    ruc, razon_social: d.razonSocial, estado: d.estadoContribuyenteRuc,
    actividad: d.actividadEconomicaPrincipal, tipo: d.tipoContribuyente, regimen: d.regimen,
    obligado_contabilidad: d.obligadoLlevarContabilidad, contribuyente_especial: d.contribuyenteEspecial,
    fantasma: d.contribuyenteFantasma, inicio_actividades: d.informacionFechasContribuyente?.fechaInicioActividades?.slice(0, 10) || null,
    representantes: (d.representantesLegales || []).map((r: { nombre: string }) => r.nombre),
    establecimientos: (Array.isArray(establecimientos) ? establecimientos : [])
      .filter((e: { estado: string }) => e.estado === 'ABIERTO')
      .slice(0, 12)
      .map((e: { nombreFantasiaComercial: string; direccionCompleta: string; matriz: string }) => ({
        nombre: e.nombreFantasiaComercial, direccion: e.direccionCompleta, matriz: e.matriz === 'SI',
      })),
    fuente: { nombre: 'SRI · consulta pública de contribuyente', url: 'https://srienlinea.sri.gob.ec', consultado_en: new Date().toISOString() },
  }
}
