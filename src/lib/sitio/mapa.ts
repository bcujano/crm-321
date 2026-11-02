// Mapa de enlaces (CRM → Marketing → Sitio web → Mapa): todos los destinos públicos y cómo se conectan (Byron, 2026-10-31:
// «barrer el repositorio y encontrar todos los destinos… un diagrama / árbol de links para saber cómo está conectado»).
// Lo que sale del código (qué páginas existen y a dónde enlaza cada una) está aquí, en un solo lugar; lo que cambia con los
// datos (landings y cursos publicados, enlaces del sitio, productos visibles) se lee en vivo de la base. Ninguna cifra es estimada.
import { getServiceClient } from '@/lib/supabase'
import { EMPRESA, academyUrl, appUrl, inversionUrl, whatsappRedes } from '@/lib/empresa'
import type { Contenido } from '@/lib/sitio/esquema'

export type Marca = '321' | '321 Cargotectura' | 'Byron' | 'AiUDA' | 'General'
export type Columna = 'entrada' | 'pagina' | 'final'
export interface Nodo {
  id: string; nombre: string; ruta: string; url?: string; marca: Marca; columna: Columna; que: string
  pixel: boolean | null; fuente: string; items?: { nombre: string; url: string }[]
}
export interface Enlace { de: string; a: string; como: string }
export interface Mapa { nodos: Nodo[]; enlaces: Enlace[]; leido_at: string }

const host = (u: string) => { try { return new URL(u).host } catch { return u } }

