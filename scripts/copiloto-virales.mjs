const U = process.env.NEXT_PUBLIC_SUPABASE_URL, K = process.env.SUPABASE_SERVICE_ROLE_KEY
const h = { apikey: K, Authorization: 'Bearer ' + K }
const cu = await (await fetch(`${U}/rest/v1/radar_cuentas?select=*&activa=eq.true&limit=300`, { headers: h })).json()
console.log('cuentas', cu.length, Object.keys(cu[0] || {}))
const ia = cu.filter((c) => /ia|ai|gpt|tech|prompt|automat|chat/i.test(JSON.stringify(c)))
console.log('cuentas IA:', ia.map((c) => `${c.usuario}(${c.seguidores}) marca=${c.marca_id || c.marca || ''}`).join(' · '))
const ids = ia.map((c) => c.id)
const pubs = await (await fetch(`${U}/rest/v1/radar_publicaciones?select=*&cuenta_id=in.(${ids.join(',')})&limit=2000`, { headers: h })).json()
console.log('pubs', pubs.length, Object.keys(pubs[0] || {}))
// múltiplo sobre la mediana de su cuenta
const porCuenta = {}
for (const p of pubs) (porCuenta[p.cuenta_id] ||= []).push(p)
const met = (p) => Number(p.vistas ?? p.views ?? p.reproducciones ?? p.me_gusta ?? p.likes ?? 0)
const out = []
for (const [id, ps] of Object.entries(porCuenta)) {
  const s = ps.map(met).sort((a, b) => a - b), md = s[Math.floor(s.length / 2)] || 1
  const c = cu.find((x) => x.id === id)
  for (const p of ps) out.push({ cuenta: c?.usuario, x: +(met(p) / md).toFixed(1), v: met(p), cap: String(p.caption || p.texto || '').split('\n')[0].slice(0, 140) })
}
out.sort((a, b) => b.x - a.x)
out.filter((o) => o.x >= 3).slice(0, 60).forEach((o) => console.log(`${o.x}× ${o.v} @${o.cuenta} | ${o.cap}`))
