// Cadencia perpetua de seguimiento (2026-10-19). Regla de Byron: a un lead NO se le suelta nunca, dure un año o diez,
// hasta que pida expresamente que no lo contactemos DOS veces (la primera baja solo lo pausa 45 días) o se cierre como ganado.
//  · Fase intensiva: los pasos de la secuencia de su etapa (tabla follow_up_sequences).
//  · Fase de nutrición: después del último paso, cada 30 días tres veces y luego cada 45 días, para siempre. Cada envío rota entre las plantillas
//    de nutrición y nunca repite una que el lead ya recibió mientras queden otras (ver plantillaDelPaso).
//  · Se programa un año por delante y el cron diario renueva el horizonte.
//  · Respeto: una baja expresa lo apaga todo; «ahora no / más adelante» pausa; si el lead escribe, se pausa 3 días para que hable una persona.
import { getServiceClient } from './supabase'
import { secuencias } from './sequences'
import { createActivity } from './leads-service'
import { lineaDeLead } from './clasificacion'
import { clienteDeEmpresa } from '@/lib/cliente-empresa'
import { EMPRESA_321 } from '@/lib/empresa-solicitud'

export const HORIZONTE_DIAS = 365
/** Minutos entre un lead y el siguiente dentro de una oleada (máximo 1, pedido de Byron). */
export const ESPACIADO_OLEADA_MIN = 1

/** Clientes de AiUDA (entraron desde Creator o son de la línea IA): el seguimiento automático de INMO no los toca. Los de la línea IA
 *  reciben el suyo por el número de AiUDA (`lib/aiuda/seguimiento.ts`). */
export const esClienteAiuda = (l: { tags?: string[] | null; familia?: string | null }) => lineaDeLead(l) === 'aiuda' || (l.tags || []).some((t) => /^(creator|aiuda)$/i.test(String(t)))
const GAP_COLA = (n: number) => (n <= 3 ? 30 : 45)   // días entre pasos de la fase de nutrición (n = 1.º, 2.º, 3.º…)

/** Minuto fijo de cada lead entre las 9:00 y las 10:29: reparte los envíos de la mañana en vez de mandarlos todos en la misma ráfaga. */
export function minutoDelLead(leadId: string) {
  let h = 0; for (const c of leadId) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return h % 90
}

/** Hora de envío: 9:00 de Ecuador (14:00 UTC); los domingos pasan al lunes. */
export function horaDeEnvio(d: Date) {
  const x = new Date(d); x.setUTCHours(14, 0, 0, 0)
  if (x.getUTCDay() === 0) x.setUTCDate(x.getUTCDate() + 1)
  return x
}

/** Filas de la fase de nutrición a partir de un paso ya programado (fecha y número de paso del último), hasta el horizonte. */
export function filasCola(leadId: string, sequenceId: string, ultimoPaso: number, ultimaFecha: Date, pasosDefinidos: number, hasta: Date) {
  const filas: Record<string, unknown>[] = []
  let fecha = new Date(ultimaFecha), paso = ultimoPaso
  for (let guard = 0; guard < 60; guard++) {
    const n = paso - pasosDefinidos + 1            // 1.º paso de nutrición = 1
    fecha = new Date(fecha.getTime() + GAP_COLA(Math.max(1, n)) * 86400e3)
    const envio = new Date(horaDeEnvio(fecha).getTime() + minutoDelLead(leadId) * 60000)
    if (envio > hasta) break
    paso += 1
    filas.push({ lead_id: leadId, sequence_id: sequenceId, scheduled_at: envio.toISOString(), message_template: 'Nutrición: aportar valor, sin vender. Una idea útil, una pregunta abierta o una novedad del mercado.', message_type: 'whatsapp', status: 'pending', step_number: paso })
  }
  return filas
}

// ───────── Baja y pausa

