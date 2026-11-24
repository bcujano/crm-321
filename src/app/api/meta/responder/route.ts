// Agente de comentarios y mensajes directos de todas las marcas (Byron, 2026-10-28). Lo llama n8n («Redes · Respuestas multimarca»)
// por cada comentario o DM nuevo, ya con la firma de Meta validada, sin duplicados y fuera de la pausa humana:
//   - reconoce la marca por la cuenta que recibió el evento (página de Facebook o cuenta de Instagram);
//   - arma la respuesta con la ficha de esa marca (Biblioteca → Marca → Respuestas en redes) y la pasa por el control fijo;
//   - la envía con el token de ESA página y deja traza. Con `probar: true` no envía nada (pruebas y pantalla).
// GET devuelve las cuentas propias de todas las marcas, para que n8n no se responda a sí mismo. Ver docs/43.
import { secretoN8n } from '@/lib/auth-sistema'
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { chatIA } from '@/lib/ia-chat'
import { anotarAvisoIA, instruccionPresentacionIA, normalizarPresentacionIA, tocaAvisoIA } from '@/lib/aviso-ia'
import { clienteDeOServicio } from '@/lib/cliente-empresa'
import { tokenDePagina } from '@/lib/meta-pagina'
import { notificar } from '@/lib/notificar'
import { activa } from '@/lib/automatizaciones'
import { atenderPrivado } from '@/lib/setter-redes-servidor'
import { atenderPrivadoMarca, matrizDeMarca } from '@/lib/setter-marca-servidor'
import { evaluarFreno, PAUSA_BOT_MS } from '@/lib/freno-bots'
import { acusacionDeObra, CANALES, cuentasPropias, destino, esDM, esReferente, filtrar, filtrarReferente, marcaDeCuenta, marcasRedes, mensajesIA, mensajesReferente, noResponder, sinProhibidas, whatsappAjeno, type Canal } from '@/lib/redes-respuestas'

export const maxDuration = 60
const MODELO = () => process.env.REDES_MODELO || 'gpt-4.1-mini'
// Token de usuario con permisos para responder (pages_messaging, pages_manage_engagement, instagram_manage_comments,
// instagram_manage_messages). Si no está, el de publicar: sirve para leer pero Meta rechaza las respuestas.
const tokenUsuario = () => process.env.META_REDES_TOKEN || process.env.META_PAGE_ACCESS_TOKEN || ''

function autorizadoN8n(request: NextRequest) {
  const cabecera = request.headers.get('x-webhook-secret')
  return secretoN8n(cabecera)
}

// Permisos que necesita el token para responder en las 4 superficies y suscribir las páginas
const PERMISOS = ['pages_messaging', 'pages_manage_engagement', 'pages_manage_metadata', 'pages_read_engagement', 'instagram_basic', 'instagram_manage_comments', 'instagram_manage_messages']
// message_echoes: avisa cuando la página manda un DM a mano → n8n pausa al bot 12 h con esa persona
const CAMPOS_PAGINA = 'feed,messages,message_echoes'

