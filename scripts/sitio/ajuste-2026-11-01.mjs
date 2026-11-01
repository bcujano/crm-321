// Orden de la portada (Byron, 2026-11-01): «Le Paysage debe ser la última para no romper la transición a 2: Stellar, Hawkay, Torre,
// Le Paysage». La secuencia pasa una sola vez y se queda en Le Paysage. Solo toca el BORRADOR.
// Uso: node --env-file=.env.local scripts/sitio/ajuste-2026-11-01.mjs
const U = process.env.NEXT_PUBLIC_SUPABASE_URL, K = process.env.SUPABASE_SERVICE_ROLE_KEY
const H = { apikey: K, Authorization: `Bearer ${K}`, 'Content-Type': 'application/json', Prefer: 'return=representation' }
const EMP = '00000000-0000-0000-0000-000000000321'
const [fila] = await (await fetch(`${U}/rest/v1/sitio_empresa?empresa_id=eq.${EMP}&select=borrador`, { headers: H })).json()
const b = fila.borrador
const orden = ['cabina', 'hotel', 'torre', 'paysage']
b.portada.secuencia = [...b.portada.secuencia].sort((x, y) => orden.indexOf(x.modelo) - orden.indexOf(y.modelo))
const r = await fetch(`${U}/rest/v1/sitio_empresa?empresa_id=eq.${EMP}`, { method: 'PATCH', headers: H, body: JSON.stringify({ borrador: b, updated_at: new Date().toISOString() }) })
const [d] = await r.json()
console.log(r.ok ? 'ok' : 'ERROR', '· portada:', d.borrador.portada.secuencia.map((x) => x.gigante).join(' → '))
