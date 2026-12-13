import { getServiceClient } from './supabase'
import { Lead, LeadActivity, LeadStage, ScheduledFollowUp } from '@/types'
import { clasificarLead, conservarLinea, SERVICIO_DE_FAMILIA } from './clasificacion'
import { componerNotas, separarNotas } from './notas-lead'
import { normalizarPieza, type PiezaDeLead, type ViaPieza } from './marketing/atribucion'
import { guardarCtwa, normalizarCtwa } from './meta-eventos-whatsapp'
import { guardarPlazo } from './plazo-inicio-servidor'

const db = () => getServiceClient()
/** Cliente de base. Las rutas con sesión pasan el de su empresa (`clienteDe(auth)`); sin él, el de servicio (webhooks y tareas de 321). */
type Cliente = ReturnType<typeof getServiceClient>

// =============================================
// UTILS
// =============================================

// La clasificación vive en UN solo lugar (lib/clasificacion.ts). La versión anterior tenía su propia
// lista y mandaba «airbnb» a arriendo: así nacieron 42 leads mal clasificados de la campaña de container.
export function detectServiceType(text: string | null): string {
  return clasificarLead({ servicio_detalle: text }).service_type
}

/** Familia, tipo de servicio y marca de prueba de un lead, con todo lo que se sabe de él hasta ahora. */
function clasificar(l: Record<string, unknown>) {
  const c = clasificarLead({
    nombre: l.nombre as string, servicio_detalle: l.servicio_detalle as string, tipo_proyecto: l.tipo_proyecto as string,
    notas: l.notas as string, tags: l.tags as string[],
  })
  return {
    service_type: c.service_type, familia: c.familia,
    clasificacion: { regla: c.regla, vino_de_anuncio: c.vino_de_anuncio, fecha: new Date().toISOString().slice(0, 10) },
    ...(c.es_prueba ? { es_prueba: true } : {}),
  }
}

export function sanitizeBudget(val: unknown): number | null {
  if (val === null || val === undefined || val === '') return null
  const n = Number(String(val).replace(/[$,\s]/g, ''))
  return isFinite(n) && n > 0 ? n : null
}

export function mapTemperature(estado: string | null): string {
  if (!estado) return 'frio'
  const upper = estado.toUpperCase().trim()
  if (upper === 'CALIENTE') return 'caliente'
  if (upper === 'TIBIO') return 'tibio'
  return 'frio'
}

export function mapStage(estado: string | null): string {
  if (!estado) return 'nuevo'
  const upper = estado.toUpperCase().trim()
  if (upper === 'CALIENTE') return 'cotizado'
  if (upper === 'COTIZADO') return 'cotizado'
  if (upper === 'TIBIO') return 'calificado'
  if (upper === 'FRIO') return 'contactado'
  return 'nuevo'
}

// =============================================
// LEADS
// =============================================

export async function getLeads(filters?: {
  stage?: string
  temperature?: string
  source?: string
  search?: string
  agentId?: string
  empresaId?: string
}) {
  let query = db().from('leads').select('*').order('created_at', { ascending: false })

  if (filters?.stage && filters.stage !== 'all') {
    query = query.eq('stage', filters.stage)
  }
  if (filters?.temperature && filters.temperature !== 'all') {
    query = query.eq('temperature', filters.temperature)
  }
  if (filters?.source && filters.source !== 'all') {
    query = query.eq('source', filters.source)
  }
  if (filters?.empresaId) {
    query = query.eq('empresa_id', filters.empresaId)
  }
  if (filters?.agentId) {
    query = query.eq('agent_id', filters.agentId)
  }
  if (filters?.search) {
    query = query.or(
      `nombre.ilike.%${filters.search}%,telefono.ilike.%${filters.search}%,servicio_detalle.ilike.%${filters.search}%`
    )
  }

  const { data, error } = await query
  if (error) throw error
  return data as Lead[]
}

