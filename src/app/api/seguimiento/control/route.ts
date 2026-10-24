// Control del seguimiento: qué está vencido y por qué, quién está en pausa o dio de baja, qué falló, y los botones para resolverlo.
//   GET  → fotografía en vivo (todo es una cuenta sobre la base; regla C).
//   POST { accion, … } (solo administradores): enviar_ahora · reprogramar · cancelar · reanudar · reactivar_baja · reintentar · lanzar_oleada
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { clienteDe } from '@/lib/cliente-empresa'
import { aplicarPausa, inscribirOleada } from '@/lib/cadencia'
import { errorWa } from '@/lib/errores-whatsapp'
import { HORA_FIN_ENVIO, HORA_INICIO_ENVIO, proximaOleada, ventanaAbierta } from '@/lib/ventana-envio'

export const maxDuration = 120

type Causa = 'baja' | 'pausa' | 'horario' | 'atrasado' | 'en_cola'

export async function GET(request: NextRequest) {
  const u = await verifyAuth(request)
  if (!u) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const db = await clienteDe(u)
  const ahora = new Date(), ahoraIso = ahora.toISOString(), abierta = ventanaAbierta(ahora)
  const hace3d = new Date(Date.now() - 3 * 86400e3).toISOString()
  const [venc, pausas, bajas, fallidas, envFall, pend, elegibles] = await Promise.all([
    db.from('scheduled_follow_ups').select('id,lead_id,scheduled_at,step_number,sequence_id,message_template,leads(nombre,telefono,stage,no_contactar,pausa_hasta)').eq('status', 'pending').lt('scheduled_at', ahoraIso).order('scheduled_at', { ascending: true }).limit(400),
    db.from('leads').select('id,nombre,telefono,stage,pausa_hasta').gt('pausa_hasta', ahoraIso).order('pausa_hasta', { ascending: true }).limit(300),
    db.from('leads').select('id,nombre,telefono,stage,no_contactar_at,no_contactar_motivo').eq('no_contactar', true).order('no_contactar_at', { ascending: false }).limit(300),
    db.from('scheduled_follow_ups').select('id,lead_id,scheduled_at,step_number,sequence_id,leads(nombre,telefono,stage)').eq('status', 'failed').gte('scheduled_at', hace3d).order('scheduled_at', { ascending: false }).limit(200),
    db.from('seguimiento_envios').select('id,lead_id,plantilla,enviado_at,error_detalle,leads(nombre,telefono,stage,pausa_hasta)').eq('estado', 'fallido').gte('enviado_at', hace3d).order('enviado_at', { ascending: false }).limit(200),
    db.from('scheduled_follow_ups').select('id', { count: 'exact', head: true }).eq('status', 'pending').gte('scheduled_at', ahoraIso),
    // Conteo barato (antes se simulaba la oleada completa en cada refresco: demasiado para la base gratis).
    db.from('leads').select('id', { count: 'exact', head: true }).is('secuencia_activa', null).not('telefono', 'is', null).eq('no_contactar', false).neq('stage', 'cerrado_ganado'),
  ])
  const vencidos = (venc.data || []).map((f: any) => {
    const l = f.leads || {}
    const min = Math.round((ahora.getTime() - new Date(f.scheduled_at).getTime()) / 60000)
    const causa: Causa = l.no_contactar ? 'baja' : l.pausa_hasta && l.pausa_hasta > ahoraIso ? 'pausa' : !abierta ? 'horario' : min > 20 ? 'atrasado' : 'en_cola'
    return { id: f.id, lead_id: f.lead_id, nombre: l.nombre || 'Sin nombre', telefono: l.telefono || '', etapa: l.stage || '', programado: f.scheduled_at, minutos: min, paso: f.step_number, secuencia: f.sequence_id, causa }
  })
  const porCausa: Record<Causa, number> = { baja: 0, pausa: 0, horario: 0, atrasado: 0, en_cola: 0 }
  for (const v of vencidos) porCausa[v.causa]++
  return NextResponse.json({
    ahora: ahoraIso, ventana: { abierta, desde: HORA_INICIO_ENVIO, hasta: HORA_FIN_ENVIO },
    oleada: { proxima: proximaOleada(ahora).toISOString(), elegibles: (elegibles as { count: number | null }).count || 0 },
    por_enviar: pend.count || 0, por_causa: porCausa, vencidos,
    pausas: (pausas.data || []).map((l: any) => ({ lead_id: l.id, nombre: l.nombre, telefono: l.telefono, etapa: l.stage, hasta: l.pausa_hasta })),
    bajas: (bajas.data || []).map((l: any) => ({ lead_id: l.id, nombre: l.nombre, telefono: l.telefono, etapa: l.stage, cuando: l.no_contactar_at, motivo: l.no_contactar_motivo })),
    // Fallidos = lo que WhatsApp NO entregó (el envío quedó registrado y luego falló, con su motivo) + filas que ni llegaron a enviarse.
    fallidos: [
      ...(envFall.data || []).map((e: any) => ({ clave: `e${e.id}`, tipo: 'envio' as const, id: e.id, lead_id: e.lead_id, nombre: e.leads?.nombre || 'Sin nombre', telefono: e.leads?.telefono || '', plantilla: String(e.plantilla || 'texto libre').replace('crm321_', ''), cuando: e.enviado_at, en_pausa: !!(e.leads?.pausa_hasta && e.leads.pausa_hasta > ahoraIso), ...errorWa(e.error_detalle) })),
      ...(fallidas.data || []).map((f: any) => ({ clave: `f${f.id}`, tipo: 'fila' as const, id: f.id, lead_id: f.lead_id, nombre: f.leads?.nombre || 'Sin nombre', telefono: f.leads?.telefono || '', plantilla: `${f.sequence_id || 'manual'} · paso ${f.step_number}`, cuando: f.scheduled_at, en_pausa: false, codigo: '', que: 'El envío falló antes de llegar a WhatsApp (error del flujo de envío).', hacer: 'Reinténtalo; si se repite, revisa el flujo en n8n.', reintentar: true })),
    ],
  })
}

