// Setter de redes (parte con datos). Lo llama /api/meta/responder con los privados de 321 cuando está encendido «Redes: comentario con
// palabra clave → lead» (SQL 102). Ver lib/setter-redes.ts. Cada mensaje queda en la Actividad del lead (origen «redes_dm»): esa es la
// memoria de la conversación, y lo que el lead cuenta (terreno, presupuesto, ubicación…) se guarda en su ficha.
import { getServiceClient } from '@/lib/supabase'
import { contextoAgente } from '@/lib/anuncios'
import { appHost, proyectosUrl, whatsappRedes } from '@/lib/empresa'
import { notificar } from '@/lib/notificar'
import { checkAvailability, createCalendarEvent } from '@/lib/google-calendar'
import { oracionQueAfirma } from '@/lib/control-citas'
import { trae } from '@/lib/palabra-clave'
import { BYRON, bloqueOferta, controlarOferta, pideReservar, quitarFechasPrometidas, reglasDeVoz } from '@/lib/oferta-agente'
import { leerOferta } from '@/lib/oferta-agente-servidor'
import { calculadoraConCodigos, conCalculadora, etiquetaPersona, whatsappConCodigos, type Red } from '@/lib/redes-lead'
import { registrarLeadDeComentario, refDePersona } from '@/lib/redes-lead-servidor'
import { INSTRUCCIONES, horariosCandidatos, leerSalida, soloEnlaces, type Horario } from '@/lib/setter-redes'

type Db = ReturnType<typeof getServiceClient>
const CAMPOS = 'id,nombre,telefono,tags,pieza_codigo,stage,temperature,tiene_terreno,presupuesto_estimado,ubicacion_proyecto,servicio_detalle,presupuesto_origen,cotizacion_numero,service_type'
type Lead = { id: string; nombre: string; telefono: string | null; tags: string[] | null; pieza_codigo: string | null; stage: string; temperature: string | null; tiene_terreno: boolean | null; presupuesto_estimado: number | null; ubicacion_proyecto: string | null; servicio_detalle: string | null; presupuesto_origen: string | null; cotizacion_numero: string | null; service_type: string | null }

async function buscarLead(db: Db, etiquetas: (string | null)[]) {
  for (const e of etiquetas.filter(Boolean) as string[]) {
    const { data } = await db.from('leads').select(CAMPOS).contains('tags', [e]).order('created_at').limit(1)
    if (data?.[0]) return data[0] as Lead
  }
  return null
}

/** Palabra clave de una pieza que la persona escribió en el privado (respuesta a una historia: «Responde CEO»). */
async function palabraDePiezas(db: Db, texto: string) {
  if (texto.length > 40) return null
  const { data } = await db.from('publicaciones_programadas').select('parametros').not('parametros->>palabra_clave', 'is', null).order('created_at', { ascending: false }).limit(300)
  for (const f of data || []) {
    const par = (f.parametros || {}) as { palabra_clave?: string; codigo_pieza?: string; servicio?: string; campana?: string; mensaje_dm?: string }
    if (par.palabra_clave && trae(texto, par.palabra_clave)) return par
  }
  return null
}

/** Dos horarios libres de verdad (consulta el calendario). Sin calendario: ninguno, y Byron confirma a mano. */
async function horariosLibres(probar: boolean): Promise<Horario[]> {
  const libres: Horario[] = []
  for (const h of horariosCandidatos()) {
    if (libres.length === 2) break
    const ok = probar ? true : await checkAvailability(`${h.local}-05:00`, 20).then((r) => r.available, () => null)
    if (ok === null) return []
    if (ok) libres.push({ clave: libres.length ? 'B' : 'A', ...h })
  }
  return libres
}

