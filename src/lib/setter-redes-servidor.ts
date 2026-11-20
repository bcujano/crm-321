// Setter de redes (parte con datos). Lo llama /api/meta/responder con los privados de 321 cuando está encendido «Redes: comentario con
// palabra clave → lead» (SQL 102). Ver lib/setter-redes.ts. Cada mensaje queda en la Actividad del lead (origen «redes_dm»): esa es la
// memoria de la conversación, y lo que el lead cuenta (nombre, WhatsApp, terreno, presupuesto, ubicación, plazo…) se guarda en su ficha.
// Desde 2026-11-11 atiende todo privado de 321: quien escribe sin haber comentado nace como lead en su primer mensaje.
import { after } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { avisarSiToca, instruccionPresentacionIA, tocaAvisoIA } from '@/lib/aviso-ia'
import { EMPRESA } from '@/lib/empresa'
import { chatIA } from '@/lib/ia-chat'
import { createActivity, detectServiceType, findLeadByPhone, upsertLeadByPhone } from '@/lib/leads-service'
import { aplicarBaja } from '@/lib/cadencia'
import { alRecibirMensaje } from '@/lib/pipeline'
import { contextoAgente } from '@/lib/anuncios'
import { appHost, proyectosUrl, whatsappRedes } from '@/lib/empresa'
import { notificar } from '@/lib/notificar'
import { checkAvailability, createCalendarEvent } from '@/lib/google-calendar'
import { oracionQueAfirma } from '@/lib/control-citas'
import { trae } from '@/lib/palabra-clave'
import { BYRON, bloqueOferta, controlarOferta, pideReservar, quitarFechasPrometidas, reglasDeVoz } from '@/lib/oferta-agente'
import { leerOfertaYBonos } from '@/lib/oferta-agente-servidor'
import { bloqueBonos, bloqueCondiciones } from '@/lib/bonos-agente'
import { calculadoraConCodigos, conCalculadora, etiquetaPersona, whatsappConCodigos, type Red } from '@/lib/redes-lead'
import { registrarLeadDeComentario, registrarLeadDePrivado, refDePersona } from '@/lib/redes-lead-servidor'
import { listarEntregables } from '@/lib/entregables'
import { bloqueRecursoAgente, entregableDeRecurso, listarRecursos } from '@/lib/marketing/recursos'
import { INSTRUCCIONES, horariosCandidatos, leerSalida, soloEnlaces, type Horario } from '@/lib/setter-redes'

type Db = ReturnType<typeof getServiceClient>
const COTIZA = process.env.COTIZA_URL || 'https://cotiza.321archlab.com'
const CAMPOS = 'id,nombre,telefono,tags,pieza_codigo,stage,temperature,tiene_terreno,presupuesto_estimado,ubicacion_proyecto,servicio_detalle,presupuesto_origen,cotizacion_numero,service_type,plazo_inicio,no_contactar,empresa_id'
type Lead = { id: string; nombre: string; telefono: string | null; tags: string[] | null; pieza_codigo: string | null; stage: string; temperature: string | null; tiene_terreno: boolean | null; presupuesto_estimado: number | null; ubicacion_proyecto: string | null; servicio_detalle: string | null; presupuesto_origen: string | null; cotizacion_numero: string | null; service_type: string | null; plazo_inicio?: string | null; no_contactar?: boolean | null; empresa_id?: string | null }
// Servicio que dijo el lead (datos.servicio del setter) → texto que clasifica lib/clasificacion.ts (una sola regla de clasificación).
const SERVICIO_TEXTO: Record<string, string> = { cargotectura: 'cargotectura contenedor', construccion: 'construcción de casa', remodelacion: 'remodelación', diseno: 'diseño arquitectónico',
  corretaje: 'compra venta de propiedad', administracion: 'administración de inmuebles', avaluo: 'avalúo' }

async function buscarLead(db: Db, etiquetas: (string | null)[]) {
  for (const e of etiquetas.filter(Boolean) as string[]) {
    const { data } = await db.from('leads').select(CAMPOS).contains('tags', [e]).order('created_at').limit(1)
    if (data?.[0]) return data[0] as Lead
  }
  return null
}

