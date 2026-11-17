// Control fijo de citas (Byron, 2026-10-29): el agente NUNCA le dice a un cliente que su cita está confirmada si la cita no existe.
// Origen: a Vanesa le respondió «Su cita queda confirmada para hoy a las 14:00» sin crear el evento (leyó un «hoy a las 14:00» del martes).
// Lo revisa el supervisor en vivo, sin IA, antes de enviar:
//   1. La respuesta afirma una cita (queda confirmada, he agendado, nos vemos el…)  →  se busca su evento en el calendario.
//   2. Existe a esa hora  →  sale tal cual.
//   3. No existe y la fecha se entiende  →  el sistema crea el evento, la cita del CRM y avisa a dirección. Lo que el cliente lee pasa a ser verdad.
//   4. No existe y la fecha no se entiende (o choca con otra cita recién creada)  →  NO sale el «confirmada»: se le pregunta el día y la hora
//      exactos y dirección recibe el aviso al instante. Peor caso: una pregunta, nunca una confirmación falsa.
import { createCalendarEvent, listarEventos, marcarEstadoEvento, type EventoCalendario } from '@/lib/google-calendar'
import { telefonoDeEvento, fechaQuito } from '@/lib/citas-calendario'
import { getServiceClient } from '@/lib/supabase'
import { notificar } from '@/lib/notificar'
import { traza } from '@/lib/trazabilidad'

// «te confirmo» solo cuenta junto a la cita: «te confirmo el precio» no es una cita (2026-11-11: a Coco se le cambió dos veces su respuesta).
const AFIRMA = /\b(queda(n|r[aá])?|qued[oó]|est[aá]|ha sido|fue)\s+(confirmad|agendad|programad|reservad|registrad|anotad)|\b(he|hemos|ya)\s+(reservado|agendado|programado|confirmado|anotado)|\bconfirmad[ao]s?\s+(para|el|la|hoy|ma[nñ]ana)|\b(te|le)\s+(agend[eé]|reserv[eé])\b|\b(te|le)\s+confirm[oé]\s+(la|tu|su)\s+(cita|videollamada|llamada|reuni[oó]n|visita)\b|\bnos vemos\s+(el|la|hoy|ma[nñ]ana|a las|este|esta|pasado)|\b(cita|videollamada|llamada|reuni[oó]n|visita)\s+(queda|qued[oó]|ser[aá])\s+(para\s+)?(el|la|hoy|ma[nñ]ana|este|esta|pasado)/i

/** La oración donde el agente da por hecha una cita (no una pregunta ni una cancelación), o null. */
export function oracionQueAfirma(texto: string): string | null {
  for (const o of texto.split(/(?<=[.!?\n])\s+/)) {
    const t = o.trim()
    if (!t || t.startsWith('¿') || /\?\s*$/.test(t) || /cancel/i.test(t)) continue
    if (AFIRMA.test(t)) return t
  }
  return null
}

const DIAS = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado']
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
const sinTildes = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
const dos = (n: number) => String(n).padStart(2, '0')

/** Fecha de hoy en Quito (UTC-5 todo el año). */
function hoyQuito(ahora: Date) { const q = new Date(ahora.getTime() - 5 * 3600e3); return { y: q.getUTCFullYear(), m: q.getUTCMonth(), d: q.getUTCDate(), dow: q.getUTCDay(), h: q.getUTCHours(), min: q.getUTCMinutes() } }
const ymd = (y: number, m: number, d: number) => { const f = new Date(Date.UTC(y, m, d)); return `${f.getUTCFullYear()}-${dos(f.getUTCMonth() + 1)}-${dos(f.getUTCDate())}` }

