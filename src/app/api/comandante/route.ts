// Acciones de dirección sobre leads, para el CRM y para usarlas desde un script (Bearer CRON_SECRET o superadmin).
//   POST { accion: 'enviar' | 'objetivo' | 'etapa' | 'pausar' | 'nota', lead_id, texto?, objetivo?, etapa?, dias? }
//   POST { orden: '…' }  → el gerente IA la ejecuta como si dirección la hubiera escrito por WhatsApp (responde por WhatsApp al teléfono de dirección).
import { esCron } from '@/lib/auth-sistema'
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { comandar } from '@/lib/comandante'
import { cambiarEtapa, enviarALead, fijarObjetivo, notaLead, pausarLead } from '@/lib/acciones-lead'

export const maxDuration = 120

export async function POST(request: NextRequest) {
  const bearer = request.headers.get('authorization')?.replace('Bearer ', '')
  const ok = esCron(bearer) || (await verifyAuth(request))?.agent.role === 'superadmin'
  if (!ok) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const b = await request.json().catch(() => ({}))
  try {
    if (b.orden) return NextResponse.json({ respuesta: await comandar(process.env.DIRECCION_TELEFONO || '+593963987124', String(b.orden)) })
    switch (b.accion) {
      case 'enviar': return NextResponse.json(await enviarALead(b.lead_id, String(b.texto || '')))
      case 'objetivo': return NextResponse.json(await fijarObjetivo(b.lead_id, String(b.objetivo || '')))
      case 'etapa': return NextResponse.json(await cambiarEtapa(b.lead_id, String(b.etapa || '')))
      case 'pausar': return NextResponse.json(await pausarLead(b.lead_id, Number(b.dias) || 7, String(b.texto || 'Orden de dirección')))
      case 'nota': return NextResponse.json(await notaLead(b.lead_id, String(b.texto || '')))
      default: return NextResponse.json({ error: 'accion inválida' }, { status: 400 })
    }
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : String(e) }, { status: 500 })
  }
}
