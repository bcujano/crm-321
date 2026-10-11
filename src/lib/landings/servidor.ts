// Servidor de las landings de 321: marca, resolución por slug (con vista previa), publicación y enlaces de WhatsApp.
import { getServiceClient } from '@/lib/supabase'
import { fichaDe } from './fuentes'
import { directaDeDrive } from './url'
import { tieneEjemplo } from './ejemplos'
import { MARCA_VACIA, OBJETIVOS, PROHIBIDO_INVERSION, type DatosLanding, type Ficha, type Landing, type MarcaLanding } from './tipos'

export const URL_LANDINGS = () => process.env.LANDINGS_URL || process.env.NEXT_PUBLIC_SITE_URL || 'https://crm.321archlab.com'
export const urlPublica = (slug: string) => `${URL_LANDINGS()}/l/${slug}`

export async function getMarcaLanding(): Promise<MarcaLanding> {
  const { data } = await getServiceClient().from('academy_config').select('valor').eq('clave', 'marca_landings').maybeSingle()
  const m = { ...MARCA_VACIA, ...((data?.valor as Partial<MarcaLanding>) || {}) }
  // Si alguien pegó un enlace de Google Drive como logo, se convierte al enlace directo para que cargue.
  return { ...m, logo_url: directaDeDrive(m.logo_url), logo_blanco_url: directaDeDrive(m.logo_blanco_url) }
}

export const slugDe = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48) || 'landing'
export async function slugUnico(base: string): Promise<string> {
  const db = getServiceClient(), b = slugDe(base)
  for (let i = 0; i < 20; i++) {
    const cand = i ? `${b}-${i + 1}` : b
    const { data } = await db.from('landings').select('id').eq('slug', cand).maybeSingle()
    if (!data) return cand
  }
  return `${b}-${Date.now().toString(36)}`
}

/** La landing se ve si está publicada o si llega con el token de vista previa. */
export async function landingPorSlug(slug: string, vp: string | null): Promise<Landing | null> {
  const { data } = await getServiceClient().from('landings').select('*').eq('slug', slug).maybeSingle()
  if (!data) return null
  const l = data as Landing
  if (l.estado === 'publicado' || (vp && vp === l.token_vista_previa)) return l
  return null
}

export function enlaceWhatsApp(marca: MarcaLanding, slug: string, mensaje: string | null, titulo: string): string {
  const msg = `${(mensaje || `Hola, quiero información de ${titulo}`).trim()} (Ref: L-${slug})`
  return `https://wa.me/${marca.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(msg)}`
}

/** Qué falta para publicar. Una landing sin lo mínimo no sale al público (igual que un curso en Academy). */
export async function verificarPublicacion(l: Landing): Promise<string[]> {
  const faltan: string[] = []
  const marca = await getMarcaLanding()
  const t = l.landing || {}
  if (!marca.nombre || marca.whatsapp.replace(/\D/g, '').length < 9) faltan.push('La marca de 321 (nombre y WhatsApp) en la configuración de landings')
  if (!(t.hero_titulo || '').trim()) faltan.push('El titular')
  if (!(t.hero_subtitulo || t.promesa || '').trim()) faltan.push('El subtítulo o la promesa')
  if (!(t.beneficios || []).length) faltan.push('Al menos un beneficio')
  const f = await fichaDe(l)
  if (!f.fotos.length && !(t.fotos?.hero || (t.fotos?.galeria || []).length)) faltan.push('Al menos una foto (viene del catálogo o se agrega a mano)')
  if (!f.disponible) faltan.push('El producto o la propiedad ya no está disponible en su origen')
  if (tieneEjemplo(t)) faltan.push('Quedan textos o fotos de EJEMPLO: reemplázalos por los reales (los textos de ejemplo llevan «(ejemplo)»)')
  // Requisitos propios del ángulo
  const ang = l.angulo || 'servicio'
  if (ang === 'vender_unidades') {
    if (!(t.unidades || []).length) faltan.push('Al menos una unidad en la tabla de unidades')
    if (!(t.ubicacion?.texto || t.ubicacion?.mapa_url || f.ubicacion)) faltan.push('La ubicación del proyecto')
  }
  if (ang === 'levantar_fondos') {
    const i = t.inversion || {}
    if (!(i.riesgos || []).length) faltan.push('Los riesgos del proyecto (al menos uno): una página de inversión sin riesgos no se publica')
    if (!(i.aviso_legal || '').trim()) faltan.push('El aviso legal (revísalo con tu abogado antes de publicar)')
    const texto = JSON.stringify([t.hero_titulo, t.hero_subtitulo, t.promesa, t.beneficios, t.faq, t.garantia, t.cta_texto, i.estructura, t.proceso])
    if (PROHIBIDO_INVERSION.test(texto)) faltan.push('Hay frases que prometen o garantizan rentabilidad o dicen «sin riesgo»: quítalas (engañan al inversionista y Meta puede bloquear la cuenta)')
  }
  if (ang === 'presentar_proyecto' && f.fotos.length + (t.fotos?.galeria || []).length + (t.fotos?.planos || []).length < 3) faltan.push('Al menos 3 fotos o renders')
  if (t.urgencia && (!t.urgencia.texto || !t.urgencia.hasta || new Date(t.urgencia.hasta).getTime() < Date.now())) faltan.push('La urgencia tiene una fecha vencida o incompleta: quítala o ponle una fecha real')
  return faltan
}