/** Día y hora (Quito) que dice un texto en español. Cada parte es null si no está o no se entiende; nunca se adivina. */
export function fechaDeTexto(texto: string, ahora = new Date()): { dia: string | null; hora: string | null } {
  const t = sinTildes(texto).replace(/(\d)\s*hoo\b/g, '$1h00')
  const h = hoyQuito(ahora)
  let dia: string | null = null
  const num = t.match(/\b(lunes|martes|miercoles|jueves|viernes|sabado|domingo)?\s*(\d{1,2})\s*(de\s+(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre))?\b(?!\s*[:h.]\s*\d|\s*(am|pm|a\.\s?m|p\.\s?m|de la))/)
  const nombreDia = t.match(/\b(lunes|martes|miercoles|jueves|viernes|sabado|domingo)\b/)
  if (/\bhoy\b/.test(t)) dia = ymd(h.y, h.m, h.d)
  else if (/\bpasado\s+manana\b/.test(t)) dia = ymd(h.y, h.m, h.d + 2)
  else if (/\bmanana\b/.test(t.replace(/\b(de|por|en)\s+la\s+manana\b/g, ''))) dia = ymd(h.y, h.m, h.d + 1)
  else if (num && (num[1] || num[3])) {
    const d = Number(num[2])
    if (d >= 1 && d <= 31) {
      const mes = num[4] ? MESES.indexOf(num[4]) : (d >= h.d ? h.m : h.m + 1)
      const anio = num[4] && mes < h.m ? h.y + 1 : h.y
      dia = ymd(anio, mes, d)
    }
  } else if (nombreDia) {
    const objetivo = DIAS.indexOf(nombreDia[1])
    dia = ymd(h.y, h.m, h.d + ((objetivo - h.dow + 7) % 7))
  }

  let hora: string | null = null
  const hm = t.match(/\b(\d{1,2})\s*[:h.]\s*(\d{2})\s*(a\.?\s?m\.?|p\.?\s?m\.?|de la (manana|tarde|noche))?/)
  const solo = t.match(/\b(?:a\s+las|las|a\s+la)\s+(\d{1,2})\b\s*(a\.?\s?m\.?|p\.?\s?m\.?|de la (manana|tarde|noche))?/) || t.match(/\b(\d{1,2})\s*(a\.?\s?m\.?|p\.?\s?m\.?|de la (manana|tarde|noche))/)
  const m = hm || solo
  if (m) {
    let hh = Number(m[1]); const mm = hm ? Number(hm[2]) : 0
    const marca = sinTildes(String((hm ? hm[3] : m[2]) || ''))
    if (/^p|tarde|noche/.test(marca) && hh < 12) hh += 12
    else if (/^a|manana/.test(marca) && hh === 12) hh = 0
    else if (!marca && hh >= 1 && hh <= 7) hh += 12 // sin «am/pm», 1 a 7 es de la tarde (horario de oficina)
    if (hh <= 23 && mm <= 59) hora = `${dos(hh)}:${dos(mm)}`
  }
  return { dia, hora }
}

const horaQuito = (iso: string) => { const q = hoyQuito(new Date(iso)); return `${dos(q.h)}:${dos(q.min)}` }
const PREGUNTA = 'Para dejarlo bien anotado en la agenda, ¿me confirmas el día y la hora exactos?'

export type ResultadoControl = { decision: 'aprobar' | 'reescribir'; motivo: string; texto?: string } | null

/**
 * Revisa una respuesta en vivo del agente. null = no afirma ninguna cita (sigue el flujo normal).
 * El lead viene del supervisor (id, nombre, servicio_detalle).
 */
