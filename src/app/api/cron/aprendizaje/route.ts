// Aprendizaje diario (8:00 hora de Ecuador): mide lo de ayer, la IA analiza y propone, y le llega a dirección un resumen corto por WhatsApp.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { analizarYGuardar } from '@/lib/aprendizaje'
import { sincronizarEstados } from '@/lib/sync-estados'
import { enviarWhatsApp } from '@/lib/notificar'

export const maxDuration = 120

export async function GET(request: NextRequest) {
  const bearer = request.headers.get('authorization')?.replace('Bearer ', '')
  const ok = (bearer && bearer === process.env.CRON_SECRET) || (await verifyAuth(request))?.agent.role === 'superadmin'
  if (!ok) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  await sincronizarEstados().catch(() => undefined)   // primero se actualiza qué llegó y qué se leyó
  const r = await analizarYGuardar()
  if (r.ok && r.metricas && r.propuestas && request.nextUrl.searchParams.get('avisar') !== '0') {
    const m = r.metricas, aplicadas = r.propuestas.filter((p) => p.estado === 'aplicada').length, pend = r.propuestas.filter((p) => p.estado === 'pendiente').length
    await enviarWhatsApp(process.env.DIRECCION_TELEFONO || '+593963987124', `📊 Seguimiento de ayer: ${m.enviados} enviados · ${m.entregados} entregados · ${m.respondieron} respondieron · ${m.fallidos} fallidos.\n\n${r.informe}\n\n${aplicadas ? `✅ ${aplicadas} regla(s) nueva(s) del agente aplicadas solas. ` : ''}${pend ? `👉 ${pend} propuesta(s) esperan tu aprobación en Seguimientos → Aprendizaje.` : ''}`.trim(), { plantilla: false }).catch(() => undefined)
  }
  return NextResponse.json(r)
}
