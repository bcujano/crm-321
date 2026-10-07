// Guardar un diagnóstico (landing o chat de WhatsApp): una sola función para validar, calcular (sin IA) y registrar.
import { after } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { diagnosticar, madurezMaximaDe, madurezMinimaDe, lado } from './diagnostico'
import { WIZARD_BASE, visibles } from './wizard'
import { registrar } from './servidor'
import { enviarEventoMeta } from './capi'
import type { PreguntaWizard } from './tipos'

export async function preguntasDelCurso(cursoId: string | null): Promise<{ preguntas: PreguntaWizard[]; maxima: number; minima: number }> {
  const db = getServiceClient()
  let preguntas: PreguntaWizard[] = WIZARD_BASE
  let maxima = madurezMaximaDe(null), minima = 0
  if (cursoId) {
    const { data: c } = await db.from('academy_cursos').select('wizard,contenido').eq('id', cursoId).single()
    if (Array.isArray(c?.wizard) && c.wizard.length) preguntas = c.wizard as PreguntaWizard[]
    maxima = madurezMaximaDe(c?.contenido); minima = madurezMinimaDe(c?.contenido)
  }
  return { preguntas, maxima, minima }
}

/** Valida que estén todas las respuestas, calcula el diagnóstico y lo guarda. Devuelve el error para la persona si falta algo. */
export async function guardarDiagnostico(leadId: string, crudas: Record<string, unknown>, origen: 'landing' | 'whatsapp' = 'landing') {
  const db = getServiceClient()
  const { data: lead } = await db.from('academy_leads').select('id,curso_id,notas,created_at,nombre,telefono,email,fbp,fbc').eq('id', leadId).single()
  if (!lead) return { ok: false as const, error: 'No encontrado' }
  const { preguntas, maxima, minima } = await preguntasDelCurso(lead.curso_id)
  const respuestas: Record<string, string> = {}
  for (const p of preguntas) {
    const v = String(crudas?.[p.id] ?? '').trim().slice(0, p.tipo === 'texto_largo' ? 600 : 160)
    if (v) respuestas[p.id] = v
  }
  // Las preguntas condicionales solo cuentan si corresponden; si dejó de corresponder (cambió de «sí» a «no»), su respuesta se descarta.
  const aPreguntar = visibles(preguntas, respuestas)
  for (const p of preguntas) if (!aPreguntar.includes(p)) delete respuestas[p.id]
  // El diagnóstico es obligatorio y completo: no se acepta con preguntas sin responder.
  // Las respuestas de texto deben decir algo (mínimo 3 letras): no se acepta relleno.
  const incompleta = (p: PreguntaWizard) => !respuestas[p.id] || (p.tipo !== 'opcion' && respuestas[p.id].length < 3)
  if (aPreguntar.some(incompleta)) return { ok: false as const, error: 'Responde todas las preguntas del diagnóstico.', faltan: aPreguntar.filter(incompleta).map((p) => p.id) }
  const resultado = diagnosticar(respuestas, preguntas, maxima, minima)

  await db.from('academy_diagnosticos').insert({ lead_id: lead.id, respuestas, resultado })
  // Notas del lead = resumen corto «Campo: valor» (regla G); la conversación va a Actividad.
  const etiqueta = (p: PreguntaWizard) => p.opciones?.find((o) => o.valor === respuestas[p.id])?.etiqueta || respuestas[p.id]
  const resumen = aPreguntar.filter((p) => respuestas[p.id]).map((p) => `${p.texto.replace(/[¿?]/g, '').slice(0, 40)}: ${etiqueta(p)}`).join('\n')
  await db.from('academy_leads').update({
    temperatura: resultado.temperatura, notas: resumen.slice(0, 1800),
    updated_at: new Date().toISOString(),
  }).eq('id', lead.id)
  if (!resultado.apto) {
    // Fuera de perfil (otro nivel de IA): NO se descarta. Queda en el pipeline en la etapa «Otro nivel» (candidato a otros cursos y a la consultoría),
    // sin seguimientos ni link de pago para este curso. Si la base todavía no tiene la etapa (SQL 046), queda como «Perdido» con el mismo motivo.
    const abajo = lado(resultado.madurez, maxima, minima) === 'antes'
    const nivel = resultado.madurez < 1 ? 'inicial (todavía no usa la IA)' : resultado.madurez < 31 ? 'básico (conversa, redacta o genera imágenes simples)' : resultado.madurez >= 67 ? 'avanzado (automatiza, implementa o usa herramientas técnicas)' : 'intermedio (crea páginas web o aplicaciones con IA)'
    const motivo = `Fuera de perfil: nivel ${nivel}, ${resultado.madurez}/100; este curso admite de ${minima} a ${maxima}. Avisar de cursos para su nivel y valorar consultoría.`
    const r = await db.from('academy_leads').update({ etapa: 'otro_nivel', motivo_perdida: motivo }).eq('id', lead.id)
    if (r.error) await db.from('academy_leads').update({ etapa: 'perdido', motivo_perdida: motivo }).eq('id', lead.id)
    await registrar(lead.id, 'sistema', `Fuera de perfil: nivel de IA ${resultado.madurez}/100 ${abajo ? `no llega al mínimo de ${minima}` : `supera el máximo de ${maxima}`}. No se habilitó el pago de este curso; queda en el pipeline como «Otro nivel».`)
  }
  if (resultado.apto) {
    // Evento para optimizar anuncios hacia personas que SÍ cumplen el perfil del curso (mismo event_id que el navegador).
    let slug = '', titulo = ''
    if (lead.curso_id) { const { data: cc } = await db.from('academy_cursos').select('slug,titulo').eq('id', lead.curso_id).single(); slug = cc?.slug || ''; titulo = cc?.titulo || '' }
    const evento = async () => { await enviarEventoMeta({ evento: 'LeadCalificado', eventId: `cal-${lead.id}`, url: `${process.env.ACADEMY_URL || 'https://academy.321archlab.com'}/${slug}`, email: lead.email, telefono: lead.telefono, nombre: lead.nombre, fbp: lead.fbp, fbc: lead.fbc, contenido: titulo, contenidoId: slug }) }
    try { after(evento) } catch { void evento() } // fuera de una petición (scripts) se envía directo
  }
  await registrar(lead.id, 'sistema', `Completó el diagnóstico${origen === 'whatsapp' ? ' por WhatsApp' : ''}: madurez ${resultado.madurez}/100, encaje con consultoría ${resultado.ajuste_consultoria}/100 (${resultado.temperatura})`)
  return { ok: true as const, resultado }
}
