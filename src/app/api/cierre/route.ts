// «Cierre» (Byron, 2026-11-19): la lista de leads para cerrar hoy, las llamadas de reactivación y la pausa de plantillas.
// Enviar el mensaje aprobado, posponer, anotar una llamada o reanudar las plantillas. Solo administradores.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { clienteDe } from '@/lib/cliente-empresa'
import { esPlataforma } from '@/lib/ia-llaves'
import { anotarLlamada, cargarCierre, cargarLlamadas, cobrosPorVencer, enviarCierre, estadoPausa, posponerCierre, reanudarPlantillas } from '@/lib/cierre-servidor'

export const maxDuration = 60

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth?.isAdmin) return NextResponse.json({ error: 'Solo administradores' }, { status: 403 })
  const db = await clienteDe(auth) as never
  const parte = request.nextUrl.searchParams.get('parte')
  // La pausa de plantillas y el envío son del WhatsApp de la plataforma: una empresa cliente no los ve ni los mueve.
  const sinPausa = { pausada: false, motivo: null, desde: null, leadsEsperando: 0 }
  const propia = esPlataforma(auth.agent.empresa_id)
  if (parte === 'pausa') return NextResponse.json(propia ? await estadoPausa(db) : sinPausa)
  if (parte === 'llamadas') return NextResponse.json({ llamadas: await cargarLlamadas(db) })
  const [cierre, pausa, cobros] = await Promise.all([cargarCierre(db), propia ? estadoPausa(db) : Promise.resolve(sinPausa), cobrosPorVencer(db)])
  return NextResponse.json({ ...cierre, pausa, cobros })
}

export async function POST(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth?.isAdmin) return NextResponse.json({ error: 'Solo administradores' }, { status: 403 })
  const b = await request.json().catch(() => ({}))
  const db = await clienteDe(auth) as never
  if (!esPlataforma(auth.agent.empresa_id) && ['reanudar', 'enviar'].includes(b.accion)) return NextResponse.json({ error: 'Esa función todavía no está disponible para tu empresa.' }, { status: 403 })
  if (b.accion === 'reanudar') { const r = await reanudarPlantillas(db, auth.agent.id); return NextResponse.json(r, { status: r.ok ? 200 : 500 }) }
  if (!b.lead_id) return NextResponse.json({ error: 'Falta el lead' }, { status: 400 })
  if (b.accion === 'enviar') { const r = await enviarCierre(db, String(b.lead_id), String(b.texto || '')); return NextResponse.json(r, { status: r.ok ? 200 : 409 }) }
  if (b.accion === 'posponer') { const r = await posponerCierre(db, String(b.lead_id), String(b.fecha || ''), b.nota ? String(b.nota) : undefined); return NextResponse.json(r, { status: r.ok ? 200 : 400 }) }
  if (b.accion === 'llamada') { const r = await anotarLlamada(db, String(b.lead_id), b.resultado, b.volver || null, b.nota ? String(b.nota) : undefined); return NextResponse.json(r, { status: r.ok ? 200 : 400 }) }
  return NextResponse.json({ error: 'Acción desconocida' }, { status: 400 })
}
