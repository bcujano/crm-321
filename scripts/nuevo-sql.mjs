// Crea la siguiente migración SIN chocar con otra sesión: mira lo que ya está en GitHub main (no solo en tu carpeta).
// Uso: node scripts/nuevo-sql.mjs nombre_corto   → crea sql/NNN_nombre_corto.sql con el cierre obligatorio.
// Súbela enseguida (commit + push): mientras no esté en main, otra sesión puede tomar el mismo número y la CI lo marcará.
import { execSync } from 'node:child_process'
import { existsSync, readdirSync, writeFileSync } from 'node:fs'

const nombre = (process.argv[2] || '').toLowerCase().replace(/[^a-z0-9_]+/g, '_').replace(/^_|_$/g, '')
if (!nombre) { console.error('Uso: node scripts/nuevo-sql.mjs nombre_corto'); process.exit(1) }

try { execSync('git fetch -q origin main') } catch { console.warn('Sin conexión a GitHub: se usa solo lo local (riesgo de choque).') }
const enMain = (() => { try { return execSync('git ls-tree --name-only origin/main sql/').toString().split('\n') } catch { return [] } })()
const todos = [...readdirSync('sql').map((f) => `sql/${f}`), ...enMain]
const mayor = Math.max(0, ...todos.map((f) => Number(/sql\/(\d{3})_/.exec(f)?.[1] ?? 0)))
const n = String(mayor + 1).padStart(3, '0')
const ruta = `sql/${n}_${nombre}.sql`
if (existsSync(ruta)) { console.error(`${ruta} ya existe`); process.exit(1) }
writeFileSync(ruta, `-- ${n} · ${nombre.replace(/_/g, ' ')}\n-- Qué hace y por qué:\n\n\n-- Cierre obligatorio (multiempresa y seguridad):\nselect public.asegurar_empresa_id();\nselect public.cerrar_rls();\n`)
console.log(`Creada ${ruta}. Súbela ya a main para reservar el número.`)
