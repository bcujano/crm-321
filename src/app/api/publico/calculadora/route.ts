// Datos públicos de la calculadora de /proyectos («Arma el tuyo»). Solo lectura y sin sesión.
//
//  · Precios base: del Catálogo 321 (regla E: un precio vive en un solo lugar). Tres líneas:
//      básico   = unidades de cargotectura (las mismas del simulador de ROI),
//      premium  = cabinas «Inteligente (ALEXA)»,
//      comercial= módulos comerciales «Showroom».
//    Si una línea no trae un tamaño, ese tamaño no se ofrece: no se rellena. La línea básica trae además la tarifa
//    por noche de referencia de cada tamaño (la del simulador de ROI), que usa el escenario «Meta 321».
//  · Ocupación y tarifa por noche de cada ciudad: las mediciones con fuente que guarda el simulador
//    (index_series turismo_*). Se entrega la mediana de lo medido con su rango y su fuente; si una ciudad
//    no tiene medición, va sin dato y la página lo dice (regla C).
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { limitar } from '@/lib/limite-peticiones'
import { CIUDADES } from '@/app/api/simulador/route'

type Fila = { nombre: string; precio: number | null; metros_cuadrados: number | null; categoria: string | null; tarifa_noche_referencia: number | null }
type Linea = { m2: number; precio: number; nombre: string; tarifa: number | null }

const m2De = (f: Fila) => Number(f.metros_cuadrados) || Number(String(f.nombre).match(/(\d+)\s*m2/i)?.[1]) || 0

/** Una línea de precios: el más barato de cada tamaño entre los productos que cumplen el filtro. */
function linea(filas: Fila[], filtro: (f: Fila) => boolean): Linea[] {
  const porM2 = new Map<number, Linea>()
  for (const f of filas.filter(filtro)) {
    const m2 = m2De(f), precio = Number(f.precio) || 0
    if (!m2 || !precio) continue
    const actual = porM2.get(m2)
    if (!actual || precio < actual.precio) porM2.set(m2, { m2, precio, nombre: f.nombre, tarifa: Number(f.tarifa_noche_referencia) || null })
  }
  return [...porM2.values()].sort((a, b) => a.m2 - b.m2)
}

type Medida = { valor: number; min: number; max: number; mediciones: number; nota: string | null; fuente: string | null; periodo: string | null }
function mediana(filas: { valor: number; nota: string | null; fuente: string | null; periodo: string }[]): Medida | null {
  const xs = filas.filter((f) => Number(f.valor) > 0).sort((a, b) => String(a.periodo).localeCompare(String(b.periodo)))
  if (!xs.length) return null
  const v = xs.map((f) => Number(f.valor)).sort((a, b) => a - b)
  const m = Math.floor(v.length / 2)
  const ultima = xs[xs.length - 1]
  return {
    valor: Number((v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2).toFixed(1)), min: v[0], max: v[v.length - 1], mediciones: v.length,
    nota: ultima.nota, fuente: ultima.fuente, periodo: ultima.periodo,
  }
}

export async function GET(request: NextRequest) {
  const limite = limitar(request, 'calculadora', 60, 60_000)
  if (limite) return limite
  const db = getServiceClient()
  const [{ data: productos }, { data: series }] = await Promise.all([
    db.from('catalogo_321').select('nombre,precio,metros_cuadrados,categoria,tarifa_noche_referencia').eq('activo', true)
      .in('categoria', ['cargotectura', 'Container Prediseñado']),
    db.from('index_series').select('clave,valor,nota,fuente,periodo').like('clave', 'turismo_%'),
  ])
  const filas = (productos || []) as Fila[]
  const lineas = {
    basico: linea(filas, (f) => f.categoria === 'cargotectura'),
    premium: linea(filas, (f) => /inteligente/i.test(f.nombre) && /(suite|departamento)/i.test(f.nombre)),
    comercial: linea(filas, (f) => /showroom/i.test(f.nombre)),
  }
  const s = (series || []) as { clave: string; valor: number; nota: string | null; fuente: string | null; periodo: string }[]
  const ciudades = CIUDADES.map((c) => ({
    id: c.id, label: c.label, zona: c.zona,
    ocupacion: mediana(s.filter((x) => x.clave === `turismo_ocupacion_${c.id}`)),
    tarifa: mediana(s.filter((x) => x.clave === `turismo_tarifa_${c.id}`)),
  }))
  return NextResponse.json({ lineas, ciudades }, { headers: { 'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=3600' } })
}
