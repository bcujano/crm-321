// Estados de entrega de los mensajes de WhatsApp, vía el webhook de Chatwoot (un segundo webhook, aparte del que alimenta a los agentes).
// Chatwoot avisa cuando un mensaje saliente pasa a entregado/leído/fallido y cuando el cliente escribe. Con eso se mide cada seguimiento:
// ¿llegó?, ¿lo leyeron?, ¿falló y por qué?, ¿respondió y cuánto tardó? No envía nada ni responde a nadie.
import { createHmac, timingSafeEqual } from 'crypto'
import { after, NextRequest, NextResponse } from 'next/server'
import { comandar, esDireccion } from '@/lib/comandante'
import { etiquetarConversacion } from '@/lib/acciones-lead'
import { confirmaCita, fechaQuito } from '@/lib/citas-calendario'
import { marcarEstadoEvento } from '@/lib/google-calendar'
import { getServiceClient } from '@/lib/supabase'
import { responderConRecurso } from '@/lib/recursos-seguimiento'
import { entregarColaDireccion, notificar } from '@/lib/notificar'
import { aplicarBaja, aplicarCambioDeSituacion, aplicarPausa, clasificarRespuesta, detectarCambioDeSituacion } from '@/lib/cadencia'
import { actualizarEstadoEnvio, marcarRespuesta, traza, type EstadoEnvio } from '@/lib/trazabilidad'

export const maxDuration = 120

const iguales = (a: string, b: string) => { try { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y) } catch { return false } }

/** Chatwoot firma cada entrega con HMAC-SHA256 (secreto del webhook). Se aceptan las dos formas que usan sus versiones. */
function firmaValida(raw: string, request: NextRequest): boolean {
  const secreto = process.env.CHATWOOT_WEBHOOK_SECRET
  if (!secreto) return false
  const recibida = (request.headers.get('x-chatwoot-signature') || '').replace(/^sha256=/, '')
  const ts = request.headers.get('x-chatwoot-timestamp') || ''
  const candidatas = [createHmac('sha256', secreto).update(`${ts}.${raw}`).digest('hex'), createHmac('sha256', secreto).update(raw).digest('hex')]
  return !!recibida && candidatas.some((c) => iguales(c, recibida))
}

const AUTORESPUESTA = /gracias por (comunicarte|contactarte|contactarnos|escribirnos|escribir|tu mensaje)|¿?\s*c[oó]mo (podemos|puedo) ayudarte|mensaje autom[aá]tico|respuesta autom[aá]tica|fuera (del|de) horario|horario de atenci[oó]n|te (responderemos|contestaremos) (a la brevedad|pronto|lo antes)/i
const esAutorespuesta = (t: string) => t.length < 400 && AUTORESPUESTA.test(t)

const ESTADOS: Record<string, EstadoEnvio> = { sent: 'enviado', delivered: 'entregado', read: 'leido', failed: 'fallido', '0': 'enviado', '1': 'entregado', '2': 'leido', '3': 'fallido' }

