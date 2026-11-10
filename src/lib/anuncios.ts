// CATÁLOGO DE ANUNCIOS · qué promociona cada anuncio de Meta y a qué precio.
//
// Byron, 2026-09-27: «los anuncios tienen precios que pueden ser promocionales… el agente debe entender
// de qué producto habla el anuncio y saber interpretar si el precio está en rebaja o ha subido. De
// cualquier forma el agente respeta el precio del anuncio». Y: «que el agente se nutra de los datos del
// CRM: si toma precios del Sheets puede quedar desactualizado».
//
// Cómo funciona:
//   1. `sincronizarAnuncios` trae de la API de Meta todos los anuncios de las cuentas publicitarias en uso con su texto real.
//      Del texto se detectan precios y metros (regla fija, sin IA) y se propone el producto del catálogo.
//   2. Una persona confirma el producto y el precio en Marketing → Anuncios («revisado»).
//   3. `contextoAgente` es lo único que lee el agente de WhatsApp: el catálogo vigente con sus precios y,
//      si el cliente llegó por un anuncio en las últimas 24 horas, qué producto es y si el precio del
//      anuncio es promoción. Pasadas las 24 horas, el anuncio deja de existir para el agente.
import { reglasActivas } from '@/lib/aprendizaje'
import { getServiceClient } from './supabase'
import { cuentasEnUso } from './meta-cuentas'
import { desde321 } from './precios/lista'

const GRAPH = 'https://graph.facebook.com/v22.0'
/** Cuánto tiempo el anuncio marca la intención del cliente. Después manda la conversación. */
export const HORAS_INTENCION_ANUNCIO = 24

export type Anuncio = {
  id: string
  nombre: string | null
  campana: string | null
  estado: string | null
  titulo: string | null
  texto: string | null
  creado_en: string | null
  producto_id: string | null
  precio_anuncio: number | null
  es_promo: boolean | null
  promo_hasta: string | null
  detectado: { precios: number[]; metros: number[]; producto_sugerido?: string | null } | null
  revisado: boolean
}

/** Precios escritos en el texto: «$23.000», «$23K», «23,000 USD», «desde $8000». */
export function detectarPrecios(texto: string) {
  const out = new Set<number>()
  const t = texto.replace(/\s+/g, ' ')
  for (const m of t.matchAll(/\$\s?(\d{1,3}(?:[.,]\d{3})+|\d+(?:[.,]\d+)?)\s?(k|mil)?\b/gi)) {
    let v = Number(m[1].replace(/[.,](?=\d{3}\b)/g, '').replace(',', '.'))
    if (m[2]) v *= 1000
    if (v >= 500) out.add(Math.round(v))
  }
  for (const m of t.matchAll(/(\d{1,3}(?:[.,]\d{3})+)\s?(usd|dólares|dolares)/gi)) out.add(Number(m[1].replace(/[.,]/g, '')))
  return [...out].sort((a, b) => a - b)
}

export function detectarMetros(texto: string) {
  return [...new Set([...texto.matchAll(/(\d{2,4})\s?m(?:2|²|ts2)/gi)].map((m) => Number(m[1])))]
}

async function graph(path: string, params: Record<string, string>) {
  const token = process.env.META_PAGE_ACCESS_TOKEN
  if (!token) throw new Error('Falta la conexión con Meta')
  const url = `${GRAPH}/${path}?${new URLSearchParams({ ...params, access_token: token })}`
  const d = await (await fetch(url, { cache: 'no-store' })).json()
  if (d?.error) throw new Error(d.error.message || 'Meta no respondió')
  return d
}

/** El texto de un anuncio, esté armado como enlace, video o variantes dinámicas. */
function textoDe(creative: any) {
  const oss = creative?.object_story_spec || {}
  const ld = oss.link_data || oss.video_data || {}
  const af = creative?.asset_feed_spec || {}
  return {
    titulo: creative?.title || ld.name || ld.title || af.titles?.[0]?.text || null,
    texto: creative?.body || ld.message || af.bodies?.[0]?.text || null,
  }
}

const CAMPOS_ANUNCIO = 'id,name,effective_status,created_time,campaign{name},creative{title,body,object_story_spec,asset_feed_spec}'

