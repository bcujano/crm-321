// TEMPORAL (19-nov): prueba del paso a Claude con conversaciones reales, sin enviar nada a nadie ni tocar fichas.
// Acceso: token de un solo uso en `trazas` (entidad «prueba_ia», evento «token»), vence en 3 horas. Se borra al terminar la prueba.
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { chatIA } from '@/lib/ia-chat'
import { INSTRUCCIONES, leerSalida } from '@/lib/setter-redes'
import { PROMPT_AGENTE } from '@/lib/agente-prompt'
import { instruccionesAiuda, leerSalidaAiuda } from '@/lib/aiuda/agente-reglas'

export const maxDuration = 300

async function autorizado(token: string) {
  if (!token || token.length < 32) return false
  const { data } = await getServiceClient().from('trazas').select('detalle,created_at').eq('entidad', 'prueba_ia').eq('evento', 'token').order('created_at', { ascending: false }).limit(1).maybeSingle()
  return !!data && (data.detalle as { token?: string }).token === token && Date.now() - new Date(data.created_at).getTime() < 3 * 3600e3
}

const partir = (d: string) => { const m = String(d).match(/^WhatsApp:\s*([\s\S]*?)\s*->\s*Arqui:\s*([\s\S]*)$/); return m ? { lead: m[1].trim(), agente: m[2].trim() } : null }
const fecha = () => new Intl.DateTimeFormat('es-EC', { timeZone: 'America/Guayaquil', dateStyle: 'full', timeStyle: 'short' }).format(new Date())

async function medir<T>(f: () => Promise<T>) { const t0 = Date.now(); try { return { ...(await f()), ms: Date.now() - t0 } } catch (e) { return { error: (e as Error).message, ms: Date.now() - t0 } } }