/** Palabra clave de una pieza que la persona escribió en el privado (respuesta a una historia: «Responde CEO»). */
// Solo si el mensaje ES la palabra (una o dos palabras, como «CEO» o «Responde AIRBNB») y solo de piezas de ESTA página: «Cuál es el costo»
// o «quiero una casa contenedor» son conversación, no la palabra de una pieza (caso 2026-11-11: le entregaba la guía de otra cuenta).
async function palabraDePiezas(db: Db, texto: string, paginaId?: string) {
  const palabras = texto.replace(/[^\p{L}\p{N} ]/gu, ' ').trim().split(/\s+/).filter((w) => !/^(responde|respondo|comento|hola|la|el|palabra)$/i.test(w))
  if (texto.length > 40 || palabras.length > 2) return null
  let q = db.from('publicaciones_programadas').select('parametros').not('parametros->>palabra_clave', 'is', null)
  if (paginaId) q = q.eq('parametros->>pagina_id', paginaId)
  const { data } = await q.order('created_at', { ascending: false }).limit(300)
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

export async function atenderPrivado(a: { red: Red; deId: string; texto: string; usuario?: string; token?: string; probar?: boolean; paginaId?: string }): Promise<null | { respuesta: string; leadId: string; accion: string; cita: string | null; motivos: string[]; siguiente?: string; telefono?: string | null; datos?: Record<string, unknown>; cargotectura?: boolean }> {
  const db = getServiceClient()
  let usuario = a.usuario || ''
  if (!usuario && a.red === 'instagram' && a.token && !a.probar) {
    usuario = await fetch(`https://graph.facebook.com/v22.0/${a.deId}?fields=username&access_token=${a.token}`, { signal: AbortSignal.timeout(6000) }).then((r) => r.json()).then((j) => j?.username || '', () => '')
  }
  let lead = await buscarLead(db, [etiquetaPersona(a.red, a.deId, ''), usuario ? etiquetaPersona(a.red, null, usuario) : null])
  let nuevo = false
  // Respuesta a una historia («Responde CEO»): llega como privado. Si trae la palabra de una pieza, nace su lead con ese origen.
  const par = lead ? null : await palabraDePiezas(db, a.texto, a.paginaId)
  if (!lead && !par) {
    // Escribió por privado sin palabra clave: nace su lead ahora y el setter lo atiende completo (Byron, 2026-11-11)
    const r = await registrarLeadDePrivado(db, { red: a.red, deId: a.deId, usuario, texto: a.texto, prueba: a.probar })
    lead = (await db.from('leads').select(CAMPOS).eq('id', r.leadId).single()).data as Lead
    nuevo = r.nuevo
  }
  if (!lead && par) {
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
  if (!lead) return null
  // Todo servicio de 321 (Byron, 2026-11-11): antes solo cargotectura y el resto se iba a WhatsApp con la voz de la marca.
  const cargo = lead.service_type === 'cargotectura' || !!lead.tags?.includes('servicio:cargotectura') || /contenedor|container|cargotect|caba[ñn]a|suites?|glamping|modular/i.test(a.texto)
  const ref = lead.tags?.find((t) => t.startsWith('ref:'))?.slice(4) || ''
  const palabra = lead.tags?.find((t) => t.startsWith('palabra:'))?.slice(8) || 'Hola'
  const utm = [lead.pieza_codigo, ref].filter(Boolean).join('.')
  const calculadora = `${proyectosUrl()}?utm_source=${a.red}&utm_medium=organico&utm_campaign=321${utm ? `&utm_content=${utm}` : ''}`
  const whatsapp = whatsappConCodigos(`https://wa.me/${whatsappRedes()}?text=${encodeURIComponent(palabra)}`, lead.pieza_codigo, ref)
  const usoCalculadora = lead.presupuesto_origen === 'simulador' || !!lead.cotizacion_numero
  // Recurso que pidió (catálogo, SQL 114): sus preguntas de calificación y el enlace que se entrega después de responderlas.
  const palabraRecurso = lead.tags?.find((t) => t.startsWith('recurso:'))?.slice(8)
  const recurso = palabraRecurso ? (await listarRecursos(db, { soloAprobados: true })).find((r) => r.palabra === palabraRecurso) : undefined
  const enlaceRecurso = recurso ? entregableDeRecurso(recurso, recurso.entregable_id ? await listarEntregables(db) : [])?.url || null : null

  const { data: acts } = await db.from('lead_activities').select('description,metadata,created_at').eq('lead_id', lead.id).in('metadata->>origen', ['palabra_clave', 'redes_dm']).order('created_at', { ascending: false }).limit(16)
  const historial = (acts || []).reverse().flatMap((x) => {
    const m = (x.metadata || {}) as { origen?: string; rol?: string; texto?: string; dm_texto?: string }
    if (m.origen === 'redes_dm') return [{ role: m.rol === 'agente' ? 'assistant' as const : 'user' as const, content: String(m.texto || '') }]
    return m.dm_texto ? [{ role: 'assistant' as const, content: m.dm_texto }] : []
  }).filter((x) => x.content)

  const horarios = await horariosLibres(!!a.probar)
  const { oferta, bonos, reserva } = await leerOfertaYBonos(db).catch(() => ({ oferta: { estado: 'apagada' as const }, bonos: [], reserva: { reservable: true, condiciones: null } }))
  const catalogo = await contextoAgente({}).then((c) => c.instrucciones, () => '')
  const sinNombre = /^(@|Contacto de)/.test(lead.nombre)
  const ficha = [sinNombre ? `Nombre: todavía no lo sabemos (usuario ${lead.nombre})` : `Nombre: ${lead.nombre}`, `WhatsApp: ${lead.telefono ? `ya lo tenemos (${lead.telefono})` : 'todavía no lo tenemos'}`,
    lead.servicio_detalle && `Proyecto: ${lead.servicio_detalle}`, lead.ubicacion_proyecto && `Ubicación: ${lead.ubicacion_proyecto}`,
    lead.tiene_terreno !== null && `Tiene terreno: ${lead.tiene_terreno ? 'sí' : 'no'}`, lead.presupuesto_estimado && `Presupuesto: $${lead.presupuesto_estimado}`,
    lead.plazo_inicio && `Para cuándo: ${lead.plazo_inicio}`, cargo && `Usó la calculadora: ${usoCalculadora ? 'sí' : 'no'}`,
    lead.tags?.some((t) => t.startsWith('palabra:')) ? `Palabra que comentó: ${palabra}` : 'Llegó escribiendo por privado'].filter(Boolean).join(' · ')
  const datos = [catalogo, bloqueOferta(oferta, { ...lead, cargotectura: cargo }, true), cargo ? bloqueBonos(bonos) : '', cargo ? bloqueCondiciones(reserva, bonos) : '', `FICHA: ${ficha}`,
    `ENLACES (los únicos que puedes usar): ${cargo ? `calculadora de cargotectura para armar su proyecto, ver su precio y reservar → ${calculadora} · ` : `página de cargotectura (solo si su proyecto es en contenedor) → ${calculadora} · `}cotización de construcción convencional, remodelación u otro servicio → ${COTIZA} · WhatsApp de 321 (solo si lo pide) → ${whatsapp}`,
    recurso ? bloqueRecursoAgente(recurso, enlaceRecurso) : '',
    horarios.length ? `HORARIOS LIBRES para la videollamada de 20 minutos (hora de Ecuador): A) ${horarios[0].texto}${horarios[1] ? ` · B) ${horarios[1].texto}` : ''}` : 'HORARIOS LIBRES: el calendario no respondió. Pregúntale qué día y hora prefiere y dile que Byron se lo confirma por aquí.'].filter(Boolean).join('\n\n')

  let crudo = ''
  try {
    const r = await chatIA({ modulo: 'setter_redes', nivel: 'capaz', json: true, maxTokens: 700, temperature: 0.4, openaiModelo: process.env.SETTER_REDES_MODELO || 'gpt-4.1', timeoutMs: 40000, extra: { accion: `conv:${lead.id.slice(0, 8)}` },
      system: `${INSTRUCCIONES}\n\nFECHA (Quito): ${new Intl.DateTimeFormat('es-EC', { timeZone: 'America/Guayaquil', dateStyle: 'full', timeStyle: 'short' }).format(new Date())}\n\nDATOS DEL SISTEMA (también llamados DATOS DEL CRM):\n${datos}${await tocaAvisoIA(`redes_${a.red}`, lead.id).catch(() => false) ? `\n\n${instruccionPresentacionIA(EMPRESA.marca)} (Aquí la respuesta va dentro del campo "respuesta" del JSON.)` : ''}`,
      mensajes: [...historial.slice(-12), { role: 'user', content: a.texto.slice(0, 1000) }] })
    crudo = r.texto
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
      respuesta = `Listo: tu videollamada de 20 minutos con ${BYRON} queda para el ${elegido.texto} (hora de Ecuador). Te enviamos el enlace por aquí antes de la hora.${cargo ? ` Mientras tanto, si quieres, arma tu proyecto aquí: ${calculadora}` : ''}`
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
  const c = controlarOferta({ texto: respuesta, mensajeCliente: a.texto, estado: oferta, lead: { ...lead, cargotectura: cargo }, yaMencionada: true })
  // Fechas y plazos: sin terreno ninguno; con terreno, solo los de la oferta (aunque la oferta esté apagada, nunca se inventa un plazo).
  const plazos = oferta.estado === 'vigente' ? [oferta.oferta.mesFabricacion || '', ...((oferta.oferta.plazos || '').match(/\p{L}+/gu) || [])] : []
  const f = quitarFechasPrometidas(c.texto, plazos, lead.tiene_terreno !== true)
  if (f.quitado) motivos.push('Plazo o fecha prometida sin respaldo: quitado')
  const v = reglasDeVoz(f.texto || 'Cuéntame, ¿para cuándo te gustaría tener tu proyecto funcionando?')
  respuesta = soloEnlaces(v.texto, [calculadora, whatsapp, proyectosUrl(), COTIZA, ...(enlaceRecurso ? [enlaceRecurso] : [])])
  motivos.push(...c.motivos, ...v.motivos)
  // Pide reservar (cargotectura): el enlace va en ese mismo mensaje, sin «¿te lo envío?».
  if (cargo && (pideReservar(a.texto) || s.accion === 'reserva') && !respuesta.includes(calculadora.split('?')[0])) {
    respuesta = `${respuesta.replace(/[^.!?\n]*¿[^?]*(env[ií]e|mande|pase)[^?]*\?/i, '').trim()}\n\nArma tu proyecto y paga tu reserva aquí (tarjeta o transferencia): ${calculadora}`.trim()
    motivos.push('Pidió reservar: se agregó el enlace')
  }
  respuesta = respuesta.slice(0, 950)
  // Aviso de IA (Política de Uso de Anthropic, 19-nov): la primera respuesta del setter a cada persona lleva la firma. Control fijo.
  respuesta = await avisarSiToca(respuesta, { canal: `redes_${a.red}`, marca: EMPRESA.marca, leadId: lead.id, probar: a.probar }).catch(() => respuesta)

  // Memoria y ficha: el mensaje y la respuesta en Actividad; lo que contó, en su ficha (nunca se baja la temperatura).
  {
    await db.from('lead_activities').insert([
      { lead_id: lead.id, type: 'mensaje', description: `💬 Privado de ${a.red === 'instagram' ? 'Instagram' : 'Facebook'}: ${a.texto.slice(0, 500)}`, metadata: { origen: 'redes_dm', rol: 'cliente', texto: a.texto.slice(0, 1000) } },
      { lead_id: lead.id, type: 'mensaje', description: `🤖 Setter: ${respuesta.slice(0, 500)}`, metadata: { origen: 'redes_dm', rol: 'agente', texto: respuesta, accion: s.accion, cita, motivos } },
    ])
    const d = s.datos, cambios: Record<string, unknown> = { ultimo_contacto: new Date().toISOString(), ultimo_inbound_at: new Date().toISOString() }
    if (d.nombre && sinNombre) cambios.nombre = d.nombre
    if (d.tiene_terreno !== null && d.tiene_terreno !== undefined) cambios.tiene_terreno = d.tiene_terreno
    if (d.presupuesto_usd) cambios.presupuesto_estimado = d.presupuesto_usd
    if (d.ubicacion) cambios.ubicacion_proyecto = d.ubicacion
    if (d.proyecto || (d.servicio && SERVICIO_TEXTO[d.servicio])) {
      cambios.servicio_detalle = d.proyecto || SERVICIO_TEXTO[d.servicio!]
      // El tipo de servicio sale de la única regla de clasificación (lib/clasificacion.ts vía detectServiceType); cargotectura no se pierde
      if (!cargo) cambios.service_type = detectServiceType(SERVICIO_TEXTO[d.servicio || ''] || d.proyecto || '')
    }
    // Habló de contenedores, cabañas o suites: es cargotectura aunque haya llegado por otra puerta
    if (cargo && lead.service_type !== 'cargotectura') { cambios.service_type = 'cargotectura'; cambios.tags = [...new Set([...(lead.tags || []), 'servicio:cargotectura'])] }
    if (d.inicio && !lead.plazo_inicio) cambios.plazo_inicio = d.inicio
    const orden = ['frio', 'tibio', 'caliente']
    if (orden.indexOf(s.temperatura) > orden.indexOf(lead.temperature || 'frio')) cambios.temperature = s.temperatura
    if (s.siguiente === 'cerrar_descartado') cambios.temperature = 'frio'
    if (cita) cambios.stage = 'videollamada'
    else if (s.temperatura === 'caliente' && s.siguiente !== 'cerrar_descartado' && ['nuevo', 'contactado'].includes(lead.stage)) cambios.stage = 'calificado'
    else if (lead.stage === 'nuevo') cambios.stage = 'contactado'
    // Lo que no es columna va a Notas como «Campo: valor» (regla G), sin la conversación
    const extra = [d.forma_pago && `Forma de pago: ${d.forma_pago}`, d.decide && `Decide: ${d.decide}`].filter(Boolean) as string[]
    if (extra.length) {
      const { data: n } = await db.from('leads').select('notas').eq('id', lead.id).maybeSingle()
      const previas = String(n?.notas || '').split('\n').filter((l) => !extra.some((e) => l.startsWith(e.split(':')[0] + ':')))
      cambios.notas = [...previas, ...extra].filter(Boolean).join('\n')
    }
    // Su WhatsApp: si nadie más lo tiene, queda en este lead y se pasa por la misma alta que usa el agente de WhatsApp (clasificación, notas
    // y plazo en un solo lugar). Si ya es de otro lead, no se pisa ninguno: se anotan como la misma persona para que Byron una a mano.
    let telefonoNuevo: string | null = null
    if (d.telefono && !lead.telefono) {
      const otro = await findLeadByPhone(d.telefono, lead.empresa_id || undefined).catch(() => null)
      if (!otro || otro.id === lead.id) { cambios.telefono = d.telefono; telefonoNuevo = d.telefono }
      else {
        cambios.tags = [...new Set([...(lead.tags || []), `mismo:${otro.id}`])]
        for (const [id, cual] of [[lead.id, otro.id], [otro.id, lead.id]] as const) {
          await createActivity({ lead_id: id, type: 'nota', description: `🔗 Dio por privado de ${a.red === 'instagram' ? 'Instagram' : 'Facebook'} el WhatsApp ${d.telefono}, que ya es del lead ${cual}. Es la misma persona: revisa y une a mano si corresponde.`, metadata: { origen: 'redes_union', otro: cual } }).catch(() => undefined)
        }
      }
    }
    await db.from('leads').update(cambios).eq('id', lead.id)
    if (telefonoNuevo && !a.probar) {
      await upsertLeadByPhone({ telefono: telefonoNuevo, ...(lead.empresa_id ? { empresa_id: lead.empresa_id } : {}), servicio_detalle: cambios.servicio_detalle, presupuesto_estimado: d.presupuesto_usd || undefined,
        ubicacion_proyecto: d.ubicacion || undefined, tiene_terreno: d.tiene_terreno ?? undefined, plazo_inicio: d.inicio || undefined }).catch((e) => motivos.push(`Alta con teléfono: ${(e as Error).message}`))
    }
    const donde = a.red === 'instagram' ? 'Instagram' : 'Facebook'
    const nombre = (cambios.nombre as string) || lead.nombre
    // Despedido por no cumplir los requisitos o sin intención (mismo criterio que el agente de WhatsApp): baja definitiva y cerrado perdido
    if (s.siguiente === 'cerrar_descartado' && !a.probar && !String(lead.stage).startsWith('cerrado_ganado')) {
      await aplicarBaja(lead.id, 'El agente de redes lo despidió: no cumple los requisitos para arrancar o no tiene intención real.', true)
        .then(() => db.from('leads').update({ stage: 'cerrado_perdido' }).eq('id', lead.id)).catch((e) => motivos.push(`Baja: ${(e as Error).message}`))
    }
    // Aviso a Byron en el momento: pide reservar, es caliente, pidió que lo contacten o acaba de dar su WhatsApp (una vez por lead y motivo).
    const quiere = cargo && (pideReservar(a.texto) || s.accion === 'reserva')
    if (!a.probar && (quiere || s.temperatura === 'caliente' || s.escalar)) {
      await notificar({ nivel: 'importante', departamento: 'ventas', clave: `setter-${quiere ? 'reserva' : s.escalar ? 'escalar' : 'caliente'}-${lead.id}`,
        titulo: quiere ? `💳 ${nombre} quiere reservar (privado de ${donde})` : s.escalar ? `📞 ${nombre} quiere que lo contactes (privado de ${donde})` : `🔥 Lead caliente en redes: ${nombre}`,
        detalle: `Escribió: «${a.texto.slice(0, 200)}». ${ficha}${telefonoNuevo || lead.telefono ? ` · WhatsApp ${telefonoNuevo || lead.telefono}` : ''}.`, enlace: `/leads/${lead.id}` }).catch(() => undefined)
    }
    // CRM vivo: mover etapa por señales y calificar, igual que con un mensaje de WhatsApp (sin demorar la respuesta).
    if (!a.probar) after(() => alRecibirMensaje(lead.id, nuevo).then(() => undefined).catch((e) => console.error('[setter-redes pipeline]', e)))
  }
  return { respuesta, leadId: lead.id, accion: s.accion, cita, motivos, siguiente: s.siguiente, telefono: s.datos.telefono || null, datos: s.datos, cargotectura: cargo }
}
