// Guardados de Instagram → referencias y estilos (Byron, 2026-11-08: «quiero que mi sistema detecte los post que guardo en cada cuenta y tome
// esos posts, reels, carruseles, etc. como referencia para hacerlo, y si es motion graphics lo tome como estilo; si se repite, no hace dos veces
// el mismo estilo»).
// La API oficial de Meta no entrega los guardados: los lee el navegador con la sesión de cada cuenta (scripts/guardados/leer-guardados.js) y
// los manda aquí (POST /api/marketing/guardados). Aquí: se descartan los ya vistos, se clasifica cada uno (motion graphics o contenido, y su
// tema), se copia su medio a nuestro Storage (los enlaces de Instagram caducan) y queda en la Biblioteca. Los de motion graphics piden un
// estilo nuevo a la PC, uno por creador (si ya hay un estilo sacado de ese creador, no se crea otro). La producción continua toma los de
// contenido como referencia a recrear (siguienteGuardado). Todo sale de datos: otra empresa lo usa con sus cuentas.
import type { Db as DbTablas } from '@/lib/marketing/produccion-continua'
import { destinoDe, permitidaEn } from '@/lib/marketing/destino-referencia'

// Cliente de Supabase: tablas y Storage (los medios se copian a nuestro almacenamiento)
type Db = DbTablas & { storage?: any }   // eslint-disable-line @typescript-eslint/no-explicit-any -- cliente de Supabase sin tipos de tablas

const BUCKET = 'ai-generated-ads'
const MAX_VIDEO = 30 * 1024 * 1024        // disco del plan gratis: no se guardan videos más grandes (queda la miniatura y el enlace)
export const ESTILOS_POR_TANDA = 2        // estilos nuevos que se piden a la PC por tanda (cada uno ocupa al agente ~1 h)
const HOSTS_MEDIO = /^https:\/\/[a-z0-9.-]*(cdninstagram\.com|fbcdn\.net)\//i   // solo se bajan medios de Instagram (nada de URLs arbitrarias)

export type ClaseGuardado = 'motion_graphics' | 'contenido' | 'sin_clasificar'
export type TemaGuardado = 'cargotectura' | 'arquitectura' | 'obra' | 'inmobiliario' | 'ia' | 'marketing' | 'humor' | 'otro'
const TEMAS: TemaGuardado[] = ['cargotectura', 'arquitectura', 'obra', 'inmobiliario', 'ia', 'marketing', 'humor', 'otro']
/** Qué línea de negocio puede usar un guardado de cada tema (las marcas declaran sus líneas en su ficha). */
/** Para qué guardó Byron la publicación (2026-11-11: «si un guardado habla de yoga pero lo guardé por los dibujos, ¿vas a tomar la promesa de
 *  usar pantalones ajustados para hacer yoga?»). estilo = lo valioso es lo gráfico (va al catálogo de estilos, nunca como tema);
 *  idea = su tema o mensaje sirve a nuestras marcas; formato = su estructura (cómo abre, ritmo, cómo revela y cierra) sirve aunque el tema no
 *  sea nuestro; anuncio = publicidad a replicar con nuestra oferta. Sirve para más de una cosa a la vez.
 *  Byron (2026-11-11, noche): «no debe hablar del tema original solo si el original no tiene nada que ver con lo que comunica cada una de mis
 *  marcas». Regla fija: tema nuestro → idea SIEMPRE (su valor se usa, aunque sea motion graphics guardado por el dibujo); tema ajeno → nunca
 *  idea, solo forma o dibujo. */
export interface SirveGuardado { estilo: boolean; idea: boolean; formato: boolean; anuncio: boolean }
export const LINEA_DE_TEMA: Record<TemaGuardado, string | null> = { cargotectura: 'inmobiliaria', arquitectura: 'inmobiliaria', obra: 'inmobiliaria', inmobiliario: 'inmobiliaria', ia: 'ia', marketing: null, humor: null, otro: null }

export interface ItemGuardado {
  codigo: string; usuario: string; formato: 'reel' | 'carrusel' | 'foto'; texto?: string
  miniatura?: string; video?: string; imagenes?: string[]; segundos?: number
}
export interface ResultadoGuardados { cuenta: string; recibidos: number; nuevos: number; ya_vistos: number; guardados: number; estilos_pedidos: string[]; estilo_repetido: number; errores: string[] }

