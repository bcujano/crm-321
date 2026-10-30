// Revisión periódica del agente de comentarios y DM (Byron, 2026-10-30: «programa revisiones periódicas para ver errores y corregir
// automáticamente»). Solo lectura: lista lo que hizo el agente en las últimas horas (respuestas, ignorados y fallos) por marca, con el
// texto que llegó, lo que escribió la IA, lo que quitó el control fijo y lo que salió. Lo usa la tarea programada «revision-redes».
//   npx tsx scripts/redes/revision.mts [horas=8]
import fs from 'fs'
for (const l of fs.readFileSync('.env.local', 'utf8').split(/\r?\n/)) { const i = l.indexOf('='); if (i > 0 && !l.startsWith('#')) process.env[l.slice(0, i)] ??= l.slice(i + 1).replace(/^"|"$/g, '') }
const { getServiceClient } = await import('../../src/lib/supabase.ts')
const { marcasRedes } = await import('../../src/lib/redes-respuestas.ts')
const HORAS = Number(process.argv[2]) || 8
const db = getServiceClient()
const marcas = await marcasRedes(db)
const nombre = new Map(marcas.map((m) => [m.id, m.nombre]))
const desde = new Date(Date.now() - HORAS * 3600_000).toISOString()
const { data, error } = await db.from('trazas').select('evento,entidad_id,detalle,created_at').eq('entidad', 'redes').gte('created_at', desde).order('created_at').limit(300)
if (error) { console.log('No se pudo leer trazas:', error.message); process.exit(1) }
console.log(`Marcas: ${marcas.map((m) => `${m.nombre} (${m.redes.activo ? 'encendida' : 'apagada'})`).join(' · ')}`)
console.log(`Últimas ${HORAS} h: ${data.length} eventos — ${['respuesta', 'ignorado', 'fallo'].map((e) => `${e}: ${data.filter((t) => t.evento === e).length}`).join(', ')}`)
for (const t of data) {
  const d = (t.detalle || {}) as Record<string, unknown>
  console.log(`\n[${t.created_at}] ${nombre.get(t.entidad_id) || t.entidad_id} · ${d.canal || ''} · ${t.evento.toUpperCase()}`)
  if (d.publicacion) console.log(`  publicación: «${String(d.publicacion).replace(/\s+/g, ' ').slice(0, 200)}»`)
  console.log(`  llegó: «${String(d.texto || '').slice(0, 300)}»`)
  if (d.crudo) console.log(`  IA:    «${String(d.crudo).slice(0, 400)}»`)
  if (d.respuesta) console.log(`  salió: «${String(d.respuesta).slice(0, 400)}»`)
  if (Array.isArray(d.quitado) && d.quitado.length) console.log(`  control fijo: ${d.quitado.join(' · ')}`)
  if (d.error) console.log(`  error: ${String(d.error).slice(0, 300)}`)
}
