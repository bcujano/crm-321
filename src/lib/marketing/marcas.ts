// Marcas y líneas de negocio (Byron, 2026-10-31: «dejemos todo bien establecido para no tener problemas… no quiero más errores»).
// Un solo lugar: la ficha de cada marca (Biblioteca, tipo «marca», contenido.identidad) dice quién habla, qué líneas puede ofrecer, a qué
// WhatsApp manda y qué no puede nombrar. Toda pieza toma su cuenta, su marca de agua, sus entregables y sus reglas de aquí.
//   321   → línea inmobiliaria (321 Soluciones Inmobiliarias SAS). Nunca cursos ni AiUDA.
//   AiUDA → línea IA (sistemas a la medida e iAcademy). Única que vende cursos. Nunca nombra 321.
//   Byron → las dos líneas (dueño de las dos); nunca ofrece cursos.
// Ver docs/43-marcas.md. El motor (postpro-321, motor/marcas.py) aplica las mismas reglas en la revisión de cada pieza.
import { listarEntregables, type Entregable } from '@/lib/entregables'
import { conPalabrasDelCatalogo, listarRecursos } from '@/lib/marketing/recursos'

// Las líneas salen de las fichas (Byron, 2026-11-19: «vamos a vincular mi marca de trading, y se vienen más»): «inmobiliaria» e «ia» son las de
// hoy; una marca nueva declara la suya en su ficha (Marketing → Biblioteca → Marca) con su descripción en `lineas_desc`.
export type Linea = string
export interface IdentidadMarca { rol?: string; corto?: string; lineas: Linea[]; lineas_desc?: Record<string, string>; whatsapp?: string; nombra?: string[]; no_nombra?: string[]; no_ofrece?: string[] }
export interface FichaMarca {
  id: string; nombre: string; empresa_id?: string
  contenido: { cuenta?: string; logo_url?: string; nombres_anteriores?: string[]; identidad?: IdentidadMarca; redes?: { ig_id?: string; pagina_id?: string; tiktok?: string; que_hace?: string; tono?: string; cierre?: string; enlaces?: string[] }; produccion?: unknown }
}
/** Lo que viaja con cada pieza y lee la revisión del motor (`parametros.reglas_marca`). */
export interface ReglasMarca { marca: string; lineas: Linea[]; linea?: Linea; linea_texto?: string; whatsapp?: string; nombra: string[]; no_nombra: string[]; no_ofrece: string[] }

type Db = { from: (t: string) => any }   // cliente de Supabase (con sesión o de servicio): aquí solo se lee

export async function fichasDeMarca(db: Db): Promise<FichaMarca[]> {
  const { data } = await db.from('estudio_biblioteca').select('id,nombre,empresa_id,contenido').eq('tipo', 'marca')
  // Palabras clave: las del catálogo de recursos aprobado mandan sobre las de la ficha (SQL 114)
  return conPalabrasDelCatalogo(((data || []) as FichaMarca[]).filter((m) => m.contenido?.redes?.ig_id), await listarRecursos(db, { soloAprobados: true }))
}
export const fichaPorCuenta = (fichas: FichaMarca[], ig?: string | null) => fichas.find((m) => m.contenido.redes?.ig_id === ig) || null
export const fichaPorId = (fichas: FichaMarca[], id?: string | null) => fichas.find((m) => m.id === id) || null

export function reglasDe(m: FichaMarca, linea?: Linea): ReglasMarca {
  const i = m.contenido.identidad || { lineas: [] }
  // Qué es cada línea, dicho por la ficha: el encargo de la PC lo pone en «Marca de este reel» (motor/agente.py), también para líneas nuevas
  const desc = (l: string) => i.lineas_desc?.[l] ? `${l} (${i.lineas_desc[l]})` : ''
  const linea_texto = (linea ? [linea] : i.lineas || []).map(desc).filter(Boolean).join(' y ')
  return { marca: m.nombre, lineas: i.lineas || [], ...(linea ? { linea } : {}), ...(linea_texto ? { linea_texto } : {}), whatsapp: i.whatsapp, nombra: i.nombra || [], no_nombra: i.no_nombra || [], no_ofrece: i.no_ofrece || [] }
}

/** Línea de un entregable: los cursos y lo de Academy son de IA; un ebook o archivo dice la suya en sus datos (por defecto, IA). */
function lineaDe(e: Entregable & { linea?: Linea }): Linea | null {
  if (e.tipo === 'whatsapp') return null   // el WhatsApp lo pone la marca
  if (e.tipo === 'curso') return 'ia'
  return e.linea || 'ia'
}

/** Solo lo que esta marca (y esta línea, si la pieza la declara) puede prometer, con su propio WhatsApp primero. */
export function entregablesDeFicha(lista: (Entregable & { linea?: Linea })[], m: FichaMarca, linea?: Linea): Entregable[] {
  const i = m.contenido.identidad
  if (!i) return lista
  const lineas = linea ? [linea] : i.lineas
  const permitidos = lista.filter((e) => {
    if (e.tipo === 'whatsapp') return false
    if ((i.no_ofrece || []).includes(e.tipo)) return false
    const l = lineaDe(e)
    return !l || lineas.includes(l)
  })
  const wa = i.whatsapp ? [{ id: 'whatsapp', tipo: 'whatsapp' as const, nombre: `Conversación con ${m.nombre} por WhatsApp`, url: `https://wa.me/${i.whatsapp}` }] : lista.filter((e) => e.tipo === 'whatsapp').slice(0, 1)
  return [...wa, ...permitidos]
}

