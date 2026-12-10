// Una persona = una cita vigente. Cuando un lead cambia o reagenda, el agente crea el evento nuevo y a veces NO borra el anterior
// (2026-10-23: Alejandro Villafuerte tenía 4 eventos y Andrea Pihuave 2 por reagendar). Este barrido deja solo el más reciente de cada persona.
// Los eventos borrados quedan 30 días en la papelera de Google Calendar y en la traza.
import { listarEventos, deleteCalendarEvent, marcarEstadoEvento, restaurarEvento, type EventoCalendario } from '@/lib/google-calendar'
import { getServiceClient } from '@/lib/supabase'
import { traza } from '@/lib/trazabilidad'
import { createActivity } from '@/lib/leads-service'
import { clienteDeEmpresa } from '@/lib/cliente-empresa'
import { EMPRESA_321 } from '@/lib/empresa-solicitud'

/**
 * Teléfono REAL de la persona: el que agrega el sistema al final («📱 Tel: …», sale del WhatsApp de quien escribe).
 * Nunca el que la IA pueda haber escrito en la descripción (2026-10-25: la IA puso el teléfono de otra clienta en el evento de Vanesa
 * y el barrido borró la cita real de Andrea Pihuave). Sin la marca 📱 no se toma ningún teléfono: ese evento no se toca.
 */
export function telefonoDeEvento(e: Pick<EventoCalendario, 'descripcion'>): string | null {
  const m = [...e.descripcion.matchAll(/📱\s*Tel[^:\n]{0,8}:\s*\+?([\d ]{8,16})/g)].pop()
  const d = (m?.[1] || '').replace(/\D/g, '')
  return d.length >= 9 ? d.slice(-9) : null
}

/** Nombre de contacto de WhatsApp que agrega el sistema («👤 Contacto WA: …»). */
const contactoDe = (e: Pick<EventoCalendario, 'descripcion'>) => (e.descripcion.match(/👤\s*Contacto WA:\s*(.+)/)?.[1] || '').trim().toLowerCase()

/** Decide qué eventos sobran: de cada persona se conserva el creado más recientemente; solo se tocan los que aún no empezaron. */
export function eventosRepetidos(eventos: EventoCalendario[], ahora = new Date()) {
  const porTel = new Map<string, EventoCalendario[]>()
  for (const e of eventos) { const t = telefonoDeEvento(e); if (t) porTel.set(t, [...(porTel.get(t) || []), e]) }
  const sobran: { evento: EventoCalendario; telefono: string; vigente: EventoCalendario }[] = []
  for (const [telefono, lista] of porTel) {
    const futuros = lista.filter((e) => new Date(e.fin || e.inicio).getTime() > ahora.getTime())
    if (futuros.length < 2) continue
    const vigente = [...futuros].sort((a, b) => b.creado.localeCompare(a.creado))[0]
    // Doble seguro: además del teléfono, debe coincidir el contacto de WhatsApp (si alguno no lo trae, no se borra).
    for (const e of futuros) if (e.id !== vigente.id && contactoDe(e) && contactoDe(e) === contactoDe(vigente)) sobran.push({ evento: e, telefono, vigente })
  }
  return sobran
}

export async function limpiarCitasRepetidas(simular = false) {
  const ahora = new Date()
  const eventos = await listarEventos(new Date(ahora.getTime() - 86400e3), new Date(ahora.getTime() + 120 * 86400e3))
  const sobran = eventosRepetidos(eventos, ahora)
  if (simular) return { revisados: eventos.length, borrados: 0, candidatos: sobran.map((s) => ({ borrar: `${s.evento.inicio.slice(0, 16)} ${s.evento.resumen}`, conservar: `${s.vigente.inicio.slice(0, 16)} ${s.vigente.resumen}` })) }
  const db = (await clienteDeEmpresa(EMPRESA_321))
  let borrados = 0
  for (const s of sobran) {
    try {
      await deleteCalendarEvent(s.evento.id)
      borrados++
      await traza('cita', s.evento.id, 'evento_repetido_borrado', { telefono: s.telefono, borrado: { inicio: s.evento.inicio, resumen: s.evento.resumen }, conservado: { inicio: s.vigente.inicio, id: s.vigente.id } })
      const { data: l } = await db.from('leads').select('id').like('telefono', `%${s.telefono}`).order('created_at', { ascending: false }).limit(1).maybeSingle()
      if (l) await createActivity({ lead_id: l.id, type: 'cita', description: `Cita anterior borrada del calendario (${s.evento.inicio.slice(0, 16).replace('T', ' ')}): la persona reagendó y quedó vigente la del ${s.vigente.inicio.slice(0, 16).replace('T', ' ')}.`, metadata: { origen: 'limpieza_calendario' } }).catch(() => undefined)
    } catch { /* un evento que no se deja borrar no frena a los demás */ }
  }
  return { revisados: eventos.length, borrados, candidatos: [] as { borrar: string; conservar: string }[] }
}

