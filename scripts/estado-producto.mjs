// Mide el estado del producto con números del código (no con opiniones). Uso: node scripts/estado-producto.mjs
// El nivel de «producto terminado» y sus criterios están en docs/27-producto-terminado.md.
import { execSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

const ts = (d) => readdirSync(d).flatMap((n) => {
  const p = join(d, n)
  return statSync(p).isDirectory() ? ts(p) : /\.(ts|tsx)$/.test(n) && !p.includes('__tests__') ? [p] : []
})
const archivos = ts('src')
const lineas = (f) => readFileSync(f, 'utf8').split('\n').length
const grandes = archivos.filter((f) => lineas(f) > 1000)
const anys = archivos.reduce((n, f) => n + (readFileSync(f, 'utf8').match(/:\s*any\b|\bas any\b/g) || []).length, 0)
const pendientes = (readFileSync('scripts/revisar-clientes.mjs', 'utf8').match(/^  'src\/app\/api\//gm) || []).length
const tests = readdirSync('src/lib/__tests__').filter((f) => f.endsWith('.test.ts')).length
const migraciones = readdirSync('sql').filter((f) => /^\d{3}_/.test(f)).length
let ruta = 0; try { ruta = Number(execSync("grep -rl 'export async function' src/app/api --include=route.ts | wc -l").toString()) } catch {}

const filas = [
  ['Pruebas automáticas (archivos)', tests, tests >= 15 ? 'ok' : 'falta'],
  ['Revisión automática en GitHub (CI)', existsSync('.github/workflows/ci.yml') ? 'sí' : 'no', existsSync('.github/workflows/ci.yml') ? 'ok' : 'falta'],
  ['Archivos de más de 1000 líneas', grandes.length, grandes.length === 0 ? 'ok' : 'falta'],
  ['`any` en el código', anys, anys < 100 ? 'ok' : 'falta'],
  ['Rutas con sesión sin aislar por empresa', pendientes, pendientes === 0 ? 'ok' : 'falta'],
  ['Rutas API en total', ruta, ''],
  ['Migraciones SQL', migraciones, ''],
  ['Política de privacidad y términos', existsSync('src/app/privacidad/page.tsx') && existsSync('src/app/terminos/page.tsx') ? 'sí' : 'no', 'ok'],
  ['Foto del esquema para instalar licencias', existsSync('instalacion/esquema-base.sql') ? 'sí' : 'no', existsSync('instalacion/esquema-base.sql') ? 'ok' : 'falta'],
]
console.log('ESTADO DEL PRODUCTO\n')
for (const [k, v, e] of filas) console.log(`${String(e === 'ok' ? '✔' : e === 'falta' ? '✘' : '·').padEnd(2)} ${k.padEnd(46)} ${v}`)
console.log('\nArchivos grandes:\n' + (grandes.map((f) => `  ${f} (${lineas(f)})`).join('\n') || '  ninguno'))