const limpiarCuenta = (s: string) => String(s || '').replace(/^@/, '').trim().toLowerCase().replace(/[^a-z0-9._]/g, '').slice(0, 30)
const medioValido = (u?: string) => !!u && HOSTS_MEDIO.test(u)

/** Normaliza lo que manda el navegador (solo campos conocidos, URLs solo de Instagram). */
export function normalizarItems(crudos: unknown): ItemGuardado[] {
  if (!Array.isArray(crudos)) return []
  const out: ItemGuardado[] = []
  for (const c of crudos.slice(0, 500) as Record<string, unknown>[]) {
    const codigo = String(c?.codigo || '').trim()
    if (!/^[A-Za-z0-9_-]{5,40}$/.test(codigo)) continue
    const formato = c.formato === 'reel' || c.formato === 'carrusel' ? c.formato : 'foto'
    out.push({ codigo, usuario: limpiarCuenta(String(c.usuario || '')), formato, texto: String(c.texto || '').slice(0, 2000) || undefined,
      miniatura: medioValido(c.miniatura as string) ? String(c.miniatura) : undefined, video: medioValido(c.video as string) ? String(c.video) : undefined,
      imagenes: Array.isArray(c.imagenes) ? (c.imagenes as string[]).filter(medioValido).slice(0, 10) : undefined,
      segundos: Number(c.segundos) > 0 ? Math.round(Number(c.segundos)) : undefined })
  }
  return out
}

/** Motion graphics o contenido, y su tema: un modelo mira la miniatura y el texto (no escribe ningún número; solo etiqueta). */
export async function clasificarGuardado(it: ItemGuardado, miniaturaPublica: string | null): Promise<{ clase: ClaseGuardado; tema: TemaGuardado; anuncio: boolean; sirve: SirveGuardado | null; motivo: string }> {
  const clave = process.env.OPENAI_API_KEY
  if (!clave) return { clase: 'sin_clasificar', tema: 'otro', anuncio: false, sirve: null, motivo: 'sin llave del modelo en el servidor' }
  const pedido = `Clasifica una publicación de Instagram guardada como referencia de contenido.
Cuenta: @${it.usuario}. Formato: ${it.formato}${it.segundos ? ` (${it.segundos} s)` : ''}. Texto: «${(it.texto || '').slice(0, 600)}».
1) clase: "motion_graphics" si lo principal es animación gráfica hecha por diseño (tipografía animada, interfaces o pantallas animadas, ilustración o personajes animados 2D/3D, infografía animada, objetos 3D renderizados); "contenido" si es una persona hablando, video grabado real, fotos, o un carrusel/post de texto o diseño estático.
2) tema: uno de ${TEMAS.join(', ')} (cargotectura = casas, cabañas o locales hechos con contenedores marítimos; ia = inteligencia artificial, herramientas de IA, automatización; obra = construcción y sus procesos; inmobiliario = comprar, vender, arrendar, invertir; marketing = redes, ventas, anuncios).
3) anuncio: true si es publicidad de un negocio que vende un producto o servicio concreto (muestra la oferta o el precio, o pide comprar, cotizar o escribir); false si es contenido que enseña, entretiene o informa.
4) sirve: para qué la guardaría un director creativo de estas marcas (321: inmobiliaria, desarrollo, cargotectura, arquitectura; AiUDA y Byron: inteligencia artificial y negocios). Marca cada uno true o false:
   - estilo: lo valioso es lo gráfico (dibujo, personajes, ilustración, tipografía, paleta, animación, dirección de arte).
   - idea: su tema o su mensaje le sirve a estas marcas (el sistema lo decide por el tema; puedes dejarlo en false).
   - formato: su estructura sirve aunque el tema sea ajeno (forma de abrir, ritmo, cómo revela, cómo cierra, recurso narrativo).
   - anuncio: es publicidad cuya forma de vender se puede replicar con la oferta de estas marcas.
Responde solo JSON: {"clase":"…","tema":"…","anuncio":true,"sirve":{"estilo":false,"idea":true,"formato":false,"anuncio":false},"motivo":"una frase"}`
  try {
    const r = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST', headers: { Authorization: `Bearer ${clave}`, 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(30000),
      body: JSON.stringify({ model: process.env.REDES_MODELO || 'gpt-4.1-mini', temperature: 0, response_format: { type: 'json_object' },
        messages: [{ role: 'user', content: [{ type: 'text', text: pedido }, ...(miniaturaPublica ? [{ type: 'image_url', image_url: { url: miniaturaPublica, detail: 'low' } }] : [])] }] }),
    })
    const j = await r.json()
    const o = JSON.parse(j.choices?.[0]?.message?.content || '{}')
    const clase: ClaseGuardado = o.clase === 'motion_graphics' || o.clase === 'contenido' ? o.clase : 'sin_clasificar'
    const tema: TemaGuardado = TEMAS.includes(o.tema) ? o.tema : 'otro'
    const sv = o.sirve && typeof o.sirve === 'object' ? o.sirve : null
    // Candado fijo: un tema ajeno nunca es idea (aunque el modelo diga que sí)
    const sirve: SirveGuardado | null = sv ? { estilo: sv.estilo === true, idea: tema !== 'otro', formato: sv.formato === true, anuncio: sv.anuncio === true || o.anuncio === true } : null
    return { clase, tema, anuncio: o.anuncio === true, sirve, motivo: String(o.motivo || '').slice(0, 200) }
  } catch (e) {
    return { clase: 'sin_clasificar', tema: 'otro', anuncio: false, sirve: null, motivo: `no se pudo clasificar: ${(e as Error).message.slice(0, 80)}` }
  }
}