/** La fila de la tabla `anuncios` para un anuncio de Meta. Lo que una persona ya revisó (producto y precio) no se pisa. */
function filaDe(a: any, catalogo: any[] | null, revisado: boolean): Record<string, unknown> {
  const { titulo, texto } = textoDe(a.creative)
  const todo = `${a.name || ''} ${titulo || ''} ${texto || ''}`
  const precios = detectarPrecios(todo)
  const metros = detectarMetros(todo)
  // Sugerencia de producto: solo por NOMBRE (el nombre del producto aparece en el anuncio). Probado con los 55
  // anuncios reales: sugerir por precio o por m² asociaba «Suite $23K» a una cafetería de $23.000 y un
  // anuncio de inspección a un servicio de IA de $3.000. Lo demás lo confirma una persona.
  const norm = (t: string) => t.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/\s+/g, ' ')
  const oficiales = (catalogo || []).filter((c) => !c.roi_unit_id && c.precio_fuente)
  const sugerido = oficiales.find((c) => norm(todo).includes(norm(String(c.nombre))))
  const base: Record<string, unknown> = {
    id: a.id, nombre: a.name, campana: a.campaign?.name || null, estado: a.effective_status,
    titulo, texto, creado_en: a.created_time,
    detectado: { precios, metros, producto_sugerido: sugerido?.nombre || null },
    sincronizado_at: new Date().toISOString(), updated_at: new Date().toISOString(),
  }
  if (!revisado) {
    base.producto_id = sugerido?.id || null
    base.precio_anuncio = precios.length === 1 ? precios[0] : null
    base.es_promo = sugerido && precios.length === 1 && Number(sugerido.precio) > 0 ? precios[0] < Number(sugerido.precio) : null
  }
  return base
}

const catalogoParaAnuncios = () => getServiceClient().from('catalogo_321').select('id,nombre,precio,metros_cuadrados,roi_unit_id,precio_fuente').eq('activo', true)

export async function sincronizarAnuncios() {
  // Las cuentas en uso (la predeterminada y las de campañas del CRM). Un anuncio de otra cuenta (p. ej. la campaña de Black Friday 2026)
  // lo trae `anuncioAlVuelo` cuando un cliente llega por él: así no entran a la lista anuncios ajenos a la empresa.
  const cuentas = await cuentasEnUso()
  if (!cuentas.length) throw new Error('Falta la cuenta de anuncios de Meta')
  const s = getServiceClient()
  const [{ data: catalogo }, { data: existentes }] = await Promise.all([catalogoParaAnuncios(), s.from('anuncios').select('id,revisado')])
  const revisados = new Set((existentes || []).filter((a) => a.revisado).map((a) => a.id))

  const filas: Record<string, unknown>[] = []
  for (const cuenta of cuentas) {
    let after = ''
    for (let pagina = 0; pagina < 10; pagina++) {
      const d = await graph(`${cuenta}/ads`, { fields: CAMPOS_ANUNCIO, limit: '100', ...(after ? { after } : {}) })
      for (const a of d.data || []) filas.push(filaDe(a, catalogo, revisados.has(a.id)))
      after = d.paging?.next ? d.paging?.cursors?.after : ''
      if (!after) break
    }
  }
  if (filas.length) {
    const { error } = await s.from('anuncios').upsert(filas, { onConflict: 'id' })
    if (error) throw error
  }
  return { anuncios: filas.length, cuentas: cuentas.length }
}

/** Un anuncio que el CRM aún no tiene (nuevo desde la última sincronización): se lee de Meta en el momento y se guarda. */
async function anuncioAlVuelo(id: string) {
  if (!/^\d{6,}$/.test(id)) return null
  try {
    const [a, { data: catalogo }] = await Promise.all([graph(id, { fields: CAMPOS_ANUNCIO }), catalogoParaAnuncios()])
    if (!a?.id) return null
    const fila = filaDe(a, catalogo, false)
    const { data } = await getServiceClient().from('anuncios').upsert(fila, { onConflict: 'id' }).select('*').maybeSingle()
    return data || fila
  } catch { return null }
}