export async function getLeadById(id: string, c?: Cliente) {
  const { data, error } = await (c ?? db())
    .from('leads')
    .select('*')
    .eq('id', id)
    .single()
  if (error) throw error
  return data as Lead
}

export async function createLead(
  lead: Partial<Lead> & {
    interests?: Array<{
      property_id?: string | null
      catalogo_id?: string | null
      interest_type?: 'comprar' | 'rentar' | null
      notes?: string | null
    }>
  }
, c?: Cliente) {
  const { interests, ...leadData } = lead
  const { data, error } = await (c ?? db())
    .from('leads')
    .insert(leadData)
    .select()
    .single()
  if (error) throw error
  const created = data as Lead

  // Insertar intereses si hay (best-effort, no bloquea la creación del lead)
  if (interests && interests.length > 0) {
    const rows = interests
      .filter((i) => i.property_id || i.catalogo_id)
      .map((i) => ({
        lead_id: created.id,
        property_id: i.property_id ?? null,
        catalogo_id: i.catalogo_id ?? null,
        interest_type: i.interest_type ?? null,
        notes: i.notes ?? null,
      }))
    if (rows.length > 0) {
      const { error: interestsError } = await (c ?? db()).from('lead_interests').insert(rows)
      if (interestsError) {
        console.error('Error inserting lead interests:', interestsError)
      }
    }
  }

  return created
}

export async function updateLead(id: string, updates: Partial<Lead>, c?: Cliente) {
  // Al cerrar un lead (ganado o perdido) se cortan sus seguimientos y, si es ganado, se registra la fecha de cierre.
  // Antes los leads cerrados seguían recibiendo WhatsApp y los ingresos de Reportes salían vacíos.
  // Perdido no es baja: la nutrición de largo plazo lo retoma (ver cadencia.ts). Solo la baja expresa del lead la apaga.
  if (typeof updates.stage === 'string' && updates.stage.startsWith('cerrado')) {
    await (c ?? db()).from('scheduled_follow_ups').update({ status: 'cancelled' }).eq('lead_id', id).eq('status', 'pending')
    updates = { ...updates, secuencia_activa: null } as Partial<Lead>
    if (updates.stage === 'cerrado_ganado' && !updates.fecha_cierre) {
      updates = { ...updates, fecha_cierre: new Date().toISOString() } as Partial<Lead>
    }
  }
  const { data, error } = await (c ?? db())
    .from('leads')
    .update(updates)
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return data as Lead
}

export async function deleteLead(id: string, c?: Cliente) {
  const { error } = await (c ?? db()).from('leads').delete().eq('id', id)
  if (error) throw error
}

export async function deleteLeadsInBulk(ids: string[], empresaId?: string) {
  if (ids.length === 0) return
  let q = db().from('leads').delete().in('id', ids)
  if (empresaId) q = q.eq('empresa_id', empresaId)
  const { error } = await q
  if (error) throw error
}

export async function deleteAllLeads(empresaId?: string) {
  // Borra todos los leads de la empresa (o de la base entera si aún no hay empresa en la sesión)
  let q = db().from('leads').delete().not('id', 'is', null)
  if (empresaId) q = q.eq('empresa_id', empresaId)
  const { error } = await q
  if (error) throw error
}

export async function findLeadByPhone(telefono: string, empresaId?: string): Promise<Lead | null> {
  const clean = telefono.replace(/[^\d]/g, '')
  if (!clean) return null

  // Extract base 9 digits (without country code or leading 0)
  let base = clean
  if (base.startsWith('593') && base.length >= 12) base = base.substring(3)
  if (base.startsWith('0') && base.length === 10) base = base.substring(1)

  // Search all possible formats
  let q = db()
    .from('leads')
    .select('*')
    .or(`telefono.eq.${base},telefono.eq.0${base},telefono.eq.593${base},telefono.eq.+593${base}`)
  // Con varias empresas, el mismo teléfono puede ser lead de cada una: se busca solo dentro de la de la llamada.
  if (empresaId) q = q.eq('empresa_id', empresaId)
  const { data } = await q.limit(1)
  return data && data.length > 0 ? (data[0] as Lead) : null
}

