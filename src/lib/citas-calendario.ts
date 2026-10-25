// Una persona = una cita vigente. Cuando un lead cambia o reagenda, el agente crea el evento nuevo y a veces NO borra el anterior
// (2026-10-23: Alejandro Villafuerte tenía 4 eventos y Andrea Pihuave 2 por reagendar). Este barrido deja solo el más reciente de cada persona.
// Los eventos borrados quedan 30 días en la papelera de Google Calendar y en la traza.
import { listarEventos, deleteCalendarEvent, type EventoCalendario } from '@/lib/google-calendar'
import { getServiceClient } from '@/lib/supabase'
import { traza } from '@/lib/trazabilidad'
import { createActivity } from '@/lib/leads-service'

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
  const db = getServiceClient()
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