/** Revisión de solo lectura: el token, y por cada marca si llega a la página, a su Instagram y si la página está conectada a la app. */
async function diagnostico(marcas: Awaited<ReturnType<typeof marcasRedes>>) {
  const T = tokenUsuario(), G = 'https://graph.facebook.com/v22.0/'
  const dbg = await fetch(`${G}debug_token?input_token=${T}&access_token=${T}`, { signal: AbortSignal.timeout(10000) }).then((r) => r.json()).catch(() => ({}))
  const scopes: string[] = dbg?.data?.scopes || []
  const token = { propio: !!process.env.META_REDES_TOKEN, tipo: dbg?.data?.type || null, vence: dbg?.data?.expires_at ? new Date(dbg.data.expires_at * 1000).toISOString() : 'nunca',
    faltan: PERMISOS.filter((p) => !scopes.includes(p)), error: dbg?.error?.message || null }
  const cuentas = await Promise.all(marcas.map(async (m) => {
    const tp = await tokenDePagina(m.redes.pagina_id, T)
    const [pag, subs] = await Promise.all([
      fetch(`${G}${m.redes.pagina_id}?fields=name,instagram_business_account{id,username}&access_token=${tp}`, { signal: AbortSignal.timeout(10000) }).then((r) => r.json()).catch((e) => ({ error: { message: String(e) } })),
      fetch(`${G}${m.redes.pagina_id}/subscribed_apps?access_token=${tp}`, { signal: AbortSignal.timeout(10000) }).then((r) => r.json()).catch((e) => ({ error: { message: String(e) } })),
    ])
    const app = (subs?.data || []).find((a: { id?: string }) => a.id === process.env.META_APP_ID) || (subs?.data || [])[0]
    return { marca: m.nombre, activo: m.redes.activo, token_de_pagina: tp !== T, pagina: pag?.name || null, ig: pag?.instagram_business_account?.username || null,
      ig_coincide: pag?.instagram_business_account?.id === m.redes.ig_id, conectada: (subs?.data || []).map((a: { name?: string; subscribed_fields?: string[] }) => `${a.name} [${(a.subscribed_fields || []).join(',')}]`),
      tiene_campos: !!app && CAMPOS_PAGINA.split(',').every((c) => (app.subscribed_fields || []).includes(c)), error: pag?.error?.message || subs?.error?.message || null }
  }))
  return { token, cuentas }
}

export async function GET(request: NextRequest) {
  if (!autorizadoN8n(request)) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  // n8n (sin sesión) lee las cuentas de TODAS las marcas: así ninguna se responde a sí misma.
  const marcas = await marcasRedes(await clienteDeOServicio(null))
  if (request.nextUrl.searchParams.get('diagnostico')) return NextResponse.json(await diagnostico(marcas))
  return NextResponse.json({ propias: cuentasPropias(marcas), activas: marcas.filter((m) => m.redes.activo).map((m) => ({ nombre: m.nombre, pagina_id: m.redes.pagina_id, ig_id: m.redes.ig_id || null })) })
}

/** Conecta una página a la app para que Meta mande sus comentarios y mensajes (cambio en Meta: solo con el «dale» de Byron). */
async function suscribir(marcas: Awaited<ReturnType<typeof marcasRedes>>, paginaId: string) {
  const m = marcas.find((x) => x.redes.pagina_id === paginaId)
  if (!m) return { ok: false, motivo: 'esa página no está en ninguna ficha' }
  const tp = await tokenDePagina(m.redes.pagina_id, tokenUsuario())
  const r = await fetch(`https://graph.facebook.com/v22.0/${m.redes.pagina_id}/subscribed_apps`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ subscribed_fields: CAMPOS_PAGINA, access_token: tp }), signal: AbortSignal.timeout(15000) })
  const j = await r.json().catch(() => ({}))
  return { ok: !!j.success, marca: m.nombre, error: j?.error?.message || null }
}