const BAJA = /\b(no me (escriban|escribas|contacten|contactes|molesten|molestes|llamen|llames|env[ií]en|env[ií]es|manden|mandes|vuelvan a escribir|escriban m[aá]s)|dej(a|e|en|ar)\w* de (escribir|enviar|mandar|contactar|molestar|llamar)|ya no me interesa|ya no estoy interesad[oa]|no m[aá]s mensajes|no quiero (m[aá]s )?(mensajes|que me escriban|que me contacten|recibir)|b[oó]rren?me|elimin(a|e|en)\w* mi (n[uú]mero|dato|contacto)|darme de baja|d[eé]nme de baja|quitar(me)? de (la|su) lista|cancelar suscripci)/i
const PAUSA = /^\s*(ahora no|m[aá]s adelante|m[aá]s tarde|a[uú]n no|ya no por ahora|no por ahora|aun no|necesito m[aá]s tiempo|lo paus[eé])\s*[.!]*\s*$/i
const PAUSA_LARGA = /^\s*ya no lo har[eé]\s*[.!]*\s*$/i   // el proyecto se cayó: no se le suelta, se le deja respirar 90 días

export function clasificarRespuesta(texto: string): 'baja' | 'pausa' | 'larga' | null {
  const t = String(texto || '').trim()
  if (!t) return null
  if (BAJA.test(t) || /^\s*(stop|baja|salir|cancelar)\s*[.!]*\s*$/i.test(t)) return 'baja'
  if (PAUSA_LARGA.test(t)) return 'larga'
  if (PAUSA.test(t)) return 'pausa'
  return null
}

/** Días que se deja respirar a quien pide la baja la primera vez (regla de Byron: 30 a 60 días, nunca se suelta). */
export const DIAS_RECONTACTO_BAJA = 45

/**
 * Baja expresa. Regla de Byron (2026-10-23): a un lead NO se le suelta ni cuando pide la baja. La PRIMERA vez se le deja descansar
 * {@link DIAS_RECONTACTO_BAJA} días y vuelve a su secuencia con un solo mensaje suave; si en ese momento pide la baja otra vez, queda DEFINITIVA
 * (no_contactar): seguir escribiendo a quien lo pidió dos veces pone en riesgo el número de WhatsApp (calidad y bloqueos de Meta).
 * `definitiva = true` salta la primera oportunidad (órdenes de dirección).
 */
export async function aplicarBaja(leadId: string, motivo: string, definitiva = false) {
  const db = getServiceClient()
  const { data: previa } = await db.from('lead_activities').select('id').eq('lead_id', leadId).eq('type', 'seguimiento_auto').contains('metadata', { recontacto: true }).limit(1)
  if (!definitiva && !previa?.length) {
    const retoma = new Date(Date.now() + DIAS_RECONTACTO_BAJA * 86400e3)
    const { count } = await db.from('scheduled_follow_ups').select('id', { count: 'exact', head: true }).eq('lead_id', leadId).eq('status', 'pending')
    if (!count) {
      const { data: l } = await db.from('leads').select('stage').eq('id', leadId).maybeSingle()
      const { autoActivateSequence } = await import('./leads-service')
      await autoActivateSequence(leadId, l?.stage || 'nuevo', { reactivar: true })
    }
    await aplicarPausa(leadId, DIAS_RECONTACTO_BAJA, motivo)
    await createActivity({ lead_id: leadId, type: 'seguimiento_auto', description: `Pidió no ser contactado: «${motivo.slice(0, 120)}». Se le deja descansar ${DIAS_RECONTACTO_BAJA} días y se retoma con un solo mensaje suave (hacia el ${retoma.toISOString().slice(0, 10)}). Si vuelve a pedir la baja, queda definitiva.`, metadata: { baja: true, recontacto: true, retoma: retoma.toISOString() } }).catch(() => undefined)
    return { definitiva: false, retoma: retoma.toISOString() }
  }
  await db.from('scheduled_follow_ups').update({ status: 'cancelled' }).eq('lead_id', leadId).eq('status', 'pending')
  const { error } = await db.from('leads').update({ no_contactar: true, no_contactar_at: new Date().toISOString(), no_contactar_motivo: motivo.slice(0, 300), secuencia_activa: null, proximo_seguimiento: null }).eq('id', leadId)
  if (error) await db.from('leads').update({ secuencia_activa: null, proximo_seguimiento: null }).eq('id', leadId)   // falta la migración 052: al menos se corta el seguimiento
  await createActivity({ lead_id: leadId, type: 'seguimiento_auto', description: `Pidió no ser contactado${previa?.length ? ' por segunda vez' : ''}: «${motivo.slice(0, 120)}». Seguimiento automático apagado de forma definitiva.`, metadata: { baja: true, definitiva: true } }).catch(() => undefined)
  return { definitiva: true, retoma: null }
}

// ───────── Cambio de situación (2026-11-01, caso Viviana Amorozo)

