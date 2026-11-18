// Bienvenida de clientes nuevos de AiUDA (servidor). Ver `bienvenida-reglas.ts`.
// La bienvenida vive en la Actividad del lead (una actividad «nota» con metadata.bienvenida = estado y metadata.canal = 'aiuda'): no hay
// tabla nueva. Se prepara sola cuando CREATOR avisa «Propuesta ACEPTADA» con los componentes del paquete; en la ficha se corrigen los
// componentes y se aprueba. Sale por el número de AiUDA con la plantilla aprobada en Meta. Con el interruptor «bienvenida_aiuda» apagado,
// solo sale la que una persona aprobó en la ficha.
import { getServiceClient } from '@/lib/supabase'
import { activa, registrarEjecucion } from '@/lib/automatizaciones'
import { createActivity } from '@/lib/leads-service'
import { lineaDeLead } from '@/lib/clasificacion'
import { enviarPlantilla, estadosEnMeta } from '@/lib/academy/plantillas'
import { primerNombre } from './seguimiento-reglas'
import { notaEnChatwoot } from './chatwoot'
import { fraseComponentes, limpiarComponentes, rellenarBienvenida, siguienteEnvio, tocaEnviar, type Bienvenida, type ConfigBienvenida } from './bienvenida-reglas'

const db = () => getServiceClient()
const CLAVE = 'bienvenida_aiuda' as const

export async function leerConfigBienvenida(): Promise<ConfigBienvenida | null> {
  const { data } = await db().from('academy_config').select('valor').eq('clave', 'aiuda_bienvenida').maybeSingle()
  const v = (data?.valor || null) as Partial<ConfigBienvenida> | null
  if (!v?.plantilla || !v?.texto) return null
  return { plantilla: v.plantilla, texto: v.texto, hora: Number.isFinite(v.hora) ? Number(v.hora) : 7, chatwoot_bandeja: Number(v.chatwoot_bandeja) || null }
}

type Fila = { id: string; lead_id: string; created_at: string; metadata: Record<string, unknown> }
const deFila = (a: Fila): Bienvenida => {
  const m = a.metadata || {}
  return {
    id: a.id, lead_id: a.lead_id, estado: (m.bienvenida as Bienvenida['estado']) || 'pendiente', componentes: Array.isArray(m.componentes) ? (m.componentes as string[]) : [],
    enviar_en: String(m.enviar_en || a.created_at), aprobada: m.aprobada === true, propuesta: (m.propuesta as string) || null,
    enviada_en: (m.enviada_en as string) || null, error: (m.error as string) || null,
  }
}

export async function leerBienvenida(leadId: string): Promise<Bienvenida | null> {
  const { data } = await db().from('lead_activities').select('id,lead_id,created_at,metadata').eq('lead_id', leadId).not('metadata->bienvenida', 'is', null).order('created_at', { ascending: false }).limit(1).maybeSingle()
  return data ? deFila(data as Fila) : null
}

/** Texto final que recibiría este cliente (para verlo en la ficha antes de aprobar). */
export async function vistaPrevia(leadId: string, componentes: string[]) {
  const [cfg, { data: l }] = await Promise.all([leerConfigBienvenida(), db().from('leads').select('nombre').eq('id', leadId).maybeSingle()])
  if (!cfg) return null
  return rellenarBienvenida(cfg.texto, { nombre: primerNombre(l?.nombre) || '', componentes: fraseComponentes(componentes) })
}

/**
 * Prepara la bienvenida de un cliente de AiUDA (si no la tiene ya). La llama el webhook cuando CREATOR avisa «Propuesta ACEPTADA».
 * Solo para la línea AiUDA: un cliente de 321 nunca la recibe.
 */