export async function POST(request: NextRequest) {
  const n8n = autorizadoN8n(request)
  const auth = n8n ? null : await verifyAuth(request)
  if (!n8n && !auth?.isAdmin) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const b = await request.json().catch(() => ({}))
  if (b.accion === 'suscribir') {
    if (!n8n) return NextResponse.json({ error: 'Solo desde n8n' }, { status: 403 })
    return NextResponse.json(await suscribir(await marcasRedes(await clienteDeOServicio(null)), String(b.pagina_id || '')))
  }
  const canal = String(b.canal || '') as Canal
  const cuentaId = String(b.cuenta_id || ''), texto = String(b.texto || '').trim(), replyId = String(b.reply_id || '')
  // Desde la pantalla siempre es prueba: solo n8n envía de verdad
  const probar = !n8n || b.probar === true
  if (!CANALES.includes(canal) || !cuentaId || !texto || (!probar && !replyId)) return NextResponse.json({ enviado: false, motivo: 'faltan datos' }, { status: 400 })

  // n8n (sin sesión): todas las marcas. Desde la pantalla (con sesión): solo las de la empresa de quien prueba.
  const db = await clienteDeOServicio(auth)
  // Desde la pantalla, solo las marcas de la empresa de quien prueba
  const marcas = (await marcasRedes(db)).filter((m) => n8n || !auth?.agent.empresa_id || m.empresa_id === auth.agent.empresa_id)
  const marca = marcaDeCuenta(marcas, cuentaId)
  if (!marca) return NextResponse.json({ enviado: false, motivo: 'ninguna marca tiene esa cuenta en su ficha' })
  if (!marca.redes.activo && !probar) return NextResponse.json({ enviado: false, marca: marca.nombre, motivo: 'la marca tiene las respuestas apagadas' })

  // Freno de bucle (Byron, 2026-11-04: «están hablando el agente de 321 con mi agente de mi IG personal. ¡PÁRALO YA!»): dos cuentas
  // propias se respondían entre sí por privado, porque Meta da a cada una un id distinto de la otra y la lista de cuentas propias no lo
  // reconoce. Lo mismo con el agente de cualquier persona que escribe (lib/freno-bots.ts): con un bot no se conversa; esa persona queda
  // en pausa 12 horas, queda la traza y se avisa a Byron una vez.
  if (esDM(canal) && !probar) {
    const f = await frenoDeBucle(db, replyId, texto)
    if (f.sospecha) await traza(db, marca, 'sospecha_bot', { canal, texto, reply_id: replyId })
    if (f.frenar) {
      await traza(db, marca, 'ignorado', { canal, texto, reply_id: replyId, motivo: f.frenar, freno_bot: true })
      if (f.nuevo) await notificar({ nivel: 'importante', departamento: 'marketing', clave: `redes-bucle-${replyId}`, titulo: `${marca.nombre}: se frenó una conversación con un bot`,
        detalle: `${f.frenar}. Último mensaje: «${texto.slice(0, 200)}». No se le responde en 12 horas; si es una persona, escríbele tú.` }).catch(() => undefined)
      return NextResponse.json({ enviado: false, marca: marca.nombre, motivo: f.frenar })
    }
  }

  const token = await tokenDePagina(marca.redes.pagina_id, tokenUsuario())
  // Setter de redes (Byron, 2026-11-03; interruptor «Redes: comentario con palabra clave → lead», SQL 102): el privado de 321 de quien
  // vino por una palabra clave (o responde una historia con ella) lo atiende el setter: captura los 5 datos, califica y lleva a la
  // reserva o a la videollamada de 20 minutos con el CEO. Los demás privados siguen con la voz de la marca. `setter: true` lo prueba.
  // Spam o bot de otra cuenta no llega al setter: el control fijo va antes (caso 2026-11-05, «¿De que rubro es tu negocio?»)
  // Desde 2026-11-11 (Byron: «que el agente RRSS atienda completamente al lead… como el agente de WhatsApp») el setter atiende TODO
  // privado de 321, no solo a quien comentó una palabra: nace el lead, pide nombre y WhatsApp, califica y filtra. Un reclamo por una obra
  // (dueño o acusación) no es un lead: sigue con el pase a una persona.
  if (esDM(canal) && /321/.test(marca.nombre) && !noResponder(texto) && !acusacionDeObra(texto) && (probar ? b.setter === true : await activa('redes_lead', false))) {
    const s = await atenderPrivado({ red: canal === 'IG_DM' ? 'instagram' : 'facebook', deId: replyId, texto, usuario: String(b.nombre || ''), token, probar, paginaId: marca.redes.pagina_id }).catch(async (e) => {
      await traza(db, marca, 'fallo', { canal, texto, error: `Setter: ${(e as Error).message}` })
      return null
    })
    // El setter no pasa por `filtrar`: sus frases prohibidas se quitan aquí (caso 2026-11-16, «¡Gracias por tu interés!» desde 321)
    if (s) { const l = sinProhibidas(s.respuesta, marca); if (l.quitado.length) { s.respuesta = l.texto; s.motivos = [...s.motivos, ...l.quitado] } }
    // Nunca el WhatsApp de otra marca: si el setter lo trae (pieza de otra marca), no sale y se avisa a Byron
    const ajeno = s && whatsappAjeno(s.respuesta, marca)
    if (s && ajeno) {
      await traza(db, marca, 'ignorado', { canal, texto, reply_id: replyId, respuesta: s.respuesta, setter: true, lead_id: s.leadId, motivo: `WhatsApp de otra marca (${ajeno})` })
      if (!probar) await notificar({ nivel: 'importante', departamento: 'marketing', clave: `setter-ajeno-${b.event_id || replyId}`, titulo: `${marca.nombre}: el setter iba a mandar el WhatsApp de otra marca`,
        detalle: `Escribió: «${texto.slice(0, 200)}».\nIba a responder: «${s.respuesta.slice(0, 300)}».\nNo salió. Si es una persona, respóndele tú.`, enlace: `/leads/${s.leadId}` }).catch(() => undefined)
      return NextResponse.json({ enviado: false, setter: true, marca: marca.nombre, motivo: `WhatsApp de otra marca (${ajeno})` })
    }
    if (s && probar) return NextResponse.json({ enviado: false, prueba: true, setter: true, marca: marca.nombre, canal, respuesta: s.respuesta, lead_id: s.leadId, accion: s.accion, cita: s.cita, quitado: s.motivos, siguiente: s.siguiente, telefono: s.telefono })
    if (s) {
      const { url, body } = destino(canal, marca, replyId, s.respuesta)
      try {
        const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...body, access_token: token }), signal: AbortSignal.timeout(20000) })
        const j = await r.json().catch(() => ({}))
        if (!r.ok) throw new Error(j?.error?.message || `Meta respondió ${r.status}`)
        await traza(db, marca, 'respuesta', { canal, texto, reply_id: replyId, respuesta: s.respuesta, setter: true, lead_id: s.leadId, accion: s.accion, event_id: b.event_id || null })
        return NextResponse.json({ enviado: true, setter: true, marca: marca.nombre, canal, respuesta: s.respuesta, dm: true })
      } catch (e) {
        await traza(db, marca, 'fallo', { canal, texto, respuesta: s.respuesta, setter: true, error: (e as Error).message })
        await notificar({ nivel: 'importante', departamento: 'marketing', clave: `setter-envio-${b.event_id || replyId}`, titulo: `No salió la respuesta del setter en ${marca.nombre}`,
          detalle: `Escribió: «${texto.slice(0, 200)}».\nIba a responder: «${s.respuesta.slice(0, 300)}».\nError de Meta: ${(e as Error).message}. Respóndele tú.`, enlace: `/leads/${s.leadId}` }).catch(() => undefined)
        return NextResponse.json({ enviado: false, setter: true, motivo: `Meta no aceptó la respuesta: ${(e as Error).message}` }, { status: 502 })
      }
    }
  }
  // Agente de privados de las demás marcas (decisión #9 de Byron, 23-nov): AiUDA, Byron Cujano y toda marca con líneas activas en «Líneas y
  // ofertas» atienden el privado completo con su voz, su presentación y sus ofertas (lib/setter-marca*.ts). La que no tiene líneas
  // (La Chochería) sigue con la respuesta de su ficha. Interruptor propio «redes_privados_marcas» (apagado si no existe); `setter: true` lo prueba sin enviar.
  const lineasMarca = esDM(canal) && !/321/.test(marca.nombre) && !noResponder(texto) && (probar ? b.setter === true : await activa('redes_privados_marcas', false)) ? await matrizDeMarca(marca.id) : []
  if (lineasMarca.length) {
    const s = await atenderPrivadoMarca({ marca, lineas: lineasMarca, red: canal === 'IG_DM' ? 'instagram' : 'facebook', deId: replyId, texto, usuario: String(b.nombre || ''), token, probar }).catch(async (e) => {
      await traza(db, marca, 'fallo', { canal, texto, error: `Agente de privados: ${(e as Error).message}` })
      return null
    })
    if (s && probar) return NextResponse.json({ enviado: false, prueba: true, setter: true, marca: marca.nombre, canal, respuesta: s.respuesta, lead_id: s.leadId, linea: s.linea, oferta: s.oferta, quitado: s.motivos, siguiente: s.siguiente, datos: s.datos })
    if (s) {
      const { url, body } = destino(canal, marca, replyId, s.respuesta)
      try {
        const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...body, access_token: token }), signal: AbortSignal.timeout(20000) })
        const j = await r.json().catch(() => ({}))
        if (!r.ok) throw new Error(j?.error?.message || `Meta respondió ${r.status}`)
        await traza(db, marca, 'respuesta', { canal, texto, reply_id: replyId, respuesta: s.respuesta, setter: true, lead_id: s.leadId, linea: s.linea, oferta: s.oferta, event_id: b.event_id || null })
        return NextResponse.json({ enviado: true, setter: true, marca: marca.nombre, canal, respuesta: s.respuesta, dm: true, lead_id: s.leadId })
      } catch (e) {
        await traza(db, marca, 'fallo', { canal, texto, respuesta: s.respuesta, setter: true, error: (e as Error).message })
        await notificar({ nivel: 'importante', departamento: 'marketing', clave: `setter-envio-${b.event_id || replyId}`, titulo: `No salió la respuesta del agente de privados en ${marca.nombre}`,
          detalle: `Escribió: «${texto.slice(0, 200)}».\nIba a responder: «${s.respuesta.slice(0, 300)}».\nError de Meta: ${(e as Error).message}. Respóndele tú.`, enlace: `/leads/${s.leadId}` }).catch(() => undefined)
        return NextResponse.json({ enviado: false, setter: true, motivo: `Meta no aceptó la respuesta: ${(e as Error).message}` }, { status: 502 })
      }
    }
  }
  // Texto de la publicación: lo que la respuesta puede usar como dato (si viene de la pantalla, se escribe a mano)
  let publicacion = String(b.publicacion || '')
  const ctx = String(b.ctx_id || '')
  if (!publicacion && ctx) {
    try {
      const r = await fetch(`https://graph.facebook.com/v22.0/${ctx}?fields=${canal === 'FB_CMT' ? 'message' : 'caption'}&access_token=${token}`, { signal: AbortSignal.timeout(10000) })
      const j = await r.json().catch(() => ({}))
      publicacion = j.message || j.caption || ''
    } catch { /* sin texto de la publicación: la respuesta no usa datos de ella */ }
  }

  // Acusan de que la obra no es de la marca en una publicación de referente (Byron, 2026-11-07): sarcasmo con su control fijo. Solo
  // comentarios públicos, solo si la ficha lo tiene encendido y la publicación es un referente; quien habla como dueño va a una persona
  // Quien habla como dueño de la obra también recibe respuesta, con respeto y sin sarcasmo (Byron, 2026-11-07)
  let referente = false
  const acusa = acusacionDeObra(texto), dueno = acusa === 'persona'
  if (!esDM(canal) && marca.redes.referente?.activo && acusa) {
    let refs: unknown = null
    if (ctx) {
      const { data: pz } = await db.from('publicaciones_programadas').select('referentes:parametros->referentes').contains('resultado', [{ media_id: ctx }]).limit(1)
      refs = pz?.[0]?.referentes ?? null
    }
    referente = esReferente(publicacion, refs)
  }

  // Spam, bot o respuesta automática de otra cuenta: se ignora antes de la IA (caso 2026-11-18: con OpenAI sin créditos un setter ajeno
  // quedó como «fallo» y se avisó a Byron que le respondiera). Mismo control que `filtrar`, solo que antes de gastar la llamada.
  const ignorar = referente ? null : noResponder(texto)
  if (ignorar) {
    if (!probar) await traza(db, marca, 'ignorado', { canal, texto, quitado: ['IGNORAR', ignorar] })
    return NextResponse.json({ enviado: false, marca: marca.nombre, canal, respuesta: '', quitado: ['IGNORAR', ignorar], motivo: 'spam o fuera de tema: no se responde' })
  }

  if (!process.env.ANTHROPIC_API_KEY && !process.env.OPENAI_API_KEY) return NextResponse.json({ enviado: false, motivo: 'falta la llave de IA en el servidor' }, { status: 500 })
  const { max, mensajes } = referente ? mensajesReferente(marca, { texto, nombre: String(b.nombre || ''), publicacion }, dueno)
    : mensajesIA(marca, { canal, texto, nombre: String(b.nombre || ''), publicacion }, marcas.filter((m) => m.id !== marca.id && m.empresa_id === marca.empresa_id))
  let crudo = ''
  let primeraIA = false
  try {
    // Primer contacto de esa persona con esta marca: se presenta como su asistente IA (Byron, 19-nov). No con referentes.
    const clavePersona = !referente && b.nombre ? `${marca.id}:${String(b.nombre).toLowerCase()}` : null
    primeraIA = !!clavePersona && await tocaAvisoIA('redes_responder', clavePersona).catch(() => false)
    const r = await chatIA({ modulo: 'redes_responder', nivel: 'rapido', maxTokens: primeraIA ? 320 : 220, temperature: referente && !dueno ? 0.9 : 0.7, openaiModelo: MODELO(), timeoutMs: 30000,
      mensajes: primeraIA ? [...mensajes, { role: 'system', content: instruccionPresentacionIA(marca.nombre) }] : mensajes })
    crudo = r.texto
    if (primeraIA && !probar) await anotarAvisoIA('redes_responder', clavePersona)
  } catch (e) {
    await traza(db, marca, 'fallo', { canal, texto, error: `IA: ${(e as Error).message}` })
    // Sin IA nadie le contesta: se avisa para responder a mano (2026-11-18, OpenAI sin créditos y el comentario quedó sin respuesta ni aviso)
    if (!probar) await notificar({ nivel: 'importante', departamento: 'marketing', clave: `redes-ia-${b.event_id || replyId}`,
      titulo: `${marca.nombre}: el agente no pudo responder`,
      detalle: `${esDM(canal) ? 'Mensaje directo' : 'Comentario'}: «${texto.slice(0, 300)}».\nLa IA falló: ${(e as Error).message.slice(0, 200)}\nRespóndele tú.` }).catch(() => undefined)
    return NextResponse.json({ enviado: false, marca: marca.nombre, motivo: `La IA no respondió: ${(e as Error).message}` }, { status: 502 })
  }
  const filtrado = referente ? { ...filtrarReferente(crudo, marca, dueno), avisar: false } : filtrar(crudo, marca, publicacion, max, texto, esDM(canal))
  const { quitado, avisar } = filtrado
  // Control fijo de la presentación como IA (después del filtro, para que no se corte): «Soy el asistente IA de {marca}» en el saludo del
  // primer contacto; nunca formas secas ni repetida en los siguientes (Byron, 23-nov). Referentes: no se toca.
  const respuesta = filtrado.texto && !referente ? normalizarPresentacionIA(filtrado.texto, marca.nombre, { primera: primeraIA }) : filtrado.texto
  const base = { marca: marca.nombre, canal, respuesta, crudo, quitado, avisar, referente, publicacion: publicacion.slice(0, 300) }
  if (avisar && !probar) await notificar({ nivel: 'importante', departamento: 'marketing', clave: `redes-${b.event_id || replyId}`,
    titulo: `${marca.nombre}: ${b.nombre ? `${b.nombre} pide` : 'Piden'} que le escriban`,
    detalle: `${esDM(canal) ? 'Mensaje directo' : 'Comentario'} en ${marca.nombre}: «${texto.slice(0, 300)}».\nEl agente respondió: «${respuesta}». Escríbele tú.` }).catch(() => undefined)
  if (!respuesta) {
    if (!probar) await traza(db, marca, 'ignorado', { canal, texto, crudo, quitado })
    return NextResponse.json({ enviado: false, ...base, motivo: quitado.includes('IGNORAR') ? 'spam o fuera de tema: no se responde' : 'el control fijo quitó todo el texto' })
  }
  if (probar) return NextResponse.json({ enviado: false, prueba: true, ...base })

  const { url, body } = destino(canal, marca, replyId, respuesta)
  try {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...body, access_token: token }), signal: AbortSignal.timeout(20000) })
    const j = await r.json().catch(() => ({}))
    if (!r.ok) throw new Error(j?.error?.message || `Meta respondió ${r.status}`)
    await traza(db, marca, 'respuesta', { canal, texto, reply_id: replyId, respuesta, crudo, quitado, referente, publicacion: publicacion.slice(0, 300), event_id: b.event_id || null })
    return NextResponse.json({ enviado: true, ...base, dm: canal === 'FB_DM' || canal === 'IG_DM' })
  } catch (e) {
    await traza(db, marca, 'fallo', { canal, texto, respuesta, error: (e as Error).message })
    return NextResponse.json({ enviado: false, ...base, motivo: `Meta no aceptó la respuesta: ${(e as Error).message}` }, { status: 502 })
  }
}

