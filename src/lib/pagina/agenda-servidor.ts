// Agenda automática (doc 35 §19), lado del servidor: huecos libres del calendario de Byron y reserva de una compra.
// La reserva crea el evento en Google Calendar, la cita del CRM (de ahí sale el recordatorio de 24 h de n8n), una nota en el lead,
// el aviso a Byron y la confirmación por WhatsApp a la persona. Byron no hace nada: solo asiste.
import { getServiceClient } from '@/lib/supabase'
import { createCalendarEvent, listarEventos } from '@/lib/google-calendar'
import { createActivity, createCita } from '@/lib/leads-service'
import { notificar, enviarWhatsApp } from '@/lib/notificar'
import { fechaQuito } from '@/lib/citas-calendario'
import { AGENDABLES, citasDe, huecos, instanteDeLocal, serie, type Agendable, type CitaGuardada, type HorarioAgenda } from './agenda'
import { leerCatalogo, leerPagina } from './servidor'
import { nuevaReferenciaCompra } from './compras'
import type { VisitantePase } from './acceso'

const db = () => getServiceClient()
const PAGADA = ['pagado', 'entregado']

async function horario(slug: string): Promise<HorarioAgenda | null> {
  const { pagina } = await leerPagina(slug)
  return pagina?.ajustes.agenda || null
}

/** La compra del visitante que se puede agendar (pagada, de algo agendable y con sesiones por agendar). */
async function compraAgendable(v: VisitantePase, compraId: string) {
  const { data: c } = await db().from('pagina_compras').select('*').eq('id', compraId).eq('visitante_id', v.id).maybeSingle()
  if (!c || !AGENDABLES[c.codigo] || !PAGADA.includes(c.estado)) throw new Error('Esta compra no tiene una sesión por agendar.')
  return c as { id: string; codigo: string; detalle: Record<string, unknown>; monto: number; referencia: string }
}

const ocupadoEntre = async (desde: Date, dias: number) =>
  (await listarEventos(desde, new Date(desde.getTime() + dias * 86400_000))).map((e) => ({ inicio: new Date(e.inicio), fin: new Date(e.fin) }))

/** Huecos para la próxima sesión: después de la última ya agendada (en la mentoría, al menos 7 días después). */
function libres(h: HorarioAgenda, a: Agendable, ocupado: { inicio: Date; fin: Date }[], ahora: Date, previas: CitaGuardada[]) {
  const ultima = previas.length ? instanteDeLocal(previas[previas.length - 1].inicio).getTime() + 7 * 86400_000 : 0
  const ventana = { ...h, dias_adelante: h.dias_adelante + (previas.length ? Math.ceil((ultima - ahora.getTime()) / 86400_000) : 0) }
  return huecos(ventana, a.minutos, ocupado, ahora).filter((x) => instanteDeLocal(x).getTime() >= ultima)
}

export async function huecosDe(v: VisitantePase, compraId: string) {
  const c = await compraAgendable(v, compraId)
  const h = await horario(v.pagina_slug)
  if (!h) throw new Error('La agenda no está disponible.')
  const a = AGENDABLES[c.codigo]
  const previas = citasDe(c.detalle)
  const ahora = new Date()
  const ocupado = await ocupadoEntre(ahora, h.dias_adelante + 1 + (previas.length ? a.cada_dias * previas.length + 7 : 0))
  return { codigo: c.codigo, tipo: a.tipo, minutos: a.minutos, sesiones: a.sesiones, agendadas: previas.map((x) => x.inicio), huecos: libres(h, a, ocupado, ahora, previas) }
}

