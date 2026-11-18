// Tanda 2026-11-02 (c) (Byron: «cotiza.321… debe estar enlazada desde la web principal de 321. Todos los URL de 321 que tengan que ver con
// inmo, construcción y desarrollo deben tener enlace desde el sitio principal»). Solo toca Todo 321 (`todo.enlaces`), en el borrador Y en
// lo publicado, para no publicar de paso cambios ajenos del borrador (precios de Entregables, sesión «Precio único»).
// · Suma «Cotiza tu obra» (cotiza.321archlab.com) en su grupo «Construir con 321».
// · Marca los enlaces que salen en el menú y en el pie (`menu`): herramientas, no WhatsApp.
// Uso: node --env-file=.env.local scripts/sitio/ajuste-2026-11-02c.mjs [--aplicar]
const U = process.env.NEXT_PUBLIC_SUPABASE_URL, K = process.env.SUPABASE_SERVICE_ROLE_KEY
const H = { apikey: K, Authorization: `Bearer ${K}`, 'Content-Type': 'application/json', Prefer: 'return=representation' }
const EMP = '00000000-0000-0000-0000-000000000321'
const COTIZA = 'https://cotiza.321archlab.com/?utm_source=sitio321&utm_medium=web&utm_campaign=todo321'
const MENU = ['cotiza.321archlab.com', '/cargotectura#carrusel', '/cargotectura#arma', '/cargotectura/costos', '/calculadora-roi', '/catalogo-publico']
const aplicar = process.argv.includes('--aplicar')

const [fila] = await (await fetch(`${U}/rest/v1/sitio_empresa?empresa_id=eq.${EMP}&select=borrador,contenido`, { headers: H })).json()
function ajustar(todo) {
  const enl = (todo.enlaces || []).filter((e) => !String(e.url).includes('cotiza.321archlab.com'))
  const i = enl.findIndex((e) => e.grupo === 'Comprar o arrendar')
  const nuevo = { grupo: 'Construir con 321', titulo: 'Cotiza tu obra', url: COTIZA, nota: 'Construcción, diseño o remodelación · PDF al momento' }
  enl.splice(i < 0 ? enl.length : i, 0, nuevo)
  for (const e of enl) { if (MENU.some((m) => String(e.url).includes(m))) e.menu = true; else delete e.menu }
  return { ...todo, enlaces: enl }
}
const borrador = { ...fila.borrador, todo: ajustar(fila.borrador.todo || {}) }
const contenido = { ...fila.contenido, todo: ajustar(fila.contenido.todo || {}) }
for (const e of contenido.todo.enlaces) console.log(e.menu ? '[menú]' : '      ', e.grupo, '·', e.titulo, '→', e.url)
if (!aplicar) { console.log('(prueba: nada guardado; agrega --aplicar)'); process.exit(0) }
const r = await fetch(`${U}/rest/v1/sitio_empresa?empresa_id=eq.${EMP}`, { method: 'PATCH', headers: H, body: JSON.stringify({ borrador, contenido, updated_at: new Date().toISOString() }) })
console.log(r.ok ? 'ok' : 'ERROR ' + (await r.text()))