/** Baja un medio de Instagram y lo sube a nuestro Storage. null si no se pudo o pesa de más. */
async function copiarMedio(db: Db, url: string | undefined, path: string, tipo: string, max = MAX_VIDEO): Promise<string | null> {
  if (!medioValido(url) || !db.storage) return null
  try {
    const r = await fetch(url!, { signal: AbortSignal.timeout(90000) })
    if (!r.ok) return null
    const datos = Buffer.from(await r.arrayBuffer())
    if (datos.length > max || datos.length < 1000) return null
    const up = await db.storage.from(BUCKET).upload(path, datos, { contentType: tipo, upsert: true })
    return up.error ? null : db.storage.from(BUCKET).getPublicUrl(path).data.publicUrl
  } catch { return null }
}

/** ¿Ya hay un estilo sacado de este creador? (pedido o creado; los retirados también cuentan: no se vuelve a pedir). */
async function estilosPorCreador(db: Db): Promise<Set<string>> {
  const { data } = await db.from('estudio_biblioteca').select('contenido').eq('tipo', 'estilo')
  const s = new Set<string>()
  for (const f of (data || []) as { contenido?: { referencia_cuenta?: string; referencia_url?: string } }[]) {
    const c = f.contenido || {}
    if (c.referencia_cuenta) s.add(limpiarCuenta(c.referencia_cuenta))
    const m = String(c.referencia_url || '').match(/estudio\/referencias\/([a-z0-9._]+)-[A-Za-z0-9_-]{5,}\.mp4/i)   // los pedidos desde una referencia de Instagram
    if (m) s.add(m[1].toLowerCase())
  }
  return s
}