export async function POST(request: NextRequest) {
  const raw = await request.text()
  if (!firmaValida(raw, request)) return NextResponse.json({ error: 'Firma inválida' }, { status: 401 })
  let b: Record<string, any>
  try { b = JSON.parse(raw) } catch { return NextResponse.json({ error: 'Cuerpo inválido' }, { status: 400 }) }
  const evento = String(b.event || '')
  const tipo = String(b.message_type ?? '')
  try {
    // 0) Escalamiento a una persona: el agente dice «le contacta un asesor» y deja la conversación en modo humano. Antes NADIE se enteraba: ahora llega un aviso de inmediato.
    const aviso = async (convId: unknown, tel: string, motivo: string) => {
      const t9 = tel.replace(/\D/g, '').slice(-9); if (t9.length < 9) return
      const { data: l } = await getServiceClient().from('leads').select('id,nombre,telefono,es_prueba,temperature,stage').like('telefono', `%${t9}`).order('created_at', { ascending: false }).limit(1).maybeSingle()
      if (!l || l.es_prueba) return
      await getServiceClient().from('scheduled_follow_ups').update({ status: 'cancelled' }).eq('lead_id', l.id).eq('status', 'pending')   // si lo atiende una persona, el automático se calla
      await notificar({ nivel: 'importante', departamento: 'ventas', clave: `escalado-${convId}-${new Date().toISOString().slice(0, 10)}`, titulo: `🙋 ${l.nombre || 'Un lead'} necesita a una persona`, detalle: `${motivo}\nTeléfono ${l.telefono}. El agente ya no responde en esa conversación (modo humano): llámalo o escríbele tú.`, enlace: `/leads/${l.id}` }).catch(() => undefined)
    }
    if (evento === 'message_created' && (tipo === 'outgoing' || tipo === '1') && (b.private === true) && /ESCALADO A HUMANO/i.test(String(b.content || ''))) {
      const dijo = String(b.content).match(/Dijo:\s*([\s\S]*?)(?:\n|$)/)?.[1] || ''
      await aviso(b.conversation?.id, String(b.conversation?.meta?.sender?.phone_number || b.conversation?.contact_inbox?.source_id || ''), dijo ? `Dijo: «${dijo.slice(0, 160)}»` : 'El agente lo escaló a una persona.')
      return NextResponse.json({ ok: true })
    }
    // Solo cuando la etiqueta «humano» ACABA de ponerse (no en cada actualización de una conversación que ya la tiene).
    const cambioEtiquetas = (Array.isArray(b.changed_attributes) ? b.changed_attributes : []).find((x: any) => x && x.labels)?.labels
    if (evento === 'conversation_updated' && Array.isArray(b.labels) && b.labels.includes('humano') && cambioEtiquetas && !(cambioEtiquetas.previous_value || []).includes('humano')) {
      await aviso(b.id, String(b.meta?.sender?.phone_number || b.contact_inbox?.source_id || ''), 'La conversación quedó en modo humano.')
      return NextResponse.json({ ok: true })
    }
    // 1) Un mensaje saliente cambió de estado
    if ((evento === 'message_updated' || evento === 'message_created') && (tipo === 'outgoing' || tipo === '1') && b.id) {
      const estado = ESTADOS[String(b.status ?? '').toLowerCase()]
      if (estado) {
        const error = b.content_attributes?.external_error || b.external_error || null
        await actualizarEstadoEnvio(Number(b.id), estado, error ? String(error) : null)
      }
      return NextResponse.json({ ok: true })
    }
    // 2) El cliente escribió: se marca la respuesta del último seguimiento y, si fue un botón, cuál
    if (evento === 'message_created' && (tipo === 'incoming' || tipo === '0')) {
      const tel = String(b.sender?.phone_number || b.conversation?.meta?.sender?.phone_number || '').replace(/\D/g, '')
      // Dirección le escribe al número de ventas: es una ORDEN para el gerente IA (no un lead). Se silencia al agente en esa conversación y se ejecuta.
      if (tel.length >= 9 && esDireccion(tel)) {
        const idMsg = String(b.id || '')
        const dbc = getServiceClient()
        const { data: visto } = idMsg ? await dbc.from('trazas').select('id').eq('entidad', 'comandante_msg').eq('entidad_id', idMsg).limit(1) : { data: [] }
        if (!visto?.length && String(b.content || '').trim()) {
          await traza('comandante_msg', idMsg, 'recibido', {})
          const conv = Number(b.conversation?.id ?? b.conversation_id) || null
          if (conv && !((b.conversation?.labels || []) as string[]).includes('humano')) await etiquetarConversacion(conv, 'humano').catch(() => undefined)
          after(async () => { await entregarColaDireccion(tel).catch(() => 0); await comandar(tel, String(b.content)) })
        }
        return NextResponse.json({ ok: true, comandante: true })
      }
      if (tel.length >= 9) {
        const { data: lead } = await getServiceClient().from('leads').select('id,nombre,es_prueba,stage').like('telefono', `%${tel.slice(-9)}`).order('created_at', { ascending: false }).limit(1).maybeSingle()
        if (lead) {
          const texto = String(b.content || '')
          // Respuesta automática de un negocio («Gracias por comunicarte con…, ¿cómo podemos ayudarte?»): no es el lead respondiendo. No cuenta como respuesta, no avisa ni pausa.
          if (esAutorespuesta(texto)) { await traza('lead', lead.id, 'autorespuesta', { texto: texto.slice(0, 200) }); return NextResponse.json({ ok: true, autorespuesta: true }) }
          // El botón de una plantilla pide un recurso (audio, video, PDF…): se responde antes de marcar la respuesta.
          await responderConRecurso({ leadId: lead.id, texto, cuenta: Number(b.account?.id) || null, conversacion: Number(b.conversation?.id ?? b.conversation_id) || null }).catch(() => false)
          await marcarRespuesta(lead.id, texto)
          // Confirma la videollamada (respuesta al recordatorio del día o a la propuesta): la cita pasa a «confirmada» y dirección se entera.
          // Pide que lo llamen o hablar con una persona: el aviso a dirección sale SIEMPRE, haga lo que haga el agente (regla, no sugerencia).
          if (/\b(ll[aá]m(e|en|ame|enme|eme|arme|arnos)|atendamos (una |la )?llamada|hablar con (alguien|una persona|byron|un asesor|un humano)|que me (llamen|contacten|llame)|me (puede|pueden) llamar|prefiero (una )?llamada)\b/i.test(texto)) {
            const { data: lt } = await getServiceClient().from('leads').select('telefono').eq('id', lead.id).maybeSingle()
            await notificar({ nivel: 'importante', departamento: 'ventas', clave: `pide-llamada-${lead.id}-${new Date().toISOString().slice(0, 10)}`, titulo: `📞 ${lead.nombre || 'Un lead'} pidió que lo llamen`, detalle: `Escribió: «${texto.slice(0, 160)}»\nTeléfono: ${lt?.telefono || '—'}`, enlace: `/leads/${lead.id}` }).catch(() => undefined)
          }
          // Pidió el audio de Byron (botón «Mejor un audio»): el texto automático le promete que Byron se lo graba, así que el aviso sale siempre.
          if (/^\s*mejor un audio\s*$/i.test(texto)) {
            await notificar({ nivel: 'importante', departamento: 'ventas', clave: `pide-audio-${lead.id}-${new Date().toISOString().slice(0, 10)}`, titulo: `🎙️ ${lead.nombre || 'Un lead'} pidió tu audio`, detalle: 'Tocó «Mejor un audio». Se le dijo que se lo grabas y se lo envías por aquí: grábalo hoy.', enlace: `/leads/${lead.id}` }).catch(() => undefined)
          }
          if (confirmaCita(texto)) {
            const { data: cita } = await getServiceClient().from('citas').select('id,fecha_hora,google_event_id').eq('lead_id', lead.id).eq('estado', 'programada').gte('fecha_hora', new Date().toISOString()).order('fecha_hora').limit(1).maybeSingle()
            if (cita) {
              await getServiceClient().from('citas').update({ estado: 'confirmada' }).eq('id', cita.id)
              if (cita.google_event_id) await marcarEstadoEvento(cita.google_event_id, 'confirmada').catch(() => undefined)
              await notificar({ nivel: 'importante', departamento: 'ventas', clave: `cita-confirmada-${cita.id}`, titulo: `✅ ${lead.nombre || 'El lead'} confirmó la videollamada`, detalle: `${fechaQuito(cita.fecha_hora)} · respondió «${texto.slice(0, 80)}»`, enlace: `/leads/${lead.id}` }).catch(() => undefined)
            }
          }
          // Baja expresa → se apaga todo; «ahora no / más adelante» → 45 días de pausa; cualquier otra respuesta → 3 días para que hable una persona.
          const clase = clasificarRespuesta(texto)
          // Aviso a dirección: un lead respondió a un seguimiento. Es lo más caliente que hay; si la conversación está en modo humano el agente NO responde y hay que contestarle.
          if (!lead.es_prueba && clase !== 'baja' && clase !== 'pausa' && clase !== 'larga') {
            const { data: reciente } = await getServiceClient().from('seguimiento_envios').select('id').eq('lead_id', lead.id).gte('enviado_at', new Date(Date.now() - 72 * 3600e3).toISOString()).limit(1)
            if (reciente?.length) {
              const humano = ((b.conversation?.labels || []) as string[]).includes('humano')
              const hora = new Date().toISOString().slice(0, 13)
              await notificar({ nivel: 'importante', departamento: 'ventas', clave: `resp-seg-${lead.id}-${hora}`, titulo: `${lead.nombre || 'Un lead'} respondió al seguimiento`, detalle: `«${texto.slice(0, 160)}»${humano ? '\n⚠️ La conversación está en modo humano: el agente NO responde. Contéstale tú.' : ''}`, enlace: `/leads/${lead.id}` }).catch(() => undefined)
            }
          }
          // Un lead «nuevo» que contesta de verdad a un seguimiento ya no es nuevo: pasa a «contactado» (solo con respuesta real, no baja ni pausa).
          if (!lead.es_prueba && !clase && lead.stage === 'nuevo') {
            const dbe = getServiceClient()
            const { data: previo } = await dbe.from('seguimiento_envios').select('id').eq('lead_id', lead.id).gte('enviado_at', new Date(Date.now() - 72 * 3600e3).toISOString()).limit(1)
            if (previo?.length) {
              const { error: errEtapa } = await dbe.from('leads').update({ stage: 'contactado' }).eq('id', lead.id).eq('stage', 'nuevo')
              if (!errEtapa) await dbe.from('lead_activities').insert({ lead_id: lead.id, type: 'cambio_etapa', description: 'Cambió de nuevo a contactado', metadata: { origen: 'respuesta_a_seguimiento', de: 'nuevo', a: 'contactado' } })
            }
          }
          if (clase === 'baja') await aplicarBaja(lead.id, texto)
          else if (clase === 'larga') await aplicarPausa(lead.id, 90, texto)
          else if (clase === 'pausa') await aplicarPausa(lead.id, 45, texto)
          else {
            const sit = lead.es_prueba ? { cambio: false, vendioTerreno: false } : detectarCambioDeSituacion(texto)
            if (sit.cambio) {
              const r = await aplicarCambioDeSituacion(lead.id, texto, sit.vendioTerreno)
              await notificar({ nivel: 'importante', departamento: 'ventas', clave: `cambio-situacion-${lead.id}-${new Date().toISOString().slice(0, 10)}`, titulo: `🔄 ${lead.nombre || 'Un lead'} cambió de situación`, detalle: `Escribió: «${texto.slice(0, 160)}»\nSe cortaron ${r.cortados} mensajes de su etapa. No es una baja: retómalo con una pregunta (qué hará ahora, otro predio, qué hará con el dinero).`, enlace: `/leads/${lead.id}` }).catch(() => undefined)
            } else await aplicarPausa(lead.id, 3, texto)
          }
        }
      }
      return NextResponse.json({ ok: true })
    }
  } catch (e) {
    await traza('chatwoot', String(b.id || ''), 'error_procesando_evento', { evento, error: e instanceof Error ? e.message : String(e) })
  }
  return NextResponse.json({ ok: true, ignorado: true })
}
