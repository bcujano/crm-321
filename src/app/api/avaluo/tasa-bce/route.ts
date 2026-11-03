// Tasa oficial del Banco Central para el cálculo del castigo del valor de realización (costo del dinero). Se lee de la tabla publicada, sin IA.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { tasasBCE } from '@/lib/bce'

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const t = await tasasBCE().catch(() => null)
  if (!t || t.inmobiliario_referencial == null) return NextResponse.json({ error: 'No se pudo leer la tasa del Banco Central. Escríbela tú con su fuente.' }, { status: 502 })
  return NextResponse.json({
    tasa_pct: t.inmobiliario_referencial,
    periodo: t.periodo,
    fuente: `Banco Central del Ecuador, tasa activa efectiva referencial del segmento inmobiliario, ${t.periodo}: ${t.url}`,
  })
}