/** Id de anuncio de Meta (solo dígitos) y la fecha en que el cliente lo tocó. Si algo no cuadra, null. */
export function normalizarAnuncio(id: unknown, at: unknown): { anuncio_id: string; anuncio_at: string | null } | null {
  const anuncioId = String(id ?? '').trim()
  if (!/^\d{6,25}$/.test(anuncioId)) return null
  const fecha = at ? new Date(String(at)) : null
  return { anuncio_id: anuncioId, anuncio_at: fecha && !isNaN(fecha.getTime()) ? fecha.toISOString() : null }
}

/** Liga el lead a la PRIMERA pieza que lo trajo (nunca se reescribe). Sin la migración 100 falla en silencio: no se pierde el lead. */
export async function guardarPieza(leadId: string, pieza: PiezaDeLead) {
  try {
    const { error } = await db().from('leads').update(pieza).eq('id', leadId).is('pieza_codigo', null)
    if (error) console.warn('[pieza] no se guardó:', error.message)
  } catch (e) { console.warn('[pieza]', e instanceof Error ? e.message : e) }
}

export async function upsertLeadByPhone(leadData: Record<string, unknown>): Promise<{ lead: Lead; isNew: boolean }> {
  const telefono = String(leadData.telefono || '').replace(/[^\d]/g, '')

  // Sanitize incoming data
  if (leadData.presupuesto_estimado !== undefined) {
    leadData.presupuesto_estimado = sanitizeBudget(leadData.presupuesto_estimado)
  }
  if (leadData.temperature && typeof leadData.temperature === 'string') {
    leadData.temperature = mapTemperature(leadData.temperature)
  }

  // E10 · de qué anuncio de Meta llegó. Se guarda el PRIMER anuncio (el que trajo al lead), para que
  // un lead no se cuente dos veces al medir el costo por anuncio. Solo se acepta un id numérico de Meta.
  const anuncio = normalizarAnuncio(leadData.anuncio_id, leadData.anuncio_at)
  delete leadData.anuncio_id
  delete leadData.anuncio_at

  // Pieza de contenido orgánico que lo trajo (reel, carrusel, post): código en el mensaje, en el enlace o en la palabra clave.
  // Se guarda aparte y sin romper la entrada del lead si la migración 100 aún no se pegó.
  const pieza = normalizarPieza(leadData.pieza_codigo, (['codigo_whatsapp', 'enlace', 'palabra_clave'].includes(String(leadData.pieza_via)) ? leadData.pieza_via : 'enlace') as ViaPieza)
  delete leadData.pieza_codigo
  delete leadData.pieza_via

  // Id del clic en un anuncio a WhatsApp (ctwa_clid): con él Meta liga la compra al anuncio. Se guarda el más reciente.
  const ctwa = normalizarCtwa(leadData.ctwa_clid, leadData.ctwa_at, leadData.ctwa_canal)
  delete leadData.ctwa_clid
  delete leadData.ctwa_at
  delete leadData.ctwa_canal

  // Plazo de inicio que anotó el agente (datos_lead.timeline): va a sus columnas aparte (sql/107), sin romper la entrada del lead
  // si la migración aún no se pegó.
  const plazoBruto = leadData.plazo_inicio ?? leadData.timeline
  const plazoInicio = typeof plazoBruto === 'string' ? plazoBruto : null
  delete leadData.plazo_inicio
  delete leadData.timeline
  delete leadData.inicio_estimado
  delete leadData.plazo_inicio_at

  const empresaId = typeof leadData.empresa_id === 'string' ? leadData.empresa_id : undefined
  const existing = telefono ? await findLeadByPhone(telefono, empresaId) : null

  if (existing) {
    // Update existing lead — only advance, never regress
    const stageRank = ['nuevo', 'contactado', 'calificado', 'cotizado', 'videollamada', 'negociacion', 'cerrado_ganado', 'cerrado_perdido']
    const updates: Record<string, unknown> = {
      ultimo_contacto: new Date().toISOString(),
    }

    // Servicio & presupuesto: update if provided
    if (leadData.servicio_detalle) updates.servicio_detalle = leadData.servicio_detalle
    if (leadData.presupuesto_estimado) updates.presupuesto_estimado = leadData.presupuesto_estimado

    // Temperature: only escalate, never downgrade
    if (leadData.temperature === 'caliente' || (leadData.temperature === 'tibio' && existing.temperature === 'frio')) {
      updates.temperature = leadData.temperature
    }

    // Notas = resumen corto (lib/notas-lead.ts). La conversación NO se copia aquí: ya queda en Actividad.
    // Solo se agrega texto que no sea conversación automática (una nota escrita por una persona).
    const nuevaHumana = leadData.notas ? separarNotas(String(leadData.notas)).humanas : ''
    const base = nuevaHumana ? [existing.notas || '', nuevaHumana].filter(Boolean).join('\n') : existing.notas

    // Stage: only advance, never go back (e.g. cotizado never goes back to contactado)
    if (leadData.stage && typeof leadData.stage === 'string') {
      const currentRank = stageRank.indexOf(existing.stage)
      const newRank = stageRank.indexOf(leadData.stage as string)
      if (newRank > currentRank && !existing.stage.startsWith('cerrado')) {
        updates.stage = leadData.stage
      }
    }

    // Se reclasifica con lo que se sabe del lead más el mensaje que acaba de llegar. Un mensaje sin señal
    // («ok», «gracias») NO baja a «sin clasificar» a un lead que ya estaba clasificado: la conversación
    // completa vive en Actividad y la clasificación guardada se hizo con ella.
    const nueva = clasificar({ ...existing, ...leadData, notas: [existing.notas, leadData.notas].filter(Boolean).join('\n') })
    const ex = existing as Lead & { familia?: string | null }
    // La línea (AiUDA o 321) de un lead que ya existe no cambia sola: así los agentes nunca se cruzan (lib/clasificacion.ts → conservarLinea).
    const familia = conservarLinea(ex.familia, nueva.familia)
    if (familia !== nueva.familia) Object.assign(nueva, { familia, service_type: SERVICIO_DE_FAMILIA[familia] })
    if (nueva.familia !== 'sin_clasificar' || !ex.familia || ex.familia === 'sin_clasificar') Object.assign(updates, nueva)
    else if (nueva.es_prueba) updates.es_prueba = true
    updates.notas = componerNotas({ ...existing, ...updates }, base)

    // ultimo_inbound_at: solo actualiza si viene explícitamente (mensaje del cliente).
    // Crítico para regla Meta de ventana 24h (no debe actualizarse en outbound).
    if (leadData.ultimo_inbound_at) {
      updates.ultimo_inbound_at = leadData.ultimo_inbound_at
    }

    // Telemetría del agente IA: campos extraídos por el parser V2.
    if (leadData.metros_cuadrados !== undefined && leadData.metros_cuadrados !== null) {
      const m = Number(leadData.metros_cuadrados)
      if (!Number.isNaN(m) && m > 0) updates.metros_cuadrados = m
    }
    if (leadData.tiene_terreno !== undefined && leadData.tiene_terreno !== null) {
      updates.tiene_terreno = Boolean(leadData.tiene_terreno)
    }
    if (leadData.ubicacion_proyecto) updates.ubicacion_proyecto = String(leadData.ubicacion_proyecto)
    if (leadData.tipo_proyecto) updates.tipo_proyecto = String(leadData.tipo_proyecto)
    if (leadData.necesidad_score !== undefined && leadData.necesidad_score !== null) {
      const s = Number(leadData.necesidad_score)
      if (!Number.isNaN(s)) updates.necesidad_score = Math.max(existing.necesidad_score || 0, Math.min(5, s))
    }
    if (leadData.urgencia_score !== undefined && leadData.urgencia_score !== null) {
      const s = Number(leadData.urgencia_score)
      if (!Number.isNaN(s)) updates.urgencia_score = Math.max(existing.urgencia_score || 0, Math.min(5, s))
    }

    const exAnuncio = (existing as Lead & { anuncio_id?: string | null }).anuncio_id
    if (anuncio && !exAnuncio) Object.assign(updates, anuncio)

    const lead = await updateLead(existing.id, updates as Partial<Lead>)
    if (anuncio && exAnuncio && exAnuncio !== anuncio.anuncio_id) {
      await createActivity({
        lead_id: existing.id, type: 'nota',
        description: `Volvió a escribir desde otro anuncio de Meta (${anuncio.anuncio_id}). Se conserva el primero (${exAnuncio}).`,
        metadata: anuncio,
      }).catch(() => undefined)
    }
    if (pieza) await guardarPieza(existing.id, pieza)
    if (ctwa && (existing as Lead & { ctwa_clid?: string | null }).ctwa_clid !== ctwa.ctwa_clid) await guardarCtwa(existing.id, ctwa)
    if (plazoInicio) await guardarPlazo(db(), existing.id, plazoInicio).catch(() => null)
    return { lead, isNew: false }
  } else {
    // Create new lead
    const c = clasificar(leadData)
    const nuevo = { ...leadData, ...c, ...(anuncio || {}) }
    const lead = await createLead({ ...nuevo, notas: componerNotas(nuevo, leadData.notas ? separarNotas(String(leadData.notas)).humanas : null) } as Partial<Lead>)
    // Lead nuevo: queda con su seguimiento listo desde el primer minuto (primer paso a las 24 h si no avanza la conversación).
    if (lead?.telefono && !(lead as Lead & { es_prueba?: boolean }).es_prueba) autoActivateSequence(lead.id, 'nuevo').catch((e) => console.error('[lead nuevo] secuencia', e))
    if (pieza && lead?.id) await guardarPieza(lead.id, pieza)
    if (ctwa && lead?.id) await guardarCtwa(lead.id, ctwa)
    if (plazoInicio && lead?.id) await guardarPlazo(db(), lead.id, plazoInicio).catch(() => null)
    return { lead, isNew: true }
  }
}