/** Procesa una tanda de guardados de UNA cuenta (la que los guardó). Escrituras en lote y con pausa (disco limitado, regla H). */
export async function procesarGuardados(db: Db, cuentaQueGuardo: string, crudos: unknown, op: { actor?: string | null; probar?: boolean } = {}): Promise<ResultadoGuardados> {
  const cuenta = limpiarCuenta(cuentaQueGuardo)
  const items = normalizarItems(crudos)
  const res: ResultadoGuardados = { cuenta, recibidos: items.length, nuevos: 0, ya_vistos: 0, guardados: 0, estilos_pedidos: [], estilo_repetido: 0, errores: [] }
  if (!cuenta || !items.length) return res
  // Ya vistos: cualquier ficha de la Biblioteca con ese código (guardado, referencia subida a mano u original)
  const codigos = [...new Set(items.map((i) => i.codigo))]
  const { data: vistos } = await db.from('estudio_biblioteca').select('contenido->>codigo').eq('tipo', 'archivo').in('contenido->>codigo', codigos)
  const ya = new Set(((vistos || []) as { codigo: string }[]).map((v) => v.codigo))
  const nuevos = items.filter((i, k) => !ya.has(i.codigo) && items.findIndex((x) => x.codigo === i.codigo) === k)
  res.ya_vistos = items.length - nuevos.length
  res.nuevos = nuevos.length
  if (op.probar) return res
  const creadores = await estilosPorCreador(db)
  // Candidatos a estilo de tandas anteriores que esperan turno (solo se piden ESTILOS_POR_TANDA por vez)
  const filas: Record<string, unknown>[] = []
  for (const it of nuevos.slice(0, 60)) {   // tope por tanda: lo demás entra en la siguiente (Instagram los vuelve a mandar)
    const base = `estudio/guardados/${cuenta}/${it.usuario || 'cuenta'}-${it.codigo}`
    const mini = await copiarMedio(db, it.miniatura || it.imagenes?.[0], `${base}.jpg`, 'image/jpeg', 5 * 1024 * 1024)
    const cl = await clasificarGuardado(it, mini)
    // El medio: video (reel), láminas (carrusel) o la foto
    let url: string | null = null, urls: string[] | undefined
    if (it.formato === 'reel') url = await copiarMedio(db, it.video, `${base}.mp4`, 'video/mp4')
    else if (it.formato === 'carrusel') {
      urls = []
      for (const [k, u] of (it.imagenes || []).entries()) { const x = await copiarMedio(db, u, `${base}-${String(k + 1).padStart(2, '0')}.jpg`, 'image/jpeg', 5 * 1024 * 1024); if (x) urls.push(x) }
      url = urls[0] || mini
    } else url = mini
    if (!url && !mini) { res.errores.push(`${it.codigo}: Instagram no entregó el medio`); continue }
    const gancho = (it.texto || '').split('\n').map((l) => l.trim()).find(Boolean)?.slice(0, 80) || it.codigo
    const esMotion = cl.clase === 'motion_graphics' && it.formato === 'reel' && !!url
    filas.push({
      tipo: 'archivo', motor: 'ambos', nombre: `Guardado @${it.usuario} · ${gancho}`.slice(0, 140),
      descripcion: esMotion ? 'Motion graphics guardado: se usa para sacar un estilo propio, no se recrea tal cual.' : 'Guardado de Instagram: referencia para recrear con nuestra voz y estilo.',
      preview_url: mini, created_by: op.actor || null,
      tags: ['guardado', `guardado:${cuenta}`, esMotion ? 'referencia-estilo' : 'referencia', it.formato, cl.tema, it.usuario].filter(Boolean).slice(0, 10),
      contenido: { url: url || mini, ...(urls?.length ? { urls } : {}), clase: it.formato === 'reel' ? 'video' : it.formato === 'carrusel' ? 'carrusel' : 'imagen',
        cuenta: it.usuario, codigo: it.codigo, enlace: `https://www.instagram.com/${it.formato === 'reel' ? 'reel' : 'p'}/${it.codigo}/`, texto: it.texto || null,
        guardado: { por: cuenta, clase: cl.clase, tema: cl.tema, anuncio: cl.anuncio, ...(cl.sirve ? { sirve: cl.sirve } : {}), motivo: cl.motivo, visto_at: new Date().toISOString(), video_sin_copiar: it.formato === 'reel' && !url },
        ...(esMotion ? { estilo: creadores.has(it.usuario) ? 'repetido' : 'candidato' } : {}) },
    })
    if (esMotion && creadores.has(it.usuario)) res.estilo_repetido++
    await new Promise((s) => setTimeout(s, 150))
  }
  if (filas.length) {
    const { error } = await db.from('estudio_biblioteca').insert(filas)
    if (error) { res.errores.push(error.message); return res }
    res.guardados = filas.length
  }
  // Ya no se pide un estilo por guardado (Byron, 2026-11-11: «si por cada guardado creas un estilo vamos a llenarnos de estilos y no de
  // contenido… hay que pensarlo mejor»). Los motion graphics quedan como candidatos hasta que se decida cómo agruparlos; `pedirEstilos`
  // queda para cuando él lo apruebe.
  return res
}

