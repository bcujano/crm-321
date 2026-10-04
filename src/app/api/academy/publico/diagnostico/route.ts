// Guarda las respuestas del wizard y devuelve el diagnóstico (una cuenta sobre las respuestas, sin IA).
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { diagnosticar, madurezMaximaDe } from '@/lib/academy/diagnostico'
import { WIZARD_BASE } from '@/lib/academy/wizard'
import { registrar } from '@/lib/academy/servidor'
import { enviarEventoMeta } from '@/lib/academy/capi'
import { programarBienvenida } from '@/lib/academy/bienvenida'
import { after } from 'next/server'
import type { PreguntaWizard } from '@/lib/academy/tipos'

const UUID = /^[0-9a-f-]{36}$/i

export async function POST(request: NextRequest) {
  const b = await request.json().catch(() => ({}))
  if (!UUID.test(String(b.lead_id || ''))) return NextResponse.json({ error: 'Solicitud inválida' }, { status: 400 })
  const db = getServiceClient()
  const { data: lead } = await db.from('academy_leads').select('id,curso_id,notas,created_at,nombre,telefono,email,fbp,fbc').eq('id', b.lead_id).single()
  if (!lead) return NextResponse.json({ error: 'No encontrado' }, { status: 404 })
  // Solo se aceptan respuestas dentro de las 48 h de la inscripción: el identificador no es una contraseña.
  if (Date.now() - new Date(lead.created_at).getTime() > 48 * 3600 * 1000) return NextResponse.json({ error: 'El enlace venció' }, { status: 403 })

  let preguntas: PreguntaWizard[] = WIZARD_BASE
  let maxima = madurezMaximaDe(null)
  if (lead.curso_id) {
    const { data: c } = await db.from('academy_cursos').select('wizard,contenido').eq('id', lead.curso_id).single()
    if (Array.isArray(c?.wizard) && c.wizard.length) preguntas = c.wizard as PreguntaWizard[]
    maxima = madurezMaximaDe(c?.contenido)
  }
  const respuestas: Record<string, string> = {}
  for (const p of preguntas) {
    const v = String(b.respuestas?.[p.id] ?? '').trim().slice(0, p.tipo === 'texto_largo' ? 600 : 160)
    if (v) respuestas[p.id] = v
  }
  // El diagnóstico es obligatorio y completo: no se acepta con preguntas sin responder.
  // Las respuestas de texto deben decir algo (mínimo 3 letras): no se acepta relleno.
  if (preguntas.some((p) => !respuestas[p.id] || (p.tipo !== 'opcion' && respuestas[p.id].length < 3))) return NextResponse.json({ error: 'Responde todas las preguntas del diagnóstico.' }, { status: 400 })
  const resultado = diagnosticar(respuestas, preguntas, maxima)

  await db.from('academy_diagnosticos').insert({ lead_id: lead.id, respuestas, resultado })
  // Notas del lead = resumen corto «Campo: valor» (regla G); la conversación va a Actividad.
  const etiqueta = (p: PreguntaWizard) => p.opciones?.find((o) => o.valor === respuestas[p.id])?.etiqueta || respuestas[p.id]
  const resumen = preguntas.filter((p) => respuestas[p.id]).map((p) => `${p.texto.replace(/[¿?]/g, '').slice(0, 40)}: ${etiqueta(p)}`).join('\n')
  await db.from('academy_leads').update({
    temperatura: resultado.temperatura, notas: resumen.slice(0, 1800), empresa: respuestas.giro ? respuestas.giro.slice(0, 120) : undefined,
    updated_at: new Date().toISOString(),
  }).eq('id', lead.id)
  if (!resultado.apto) {
    // Filtro automático: fuera de perfil. Queda registrada para avisarle del próximo curso; no recibe seguimientos ni link de pago.
    await db.from('academy_leads').update({ etapa: 'perdido', motivo_perdida: `Fuera de perfil: ya usa IA (nivel ${resultado.madurez}/100, máximo ${maxima}). Avisar del próximo curso.` }).eq('id', lead.id)
    await registrar(lead.id, 'sistema', `Filtrado automáticamente: nivel de IA ${resultado.madurez}/100 supera el máximo de ${maxima}. No se habilitó el pago.`)
  }
  if (resultado.apto) {
    // Evento para optimizar anuncios hacia personas que SÍ cumplen el perfil del curso (mismo event_id que el navegador).
    let slug = '', titulo = ''
    if (lead.curso_id) { const { data: cc } = await db.from('academy_cursos').select('slug,titulo').eq('id', lead.curso_id).single(); slug = cc?.slug || ''; titulo = cc?.titulo || '' }
    after(async () => { await programarBienvenida(lead.id).catch((e) => console.error('[academy] bienvenida', e)) })
    after(async () => { await enviarEventoMeta({ evento: 'LeadCalificado', eventId: `cal-${lead.id}`, url: `${process.env.ACADEMY_URL || 'https://academy.321archlab.com'}/${slug}`, email: lead.email, telefono: lead.telefono, nombre: lead.nombre, fbp: lead.fbp, fbc: lead.fbc, contenido: titulo, contenidoId: slug }) })
  }
  await registrar(lead.id, 'sistema', `Completó el diagnóstico: madurez ${resultado.madurez}/100, encaje con consultoría ${resultado.ajuste_consultoria}/100 (${resultado.temperatura})`)
  return NextResponse.json({ ok: true, resultado })
}
