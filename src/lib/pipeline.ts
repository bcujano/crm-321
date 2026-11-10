// CRM vivo (entrega 3): el pipeline se mueve solo con señales reales y la IA solo califica.
//  - Etapas: reglas fijas (sin IA), solo hacia adelante. Negociación y cierres los decide un humano.
//  - Calificación: gpt-4.1-mini lee la conversación y fija temperatura + puntajes. Nunca toca la etapa.
//  - Secuencias de WhatsApp: solo si el lead estuvo activo en los últimos 7 días (nada de envíos masivos a leads viejos).
import { getServiceClient } from '@/lib/supabase'
import { autoActivateSequence } from '@/lib/leads-service'
import { activa, registrarEjecucion } from '@/lib/automatizaciones'
import { EMPRESA } from '@/lib/empresa'

const db = () => getServiceClient()
const ORDEN = ['nuevo', 'contactado', 'calificado', 'cotizado', 'videollamada', 'negociacion', 'cerrado_ganado', 'cerrado_perdido']
const TOPE_AUTOMATICO = ORDEN.indexOf('videollamada') // más allá, solo humanos
const DIAS_ACTIVO = 7

/** `alcanzado`: le llegó algo nuestro (seguimiento entregado o leído, o el privado de Instagram/Facebook salió bien). */
type Señales = { mensajes: number; llamadaExitosa: boolean; cita: boolean; alcanzado?: boolean }

/** «Nuevo» dura como máximo un día: pasado ese tiempo, si ya le respondimos o le llegó un mensaje nuestro, es «contactado» aunque no haya contestado. */
export const HORAS_EN_NUEVO = 24

/** Regla fija: qué etapa corresponde según los hechos del lead. */
export function etapaPorSeñales(lead: any, s: Señales, ahora = Date.now()): { etapa: string; motivo: string } {
  if (s.cita) return { etapa: 'videollamada', motivo: 'tiene una cita agendada' }
  if (lead.cotizacion_numero || lead.cotizacion_monto) return { etapa: 'cotizado', motivo: 'tiene cotización registrada' }
  const conversó = s.mensajes >= 2 || s.llamadaExitosa
  const datosCompletos = lead.service_type && lead.service_type !== 'otro' && Number(lead.presupuesto_estimado) > 0
    && (lead.ubicacion_proyecto || Number(lead.metros_cuadrados) > 0)
  if (conversó && datosCompletos) return { etapa: 'calificado', motivo: 'conversó y dio servicio, presupuesto y ubicación o metros' }
  if (conversó) return { etapa: 'contactado', motivo: s.llamadaExitosa ? 'llamada IA exitosa' : `respondió ${s.mensajes} mensajes` }
  const horas = (ahora - new Date(lead.created_at).getTime()) / 3600e3
  if ((s.mensajes >= 1 || s.alcanzado) && horas >= HORAS_EN_NUEVO) return { etapa: 'contactado', motivo: 'ya le escribimos y no ha seguido la conversación' }
  return { etapa: 'nuevo', motivo: 'sin conversación todavía' }
}

async function señalesDe(leadId: string): Promise<Señales> {
  const s = db()
  const [{ count: mensajes }, { data: llamadas }, { count: citas }, { count: llegados }, { data: privados }] = await Promise.all([
    s.from('lead_activities').select('id', { count: 'exact', head: true }).eq('lead_id', leadId).eq('type', 'mensaje'),
    s.from('lead_activities').select('metadata').eq('lead_id', leadId).eq('type', 'llamada_ia').limit(20),
    s.from('citas').select('id', { count: 'exact', head: true }).eq('lead_id', leadId).neq('estado', 'cancelada').gte('fecha_hora', new Date(Date.now() - 24 * 3600e3).toISOString()),
    s.from('seguimiento_envios').select('id', { count: 'exact', head: true }).eq('lead_id', leadId).in('estado', ['entregado', 'leido']),
    s.from('lead_activities').select('metadata').eq('lead_id', leadId).eq('metadata->>origen', 'palabra_clave').limit(10),
  ])
  const llamadaExitosa = (llamadas || []).some((l: any) => l.metadata?.call_successful === true || Number(l.metadata?.duration_ms || 0) > 30000)
  const privadoOk = (privados || []).some((p: any) => /^(enviado|respuesta por privado)/.test(String(p.metadata?.dm || '')))
  return { mensajes: mensajes || 0, llamadaExitosa, cita: (citas || 0) > 0, alcanzado: (llegados || 0) > 0 || privadoOk }
}

/** Evalúa un lead y lo avanza si las señales lo justifican. Devuelve el cambio (o null). */
export async function evaluarEtapa(leadId: string, opciones: { activarSecuencia?: boolean } = {}) {
  if (!(await activa('pipeline_auto'))) return null
  const s = db()
  const { data: lead } = await s.from('leads').select('*').eq('id', leadId).single()
  if (!lead || String(lead.stage).startsWith('cerrado')) return null
  const actual = ORDEN.indexOf(lead.stage)
  if (actual >= TOPE_AUTOMATICO) return null
  const { etapa, motivo } = etapaPorSeñales(lead, await señalesDe(leadId))
  const nueva = ORDEN.indexOf(etapa)
  if (nueva <= actual) return null

  const { error } = await s.from('leads').update({ stage: etapa }).eq('id', leadId)
  if (error) throw error
  await s.from('lead_activities').insert({
    lead_id: leadId, type: 'nota', description: `🤖 Pipeline automático: ${lead.stage} → ${etapa} (${motivo})`,
    metadata: { origen: 'pipeline_auto', de: lead.stage, a: etapa, motivo },
  })
  const activo = lead.ultimo_inbound_at && Date.now() - new Date(lead.ultimo_inbound_at).getTime() < DIAS_ACTIVO * 86400e3
  let secuencia = false
  if (opciones.activarSecuencia && activo) secuencia = await autoActivateSequence(leadId, etapa)
  return { lead_id: leadId, nombre: lead.nombre, de: lead.stage, a: etapa, motivo, secuencia }
}