export async function construirMapa(empresaId: string): Promise<Mapa> {
  const db = getServiceClient()
  const APP = appUrl(), ACA = academyUrl(), INV = inversionUrl(), COT = (process.env.NEXT_PUBLIC_COTIZA_URL || 'https://cotiza.321archlab.com').replace(/\/+$/, '')
  const [sitio, landings, cursos, pagina, productos, catalogo] = await Promise.all([
    db.from('sitio_empresa').select('publicado,contenido').eq('empresa_id', empresaId).maybeSingle(),
    db.from('landings').select('slug,titulo').eq('estado', 'publicado').eq('empresa_id', empresaId).order('publicado_at', { ascending: false }),
    db.from('academy_cursos').select('slug,titulo').eq('estado', 'publicado').order('publicado_at', { ascending: false }),
    db.from('pagina_personal').select('slug,publicada').eq('publicada', true).limit(1).maybeSingle(),
    db.from('catalogo_aiuda').select('codigo,nombre_es').eq('activo', true).eq('visible_pagina', true),
    db.from('catalogo_321').select('id', { count: 'exact', head: true }).eq('activo', true),
  ])
  const slugPagina = (pagina.data?.slug as string) || (process.env.NEXT_PUBLIC_PAGINA_PERSONAL || 'byroncujano')
  const PP = `${APP}/${slugPagina}`
  const sitioDom = (process.env.SITIO_DOMINIO || '321archlab.com').replace(/^www\./, '')

  const nodos: Nodo[] = [
    { id: 'sitio', nombre: 'Sitio de 321', ruta: `www.${sitioDom}`, url: `https://www.${sitioDom}`, marca: '321', columna: 'entrada', pixel: true,
      que: sitio.data?.publicado ? 'El recorrido de 321: Le Paysage, negocios, proyectos, entregables y Todo 321.' : 'Sin publicar: muestra «Muy pronto».', fuente: 'Marketing → Sitio web' },
    { id: 'cargo_sub', nombre: 'Sitio de inversión en contenedores', ruta: host(INV), url: INV, marca: '321 Cargotectura', columna: 'entrada', pixel: null, que: 'Sitio aparte (no está en este sistema).', fuente: 'Fuera del CRM' },
    { id: 'pagina', nombre: 'Página de Byron', ruta: `${host(APP)}/${slugPagina}`, url: PP, marca: 'Byron', columna: 'entrada', pixel: true, que: 'Página personal: quién es, productos, regalos y cursos.', fuente: 'Marketing → Mi página' },
    { id: 'links', nombre: 'Enlaces de la bio', ruta: `${host(APP)}/${slugPagina}/links`, url: `${PP}/links`, marca: 'Byron', columna: 'entrada', pixel: false, que: 'Árbol de enlaces que va en la bio de las redes.', fuente: 'Marketing → Mi página' },
    { id: 'academy', nombre: 'iAcademy', ruta: host(ACA), url: ACA, marca: 'AiUDA', columna: 'entrada', pixel: false, que: 'Portada de los cursos abiertos.', fuente: 'Academy → Cursos',
      items: (cursos.data || []).map((c) => ({ nombre: c.titulo as string, url: `${ACA}/${c.slug}` })) },
    { id: 'cargotectura', nombre: 'Cargotectura de lujo', ruta: `${host(APP)}/cargotectura`, url: `${APP}/cargotectura`, marca: '321 Cargotectura', columna: 'pagina', pixel: true, que: 'Proyectos en contenedor, «Arma el tuyo» y calculadora.', fuente: 'Proyectos y modelos del sistema' },
    { id: 'costos', nombre: 'Costos de construir con contenedores', ruta: `${host(APP)}/cargotectura/costos`, url: `${APP}/cargotectura/costos`, marca: '321 Cargotectura', columna: 'pagina', pixel: true, que: 'Informe público de costos.', fuente: 'Costos del sistema' },
    { id: 'cotiza', nombre: 'Cotizador de obra', ruta: host(COT), url: COT, marca: '321', columna: 'pagina', pixel: false, que: 'Construcción, cargotectura, diseño, remodelación, administración y corretaje: cotización en PDF y el contacto entra al CRM.', fuente: 'Sitio aparte (repositorio cotizador-321)' },
    { id: 'catalogo', nombre: 'Catálogo disponible', ruta: `${host(APP)}/catalogo-publico`, url: `${APP}/catalogo-publico`, marca: '321', columna: 'pagina', pixel: false, que: `${catalogo.count ?? 0} productos activos del Catálogo 321.`, fuente: 'Catálogo 321' },
    { id: 'roi', nombre: 'Calculadora de rentabilidad', ruta: `${host(APP)}/calculadora-roi`, url: `${APP}/calculadora-roi`, marca: '321 Cargotectura', columna: 'pagina', pixel: false, que: 'Simula lo que deja una suite en Airbnb.', fuente: 'Unidades de rentabilidad' },
    { id: 'landings', nombre: 'Landings de venta', ruta: `${host(APP)}/l/…`, marca: '321', columna: 'pagina', pixel: true, que: `${landings.data?.length || 0} publicadas.`, fuente: 'Marketing → Landings',
      items: (landings.data || []).map((l) => ({ nombre: l.titulo as string, url: `${APP}/l/${l.slug}` })) },
    { id: 'productos', nombre: 'Productos de AiUDA', ruta: `${host(APP)}/${slugPagina}/…`, marca: 'AiUDA', columna: 'pagina', pixel: true, que: `${productos.data?.length || 0} productos visibles en la página.`, fuente: 'Catálogo de AiUDA',
      items: (productos.data || []).map((p) => ({ nombre: p.nombre_es as string, url: `${PP}/${String(p.codigo).toLowerCase().replace(/_/g, '-')}` })) },
    { id: 'regalos', nombre: 'Regalos de la página', ruta: `${host(APP)}/${slugPagina}/regalo-…`, marca: 'Byron', columna: 'pagina', pixel: true, que: 'Herramientas gratis que dejan el contacto.', fuente: 'Página de Byron' },
    { id: 'curso', nombre: 'Landing de cada curso', ruta: `${host(ACA)}/…`, marca: 'AiUDA', columna: 'pagina', pixel: true, que: `${cursos.data?.length || 0} cursos publicados: inscripción y pago.`, fuente: 'Academy → Cursos' },
    { id: 'regalo_ebook', nombre: 'Regalos de los ebooks', ruta: `${host(APP)}/regalo/…`, marca: 'AiUDA', columna: 'pagina', pixel: false, que: 'Descargas de cada ebook.', fuente: 'Academy → Ebooks' },
    { id: 'obra', nombre: 'Avance de obra del propietario', ruta: `${host(APP)}/obra-publica/…`, marca: '321', columna: 'pagina', pixel: false, que: 'Se comparte con un enlace privado por obra.', fuente: 'Obras' },
    { id: 'admin', nombre: 'Informe al propietario', ruta: `${host(APP)}/admin-publica/…`, marca: '321', columna: 'pagina', pixel: false, que: 'Se comparte con un enlace privado por propiedad.', fuente: 'Administración' },
    { id: 'legal', nombre: 'Privacidad y términos', ruta: `${host(APP)}/privacidad · /terminos`, url: `${APP}/privacidad`, marca: 'General', columna: 'pagina', pixel: false, que: 'Documentos legales.', fuente: 'Fijos' },
    { id: 'wa_redes', nombre: 'WhatsApp 321 (redes)', ruta: `wa.me/${whatsappRedes()}`, marca: '321', columna: 'final', pixel: null, que: 'El contacto llega con el tema ya escrito.', fuente: 'Variable de entorno' },
    { id: 'wa_ventas', nombre: 'WhatsApp 321 (ventas)', ruta: `wa.me/${EMPRESA.whatsapp}`, marca: '321', columna: 'final', pixel: null, que: 'Catálogo y calculadora.', fuente: 'Variable de entorno' },
    { id: 'wa_byron', nombre: 'WhatsApp de Byron y AiUDA', ruta: 'wa.me/… (ajustes de la página)', marca: 'Byron', columna: 'final', pixel: null, que: 'El de la página personal y de Academy.', fuente: 'Mi página y Academy' },
    { id: 'pagos', nombre: 'Pagos en línea', ruta: 'PayPhone · PayPal', marca: 'General', columna: 'final', pixel: null, que: 'Compras de la página y de los cursos.', fuente: 'Pasarelas' },
  ]

  const e = (de: string, a: string, como: string): Enlace => ({ de, a, como })
  const enlaces: Enlace[] = [
    e('cargotectura', 'cargo_sub', 'Botón «Invertir»'), e('cargotectura', 'costos', 'Calculadora'), e('cargotectura', 'wa_redes', 'Botones de WhatsApp'),
    e('cotiza', 'sitio', 'Volver al sitio'), e('cotiza', 'cargotectura', 'Cargotectura'), e('cotiza', 'wa_redes', 'WhatsApp'),
    e('costos', 'cargotectura', 'Volver'), e('costos', 'wa_redes', 'WhatsApp'),
    e('catalogo', 'wa_ventas', 'Cada producto'), e('roi', 'wa_ventas', 'Resultado'), e('landings', 'wa_redes', 'Botón de cada landing'),
    e('pagina', 'productos', 'Cada producto'), e('pagina', 'regalos', 'Regalos'), e('pagina', 'curso', 'Cursos'), e('pagina', 'legal', 'Pie'), e('pagina', 'pagos', 'Compras'), e('pagina', 'wa_byron', 'WhatsApp'),
    e('links', 'pagina', 'Centro del árbol'), e('links', 'curso', 'Hasta 3 cursos'), e('links', 'wa_byron', 'WhatsApp'),
    e('productos', 'pagina', 'Volver'), e('productos', 'wa_byron', 'WhatsApp'), e('regalos', 'pagina', 'Volver'), e('regalos', 'productos', 'Producto relacionado'),
    e('academy', 'curso', 'Cada curso'), e('curso', 'wa_byron', 'WhatsApp de Academy'), e('curso', 'pagos', 'Inscripción'),
  ]
  // El sitio: sus enlaces salen de lo publicado (o del borrador si aún no se publica), así el mapa dice lo que el sitio hace hoy.
  const c = ((sitio.data?.publicado ? sitio.data?.contenido : null) || {}) as Contenido
  const urlA = (u: string): string | null => {
    if (!u) return null
    if (u.includes('wa.me/')) return 'wa_redes'
    if (u.startsWith(INV)) return 'cargo_sub'
    if (u.startsWith(COT)) return 'cotiza'
    if (/\/(privacidad|terminos)/.test(u)) return 'legal'
    if (u.startsWith(ACA)) return 'curso'
    const r = u.replace(APP, '')
    if (/^\/(cargotectura|proyectos)\/costos/.test(r)) return 'costos'
    if (/^\/(cargotectura|proyectos)\b/.test(r)) return 'cargotectura'
    if (r.startsWith('/catalogo-publico')) return 'catalogo'
    if (r.startsWith('/calculadora-roi')) return 'roi'
    if (r.startsWith('/l/')) return 'landings'
    if (r.startsWith(`/${slugPagina}`)) return 'pagina'
    return null
  }
  const desdeSitio = new Map<string, string>()
  for (const x of (c.todo?.enlaces || []) as Record<string, unknown>[]) { const a = urlA(String(x.url || '')); if (a && !desdeSitio.has(a)) desdeSitio.set(a, `Todo 321: ${x.titulo}`) }
  for (const x of (c.negocios?.items || []) as Record<string, unknown>[]) { const a = urlA(String(x.destino || '')); if (a && !desdeSitio.has(a)) desdeSitio.set(a, `Negocio «${x.titulo}»`) }
  const p0 = ((c.proyectos?.todos as string) || ''); const ap = urlA(p0); if (ap && !desdeSitio.has(ap)) desdeSitio.set(ap, 'Todos los proyectos')
  if (((c.todo?.academy_cursos as string[]) || []).length && !desdeSitio.has('curso')) desdeSitio.set('curso', 'Todo 321: cursos')
  if ((landings.data || []).length) desdeSitio.set('landings', 'Todo 321: landings publicadas')
  desdeSitio.set('legal', 'Pie: privacidad y términos')
  desdeSitio.set('wa_redes', 'Negocios, entregables y «¿Qué quieres hacer?»')
  for (const [a, como] of desdeSitio) enlaces.push(e('sitio', a, como))

  return { nodos, enlaces, leido_at: new Date().toISOString() }
}
