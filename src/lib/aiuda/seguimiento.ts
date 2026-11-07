// Seguimiento de clientes de IA (AiUDA) por el número de AiUDA (Byron, 2026-11-07: «quiero que los clientes IA de AiUDA reciban
// seguimiento desde el número de AiUDA»). Reutiliza lo de Academy (mismo número y cuenta de WhatsApp): `enviarAcademy` para el texto
// libre dentro de las 24 h y `enviarPlantilla` / `estadosEnMeta` para las plantillas aprobadas. El estado vive en Actividad del lead
// (metadata.canal = 'aiuda'): no hay cola nueva. Interruptor y textos: Panel de Control → «seguimiento_aiuda» (SQL 104), apagado.
import { getServiceClient } from '@/lib/supabase'
import { activa, config, registrarEjecucion } from '@/lib/automatizaciones'
import { createActivity } from '@/lib/leads-service'
import { aplicarBaja, aplicarPausa, clasificarRespuesta } from '@/lib/cadencia'
import { enviarWhatsApp } from '@/lib/notificar'
import { telefonoDireccion } from '@/lib/empresa'
import { enviarAcademy } from '@/lib/academy/seguimientos'
import { enviarPlantilla, estadosEnMeta } from '@/lib/academy/plantillas'
import { getMarca } from '@/lib/academy/servidor'
import { decidir, dentroDeHorario, primerNombre, rellenarTexto, variablesDeLead, type ConfigAiuda, type HistoriaAiuda, type LeadAiuda } from './seguimiento-reglas'

const db = () => getServiceClient()
const CLAVE = 'seguimiento_aiuda' as const
const CAMPOS = 'id,nombre,telefono,stage,familia,no_contactar,pausa_hasta,es_prueba,cotizacion_numero,cotizacion_fecha,created_at,notas,seguimientos_enviados'

export const leerConfig = async () => (await config(CLAVE)) as ConfigAiuda

/** Historia de cada lead en el número de AiUDA, sacada de su Actividad. */
async function historias(ids: string[]) {
  const mapa = new Map<string, HistoriaAiuda>()
  for (const id of ids) mapa.set(id, { enviados: 0, ultimoEnvio: null, ultimoInbound: null, ultimoFallo: null })
  if (!ids.length) return mapa
  const { data } = await db().from('lead_activities').select('lead_id,created_at,metadata').in('lead_id', ids).contains('metadata', { canal: 'aiuda' }).order('created_at').limit(2000)
  for (const a of data || []) {
    const h = mapa.get(a.lead_id as string); if (!h) continue
    const t = new Date(a.created_at as string).getTime(), dir = (a.metadata as { direccion?: string })?.direccion
    if (dir === 'out') { h.enviados++; h.ultimoEnvio = t }
    else if (dir === 'in') h.ultimoInbound = t
    else if (dir === 'fallo') h.ultimoFallo = t
  }
  return mapa
}

export interface PlanAiuda { lead_id: string; nombre: string; accion: 'enviar' | 'esperar'; motivo?: string; desde?: string; paso?: number; via?: 'texto' | 'plantilla'; plantilla?: string; texto?: string; resultado?: string }

/**
 * Corre el seguimiento. `simular` no envía ni escribe nada: devuelve qué saldría (sirve aunque el interruptor esté apagado).
 * Lo llama el cron de Academy (n8n cada 5 min); fuera de horario o apagado no hace nada.
 */
