// Devuelve a Meta lo que pasó DESPUÉS del clic en un anuncio a WhatsApp, para que el sistema de anuncios aprenda
// de quién compra y no solo de quién chatea (Conversions API para mensajes de negocio).
// Guía oficial: https://developers.facebook.com/docs/marketing-api/conversions-api/business-messaging
//
// Cómo funciona:
// 1. El lead que llega desde un anuncio trae el `ctwa_clid` (id del clic) en el primer mensaje. Se guarda en el lead.
// 2. Cada etapa se manda una sola vez (Meta no elimina duplicados en esta API): `meta_eventos.clave` es única.
//    · LeadSubmitted: el lead quedó registrado en el CRM.
//    · QualifiedLead: llegó a calificado o más (calificado, cotizado, videollamada, negociación, ganado).
//    · Purchase: cada cobro pagado del lead (su monto) o, si cerró sin cobro registrado, el monto cerrado.
// 3. El evento va al dataset ligado al WhatsApp Business por el que entró (321 o AiUDA). El id del dataset se pide a
//    Meta con el id del WhatsApp Business (`INMO_WA_WABA_ID`, `ACADEMY_WA_WABA_ID`): no se escribe en el código.
// Si falta la migración 105, el token o el WhatsApp Business, no hace nada y no rompe nada.
import { getServiceClient } from './supabase'

export type CanalWa = 'inmo' | 'aiuda'
export type EventoWa = 'LeadSubmitted' | 'QualifiedLead' | 'Purchase'

const GRAPH = 'https://graph.facebook.com/v22.0'
const ETAPAS_CALIFICADAS = ['calificado', 'cotizado', 'videollamada', 'negociacion', 'cerrado_ganado']
const MAX_INTENTOS = 3

const wabaDe = (canal: CanalWa) => (canal === 'aiuda' ? process.env.ACADEMY_WA_WABA_ID : process.env.INMO_WA_WABA_ID) || null

/** Normaliza el id de clic que manda Meta en `referral.ctwa_clid`. Si no parece uno, null. */
export function normalizarCtwa(clid: unknown, at?: unknown, canal?: unknown): { ctwa_clid: string; ctwa_at: string; ctwa_canal: CanalWa } | null {
  const c = String(clid ?? '').trim()
  if (c.length < 10 || c.length > 500 || /\s/.test(c)) return null
  const f = at ? new Date(String(at)) : new Date()
  return { ctwa_clid: c, ctwa_at: (isNaN(f.getTime()) ? new Date() : f).toISOString(), ctwa_canal: canal === 'aiuda' ? 'aiuda' : 'inmo' }
}

/** Guarda el clic MÁS RECIENTE del lead (Meta atribuye al último clic). Sin la migración 105 falla en silencio. */
export async function guardarCtwa(leadId: string, ctwa: ReturnType<typeof normalizarCtwa>) {
  if (!ctwa || !leadId) return
  try {
    const { error } = await getServiceClient().from('leads').update(ctwa).eq('id', leadId)
    if (error) console.warn('[ctwa] no se guardó:', error.message)
  } catch (e) { console.warn('[ctwa]', e instanceof Error ? e.message : e) }
}

const datasets = new Map<string, string | null>()
/** Dataset de Meta ligado al WhatsApp Business. Meta devuelve el existente (o lo crea) con POST /{waba}/dataset. */
async function datasetDe(canal: CanalWa): Promise<string | null> {
  const waba = wabaDe(canal), token = process.env.META_PAGE_ACCESS_TOKEN
  if (!waba || !token) return null
  if (datasets.has(waba)) return datasets.get(waba) ?? null
  try {
    const r = await fetch(`${GRAPH}/${waba}/dataset`, { headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(8000) })
    const d = await r.json() as { data?: { id: string }[]; id?: string }
    const id = d.data?.[0]?.id || d.id || null
    datasets.set(waba, id)
    return id
  } catch { return null }
}

type Pendiente = { lead_id: string; evento: EventoWa; clave: string; canal: CanalWa; ctwa_clid: string; valor: number | null; event_time: number }

async function enviar(p: Pendiente): Promise<{ ok: boolean; respuesta: string; dataset: string | null }> {
  const dataset = await datasetDe(p.canal), token = process.env.META_PAGE_ACCESS_TOKEN, waba = wabaDe(p.canal)
  if (!dataset || !token || !waba) return { ok: false, respuesta: 'Sin dataset, token o WhatsApp Business configurado', dataset }
  const body = {
    data: [{
      event_name: p.evento, event_time: p.event_time, action_source: 'business_messaging', messaging_channel: 'whatsapp',
      user_data: { whatsapp_business_account_id: waba, ctwa_clid: p.ctwa_clid },
      ...(p.valor != null ? { custom_data: { currency: 'USD', value: p.valor } } : {}),
    }],
    partner_agent: 'crm-321',
    ...(process.env.META_TEST_EVENT_CODE ? { test_event_code: process.env.META_TEST_EVENT_CODE } : {}),
  }
  try {
    const r = await fetch(`${GRAPH}/${dataset}/events`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(body), signal: AbortSignal.timeout(10000),
    })
    const txt = (await r.text()).slice(0, 500)
    return { ok: r.ok, respuesta: txt, dataset }
  } catch (e) { return { ok: false, respuesta: e instanceof Error ? e.message : 'error', dataset } }
}

