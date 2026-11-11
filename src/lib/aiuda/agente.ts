// Agente de AiUDA (parte con datos). Un solo agente en el número de AiUDA para TODO AiUDA: sistemas de IA a medida, IA inmobiliaria, servicios
// de IA y cursos (estos últimos los responde el agente de Academy, la parte de educación de AiUDA). Los clientes viven en `leads`, el mismo
// CRM y pipeline que 321, con la línea AiUDA (familia «servicios_ia», etiqueta «aiuda»). Regla dura (lib/clasificacion.ts → puedeAtender):
// este agente nunca atiende a un lead de 321, y el de 321 nunca a uno de AiUDA. Las citas van al mismo calendario de Byron y a `citas`.
import { getServiceClient } from '@/lib/supabase'
import { lineaDeLead, puedeAtender } from '@/lib/clasificacion'
import { createActivity } from '@/lib/leads-service'
import { aplicarBaja, aplicarPausa, clasificarRespuesta } from '@/lib/cadencia'
import { notificar } from '@/lib/notificar'
import { appHost } from '@/lib/empresa'
import { checkAvailability, createCalendarEvent } from '@/lib/google-calendar'
import { oracionQueAfirma } from '@/lib/control-citas'
import { horariosCandidatos, soloEnlaces, type Horario } from '@/lib/setter-redes'
import { gastoDelMes, TOPE_MENSUAL_USD } from '@/lib/agente/turno'
import { leerCatalogo } from '@/lib/pagina/servidor'
import { getMarca, normalizarTelefono } from '@/lib/academy/servidor'
import { turnoAcademy, type ReferenciaAnuncio, type RespuestaAgente } from '@/lib/academy/agente'
import { buscaCursos, instruccionesAiuda, instruccionesClienteAiuda, leerSalidaAiuda, montosDe } from './agente-reglas'
import { leerBienvenida } from './bienvenida'
import { fraseComponentes } from './bienvenida-reglas'
import { empresaDe, enlacePropuesta, primerNombre } from './seguimiento-reglas'
import { leerConfig } from './seguimiento'
import { detectarPalabra, etiquetasDePalabra, palabrasDelLead, respuestaPalabra, type PalabraAnuncio } from './palabras-anuncio'
import { enlacePropio } from '@/lib/enlace-propio'

const db = () => getServiceClient()
const MODELO = process.env.ACADEMY_AGENTE_MODELO || 'gpt-4.1-mini'
const CAMPOS = 'id,nombre,telefono,familia,stage,temperature,tags,servicio_detalle,presupuesto_estimado,cotizacion_numero,cotizacion_monto,notas,no_contactar'
type Lead = { id: string; nombre: string; telefono: string | null; familia: string | null; stage: string; temperature: string | null; tags: string[] | null; servicio_detalle: string | null; presupuesto_estimado: number | null; cotizacion_numero: string | null; cotizacion_monto: number | null; notas: string | null; no_contactar: boolean | null }

type Entrada = { telefono: string; nombre?: string; texto: string; slug?: string; referral?: ReferenciaAnuncio | null }

async function leadPorTelefono(ult9: string) {
  const { data } = await db().from('leads').select(CAMPOS).like('telefono', `%${ult9}`).order('updated_at', { ascending: false }).limit(1).maybeSingle()
  return (data || null) as Lead | null
}

/** Palabras de los anuncios de AiUDA (academy_config · «aiuda_palabras_anuncio»). Sin la fila: ninguna. */
async function leerPalabras(): Promise<PalabraAnuncio[]> {
  const { data } = await db().from('academy_config').select('valor').eq('clave', 'aiuda_palabras_anuncio').maybeSingle()
  const v = data?.valor as { palabras?: PalabraAnuncio[] } | PalabraAnuncio[] | null | undefined
  const lista = Array.isArray(v) ? v : v?.palabras
  // Regalos desde nuestro dominio, nunca con la dirección del almacenamiento (Byron, 2026-11-11)
  return (lista || []).filter((x) => x?.palabra && x?.tipo && (x.tipo === 'curso' ? x.curso_slug : x.url))
    .map((x) => ({ ...x, ...(x.url ? { url: enlacePropio(x.url, 'academy') } : {}), ...(x.diagnostico_url ? { diagnostico_url: enlacePropio(x.diagnostico_url, 'academy') } : {}) }))
}