export async function atenderPrivado(a: { red: Red; deId: string; texto: string; usuario?: string; token?: string; probar?: boolean }): Promise<null | { respuesta: string; leadId: string; accion: string; cita: string | null; motivos: string[] }> {
  const db = getServiceClient()
  let usuario = a.usuario || ''
  if (!usuario && a.red === 'instagram' && a.token && !a.probar) {
    usuario = await fetch(`https://graph.facebook.com/v22.0/${a.deId}?fields=username&access_token=${a.token}`, { signal: AbortSignal.timeout(6000) }).then((r) => r.json()).then((j) => j?.username || '', () => '')
  }
  let lead = await buscarLead(db, [etiquetaPersona(a.red, a.deId, ''), usuario ? etiquetaPersona(a.red, null, usuario) : null])
  if (!lead) {
    // Respuesta a una historia («Responde CEO»): llega como privado. Si trae la palabra de una pieza, nace su lead con ese origen.
    const par = await palabraDePiezas(db, a.texto)
    if (!par) return null
    const ref = await refDePersona(db, a.red, a.deId, usuario)
    const r = await registrarLeadDeComentario(db, { red: a.red, deId: a.deId, usuario, palabra: par.palabra_clave!, codigoPieza: par.codigo_pieza, comentario: a.texto, comentarioId: 'privado',
      ref, servicio: par.servicio || (par.campana === 'black-friday-2026' ? 'cargotectura' : null), dm: 'respuesta por privado', prueba: a.probar })
    lead = (await db.from('leads').select(CAMPOS).eq('id', r.leadId).single()).data as Lead
    // Primero recibe lo que prometía la pieza (el mismo privado del comentario), con su calculadora y su WhatsApp con códigos.
    if (par.mensaje_dm && lead) {
      let dm = whatsappConCodigos(par.mensaje_dm, par.codigo_pieza, ref)
      if (lead.service_type === 'cargotectura') dm = conCalculadora(dm, calculadoraConCodigos(proyectosUrl(), a.red, par.codigo_pieza, ref))
      dm = reglasDeVoz(dm).texto
      await db.from('lead_activities').insert({ lead_id: lead.id, type: 'mensaje', description: `🤖 Setter: ${dm.slice(0, 500)}`, metadata: { origen: 'redes_dm', rol: 'agente', texto: dm, accion: 'entrega' } })
      return { respuesta: dm, leadId: lead.id, accion: 'entrega', cita: null, motivos: ['Respuesta a historia: se entregó lo prometido por la pieza'] }
    }
  }
  // Solo cargotectura: un lead que llegó por otra pieza (crédito, vivienda…) sigue con la voz de la marca, no con este setter.
  if (lead.service_type !== 'cargotectura' && !lead.tags?.includes('servicio:cargotectura')) return null
  const ref = lead.tags?.find((t) => t.startsWith('ref:'))?.slice(4) || ''
  const palabra = lead.tags?.find((t) => t.startsWith('palabra:'))?.slice(8) || 'Hola'
  const utm = [lead.pieza_codigo, ref].filter(Boolean).join('.')
  const calculadora = `${proyectosUrl()}?utm_source=${a.red}&utm_medium=organico&utm_campaign=321${utm ? `&utm_content=${utm}` : ''}`
  const whatsapp = whatsappConCodigos(`https://wa.me/${whatsappRedes()}?text=${encodeURIComponent(palabra)}`, lead.pieza_codigo, ref)
  const usoCalculadora = lead.presupuesto_origen === 'simulador' || !!lead.cotizacion_numero

  const { data: acts } = await db.from('lead_activities').select('description,metadata,created_at').eq('lead_id', lead.id).in('metadata->>origen', ['palabra_clave', 'redes_dm']).order('created_at', { ascending: false }).limit(16)
  const historial = (acts || []).reverse().flatMap((x) => {
    const m = (x.metadata || {}) as { origen?: string; rol?: string; texto?: string; dm_texto?: string }
    if (m.origen === 'redes_dm') return [{ role: m.rol === 'agente' ? 'assistant' as const : 'user' as const, content: String(m.texto || '') }]
    return m.dm_texto ? [{ role: 'assistant' as const, content: m.dm_texto }] : []
  }).filter((x) => x.content)

  const horarios = await horariosLibres(!!a.probar)
  const oferta = await leerOferta(db).catch(() => ({ estado: 'apagada' as const }))
  const catalogo = await contextoAgente({}).then((c) => c.instrucciones, () => '')
  const ficha = [`Nombre: ${lead.nombre}`, lead.servicio_detalle && `Proyecto: ${lead.servicio_detalle}`, lead.ubicacion_proyecto && `Ubicación: ${lead.ubicacion_proyecto}`,
    lead.tiene_terreno !== null && `Tiene terreno: ${lead.tiene_terreno ? 'sí' : 'no'}`, lead.presupuesto_estimado && `Presupuesto: $${lead.presupuesto_estimado}`,
    `Usó la calculadora: ${usoCalculadora ? 'sí' : 'no'}`, `Palabra que comentó: ${palabra}`].filter(Boolean).join(' · ')
  const datos = [catalogo, bloqueOferta(oferta, { ...lead, cargotectura: true }, true), `FICHA: ${ficha}`,
    `ENLACES (los únicos que puedes usar): calculadora para armar su proyecto, ver su precio y reservar → ${calculadora} · WhatsApp de 321 → ${whatsapp}`,
    horarios.length ? `HORARIOS LIBRES para la videollamada de 20 minutos (hora de Ecuador): A) ${horarios[0].texto}${horarios[1] ? ` · B) ${horarios[1].texto}` : ''}` : 'HORARIOS LIBRES: el calendario no respondió. Pregúntale qué día y hora prefiere y dile que Byron se lo confirma por aquí.'].filter(Boolean).join('\n\n')

  let crudo = ''
  try {
    const r = await fetch('https://api.openai.com/v1/chat/completions', { method: 'POST', headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: process.env.SETTER_REDES_MODELO || 'gpt-4.1', temperature: 0.4, max_tokens: 700, response_format: { type: 'json_object' },
        messages: [{ role: 'system', content: `${INSTRUCCIONES}\n\nDATOS DEL SISTEMA:\n${datos}` }, ...historial.slice(-12), { role: 'user', content: a.texto.slice(0, 1000) }] }), signal: AbortSignal.timeout(40000) })
    const j = await r.json()
    if (j.error) throw new Error(j.error.message)
    crudo = j.choices?.[0]?.message?.content || ''
  } catch (e) {
    if (!a.probar) await notificar({ nivel: 'importante', departamento: 'marketing', clave: `setter-falla-${lead.id}-${new Date().toISOString().slice(0, 13)}`, titulo: `El setter de redes no respondió a ${lead.nombre}`, detalle: `Escribió: «${a.texto.slice(0, 200)}». Error: ${(e as Error).message}. Respóndele tú.`, enlace: `/leads/${lead.id}` }).catch(() => undefined)
    return null
  }
  const s = leerSalida(crudo)
  const motivos: string[] = []
  let respuesta = s.respuesta || 'Cuéntame, ¿qué proyecto tienes en mente y en qué zona sería?'
  let cita: string | null = null

  // Agendar: solo el sistema confirma, y solo si el evento se creó de verdad.
  const elegido = s.accion === 'agendar' && s.horario ? horarios.find((h) => h.clave === s.horario) : null
  if (elegido) {
    try {
      if (!a.probar) {
        const ev = await createCalendarEvent({ summary: `Videollamada 20 min con el CEO · ${lead.nombre}`, description: `Lead de ${a.red === 'instagram' ? 'Instagram' : 'Facebook'} (${palabra}${lead.pieza_codigo ? `, pieza ${lead.pieza_codigo}` : ''}). ${ficha}\nFicha: https://${appHost()}/leads/${lead.id}`, startTime: elegido.local, durationMinutes: 20, type: 'videollamada' })
        await db.from('citas').insert({ lead_id: lead.id, fecha_hora: new Date(`${elegido.local}-05:00`).toISOString(), duracion_minutos: 20, tipo: 'videollamada', estado: 'confirmada', google_event_id: ev.eventId, google_calendar_link: ev.htmlLink, notas: `Agendada por el setter de redes (${palabra}).` })
        await notificar({ nivel: 'importante', departamento: 'ventas', clave: `setter-cita-${lead.id}-${elegido.local}`, titulo: `📅 ${lead.nombre} agendó la videollamada de 20 min contigo`, detalle: `${elegido.texto} (hora de Ecuador). Llegó por ${a.red === 'instagram' ? 'Instagram' : 'Facebook'} con ${palabra}. Mándale el enlace de la reunión por el privado antes de la hora.`, enlace: `/leads/${lead.id}` }).catch(() => undefined)
      }
      cita = elegido.texto
      respuesta = `Listo: tu videollamada de 20 minutos con ${BYRON} queda para el ${elegido.texto} (hora de Ecuador). Te enviamos el enlace por aquí antes de la hora. Mientras tanto, si quieres, arma tu proyecto aquí: ${calculadora}`
    } catch (e) {
      motivos.push(`No se pudo crear la cita: ${(e as Error).message}`)
      respuesta = `Anoté que prefieres el ${elegido.texto}. Byron te lo confirma por aquí en un momento.`
      await notificar({ nivel: 'importante', departamento: 'ventas', clave: `setter-cita-falla-${lead.id}`, titulo: `Confirma a mano la videollamada de ${lead.nombre}`, detalle: `Eligió ${elegido.texto}, pero el calendario falló: ${(e as Error).message}.`, enlace: `/leads/${lead.id}` }).catch(() => undefined)
    }
  } else if (oracionQueAfirma(respuesta)) {
    // Dijo «queda agendado» sin que el sistema lo agende: esa frase no sale.
    respuesta = respuesta.replace(oracionQueAfirma(respuesta) || '', '').trim() + (horarios.length ? ` ¿Te queda mejor el ${horarios[0].texto}${horarios[1] ? ` o el ${horarios[1].texto}` : ''}?` : '')
    motivos.push('Cita afirmada sin evento: quitada')
  }
  const c = controlarOferta({ texto: respuesta, mensajeCliente: a.texto, estado: oferta, lead: { ...lead, cargotectura: true }, yaMencionada: true })
  // Fechas y plazos: sin terreno ninguno; con terreno, solo los de la oferta (aunque la oferta esté apagada, nunca se inventa un plazo).
  const plazos = oferta.estado === 'vigente' ? [oferta.oferta.mesFabricacion || '', ...((oferta.oferta.plazos || '').match(/\p{L}+/gu) || [])] : []
  const f = quitarFechasPrometidas(c.texto, plazos, lead.tiene_terreno !== true)
  if (f.quitado) motivos.push('Plazo o fecha prometida sin respaldo: quitado')
  const v = reglasDeVoz(f.texto || 'Cuéntame, ¿para cuándo te gustaría tener tu proyecto funcionando?')
  respuesta = soloEnlaces(v.texto, [calculadora, whatsapp, proyectosUrl()])
  motivos.push(...c.motivos, ...v.motivos)
  // Pide reservar: el enlace va en ese mismo mensaje, sin «¿te lo envío?».
  if ((pideReservar(a.texto) || s.accion === 'reserva') && !respuesta.includes(calculadora.split('?')[0])) {
    respuesta = `${respuesta.replace(/[^.!?\n]*¿[^?]*(env[ií]e|mande|pase)[^?]*\?/i, '').trim()}\n\nArma tu proyecto y paga tu reserva aquí (tarjeta o transferencia): ${calculadora}`.trim()
    motivos.push('Pidió reservar: se agregó el enlace')
  }
  respuesta = respuesta.slice(0, 950)

  // Memoria y ficha: el mensaje y la respuesta en Actividad; lo que contó, en su ficha (nunca se baja la temperatura).
  {
    await db.from('lead_activities').insert([
      { lead_id: lead.id, type: 'mensaje', description: `💬 Privado de ${a.red === 'instagram' ? 'Instagram' : 'Facebook'}: ${a.texto.slice(0, 500)}`, metadata: { origen: 'redes_dm', rol: 'cliente', texto: a.texto.slice(0, 1000) } },
      { lead_id: lead.id, type: 'mensaje', description: `🤖 Setter: ${respuesta.slice(0, 500)}`, metadata: { origen: 'redes_dm', rol: 'agente', texto: respuesta, accion: s.accion, cita, motivos } },
    ])
    const d = s.datos, cambios: Record<string, unknown> = { ultimo_contacto: new Date().toISOString() }
    if (d.nombre && /^(@|Contacto de)/.test(lead.nombre)) cambios.nombre = d.nombre
    if (d.tiene_terreno !== null && d.tiene_terreno !== undefined) cambios.tiene_terreno = d.tiene_terreno
    if (d.presupuesto_usd) cambios.presupuesto_estimado = d.presupuesto_usd
    if (d.ubicacion) cambios.ubicacion_proyecto = d.ubicacion
    if (d.proyecto) cambios.servicio_detalle = d.proyecto
    const orden = ['frio', 'tibio', 'caliente']
    if (orden.indexOf(s.temperatura) > orden.indexOf(lead.temperature || 'frio')) cambios.temperature = s.temperatura
    if (cita) cambios.stage = 'videollamada'
    else if (s.temperatura === 'caliente' && ['nuevo', 'contactado'].includes(lead.stage)) cambios.stage = 'calificado'
    await db.from('leads').update(cambios).eq('id', lead.id)
    // Aviso a Byron en el momento: pide reservar o es caliente (una vez por lead y motivo).
    const quiere = pideReservar(a.texto) || s.accion === 'reserva'
    if (!a.probar && (quiere || s.temperatura === 'caliente')) {
      await notificar({ nivel: 'importante', departamento: 'ventas', clave: `setter-${quiere ? 'reserva' : 'caliente'}-${lead.id}`,
        titulo: quiere ? `💳 ${lead.nombre} quiere reservar (privado de ${a.red === 'instagram' ? 'Instagram' : 'Facebook'})` : `🔥 Lead caliente en redes: ${lead.nombre}`,
        detalle: `Escribió: «${a.texto.slice(0, 200)}». ${ficha}. Se le envió la calculadora para reservar.`, enlace: `/leads/${lead.id}` }).catch(() => undefined)
    }
  }
  return { respuesta, leadId: lead.id, accion: s.accion, cita, motivos }
}
