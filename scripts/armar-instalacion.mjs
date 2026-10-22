// Arma UN solo archivo SQL con la estructura completa de la base para una instalación nueva (licencia con sistema propio).
// Uso: node scripts/armar-instalacion.mjs [salida]     (por defecto instalacion/base-completa.sql)
// Incluye: esquema base, agentes, todas las migraciones de sql/ en orden, y al final empresa_id + cierre de RLS.
// NO incluye datos de 321 (seeds y correcciones de datos): cada cliente carga su propio catálogo.
//
// Dos modos:
//  1) Con instalacion/esquema-base.sql (RECOMENDADO): foto del esquema real de producción. Su primera línea dice
//     «-- baseline: NNN» (última migración incluida) y solo se agregan las migraciones posteriores a NNN.
//     Se genera con:  pg_dump "<conexión de Supabase>" --schema-only --no-owner --no-privileges --schema=public -f instalacion/esquema-base.sql
//  2) Sin esa foto: se reconstruye desde supabase/schema.sql + sql/. La base de 321 tiene tablas creadas a mano en el panel
//     (p. ej. meta_referrals) y columnas viejas, así que esa reconstrucción da errores conocidos (ver docs/26).
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'

const salida = process.argv[2] || 'instalacion/base-completa.sql'
const SOLO_DATOS = /seed|_fix_|^PEGAR-/i

const FOTO = 'instalacion/esquema-base.sql'
const conFoto = existsSync(FOTO)
const desde = conFoto ? Number(/baseline:\s*(\d+)/.exec(readFileSync(FOTO, 'utf8').split('\n')[0])?.[1] ?? NaN) : 0
if (conFoto && !Number.isFinite(desde)) throw new Error(`La primera línea de ${FOTO} debe ser «-- baseline: NNN»`)

const base = conFoto ? [FOTO] : ['supabase/schema.sql', 'supabase/agents-migration.sql', 'sql/add-agent-fields.sql']
const migraciones = readdirSync('sql')
  .filter((f) => /^\d{3}_.+\.sql$/.test(f) && !SOLO_DATOS.test(f) && Number(f.slice(0, 3)) > desde)
  .sort()
  .map((f) => `sql/${f}`)

const partes = [...base, ...migraciones].map((f) => `-- ===== ${f} =====\n${readFileSync(f, 'utf8')}\n`)
partes.push('-- ===== cierre =====\nselect public.asegurar_empresa_id();\nselect public.cerrar_rls();\n')

mkdirSync(dirname(salida), { recursive: true })
writeFileSync(salida, partes.join('\n'))
console.log(`${base.length + migraciones.length} archivos → ${salida}`)
