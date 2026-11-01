// Tanda 2026-11-02 (Byron): frases del 03 con sentido, «Obra de verdad», enlaces exactos, tarjeta principal de
// Desarrollo inmobiliario y portada sin réplicas de proyectos ajenos. Solo el BORRADOR.
// Uso: node --env-file=.env.local scripts/sitio/ajuste-2026-11-02.mjs
const U = process.env.NEXT_PUBLIC_SUPABASE_URL, K = process.env.SUPABASE_SERVICE_ROLE_KEY
const H = { apikey: K, Authorization: `Bearer ${K}`, 'Content-Type': 'application/json', Prefer: 'return=representation' }
const EMP = '00000000-0000-0000-0000-000000000321'
const [fila] = await (await fetch(`${U}/rest/v1/sitio_empresa?empresa_id=eq.${EMP}&select=borrador`, { headers: H })).json()
const b = fila.borrador
const CARG = 'https://crm.321archlab.com/cargotectura'
const wa = (t) => `https://wa.me/593963970078?text=${encodeURIComponent('Hola 321, me interesa: ' + t)}`

// 03 · frases que se desplazan, en el orden del método
const foto = (b.metodo.frases || []).find((f) => f.estilo === 'foto')
b.metodo.frases = [
  { frase: 'Primero, el terreno.', estilo: 'recta' },
  { frase: 'Después, los números.', estilo: 'cursiva' },
  { frase: 'Dibujamos lo que se vende.', estilo: 'hueca' },
  { frase: 'Vendemos en planos.', estilo: 'color' },
  { frase: 'Y recién construimos.', estilo: 'foto', ...(foto?.foto ? { foto: foto.foto } : {}) },
  { frase: 'Entregamos la llave.', estilo: 'cursiva' },
  { frase: 'Y seguimos contigo.', estilo: 'recta' },
]

// 04 · obra
b.capitulos.obra = { ...b.capitulos.obra, rotulo: 'Obra de verdad', titulo: 'Obra de verdad.', acento: 'Obra real. Experiencia real. Cero fotos de stock.' }

// portada: objetos y textos propios de 321 (sin nombres de proyectos ajenos); Le Paysage siempre al final
b.portada.secuencia = [
  { modelo: 'cabina', gigante: 'CARGOTECTURA', presenta: '321 Cargotectura · Suites en contenedor', frase: 'Un contenedor, una vista,', acento: 'una suite.' },
  { modelo: 'hotel', gigante: 'GLAMPING', presenta: '321 Cargotectura · Hoteles y glampings en contenedor', frase: 'Módulo sobre módulo,', acento: 'un hotel entero.' },
  { modelo: 'torre', gigante: 'DESARROLLO', presenta: '321 · Desarrollo inmobiliario · Concepto', frase: 'Primero vendemos.', acento: 'Después construimos.' },
  { modelo: 'paysage', gigante: 'LE PAYSAGE', presenta: '321 presenta · Le Paysage · Quito', frase: 'Obra de desarrollo inmobiliario.', acento: 'Del plano a la llave.' },
]

// enlaces exactos
b.proyectos.todos = `${CARG}#carrusel`
b.proyectos.items = b.proyectos.items.map((p) => ({ ...p, enlace: /Cabaña|Casa de campo/.test(p.nombre) ? `${CARG}#modelos` : `${CARG}#carrusel` }))
for (const n of b.negocios.items) if (n.slug === 'cargotectura') n.destino = `${CARG}#carrusel`

// Todo: Desarrollo inmobiliario es el núcleo (primero, a todo lo ancho, con texto y más enlaces)
b.todo.nucleo_texto = 'Desarrollamos proyectos propios con un método: primero vendemos en planos, después construimos. Tu terreno entra como aporte, o inviertes con información clara de la primera cifra a la entrega.'
const resto = b.todo.enlaces.filter((e) => e.grupo !== 'Desarrollo inmobiliario')
resto.forEach((e) => { if (e.titulo === 'Proyectos de Cargotectura de lujo') e.url = `${CARG}#carrusel` })
const carg = resto.findIndex((e) => e.grupo === '321 Cargotectura')
const nuevoCarg = { grupo: '321 Cargotectura', titulo: 'Arma tu contenedor', url: `${CARG}#arma`, nota: 'Elige y mira cómo se arma' }
if (!resto.some((e) => e.titulo === nuevoCarg.titulo)) resto.splice(carg + 1, 0, nuevoCarg)
b.todo.enlaces = [
  { grupo: 'Desarrollo inmobiliario', titulo: 'Preventas en planos', url: wa('preventas en planos'), nota: 'Primero vendemos · por WhatsApp' },
  { grupo: 'Desarrollo inmobiliario', titulo: 'Terrenos en aportación', url: wa('aportar mi terreno a un proyecto'), nota: 'Tu terreno entra al proyecto · por WhatsApp' },
  { grupo: 'Desarrollo inmobiliario', titulo: 'Fondos e inversionistas', url: wa('invertir en un proyecto'), nota: 'Información clara de la primera cifra a la entrega' },
  { grupo: 'Desarrollo inmobiliario', titulo: 'Avance de obra en línea', url: wa('el avance de obra en línea'), nota: 'Para propietarios · por WhatsApp' },
  { grupo: 'Desarrollo inmobiliario', titulo: 'Le Paysage, obra en Quito', url: 'https://www.321archlab.com/#real', nota: 'Mira la obra de verdad' },
  ...resto,
]

// opciones con su destino exacto (las demás siguen abriendo WhatsApp con el tema)
for (const o of b.elige.opciones) {
  if (o.titulo === 'Comprar o arrendar') o.url = 'https://crm.321archlab.com/catalogo-publico'
  if (o.titulo === 'Una cabina o un contenedor') o.url = `${CARG}#arma`
}

const r = await fetch(`${U}/rest/v1/sitio_empresa?empresa_id=eq.${EMP}`, { method: 'PATCH', headers: H, body: JSON.stringify({ borrador: b, updated_at: new Date().toISOString() }) })
const [d] = await r.json()
console.log(r.ok ? 'ok' : 'ERROR', d?.borrador?.metodo?.frases?.length, d?.borrador?.todo?.enlaces?.length)