/** Turno del agente de AiUDA: decide si responde la parte de cursos (Academy) o el setter de AiUDA, sin cruzar nunca con 321. */
export async function turnoAiuda(p: Entrada): Promise<RespuestaAgente> {
  const tel = normalizarTelefono(p.telefono), ult9 = tel.slice(-9)
  const lead = ult9.length === 9 ? await leadPorTelefono(ult9) : null
  const cursos = !!p.slug || buscaCursos(p.texto)

  if (lead && !puedeAtender('aiuda', lead)) {
    // Lead de 321 en el número de AiUDA: solo se le atiende lo de cursos (Academy, ficha aparte); lo demás, una persona. Nunca su proyecto de 321.
    if (cursos) return await turnoAcademy(p)
    await createActivity({ lead_id: lead.id, type: 'nota', description: `Escribió al WhatsApp de AiUDA: «${p.texto.slice(0, 300)}». Es lead de 321: el agente de AiUDA no le responde.`, metadata: { canal: 'aiuda', cruce: true } }).catch(() => undefined)
    await notificar({ nivel: 'importante', departamento: 'ventas', clave: `cruce-aiuda-321-${lead.id}-${new Date().toISOString().slice(0, 10)}`, titulo: `Lead de 321 escribió al número de AiUDA: ${lead.nombre}`, detalle: `Escribió: «${p.texto.slice(0, 200)}». El agente de AiUDA no lo atiende (es de 321). Respóndele tú desde Chatwoot.`, enlace: `/leads/${lead.id}` }).catch(() => undefined)
    return { respuesta: 'Gracias por tu mensaje. Una persona del equipo te responde por aquí.', necesita_humano: true, motivo: 'Lead de 321: el agente de AiUDA no le responde', lead_id: lead.id }
  }
  // Palabra de un anuncio de AiUDA (DIAGNOSTICO, 2AM, KIT…): regalo de ese anuncio + etiqueta «palabra:XXX» + sigue calificando.
  // Va antes que todo lo demás: el anuncio llega con `referral` y no debe caer en la rama de cursos por eso.
  const palabra = p.slug || lead?.stage === 'cerrado_ganado' ? null : detectarPalabra(p.texto, await leerPalabras().catch(() => []), { enFrase: !lead || !!p.referral })
  if (palabra) return await turnoPalabra(p, palabra, lead, tel)
  if (!lead) {
    // Sin ficha en el CRM: quien llega por un curso (botón de una landing, anuncio de un curso o ya inscrito en Academy) sigue con Academy.
    const { data: alumno } = ult9.length === 9 ? await db().from('academy_leads').select('id').like('telefono', `%${ult9}`).limit(1) : { data: null }
    if (cursos || p.referral || alumno?.length) {
      const r = await turnoAcademy(p)
      if (!r.servicios) return r
    }
  } else if (lead.stage === 'cerrado_ganado') { /* cliente de AiUDA: lo atiende el agente como cliente (abajo), nunca Academy */ }
  else if (p.slug || /ACA-[a-z0-9]/i.test(p.texto)) return await turnoAcademy(p)
  else if ((lead.tags || []).includes('academy')) {
    // Alumno de Academy con ficha en el CRM (etiqueta «academy»): lo atiende Academy; si busca un sistema de IA, pasa al setter.
    const r = await turnoAcademy(p)
    if (!r.servicios) return r
  }
  return await setter(p, lead, tel)
}

/** Dos horarios libres de verdad (consulta el calendario de Byron). Sin calendario: ninguno, y Byron confirma a mano. */
async function horariosLibres(): Promise<Horario[]> {
  const libres: Horario[] = []
  for (const h of horariosCandidatos()) {
    if (libres.length === 2) break
    const ok = await checkAvailability(`${h.local}-05:00`, 20).then((r) => r.available, () => null)
    if (ok === null) return []
    if (ok) libres.push({ clave: libres.length ? 'B' : 'A', ...h })
  }
  return libres
}

