// «Cierre» con base de datos: carga lo que necesita lib/cierre.ts, envía el mensaje que Byron aprobó, pospone y avisa una vez al día.
// Regla de dirección (19-nov): si WhatsApp no puede entregar (ventana cerrada y Meta rechazando plantillas), la fila dice «llamar» con
// el teléfono y nunca se da por enviada. Lo enviado queda «sin confirmar entrega» y vuelve a la lista si no responde en 2 días.
import type { SupabaseClient } from '@supabase/supabase-js'
import { armarCierre, resumenCierre, type CitaCierre, type CotizacionCierre, type EnvioCierre, type FilaCierre, type LeadCierre, type PedidoPersona } from '@/lib/cierre'
import { totalesOpcion, opcionRecomendada, type Cotizacion } from '@/lib/cotizacion'

type Db = SupabaseClient
const DIA = 864e5
const PEDIDO_PERSONA = /le aviso a byron|quiero hablar con (alguien|una persona)|hablar con una persona|CALIENTE:/i

/** Meta rechaza plantillas por un problema de la cuenta (pago): en las últimas 24 h, 3 o más fallas de pago y la mayoría de las
 *  plantillas sin entregar. A veces Meta deja pasar alguna suelta (19-nov: 9 fallidas y 2 entregadas): eso no es «desbloqueado». */
export async function whatsappBloqueado(db: Db): Promise<{ bloqueado: boolean; motivo: string | null; desde: string | null }> {
  const desde = new Date(Date.now() - DIA).toISOString()
  const { data } = await db.from('seguimiento_envios').select('enviado_at,estado,error_detalle').eq('modo', 'plantilla').in('estado', ['fallido', 'entregado', 'leido']).gte('enviado_at', desde).order('enviado_at').limit(500)
  const pago = (data || []).filter((e) => e.estado === 'fallido' && /payment/i.test(String(e.error_detalle || '')))
  const ok = (data || []).filter((e) => e.estado !== 'fallido').length
  if (pago.length >= 3 && pago.length >= ok) return { bloqueado: true, motivo: `Meta no está entregando plantillas: problema de pago en la cuenta de WhatsApp Business (${pago.length} rechazadas y ${ok} entregadas en 24 h)`, desde: pago[0].enviado_at }
  return { bloqueado: false, motivo: null, desde: null }
}

export async function cargarCierre(db: Db, ahora = Date.now()): Promise<{ filas: FilaCierre[]; resumen: ReturnType<typeof resumenCierre>; whatsapp: Awaited<ReturnType<typeof whatsappBloqueado>> }> {
  const { data: leads } = await db.from('leads')
    .select('id,nombre,telefono,stage,temperature,familia,servicio_detalle,service_type,cotizacion_monto,cotizacion_numero,presupuesto_estimado,presupuesto_origen,proximo_seguimiento,ultimo_contacto,ultimo_inbound_at,no_contactar,es_prueba')
    .not('stage', 'in', '(cerrado_ganado,cerrado_perdido,nuevo)').or('no_contactar.is.null,no_contactar.eq.false').limit(1000)
  const ids = (leads || []).map((l) => l.id as string)
  const trozos = <T,>(xs: T[], n = 150) => Array.from({ length: Math.ceil(xs.length / n) }, (_, i) => xs.slice(i * n, i * n + n))
  const cotizaciones: CotizacionCierre[] = [], citas: CitaCierre[] = [], pedidos: PedidoPersona[] = [], envios: EnvioCierre[] = []
  const hace45 = new Date(ahora - 45 * DIA).toISOString()
  for (const t of trozos(ids)) {
    const [c, ci, a] = await Promise.all([
      db.from('cotizaciones').select('lead_id,numero,estado,opciones,iva_modo,costo_tarjeta_pct,hitos,monto_referencia,created_at,updated_at').in('lead_id', t).in('estado', ['borrador', 'enviada']),
      db.from('citas').select('lead_id,fecha_hora,estado').in('lead_id', t).gte('fecha_hora', new Date(ahora - 30 * DIA).toISOString()),
      db.from('lead_activities').select('lead_id,created_at,description,metadata,type').in('lead_id', t).gte('created_at', hace45).or('type.eq.mensaje,type.eq.nota,type.eq.seguimiento_auto'),
    ])
    for (const x of c.data || []) {
      let total: number | null = null
      try { total = totalesOpcion(opcionRecomendada(x as unknown as Cotizacion), x as unknown as Cotizacion).total || null } catch { total = null }
      cotizaciones.push({ lead_id: x.lead_id, numero: x.numero, estado: x.estado, total: total || (Number(x.monto_referencia) || null), created_at: x.created_at, updated_at: x.updated_at })
    }
    citas.push(...((ci.data || []) as CitaCierre[]))
    for (const x of a.data || []) {
      const meta = (x.metadata || {}) as { origen?: string; estado?: 'enviado' | 'fallido'; error?: string }
      if (meta.origen === 'cierre') envios.push({ lead_id: x.lead_id, at: x.created_at, estado: meta.estado || 'enviado', error: meta.error || null })
      else if ((x.type === 'mensaje' || x.type === 'nota') && PEDIDO_PERSONA.test(String(x.description || ''))) pedidos.push({ lead_id: x.lead_id, at: x.created_at })
    }
  }
  const whatsapp = await whatsappBloqueado(db)
  const filas = armarCierre({ leads: (leads || []) as LeadCierre[], cotizaciones, citas, pedidos, envios, whatsappBloqueado: whatsapp.bloqueado, ahora })
  return { filas, resumen: resumenCierre(filas), whatsapp }
}

