// Consulta de predio: toda la normativa y la ficha municipal de un lote.
// Cuatro formas de buscar, porque cada una sirve en un momento distinto:
//   coordenadas   → siempre funciona, es la más exacta
//   número de predio → el que sale en la carta del impuesto predial
//   clave catastral  → el código largo del plano y las escrituras
//   dirección        → por nombre de calle contra el callejero del Municipio
// Datos abiertos del Municipio de Quito. Costo: $0. No usa IA.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { edificabilidad, fichaCatastral, geocodificar, normativaPredio } from '@/lib/geoquito'
import { buscarCalle, CAPAS_MUNICIPIO, consultar, consultarSRI, rucEmpresa, ubicarPredio } from '@/lib/municipio'

export const maxDuration = 60

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  const p = new URL(request.url).searchParams
  // Ojo: Number(null) es 0, no NaN. Sin esto, un parámetro ausente se tomaba como el punto (0,0)
  // y la búsqueda por dirección nunca llegaba a ejecutarse.
  let lat = p.has('lat') ? Number(p.get('lat')) : NaN
  let lon = p.has('lon') ? Number(p.get('lon')) : NaN
  let ubicado: string | null = null
  let clave = (p.get('clave') || '').replace(/\D/g, '')
  let criterio = ''  // el WHERE exacto del predio hallado, para releer SU ficha y no la del vecino
  // El contorno del lote, cuando se halló por número de predio o clave: se dibuja en el mapa.
  let poligono: { lat: number; lng: number }[] | null = null

  // 1. Por número de predio o clave catastral: se ubica el polígono y se usa su centro.
  if (clave) {
    const ubic = await ubicarPredio(clave).catch(() => null)
    if (!ubic) {
      return NextResponse.json({
        error: `No hay ningún predio con ese número ni con esa clave (${clave}). El número de predio tiene ~7 dígitos y la clave catastral ~10.`,
      }, { status: 404 })
    }
    lat = ubic.lat; lon = ubic.lon; ubicado = ubic.etiqueta; clave = ubic.clave_catastral
    criterio = ubic.criterio; poligono = ubic.poligono
  }

  // 2. Por dirección: primero el callejero del Municipio, que sí conoce Quito.
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    const direccion = (p.get('direccion') || '').trim()
    if (!direccion) return NextResponse.json({ error: 'Envía coordenadas, un número de predio, una clave catastral o una dirección.' }, { status: 400 })
    const tramos = await buscarCalle(direccion).catch(() => [])
    if (tramos.length > 1) {
      // Varias calles con ese nombre: que el usuario elija en vez de adivinar por él.
      return NextResponse.json({ candidatos: tramos, mensaje: `Encontré ${tramos.length} tramos con ese nombre. Elige el tuyo.` })
    }
    if (tramos.length === 1) { lat = tramos[0].lat; lon = tramos[0].lon; ubicado = `Calle ${tramos[0].nombre} (punto medio del tramo)` }
    else {
      const geo = await geocodificar(direccion).catch(() => null)
      if (!geo) {
        return NextResponse.json({
          error: `No encontré "${direccion}" en el callejero del Municipio. Usa el número de predio de tu carta del impuesto, o abre Google Maps, haz clic derecho sobre el lote y copia las coordenadas.`,
        }, { status: 404 })
      }
      lat = geo.lat; lon = geo.lon; ubicado = geo.etiqueta
    }
  }

  if (lat < -1 || lat > 0.6 || lon < -79.3 || lon > -77.9) {
    return NextResponse.json({ error: 'El punto está fuera del Distrito Metropolitano de Quito. Revisa el orden: primero la latitud (negativa, cerca de -0.2) y después la longitud (cerca de -78.5).' }, { status: 400 })
  }

  try {
    const normativa = await normativaPredio(lat, lon)
    if (!normativa.cobertura.zonificacion && !normativa.cobertura.edificabilidad) {
      return NextResponse.json({ error: 'El Municipio no tiene zonificación publicada para ese punto.', normativa }, { status: 404 })
    }
    // Si sabemos la clave exacta, la ficha se rehace con ESE predio y no con el que tocó el punto.
    if (criterio) {
      const exacta = await consultar(CAPAS_MUNICIPIO.predio.url, { where: criterio, outFields: '*', resultRecordCount: '1' }).catch(() => [])
      if (exacta[0]) {
        normativa.catastro = fichaCatastral(exacta[0])
        normativa.cobertura.catastro = true
      }
    }
    // El área de lote y la gráfica son las que el Municipio calcula sobre el polígono; la de escritura
    // llega a veces sin el punto decimal (ya se corrige en `fichaCatastral`). Se prefiere la de lote.
    const c = normativa.catastro
    const areaTerreno = Number(p.get('metros_terreno'))
      || c?.area_terreno_lote_m2 || c?.area_terreno_grafica_m2 || c?.area_terreno_escritura_m2 || 0
    const capacidad = areaTerreno > 0
      ? edificabilidad(areaTerreno, normativa.zonificacion.cos_pb_pct, normativa.zonificacion.cos_total_pct, normativa.zonificacion.pisos_maximos)
      : null

    // Costo del m² construible: lo que cuesta el suelo por cada m² que la ordenanza deja levantar.
    const suelo = normativa.valoracion_municipal?.valor_m2_suelo || 0
    const cosTotal = normativa.zonificacion.cos_total_pct || 0
    const costo_m2_construible = suelo > 0 && cosTotal > 0 ? Number((suelo / (cosTotal / 100)).toFixed(2)) : null

    // Si el dueño es una empresa, el SRI completa la ficha (actividad, representante, direcciones).
    let empresa = null
    const claveFicha = clave || normativa.catastro?.clave_catastral
    if (p.get('sri') === '1' && claveFicha) {
      const ficha = await consultar(CAPAS_MUNICIPIO.predio.url, { where: `clavcatastral='${claveFicha}'`, outFields: 'identificacion,tippropietario', resultRecordCount: '1' }).catch(() => [])
      const ruc = rucEmpresa(ficha[0]?.identificacion, ficha[0]?.tippropietario)
      if (ruc) empresa = await consultarSRI(ruc).catch(() => null)
    }

    return NextResponse.json({ normativa, capacidad, costo_m2_construible, empresa, ubicado, poligono, punto: { lat, lon } })
  } catch (e) {
    return NextResponse.json({ error: `El servicio del Municipio no respondió: ${(e as Error).message}` }, { status: 502 })
  }
}
