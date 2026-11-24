// Agente de privados de AiUDA, Byron Cujano y toda marca con líneas activas en la matriz (decisión #9, 23-nov). Parte con datos; la pura y
// el porqué están en lib/setter-marca.ts. Lo llama /api/meta/responder con los privados de Instagram y Facebook de esas marcas cuando está
// encendido el interruptor «redes_privados_marcas» (Automatizaciones; sin la fila, apagado).
// - El lead es de esa cuenta: se reconoce por su id en esa cuenta (Meta da un id distinto en cada una), nunca por el usuario, para no
//   cruzarse con su lead de 321. Lleva «marca:<marca>» y «linea:<clave de la matriz>».
// - Línea del CRM: AiUDA (familia «servicios_ia») salvo que su línea de la matriz solo tenga productos de 321 (lib/setter-marca.ts).
// - Nada automático hacia el cliente: no pasa por el pipeline (que puede encender secuencias) y nace con la secuencia apagada. Solo se
//   responde lo que la persona escribió.
import { getServiceClient } from '@/lib/supabase'
import { chatIA } from '@/lib/ia-chat'
import { avisarSiToca, instruccionPresentacionIA, normalizarPresentacionIA, tocaAvisoIA } from '@/lib/aviso-ia'
import { createActivity, findLeadByPhone } from '@/lib/leads-service'
import { notificar } from '@/lib/notificar'
import { oracionQueAfirma } from '@/lib/control-citas'
import { soloEnlaces } from '@/lib/setter-redes'
import { normalizarTelefono } from '@/lib/academy/servidor'
import { listarEntregables } from '@/lib/entregables'
import { lineasYOfertas, type LineaConOfertas } from '@/lib/marketing/lineas-ofertas'
import { entregableDeRecurso, type Recurso } from '@/lib/marketing/recursos'
import { sinProhibidas, whatsappAjeno, type MarcaRedes } from '@/lib/redes-respuestas'
import { etiquetaPersona, nombreDeRed, type Red } from '@/lib/redes-lead'
import { bloqueMatriz, claveMarca, conEnlaceDeOferta, familiaDeLinea, instruccionesMarca, leerSalidaMarca, lineasVivas, ofertaEnTexto, sinMontosInventados } from '@/lib/setter-marca'
import { montosDe } from '@/lib/aiuda/agente-reglas'

type Db = ReturnType<typeof getServiceClient>
const CAMPOS = 'id,nombre,telefono,tags,familia,stage,temperature,servicio_detalle,presupuesto_estimado,notas,empresa_id'
type Lead = { id: string; nombre: string; telefono: string | null; tags: string[] | null; familia: string | null; stage: string; temperature: string | null; servicio_detalle: string | null; presupuesto_estimado: number | null; notas: string | null; empresa_id: string | null }

/** ¿Esta marca tiene agente de privados? Sí si tiene al menos una línea activa en «Líneas y ofertas». */
export async function matrizDeMarca(marcaId: string): Promise<LineaConOfertas[]> {
  const m = (await lineasYOfertas(getServiceClient(), marcaId).catch(() => []))[0]
  return m && m.fuente === 'matriz' ? lineasVivas(m.lineas) : []
}

async function leadDeCuenta(db: Db, etiqueta: string, marcaTag: string) {
  const { data } = await db.from('leads').select(CAMPOS).contains('tags', [etiqueta, marcaTag]).order('created_at').limit(1)
  return (data?.[0] as Lead | undefined) ?? null
}

