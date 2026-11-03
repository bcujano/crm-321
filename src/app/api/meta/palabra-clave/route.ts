// Palabra clave de los reels (Byron, 2026-10-26: «el reel dice COMENTA CASA para… y el agente debe saberlo, responder el comentario y
// mandar por DM lo que se deba»). La llama el agente de redes de n8n por cada comentario nuevo de Instagram ANTES de la IA:
//   - busca el reel publicado de ese comentario (resultado[].media_id) y su palabra clave (parametros.palabra_clave);
//   - si el comentario la trae, responde el comentario en público y manda el mensaje directo privado (private reply de Meta);
//   - devuelve { manejado: true } para que n8n no conteste otra vez con la IA. Si no hay palabra o no coincide: { manejado: false }.
// Los textos los aprueba Byron al publicar el reel (panel → Publicar → Palabra clave del reel).
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { tokenDePagina } from '@/lib/meta-pagina'
import { palabraDelTexto, textosPorDefecto, trae } from '@/lib/palabra-clave'
import { dmConEnlace, prometeAlgo, type Entregable } from '@/lib/entregables'
import { notificar } from '@/lib/notificar'
import { enlaceConCodigo } from '@/lib/marketing/atribucion'

export const maxDuration = 60

function autorizado(request: NextRequest) {
  const cabecera = request.headers.get('x-webhook-secret')
  return !!cabecera && [process.env.N8N_WEBHOOK_SECRET, process.env.N8N_WEBHOOK_SECRET_NUEVO].filter(Boolean).includes(cabecera)
}

export async function POST(request: NextRequest) {
  if (!autorizado(request)) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const b = await request.json().catch(() => ({}))
  const mediaId = String(b.media_id || ''), comentarioId = String(b.comment_id || ''), texto = String(b.texto || '')
  if (!mediaId || !comentarioId || !texto) return NextResponse.json({ manejado: false, motivo: 'faltan datos' })

  const db = getServiceClient()
  const { data: piezas } = await db.from('publicaciones_programadas').select('id,parametros,resultado,caption').contains('resultado', [{ media_id: mediaId }]).limit(1)
  const p = piezas?.[0]
  const par = (p?.parametros || {}) as { palabra_clave?: string; respuesta_comentario?: string; mensaje_dm?: string; pagina_id?: string; atendidos?: string[]; tema?: string; codigo_pieza?: string; marca?: string }
  // El token de Respuestas en redes (usuario del sistema, con permisos de mensajes y comentarios de las 4 páginas) si existe
  const META = process.env.META_REDES_TOKEN || process.env.META_PAGE_ACCESS_TOKEN || ''
  // La palabra es metadato del reel; si falta, se lee del texto del propio reel («Comenta CASA…»). Un reel publicado fuera del CRM
  // también sirve: se lee su texto en Instagram.
  let caption = (p?.caption as string | undefined) || ''
  if (!p) {
    try {
      const r = await fetch(`https://graph.facebook.com/v22.0/${mediaId}?fields=caption&access_token=${META}`, { signal: AbortSignal.timeout(10000) })
      caption = (await r.json().catch(() => ({})))?.caption || ''
    } catch { /* sin texto: no hay palabra */ }
  }
  const palabra = par.palabra_clave || palabraDelTexto(caption)
  if (!palabra) return NextResponse.json({ manejado: false, motivo: 'el reel no pide comentar ninguna palabra' })
  if (!trae(texto, palabra)) return NextResponse.json({ manejado: false, motivo: 'no trae la palabra' })
  const def = textosPorDefecto(palabra, par.tema)
  if ((par.atendidos || []).includes(comentarioId)) return NextResponse.json({ manejado: true, motivo: 'ya atendido' })

  const PAGINA = par.pagina_id || process.env.META_PAGE_ID
  const tokenPagina = await tokenDePagina(PAGINA, META)
  const hecho: Record<string, unknown> = {}
  const entregable = (par as { entregable?: Entregable }).entregable
  // Coherencia (Byron, 2026-10-26): se entrega lo que el reel promete. Con entregable → su enlace. Si el reel promete algo («gratis»,
  // «regalo», «guía», «te envío»…) y no hay entregable, NO se inventa: se responde el comentario y se avisa a Byron para que él lo mande.
  const sinEntregableQuePromete = !entregable && prometeAlgo(caption || par.tema)
  const respuesta = sinEntregableQuePromete ? '¡Hola! Ya te escribo por mensaje directo 🙌' : par.respuesta_comentario || def.respuesta
  // Atribución: el enlace del DM lleva el código de la pieza (WhatsApp «(Ref: …)», páginas con utm). Los archivos no: su enlace firmado no se modifica.
  const conCodigo = (e: Entregable): Entregable => {
    const c = par.codigo_pieza
    if (!c || !['whatsapp', 'landing', 'curso', 'regalos'].includes(e.tipo)) return e
    return { ...e, url: enlaceConCodigo(e.url, c, { marca: par.marca }) }
  }
  const dmBase = par.mensaje_dm || def.dm
  const mensajeDm = sinEntregableQuePromete ? '' : entregable ? dmConEnlace(entregable.url !== conCodigo(entregable).url ? dmBase.split(entregable.url).join(conCodigo(entregable).url) : dmBase, conCodigo(entregable)) : dmBase
  if (sinEntregableQuePromete) {
    await notificar({ nivel: 'importante', departamento: 'marketing', clave: `palabra-${comentarioId}`,
      titulo: `Comentaron «${palabra}» en un reel que promete algo sin entregable`,
      detalle: `@${String(b.usuario || 'alguien')} comentó: «${texto.slice(0, 200)}».\nEl reel dice: «${caption.slice(0, 200)}».\nRespóndele por mensaje directo con lo prometido (Meta permite hacerlo hasta 7 días después del comentario).` }).catch(() => undefined)
    hecho.aviso = 'Byron'
  }
  try {
    const r = await fetch(`https://graph.facebook.com/v22.0/${comentarioId}/replies`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: respuesta, access_token: META }), signal: AbortSignal.timeout(15000) })
    hecho.comentario = r.ok ? 'respondido' : (await r.json().catch(() => ({})))?.error?.message || r.status
  } catch (e) { hecho.comentario = (e as Error).message }
  if (mensajeDm) {
    try {   // private reply: el DM va atado al comentario (Meta lo permite una vez por comentario, dentro de 7 días)
      const r = await fetch(`https://graph.facebook.com/v22.0/${PAGINA}/messages`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ recipient: { comment_id: comentarioId }, message: { text: mensajeDm }, access_token: tokenPagina }), signal: AbortSignal.timeout(15000) })
      hecho.dm = r.ok ? 'enviado' : (await r.json().catch(() => ({})))?.error?.message || r.status
    } catch (e) { hecho.dm = (e as Error).message }
  }
  if (p) await db.from('publicaciones_programadas').update({ parametros: { ...par, atendidos: [...(par.atendidos || []), comentarioId].slice(-500) } }).eq('id', p.id)
  return NextResponse.json({ manejado: true, palabra, ...hecho })
}