export async function POST(request: NextRequest) {
  const b = await request.json().catch(() => ({}))
  if (!(await autorizado(String(b.token || '')))) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const db = getServiceClient()
  const n = Math.min(Number(b.n) || 3, 6)
  const solo = typeof b.solo === 'string' ? b.solo : null
  const salida: Record<string, unknown>[] = []

  // 1. Agente de WhatsApp de 321 (hoy en n8n): el mismo prompt, con conversaciones reales de los últimos 10 días.
  const { data: acts } = await db.from('lead_activities').select('lead_id,description,created_at').eq('type', 'mensaje').gte('created_at', new Date(Date.now() - 10 * 86400e3).toISOString()).order('created_at').limit(400)
  const porLead = new Map<string, { lead: string; agente: string }[]>()
  for (const a of acts || []) { const p = partir(a.description); if (p && a.lead_id) porLead.set(a.lead_id, [...(porLead.get(a.lead_id) || []), p]) }
  for (const [, turnos] of (solo && solo !== 'whatsapp_321' ? [] : [...porLead].slice(-n))) {
    const ult = turnos[turnos.length - 1]
    const mensajes = [...turnos.slice(-7, -1).flatMap((t) => [{ role: 'user', content: t.lead }, { role: 'assistant', content: t.agente }]), { role: 'user', content: ult.lead }]
    const r = await medir(() => chatIA({ modulo: 'prueba_claude', nivel: 'capaz', maxTokens: 700, system: `${PROMPT_AGENTE}\n\nFECHA (Quito): ${fecha()}`, mensajes, extra: { accion: 'whatsapp_321' } }))
    salida.push({ agente: 'whatsapp_321', cliente: ult.lead.slice(0, 300), real: ult.agente.slice(0, 400), claude: r })
  }

  // 2. Setter de Instagram y Facebook: conversaciones reales por privado.
  const { data: dm } = await db.from('lead_activities').select('lead_id,metadata,created_at').eq('metadata->>origen', 'redes_dm').order('created_at', { ascending: false }).limit(200)
  const porDm = new Map<string, { rol: string; texto: string }[]>()
  for (const a of (dm || []).reverse()) { const m = a.metadata as { rol?: string; texto?: string }; if (a.lead_id && m?.texto) porDm.set(a.lead_id, [...(porDm.get(a.lead_id) || []), { rol: m.rol || 'cliente', texto: m.texto }]) }
  for (const [, turnos] of (solo && solo !== 'setter_redes' ? [] : [...porDm].slice(-n))) {
    const i = turnos.map((t) => t.rol).lastIndexOf('cliente')
    if (i < 0) continue
    const mensajes = turnos.slice(Math.max(0, i - 10), i + 1).map((t) => ({ role: t.rol === 'agente' ? 'assistant' : 'user', content: t.texto }))
    const r = await medir(async () => { const x = await chatIA({ modulo: 'prueba_claude', nivel: 'capaz', json: true, maxTokens: 700, system: `${INSTRUCCIONES}\n\nFECHA (Quito): ${fecha()}\n\nDATOS DEL SISTEMA: (prueba: sin catálogo ni horarios)`, mensajes, extra: { accion: 'setter_redes' } }); return { ...x, salida: leerSalida(x.texto) } })
    salida.push({ agente: 'setter_redes', cliente: turnos[i].texto.slice(0, 300), real: turnos[i + 1]?.texto?.slice(0, 400) || null, claude: r })
  }

  // 3. AiUDA: sus instrucciones con los primeros mensajes reales de leads de AiUDA (o del setter si no hay).
  const { data: ai } = await db.from('lead_activities').select('metadata').eq('metadata->>canal', 'aiuda').eq('metadata->>direccion', 'entrada').order('created_at', { ascending: false }).limit(n)
  const textosAi = (ai || []).map((a) => String((a.metadata as { texto?: string })?.texto || '')).filter(Boolean)
  for (const t of (solo && solo !== 'aiuda' ? [] : textosAi.length ? textosAi : ['Hola, vi su anuncio. Quiero un agente de WhatsApp para mi negocio, ¿cuánto cuesta?']).slice(0, n)) {
    const r = await medir(async () => { const x = await chatIA({ modulo: 'prueba_claude', nivel: 'capaz', json: true, maxTokens: 600, system: `${instruccionesAiuda('AiUDA', 'Byron')}\n\nDATOS DEL SISTEMA: (prueba: sin catálogo ni horarios)`, mensajes: [{ role: 'user', content: t }], extra: { accion: 'aiuda_agente' } }); return { ...x, salida: leerSalidaAiuda(x.texto) } })
    salida.push({ agente: 'aiuda', cliente: t.slice(0, 300), claude: r })
  }

  // 4. Calificación: solo lee y devuelve; no cambia la ficha.
  const { data: leads } = await db.from('leads').select('id,nombre,stage,service_type,servicio_detalle,presupuesto_estimado,ubicacion_proyecto,metros_cuadrados,tiene_terreno,notas,ultimo_inbound_at,created_at').not('stage', 'in', '(cerrado_perdido,cerrado_ganado)').order('ultimo_inbound_at', { ascending: false, nullsFirst: false }).limit(n)
  for (const l of (solo && solo !== 'calificacion' ? [] : leads || [])) {
    const r = await medir(() => chatIA({ modulo: 'prueba_claude', nivel: 'rapido', json: true, maxTokens: 300, system: 'Calificas leads de una constructora en Quito. Devuelve JSON: {"temperatura":"frio|tibio|caliente","necesidad":1-5,"urgencia":1-5,"motivo":"máx 140 caracteres, basado SOLO en los datos"}. No inventes nada.', mensajes: [{ role: 'user', content: `FICHA: ${JSON.stringify({ ...l, notas: String(l.notas || '').slice(-1200) })}` }], extra: { accion: 'calificacion_ia' } }))
    salida.push({ agente: 'calificacion', cliente: l.nombre, claude: r })
  }

  const ok = salida.filter((s) => (s.claude as { proveedor?: string }).proveedor === 'anthropic')
  const costo = salida.reduce((t, s) => t + Number((s.claude as { costo?: number }).costo || 0), 0)
  return NextResponse.json({ casos: salida.length, con_claude: ok.length, costo_total_usd: Number(costo.toFixed(5)), salida })
}