export async function reservar(v: VisitantePase, compraId: string, inicioLocal: string, direccion: string) {
  const c = await compraAgendable(v, compraId)
  const previas = citasDe(c.detalle)
  const a = AGENDABLES[c.codigo]
  if (previas.length >= a.sesiones) throw new Error(a.sesiones > 1 ? 'Todas tus sesiones ya tienen fecha.' : 'Esta sesión ya tiene fecha.')
  const h = await horario(v.pagina_slug)
  if (!h) throw new Error('La agenda no está disponible.')
  if (a.tipo === 'presencial' && direccion.trim().length < 6) throw new Error('Escribe la dirección de la visita.')
  // El hueco se vuelve a revisar contra el calendario en este momento (otra persona pudo tomarlo).
  const ahora = new Date()
  const faltan = a.sesiones - previas.length
  const ocupado = await ocupadoEntre(ahora, h.dias_adelante + 1 + a.cada_dias * (a.sesiones + previas.length) + 7)
  if (!libres(h, a, ocupado, ahora, previas).includes(inicioLocal)) throw new Error('Ese horario ya no está libre. Elige otro.')
  // La mentoría: la persona elige una y las que faltan se agendan solas cada 2 semanas (lib/pagina/agenda.ts → serie).
  const inicios = faltan > 1 ? serie(h, a.minutos, ocupado, ahora, inicioLocal, faltan, a.cada_dias) : [inicioLocal]

  const nombre = (await leerCatalogo(false)).find((x) => x.codigo === c.codigo)?.nombre_es || a.es
  const reunion = a.tipo === 'videollamada' ? h.enlace_reunion : ''
  const nuevas: CitaGuardada[] = []
  for (const [i, ini] of inicios.entries()) {
    const n = previas.length + i + 1
    const sesion = a.sesiones > 1 ? ` · sesión ${n} de ${a.sesiones}` : ''
    const descripcion = [`${nombre}${sesion} · ${v.nombre}`, `WhatsApp: +${v.telefono}`, v.email ? `Correo: ${v.email}` : '', `Pagado: $${c.monto} (ref. ${c.referencia})`,
      reunion ? `Videollamada: ${reunion}` : '', a.tipo === 'presencial' ? `Dirección: ${direccion}` : '', 'Agendada sola desde la página personal.'].filter(Boolean).join('\n')
    const ev = await createCalendarEvent({ summary: `${a.es}${sesion} · ${v.nombre}`, description: descripcion, startTime: ini, durationMinutes: a.minutos, type: a.tipo, location: a.tipo === 'presencial' ? direccion : reunion || undefined })
    const cita = await createCita({
      lead_id: v.lead_id || undefined, fecha_hora: instanteDeLocal(ini).toISOString(), duracion_minutos: a.minutos, tipo: a.tipo, estado: 'programada',
      notas: `${nombre}${sesion} (página personal, ref. ${c.referencia})`, ubicacion: a.tipo === 'presencial' ? direccion : reunion || undefined,
      google_event_id: ev.eventId, google_calendar_link: ev.htmlLink,
    }).catch(() => null)
    nuevas.push({ inicio: ini, evento: ev.eventId, cita: cita?.id || null, direccion: direccion || null })
  }
  const citas = [...previas, ...nuevas]
  await db().from('pagina_compras').update({ detalle: { ...c.detalle, citas, cita: citas[0] } }).eq('id', c.id)

  const cuando = nuevas.map((x) => fechaQuito(instanteDeLocal(x.inicio).toISOString()))
  const lista = cuando.length > 1 ? `\n${cuando.map((x, i) => `${previas.length + i + 1}. ${x}`).join('\n')}` : ` el ${cuando[0]}`
  const pendientes = a.sesiones - citas.length
  const resto = pendientes > 0 ? ` Te faltan ${pendientes} por elegir en tus compras.` : ''
  if (v.lead_id) await createActivity({ lead_id: v.lead_id, type: 'cita', description: `Agendó sola su ${nombre}:${lista}${a.tipo === 'presencial' ? `\nEn ${direccion}.` : ''}${resto}` }).catch(() => undefined)
  await notificar({ nivel: 'importante', departamento: 'ventas', titulo: `Agendada: ${nombre}`, detalle: `${v.nombre} ·${lista}${a.tipo === 'presencial' ? `\n${direccion}` : reunion ? `\n${reunion}` : ''}`, enlace: v.lead_id ? `/leads/${v.lead_id}` : '/citas' }).catch(() => undefined)
  await enviarWhatsApp(v.telefono, `Listo, ${v.nombre.split(' ')[0]}: tu ${nombre} quedó agendada${cuando.length > 1 ? ' (hora de Ecuador):' : ''}${lista}${cuando.length > 1 ? '' : ' (hora de Ecuador)'}.${reunion ? ` Entra aquí a esa hora: ${reunion}` : a.tipo === 'presencial' ? ` Nos vemos en ${direccion}.` : ''}${resto} Te recordamos un día antes.`,
    { phoneId: process.env.ACADEMY_WA_PHONE_ID, token: process.env.ACADEMY_WA_TOKEN, plantilla: false }).catch(() => undefined)
  return { inicios: nuevas.map((x) => x.inicio), cuando, reunion, pendientes }
}

/** Si el diagnóstico o la visita están en $0 en el catálogo, se piden sin pagar: una vez por persona (por su WhatsApp). */
export async function pedirGratis(v: VisitantePase, codigo: string) {
  if (!AGENDABLES[codigo]) throw new Error('Esto no se agenda.')
  const item = (await leerCatalogo(true)).find((x) => x.codigo === codigo)
  if (!item || (item.precio_unitario ?? 0) > 0) throw new Error('Esto se paga antes de agendar.')
  const { data: mismos } = await db().from('pagina_visitantes').select('id').eq('telefono', v.telefono).limit(20)
  const ids = (mismos || []).map((x) => x.id)
  const { data: previa } = await db().from('pagina_compras').select('id,detalle').in('visitante_id', ids.length ? ids : [v.id]).eq('codigo', codigo).in('estado', PAGADA)
  const pendiente = (previa || []).find((x) => !citasDe(x.detalle as Record<string, unknown>).length)
  if (pendiente) return pendiente.id as string
  if ((previa || []).length) throw new Error('Ya agendaste esta sesión. Si necesitas otra, escríbenos por WhatsApp.')
  const { data, error } = await db().from('pagina_compras').insert({ visitante_id: v.id, codigo, detalle: { gratis: true }, monto: 0, forma: 'manual', estado: 'pagado', referencia: nuevaReferenciaCompra(), pagado_at: new Date().toISOString() }).select('id').single()
  if (error || !data) throw new Error('No se pudo preparar tu sesión.')
  return data.id as string
}
