// Datos públicos de la calculadora de /proyectos («Arma el tuyo»). Solo lectura y sin sesión.
//
//  · Precios base: del Catálogo 321 (regla E: un precio vive en un solo lugar). Tres líneas:
//      básico   = unidades de cargotectura (las mismas del simulador de ROI),
//      premium  = cabinas «Inteligente (ALEXA)»,
//      comercial= módulos comerciales «Showroom».
//    Si una línea no trae un tamaño, ese tamaño no se ofrece: no se rellena.
//  · La ocupación y la tarifa de cada ciudad no pasan por aquí: viven en src/data/mercado-alquiler.json (AirROI por
//    número de dormitorios) y la página las lee directo.
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { limitar } from '@/lib/limite-peticiones'

type Fila = { nombre: string; precio: number | null; metros_cuadrados: number | null; categoria: string | null }
type Linea = { m2: number; precio: number; nombre: string }

const m2De = (f: Fila) => Number(f.metros_cuadrados) || Number(String(f.nombre).match(/(\d+)\s*m2/i)?.[1]) || 0

/** Una línea de precios: el más barato de cada tamaño entre los productos que cumplen el filtro. */
function linea(filas: Fila[], filtro: (f: Fila) => boolean): Linea[] {
  const porM2 = new Map<number, Linea>()
  for (const f of filas.filter(filtro)) {
    const m2 = m2De(f), precio = Number(f.precio) || 0
    if (!m2 || !precio) continue
    const actual = porM2.get(m2)
    if (!actual || precio < actual.precio) porM2.set(m2, { m2, precio, nombre: f.nombre })
  }
  return [...porM2.values()].sort((a, b) => a.m2 - b.m2)
}

export async function GET(request: NextRequest) {
  const limite = limitar(request, 'calculadora', 60, 60_000)
  if (limite) return limite
  const db = getServiceClient()
  const { data: productos } = await db.from('catalogo_321').select('nombre,precio,metros_cuadrados,categoria').eq('activo', true)
    .in('categoria', ['cargotectura', 'Container Prediseñado'])
  const filas = (productos || []) as Fila[]
  const lineas = {
    basico: linea(filas, (f) => f.categoria === 'cargotectura'),
    premium: linea(filas, (f) => /inteligente/i.test(f.nombre) && /(suite|departamento)/i.test(f.nombre)),
    comercial: linea(filas, (f) => /showroom/i.test(f.nombre)),
  }
  return NextResponse.json({ lineas }, { headers: { 'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=3600' } })
}
