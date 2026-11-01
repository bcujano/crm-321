// Todo lo que hacemos vuelve a tener tarjetas y sube una sección (antes de «Hablemos») — Byron, 2026-11-01. Solo el BORRADOR.
// Grupos en el orden de las tarjetas: Desarrollo inmobiliario (grande, naranja) · 321 Cargotectura · [negocios y entregables, que añade la
// página] · Comprar o arrendar (arena). Uso: node --env-file=.env.local scripts/sitio/ajuste-2026-11-01c.mjs
const U = process.env.NEXT_PUBLIC_SUPABASE_URL, K = process.env.SUPABASE_SERVICE_ROLE_KEY
const H = { apikey: K, Authorization: `Bearer ${K}`, 'Content-Type': 'application/json', Prefer: 'return=representation' }
const EMP = '00000000-0000-0000-0000-000000000321'
const [fila] = await (await fetch(`${U}/rest/v1/sitio_empresa?empresa_id=eq.${EMP}&select=borrador`, { headers: H })).json()
const b = fila.borrador
const orden = ['Desarrollo inmobiliario', '321 Cargotectura', 'Comprar o arrendar']
b.todo.enlaces = orden.flatMap((g) => b.todo.enlaces.filter((e) => e.grupo === g))
b.capitulos.todo = { ...b.capitulos.todo, titulo: 'Todo lo que hacemos,', acento: 'a un clic.', texto: 'Desarrollo inmobiliario, proyectos, Cargotectura de lujo y servicios. Si es de 321, empieza aquí.' }
const r = await fetch(`${U}/rest/v1/sitio_empresa?empresa_id=eq.${EMP}`, { method: 'PATCH', headers: H, body: JSON.stringify({ borrador: b, updated_at: new Date().toISOString() }) })
const [d] = await r.json()
console.log(r.ok ? 'ok' : 'ERROR', d.borrador.todo.enlaces.map((e) => e.grupo + '/' + e.titulo).join(' | '))
