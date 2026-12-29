// Servidor de la página personal: lee la página, el catálogo de AiUDA y los cursos, y arma lo que ve el público.
// Si el SQL 069 todavía no está pegado, nada se rompe: la página simplemente no existe (404) y el panel lo avisa.
import { getServiceClient } from '@/lib/supabase'
import { getMarca } from '@/lib/academy/servidor'
import { academyUrl } from '@/lib/empresa'
import { directaDeDrive } from '@/lib/landings/url'
import { ajustesDe, contenidoDe, pixelDePagina, textosDe } from './base'
import type { CursoPublico, DatosPublicos, ItemCatalogo, Pagina } from './tipos'

/** Dirección pública de la página (variable de entorno; por defecto la de Byron). */
export const slugPagina = () => (process.env.NEXT_PUBLIC_PAGINA_PERSONAL || 'byroncujano').toLowerCase()

/** Error de «la tabla no existe» de PostgREST: el SQL 069 falta. */
export const faltaSql = (e: { code?: string; message?: string } | null | undefined) =>
  !!e && (e.code === '42P01' || e.code === 'PGRST205' || /does not exist|could not find the table/i.test(e.message || ''))

export async function leerPagina(slug: string): Promise<{ pagina: Pagina | null; faltaSql: boolean }> {
  const { data, error } = await getServiceClient().from('pagina_personal').select('*').eq('slug', slug).maybeSingle()
  if (error) return { pagina: null, faltaSql: faltaSql(error) }
  if (!data) return { pagina: null, faltaSql: false }
  return { pagina: { ...data, contenido: contenidoDe(data.contenido), ajustes: ajustesDe(data.ajustes) } as Pagina, faltaSql: false }
}

// Lo que el público puede ver de un producto. Los costos internos (costo_setup, costo_mensual, costo_unitario) y las palabras
// de búsqueda (resuelve) nunca salen del servidor: la página pública manda todo lo que recibe al navegador.
const CAMPOS_PUBLICOS = ['id', 'codigo', 'tipo', 'categoria', 'nombre_es', 'nombre_en', 'descripcion_es', 'descripcion_en', 'caracteristicas_es', 'caracteristicas_en',
  'precio_setup', 'precio_mensual', 'usuarios_incluidos', 'estado', 'precio_unitario', 'precio_registrado', 'precio_promo', 'precio_usa', 'unidad_es', 'unidad_en', 'visible_pagina', 'activo', 'orden', 'incluye', 'semanas'] as const
function publico(x: Record<string, unknown>) {
  const o: Record<string, unknown> = Object.fromEntries(CAMPOS_PUBLICOS.filter((k) => k in x).map((k) => [k, x[k]]))
  const v = x.volumen as { unidad_es?: string; unidad_en?: string; incluido?: number; precio_excedente?: number } | null
  o.volumen = v ? { unidad_es: v.unidad_es || '', unidad_en: v.unidad_en || '', incluido: Number(v.incluido) || 0, precio_excedente: Number(v.precio_excedente) || 0 } : null
  return o
}

export async function leerCatalogo(soloVisibles: boolean): Promise<ItemCatalogo[]> {
  let q = getServiceClient().from('catalogo_aiuda').select('*').eq('activo', true).order('orden', { ascending: true })
  if (soloVisibles) q = q.eq('visible_pagina', true)
  const { data, error } = await q
  if (error) return []
  return (data || []).map((x) => ({ ...(soloVisibles ? publico(x) : x), precio_setup: Number(x.precio_setup) || 0, precio_mensual: Number(x.precio_mensual) || 0,
    precio_unitario: x.precio_unitario == null ? null : Number(x.precio_unitario), precio_registrado: x.precio_registrado == null ? null : Number(x.precio_registrado),
    precio_promo: x.precio_promo == null ? null : Number(x.precio_promo), precio_usa: x.precio_usa == null ? null : Number(x.precio_usa) })) as ItemCatalogo[]
}

async function cursosPublicados(): Promise<CursoPublico[]> {
  const { data } = await getServiceClient().from('academy_cursos').select('slug,titulo,tema,landing,duracion_horas,modalidad,lugar').eq('estado', 'publicado').order('publicado_at', { ascending: false }).limit(6)
  return (data || []).map((c) => ({
    slug: c.slug, titulo: c.landing?.hero_titulo || c.titulo, subtitulo: c.landing?.hero_subtitulo || c.tema || '',
    detalle: [c.duracion_horas ? `${c.duracion_horas} h` : '', c.modalidad || '', c.lugar || ''].filter(Boolean).join(' · '),
    url: `${academyUrl()}/${c.slug}`,
    imagen: c.landing?.hero_imagen || c.landing?.imagen_portada || undefined,
  }))
}

