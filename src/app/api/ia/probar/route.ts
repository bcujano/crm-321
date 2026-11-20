// TEMPORAL (19-nov): prueba de la presentación como asistente IA en el primer mensaje, con primeros mensajes reales por marca.
// No envía nada ni toca fichas. Acceso: token de un solo uso en `trazas` (entidad «prueba_ia», evento «token»), 3 horas. Se borra al terminar.
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { chatIA } from '@/lib/ia-chat'
import { INSTRUCCIONES, leerSalida } from '@/lib/setter-redes'
import { PROMPT_AGENTE } from '@/lib/agente-prompt'
import { instruccionesAiuda, leerSalidaAiuda } from '@/lib/aiuda/agente-reglas'
import { marcasRedes, mensajesIA } from '@/lib/redes-respuestas'
import { DICE_IA, conFirmaIA, instruccionPresentacionIA } from '@/lib/aviso-ia'
import { EMPRESA } from '@/lib/empresa'

export const maxDuration = 300

async function autorizado(token: string) {
  if (!token || token.length < 32) return false
  const { data } = await getServiceClient().from('trazas').select('detalle,created_at').eq('entidad', 'prueba_ia').eq('evento', 'token').order('created_at', { ascending: false }).limit(1).maybeSingle()
  return !!data && (data.detalle as { token?: string }).token === token && Date.now() - new Date(data.created_at).getTime() < 3 * 3600e3
}
const partir = (d: string) => { const m = String(d).match(/^WhatsApp:\s*([\s\S]*?)\s*->\s*Arqui:\s*([\s\S]*)$/); return m ? { lead: m[1].trim(), agente: m[2].trim() } : null }
const fecha = () => new Intl.DateTimeFormat('es-EC', { timeZone: 'America/Guayaquil', dateStyle: 'full', timeStyle: 'short' }).format(new Date())
const respuestaDe = (t: string) => { try { const j = JSON.parse(t); return String(j.respuesta_lead ?? j.respuesta ?? t) } catch { return t } }

export async function POST(request: NextRequest) {
  const b = await request.json().catch(() => ({}))
  if (!(await autorizado(String(b.token || '')))) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const db = getServiceClient()
  const casos: { marca: string; agente: string; cliente: string; system: string; json: boolean; nivel: 'rapido' | 'capaz'; leer?: (t: string) => string; mensajes?: { role: string; content: string }[] }[] = []

  // 321 por WhatsApp: el primer mensaje real de 3 conversaciones recientes.
  const { data: acts } = await db.from('lead_activities').select('lead_id,description').eq('type', 'mensaje').like('description', 'WhatsApp:%->%Arqui:%').gte('created_at', new Date(Date.now() - 30 * 86400e3).toISOString()).order('created_at').limit(500)
  const primeros = new Map<string, string>()
  for (const a of acts || []) { const p = partir(a.description); if (p && a.lead_id && !primeros.has(a.lead_id) && p.lead.length > 3) primeros.set(a.lead_id, p.lead) }
  for (const t of [...primeros.values()].slice(-3)) casos.push({ marca: '321', agente: 'WhatsApp 321', cliente: t, system: `${PROMPT_AGENTE}\n\nFECHA (Quito): ${fecha()}\n\n${instruccionPresentacionIA(EMPRESA.marca)}`, json: false, nivel: 'capaz', leer: respuestaDe })

  // 321 setter de Instagram: el primer privado real de 3 personas.
  const { data: dm } = await db.from('lead_activities').select('lead_id,metadata,created_at').eq('metadata->>origen', 'redes_dm').eq('metadata->>rol', 'cliente').order('created_at').limit(300)
  const primerosDm = new Map<string, string>()
  for (const a of dm || []) { const t = String((a.metadata as { texto?: string })?.texto || ''); if (a.lead_id && t && !primerosDm.has(a.lead_id)) primerosDm.set(a.lead_id, t) }
  for (const t of [...primerosDm.values()].slice(-3)) casos.push({ marca: '321', agente: 'Setter Instagram', cliente: t, system: `${INSTRUCCIONES}\n\nFECHA (Quito): ${fecha()}\n\nDATOS DEL SISTEMA: (prueba: sin catálogo ni horarios)\n\n${instruccionPresentacionIA(EMPRESA.marca)} (Aquí la respuesta va dentro del campo "respuesta" del JSON.)`, json: true, nivel: 'capaz', leer: (x) => leerSalida(x).respuesta })

  // AiUDA por WhatsApp: el primer mensaje real de 3 personas.
  const { data: ai } = await db.from('academy_actividades').select('lead_id,description,created_at').eq('type', 'mensaje_in').order('created_at').limit(300)
  const primerosAi = new Map<string, string>()
  for (const a of ai || []) { const t = String(a.description || '').replace(/^[^:]{0,40}:\s*/, ''); if (a.lead_id && t.length > 3 && !t.startsWith('[') && !primerosAi.has(a.lead_id)) primerosAi.set(a.lead_id, t) }
  for (const t of [...primerosAi.values()].slice(-3)) casos.push({ marca: 'AiUDA', agente: 'WhatsApp AiUDA', cliente: t, system: `${instruccionesAiuda('AiUDA', 'Byron')}\n\nDATOS DEL SISTEMA: (prueba: sin catálogo ni horarios)\n\n${instruccionPresentacionIA('AiUDA')}`, json: true, nivel: 'capaz', leer: (x) => leerSalidaAiuda(x).respuesta })

  // Agente de redes por marca (comentarios reales): Byron y las demás que tengan.
  const marcas = await marcasRedes(db, 0)
  const { data: tr } = await db.from('trazas').select('entidad_id,detalle,created_at').eq('entidad', 'redes').eq('evento', 'respuesta').order('created_at', { ascending: false }).limit(300)
  for (const m of marcas) {
    const textos = [...new Set((tr || []).filter((x) => x.entidad_id === m.id).map((x) => String((x.detalle as { texto?: string })?.texto || '')).filter((t) => t.length > 3))].slice(0, 3)
    for (const t of textos) {
      const { mensajes } = mensajesIA(m, { canal: 'IG_CMT', texto: t, nombre: 'persona', publicacion: '' }, marcas.filter((o) => o.id !== m.id))
      casos.push({ marca: m.nombre, agente: 'Redes (comentario)', cliente: t, system: '', json: false, nivel: 'rapido', mensajes: [...mensajes, { role: 'system', content: instruccionPresentacionIA(m.nombre) }] })
    }
  }

  const salida = []
  let costo = 0
  for (const c of casos) {
    try {
      const r = await chatIA({ modulo: 'prueba_claude', nivel: c.nivel, json: c.json, maxTokens: 700, system: c.system || undefined, mensajes: c.mensajes || [{ role: 'user', content: c.cliente.slice(0, 1000) }], extra: { accion: 'presentacion_ia' } })
      costo += r.costo
      const crudo = c.leer ? c.leer(r.texto) : r.texto
      const texto = c.agente.startsWith('Redes') ? conFirmaIA(crudo, c.marca) : crudo
      salida.push({ marca: c.marca, agente: c.agente, cliente: c.cliente.slice(0, 300), respuesta: texto, dice_ia: DICE_IA.test(texto), proveedor: r.proveedor, modelo: r.modelo })
    } catch (e) { salida.push({ marca: c.marca, agente: c.agente, cliente: c.cliente.slice(0, 300), error: (e as Error).message }) }
  }
  return NextResponse.json({ casos: salida.length, costo_usd: Number(costo.toFixed(4)), salida })
}
