// Datos de una pieza vectorial a partir de un curso de Academy. Todo sale de la base (curso, etapa vigente, fechas, marca);
// nada lo escribe un modelo (regla C). La herramienta de Marketing no sabe de Academy: solo recibe estos datos.
import { getServiceClient } from '@/lib/supabase'
import { completar, getMarca, horaCorta, precioVigenteDe, proximaFecha } from './servidor'
import { dinero, totalTarjeta } from './precios'
import type { Curso, Precio } from './tipos'
import type { BaseAnuncio, DatosAnuncio, MarcaVec } from '@/lib/vectorial/tipos'

const publicado = (c: Curso, p: Precio) =>
  (c.contenido as { totales_tarjeta?: Record<string, number> })?.totales_tarjeta?.[p.id] ?? totalTarjeta(Number(p.precio), Number(c.recargo_tarjeta_pct) || 0)

/** «21–23 oct» (hora de Ecuador); si no hay fin o es el mismo día, «21 oct». */
function diasCortos(inicio: string, fin?: string | null) {
  const p = (iso: string) => { const d = new Date(iso); const o = { timeZone: 'America/Guayaquil' } as const; return { dia: Number(d.toLocaleDateString('es-EC', { ...o, day: 'numeric' })), mes: d.toLocaleDateString('es-EC', { ...o, month: 'short' }).replace('.', '') } }
  const a = p(inicio), b = fin ? p(fin) : null
  return !b || (a.dia === b.dia && a.mes === b.mes) ? `${a.dia} ${a.mes}` : a.mes === b.mes ? `${a.dia}–${b.dia} ${a.mes}` : `${a.dia} ${a.mes} – ${b.dia} ${b.mes}`
}

export async function baseAnuncioDeCurso(cursoId: string): Promise<BaseAnuncio | null> {
  const { data: c } = await getServiceClient().from('academy_cursos').select('*').eq('id', cursoId).maybeSingle()
  if (!c) return null
  const cc = await completar(c as Curso)
  const etapa = precioVigenteDe(cc)
  const f = proximaFecha(cc.fechas)
  const m = await getMarca()
  const activos = [...cc.precios].filter((p) => p.activo).sort((a, b) => a.orden - b.orden)
  const ultimo = activos[activos.length - 1]
  const vig = etapa.vigente
  const anuncio = (c.anuncio || {}) as { titulares?: string[]; textos?: string[]; ctas?: string[] }
  const marca: MarcaVec = { nombre: m.nombre, fondo: m.color_primario, texto: '#ffffff', acento: m.color_acento, tipografia: 'inter', logo_url: m.logo_blanco_url || undefined, logo_oscuro_url: m.logo_url || undefined }
  const datos: DatosAnuncio = {
    titular: anuncio.titulares?.[0] || c.titulo, subtitulo: anuncio.textos?.[0]?.slice(0, 140), etiqueta: vig?.nombre,
    precio: vig ? dinero(publicado(c as Curso, vig)) : undefined,
    precio_antes: vig && ultimo && ultimo.id !== vig.id ? dinero(publicado(c as Curso, ultimo)) : undefined,
    nota_precio: vig ? `pago con tarjeta · efectivo o transferencia ${dinero(Number(vig.precio))}` : undefined,
    fecha: f ? `${diasCortos(f.inicio, f.fin)} · ${horaCorta(f.inicio)}` : undefined, lugar: f?.lugar || c.lugar || undefined,
    // Los «ctas» del anuncio son códigos de Meta (LEARN_MORE…): el botón de la pieza es texto propio. La foto es la del hero (sin letras), nunca el flyer.
    cta: 'Escríbenos por WhatsApp', foto_url: (c.landing as { hero_imagen?: string; speaker_foto?: string })?.hero_imagen || (c.landing as { speaker_foto?: string })?.speaker_foto || undefined,
  }
  const dias = etapa.restante_s != null ? Math.ceil(etapa.restante_s / 86400) : null
  const cuenta = vig && dias != null && dias > 0
    ? { cifra: String(dias), texto: `${dias === 1 ? 'día' : 'días'} para que ${etapa.siguiente ? `suba el precio a ${dinero(publicado(c as Curso, etapa.siguiente))}` : 'termine este precio'}`, fuente: `Calendario de precios de ${c.titulo}` }
    : null
  const contexto = [`Curso: ${c.titulo}`, c.tema && `Tema: ${c.tema}`, c.objetivo && `Objetivo: ${c.objetivo}`, c.perfil_asistente && `Para: ${c.perfil_asistente}`, c.modalidad && `Modalidad: ${c.modalidad}`, f && `Lugar: ${f.lugar || c.lugar || ''}`].filter(Boolean).join('\n')
  const l = (c.landing || {}) as { hero_imagen?: string; speaker_foto?: string; cierre_imagen?: string; galeria?: ({ url?: string } | string)[] }
  const galeria = (Array.isArray(l.galeria) ? l.galeria : []).map((g) => (typeof g === 'string' ? g : g?.url)).filter((u): u is string => !!u)
  const fotos = [...new Set([l.hero_imagen, l.speaker_foto, l.cierre_imagen, ...galeria].filter((u): u is string => !!u))]
  return { origen: { fuente: 'curso', id: c.id, nombre: c.titulo }, marca, datos, fotos, contexto, cuenta }
}