// =============================================
// ACTIVITIES
// =============================================

export async function getActivities(leadId: string, c?: Cliente) {
  const { data, error } = await (c ?? db())
    .from('lead_activities')
    .select('*')
    .eq('lead_id', leadId)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data as LeadActivity[]
}

export async function createActivity(activity: {
  lead_id: string
  type: string
  description?: string
  metadata?: Record<string, unknown>
}, c?: Cliente) {
  const { data, error } = await (c ?? db())
    .from('lead_activities')
    .insert(activity)
    .select()
    .single()
  if (error) throw error
  return data as LeadActivity
}

// =============================================
// AUTO-SEQUENCE ACTIVATION
// =============================================

import { getSequenceForStage } from './sequences'

function minutoDelLeadSync(leadId: string) {   // igual a minutoDelLead de cadencia.ts (aquí sin import circular)
  let h = 0; for (const c of leadId) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return h % 90
}

/**
 * Automatically activate a follow-up sequence when a lead moves to a trigger stage.
 * - Cancels any existing pending follow-ups for the lead
 * - Creates new scheduled follow-ups based on the sequence
 * - Updates the lead's secuencia_activa and proximo_seguimiento
 * - Logs an activity
 *
 * @returns true if a sequence was activated, false if the stage has no sequence
 */
