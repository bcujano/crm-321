// Normativa municipal del predio (COS, CUS, pisos, altura, retiros, AIVA y ficha catastral).
// Datos abiertos del Municipio de Quito. Costo: $0. No usa IA ni raspa ningún portal.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { edificabilidad, geocodificar, normativaPredio } from '@/lib/geoquito'

export const maxDuration = 60

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  const p = new URL(request.url).searchParams
  let lat = Number(p.get('lat')), lon = Number(p.get('lon'))
  let ubicado: string | null = null

  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    const direccion = (p.get('direccion') || '').trim()
    if (!direccion) return NextResponse.json({ error: 'Envía lat y lon, o una dirección.' }, { status: 400 })
    const geo = await geocodificar(direccion).catch(() => null)
    if (!geo) return NextResponse.json({ error: `No se pudo ubicar "${direccion}". Marca el punto en el mapa o escribe las coordenadas.` }, { status: 404 })
    lat = geo.lat; lon = geo.lon; ubicado = geo.etiqueta
  }
  // El DMQ va de ~ -0,6 a 0,4 de latitud y de -78,9 a -78,1 de longitud. Fuera de ahí no hay datos.
  if (lat < -1 || lat > 0.6 || lon < -79.3 || lon > -77.9) {
    return NextResponse.json({ error: 'El punto está fuera del Distrito Metropolitano de Quito: el Municipio no publica normativa para esa ubicación.' }, { status: 400 })
  }

  try {
    const normativa = await normativaPredio(lat, lon)
    if (!normativa.cobertura.zonificacion && !normativa.cobertura.edificabilidad) {
      return NextResponse.json({ error: 'El Municipio no tiene zonificación publicada para ese punto. Verifica la ubicación.', normativa }, { status: 404 })
    }
    // Si el catastro trae el área del terreno, se calcula de una vez cuánto se puede construir.
    const areaTerreno = Number(p.get('metros_terreno')) || normativa.catastro?.area_terreno_escritura_m2 || 0
    const capacidad = areaTerreno > 0
      ? edificabilidad(areaTerreno, normativa.zonificacion.cos_pb_pct, normativa.zonificacion.cos_total_pct, normativa.zonificacion.pisos_maximos)
      : null
    return NextResponse.json({ normativa, capacidad, ubicado })
  } catch (e) {
    return NextResponse.json({ error: `El servicio del Municipio no respondió: ${(e as Error).message}` }, { status: 502 })
  }
}