export async function atenderPrivadoMarca(a: { marca: MarcaRedes; lineas: LineaConOfertas[]; red: Red; deId: string; texto: string; usuario?: string; token?: string; probar?: boolean }):
  Promise<null | { respuesta: string; leadId: string; linea: string | null; oferta: string | null; motivos: string[]; siguiente: string; datos: Record<string, unknown>; nuevo: boolean }> {
  const db = getServiceClient()
  const marcaTag = `marca:${claveMarca(a.marca.nombre)}`
  const etiqueta = etiquetaPersona(a.red, a.deId, '')!
  const donde = a.red === 'instagram' ? 'Instagram' : 'Facebook'
  let usuario = a.usuario || ''
  if (!usuario && a.red === 'instagram' && a.token && !a.probar) {
    usuario = await fetch(`https://graph.facebook.com/v22.0/${a.deId}?fields=username&access_token=${a.token}`, { signal: AbortSignal.timeout(6000) }).then((r) => r.json()).then((j) => j?.username || '', () => '')
  }

  // Palabra de una oferta en el mensaje (respuesta a una historia, «KIT»): fija su línea desde el primer mensaje.
  const pedida = ofertaEnTexto(a.texto, a.lineas)
  let lead = await leadDeCuenta(db, etiqueta, marcaTag)
  let nuevo = false
  if (!lead) {
    const familia = familiaDeLinea(pedida?.linea || null)
    const { data: adm } = await db.from('agents').select('id').eq('active', true).eq('role', 'superadmin').order('created_at').limit(1)
    const tags = [etiqueta, marcaTag, 'origen:privado', ...(familia === 'servicios_ia' ? ['aiuda'] : []), ...(pedida ? [`linea:${pedida.linea.clave}`, `recurso:${pedida.oferta.palabra}`, `palabra:${pedida.oferta.palabra}`] : [])]
    const { data, error } = await db.from('leads').insert({
      nombre: nombreDeRed(a.red, usuario).slice(0, 120), telefono: null, source: a.red, stage: 'nuevo', temperature: 'tibio', familia,
      service_type: familia === 'servicios_ia' ? 'agente_ia' : 'consultoria', tags, secuencia_activa: false, es_prueba: !!a.probar,
      agent_id: adm?.[0]?.id || null, ...(a.marca.empresa_id ? { empresa_id: a.marca.empresa_id } : {}),
      clasificacion: { regla: `escribió por privado de ${donde} a ${a.marca.nombre}`, fecha: new Date().toISOString().slice(0, 10) },
      notas: [`Origen: Mensaje privado de ${donde} a ${a.marca.nombre}`, `Usuario: ${nombreDeRed(a.red, usuario)}`, pedida ? `Pidió: ${pedida.oferta.palabra} · ${pedida.oferta.nombre}` : ''].filter(Boolean).join('\n'),
    }).select(CAMPOS).single()
    if (error || !data) throw new Error(`No se pudo crear el lead de ${a.marca.nombre}: ${error?.message}`)
    lead = data as Lead
    nuevo = true
    await createActivity({ lead_id: lead.id, type: 'nota', description: `💬 Escribió por privado de ${donde} a ${a.marca.nombre}: «${a.texto.replace(/\s+/g, ' ').slice(0, 200)}». Lo atiende el agente de ${a.marca.nombre}.`, metadata: { origen: 'redes_privado', red: a.red, marca: a.marca.nombre } }).catch(() => undefined)
  }

  const tags = lead.tags || []
  const lineaActual = tags.find((t) => t.startsWith('linea:'))?.slice(6) || pedida?.linea.clave || null
  const recursoActual = tags.find((t) => t.startsWith('recurso:'))?.slice(8) || pedida?.oferta.palabra || null
  const entregables = await listarEntregables(db).catch(() => [])
  const enlaceDe = (o: Recurso) => entregableDeRecurso(o, entregables)?.url || null
  const ofertas = a.lineas.flatMap((l) => l.activas)
  const enlaces = [...a.marca.redes.enlaces, ...ofertas.map(enlaceDe).filter((x): x is string => !!x)]

  const { data: acts } = await db.from('lead_activities').select('metadata,created_at').eq('lead_id', lead.id).eq('metadata->>origen', 'redes_dm').order('created_at', { ascending: false }).limit(16)
  const historial = (acts || []).reverse().map((x) => {
    const m = (x.metadata || {}) as { rol?: string; texto?: string }
    return { role: m.rol === 'agente' ? 'assistant' as const : 'user' as const, content: String(m.texto || '') }
  }).filter((x) => x.content)

  // Si el agente ya habló en esta conversación, la presentación no se repite (control fijo, también en pruebas).
  const yaHablo = historial.some((x) => x.role === 'assistant')
  const sinNombre = /^(@|Contacto de)/.test(lead.nombre)
  const ficha = [sinNombre ? `Nombre: todavía no lo sabemos (usuario ${lead.nombre})` : `Nombre: ${lead.nombre}`, `WhatsApp: ${lead.telefono ? `ya lo tenemos (${lead.telefono})` : 'todavía no lo tenemos'}`,
    lead.servicio_detalle && `Busca: ${lead.servicio_detalle}`, lead.presupuesto_estimado && `Presupuesto: $${lead.presupuesto_estimado}`,
    lineaActual && `Línea: ${lineaActual}`, recursoActual && `Oferta que pidió: ${recursoActual}`].filter(Boolean).join(' · ')
  const f = a.marca.redes
  const voz = `QUIÉN ES LA MARCA: ${f.que_hace}\nTONO: ${f.tono}\nCIERRE DE LA MARCA: ${f.cierre}${f.derivar ? `\nCUÁNDO DERIVAR: ${f.derivar}` : ''}${f.prohibido.length ? `\nESTA MARCA NUNCA DICE: ${f.prohibido.join(' · ')}` : ''}`
  const datos = [voz, bloqueMatriz(a.lineas, enlaceDe), `FICHA: ${ficha}`, `ENLACES (los únicos que puedes usar): ${[...new Set(enlaces)].join(' · ') || 'ninguno'}`].join('\n\n')

  let crudo = ''
  try {
    const presentar = !yaHablo && await tocaAvisoIA(`redes_${a.red}`, lead.id).catch(() => false)
    const r = await chatIA({ modulo: 'setter_marca', nivel: 'capaz', json: true, maxTokens: 600, temperature: 0.4, openaiModelo: process.env.SETTER_REDES_MODELO || 'gpt-4.1', timeoutMs: 40000, extra: { accion: `conv:${lead.id.slice(0, 8)}` },
      system: `${instruccionesMarca(a.marca.nombre)}\n\nFECHA (Quito): ${new Intl.DateTimeFormat('es-EC', { timeZone: 'America/Guayaquil', dateStyle: 'full', timeStyle: 'short' }).format(new Date())}\n\nDATOS DEL SISTEMA:\n${datos}${presentar ? `\n\n${instruccionPresentacionIA(a.marca.nombre)} (Aquí la respuesta va dentro del campo "respuesta" del JSON.)` : ''}`,
      // Las respuestas anteriores van en el mismo JSON que se le pide: en texto plano, el modelo dejaba de responder en JSON desde el 2.º mensaje.
      mensajes: [...historial.slice(-12).map((x) => (x.role === 'assistant' ? { ...x, content: JSON.stringify({ respuesta: x.content }) } : x)), { role: 'user', content: a.texto.slice(0, 1000) }] })
    crudo = r.texto
  } catch (e) {
    if (!a.probar) await notificar({ nivel: 'importante', departamento: 'marketing', clave: `setter-marca-falla-${lead.id}-${new Date().toISOString().slice(0, 13)}`, titulo: `${a.marca.nombre}: el agente de privados no respondió a ${lead.nombre}`, detalle: `Escribió: «${a.texto.slice(0, 200)}». Error: ${(e as Error).message}. Respóndele tú.`, enlace: `/leads/${lead.id}` }).catch(() => undefined)
    return null
  }

  const s = leerSalidaMarca(crudo, a.lineas)
  const motivos: string[] = []
  let respuesta = s.respuesta || 'Cuéntame un poco más de lo que buscas, así te ubico mejor.'
  // Controles fijos: ninguna cita afirmada (aquí no se agenda), ningún monto fuera de los datos, solo enlaces permitidos, sin frases prohibidas.
  const cita = oracionQueAfirma(respuesta)
  if (cita) { respuesta = respuesta.replace(cita, '').trim(); motivos.push('Cita afirmada sin evento: quitada') }
  const m = sinMontosInventados(respuesta, [...montosDe(datos), ...montosDe(a.texto)])
  if (m.quitado) { respuesta = m.texto; motivos.push('Monto que no está en los datos: quitado') }
  respuesta = soloEnlaces(respuesta, enlaces)
  const ofertaFinal = ofertas.find((o) => o.palabra === (s.oferta || recursoActual))
  const conEnlace = conEnlaceDeOferta(respuesta, ofertaFinal ? enlaceDe(ofertaFinal) : null, s.siguiente === 'entregar')
  if (conEnlace !== respuesta) { respuesta = conEnlace; motivos.push('Prometió la oferta sin enlace: se agregó') }
  const p = sinProhibidas(respuesta, a.marca)
  if (p.quitado.length) { respuesta = p.texto; motivos.push(...p.quitado) }
  if (whatsappAjeno(respuesta, a.marca)) { respuesta = respuesta.replace(/(?:https?:\/\/)?wa\.me\/\d+/gi, '').replace(/\s{2,}/g, ' ').trim(); motivos.push('WhatsApp de otra marca: quitado') }
  respuesta = respuesta.slice(0, 950)
  // Presentación «Soy el asistente IA de {marca}» en el saludo, una sola vez por conversación (control fijo de lib/aviso-ia.ts).
  respuesta = yaHablo ? normalizarPresentacionIA(respuesta, a.marca.nombre, { primera: false })
    : await avisarSiToca(respuesta, { canal: `redes_${a.red}`, marca: a.marca.nombre, leadId: lead.id, probar: a.probar }).catch(() => respuesta)

  // Memoria y ficha: el mensaje y la respuesta en Actividad; lo que contó, en su ficha (nunca baja la temperatura ni retrocede la etapa).
  const { error: errAct } = await db.from('lead_activities').insert([
    { lead_id: lead.id, type: 'mensaje', description: `💬 Privado de ${donde} (${a.marca.nombre}): ${a.texto.slice(0, 500)}`, metadata: { origen: 'redes_dm', rol: 'cliente', texto: a.texto.slice(0, 1000), marca: a.marca.nombre } },
    { lead_id: lead.id, type: 'mensaje', description: `🤖 Agente de ${a.marca.nombre}: ${respuesta.slice(0, 500)}`, metadata: { origen: 'redes_dm', rol: 'agente', texto: respuesta, marca: a.marca.nombre, linea: s.linea, oferta: s.oferta, siguiente: s.siguiente, motivos } },
  ])
  if (errAct) throw new Error(`No se guardó la conversación: ${errAct.message}`)
  const d = s.datos, cambios: Record<string, unknown> = { ultimo_contacto: new Date().toISOString(), ultimo_inbound_at: new Date().toISOString() }
  if (d.nombre && sinNombre) cambios.nombre = d.empresa ? `${d.nombre} · ${d.empresa}` : d.nombre
  if (d.necesidad && !lead.servicio_detalle) cambios.servicio_detalle = d.necesidad
  if (d.presupuesto_usd && !lead.presupuesto_estimado) cambios.presupuesto_estimado = d.presupuesto_usd
  const nuevasTags = new Set(tags)
  const linea = s.linea || lineaActual
  if (linea && !tags.some((t) => t.startsWith('linea:'))) nuevasTags.add(`linea:${linea}`)
  if (s.oferta && !tags.includes(`recurso:${s.oferta}`)) nuevasTags.add(`recurso:${s.oferta}`)
  // La familia solo se fija mientras la línea no estaba decidida (nunca se cambia de línea del CRM a un lead que ya la tenía).
  if (linea && !tags.some((t) => t.startsWith('linea:'))) {
    const fam = familiaDeLinea(a.lineas.find((l) => l.clave === linea) || null)
    if (fam !== lead.familia) { cambios.familia = fam; cambios.service_type = fam === 'servicios_ia' ? 'agente_ia' : 'consultoria' }
    if (fam === 'servicios_ia') nuevasTags.add('aiuda'); else nuevasTags.delete('aiuda')
  }
  if (nuevasTags.size !== tags.length || [...nuevasTags].some((t) => !tags.includes(t))) cambios.tags = [...nuevasTags]
  const orden = ['frio', 'tibio', 'caliente']
  if (orden.indexOf(s.temperatura) > orden.indexOf(lead.temperature || 'frio')) cambios.temperature = s.temperatura
  // Nadie se descarta en estas marcas (regla de AiUDA): sin intención queda frío en el pipeline, sin baja ni cierre.
  if (s.siguiente === 'cerrar_descartado') cambios.temperature = 'frio'
  if (s.temperatura === 'caliente' && ['nuevo', 'contactado'].includes(lead.stage) && s.siguiente !== 'cerrar_descartado') cambios.stage = 'calificado'
  else if (lead.stage === 'nuevo') cambios.stage = 'contactado'
  // Su WhatsApp: si nadie más lo tiene, queda en este lead; si ya es de otro lead, no se pisa ninguno (Byron une a mano).
  let telefonoNuevo: string | null = null
  if (d.telefono && !lead.telefono) {
    const tel = `+${normalizarTelefono(d.telefono)}`
    const otro = await findLeadByPhone(tel, lead.empresa_id || undefined).catch(() => null)
    if (!otro || otro.id === lead.id) { cambios.telefono = tel; telefonoNuevo = tel }
    else {
      cambios.tags = [...new Set([...((cambios.tags as string[]) || tags), `mismo:${otro.id}`])]
      for (const [id, cual] of [[lead.id, otro.id], [otro.id, lead.id]] as const) {
        await createActivity({ lead_id: id, type: 'nota', description: `🔗 Dio por privado de ${donde} (${a.marca.nombre}) el WhatsApp ${tel}, que ya es del lead ${cual}. Es la misma persona: revisa y une a mano si corresponde.`, metadata: { origen: 'redes_union', otro: cual } }).catch(() => undefined)
      }
    }
  }
  await db.from('leads').update(cambios).eq('id', lead.id)
  const nombre = (cambios.nombre as string) || lead.nombre
  // Aviso a Byron en el momento (una vez por lead y motivo): pide una persona, es caliente o acaba de dar su WhatsApp.
  if (!a.probar && (s.escalar || s.temperatura === 'caliente' || telefonoNuevo)) {
    const motivo = s.escalar ? 'escalar' : telefonoNuevo ? 'whatsapp' : 'caliente'
    await notificar({ nivel: 'importante', departamento: 'ventas', clave: `setter-marca-${motivo}-${lead.id}`,
      titulo: s.escalar ? `📞 ${nombre} pide una persona (privado de ${a.marca.nombre})` : telefonoNuevo ? `📲 ${nombre} dejó su WhatsApp (privado de ${a.marca.nombre})` : `🔥 Lead caliente en ${a.marca.nombre}: ${nombre}`,
      detalle: `Escribió: «${a.texto.slice(0, 200)}». ${ficha}${telefonoNuevo ? ` · WhatsApp ${telefonoNuevo}` : ''}.`, enlace: `/leads/${lead.id}` }).catch(() => undefined)
  }
  return { respuesta, leadId: lead.id, linea, oferta: s.oferta || recursoActual, motivos, siguiente: s.siguiente, datos: d, nuevo }
}
