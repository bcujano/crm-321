// Lenguaje de «lo que ya funciona» en lugar de «lo que ya hicimos» (Byron, 2026-11-01). Solo el BORRADOR.
// Uso: node --env-file=.env.local scripts/sitio/ajuste-2026-11-01d.mjs
const U = process.env.NEXT_PUBLIC_SUPABASE_URL, K = process.env.SUPABASE_SERVICE_ROLE_KEY
const H = { apikey: K, Authorization: `Bearer ${K}`, 'Content-Type': 'application/json', Prefer: 'return=representation' }
const EMP = '00000000-0000-0000-0000-000000000321'
const [fila] = await (await fetch(`${U}/rest/v1/sitio_empresa?empresa_id=eq.${EMP}&select=borrador`, { headers: H })).json()
const b = fila.borrador
b.capitulos.proyectos = { ...b.capitulos.proyectos, rotulo: 'Lo que ya funciona' }
b.capitulos.obra = { ...b.capitulos.obra, rotulo: 'Obra que funciona', titulo: 'Obra que funciona.' }
const r = await fetch(`${U}/rest/v1/sitio_empresa?empresa_id=eq.${EMP}`, { method: 'PATCH', headers: H, body: JSON.stringify({ borrador: b, updated_at: new Date().toISOString() }) })
const [d] = await r.json()
console.log(r.ok ? 'ok' : 'ERROR', d.borrador.capitulos.proyectos.rotulo, '·', d.borrador.capitulos.obra.titulo)
