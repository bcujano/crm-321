// Supervisor de mensajes salientes (entrega 3). Seguimiento V6 (n8n) lo consulta ANTES de enviar cada WhatsApp.
// Entrada: { follow_up_id, lead_id | telefono, texto, manual, modo } con cabecera x-webhook-secret.
//   modo 'vivo' = respuesta del agente de WhatsApp en tiempo real: no se pospone nunca; si algo viola las reglas
//   se reescribe, y si no se puede, se manda una frase segura (el cliente está esperando).
// Salida: { decision: aprobar | reescribir | posponer | bloquear, texto_final, texto_template, motivo }.
// Reglas fijas primero (sin IA); luego gpt-4.1-mini revisa el texto contra las REGLAS DURAS (docs/07 §1).
import { NextRequest, NextResponse } from 'next/server'
import { timingSafeEqual } from 'crypto'
import { getServiceClient } from '@/lib/supabase'
import { notificar } from '@/lib/notificar'
import { activa } from '@/lib/automatizaciones'
import { EMPRESA } from '@/lib/empresa'

export const maxDuration = 30
const H = 3600e3

function secretoValido(request: NextRequest) {
  const s = request.headers.get('x-webhook-secret') || ''
  return [process.env.N8N_WEBHOOK_SECRET, process.env.N8N_WEBHOOK_SECRET_NUEVO].some((v) =>
    !!v && v.length === s.length && timingSafeEqual(Buffer.from(v), Buffer.from(s)))
}
const plano = (t: string) => t.replace(/[\n\r\t]+/g, ' ').replace(/ {2,}/g, ' ').trim()

