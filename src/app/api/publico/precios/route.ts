// Lista de precios pública, solo lectura (docs/47 §3). La leen cotiza.321archlab.com y cualquier pieza fuera del CRM
// para no escribir precios a mano: el mismo producto da el mismo precio en todos lados.
//   GET /api/publico/precios                → todo lo que se vende, del más barato al más caro
//   GET /api/publico/precios?marca=321      → solo 321 (o AiUDA, Byron Cujano —también «byroncujano»—, Academy)
//   GET /api/publico/precios?codigo=RESERVA_CARGOTECTURA
// Incluye la línea de cargotectura (precio por región, más IVA, y flete por contenedor). No expone costos ni márgenes.
import { NextRequest, NextResponse } from 'next/server'
import { limitar } from '@/lib/limite-peticiones'
import { empresaDeSolicitud } from '@/lib/empresa-solicitud'
import { listaDePrecios, condicionesAiuda } from '@/lib/precios/servidor'
import linea from '@/data/cargotectura-productos.json'

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, OPTIONS' }

export function OPTIONS() { return new NextResponse(null, { status: 204, headers: CORS }) }

export async function GET(request: NextRequest) {
  const limite = limitar(request, 'precios', 60, 60_000)
  if (limite) return limite
  const empresa = await empresaDeSolicitud(request)
  if (!empresa) return NextResponse.json({ error: 'Clave de empresa no válida' }, { status: 401, headers: CORS })
  const q = new URL(request.url).searchParams
  const marca = q.get('marca'), codigo = q.get('codigo')
  let filas = await listaDePrecios(empresa)
  const norm = (x: string) => x.toLowerCase().replace(/\s+/g, '')
  if (marca) filas = filas.filter((f) => f.marcas.some((m) => norm(m) === norm(marca)))
  if (codigo) filas = filas.filter((f) => f.codigo === codigo)
  const publicas = filas.map(({ editar: _e, calculado: _c, ...f }) => f)
  // «productos» sigue siendo solo Lujo (lo que ya lee cotiza.321); el Alto, que vuelve a venderse desde el 2026-11-03, va aparte.
  const linea321 = (a: 'alto' | 'lujo') => filas.filter((f) => f.calculado && f.regiones && (f.acabado || 'lujo') === a).map((f) => ({ codigo: f.codigo, producto: f.producto, nombre: f.nombre, m2: f.metros, precios_region: f.regiones, etiqueta: f.etiqueta }))
  // Condiciones de venta de AiUDA (no se venden; van en el acuerdo de Creator). Solo cuando se piden AiUDA o toda la lista.
  const condiciones = !marca || norm(marca) === 'aiuda' ? await condicionesAiuda() : []
  return NextResponse.json({
    actualizado: new Date().toISOString(), moneda: 'USD', filas: publicas, condiciones,
    cargotectura: { acabado: 'lujo', iva: linea.iva, flete_contenedor: linea.flete_contenedor, nota_flete: 'Por contenedor, fuera de Quito y los valles', productos: linea321('lujo'), productos_alto: linea321('alto') },
  }, { headers: { ...CORS, 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600' } })
}
