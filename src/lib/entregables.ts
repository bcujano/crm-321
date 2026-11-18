// Entregables: lo único que un reel puede prometer con su palabra clave (Byron, 2026-10-26: «si el reel dice comenta REGALO para recibir
// tu IA gratis, ¿qué va a regalar?»). Un solo lugar con lo que EXISTE de verdad en el sistema; el agente que hace el reel elige de aquí,
// el panel lo muestra al publicar y el agente de comentarios manda su enlace. Si nada aplica, el entregable es hablar con un asesor.
import { academyUrl, appUrl, landingsUrl, whatsappRedes } from '@/lib/empresa'
import { enlacePropio } from '@/lib/enlace-propio'

export interface Entregable { id: string; tipo: 'whatsapp' | 'curso' | 'ebook' | 'regalos' | 'landing' | 'archivo'; nombre: string; url: string; linea?: 'inmobiliaria' | 'ia' }

type Db = { from: (t: string) => any }   // cliente de Supabase (con sesión o de servicio)

/** WhatsApp de cada marca (Byron, 2026-10-30): AiUDA Academy tiene su número propio (Academy → Configuración, `academy_config.marca`) y su
 *  contenido no manda al de 321. Lo de 321 es `whatsapp`; lo de Academy, `whatsapp:academy`. */
export const WHATSAPP_ACADEMY = 'whatsapp:academy'
export const esMarcaAcademy = (marca: unknown) => /aiuda|academy/i.test(String(marca || ''))

/** Solo el WhatsApp de la marca de la pieza (el resto de entregables, igual para las dos). */
export function entregablesDeMarca(lista: Entregable[], marca: unknown): Entregable[] {
  const academy = esMarcaAcademy(marca)
  if (academy && !lista.some((e) => e.id === WHATSAPP_ACADEMY)) return lista   // sin número de Academy cargado: queda el de siempre
  return lista.filter((e) => e.tipo !== 'whatsapp' || (e.id === WHATSAPP_ACADEMY) === academy)
}

export async function listarEntregables(db: Db): Promise<Entregable[]> {
  const lista: Entregable[] = [{ id: 'whatsapp', tipo: 'whatsapp', nombre: 'Conversación con un asesor por WhatsApp', url: `https://wa.me/${whatsappRedes()}` }]
  const marcaAcademy = await db.from('academy_config').select('valor').eq('clave', 'marca').maybeSingle().then((r: { data?: { valor?: { whatsapp?: string; nombre?: string } } }) => r.data?.valor, () => undefined)
  const waAcademy = String(marcaAcademy?.whatsapp || '').replace(/\D/g, '')
  if (waAcademy && waAcademy !== whatsappRedes()) lista.push({ id: WHATSAPP_ACADEMY, tipo: 'whatsapp', nombre: `Conversación con un asesor de ${marcaAcademy?.nombre || 'Academy'} por WhatsApp`, url: `https://wa.me/${waAcademy}` })
  const [cursos, libros, landings, archivos] = await Promise.all([
    db.from('academy_cursos').select('slug,titulo').eq('estado', 'publicado').limit(50),
    db.from('ebook_libros').select('id,titulo,archivos,extras').eq('estado', 'listo').limit(50),
    db.from('landings').select('slug,titulo,estado').in('estado', ['publicada', 'publicado']).limit(50),
    db.from('estudio_biblioteca').select('id,nombre,contenido').eq('tipo', 'archivo').contains('tags', ['entregable']).limit(50),
  ])
  for (const c of cursos.data || []) lista.push({ id: `curso:${c.slug}`, tipo: 'curso', nombre: `Curso: ${c.titulo}`, url: `${academyUrl()}/${c.slug}` })
  for (const l of libros.data || []) {
    const pdf = (Array.isArray(l.archivos) ? l.archivos : []).find((a: { clave?: string; url?: string }) => a.clave === 'pdf' && a.url)
    // Línea del libro (2026-10-31): la dice el libro en sus datos (extras.linea); los de Academy son de IA
    const linea = l.extras?.linea === 'inmobiliaria' ? 'inmobiliaria' as const : 'ia' as const
    if (pdf) lista.push({ id: `ebook:${l.id}`, tipo: 'ebook', nombre: `Ebook: ${l.titulo}`, url: enlacePropio(pdf.url, linea === 'ia' ? 'academy' : 'app'), linea })
    if (Array.isArray(l.extras?.regalos) && l.extras.regalos.length) lista.push({ id: `regalos:${l.id}`, tipo: 'regalos', nombre: `Regalos del ebook: ${l.titulo}`, url: `${appUrl()}/regalo/${l.id}`, linea })
  }
  for (const l of landings.data || []) lista.push({ id: `landing:${l.slug}`, tipo: 'landing', nombre: `Página: ${l.titulo || l.slug}`, url: `${landingsUrl()}/l/${l.slug}` })
  for (const a of archivos.data || []) if (a.contenido?.url) lista.push({ id: `archivo:${a.id}`, tipo: 'archivo', nombre: `Archivo: ${a.nombre}`, url: enlacePropio(a.contenido.url) })
  return lista
}

/** Mensaje directo con el enlace del entregable (si el texto aprobado no lo trae, se agrega al final: nunca se manda una promesa sin su enlace). */
export function dmConEnlace(texto: string, e: Entregable): string {
  return texto.includes(e.url.replace(/^https?:\/\//, '')) ? texto : `${texto.trim()}\n\n👉 ${e.url}`
}

/** ¿El texto del reel promete algo concreto (regalo, guía, enlace…)? Si promete y no hay entregable, el agente NO inventa: avisa a Byron. */
export function prometeAlgo(texto: string | null | undefined): boolean {
  if (!texto) return false
  const t = texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase()
  return /(GRATIS|REGALO|REGALA|GUIA|PLANTILLA|EBOOK|LIBRO|CURSO|CLASE|MASTERCLASS|ENLACE|LINK|DESCARGA|TE (ENVIO|MANDO|PASO|COMPARTO)|TE LO (ENVIO|MANDO))/.test(t)
}
