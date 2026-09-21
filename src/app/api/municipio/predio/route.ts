// Consulta de predio: toda la normativa y la ficha municipal de un lote.
// Datos abiertos del Municipio de Quito. Costo: $0. No usa IA.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { edificabilidad, geocodificar, normativaPredio } from '@/lib/geoquito'
import { consultarSRI, CAPAS_MUNICIPIO, consultar, rucEmpresa } from '@/lib/municipio'

export const maxDuration = 60

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  const p = new URL(request.url).searchParams
  let lat = Number(p.get('lat')), lon = Number(p.get('lon'))
  let ubicado: string | null = null
  const clave = (p.get('clave') || '').trim()

  // Por clave catastral: se ubica el predio y se sigue por coordenadas.
  if (clave) {
    if (!/^[0-9]{6,20}$/.test(clave)) return NextResponse.json({ error: 'La clave catastral solo tiene números.' }, { status: 400 })
    const filas = await consultar(CAPAS_MUNICIPIO.predio.url, {
      where: `clavcatastral='${clave}'`, outFields: 'clavcatastral,parroquia,nomenclatura', resultRecordCount: '1',
    }).catch(() => [])
    if (!filas.length) return NextResponse.json({ error: `No hay ningún predio con la clave ${clave}.` }, { status: 404 })
    // El centro del polígono del predio sirve como punto para consultar la normativa.
    const pt = await fetch(`${CAPAS_MUNICIPIO.predio.url}/query?where=${encodeURIComponent(`clavcatastral='${clave}'`)}&outFields=clavcatastral&returnGeometry=true&outSR=4326&resultRecordCount=1&f=json`, { signal: AbortSignal.timeout(30000), cache: 'no-store' })
      .then((r) => r.json()).catch(() => null)
    const anillo = pt?.features?.[0]?.geometry?.rings?.[0]
    if (!anillo?.length) return NextResponse.json({ error: 'El Municipio no publica la ubicación de ese predio.' }, { status: 404 })
    lon = anillo.reduce((s: number, c: number[]) => s + c[0], 0) / anillo.length
    lat = anillo.reduce((s: number, c: number[]) => s + c[1], 0) / anillo.length
    ubicado = `Clave catastral ${clave}${filas[0].nomenclatura ? ` · ${filas[0].nomenclatura}` : ''}`
  }

  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    const direccion = (p.get('direccion') || '').trim()
    if (!direccion) return NextResponse.json({ error: 'Envía una dirección, una clave catastral o las coordenadas.' }, { status: 400 })
    const geo = await geocodificar(direccion).catch(() => null)
    if (!geo) return NextResponse.json({ error: `No se pudo ubicar "${direccion}". Prueba con la clave catastral o marca el punto.` }, { status: 404 })
    lat = geo.lat; lon = geo.lon; ubicado = geo.etiqueta
  }
  if (lat < -1 || lat > 0.6 || lon < -79.3 || lon > -77.9) {
    return NextResponse.json({ error: 'El punto está fuera del Distrito Metropolitano de Quito.' }, { status: 400 })
  }

  try {
    const normativa = await normativaPredio(lat, lon)
    if (!normativa.cobertura.zonificacion && !normativa.cobertura.edificabilidad) {
      return NextResponse.json({ error: 'El Municipio no tiene zonificación publicada para ese punto.', normativa }, { status: 404 })
    }
    const areaTerreno = Number(p.get('metros_terreno')) || normativa.catastro?.area_terreno_escritura_m2 || 0
    const capacidad = areaTerreno > 0
      ? edificabilidad(areaTerreno, normativa.zonificacion.cos_pb_pct, normativa.zonificacion.cos_total_pct, normativa.zonificacion.pisos_maximos)
      : null

    // Costo del m² construible: lo que cuesta el suelo por cada m² que la ordenanza deja levantar.
    const suelo = normativa.valoracion_municipal?.valor_m2_suelo || 0
    const cosTotal = normativa.zonificacion.cos_total_pct || 0
    const costo_m2_construible = suelo > 0 && cosTotal > 0 ? Number((suelo / (cosTotal / 100)).toFixed(2)) : null

    // Si el dueño es una empresa, el SRI completa la ficha (actividad, representante, direcciones).
    let empresa = null
    if (p.get('sri') === '1' && clave) {
      const ficha = await consultar(CAPAS_MUNICIPIO.predio.url, { where: `clavcatastral='${clave}'`, outFields: 'identificacion,tippropietario', resultRecordCount: '1' }).catch(() => [])
      const ruc = rucEmpresa(ficha[0]?.identificacion, ficha[0]?.tippropietario)
      if (ruc) empresa = await consultarSRI(ruc).catch(() => null)
    }

    return NextResponse.json({ normativa, capacidad, costo_m2_construible, empresa, ubicado })
  } catch (e) {
    return NextResponse.json({ error: `El servicio del Municipio no respondió: ${(e as Error).message}` }, { status: 502 })
  }
}