export async function prepararBienvenida(p: { lead_id: string; componentes?: unknown; propuesta?: string | null; desde?: Date; aprobada?: boolean }) {
  const { data: l } = await db().from('leads').select('id,familia,tags').eq('id', p.lead_id).maybeSingle()
  if (!l || lineaDeLead(l) !== 'aiuda') return { omitida: 'no es un cliente de AiUDA' }
  const ya = await leerBienvenida(p.lead_id)
  if (ya && ya.estado !== 'cancelada') return { omitida: `ya tiene bienvenida ${ya.estado}`, bienvenida: ya }
  const cfg = await leerConfigBienvenida()
  const componentes = limpiarComponentes(p.componentes)
  const enviar_en = siguienteEnvio(p.desde || new Date(), cfg?.hora ?? 7).toISOString()
  const fecha = new Date(new Date(enviar_en).getTime() - 5 * 3600e3).toISOString().slice(0, 10)
  const a = await createActivity({
    lead_id: p.lead_id, type: 'nota',
    description: `👋 Bienvenida de AiUDA preparada para el ${fecha} a las ${cfg?.hora ?? 7}:00${componentes.length ? ` con ${componentes.length} componente(s)` : ' (faltan los componentes)'}. Se revisa y aprueba en la ficha.`,
    metadata: { canal: 'aiuda', bienvenida: 'pendiente', componentes, enviar_en, aprobada: p.aprobada === true, propuesta: p.propuesta || null },
  })
  return { creada: deFila(a as unknown as Fila) }
}

/** Cambios desde la ficha: componentes, aprobar, hora o cancelar. Solo mientras está pendiente (o para reactivar una cancelada). */
export async function guardarBienvenida(leadId: string, cambios: { componentes?: unknown; aprobada?: boolean; enviar_en?: string; cancelar?: boolean; reactivar?: boolean }, quien: string) {
  const b = await leerBienvenida(leadId)
  if (!b) throw new Error('Este cliente no tiene bienvenida preparada.')
  if (b.estado === 'enviada') throw new Error('La bienvenida ya se envió.')
  const { data: fila } = await db().from('lead_activities').select('metadata').eq('id', b.id).single()
  const m = { ...((fila?.metadata as Record<string, unknown>) || {}) }
  if (cambios.componentes !== undefined) m.componentes = limpiarComponentes(cambios.componentes)
  if (cambios.aprobada !== undefined) { m.aprobada = cambios.aprobada; m.aprobada_por = cambios.aprobada ? quien : null }
  if (cambios.enviar_en) { const t = new Date(cambios.enviar_en); if (Number.isNaN(t.getTime())) throw new Error('Fecha inválida.'); m.enviar_en = t.toISOString() }
  if (cambios.cancelar) m.bienvenida = 'cancelada'
  if (cambios.reactivar) { m.bienvenida = 'pendiente'; m.error = null }
  const { error } = await db().from('lead_activities').update({ metadata: m }).eq('id', b.id)
  if (error) throw new Error(error.message)
  return leerBienvenida(leadId)
}

