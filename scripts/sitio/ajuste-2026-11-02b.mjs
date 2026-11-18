// Tanda 2026-11-02 (b) (Byron): portada corta de 3 escenas, precios por aranceles reales del CAE. Solo el BORRADOR.
// Uso: node --env-file=.env.local scripts/sitio/ajuste-2026-11-02b.mjs
const U = process.env.NEXT_PUBLIC_SUPABASE_URL, K = process.env.SUPABASE_SERVICE_ROLE_KEY
const H = { apikey: K, Authorization: `Bearer ${K}`, 'Content-Type': 'application/json', Prefer: 'return=representation' }
const EMP = '00000000-0000-0000-0000-000000000321'
const [fila] = await (await fetch(`${U}/rest/v1/sitio_empresa?empresa_id=eq.${EMP}&select=borrador`, { headers: H })).json()
const b = fila.borrador
b.portada.secuencia = [
  { modelo: 'torre', gigante: 'DESARROLLO INMOBILIARIO', presenta: '321 · Desarrollo inmobiliario de punta a punta', frase: 'Del terreno', acento: 'a la llave.' },
  { modelo: 'cabina', gigante: 'CARGOTECTURA', presenta: '321 · Arquitectura de lujo en contenedor', frase: 'Una suite de lujo', acento: 'en un contenedor.' },
  { modelo: 'paysage', antes: 'CONSTRUCCIÓN LLAVE EN MANO', gigante: 'LE PAYSAGE', presenta: '321 · Proyectos llave en mano', frase: 'Obra real,', acento: 'del plano a la llave.' },
]
// Precios: aranceles mínimos del Reglamento Nacional de Aranceles del Colegio de Arquitectos del Ecuador (cae.org.ec):
// fiscalización 4 % (grupo 5), administración de construcción 5 % (grupo 4) y avalúos 2 por mil (grupo 6). Sobre eso, el valor agregado de 321.
// El estudio de mercado no tiene tarifa fijada por el CAE («de común acuerdo»): referencia propia, a confirmar por Byron.
const PRECIO = { 'Avalúo': '0,3 % del valor avaluado', 'Estudio de mercado': 'Desde $1.500 · completo $3.500 · fondos $7.500', 'Control de obra': '5 % del costo de obra' }
let n = 0
for (const e of b.entregables.items) {
  const k = Object.keys(PRECIO).find((x) => e.titulo.toLowerCase().startsWith(x.toLowerCase()))
  if (k && !e.codigo) { e.precio = PRECIO[k]; n++ }
  if (/^administraci/i.test(e.titulo) && !e.codigo) e.precio = ''   // administración de propiedades ≠ administración de construcción del CAE: sin precio hasta que Byron lo defina
}
const r = await fetch(`${U}/rest/v1/sitio_empresa?empresa_id=eq.${EMP}`, { method: 'PATCH', headers: H, body: JSON.stringify({ borrador: b, updated_at: new Date().toISOString() }) })
console.log(r.ok ? 'ok' : 'ERROR', 'precios:', n, b.entregables.items.map((e) => `${e.titulo}=${e.codigo || e.precio || '-'}`).join(' | '))
