// Mueve a Actividad la conversación que se copiaba en las Notas del lead, y deja en Notas el resumen
// corto (lib/notas-lead.ts). Nada se borra: la conversación queda como una actividad del lead.
// Solo administradores. Escribe despacio (lotes con pausa) porque la base está en un plan con Disk IO
// limitado y el 2026-09-27 se cayó por escrituras seguidas.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { componerNotas, limpiarActividad, separarNotas } from '@/lib/notas-lead'
import { clienteDe } from '@/lib/cliente-empresa'

export const maxDuration = 300
const pausa = (ms: number) => new Promise((r) => setTimeout(r, ms))

export async function POST(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth?.isAdmin) return NextResponse.json({ error: 'Solo administradores' }, { status: 403 })
  const s = await clienteDe(auth)
  const { data: leads, error } = await s.from('leads')
    .select('id,notas,servicio_detalle,tipo_proyecto,ubicacion_proyecto,metros_cuadrados,presupuesto_estimado,tiene_terreno,clasificacion')
    .or('notas.like.*Cliente:*,notas.like.*Seguimiento:*')
    .limit(2000)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  const pendientes = (leads || []).map((l) => ({ l, partes: separarNotas(l.notas) })).filter((x) => x.partes.conversacion)
  const fecha = new Date().toISOString().slice(0, 10)

  // 1. La conversación, primero a Actividad (una sola escritura para todos).
  const actividades = pendientes.map(({ l, partes }) => ({
    lead_id: l.id, type: 'nota',
    description: `Conversación que estaba copiada en Notas (movida aquí el ${fecha}):\n` +
      partes.conversacion.split('\n').map(limpiarActividad).join('\n'),
  }))
  for (let i = 0; i < actividades.length; i += 50) {
    const { error: e } = await s.from('lead_activities').insert(actividades.slice(i, i + 50))
    if (e) return NextResponse.json({ error: `No se pudo guardar la conversación en Actividad: ${e.message}`, movidos: i }, { status: 500 })
    await pausa(500)
  }

  // 2. Recién entonces, las notas pasan a resumen.
  let limpiados = 0
  for (const { l } of pendientes) {
    const { error: e } = await s.from('leads').update({ notas: componerNotas(l, l.notas) }).eq('id', l.id)
    if (!e) limpiados++
    await pausa(250)
  }
  return NextResponse.json({ con_conversacion: pendientes.length, movidos_a_actividad: actividades.length, notas_resumidas: limpiados })
}
