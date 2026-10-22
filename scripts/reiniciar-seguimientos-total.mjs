// Reinicio TOTAL del seguimiento: respaldo en JSON (carpeta de Documentos), luego borra el historial inválido de seguimientos y deja a todos los leads libres.
// NO toca la etapa comercial del lead (cotizado, videollamada…): eso es información real de ventas.
//   node scripts/reiniciar-seguimientos-total.mjs            → solo cuenta
//   node scripts/reiniciar-seguimientos-total.mjs --aplicar  → respalda y borra (en lotes, con pausa: regla H)
import fs from 'fs'
import os from 'os'
import path from 'path'
const aplicar = process.argv.includes('--aplicar')
const env = Object.fromEntries(fs.readFileSync('.env.local', 'utf8').split(/\r?\n/).filter((l) => l.includes('=') && !l.startsWith('#')).map((l) => { const i = l.indexOf('='); return [l.slice(0, i), l.slice(i + 1).replace(/^"|"$/g, '')] }))
const U = env.NEXT_PUBLIC_SUPABASE_URL + '/rest/v1/', K = env.SUPABASE_SERVICE_ROLE_KEY
const H = { apikey: K, Authorization: 'Bearer ' + K, 'Content-Type': 'application/json' }
const pausa = (ms) => new Promise((r) => setTimeout(r, ms))
async function todo(tabla, filtro = '') {
  const filas = []
  for (let off = 0; ; off += 1000) {
    const r = await fetch(`${U}${tabla}?select=*${filtro}`, { headers: { ...H, Range: `${off}-${off + 999}` } })
    const j = await r.json(); if (!Array.isArray(j)) throw new Error(`${tabla}: ${JSON.stringify(j).slice(0, 200)}`)
    filas.push(...j); if (j.length < 1000) break
  }
  return filas
}
const tablas = [
  ['scheduled_follow_ups', ''], ['follow_up_logs', ''], ['seguimiento_envios', ''],
  ['trazas', '&entidad=eq.envio'], ['lead_activities', '&type=eq.seguimiento_auto'],
]
const datos = {}
for (const [t, f] of tablas) { try { datos[t] = await todo(t, f) } catch (e) { datos[t] = []; console.log('omitida', t, e.message) } }
const leads = await todo('leads')
const sucios = leads.filter((l) => l.seguimientos_enviados || l.secuencia_activa || l.proximo_seguimiento || l.pausa_hasta)
console.log(`${aplicar ? 'APLICANDO' : 'SIMULACRO'} · a borrar: ` + Object.entries(datos).map(([t, f]) => `${t} ${f.length}`).join(' · ') + ` · leads por liberar: ${sucios.length} de ${leads.length}`)
if (!aplicar) process.exit(0)

const dir = path.join(os.homedir(), 'Documents', 'respaldos-crm321', new Date().toISOString().slice(0, 10) + '-seguimientos')
fs.mkdirSync(dir, { recursive: true })
for (const [t, f] of Object.entries(datos)) fs.writeFileSync(path.join(dir, t + '.json'), JSON.stringify(f))
fs.writeFileSync(path.join(dir, 'leads-estado-seguimiento.json'), JSON.stringify(leads.map((l) => ({ id: l.id, seguimientos_enviados: l.seguimientos_enviados, secuencia_activa: l.secuencia_activa, proximo_seguimiento: l.proximo_seguimiento, ultimo_contacto: l.ultimo_contacto, pausa_hasta: l.pausa_hasta, no_contactar: l.no_contactar }))))
console.log('respaldo en', dir)

async function borrar(tabla, filas) {
  const ids = filas.map((x) => x.id).filter(Boolean)
  for (let i = 0; i < ids.length; i += 100) {
    const r = await fetch(`${U}${tabla}?id=in.(${ids.slice(i, i + 100).join(',')})`, { method: 'DELETE', headers: { ...H, Prefer: 'return=minimal' } })
    if (!r.ok) console.log(tabla, 'error', r.status, (await r.text()).slice(0, 150))
    await pausa(700)
  }
  console.log('borrado', tabla, ids.length)
}
for (const [t] of tablas) await borrar(t, datos[t])
for (let i = 0; i < sucios.length; i += 40) {
  const ids = sucios.slice(i, i + 40).map((l) => l.id).join(',')
  const r = await fetch(`${U}leads?id=in.(${ids})`, { method: 'PATCH', headers: { ...H, Prefer: 'return=minimal' }, body: JSON.stringify({ seguimientos_enviados: 0, secuencia_activa: null, proximo_seguimiento: null, pausa_hasta: null }) })
  console.log('lote leads', i / 40 + 1, r.status); await pausa(1200)
}
console.log('listo')
