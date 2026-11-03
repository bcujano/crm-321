// Normativa municipal del predio desde la API abierta del Municipio de Quito (ArcGIS REST, sin token).
// Fuente oficial: https://geoquito.quito.gob.ec/server/rest/services
// No es scraping: es el servicio REST publicado por el DMQ para consulta pública.
//
// De aquí salen los datos que el avalúo profesional exige y que antes se escribían a mano:
// zonificación, COS en planta baja, COS total (CUS), número de pisos, altura máxima, retiros,
// lote y frente mínimos, uso principal, tratamiento urbanístico, riesgos y el valor del suelo
// que el propio Municipio asigna a la zona (AIVA del bienio vigente).
//
// LOPDP: la capa catastral es de acceso público (LOPDP Art. 7.7), así que la ficha trae el NOMBRE del titular, pero la CÉDULA de una
// persona natural nunca sale del servidor (de una compañía sí: el RUC es público). Ver `fichaCatastral`. Si el producto se vende a terceros,
// decidir si el nombre de personas naturales debe mostrarse (decisión pendiente de Byron).


const BASE = 'https://geoquito.quito.gob.ec/server/rest/services'
const CAPAS = {
  zonificacion: `${BASE}/web_reference_dmot/plan_de_uso_y_ocupacion_del_suelo/MapServer/0`,
  edificabilidad: `${BASE}/web_reference_dmot/plan_de_uso_y_gestion_del_suelo_2024/MapServer/60`,
  clasificacion: `${BASE}/web_reference_dmot/plan_de_uso_y_gestion_del_suelo_2024/MapServer/55`,
  aiva: `${BASE}/web_reference_dmc/valoracion_del_suelo/MapServer/0`,
  predio: `${BASE}/web_reference_dmc/catastro_dmc_view/MapServer/14`,
  riesgo_masa: `${BASE}/web_reference_dmot/plan_de_uso_y_gestion_del_suelo_2024/MapServer/18`,
  riesgo_inundacion: `${BASE}/web_reference_dmot/plan_de_uso_y_gestion_del_suelo_2024/MapServer/19`,
  riesgo_volcan: `${BASE}/web_reference_dmot/plan_de_uso_y_gestion_del_suelo_2024/MapServer/22`,
} as const

// Un campo vacío es «sin dato» (null), nunca 0: Number(null) es 0 y producía «0 pisos» o «0 m» donde el Municipio no publicó nada.
const n = (v: unknown) => { if (v === null || v === undefined || String(v).trim() === '') return null; const x = Number(v); return Number.isFinite(x) ? x : null }
const txt = (v: unknown) => { const s = String(v ?? '').trim(); return s && s !== 'N/D' && s !== 'N/A' && s !== 'No aplica' ? s : null }

/**
 * Lee un COS (coeficiente de ocupación del suelo) **tal como lo publica el Municipio**.
 *
 * Las dos capas lo dan en PORCENTAJE y como texto: el PUOS `cos_pb="25"`, `cos_tot="300"`; el PUGS
 * 2024 `cos_pb_ba="40"`, `cos_pb_gm="40"`. **No se multiplica ni se convierte nada.** El bug del
 * 2026-09-26 fue justamente eso: el respaldo del PUGS se multiplicaba por 100 y el Parque La Carolina
 * salía con COS PB 1000 %, y el predio de un avalúo firmado con COS PB 5000 % donde el Municipio dice 50 %.
 *
 * Cuando el valor no es un número — "V" (variable, lo fija el IRM), "sd" (sin dato), "No aplica" —
 * se devuelve null y el literal se conserva aparte, para mostrarlo en pantalla. **No se descarta ni se
 * corrige ningún valor numérico**, por alto que parezca: si el Municipio lo publica, llega al CRM.
 */
const cosPct = (v: unknown) => { const x = Number(String(v ?? '').trim()); return Number.isFinite(x) && x > 0 ? x : null }
/** El literal del Municipio cuando no es numérico ("V", "sd", "No aplica"), para poder decirlo en pantalla. */
const cosCrudo = (v: unknown) => { const t = String(v ?? '').trim(); return t && !Number.isFinite(Number(t)) ? t : null }

