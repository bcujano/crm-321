// La historia en 7 capítulos (Byron, 2026-11-01: «siento desorden, no cuenta una historia» → «Sí, rearma con 7»). Solo el BORRADOR.
// - Nombres de capítulo: Cómo lo hacemos · Lo que ya hicimos · Quiénes · Servicios · Hablemos.
// - Quiénes: Byron (retrato y cargo de su página personal, sin AiUDA ni iAcademy por la regla de marcas).
// - Proyectos: los mismos nombres que Cargotectura (Stellar Suite, Hawkay Glamping…) y sin Le Paysage, que ya protagoniza la portada.
// - Obra real: fotos de obra en proceso (encofrado, varillas, excavación…), no espacios terminados.
// - Todo 321: «Preventas en planos» y «Avance de obra» llevaban a Cargotectura (no tienen página): ahora abren WhatsApp con el tema.
// Uso: node --env-file=.env.local scripts/sitio/ajuste-2026-11-01b.mjs
import { readFileSync } from 'node:fs'
const U = process.env.NEXT_PUBLIC_SUPABASE_URL, K = process.env.SUPABASE_SERVICE_ROLE_KEY
const H = { apikey: K, Authorization: `Bearer ${K}`, 'Content-Type': 'application/json', Prefer: 'return=representation' }
const EMP = '00000000-0000-0000-0000-000000000321'
const C = 'https://crm.321archlab.com/'
const galeria = JSON.parse(readFileSync(new URL('../../src/data/galeria-proyectos.json', import.meta.url), 'utf8'))
const [fila] = await (await fetch(`${U}/rest/v1/sitio_empresa?empresa_id=eq.${EMP}&select=borrador`, { headers: H })).json()
const b = fila.borrador
const cap = (id, x) => { b.capitulos[id] = { ...(b.capitulos[id] || {}), ...x } }
cap('metodo', { rotulo: 'Cómo lo hacemos' })
cap('proyectos', { rotulo: 'Lo que ya hicimos' })
cap('equipo', { rotulo: 'Quiénes', texto: 'Pasa por cada rol para verlo en obra.' })
cap('entregables', { rotulo: 'Servicios' })
cap('final', { rotulo: 'Hablemos' })

b.equipo = { ...b.equipo, lider_nombre: 'Byron Cujano', lider_cargo: 'Fundador y CEO · 321 Soluciones Inmobiliarias SAS', lider_foto: C + 'pagina/byroncujano/retrato-oficina.webp' }

const nombreDe = (foto) => { const g = galeria.find((p) => String(foto).includes(`/${p.slug}__`) || String(foto).includes(`/${p.slug}/`) || String(foto).includes(`proyectos__${p.slug}__`)); return g?.nombre }
b.proyectos.items = b.proyectos.items.filter((p) => p.nombre !== 'Edificio Le Paysage').map((p) => ({ ...p, nombre: nombreDe(p.foto) || p.nombre }))

const OBRA = ['obra-excavacion', 'obra-cimientos', 'obra-varillas', 'obra-encofrado', 'obra-muros', 'obra-losa-montanas', 'obra-contrapicado', 'obra-maestro-planos',
  'obra-con-el-maestro', 'obra-equipo-planos', 'obra-revision', 'obra-losa-terminada', 'obra-amanecer']
b.obra = { fotos: OBRA.map((n) => ({ foto: C + `pagina/byroncujano/${n}.webp`, pie: 'Obra 321' })) }

const wa = (t) => `https://wa.me/${b.marca.whatsapp}?text=${encodeURIComponent(`${b.marca.mensaje_whatsapp} ${t}`)}`
b.todo.enlaces = b.todo.enlaces.filter((e) => e.titulo !== 'Todos los proyectos').map((e) => {
  if (e.titulo === 'Preventas en planos') return { ...e, url: wa('preventas en planos'), nota: 'Primero vendemos · por WhatsApp' }
  if (e.titulo === 'Avance de obra en línea') return { ...e, url: wa('el avance de obra en línea'), nota: 'Para propietarios · por WhatsApp' }
  if (e.grupo === 'Proyectos 321') return { ...e, grupo: 'Comprar o arrendar' }
  return e
})

const r = await fetch(`${U}/rest/v1/sitio_empresa?empresa_id=eq.${EMP}`, { method: 'PATCH', headers: H, body: JSON.stringify({ borrador: b, updated_at: new Date().toISOString() }) })
const [d] = await r.json()
console.log(r.ok ? 'ok' : 'ERROR', '· proyectos:', d.borrador.proyectos.items.map((p) => p.nombre).join(', '))
console.log('enlaces:', d.borrador.todo.enlaces.map((e) => `${e.grupo}/${e.titulo} → ${e.url.slice(0, 40)}`).join(' | '), '· publicado:', d.publicado)
