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
  limite?: number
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

/** Busca predios en el catastro con los filtros de un desarrollador o un corredor. */
export async function buscarPredios(f: FiltroPredios) {
  const where = whereDe(f)
  const capa = CAPAS_MUNICIPIO.predio
  const campos = 'clavcatastral,parroquia,admzonal,nomenclatura,arterrpredio,arterrlote,arconstruccion,frente,valterreno,valconstruccion,valtotal,aivavalor,desteconomico,deraccion,propiedad,denominacion,identificacion,tippropietario'
  const [filas, total] = await Promise.all([
    consultar(capa.url, { where, outFields: campos, resultRecordCount: String(Math.min(200, f.limite || 60)), orderByFields: 'valtotal DESC' }),
    contar(capa.url, where),
  ])
  return {
    total,
    predios: filas.map((a) => {
      const terreno = n(a.arterrpredio) || 0
      const avaluoTerreno = n(a.valterreno) || 0
      return {
        clave_catastral: t(a.clavcatastral),
        parroquia: t(a.parroquia), administracion: t(a.admzonal), direccion: t(a.nomenclatura),
        area_terreno_m2: terreno, area_lote_m2: n(a.arterrlote), area_construccion_m2: n(a.arconstruccion),
        frente_m: n(a.frente),
        avaluo_terreno: n(a.valterreno), avaluo_construccion: n(a.valconstruccion), avaluo_total: n(a.valtotal),
        valor_m2_aiva: n(a.aivavalor),
        // El valor unitario que el Municipio aplicó REALMENTE a este predio. En lotes grandes o
        // rurales baja mucho respecto del AIVA del sector, que es para un lote tipo.
        valor_m2_terreno_municipal: terreno > 0 && avaluoTerreno > 0 ? Number((avaluoTerreno / terreno).toFixed(2)) : null,
        destino: t(a.desteconomico),
        propietario: t(a.denominacion),
        tipo_propietario: t(a.tippropietario),
        ruc: rucEmpresa(a.identificacion, a.tippropietario),
        derechos_y_acciones: String(a.deraccion ?? '').toUpperCase() === 'SI',
        propiedad_horizontal: String(a.propiedad ?? '').toUpperCase() === 'HOR',
      }
    }),
    fuente: { ...capa, consultado_en: new Date().toISOString(), filtro: where },
  }
}

/** Los lotes que el propio Municipio marcó como aptos para reciclaje edificatorio. */
export async function lotesReciclaje(f: { parroquia?: string; terreno_min?: number; limite?: number }) {
  const capa = CAPAS_MUNICIPIO.reciclaje
  const lim = (s: string) => `'${String(s).replace(/'/g, "''").slice(0, 80)}'`
  const c: string[] = ['1=1']
  if (f.parroquia) c.push(`parroquia=${lim(f.parroquia)}`)
  if (f.terreno_min) c.push(`area_terre>=${Number(f.terreno_min)}`)
  const where = c.join(' AND ')
  const [filas, total] = await Promise.all([
    consultar(capa.url, { where, outFields: 'clave_cata,area_terre,propiedad,estado,administ,parroquia,nom_aiva,frente,fondo,tipo', resultRecordCount: String(Math.min(200, f.limite || 60)), orderByFields: 'area_terre DESC' }),
    contar(capa.url, where),
  ])
  return {
    total,
    lotes: filas.map((a) => ({
      clave_catastral: t(a.clave_cata), area_terreno_m2: n(a.area_terre),
      parroquia: t(a.parroquia), administracion: t(a.administ), aiva: t(a.nom_aiva),
      frente_m: n(a.frente), fondo_m: n(a.fondo), tipo: t(a.tipo), estado: t(a.estado),
    })),
    fuente: { ...capa, consultado_en: new Date().toISOString(), filtro: where },
  }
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
