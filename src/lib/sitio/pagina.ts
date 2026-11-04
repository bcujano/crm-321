// Sitio público de la empresa (doc 40, fase 1): arma la página con la plantilla (src/lib/sitio/plantilla.html, el diseño aprobado
// de la maqueta) y el contenido publicado desde el panel. Los textos van escritos en el HTML (los lee Google); las listas viajan
// como datos y la página las dibuja con sus animaciones. Nada de la empresa está escrito aquí: todo sale del contenido (regla E).
import { readFileSync } from 'fs'
import path from 'path'
import { createHash, createHmac, timingSafeEqual } from 'crypto'
import { getServiceClient } from '@/lib/supabase'
import { listaDePrecios } from '@/lib/precios/servidor'
import { academyUrl, appUrl, proyectosUrl } from '@/lib/empresa'
import { leerReserva } from '@/lib/cobros/servidor'
import { avisoOferta } from '@/lib/sitio/aviso-oferta'
import { limpiarContenido, type Bloque, type Contenido } from '@/lib/sitio/esquema'

let cache: string | null = null
const plantilla = () => {
  if (cache && process.env.NODE_ENV === 'production') return cache
  return (cache = readFileSync(path.join(process.cwd(), 'src/lib/sitio/plantilla.html'), 'utf8'))
}

// ---------- vista previa del borrador: enlace firmado que vence en 24 h (lo da el panel; no necesita sesión) ----------
const HORAS = 24
const secreto = () => createHash('sha256').update(`sitio-vista-previa:${process.env.PAGINA_SECRETO || process.env.SUPABASE_SERVICE_ROLE_KEY || ''}`).digest()
const firma = (t: string) => createHmac('sha256', secreto()).update(t).digest('base64url')
export function paseVistaPrevia(empresaId: string, ahora = Date.now()): string {
  const cuerpo = `${empresaId}.${Math.floor(ahora / 1000) + HORAS * 3600}`
  return `${cuerpo}.${firma(cuerpo)}`
}
/** La empresa del pase si es válido y no venció; si no, null. */
export function leerPaseVistaPrevia(pase: unknown, ahora = Date.now()): string | null {
  const [id, vence, f] = String(pase || '').split('.')
  if (!id || !/^[0-9a-f-]{36}$/i.test(id) || !/^\d+$/.test(vence || '') || !f) return null
  const esperada = Buffer.from(firma(`${id}.${vence}`)), dada = Buffer.from(f)
  if (esperada.length !== dada.length || !timingSafeEqual(esperada, dada) || Number(vence) * 1000 < ahora) return null
  return id
}

// ---------- datos ----------
export interface FilaSitio { empresa_id: string; publicado: boolean; contenido: Contenido; borrador: Contenido }
export async function leerSitio(empresaId: string): Promise<FilaSitio | null> {
  const { data } = await getServiceClient().from('sitio_empresa').select('empresa_id,publicado,contenido,borrador').eq('empresa_id', empresaId).maybeSingle()
  return (data as FilaSitio) || null
}

const lista = (b: Bloque | undefined, k: string) => (Array.isArray(b?.[k]) ? (b![k] as Bloque[]) : [])
const txt = (v: unknown) => (typeof v === 'string' ? v : '')
// Archivos del propio sistema con ruta relativa: el modelo 3D se descarga con fetch y desde otro dominio (321archlab.com) el navegador lo bloquearía.
const propio = (u: string) => (u.startsWith(appUrl() + '/') ? u.slice(appUrl().length) : u)
// Fotos y modelo del propio sistema con ruta relativa (en todo el contenido): cargan igual en crm., en www. y en local.
// Solo los campos de archivo; los enlaces (url, enlace, destino, todos) quedan absolutos.
const ARCHIVOS = new Set(['foto', 'foto_real', 'modelo_3d', 'elevacion'])
const relativos = (x: unknown, k = ''): unknown => Array.isArray(x) ? x.map((v) => relativos(v))
  : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([kk, v]) => [kk, relativos(v, kk)]))
  : typeof x === 'string' && ARCHIVOS.has(k) ? propio(x) : x
const visible = (c: Contenido, id: string) => (c.capitulos?.[id] as Bloque | undefined)?.visible !== false