export async function seguimientoAiuda({ simular = false, ahora = new Date(), probarConfig }: { simular?: boolean; ahora?: Date; probarConfig?: ConfigAiuda } = {}) {
  const encendido = await activa(CLAVE, false)
  if (!simular && !encendido) return { apagado: true }
  // `probarConfig` (solo al simular): ver qué saldría con otros textos o pasos antes de guardarlos.
  const cfg = simular && probarConfig ? probarConfig : await leerConfig()
  if (!cfg.pasos?.length) return { encendido, sin_config: true, plan: [] as PlanAiuda[] }
  const enHorario = dentroDeHorario(ahora, cfg.horario)
  if (!simular && !enHorario) return { encendido, fuera_de_horario: true }

  const { data: leads, error } = await db().from('leads').select(CAMPOS).eq('familia', 'servicios_ia').not('stage', 'in', '(cerrado_ganado,cerrado_perdido)').limit(500)
  if (error) throw new Error(`No se pudieron leer los clientes de IA: ${error.message}`)
  const lista = (leads || []) as (LeadAiuda & { seguimientos_enviados?: number | null })[]
  const hist = await historias(lista.map((l) => l.id))
  const estados = await estadosEnMeta()
  const marca = (await getMarca()).nombre
  const plan: PlanAiuda[] = []
  let enviados = 0, fallidos = 0
  const maximo = cfg.maximo_por_corrida ?? 5

  for (const l of lista) {
    const h = hist.get(l.id)!
    const d = decidir(l, h, cfg, ahora.getTime())
    if (!d.toca) { plan.push({ lead_id: l.id, nombre: l.nombre || '', accion: 'esperar', motivo: d.motivo, desde: d.desde ? new Date(d.desde).toISOString() : undefined }); continue }
    const v = variablesDeLead(l, marca)
    const plantilla = d.enVentana ? null : (cfg.plantillas || []).find((p) => p.nombre === d.paso.plantilla) || null
    if (!d.enVentana) {
      const estado = plantilla ? estados?.[plantilla.nombre] : undefined
      if (!plantilla || estado !== 'APPROVED') {
        plan.push({ lead_id: l.id, nombre: l.nombre || '', accion: 'esperar', paso: d.numero, plantilla: d.paso.plantilla, motivo: !plantilla ? 'el paso no tiene plantilla configurada' : `la plantilla ${plantilla.nombre} no está aprobada en Meta (${estado || (estados ? 'no registrada' : 'sin conexión con Meta')})`, texto: plantilla ? rellenarTexto(plantilla.texto, v) : undefined })
        continue
      }
    }
    const texto = rellenarTexto(plantilla ? plantilla.texto : d.paso.texto, v)
    const item: PlanAiuda = { lead_id: l.id, nombre: l.nombre || '', accion: 'enviar', paso: d.numero, via: plantilla ? 'plantilla' : 'texto', plantilla: plantilla?.nombre, texto }
    plan.push(item)
    if (simular || !enHorario || enviados + fallidos >= maximo) { if (!simular) item.resultado = 'queda para la próxima corrida'; continue }

    const r = plantilla
      ? await enviarPlantilla(l.telefono!, { nombre: plantilla.nombre, titulo: plantilla.nombre, texto: plantilla.texto }, v)
      : await enviarAcademy(l.telefono!, texto)
    if (r.ok) {
      enviados++; item.resultado = 'enviado'
      await createActivity({ lead_id: l.id, type: 'seguimiento_auto', description: `Seguimiento AiUDA (paso ${d.numero}) enviado por el número de AiUDA${plantilla ? ` con la plantilla «${plantilla.nombre}»` : ''}: "${texto}"`, metadata: { canal: 'aiuda', direccion: 'out', paso: d.numero, plantilla: plantilla?.nombre || null } }).catch(() => undefined)
      await db().from('leads').update({ ultimo_contacto: new Date().toISOString(), seguimientos_enviados: (l.seguimientos_enviados || 0) + 1 }).eq('id', l.id)
    } else {
      fallidos++; item.resultado = `falló: ${r.error || 'error'}`
      await createActivity({ lead_id: l.id, type: 'seguimiento_auto', description: `Seguimiento AiUDA (paso ${d.numero}) no salió: ${(r.error || 'error').slice(0, 200)}. Se reintenta mañana.`, metadata: { canal: 'aiuda', direccion: 'fallo', paso: d.numero } }).catch(() => undefined)
    }
    await new Promise((res) => setTimeout(res, 400))
  }
  if (!simular && (enviados || fallidos)) await registrarEjecucion(CLAVE, `${enviados} enviado(s), ${fallidos} fallido(s)`)
  return { encendido, en_horario: enHorario, simulado: simular, enviados, fallidos, plan }
}

/**
 * Mensaje entrante en el número de AiUDA. Si es de un cliente de IA (lead de la línea IA en el CRM), no le contesta el agente de cursos:
 * queda en su Actividad, a Byron le llega el aviso y la conversación pasa a una persona. Respeta la baja y la pausa (las mismas de 321).
 * Devuelve null si el número no es de un cliente de IA (sigue el agente de Academy de siempre).
 */
export async function atenderClienteAiuda(p: { telefono: string; texto: string; responder?: boolean }) {
  const ult9 = String(p.telefono || '').replace(/\D/g, '').slice(-9)
  if (ult9.length !== 9) return null
  const { data: l } = await db().from('leads').select('id,nombre,telefono,stage,cotizacion_numero').eq('familia', 'servicios_ia').like('telefono', `%${ult9}`).order('updated_at', { ascending: false }).limit(1).maybeSingle()
  if (!l) return null
  const texto = String(p.texto || '').trim()
  await createActivity({ lead_id: l.id, type: 'mensaje', description: `WhatsApp AiUDA: ${texto.slice(0, 1500)}`, metadata: { canal: 'aiuda', direccion: 'in' } }).catch(() => undefined)
  const tipo = clasificarRespuesta(texto)
  if (tipo === 'baja') await aplicarBaja(l.id, texto).catch(() => undefined)
  else if (tipo === 'pausa' || tipo === 'larga') await aplicarPausa(l.id, tipo === 'larga' ? 90 : 30, texto).catch(() => undefined)
  if (p.responder === false) return { lead_id: l.id }
  const cfg = await leerConfig().catch(() => ({} as ConfigAiuda))
  const nombre = primerNombre(l.nombre)
  const propuesta = l.cotizacion_numero ? ` · propuesta ${l.cotizacion_numero}` : ''
  void enviarWhatsApp(telefonoDireccion(), `🙋 AiUDA · cliente de IA: ${l.nombre} (${l.telefono}${propuesta}, ${l.stage}) escribió al número de AiUDA: «${texto.slice(0, 300)}»${tipo === 'baja' ? ' (pidió no ser contactado)' : ''}. Contéstale desde Chatwoot, bandeja de AiUDA; el agente de cursos no le responde.`).catch(() => undefined)
  const plantilla = tipo === 'baja' ? 'Entendido, {nombre}. Tomamos nota.' : cfg.respuesta_cliente || 'Gracias, {nombre}. Ya le pasé tu mensaje a una persona del equipo y te responde por aquí.'
  const respuesta = rellenarTexto(nombre ? plantilla : plantilla.replace(/,? \{nombre\}/g, ''), { nombre })
  return { respuesta, necesita_humano: true, motivo: `Cliente de IA${propuesta}: lo atiende una persona`, lead_id: l.id as string }
}