export async function autoActivateSequence(leadId: string, newStage: string, opts: { reactivar?: boolean; retrasoMin?: number; corrimientoDias?: number } = {}): Promise<boolean> {
  // Clientes de AiUDA (Creator): su propio proceso; el seguimiento de INMO no los toca.
  const { data: dueno } = await db().from('leads').select('tags,no_contactar,familia,empresa_id').eq('id', leadId).maybeSingle()
  // Las secuencias salen por el WhatsApp y las plantillas de la PLATAFORMA: un lead de otra empresa nunca entra (esa empresa tiene su propio iAgente).
  if (dueno?.empresa_id && dueno.empresa_id !== '00000000-0000-0000-0000-000000000321') return false
  const sequence = await getSequenceForStage(newStage, dueno?.familia)
  if (!sequence) return false
  const { esClienteAiuda } = await import('./cadencia')
  if ((dueno && esClienteAiuda(dueno)) || dueno?.no_contactar) return false

  const supabase = db()
  const now = new Date()

  // 1. Cancel all existing pending follow-ups for this lead
  await supabase
    .from('scheduled_follow_ups')
    .update({ status: 'cancelled' })
    .eq('lead_id', leadId)
    .eq('status', 'pending')

  // 2. Create new scheduled follow-ups from the sequence steps
  // Con `reactivar` (leads que ya tuvieron contacto hace tiempo) el primer envío es una plantilla de reactivación y la secuencia arranca una semana después.
  const corrimiento = opts.reactivar ? 7 : (opts.corrimientoDias || 0)
  const entries: Record<string, unknown>[] = sequence.steps.map((step, index) => {
    const scheduledDate = new Date(now)
    // For day 0, schedule 2 hours from now (for post-videollamada immediate follow-up)
    if (step.day === 0 && opts.corrimientoDias) {
      // Realineación de un lead que ya recibió su primer toque: nada sale antes de que pase el corrimiento.
      scheduledDate.setDate(scheduledDate.getDate() + opts.corrimientoDias)
      scheduledDate.setUTCHours(14, 0, 0, 0)
    } else if (step.day === 0) {
      scheduledDate.setHours(scheduledDate.getHours() + 2)
    } else {
      scheduledDate.setDate(scheduledDate.getDate() + step.day + corrimiento)
      // 9:00 de Ecuador (14:00 UTC) + el minuto fijo del lead (9:00-10:29), para que la mañana no salga en una sola ráfaga
      scheduledDate.setUTCHours(14, minutoDelLeadSync(leadId), 0, 0)
    }
    return {
      lead_id: leadId,
      sequence_id: sequence.id,
      scheduled_at: scheduledDate.toISOString(),
      message_template: step.message,
      message_type: 'whatsapp',
      status: 'pending',
      step_number: index + 1,
    }
  })

  // Nutrición perpetua: después del último paso, un año por delante (el cron diario renueva el horizonte).
  const { filasCola, horaDeEnvio, HORIZONTE_DIAS } = await import('./cadencia')
  const hasta = new Date(now.getTime() + HORIZONTE_DIAS * 86400e3)
  const ultimo = entries[entries.length - 1]
  if (ultimo) entries.push(...filasCola(leadId, sequence.id, entries.length, new Date(ultimo.scheduled_at as string), sequence.steps.length, hasta))
  else entries.push(...filasCola(leadId, sequence.id, 0, now, 0, hasta))
  if (opts.reactivar) {
    const primero = new Date(now.getTime() + (opts.retrasoMin || 0) * 60000)
    entries.unshift({ lead_id: leadId, sequence_id: 'reactivacion', scheduled_at: primero.toISOString(), message_template: 'Reactivación: retomar con calidez a quien se enfrió, sin presión.', message_type: 'whatsapp', status: 'pending', step_number: 1 })
  }
  void horaDeEnvio
  const { error } = await supabase.from('scheduled_follow_ups').insert(entries)
  if (error) {
    console.error('[AutoSequence] Error creating follow-ups:', JSON.stringify(error))
    console.error('[AutoSequence] Insert details:', error.code, error.details)
    return false
  }

  // 3. Update lead with active sequence and next follow-up date
  const firstEntry = entries[0] as { scheduled_at: string }
  await updateLead(leadId, {
    secuencia_activa: sequence.id,
    proximo_seguimiento: firstEntry.scheduled_at,
  } as any)

  // 4. Log activity
  await createActivity({
    lead_id: leadId,
    type: 'seguimiento_auto',
    description: `Secuencia "${sequence.name}" activada automáticamente (${sequence.steps.length} pasos). Primer envío: ${new Date(firstEntry.scheduled_at).toLocaleDateString('es-EC', { timeZone: 'America/Guayaquil' })}`,
  })

  console.log(`[AutoSequence] Activated "${sequence.id}" for lead ${leadId} with ${entries.length} steps`)
  return true
}

