// Lecturas y reglas de Academy que solo corren en el servidor (landing pública, APIs, cron, agente).
import { getServiceClient } from '@/lib/supabase'
import { MARCA_BASE, type Curso, type Fecha, type Marca, type Precio } from './tipos'
import { resolverEtapa } from './precios'

const db = () => getServiceClient()

export async function getMarca(): Promise<Marca> {
  try {
    const { data } = await db().from('academy_config').select('valor').eq('clave', 'marca').single()
    return { ...MARCA_BASE, ...(data?.valor || {}) }
  } catch { return MARCA_BASE }
}

export const normalizarTelefono = (t: string) => {
  const d = String(t || '').replace(/\D/g, '')
  if (d.startsWith('00')) return d.slice(2)
  if (d.startsWith('0') && d.length === 10) return '593' + d.slice(1) // celular de Ecuador 09xxxxxxxx
  return d
}

/** Inscripciones que ocupan lugar: pagadas y con asistencia. */
export async function vendidos(cursoId: string): Promise<{ total: number; porEtapa: Record<string, number> }> {
  const { data } = await db().from('academy_inscripciones').select('precio_id,estado').eq('curso_id', cursoId).in('estado', ['pagada', 'asistio'])
  const porEtapa: Record<string, number> = {}
  for (const f of data || []) if (f.precio_id) porEtapa[f.precio_id] = (porEtapa[f.precio_id] || 0) + 1
  return { total: (data || []).length, porEtapa }
}

export interface CursoCompleto { curso: Curso; precios: Precio[]; fechas: Fecha[]; vendidos: number; porEtapa: Record<string, number>; lleno: boolean }

/** Curso con precios, fechas y cupo. Si `vp` es el token de vista previa, se ve aunque no esté publicado. */
export async function cursoPorSlug(slug: string, vp?: string | null): Promise<CursoCompleto | null> {
  const { data: curso } = await db().from('academy_cursos').select('*').eq('slug', slug).single()
  if (!curso) return null
  const preview = !!vp && vp === curso.token_vista_previa
  if (curso.estado !== 'publicado' && curso.estado !== 'cerrado' && !preview) return null
  return completar(curso as Curso)
}

export async function completar(curso: Curso): Promise<CursoCompleto> {
  const [{ data: precios }, { data: fechas }, v] = await Promise.all([
    db().from('academy_precios').select('*').eq('curso_id', curso.id).order('orden'),
    db().from('academy_fechas').select('*').eq('curso_id', curso.id).order('inicio'),
    vendidos(curso.id),
  ])
  const cupo = curso.cupo
  return { curso, precios: (precios || []) as Precio[], fechas: (fechas || []) as Fecha[], vendidos: v.total, porEtapa: v.porEtapa, lleno: cupo != null && v.total >= cupo }
}

/** Fecha de la próxima convocatoria (o null). */
export const proximaFecha = (fechas: Fecha[], ahora = new Date()) =>
  fechas.find((f) => new Date(f.inicio) >= ahora) || null

export const fechaLarga = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleDateString('es-EC', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Guayaquil' }) : ''
export const horaCorta = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'America/Guayaquil' }) : ''

/** Enlace de WhatsApp al agente con el mensaje listo. La referencia `ACA-<slug>` la lee el enrutador. */
export function enlaceWhatsApp(marca: Marca, curso: Curso, opciones: { fecha?: Fecha | null; etapa?: string | null; leadId?: string | null } = {}) {
  const base = curso.wa_mensaje || `Hola, quiero inscribirme en ${curso.titulo}`
  const fecha = opciones.fecha ? ` (${fechaLarga(opciones.fecha.inicio)})` : ''
  const ref = `Ref: ACA-${curso.slug}${opciones.leadId ? '-' + opciones.leadId.slice(0, 8) : ''}`
  return `https://wa.me/${marca.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(`${base}${fecha}. ${ref}`)}`
}

export const precioVigenteDe = (c: CursoCompleto) => resolverEtapa(c.precios, c.porEtapa)

/** Registra algo en la línea de tiempo de la persona. Nunca rompe el flujo que lo llama. */
export async function registrar(leadId: string, type: string, description: string, metadata: Record<string, unknown> = {}) {
  // supabase-js no lanza: devuelve el error. Sin esto, un rechazo de la base (como el de empresa_id, sql/118) pasaba en silencio.
  try { const { error } = await db().from('academy_actividades').insert({ lead_id: leadId, type, description: description.slice(0, 2000), metadata }); if (error) console.error('[academy] actividad', error.message) }
  catch (e) { console.error('[academy] actividad', e) }
}

/** Genera un slug legible y único. */
export async function slugUnico(titulo: string): Promise<string> {
  const base = titulo.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48) || 'curso'
  let slug = base, n = 1
  for (;;) {
    const { data } = await db().from('academy_cursos').select('id').eq('slug', slug).maybeSingle()
    if (!data) return slug
    slug = `${base}-${++n}`
  }
}

/** Lista de verificación antes de publicar: qué falta para que el curso pueda salir al aire. */
export function verificarPublicacion(c: CursoCompleto, tieneAutoPago: boolean): { ok: boolean; faltan: string[] } {
  const faltan: string[] = []
  const l = c.curso.landing || {}
  if (!c.curso.titulo?.trim()) faltan.push('Falta el título del curso')
  if (!(l.hero_titulo || '').trim() || !(l.promesa || '').trim()) faltan.push('Falta el titular y la promesa de la landing')
  if (!c.curso.malla?.length) faltan.push('Falta la malla del curso')
  if (!c.fechas.some((f) => new Date(f.inicio) > new Date())) faltan.push('Falta una fecha de inicio futura')
  if (!c.curso.cupo) faltan.push('Falta el cupo')
  if (!c.curso.lugar && c.curso.modalidad === 'presencial') faltan.push('Falta el lugar del curso presencial')
  const activos = c.precios.filter((p) => p.activo)
  if (!activos.length) faltan.push('Falta al menos una etapa de precio')
  else if (!tieneAutoPago && activos.some((p) => Number(p.precio) > 0 && !p.link_pago)) faltan.push('Hay etapas de precio sin link de pago (y el cobro automático de PayPhone no está configurado)')
  if (!c.curso.facilitador_ids?.length && !c.curso.dicta_nombre) faltan.push('Falta quién dicta el curso')
  return { ok: faltan.length === 0, faltan }
}
