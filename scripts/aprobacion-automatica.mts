// Pone la aprobación de las marcas en automática o manual (Byron, 2026-11-16: «sí, sin aprobación») y corre una vez aprobarSolas.
// Uso: npx tsx scripts/aprobacion-automatica.mts [--manual] [--aplicar]   (sin --aplicar solo muestra)
import fs from 'fs'
for (const l of fs.readFileSync('.env.local', 'utf8').split(/\r?\n/)) { const i = l.indexOf('='); if (i > 0 && !l.startsWith('#')) process.env[l.slice(0, i)] ??= l.slice(i + 1).replace(/^"|"$/g, '') }
const { createClient } = await import('@supabase/supabase-js')
const { aprobarSolas } = await import('../src/lib/marketing/produccion-continua.ts')
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
const aplicar = process.argv.includes('--aplicar'), valor = process.argv.includes('--manual') ? 'manual' : 'automatica'
const { data: marcas, error } = await db.from('estudio_biblioteca').select('id,nombre,contenido').eq('tipo', 'marca')
if (error) throw error
for (const m of marcas || []) {
  const c = m.contenido as any
  if (!c?.produccion) continue
  console.log(m.nombre, c.cuenta, ':', c.produccion.aprobacion || 'manual', '→', valor)
  if (aplicar) {
    const { error: e } = await db.from('estudio_biblioteca').update({ contenido: { ...c, produccion: { ...c.produccion, aprobacion: valor } } }).eq('id', m.id)
    if (e) console.log('  error', e.message)
    await new Promise((r) => setTimeout(r, 800))
  }
}
if (aplicar) console.log('aprobarSolas:', JSON.stringify(await aprobarSolas(db)))
else console.log('Simulacro: no se escribió nada (usa --aplicar).')
