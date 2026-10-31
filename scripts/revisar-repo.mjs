// Guardia contra choques entre sesiones paralelas. Corre en la revisión automática (CI) y a mano: node scripts/revisar-repo.mjs
//  1) Dos migraciones con el mismo número (dos sesiones tomaron «el siguiente» a la vez).
//  2) Archivos vacíos en sql/ o src/ (un archivo pisado a 0 bytes a mitad de un trabajo).
//  3) Marcas de conflicto de git que quedaron en un archivo (<<<<<<< / >>>>>>>).
// Para crear una migración nueva sin chocar: node scripts/nuevo-sql.mjs nombre_corto
import { execSync } from 'node:child_process'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

// Números repetidos ANTES de esta guardia (ya aplicados en Supabase; no se renombran). La lista no crece.
const REPETIDOS_HISTORICOS = new Set(['020', '070', '072', '073', '074', '075', '076', '077'])

const problemas = []

const numeros = new Map()
for (const f of readdirSync('sql')) {
  const m = /^(\d{3})_/.exec(f)
  if (!m) continue
  numeros.set(m[1], [...(numeros.get(m[1]) || []), f])
}
for (const [n, fs] of numeros) {
  if (fs.length > 1 && !REPETIDOS_HISTORICOS.has(n)) problemas.push(`Migraciones con el mismo número ${n}: ${fs.join(', ')} → renombra la tuya con node scripts/nuevo-sql.mjs`)
}

const recorrer = (d) => readdirSync(d).flatMap((n) => {
  const p = join(d, n)
  return statSync(p).isDirectory() ? recorrer(p) : [p]
})
for (const f of [...recorrer('sql'), ...recorrer('src')]) {
  if (/\.(sql|ts|tsx|css)$/.test(f) && statSync(f).size === 0) problemas.push(`Archivo vacío (¿pisado?): ${f}`)
}

const conMarcas = execSync("git grep -lE '^(<<<<<<<|>>>>>>>) ' -- ':!*.png' ':!*.jpg' || true").toString().trim()
if (conMarcas) problemas.push(`Marcas de conflicto sin resolver en:\n  ${conMarcas.split('\n').join('\n  ')}`)

if (problemas.length) {
  console.error('Choques entre sesiones:\n- ' + problemas.join('\n- '))
  process.exit(1)
}
console.log('Repo sin choques: OK')
