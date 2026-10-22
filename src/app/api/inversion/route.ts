// D2 · Precios de venta y arriendo por zona del Index 321 (último período), con su fuente, para el
// simulador de inversión. Solo lectura; la cuenta la hace lib/inversion.ts.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { clienteDe } from '@/lib/cliente-empresa'

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const { data, error } = await (await clienteDe(auth)).from('index_321')
    .select('periodo,sector,tipo,precio_m2,muestras,variacion_pct,fuente').order('periodo', { ascending: false }).limit(300)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  // El último período de cada zona y tipo.
  const vistos = new Set<string>()
  const filas = (data || []).filter((f) => { const k = `${f.sector}|${f.tipo}`; if (vistos.has(k)) return false; vistos.add(k); return true })
  return NextResponse.json({ filas })
}