/** El cliente cuenta que su situación cambió («ya vendimos el terreno», «ya compré», «cambié de planes»). NO es una baja: el seguimiento no se suelta. */
const CAMBIO_TERRENO = /\b(vend(i|í|imos|ieron)|se\s+vendi[oó])(?![a-zñáéíóú])[^.!?\n]{0,40}\b(terreno|lote|predio|casa)\b|\b(terreno|lote|predio)\b[^.!?\n]{0,30}\b(ya\s+)?(se\s+)?vendi(do|mos|[oó])(?![a-zñáéíóú])/i
const CAMBIO_OTRO = /\bya\s+(compr[eé]|compramos|constru(i|í|imos)|conseguí|conseguimos|contrat[eé]|contratamos|encontr[eé]|encontramos|resolv(i|í|imos))\b|\b(cambi(é|e|amos) de planes|ya no (voy|vamos) a construir|cambiaron (mis|nuestros) planes)\b/i

export function detectarCambioDeSituacion(texto: string): { cambio: boolean; vendioTerreno: boolean } {
  const t = String(texto || '').trim()
  if (!t || clasificarRespuesta(t) === 'baja') return { cambio: false, vendioTerreno: false }
  const vendioTerreno = CAMBIO_TERRENO.test(t)
  return { cambio: vendioTerreno || CAMBIO_OTRO.test(t), vendioTerreno }
}

/**
 * El cliente cambió de situación. Se cortan los pasos de la secuencia de su etapa (hablan de un proyecto que ya no es ese: «fecha de arranque»,
 * «resumen de lo acordado»), se conserva la nutrición de largo plazo, se corrige la ficha y se avisa a dirección para que una persona retome con una pregunta.
 */
export async function aplicarCambioDeSituacion(leadId: string, texto: string, vendioTerreno: boolean) {
  const db = getServiceClient()
  const { data: l } = await db.from('leads').select('nombre,secuencia_activa').eq('id', leadId).maybeSingle()
  const seqs = await secuencias()
  const pasos = seqs.find((s) => s.id === l?.secuencia_activa)?.steps.length ?? 0
  const { data: pend } = await db.from('scheduled_follow_ups').select('id,step_number').eq('lead_id', leadId).eq('status', 'pending')
  const cortar = (pend || []).filter((p) => (p.step_number ?? 0) <= pasos).map((p) => p.id)
  if (cortar.length) await db.from('scheduled_follow_ups').update({ status: 'cancelled' }).in('id', cortar)
  if (vendioTerreno) await db.from('leads').update({ tiene_terreno: false }).eq('id', leadId)
  await aplicarPausa(leadId, 7, texto)
  await createActivity({ lead_id: leadId, type: 'seguimiento_auto', description: `Contó que su situación cambió: «${texto.slice(0, 160)}». Se cortaron ${cortar.length} mensajes de la etapa${vendioTerreno ? ' y la ficha quedó sin terreno' : ''}. Sigue en nutrición: retomar con una pregunta, no despedirse.`, metadata: { cambio_situacion: true, cortados: cortar.length } }).catch(() => undefined)
  return { cortados: cortar.length, nombre: l?.nombre as string | undefined }
}

/** Pausa: no se le escribe antes de `dias` días. Lo pendiente se corre a esa fecha. */
export async function aplicarPausa(leadId: string, dias: number, motivo: string) {
  const db = getServiceClient()
  const hasta = new Date(Date.now() + dias * 86400e3)
  await db.from('leads').update({ pausa_hasta: hasta.toISOString() }).eq('id', leadId)
  // Todo lo pendiente se desplaza el mismo tiempo: conserva el espaciado entre pasos (antes quedaban todos en la misma fecha y salían varios mensajes juntos).
  const { data: pend } = await db.from('scheduled_follow_ups').select('id,scheduled_at').eq('lead_id', leadId).eq('status', 'pending').order('scheduled_at', { ascending: true })
  const primero = pend?.[0] ? new Date(pend[0].scheduled_at).getTime() : null
  const meta = horaDeEnvio(hasta).getTime()
  if (primero !== null && primero < meta) for (const p of pend || []) await db.from('scheduled_follow_ups').update({ scheduled_at: new Date(new Date(p.scheduled_at).getTime() + (meta - primero)).toISOString() }).eq('id', p.id)
  if (dias >= 7) await createActivity({ lead_id: leadId, type: 'seguimiento_auto', description: `Pidió esperar («${motivo.slice(0, 80)}»). Seguimiento pausado ${dias} días.`, metadata: { pausa: true } }).catch(() => undefined)
}

