// Guarda en el radar los anuncios que trae la Biblioteca de anuncios de Meta (búsqueda diaria por los pilares de cada marca).
// La API de la app no ve anuncios comerciales fuera de la UE; la búsqueda la hace el conector oficial de Meta Ads y deja aquí un JSON:
// [{ marca, pilar, termino, pais, activo, ads: [{ id, page_id, page_name, ad_creative_link_title, ad_creative_bodies?, ad_delivery_start_time, ad_snapshot_url, publisher_platforms? }] }]
// Uso: npx tsx --env-file=../../../.env.local scripts/radar-anuncios-guardar.mts archivo.json
import { readFileSync } from 'node:fs'
import { createClient } from '@supabase/supabase-js'

type Ad = { id: string; page_id?: string | number; page_name?: string; ad_creative_link_title?: string; ad_creative_bodies?: string[]; ad_delivery_start_time?: number | string; ad_snapshot_url?: string; publisher_platforms?: string[] }
const lotes = JSON.parse(readFileSync(process.argv[2], 'utf8')) as { marca: string; pilar?: string; termino?: string; pais?: string; activo?: boolean; ads: Ad[] }[]
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
const fecha = (x?: number | string) => (x == null ? null : new Date(typeof x === 'number' ? x * 1000 : x).toISOString())
const filas = new Map<string, Record<string, unknown>>()
for (const l of lotes) for (const a of l.ads || []) filas.set(String(a.id), {
  ad_id: String(a.id), marca: l.marca, pilar: l.pilar || null, termino: l.termino || null, pais: l.pais || null, page_id: a.page_id != null ? String(a.page_id) : null,
  page_name: a.page_name || null, titulo: (a.ad_creative_link_title || '').trim() || null, cuerpo: (a.ad_creative_bodies || []).join('\n').trim().slice(0, 2000) || null,
  inicio: fecha(a.ad_delivery_start_time), activo: l.activo ?? true, snapshot_url: a.ad_snapshot_url || null, plataformas: a.publisher_platforms || null,
  visto_at: new Date().toISOString(), empresa_id: '00000000-0000-0000-0000-000000000321',
})
const { error } = await db.from('radar_anuncios').upsert([...filas.values()], { onConflict: 'ad_id' })   // una sola escritura (regla H)
console.log(error ? `error: ${error.message}` : `${filas.size} anuncios guardados`)