export async function POST(request: NextRequest) {
  if (!secretoValido(request)) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const b = await request.json().catch(() => ({}))
  const texto = String(b.texto || '').trim()
  // Si el supervisor está apagado en el Panel de Control, el mensaje sale tal cual.
  if (!(await activa('supervisor'))) return NextResponse.json({ decision: 'aprobar', motivo: 'Supervisor apagado', texto_final: texto, texto_template: plano(texto) })
  const vivo = b.modo === 'vivo'
  // Texto de emergencia en vivo: no promete nada que no se cumpla. Cuando se usa, dirección recibe el aviso para escribirle (ver decidir).
  const SEGURA = 'Gracias por tu mensaje. Cuéntame, ¿qué proyecto tienes en mente y en qué zona sería?'
  const s = getServiceClient()
  const campos = 'id,nombre,stage,temperature,service_type,servicio_detalle,presupuesto_estimado,cotizacion_monto,ubicacion_proyecto,ultimo_inbound_at'
  let lead: any = null
  if (b.lead_id) ({ data: lead } = await s.from('leads').select(campos).eq('id', b.lead_id).single())
  if (!lead && b.telefono) {
    const t = String(b.telefono).replace(/\D/g, '').slice(-9)
    const { data } = await s.from('leads').select(campos).or(`telefono.eq.${t},telefono.eq.0${t},telefono.eq.593${t},telefono.eq.+593${t}`).limit(1)
    lead = data?.[0] || null
  }

  const decidir = async (decision: string, motivo: string, textoFinal = texto) => {
    if (b.follow_up_id && decision === 'posponer') {
      await s.from('scheduled_follow_ups').update({ scheduled_at: new Date(Date.now() + 24 * H).toISOString() }).eq('id', b.follow_up_id)
    }
    if (b.follow_up_id && decision === 'bloquear') {
      await s.from('scheduled_follow_ups').update({ status: 'cancelled' }).eq('id', b.follow_up_id)
    }
    if (decision !== 'aprobar' && lead) {
      await s.from('lead_activities').insert({ lead_id: lead.id, type: 'nota', description: `🛡️ Supervisor: ${decision} — ${motivo}`.slice(0, 900), metadata: { origen: 'supervisor', decision, original: texto, final: textoFinal } })
    }
    if (decision === 'bloquear' && lead) {
      await notificar({ nivel: 'info', departamento: 'seguimientos', titulo: `El supervisor frenó un mensaje a ${lead.nombre}`, detalle: `${motivo}\n\nTexto: ${texto.slice(0, 500)}`, enlace: `/leads/${lead.id}` }).catch(() => null)
    }
    return NextResponse.json({ decision, motivo, texto_final: textoFinal, texto_template: plano(textoFinal) })
  }

  // 1. Reglas fijas.
  if (!texto) return decidir(vivo ? 'reescribir' : 'bloquear', 'Mensaje vacío', vivo ? SEGURA : texto)
  if (!lead) return vivo ? decidir('aprobar', 'Sin ficha todavía: solo revisión de contenido') : decidir('bloquear', 'Lead inexistente')
  if (String(lead.stage).startsWith('cerrado') && !vivo) return decidir('bloquear', `Lead cerrado (${lead.stage})`)
  if (b.manual) return decidir('aprobar', 'Mensaje manual escrito por una persona') // lo escribió un humano: se respeta
  if (!vivo && lead.ultimo_inbound_at && Date.now() - new Date(lead.ultimo_inbound_at).getTime() < 6 * H) {
    return decidir('posponer', 'El cliente escribió hace menos de 6 h: la conversación está activa con el agente')
  }
  const { data: previos } = vivo ? { data: [] } : await s.from('lead_activities').select('description,created_at').eq('lead_id', lead.id)
    .eq('type', 'seguimiento_auto').order('created_at', { ascending: false }).limit(3)
  if (!vivo && previos?.[0] && Date.now() - new Date(previos[0].created_at).getTime() < 20 * H) {
    return decidir('posponer', 'Ya recibió un seguimiento en las últimas 20 h')
  }

  // En vivo el supervisor conoce lo mismo que el agente: el catálogo (de ahí salen los precios) y las citas REALES del lead (de ahí sale cualquier confirmación).
  let catalogo = '', citasReales: { fecha_hora: string; estado: string }[] = []
  if (vivo) {
    const [{ contextoAgente }, { data: cs }] = await Promise.all([
      import('@/lib/anuncios'),
      s.from('citas').select('fecha_hora,estado').eq('lead_id', lead.id).neq('estado', 'cancelada').gte('fecha_hora', new Date(Date.now() - 2 * H).toISOString()).order('fecha_hora'),
    ])
    citasReales = cs || []
    catalogo = String((await contextoAgente({}).catch(() => ({ instrucciones: '' }))).instrucciones || '').slice(0, 7000)
    // Regla fija: el agente NO puede dar por agendada una videollamada que no existe en el calendario. Se avisa a dirección para que la cree y al cliente se le dice la verdad.
    const confirma = /(queda|queda(r|mos)?|est[aá]|qued[oó]|ya est[aá]|la dejo|listo[,.]?[^.]{0,40})\s+(agendad[ao]|confirmad[ao])|(videollamada|reuni[oó]n|cita)[^.]{0,60}\b(agendad[ao]|confirmad[ao])|quedamos (entonces )?para/i.test(texto)
    if (confirma && !citasReales.length) {
      await notificar({ nivel: 'importante', departamento: 'ventas', clave: `cita-sin-crear-${lead.id}-${new Date().toISOString().slice(0, 13)}`, titulo: `📅 ${lead.nombre || 'Un lead'} pidió una videollamada y no hay cita creada`, detalle: `El agente iba a confirmarle: «${texto.slice(0, 200)}». Crea la cita en el calendario y confírmale el enlace.`, enlace: `/leads/${lead.id}` }).catch(() => null)
      return decidir('reescribir', 'Confirmaba una cita que no existe en el calendario', `Gracias${lead.nombre ? ', ' + String(lead.nombre).split(' ')[0] : ''}. Dejo anotado el horario que me pidió y Byron le confirma por aquí el enlace de la videollamada en unos minutos.`)
    }
  }

  // Enlaces de Google Calendar: son la agenda de Byron, nunca la sala de reunión. Se quitan sin IA (2026-10-27: se le envió a Vanesa).
  if (vivo && /https?:\/\/(www\.)?(google\.com\/calendar|calendar\.google\.com)\S*/i.test(texto)) {
    const sinEnlace = texto.replace(/[^.!?\n]*https?:\/\/(www\.)?(google\.com\/calendar|calendar\.google\.com)\S*[^.!?\n]*[.!?]?/gi, '').replace(/\s{2,}/g, ' ').trim()
    return decidir('reescribir', 'Enlace de la agenda interna quitado', sinEnlace.length >= 8 ? sinEnlace : 'Listo, queda agendado. Byron te envía el enlace de la reunión antes de la hora.')
  }

  // Cierres pasivos prohibidos (Byron, 2026-10-25): «Quedo atento», «cuando tenga claridad me escribe». Se quitan sin IA.
  if (vivo) {
    const PASIVO = /[^.!?\n]*\b(quedo atent[oa]s?|quedamos atent[oa]s|cuando (tenga|tengas|tenga usted) (m[aá]s )?claridad|escr[ií]b[ae]me cuando (tenga|tengas)|me escribe cuando (tenga|pueda))[^.!?\n]*[.!?]?/gi
    if (PASIVO.test(texto)) {
      const limpio = texto.replace(PASIVO, '').replace(/\s{2,}/g, ' ').replace(/\s+([.!?,])/g, '$1').trim()
      const primer = lead?.nombre ? String(lead.nombre).split(' ')[0] : ''
      return decidir('reescribir', 'Cierre pasivo prohibido («Quedo atento» / «cuando tenga claridad»)', limpio.length >= 8 ? limpio : `Gracias a usted${primer ? ', ' + primer : ''}. ¡Que tenga un buen día!`)
    }
  }

  // 2. Revisión IA del texto (gpt-4.1-mini). Si la IA falla, no se envía: se pospone (nunca sin supervisar).
  try {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'gpt-4.1-mini', temperature: 0, response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: `Eres el supervisor de mensajes de WhatsApp de ${EMPRESA.nombre} (Quito). ${vivo ? 'Revisas la respuesta EN VIVO del agente de WhatsApp a un cliente, antes de enviarla. Responde rápido y no cambies el estilo si está bien.' : 'Revisas un seguimiento automático ANTES de enviarlo.'}
REGLAS DURAS (si se violan: "reescribir" si se puede corregir quitando la parte problemática, "bloquear" si no):
- Nada de AFIRMAR precios, montos, descuentos, promociones ni plazos que no estén en la FICHA${vivo ? ' ni en el CATÁLOGO (los precios y rangos del CATÁLOGO son oficiales y SÍ se pueden decir)' : ''}.
- NUNCA agregues preguntas que el agente no hizo; tampoco dejes una pregunta sobre algo que ya está en la FICHA o en la conversación.
- La HORA de una cita sale de CITAS REALES (ya está en hora de Quito): si el agente dice otra hora que coincide con lo que el cliente acaba de elegir y el evento es nuevo, NO la cambies.
- PREGUNTAR al cliente por su presupuesto, cuánto tiene o piensa invertir, si tiene el dinero, su forma de pago, el terreno, el plazo o quién decide está PERMITIDO y es OBLIGATORIO (así se califica): nunca lo quites ni lo reescribas. Lo prohibido es afirmar un monto que no sea oficial, no preguntarlo.${vivo ? '\n- Una cita que aparece en CITAS REALES existe: el agente SÍ puede confirmarla, recordarla o mencionar su fecha y hora.' : ''}
- Nada de promesas legales, contractuales o de resultados garantizados.${vivo ? '\n- Si reescribes, el texto final DEBE responder lo que preguntó el cliente y NO puede preguntar algo que ya está en la FICHA (terreno, presupuesto, ubicación, plazo). Nunca reemplaces la respuesta por una pregunta de calificación genérica.\n- 321 diseña y construye también con sistema convencional (cabañas campestres o industriales a medida): no lo corrijas como «fuera de especialidad». Lo que sí debes quitar es derivar a «partners» o terceros.' : ''}
- No inventar proyectos, clientes, testimonios, cifras ni fechas.
${vivo ? '- Los horarios que propone el agente salen de su calendario: son válidos, NO los cambies ni los califiques de inventados. Solo corrige si el mensaje se contradice con la conversación (otro día u hora) o confirma una cita que no está en CITAS REALES.\n- Si apruebas, devuelve el texto IGUAL. Nunca reescribas para cambiar horarios, precios del catálogo ni el tono.' : '- No mencionar la fecha ni la hora de una reunión o videollamada YA ocurrida (sí se puede proponer agendar una nueva).'}
- Tono cordial y profesional, español de Ecuador, trato de "usted" o "tú" consistente, máximo 600 caracteres, sin sonar a spam.
- No repetir casi igual un seguimiento anterior.
Si el mensaje cumple todas las reglas, apruébalo TAL CUAL. No lo edites por estilo, gusto ni para acortarlo.
Devuelve JSON: {"decision":"aprobar|reescribir|bloquear","texto":"texto final (igual al original si apruebas)","motivo":"máx 120 caracteres"}.` },
          { role: 'user', content: `FICHA: ${JSON.stringify(lead)}\n\n${vivo ? `CITAS REALES (hora de Quito): ${citasReales.length ? citasReales.map((c) => `${new Date(c.fecha_hora).toLocaleString('es-EC', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'America/Guayaquil' })} (${c.estado})`).join('; ') : 'ninguna'}\n\nCATÁLOGO:\n${catalogo}\n\n` : ''}SEGUIMIENTOS ANTERIORES:\n${(previos || []).map((p) => '- ' + String(p.description).slice(0, 300)).join('\n') || '(ninguno)'}\n\nMENSAJE A REVISAR:\n${texto}` },
        ],
      }),
    })
    const datos = await res.json()
    if (!res.ok) throw new Error(datos.error?.message || `OpenAI ${res.status}`)
    const r = JSON.parse(datos.choices[0].message.content)
    await s.from('ia_uso').insert({ modulo: 'supervisor_mensajes', modelo: 'gpt-4.1-mini', tokens_entrada: datos.usage?.prompt_tokens || 0, tokens_salida: datos.usage?.completion_tokens || 0,
      costo_usd: ((datos.usage?.prompt_tokens || 0) * 0.4 + (datos.usage?.completion_tokens || 0) * 1.6) / 1e6 })
    if (r.decision === 'reescribir' && String(r.texto || '').trim().length > 20) return decidir('reescribir', r.motivo || 'Corregido', String(r.texto).trim().slice(0, 1000))
    if (r.decision === 'bloquear') return vivo ? decidir('reescribir', r.motivo || 'Viola las reglas', SEGURA) : decidir('bloquear', r.motivo || 'Viola las reglas')
    return decidir('aprobar', r.motivo || 'OK')
  } catch (e: any) {
    // En vivo no se puede dejar al cliente sin respuesta: se envía el texto original (el agente ya tiene sus propias reglas).
    return decidir(vivo ? 'aprobar' : 'posponer', `Supervisor no disponible: ${String(e.message).slice(0, 100)}`)
  }
}
