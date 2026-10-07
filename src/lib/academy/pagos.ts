// Confirmación de un pago: la usan la notificación automática de PayPhone y el botón «marcar pagada» manual.
import { getServiceClient } from '@/lib/supabase'
import { enviarWhatsApp } from '@/lib/notificar'
import { cancelarPendientes, contextoDeInscripcion, programar } from './seguimientos'
import { enviarEventoMeta } from './capi'
import { proximaFecha, registrar } from './servidor'
import { siguientePaso } from './objetivos'
import type { Curso, Fecha } from './tipos'

const BASE = process.env.ACADEMY_URL || 'https://academy.321archlab.com'
const AVISO = process.env.DIRECCION_TELEFONO || '+593963987124'

/** Confirma la inscripción de un curso GRATUITO: queda inscrita (estado «pagada» con monto 0 y forma «gratis»). Mandamos a Meta el evento de registro completo (CompleteRegistration, nunca Purchase: no hubo compra). La persona NO pasa a «Pagó»: sigue en «Inscrito» y pasa a pago cuando compre un curso de pago (consultoría o Taller). */
export async function confirmarGratis(inscripcionId: string) {
  const db = getServiceClient()
  const { data: insc } = await db.from('academy_inscripciones').select('*, academy_leads(*)').eq('id', inscripcionId).single()
  if (!insc) throw new Error('Inscripción no encontrada')
  const lead = (insc as { academy_leads: { id: string; nombre: string; etapa: string } }).academy_leads
  if (insc.estado === 'pagada' || insc.estado === 'asistio') return { yaConfirmada: true }
  const act = { estado: 'pagada', pagado_at: new Date().toISOString(), forma_pago: 'gratis', monto: 0 }
  const r1 = await db.from('academy_inscripciones').update({ ...act, monto_cobrado: 0 }).eq('id', inscripcionId)
  if (r1.error) await db.from('academy_inscripciones').update(act).eq('id', inscripcionId)
  if (['inscrito', 'contactado'].includes(lead.etapa)) await db.from('academy_leads').update({ etapa: 'inscrito', lista_espera: false, updated_at: new Date().toISOString() }).eq('id', lead.id)
  const { data: curso } = await db.from('academy_cursos').select('*').eq('id', insc.curso_id).single()
  const puente = ((curso as Curso | null)?.contenido as { banco?: { puente?: string } } | null)?.banco?.puente
  await registrar(lead.id, 'sistema', `Inscripción gratuita confirmada (curso sin costo).${puente ? ` Paso siguiente hacia pago: ${puente}.` : ''}`)
  if (curso) void enviarEventoMeta({ evento: 'CompleteRegistration', eventId: `gratis-${inscripcionId}`, url: `${BASE}/${(curso as Curso).slug}`, email: (insc as { academy_leads: { email?: string | null } }).academy_leads.email, telefono: (insc as { academy_leads: { telefono?: string | null } }).academy_leads.telefono, nombre: lead.nombre, fbp: (insc as { academy_leads: { fbp?: string | null } }).academy_leads.fbp, fbc: (insc as { academy_leads: { fbc?: string | null } }).academy_leads.fbc, contenido: (curso as Curso).titulo, contenidoId: (curso as Curso).slug })
  const { data: fechas } = await db.from('academy_fechas').select('*').eq('curso_id', insc.curso_id).order('inicio')
  const f = proximaFecha((fechas || []) as Fecha[])
  await cancelarPendientes(lead.id, insc.curso_id, ['recordatorio_pago', 'empuje_cierre', 'bienvenida'])
  if (curso && f) {
    const ctx = await contextoDeInscripcion((curso as Curso).titulo, { nombre: lead.nombre, lugar: f.lugar || (curso as Curso).lugar, inicio: f.inicio, siguiente_paso: siguientePaso(curso as Curso) })
    await programar('inicio_curso', lead.id, insc.curso_id, new Date(f.inicio), ctx)
    await programar('fin_curso', lead.id, insc.curso_id, new Date(f.fin || f.inicio), ctx)
  }
  return { yaConfirmada: false }
}