/**
 * ¿El campo `arterrpredio` viene **sin el punto decimal**?
 *
 * Pasa en algunos predios: el Parque La Carolina lo publica como 58.816.412 cuando `arterrlote` dice
 * 588.164,12 y `arterrgraf`, 612.453,79. Es exactamente cien veces el valor real.
 *
 * **La prueba tiene que ser estricta.** Basta con que el valor dividido para cien coincida con el
 * testigo dentro del 2 %. Con una prueba floja se acusaba de «punto decimal» a predios donde los dos
 * campos simplemente miden cosas distintas — en propiedad horizontal, `arterrpredio` suele ser el lote
 * global del conjunto — y el aviso afirmaba una causa falsa. Si no es un desfase de escala, se dice
 * que los campos no coinciden y se deja ahí, sin inventar el porqué.
 *
 * **Nunca se corrige el valor: el dato del Municipio llega al CRM tal cual.** Los cálculos usan el
 * área de lote y la gráfica, que son las que el propio Municipio saca del polígono.
 */
const compararAreas = (escritura: number | null, lote: number | null, grafica: number | null) => {
  const testigo = lote ?? grafica
  if (escritura === null || !testigo || testigo <= 0) return { desfasada: false, discrepa: false }
  if (Math.abs(escritura / 100 - testigo) <= testigo * 0.02) return { desfasada: true, discrepa: true }
  // Un 5 % de diferencia entre escritura y levantamiento es normal y no vale la pena avisarlo.
  return { desfasada: false, discrepa: Math.abs(escritura - testigo) > testigo * 0.05 }
}

/** Consulta una capa por punto. Devuelve los atributos del primer polígono que lo contiene. */
async function porPunto(capa: string, lat: number, lon: number): Promise<Record<string, unknown> | null> {
  const url = new URL(`${capa}/query`)
  url.searchParams.set('geometry', `${lon},${lat}`)
  url.searchParams.set('geometryType', 'esriGeometryPoint')
  url.searchParams.set('inSR', '4326')
  url.searchParams.set('spatialRel', 'esriSpatialRelIntersects')
  url.searchParams.set('outFields', '*')
  url.searchParams.set('returnGeometry', 'false')
  url.searchParams.set('f', 'json')
  const res = await fetch(url.toString(), { signal: AbortSignal.timeout(25000), cache: 'no-store' })
  if (!res.ok) throw new Error(`geoquito ${res.status}`)
  const d = await res.json()
  return d?.features?.[0]?.attributes ?? null
}

/**
 * Los retiros vienen codificados en un solo campo (`retiro_flp`): un dígito por retiro, en metros.
 * "533" = frontal 5, lateral 3, posterior 3. "5335" = frontal 5, lateral 3, lateral 3, posterior 5.
 * Si el código no calza con ningún patrón conocido, se devuelve el texto crudo y no se inventa nada.
 */
export function leerRetiros(codigo: unknown) {
  const s = String(codigo ?? '').trim()
  if (!/^\d{3,4}$/.test(s)) return { crudo: s || null, frontal: null, lateral: null, posterior: null }
  const d = s.split('').map(Number)
  return d.length === 3
    ? { crudo: s, frontal: d[0], lateral: d[1], posterior: d[2] }
    : { crudo: s, frontal: d[0], lateral: d[1], posterior: d[3] }
}

/**
 * Arma la ficha catastral a partir de una fila del catastro. Está aparte para poder rehacerla con
 * el predio EXACTO cuando se buscó por clave o por número: el centro de un lote irregular a veces
 * cae dentro del vecino, y entonces la consulta por punto trae la ficha equivocada.
 */
export function fichaCatastral(pre: Record<string, unknown> | null, opciones: { verTitularNatural?: boolean } = {}) {
  if (!pre) return null
  const esNatural = String(pre.tippropietario ?? '').toUpperCase() === 'NATURAL'
  return {
    clave_catastral: txt(pre.clavcatastral),
    numero_predio: n(pre.predio),
    parroquia: txt(pre.parroquia),
    area_terreno_escritura_m2: n(pre.arterrpredio),
    area_terreno_lote_m2: n(pre.arterrlote),
    area_terreno_grafica_m2: n(pre.arterrgraf),
    // El Municipio publica este campo sin punto decimal en algunos predios. No se corrige: se avisa.
    ...compararAreas(n(pre.arterrpredio), n(pre.arterrlote), n(pre.arterrgraf)),
    // Titular del dominio. El catastro es una **base de acceso público** (LOPDP Art. 7.7), así que el
    // nombre puede mostrarse: es lo primero que necesita saber un consultor frente a un lote.
    // La **cédula de una persona natural NUNCA sale del servidor**; de una compañía sí, porque el RUC
    // es público y es lo que encadena con el SRI.
    // El nombre de una persona NATURAL solo sale para quien tiene permiso (el dueño del sistema); las empresas que lo usan no lo reciben.
    propietario: txt(pre.denominacion) ? {
      nombre: esNatural && !opciones.verTitularNatural ? null : txt(pre.denominacion),
      oculto: esNatural && !opciones.verTitularNatural,
      tipo: esNatural ? 'natural' as const : 'juridica' as const,
      identificacion: esNatural ? null : txt(pre.identificacion),
      total_propietarios: n(pre.numtotalpropietarios),
    } : null,
    area_construccion_m2: n(pre.arconstruccion),
    frente_m: n(pre.frente),
    nomenclatura: txt(pre.nomenclatura),
    destino_economico: txt(pre.desteconomico),
    // "Derechos y acciones": el predio está en copropiedad sin división material.
    derechos_y_acciones: String(pre.deraccion ?? '').toUpperCase() === 'SI',
    // null = el catastro no trae el dato (antes se afirmaba propiedad horizontal si el campo faltaba).
    regimen_propiedad_horizontal: String(pre.propiedad ?? '').trim() === '' ? null : String(pre.propiedad).trim().toUpperCase() !== 'UNI',
    avaluo_municipal: {
      terreno: n(pre.valterreno), construccion: n(pre.valconstruccion),
      adicionales: n(pre.valadicionales), total: n(pre.valtotal),
      valor_m2_aiva: n(pre.aivavalor),
      // Norma SB, Anexo 1 num. 2.2: el catastral solo puede usarse como dato informativo.
      uso: 'informativo',
    },
  }
}

