import { readFileSync } from 'node:fs'
const [, , credFile, accion] = process.argv
const { email, pass } = JSON.parse(readFileSync(credFile, 'utf8'))
const U = process.env.NEXT_PUBLIC_SUPABASE_URL, A = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
const t = await (await fetch(`${U}/auth/v1/token?grant_type=password`, { method: 'POST', headers: { apikey: A, 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: pass }) })).json()
if (!t.access_token) { console.log('sin sesión'); process.exit(1) }
const H = { Authorization: `Bearer ${t.access_token}`, 'Content-Type': 'application/json' }
const base = 'https://crm.321archlab.com/api/academy/ebooks-plataformas'
if (accion === 'estado') { const r = await fetch(base, { headers: H }); console.log(r.status, JSON.stringify(await r.json()).slice(0, 800)) }
else { const r = await fetch(base, { method: 'POST', headers: H, body: JSON.stringify({ accion }) }); const j = await r.json(); console.log(r.status, JSON.stringify(j).slice(0, 1800)) }
