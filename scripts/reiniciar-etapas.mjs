// Reinicia la etapa de TODOS los leads a «nuevo» (decisión de Byron 2026-10-21: todos ya nos contactaron antes; se parte de ahí).
// No toca a los cerrados como ganados (son ventas reales). Respalda antes (etapa y temperatura) en Documentos\respaldos-crm321.
//   node scripts/reiniciar-etapas.mjs [--aplicar]
import fs from 'fs'
import os from 'os'
import path from 'path'
const aplicar = process.argv.includes('--aplicar')
const env = Object.fromEntries(fs.readFileSync('.env.local', 'utf8').split(/\r?\n/).filter((l) => l.includes('=') && !l.startsWith('#')).map((l) => { const i = l.indexOf('='); return [l.slice(0, i), l.slice(i + 1).replace(/^"|"$/g, '')] }))
const U = env.NEXT_PUBLIC_SUPABASE_URL + '/rest/v1/', K = env.SUPABASE_SERVICE_ROLE_KEY
const H = { apikey: K, Authorization: 'Bearer ' + K, 'Content-Type': 'application/json', Prefer: 'return=minimal' }
const leads = await (await fetch(U + 'leads?select=id,nombre,stage,temperature,es_prueba&limit=5000', { headers: H })).json()
const mover = leads.filter((l) => l.stage !== 'nuevo' && l.stage !== 'cerrado_ganado')
console.log(`${aplicar ? 'APLICANDO' : 'SIMULACRO'}: ${mover.length} leads pasan a «nuevo» de ${leads.length} (se respetan los ganados)`)
if (!aplicar) process.exit(0)
const dir = path.join(os.homedir(), 'Documents', 'respaldos-crm321', new Date().toISOString().slice(0, 10) + '-etapas')
fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, 'etapas-antes.json'), JSON.stringify(leads))
for (let i = 0; i < mover.length; i += 40) {
  const ids = mover.slice(i, i + 40).map((l) => l.id).join(',')
  const r = await fetch(`${U}leads?id=in.(${ids})`, { method: 'PATCH', headers: H, body: JSON.stringify({ stage: 'nuevo' }) })
  console.log('lote', i / 40 + 1, r.status); await new Promise((x) => setTimeout(x, 1200))
}
console.log('listo · respaldo en', dir)
