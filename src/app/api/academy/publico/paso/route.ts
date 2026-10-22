// Registra a qué pregunta del diagnóstico llegó una persona (una sola vez por pregunta): con eso se mide dónde abandonan.
// Va a Actividad como una línea corta de sistema, con `metadata.paso` = id de la pregunta. Sin IA, sin datos nuevos de la persona.
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { WIZARD_BASE } from '@/lib/academy/wizard'
import type { PreguntaWizard } from '@/lib/academy/tipos'
import { limitar } from '@/lib/limite-peticiones'

const UUID = /^[0-9a-f-]{36}$/i

export async function POST(request: NextRequest) {
  const limite = limitar(request, 'academy-paso', 60, 60_000)
  if (limite) return limite
  const b = await request.json().catch(() => ({}))
  const leadId = String(b.lead_id || ''), pregunta = String(b.pregunta_id || '').slice(0, 60)
  if (!UUID.test(leadId) || !pregunta) return NextResponse.json({ error: 'Solicitud inválida' }, { status: 400 })
  const db = getServiceClient()
  const { data: lead } = await db.from('academy_leads').select('id,curso_id,created_at').eq('id', leadId).maybeSingle()
  if (!lead || Date.now() - new Date(lead.created_at).getTime() > 48 * 3600 * 1000) return NextResponse.json({ ok: true })
  let preguntas: PreguntaWizard[] = WIZARD_BASE
  if (lead.curso_id) {
    const { data: c } = await db.from('academy_cursos').select('wizard').eq('id', lead.curso_id).maybeSingle()
    if (Array.isArray(c?.wizard) && c.wizard.length) preguntas = c.wizard as PreguntaWizard[]
  }
  const p = preguntas.find((x) => x.id === pregunta)
  if (!p) return NextResponse.json({ ok: true })
  const { data: ya } = await db.from('academy_actividades').select('id').eq('lead_id', leadId).eq('type', 'sistema').eq('metadata->>paso', pregunta).limit(1)
  if (!ya?.length) await db.from('academy_actividades').insert({ lead_id: leadId, type: 'sistema', description: `Llegó a la pregunta «${p.texto.replace(/[¿?]/g, '').slice(0, 80)}» del diagnóstico`, metadata: { paso: pregunta } })
  return NextResponse.json({ ok: true })
}