async function crearLead(tel: string, nombre?: string): Promise<Lead> {
  const { data: adm } = await db().from('agents').select('id').eq('active', true).eq('role', 'superadmin').order('created_at').limit(1)
  const { data, error } = await db().from('leads').insert({
    nombre: (nombre || 'Contacto de WhatsApp').slice(0, 120), telefono: `+${tel}`, source: 'whatsapp', stage: 'nuevo', temperature: 'frio',
    familia: 'servicios_ia', service_type: 'agente_ia', tags: ['aiuda', 'whatsapp_aiuda'], agent_id: adm?.[0]?.id || null,
    clasificacion: { regla: 'escribió al WhatsApp de AiUDA', fecha: new Date().toISOString().slice(0, 10) },
  }).select(CAMPOS).single()
  if (error || !data) throw new Error(`No se pudo crear el lead de AiUDA: ${error?.message}`)
  await createActivity({ lead_id: data.id, type: 'nota', description: 'Escribió por primera vez al WhatsApp de AiUDA. Lead de la línea AiUDA.', metadata: { canal: 'aiuda' } }).catch(() => undefined)
  return data as Lead
}

/**
 * Primer mensaje con la palabra de un anuncio: deja la etiqueta «palabra:XXX» (y «academy» si es un curso) y responde sin IA con el regalo.
 * Curso gratis → lo inscribe la parte de Academy con el slug del curso. Producto → ficha + precio del catálogo + diagnóstico gratis.
 * Desde el mensaje siguiente sigue el setter (o Academy, si es alumno), que ya ve el regalo en el historial.
 */
async function turnoPalabra(p: Entrada, pal: PalabraAnuncio, existente: Lead | null, tel: string): Promise<RespuestaAgente> {
  const lead = existente || await crearLead(tel, p.nombre)
  const tags = etiquetasDePalabra(pal, lead.tags)
  const cambios: Record<string, unknown> = {}
  if (tags.length !== (lead.tags || []).length) cambios.tags = tags
  if (lead.stage === 'nuevo') cambios.stage = 'contactado'
  if (Object.keys(cambios).length) await db().from('leads').update(cambios).eq('id', lead.id)
  await createActivity({ lead_id: lead.id, type: 'nota', description: `Llegó por un anuncio de AiUDA con la palabra «${pal.palabra}» (${pal.titulo}).`, metadata: { canal: 'aiuda', palabra: pal.palabra, anuncio: p.referral?.source_id || null } }).catch(() => undefined)

  if (pal.tipo === 'curso') return await turnoAcademy({ ...p, slug: pal.curso_slug })

  const texto = p.texto.trim()
  await createActivity({ lead_id: lead.id, type: 'mensaje', description: `💬 WhatsApp AiUDA: ${texto.slice(0, 1500)}`, metadata: { canal: 'aiuda', direccion: 'in', rol: 'cliente', texto: texto.slice(0, 2000) } }).catch(() => undefined)
  let precio: { nombre: string; setup: number; mensual: number; unitario?: number | null; promo?: number | null } | null = null
  if (pal.tipo === 'producto' && pal.catalogo_codigo) {
    const item = (await leerCatalogo(true).catch(() => [])).find((c) => c.codigo === pal.catalogo_codigo)
    if (item) precio = { nombre: item.nombre_es, setup: item.precio_setup, mensual: item.precio_mensual, unitario: item.precio_unitario, promo: item.precio_promo }
  }
  const nombre = /^Contacto de/.test(lead.nombre) ? '' : primerNombre(lead.nombre)
  const respuesta = respuestaPalabra(pal, { nombre, precio })
  await createActivity({ lead_id: lead.id, type: 'mensaje', description: `🤖 Agente AiUDA: ${respuesta.slice(0, 1500)}`, metadata: { canal: 'aiuda', direccion: 'respuesta', rol: 'agente', texto: respuesta, accion: 'regalo_anuncio', palabra: pal.palabra } }).catch(() => undefined)
  await db().from('leads').update({ ultimo_contacto: new Date().toISOString() }).eq('id', lead.id)
  return { respuesta, necesita_humano: false, lead_id: lead.id }
}

