// Series con votación con datos reales: `npx tsx scripts/series-votacion.mts` simula (no escribe).
// `--contar <media_id>` cuenta los votos de una publicación real de Instagram; `--buscar` lista publicaciones de una cuenta con comentarios.
import fs from 'fs'
for (const l of fs.readFileSync('.env.local', 'utf8').split(/\r?\n/)) { const i = l.indexOf('='); if (i > 0 && !l.startsWith('#')) process.env[l.slice(0, i)] ??= l.slice(i + 1).replace(/^"|"$/g, '') }
const { getServiceClient } = await import('../src/lib/supabase.ts')
const { siguientesPartes, contarVotos } = await import('../src/lib/marketing/series-votacion.ts')
const token = process.env.META_PAGE_ACCESS_TOKEN
const i = process.argv.indexOf('--contar'), b = process.argv.indexOf('--buscar')
if (b > 0) {
  const ig = process.argv[b + 1] || process.env.META_INSTAGRAM_USER_ID
  const j = await (await fetch(`https://graph.facebook.com/v22.0/${ig}/media?fields=id,comments_count,timestamp&limit=50&access_token=${token}`)).json()
  console.log((j.data || []).filter((m: { comments_count: number }) => m.comments_count > 0).slice(0, 5))
} else if (i > 0) {
  const media = process.argv[i + 1]
  const r = await fetch(`https://graph.facebook.com/v22.0/${media}/comments?fields=text,username,timestamp&limit=100&access_token=${token}`)
  const j = await r.json()
  if (!r.ok) { console.log('Instagram:', j.error?.message); process.exit(1) }
  const cs = (j.data || []).map((c: { username?: string; text?: string; timestamp?: string }) => ({ usuario: c.username, texto: String(c.text || ''), cuando: c.timestamp }))
  console.log(`${cs.length} comentarios leídos; con usuario: ${cs.filter((c: { usuario?: string }) => c.usuario).length}`, cs.slice(0, 5).map((c: { texto: string }) => c.texto.slice(0, 40)))
  console.log('conteo:', contarVotos(cs))
} else {
  console.log(JSON.stringify(await siguientesPartes(getServiceClient(), { simular: true }), null, 1))
}