export type NormativaPredio = Awaited<ReturnType<typeof normativaPredio>>

/**
 * Trae toda la normativa y los datos municipales del predio en una sola llamada.
 * Costo: $0 (API abierta del DMQ). Si una capa falla, las demás igual responden.
 */
export async function normativaPredio(lat: number, lon: number, opciones: { verTitularNatural?: boolean } = {}) {
  // El servidor del Municipio a veces corta una consulta cuando llegan varias a la vez.
  // Un reintento evita que el informe salga sin AIVA o sin catastro por un fallo pasajero.
  const pedir = async (capa: string) => {
    for (let intento = 0; intento < 2; intento++) {
      try { return await porPunto(capa, lat, lon) } catch { await new Promise((r) => setTimeout(r, 600)) }
    }
    return null
  }
  const [zon, edi, cla, aiva, pre, rMasa, rInun, rVolc] = await Promise.all([
    pedir(CAPAS.zonificacion), pedir(CAPAS.edificabilidad), pedir(CAPAS.clasificacion),
    pedir(CAPAS.aiva), pedir(CAPAS.predio),
    pedir(CAPAS.riesgo_masa), pedir(CAPAS.riesgo_inundacion), pedir(CAPAS.riesgo_volcan),
  ])

  // Ambas capas dan el COS en PORCENTAJE. El PUGS no se multiplica por 100: eso era el bug.
  // Ambas capas dan el COS en PORCENTAJE y como texto. No se multiplica ni se topa nada.
  const cos_pb = cosPct(zon?.cos_pb) ?? cosPct(edi?.cos_pb_ba)
  const cos_total = cosPct(zon?.cos_tot)
  const cos_pb_crudo = cosCrudo(zon?.cos_pb) ?? cosCrudo(edi?.cos_pb_ba)
  const cos_total_crudo = cosCrudo(zon?.cos_tot)
  // "V" = variable: la ordenanza no lo fija y lo manda al IRM. Hay que decirlo, no inventar un número.
  const cos_variable = cos_pb_crudo === 'V' || cos_total_crudo === 'V'
  const pisos = n(zon?.pisos) ?? n(edi?.pisos_ba)
  const retiros = leerRetiros(zon?.retiro_flp)

  return {
    consultado_en: new Date().toISOString(),
    punto: { lat, lon },
    fuente: {
      nombre: 'Municipio del Distrito Metropolitano de Quito · GeoQuito (ArcGIS REST público)',
      url: 'https://geoquito.quito.gob.ec/server/rest/services',
      capas: ['PUOS Zonificación', 'PUGS 2024 Uso de suelo y edificabilidad', 'Valoración del suelo (AIVA)', 'Catastro · Predio regularizado'],
    },
    // Lo que manda la ordenanza sobre lo que se puede construir.
    zonificacion: {
      codigo: txt(zon?.zoni), codigo_corto: txt(zon?.cod_zoni),
      clasificacion: txt(zon?.clasifica) || txt(cla?.clasifica) || txt(edi?.clasifica),
      subclasificacion: txt(edi?.subclasif),
      uso_general: txt(zon?.uso_gral), uso_principal: txt(edi?.uso_prin),
      tratamiento: txt(edi?.tratamient), pit: txt(edi?.cod_pit),
      administracion_zonal: txt(edi?.adm_zonal) || txt(pre?.admzonal),
      forma_ocupacion: txt(zon?.ocupacion) || txt(edi?.ocupa_ba),
      cos_pb_pct: cos_pb, cos_total_pct: cos_total, cos_pb_crudo, cos_total_crudo, cos_variable,
      pisos_maximos: pisos, altura_maxima_m: n(zon?.altu_max),
      lote_minimo_m2: n(zon?.lote_min) ?? n(edi?.lot_min_ba),
      frente_minimo_m: n(zon?.frent_min),
      distancia_entre_bloques_m: n(zon?.dist_bloq),
      retiros,
      // Edificabilidad máxima del PUGS 2024 (venta de edificabilidad / incremento de pisos).
      maxima_pugs: txt(edi?.edifi_gm) ? {
        codigo: txt(edi?.edifi_gm), pisos: n(edi?.pisos_gm),
        // Es el COS en PLANTA BAJA del escenario de máximos. La capa PUGS no publica COS total.
        cos_pb_pct: cosPct(edi?.cos_pb_gm),
        lote_minimo_m2: n(edi?.lot_min_gm),
      } : null,
      nota_irm: txt(edi?.nota_irm),
    },
    // Lo que el propio Municipio dice que vale el suelo en esa zona (bienio vigente).
    valoracion_municipal: aiva ? {
      aiva: txt(aiva.nom_aiva), codigo_aiva: txt(aiva.cod_aiva),
      parroquia: txt(aiva.parroquia), administracion: txt(aiva.administ), tipo: txt(aiva.tipo),
      valor_m2_suelo: n(aiva.valor_m2),
      lote_tipo: { frente_m: n(aiva.frente), fondo_m: n(aiva.fondo), area_m2: n(aiva.tamano) },
      bienio: '2026-2027',
    } : null,
    // Ficha catastral del bien. Sin ningún dato del propietario (LOPDP).
    catastro: fichaCatastral(pre, opciones),
    // El Municipio publica el GRADO de cada amenaza; se reporta el grado, no una frase genérica.
    riesgos: [
      rMasa ? `Susceptibilidad a movimientos en masa: nivel ${txt(rMasa.nvl_dazmm) || 'registrado'}` : null,
      rInun ? `Susceptibilidad a inundaciones: nivel ${txt(rInun.nvl_dazin) || 'registrado'}` : null,
      rVolc ? `Amenaza por flujos volcánicos${txt(rVolc.nam) ? ` (${txt(rVolc.nam)})` : ''}: nivel ${txt(rVolc.nvl_dazvo) || 'registrado'}` : null,
    ].filter(Boolean) as string[],
    cobertura: { zonificacion: !!zon, edificabilidad: !!edi, valoracion: !!aiva, catastro: !!pre },
  }
}

