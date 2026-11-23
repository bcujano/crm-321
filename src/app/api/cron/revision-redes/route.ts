// Revisión de las respuestas del agente de redes (8:00, 14:00 y 20:00 de Ecuador, vercel.json). Reemplaza la tarea programada de Claude
// «revision-redes» (Byron, 2026-11-19). Califica lo del día sin repetir lo ya calificado; el lunes de la primera corrida, además, el
// informe de la semana. Se ve en Marketing → Respuestas en redes → Revisión. No envía, no borra ni cambia nada en Meta ni en las fichas.
import { esCron } from '@/lib/auth-sistema'
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { activa, registrarEjecucion } from '@/lib/automatizaciones'
import { guardarFoto } from '@/lib/copiloto'
import { informeSemana, revisarDia, type Calificado } from '@/lib/revision-redes'

export const maxDuration = 120

export async function GET(request: NextRequest) {
  const bearer = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '')
  if (!esCron(bearer)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!(await activa('revision_redes'))) return NextResponse.json({ apagada: true })
  const db = getServiceClient()
  try {
    const hoy = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Guayaquil' })
    const { data: previa } = await db.from('rutinas_informes').select('datos').eq('rutina', 'revision_redes').eq('fecha', hoy).limit(1)
    const r = await revisarDia(db, ((previa?.[0]?.datos as { eventos?: Calificado[] } | undefined)?.eventos) || [])
    await guardarFoto(db, 'revision_redes', r)
    const resp = r.eventos.filter((e) => e.evento === 'respuesta')
    const cuenta = (n: string) => resp.filter((e) => e.nivel === n).length
    await registrarEjecucion('revision_redes', `Hoy: ${resp.length} respuestas · ${cuenta('error')} con error · ${cuenta('floja')} flojas · ${cuenta('buena')} buenas · ${r.eventos.filter((e) => e.evento === 'fallo').length} fallos`)

    // Lunes: informe de la semana (una vez; si ya está, no se repite).
    let semana: unknown = null
    const esLunes = new Date().toLocaleDateString('en-US', { timeZone: 'America/Guayaquil', weekday: 'short' }) === 'Mon'
    if (esLunes) {
      const { data: ya } = await db.from('rutinas_informes').select('id').eq('rutina', 'revision_redes_semana').eq('fecha', hoy).limit(1)
      if (!ya?.length) {
        const desde = new Date(Date.now() - 7 * 864e5).toLocaleDateString('en-CA', { timeZone: 'America/Guayaquil' })
        const { data: dias } = await db.from('rutinas_informes').select('datos').eq('rutina', 'revision_redes').gte('fecha', desde).lt('fecha', hoy)
        const inf = await informeSemana(db, (dias || []).map((d) => ((d.datos as { eventos?: Calificado[] }).eventos) || []))
        await guardarFoto(db, 'revision_redes_semana', inf)
        semana = { marcas: inf.marcas.length }
      }
    }
    return NextResponse.json({ fecha: r.fecha, respuestas: resp.length, error: cuenta('error'), floja: cuenta('floja'), buena: cuenta('buena'), costo_ia: r.costo_ia, semana })
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 })
  }
}
