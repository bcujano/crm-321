// Palabra clave de los reels (Byron, 2026-10-26: «el reel dice COMENTA CASA para… y el agente debe saberlo, responder el comentario y
// mandar por DM lo que se deba»). La llama el agente de redes de n8n por cada comentario nuevo de Instagram ANTES de la IA:
//   - busca el reel publicado de ese comentario (resultado[].media_id) y su palabra clave (parametros.palabra_clave);
//   - si el comentario la trae, responde el comentario en público y manda el mensaje directo privado (private reply de Meta);
//   - devuelve { manejado: true } para que n8n no conteste otra vez con la IA. Si no hay palabra o no coincide: { manejado: false }.
// Con el interruptor «Redes: comentario con palabra clave → lead» (SQL 102, Byron, 2026-11-03) además: atiende también los comentarios
// de Facebook (la pieza se reconoce por el id de la publicación), el WhatsApp del mensaje privado lleva el código personal de la persona,
// queda un lead creado o actualizado con su pieza y su palabra (lib/redes-lead*.ts) y, si algo falla, se avisa a Byron.
// `probar: true` (pruebas): no llama a Meta y el lead queda marcado como prueba.
// Los textos los aprueba Byron al publicar el reel (panel → Publicar → Palabra clave del reel).
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { tokenDePagina } from '@/lib/meta-pagina'
import { mandaAWhatsapp, palabraDelTexto, textoInterno, textosPorDefecto, trae } from '@/lib/palabra-clave'
import { dmConEnlace, esMarcaAcademy, listarEntregables, prometeAlgo, type Entregable } from '@/lib/entregables'
import { entregableDeRecurso, listarRecursos, resolverRecurso } from '@/lib/marketing/recursos'
import { notificar } from '@/lib/notificar'
import { enlaceConCodigo } from '@/lib/marketing/atribucion'
import { activa } from '@/lib/automatizaciones'
import { reglasDeVoz } from '@/lib/oferta-agente'
import { calculadoraConCodigos, conCalculadora, whatsappConCodigos, type Red } from '@/lib/redes-lead'
import { proyectosUrl } from '@/lib/empresa'
import { estadoDePersona, registrarLeadDeComentario } from '@/lib/redes-lead-servidor'

export const maxDuration = 60

function autorizado(request: NextRequest) {
  const cabecera = request.headers.get('x-webhook-secret')
  return !!cabecera && [process.env.N8N_WEBHOOK_SECRET, process.env.N8N_WEBHOOK_SECRET_NUEVO].filter(Boolean).includes(cabecera)
}