/** Envía el mensaje que Byron aprobó. Dentro de la ventana, texto; fuera, la plantilla abierta. Nunca se marca «entregado»:
 *  queda «enviado sin confirmar entrega» y el siguiente paso pasa a 2 días; si Meta lo rechaza, queda «falló: llamar». */
export async function enviarCierre(db: Db, leadId: string, texto: string): Promise<{ ok: boolean; error?: string; llamar?: string | null }> {
  const { data: l } = await db.from('leads').select('id,nombre,telefono,ultimo_inbound_at,no_contactar,familia').eq('id', leadId).maybeSingle()
  if (!l || !l.telefono) return { ok: false, error: 'El lead no tiene teléfono' }
  if (l.no_contactar) return { ok: false, error: 'Pidió no ser contactado' }
  if (l.familia === 'servicios_ia') return { ok: false, error: 'Es de AiUDA: no se le escribe desde el número de 321' }
  const limpio = String(texto || '').trim().slice(0, 1000)
  if (limpio.length < 10) return { ok: false, error: 'Mensaje vacío' }
  const ventana = l.ultimo_inbound_at && Date.now() - new Date(l.ultimo_inbound_at).getTime() < DIA
  if (!ventana && (await whatsappBloqueado(db)).bloqueado) return { ok: false, error: 'WhatsApp bloqueado: llamar', llamar: l.telefono }
  const { enviarNativo } = await import('@/lib/whatsapp-nativo')
  const { enviarWhatsApp } = await import('@/lib/notificar')
  const r = ventana ? await enviarNativo({ telefono: l.telefono, tipo: 'texto', texto: limpio }) : await enviarWhatsApp(l.telefono, limpio)
  const { createActivity } = await import('@/lib/leads-service')
  if (!r.ok) {
    await createActivity({ lead_id: leadId, type: 'seguimiento_auto', description: `Cierre: el mensaje no salió (${r.error || 'WhatsApp lo rechazó'}). Hay que llamarlo.`, metadata: { origen: 'cierre', estado: 'fallido', error: r.error || null } })
    return { ok: false, error: r.error || 'WhatsApp lo rechazó', llamar: l.telefono }
  }
  await createActivity({ lead_id: leadId, type: 'seguimiento_auto', description: `Cierre: Byron envió «${limpio}» (${ventana ? 'texto' : 'plantilla abierta'}). WhatsApp lo aceptó; la entrega no se confirma: si no responde en 2 días, vuelve a la lista.`, metadata: { origen: 'cierre', estado: 'enviado', modo: ventana ? 'libre' : 'plantilla' } })
  await db.from('leads').update({ proximo_seguimiento: new Date(Date.now() + 2 * DIA).toISOString(), ultimo_contacto: new Date().toISOString() }).eq('id', leadId)
  try {
    const { conversacionDe } = await import('@/lib/acciones-lead')
    const { enviarPorChatwoot } = await import('@/lib/chatwoot-envio')
    const conv = await conversacionDe(l.telefono)
    if (conv) await enviarPorChatwoot({ cuenta: Number(process.env.CHATWOOT_ACCOUNT_ID || 1), conversacion: conv, private: true, texto: `✉️ Cierre (enviado por Byron): «${limpio}»` })
  } catch { /* la nota en Chatwoot es solo para contexto */ }
  return { ok: true }
}

/** Pospone: el siguiente paso queda con la fecha que Byron eligió (sale de la lista hasta ese día). */
export async function posponerCierre(db: Db, leadId: string, fecha: string, nota?: string) {
  const t = new Date(fecha)
  if (isNaN(t.getTime()) || t.getTime() < Date.now() - DIA) return { ok: false, error: 'Fecha inválida' }
  await db.from('leads').update({ proximo_seguimiento: t.toISOString() }).eq('id', leadId)
  const { createActivity } = await import('@/lib/leads-service')
  await createActivity({ lead_id: leadId, type: 'nota', description: `Siguiente paso: ${t.toISOString().slice(0, 10)}${nota ? ` · ${nota.slice(0, 200)}` : ''} (desde Cierre).`, metadata: { origen: 'cierre_posponer' } })
  return { ok: true }
}

/** Una vez al día, desde las 8:00 de Quito: el aviso en la campana con cuántos leads hay para cerrar. */
export async function avisoCierreDiario(db: Db, ahora = Date.now()) {
  const q = new Date(ahora - 5 * 3600e3)
  if (q.getUTCHours() < 8) return null
  // Ya se avisó hoy: no se vuelve a calcular (la vigilancia corre cada ~10 min y el disco de Supabase es limitado, regla H).
  const clave = `cierre-${q.toISOString().slice(0, 10)}`
  const { data: ya } = await db.from('notificaciones').select('id').eq('clave', clave).limit(1)
  if (ya?.length) return null
  const { filas, resumen, whatsapp } = await cargarCierre(db, ahora)
  if (!filas.length) return null
  const { notificar } = await import('@/lib/notificar')
  const bloqueados = filas.filter((f) => f.bloqueado).length
  return notificar({
    nivel: 'importante', departamento: 'ventas', clave,
    titulo: `🎯 Cierre de hoy: ${resumen.texto}`,
    detalle: `${filas.slice(0, 3).map((f) => `${f.nombre}: ${f.paso.toLowerCase()}`).join(' · ')}${filas.length > 3 ? ` · y ${filas.length - 3} más` : ''}.${whatsapp.bloqueado && bloqueados ? ` WhatsApp bloqueado: ${bloqueados} hay que llamarlos.` : ''}`,
    enlace: '/follow-ups?vista=cierre',
  }).catch(() => null)
}
