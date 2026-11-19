// Panel de Control → Ejecución: el tablero del copiloto en vivo (cuentas sobre el CRM), la comparación con la foto de hace 7 días y
// el apagado programado de la campaña de temporada (su hora y, cuando corre, su resultado con la lista para hacer a mano).
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { clienteDe } from '@/lib/cliente-empresa'
import { config } from '@/lib/automatizaciones'
import { fotoDeHace, leerTablero, tareasDelDia } from '@/lib/copiloto'

export const maxDuration = 60

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (auth?.agent.role !== 'superadmin') return NextResponse.json({ error: 'Solo el superadmin' }, { status: 403 })
  const db = await clienteDe(auth)
  try {
    const [hoy, semana, cfgApagado, apagado] = await Promise.all([
      leerTablero(db), fotoDeHace(db, 'copiloto', 7), config('apagar_campana'),
      db.from('rutinas_informes').select('fecha,datos').eq('rutina', 'apagar_campana').order('fecha', { ascending: false }).limit(1).then((r) => r.data?.[0] || null, () => null),
    ])
    const programado = cfgApagado?.fin ? { nombre: cfgApagado.nombre || cfgApagado.campana, fin: cfgApagado.fin } : null
    return NextResponse.json({ hoy, tareas: tareasDelDia(hoy), semana_pasada: semana, apagado: { programado, ultimo: apagado } })
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 })
  }
}