/** Lo que la página necesita para dibujar sus listas (solo lo que se muestra; nada interno del CRM). */
async function datosCliente(c: Contenido, empresaId?: string) {
  const marca = c.marca || {}
  const enlaces = lista(c.todo, 'enlaces').map((e) => ({ grupo: txt(e.grupo), titulo: txt(e.titulo), url: txt(e.url), nota: txt(e.nota), menu: e.menu === true })).filter((e) => e.url)
  const grupos: [string, typeof enlaces][] = []
  for (const e of enlaces) { const g = grupos.find((x) => x[0] === e.grupo); if (g) g[1].push(e); else grupos.push([e.grupo, [e]]) }
  // Landings publicadas: se suman solas a Todo, en su propio grupo (Marketing → Landings)
  if (empresaId) {
    const { data } = await getServiceClient().from('landings').select('slug,titulo').eq('estado', 'publicado').eq('empresa_id', empresaId).order('publicado_at', { ascending: false }).limit(12)
    if (data?.length) grupos.push(['En venta ahora', data.map((l) => ({ grupo: 'En venta ahora', titulo: String(l.titulo), url: `${appUrl()}/l/${l.slug}`, nota: '', menu: false }))])
  }
  // Cursos de iAcademy: solo los que el panel eligió y que están publicados, con su título real.
  const slugs = Array.isArray(c.todo?.academy_cursos) ? (c.todo!.academy_cursos as string[]) : []
  let cursos: { titulo: string; url: string }[] = []
  if (slugs.length) {
    const { data } = await getServiceClient().from('academy_cursos').select('slug,titulo').in('slug', slugs).eq('estado', 'publicado')
    cursos = slugs.map((s) => (data || []).find((x) => x.slug === s)).filter(Boolean).map((x) => ({ titulo: x!.titulo as string, url: `${academyUrl()}/${x!.slug}` }))
  }
  // Precio de cada entregable: del catálogo de productos (regla E: un solo lugar); si no tiene producto, el escrito en el panel.
  const items = lista(c.entregables, 'items').filter((e) => e.visible !== false)
  const codigos = items.map((e) => txt(e.codigo)).filter(Boolean)
  const precios = new Map<string, string>()
  if (codigos.length) {
    const { data } = await getServiceClient().from('catalogo_aiuda').select('codigo,precio_unitario').in('codigo', codigos).eq('activo', true)
    for (const x of data || []) if (Number(x.precio_unitario) > 0) precios.set(x.codigo as string, `$${Number(x.precio_unitario).toLocaleString('es-EC', { maximumFractionDigits: 2 })}`)
    // Servicios de 321 (avalúo, control de obra…): el mismo código en el Catálogo 321, escrito igual que en la Lista de precios.
    const faltan = codigos.filter((k) => !precios.has(k))
    if (faltan.length && empresaId) {
      for (const f of (await listaDePrecios(empresaId)).filter((x) => x.fuente === 'catalogo_321' && faltan.includes(x.codigo))) precios.set(f.codigo, f.etiqueta)
    }
  }
  const rotulo = (id: string, n: string) => txt((c.capitulos?.[id] as Bloque | undefined)?.rotulo) || n
  return {
    marca: { nombre: txt(marca.nombre), whatsapp: txt(marca.whatsapp).replace(/\D/g, ''), mensaje_whatsapp: txt(marca.mensaje_whatsapp), dominio: txt(marca.dominio) },
    modelo: propio(txt(c.portada?.modelo_3d)), elevacion: propio(txt(c.portada?.elevacion)),
    secuencia: lista(c.portada, 'secuencia').map((x) => ({ modelo: txt(x.modelo).toLowerCase(), antes: txt(x.antes), gigante: txt(x.gigante), presenta: txt(x.presenta), frase: txt(x.frase), acento: txt(x.acento) })),
    frases: lista(c.metodo, 'frases').map((f) => ({ frase: txt(f.frase), estilo: txt(f.estilo), foto: txt(f.foto) })),
    negocios: lista(c.negocios, 'items').map((n) => ({
      slug: txt(n.slug), titulo: txt(n.titulo), acento: txt(n.acento), texto: txt(n.texto), foto: txt(n.foto), destino: txt(n.destino),
      // La landing propia solo se enlaza cuando está publicada; mientras tanto el botón abre WhatsApp con el tema escrito.
      landing: n.landing_publicada && n.slug ? `/${txt(n.slug)}` : '',
    })),
    proyectos: lista(c.proyectos, 'items').map((p) => ({ nombre: txt(p.nombre), lugar: txt(p.lugar), foto: txt(p.foto), enlace: txt(p.enlace) })),
    proyectos_todos: txt(c.proyectos?.todos),
    obra: lista(c.obra, 'fotos').map((o) => ({ foto: txt(o.foto), pie: txt(o.pie) })).filter((o) => o.foto),
    lider: { nombre: txt(c.equipo?.lider_nombre), cargo: txt(c.equipo?.lider_cargo), foto: txt(c.equipo?.lider_foto) },
    voces: lista(c.equipo, 'testimonios').filter((t) => txt(t.texto)).map((t) => ({ nombre: txt(t.nombre), detalle: txt(t.detalle), texto: txt(t.texto), foto: txt(t.foto) })),
    equipo: lista(c.equipo, 'roles').map((r) => ({ grupo: txt(r.grupo), nombre: txt(r.nombre), foto: txt(r.foto) })),
    entregables: items.map((e) => ({ titulo: txt(e.titulo), texto: txt(e.texto), precio: precios.get(txt(e.codigo)) || txt(e.precio) })),
    opciones: lista(c.elige, 'opciones').map((o) => ({ titulo: txt(o.titulo), etiqueta: txt(o.etiqueta), foto: txt(o.foto), url: txt(o.url) })),
    nucleo: txt(c.todo?.nucleo_texto),
    grupos, enlaces, cursos,
    // Pie: los documentos legales del sistema (los mismos de las landings y de Cargotectura).
    legal: [{ titulo: 'Privacidad', url: `${appUrl()}/privacidad` }, { titulo: 'Términos', url: `${appUrl()}/terminos` }],
    rotulos: { negocios: rotulo('negocios', 'Negocios'), entregables: rotulo('entregables', 'Entregables'), todo: rotulo('todo', 'Todo') },
  }
}

