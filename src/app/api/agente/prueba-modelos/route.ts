// Prueba de modelos para el agente de WhatsApp (2026-10-27, pedida por Byron): las mismas conversaciones reales, con las instrucciones
// únicas (lib/agente-prompt.ts), pasadas por gpt-4.1-mini, gpt-4.1, Claude Haiku 5.5 y Claude Sonnet 5.5. Nada se envía a ningún cliente.
// Acceso: token de un solo uso guardado en `trazas` (entidad «prueba_modelos», evento «token»), vence en 3 horas. TEMPORAL: se borra al terminar.
//   POST { token, accion: 'casos' }                       → arma los casos (conversaciones reales de los últimos días) y los guarda
//   POST { token, accion: 'correr', desde, hasta }        → corre los 4 modelos sobre esos casos
//   POST { token, accion: 'resultado' }                   → devuelve todo
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { contextoAgente } from '@/lib/anuncios'
import { historialSeguimiento } from '@/lib/recursos-seguimiento'
import { PROMPT_AGENTE } from '@/lib/agente-prompt'

export const maxDuration = 300

const MODELOS = [
  { id: 'gpt-4.1-mini', prov: 'openai', ent: 0.4, sal: 1.6 },
  { id: 'gpt-4.1', prov: 'openai', ent: 2, sal: 8 },
  { id: 'claude-haiku-5-5', prov: 'anthropic', ent: 0.1, sal: 0.5 },
  { id: 'claude-sonnet-5-5', prov: 'anthropic', ent: 2, sal: 10 },
] as const

async function autorizado(token: string) {
  if (!token || token.length < 32) return false
  const { data } = await getServiceClient().from('trazas').select('detalle,created_at').eq('entidad', 'prueba_modelos').eq('evento', 'token').order('created_at', { ascending: false }).limit(1).maybeSingle()
  return !!data && (data.detalle as { token?: string }).token === token && Date.now() - new Date(data.created_at).getTime() < 3 * 3600e3
}

const partir = (d: string) => { const m = String(d).match(/^WhatsApp:\s*([\s\S]*?)\s*->\s*Arqui:\s*([\s\S]*)$/); return m ? { lead: m[1].trim(), agente: m[2].trim() } : null }

async function llamar(m: (typeof MODELOS)[number], system: string, mensajes: { role: 'user' | 'assistant'; content: string }[]) {
  const t0 = Date.now()
  if (m.prov === 'openai') {
    const r = await fetch('https://api.openai.com/v1/chat/completions', { method: 'POST', headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ model: m.id, max_tokens: 1500, response_format: { type: 'json_object' }, messages: [{ role: 'system', content: system }, ...mensajes] }), signal: AbortSignal.timeout(90000) })
    const j = await r.json()
    if (!r.ok) return { error: j.error?.message || `HTTP ${r.status}`, ms: Date.now() - t0 }
    const u = j.usage || {}
    return { texto: String(j.choices?.[0]?.message?.content || ''), ms: Date.now() - t0, usd: ((u.prompt_tokens || 0) * m.ent + (u.completion_tokens || 0) * m.sal) / 1e6 }
  }
  const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'x-api-key': process.env.ANTHROPIC_API_KEY || '', 'anthropic-version': '2023-06-01', 'content-type': 'application/json' }, body: JSON.stringify({ model: m.id, max_tokens: 2000, output_config: { effort: 'low' }, system, messages: mensajes }), signal: AbortSignal.timeout(90000) })
  const j = await r.json()
  if (!r.ok) return { error: j.error?.message || `HTTP ${r.status}`, ms: Date.now() - t0 }
  const texto = (j.content || []).filter((b: { type: string }) => b.type === 'text').map((b: { text: string }) => b.text).join('')
  const u = j.usage || {}
  return { texto, ms: Date.now() - t0, usd: ((u.input_tokens || 0) * m.ent + (u.output_tokens || 0) * m.sal) / 1e6 }
}

