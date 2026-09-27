// Ubicar algo en el mapa, barato y sin inventar.
//
// Existe porque el buscador del catastro (Oportunidades) devuelve 1.000 filas sin geometría —pedirla
// para cada fila sería lentísimo— y porque Propiedades y el Estudio ACM solo guardan una dirección o
// una zona escrita a mano. Aquí se resuelve una sola ubicación, cuando el usuario la pide.
//
//   ?clave=<número de predio o clave catastral>  → punto + CONTORNO real del lote (Municipio de Quito)
//   ?lugar=<texto>&ciudad=<texto opcional>       → punto aproximado (OpenStreetMap / Nominatim)
//
// Costo: $0. El catastro del Municipio es abierto y sin clave; Nominatim es gratis (pide identificarse
// con un User-Agent y no golpearlo, y por eso esto se llama a mano, no en bucle).
//
// Nunca devuelve coordenadas inventadas: si no encuentra el sitio, responde 404 y lo dice. Un punto
// equivocado en un mapa es peor que no tener mapa, porque el usuario le cree.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { ubicarPredio } from '@/lib/municipio'

export const maxDuration = 30

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  const p = new URL(request.url).searchParams
  const clave = (p.get('clave') || '').replace(/\D/g, '')
  const lugar = (p.get('lugar') || '').trim()
  const ciudad = (p.get('ciudad') || '').trim()

  // 1. Por predio o clave catastral: es lo exacto, y trae el contorno del lote.
  if (clave) {
    const u = await ubicarPredio(clave).catch(() => null)
    if (!u) {
      return NextResponse.json(
        { error: `No hay ningún predio con ese número ni con esa clave (${clave}).` },
        { status: 404 },
      )
    }
    return NextResponse.json({
      lat: u.lat,
      lon: u.lon,
      poligono: u.poligono,
      etiqueta: u.etiqueta,
      clave_catastral: u.clave_catastral,
      fuente: 'Catastro del Municipio de Quito (contorno real del lote)',
    })
  }

  // 2. Por texto: aproximado y se dice que lo es.
  if (lugar) {
    // Se arma la consulta con lo que hay. No se fuerza «Quito»: hay propiedades en otras ciudades y
    // forzarlo devolvería un punto de Quito para una casa de Manta, que es el peor error posible aquí.
    const partes = [lugar, ciudad, 'Ecuador'].filter(Boolean)
    const url = new URL('https://nominatim.openstreetmap.org/search')
    url.searchParams.set('q', partes.join(', '))
    url.searchParams.set('format', 'json')
    url.searchParams.set('countrycodes', 'ec')
    url.searchParams.set('limit', '1')
    const d = await fetch(url.toString(), {
      headers: { 'User-Agent': '321-CRM/1.0 (crm.321archlab.com)' },
      signal: AbortSignal.timeout(15000),
    })
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null)
    const hit = d?.[0]
    if (!hit) {
      return NextResponse.json(
        { error: `No se pudo ubicar «${partes.join(', ')}» en el mapa. Escribe la dirección con la calle y el sector, o usa el número de predio.` },
        { status: 404 },
      )
    }
    return NextResponse.json({
      lat: Number(hit.lat),
      lon: Number(hit.lon),
      poligono: null,
      etiqueta: String(hit.display_name || partes.join(', ')),
      aproximado: true,
      fuente: 'OpenStreetMap (Nominatim) · ubicación aproximada, no es el lindero del predio',
    })
  }

  return NextResponse.json({ error: 'Envía clave (predio) o lugar (texto).' }, { status: 400 })
}