/**
 * Check if a stage change should trigger sequence activation.
 * Call this after updating a lead's stage.
 */
export function shouldActivateSequence(oldStage: string, newStage: string): boolean {
  // Don't activate if moving to same stage
  if (oldStage === newStage) return false
  // Don't activate for closed stages
  if (newStage === 'cerrado_ganado') return false
  // Si la etapa no tiene una secuencia activa, autoActivateSequence no hace nada (las secuencias se
  // editan desde el CRM y viven en la base, así que aquí no se puede saber sin consultarla).
  return true
}

// =============================================
// FOLLOW-UPS
// =============================================

export async function getScheduledFollowUps(filters?: { status?: string }, c?: Cliente) {
  let query = (c ?? db())
    .from('scheduled_follow_ups')
    .select('*, leads(nombre, telefono, stage, temperature, agent_id)')
    .order('scheduled_at', { ascending: true })

  if (filters?.status) {
    query = query.eq('status', filters.status)
  }

  const { data, error } = await query
  if (error) throw error
  return data as (ScheduledFollowUp & { leads: Partial<Lead> })[]
}

export async function updateFollowUpStatus(id: string, status: string, sent_at?: string, c?: Cliente) {
  const updates: Record<string, unknown> = { status }
  if (sent_at) updates.sent_at = sent_at

  const { data, error } = await (c ?? db())
    .from('scheduled_follow_ups')
    .update(updates)
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return data
}

