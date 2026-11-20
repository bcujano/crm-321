import { NextRequest, NextResponse, after } from 'next/server'
import { extraerCodigo } from '@/lib/marketing/atribucion'
import { extraerRefPersonal } from '@/lib/redes-lead'
import { unirTelefonoDeRedes } from '@/lib/redes-lead-servidor'
import { alRecibirMensaje, calificarLead } from '@/lib/pipeline'
import { limpiarActividad } from '@/lib/notas-lead'
import { avisarError, resumirError } from '@/lib/errores'
import { empresaDeSolicitud } from '@/lib/empresa-solicitud'
import { sincronizarEventosWhatsapp } from '@/lib/meta-eventos-whatsapp'
import { createLead, updateLead, createActivity, getLeads, upsertLeadByPhone, sanitizeBudget, detectServiceType, autoActivateSequence, shouldActivateSequence, getLeadById } from '@/lib/leads-service'
import { getServiceClient } from '@/lib/supabase'
import { secuencias } from '@/lib/sequences'
import { plantillasInmo } from '@/lib/inmo-whatsapp'
import { vigilar } from '@/lib/vigilancia'
import { frasePorProyecto, primerNombre, PLANTILLAS_INMO, plantillaDelPaso } from '@/lib/inmo-plantillas-copy'
import { registrarEnvio } from '@/lib/trazabilidad'
import { appHost } from '@/lib/empresa'
import { verifyWebhookSecret } from '@/lib/webhook-secreto'
import { leerOferta } from '@/lib/oferta-agente-servidor'
import { grupoPrueba } from '@/lib/prueba-seguimiento'
import { guiaSeguimientoOferta, textoSeguimientoOferta } from '@/lib/oferta-agente'
import { esCargotectura } from '@/lib/enlace-proyectos'
import { puedeAtender } from '@/lib/clasificacion'
import { prepararBienvenida } from '@/lib/aiuda/bienvenida'
import { aplicarBaja } from '@/lib/cadencia'

/**
 * Get the default agent ID (first superadmin/admin) for auto-assignment.
 * Caches for 5 minutes to avoid repeated DB queries.
 */
let cachedDefaultAgentId: string | null = null
let cacheExpiry = 0

async function getDefaultAgentId(): Promise<string | null> {
  if (cachedDefaultAgentId && Date.now() < cacheExpiry) return cachedDefaultAgentId
  const supabase = getServiceClient()
  const { data } = await supabase
    .from('agents')
    .select('id, role')
    .eq('active', true)
    .in('role', ['superadmin', 'admin'])
    .order('created_at', { ascending: true })
    .limit(1)
  cachedDefaultAgentId = data?.[0]?.id ?? null
  cacheExpiry = Date.now() + 5 * 60 * 1000 // 5 min cache
  return cachedDefaultAgentId
}

// CREATOR (propuestas de AiUDA) tiene su propia clave y solo puede dar de alta leads y registrar actividades.
const ACCIONES_CREATOR = ['new_lead', 'log_activity']