export async function controlarCitaVivo(a: { telefono: string; texto: string; lead: { id: string; nombre?: string | null; servicio_detalle?: string | null } }, ahora = new Date()): Promise<ResultadoControl> {
  const oracion = oracionQueAfirma(a.texto)
  if (!oracion) return null
  const tel = String(a.telefono || '').replace(/\D/g, '').slice(-9)
  const avisar = (titulo: string, detalle: string) => notificar({ nivel: 'importante', departamento: 'ventas', titulo, detalle, enlace: `/leads/${a.lead.id}` }).catch(() => null)
  const preguntar = async (motivo: string) => {
    await avisar(`⚠️ ${a.lead.nombre || 'Un lead'}: el agente iba a confirmar una cita que no existe`, `${motivo}\n\nIba a decir: «${a.texto.slice(0, 300)}»\nSe le preguntó el día y la hora exactos. Revisa la conversación.`)
    await traza('lead', a.lead.id, 'cita_no_confirmada_por_control', { motivo, texto: a.texto.slice(0, 300) }, 'supervisor')
    return { decision: 'reescribir' as const, motivo, texto: PREGUNTA }
  }

  let mios: EventoCalendario[]
  try {
    const eventos = await listarEventos(new Date(ahora.getTime() - 3 * 3600e3), new Date(ahora.getTime() + 60 * 86400e3))
    mios = eventos.filter((e) => tel.length === 9 && telefonoDeEvento(e) === tel && new Date(e.fin || e.inicio).getTime() > ahora.getTime())
  } catch (e) {
    return preguntar(`No se pudo leer el calendario para comprobar la cita (${e instanceof Error ? e.message.slice(0, 80) : 'error'}).`)
  }

  const { dia, hora } = fechaDeTexto(oracion, ahora)
  if (!hora) return mios.length ? { decision: 'aprobar', motivo: 'Cita confirmada: existe en el calendario' } : preguntar('Confirmó una cita sin hora y no hay ninguna en el calendario.')
  if (!dia) {
    return mios.some((e) => horaQuito(e.inicio) === hora) ? { decision: 'aprobar', motivo: 'Cita confirmada: existe en el calendario' } : preguntar(`Confirmó «a las ${hora}» sin día y no hay cita a esa hora.`)
  }
  const inicio = new Date(`${dia}T${hora}:00-05:00`)
  if (mios.some((e) => Math.abs(new Date(e.inicio).getTime() - inicio.getTime()) < 60e3)) return { decision: 'aprobar', motivo: 'Cita confirmada: existe en el calendario' }
  if (inicio.getTime() < ahora.getTime()) return preguntar(`Confirmó una cita en una hora que ya pasó (${dia} ${hora}).`)
  // Si en este mismo turno el agente creó una cita a OTRA hora, texto y calendario no coinciden: no se adivina cuál es la buena.
  const reciente = mios.find((e) => ahora.getTime() - new Date(e.creado).getTime() < 5 * 60e3)
  if (reciente) return preguntar(`Dijo ${dia} ${hora}, pero acaba de crear la cita para ${fechaQuito(reciente.inicio)}.`)

  // La fecha se entiende y la cita no existe: el sistema la crea para que lo que el cliente lee sea verdad.
  try {
    const nombre = a.lead.nombre || 'Cliente'
    const ev = await createCalendarEvent({
      summary: `${nombre} - ${a.lead.servicio_detalle || 'proyecto'}`,
      description: `Cita creada por el control del sistema: el agente se la confirmó al cliente sin crear el evento.\nLo que se le dijo: «${oracion.slice(0, 300)}»\nFicha: https://crm.321archlab.com/leads/${a.lead.id}\n\n📱 Tel: 593${tel}\n👤 Contacto WA: ${nombre}`,
      startTime: `${dia}T${hora}:00`, durationMinutes: 30, type: 'videollamada',
    })
    await marcarEstadoEvento(ev.eventId, 'confirmada').catch(() => undefined)
    const db = getServiceClient()
    await db.from('citas').insert({ lead_id: a.lead.id, fecha_hora: inicio.toISOString(), duracion_minutos: 30, tipo: 'videollamada', estado: 'confirmada', google_event_id: ev.eventId, google_calendar_link: ev.htmlLink, notas: `Creada por el control de citas. Se le dijo: «${oracion.slice(0, 300)}»` })
    await db.from('lead_activities').insert({ lead_id: a.lead.id, type: 'cita', description: `Cita creada por el sistema: ${fechaQuito(inicio.toISOString())}. El agente la confirmó sin crear el evento y el control la agendó.`, metadata: { origen: 'control_citas', google_event_id: ev.eventId } })
    await avisar(`📅 ${nombre}: cita creada por el sistema`, `${fechaQuito(inicio.toISOString())}. El agente se la confirmó sin crear el evento; el control la agendó en tu calendario como ✅ CONFIRMADA.`)
    await traza('lead', a.lead.id, 'cita_creada_por_control', { dia, hora, evento: ev.eventId }, 'supervisor')
    return { decision: 'aprobar', motivo: `El agente confirmó sin crear el evento: el sistema lo creó (${dia} ${hora})` }
  } catch (e) {
    return preguntar(`No se pudo crear la cita (${e instanceof Error ? e.message.slice(0, 80) : 'error'}).`)
  }
}