async function setter(p: Entrada, existente: Lead | null, tel: string): Promise<RespuestaAgente> {
  const lead = existente || await crearLead(tel, p.nombre)
  const nombre = primerNombre(lead.nombre)
  const texto = p.texto.trim()
  // Cliente que ya compró: se le atiende como cliente (su proyecto), no se le vende ni se le califica.
  const cliente = lead.stage === 'cerrado_ganado'
  await createActivity({ lead_id: lead.id, type: 'mensaje', description: `💬 WhatsApp AiUDA: ${texto.slice(0, 1500)}`, metadata: { canal: 'aiuda', direccion: 'in', rol: 'cliente', texto: texto.slice(0, 2000) } }).catch(() => undefined)
  const responder = async (respuesta: string, extra: { necesita_humano?: boolean; motivo?: string; accion?: string; cita?: string | null } = {}): Promise<RespuestaAgente> => {
    await createActivity({ lead_id: lead.id, type: 'mensaje', description: `🤖 Agente AiUDA: ${respuesta.slice(0, 1500)}`, metadata: { canal: 'aiuda', direccion: 'respuesta', rol: 'agente', texto: respuesta, accion: extra.accion || null, cita: extra.cita || null } }).catch(() => undefined)
    await db().from('leads').update({ ultimo_contacto: new Date().toISOString() }).eq('id', lead.id)
    if (cliente && !extra.necesita_humano) await notificar({ nivel: 'importante', departamento: 'ventas', clave: `aiuda-cliente-${lead.id}-${new Date().toISOString().slice(0, 13)}`, titulo: `AiUDA: tu cliente ${lead.nombre} escribió`, detalle: `Escribió: «${texto.slice(0, 200)}». El agente le respondió: «${respuesta.slice(0, 200)}».`, enlace: `/leads/${lead.id}` }).catch(() => undefined)
    if (extra.necesita_humano) await notificar({ nivel: 'importante', departamento: 'ventas', clave: `aiuda-humano-${lead.id}-${new Date().toISOString().slice(0, 13)}`, titulo: `AiUDA: ${lead.nombre} necesita una persona`, detalle: `Escribió: «${texto.slice(0, 200)}». Motivo: ${extra.motivo || 'lo pidió'}. Respóndele desde Chatwoot (bandeja de AiUDA).`, enlace: `/leads/${lead.id}` }).catch(() => undefined)
    return { respuesta, necesita_humano: !!extra.necesita_humano, motivo: extra.motivo, lead_id: lead.id }
  }

  // Baja y pausa: las mismas reglas que en 321 (lib/cadencia.ts).
  const tipo = clasificarRespuesta(texto)
  if (tipo === 'baja') { await aplicarBaja(lead.id, texto).catch(() => undefined); return responder(`Entendido${nombre ? `, ${nombre}` : ''}. Tomamos nota.`, { accion: 'baja' }) }
  if (tipo === 'pausa' || tipo === 'larga') { await aplicarPausa(lead.id, tipo === 'larga' ? 90 : 30, texto).catch(() => undefined); return responder(`Perfecto${nombre ? `, ${nombre}` : ''}. Lo retomamos más adelante.`, { accion: 'pausa' }) }
  if ((await gastoDelMes()) >= TOPE_MENSUAL_USD) return responder('Gracias por tu mensaje. Una persona del equipo te responde por aquí.', { necesita_humano: true, motivo: 'Tope mensual de IA alcanzado' })

  const [marca, cfg, catalogo, horarios, info, hist, cursos, palabras] = await Promise.all([
    getMarca(), leerConfig().catch(() => ({})), leerCatalogo(true).catch(() => []), horariosLibres().catch(() => []),
    db().from('academy_config').select('valor').eq('clave', 'info_publica').maybeSingle().then((r) => (typeof r.data?.valor === 'string' ? r.data.valor : '') as string),
    db().from('lead_activities').select('metadata,created_at').eq('lead_id', lead.id).contains('metadata', { canal: 'aiuda' }).order('created_at', { ascending: false }).limit(18),
    db().from('academy_cursos').select('titulo').eq('estado', 'publicado').limit(8),
    leerPalabras().catch(() => [] as PalabraAnuncio[]),
  ])
  const proyecto = cliente ? await datosDelProyecto(lead.id) : null
  const anfitrion = (cfg as { anfitrion?: string }).anfitrion || 'el director de la empresa'
  const historial = (hist.data || []).reverse().flatMap((x) => {
    const m = (x.metadata || {}) as { rol?: string; texto?: string }
    return m.texto && m.rol ? [{ role: m.rol === 'agente' ? 'assistant' as const : 'user' as const, content: String(m.texto) }] : []
  })
  historial.pop() // el mensaje de ahora va al final, una sola vez
  const enlace = enlacePropuesta(lead.notas)
  // Regalos de anuncios que ya recibió: puede volver a darle esos enlaces (y ningún otro).
  const regalos = palabrasDelLead(lead.tags, palabras).flatMap((x) => [x.url && { titulo: x.titulo, url: x.url }, x.diagnostico_url && { titulo: x.diagnostico_titulo || 'Diagnóstico gratis', url: x.diagnostico_url }]).filter((x): x is { titulo: string; url: string } => !!x)
  const enlaces = [enlace, ...regalos.map((r) => r.url)].filter((x): x is string => !!x)
  const mensualidad = String(lead.notas || '').match(/Mensualidad propuesta:\s*(\$[\d.,]+[^\n]*)/g)?.pop()?.replace('Mensualidad propuesta:', '').trim()
  const ficha = [`Nombre: ${lead.nombre}`, empresaDe(lead.nombre) && `Empresa: ${empresaDe(lead.nombre)}`, lead.servicio_detalle && `Interés: ${lead.servicio_detalle}`,
    lead.presupuesto_estimado && `Presupuesto: $${lead.presupuesto_estimado}`, lead.cotizacion_numero && `PROPUESTA ${lead.cotizacion_numero}: implementación $${lead.cotizacion_monto ?? '—'}${mensualidad ? ` + mensualidad ${mensualidad}` : ''}${enlace ? ` · ${enlace}` : ''}`,
    `Etapa: ${cliente ? 'CLIENTE (ya compró)' : lead.stage}`].filter(Boolean).join(' · ')
  const lineasCatalogo = catalogo.slice(0, 40).map((c) => `- ${c.nombre_es}: ${c.precio_setup ? `implementación $${c.precio_setup}` : ''}${c.precio_mensual ? ` + $${c.precio_mensual}/mes` : ''}${c.precio_unitario != null ? ` $${c.precio_unitario}` : ''}${c.descripcion_es ? ` — ${c.descripcion_es.slice(0, 140)}` : ''}`).join('\n')
  const datos = [`${marca.nombre}: ${info}`, `CATÁLOGO DE ${marca.nombre.toUpperCase()} (precios publicados):\n${lineasCatalogo || '(sin precios publicados: el precio lo da la propuesta)'}`,
    proyecto?.texto ? `PROYECTO DEL CLIENTE: ${proyecto.texto}` : '',
    !cliente && cursos.data?.length ? `CURSOS DE ACADEMY: ${cursos.data.map((c) => c.titulo).join(' · ')}` : '', `FICHA: ${ficha}`,
    enlaces.length ? `ENLACES (los únicos que puedes usar): ${[enlace && `propuesta → ${enlace}`, ...regalos.map((r) => `${r.titulo} (regalo que ya recibió) → ${r.url}`)].filter(Boolean).join(' · ')}` : 'ENLACES: ninguno. No escribas enlaces.',
    horarios.length ? `HORARIOS LIBRES para la videollamada de 20 minutos (hora de Ecuador): A) ${horarios[0].texto}${horarios[1] ? ` · B) ${horarios[1].texto}` : ''}` : 'HORARIOS LIBRES: el calendario no respondió. Pregúntale qué día y hora prefiere; una persona se lo confirma.'].filter(Boolean).join('\n\n')

  let crudo = ''
  try {
    const r = await fetch('https://api.openai.com/v1/chat/completions', { method: 'POST', headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: MODELO, temperature: 0.3, max_tokens: 600, response_format: { type: 'json_object' },
        messages: [{ role: 'system', content: `${(cliente ? instruccionesClienteAiuda : instruccionesAiuda)(marca.nombre, anfitrion)}\n\nDATOS DEL SISTEMA:\n${datos}` }, ...historial.slice(-12), { role: 'user', content: texto.slice(0, 1500) }] }), signal: AbortSignal.timeout(40000) })
    const j = await r.json()
    if (j.error) throw new Error(j.error.message)
    const costo = ((j.usage?.prompt_tokens || 0) * 0.4 + (j.usage?.completion_tokens || 0) * 1.6) / 1e6
    await db().from('ia_uso').insert({ modulo: 'aiuda_agente', modelo: MODELO, tokens_entrada: j.usage?.prompt_tokens || 0, tokens_salida: j.usage?.completion_tokens || 0, costo_usd: Number(costo.toFixed(5)) })
    crudo = j.choices?.[0]?.message?.content || ''
  } catch (e) {
    return responder('Gracias por tu mensaje. Una persona del equipo te responde por aquí.', { necesita_humano: true, motivo: `Falló la IA: ${(e as Error).message}` })
  }
  const s = leerSalidaAiuda(crudo)
  if (s.accion === 'cursos' && cliente) s.accion = 'seguir' // lo que nombra de cursos es parte de su sistema, no una inscripción
  if (s.accion === 'cursos') {
    const r = await turnoAcademy(p)
    await createActivity({ lead_id: lead.id, type: 'nota', description: 'Preguntó por cursos: lo atendió la parte de Academy del agente de AiUDA.', metadata: { canal: 'aiuda' } }).catch(() => undefined)
    return r
  }
  if (!s.respuesta || s.accion === 'humano') return responder(s.respuesta || 'Gracias por tu mensaje. Una persona del equipo te responde por aquí.', { necesita_humano: true, motivo: s.respuesta ? 'Lo pidió o es un tema para una persona' : 'Respuesta vacía', accion: 'humano' })

  // Controles fijos (sin IA): ningún monto fuera de los datos; enlaces solo los permitidos; nunca una cita que el sistema no creó.
  const permitidos = new Set([...catalogo.flatMap((c) => [c.precio_setup, c.precio_mensual, c.precio_unitario, c.precio_promo]), lead.cotizacion_monto, lead.presupuesto_estimado, ...(proyecto?.montos || []), ...montosDe(String(lead.notas || '')), ...montosDe(texto)].filter((x): x is number => typeof x === 'number' && x > 0))
  if (montosDe(s.respuesta).some((m) => !permitidos.has(m))) return responder('Gracias por tu mensaje. Una persona del equipo te confirma ese dato por aquí.', { necesita_humano: true, motivo: 'La IA quiso citar un monto que no está en los datos' })
  let respuesta = soloEnlaces(s.respuesta, enlaces)
  let cita: string | null = null
  const elegido = s.accion === 'agendar' && s.horario ? horarios.find((h) => h.clave === s.horario) : null
  if (elegido) {
    try {
      const ev = await createCalendarEvent({ summary: `AiUDA · Videollamada 20 min · ${lead.nombre}`, description: `Cliente de AiUDA (línea IA). WhatsApp de AiUDA con +${tel}.\n${ficha}\nFicha: https://${appHost()}/leads/${lead.id}`, startTime: elegido.local, durationMinutes: 20, type: 'videollamada' })
      await db().from('citas').insert({ lead_id: lead.id, fecha_hora: new Date(`${elegido.local}-05:00`).toISOString(), duracion_minutos: 20, tipo: 'videollamada', estado: 'confirmada', google_event_id: ev.eventId, google_calendar_link: ev.htmlLink, notas: 'AiUDA · agendada por el agente de AiUDA.' })
      await notificar({ nivel: 'importante', departamento: 'ventas', clave: `aiuda-cita-${lead.id}-${elegido.local}`, titulo: `📅 AiUDA: ${lead.nombre} agendó la videollamada de 20 min`, detalle: `${elegido.texto} (hora de Ecuador). ${ficha}`, enlace: `/leads/${lead.id}` }).catch(() => undefined)
      cita = elegido.texto
      respuesta = `Listo${nombre ? `, ${nombre}` : ''}: tu videollamada de 20 minutos con ${anfitrion} queda para el ${elegido.texto} (hora de Ecuador). Antes de la hora te llega por aquí el enlace para conectarte.`
    } catch (e) {
      return responder(`Anoté que prefieres el ${elegido.texto}. Una persona del equipo te lo confirma por aquí.`, { necesita_humano: true, motivo: `No se pudo crear la cita: ${(e as Error).message}`, accion: 'agendar' })
    }
  } else if (oracionQueAfirma(respuesta)) {
    respuesta = (respuesta.replace(oracionQueAfirma(respuesta) || '', '').trim() + (horarios.length ? ` ¿Te queda mejor el ${horarios[0].texto}${horarios[1] ? ` o el ${horarios[1].texto}` : ''}?` : '')).trim()
  } else if (!cliente && s.accion === 'seguir' && horarios.length && (lead.presupuesto_estimado || s.datos.presupuesto_usd || lead.cotizacion_numero) && (lead.servicio_detalle || s.datos.necesidad) && !respuesta.includes(horarios[0].texto)) {
    // Setter (control fijo): con necesidad y presupuesto (o propuesta) ya se ofrece la videollamada; los detalles se ven ahí.
    respuesta = `${respuesta.replace(/[^.!\n]*\?\s*$/, '').trim()} Con eso ya podemos verlo en una videollamada de 20 minutos con ${anfitrion}: ¿te queda mejor el ${horarios[0].texto}${horarios[1] ? ` o el ${horarios[1].texto}` : ''} (hora de Ecuador)?`.trim()
  }

  // Ficha: lo que contó (nunca baja la temperatura ni retrocede la etapa).
  const d = s.datos, cambios: Record<string, unknown> = {}
  if (d.nombre && /^Contacto de/.test(lead.nombre)) cambios.nombre = d.empresa ? `${d.nombre} · ${d.empresa}` : d.nombre
  if (d.necesidad && !lead.servicio_detalle) cambios.servicio_detalle = d.necesidad.slice(0, 200)
  if (d.presupuesto_usd && !lead.presupuesto_estimado) cambios.presupuesto_estimado = d.presupuesto_usd
  const orden = ['frio', 'tibio', 'caliente']
  if (orden.indexOf(s.temperatura) > orden.indexOf(lead.temperature || 'frio')) cambios.temperature = s.temperatura
  if (cita && ['nuevo', 'contactado', 'calificado', 'cotizado'].includes(lead.stage)) cambios.stage = 'videollamada'
  else if (lead.stage === 'nuevo') cambios.stage = s.temperatura === 'caliente' ? 'calificado' : 'contactado'
  if (!(lead.tags || []).includes('aiuda')) cambios.tags = [...(lead.tags || []), 'aiuda']
  if (Object.keys(cambios).length && lineaDeLead(lead) === 'aiuda') await db().from('leads').update(cambios).eq('id', lead.id)
  return responder(respuesta.slice(0, 950), { accion: s.accion, cita })
}