const usd = (n: number) => '$' + Math.round(n).toLocaleString('es-EC')
/** Desde cuándo rige la lista de precios (antes: precios inválidos). Dato de la empresa, no del código. */
export const PRECIOS_VIGENTES_DESDE = process.env.PRECIOS_VIGENTES_DESDE || '2026-11-01'
/** Un anuncio de un producto del catálogo (cargotectura, servicios) obliga a respetar su precio solo si es de la lista vigente
 *  y su producto sigue activo. Los de propiedades (Le Paysage, un departamento) no pasan por aquí: su precio es el del inmueble. */
const esDeCatalogo = (a: any) => !!a.producto_id || /contenedor|container|cargotectura|cabina/i.test(`${a.nombre || ''} ${a.titulo || ''} ${a.texto || ''}`)
const anuncioVigente = (a: any, prod: any) => !esDeCatalogo(a) || (String(a.creado_en || '') >= PRECIOS_VIGENTES_DESDE && (!a.producto_id || !!prod))

/**
 * Lo que recibe el agente de WhatsApp en cada mensaje. Va en sus instrucciones, no en el historial del
 * chat: por eso no se acumula en la memoria ni lo persigue semanas después.
 */
export async function contextoAgente(opts: { anuncioId?: string | null; anuncioAt?: string | null; seguimiento?: string | null }) {
  const s = getServiceClient()
  // Solo precios oficiales: los que tienen su fuente (la lista de 321 migrada de la hoja, o un precio
  // que alguien fijó en el CRM). Quedan fuera las unidades viejas del simulador y las fichas sin precio
  // confirmado: darle a un cliente un precio sin respaldo es peor que ofrecer cotizar.
  const { data: productos } = await s.from('catalogo_321')
    .select('id,nombre,categoria,subcategoria,descripcion_corta,precio,precio_desde,precio_hasta,metros_cuadrados,tiempo_entrega,especificaciones,roi_unit_id,precio_fuente,precio_actualizado_at')
    .eq('activo', true).order('orden')
  const oficiales = (productos || []).filter((p: any) => !p.roi_unit_id && p.precio_fuente)

  const corto = (t: unknown, n = 150) => { const x = String(t || '').replace(/\s+/g, ' ').trim(); return x.length > n ? x.slice(0, n) + '…' : x }
  // El texto del precio sale del mismo formato que la Lista de precios (lib/precios/lista.ts): idéntico en todos lados.
  const precio = (p: any) => desde321(p)?.etiqueta || 'a cotizar'
  const linea = (p: any) => {
    const e = p.especificaciones || {}
    return `- ${p.nombre}${p.metros_cuadrados ? ` (${p.metros_cuadrados} m²)` : ''}: ${precio(p)}` +
      (p.tiempo_entrega ? ` · entrega ${p.tiempo_entrega}` : '') +
      (e.flete_contenedor ? ` · transporte, logística y maniobras ${usd(e.flete_contenedor)} por contenedor fuera de Quito y los valles` : '') +
      (e.nota_precio ? ` · ${e.nota_precio}` : '') +
      // Cuándo se puede ofrecer (p. ej. el acompañamiento de crédito, docs/27): el agente no lo ofrece fuera de esa regla.
      (e.condicion ? ` · OFRÉCELO SOLO SI: ${e.condicion}` : '') +
      // Solo un resumen de lo que incluye: el texto completo repetido en cada producto costaba unos
      // 5.000 tokens por mensaje (medido el 2026-09-27). Los requisitos se dan cuando el cliente avanza.
      (e.incluye ? ` · Incluye: ${corto(e.incluye, 70)}` : '')
  }
  const prods = oficiales.filter((p: any) => p.subcategoria !== 'servicio')
  const servs = oficiales.filter((p: any) => p.subcategoria === 'servicio')
  // Referencias de mercado con fuente (index_series, regla F) para explicar un precio por m²; nunca reemplazan el del catálogo.
  const { data: refs } = await s.from('index_series').select('clave,nombre,valor,fuente').or('clave.like.construccion_m2_%,clave.like.catastro_quito_m2_%')
  const referencias = (refs || []).map((r: any) => `- ${r.nombre}: ${usd(Number(r.valor))}/m² (${String(r.fuente || '').split(' · ').slice(0, 2).join(', ')})`).join('\n')
  const catalogo = [
    prods.length ? 'PRODUCTOS (precio cerrado por unidad):\n' + prods.map(linea).join('\n') : '',
    servs.length ? 'SERVICIOS:\n' + servs.map(linea).join('\n') : '',
    referencias ? 'REFERENCIAS DE MERCADO (solo para explicar por qué cuesta eso; el precio es el del catálogo):\n' + referencias : '',
  ].filter(Boolean).join('\n\n')

  let anuncio: string | null = null
  let horas: number | null = null
  if (opts.anuncioId && opts.anuncioAt) {
    horas = (Date.now() - new Date(opts.anuncioAt).getTime()) / 3600000
    if (horas >= 0 && horas <= HORAS_INTENCION_ANUNCIO) {
      const { data: guardado } = await s.from('anuncios').select('*').eq('id', opts.anuncioId).maybeSingle()
      // Anuncio nuevo (aún sin sincronizar): se lee de Meta en el momento, para que el agente sepa qué le prometió al cliente.
      const a: any = guardado || await anuncioAlVuelo(String(opts.anuncioId))
      if (a) {
        const prod = (productos || []).find((p: any) => p.id === a.producto_id)
        const lineas = [
          `El cliente llegó hace ${Math.max(1, Math.round(horas))} h desde el anuncio «${a.nombre || a.titulo || a.id}».`,
          a.texto ? `Texto del anuncio: «${String(a.texto).slice(0, 500)}»` : '',
          prod ? `Producto que promociona: ${prod.nombre} (precio de catálogo ${precio(prod)}).` : 'El producto del anuncio no está confirmado en el catálogo: usa el texto del anuncio y verifica con el cliente.',
          a.precio_anuncio && anuncioVigente(a, prod) ? `Precio que muestra el anuncio: ${usd(a.precio_anuncio)}${a.es_promo ? ` — es PROMOCIÓN frente al catálogo${a.promo_hasta ? ` (vigente hasta ${a.promo_hasta})` : ''}` : prod?.precio && a.precio_anuncio > prod.precio ? ' — está por encima del catálogo' : ''}. Respeta ese precio para ese producto.` : '',
          // Byron, 2026-11-02: todo precio anterior a la lista vigente es inválido (docs/47 §2b).
          a.precio_anuncio && !anuncioVigente(a, prod) ? `El anuncio muestra ${usd(a.precio_anuncio)}, un precio de antes de la lista vigente: ya no vale. Da el precio del catálogo de arriba y, si el cliente lo menciona, explícale con amabilidad que los precios se actualizaron.` : '',
          a.revisado ? '' : 'Ojo: este anuncio no ha sido revisado por el equipo; si hay dudas de precio, confirma antes de comprometerte.',
        ].filter(Boolean)
        anuncio = lineas.join('\n')
      }
    }
  }

  const reglasAprendidas = await reglasActivas().catch(() => [] as string[])
  const instrucciones = [
    'CATÁLOGO VIGENTE DE 321 (única fuente de precios; no uses otros):',
    catalogo || '- (sin productos cargados: no des precios, ofrece cotizar)',
    '',
    anuncio
      ? `INTENCIÓN INICIAL DEL CLIENTE (solo orienta el primer tramo de la conversación):\n${anuncio}\n` +
        'Si el cliente pregunta por otra cosa o cambia de interés, sigue su último mensaje y deja el anuncio de lado.'
      : 'El cliente no llegó por un anuncio reciente: atiende lo que pregunta en su último mensaje.',
    ...(opts.seguimiento ? ['', 'SEGUIMIENTO RECIBIDO (lo que ya pasó con esta persona; continúa desde aquí, sin repetir):', opts.seguimiento] : []),
    // Las reglas de cómo responder viven solo en las instrucciones únicas del agente (lib/agente-prompt.ts, en n8n desde 2026-10-27): aquí van solo datos.
    ...(reglasAprendidas.length ? ['', 'REGLAS APRENDIDAS DE LAS CONVERSACIONES REALES (cúmplelas):', ...reglasAprendidas.map((r) => `- ${r}`)] : []),
  ].join('\n')

  return { instrucciones, anuncio_vigente: !!anuncio, horas_desde_anuncio: horas }
}
