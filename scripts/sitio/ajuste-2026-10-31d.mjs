// Ajuste del borrador (2026-10-31, segunda pulida):
// - Regla de marcas de Byron (docs/43-marcas.md, 31-oct): 321 nunca ofrece cursos ni IA; los cursos e iAcademy son de AiUDA.
//   Sale la tarjeta iAcademy de Todo 321 y, en Equipo, el grupo «IA en todo el proceso» y el titular «Y con IA en cada paso».
// - Todo 321 suma los destinos de 321 que el barrido del repositorio encontró sin enlace desde el sitio:
//   costos de construir con contenedores y la calculadora de rentabilidad.
// Solo toca el BORRADOR. Uso: node --env-file=.env.local scripts/sitio/ajuste-2026-10-31d.mjs
const U = process.env.NEXT_PUBLIC_SUPABASE_URL, K = process.env.SUPABASE_SERVICE_ROLE_KEY
const H = { apikey: K, Authorization: `Bearer ${K}`, 'Content-Type': 'application/json', Prefer: 'return=representation' }
const EMP = '00000000-0000-0000-0000-000000000321'
const C = 'https://crm.321archlab.com/'
const [fila] = await (await fetch(`${U}/rest/v1/sitio_empresa?empresa_id=eq.${EMP}&select=borrador`, { headers: H })).json()
const b = fila.borrador

b.todo.academy_cursos = []
b.capitulos.todo = { ...b.capitulos.todo, texto: 'Desarrollo inmobiliario, proyectos, Cargotectura de lujo y servicios. Si es de 321, empieza aquí.' }
b.equipo.roles = b.equipo.roles.filter((r) => r.grupo !== 'IA en todo el proceso')
b.capitulos.equipo = { ...b.capitulos.equipo, acento: 'Cuerpo técnico y operativo.' }

const nuevos = [
  { grupo: '321 Cargotectura', titulo: 'Costos de construir con contenedores', url: C + 'cargotectura/costos', nota: 'Informe público' },
  { grupo: '321 Cargotectura', titulo: 'Calculadora de rentabilidad', url: C + 'calculadora-roi', nota: 'Suite en Airbnb' },
]
for (const n of nuevos) if (!b.todo.enlaces.some((e) => e.url === n.url)) b.todo.enlaces.push(n)
// los de cada grupo juntos, en el orden en que aparecen los grupos
const orden = [...new Set(b.todo.enlaces.map((e) => e.grupo))]
b.todo.enlaces = orden.flatMap((g) => b.todo.enlaces.filter((e) => e.grupo === g))

const r = await fetch(`${U}/rest/v1/sitio_empresa?empresa_id=eq.${EMP}`, { method: 'PATCH', headers: H, body: JSON.stringify({ borrador: b, updated_at: new Date().toISOString() }) })
const [d] = await r.json()
console.log(r.ok ? 'ok' : 'ERROR', '· roles:', d.borrador.equipo.roles.length, '· enlaces:', d.borrador.todo.enlaces.map((e) => `${e.grupo}/${e.titulo}`).join(' · '), '· publicado:', d.publicado)
