// Dirección general 2026-11-20 (noche): intención obligatoria, palabra solo en «captar». Guarda la intención en lo que ya está en la cola:
// - Noticias por generar → «conversar»: sin palabra, cierre con pregunta abierta (tema, llamada y palabras permitidas reescritos).
// - Lo demás por generar → «captar» (la mezcla por cuenta la decide Byron; hasta entonces sigue como estaba).
// - Ya hechas (por aprobar / pendientes) con palabra → «captar». Las que no tienen palabra quedan sin intención: no se aprueban (igual que antes).
// Escrituras de a una con pausa (regla H). Uso: npx tsx scripts/intencion-en-cola-2026-11-20.mts [--aplicar]
import fs from 'fs'
for (const l of fs.readFileSync('.env.local', 'utf8').split(/\r?\n/)) { const i = l.indexOf('='); if (i > 0 && !l.startsWith('#')) process.env[l.slice(0, i)] ??= l.slice(i + 1).replace(/^"|"$/g, '') }
const { createClient } = await import('@supabase/supabase-js')
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
const { textoIntencion } = await import('../src/lib/marketing/intencion')
const aplicar = process.argv.includes('--aplicar')

const { data, error } = await db.from('publicaciones_programadas').select('id,estado,tipo,parametros,caption').in('estado', ['por_generar', 'por_aprobar', 'pendiente']).eq('origen', 'ia')
if (error) throw error
const cambios: { id: string; estado: string; par: Record<string, unknown>; que: string }[] = []
let sinIntencion = 0
for (const p of data || []) {
  const par = { ...((p.parametros || {}) as Record<string, any>) }
  if (par.intencion) continue
  if (p.estado === 'por_generar' && par.herramienta === 'noticias') {
    par.intencion = 'conversar'
    delete par.palabras_permitidas
    par.estrategia = { ...(par.estrategia || {}), llamada: 'conversar' }
    const tema = String(par.tema || ''), ini = tema.indexOf('PALABRA CLAVE (obligatoria')
    if (ini >= 0) { const fin = tema.indexOf('\nNO REPITAS ESTOS TEMAS', ini); par.tema = tema.slice(0, ini) + textoIntencion('conversar') + (fin >= 0 ? tema.slice(fin) : '') }
    else par.tema = `${tema}\n${textoIntencion('conversar')}`
    cambios.push({ id: p.id, estado: p.estado, par, que: 'noticia → conversar' })
  } else if (p.estado === 'por_generar' || par.palabra_clave) {
    par.intencion = 'captar'
    cambios.push({ id: p.id, estado: p.estado, par, que: `${p.estado} → captar` })
  } else sinIntencion++
}
const resumen = new Map<string, number>(); for (const c of cambios) resumen.set(c.que, (resumen.get(c.que) || 0) + 1)
console.log('Cambios:', Object.fromEntries(resumen), '| sin palabra ni intención (no se aprueban):', sinIntencion)
if (!aplicar) { console.log('Simulacro: no se escribió nada (usa --aplicar).'); process.exit(0) }
let n = 0
for (const c of cambios) {
  const { error: e } = await db.from('publicaciones_programadas').update({ parametros: c.par }).eq('id', c.id).eq('estado', c.estado)
  if (e) console.log('error', c.id, e.message); else n++
  await new Promise((r) => setTimeout(r, 250))
}
console.log('Escritas:', n)
