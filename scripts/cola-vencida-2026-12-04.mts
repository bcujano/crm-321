// Plan estratégico 4-dic, prioridad 0: con el motor caído (_medir, 24-nov → 4-dic) la cola de la PC quedó llena de piezas «por generar» con la
// fecha vencida y la producción continua no podía agendar nada (tope de 30 en cola). Se cancelan con motivo y respaldo: no se hicieron y su
// turno ya pasó; la producción continua vuelve a llenar los días que vienen. Las de una campaña (Black Friday) no se tocan.
// Uso: npx tsx scripts/cola-vencida-2026-12-04.mts [--aplicar]
import fs from 'fs'
for (const l of fs.readFileSync('.env.local', 'utf8').split(/\r?\n/)) { const i = l.indexOf('='); if (i > 0 && !l.startsWith('#')) process.env[l.slice(0, i)] ??= l.slice(i + 1).replace(/^"|"$/g, '') }
const { createClient } = await import('@supabase/supabase-js')
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
const aplicar = process.argv.includes('--aplicar')
const N: Record<string, string> = { '17841445688986577': '321', '17841412271290888': 'AiUDA', '17841401168631269': 'Byron' }
const { data } = await db.from('publicaciones_programadas').select('*').eq('estado', 'por_generar').lt('fecha_programada', new Date().toISOString()).limit(500)
const filas = ((data || []) as any[]).filter((p) => !p.parametros?.campana)
for (const p of filas) console.log(p.id.slice(0, 8), N[p.parametros?.cuenta_ig] || '?', p.tipo, p.fecha_programada.slice(0, 16), p.parametros?.estilo, p.parametros?.prueba_reel ? 'PRUEBA' : '')
console.log('total', filas.length)
if (!aplicar) process.exit(0)
fs.mkdirSync('scripts/respaldos', { recursive: true })
const archivo = `scripts/respaldos/cola-vencida-${Date.now()}.json`
fs.writeFileSync(archivo, JSON.stringify(filas, null, 1))
console.log('respaldo:', archivo)
const motivo = 'No se hizo a tiempo: el motor estuvo caído del 24-nov al 4-dic (falla _medir) y su turno ya pasó. La producción continua vuelve a llenar los días que vienen.'
const ahora = new Date().toISOString()
for (let i = 0; i < filas.length; i += 10) {
  const lote = filas.slice(i, i + 10)
  await db.from('publicaciones_programadas').update({ estado: 'cancelado', error_mensaje: motivo, updated_at: ahora }).in('id', lote.map((p) => p.id)).eq('estado', 'por_generar')
  await db.from('publicaciones_eventos').insert(lote.map((p) => ({ pieza_id: p.id, tipo: 'cancelada', actor: 'contenido (prioridad 0 del plan, 4-dic)', detalle: { motivo } })))
  await new Promise((r) => setTimeout(r, 800))
}
console.log('hecho')