/** Pide a la PC hasta ESTILOS_POR_TANDA estilos nuevos desde los motion graphics candidatos, uno por creador (nunca dos del mismo). */
export async function pedirEstilos(db: Db, actor: string | null): Promise<string[]> {
  const { data: cand } = await db.from('estudio_biblioteca').select('id,nombre,contenido').eq('tipo', 'archivo').eq('contenido->>estilo', 'candidato').order('created_at', { ascending: true }).limit(40)
  const lista = (cand || []) as { id: string; nombre: string; contenido: { url: string; cuenta: string; codigo: string; guardado?: { por?: string } } }[]
  if (!lista.length) return []
  const creadores = await estilosPorCreador(db)
  const { data: est } = await db.from('estudio_biblioteca').select('nombre,contenido').eq('tipo', 'estilo').in('contenido->>estado', ['aprobado', 'por_aprobar', 'por_crear', 'creando'])
  const existentes = ((est || []) as { nombre: string; contenido: { corta?: string } }[]).map((e) => `- ${e.nombre}${e.contenido?.corta ? `: ${e.contenido.corta}` : ''}`).join('\n')
  const pedidos: string[] = [], repetidos: string[] = []
  for (const c of lista) {
    const quien = limpiarCuenta(c.contenido.cuenta)
    if (creadores.has(quien)) { repetidos.push(c.id); continue }
    if (pedidos.length >= ESTILOS_POR_TANDA) break
    const { error } = await db.from('estudio_biblioteca').insert({
      tipo: 'estilo', motor: 'hyperframes', nombre: `Estilo nuevo desde @${quien} (analizando la referencia…)`, tags: ['estilo-reel', 'desde-guardado'], created_by: actor,
      preview_url: null,
      contenido: { kit: 'reel', estado: 'por_crear', referencia_url: c.contenido.url, referencia_cuenta: quien, guardado_id: c.id,
        indicaciones: `Sale de un motion graphics que Byron guardó en Instagram (@${c.contenido.guardado?.por || ''}). Saca su lenguaje visual (ritmo, tipografía, transiciones, composición, color) para un estilo PROPIO; no lo recrees tal cual ni nombres la cuenta.\n`
          + `ANTES de crear el kit, compáralo con estos estilos que ya existen. Si es el mismo lenguaje visual que uno de ellos (aunque cambie el tema), NO crees uno nuevo: escribe en NOTAS.md «DUPLICADO DE: <nombre>» y termina.\n${existentes || '(ninguno)'}` },
    })
    if (error) continue
    creadores.add(quien)
    pedidos.push(quien)
    await db.from('estudio_biblioteca').update({ contenido: { ...c.contenido, estilo: 'pedido' } }).eq('id', c.id)
  }
  for (const id of repetidos) {   // del mismo creador que un estilo que ya existe: queda como referencia extra, sin estilo nuevo
    const c = lista.find((x) => x.id === id)!
    await db.from('estudio_biblioteca').update({ contenido: { ...c.contenido, estilo: 'repetido' } }).eq('id', id)
    await new Promise((s) => setTimeout(s, 100))
  }
  return pedidos
}

export interface GuardadoReferencia { id: string; nombre: string; url: string; urls?: string[]; texto: string | null; cuenta: string; tema: string; tipos?: string[]; anuncio?: boolean; sirve?: SirveGuardado; motion?: boolean }
/** ¿Lo puede usar la producción? Solo si sirve como idea, formato o anuncio. Sin clasificación nueva: solo si su tema es de los nuestros. */
export const usableEnProduccion = (g: { tema: TemaGuardado; anuncio?: boolean; sirve?: SirveGuardado }) =>
  g.tema !== 'otro' || !!g.anuncio || !!g.sirve?.formato || !!g.sirve?.anuncio
interface GuardadoInfo { por: string; tema: TemaGuardado; clase: ClaseGuardado; anuncio?: boolean; sirve?: SirveGuardado; video_sin_copiar?: boolean }
interface CuentaQueGuarda { lineas: string[]; para_todas: boolean }

/** Las cuentas de las marcas: sus líneas y si lo que guardan sirve a todas (ficha de la marca: contenido.guardados.para_todas). */
async function cuentasQueGuardan(db: Db): Promise<Map<string, CuentaQueGuarda>> {
  const { data } = await db.from('estudio_biblioteca').select('contenido').eq('tipo', 'marca')
  const m = new Map<string, CuentaQueGuarda>()
  for (const f of (data || []) as { contenido?: { cuenta?: string; identidad?: { lineas?: string[] }; guardados?: { para_todas?: boolean } } }[]) {
    const c = limpiarCuenta(f.contenido?.cuenta || '')
    if (c) m.set(c, { lineas: f.contenido?.identidad?.lineas || [], para_todas: !!f.contenido?.guardados?.para_todas })
  }
  return m
}