// ───────── Cron: renovar horizonte e inscribir leads sin cadencia

export async function renovarCadencias() {
  const db = (await clienteDeEmpresa(EMPRESA_321))
  const seqs = await secuencias()
  const { data: leads } = await db.from('leads').select('*').not('secuencia_activa', 'is', null)
  const hasta = new Date(Date.now() + HORIZONTE_DIAS * 86400e3)
  let renovados = 0, filas = 0
  for (const l of leads || []) {
    if (l.no_contactar || String(l.stage).startsWith('cerrado_ganado')) continue
    const seq = seqs.find((s) => s.id === l.secuencia_activa); if (!seq) continue
    const { data: ult } = await db.from('scheduled_follow_ups').select('step_number,scheduled_at,status').eq('lead_id', l.id).neq('status', 'cancelled').neq('status', 'failed').order('scheduled_at', { ascending: false }).limit(1)
    const u = ult?.[0]
    const nuevas = u ? filasCola(l.id, seq.id, u.step_number, new Date(u.scheduled_at), seq.steps.length, hasta) : filasCola(l.id, seq.id, seq.steps.length, new Date(), seq.steps.length, hasta)
    if (!nuevas.length) continue
    const { error } = await db.from('scheduled_follow_ups').insert(nuevas)
    if (!error) { renovados++; filas += nuevas.length }
    await new Promise((r) => setTimeout(r, 150))   // regla H: sin ráfagas contra la base
  }
  return { renovados, filas }
}

/**
 * Leads PRIORITARIOS: ya tuvieron una cita, una videollamada o una cotización (o son ventas). A ellos no se les manda una plantilla genérica de reactivación
 * («dejar tu caso archivado» a quien acordó una reunión es un error caro): los atiende una persona primero. Se calculan con la historia real (citas y cambios de etapa).
 */
export async function leadsPrioritarios(ids?: string[]) {
  const db = getServiceClient()
  const [{ data: citas }, { data: acts }] = await Promise.all([
    db.from('citas').select('lead_id,estado').neq('estado', 'cancelada'),
    db.from('lead_activities').select('lead_id,description').eq('type', 'cambio_etapa').or('description.ilike.%a videollamada%,description.ilike.%a cotizado%,description.ilike.%a negociacion%'),
  ])
  const motivos = new Map<string, Set<string>>()
  const marca = (id: string | null, m: string) => { if (!id) return; if (ids && !ids.includes(id)) return; if (!motivos.has(id)) motivos.set(id, new Set()); motivos.get(id)!.add(m) }
  for (const c of citas || []) marca(c.lead_id, 'tuvo una cita')
  for (const a of acts || []) marca(a.lead_id, 'avanzó a ' + String(a.description).split(' a ').pop())
  return motivos
}

/** Etapa → secuencia que le corresponde (la primera activa que la dispara). */
export async function secuenciaDeEtapa(stage: string, familia?: string | null) {
  const { getSequenceForStage } = await import('./sequences')
  const s = await getSequenceForStage(stage, familia)
  return s ? (await secuencias()).find((x) => x.id === s.id) || null : null
}

