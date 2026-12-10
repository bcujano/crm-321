// Respuesta automática al TOQUE de un botón de una plantilla. Cada botón tiene sus propios recursos (uno o varios, en orden: audio, fotos, video, PDF o texto).
// Se envían en nativo por WhatsApp (nota de voz real, imagen con vista previa…) y TODO queda registrado para que el agente que continúa la conversación
// vea qué se mandó y qué dice cada recurso: nota privada en Chatwoot + actividad del lead + traza. Sin huecos.
// Reparto: el botón dispara el recurso (automático, al instante); cualquier mensaje escrito por la persona lo atiende el agente o una persona.
import { getServiceClient } from '@/lib/supabase'
import { PLANTILLAS_INMO } from '@/lib/inmo-plantillas-copy'
import { enviarPorChatwoot } from '@/lib/chatwoot-envio'
import { enviarNativo } from '@/lib/whatsapp-nativo'
import { traza } from '@/lib/trazabilidad'
import { createActivity } from '@/lib/leads-service'
import { clienteDeEmpresa } from '@/lib/cliente-empresa'
import { EMPRESA_321 } from '@/lib/empresa-solicitud'

export type TipoRecurso = 'audio' | 'video' | 'documento' | 'imagen' | 'texto'
export interface RecursoSeguimiento { id: string; plantilla: string; boton: string | null; orden: number; tipo: TipoRecurso; titulo: string | null; url: string | null; texto: string | null; descripcion: string | null; activo: boolean }

const ETIQUETA: Record<TipoRecurso, string> = { audio: 'nota de voz', video: 'video', documento: 'documento', imagen: 'imagen', texto: 'mensaje de texto' }
const pausa = (ms: number) => new Promise((r) => setTimeout(r, ms))

export async function responderConRecurso(a: { leadId: string; texto: string; cuenta: number | null; conversacion: number | null }) {
  const texto = a.texto.trim()
  if (!texto) return false
  const db = getServiceClient()
  const desde = new Date(Date.now() - 24 * 3600e3).toISOString()
  const { data: envio } = await db.from('seguimiento_envios').select('id,plantilla').eq('lead_id', a.leadId).not('plantilla', 'is', null).neq('estado', 'fallido').gte('enviado_at', desde).order('enviado_at', { ascending: false }).limit(1).maybeSingle()
  if (!envio?.plantilla) return false
  const botones = PLANTILLAS_INMO.find((p) => p.nombre === envio.plantilla)?.botones || []
  const boton = botones.find((b) => b.toLowerCase() === texto.toLowerCase())
  if (!boton) return false                                                              // solo un toque de botón; un mensaje escrito lo atiende el agente
  const { data: todos, error } = await db.from('recursos_seguimiento').select('*').eq('plantilla', envio.plantilla).eq('activo', true).order('orden', { ascending: true })
  if (error || !todos?.length) return false
  // Los del botón; si el botón no tiene recursos propios, los generales de la plantilla (sin botón) — compatibilidad con lo anterior.
  const propios = todos.filter((r) => (r.boton || '').toLowerCase() === boton.toLowerCase())
  const lista = (propios.length ? propios : todos.filter((r) => !r.boton)) as RecursoSeguimiento[]
  if (!lista.length) return false
  const { data: ya } = await db.from('trazas').select('id').eq('entidad', 'envio').eq('entidad_id', envio.id).eq('evento', 'recurso_enviado').contains('detalle', { boton }).limit(1)
  if (ya?.length) return false                                                          // un juego de recursos por botón y envío: nada de duplicados

  const { data: lead } = await db.from('leads').select('telefono,nombre').eq('id', a.leadId).maybeSingle()
  const enviados: string[] = []
  let fallos = 0
  for (const rec of lista) {
    let r = lead?.telefono ? await enviarNativo({ telefono: lead.telefono, tipo: rec.tipo, url: rec.tipo === 'texto' ? null : rec.url, texto: rec.texto, nombreArchivo: rec.titulo || undefined }) : { ok: false, error: 'Lead sin teléfono' }
    let via = 'nativo'
    if (!r.ok && a.cuenta && a.conversacion) { r = await enviarPorChatwoot({ cuenta: a.cuenta, conversacion: a.conversacion, texto: rec.texto, url: rec.tipo === 'texto' ? null : rec.url, tipo: rec.tipo }); via = 'chatwoot' }
    if (r.ok) {
      const que = `${ETIQUETA[rec.tipo]}${rec.titulo ? ` «${rec.titulo}»` : ''}`
      enviados.push(`${que}${rec.descripcion ? `: ${rec.descripcion}` : rec.texto ? `: ${rec.texto.slice(0, 200)}` : ''}`)
      // Nota privada en Chatwoot: el agente y el equipo ven en la conversación EXACTAMENTE qué se envió y qué dice.
      if (via === 'nativo' && a.cuenta && a.conversacion) await enviarPorChatwoot({ cuenta: a.cuenta, conversacion: a.conversacion, private: true, texto: `📎 Se le envió ${que} (botón «${boton}»).${rec.descripcion ? `\nContenido: ${rec.descripcion}` : ''}${rec.texto && rec.tipo !== 'texto' ? `\nTexto que lo acompañó: ${rec.texto}` : ''}` }).catch(() => undefined)
    } else { fallos++; await traza('envio', envio.id, 'recurso_fallido', { plantilla: envio.plantilla, boton, tipo: rec.tipo, via, error: r.error }, 'sistema') }
    await pausa(1200)                                                                    // WhatsApp entrega en orden si se envía con un respiro
  }
  if (enviados.length) {
    await traza('envio', envio.id, 'recurso_enviado', { plantilla: envio.plantilla, boton, cantidad: enviados.length, fallos }, 'sistema')
    await createActivity({ lead_id: a.leadId, type: 'seguimiento_auto', description: `Tocó «${boton}» en «${envio.plantilla}». Se le enviaron ${enviados.length} recurso(s): ${enviados.join(' · ')}`.slice(0, 900), metadata: { boton, plantilla: envio.plantilla, recursos: enviados } }).catch(() => undefined)
  }
  return enviados.length > 0
}

