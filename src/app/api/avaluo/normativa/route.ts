// Normativa municipal del predio (COS, CUS, pisos, altura, retiros, AIVA y ficha catastral).
// Datos abiertos del Municipio de Quito. Costo: $0. No usa IA ni raspa ningún portal.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { puedeVerTitularNatural } from '@/lib/titular-catastro'
import { edificabilidad, fichaCatastral, geocodificar, normativaPredio } from '@/lib/geoquito'
import { buscarCalle, CAPAS_MUNICIPIO, consultar, ubicarPredio } from '@/lib/municipio'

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
  // El WHERE exacto del predio hallado, para releer SU ficha y no la del vecino: el centro del
  // polígono de un lote irregular cae dentro del lote de al lado, y la clave catastral NO es única.
  let criterio = ''
  // El contorno del lote, cuando se halló por número de predio o clave: se dibuja en el mapa.
  let poligono: { lat: number; lng: number }[] | null = null

  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    const direccion = (p.get('direccion') || '').trim()
    if (!direccion) return NextResponse.json({ error: 'Envía lat y lon, una dirección o un número de predio.' }, { status: 400 })
    // Si es solo números, es un número de predio o una clave catastral: eso es exacto.
    if (/^\d{6,12}$/.test(direccion.replace(/\D/g, '')) && /^[\d\s.-]+$/.test(direccion)) {
      const ubic = await ubicarPredio(direccion).catch(() => null)
      if (ubic) { lat = ubic.lat; lon = ubic.lon; ubicado = ubic.etiqueta; criterio = ubic.criterio; poligono = ubic.poligono }
    }
    if (!Number.isFinite(lat)) {
      // El callejero del Municipio conoce Quito; Nominatim casi nunca.
      const tramos = await buscarCalle(direccion).catch(() => [])
      if (tramos.length) { lat = tramos[0].lat; lon = tramos[0].lon; ubicado = `Calle ${tramos[0].nombre} (punto medio del tramo)` }
      else {
        const geo = await geocodificar(direccion).catch(() => null)
        if (!geo) return NextResponse.json({ error: `No se pudo ubicar "${direccion}". Usa el número de predio de la carta del impuesto, o pega las coordenadas.` }, { status: 404 })
        lat = geo.lat; lon = geo.lon; ubicado = geo.etiqueta
      }
    }
  }
  // El DMQ va de ~ -0,6 a 0,4 de latitud y de -78,9 a -78,1 de longitud. Fuera de ahí no hay datos.
  if (lat < -1 || lat > 0.6 || lon < -79.3 || lon > -77.9) {
    return NextResponse.json({ error: 'El punto está fuera del Distrito Metropolitano de Quito: el Municipio no publica normativa para esa ubicación.' }, { status: 400 })
  }

  try {
    const opcionesTitular = { verTitularNatural: puedeVerTitularNatural(auth) }
    const normativa = await normativaPredio(lat, lon, opcionesTitular)
    if (!normativa.cobertura.zonificacion && !normativa.cobertura.edificabilidad) {
      return NextResponse.json({ error: 'El Municipio no tiene zonificación publicada para ese punto. Verifica la ubicación.', normativa }, { status: 404 })
    }
    // Si sabemos el predio exacto, la ficha se rehace con ESE predio y no con el que tocó el punto.
    // Sin esto un avalúo puede salir con las superficies del lote vecino, y se firma.
    if (criterio) {
      const exacta = await consultar(CAPAS_MUNICIPIO.predio.url, { where: criterio, outFields: '*', resultRecordCount: '1' }).catch(() => [])
      if (exacta[0]) { normativa.catastro = fichaCatastral(exacta[0], opcionesTitular); normativa.cobertura.catastro = true }
    }
    // El área de lote y la gráfica son las que el Municipio calcula sobre el polígono. La de
    // escritura llega en algunos predios sin el punto decimal, así que nunca va primero.
    const c = normativa.catastro
    const areaTerreno = Number(p.get('metros_terreno'))
      || c?.area_terreno_lote_m2 || c?.area_terreno_grafica_m2 || c?.area_terreno_escritura_m2 || 0
    const capacidad = areaTerreno > 0
      ? edificabilidad(areaTerreno, normativa.zonificacion.cos_pb_pct, normativa.zonificacion.cos_total_pct, normativa.zonificacion.pisos_maximos)
      : null
    return NextResponse.json({ normativa, capacidad, ubicado, poligono })
  } catch (e) {
    return NextResponse.json({ error: `El servicio del Municipio no respondió: ${(e as Error).message}` }, { status: 502 })
  }
}
