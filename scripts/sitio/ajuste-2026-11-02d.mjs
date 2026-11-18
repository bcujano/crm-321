// Tanda 2026-11-02 (d) (Byron: cargotectura.321 se retira; lo útil pasó a /cargotectura). Quita de Todo 321 el enlace a la presentación
// vieja (cargotectura.321archlab.com, que ahora redirige a /cargotectura). Solo toca `todo.enlaces`, en el borrador y en lo publicado.
// Uso: node --env-file=.env.local scripts/sitio/ajuste-2026-11-02d.mjs [--aplicar]
const U = process.env.NEXT_PUBLIC_SUPABASE_URL, K = process.env.SUPABASE_SERVICE_ROLE_KEY
const H = { apikey: K, Authorization: `Bearer ${K}`, 'Content-Type': 'application/json', Prefer: 'return=representation' }
const EMP = '00000000-0000-0000-0000-000000000321'
const aplicar = process.argv.includes('--aplicar')
const [fila] = await (await fetch(`${U}/rest/v1/sitio_empresa?empresa_id=eq.${EMP}&select=borrador,contenido`, { headers: H })).json()
const quitar = (todo) => ({ ...todo, enlaces: (todo.enlaces || []).filter((e) => !/^https?:\/\/cargotectura\./.test(String(e.url))) })
const borrador = { ...fila.borrador, todo: quitar(fila.borrador.todo || {}) }
const contenido = { ...fila.contenido, todo: quitar(fila.contenido.todo || {}) }
console.log('enlaces publicados:', fila.contenido.todo.enlaces.length, '→', contenido.todo.enlaces.length)
if (!aplicar) { console.log('(prueba: nada guardado; agrega --aplicar)'); process.exit(0) }
const r = await fetch(`${U}/rest/v1/sitio_empresa?empresa_id=eq.${EMP}`, { method: 'PATCH', headers: H, body: JSON.stringify({ borrador, contenido, updated_at: new Date().toISOString() }) })
console.log(r.ok ? 'ok' : 'ERROR ' + (await r.text()))