/** Envía las bienvenidas que tocan. La llama el cron de Academy (cada 5 min). `simular` no envía ni escribe. */
export async function enviarBienvenidas({ simular = false, ahora = new Date() } = {}) {
  const interruptor = await activa(CLAVE, false)
  const { data } = await db().from('lead_activities').select('id,lead_id,created_at,metadata').contains('metadata', { bienvenida: 'pendiente' }).limit(50)
  const pendientes = ((data || []) as Fila[]).map(deFila)
  if (!pendientes.length) return { interruptor, pendientes: 0 }
  const cfg = await leerConfigBienvenida()
  if (!cfg) return { interruptor, pendientes: pendientes.length, sin_config: true }
  const plan: { lead_id: string; accion: 'enviar' | 'esperar'; motivo?: string; resultado?: string }[] = []
  let estados: Awaited<ReturnType<typeof estadosEnMeta>> | undefined
  let enviadas = 0, fallidas = 0
  for (const b of pendientes) {
    const t = tocaEnviar(b, ahora.getTime(), interruptor)
    if (!t.toca) { plan.push({ lead_id: b.lead_id, accion: 'esperar', motivo: t.motivo }); continue }
    if (estados === undefined) estados = await estadosEnMeta()
    const estado = estados?.[cfg.plantilla]
    if (estado !== 'APPROVED') { plan.push({ lead_id: b.lead_id, accion: 'esperar', motivo: `la plantilla ${cfg.plantilla} no está aprobada en Meta (${estado || (estados ? 'no registrada' : 'sin conexión con Meta')})` }); continue }
    const { data: l } = await db().from('leads').select('id,nombre,telefono,familia,tags,no_contactar,es_prueba').eq('id', b.lead_id).maybeSingle()
    if (!l?.telefono || l.no_contactar || lineaDeLead(l) !== 'aiuda') { plan.push({ lead_id: b.lead_id, accion: 'esperar', motivo: !l?.telefono ? 'sin teléfono' : l.no_contactar ? 'pidió no recibir mensajes' : 'no es de AiUDA' }); continue }
    const v = { nombre: primerNombre(l.nombre) || '', componentes: fraseComponentes(b.componentes) }
    const item: (typeof plan)[number] = { lead_id: b.lead_id, accion: 'enviar' }
    plan.push(item)
    if (simular) continue
    const { data: fila } = await db().from('lead_activities').select('metadata').eq('id', b.id).single()
    const m = { ...((fila?.metadata as Record<string, unknown>) || {}) }
    const r = await enviarPlantilla(l.telefono, { nombre: cfg.plantilla, titulo: cfg.plantilla, texto: cfg.texto }, v)
    const texto = rellenarBienvenida(cfg.texto, v)
    if (r.ok) {
      enviadas++; item.resultado = 'enviada'
      await db().from('lead_activities').update({ metadata: { ...m, bienvenida: 'enviada', enviada_en: new Date().toISOString(), error: null } }).eq('id', b.id)
      await createActivity({ lead_id: l.id, type: 'mensaje', description: `👋 Bienvenida de AiUDA enviada por el número de AiUDA con la plantilla «${cfg.plantilla}»: "${texto}"`, metadata: { canal: 'aiuda', direccion: 'out', rol: 'agente', texto, plantilla: cfg.plantilla, bienvenida_id: b.id } }).catch(() => undefined)
      // A la vista en Chatwoot (nota privada en la bandeja de AiUDA): la plantilla sale directo por Meta y Chatwoot no la registra.
      if (cfg.chatwoot_bandeja) await notaEnChatwoot({ telefono: l.telefono, nombre: l.nombre || '', bandeja: cfg.chatwoot_bandeja, texto: `👋 Bienvenida de AiUDA enviada por el sistema (plantilla ${cfg.plantilla}). Si responde, lo atiende el agente de AiUDA como cliente.

${texto}` }).catch(() => undefined)
      await db().from('leads').update({ ultimo_contacto: new Date().toISOString() }).eq('id', l.id)
    } else {
      fallidas++; item.resultado = `falló: ${r.error || 'error'}`
      await db().from('lead_activities').update({ metadata: { ...m, bienvenida: 'fallida', error: (r.error || 'error').slice(0, 300) } }).eq('id', b.id)
      await createActivity({ lead_id: l.id, type: 'nota', description: `👋 La bienvenida de AiUDA no salió: ${(r.error || 'error').slice(0, 200)}. Revísala en la ficha y reactívala.`, metadata: { canal: 'aiuda', direccion: 'fallo' } }).catch(() => undefined)
    }
    await new Promise((res) => setTimeout(res, 400))
  }
  if (!simular && (enviadas || fallidas)) await registrarEjecucion(CLAVE, `${enviadas} bienvenida(s) enviada(s), ${fallidas} fallida(s)`)
  return { interruptor, simulado: simular, pendientes: pendientes.length, enviadas, fallidas, plan }
}
