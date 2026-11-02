// Las piezas que más pegaron en el Radar, por marca: interacciones contra la mediana de su propia cuenta (solo lee).
// Uso: npx tsx --env-file=../../../.env.local scripts/radar-virales.mts [cuantas_por_marca]
import { createClient } from '@supabase/supabase-js'
import { MULTIPLO_PEGA } from '../src/lib/radar'

const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
const n = Number(process.argv[2] || 8)
const { data: cuentas } = await db.from('radar_cuentas').select('id,usuario,marca,seguidores').neq('tipo', 'tema')
const { data: pubs } = await db.from('radar_publicaciones').select('cuenta_id,fecha,formato,gancho,likes,comentarios,enlace').in('cuenta_id', (cuentas || []).map((c) => c.id))
const med = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : 0 }
const filas = []
for (const c of cuentas || []) {
  const mias = (pubs || []).filter((p) => p.cuenta_id === c.id)
  const normal = med(mias.map((p) => (p.likes || 0) + (p.comentarios || 0))) || 1
  for (const p of mias) { const i = (p.likes || 0) + (p.comentarios || 0); if (i >= MULTIPLO_PEGA * normal) filas.push({ ...p, usuario: c.usuario, marca: c.marca || '', i, veces: i / normal }) }
}
for (const marca of [...new Set(filas.map((f) => f.marca))]) {
  console.log(`\n## ${marca}`)
  for (const f of filas.filter((x) => x.marca === marca).sort((a, b) => b.veces - a.veces).slice(0, n))
    console.log(`${f.veces.toFixed(0).padStart(4)}× ${String(f.i).padStart(7)} int · ${(f.formato || '').padEnd(8)} @${f.usuario.padEnd(20)} ${String(f.gancho || '').replace(/\s+/g, ' ').slice(0, 80)}\n      ${f.enlace}`)
}
console.log(`\n${filas.length} piezas virales (≥${MULTIPLO_PEGA}× lo normal de su cuenta)`)
