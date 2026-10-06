// Borra personas de prueba de Academy por teléfono (cascada) y verifica que no quede nada colgado.
// Uso: node --env-file=.env.local scripts/academy-pruebas/limpiar-pruebas.mjs 593963987124 593996929624 ...
const u = process.env.NEXT_PUBLIC_SUPABASE_URL, k = process.env.SUPABASE_SERVICE_ROLE_KEY
const h = { apikey: k, Authorization: `Bearer ${k}` }
const tels = process.argv.slice(2)
if (!tels.length) { console.error('Faltan teléfonos'); process.exit(1) }
const get = async (t, q) => (await fetch(`${u}/rest/v1/${t}?${q}`, { headers: h })).json()
const hijas = ['academy_actividades', 'academy_diagnosticos', 'academy_inscripciones', 'academy_seguimientos']

const leads = await get('academy_leads', `select=id,nombre,telefono&telefono=in.(${tels.join(',')})`)
console.log('A borrar:', leads.map(l => `${l.nombre} ${l.telefono}`))
const ids = leads.map(l => l.id)
if (!ids.length) process.exit(0)
for (const t of hijas) {
  const r = await get(t, `select=lead_id&lead_id=in.(${ids.join(',')})`)
  console.log('  antes', t, Array.isArray(r) ? r.length : r)
}
const del = await fetch(`${u}/rest/v1/academy_leads?id=in.(${ids.join(',')})`, { method: 'DELETE', headers: { ...h, Prefer: 'return=minimal' } })
console.log('DELETE', del.status)
for (const t of hijas) {
  const r = await get(t, `select=lead_id&lead_id=in.(${ids.join(',')})`)
  console.log('  después', t, Array.isArray(r) ? r.length : r)
}
console.log('academy_leads restantes:', (await get('academy_leads', 'select=id')).length)