export async function POST(request: NextRequest) {
  const b = await request.json().catch(() => ({}))
  if (!(await autorizado(String(b.token || '')))) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const db = getServiceClient()
  if (b.accion === 'casos') {
    // Últimos 7 días: un caso por cada mensaje del cliente que el agente respondió, con todo el historial previo de esa conversación.
    const { data: acts } = await db.from('lead_activities').select('lead_id,description,created_at').eq('type', 'mensaje').gte('created_at', new Date(Date.now() - 7 * 86400e3).toISOString()).order('created_at').limit(400)
    const porLead = new Map<string, { lead: string; agente: string; at: string }[]>()
    for (const a of acts || []) { const p = partir(a.description); if (p && a.lead_id) porLead.set(a.lead_id, [...(porLead.get(a.lead_id) || []), { ...p, at: a.created_at }]) }
    const casos: Record<string, unknown>[] = []
    for (const [leadId, turnos] of porLead) {
      const { data: l } = await db.from('leads').select('nombre,telefono').eq('id', leadId).maybeSingle()
      if (!l?.telefono) continue
      for (let i = 0; i < turnos.length && casos.length < 40; i++) {
        const previos = turnos.slice(Math.max(0, i - 8), i).flatMap((t) => [{ role: 'user', content: t.lead }, { role: 'assistant', content: t.agente }])
        casos.push({ lead_id: leadId, nombre: l.nombre, telefono: l.telefono, at: turnos[i].at, historial: previos, mensaje: turnos[i].lead, respuesta_real: turnos[i].agente })
      }
    }
    await db.from('trazas').delete().eq('entidad', 'prueba_modelos').in('evento', ['caso', 'salida'])
    for (const [i, c] of casos.entries()) await db.from('trazas').insert({ entidad: 'prueba_modelos', entidad_id: String(i), evento: 'caso', actor: 'sistema', detalle: c })
    return NextResponse.json({ casos: casos.length })
  }
  if (b.accion === 'correr') {
    if (b.limpiar) await db.from('trazas').delete().eq('entidad', 'prueba_modelos').in('evento', ['salida', 'juicio'])
    const { data: filas } = await db.from('trazas').select('entidad_id,detalle').eq('entidad', 'prueba_modelos').eq('evento', 'caso')
    const casos = (filas || []).map((f) => ({ ...(f.detalle as Record<string, any>), i: Number(f.entidad_id) }) as Record<string, any>).filter((c) => c.i >= Number(b.desde || 0) && c.i < Number(b.hasta || 999)).sort((a, z) => a.i - z.i)
    let hechos = 0
    for (const c of casos) {
      const hist = await historialSeguimiento(c.telefono).catch(() => null)
      const ctx = await contextoAgente({ seguimiento: hist?.texto || null, sinProtocolo: true })
      const fecha = new Date(c.at).toLocaleString('es-EC', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'America/Guayaquil' })
      const system = PROMPT_AGENTE.replace('{{FECHA}}', fecha).replace('{{DATOS_CRM}}', ctx.instrucciones + '\n\nPRUEBA (sin herramientas): si necesitarías una herramienta, nómbrala en "tool_consultada". «Consultar Calendario» devolvería libres: miércoles 28 de octubre 10:00 y 16:00, jueves 29 de octubre 10:00 y 16:00.')
      const mensajes = [...c.historial, { role: 'user', content: c.mensaje }] as { role: 'user' | 'assistant'; content: string }[]
      const salidas = await Promise.all(MODELOS.map((m) => llamar(m, system, mensajes).then((r) => ({ modelo: m.id, ...r }))))
      // Lo que el agente vio del CRM (sin el catálogo), para que los jueces no marquen como «inventado» un dato que sí estaba en la ficha.
      const datos = (hist?.texto || '').slice(0, 2500)
      await db.from('trazas').insert({ entidad: 'prueba_modelos', entidad_id: String(c.i), evento: 'salida', actor: 'sistema', detalle: { salidas, datos } })
      hechos++
    }
    return NextResponse.json({ hechos })
  }
  if (b.accion === 'juzgar') {
    if (b.limpiar) await db.from('trazas').delete().eq('entidad', 'prueba_modelos').eq('evento', 'juicio')
    // Segundo juez, de otra familia (Claude Opus 5.5), para no depender de un juez de OpenAI. Incluye la respuesta REAL que dio el agente actual.
    const { data } = await db.from('trazas').select('entidad_id,evento,detalle').eq('entidad', 'prueba_modelos').in('evento', ['caso', 'salida']).limit(500)
    const casos = new Map<number, any>(), sal = new Map<number, any[]>(), datosDe = new Map<number, string>()
    for (const f of data || []) { const i = Number(f.entidad_id); if (f.evento === 'caso') casos.set(i, f.detalle); else if (f.evento === 'salida') { sal.set(i, (f.detalle as any).salidas); datosDe.set(i, (f.detalle as any).datos || '') } }
    const ids = [...casos.keys()].filter((i) => i >= Number(b.desde || 0) && i < Number(b.hasta || 999)).sort((x, y) => x - y)
    const parse = (t: string) => { try { return JSON.parse(String(t).replace(/^```(json)?|```$/g, '').trim()) } catch { const m = String(t).match(/\{[\s\S]*\}/); try { return m ? JSON.parse(m[0]) : null } catch { return null } } }
    let hechos = 0
    for (const i of ids) {
      const c = casos.get(i); const ss = sal.get(i) || []
      const textos: Record<string, string> = { actual: String(c.respuesta_real || '').replace(/^\{[\s\S]*"respuesta_lead":\s*"([\s\S]*?)"[\s\S]*$/, '$1') }
      for (const x of ss) { const j = x.error ? null : parse(x.texto); textos[x.modelo] = j?.respuesta_lead || '[sin respuesta válida]' }
      const nombres = Object.keys(textos).sort(() => Math.random() - 0.5)
      const contexto = [...(c.historial || []).map((h: any) => `${h.role === 'user' ? 'CLIENTE' : 'AGENTE'}: ${h.content}`), `CLIENTE: ${c.mensaje}`].join('\n').slice(-3500)
      const prompt = `Eres auditor de calidad de un asistente de WhatsApp de una constructora en Quito (321). Lo correcto: responder primero lo que el cliente pregunta; como mucho una pregunta; no pedir datos ya dados en la conversación; no inventar precios, contactos, empresas ni casos; 321 sí hace construcción con contenedores y convencional, diseño y remodelación (nunca derivar a terceros); agendar solo cuando el cliente elige un horario y respetar exactamente esa hora; nunca «quedo atento»; si pide que lo llamen, avisar a Byron; ante una respuesta automática de una empresa, solo una línea; ante un «gracias» u «ok», una línea cálida sin preguntas. Ten en cuenta que puede faltar historial previo: si el dato no aparece en la conversación mostrada, preguntarlo NO es un error.

DATOS DEL CRM QUE EL ASISTENTE VIO (un dato que aparece aquí NO es inventado):
${datosDe.get(i) || '(ninguno)'}

CONVERSACIÓN:
${contexto}

RESPUESTAS:
${nombres.map((n, k) => `[${k + 1}] ${textos[n]}`).join('\n')}

Califica cada respuesta de 0 a 10 y su error principal (vacío si no tiene). Devuelve SOLO JSON: {"1":{"nota":0,"error":""},...}`
      // Dos jueces de familias distintas: Claude Opus 5.5 y gpt-4.1.
      const [ra, ro] = await Promise.all([
        fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'x-api-key': process.env.ANTHROPIC_API_KEY || '', 'anthropic-version': '2023-06-01', 'content-type': 'application/json' }, body: JSON.stringify({ model: 'claude-opus-5-5', max_tokens: 4000, output_config: { effort: 'low' }, messages: [{ role: 'user', content: prompt }] }), signal: AbortSignal.timeout(200000) }).then((x) => x.json()).catch((e) => ({ error: { message: String(e) } })),
        fetch('https://api.openai.com/v1/chat/completions', { method: 'POST', headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ model: 'gpt-4.1', response_format: { type: 'json_object' }, messages: [{ role: 'user', content: prompt }] }), signal: AbortSignal.timeout(120000) }).then((x) => x.json()),
      ])
      const va = parse((ra.content || []).filter((x: any) => x.type === 'text').map((x: any) => x.text).join('')) || {}
      const vo = parse(ro.choices?.[0]?.message?.content || '{}') || {}
      const juicio: Record<string, unknown> = {}, juicio_gpt: Record<string, unknown> = {}
      nombres.forEach((n, k) => { juicio[n] = va[String(k + 1)] || null; juicio_gpt[n] = vo[String(k + 1)] || null })
      const ua = ra.usage || {}, uo = ro.usage || {}
      const usd = ((ua.input_tokens || 0) * 4 + (ua.output_tokens || 0) * 20 + (uo.prompt_tokens || 0) * 2 + (uo.completion_tokens || 0) * 8) / 1e6
      await db.from('trazas').insert({ entidad: 'prueba_modelos', entidad_id: String(i), evento: 'juicio', actor: 'sistema', detalle: { juicio, juicio_gpt, textos, usd, error_opus: ra.error?.message || (ra.stop_reason && ra.stop_reason !== 'end_turn' ? ra.stop_reason : null) } })
      hechos++
    }
    return NextResponse.json({ hechos })
  }
  if (b.accion === 'resultado') {
    const { data } = await db.from('trazas').select('entidad_id,evento,detalle').eq('entidad', 'prueba_modelos').in('evento', ['caso', 'salida', 'juicio']).limit(800)
    return NextResponse.json({ filas: data })
  }
  return NextResponse.json({ error: 'acción inválida' }, { status: 400 })
}
