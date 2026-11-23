// Copiloto de ejecución (8:00 de Ecuador, vercel.json). Reemplaza las tareas programadas de Claude «copiloto-321-diario» y «-semanal»
// (Byron, 2026-11-19: lo automático corre en el sistema). Solo cuenta y guarda la foto del día por empresa (rutinas_informes, SQL 111);
// se ve en Panel de Control → Ejecución. No envía nada ni avisa en la campana.
import { esCron } from '@/lib/auth-sistema'
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { clienteDeEmpresa } from '@/lib/cliente-empresa'
import { activa, registrarEjecucion } from '@/lib/automatizaciones'
import { guardarFoto, leerTablero, tareasDelDia } from '@/lib/copiloto'

export const maxDuration = 120

export async function GET(request: NextRequest) {
  const bearer = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '')
  if (!esCron(bearer)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!(await activa('copiloto'))) return NextResponse.json({ apagada: true })
  const { data: empresas } = await getServiceClient().from('empresas').select('id,nombre').eq('activa', true)
  const out: Record<string, unknown>[] = []
  for (const e of empresas || []) {
    try {
      const db = await clienteDeEmpresa(e.id)
      const t = await leerTablero(db)
      const g = await guardarFoto(db, 'copiloto', { ...t, tareas: tareasDelDia(t) })
      out.push({ empresa: e.nombre, leads: t.leads.total, guardada: g })
    } catch (err) { out.push({ empresa: e.nombre, error: (err as Error).message }) }
  }
  const fallas = out.filter((x) => x.error || !(x.guardada as { ok?: boolean })?.ok).length
  await registrarEjecucion('copiloto', `${out.length - fallas} empresa(s) con foto del día${fallas ? `, ${fallas} con error` : ''}`)
  return NextResponse.json({ empresas: out })
}
