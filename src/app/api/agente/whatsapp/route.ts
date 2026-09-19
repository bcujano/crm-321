// WhatsApp → Super Agente (entrega 2b). n8n (iAgente V2) consulta aquí cada mensaje entrante:
//   { telefono, mensaje, soloVerificar? } con cabecera x-webhook-secret.
// Solo los números de la lista blanca (agents activos superadmin/admin con teléfono) hablan con el Super Agente;
// cualquier otro recibe { autorizado: false } y sigue su flujo normal de cliente.
import { NextRequest, NextResponse } from 'next/server'
import { timingSafeEqual } from 'crypto'
import { getServiceClient } from '@/lib/supabase'
import type { Agent } from '@/lib/auth-helpers'
import { turnoAgente, gastoDelMes, TOPE_MENSUAL_USD } from '@/lib/agente/turno'

export const maxDuration = 60
const TOPE_DIARIO_MENSAJES = Number(process.env.WA_AGENTE_TOPE_DIARIO || 60)

function secretoValido(request: NextRequest) {
  const s = request.headers.get('x-webhook-secret') || ''
  return [process.env.N8N_WEBHOOK_SECRET, process.env.N8N_WEBHOOK_SECRET_NUEVO].some((v) =>
    !!v && v.length === s.length && timingSafeEqual(Buffer.from(v), Buffer.from(s)))
}
const digitos = (t: unknown) => String(t || '').replace(/\D/g, '')

const FORMATO_WHATSAPP = `
CANAL: estás respondiendo por WhatsApp desde el celular de dirección.
- Máximo 900 caracteres. Sin tablas ni encabezados markdown; negrita con *así*; viñetas con •.
- Si te dan una orden, ejecútala con tus herramientas y confirma exactamente qué hiciste. Si no tienes herramienta para eso, dilo.`

export async function POST(request: NextRequest) {
  if (!secretoValido(request)) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const b = await request.json().catch(() => ({}))
  const tel = digitos(b.telefono)
  if (tel.length < 9) return NextResponse.json({ autorizado: false })

  // Lista blanca: el nivel se decide aquí, en el servidor, nunca en el prompt.
  const db = getServiceClient()
  const { data: candidatos } = await db.from('agents').select('*').eq('active', true).in('role', ['superadmin', 'admin']).not('telefono', 'is', null)
  const agent = (candidatos || []).find((a: Agent) => digitos(a.telefono).slice(-9) === tel.slice(-9)) as Agent | undefined
  if (!agent) return NextResponse.json({ autorizado: false })
  if (b.soloVerificar) return NextResponse.json({ autorizado: true, nombre: agent.nombre })

  const mensaje = String(b.mensaje || '').trim().slice(0, 4000)
  if (!mensaje) return NextResponse.json({ autorizado: true, respuesta: '' })
  const auth = { agent, isAdmin: true }

  // Límites de costo: tope mensual global y tope diario de mensajes por número.
  if ((await gastoDelMes(db)) >= TOPE_MENSUAL_USD) {
    return NextResponse.json({ autorizado: true, respuesta: `Llegamos al tope mensual de IA ($${TOPE_MENSUAL_USD}). Súbelo en el CRM si lo necesitas.` })
  }
  const hoy = new Date(new Date().toLocaleDateString('en-CA', { timeZone: 'America/Guayaquil' }) + 'T00:00:00-05:00').toISOString()
  const { data: convWa } = await db.from('agente_conversaciones').select('id').eq('agent_id', agent.id).eq('titulo', 'WhatsApp · Super Agente')
    .order('updated_at', { ascending: false }).limit(1).maybeSingle()
  if (convWa) {
    const { count } = await db.from('agente_mensajes').select('id', { count: 'exact', head: true })
      .eq('conversacion_id', convWa.id).eq('rol', 'user').gte('created_at', hoy)
    if ((count || 0) >= TOPE_DIARIO_MENSAJES) {
      return NextResponse.json({ autorizado: true, respuesta: `Hoy ya van ${count} mensajes (tope diario). Seguimos mañana o por el CRM.` })
    }
  }

  // Una sola conversación de WhatsApp por persona: el Super Agente recuerda lo hablado.
  const r = await turnoAgente({
    auth, pregunta: mensaje, dep: 'general', pantalla: 'whatsapp',
    conversacionId: convWa?.id, titulo: 'WhatsApp · Super Agente', contexto: FORMATO_WHATSAPP,
  })

  // Si hubo acciones, quedan como decisiones en el Registro de reuniones.
  if (r.acciones.length) {
    await db.from('reuniones_direccion').insert({
      canal: 'whatsapp', departamento: 'general', cargo: 'Gerente General IA', asunto: mensaje.slice(0, 200),
      estado: 'realizada', para_telefono: '+' + tel, resumen: r.respuesta.slice(0, 2000),
      decisiones: r.acciones.map((a) => ({ decision: a.detalle })),
    })
  }
  return NextResponse.json({ autorizado: true, respuesta: r.respuesta.slice(0, 3500) })
}
