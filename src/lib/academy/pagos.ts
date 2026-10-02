// Confirmación de un pago: la usan la notificación automática de PayPhone y el botón «marcar pagada» manual.
import { getServiceClient } from '@/lib/supabase'
import { enviarWhatsApp } from '@/lib/notificar'
import { cancelarPendientes, contextoDeInscripcion, programar } from './seguimientos'
import { enviarEventoMeta } from './capi'
import { proximaFecha, registrar } from './servidor'
import type { Curso, Fecha } from './tipos'

const BASE = process.env.ACADEMY_URL || 'https://academy.321archlab.com'
const AVISO = process.env.DIRECCION_TELEFONO || '+593963987124'

export async function confirmarPago(inscripcionId: string, o: { forma: 'payphone' | 'manual'; monto?: number; referencia?: string; payphoneId?: string; autorizacion?: string; respuesta?: unknown; por?: string }) {
  const db = getServiceClient()
  const { data: insc } = await db.from('academy_inscripciones').select('*, academy_leads(*)').eq('id', inscripcionId).single()
  if (!insc) throw new Error('Inscripción no encontrada')
  const lead = (insc as { academy_leads: { id: string; nombre: string; telefono: string; email: string | null; fbp: string | null; fbc: string | null; etapa: string } }).academy_leads
  if (insc.estado === 'pagada' || insc.estado === 'asistio') return { yaPagada: true }
  const monto = o.monto ?? Number(insc.monto ?? 0)

  await db.from('academy_inscripciones').update({ estado: 'pagada', pagado_at: new Date().toISOString(), forma_pago: o.forma, monto }).eq('id', inscripcionId)
  if (o.referencia) await db.from('academy_pagos').update({ estado: 'pagado', pagado_at: new Date().toISOString(), payphone_id: o.payphoneId || null, autorizacion: o.autorizacion || null, respuesta: o.respuesta ?? null }).eq('referencia', o.referencia)
  // Si estaba en una etapa anterior del embudo, pasa a «Pagó»; si ya iba más adelante, no retrocede.
  if (['inscrito', 'contactado'].includes(lead.etapa)) await db.from('academy_leads').update({ etapa: 'pagado', lista_espera: false, updated_at: new Date().toISOString() }).eq('id', lead.id)
  await registrar(lead.id, 'pago', `Pago confirmado: ${monto} USD (${o.forma === 'manual' ? `marcado a mano${o.por ? ' por ' + o.por : ''}` : 'PayPhone'})`, { monto, referencia: o.referencia })

  const { data: curso } = await db.from('academy_cursos').select('*').eq('id', insc.curso_id).single()
  const { data: fechas } = await db.from('academy_fechas').select('*').eq('curso_id', insc.curso_id).order('inicio')
  const f = proximaFecha((fechas || []) as Fecha[])
  await cancelarPendientes(lead.id, insc.curso_id, ['recordatorio_pago', 'empuje_cierre', 'bienvenida'])
  if (curso) {
    const ctx = await contextoDeInscripcion((curso as Curso).titulo, { nombre: lead.nombre, lugar: f?.lugar || (curso as Curso).lugar, inicio: f?.inicio })
    await programar('pago', lead.id, insc.curso_id, new Date(), ctx)
    if (f) {
      await programar('inicio_curso', lead.id, insc.curso_id, new Date(f.inicio), ctx)
      await programar('fin_curso', lead.id, insc.curso_id, new Date(f.fin || f.inicio), ctx)
    }
    void enviarEventoMeta({ evento: 'Purchase', eventId: `pago-${inscripcionId}`, url: `${BASE}/${(curso as Curso).slug}`, email: lead.email, telefono: lead.telefono, nombre: lead.nombre, fbp: lead.fbp, fbc: lead.fbc, valor: monto, contenido: (curso as Curso).titulo })
    void enviarWhatsApp(AVISO, `💳 Academy: ${lead.nombre} pagó ${monto} USD por «${(curso as Curso).titulo}».`).catch(() => undefined)
  }
  return { yaPagada: false }
}
