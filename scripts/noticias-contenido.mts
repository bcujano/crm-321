// Noticias → contenido con datos reales: `npx tsx scripts/noticias-contenido.mts` simula (no escribe); con `--encargar` crea las piezas.
import fs from 'fs'
for (const l of fs.readFileSync('.env.local', 'utf8').split(/\r?\n/)) { const i = l.indexOf('='); if (i > 0 && !l.startsWith('#')) process.env[l.slice(0, i)] ??= l.slice(i + 1).replace(/^"|"$/g, '') }
const { getServiceClient } = await import('../src/lib/supabase.ts')
const { noticiasAContenido } = await import('../src/lib/marketing/noticias-contenido.ts')
const r = await noticiasAContenido(getServiceClient(), { simular: !process.argv.includes('--encargar') })
for (const c of r.creadas) console.log(`${c.id} · ${c.marca} · ${c.tipo} · ${new Date(c.fecha).toLocaleString('es-EC', { timeZone: 'America/Guayaquil' })} · ${c.estilo}\n   ${c.noticia}`)
for (const o of r.omitidos) console.log('omitido:', o)