export async function POST(request: NextRequest) {
  if (!autorizado(request)) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const b = await request.json().catch(() => ({}))
  const mediaId = String(b.media_id || ''), comentarioId = String(b.comment_id || ''), texto = String(b.texto || '')
  // Las pruebas (sin Meta, lead de prueba) corren el camino completo aunque el interruptor esté apagado.
  const probar = b.probar === true
  const conLead = probar || await activa('redes_lead', false)
  // Facebook (con el interruptor): n8n no manda media_id, pero el id del comentario empieza con el de la publicación («POST_COMENTARIO»).
  const postId = !mediaId && conLead && /^\d+_\d+$/.test(comentarioId) ? comentarioId.split('_')[0] : ''
  if ((!mediaId && !postId) || !comentarioId || !texto) return NextResponse.json({ manejado: false, motivo: 'faltan datos' })
  const red: Red = mediaId ? 'instagram' : 'facebook'

  const db = getServiceClient()
  // `resultado` es jsonb: el filtro va como texto JSON. Pasado como arreglo, supabase-js lo manda como arreglo de Postgres y la consulta
  // falla siempre («invalid input syntax for type json»): hasta el 2026-11-03 nunca se encontraba la pieza y salían los textos por
  // defecto. Corregido con el interruptor encendido, para no cambiar lo que ven los clientes sin el «dale» de Byron.
  const buscar = (f: Record<string, string>) => db.from('publicaciones_programadas').select('id,parametros,resultado,caption').contains('resultado', conLead ? JSON.stringify([f]) : [f]).limit(1)
  let { data: piezas } = await buscar(mediaId ? { media_id: mediaId } : { post_id: postId })
  if (!piezas?.length && postId) ({ data: piezas } = await buscar({ post_id: `${process.env.META_PAGE_ID}_${postId}` }))
  const p = piezas?.[0]
  if (!p && postId) return NextResponse.json({ manejado: false, motivo: 'publicación de Facebook sin pieza en el sistema' })
  const par = (p?.parametros || {}) as { recurso_id?: string; marca_id?: string; palabra_clave?: string; respuesta_comentario?: string; mensaje_dm?: string; pagina_id?: string; atendidos?: string[]; tema?: string; codigo_pieza?: string; marca?: string }
  // El token de Respuestas en redes (usuario del sistema, con permisos de mensajes y comentarios de las 4 páginas) si existe
  const META = process.env.META_REDES_TOKEN || process.env.META_PAGE_ACCESS_TOKEN || ''
  // La palabra es metadato del reel; si falta, se lee del texto del propio reel («Comenta CASA…»). Un reel publicado fuera del CRM
  // también sirve: se lee su texto en Instagram.
  let caption = (p?.caption as string | undefined) || ''
  if (!p && mediaId) {
    try {
      const r = await fetch(`https://graph.facebook.com/v22.0/${mediaId}?fields=caption&access_token=${META}`, { signal: AbortSignal.timeout(10000) })
      caption = (await r.json().catch(() => ({})))?.caption || ''
    } catch { /* sin texto: no hay palabra */ }
  }
  const palabra = par.palabra_clave || palabraDelTexto(caption)
  if (!palabra) return NextResponse.json({ manejado: false, motivo: 'el reel no pide comentar ninguna palabra' })
  if (!trae(texto, palabra)) return NextResponse.json({ manejado: false, motivo: 'no trae la palabra' })
  const def = textosPorDefecto(palabra, par.tema)
  if ((par.atendidos || []).includes(comentarioId) && !probar) return NextResponse.json({ manejado: true, motivo: 'ya atendido' })

  const PAGINA = par.pagina_id || process.env.META_PAGE_ID
  const tokenPagina = await tokenDePagina(PAGINA, META)
  const hecho: Record<string, unknown> = {}
  // En la página de 321 con el interruptor encendido, el privado lo sigue el agente de redes (lib/setter-redes*.ts): no se manda a WhatsApp.
  const atiendeElAgente = conLead && !esMarcaAcademy(par.marca) && PAGINA === process.env.META_PAGE_ID
  // Catálogo de recursos (SQL 114, Byron 2026-11-19: «una sola palabra clave por recurso»). Con un recurso aprobado para esta palabra
  // (o el que eligió la pieza, o el mismo entregable que prometía), mandan sus textos y su entregable: misma palabra, misma respuesta.
  // Sin recurso, todo sigue como antes (lo de la pieza, o el asesor de su marca).
  const recursos = await listarRecursos(db, { soloAprobados: true })
  const pedido = (par as { entregable?: Entregable }).entregable
  const resuelto = recursos.length ? resolverRecurso(recursos, { recursoId: par.recurso_id, palabra, entregableId: pedido?.id, marcaId: par.marca_id }) : null
  const rec = resuelto?.recurso
  // Lo que entrega el recurso; si el recurso no tiene enlace (reunión, diagnóstico por conversación), lo que prometía la pieza (como hasta hoy)
  const entregableDePieza = (rec ? entregableDeRecurso(rec, rec.entregable_id ? await listarEntregables(db) : []) || undefined : undefined) || pedido
  // Las preguntas van antes del enlace: en 321 el agente de redes las hace en el privado y entrega después (plan estratégico §5).
  const retener = !!rec && atiendeElAgente && rec.entrega_tras_preguntas && rec.preguntas.length > 0
  const entregable = retener || (atiendeElAgente && entregableDePieza?.tipo === 'whatsapp') ? undefined : entregableDePieza
  // Coherencia (Byron, 2026-10-26): se entrega lo que el reel promete. Con entregable → su enlace. Si el reel promete algo («gratis»,
  // «regalo», «guía», «te envío»…) y no hay entregable, NO se inventa: se responde el comentario y se avisa a Byron para que él lo mande.
  const sinEntregableQuePromete = !rec && !entregableDePieza && prometeAlgo(caption || par.tema)
  const publicaRecurso = rec?.respuesta_publica && !textoInterno(rec.respuesta_publica) ? rec.respuesta_publica : ''
  // Textos (2026-11-22, «lo que ya funciona sigue activo»): los de la pieza, aprobados con ella, mandan; el recurso reemplaza al texto por defecto
  let respuesta = sinEntregableQuePromete ? '¡Hola! Ya te escribo por mensaje directo 🙌' : (par.respuesta_comentario && !textoInterno(par.respuesta_comentario) && !(atiendeElAgente && mandaAWhatsapp(par.respuesta_comentario)) ? par.respuesta_comentario : publicaRecurso || def.respuesta)
  // Atribución: el enlace del DM lleva el código de la pieza (WhatsApp «(Ref: …)», páginas con utm). Los archivos no: su enlace firmado no se modifica.
  const conCodigo = (e: Entregable): Entregable => {
    const c = par.codigo_pieza
    if (!c || !['whatsapp', 'landing', 'curso', 'regalos'].includes(e.tipo)) return e
    return { ...e, url: enlaceConCodigo(e.url, c, { marca: par.marca }) }
  }
  // Un privado de la pieza que trae texto de trabajo (encargo, gancho…) no sale: va el de por defecto
  // Y en 321 tampoco uno que mande a WhatsApp o anuncie «te atiendo por aquí»: el agente atiende y ya.
  const dmRecurso = rec?.mensaje_privado && !textoInterno(rec.mensaje_privado) && !(atiendeElAgente && mandaAWhatsapp(rec.mensaje_privado)) ? rec.mensaje_privado : ''
  const dmBase = (par.mensaje_dm && !textoInterno(par.mensaje_dm) && !(atiendeElAgente && mandaAWhatsapp(par.mensaje_dm)) ? par.mensaje_dm : '') || dmRecurso || def.dm
  let mensajeDm = sinEntregableQuePromete ? '' : entregable ? dmConEnlace(entregable.url !== conCodigo(entregable).url ? dmBase.split(entregable.url).join(conCodigo(entregable).url) : dmBase, conCodigo(entregable)) : dmBase
  // Sin perder a la persona: quién comentó (id de su red) y su código personal en el WhatsApp del mensaje privado.
  const deLead = conLead && !esMarcaAcademy(par.marca)
  let deId: string | null = b.de_id ? String(b.de_id) : null
  if (deLead && !deId && !probar) {
    deId = await fetch(`https://graph.facebook.com/v22.0/${comentarioId}?fields=from&access_token=${META}`, { signal: AbortSignal.timeout(8000) })
      .then((r) => r.json()).then((j) => (j?.from?.id ? String(j.from.id) : null)).catch(() => null)
  }
  const usuario = String(b.usuario || '')
  const persona = deLead ? await estadoDePersona(db, red, deId, usuario).catch(() => null) : null
  const ref = persona?.ref || null
  if (ref && mensajeDm) {
    // El enlace a WhatsApp conserva su texto («BLACK») y lleva un solo «(Ref: pieza · persona)»; otro entregable (página, calculadora)
    // lleva el código de la pieza en sus utm, como siempre.
    const e = entregable && entregable.tipo !== 'whatsapp' ? conCodigo(entregable) : entregable
    let dm = dmBase
    if (e && entregable && e.url !== entregable.url) dm = dm.split(entregable.url).join(e.url)
    mensajeDm = whatsappConCodigos(e ? dmConEnlace(dm, e) : dm, par.codigo_pieza, ref)
    // Byron: si todavía no usó la calculadora, se le manda ahí (con pieza y persona); si ya quiere avanzar, WhatsApp. Y la conversación
    // sigue en el mismo privado con el setter (lib/setter-redes*.ts).
    // La calculadora es de cargotectura: solo en piezas de cargotectura.
    const deCargotectura = ((par as { servicio?: string }).servicio || ((par as { campana?: string }).campana === 'black-friday-2026' ? 'cargotectura' : '')) === 'cargotectura'
    if (deCargotectura && !persona?.usoCalculadora) mensajeDm = conCalculadora(mensajeDm, calculadoraConCodigos(proyectosUrl(), red, par.codigo_pieza, ref))
    else mensajeDm = mensajeDm.replace(/[^\n]*\{calculadora\}[^\n]*\n?/g, '').trim()
  }
  if (sinEntregableQuePromete && !probar) {
    await notificar({ nivel: 'importante', departamento: 'marketing', clave: `palabra-${comentarioId}`,
      titulo: `Comentaron «${palabra}» en un reel que promete algo sin entregable`,
      detalle: `@${String(b.usuario || 'alguien')} comentó: «${texto.slice(0, 200)}».\nEl reel dice: «${caption.slice(0, 200)}».\nRespóndele por mensaje directo con lo prometido (Meta permite hacerlo hasta 7 días después del comentario).` }).catch(() => undefined)
    hecho.aviso = 'Byron'
  }
  // Reglas de voz de Byron (título «CBR.», nunca «IA», cupos limitados) también en la respuesta pública y en el privado.
  if (deLead) { respuesta = reglasDeVoz(respuesta).texto; if (mensajeDm) mensajeDm = reglasDeVoz(mensajeDm).texto }
  if (probar) { hecho.comentario = 'respondido (prueba)'; if (mensajeDm) hecho.dm = 'enviado (prueba)'; hecho.textos = { respuesta, dm: mensajeDm } }
  else try {
    const r = await fetch(`https://graph.facebook.com/v22.0/${comentarioId}/replies`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: respuesta, access_token: META }), signal: AbortSignal.timeout(15000) })
    hecho.comentario = r.ok ? 'respondido' : (await r.json().catch(() => ({})))?.error?.message || r.status
  } catch (e) { hecho.comentario = (e as Error).message }
  if (mensajeDm && !probar) {
    try {   // private reply: el DM va atado al comentario (Meta lo permite una vez por comentario, dentro de 7 días)
      const r = await fetch(`https://graph.facebook.com/v22.0/${PAGINA}/messages`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ recipient: { comment_id: comentarioId }, message: { text: mensajeDm }, access_token: tokenPagina }), signal: AbortSignal.timeout(15000) })
      hecho.dm = r.ok ? 'enviado' : (await r.json().catch(() => ({})))?.error?.message || r.status
    } catch (e) { hecho.dm = (e as Error).message }
  }
  if (deLead && ref) {
    try {
      const servicio = (par as { servicio?: string }).servicio || ((par as { campana?: string }).campana === 'black-friday-2026' ? 'cargotectura' : null)
      const r = await registrarLeadDeComentario(db, { red, deId, usuario, palabra, recurso: rec?.palabra, codigoPieza: par.codigo_pieza, comentario: texto, comentarioId, ref, servicio,
        dm: !mensajeDm ? 'sin mensaje (lo manda Byron)' : String(hecho.dm || 'sin enviar'), dmTexto: mensajeDm || undefined, prueba: probar })
      hecho.lead = r.nuevo ? 'creado' : 'actualizado'; hecho.lead_id = r.leadId
    } catch (e) { hecho.lead = `error: ${(e as Error).message}` }
  }
  // Si algo falla, Byron se entera en el momento (una vez por comentario).
  const fallas = [!String(hecho.comentario).startsWith('respondido') && `respuesta pública: ${hecho.comentario}`,
    mensajeDm && !String(hecho.dm).startsWith('enviado') && `mensaje privado: ${hecho.dm}`,
    String(hecho.lead || '').startsWith('error') && `lead: ${hecho.lead}`].filter(Boolean)
  if (conLead && fallas.length && !probar) {
    await notificar({ nivel: 'importante', departamento: 'marketing', clave: `palabra-falla-${comentarioId}`,
      titulo: `Falló la respuesta a «${palabra}» de ${usuario || 'alguien'} en ${red === 'instagram' ? 'Instagram' : 'Facebook'}`,
      detalle: `Comentario: «${texto.slice(0, 200)}».\n${fallas.join('\n')}\nRespóndele a mano (Meta permite el mensaje privado hasta 7 días después).`,
      enlace: hecho.lead_id ? `/leads/${hecho.lead_id}` : undefined }).catch(() => undefined)
    hecho.aviso = 'Byron'
  }
  if (p && !probar) await db.from('publicaciones_programadas').update({ parametros: { ...par, atendidos: [...(par.atendidos || []), comentarioId].slice(-500) } }).eq('id', p.id)
  return NextResponse.json({ manejado: true, palabra, red, ...(rec ? { recurso: rec.palabra, via: resuelto!.via, entrega: retener ? 'tras las preguntas' : entregable ? 'en el privado' : 'sin enlace' } : {}), ...hecho })
}
