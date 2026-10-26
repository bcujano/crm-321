// Aprendizaje diario: cada mañana el sistema mide lo que pasó ayer con el seguimiento y el agente, la IA lo analiza y deja un informe con propuestas concretas.
// Las reglas de riesgo bajo para el agente se activan solas (quedan visibles y se pueden apagar); lo demás (plantillas, horarios, cambios de flujo) lo apruebas tú.
// Regla C: los números salen de cuentas sobre datos reales; la IA solo interpreta y propone, nunca inventa cifras.
import { randomUUID } from 'crypto'
import { getServiceClient } from '@/lib/supabase'

const SIN_TABLA = (e: { code?: string; message?: string } | null) => !!e && (e.code === '42P01' || /does not exist|schema cache/i.test(e.message || ''))
const FRUSTRACION = /dif[ií]cil|complicado|nunca (me )?(contest|respond)|no (me )?(contest|respond)|tampoco contestan|alguien que no sea|que me llamen|urgente|molest|p[eé]sim|queja|reclamo|\?\?+/i

export async function recolectar(dias = 1) {
  const db = getServiceClient()
  const desde = new Date(Date.now() - dias * 86400e3).toISOString()
  const [{ data: envios }, { data: acts }, { data: noti }, { data: trz }] = await Promise.all([
    db.from('seguimiento_envios').select('plantilla,estado,modo,enviado_at,entregado_at,leido_at,respondio_at,respuesta_horas,boton,error_detalle').gte('enviado_at', desde).limit(2000),
    db.from('lead_activities').select('lead_id,type,description,created_at').gte('created_at', desde).in('type', ['mensaje', 'nota']).limit(3000),
    db.from('notificaciones').select('titulo,detalle,clave,created_at').gte('created_at', desde).limit(300),
    db.from('trazas').select('evento,detalle').gte('created_at', desde).neq('entidad', 'comandante').in('evento', ['recurso_enviado', 'recurso_fallido', 'respuesta_boton', 'respuesta']).limit(2000),
  ])
  const e = envios || []
  // Bajas reales (el lead pidió no ser contactado): antes se contaba cualquier respuesta como «baja» y el informe decía bajas que no existían.
  const { count: bajasReales } = await db.from('lead_activities').select('id', { count: 'exact', head: true }).eq('type', 'seguimiento_auto').contains('metadata', { baja: true }).gte('created_at', desde)
  const porPlantilla: Record<string, { enviados: number; entregados: number; leidos: number; respondieron: number; botones: Record<string, number> }> = {}
  for (const x of e) {
    const k = String(x.plantilla || 'libre').replace('crm321_', '')
    const p = (porPlantilla[k] ||= { enviados: 0, entregados: 0, leidos: 0, respondieron: 0, botones: {} })
    p.enviados++; if (x.entregado_at || x.estado === 'leido' || x.estado === 'entregado') p.entregados++; if (x.leido_at || x.estado === 'leido') p.leidos++; if (x.respondio_at) p.respondieron++
    if (x.boton) p.botones[x.boton] = (p.botones[x.boton] || 0) + 1
  }
  const fallidos = e.filter((x) => x.estado === 'fallido')
  // Conversaciones del agente donde el lead mostró frustración o urgencia (para detectar fallas del agente).
  const mensajes = (acts || []).filter((a) => a.type === 'mensaje')
  const casos = mensajes.filter((m) => FRUSTRACION.test(String(m.description))).slice(0, 12).map((m) => String(m.description).replace(/\s+/g, ' ').slice(0, 320))
  const escalados = (noti || []).filter((n) => /necesita a una persona|respondió al seguimiento/i.test(n.titulo)).length
  const respuestas = e.filter((x) => x.respondio_at)
  return {
    desde, enviados: e.length,
    // Si no hay ni una entrega registrada, lo más probable es que la sincronización con Chatwoot aún no corrió: es un dato FALTANTE, no una falla.
    entregas_sin_medir: e.length >= 5 && !e.some((x) => x.entregado_at || x.leido_at || ['entregado', 'leido'].includes(x.estado)),
    entregados: e.filter((x) => x.entregado_at || ['entregado', 'leido'].includes(x.estado)).length,
    leidos: e.filter((x) => x.leido_at || x.estado === 'leido').length,
    respondieron: respuestas.length, fallidos: fallidos.length,
    errores: [...new Set(fallidos.map((x) => String(x.error_detalle || '').slice(0, 120)).filter(Boolean))].slice(0, 5),
    horas_mediana_respuesta: respuestas.length ? [...respuestas.map((x) => Number(x.respuesta_horas) || 0)].sort((a, b) => a - b)[Math.floor(respuestas.length / 2)] : null,
    por_plantilla: porPlantilla,
    bajas: bajasReales || 0,
    respuestas_registradas: (trz || []).filter((t) => t.evento === 'respuesta').length,
    recursos_enviados: (trz || []).filter((t) => t.evento === 'recurso_enviado').length,
    recursos_fallidos: (trz || []).filter((t) => t.evento === 'recurso_fallido').length,
    avisos_a_direccion: escalados,
    mensajes_del_agente: mensajes.length,
    casos_con_frustracion: casos,
  }
}