/** Lo que el sistema sabe del proyecto de un cliente: componentes de su bienvenida y la propuesta aceptada (paquete, montos y pagos). */
async function datosDelProyecto(leadId: string): Promise<{ texto: string; montos: number[] }> {
  const [b, { data: acept }] = await Promise.all([
    leerBienvenida(leadId).catch(() => null),
    db().from('lead_activities').select('metadata').eq('lead_id', leadId).contains('metadata', { estado: 'aceptada' }).order('created_at', { ascending: false }).limit(1).maybeSingle(),
  ])
  const m = (acept?.metadata || {}) as { numero?: string; setup_total?: number; mensual_total?: number; pagos?: { concepto: string; monto: number }[] | null }
  const partes = [
    b?.componentes.length ? `componentes en desarrollo: ${fraseComponentes(b.componentes)}` : '',
    b?.estado === 'enviada' ? 'ya recibió la bienvenida de AiUDA por este WhatsApp' : '',
    m.numero ? `propuesta aceptada ${m.numero}: implementación $${m.setup_total ?? '—'} + $${m.mensual_total ?? '—'} al mes (IVA incluido)` : '',
    m.pagos?.length ? `plan de pagos: ${m.pagos.map((x) => `$${x.monto} ${x.concepto}`).join('; ')}` : '',
  ].filter(Boolean)
  return { texto: partes.join(' · '), montos: [m.setup_total, m.mensual_total, ...(m.pagos || []).map((x) => x.monto)].filter((x): x is number => typeof x === 'number' && x > 0) }
}
