// Copia sql/NNN_*.sql a supabase/migrations con el nombre que pide Supabase CLI (<versión>_<nombre>.sql).
// Uso: node scripts/sync-migraciones-cli.mjs   y luego   supabase db push   (o supabase db reset en una copia local).
// No toca la base: solo prepara los archivos. Las migraciones de sql/ siguen siendo la fuente.
import { mkdirSync, readdirSync, copyFileSync } from 'node:fs'

const origen = 'sql', destino = 'supabase/migrations'
mkdirSync(destino, { recursive: true })
let n = 0
for (const f of readdirSync(origen).sort()) {
  const m = f.match(/^(\d{3})_(.+\.sql)$/)
  if (!m) continue
  copyFileSync(`${origen}/${f}`, `${destino}/${m[1].padStart(14, '0')}_${m[2]}`)
  n++
}
console.log(`${n} migraciones listas en ${destino}`)