// ───────── Calendario → CRM: cada evento que crea el agente de WhatsApp queda como cita del lead (antes solo vivía en Google Calendar,
// así que no había aviso a dirección ni recordatorios, y el supervisor creía que la cita no existía).
const ELIGIO = /^\s*(s[ií]|ok|okey|okay|dale|listo|perfecto|de acuerdo|est[aá] bien|me queda|me parece|confirm|claro|vale|genial|excelente|ese|esa|la (primera|segunda)|el (primero|segundo))(?=$|[\s,.!?¡¿])|\b(a las|las)\s*\d{1,2}([:.h]\d{2})?\b|\b(lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado)\b|^\s*\d{1,2}([:._h ]\d{2})?\s*(am|pm|h)?\s*$/i

export const fechaQuito = (iso: string) => new Date(iso).toLocaleString('es-EC', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'America/Guayaquil' })

export async function ultimoMensajeDelLead(telefono: string, antesDe: string): Promise<string | null> {
  const base = (process.env.CHATWOOT_URL || '').replace(/\/$/, ''), token = process.env.CHATWOOT_API_TOKEN
  if (!base || !token) return null
  const { conversacionDe } = await import('@/lib/acciones-lead')
  const conv = await conversacionDe(telefono).catch(() => null)
  if (!conv) return null
  const r = await fetch(`${base}/api/v1/accounts/1/conversations/${conv}/messages`, { headers: { api_access_token: token }, signal: AbortSignal.timeout(15000) }).then((x) => x.json()).catch(() => null)
  const limite = new Date(antesDe).getTime() / 1000 + 60
  const ent = ((r?.payload || []) as { message_type: number; created_at: number; content: string | null }[]).filter((m) => m.message_type === 0 && m.created_at <= limite)
  return ent.length ? String(ent[ent.length - 1].content || '') : null
}

