// Dirección, 4-dic: las piezas vencidas en «por aprobar» no se aprueban en bloque (saldrían todas de golpe) ni se cancelan: se reprograman a
// fechas futuras. Cada una va a una hora libre de su cuenta (fuera de ±30 min de otra pieza), como mucho 2 movidas por cuenta y día y 1 con la
// misma palabra por día. Siguen por aprobar. Las de una campaña (Black Friday) no se tocan. Uso: npx tsx scripts/reprogramar-vencidas-2026-12-04.mts [--aplicar]
import fs from 'fs'
for (const l of fs.readFileSync('.env.local', 'utf8').split(/\r?\n/)) { const i = l.indexOf('='); if (i > 0 && !l.startsWith('#')) process.env[l.slice(0, i)] ??= l.slice(i + 1).replace(/^"|"$/g, '') }
const { createClient } = await import('@supabase/supabase-js')
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
const aplicar = process.argv.includes('--aplicar')
const N: Record<string, string> = { '17841445688986577': '321', '17841412271290888': 'AiUDA', '17841401168631269': 'Byron' }
const ahora = Date.now()
const { data } = await db.from('publicaciones_programadas').select('*').eq('estado', 'por_aprobar').lt('fecha_programada', new Date(ahora).toISOString()).order('fecha_programada').limit(500)
const vencidas = ((data || []) as any[]).filter((p) => !p.parametros?.campana)
const { data: ag } = await db.from('publicaciones_programadas').select('fecha_programada,parametros').in('estado', ['por_generar', 'generando', 'por_aprobar', 'pendiente', 'publicando'])
  .gte('fecha_programada', new Date(ahora).toISOString()).lte('fecha_programada', '2026-12-17T05:00:00Z')
const ocupado = ((ag || []) as any[]).map((a) => ({ ig: a.parametros?.cuenta_ig, t: Date.parse(a.fecha_programada) }))
const HORAS = ['08:15', '11:15', '16:15', '20:15']   // Quito: entre los turnos de las tres cuentas
const dias = Array.from({ length: 11 }, (_, i) => new Date(Date.parse('2026-12-05T00:00:00Z') + i * 86400e3).toISOString().slice(0, 10))
const movidas: Record<string, number> = {}, palabraDia: Record<string, number> = {}
const plan: { p: any; a: string }[] = []
for (const p of vencidas) {
  const ig = p.parametros?.cuenta_ig, palabra = String(p.parametros?.palabra_clave || '').toUpperCase()
  let a: string | null = null
  for (const d of dias) {
    if ((movidas[`${ig}|${d}`] || 0) >= 2 || (palabra && (palabraDia[`${ig}|${d}|${palabra}`] || 0) >= 1)) continue
    for (const h of HORAS) {
      const t = Date.parse(`${d}T${h}:00-05:00`)
      if (t < ahora + 3 * 3600e3 || ocupado.some((o) => o.ig === ig && Math.abs(o.t - t) < 30 * 60e3)) continue
      a = new Date(t).toISOString(); break
    }
    if (a) { movidas[`${ig}|${d}`] = (movidas[`${ig}|${d}`] || 0) + 1; if (palabra) palabraDia[`${ig}|${d}|${palabra}`] = 1; break }
  }
  if (!a) { console.log('SIN HUECO', p.id.slice(0, 8)); continue }
  ocupado.push({ ig, t: Date.parse(a) })
  plan.push({ p, a })
}
for (const { p, a } of plan) console.log(p.id.slice(0, 8), N[p.parametros?.cuenta_ig] || '?', p.tipo, p.fecha_programada.slice(0, 16), '→', a.slice(0, 16), p.parametros?.palabra_clave || '-')
console.log('total', plan.length, 'de', vencidas.length)
if (!aplicar) process.exit(0)
fs.mkdirSync('scripts/respaldos', { recursive: true })
const archivo = `scripts/respaldos/reprogramar-vencidas-${Date.now()}.json`
fs.writeFileSync(archivo, JSON.stringify(plan.map((x) => x.p), null, 1))
console.log('respaldo:', archivo)
const hoy = new Date().toISOString()
for (let i = 0; i < plan.length; i += 10) {
  const lote = plan.slice(i, i + 10)
  for (const { p, a } of lote) await db.from('publicaciones_programadas').update({ fecha_programada: a, updated_at: hoy }).eq('id', p.id).eq('estado', 'por_aprobar')
  await db.from('publicaciones_eventos').insert(lote.map(({ p, a }) => ({ pieza_id: p.id, tipo: 'editada', actor: 'contenido (dirección, 4-dic)',
    detalle: { campo: 'fecha_programada', antes: p.fecha_programada, despues: a, motivo: 'Estaba vencida en «por aprobar»: se reprograma a una fecha futura en vez de aprobar en bloque o cancelar.' } })))
  await new Promise((r) => setTimeout(r, 800))
}
console.log('hecho')