/** ¿A esta marca le sirve este guardado? (Byron, 2026-11-10: «en la cuenta de Byron está guardado lo que puede ser útil para todas las
 *  marcas; en 321 guardo cargotectura, ejemplos de anuncios para replicar a nuestro negocio, y cosas de IA»). Exportada para probarla.
 *  - Cuenta «para todas»: cada guardado va a las marcas de la línea de su tema; los de tema sin línea (marketing, humor…), a cualquiera.
 *  - Otra cuenta: lo suyo es suyo (su línea y los temas sin línea; los anuncios se replican para su propio negocio); lo de una línea que
 *    no es la suya (IA guardada en 321, anuncio o no) va a las marcas de esa línea. */
export function sirveA(g: GuardadoInfo, marca: { cuenta: string; lineas: string[] }, cuentas: Map<string, CuentaQueGuarda>): boolean {
  const linea = LINEA_DE_TEMA[g.tema] || null
  const quien = cuentas.get(g.por)
  if (quien?.para_todas) return !linea || marca.lineas.includes(linea)
  const propia = !linea || !quien || quien.lineas.includes(linea)   // un anuncio de IA guardado en 321 también va a la línea IA
  return propia ? g.por === marca.cuenta : !!linea && marca.lineas.includes(linea)
}

/** El guardado de contenido más antiguo sin usar que le sirve a esta marca (reglas en `sirveA`). */
export async function siguienteGuardado(db: Db, op: { cuentaMarca: string; marcaId?: string; lineas: string[]; tipo: 'reel' | 'carrusel'; excluir?: string[] }): Promise<GuardadoReferencia | null> {
  const cuenta = limpiarCuenta(op.cuentaMarca)
  const formatos = op.tipo === 'reel' ? ['reel'] : ['carrusel', 'foto']
  const { data } = await db.from('estudio_biblioteca').select('id,nombre,tags,contenido').eq('tipo', 'archivo').contains('tags', ['guardado'])
    .is('contenido->guardado->>usado_en', null).order('created_at', { ascending: true }).limit(200)
  const filas = (data || []) as { id: string; nombre: string; tags: string[]; contenido: { url: string; urls?: string[]; texto: string | null; cuenta: string; guardado: GuardadoInfo; destino?: unknown } }[]
  const cuentas = await cuentasQueGuardan(db)
  // Lo que Byron decidió en la tarjeta (2026-11-19) manda: elegido para esta cuenta → sirve; para otras → no. Sin decidir: reglas automáticas.
  const decide = (f: (typeof filas)[number]) => {
    const d = permitidaEn(destinoDe(f.contenido)?.cuentas, op.marcaId)
    return d === null ? usableEnProduccion(f.contenido.guardado) && sirveA(f.contenido.guardado, { cuenta, lineas: op.lineas }, cuentas) : d
  }
  const sirve = filas.find((f) => !op.excluir?.includes(f.id) && f.contenido.guardado && !f.contenido.guardado.video_sin_copiar
    && formatos.some((x) => f.tags.includes(x)) && decide(f))
  return sirve ? { id: sirve.id, nombre: sirve.nombre, url: sirve.contenido.url, urls: sirve.contenido.urls, texto: sirve.contenido.texto, cuenta: sirve.contenido.cuenta, tipos: destinoDe(sirve.contenido)?.tipos,
    tema: sirve.contenido.guardado.tema, anuncio: !!sirve.contenido.guardado.anuncio, sirve: sirve.contenido.guardado.sirve, motion: sirve.contenido.guardado.clase === 'motion_graphics' } : null
}