/** Lee de las trazas de redes lo que necesita el freno (lib/freno-bots.ts): respuestas de las últimas 2 h (de todas las cuentas, para el
 *  eco), los frenos de las últimas 12 h y las sospechas de los últimos 10 min de esta persona. */
async function frenoDeBucle(db: Awaited<ReturnType<typeof clienteDeOServicio>>, replyId: string, texto: string) {
  const ahora = Date.now()
  const { data } = await db.from('trazas').select('created_at,evento,detalle').eq('entidad', 'redes').in('evento', ['respuesta', 'ignorado', 'sospecha_bot'])
    .gte('created_at', new Date(ahora - PAUSA_BOT_MS).toISOString()).order('created_at', { ascending: false }).limit(500)
  const filas = (data || []).map((x) => ({ at: new Date(x.created_at).getTime(), evento: x.evento, d: (x.detalle || {}) as Record<string, unknown> }))
  const rid = (d: Record<string, unknown>) => (typeof d.reply_id === 'string' ? d.reply_id : null)
  return evaluarFreno({
    replyId, texto, ahora,
    respuestas: filas.filter((f) => f.evento === 'respuesta').map((f) => ({ at: f.at, reply_id: rid(f.d), texto: String(f.d.texto || ''), respuesta: String(f.d.respuesta || '') })),
    frenos: filas.filter((f) => f.evento === 'ignorado' && f.d.freno_bot === true).map((f) => ({ at: f.at, reply_id: rid(f.d) })),
    sospechas: filas.filter((f) => f.evento === 'sospecha_bot').map((f) => ({ at: f.at, reply_id: rid(f.d) })),
  })
}

async function traza(db:Awaited<ReturnType<typeof clienteDeOServicio>>, marca: { id: string; empresa_id: string | null }, evento: string, detalle: Record<string, unknown>) {
  await db.from('trazas').insert({ entidad: 'redes', entidad_id: marca.id, evento, actor: 'sistema', detalle, ...(marca.empresa_id ? { empresa_id: marca.empresa_id } : {}) }).then(() => undefined, () => undefined)
}