/** La página tal como la ve el público. Sin publicar, solo se ve con el token de vista previa. */
export async function datosPublicos(slug: string, vp: string | null, borrador = true): Promise<DatosPublicos | null> {
  const { pagina } = await leerPagina(slug)
  if (!pagina) return null
  const vistaPrevia = !!vp && vp === pagina.token_vista_previa
  if (!pagina.publicada && !vistaPrevia) return null
  const [catalogo, cursos, marca] = await Promise.all([leerCatalogo(true), cursosPublicados().catch(() => []), getMarca().catch(() => null)])
  const a = pagina.ajustes
  // Las fotos y logos de la versión nueva (contenido.borrador) ya son los publicados; con borrador=false se ve lo de antes (?anterior=1).
  const b = borrador ? pagina.contenido.borrador : undefined
  const c = { ...pagina.contenido, fotos: b?.fotos || pagina.contenido.fotos, galeria: b?.galeria || pagina.contenido.galeria, logos: b?.logos || pagina.contenido.logos }
  const foto = (u?: string) => (u ? directaDeDrive(u) : undefined)
  return {
    slug: pagina.slug, tema: pagina.tema, vistaPrevia,
    textos: { es: textosDe(c.es, 'es'), en: textosDe(c.en, 'en') },
    fotos: { ...c.fotos, retrato: foto(c.fotos.retrato), retrato_movil: foto(c.fotos.retrato_movil), compartir: foto(c.fotos.compartir) },
    regalos: c.regalos.filter((r) => r.titulo && r.url).map((r) => ({ ...r, portada: foto(r.portada) })),
    // Testimonios solo con autorización escrita; cifras solo con respaldo (regla C).
    testimonios: c.testimonios.filter((t) => t.autorizado && t.nombre && t.texto).map((t) => ({ ...t, foto: foto(t.foto) })),
    cifras: c.cifras.filter((x) => x.valor && x.etiqueta && x.fuente),
    logos: c.logos.filter((x) => x.nombre && x.imagen).map((x) => ({ ...x, imagen: foto(x.imagen) || x.imagen })),
    redes: c.redes.filter((x) => x.nombre && x.url),
    enlaces: c.enlaces.filter((x) => x.titulo && x.url),
    galeria: c.galeria.filter((x) => x.url).map((x) => ({ ...x, url: foto(x.url) || x.url })),
    retratos: (b?.retratos || []).filter((x) => x.url).map((x) => ({ ...x, url: foto(x.url) || x.url })),
    propiedades: (b?.propiedades || []).filter((x) => x.url).map((x) => ({ ...x, url: foto(x.url) || x.url })),
    hago: (b?.hago || []).filter((x) => x.url).map((x) => ({ ...x, url: foto(x.url) || x.url })),
    secciones: a.secciones,
    sistemas: catalogo.filter((x) => x.tipo !== 'suelto'),
    sueltos: catalogo.filter((x) => x.tipo === 'suelto'),
    cursos,
    whatsapp: (a.whatsapp || marca?.whatsapp || '').replace(/\D/g, ''),
    mensajeWhatsapp: a.mensaje_whatsapp,
    demosAbiertas: false, // bloqueado en código hasta terminar el aislamiento entre empresas (doc 35 §5)
    pixelId: pixelDePagina(a) || null,
    descuentos: a.descuentos,
  }
}

/** Suma un evento del día (vista, clic, registro…). Un renglón por día, red y evento (regla H). */
export async function sumarEvento(slug: string, red: string, evento: string) {
  await getServiceClient().rpc('pagina_sumar', { p_slug: slug, p_red: red.slice(0, 30), p_evento: evento }).then(() => undefined, () => undefined)
}

/** Red de origen a partir del utm_source o del referer. */
export function redDe(utmSource?: string | null, referer?: string | null): string {
  const s = `${utmSource || ''} ${referer || ''}`.toLowerCase()
  if (/instagram|\big\b/.test(s)) return 'instagram'
  if (/facebook|fb\b|meta/.test(s)) return 'facebook'
  if (/tiktok/.test(s)) return 'tiktok'
  if (/linkedin|lnkd/.test(s)) return 'linkedin'
  if (/youtube|youtu\.be/.test(s)) return 'youtube'
  if (/whatsapp|wa\.me/.test(s)) return 'whatsapp'
  if (/google/.test(s)) return 'google'
  return utmSource ? utmSource.toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 30) || 'directo' : 'directo'
}