type LeadCtwa = { id: string; stage: string; monto_cerrado: number | null; ctwa_clid: string; ctwa_at: string | null; ctwa_canal: string | null; created_at: string; es_prueba: boolean | null }
type Cobro = { id: string; lead_id: string; monto: number; pagado_at: string | null; estado: string }

const seg = (iso: string | null | undefined) => Math.floor((iso ? new Date(iso).getTime() : Date.now()) / 1000)

/** Lo que cada lead debería haberle contado a Meta. Puro: se prueba sin base ni red. */
export function eventosEsperados(l: LeadCtwa, cobros: Cobro[]): Pendiente[] {
  if (l.es_prueba || !l.ctwa_clid) return []
  const canal: CanalWa = l.ctwa_canal === 'aiuda' ? 'aiuda' : 'inmo'
  const base = { lead_id: l.id, canal, ctwa_clid: l.ctwa_clid }
  // Un evento no puede ser anterior al clic: Meta lo descarta.
  const tras = (t: number) => Math.max(t, seg(l.ctwa_at))
  const ahora = seg(null)
  const out: Pendiente[] = [{ ...base, evento: 'LeadSubmitted', clave: `lead-${l.id}`, valor: null, event_time: tras(seg(l.ctwa_at)) }]
  if (ETAPAS_CALIFICADAS.includes(l.stage)) out.push({ ...base, evento: 'QualifiedLead', clave: `cal-${l.id}`, valor: null, event_time: tras(ahora) })
  const pagados = cobros.filter((c) => c.lead_id === l.id && c.estado === 'pagado' && Number(c.monto) > 0)
  for (const c of pagados) out.push({ ...base, evento: 'Purchase', clave: `cobro-${c.id}`, valor: Number(c.monto), event_time: tras(seg(c.pagado_at)) })
  if (!pagados.length && l.stage === 'cerrado_ganado' && Number(l.monto_cerrado) > 0) {
    out.push({ ...base, evento: 'Purchase', clave: `venta-${l.id}`, valor: Number(l.monto_cerrado), event_time: tras(ahora) })
  }
  return out
}

/** Manda a Meta lo que falta. Con `leadId` revisa solo ese lead (se llama al llegar un mensaje o un pago);
 *  sin él revisa los leads con clic de los últimos 60 días (cron diario). Escribe en lote, nunca fila por fila en bucle. */
export async function sincronizarEventosWhatsapp(opc: { leadId?: string } = {}) {
  const db = getServiceClient()
  let q = db.from('leads').select('id,stage,monto_cerrado,ctwa_clid,ctwa_at,ctwa_canal,created_at,es_prueba').not('ctwa_clid', 'is', null)
  q = opc.leadId ? q.eq('id', opc.leadId) : q.gte('ctwa_at', new Date(Date.now() - 60 * 86400000).toISOString()).limit(500)
  const { data: leads, error } = await q
  if (error) return { ok: false, error: error.message }
  if (!leads?.length) return { ok: true, revisados: 0, enviados: 0, fallidos: 0 }
  const ids = leads.map((l) => l.id)
  const [{ data: cobros }, { data: hechos }] = await Promise.all([
    db.from('cobros').select('id,lead_id,monto,pagado_at,estado').in('lead_id', ids).eq('estado', 'pagado'),
    db.from('meta_eventos').select('clave,enviado,intentos').in('lead_id', ids),
  ])
  const ya = new Map((hechos || []).map((h) => [h.clave as string, h as { enviado: boolean; intentos: number }]))
  const pendientes = (leads as LeadCtwa[]).flatMap((l) => eventosEsperados(l, (cobros || []) as Cobro[]))
    .filter((p) => { const h = ya.get(p.clave); return !h || (!h.enviado && h.intentos < MAX_INTENTOS) })
  const filas = []
  for (const p of pendientes.slice(0, 100)) {
    const r = await enviar(p)
    filas.push({
      lead_id: p.lead_id, evento: p.evento, clave: p.clave, canal: p.canal, dataset_id: r.dataset, ctwa_clid: p.ctwa_clid, valor: p.valor,
      // Sin dataset (falta permiso sobre ese WhatsApp Business) no gasta intentos: sale solo cuando se dé el permiso.
      enviado: r.ok, intentos: (ya.get(p.clave)?.intentos || 0) + (r.dataset ? 1 : 0), respuesta: r.respuesta, actualizado_at: new Date().toISOString(),
    })
  }
  if (filas.length) {
    const { error: e2 } = await db.from('meta_eventos').upsert(filas, { onConflict: 'clave' })
    if (e2) return { ok: false, error: e2.message }
  }
  return { ok: true, revisados: leads.length, enviados: filas.filter((f) => f.enviado).length, fallidos: filas.filter((f) => !f.enviado).length }
}
