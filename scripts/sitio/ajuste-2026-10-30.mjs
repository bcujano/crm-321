// Ajuste del borrador del sitio (Byron, 2026-10-30): entregables solo inmobiliarios (fuera landings, asistentes, documentos y
// contenido con IA: «no vendemos tecnología ni IA, vendemos servicios inmobiliarios, desarrollo inmobiliario y cargotectura de lujo»),
// fotos coherentes al reverso de cada negocio, Cargotectura de lujo y el grupo «Desarrollo inmobiliario» en Todo 321.
// Solo toca el BORRADOR (no publica). Uso: node --env-file=.env.local scripts/sitio/ajuste-2026-10-30.mjs
const U = process.env.NEXT_PUBLIC_SUPABASE_URL, K = process.env.SUPABASE_SERVICE_ROLE_KEY
const H = { apikey: K, Authorization: `Bearer ${K}`, 'Content-Type': 'application/json', Prefer: 'return=representation' }
const EMP = '00000000-0000-0000-0000-000000000321'
const C = 'https://crm.321archlab.com/'
const [fila] = await (await fetch(`${U}/rest/v1/sitio_empresa?empresa_id=eq.${EMP}&select=borrador`, { headers: H })).json()
const b = fila.borrador

const QUITAR = ['Landing para tu proyecto', 'Contenido para redes con IA', 'Asistente de WhatsApp con IA', 'Documentos con IA']
b.entregables.items = b.entregables.items.filter((e) => !QUITAR.includes(e.titulo)).map((e) =>
  e.titulo === 'Administración de alquileres' ? { ...e, titulo: 'Administración de propiedades', texto: 'Arriendo y Airbnb: calendario, mantenimiento y reportes al propietario.' } : e)

const FOTOS = { flipping: 'proyectos/casa-de-campo-120m2/04.webp', split: 'pagina/byroncujano/propiedad-torres.webp', terrenos: 'pagina/byroncujano/obra-losa-montanas.webp',
  inversionistas: 'pagina/byroncujano/propiedad-edificio.webp', corretaje: 'pagina/byroncujano/propiedad-esquina.webp', consultorias: 'pagina/byroncujano/obra-maestro-planos.webp',
  construccion: 'pagina/byroncujano/obra-encofrado.webp', cargotectura: 'proyectos/glamping-yambo/01.webp' }
b.negocios.items = b.negocios.items.map((n) => ({ ...n, foto: FOTOS[n.slug] ? C + FOTOS[n.slug] : n.foto,
  ...(n.slug === 'cargotectura' ? { texto: 'Arquitectura de lujo con contenedores: cabinas, glampings y locales de renta, diseñados como cualquier obra 321.' } : {}) }))

const enl = b.todo.enlaces.filter((e) => e.grupo !== 'Desarrollo inmobiliario')
enl.push({ grupo: 'Desarrollo inmobiliario', titulo: 'Preventas en planos', url: C + 'proyectos', nota: 'Primero vendemos' },
  { grupo: 'Desarrollo inmobiliario', titulo: 'Avance de obra en línea', url: C + 'proyectos', nota: 'Desde el CRM' })
b.todo.enlaces = enl.map((e) => e.titulo === 'Proyectos de Cargotectura' ? { ...e, titulo: 'Proyectos de Cargotectura de lujo' } : e)

const r = await fetch(`${U}/rest/v1/sitio_empresa?empresa_id=eq.${EMP}`, { method: 'PATCH', headers: H, body: JSON.stringify({ borrador: b, updated_at: new Date().toISOString() }) })
const [d] = await r.json()
console.log(r.ok ? 'ok' : 'ERROR', 'entregables:', d.borrador.entregables.items.map((e) => e.titulo).join(' · '))
console.log('negocios con foto:', d.borrador.negocios.items.filter((n) => n.foto).length, '/', d.borrador.negocios.items.length, '· publicado:', d.publicado)