const norm = (t: string) => ` ${String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/@/g, ' ').replace(/\s+/g, ' ')} `
/** Las palabras que esta cuenta no puede decir y que aparecen en el texto (voz, láminas o caption). Igual que motor/marcas.py. */
export function mencionesProhibidas(texto: string, r: Pick<ReglasMarca, 'no_nombra'> | null | undefined): string[] {
  if (!r) return []
  const t = norm(texto)
  return (r.no_nombra || []).filter((p) => { const n = norm(p).trim(); return n && new RegExp(`(^|[^a-z0-9])${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-z0-9]|$)`).test(t) })
}

/**
 * Aplica la marca a una pieza nueva: cuenta y página, marca de agua, reglas y entregables, todo de la misma ficha.
 * La ficha sale de la cuenta elegida o, si no hay cuenta, de la marca de agua elegida. Sin ninguna de las dos, la pieza no se crea.
 */
export async function aplicarMarca(db: Db, p: Record<string, unknown>, op: { marca_id?: string; modo?: string; cada?: number; sin_marca_agua?: boolean; linea?: Linea } = {}): Promise<string | null> {
  const fichas = await fichasDeMarca(db)
  const porCuenta = fichaPorCuenta(fichas, p.cuenta_ig as string | undefined)
  const porMarca = fichaPorId(fichas, op.marca_id)
  if (p.cuenta_ig && !porCuenta) return 'Esa cuenta de Instagram no tiene su ficha de marca en la Biblioteca'
  if (porCuenta && porMarca && porCuenta.id !== porMarca.id) return `La cuenta es de ${porCuenta.nombre} y la marca de agua de ${porMarca.nombre}: tienen que ser de la misma marca`
  const m = porCuenta || porMarca
  if (!m) return `Elige la cuenta (${fichas.filter((f) => f.contenido.identidad).map((f) => f.contenido.identidad?.corto || f.nombre).join(', ') || 'una de tus marcas'}): cada pieza sale por la cuenta de su marca`
  const i = m.contenido.identidad
  const linea = op.linea || (p.linea as Linea | undefined) || (i?.lineas.length === 1 ? i.lineas[0] : undefined)
  if (linea && i && !i.lineas.includes(linea)) return `${m.nombre} no ofrece la línea ${linea === 'ia' ? 'de IA' : linea}`
  p.cuenta_ig = m.contenido.redes!.ig_id
  if (m.contenido.redes?.pagina_id) p.pagina_id = m.contenido.redes.pagina_id
  if (linea) p.linea = linea
  p.marca_id = m.id
  p.reglas_marca = reglasDe(m, linea)
  if (p.motor_imagen === 'carrusel') p.cuenta_nombre = m.nombre
  const modo = ['texto', 'logo', 'ambos'].includes(String(op.modo)) ? String(op.modo) : 'texto'
  if (!op.sin_marca_agua) p.marca_agua = { marca: m.nombre, modo, texto: m.contenido.cuenta || '', logo_url: m.contenido.logo_url || '', cada: Math.min(20, Math.max(3, Number(op.cada) || 5)), opacidad: 0.55 }
  else delete p.marca_agua
  if (Array.isArray(p.entregables) || ['hyperframes', 'remotion', 'carrusel'].includes(String(p.motor_imagen))) {
    p.entregables = entregablesDeFicha((Array.isArray(p.entregables) ? p.entregables : await listarEntregables(db as never)) as Entregable[], m, linea)
  }
  return null
}

/** ¿Puede esta pieza ya hecha salir por esa cuenta? (cambio de cuenta y último control del publicador) */
export function puedeSalirPor(pieza: { caption?: string | null; parametros?: Record<string, any> | null; generacion?: Record<string, any> | null }, m: FichaMarca): string | null {
  const p = pieza.parametros || {}
  // La marca de la pieza se reconoce por su ficha (`marca_id`), no por el nombre: una marca puede cambiar de nombre (2026-11-15, 321 pasó de
  // «Negocios Inmobiliario» a «Soluciones Inmobiliarias») y sus piezas ya hechas siguen siendo suyas. Las de antes de `marca_id` se reconocen
  // por el nombre actual o por los anteriores que guarda la ficha (`contenido.nombres_anteriores`).
  const ma = p.marca_agua?.marca
  const esSuya = p.marca_id ? p.marca_id === m.id : [m.nombre, ...(m.contenido.nombres_anteriores || [])].includes(ma)
  if (ma && !esSuya) return `La marca de agua de esta pieza es de ${ma}: no puede salir por la cuenta de ${m.nombre}. Rehazla en esa cuenta.`
  const g = pieza.generacion?.estudio?.guion
  const guion = typeof g === 'string' ? g : ((g?.escenas || []) as { voz?: string; titulo?: string }[]).map((e) => e.voz || e.titulo || '').join(' ')
  const texto = [pieza.caption || '', guion, ...((p.alt_textos || []) as string[]), p.respuesta_comentario || '', p.mensaje_dm || ''].join(' ')
  const malas = mencionesProhibidas(texto, reglasDe(m))
  if (malas.length) return `Esta pieza nombra ${malas.map((x) => `«${x}»`).join(', ')} y la cuenta de ${m.nombre} no puede decirlo. Rehazla para esa cuenta.`
  const ofrece = p.entregable?.tipo || String(p.entregable?.id || '').split(':')[0]
  if (ofrece && (m.contenido.identidad?.no_ofrece || []).includes(ofrece)) return `Esta pieza promete un ${ofrece} y ${m.nombre} no ofrece ${ofrece}s.`
  return null
}
