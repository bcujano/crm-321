// Embudo diario de conversaciones (18:00 de Quito = 23:00 UTC, vercel.json). Cuenta el día y la semana por cuenta y por estilo y guarda la foto
// en rutinas_informes (SQL 111) para comparar semana con semana. Se ve en Panel de Control → Ejecución; no avisa en la campana (orden del 20-nov).
import { esCron } from '@/lib/auth-sistema'
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { clienteDeEmpresa } from '@/lib/cliente-empresa'
import { guardarFoto } from '@/lib/copiloto'
import { leerEmbudoDiario } from '@/lib/marketing/embudo-diario-servidor'
import { leerIndicadores } from '@/lib/marketing/indicadores-servidor'

export const maxDuration = 120

export async function GET(request: NextRequest) {
  const bearer = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '')
  if (!esCron(bearer)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { data: empresas } = await getServiceClient().from('empresas').select('id,nombre').eq('activa', true)
  const out: Record<string, unknown>[] = []
  for (const e of empresas || []) {
    try {
      const db = await clienteDeEmpresa(e.id)
      const embudo = await leerEmbudoDiario(db)
      const g = await guardarFoto(db, 'embudo_diario', embudo)
      // La foto del tablero de indicadores (por cuenta y día): la lectura de los lunes la compara con la de la semana anterior
      await guardarFoto(db, 'indicadores_cuenta', await leerIndicadores(db, Date.now(), true)).catch(() => undefined)
      out.push({ empresa: e.nombre, hoy: embudo.hoy, alertas: embudo.alertas.length, guardada: g })
    } catch (err) { out.push({ empresa: e.nombre, error: (err as Error).message }) }
  }
  return NextResponse.json({ empresas: out })
}
