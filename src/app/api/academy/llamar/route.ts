// Llamada con IA a una persona de Academy (Retell). Usa SU PROPIO agente de voz (ACADEMY_RETELL_AGENT_ID): el de 321 INMO habla de
// inmuebles y no sirve aquí. Si el agente no está configurado, se dice con claridad en vez de llamar con el guion equivocado.
import { NextRequest, NextResponse } from 'next/server'
import Retell from 'retell-sdk'
import { getServiceClient } from '@/lib/supabase'
import { cursosVisibles, sinAcceso, verifyAcademyAuth } from '@/lib/academy/auth'
import { registrar } from '@/lib/academy/servidor'

const OBJETIVO: Record<string, string> = {
  inscrito: 'Confirmar su interés en el curso, resolver dudas y ayudarle a reservar y pagar su lugar',
  contactado: 'Dar seguimiento a la conversación, resolver dudas y llevarlo a pagar su lugar',
  pagado: 'Confirmar que asistirá: fecha, lugar y qué debe llevar',
  asistio: 'Agradecer su asistencia y proponerle una consultoría ajustada a su negocio',
  consultoria: 'Avanzar la consultoría: resolver dudas y definir el siguiente paso',
  sistema_ia: 'Dar seguimiento a su sistema operativo con IA',
}

function telefonoE164(t: string) {
  let p = t.replace(/[^\d+]/g, '')
  if (p.startsWith('+')) return p
  if (p.startsWith('593')) return `+${p}`
  if (p.startsWith('0') && p.length === 10) return `+593${p.slice(1)}`
  return `+593${p}`
}

export async function POST(request: NextRequest) {
  const u = await verifyAcademyAuth(request)
  if (!u) return sinAcceso()
  if (u.rol === 'facilitador' && !u.esAdmin) return sinAcceso(403)
  const { lead_id } = await request.json().catch(() => ({}))
  if (!/^[0-9a-f-]{36}$/i.test(String(lead_id || ''))) return NextResponse.json({ error: 'Falta la persona' }, { status: 400 })
  const db = getServiceClient()
  const { data: lead } = await db.from('academy_leads').select('*, academy_cursos(titulo)').eq('id', lead_id).single()
  if (!lead) return NextResponse.json({ error: 'No encontrada' }, { status: 404 })
  if (!u.esAdmin) {
    if (u.rol === 'asesor' && lead.agent_id !== u.id) return sinAcceso(403)
    const v = await cursosVisibles(u)
    if (u.rol !== 'asesor' && (v === 'todos' || !lead.curso_id || !v.includes(lead.curso_id))) return sinAcceso(403)
  }
  if (!lead.telefono) return NextResponse.json({ error: 'La persona no tiene teléfono' }, { status: 400 })

  const apiKey = process.env.RETELL_API_KEY, agentId = process.env.ACADEMY_RETELL_AGENT_ID, desde = process.env.TWILIO_FROM_NUMBER || process.env.RETELL_FROM_NUMBER || '+18582983992'
  if (!apiKey || !agentId) {
    return NextResponse.json({ error: 'Las llamadas con IA de Academy todavía no están activas: falta crear el agente de voz de Academy y poner su identificador en ACADEMY_RETELL_AGENT_ID.', sin_configurar: true }, { status: 409 })
  }

  const { data: diag } = await db.from('academy_diagnosticos').select('resultado').eq('lead_id', lead_id).order('created_at', { ascending: false }).limit(1)
  const { data: acts } = await db.from('academy_actividades').select('type,description').eq('lead_id', lead_id).order('created_at', { ascending: false }).limit(5)
  const to = telefonoE164(lead.telefono)
  try {
    const client = new Retell({ apiKey })
    const llamada = await client.call.createPhoneCall({
      from_number: desde, to_number: to, override_agent_id: agentId,
      retell_llm_dynamic_variables: {
        lead_name: lead.nombre,
        course_title: lead.academy_cursos?.titulo || 'el curso',
        lead_stage: lead.etapa,
        lead_notes: String(lead.notas || '').slice(0, 500),
        ai_level: diag?.[0]?.resultado?.madurez != null ? `${diag[0].resultado.madurez}/100` : 'sin diagnóstico',
        recent_history: (acts || []).map((a) => `[${a.type}] ${a.description}`).join(' | ').slice(0, 500),
        call_objective: OBJETIVO[lead.etapa] || 'Dar seguimiento cordial',
        agent_name: u.nombre,
      },
      metadata: { academy_lead_id: lead_id, academy_user: u.id },
    } as never)
    await registrar(lead_id, 'llamada', `Llamada con IA iniciada por ${u.nombre}. Objetivo: ${OBJETIVO[lead.etapa] || 'seguimiento'}`, { retell_call_id: (llamada as { call_id: string }).call_id })
    return NextResponse.json({ ok: true, call_id: (llamada as { call_id: string }).call_id })
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'No se pudo iniciar la llamada' }, { status: 502 })
  }
}

/** Estado de la llamada en curso (la pantalla lo consulta cada pocos segundos). */
export async function GET(request: NextRequest) {
  const u = await verifyAcademyAuth(request)
  if (!u) return sinAcceso()
  const id = new URL(request.url).searchParams.get('call_id')
  if (!id || !process.env.RETELL_API_KEY) return NextResponse.json({ error: 'Sin llamada' }, { status: 400 })
  try {
    const c = await new Retell({ apiKey: process.env.RETELL_API_KEY }).call.retrieve(id)
    return NextResponse.json({ status: c.call_status, duration_ms: c.start_timestamp && c.end_timestamp ? c.end_timestamp - c.start_timestamp : c.start_timestamp ? Date.now() - c.start_timestamp : null, disconnection_reason: c.disconnection_reason || null })
  } catch (e) { return NextResponse.json({ error: e instanceof Error ? e.message : 'Error' }, { status: 502 }) }
}