/** Todo lo que necesita el navegador, resuelto en el servidor. `cookieIdx` es la variante de titular que ya vio esa persona. */
export async function datosPublicos(l: Landing, o: { vp: string | null; cookieIdx?: number; forzada?: number; estilo?: string }): Promise<DatosLanding> {
  const [marca, ficha] = await Promise.all([getMarcaLanding(), fichaDe(l)])
  const t = { ...(l.landing || {}) }
  const titulares = [...new Set([t.hero_titulo, ...(t.hero_titulos || [])].map((x) => (x || '').trim()).filter(Boolean))].slice(0, 4)
  let idx = 0
  if (titulares.length > 1) {
    const c = o.cookieIdx, f = o.forzada
    idx = f != null && Number.isInteger(f) && f >= 0 && f < titulares.length ? f : c != null && Number.isInteger(c) && c >= 0 && c < titulares.length ? c : Math.floor(Math.random() * titulares.length)
    t.hero_titulo = titulares[idx]
  }
  // Fotos por sección sin repetir: lo elegido manda; lo que falte toma otra de la ficha.
  const pool = [...new Set([...(t.fotos?.galeria || []), ...ficha.fotos])]
  const usadas = new Set<string>()
  const toma = (pref?: string) => { const x = pref && /^https:\/\//.test(pref) ? pref : pool.find((u) => !usadas.has(u)) || ''; if (x) usadas.add(x); return x }
  const hero = toma(t.fotos?.hero), cierre = toma(t.fotos?.cierre)
  const galeria = pool.filter((u) => !usadas.has(u)).slice(0, 8)
  const planos = (t.fotos?.planos || []).filter((u) => /^https:\/\//.test(u)).slice(0, 10)
  return {
    id: l.id, slug: l.slug, titulo: l.titulo, tipo: l.tipo, angulo: l.angulo || 'servicio', estilo: o.estilo || l.estilo, objetivo: l.objetivo,
    landing: t, ficha, marca, wa_mensaje: enlaceWhatsApp(marca, l.slug, l.wa_mensaje, ficha.titulo || l.titulo),
    titular_idx: idx, titular_n: titulares.length, fotos: { hero, cierre, galeria, planos },
    pixel_id: o.vp ? null : process.env.LANDINGS_PIXEL_ID || process.env.META_PIXEL_ID || null, vista_previa: !!o.vp && l.estado !== 'publicado', vp: o.vp,
  }
}

export async function sumarMetrica(landingId: string, titular: number, campo: 'vistas' | 'clics' | 'envios') {
  try { await getServiceClient().rpc('landing_sumar', { p_landing: landingId, p_titular: titular, p_campo: campo }) } catch { /* sin métrica: nunca rompe la página */ }
}

export { OBJETIVOS }
export type { Ficha }
