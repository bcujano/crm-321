// Orden 2 de dirección, paso 3 (2026-11-23): KIT en AiUDA dentro del tope del 40 % por día. Contando lo publicado, ningún día pasa del tope;
// las 5 que sobran son KIT por aprobar con la fecha vencida (20 al 22-nov): al aprobarse saldrían todas hoy y el día pasaría del tope.
// El 24-nov también pasaba del tope (6 de 14): la última KIT por aprobar de ese día se mueve igual.
// No se cancelan (ya están hechas): se mueven a horas libres del 25 al 27-nov, donde KIT tiene espacio. Siguen por aprobar.
// Uso: npx tsx scripts/kit-aiuda-tope-2026-11-23.mts [--aplicar]
import fs from 'fs'
for (const l of fs.readFileSync('.env.local', 'utf8').split(/\r?\n/)) { const i = l.indexOf('='); if (i > 0 && !l.startsWith('#')) process.env[l.slice(0, i)] ??= l.slice(i + 1).replace(/^"|"$/g, '') }
const { createClient } = await import('@supabase/supabase-js')
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
const { topeDelDia } = await import('../src/lib/marketing/cartera')
const aplicar = process.argv.includes('--aplicar')
const AI = '434a1df5-96c0-4a5d-9203-6606fbf8557f'
const dia = (iso: string) => new Date(Date.parse(iso) - 5 * 3600e3).toISOString().slice(0, 10)
// Horas libres de AiUDA (Quito), fuera de sus turnos y de lo ya programado
const huecos = ['2026-11-25T15:00:00Z', '2026-11-25T21:30:00Z', '2026-11-26T01:15:00Z', '2026-11-26T21:30:00Z', '2026-11-27T01:15:00Z', '2026-11-27T21:30:00Z', '2026-11-28T01:15:00Z']

const { data } = await db.from('publicaciones_programadas').select('*').eq('parametros->>marca_id', AI).gte('fecha_programada', '2026-11-19T05:00:00Z')
  .in('estado', ['por_generar', 'generando', 'por_aprobar', 'pendiente', 'publicado', 'publicando']).order('fecha_programada')
const filas = ((data || []) as any[]).filter((p) => !p.parametros?.campana)
const esKit = (p: any) => String(p.parametros?.palabra_clave || '').toUpperCase() === 'KIT'
const vencidas = filas.filter((p) => esKit(p) && p.estado === 'por_aprobar' && Date.parse(p.fecha_programada) < Date.now() && dia(p.fecha_programada) < '2026-11-23')
// Además, en los días que vienen (sin las vencidas), la KIT por aprobar más tarde de un día que pase del tope
for (const d of [...new Set(filas.map((p) => dia(p.fecha_programada)))].filter((d) => d >= '2026-11-23' && d < '2026-11-25')) {
  const del = filas.filter((p) => dia(p.fecha_programada) === d && !vencidas.includes(p))
  const sobran = del.filter(esKit).length - topeDelDia(del.length)
  if (sobran > 0) vencidas.push(...del.filter((p) => esKit(p) && p.estado === 'por_aprobar' && Date.parse(p.fecha_programada) > Date.now() + 3600e3).slice(-sobran))
}
const mover: { p: any; a: string }[] = []
for (const [i, p] of vencidas.entries()) {
  const a = huecos[i]; if (!a) break
  const choque = filas.find((q) => Math.abs(Date.parse(q.fecha_programada) - Date.parse(a)) < 25 * 60e3)
  if (choque) throw new Error(`choca con ${choque.id} a las ${a}`)
  mover.push({ p, a })
}
const movidas = mover.map((m) => ({ ...m.p, fecha_programada: m.a }))
const resto = filas.filter((p) => !mover.some((m) => m.p.id === p.id))
for (const d of ['2026-11-23', '2026-11-24', '2026-11-25', '2026-11-26']) {
  const del = [...resto, ...movidas].filter((p) => dia(p.fecha_programada) === d)
  const kit = del.filter(esKit).length
  console.log(d, 'piezas', del.length, 'KIT', kit, 'tope', topeDelDia(del.length), kit > topeDelDia(del.length) ? 'SOBRE EL TOPE' : 'ok')
}
for (const m of mover) console.log(m.p.id.slice(0, 8), m.p.tipo, m.p.fecha_programada.slice(0, 16), '→', m.a)
if (!aplicar) process.exit(0)
fs.mkdirSync('scripts/respaldos', { recursive: true })
const archivo = `scripts/respaldos/kit-aiuda-tope-${Date.now()}.json`
fs.writeFileSync(archivo, JSON.stringify(mover.map((m) => m.p), null, 1))
console.log('respaldo:', archivo)
const ahora = new Date().toISOString()
for (const m of mover) await db.from('publicaciones_programadas').update({ fecha_programada: m.a, updated_at: ahora }).eq('id', m.p.id).eq('estado', 'por_aprobar')
await db.from('publicaciones_eventos').insert(mover.map((m) => ({ pieza_id: m.p.id, tipo: 'editada', actor: 'contenido (orden 2, tope de KIT)',
  detalle: { campo: 'fecha_programada', antes: m.p.fecha_programada, despues: m.a, motivo: 'Tenía la fecha vencida: al aprobarse habría salido hoy con KIT sobre el 40 % del día. Se movió a un día con espacio.' } })))
console.log('hecho')
