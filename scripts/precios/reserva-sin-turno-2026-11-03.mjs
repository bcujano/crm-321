// Byron prohibió la palabra «turno» (2026-11-03): en la reserva de cargotectura se dice «cupo». Cambia solo esa palabra en la
// descripción y en «incluye» del ítem RESERVA_CARGOTECTURA del Catálogo 321. Con respaldo previo y una sola escritura (regla H):
//   node scripts/precios/reserva-sin-turno-2026-11-03.mjs             (simulacro)
//   node scripts/precios/reserva-sin-turno-2026-11-03.mjs --aplicar
import fs from 'fs'
import os from 'os'
import path from 'path'

const aplicar = process.argv.includes('--aplicar')
const env = Object.fromEntries(fs.readFileSync('.env.local', 'utf8').split(/\r?\n/).filter((l) => l.includes('=') && !l.startsWith('#')).map((l) => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"|"$/g, '')] }))
const U = env.NEXT_PUBLIC_SUPABASE_URL + '/rest/v1/', K = env.SUPABASE_SERVICE_ROLE_KEY
const H = { apikey: K, Authorization: 'Bearer ' + K, 'Content-Type': 'application/json', Prefer: 'return=minimal' }
const EMPRESA = env.EMPRESA_ID || '00000000-0000-0000-0000-000000000321'
const cupo = (s) => String(s || '').replace(/\btu turno\b/g, 'tu cupo').replace(/\bel turno\b/g, 'el cupo').replace(/\bturnos\b/g, 'cupos').replace(/\bturno\b/g, 'cupo')

const [r] = await (await fetch(`${U}catalogo_321?select=*&empresa_id=eq.${EMPRESA}&especificaciones->>codigo=eq.RESERVA_CARGOTECTURA`, { headers: H })).json()
if (!r) throw new Error('No existe RESERVA_CARGOTECTURA')
const cambios = { descripcion_corta: cupo(r.descripcion_corta), especificaciones: { ...r.especificaciones, incluye: cupo(r.especificaciones?.incluye) } }
console.log(`${aplicar ? 'APLICANDO' : 'SIMULACRO'} · ${r.nombre}`)
console.log('  descripción:', r.descripcion_corta, '\n           →', cambios.descripcion_corta)
console.log('  incluye:    ', r.especificaciones?.incluye, '\n           →', cambios.especificaciones.incluye)
if (aplicar) {
  const dir = path.join(os.homedir(), 'Documents', 'respaldos-crm321', new Date().toISOString().slice(0, 10) + '-reserva-sin-turno')
  fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, `reserva-antes-${Date.now()}.json`), JSON.stringify(r))
  const res = await fetch(`${U}catalogo_321?id=eq.${r.id}`, { method: 'PATCH', headers: H, body: JSON.stringify({ ...cambios, updated_at: new Date().toISOString() }) })
  console.log('guardado', res.status, res.ok ? '' : await res.text())
  if (!res.ok) process.exitCode = 1
}