export async function sincronizarCitas() {
  const { notificar } = await import('@/lib/notificar')
  const db = (await clienteDeEmpresa(EMPRESA_321))
  const ahora = new Date()
  const eventos = await listarEventos(new Date(ahora.getTime() - 3 * 3600e3), new Date(ahora.getTime() + 45 * 86400e3))
  const { data: citas } = await db.from('citas').select('id,lead_id,fecha_hora,estado,google_event_id').not('google_event_id', 'is', null).gte('fecha_hora', new Date(ahora.getTime() - 3 * 3600e3).toISOString())
  // Se busca por evento SIN filtro de fecha: Google devuelve un evento hasta que termina, aunque haya empezado hace más de 3 h
  // (2026-10-27: la cita de Cobos de las 09:30 se duplicó cuatro veces por eso).
  const ids = eventos.map((e) => e.id)
  const { data: yaGuardadas } = ids.length ? await db.from('citas').select('id,lead_id,fecha_hora,estado,google_event_id').in('google_event_id', ids) : { data: [] }
  const porEvento = new Map([...(yaGuardadas || []), ...(citas || [])].map((c) => [c.google_event_id as string, c]))
  let nuevas = 0, movidas = 0, canceladas = 0
  for (const e of eventos) {
    const tel = telefonoDeEvento(e)
    if (!tel) continue
    const previa = porEvento.get(e.id)
    const dur = Math.max(15, Math.round((new Date(e.fin).getTime() - new Date(e.inicio).getTime()) / 60000) || 30)
    const { data: l } = await db.from('leads').select('id,nombre').like('telefono', `%${tel}`).order('created_at', { ascending: false }).limit(1).maybeSingle()
    if (previa) {
      if (new Date(previa.fecha_hora).getTime() !== new Date(e.inicio).getTime()) {
        await db.from('citas').update({ fecha_hora: e.inicio, duracion_minutos: dur, estado: 'programada' }).eq('id', previa.id)
        await marcarEstadoEvento(e.id, 'por_confirmar').catch(() => undefined)
        await notificar({ nivel: 'importante', departamento: 'ventas', clave: `cita-movida-${e.id}-${e.inicio}`, titulo: `🔁 ${l?.nombre || e.resumen} cambió su videollamada`, detalle: `Nueva hora: ${fechaQuito(e.inicio)}.`, enlace: l ? `/leads/${l.id}` : undefined }).catch(() => undefined)
        movidas++
      }
      continue
    }
    const ultimo = await ultimoMensajeDelLead(tel, e.creado || ahora.toISOString())
    const eligio = !!ultimo && ELIGIO.test(ultimo.trim())
    const { error } = await db.from('citas').insert({ lead_id: l?.id || null, fecha_hora: e.inicio, duracion_minutos: dur, tipo: 'videollamada', estado: eligio ? 'confirmada' : 'programada', google_event_id: e.id, google_calendar_link: e.enlace, ubicacion: e.reunion || null, notas: `${e.resumen}\n${e.descripcion}`.slice(0, 2000) })
    if (error) continue
    nuevas++
    await marcarEstadoEvento(e.id, eligio ? 'confirmada' : 'por_confirmar').catch(() => undefined)
    if (l) await createActivity({ lead_id: l.id, type: 'cita', description: `Videollamada agendada por el agente: ${fechaQuito(e.inicio)}${eligio ? '' : ' (el lead aún no confirmó ese horario)'}.`, metadata: { origen: 'calendario', google_event_id: e.id } }).catch(() => undefined)
    await notificar({
      nivel: 'importante', departamento: 'ventas', clave: `cita-nueva-${e.id}`,
      titulo: `📅 Nueva videollamada: ${l?.nombre || e.resumen}`,
      detalle: `${fechaQuito(e.inicio)} · ${e.resumen}\n${eligio ? `✅ El lead eligió el horario («${ultimo!.slice(0, 80)}»): queda CONFIRMADA en tu agenda.` : `⚠️ El lead aún NO confirmó este horario${ultimo ? ` (su último mensaje: «${ultimo.slice(0, 80)}»)` : ''}: en tu agenda figura «POR CONFIRMAR» hasta que confirme. El día de la cita, a primera hora, se le pide confirmar.`}${e.reunion ? '' : '\nFalta el enlace de la reunión.'}`,
      enlace: l ? `/leads/${l.id}` : undefined,
    }).catch(() => undefined)
  }
  // Eventos que desaparecieron del calendario (cancelados o reagendados): la cita del CRM se cancela.
  // Control fijo (2026-10-29): solo si su dueño escribió en las últimas 3 h. Si no, alguien borró la cita de OTRA persona
  // (el agente, al reagendar a Andrea Pihuave, borró la de Juan Cobos): se restaura sola y se avisa a dirección.
  const vivos = new Set(eventos.map((e) => e.id))
  for (const c of citas || []) {
    if (!vivos.has(c.google_event_id as string) && c.estado !== 'cancelada' && new Date(c.fecha_hora) > ahora) {
      const { data: dueno } = c.lead_id ? await db.from('leads').select('id,nombre,ultimo_inbound_at').eq('id', c.lead_id).maybeSingle() : { data: null }
      const escribio = !!dueno?.ultimo_inbound_at && ahora.getTime() - new Date(dueno.ultimo_inbound_at).getTime() < 3 * 3600e3
      if (dueno && !escribio && await restaurarEvento(c.google_event_id as string).catch(() => false)) {
        await createActivity({ lead_id: dueno.id, type: 'cita', description: `Su cita del ${fechaQuito(c.fecha_hora)} se borró del calendario sin que la persona lo pidiera: se restauró sola.`, metadata: { origen: 'control_borrado', google_event_id: c.google_event_id } }).catch(() => undefined)
        await notificar({ nivel: 'importante', departamento: 'ventas', clave: `cita-restaurada-${c.google_event_id}`, titulo: `🛟 Se restauró la cita de ${dueno.nombre || 'un lead'}`, detalle: `${fechaQuito(c.fecha_hora)}. Alguien la borró del calendario y la persona no había escrito: probablemente el agente la borró al reagendar a otro cliente. Sigue vigente.`, enlace: `/leads/${dueno.id}` }).catch(() => undefined)
        await traza('cita', c.id, 'cita_restaurada', { google_event_id: c.google_event_id }, 'sistema')
        continue
      }
      await db.from('citas').update({ estado: 'cancelada' }).eq('id', c.id)
      canceladas++
    }
  }
  return { nuevas, movidas, canceladas }
}

/** Respuesta corta que confirma la cita (para marcarla como confirmada cuando el lead responde al recordatorio). */
export const confirmaCita = (t: string) => t.length < 160 && /^\s*(s[ií]|ok|okey|okay|dale|listo|perfecto|de acuerdo|confirmo|confirmado|claro|ah[ií] estar[eé]|all[aá] nos vemos|nos vemos)(?=$|[\s,.!?¡¿])/i.test(t)
