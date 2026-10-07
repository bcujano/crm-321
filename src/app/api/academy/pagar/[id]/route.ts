// Botón de pago: /pagar/<inscripción>. Calcula la etapa de precio vigente AHORA, crea el link de PayPhone con ese
// monto exacto (o usa el link fijo de la etapa) y redirige. Así el mismo enlace sirve en la landing y en los
// mensajes de WhatsApp, y nunca cobra un precio vencido.
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { completar, getMarca, enlaceWhatsApp, precioVigenteDe, registrar } from '@/lib/academy/servidor'
import { crearLinkPago, nuevaReferencia, payphoneConfigurado } from '@/lib/academy/payphone'
import { cumplePerfil, madurezMaximaDe, madurezMinimaDe } from '@/lib/academy/diagnostico'
import { enviarEventoMeta } from '@/lib/academy/capi'
import { montoLink } from '@/lib/academy/economia'
import { esGratis } from '@/lib/academy/precios'
import { confirmarGratis } from '@/lib/academy/pagos'
import type { Curso } from '@/lib/academy/tipos'

const UUID = /^[0-9a-f-]{36}$/i
const BASE = process.env.ACADEMY_URL || 'https://academy.321archlab.com'

export async function GET(request: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params
  if (!UUID.test(id)) return NextResponse.redirect(BASE)
  const db = getServiceClient()
  const { data: insc } = await db.from('academy_inscripciones').select('*, academy_leads(nombre,telefono,email,fbp,fbc,ultimo_inbound_at)').eq('id', id).single()
  if (!insc) return NextResponse.redirect(BASE)
  const lead = (insc as { academy_leads?: { nombre: string; telefono: string; email: string | null; fbp: string | null; fbc: string | null; ultimo_inbound_at: string | null } }).academy_leads
  const { data: curso } = await db.from('academy_cursos').select('*').eq('id', insc.curso_id).single()
  if (!curso) return NextResponse.redirect(BASE)
  const volver = (q: string) => NextResponse.redirect(`${BASE}/${curso.slug}?${q}`)

  if (insc.estado === 'pagada' || insc.estado === 'asistio') return volver('pagado=1')
  // El diagnóstico es obligatorio para reservar: sin él no hay pago (se filtra a los asistentes).
  const { data: diag } = await db.from('academy_diagnosticos').select('resultado').eq('lead_id', insc.lead_id).order('created_at', { ascending: false }).limit(1)
  if (!diag?.length) return volver('diagnostico=1')
  // Filtro automático: solo quien está empezando con la IA (nivel máximo del curso) tiene el pago habilitado.
  if (!cumplePerfil(diag[0].resultado, madurezMaximaDe(curso.contenido), madurezMinimaDe(curso.contenido))) return volver('fuera_perfil=1')
  // La persona escribe PRIMERO por WhatsApp (la conversación que abre ella no tiene costo y ahí se le da el link).
  if (!lead?.ultimo_inbound_at) return volver('escribe=1')
  const c = await completar(curso as Curso)
  // Cupo lleno o lista de espera: nadie ve «sala llena»; se les dice que su inscripción quedó registrada.
  if (insc.estado === 'lista_espera' || (c.lleno && insc.estado !== 'pendiente')) return volver('registrada=1')
  if (c.lleno) { await db.from('academy_inscripciones').update({ estado: 'lista_espera' }).eq('id', id); return volver('registrada=1') }

  const { vigente } = precioVigenteDe(c)
  if (!vigente) {
    // No hay etapa vigente: se pasa a WhatsApp para que lo resuelva una persona.
    return NextResponse.redirect(enlaceWhatsApp(await getMarca(), c.curso, { leadId: insc.lead_id }))
  }
  // Curso gratuito: no hay nada que cobrar; se confirma el lugar y se vuelve a la página con el aviso.
  if (esGratis(vigente.precio)) { await db.from('academy_inscripciones').update({ precio_id: vigente.id, monto: 0 }).eq('id', id); await confirmarGratis(id); return volver('gratis=1') }
  await db.from('academy_inscripciones').update({ precio_id: vigente.id, monto: vigente.precio }).eq('id', id)
  await registrar(insc.lead_id, 'sistema', `Pasó a pagar: ${vigente.nombre} (${vigente.precio} USD)`)
  const proto = request.headers.get('x-forwarded-proto') || 'https'
  void enviarEventoMeta({ evento: 'InitiateCheckout', eventId: `co-${id}`, url: `${BASE}/${curso.slug}`, email: lead?.email, telefono: lead?.telefono, nombre: lead?.nombre, fbp: lead?.fbp, fbc: lead?.fbc, valor: vigente.precio, contenido: curso.titulo, contenidoId: curso.slug })

  // El link cobra el precio MÁS el recargo de tarjeta del curso (que la landing anuncia): así la comisión del medio de pago no sale del curso.
  const cobro = montoLink(Number(vigente.precio), Number(curso.recargo_tarjeta_pct) || 0)
  if (payphoneConfigurado()) {
    // Reusa el link si ya se creó para este mismo monto en las últimas 12 h.
    const { data: previo } = await db.from('academy_pagos').select('link,monto,created_at').eq('inscripcion_id', id).eq('estado', 'creado')
      .gte('created_at', new Date(Date.now() - 12 * 3600 * 1000).toISOString()).order('created_at', { ascending: false }).limit(1)
    if (previo?.[0]?.link && Number(previo[0].monto) === cobro) return NextResponse.redirect(previo[0].link)
    try {
      const referencia = nuevaReferencia()
      const link = await crearLinkPago({ referencia, precio: cobro, ivaPct: Number(vigente.iva_pct) || 0, descripcion: `${curso.titulo} · ${vigente.nombre}`, adicional: `insc:${id}` })
      await db.from('academy_pagos').insert({ inscripcion_id: id, referencia, monto: cobro, link })
      return NextResponse.redirect(link)
    } catch (e) {
      console.error('[academy] payphone link', e)
      if (vigente.link_pago) return NextResponse.redirect(vigente.link_pago)
      return NextResponse.redirect(enlaceWhatsApp(await getMarca(), c.curso, { leadId: insc.lead_id }))
    }
  }
  // Sin cobro automático: link fijo de la etapa; el pago se marca a mano desde el sistema.
  if (vigente.link_pago) return NextResponse.redirect(vigente.link_pago)
  return NextResponse.redirect(enlaceWhatsApp(await getMarca(), c.curso, { leadId: insc.lead_id }))
}
