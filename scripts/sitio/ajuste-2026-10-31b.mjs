// Ajuste del borrador pedido por Byron el 2026-10-31 (sitio ya publicado, «lo vamos puliendo»):
// - Método: «Proyectos llave en mano y desarrollo inmobiliario. Nuestro método propio: primero vendemos, después construimos.»
// - Negocios de 8 a 6 tarjetas: «Desarrollo inmobiliario» absorbe Terrenos en aportación y Fondos e inversionistas;
//   «Consultoría» absorbe Consultorías y Construcción por encargo. Lo que incluía cada una se junta, sin repetir.
// - Entregables con producto del catálogo cuando existe (el precio sale de ahí): Consulta de tu lote = INFORME_LOTE,
//   Factibilidad e inversión = FACTIBILIDAD.
// Solo toca el BORRADOR. Uso: node --env-file=.env.local scripts/sitio/ajuste-2026-10-31b.mjs
const U = process.env.NEXT_PUBLIC_SUPABASE_URL, K = process.env.SUPABASE_SERVICE_ROLE_KEY
const H = { apikey: K, Authorization: `Bearer ${K}`, 'Content-Type': 'application/json', Prefer: 'return=representation' }
const EMP = '00000000-0000-0000-0000-000000000321'
const [fila] = await (await fetch(`${U}/rest/v1/sitio_empresa?empresa_id=eq.${EMP}&select=borrador`, { headers: H })).json()
const b = fila.borrador

b.metodo.explicacion = 'Proyectos llave en mano y desarrollo inmobiliario. Nuestro método propio: primero vendemos, después construimos.'

const por = Object.fromEntries(b.negocios.items.map((n) => [n.slug, n]))
const juntar = (...xs) => [...new Set(xs.flatMap((x) => x?.incluye || []))]
if (por.terrenos || por.inversionistas) {
  const desarrollo = {
    ...por.inversionistas, slug: 'desarrollo', titulo: 'Desarrollo', acento: 'inmobiliario',
    texto: 'Tu terreno entra como aporte al proyecto, o inviertes con información clara de la primera cifra a la entrega. Primero vendemos, después construimos.',
    foto: por.inversionistas?.foto || por.terrenos?.foto, destino: null, landing_publicada: false, incluye: juntar(por.terrenos, por.inversionistas),
  }
  const consultoria = {
    ...por.consultorias, slug: 'consultoria', titulo: 'Consultoría', acento: 'para tu proyecto',
    texto: 'Factibilidad, mercado, avalúo e inversión para tu proyecto. Y si lo construimos, diseño y obra por encargo con el avance en línea.',
    foto: por.consultorias?.foto, destino: null, landing_publicada: false, incluye: juntar(por.consultorias, por.construccion),
  }
  const quita = new Set(['terrenos', 'inversionistas', 'consultorias', 'construccion'])
  const out = []
  for (const n of b.negocios.items) {
    if (n.slug === 'terrenos') out.push(desarrollo)
    else if (n.slug === 'consultorias') out.push(consultoria)
    else if (!quita.has(n.slug)) out.push(n)
  }
  b.negocios.items = out.map((n) => Object.fromEntries(Object.entries(n).filter(([, v]) => v !== null && !(Array.isArray(v) && !v.length))))
}

const CODIGO = { 'Consulta de tu lote': 'INFORME_LOTE', 'Factibilidad e inversión': 'FACTIBILIDAD' }
b.entregables.items = b.entregables.items.map((e) => (CODIGO[e.titulo] ? { ...e, codigo: CODIGO[e.titulo] } : e))

const r = await fetch(`${U}/rest/v1/sitio_empresa?empresa_id=eq.${EMP}`, { method: 'PATCH', headers: H, body: JSON.stringify({ borrador: b, updated_at: new Date().toISOString() }) })
const [d] = await r.json()
console.log(r.ok ? 'ok' : 'ERROR', '· negocios:', d.borrador.negocios.items.map((n) => `${n.titulo} ${n.acento || ''}`.trim()).join(' · '))
console.log('entregables con producto:', d.borrador.entregables.items.filter((e) => e.codigo).map((e) => `${e.titulo}=${e.codigo}`).join(', '), '· publicado:', d.publicado)