export async function confirmarPago(inscripcionId: string, o: { forma: 'payphone' | 'manual'; monto?: number; referencia?: string; payphoneId?: string; autorizacion?: string; respuesta?: unknown; por?: string }) {
  const db = getServiceClient()
  const { data: insc } = await db.from('academy_inscripciones').select('*, academy_leads(*)').eq('id', inscripcionId).single()
  if (!insc) throw new Error('Inscripción no encontrada')
  const lead = (insc as { academy_leads: { id: string; nombre: string; telefono: string; email: string | null; fbp: string | null; fbc: string | null; etapa: string } }).academy_leads
  if (insc.estado === 'pagada' || insc.estado === 'asistio') return { yaPagada: true }
  // `monto` = lo que vale el curso (precio publicado); `cobrado` = lo que pagó la persona (con recargo de tarjeta si lo hubo).
  const cobrado = o.monto ?? Number(insc.monto ?? 0)
  const monto = o.forma === 'manual' ? cobrado : Number(insc.monto ?? cobrado)

  const act = { estado: 'pagada', pagado_at: new Date().toISOString(), forma_pago: o.forma, monto }
  const r1 = await db.from('academy_inscripciones').update({ ...act, monto_cobrado: cobrado }).eq('id', inscripcionId)
  if (r1.error) await db.from('academy_inscripciones').update(act).eq('id', inscripcionId) // antes del SQL 044 no existe monto_cobrado
  if (o.referencia) await db.from('academy_pagos').update({ estado: 'pagado', pagado_at: new Date().toISOString(), payphone_id: o.payphoneId || null, autorizacion: o.autorizacion || null, respuesta: o.respuesta ?? null }).eq('referencia', o.referencia)
  // Si estaba en una etapa anterior del embudo, pasa a «Pagó»; si ya iba más adelante, no retrocede.
  if (['inscrito', 'contactado'].includes(lead.etapa)) await db.from('academy_leads').update({ etapa: 'pagado', lista_espera: false, updated_at: new Date().toISOString() }).eq('id', lead.id)
  await registrar(lead.id, 'pago', `Pago confirmado: ${cobrado} USD${cobrado !== monto ? ` (curso ${monto} + recargo de tarjeta)` : ''} (${o.forma === 'manual' ? `marcado a mano${o.por ? ' por ' + o.por : ''}` : 'PayPhone'})`, { monto, referencia: o.referencia })

  const { data: curso } = await db.from('academy_cursos').select('*').eq('id', insc.curso_id).single()
  const { data: fechas } = await db.from('academy_fechas').select('*').eq('curso_id', insc.curso_id).order('inicio')
  const f = proximaFecha((fechas || []) as Fecha[])
  await cancelarPendientes(lead.id, insc.curso_id, ['recordatorio_pago', 'empuje_cierre', 'bienvenida'])
  if (curso) {
    const ctx = await contextoDeInscripcion((curso as Curso).titulo, { nombre: lead.nombre, lugar: f?.lugar || (curso as Curso).lugar, inicio: f?.inicio, siguiente_paso: siguientePaso(curso as Curso) })
    await programar('pago', lead.id, insc.curso_id, new Date(), ctx)
    if (f) {
      await programar('inicio_curso', lead.id, insc.curso_id, new Date(f.inicio), ctx)
      await programar('fin_curso', lead.id, insc.curso_id, new Date(f.fin || f.inicio), ctx)
    }
    void enviarEventoMeta({ evento: 'Purchase', eventId: `pago-${inscripcionId}`, url: `${BASE}/${(curso as Curso).slug}`, email: lead.email, telefono: lead.telefono, nombre: lead.nombre, fbp: lead.fbp, fbc: lead.fbc, valor: cobrado, contenido: (curso as Curso).titulo, contenidoId: (curso as Curso).slug })
    void enviarWhatsApp(AVISO, `💳 Academy: ${lead.nombre} pagó ${cobrado} USD por «${(curso as Curso).titulo}».`).catch(() => undefined)
  }
  return { yaPagada: false }
}
