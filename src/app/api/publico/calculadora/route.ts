// Datos públicos de la calculadora antigua de /proyectos. Solo lectura y sin sesión.
// Desde el 2026-11-02 la cargotectura solo hace lujo (docs/47 §2b): una sola línea, «lujo», con el precio más bajo de cada
// tamaño (Sierra) tal como lo publica el cálculo en el Catálogo 321. Las líneas «básico», «premium» y «comercial» tenían
// precios anteriores al 1-nov y quedaron vacías. La lista completa, con regiones, está en /api/publico/precios.
import { NextRequest, NextResponse } from 'next/server'
import { limitar } from '@/lib/limite-peticiones'
import { listaDePrecios } from '@/lib/precios/servidor'

type Linea = { m2: number; precio: number; nombre: string }

export async function GET(request: NextRequest) {
  const limite = limitar(request, 'calculadora', 60, 60_000)
  if (limite) return limite
  const porM2 = new Map<number, Linea>()
  for (const f of (await listaDePrecios()).filter((x) => x.calculado && x.metros)) {
    const actual = porM2.get(f.metros!)
    if (!actual || f.valor < actual.precio) porM2.set(f.metros!, { m2: f.metros!, precio: f.valor, nombre: f.nombre })
  }
  const lujo = [...porM2.values()].sort((a, b) => a.m2 - b.m2)
  return NextResponse.json({ lineas: { lujo, basico: [], premium: [], comercial: [] } }, { headers: { 'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=3600' } })
}
