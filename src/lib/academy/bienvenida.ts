// Bienvenida y empujes de pago de Academy. Se programan cuando la persona APRUEBA el diagnóstico (no al dejar sus datos):
// así quien queda fuera de perfil no recibe mensajes de pago ni recordatorios.
import { getServiceClient } from '@/lib/supabase'
import { completar, precioVigenteDe, proximaFecha } from './servidor'
import { contextoDeInscripcion, programar } from './seguimientos'
import type { Curso } from './tipos'

const BASE_PUBLICA = process.env.ACADEMY_URL || 'https://academy.321archlab.com'

export async function programarBienvenida(leadId: string) {
  const db = getServiceClient()
  const { data: lead } = await db.from('academy_leads').select('id,nombre,curso_id,lista_espera').eq('id', leadId).single()
  if (!lead?.curso_id || lead.lista_espera) return 0 // en lista de espera nadie recibe link de pago
  // Una sola vez por persona y curso (si repite el diagnóstico no se duplican los mensajes).
  const { count } = await db.from('academy_seguimientos').select('id', { count: 'exact', head: true }).eq('lead_id', leadId).eq('curso_id', lead.curso_id)
  if (count) return 0
  const { data: curso } = await db.from('academy_cursos').select('*').eq('id', lead.curso_id).single()
  const { data: insc } = await db.from('academy_inscripciones').select('id,estado').eq('lead_id', leadId).eq('curso_id', lead.curso_id).maybeSingle()
  if (!curso || !insc || insc.estado !== 'pendiente') return 0
  const c = await completar(curso as Curso)
  const { vigente } = precioVigenteDe(c)
  const f = proximaFecha(c.fechas)
  const ctx = await contextoDeInscripcion(c.curso.titulo, { nombre: lead.nombre, etapaNombre: vigente?.nombre, link: `${BASE_PUBLICA}/pagar/${insc.id}`, lugar: f?.lugar || c.curso.lugar, inicio: f?.inicio, precio: vigente?.precio })
  // El saludo lo da el agente al responder; aquí solo quedan los recordatorios dentro de la ventana de 24 h.
  return programar('inscripcion', lead.id, c.curso.id, new Date(), ctx, ['bienvenida'])
}
