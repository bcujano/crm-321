// Oferta vigente en el agente de WhatsApp: lectura en vivo, memoria de «ya se le mencionó» y aviso a Byron. La parte pura está en
// lib/oferta-agente.ts. Todo queda apagado mientras el interruptor «Agente: oferta vigente» (SQL 101) esté apagado.
import { getServiceClient } from '@/lib/supabase'
import { activa } from '@/lib/automatizaciones'
import { ahoraServidor, leerReserva } from '@/lib/cobros/servidor'
import { proyectosUrl } from '@/lib/empresa'
import { notificar } from '@/lib/notificar'
import { telefonoWa } from '@/lib/whatsapp-nativo'
import { armarOferta, esCaliente, pideReservar, type EstadoOferta, type LeadOferta, type ModuloCatalogo } from '@/lib/oferta-agente'
import { listaBonos } from '@/lib/bonos-cargotectura'
import { bonosParaAgente, type BonoAgente, type CondicionesReserva } from '@/lib/bonos-agente'

type Db = ReturnType<typeof getServiceClient>

/** La oferta, leída de la misma función que la página (/api/publico/reserva). Nunca escrita aquí. */
export async function leerOferta(db: Db = getServiceClient()): Promise<EstadoOferta> {
  return (await leerOfertaYBonos(db)).oferta
}

/**
 * La oferta y la lista única de bonos de cargotectura (capa permanente + la de la promoción vigente), con UNA lectura de la reserva:
 * la misma lista que publica /api/publico/reserva → bonos (bf-web, lib/bonos-cargotectura.ts). Los bonos no dependen del interruptor
 * de la oferta: la capa permanente es para todo cliente y siempre.
 */
export async function leerOfertaYBonos(db: Db = getServiceClient()): Promise<{ oferta: EstadoOferta; bonos: BonoAgente[]; reserva: CondicionesReserva }> {
  // `ahoraServidor()`: en desarrollo acepta FECHA_SIMULADA para probar antes y después del cierre; en producción es la hora real.
  const ahora = ahoraServidor()
  const r = await leerReserva(db, ahora).catch(() => null)
  const bonos = r ? bonosParaAgente(listaBonos(r.bonos, r.promo)) : []
  // Reserva solo con la promo vigente (Byron, 2026-11-11): fuera de ella, la condición normal del catálogo (60 % de anticipo…).
  const reserva: CondicionesReserva = { reservable: !!r?.reservable, condiciones: r?.condiciones ?? null }
  return { oferta: await ofertaDe(db, r, new Date(ahora)), bonos, reserva }
}

async function ofertaDe(db: Db, r: Awaited<ReturnType<typeof leerReserva>> | null, ahora: Date): Promise<EstadoOferta> {
  let e = armarOferta(r as Parameters<typeof armarOferta>[0], proyectosUrl(), ahora, await modulosCatalogo(db))
  // Fuera de fecha `leerReserva()` ya no trae `promo`. Para poder decir «terminó el viernes 27» se mira la misma oferta guardada en el
  // ítem de la reserva (Catálogo 321 → especificaciones.promo, el único lugar donde vive); si alguien la quitó, queda «sin dato».
  if (e.estado === 'sin_dato' && r) {
    const { data } = await db.from('catalogo_321').select('especificaciones').eq('id', r.id).maybeSingle()
    const guardada = armarOferta({ monto: r.monto, promo: (data?.especificaciones as Record<string, unknown> | null)?.promo }, proyectosUrl(), ahora)
    if (guardada.estado === 'vencida') e = guardada
  }
  // Terminada se aplica SIEMPRE, aunque nadie la apague a mano (Byron: el 28-nov 00:00 todo vuelve a la normalidad).
  // Pasados 60 días ya no hace falta vigilar (y se ahorra leer Chatwoot en cada mensaje).
  if (e.estado === 'vencida') return ahora.getTime() - e.oferta.hasta.getTime() < 60 * 86400e3 ? e : { estado: 'apagada' }
  return (await activa('oferta_agente', false)) ? e : { estado: 'apagada' }
}

/** Módulos de cargotectura con precio oficial del Catálogo 321 (los mismos que ve el agente), para el ahorro en dólares por módulo. */
async function modulosCatalogo(db: Db): Promise<ModuloCatalogo[]> {
  const { data } = await db.from('catalogo_321').select('nombre,metros_cuadrados,precio,precio_desde,precio_hasta,precio_fuente,roi_unit_id,subcategoria,especificaciones')
    .eq('activo', true).eq('categoria', 'cargotectura').order('orden')
  return (data || []).filter((p) => !p.roi_unit_id && p.precio_fuente && p.subcategoria !== 'reserva' && Number(p.metros_cuadrados) > 0)
}

/** ¿Ya le mencionamos la oferta a este lead? Queda anotado en su Actividad la primera vez que sale. */
export async function yaMencionada(db: Db, leadId?: string | null) {
  if (!leadId) return false
  const { data } = await db.from('lead_activities').select('id').eq('lead_id', leadId).eq('metadata->>origen', 'oferta_mencionada').limit(1)
  return !!data?.length
}