// =============================================
// PROPERTIES & PROJECTS
// =============================================

export async function getProperties(c?: Cliente) {
  const { data, error } = await (c ?? db()).from('properties').select('*').order('created_at', { ascending: false })
  if (error) throw error
  return data
}

export async function getPropertyById(id: string, c?: Cliente) {
  const { data, error } = await (c ?? db()).from('properties').select('*').eq('id', id).single()
  if (error) throw error
  return data
}

export async function createProperty(property: Record<string, unknown>, c?: Cliente) {
  const { data, error } = await (c ?? db()).from('properties').insert(property).select().single()
  if (error) throw error
  return data
}

export async function updateProperty(id: string, updates: Record<string, unknown>, c?: Cliente) {
  const { data, error } = await (c ?? db()).from('properties').update(updates).eq('id', id).select().single()
  if (error) throw error
  return data
}

export async function deleteProperty(id: string, c?: Cliente) {
  const { error } = await (c ?? db()).from('properties').delete().eq('id', id)
  if (error) throw error
}

export async function getProjects(c?: Cliente) {
  const { data, error } = await (c ?? db()).from('projects').select('*').order('created_at', { ascending: false })
  if (error) throw error
  return data
}

export async function createProject(project: Record<string, unknown>, c?: Cliente) {
  const { data, error } = await (c ?? db()).from('projects').insert(project).select().single()
  if (error) throw error
  return data
}

// =============================================
// CITAS (Appointments)
// =============================================

export async function createCita(cita: {
  lead_id?: string
  agent_id?: string
  fecha_hora: string
  duracion_minutos?: number
  tipo: string
  estado?: string
  retell_call_id?: string
  notas?: string
  ubicacion?: string
  google_event_id?: string
  google_calendar_link?: string
}, c?: Cliente) {
  const { data, error } = await (c ?? db()).from('citas').insert(cita).select().single()
  if (error) throw error
  return data
}