/** Vuelve a clasificar (tema y si es anuncio) los guardados de contenido sin usar; la clase no cambia (ya pudo pedir su estilo). */
export async function reclasificarGuardados(db: Db, op: { cuenta?: string; tope?: number } = {}): Promise<{ revisados: number; cambiados: number }> {
  let q = db.from('estudio_biblioteca').select('id,preview_url,tags,contenido').eq('tipo', 'archivo').contains('tags', ['guardado']).is('contenido->guardado->>usado_en', null)
  if (op.cuenta) q = q.eq('contenido->guardado->>por', limpiarCuenta(op.cuenta))
  const { data } = await q.order('created_at', { ascending: true }).limit(Math.min(op.tope || 60, 120))
  let cambiados = 0
  const filas = (data || []) as { id: string; preview_url: string | null; tags: string[]; contenido: { cuenta: string; texto: string | null; codigo: string; guardado: GuardadoInfo & Record<string, unknown> } }[]
  for (const f of filas) {
    const formato = f.tags.includes('reel') ? 'reel' : f.tags.includes('carrusel') ? 'carrusel' : 'foto'
    const cl = await clasificarGuardado({ codigo: f.contenido.codigo, usuario: f.contenido.cuenta, formato, texto: f.contenido.texto || undefined }, f.preview_url)
    if (cl.clase === 'sin_clasificar' || (cl.tema === f.contenido.guardado.tema && cl.anuncio === !!f.contenido.guardado.anuncio && JSON.stringify(cl.sirve) === JSON.stringify(f.contenido.guardado.sirve))) continue
    const tags = [...f.tags.filter((t) => t !== f.contenido.guardado.tema), cl.tema].slice(0, 10)
    await db.from('estudio_biblioteca').update({ tags, contenido: { ...f.contenido, guardado: { ...f.contenido.guardado, tema: cl.tema, anuncio: cl.anuncio, ...(cl.sirve ? { sirve: cl.sirve } : {}) } } }).eq('id', f.id)
    cambiados++
    await new Promise((s) => setTimeout(s, 150))
  }
  return { revisados: filas.length, cambiados }
}

/** Marca los guardados como usados por una pieza (no se vuelven a tomar). Uno por uno con pausa: son pocos por tanda. */
export async function marcarGuardadosUsados(db: Db, usos: { guardado_id: string; pieza_id: string }[]) {
  for (const u of usos) {
    const { data } = await db.from('estudio_biblioteca').select('contenido').eq('id', u.guardado_id).maybeSingle()
    const c = (data as { contenido?: { guardado?: Record<string, unknown> } } | null)?.contenido
    if (!c) continue
    await db.from('estudio_biblioteca').update({ contenido: { ...c, guardado: { ...(c.guardado || {}), usado_en: u.pieza_id, usado_at: new Date().toISOString() } } }).eq('id', u.guardado_id)
    await new Promise((s) => setTimeout(s, 100))
  }
}

/** El adjunto que el agente recibe para recrear el guardado (mismo formato que «Recrear desde una referencia»). */
export function adjuntoDeGuardado(g: GuardadoReferencia) {
  return { tipo: 'referencia', nombre: g.nombre, url: g.url, ...(g.urls?.length ? { urls: g.urls } : {}),
    texto: [g.tema === 'otro' && !g.anuncio
      ? `REFERENCIA DE FORMA: un post que Byron guardó por SU FORMA, no por su tema (habla de ${g.tema === 'otro' ? 'algo ajeno a esta cuenta' : g.tema}). Toma solo la estructura: cómo abre, el ritmo, cómo revela y cómo cierra. El tema lo eliges tú de los pilares de esta cuenta y nunca hablas del tema del original.`
      : 'REFERENCIA A RECREAR: un post que Byron guardó en Instagram porque le sirve a esta cuenta. Toma su idea, su ángulo y su remate y hazlo nuestro, con la voz del estilo y para el público de esta cuenta.',
      g.anuncio ? 'ES UN ANUNCIO DE OTRO NEGOCIO que Byron guardó para replicarlo al nuestro: copia su estructura, su gancho y su forma de pedir la acción, pero vendiendo lo que vende esta cuenta, con productos, precios y condiciones REALES de su catálogo (si no los tienes, sin cifras). Nunca la marca, el producto ni el precio del original.' : '',
      g.tipos?.length ? `Byron la eligió para contenido de: ${g.tipos.join(', ')}. Haz la pieza de ese tipo.` : '',
      g.texto ? `Texto del original: ${g.texto.slice(0, 1500)}` : ''].filter(Boolean).join('\n') }
}
