// Palabra clave de los reels (Byron, 2026-10-26: «el reel dice COMENTA CASA para… y el agente debe saberlo, responder el comentario y
// mandar por DM lo que se deba»). La llama el agente de redes de n8n por cada comentario nuevo de Instagram ANTES de la IA:
//   - busca el reel publicado de ese comentario (resultado[].media_id) y su palabra clave (parametros.palabra_clave);
//   - si el comentario la trae, responde el comentario en público y manda el mensaje directo privado (private reply de Meta);
//   - devuelve { manejado: true } para que n8n no conteste otra vez con la IA. Si no hay palabra o no coincide: { manejado: false }.
// Los textos los aprueba Byron al publicar el reel (panel → Publicar → Palabra clave del reel).
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { tokenDePagina } from '@/lib/meta-pagina'

export const maxDuration = 60

const normal = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase()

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
  const { data: piezas } = await db.from('publicaciones_programadas').select('id,parametros,resultado').contains('resultado', [{ media_id: mediaId }]).limit(1)
  const p = piezas?.[0]
  const par = (p?.parametros || {}) as { palabra_clave?: string; respuesta_comentario?: string; mensaje_dm?: string; pagina_id?: string; atendidos?: string[] }
  if (!p || !par.palabra_clave) return NextResponse.json({ manejado: false, motivo: 'el reel no tiene palabra clave' })
  const palabra = normal(par.palabra_clave)
  if (!new RegExp(`(^|[^A-Z0-9])${palabra.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^A-Z0-9]|$)`).test(normal(texto))) return NextResponse.json({ manejado: false, motivo: 'no trae la palabra' })
  if ((par.atendidos || []).includes(comentarioId)) return NextResponse.json({ manejado: true, motivo: 'ya atendido' })

  const META = process.env.META_PAGE_ACCESS_TOKEN || ''
  const PAGINA = par.pagina_id || process.env.META_PAGE_ID
  const tokenPagina = await tokenDePagina(PAGINA, META)
  const hecho: Record<string, unknown> = {}
  const respuesta = par.respuesta_comentario || '¡Listo! Te escribí por mensaje directo 📩'
  try {
    const r = await fetch(`https://graph.facebook.com/v22.0/${comentarioId}/replies`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: respuesta, access_token: META }), signal: AbortSignal.timeout(15000) })
    hecho.comentario = r.ok ? 'respondido' : (await r.json().catch(() => ({})))?.error?.message || r.status
  } catch (e) { hecho.comentario = (e as Error).message }
  if (par.mensaje_dm) {
    try {   // private reply: el DM va atado al comentario (Meta lo permite una vez por comentario, dentro de 7 días)
      const r = await fetch(`https://graph.facebook.com/v22.0/${PAGINA}/messages`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ recipient: { comment_id: comentarioId }, message: { text: par.mensaje_dm }, access_token: tokenPagina }), signal: AbortSignal.timeout(15000) })
      hecho.dm = r.ok ? 'enviado' : (await r.json().catch(() => ({})))?.error?.message || r.status
    } catch (e) { hecho.dm = (e as Error).message }
  }
  await db.from('publicaciones_programadas').update({ parametros: { ...par, atendidos: [...(par.atendidos || []), comentarioId].slice(-500) } }).eq('id', p.id)
  return NextResponse.json({ manejado: true, palabra: par.palabra_clave, ...hecho })
}