/** Área máxima construible según COS. Alimenta el método residual y la factibilidad del promotor. */
export function edificabilidad(area_terreno_m2: number, cos_pb_pct: number | null, cos_total_pct: number | null, pisos: number | null) {
  const t = Math.max(0, Number(area_terreno_m2) || 0)
  const pb = cos_pb_pct ? (t * cos_pb_pct) / 100 : null
  const total = cos_total_pct ? (t * cos_total_pct) / 100 : pb && pisos ? pb * pisos : null
  return {
    area_terreno_m2: t,
    area_planta_baja_m2: pb ? Number(pb.toFixed(2)) : null,
    area_computable_m2: total ? Number(total.toFixed(2)) : null,
    // Lo no computable (circulación, bodegas, estacionamientos) suele agregar ~25 % de área bruta.
    area_bruta_estimada_m2: total ? Number((total * 1.25).toFixed(2)) : null,
    pisos_maximos: pisos,
  }
}

/**
 * Dirección → coordenadas con Nominatim (OpenStreetMap, gratis, sin clave).
 * Se usa solo como comodidad; si falla, el usuario marca el punto en el mapa o escribe lat/lon.
 * Política de uso de OSM: un User-Agent identificable y volumen bajo.
 */
export async function geocodificar(direccion: string) {
  const url = new URL('https://nominatim.openstreetmap.org/search')
  url.searchParams.set('q', `${direccion}, Quito, Ecuador`)
  url.searchParams.set('format', 'json')
  url.searchParams.set('countrycodes', 'ec')
  url.searchParams.set('limit', '1')
  const res = await fetch(url.toString(), {
    headers: { 'User-Agent': '321-CRM-Avaluos/1.0 (crm.321archlab.com)' },
    signal: AbortSignal.timeout(15000),
  })
  if (!res.ok) return null
  const d = await res.json()
  const p = d?.[0]
  return p ? { lat: Number(p.lat), lon: Number(p.lon), etiqueta: String(p.display_name || direccion) } : null
}
