// Mide y GUARDA las métricas de cada pieza ahora (lo mismo que el cron /api/cron/metricas). Escribe en lote.
//   npx tsx scripts/medir-piezas.mts
import fs from 'fs'
for (const l of fs.readFileSync(fs.existsSync('.env.local') ? '.env.local' : 'C:/dev/crm-321/.env.local', 'utf8').split(/\r?\n/)) { const i = l.indexOf('='); if (i > 0 && !l.startsWith('#')) process.env[l.slice(0, i)] ??= l.slice(i + 1).replace(/^"|"$/g, '') }
const { createClient } = await import('@supabase/supabase-js')
const { medirYGuardar } = await import('../src/lib/marketing/metricas-piezas.ts')
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
console.log(JSON.stringify(await medirYGuardar(db)))
const { count } = await db.from('metricas_piezas').select('media_id', { count: 'exact', head: true })
const { count: conPieza } = await db.from('metricas_piezas').select('media_id', { count: 'exact', head: true }).not('pieza_id', 'is', null)
const { count: dia } = await db.from('metricas_piezas_dia').select('media_id', { count: 'exact', head: true })
console.log(`guardadas: ${count} · ligadas a una pieza del CRM: ${conPieza} · filas del día: ${dia}`)
