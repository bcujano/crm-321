// Ajuste del borrador pedido por Byron el 2026-10-31 (segunda pulida):
// - Portada con secuencia de proyectos, en orden: Le Paysage → Stellar Suite (contenedor) → Hawkay Glamping (suites en contenedor
//   apiladas) → torre tope de gama, marcada como CONCEPTO (321 no la ha construido: no se presenta como obra entregada).
// - Más fotos reales de Le Paysage (scripts/sitio/fotos-le-paysage.py): cada sección usa una distinta en vez de repetir la misma.
// Solo toca el BORRADOR. Uso: node --env-file=.env.local scripts/sitio/ajuste-2026-10-31c.mjs
const U = process.env.NEXT_PUBLIC_SUPABASE_URL, K = process.env.SUPABASE_SERVICE_ROLE_KEY
const H = { apikey: K, Authorization: `Bearer ${K}`, 'Content-Type': 'application/json', Prefer: 'return=representation' }
const EMP = '00000000-0000-0000-0000-000000000321'
const LP = 'https://crm.321archlab.com/sitio/fotos/le-paysage/'
const [fila] = await (await fetch(`${U}/rest/v1/sitio_empresa?empresa_id=eq.${EMP}&select=borrador`, { headers: H })).json()
const b = fila.borrador

b.portada.secuencia = [
  { modelo: 'paysage', gigante: b.portada.gigante || 'LE PAYSAGE', presenta: b.portada.presenta, frase: b.portada.frase, acento: b.portada.frase_acento },
  { modelo: 'cabina', gigante: 'STELLAR SUITE', presenta: '321 Cargotectura · Stellar Suite · Chimborazo', frase: 'El volcán no está incluido.', acento: 'La vista sí.' },
  { modelo: 'hotel', gigante: 'HAWKAY', presenta: '321 Cargotectura · Hawkay Glamping · Yambo', frase: 'Suites apiladas frente a la laguna.', acento: 'Semanas, no meses.' },
  { modelo: 'torre', gigante: 'TORRE', presenta: '321 · Desarrollo inmobiliario · Torre en concepto', frase: 'Lo que dibujamos hoy', acento: 'se vende antes de construirse.' },
]

// Una foto distinta de Le Paysage en cada lugar (antes era la misma en todos)
b.portada.foto_real = LP + 'fachada-dia.webp'
b.proyectos.items = b.proyectos.items.map((p) => (p.nombre === 'Edificio Le Paysage' ? { ...p, foto: LP + 'fachada-noche.webp' } : p))
b.negocios.items = b.negocios.items.map((n) => (n.slug === 'desarrollo' ? { ...n, foto: LP + 'puente-atardecer.webp' } : n))
b.elige.opciones = b.elige.opciones.map((o) => (o.titulo === 'Comprar o arrendar' ? { ...o, foto: LP + 'interior-atardecer.webp' } : o))
// Obra real: las obras de Cargotectura más interiores y detalles de Le Paysage, intercalados
const lp = ['cocina', 'sala-ventanal', 'ventana-valle', 'patio-noche', 'terraza-noche', 'puerta-102'].map((n) => ({ foto: LP + n + '.webp', pie: 'Le Paysage' }))
const obra = b.obra.fotos.filter((f) => !f.foto.includes('/le-paysage/'))
b.obra.fotos = obra.flatMap((f, i) => (i % 3 === 2 && lp.length ? [f, lp.shift()] : [f])).concat(lp).slice(0, 24)

const r = await fetch(`${U}/rest/v1/sitio_empresa?empresa_id=eq.${EMP}`, { method: 'PATCH', headers: H, body: JSON.stringify({ borrador: b, updated_at: new Date().toISOString() }) })
const [d] = await r.json()
console.log(r.ok ? 'ok' : 'ERROR', '· portada:', d.borrador.portada.secuencia.map((x) => x.gigante).join(' → '), '· fotos de obra:', d.borrador.obra.fotos.length, '· publicado:', d.publicado)
