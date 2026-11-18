// Ajuste del borrador del sitio para la fase 1 (sitio real en /sitio): llena lo que la maqueta tenía escrito y el panel no guardaba.
// - Portada: foto de Le Paysage terminado y el modelo 3D real (de Revit, scripts/sitio/modelo-3d.mjs).
// - Obra real: las 18 fotos de obra propias que usaba la maqueta. Equipo: la foto de cada rol.
// - Textos de «Entregables» y «Todo 321» como en la maqueta v8 aprobada (servicios inmobiliarios, nada de tecnología).
// - Enlaces a /proyectos pasan a /cargotectura (la galería cambió de dirección; /proyectos ya redirige ahí).
// Solo toca el BORRADOR (no publica). Uso: node --env-file=.env.local scripts/sitio/ajuste-2026-10-31.mjs
import { existsSync } from 'node:fs'
const U = process.env.NEXT_PUBLIC_SUPABASE_URL, K = process.env.SUPABASE_SERVICE_ROLE_KEY
const H = { apikey: K, Authorization: `Bearer ${K}`, 'Content-Type': 'application/json', Prefer: 'return=representation' }
const EMP = '00000000-0000-0000-0000-000000000321'
const C = 'https://crm.321archlab.com/'
// La versión HD si existe en el repo (public/sitio/fotos/hd/), si no la original.
const foto = (r) => { const hd = 'sitio/fotos/hd/' + r.replace(/\//g, '__').replace(/\.[a-z]+$/, '.webp'); return C + (existsSync(new URL('../../public/' + hd, import.meta.url)) ? hd : r) }
const [fila] = await (await fetch(`${U}/rest/v1/sitio_empresa?empresa_id=eq.${EMP}&select=borrador`, { headers: H })).json()
const b = fila.borrador

b.portada = { ...b.portada, foto_real: foto('pagina/byroncujano/propiedad-edificio.webp'), modelo_3d: C + 'sitio/3d/le-paysage.bin' }

const OBRA = ['cabina-chimborazo/05', 'cabina-chimborazo/07', 'glamping-yambo/04', 'glamping-yambo/03', 'cabana-30m2/07', 'cabana-30m2/09', 'casa-de-campo-120m2/04', 'casa-de-campo-120m2/09',
  'casa-de-campo-120m2/12', 'la-aldea-olon/11', 'la-aldea-olon/12', 'cabina-ayangue/05', 'gas-plaza-riobamba/03', 'gas-plaza-riobamba/05', 'hamburguseria-riobamba/04', 'cabina-chimborazo/08', 'cabana-30m2/08', 'glamping-yambo/05']
b.obra = { fotos: OBRA.map((r) => ({ foto: foto(`proyectos/${r}.webp`) })) }

const PB = 'pagina/byroncujano/', P = 'proyectos/'
const ROL = {
  'Arquitectura y diseño': PB + 'obra-equipo-planos.webp', 'Ingeniería': PB + 'obra-varillas.webp', 'Presupuestos': PB + 'obra-maestro-planos.webp', 'Dirección de obra': PB + 'obra-contrapicado.webp',
  'Captación de terrenos y propiedades': PB + 'obra-losa-montanas.webp', 'Corretaje y ventas': PB + 'propiedad-esquina.webp', 'Relación con inversionistas': PB + 'propiedad-torres.webp',
  'Administración de propiedades': P + 'glamping-yambo/02.webp', 'Avalúos y mercado con datos reales': PB + 'obra-excavacion.webp', 'Atención por WhatsApp a cualquier hora': P + 'cabina-ayangue/05.webp',
  'Seguimiento de cada cliente y cada obra': PB + 'obra-muros.webp', 'Gerentes de IA que avisan lo importante': PB + 'obra-encofrado.webp',
}
b.equipo.roles = b.equipo.roles.map((r) => (r.foto || !ROL[r.nombre] ? r : { ...r, foto: foto(ROL[r.nombre]) }))

b.capitulos.entregables = { ...b.capitulos.entregables, texto: 'Servicios inmobiliarios concretos, con su informe. Los pides, los recibes y decides con datos.' }
b.capitulos.todo = { ...b.capitulos.todo, texto: 'Desarrollo inmobiliario, proyectos, Cargotectura de lujo, servicios y iAcademy. Si es de 321, empieza aquí.' }

const cambiaUrl = (u) => (u === C + 'proyectos' ? C + 'cargotectura' : u)
b.todo.enlaces = b.todo.enlaces.map((e) => ({ ...e, url: cambiaUrl(e.url), ...(e.nota === 'crm.321archlab.com/proyectos' ? { nota: 'crm.321archlab.com/cargotectura' } : {}) }))
b.proyectos = { ...b.proyectos, todos: cambiaUrl(b.proyectos.todos), items: b.proyectos.items.map((p) => ({ ...p, enlace: cambiaUrl(p.enlace) })) }
b.negocios.items = b.negocios.items.map((n) => ({ ...n, destino: cambiaUrl(n.destino) }))

const r = await fetch(`${U}/rest/v1/sitio_empresa?empresa_id=eq.${EMP}`, { method: 'PATCH', headers: H, body: JSON.stringify({ borrador: b, updated_at: new Date().toISOString() }) })
const [d] = await r.json()
console.log(r.ok ? 'ok' : 'ERROR', '· obra:', d.borrador.obra.fotos.length, '· roles con foto:', d.borrador.equipo.roles.filter((x) => x.foto).length, '/', d.borrador.equipo.roles.length, '· publicado:', d.publicado)