const diaHora = (iso: string) => new Date(iso).toLocaleString('es-EC', { weekday: 'short', day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'America/Guayaquil' })

/** Lo que pasó en el seguimiento de un lead, en texto, para que el agente continúe sin huecos (plantillas recibidas, botones tocados, recursos enviados). */
export async function historialSeguimiento(telefono: string, limite = 8) {
  const db = (await clienteDeEmpresa(EMPRESA_321))
  const ult = String(telefono || '').replace(/\D/g, '').slice(-9)
  if (ult.length < 9) return null
  const { data: lead } = await db.from('leads').select('id,nombre,stage,temperature,servicio_detalle,ubicacion_proyecto,metros_cuadrados,presupuesto_estimado,tiene_terreno,no_contactar,pausa_hasta').like('telefono', `%${ult}`).order('created_at', { ascending: false }).limit(1).maybeSingle()
  if (!lead) return null
  const { data: envios } = await db.from('seguimiento_envios').select('id,plantilla,texto,enviado_at,boton,respondio_at').eq('lead_id', lead.id).order('enviado_at', { ascending: false }).limit(limite)
  // Resumen de la historia del lead (SQL 058): si la columna no existe, simplemente no aparece.
  const { data: hi, error: eh } = await db.from('leads').select('resumen_historia').eq('id', lead.id).maybeSingle()
  const historia = !eh && hi?.resumen_historia ? `Historia del lead: ${hi.resumen_historia}` : null
  const { data: citas } = await db.from('citas').select('fecha_hora,estado,tipo').eq('lead_id', lead.id).neq('estado', 'cancelada').order('fecha_hora', { ascending: false }).limit(3)
  const ficha = `FICHA DEL LEAD (no repreguntes lo que ya está aquí): ${[lead.servicio_detalle && `proyecto: ${lead.servicio_detalle}`, lead.ubicacion_proyecto && `ubicación: ${lead.ubicacion_proyecto}`, lead.metros_cuadrados && `${lead.metros_cuadrados} m²`, lead.presupuesto_estimado && `presupuesto: $${lead.presupuesto_estimado}`, lead.tiene_terreno ? 'tiene terreno' : null, lead.temperature && `temperatura: ${lead.temperature}`, (citas || []).length ? `citas: ${(citas || []).map((c) => `${diaHora(c.fecha_hora)} (${c.estado}${new Date(c.fecha_hora).getTime() < Date.now() ? ', YA PASÓ' : ''})`).join(', ')}` : null, !(citas || []).some((c) => new Date(c.fecha_hora).getTime() > Date.now()) ? 'SIN CITA FUTURA AGENDADA (si confirma un horario, agéndalo con «Agendar Cita»)' : null].filter(Boolean).join(' · ') || 'sin datos aún'}`
  const { data: acts } = await db.from('lead_activities').select('description,created_at').eq('lead_id', lead.id).eq('type', 'seguimiento_auto').order('created_at', { ascending: false }).limit(limite)
  const lineas = (envios || []).reverse().map((e) => `• ${new Date(e.enviado_at).toLocaleDateString('es-EC')}: se le envió la plantilla «${e.plantilla}»${e.texto ? ` — «${String(e.texto).slice(0, 220)}»` : ''}${e.boton ? `; tocó «${e.boton}»` : e.respondio_at ? '; respondió escribiendo' : '; no ha respondido'}`)
  // Con fecha y solo los de los últimos 3 días: sin fecha, un «tu videollamada es hoy a las 14:00» del martes se leyó el jueves como de ese día
  // y el agente confirmó una cita que no existía (Vanesa, 2026-10-29).
  const recursos = (acts || []).filter((x) => /recurso|Mensaje del agente/i.test(x.description) && Date.now() - new Date(x.created_at).getTime() < 3 * 86400e3).map((x) => `• ${diaHora(x.created_at)}: ${x.description}`)
  // Objetivo fijado por dirección para este lead: manda sobre el protocolo general hasta cumplirlo.
  const { data: obj } = await db.from('lead_activities').select('metadata,created_at').eq('lead_id', lead.id).eq('type', 'nota').like('description', '🎯 OBJETIVO DEL AGENTE%').order('created_at', { ascending: false }).limit(1)
  const objetivo = (obj?.[0]?.metadata as { objetivo?: string } | undefined)?.objetivo
  return { lead_id: lead.id, nombre: lead.nombre, etapa: lead.stage, proyecto: lead.servicio_detalle, no_contactar: !!lead.no_contactar, texto: [...(objetivo ? [`OBJETIVO ASIGNADO POR DIRECCIÓN PARA ESTE LEAD (prioridad máxima; no cierres la conversación ni te despidas hasta cumplirlo; pregunta de a una cosa, natural, sin interrogatorio): ${objetivo}`] : []), ficha, ...(historia ? [historia] : []), `Seguimiento automático de ${lead.nombre || 'este lead'}:`, ...lineas, ...(recursos.length ? ['Recursos enviados:', ...recursos] : [])].join('\n') }
}