export async function updateCita(id: string, updates: Record<string, unknown>, c?: Cliente) {
  const { data, error } = await (c ?? db()).from('citas').update(updates).eq('id', id).select().single()
  if (error) throw error
  return data
}

export async function deleteCita(id: string, c?: Cliente) {
  const { error } = await (c ?? db()).from('citas').delete().eq('id', id)
  if (error) throw error
}

export async function getCitasByLead(leadId: string, c?: Cliente) {
  const { data, error } = await (c ?? db())
    .from('citas')
    .select('*')
    .eq('lead_id', leadId)
    .order('fecha_hora', { ascending: true })
  if (error) throw error
  return data
}

export async function getUpcomingCitas(agentId?: string, c?: Cliente) {
  let query = (c ?? db())
    .from('citas')
    .select('*, leads(nombre, telefono, service_type, servicio_detalle)')
    .gte('fecha_hora', new Date().toISOString())
    .in('estado', ['programada', 'confirmada'])
    .order('fecha_hora', { ascending: true })

  if (agentId) {
    query = query.eq('agent_id', agentId)
  }

  const { data, error } = await query
  if (error) throw error
  return data
}

export async function getAllCitas(filters?: { lead_id?: string; estado?: string }, c?: Cliente) {
  let query = (c ?? db())
    .from('citas')
    .select('*, leads(nombre, telefono, service_type, servicio_detalle)')
    .order('fecha_hora', { ascending: false })

  if (filters?.lead_id) query = query.eq('lead_id', filters.lead_id)
  if (filters?.estado) query = query.eq('estado', filters.estado)

  const { data, error } = await query
  if (error) throw error
  return data
}

// =============================================
// DASHBOARD METRICS
// =============================================

export async function getDashboardMetrics(agentId?: string, c?: Cliente) {
  let query = (c ?? db())
    .from('leads')
    .select('id, stage, temperature, source, presupuesto_estimado, monto_cerrado, proximo_seguimiento')

  if (agentId) {
    query = query.eq('agent_id', agentId)
  }

  const { data: leads, error } = await query

  if (error) throw error
  if (!leads) return null

  const activeLeads = leads.filter((l) => !l.stage.startsWith('cerrado'))
  const closedWon = leads.filter((l) => l.stage === 'cerrado_ganado')
  const closedLost = leads.filter((l) => l.stage === 'cerrado_perdido')

  const pipelineValue = activeLeads.reduce((s, l) => s + (Number(l.presupuesto_estimado) || 0), 0)
  const closedValue = closedWon.reduce((s, l) => s + (Number(l.monto_cerrado) || 0), 0)
  const conversionRate = leads.length > 0 ? (closedWon.length / leads.length) * 100 : 0

  const stageBreakdown: Record<string, number> = {}
  for (const l of leads) {
    stageBreakdown[l.stage] = (stageBreakdown[l.stage] || 0) + 1
  }

  const sourceBreakdown: Record<string, number> = {}
  for (const l of activeLeads) {
    sourceBreakdown[l.source] = (sourceBreakdown[l.source] || 0) + 1
  }

  const now = new Date()
  const pendingFollowUps = activeLeads.filter(
    (l) => l.proximo_seguimiento && new Date(l.proximo_seguimiento) <= now
  ).length
  const hotLeads = activeLeads.filter((l) => l.temperature === 'caliente').length

  return {
    total_leads: leads.length,
    active_leads: activeLeads.length,
    pipeline_value: pipelineValue,
    closed_won: closedWon.length,
    closed_won_value: closedValue,
    closed_lost: closedLost.length,
    conversion_rate: conversionRate,
    hot_leads: hotLeads,
    pending_follow_ups: pendingFollowUps,
    stage_breakdown: stageBreakdown,
    source_breakdown: sourceBreakdown,
  }
}