const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]!)
const valor = (o: unknown, ruta: string) => ruta.split('.').reduce<unknown>((a, k) => (a && typeof a === 'object' ? (a as Record<string, unknown>)[k] : undefined), o)

// Pixel de Meta: el mismo de las landings (un solo Pixel). Solo en lo publicado, nunca en la vista previa.
const pixel = (id: string) => `<script>!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${id.replace(/\D/g, '')}');fbq('track','PageView');</script>`

export interface OpcionesSitio { vistaPrevia: boolean; url: string; pixelId?: string | null; empresaId?: string }

/** El HTML completo del sitio con este contenido. */
export async function armarSitio(contenido: Contenido, o: OpcionesSitio): Promise<string> {
  const c = relativos(limpiarContenido(contenido)) as Contenido
  const marca = c.marca || {}
  const nombre = txt(marca.nombre)
  // La historia en 7 capítulos (Byron, 2026-11-01): cada uno junta una o dos secciones. Si se ocultan todas las de uno,
  // los demás se corren. Todo 321 ya no es capítulo: es el pie del sitio.
  const GRUPOS = [['paysage'], ['plano'], ['metodo', 'negocios'], ['proyectos', 'obra'], ['equipo'], ['entregables', 'todo'], ['elige', 'final']]
  const grupos = GRUPOS.filter((g) => g.some((id) => id === 'paysage' || id === 'final' || visible(c, id)))
  const n = (id: string) => String(grupos.findIndex((g) => g.includes(id)) + 1).padStart(2, '0')
  const frase = [txt(c.portada?.frase), txt(c.portada?.frase_acento)].filter(Boolean).join(' ')
  const ctx = {
    ...c,
    marca: { ...marca, corto: nombre.split(' ')[0] || nombre },
    // la portada abre con el primer proyecto de la secuencia (o con la portada sola si no hay secuencia)
    inicio: lista(c.portada, 'secuencia')[0] || { gigante: c.portada?.gigante, presenta: c.portada?.presenta, frase: c.portada?.frase, acento: c.portada?.frase_acento },
    meta: {
      titulo: [nombre, frase].filter(Boolean).join(' · '),
      descripcion: txt(c.metodo?.explicacion) || frase,
      robots: o.vistaPrevia ? 'noindex,nofollow' : 'index,follow,max-image-preview:large',
      canonica: o.url,
      // Al compartir el enlace (WhatsApp, Instagram, Facebook) sale el logo de la empresa, no una foto del sitio.
      imagen: new URL('/sitio/og.png', o.url).toString(),
    },
  }
  const datos = await datosCliente(c, o.empresaId)
  // Oferta vigente de la reserva de cargotectura (Black Friday y las que vengan): aviso fijo que lleva a /cargotectura.
  const aviso = avisoOferta((await leerReserva().catch(() => null))?.promo ?? null, proyectosUrl())  // el aviso no usa tandas ni conteos
  const html = plantilla().replace(/\{\{(?:([a-z]+):([a-z0-9_]+)|([a-z0-9_.]+))\}\}/gi, (_, tipo: string | undefined, arg: string, ruta: string) => {
    if (tipo === 'crudo' && arg === 'explicacion') {
      // El método: lo que va después de «:» sale en color (p. ej. «…nuestro método propio: primero vendemos, después construimos.»).
      const t = txt(c.metodo?.explicacion), i = t.indexOf(':')
      return i < 0 ? esc(t) : `${esc(t.slice(0, i + 1))} <b>${esc(t.slice(i + 1).trim())}</b>`
    }
    if (tipo === 'crudo') return arg === 'pixel' && o.pixelId && !o.vistaPrevia ? pixel(o.pixelId) : ''
    if (tipo === 'json') return JSON.stringify(datos).replace(/</g, '\\u003c')
    if (tipo === 'n') return n(arg)
    if (tipo === 'oculto') return visible(c, arg) ? '' : ' hidden'
    return esc(valor(ctx, ruta))
  })
  return aviso ? html.replace('</body>', `${aviso}
</body>`) : html
}

/** Página corta mientras el sitio no se publica (sin indexar). */
export function sitioEnPreparacion(nombre: string): string {
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(nombre)}</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f4efe7;color:#141210;font:500 18px/1.5 system-ui,sans-serif}b{font-size:44px;display:block}</style></head>
<body><div><b>${esc(nombre)}</b>Muy pronto.</div></body></html>`
}