/** Inscribe en oleadas pequeñas a los leads que no tienen cadencia. Los que ya estuvieron en contacto reciben primero una plantilla de reactivación. */
export async function inscribirOleada(limite: number, simular: boolean) {
  const db = (await clienteDeEmpresa(EMPRESA_321))
  const [{ data: leads }, { data: pend }] = await Promise.all([
    db.from('leads').select('*').not('telefono', 'is', null).is('secuencia_activa', null),
    db.from('scheduled_follow_ups').select('lead_id').eq('status', 'pending'),
  ])
  const conPendiente = new Set((pend || []).map((p) => p.lead_id))
  // Nunca se inscribe al equipo propio (agentes) ni a los leads de prueba.
  const { data: ags } = await db.from('agents').select('telefono')
  const propios = new Set((ags || []).map((x) => String(x.telefono || '').replace(/\D/g, '').slice(-9)).filter((x) => x.length === 9))
  const ahora = Date.now()
  const prioritarios = await leadsPrioritarios()
  const elegibles = (leads || []).filter((l) => !prioritarios.has(l.id) && !esClienteAiuda(l) && !l.no_contactar && !l.es_prueba && l.stage !== 'cerrado_ganado' && String(l.telefono).replace(/\D/g, '').length >= 9 && !conPendiente.has(l.id) && !propios.has(String(l.telefono).replace(/\D/g, '').slice(-9)) && !(l.pausa_hasta && new Date(l.pausa_hasta).getTime() > ahora))
  // Primero los más calientes y los que escribieron más recientemente.
  const orden: Record<string, number> = { caliente: 0, tibio: 1, frio: 2 }
  elegibles.sort((a, b) => (orden[a.temperature] ?? 3) - (orden[b.temperature] ?? 3) || String(b.ultimo_inbound_at || '').localeCompare(String(a.ultimo_inbound_at || '')))
  const elegidos = elegibles.slice(0, limite)
  const { autoActivateSequence } = await import('./leads-service')
  let inscritos = 0
  const detalle: { id: string; nombre: string; stage: string }[] = []
  for (const [i, l] of elegidos.entries()) {
    const seq = await secuenciaDeEtapa(l.stage, l.familia); if (!seq) continue
    detalle.push({ id: l.id, nombre: l.nombre, stage: l.stage })
    if (simular) continue
    const ok = await autoActivateSequence(l.id, l.stage, { reactivar: true, retrasoMin: i * ESPACIADO_OLEADA_MIN })
    if (ok) inscritos++
    await new Promise((r) => setTimeout(r, 400))
  }
  return { elegibles: elegibles.length, inscritos: simular ? 0 : inscritos, simulado: simular, lote: detalle }
}

/**
 * Leads PRIORITARIOS (cita, videollamada o cotización previas, o etiqueta «prioridad») sin atender: primero los atiende una persona,
 * pero si pasan 72 h sin que nadie les escriba, entran solos a la secuencia de su etapa (Byron, 2026-10-26: «seguimiento totalmente automatizado»).
 */
export async function activarPrioritariosSinAtender(limite = 10) {
  const db = (await clienteDeEmpresa(EMPRESA_321))
  const { data: leads } = await db.from('leads').select('id,nombre,stage,tags,no_contactar,es_prueba,telefono,ultimo_contacto,familia').is('secuencia_activa', null).not('telefono', 'is', null)
  const prioritarios = await leadsPrioritarios()
  const candidatos = (leads || []).filter((l) => (prioritarios.has(l.id) || (l.tags || []).includes('prioridad')) && !l.no_contactar && !l.es_prueba && !esClienteAiuda(l) && !String(l.stage).startsWith('cerrado'))
  const { autoActivateSequence } = await import('./leads-service')
  const { notificar } = await import('./notificar')
  const activados: string[] = []
  for (const l of candidatos) {
    if (activados.length >= limite) break
    const { data: ult } = await db.from('lead_activities').select('created_at').eq('lead_id', l.id).in('type', ['mensaje', 'seguimiento_auto', 'llamada_ia', 'cita', 'nota']).order('created_at', { ascending: false }).limit(1)
    const ultimo = Math.max(new Date(ult?.[0]?.created_at || 0).getTime(), new Date(l.ultimo_contacto || 0).getTime())
    if (Date.now() - ultimo < 72 * 3600e3) continue
    const ok = await autoActivateSequence(l.id, l.stage, { reactivar: true, retrasoMin: activados.length * ESPACIADO_OLEADA_MIN })
    if (!ok) continue
    activados.push(l.nombre || l.id)
    await createActivity({ lead_id: l.id, type: 'seguimiento_auto', description: 'Lead prioritario sin atender por más de 72 h: entró solo a la secuencia de su etapa.', metadata: { prioritario_auto: true } }).catch(() => undefined)
    await new Promise((r) => setTimeout(r, 400))   // regla H
  }
  if (activados.length) await notificar({ nivel: 'info', departamento: 'ventas', clave: `prioritarios-auto-${new Date().toISOString().slice(0, 13)}`, titulo: `⏩ ${activados.length} lead(s) prioritario(s) entraron solos al seguimiento`, detalle: `Llevaban más de 72 h sin que nadie les escribiera: ${activados.join(', ')}.` }).catch(() => undefined)
  return { candidatos: candidatos.length, activados }
}