const SISTEMA = `Eres el analista de mejora continua de una constructora e inmobiliaria de Quito (321). Cada día recibes las MÉTRICAS REALES del seguimiento automático por WhatsApp y del agente de IA, más ejemplos de mensajes de leads con señales de frustración.
Devuelve SOLO JSON:
{"informe":"resumen de 4 a 7 líneas en español, claro y directo: qué funcionó, qué falló y qué hacer",
 "hallazgos":["hechos concretos con su número (solo usa los números dados)"],
 "propuestas":[{"tipo":"regla_agente|plantilla|texto_boton|horario|flujo|operacion","propuesta":"la acción concreta; si es regla_agente, la regla lista para pegar en el protocolo (una o dos frases imperativas)","evidencia":"qué dato o mensaje la respalda","riesgo":"bajo|alto"}]}
REGLAS: si entregas_sin_medir es true, NO concluyas nada sobre entregas ni lecturas (falta el dato, no es una falla); una regla_agente es una conducta del agente AL CONVERSAR con un lead (qué decir, qué preguntar, cuándo escalar), nunca una tarea técnica, de monitoreo ni sobre plantillas; no inventes cifras; una propuesta por problema real (máx. 5); riesgo bajo SOLO si es una regla de conducta para el agente que no promete precios, plazos, descuentos ni datos legales; todo cambio de plantillas de Meta, de n8n, de precios o de dinero es riesgo alto. Si hay pocos datos, dilo y propone solo lo que el dato sostenga.`

export async function analizarYGuardar(fecha = new Date().toISOString().slice(0, 10)) {
  const db = getServiceClient()
  // Propuestas que nadie aprobó en 7 días se archivan solas (Byron, 2026-10-26): el panel no acumula pendientes viejos.
  const { data: viejos } = await db.from('mejoras_diarias').select('id,propuestas').lt('fecha', new Date(Date.now() - 7 * 86400e3).toISOString().slice(0, 10))
  for (const v of viejos || []) {
    const ps = (v.propuestas as { estado: string }[]) || []
    if (ps.some((x) => x.estado === 'pendiente')) await db.from('mejoras_diarias').update({ propuestas: ps.map((x) => (x.estado === 'pendiente' ? { ...x, estado: 'archivada' } : x)) }).eq('id', v.id)
  }
  const m = await recolectar(1)
  let informe = '', hallazgos: unknown[] = [], propuestas: { id: string; tipo: string; propuesta: string; evidencia: string; riesgo: string; estado: string }[] = [], costo = 0
  if (process.env.OPENAI_API_KEY && m.enviados + m.mensajes_del_agente > 0) {
    const r = await fetch('https://api.openai.com/v1/chat/completions', { method: 'POST', headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ model: 'gpt-4.1-mini', temperature: 0.2, max_tokens: 1500, response_format: { type: 'json_object' }, messages: [{ role: 'system', content: SISTEMA }, { role: 'user', content: JSON.stringify(m) }] }), signal: AbortSignal.timeout(60000) })
    const j = await r.json()
    if (r.ok) {
      try {
        const o = JSON.parse(j.choices[0].message.content)
        informe = String(o.informe || '').slice(0, 1500); hallazgos = (Array.isArray(o.hallazgos) ? o.hallazgos : []).slice(0, 10)
        propuestas = (Array.isArray(o.propuestas) ? o.propuestas : []).slice(0, 5).map((p: Record<string, unknown>) => ({ id: randomUUID(), tipo: String(p.tipo || 'operacion'), propuesta: String(p.propuesta || '').slice(0, 600), evidencia: String(p.evidencia || '').slice(0, 400), riesgo: p.riesgo === 'bajo' ? 'bajo' : 'alto', estado: 'pendiente' }))
        costo = ((j.usage?.prompt_tokens || 0) * 0.4 + (j.usage?.completion_tokens || 0) * 1.6) / 1e6
      } catch { /* sin análisis */ }
    }
  } else informe = 'Sin actividad suficiente para analizar hoy.'
  // Aplicación automática: solo reglas de conducta del agente de riesgo bajo. Quedan visibles y se pueden apagar.
  for (const p of propuestas) {
    // Debe ser una conducta AL CONVERSAR con un lead (qué decir, preguntar o cuándo escalar): nunca una tarea técnica, de monitoreo ni sobre plantillas.
    const esConducta = /\b(lead|cliente|persona|prospecto|mensaje)s?\b/i.test(p.propuesta) && /\b(responde|pregunta|escala|ofrece|di\b|saluda|agenda|reconoce|evita|transfiere|deriva|no (repitas|prometas|uses|envíes))/i.test(p.propuesta) && !/sistema|t[eé]cnic|verificar|reportar|monitore|n8n|servidor|plantilla|entrega/i.test(p.propuesta)
    if (p.tipo === 'regla_agente' && p.riesgo === 'bajo' && esConducta && m.mensajes_del_agente >= 1 && !/\$|\bprecio|descuento|garant|plazo de \d|ley\b|legal/i.test(p.propuesta)) {
      const { error } = await db.from('agente_reglas').insert({ texto: p.propuesta, activa: true, origen: 'ia_auto', evidencia: p.evidencia, fecha_informe: fecha })
      if (!error) p.estado = 'aplicada'
    }
  }
  const { error } = await db.from('mejoras_diarias').upsert({ fecha, metricas: m, informe, hallazgos, propuestas, costo_usd: Number(costo.toFixed(5)) }, { onConflict: 'fecha' })
  if (error) return { ok: false, sinTabla: SIN_TABLA(error), error: error.message }
  if (costo) await db.from('ia_uso').insert({ modulo: 'seguimiento_aprendizaje', modelo: 'gpt-4.1-mini', tokens_entrada: 0, tokens_salida: 0, costo_usd: Number(costo.toFixed(5)), accion: 'aprendizaje_diario' }).then(() => undefined, () => undefined)
  return { ok: true, informe, propuestas, metricas: m }
}

/** Reglas activas que se suman al protocolo del agente (si la tabla aún no existe, no hay reglas). */
export async function reglasActivas(): Promise<string[]> {
  const { data, error } = await getServiceClient().from('agente_reglas').select('texto').eq('activa', true).order('created_at', { ascending: true }).limit(25)
  return error ? [] : (data || []).map((r) => r.texto)
}