/** Calificación IA: temperatura + necesidad/urgencia (1-5) + motivo. Nunca cambia la etapa. */
export async function calificarLead(leadId: string) {
  const key = process.env.OPENAI_API_KEY
  if (!key || !(await activa('calificacion_ia'))) return null
  const s = db()
  const [{ data: lead }, { data: acts }] = await Promise.all([
    s.from('leads').select('nombre,stage,temperature,source,service_type,servicio_detalle,presupuesto_estimado,ubicacion_proyecto,metros_cuadrados,tiene_terreno,tiene_financiamiento,tipo_proyecto,notas,ultimo_inbound_at,created_at').eq('id', leadId).single(),
    s.from('lead_activities').select('type,description,created_at').eq('lead_id', leadId).in('type', ['mensaje', 'llamada_ia', 'cita']).order('created_at', { ascending: false }).limit(12),
  ])
  if (!lead || String(lead.stage).startsWith('cerrado')) return null
  const conversacion = (acts || []).reverse().map((a: any) => `[${a.created_at.slice(0, 10)}] ${String(a.description).replace(/\s+/g, ' ').slice(0, 300)}`).join('\n')
  // Sin la temperatura actual: si la ve, la copia (pasó en la primera corrida: 197 de 197 iguales).
  const { temperature: _t, ...resto } = lead
  const ficha = { ...resto, notas: String(lead.notas || '').slice(-1500) }
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'gpt-4.1-mini', temperature: 0, response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: `Calificas leads de ${EMPRESA.nombre} (Quito): construcción, cargotectura con contenedores, corretaje, Airbnb. Hoy: ${new Date().toISOString().slice(0, 10)}.
Devuelve JSON: {"temperatura":"frio|tibio|caliente","necesidad":1-5,"urgencia":1-5,"motivo":"máx 140 caracteres, basado SOLO en los datos"}.
caliente = presupuesto o intención concreta y conversación activa (≤14 días); tibio = interés real pero sin datos clave o frío en el tiempo; frio = solo curiosidad, sin respuesta, spam, o sin actividad >60 días.
No inventes nada que no esté en los datos.` },
        { role: 'user', content: `FICHA: ${JSON.stringify(ficha)}\n\nÚLTIMAS INTERACCIONES:\n${conversacion || '(ninguna)'}` },
      ],
    }),
  })
  const datos = await res.json()
  if (!res.ok) throw new Error(datos.error?.message || `OpenAI ${res.status}`)
  let r: any = {}
  try { r = JSON.parse(datos.choices[0].message.content) } catch { return null }
  const temp = ['frio', 'tibio', 'caliente'].includes(r.temperatura) ? r.temperatura : null
  const n = (v: unknown) => Math.max(1, Math.min(5, Math.round(Number(v) || 1)))
  const costo = ((datos.usage?.prompt_tokens || 0) * 0.4 + (datos.usage?.completion_tokens || 0) * 1.6) / 1e6
  await Promise.all([
    s.from('leads').update({ ...(temp ? { temperature: temp } : {}), necesidad_score: n(r.necesidad), urgencia_score: n(r.urgencia) }).eq('id', leadId),
    s.from('lead_activities').insert({
      lead_id: leadId, type: 'nota', description: `🤖 Calificación IA: ${temp || lead.temperature} · necesidad ${n(r.necesidad)}/5 · urgencia ${n(r.urgencia)}/5 — ${String(r.motivo || '').slice(0, 200)}`,
      metadata: { origen: 'calificacion_ia', antes: lead.temperature, ...r },
    }),
    s.from('ia_uso').insert({ modulo: 'calificacion_ia', modelo: 'gpt-4.1-mini', tokens_entrada: datos.usage?.prompt_tokens || 0, tokens_salida: datos.usage?.completion_tokens || 0, costo_usd: costo }),
  ])
  return { lead_id: leadId, nombre: lead.nombre, antes: lead.temperature, temperatura: temp, motivo: r.motivo }
}

/** Llamado en cada mensaje del iAgente: mueve la etapa y recalifica en momentos clave (1.º, 5.º, 15.º mensaje). */
export async function alRecibirMensaje(leadId: string, esNuevo: boolean) {
  const cambio = await evaluarEtapa(leadId, { activarSecuencia: true }).catch((e) => { console.error('pipeline:', e); return null })
  if (cambio) await registrarEjecucion('pipeline_auto', `${cambio.nombre}: ${cambio.de} → ${cambio.a}`)
  const { count } = await db().from('lead_activities').select('id', { count: 'exact', head: true }).eq('lead_id', leadId).eq('type', 'mensaje')
  if (esNuevo || [1, 5, 15].includes(count || 0)) await calificarLead(leadId).catch((e) => console.error('calificar:', e))
  return cambio
}
