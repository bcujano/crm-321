// Supervisor de mensajes salientes (entrega 3). Seguimiento V6 (n8n) lo consulta ANTES de enviar cada WhatsApp.
// Entrada: { follow_up_id, lead_id | telefono, texto, manual, modo, mensaje_cliente? } con cabecera x-webhook-secret.
//   modo 'vivo' = respuesta del agente de WhatsApp en tiempo real: no se pospone nunca y no pasa por IA (2026-10-27);
//   solo filtros fijos: citas que no existen (control-citas), enlaces de la agenda interna y cierres pasivos.
// Salida: { decision: aprobar | reescribir | posponer | bloquear, texto_final, texto_template, motivo }.
// Reglas fijas primero (sin IA); en seguimientos automáticos, luego gpt-4.1-mini revisa el texto contra las REGLAS DURAS (docs/07 §1).
import { NextRequest, NextResponse } from 'next/server'
import { timingSafeEqual } from 'crypto'
import { getServiceClient } from '@/lib/supabase'
import { avisarSiToca } from '@/lib/aviso-ia'
import { chatIA } from '@/lib/ia-chat'
import { notificar } from '@/lib/notificar'
import { activa } from '@/lib/automatizaciones'
import { EMPRESA } from '@/lib/empresa'
import { puedeAtender } from '@/lib/clasificacion'
import { ajustarEnlacesProyectos, esCargotectura } from '@/lib/enlace-proyectos'
import { controlarCitaVivo } from '@/lib/control-citas'
import { agregarReserva, calificadoReserva, controlarOferta, mesesHastaInicio } from '@/lib/oferta-agente'
import { mesesHastaFecha } from '@/lib/plazo-inicio'
import { guardarPlazo, leerPlazo } from '@/lib/plazo-inicio-servidor'
import { conversacionChatwoot, frenarBotWhatsapp } from '@/lib/freno-bots-servidor'
import { anotarMencion, anotarReservaOfrecida, avisarSiCorresponde, leerOfertaYBonos, ultimoMensajeCliente, yaMencionada, yaOfrecidaReserva } from '@/lib/oferta-agente-servidor'
import { quitarBonosAjenos, quitarReserva } from '@/lib/bonos-agente'
import { fichaSegura, sinDatosPersonales, VERSION_PROMPT_AGENTE } from '@/lib/agente/privacidad'
import { claveConversacion, registrarDecisionIA } from '@/lib/agente/registro-ia'
import { listaDePrecios } from '@/lib/precios/servidor'
import { montosEn, montosValidos, quitarMontosSinLista } from '@/lib/precios/lista'

export const maxDuration = 30
const H = 3600e3

function secretoValido(request: NextRequest) {
  const s = request.headers.get('x-webhook-secret') || ''
  return [process.env.N8N_WEBHOOK_SECRET, process.env.N8N_WEBHOOK_SECRET_NUEVO].some((v) =>
    !!v && v.length === s.length && timingSafeEqual(Buffer.from(v), Buffer.from(s)))
}
/** El lead (por id o teléfono) si es de la línea AiUDA; null si es de 321 o no existe. */
async function clienteDeOtraLinea(leadId?: string, telefono?: string) {
  const s = getServiceClient()
  let l: { id: string; nombre: string; familia: string | null } | null = null
  if (leadId) l = (await s.from('leads').select('id,nombre,familia').eq('id', leadId).maybeSingle()).data
  if (!l && telefono) {
    const t = String(telefono).replace(/\D/g, '').slice(-9)
    if (t.length === 9) l = (await s.from('leads').select('id,nombre,familia').like('telefono', `%${t}`).order('updated_at', { ascending: false }).limit(1).maybeSingle()).data
  }
  return l && !puedeAtender('321', l) ? l : null
}
const plano = (t: string) => t.replace(/[\n\r\t]+/g, ' ').replace(/ {2,}/g, ' ').trim()