export async function POST(request: NextRequest) {
  const u = await verifyAuth(request)
  if (!u) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  if (!u.isAdmin) return NextResponse.json({ error: 'Solo un administrador.' }, { status: 403 })
  const b = await request.json().catch(() => ({}))
  const db = await clienteDe(u)
  const ids: string[] = Array.isArray(b.ids) ? b.ids.map(String).slice(0, 400) : b.id ? [String(b.id)] : []
  const ahora = new Date()
  try {
    switch (b.accion) {
      case 'enviar_ahora': {
        if (!ids.length) return NextResponse.json({ error: 'Elige al menos un seguimiento.' }, { status: 400 })
        // Solo se adelantan los de leads que se pueden contactar (sin baja ni pausa). Con 1 min de espacio entre uno y otro.
        const { data: filas } = await db.from('scheduled_follow_ups').select('id,lead_id,leads(no_contactar,pausa_hasta)').in('id', ids).eq('status', 'pending')
        const validas = (filas || []).filter((f: any) => !f.leads?.no_contactar && !(f.leads?.pausa_hasta && f.leads.pausa_hasta > ahora.toISOString()))
        let i = 0
        for (const f of validas) { await db.from('scheduled_follow_ups').update({ scheduled_at: new Date(ahora.getTime() + i * 60000).toISOString() }).eq('id', f.id); i++ }
        return NextResponse.json({ ok: true, adelantados: validas.length, omitidos: (filas || []).length - validas.length, fuera_de_horario: !ventanaAbierta(ahora) })
      }
      case 'reprogramar': {
        const f = new Date(String(b.fecha || '')); if (isNaN(f.getTime())) return NextResponse.json({ error: 'Fecha inválida.' }, { status: 400 })
        if (!ids.length) return NextResponse.json({ error: 'Elige al menos un seguimiento.' }, { status: 400 })
        let i = 0
        for (const id of ids) { await db.from('scheduled_follow_ups').update({ scheduled_at: new Date(f.getTime() + i * 60000).toISOString() }).eq('id', id).eq('status', 'pending'); i++ }
        return NextResponse.json({ ok: true, reprogramados: ids.length })
      }
      case 'cancelar': {
        if (!ids.length) return NextResponse.json({ error: 'Elige al menos un seguimiento.' }, { status: 400 })
        await db.from('scheduled_follow_ups').update({ status: 'cancelled' }).in('id', ids).eq('status', 'pending')
        return NextResponse.json({ ok: true, cancelados: ids.length })
      }
      case 'reintentar': {
        if (!ids.length) return NextResponse.json({ error: 'Elige al menos un seguimiento.' }, { status: 400 })
        let i = 0
        for (const id of ids) { await db.from('scheduled_follow_ups').update({ status: 'pending', scheduled_at: new Date(ahora.getTime() + i * 60000).toISOString() }).eq('id', id).eq('status', 'failed'); i++ }
        return NextResponse.json({ ok: true, reintentados: ids.length, fuera_de_horario: !ventanaAbierta(ahora) })
      }
      case 'pausar': {   // deja descansar a un lead N días (lo pendiente se corre, el seguimiento sigue después)
        const leadId = String(b.lead_id || ''); if (!leadId) return NextResponse.json({ error: 'Falta el lead.' }, { status: 400 })
        await aplicarPausa(leadId, Math.max(1, Math.min(120, Number(b.dias) || 30)), String(b.motivo || 'Pausa desde Control'))
        return NextResponse.json({ ok: true })
      }
      case 'reanudar': {   // termina la pausa de un lead ahora: lo pendiente se trae al presente conservando el espacio entre pasos
        const leadId = String(b.lead_id || ''); if (!leadId) return NextResponse.json({ error: 'Falta el lead.' }, { status: 400 })
        await db.from('leads').update({ pausa_hasta: null }).eq('id', leadId)
        const { data: pend } = await db.from('scheduled_follow_ups').select('id,scheduled_at').eq('lead_id', leadId).eq('status', 'pending').order('scheduled_at', { ascending: true })
        if (pend?.length) {
          const delta = ahora.getTime() + 60000 - new Date(pend[0].scheduled_at).getTime()
          if (delta < 0) for (const p of pend) await db.from('scheduled_follow_ups').update({ scheduled_at: new Date(new Date(p.scheduled_at).getTime() + delta).toISOString() }).eq('id', p.id)
        }
        return NextResponse.json({ ok: true })
      }
      case 'reactivar_baja': {   // vuelve a entrar al seguimiento (decisión de dirección)
        const leadId = String(b.lead_id || ''); if (!leadId) return NextResponse.json({ error: 'Falta el lead.' }, { status: 400 })
        const { data: l } = await db.from('leads').select('stage').eq('id', leadId).maybeSingle()
        await db.from('leads').update({ no_contactar: false, no_contactar_at: null, no_contactar_motivo: null }).eq('id', leadId)
        const { autoActivateSequence } = await import('@/lib/leads-service')
        const ok = await autoActivateSequence(leadId, l?.stage || 'nuevo', { reactivar: true, retrasoMin: 1 })
        return NextResponse.json({ ok })
      }
      case 'lanzar_oleada': {
        const n = Math.max(1, Math.min(100, Number(b.cantidad) || 35))
        return NextResponse.json({ ok: true, ...(await inscribirOleada(n, false)), fuera_de_horario: !ventanaAbierta(ahora) })
      }
      default: return NextResponse.json({ error: 'Acción inválida.' }, { status: 400 })
    }
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : String(e) }, { status: 500 })
  }
}
