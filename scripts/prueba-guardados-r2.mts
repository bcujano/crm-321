// Prueba real de que los guardados se suben a R2 y no a Supabase (2026-11-23). Toma un reel guardado de verdad, le pide a Meta su video y su
// miniatura frescos, y lo pasa por procesarGuardados con un código de prueba. Comprueba que la ficha quede con enlaces de R2 que responden 200
// y borra la ficha de prueba al final (los archivos de prueba quedan en R2 bajo estudio/guardados/pruebar2/).
// Uso: npx tsx scripts/prueba-guardados-r2.mts
import fs from 'fs'
for (const l of fs.readFileSync('.env.local', 'utf8').split(/\r?\n/)) { const i = l.indexOf('='); if (i > 0 && !l.startsWith('#')) process.env[l.slice(0, i)] ??= l.slice(i + 1).replace(/^"|"$/g, '') }
const { createClient } = await import('@supabase/supabase-js')
const { procesarGuardados } = await import('../src/lib/marketing/guardados.ts')
const { buscarReferencia } = await import('../src/lib/referencia-reel.ts')
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

const { data: reales } = await db.from('estudio_biblioteca').select('nombre,contenido').eq('tipo', 'archivo').contains('tags', ['guardado', 'reel']).order('created_at', { ascending: false }).limit(15)
let ref: Awaited<ReturnType<typeof buscarReferencia>> | null = null, origen = ''
for (const g of (reales || []) as { nombre: string; contenido: { enlace: string; cuenta: string } }[]) {
  try { ref = await buscarReferencia(g.contenido.enlace, g.contenido.cuenta); origen = g.nombre; if (ref.video_url) break } catch { /* cuenta personal: la siguiente */ }
}
if (!ref?.video_url) throw new Error('Ningún guardado reciente deja leer su video en Meta')
console.log('Guardado real:', origen)
const codigo = `PRUEBAR2${Date.now().toString(36)}`
const r = await procesarGuardados(db as never, 'prueba-r2', [{ codigo, usuario: ref.cuenta, formato: 'reel', texto: 'Prueba de subida a R2', miniatura: ref.miniatura, video: ref.video_url }])
console.log('Resultado:', r)
const { data: fila } = await db.from('estudio_biblioteca').select('id,preview_url,contenido').eq('contenido->>codigo', codigo).maybeSingle()
if (!fila) throw new Error('No se creó la ficha de prueba')
const urls = [fila.preview_url, (fila.contenido as { url?: string }).url].filter(Boolean) as string[]
for (const u of urls) {
  const h = await fetch(u, { method: 'HEAD' })
  console.log(u.startsWith(process.env.R2_PUBLIC_URL!) ? 'R2 ✓' : '✗ NO ES R2', h.status, u)
}
await db.from('estudio_biblioteca').delete().eq('id', fila.id)
console.log('Ficha de prueba borrada')