export async function anotarMencion(db: Db, leadId: string, nombre: string) {
  if (await yaMencionada(db, leadId)) return
  await db.from('lead_activities').insert({ lead_id: leadId, type: 'nota', description: `🏷️ El agente le contó la oferta ${nombre}.`, metadata: { origen: 'oferta_mencionada', oferta: nombre } })
}

/** ¿Ya se le ofreció la reserva al calificado? (una sola vez por lead; queda en su Actividad). */
export async function yaOfrecidaReserva(db: Db, leadId: string) {
  const { data } = await db.from('lead_activities').select('id').eq('lead_id', leadId).eq('metadata->>origen', 'reserva_ofrecida').limit(1)
  return !!data?.length
}

export async function anotarReservaOfrecida(db: Db, leadId: string) {
  if (await yaOfrecidaReserva(db, leadId)) return
  await db.from('lead_activities').insert({ lead_id: leadId, type: 'nota', description: '💳 El agente le ofreció la reserva de Black Friday (terreno, presupuesto e inicio en menos de 3 meses).', metadata: { origen: 'reserva_ofrecida' } })
}

/** Lo que escribió el cliente desde nuestro último mensaje (Chatwoot). Solo se usa si n8n no lo manda en `mensaje_cliente`. */
export async function ultimoMensajeCliente(telefono: string): Promise<string> {
  const base = (process.env.CHATWOOT_URL || '').replace(/\/$/, ''), token = process.env.CHATWOOT_API_TOKEN
  if (!base || !token || !telefono) return ''
  const cuenta = Number(process.env.CHATWOOT_ACCOUNT_ID || 1)
  const cw = (ruta: string) => fetch(`${base}/api/v1/accounts/${cuenta}${ruta}`, { headers: { api_access_token: token }, signal: AbortSignal.timeout(5000) }).then((r) => (r.ok ? r.json() : null)).catch(() => null)
  const d = telefonoWa(telefono)
  for (const q of [d, d.slice(-9)]) {
    const s = await cw(`/contacts/search?q=${encodeURIComponent(q)}`)
    const id = s?.payload?.[0]?.id
    if (!id) continue
    const c = await cw(`/contacts/${id}/conversations`)
    const conv = (c?.payload || []).sort((a: { last_activity_at?: number }, b: { last_activity_at?: number }) => (b.last_activity_at || 0) - (a.last_activity_at || 0))[0]
    if (!conv?.id) return ''
    const m = await cw(`/conversations/${conv.id}/messages`)
    const msgs = ((m?.payload || []) as { message_type: number; content?: string | null; private?: boolean; created_at: number }[])
      .filter((x) => !x.private && (x.message_type === 0 || x.message_type === 1)).sort((a, b) => a.created_at - b.created_at)
    const ultNuestro = Math.max(0, ...msgs.filter((x) => x.message_type === 1).map((x) => x.created_at))
    return msgs.filter((x) => x.message_type === 0 && x.created_at >= ultNuestro).map((x) => x.content || '').join('\n').trim()
  }
  return ''
}

/** Aviso a Byron en el momento (campana + WhatsApp a dirección, el mismo medio de siempre). Una vez por lead y motivo. */
export async function avisarSiCorresponde(a: { lead: (LeadOferta & { id?: string; nombre?: string | null; telefono?: string | null; es_prueba?: boolean | null }) | null; telefono: string; mensajeCliente: string; ofertaNombre: string }) {
  if (a.lead?.es_prueba) return null   // un lead de prueba no le escribe a Byron
  const reserva = pideReservar(a.mensajeCliente)
  const caliente = esCaliente(a.lead)
  if (!reserva && !caliente) return null
  const nombre = a.lead?.nombre || `+${telefonoWa(a.telefono)}`
  const clave = `oferta-${reserva ? 'reserva' : 'caliente'}-${a.lead?.id || telefonoWa(a.telefono)}`
  const detalle = [
    reserva ? `Pidió reservar: «${a.mensajeCliente.replace(/\s+/g, ' ').slice(0, 200)}».` : 'Tiene terreno, presupuesto de $20.000 o más y quiere empezar pronto.',
    a.lead?.presupuesto_estimado ? `Presupuesto: $${Number(a.lead.presupuesto_estimado).toLocaleString('es-EC')}.` : '',
    `WhatsApp: +${telefonoWa(a.telefono)}. Oferta: ${a.ofertaNombre}. Escríbele hoy.`,
  ].filter(Boolean).join('\n')
  return notificar({ nivel: 'importante', departamento: 'ventas', clave, titulo: reserva ? `💳 ${nombre} quiere reservar su cargotectura` : `🔥 Lead caliente de cargotectura: ${nombre}`, detalle, enlace: a.lead?.id ? `/leads/${a.lead.id}` : undefined }).catch(() => null)
}