export async function POST(request: NextRequest) {
  const origen = verifyWebhookSecret(request.headers.get('x-webhook-secret'))
  if (!origen) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  // Empresa de la llamada (clave en x-empresa-clave o ?e=); sin clave, la empresa 321.
  const empresaId = await empresaDeSolicitud(request)
  if (!empresaId) return NextResponse.json({ error: 'Clave de empresa inválida' }, { status: 401 })

  try {
    const body = await request.json()
    const { action, data } = body

    if (origen === 'creator' && !ACCIONES_CREATOR.includes(action)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    switch (action) {
      case 'new_lead': {
        // Smart upsert: if phone exists, update instead of creating duplicate
        if (data.telefono) {
          // Extract activity description before upserting (not a lead column)
          const activityDesc = data.activity_description
          delete data.activity_description
          // El agente despidió al lead por no cumplir los requisitos (sin terreno, sin el 50 %, sin fecha) o sin intención: chao definitivo.
          const descartado = data.next_action === 'cerrar_descartado'
          delete data.next_action
          // Pieza de contenido: el mensaje del cliente trae «(Ref: R-4F7K)» cuando entró por un enlace nuestro de WhatsApp.
          const refEnMensaje = extraerCodigo(activityDesc) ?? extraerCodigo(data.notas)
          if (!data.pieza_codigo && refEnMensaje) { data.pieza_codigo = refEnMensaje; data.pieza_via = 'codigo_whatsapp' }
          // Llegó desde el mensaje privado de un comentario («(Ref: … · IG-7KQ2MX)»): su lead de redes recibe el teléfono y sigue siendo el mismo.
          if (extraerRefPersonal(`${activityDesc} ${data.notas}`)) await unirTelefonoDeRedes(String(data.telefono), `${activityDesc} ${data.notas}`).catch((e) => console.error('[redes→whatsapp]', e))

          // Strip fields that don't exist in the leads table
          delete data.agente_asignado

          // Auto-assign to default agent if no agent specified
          if (!data.agent_id) {
            data.agent_id = await getDefaultAgentId()
          }

          // Normalize ultimo_contacto to ISO format if present
          if (data.ultimo_contacto && typeof data.ultimo_contacto === 'string' && data.ultimo_contacto.includes('/')) {
            try {
              const [datePart, timePart] = data.ultimo_contacto.split(' - ')
              const [y, m, d] = datePart.split('/')
              data.ultimo_contacto = new Date(`${y}-${m}-${d}T${timePart || '00:00'}:00-05:00`).toISOString()
            } catch { data.ultimo_contacto = new Date().toISOString() }
          }

          // Orígenes que manda el iAgente y no existen en el enum lead_source (el insert fallaba con 500).
          const ORIGENES: Record<string, string> = { meta_ads: 'facebook', proppit: 'portal_inmobiliario' }
          if (data.source && ORIGENES[data.source]) data.source = ORIGENES[data.source]

          data.empresa_id = empresaId
          const { lead, isNew } = await upsertLeadByPhone(data)
          if (descartado && !(lead as { no_contactar?: boolean | null }).no_contactar && !String(lead.stage).startsWith('cerrado_ganado')) {
            after(() => aplicarBaja(lead.id, 'El agente lo despidió: no cumple los requisitos para arrancar o no tiene intención real.', true)
              .then(() => updateLead(lead.id, { stage: 'cerrado_perdido' })).catch((e) => console.error('[descartado]', e)))
          }

          // Auto-log activity if description provided
          // Con «(Ref: …)» de una pieza, la actividad queda marcada: el embudo diario cuenta cada conversación desde una pieza, sea lead nuevo o no.
          const metaRef = refEnMensaje ? { origen: 'ref_whatsapp', pieza: refEnMensaje } : undefined
          if (activityDesc) {
            await createActivity({
              lead_id: lead.id,
              type: 'mensaje',
              description: limpiarActividad(String(activityDesc)),
              ...(metaRef ? { metadata: metaRef } : {}),
            })
          } else if (metaRef) {
            await createActivity({ lead_id: lead.id, type: 'nota', description: `Escribió por WhatsApp desde la pieza ${refEnMensaje}.`, metadata: metaRef }).catch(() => undefined)
          }
          // CRM vivo: mover etapa por señales y calificar con IA, sin demorar la respuesta a n8n.
          // Después: si vino de un anuncio a WhatsApp, Meta recibe la etapa nueva (lib/meta-eventos-whatsapp.ts).
          after(() => alRecibirMensaje(lead.id, isNew).then(() => undefined).catch((e) => console.error('[pipeline]', e))
            .then(() => sincronizarEventosWhatsapp({ leadId: lead.id })).catch((e) => console.error('[meta-eventos]', e)))

          return NextResponse.json({
            success: true,
            message: isNew ? 'Lead registrado' : 'Lead actualizado',
            lead_id: lead.id,
            is_new: isNew,
          })
        }
        // No phone — sanitize and create
        if (data.presupuesto_estimado !== undefined) {
          data.presupuesto_estimado = sanitizeBudget(data.presupuesto_estimado)
        }
        if (data.servicio_detalle) {
          data.service_type = detectServiceType(data.servicio_detalle)
        }
        // Auto-assign to default agent if no agent specified
        if (!data.agent_id) {
          data.agent_id = await getDefaultAgentId()
        }
        const lead = await createLead(data)
        after(() => calificarLead(lead.id).then(() => undefined).catch((e) => console.error('[calificar]', e)))
        return NextResponse.json({ success: true, message: 'Lead registrado', lead_id: lead.id })
      }

      case 'update_lead': {
        const { id, ...updates } = data
        if (updates.presupuesto_estimado !== undefined) {
          updates.presupuesto_estimado = sanitizeBudget(updates.presupuesto_estimado)
        }
        // Check for stage change before update
        let oldStage: string | null = null
        if (updates.stage) {
          const oldLead = await getLeadById(id)
          oldStage = oldLead.stage
        }
        const lead = await updateLead(id, updates)
        // Auto-activate sequence on stage change
        let sequenceActivated = false
        if (updates.stage && oldStage && shouldActivateSequence(oldStage, updates.stage)) {
          try {
            sequenceActivated = await autoActivateSequence(id, updates.stage)
          } catch (seqErr) {
            console.error('[Webhook] autoActivateSequence error:', seqErr)
          }
        }
        return NextResponse.json({ success: true, message: 'Lead actualizado', lead, sequence_activated: sequenceActivated })
      }

      case 'log_activity': {
        const activity = await createActivity(data)
        // CREATOR avisa «Propuesta ACEPTADA»: se prepara la bienvenida de AiUDA con los componentes del paquete (no sale sin aprobación).
        const md = (data?.metadata || {}) as Record<string, unknown>
        if (origen === 'creator' && md.estado === 'aceptada' && data?.lead_id) {
          await prepararBienvenida({ lead_id: String(data.lead_id), componentes: md.componentes, propuesta: (md.numero as string) || null }).catch((e) => console.error('[bienvenida aiuda]', e))
        }
        return NextResponse.json({ success: true, message: 'Actividad registrada', activity_id: activity.id })
      }

      case 'follow_up_sent': {
        const { lead_id, ...activityData } = data
        await createActivity({
          lead_id,
          type: 'seguimiento_auto',
          description: activityData.message || 'Seguimiento automático enviado',
          metadata: activityData,
        })
        await updateLead(lead_id, {
          ultimo_contacto: new Date().toISOString(),
          seguimientos_enviados: data.seguimientos_enviados,
        })
        return NextResponse.json({ success: true, message: 'Seguimiento registrado' })
      }

      case 'envio_whatsapp': {
        // n8n avisa de CADA mensaje que envía (o que no pudo enviar): queda registrado con su plantilla, variante e identificadores de Chatwoot.
        const d = (data || body) as Record<string, unknown>
        const r = await registrarEnvio({
          follow_up_id: (d.follow_up_id as string) || null, lead_id: (d.lead_id as string) || null, secuencia: (d.secuencia as string) || null, paso: d.paso != null ? Number(d.paso) : null,
          modo: d.modo === 'libre' ? 'libre' : 'plantilla', plantilla: (d.plantilla as string) || null, variante: (d.variante as string) || null, texto: (d.texto as string) || null,
          chatwoot_conversation_id: d.chatwoot_conversation_id != null ? Number(d.chatwoot_conversation_id) : null, chatwoot_message_id: d.chatwoot_message_id != null ? Number(d.chatwoot_message_id) : null,
          wamid: (d.wamid as string) || null, estado: d.ok === false ? 'fallido' : 'enviado', error_detalle: (d.error as string) || null,
        })
        return NextResponse.json({ success: true, ...r })
      }

      case 'mark_follow_up_done': {
        // Accept follow_up_id from multiple possible locations for n8n compatibility
        const rawId = data?.follow_up_id || data?.id || body?.follow_up_id || body?.id
        const follow_up_id = typeof rawId === 'string' ? rawId.trim() : rawId
        const followUpStatus = (data?.status || body?.status || 'sent').toString().trim()
        console.log('[Webhook] mark_follow_up_done:', { follow_up_id, followUpStatus })
        if (!follow_up_id) {
          return NextResponse.json({ error: 'follow_up_id is required. Send it in data.follow_up_id or data.id' }, { status: 400 })
        }

        const supabase = getServiceClient()

        // Idempotente (2026-11-11): si n8n repite la llamada para un seguimiento ya marcado con el mismo estado, no se duplica
        // la actividad ni el contador.
        const { data: previo } = await supabase.from('scheduled_follow_ups').select('status,completed_at').eq('id', follow_up_id).maybeSingle()
        if (previo?.completed_at && previo.status === followUpStatus) {
          return NextResponse.json({ success: true, ya_marcado: true })
        }

        // Update the follow-up record
        const { data: followUp, error: updateError } = await supabase
          .from('scheduled_follow_ups')
          .update({
            status: followUpStatus,
            completed_at: new Date().toISOString(),
          })
          .eq('id', follow_up_id)
          .select('*, leads(id, nombre, telefono, seguimientos_enviados)')
          .single()

        if (updateError) {
          console.error('Error updating follow-up:', updateError)
          return NextResponse.json({ error: 'Failed to update follow-up' }, { status: 500 })
        }

        const leadId = followUp.lead_id
        const currentCount = followUp.leads?.seguimientos_enviados ?? 0

        // Log activity on the lead — include message text if provided by n8n
        const messageText = data?.message_text || body?.message_text || ''
        const isManual = !followUp.sequence_id
        const prefix = isManual ? 'Mensaje manual' : `Seguimiento auto (paso ${followUp.step_number})`
        const statusLabel = followUpStatus === 'sent' ? 'enviado' : 'falló'
        const description = messageText
          ? `${prefix} ${statusLabel}: "${messageText.substring(0, 300)}${messageText.length > 300 ? '...' : ''}"`
          : `${prefix} ${statusLabel}`

        // El seguimiento ya quedó marcado: si la actividad o el contador fallan (Supabase intermitente, PGRST102), se registra el
        // error y se responde 200 igual, para que n8n no dé la corrida por fallida (infraestructura, 2026-11-11).
        try {
          await createActivity({
            lead_id: leadId,
            type: 'seguimiento_auto',
            description,
            metadata: {
              follow_up_id,
              sequence_id: followUp.sequence_id,
              step_number: followUp.step_number,
              status: followUpStatus,
              message_text: messageText || undefined,
            },
          })
        } catch (e) {
          console.error('[Webhook] mark_follow_up_done: no se pudo crear la actividad', e)
        }

        let proximo: string | null = null
        try {
          // Update lead.ultimo_contacto and increment seguimientos_enviados
          const leadUpdates: Record<string, unknown> = {
            ultimo_contacto: new Date().toISOString(),
            seguimientos_enviados: currentCount + 1,
          }

          // Find the next pending follow-up for this lead
          const { data: nextFollowUps } = await supabase
            .from('scheduled_follow_ups')
            .select('scheduled_at')
            .eq('lead_id', leadId)
            .eq('status', 'pending')
            .order('scheduled_at', { ascending: true })
            .limit(1)

          proximo = nextFollowUps?.[0]?.scheduled_at ?? null
          leadUpdates.proximo_seguimiento = proximo

          await updateLead(leadId, leadUpdates)
        } catch (e) {
          console.error('[Webhook] mark_follow_up_done: no se pudo actualizar el lead', e)
        }

        // === LOG: tabla follow_up_logs + Google Sheets (best-effort, no bloquea) ===
        const tipo: 'manual' | 'secuencia' = isManual ? 'manual' : 'secuencia'
        const estado: 'enviado' | 'fallido' = followUpStatus === 'sent' ? 'enviado' : 'fallido'
        const leadName = (followUp.leads as { nombre?: string } | null)?.nombre ?? ''
        const leadPhone = (followUp.leads as { telefono?: string } | null)?.telefono ?? ''

        // 1) Insert en tabla follow_up_logs
        try {
          await supabase.from('follow_up_logs').insert({
            follow_up_id,
            lead_id: leadId,
            lead_name: leadName,
            lead_phone: leadPhone,
            tipo,
            sequence_id: followUp.sequence_id,
            step_number: followUp.step_number,
            message_text: messageText,
            estado,
          })
        } catch (logErr) {
          console.error('[follow_up_logs] insert error (no bloqueante):', logErr)
        }

        // 2) Append a Google Sheets DATA 321 INMO > "Seguimientos Enviados"
        try {
          const { appendFollowUpLog } = await import('@/lib/google-sheets')
          const fechaHora = new Date().toLocaleString('sv-SE', {
            timeZone: 'America/Guayaquil',
            year: 'numeric', month: '2-digit', day: '2-digit',
            hour: '2-digit', minute: '2-digit', second: '2-digit',
            hour12: false,
          }).replace(' ', ' ').replace(/-/g, '/')
          const tipoLabel = isManual
            ? 'manual'
            : `secuencia (paso ${followUp.step_number ?? '?'})`
          await appendFollowUpLog({
            fecha_hora: fechaHora,
            telefono: leadPhone,
            lead: leadName,
            tipo: tipoLabel,
            mensaje: messageText,
            estado: estado === 'enviado' ? 'Enviado' : 'Fallido',
          })
        } catch (sheetErr) {
          console.error('[Google Sheets] append error (no bloqueante):', sheetErr)
        }

        return NextResponse.json({
          success: true,
          message: 'Follow-up marked as ' + followUpStatus,
          next_follow_up: proximo,
        })
      }

      default:
        return NextResponse.json({ error: `Unknown action: ${action}` }, { status: 400 })
    }
  } catch (error) {
    console.error('Webhook error:', error)
    await avisarError(resumirError(error, request.nextUrl.pathname, request.method))
    return NextResponse.json({ error: 'Webhook processing error' }, { status: 500 })
  }
}

export async function GET(request: NextRequest) {
  // Las consultas devuelven datos de leads: solo n8n puede leer.
  if (verifyWebhookSecret(request.headers.get('x-webhook-secret')) !== 'n8n') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const type = searchParams.get('type')

  try {
    switch (type) {
      case 'pending_follow_ups': {
        const leads = await getLeads()
        const now = new Date()
        const pending = leads.filter(
          (l) => l.proximo_seguimiento && new Date(l.proximo_seguimiento) <= now && !l.stage.startsWith('cerrado')
        )
        return NextResponse.json({ success: true, follow_ups: pending })
      }

      case 'hot_leads': {
        const leads = await getLeads({ temperature: 'caliente' })
        const active = leads.filter((l) => !l.stage.startsWith('cerrado'))
        return NextResponse.json({ success: true, leads: active })
      }

      case 'due_follow_ups': {
        // Este aviso llega cada ~10 min desde n8n: se aprovecha para vigilar respuestas sin atender y recordar citas (después de responder, sin demorarlo).
        after(() => vigilar().catch(() => undefined))
        const supabase = getServiceClient()
        const now = new Date().toISOString()

        const { data: dueFollowUps, error: queryError } = await supabase
          .from('scheduled_follow_ups')
          .select(`
            id,
            lead_id,
            sequence_id,
            message_template,
            scheduled_at,
            step_number,
            leads (
              nombre,
              telefono,
              stage,
              temperature,
              ultimo_contacto,
              ultimo_inbound_at,
              servicio_detalle,
              service_type,
              presupuesto_estimado,
              notas,
              cotizacion_numero,
              cotizacion_monto,
              source,
              familia,
              ubicacion_proyecto,
              metros_cuadrados,
              created_at
            )
          `)
          .eq('status', 'pending')
          .lte('scheduled_at', now)
          .order('scheduled_at', { ascending: true })

        if (queryError) {
          console.error('Error querying due follow-ups:', queryError)
          return NextResponse.json({ error: 'Failed to query follow-ups' }, { status: 500 })
        }

        // Plantilla e imagen/video de cada paso: se leen de la secuencia en el momento del envío (siempre lo vigente).
        const seqs = await secuencias()
        const meta = await plantillasInmo()
        const aprobadas = new Set(meta.plantillas.filter((p) => p.estado === 'APPROVED').map((p) => p.nombre))
        // Oferta vigente (Black Friday, Byron 2026-11-07): todo seguimiento de cargotectura la empuja. Fuera de 24 h, plantilla abierta.
        const ofertaEstado = await leerOferta(supabase).catch(() => null)
        const oferta = ofertaEstado?.estado === 'vigente' ? ofertaEstado.oferta : null
        const ABIERTA = 'seguimiento_personalizado_321'
        const abierta = meta.plantillas.find((p) => p.nombre === ABIERTA && p.estado === 'APPROVED')
        // Bajas y pausas (SQL 052; si aún no existen las columnas, la consulta falla y se sigue sin ese filtro) y qué plantillas ya recibió cada lead.
        const idsLeads = [...new Set((dueFollowUps ?? []).map((f: Record<string, unknown>) => String(f.lead_id)))]
        const estadoLead = new Map<string, { no_contactar?: boolean; pausa_hasta?: string | null }>()
        if (idsLeads.length) {
          const { data: est } = await supabase.from('leads').select('id,no_contactar,pausa_hasta').in('id', idsLeads)
          for (const e of est || []) estadoLead.set(e.id as string, e as never)
        }
        // Frase natural del proyecto de cada lead (SQL 058): si la columna aún no existe, la consulta falla y se usa la frase de siempre.
        const frasesLead = new Map<string, string>()
        if (idsLeads.length) {
          const { data: fr, error: ef } = await supabase.from('leads').select('id,frase_proyecto').in('id', idsLeads)
          if (!ef) for (const f of fr || []) if (f.frase_proyecto) frasesLead.set(f.id as string, f.frase_proyecto as string)
        }
        const yaRecibidas = new Map<string, string[]>()
        if (idsLeads.length) {
          const { data: env } = await supabase.from('seguimiento_envios').select('lead_id,plantilla,enviado_at').in('lead_id', idsLeads).not('plantilla', 'is', null).neq('estado', 'fallido').order('enviado_at', { ascending: false }).limit(2000)
          for (const e of env || []) { const a = yaRecibidas.get(e.lead_id as string) || []; a.push(e.plantilla as string); yaRecibidas.set(e.lead_id as string, a) }
        }
        const ahoraMs = Date.now()
        // Clientes de la línea IA: su seguimiento sale por el número de AiUDA (lib/aiuda/seguimiento.ts), nunca por el de 321. Lo que les quede aquí se cancela.
        const deAiuda = (dueFollowUps ?? []).filter((f: Record<string, unknown>) => !puedeAtender('321', f.leads as { familia?: string } | null)).map((f: Record<string, unknown>) => String(f.id))
        if (deAiuda.length) await supabase.from('scheduled_follow_ups').update({ status: 'cancelled' }).in('id', deAiuda).eq('status', 'pending')
        // Grupo de control de la prueba (lib/prueba-seguimiento.ts): 1 de cada 5 leads nuevos desde el 17-nov no recibe plantillas de las
        // secuencias; lo atienden el agente, el filtro de 24 h y las personas. Su pendiente se cancela una vez, con nota en el lead.
        const deControl = (dueFollowUps ?? []).filter((f: Record<string, unknown>) => !!f.sequence_id && grupoPrueba(String(f.lead_id), (f.leads as { created_at?: string } | null)?.created_at) === 'control')
        if (deControl.length) {
          await supabase.from('scheduled_follow_ups').update({ status: 'cancelled' }).in('id', deControl.map((f: Record<string, unknown>) => String(f.id))).eq('status', 'pending')
          for (const id of [...new Set(deControl.map((f: Record<string, unknown>) => String(f.lead_id)))]) {
            const { data: yaNota } = await supabase.from('lead_activities').select('id').eq('lead_id', id).eq('type', 'seguimiento_auto').like('description', 'Grupo de control%').limit(1)
            if (!yaNota?.length) await createActivity({ lead_id: id, type: 'seguimiento_auto', description: 'Grupo de control de la prueba de seguimiento: este lead no recibe plantillas de las secuencias (sí lo atienden el agente, el filtro de 24 h y Byron). Sirve para medir cuánto aporta el seguimiento.', metadata: { origen: 'prueba_seguimiento', grupo: 'control' } }).catch(() => undefined)
            await supabase.from('scheduled_follow_ups').update({ status: 'cancelled' }).eq('lead_id', id).eq('status', 'pending')
          }
        }
        const idsControl = new Set(deControl.map((f: Record<string, unknown>) => String(f.id)))
        const habilitados0 = (dueFollowUps ?? []).filter((f: Record<string, unknown>) => { const e = estadoLead.get(String(f.lead_id)); return !deAiuda.includes(String(f.id)) && !idsControl.has(String(f.id)) && !(e?.no_contactar || (e?.pausa_hasta && new Date(e.pausa_hasta).getTime() > ahoraMs)) })
        // «Post videollamada» nunca antes de la videollamada (2026-10-26: Andrea iba a recibir el «resumen de la reunión» un día ANTES de su cita).
        // Si el lead tiene una cita por venir, todo su post-videollamada pendiente se corre para empezar 24 h después de esa cita.
        const conPostVideo = [...new Set(habilitados0.filter((f: Record<string, unknown>) => f.sequence_id === 'post_videollamada').map((f: Record<string, unknown>) => String(f.lead_id)))]
        const diferidos = new Set<string>()
        for (const leadId of conPostVideo) {
          const { data: cita } = await supabase.from('citas').select('fecha_hora').eq('lead_id', leadId).neq('estado', 'cancelada').gte('fecha_hora', new Date(ahoraMs - 2 * 3600e3).toISOString()).order('fecha_hora').limit(1).maybeSingle()
          if (!cita) continue
          const { data: pend } = await supabase.from('scheduled_follow_ups').select('id,scheduled_at').eq('lead_id', leadId).eq('sequence_id', 'post_videollamada').eq('status', 'pending').order('scheduled_at')
          const delta = new Date(cita.fecha_hora).getTime() + 24 * 3600e3 - new Date(pend?.[0]?.scheduled_at || 0).getTime()
          if (delta > 0) for (const p of pend || []) await supabase.from('scheduled_follow_ups').update({ scheduled_at: new Date(new Date(p.scheduled_at).getTime() + delta).toISOString() }).eq('id', p.id)
          diferidos.add(leadId)
        }
        const habilitados = habilitados0.filter((f: Record<string, unknown>) => !(f.sequence_id === 'post_videollamada' && diferidos.has(String(f.lead_id))))
        const followUps = habilitados.map((fu: Record<string, unknown>) => {
          const lead = fu.leads as Record<string, unknown> | null
          const paso = seqs.find((s) => s.id === fu.sequence_id)?.steps[Number(fu.step_number) - 1]
          // Decisión de envío (la toma el CRM, no n8n): dentro de las 24 h texto libre; fuera, la plantilla del paso (la elegida a mano o la que corresponde).
          const ultimoInbound = lead?.ultimo_inbound_at ? new Date(String(lead.ultimo_inbound_at)).getTime() : 0
          const enVentana = ultimoInbound > 0 && Date.now() - ultimoInbound < 24 * 3600 * 1000
          // Plantilla fijada a mano para este envío: message_template = «plantilla:crm321_xxx» (solo si está aprobada).
          const forzada = String(fu.message_template || '').match(/^plantilla:(crm321_[a-z0-9_]+)/)?.[1]
          const elegida = forzada && aprobadas.has(forzada) ? { nombre: forzada, variante: forzada.replace('crm321_', '') } : paso?.plantilla ? { nombre: paso.plantilla, variante: paso.plantilla } : plantillaDelPaso((fu.sequence_id as string) || null, Number(fu.step_number), String(fu.lead_id), yaRecibidas.get(String(fu.lead_id)) || [])
          // Si la plantilla elegida aún no está aprobada por Meta, se usa la general (aprobada) para que el mensaje llegue.
          if (!aprobadas.has(elegida.nombre) && aprobadas.has('crm321_general_retomar')) { elegida.nombre = 'crm321_general_retomar'; elegida.variante = 'general' }
          const copia = PLANTILLAS_INMO.find((p) => p.nombre === elegida.nombre)
          const nombre1 = primerNombre(lead?.nombre as string | null)
          const proyecto = frasesLead.get(String(fu.lead_id)) || frasePorProyecto(lead?.servicio_detalle as string | null, lead?.service_type as string | null, lead?.familia as string | null)
          // El aviso de Black Friday con la plantilla abierta: una sola vez por lead (2026-11-16: 150 envíos, 3 % de respuesta; repetirlo no suma).
          const yaOferta = (yaRecibidas.get(String(fu.lead_id)) || []).includes(ABIERTA)
          const conOferta = !!oferta && !!fu.sequence_id && esCargotectura(lead as { service_type?: string | null; servicio_detalle?: string | null } | null) === true && (enVentana || !yaOferta)
          if (conOferta && !enVentana && abierta) {
            const texto = textoSeguimientoOferta(oferta!, { nombre: nombre1, proyecto, paso: Number(fu.step_number) || 1 })
            Object.assign(elegida, { nombre: ABIERTA, variante: 'black_friday' })
            return { ...base(), plantilla_aprobada: true, plantilla_categoria: abierta.categoria || 'MARKETING', plantilla_params: { '1': texto }, plantilla_texto: abierta.texto.replace('{{1}}', texto), plantilla_botones: [] }
          }
          return base()
          function base() { return {
            decision: enVentana ? 'texto_libre' : 'plantilla', en_ventana: enVentana,
            plantilla_nombre: elegida.nombre, plantilla_variante: elegida.variante, plantilla_aprobada: aprobadas.has(elegida.nombre), plantilla_categoria: copia?.categoria ?? 'MARKETING',
            plantilla_params: { '1': nombre1, '2': proyecto },
            plantilla_texto: copia ? copia.cuerpo.replace('{{1}}', nombre1).replace('{{2}}', proyecto) : '',
            plantilla_botones: copia?.botones ?? [],
            step_plantilla: paso?.plantilla ?? null, step_media_url: paso?.media_url ?? null, step_media_tipo: paso?.media_tipo ?? null,
            id: fu.id,
            lead_id: fu.lead_id,
            lead_name: lead?.nombre ?? 'Sin nombre',
            lead_phone: lead?.telefono ?? '',
            lead_stage: lead?.stage ?? '',
            lead_temperature: lead?.temperature ?? '',
            sequence_id: fu.sequence_id,
            message_template: conOferta && enVentana ? `${fu.message_template || ''}

${guiaSeguimientoOferta(oferta!)}` : fu.message_template,
            scheduled_at: fu.scheduled_at,
            step_number: fu.step_number,
            // Datos extra para agentes IA
            lead_ultimo_contacto: lead?.ultimo_contacto ?? null,
            lead_ultimo_inbound: lead?.ultimo_inbound_at ?? null,
            lead_servicio: lead?.servicio_detalle ?? '',
            lead_service_type: lead?.service_type ?? 'otro',
            lead_presupuesto: lead?.presupuesto_estimado ?? null,
            lead_notas: lead?.notas ?? '',
            lead_cotizacion_numero: lead?.cotizacion_numero ?? null,
            lead_cotizacion_monto: lead?.cotizacion_monto ?? null,
            lead_source: lead?.source ?? '',
            lead_ubicacion: lead?.ubicacion_proyecto ?? '',
            lead_metros: lead?.metros_cuadrados ?? null,
          } }
        })

        // Plantillas en pausa (Byron, 19-nov: «hay que parar el seguimiento y regresar leads en la secuencia para que no pierdan el
        // seguimiento»): con el interruptor «plantillas_seguimiento_321» apagado, lo que saldría como plantilla queda pendiente en su
        // paso (no se envía ni se marca); lo que va dentro de la ventana de 24 h sale normal.
        const { activa } = await import('@/lib/automatizaciones')
        const plantillasOn = await activa('plantillas_seguimiento_321', true)
        const aEnviar = plantillasOn ? followUps : followUps.filter((f) => (f as { decision?: string }).decision !== 'plantilla')
        return NextResponse.json({ success: true, follow_ups: aEnviar, ...(plantillasOn ? {} : { plantillas_en_pausa: followUps.length - aEnviar.length }) })
      }

      case 'daily_digest': {
        // Daily briefing for Byron — called by n8n every morning
        const supabase = getServiceClient()
        const now = new Date()
        const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000)
        const twoDaysAgo = new Date(now.getTime() - 48 * 60 * 60 * 1000)

        // Get all active leads
        const { data: allLeads } = await supabase
          .from('leads')
          .select('id, nombre, telefono, stage, temperature, source, presupuesto_estimado, proximo_seguimiento, ultimo_contacto, servicio_detalle, agent_id, created_at, secuencia_activa')
          .not('stage', 'in', '(cerrado_ganado,cerrado_perdido)')

        const leads = allLeads ?? []

        // 1. URGENT: Hot leads without recent contact (>48h)
        const hotNoContact = leads.filter(l =>
          l.temperature === 'caliente' &&
          (!l.ultimo_contacto || new Date(l.ultimo_contacto) < twoDaysAgo)
        )

        // 2. URGENT: Overdue follow-ups
        const overdueFollowUps = leads.filter(l =>
          l.proximo_seguimiento && new Date(l.proximo_seguimiento) < now
        )

        // 3. URGENT: Leads without agent assigned
        const unassigned = leads.filter(l => !l.agent_id)

        // 4. URGENT: Leads going cold — in contactado/calificado for >7 days without sequence
        const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
        const goingCold = leads.filter(l =>
          ['contactado', 'calificado'].includes(l.stage) &&
          !l.secuencia_activa &&
          (!l.ultimo_contacto || new Date(l.ultimo_contacto) < sevenDaysAgo)
        )

        // 5. New leads in last 24h
        const newLeads = leads.filter(l =>
          new Date(l.created_at) >= yesterday
        )

        // 6. Pipeline summary
        const stageCount: Record<string, number> = {}
        leads.forEach(l => { stageCount[l.stage] = (stageCount[l.stage] || 0) + 1 })
        const pipelineValue = leads.reduce((s, l) => s + (Number(l.presupuesto_estimado) || 0), 0)

        // 7. Today's scheduled follow-ups
        const endOfDay = new Date(now)
        endOfDay.setHours(23, 59, 59, 999)
        const { data: todaysFollowUps } = await supabase
          .from('scheduled_follow_ups')
          .select('id, lead_id, message_template, step_number, leads(nombre)')
          .eq('status', 'pending')
          .lte('scheduled_at', endOfDay.toISOString())
          .order('scheduled_at', { ascending: true })

        // Texto listo para WhatsApp (el Keep Alive de n8n lo envía tal cual a Byron).
        const nombres = (arr: { nombre: string | null }[]) =>
          arr.slice(0, 3).map((l) => l.nombre || 'Sin nombre').join(', ') + (arr.length > 3 ? ` y ${arr.length - 3} más` : '')
        const lineasUrgentes = [
          hotNoContact.length && `🔥 ${hotNoContact.length} caliente(s) sin contacto +48 h: ${nombres(hotNoContact)}`,
          overdueFollowUps.length && `⏰ ${overdueFollowUps.length} seguimiento(s) vencido(s): ${nombres(overdueFollowUps)}`,
          unassigned.length && `👤 ${unassigned.length} lead(s) sin agente`,
          goingCold.length && `❄️ ${goingCold.length} enfriándose (+7 días sin contacto)`,
        ].filter(Boolean)
        const mensaje = [
          `☀️ BRIEFING 321 · ${now.toLocaleDateString('es-EC', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'America/Guayaquil' })}`,
          '',
          lineasUrgentes.length ? `URGENTE\n${lineasUrgentes.join('\n')}` : '✅ Nada urgente hoy',
          '',
          `📊 Pipeline: ${leads.length} activos · $${pipelineValue.toLocaleString('es-EC')} · ${newLeads.length} nuevos en 24 h · ${leads.filter((l) => l.temperature === 'caliente').length} calientes`,
          `📋 Hoy: ${(todaysFollowUps ?? []).length} seguimiento(s) programado(s)`,
          '',
          `👉 ${appHost()}`,
        ].join('\n')

        return NextResponse.json({
          success: true,
          mensaje,
          digest: {
            fecha: now.toLocaleDateString('es-EC', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Guayaquil' }),
            urgente: {
              hot_sin_contacto: hotNoContact.map(l => ({ nombre: l.nombre, telefono: l.telefono, servicio: l.servicio_detalle, ultimo_contacto: l.ultimo_contacto })),
              seguimientos_vencidos: overdueFollowUps.map(l => ({ nombre: l.nombre, telefono: l.telefono, proximo: l.proximo_seguimiento })),
              sin_agente: unassigned.map(l => ({ nombre: l.nombre, telefono: l.telefono })),
              enfriandose: goingCold.map(l => ({ nombre: l.nombre, telefono: l.telefono, stage: l.stage, ultimo_contacto: l.ultimo_contacto })),
            },
            resumen: {
              leads_activos: leads.length,
              pipeline_valor: pipelineValue,
              leads_nuevos_24h: newLeads.length,
              leads_calientes: leads.filter(l => l.temperature === 'caliente').length,
              por_etapa: stageCount,
            },
            acciones_hoy: {
              seguimientos_programados: (todaysFollowUps ?? []).length,
              detalle: (todaysFollowUps ?? []).map((fu: Record<string, unknown>) => ({
                lead: (fu.leads as Record<string, unknown>)?.nombre ?? 'Sin nombre',
                paso: fu.step_number,
                mensaje: fu.message_template,
              })),
            },
          },
        })
      }

      default:
        return NextResponse.json({ error: 'Specify type parameter' }, { status: 400 })
    }
  } catch (error) {
    console.error('Webhook GET error:', error)
    return NextResponse.json({ error: 'Error fetching data' }, { status: 500 })
  }
}
