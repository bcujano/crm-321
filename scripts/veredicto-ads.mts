// Veredicto de la prueba orgánica de los reels «ads» (memoria reels-ads-prueba-organica): cada uno contra la mediana de su cuenta
// con el semáforo del sistema (src/lib/semaforo-viral.ts). Solo lee: no publica ni toca Meta Ads.
// Uso: npx tsx --env-file=.env.local scripts/veredicto-ads.mts
import { createClient } from '@supabase/supabase-js'
import { semaforosDe } from '../src/lib/semaforo-viral'

const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
const { data } = await db.from('publicaciones_programadas').select('id,estado,fecha_programada,caption,parametros,resultado')
  .contains('parametros', { etiquetas: ['ads'] }).order('fecha_programada')
const piezas = (data || []) as { id: string; estado: string; fecha_programada: string; caption: string | null; parametros: { estilo?: string }; resultado?: { media_id?: string; platform?: string; tipo?: string }[] }[]
const ig = (p: (typeof piezas)[number]) => (p.resultado || []).find((r) => r.platform === 'instagram' && r.media_id && r.tipo !== 'story')?.media_id
const ids = piezas.map(ig).filter(Boolean) as string[]
const sem = ids.length ? await semaforosDe(ids) : {}
for (const p of piezas) {
  const m = ig(p), s = m ? sem[m] : undefined
  const titulo = (p.caption || '').split('\n')[0].replace(/^"/, '').slice(0, 60)
  if (!s) { console.log(`${p.estado.padEnd(12)} ${p.fecha_programada.slice(0, 16)} ${String(p.parametros.estilo || '').padEnd(18)} ${titulo}`); continue }
  if ('error' in s) { console.log(`ERROR ${titulo}: ${s.error}`); continue }
  const sen = s.senales.map((x) => `${x.nombre} ${x.valor}${x.unidad} vs ${x.mediana}${x.mejor ? '↑' : ''}`).join(' · ')
  console.log(`${s.color.toUpperCase().padEnd(8)} ${String(p.parametros.estilo || '').padEnd(18)} ${titulo}\n         ${s.motivo} | ${sen} | comparado con ${s.comparado_con}`)
}
