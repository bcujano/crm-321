// Valida SIN publicar que el token puede publicar historias de la página de Facebook (solo lecturas).
// Uso: node scripts/validar-historias-fb.mjs [ruta/.env.local]
import { readFileSync } from 'node:fs'
const env = Object.fromEntries(readFileSync(process.argv[2] || '.env.local', 'utf8').split(/\r?\n/).filter((l) => /^[A-Z_]+=/.test(l)).map((l) => { const i = l.indexOf('='); return [l.slice(0, i), l.slice(i + 1).replace(/^"|"$/g, '')] }))
const U = env.META_PAGE_ACCESS_TOKEN, P = env.META_PAGE_ID
const G = 'https://graph.facebook.com/v22.0'
const j = async (u) => (await fetch(u)).json()
const t = await j(`${G}/${P}?fields=access_token,name&access_token=${U}`)
if (t.error) { console.log('ERROR token/página:', t.error.message); process.exit(1) }
const T = t.access_token || U
const ac = await j(`${G}/me/accounts?fields=id,name,tasks&limit=100&access_token=${U}`)
const mia = (ac.data || []).find((x) => x.id === P)
console.log('página:', t.name, '| tareas:', mia?.tasks ?? ac.error?.message ?? 'no aparece en /me/accounts', '| token de página:', !!t.access_token)
const pm = await j(`${G}/me/permissions?access_token=${U}`)
const ok = (pm.data || []).filter((x) => x.status === 'granted').map((x) => x.permission)
console.log('faltan:', ['pages_manage_posts', 'pages_read_engagement', 'pages_show_list'].filter((x) => !ok.includes(x)))
const s = await j(`${G}/${P}/stories?limit=3&access_token=${T}`)
console.log('lectura /stories:', s.error ? 'ERROR ' + s.error.message : `ok (${(s.data || []).length})`)