export async function POST(request: NextRequest) {
  if (!secretoValido(request)) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const b = await request.json().catch(() => ({}))
  const original = String(b.texto || '').trim()
  let texto = original
  // Regla dura de líneas (Byron, 2026-11-07: «nunca los agentes se cruzan»): el agente y el número de 321 nunca le escriben a un cliente de
  // AiUDA. Va antes del interruptor del supervisor: es un control fijo, no se apaga. Lo escrito a mano por una persona sí sale.
  if (!b.manual) {
    const cruce = await clienteDeOtraLinea(b.lead_id, b.telefono).catch(() => null)
    if (cruce) {
      await notificar({ nivel: 'importante', departamento: 'ventas', clave: `cruce-321-aiuda-${cruce.id}-${new Date().toISOString().slice(0, 10)}`, titulo: `Cliente de AiUDA escribió al número de 321: ${cruce.nombre}`, detalle: `El agente de 321 no le responde (es cliente de AiUDA). Atiéndelo tú o pídele que escriba al WhatsApp de AiUDA.${b.mensaje_cliente ? ` Escribió: «${String(b.mensaje_cliente).slice(0, 200)}»` : ''}`, enlace: `/leads/${cruce.id}` }).catch(() => undefined)
      if (b.modo !== 'vivo') return NextResponse.json({ decision: 'bloquear', motivo: 'Cliente de AiUDA: el número de 321 no le escribe', texto_final: '', texto_template: '' })
      const aviso = 'Gracias por tu mensaje. Una persona del equipo te escribe por aquí.'
      return NextResponse.json({ decision: 'reescribir', motivo: 'Cliente de AiUDA: el agente de 321 no le responde', texto_final: aviso, texto_template: aviso })
    }
  }
  // Si el supervisor está apagado en el Panel de Control, el mensaje sale tal cual.
  if (!(await activa('supervisor'))) return NextResponse.json({ decision: 'aprobar', motivo: 'Supervisor apagado', texto_final: texto, texto_template: plano(texto) })
  const vivo = b.modo === 'vivo'
  // Texto de emergencia en vivo: no promete nada que no se cumpla. Cuando se usa, dirección recibe el aviso para escribirle (ver decidir).
  const SEGURA = 'Gracias por tu mensaje. Cuéntame, ¿qué proyecto tienes en mente y en qué zona sería?'
  const s = getServiceClient()
  const campos = 'id,nombre,stage,temperature,service_type,servicio_detalle,presupuesto_estimado,cotizacion_monto,ubicacion_proyecto,ultimo_inbound_at,tiene_terreno,es_prueba'
  let lead: any = null
  if (b.lead_id) ({ data: lead } = await s.from('leads').select(campos).eq('id', b.lead_id).single())
  if (!lead && b.telefono) {
    const t = String(b.telefono).replace(/\D/g, '').slice(-9)
    const { data } = await s.from('leads').select(campos).or(`telefono.eq.${t},telefono.eq.0${t},telefono.eq.593${t},telefono.eq.+593${t}`).limit(1)
    lead = data?.[0] || null
  }
  // Enlaces de proyectos (Byron, 2026-10-30): nunca carpetas de Drive; la página de proyectos solo en cargotectura. Lo escrito a mano se respeta.
  const enlaces = b.manual ? { texto, motivo: null } : ajustarEnlacesProyectos(texto, esCargotectura(lead))
  texto = enlaces.texto

  // Freno de bots (Byron, 2026-11-04): si quien escribe es un bot (responde textos largos en segundos, repite lo nuestro o ráfaga), su
  // conversación queda con la etiqueta «humano» y n8n deja de responderla; este último mensaje solo dice que lo atiende una persona.
  // Siempre encendido: es un control de seguridad, no una función.
  if (vivo && !b.manual && b.telefono) {
    const bot = await frenarBotWhatsapp({ telefono: String(b.telefono), lead }).catch(() => null)
    if (bot) {
      if (lead) await s.from('lead_activities').insert({ lead_id: lead.id, type: 'nota', description: `🛡️ Supervisor: conversación con un bot frenada — ${bot}`.slice(0, 900), metadata: { origen: 'supervisor', decision: 'bot', original } })
      const aviso = 'Gracias por tu mensaje. Una persona del equipo te escribe por aquí.'
      return NextResponse.json({ decision: 'reescribir', motivo: `Bot detectado: ${bot}`, texto_final: aviso, texto_template: aviso })
    }
  }

  // Oferta vigente (Black Friday de cargotectura, Byron 2026-11-03): control fijo sin IA y aviso a Byron. Apagado en el Panel de
  // Control, no hace nada (ni lee Chatwoot). Ver lib/oferta-agente.ts.
  let motivoOferta: string | null = null
  if (vivo && !b.manual) {
    const { oferta, bonos, reserva } = await leerOfertaYBonos(s).catch(() => ({ oferta: { estado: 'apagada' as const }, bonos: [], reserva: { reservable: true, condiciones: null } }))
    if (oferta.estado !== 'apagada') {
      const mensajeCliente = String(b.mensaje_cliente || '') || await ultimoMensajeCliente(String(b.telefono || '')).catch(() => '')
      const c = controlarOferta({ texto, mensajeCliente, estado: oferta, lead: lead ? { ...lead, cargotectura: esCargotectura(lead) } : null, yaMencionada: await yaMencionada(s, lead?.id).catch(() => false), seguimiento: !!b.follow_up_id })
      texto = c.texto
      if (c.motivos.length) motivoOferta = c.motivos.join('; ')
      if (oferta.estado === 'vigente') {
        if (c.mencionada && lead?.id) await anotarMencion(s, lead.id, oferta.oferta.nombre).catch(() => undefined)
        if (esCargotectura(lead) !== false) await avisarSiCorresponde({ lead, telefono: String(b.telefono || ''), mensajeCliente, ofertaNombre: oferta.oferta.nombre })
        // Reserva al calificado (COMERCIAL, 2026-11-10): terreno, presupuesto e inicio en menos de 3 meses → enlace de reserva con el texto
        // aprobado y la fecha límite, una sola vez. El plazo: lo que el cliente dice en este mensaje; si no, la ficha del lead (sql/107,
        // la llena n8n con el plazo que anotó el agente); si tampoco, lo que escribió antes en Chatwoot. Reglas fijas, sin IA.
        if (lead?.id && esCargotectura(lead) === true && !b.follow_up_id && !(await yaOfrecidaReserva(s, lead.id).catch(() => true))) {
          const meses = await mesesDelLead(s, lead.id, mensajeCliente, String(b.telefono || ''))
          if (calificadoReserva(lead, meses)) {
            const r = agregarReserva(texto, oferta.oferta)
            texto = r.texto
            await anotarReservaOfrecida(s, lead.id).catch(() => undefined)
            if (r.agregada) motivoOferta = [motivoOferta, 'Calificado (terreno, presupuesto, menos de 3 meses): se ofreció la reserva'].filter(Boolean).join('; ')
          }
        }
      }
    }
    // Bonos de cargotectura sin oferta vigente (Byron, 2026-11-11): la capa permanente sigue; un bono que no está en la lista se quita
    // (con oferta vigente ya lo hizo controlarOferta). Solo a leads de cargotectura: los otros servicios no tienen estos bonos.
    if (oferta.estado !== 'vigente' && bonos.length && esCargotectura(lead) === true) {
      const mensajeCliente = String(b.mensaje_cliente || '')
      const q = quitarBonosAjenos(texto, mensajeCliente, bonos.map((x) => [x.texto, x.detalle].filter(Boolean).join(' ')))
      if (q.quitado) { texto = q.texto; motivoOferta = [motivoOferta, 'Bono que no está en la lista de bonos: quitado'].filter(Boolean).join('; ') }
    }
    // Reserva solo en promoción (Byron, 2026-11-11): fuera de ella, ninguna oferta de reserva sale (a nadie que no sea de otro servicio).
    if (!reserva.reservable && esCargotectura(lead) !== false) {
      const q = quitarReserva(texto, reserva)
      if (q.quitado) { texto = q.texto; motivoOferta = [motivoOferta, 'Sin promoción no hay reserva: se quitó la oferta de reserva'].filter(Boolean).join('; ') }
    }
  }

  const decidir = async (decision: string, motivo: string, textoFinal = texto) => {
    // Aviso de IA (Política de Uso de Anthropic, 19-nov): la primera respuesta del agente a cada teléfono lleva la firma. Control fijo.
    if (vivo && !b.manual && !b.follow_up_id && (decision === 'aprobar' || decision === 'reescribir') && textoFinal.trim()) {
      const conAviso = await avisarSiToca(textoFinal, { canal: 'whatsapp_321', marca: EMPRESA.marca, telefono: String(b.telefono || '') || null, leadId: b.telefono ? null : lead?.id }).catch(() => textoFinal)
      if (conAviso !== textoFinal) { textoFinal = conAviso; if (decision === 'aprobar') { decision = 'reescribir'; motivo = `Primera respuesta: se agregó el aviso de IA. ${motivo}` } }
    }
    if (decision === 'aprobar' && enlaces.motivo) { decision = 'reescribir'; motivo = `${enlaces.motivo}. ${motivo}` }
    if (decision === 'aprobar' && motivoOferta) { decision = 'reescribir'; motivo = `${motivoOferta}. ${motivo}` }
    if (b.follow_up_id && decision === 'posponer') {
      await s.from('scheduled_follow_ups').update({ scheduled_at: new Date(Date.now() + 24 * H).toISOString() }).eq('id', b.follow_up_id)
    }
    if (b.follow_up_id && decision === 'bloquear') {
      await s.from('scheduled_follow_ups').update({ status: 'cancelled' }).eq('id', b.follow_up_id)
    }
    if (decision !== 'aprobar' && lead) {
      await s.from('lead_activities').insert({ lead_id: lead.id, type: 'nota', description: `🛡️ Supervisor: ${decision} — ${motivo}`.slice(0, 900), metadata: { origen: 'supervisor', decision, original, final: textoFinal } })
    }
    if (decision === 'bloquear' && lead) {
      await notificar({ nivel: 'info', departamento: 'seguimientos', titulo: `El supervisor frenó un mensaje a ${lead.nombre}`, detalle: `${motivo}\n\nTexto: ${texto.slice(0, 500)}`, enlace: `/leads/${lead.id}` }).catch(() => null)
    }
    // Registro de cada decisión sobre lo que escribió la IA (SPDP-SPD-2026-0009-R, traído de montestechec): entrada y salida enmascaradas
    // en `trazas` (entidad 'ia'). Lo escrito a mano no es decisión de IA. Nunca rompe el envío.
    if (!b.manual) {
      await registrarDecisionIA({
        modulo: vivo ? 'agente_whatsapp' : 'supervisor_seguimiento', modelo: String(b.modelo || (vivo ? 'agente_whatsapp' : 'seguimiento')),
        versionPrompt: String(b.version_prompt || VERSION_PROMPT_AGENTE), entrada: vivo ? String(b.mensaje_cliente || '') : original,
        salida: decision === 'bloquear' ? '' : textoFinal, leadId: vivo ? claveConversacion(lead?.id, String(b.telefono || '')) : lead?.id, decision, motivo,
      }, { costo: false }).catch(() => undefined)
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

  // Control fijo de citas (2026-10-29): nunca sale un «queda confirmada» sin su evento en el calendario (ver lib/control-citas.ts).
  if (vivo) {
    const c = await controlarCitaVivo({ telefono: String(b.telefono || ''), texto, lead })
    if (c?.decision === 'reescribir') return decidir('reescribir', c.motivo, c.texto)
  }

  // Enlaces de Google Calendar: son la agenda de Byron, nunca la sala de reunión. Se quitan sin IA (2026-10-27: se le envió a Vanesa).
  if (vivo && /https?:\/\/(www\.)?(google\.com\/calendar|calendar\.google\.com)\S*/i.test(texto)) {
    const sinEnlace = texto.replace(/[^.!?\n]*https?:\/\/(www\.)?(google\.com\/calendar|calendar\.google\.com)\S*[^.!?\n]*[.!?]?/gi, '').replace(/\s{2,}/g, ' ').trim()
    return decidir('reescribir', 'Enlace de la agenda interna quitado', sinEnlace.length >= 8 ? sinEnlace : 'Listo, queda agendado. Byron te envía el enlace de la reunión antes de la hora.')
  }

  // Montos (A2, traído de montestechec; regla C: ningún número lo escribe un modelo): en vivo, una oración con un monto de $100 o más que
  // no sale de la Lista de precios se quita y se dice que el valor lo confirma una persona. Se apaga en Automatizaciones («montos_agente»).
  if (vivo && montosEn(texto).some((m) => m.m2 || m.valor >= 100) && await activa('montos_agente', true)) {
    const filas = await listaDePrecios().catch(() => null)
    if (filas?.length) {
      const q = quitarMontosSinLista(texto, montosValidos(filas))
      if (q.quitados.length) {
        texto = q.texto
        motivoOferta = [motivoOferta, `Monto que no está en la lista de precios: quitado (${q.quitados.join(', ')})`].filter(Boolean).join('; ')
      }
    }
  }

  // Cierres pasivos prohibidos (Byron, 2026-10-25): «Quedo atento», «cuando tenga claridad me escribe». Se quitan sin IA.
  if (vivo) {
    const PASIVO = /[^.!?\n]*\b(quedo atent[oa]s?|quedamos atent[oa]s|cuando (tenga|tengas|tenga usted) (m[aá]s )?claridad|escr[ií]b[ae]me cuando (tenga|tengas)|me escribe cuando (tenga|pueda)|aqu[ií] estar[eé]|(cuando|apenas) (est[eé]s|est[eé]) list[oa]s?,? (me|nos) escribw*|(cuando|apenas) (tengas|tenga) tiempo,? (me|nos) escribw*)[^.!?\n]*[.!?]?/gi
    if (PASIVO.test(texto)) {
      const limpio = texto.replace(PASIVO, '').replace(/\s{2,}/g, ' ').replace(/\s+([.!?,])/g, '$1').trim()
      const primer = lead?.nombre ? String(lead.nombre).split(' ')[0] : ''
      return decidir('reescribir', 'Cierre pasivo prohibido («Quedo atento» / «cuando tenga claridad»)', limpio.length >= 8 ? limpio : `Gracias a usted${primer ? ', ' + primer : ''}. ¡Que tenga un buen día!`)
    }
  }

  // En vivo no hay revisión IA (Byron, 2026-10-27): reescribía respuestas correctas y confundía. El agente sigue sus instrucciones únicas y solo pasan los dos filtros fijos de arriba.
  if (vivo) return decidir('aprobar', 'En vivo: pasó los filtros fijos')

  // 2. Revisión IA del texto (gpt-4.1-mini). Si la IA falla, no se envía: se pospone (nunca sin supervisar).
  try {
    const res = await chatIA({ modulo: 'supervisor_mensajes', nivel: 'rapido', json: true, maxTokens: 700, temperature: 0, openaiModelo: 'gpt-4.1-mini',
        mensajes: [
          { role: 'system', content: `Eres el supervisor de mensajes de WhatsApp de ${EMPRESA.nombre} (Quito). Revisas un seguimiento automático ANTES de enviarlo.
REGLAS DURAS (si se violan: "reescribir" si se puede corregir quitando la parte problemática, "bloquear" si no):
- Nada de AFIRMAR precios, montos, descuentos, promociones ni plazos que no estén en la FICHA.
- NUNCA agregues preguntas que el agente no hizo; tampoco dejes una pregunta sobre algo que ya está en la FICHA o en la conversación.
- PREGUNTAR al cliente por su presupuesto, cuánto tiene o piensa invertir, si tiene el dinero, su forma de pago, el terreno, el plazo o quién decide está PERMITIDO y es OBLIGATORIO (así se califica): nunca lo quites ni lo reescribas. Lo prohibido es afirmar un monto que no sea oficial, no preguntarlo.
- Nada de promesas legales, contractuales o de resultados garantizados.
- No inventar proyectos, clientes, testimonios, cifras ni fechas.
- No mencionar la fecha ni la hora de una reunión o videollamada YA ocurrida (sí se puede proponer agendar una nueva).
- Tono cordial y profesional, español de Ecuador, trato de "usted" o "tú" consistente, máximo 600 caracteres, sin sonar a spam.
- No repetir casi igual un seguimiento anterior.
Si el mensaje cumple todas las reglas, apruébalo TAL CUAL. No lo edites por estilo, gusto ni para acortarlo.
Devuelve JSON: {"decision":"aprobar|reescribir|bloquear","texto":"texto final (igual al original si apruebas)","motivo":"máx 120 caracteres"}.` },
          { role: 'user', content: `FICHA: ${JSON.stringify(fichaSegura(lead))}\n\nSEGUIMIENTOS ANTERIORES:\n${(previos || []).map((p) => '- ' + sinDatosPersonales(String(p.description)).slice(0, 300)).join('\n') || '(ninguno)'}\n\nMENSAJE A REVISAR:\n${texto}` },
        ] })
    const r = JSON.parse(res.texto)
    if (r.decision === 'reescribir' && String(r.texto || '').trim().length > 20) return decidir('reescribir', r.motivo || 'Corregido', String(r.texto).trim().slice(0, 1000))
    if (r.decision === 'bloquear') return decidir('bloquear', r.motivo || 'Viola las reglas')
    return decidir('aprobar', r.motivo || 'OK')
  } catch (e: any) {
    // En vivo no se puede dejar al cliente sin respuesta: se envía el texto original (el agente ya tiene sus propias reglas).
    return decidir(vivo ? 'aprobar' : 'posponer', `Supervisor no disponible: ${String(e.message).slice(0, 100)}`)
  }
}

/**
 * Meses hasta que el cliente quiere empezar. Orden: lo que dice en este mensaje (y se anota en su ficha) → la ficha del lead → lo que
 * escribió antes en Chatwoot (también se anota). null: nunca lo dijo; entonces el sistema no ofrece la reserva por su cuenta.
 */
async function mesesDelLead(s: ReturnType<typeof getServiceClient>, leadId: string, mensajeCliente: string, telefono: string): Promise<number | null> {
  const ahora = new Date()
  const enEste = mesesHastaInicio([mensajeCliente], ahora)
  if (enEste !== null) {
    await guardarPlazo(s, leadId, recortePlazo(mensajeCliente), ahora).catch(() => null)
    return enEste
  }
  const ficha = await leerPlazo(s, leadId).catch(() => null)
  const deFicha = mesesHastaFecha(ficha?.inicio_estimado, ahora)
  if (deFicha !== null) return deFicha
  const conv = await conversacionChatwoot(telefono).catch(() => null)
  const previos = [...(conv?.msgs || [])].reverse().filter((m) => m.entrante).map((m) => m.texto).filter(Boolean)
  for (const t of previos) {
    const m = mesesHastaInicio([t], ahora)
    if (m === null) continue
    // Lo dijo en un mensaje anterior que no quedó en la ficha: se anota contando desde hoy (no se sabe qué día lo escribió).
    await guardarPlazo(s, leadId, recortePlazo(t), ahora).catch(() => null)
    return m
  }
  return null
}

/** La frase del cliente que dice el plazo (para la ficha): la oración donde aparece, máximo 120 letras. */
function recortePlazo(texto: string) {
  const frases = texto.split(/(?<=[.!?\n])\s*/).map((f) => f.trim()).filter(Boolean)
  return (frases.find((f) => mesesHastaInicio([f]) !== null) || texto).slice(0, 120)
}
