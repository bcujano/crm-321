import { after } from 'next/server'
import { programarBienvenida } from './bienvenida'
import { cumplePerfil, descripcionNivel, madurezMaximaDe } from './diagnostico'
// Agente de WhatsApp de AiUDA Academy. Lo llama n8n (workflow «AiUDA Academy · Agente») con el mensaje de la persona;
// responde con el catálogo de cursos vigente del CRM. Es independiente del agente de 321 INMO: otro prompt, otra
// memoria (Actividad de Academy) y otra lista de personas. Todo precio, fecha y link sale de la base (regla C);
// si la respuesta cita algo que no está en el contexto, se frena y pasa a una persona.
import { getServiceClient } from '@/lib/supabase'
import { gastoDelMes, TOPE_MENSUAL_USD } from '@/lib/agente/turno'
import { completar, fechaLarga, getMarca, horaCorta, normalizarTelefono, precioVigenteDe, proximaFecha, registrar } from './servidor'
import { dinero } from './precios'
import { enviarWhatsApp } from '@/lib/notificar'
import { montoLink } from './economia'
import { objetivoDe, siguientePaso } from './objetivos'
import { getTransferencia, textoTransferencia, transferenciaLista } from './plantillas'
import type { Curso, LeadAcademy } from './tipos'

const db = () => getServiceClient()
const MODELO = process.env.ACADEMY_AGENTE_MODELO || 'gpt-4.1-mini'
const BASE = process.env.ACADEMY_URL || 'https://academy.321archlab.com'
const AVISO = process.env.DIRECCION_TELEFONO || '+593963987124'

/** ¿Este mensaje es de Academy o de 321 INMO? La referencia del botón de la landing manda; después, quién escribió último. */
export async function enrutar(p: { telefono: string; texto?: string }): Promise<{ negocio: 'academy' | 'inmo'; motivo: string; slug?: string }> {
  const ref = (p.texto || '').match(/ACA-([a-z0-9][a-z0-9-]{1,60})/i)
  if (ref) return { negocio: 'academy', motivo: 'referencia de la landing', slug: ref[1].toLowerCase() }
  const tel = normalizarTelefono(p.telefono), ult9 = tel.slice(-9)
  if (ult9.length < 9) return { negocio: 'inmo', motivo: 'sin teléfono válido' }
  const { data: al } = await db().from('academy_leads').select('id,created_at,ultimo_inbound_at,etapa').like('telefono', `%${ult9}`).neq('etapa', 'perdido').order('created_at', { ascending: false }).limit(1)
  if (!al?.length) return { negocio: 'inmo', motivo: 'no está en Academy' }
  const aca = new Date(al[0].ultimo_inbound_at || al[0].created_at).getTime()
  if (Date.now() - aca > 30 * 86400000) return { negocio: 'inmo', motivo: 'Academy sin actividad en 30 días' }
  const { data: il } = await db().from('leads').select('ultimo_inbound_at').like('telefono', `%${ult9}`).order('ultimo_inbound_at', { ascending: false, nullsFirst: false }).limit(1)
  const inmo = il?.[0]?.ultimo_inbound_at ? new Date(il[0].ultimo_inbound_at).getTime() : 0
  return inmo > aca ? { negocio: 'inmo', motivo: 'su última conversación fue con INMO' } : { negocio: 'academy', motivo: 'persona de Academy con actividad reciente' }
}

interface Oferta { slug: string; titulo: string; texto: string; precios: number[]; links: string[]; cuentas: string[] }

/** Total que cobra el link de tarjeta: el escrito a mano para la etapa (links fijos de PayPhone) o precio + recargo. */
const totalTarjetaDe = (c: Curso, vigente: { id: string; precio: number | string }) => (c.contenido as { totales_tarjeta?: Record<string, number> })?.totales_tarjeta?.[vigente.id] ?? montoLink(Number(vigente.precio), Number(c.recargo_tarjeta_pct))

async function ofertaDelCurso(c: Curso, leadId: string | null, leadEnEspera: boolean): Promise<Oferta> {
  const cc = await completar(c)
  const { vigente, restante_s } = precioVigenteDe(cc)
  const f = proximaFecha(cc.fechas)
  let link = ''
  if (leadId && vigente && !cc.lleno && !leadEnEspera) {
    const { data: insc } = await db().from('academy_inscripciones').upsert({ lead_id: leadId, curso_id: c.id, precio_id: vigente.id, monto: vigente.precio, fecha_id: f?.id || null }, { onConflict: 'lead_id,curso_id', ignoreDuplicates: true }).select('id').maybeSingle()
    const id = insc?.id || (await db().from('academy_inscripciones').select('id').eq('lead_id', leadId).eq('curso_id', c.id).single()).data?.id
    if (id) link = `${BASE}/pagar/${id}`
  }
  // El diagnóstico es obligatorio para reservar: sin él no se entrega link de pago, se manda a la landing a completarlo.
  let landingDiagnostico = ''
  let fueraDePerfil = false
  if (link && leadId) {
    const { data: diag } = await db().from('academy_diagnosticos').select('resultado').eq('lead_id', leadId).order('created_at', { ascending: false }).limit(1)
    if (!diag?.length) { landingDiagnostico = `${BASE}/${c.slug}`; link = '' }
    else if (!cumplePerfil(diag[0].resultado, madurezMaximaDe(c.contenido))) { fueraDePerfil = true; link = '' }
  }
  const dias = restante_s != null ? Math.ceil(restante_s / 86400) : null
  // Datos de transferencia: salen de Configuración y solo se entregan a quien ya puede pagar (diagnóstico aprobado).
  const tr = await getTransferencia()
  const conTransferencia = !!link && transferenciaLista(tr)
  const pagoEfectivo = conTransferencia
    ? `Si elige TRANSFERENCIA, entrégale estos datos EXACTOS, sin cambiar un dígito, para transferir ${dinero(Number(vigente!.precio))}: ${textoTransferencia(tr)}. Pídele que envíe por este chat la foto del comprobante y dile que una persona del equipo lo confirma y le aparta su lugar. Si quiere pagar en EFECTIVO, di que una persona del equipo coordina con él y marca necesita_humano.`
    : 'Para efectivo o transferencia no des datos bancarios: di que una persona del equipo se los envía y marca necesita_humano.'
  const texto = [
    `CURSO: ${c.titulo} (ref ${c.slug})`,
    c.landing?.promesa ? `Promesa: ${c.landing.promesa}` : '',
    `Modalidad: ${c.modalidad}${c.lugar ? ` en ${c.lugar}` : ''}. Duración: ${c.duracion_horas ?? '—'} horas en ${c.sesiones ?? '—'} sesión(es). Dicta: ${c.dicta_nombre || (c.dicta_marca === '321' ? '321' : 'AiUDA')}.`,
    f ? `Próxima fecha: ${fechaLarga(f.inicio)} a las ${horaCorta(f.inicio)}${f.lugar ? ` en ${f.lugar}` : ''}.` : 'Próxima fecha: por confirmar.',
    vigente ? `Precio publicado (${vigente.nombre}): ${dinero(totalTarjetaDe(c, vigente))} pagando con tarjeta por link. Si paga en EFECTIVO o TRANSFERENCIA tiene descuento: ${dinero(Number(vigente.precio))} (ahorra ${dinero(Math.round((totalTarjetaDe(c, vigente) - Number(vigente.precio)) * 100) / 100)}). Preséntalo siempre como descuento por pago en efectivo; NUNCA uses la palabra «recargo». ${pagoEfectivo}${dias != null ? `; esta etapa termina en ${dias} día(s)` : ''}.` : 'Precio: no hay una etapa vigente; ofrece que una persona lo confirme.',
    `Objetivo de quien dicta: ${objetivoDe(c.objetivo_negocio).nombre}. ${siguientePaso(c) ? `Después del curso se ofrece: ${siguientePaso(c)}` : ''}`,
    landingDiagnostico ? `Para reservar es OBLIGATORIO completar un diagnóstico corto en la página del curso (así se confirma que el curso es para la persona). Entrega este enlace tal cual y no des link de pago hasta que lo complete: ${landingDiagnostico}` : '',
        fueraDePerfil ? `Esta persona NO cumple el perfil del curso (ya usa IA por encima del nivel para el que es). No des link de pago ni la inscribas: dile con amabilidad que este curso es para ${descripcionNivel(madurezMaximaDe(c.contenido))}, que pronto abrirán uno para su nivel y que le avisarán.` : '',
    link ? `Link de pago exacto: ${link}` : 'Link de pago: no entregues ninguno; di que la inscripción queda registrada y que el equipo la confirma por WhatsApp.',
    c.malla?.length ? `Malla: ${c.malla.map((m) => `${m.titulo} (${m.horas} h)`).join('; ')}.` : '',
    c.landing?.faq?.length ? `Preguntas frecuentes: ${c.landing.faq.map((q) => `${q.q} → ${q.a}`).join(' | ')}` : '',
  ].filter(Boolean).join('\n')
  const recargo = Number(c.recargo_tarjeta_pct) > 0 && vigente ? totalTarjetaDe(c, vigente) : null
  return { slug: c.slug, titulo: c.titulo, texto, precios: [vigente?.precio, vigente?.precio_lista, recargo, vigente?.precio_lista != null ? montoLink(Number(vigente.precio_lista), Number(c.recargo_tarjeta_pct)) : null].filter((x): x is number => x != null), links: [link, landingDiagnostico].filter(Boolean), cuentas: conTransferencia ? [tr.numero, tr.identificacion].filter(Boolean).map((x) => x.replace(/\D/g, '')) : [] }
}

export interface RespuestaAgente { respuesta: string; necesita_humano: boolean; motivo?: string; lead_id: string }

export async function turnoAcademy(p: { telefono: string; nombre?: string; texto: string; slug?: string }): Promise<RespuestaAgente> {
  const tel = normalizarTelefono(p.telefono), ult9 = tel.slice(-9)
  const marca = await getMarca()
  const ref = p.slug || (p.texto.match(/ACA-([a-z0-9][a-z0-9-]{1,60})/i)?.[1].toLowerCase())

  // Curso de la conversación: el de la referencia; si no, el de la persona; si no, el catálogo.
  let curso: Curso | null = null
  if (ref) {
    // La referencia puede traer un sufijo con el id corto del lead: se prueba de más largo a más corto.
    const partes = ref.split('-')
    for (let n = partes.length; n > 0 && !curso; n--) {
      const { data } = await db().from('academy_cursos').select('*').eq('slug', partes.slice(0, n).join('-')).in('estado', ['publicado']).maybeSingle()
      if (data) curso = data as Curso
    }
  }
  let { data: lead } = await db().from('academy_leads').select('*').like('telefono', `%${ult9}`).order('created_at', { ascending: false }).limit(1).maybeSingle() as { data: LeadAcademy | null }
  if (curso && lead && lead.curso_id !== curso.id) {
    const { data: delCurso } = await db().from('academy_leads').select('*').like('telefono', `%${ult9}`).eq('curso_id', curso.id).maybeSingle()
    lead = (delCurso as LeadAcademy) || lead
  }
  if (!lead) {
    const { data: adm } = await db().from('agents').select('id').eq('active', true).eq('role', 'superadmin').order('created_at').limit(1)
    const { data } = await db().from('academy_leads').insert({ nombre: (p.nombre || 'Contacto de WhatsApp').slice(0, 120), telefono: tel, curso_id: curso?.id || null, fuente: 'whatsapp', agent_id: adm?.[0]?.id || null, consentimiento: false }).select('*').single()
    lead = data as LeadAcademy
    await registrar(lead.id, 'sistema', 'Escribió por WhatsApp a Academy')
  } else if (curso && !lead.curso_id) {
    await db().from('academy_leads').update({ curso_id: curso.id }).eq('id', lead.id); lead.curso_id = curso.id
  }
  if (!curso && lead.curso_id) { const { data } = await db().from('academy_cursos').select('*').eq('id', lead.curso_id).eq('estado', 'publicado').maybeSingle(); curso = (data as Curso) || null }

  const primeraVez = !lead.ultimo_inbound_at
  await registrar(lead.id, 'mensaje_in', p.texto)
  await db().from('academy_leads').update({ ultimo_inbound_at: new Date().toISOString(), etapa: lead.etapa === 'inscrito' ? 'contactado' : lead.etapa }).eq('id', lead.id)
  if (primeraVez) { const prog = async () => { await programarBienvenida(lead.id).catch((e) => console.error('[academy] recordatorios', e)) }; try { after(prog) } catch { void prog() } }

  // Oferta: el curso de la conversación, o todos los publicados si todavía no hay uno.
  let ofertas: Oferta[] = []
  if (curso) ofertas = [await ofertaDelCurso(curso, lead.id, lead.lista_espera)]
  else {
    const { data: publicados } = await db().from('academy_cursos').select('*').eq('estado', 'publicado').order('publicado_at', { ascending: false }).limit(5)
    ofertas = await Promise.all((publicados || []).map((c) => ofertaDelCurso(c as Curso, null, false)))
  }

  const { data: hist } = await db().from('academy_actividades').select('type,description').eq('lead_id', lead.id).in('type', ['mensaje_in', 'mensaje_out']).order('created_at', { ascending: false }).limit(14)
  const { data: diag } = await db().from('academy_diagnosticos').select('resultado,respuestas').eq('lead_id', lead.id).order('created_at', { ascending: false }).limit(1)
  const historial = (hist || []).reverse().map((h) => ({ role: h.type === 'mensaje_in' ? 'user' : 'assistant', content: String(h.description) }))
  // El último mensaje ya quedó registrado arriba: no se repite.
  if (historial.length && historial[historial.length - 1].role === 'user') historial.pop()

  const sistema = `Eres el asistente de WhatsApp de ${marca.nombre}, una academia de inteligencia artificial para negocios en Ecuador. Hablas español de Ecuador, cálido, directo y breve (máximo 4 frases, sin listas largas). Estás hablando con ${lead.nombre}.
OBJETIVO: resolver dudas del curso y, si la persona quiere ir, cerrar la inscripción entregando el link de pago EXACTO del contexto. ${curso ? objetivoDe(curso.objetivo_negocio).agente : 'Lo que se ofrece después de cada curso está en el contexto; no ofrezcas nada que no esté ahí.'}
REGLAS: (1) Usa SOLO los datos del contexto: precios, fechas, lugar, malla y links. Si algo no está, di que lo confirma el equipo. (2) Nunca inventes descuentos, cupos, garantías ni resultados económicos. (3) Nunca digas que no hay cupo o que el curso está lleno. (4) Pega el link de pago tal cual, sin modificarlo. (5) Si pregunta por descuentos, garantía, devolución, reembolso, factura, pago en cuotas o cualquier política que no esté en el contexto, NO afirmes ni niegues nada: di que una persona del equipo se lo confirma y marca necesita_humano. Lo mismo si pide hablar con una persona o está molesta.
${lead.etapa === 'pagado' || lead.etapa === 'asistio' ? 'ESTA PERSONA YA PAGÓ: no le vendas el curso; resuelve sus dudas de logística.' : ''}
${diag?.[0] ? `DIAGNÓSTICO DE SU NEGOCIO (calculado por el sistema): madurez en IA ${diag[0].resultado.madurez}/100; principal brecha: ${diag[0].resultado.brecha?.titulo}. Respuestas: ${JSON.stringify(diag[0].respuestas).slice(0, 700)}` : ''}
CONTEXTO DE CURSOS:\n${ofertas.map((o) => o.texto).join('\n\n') || 'No hay cursos publicados ahora. Ofrece avisarle cuando abra el próximo.'}
Responde SOLO JSON: {"respuesta":"...","necesita_humano":false,"motivo":""}`

  if ((await gastoDelMes()) >= TOPE_MENSUAL_USD) return await escalar(lead, p.texto, 'Tope mensual de IA alcanzado')

  let r: { respuesta?: string; necesita_humano?: boolean; motivo?: string }
  try {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST', headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: MODELO, temperature: 0.3, response_format: { type: 'json_object' }, messages: [{ role: 'system', content: sistema }, ...historial, { role: 'user', content: p.texto }] }),
      signal: AbortSignal.timeout(45000),
    })
    const d = await res.json()
    if (!res.ok) throw new Error(d.error?.message || `OpenAI ${res.status}`)
    const costo = ((d.usage?.prompt_tokens || 0) * 0.4 + (d.usage?.completion_tokens || 0) * 1.6) / 1e6
    await db().from('ia_uso').insert({ modulo: 'academy_agente', modelo: MODELO, tokens_entrada: d.usage?.prompt_tokens || 0, tokens_salida: d.usage?.completion_tokens || 0, costo_usd: Number(costo.toFixed(5)) })
    r = JSON.parse(d.choices[0].message.content)
  } catch (e) {
    return await escalar(lead, p.texto, `Falló la IA: ${e instanceof Error ? e.message : 'error'}`)
  }

  let respuesta = String(r.respuesta || '').trim()
  // Freno: ningún link ni monto que no esté en el contexto. Si lo hay, la respuesta no sale.
  const permitidos = new Set(ofertas.flatMap((o) => o.links))
  const linksFuera = (respuesta.match(/https?:\/\/[^\s)]+/g) || []).filter((u) => !permitidos.has(u.replace(/[.,;!?]+$/, '')) && !u.includes(new URL(BASE).host + '/' + (curso?.slug || '')))
  const montos = (respuesta.match(/\$\s?\d[\d.,]*/g) || []).map((m) => Number(m.replace(/[^\d.,]/g, '').replace(',', '.')))
  const montosPermitidos = new Set(ofertas.flatMap((o) => o.precios))
  const montoFuera = montos.some((m) => !montosPermitidos.has(m))
  // Números largos (cuentas, RUC): solo los de Configuración. Uno inventado o con un dígito cambiado no sale.
  const cuentasPermitidas = new Set(ofertas.flatMap((o) => o.cuentas))
  const cuentaFuera = (respuesta.match(/\d[\d\s.-]{7,}\d/g) || []).map((x) => x.replace(/\D/g, '')).some((x) => x.length >= 8 && !cuentasPermitidas.has(x) && !tel.endsWith(x.slice(-9)))
  if (!respuesta || linksFuera.length || montoFuera || cuentaFuera) return await escalar(lead, p.texto, linksFuera.length ? 'La IA quiso citar un link que no está en el catálogo' : montoFuera ? 'La IA quiso citar un monto que no está en el catálogo' : cuentaFuera ? 'La IA quiso citar un número de cuenta que no está en Configuración' : 'Respuesta vacía')

  await registrar(lead.id, 'mensaje_out', respuesta, { agente: 'academy' })
  await db().from('academy_leads').update({ ultimo_contacto: new Date().toISOString() }).eq('id', lead.id)
  if (r.necesita_humano) {
    await registrar(lead.id, 'sistema', `El agente pidió una persona: ${r.motivo || 'sin motivo'}`)
    void enviarWhatsApp(AVISO, `🙋 Academy: ${lead.nombre} (${lead.telefono}) necesita una persona. Motivo: ${r.motivo || 'lo pidió el agente'}.`).catch(() => undefined)
  }
  return { respuesta, necesita_humano: !!r.necesita_humano, motivo: r.motivo, lead_id: lead.id }
}

async function escalar(lead: LeadAcademy, texto: string, motivo: string): Promise<RespuestaAgente> {
  const respuesta = 'Gracias por escribirnos 🙌 Una persona del equipo te responde en breve para ayudarte con esto.'
  await registrar(lead.id, 'sistema', `Pasó a una persona: ${motivo}`, { texto })
  await registrar(lead.id, 'mensaje_out', respuesta, { agente: 'academy', freno: true })
  void enviarWhatsApp(AVISO, `🙋 Academy: ${lead.nombre} (${lead.telefono}) escribió «${texto.slice(0, 120)}». ${motivo}.`).catch(() => undefined)
  return { respuesta, necesita_humano: true, motivo, lead_id: lead.id }
}

/** Audio, imagen o archivo (n8n manda «[adjunto:tipo]»). Una imagen o archivo de quien tiene la inscripción pendiente
 *  se trata como comprobante de transferencia: pasa a una persona, que confirma el pago con «Marcar pagada». */
export async function recibirAdjunto(p: { telefono: string; tipo: string; url?: string }): Promise<{ respuesta: string; necesita_humano: boolean }> {
  const ult9 = normalizarTelefono(p.telefono).slice(-9)
  const { data: lead } = ult9.length === 9
    ? await db().from('academy_leads').select('id,nombre,telefono').like('telefono', `%${ult9}`).order('created_at', { ascending: false }).limit(1).maybeSingle()
    : { data: null }
  if (p.tipo === 'audio' || !lead) {
    if (lead) await registrar(lead.id, 'mensaje_in', `[${p.tipo === 'audio' ? 'Audio' : 'Archivo'}]`, p.url ? { url: p.url } : {})
    return { respuesta: p.tipo === 'audio' ? 'Gracias por tu mensaje 🙌 Por aquí todavía no puedo escuchar audios. ¿Me lo escribes? Así te respondo al instante.' : 'Gracias, recibí tu archivo 🙌 Por aquí no puedo abrirlo. ¿Me cuentas por escrito qué necesitas? Así te ayudo al instante.', necesita_humano: false }
  }
  const { data: pend } = await db().from('academy_inscripciones').select('id').eq('lead_id', lead.id).eq('estado', 'pendiente').limit(1)
  await registrar(lead.id, 'mensaje_in', pend?.length ? '[Envió una imagen o archivo: posible comprobante de pago]' : '[Envió una imagen o archivo]', p.url ? { url: p.url } : {})
  await db().from('academy_leads').update({ ultimo_inbound_at: new Date().toISOString() }).eq('id', lead.id)
  if (pend?.length) {
    await registrar(lead.id, 'sistema', 'Posible comprobante de transferencia: revisar y «Marcar pagada»')
    void enviarWhatsApp(AVISO, `💸 Academy: ${lead.nombre} (${lead.telefono}) envió un posible comprobante de transferencia. Revísalo en Chatwoot y márcalo pagado en su ficha.`).catch(() => undefined)
    return { respuesta: 'Recibí tu comprobante 🙌 Una persona del equipo lo revisa y te confirma tu lugar en breve.', necesita_humano: true }
  }
  return { respuesta: 'Gracias, recibí tu archivo 🙌 Por aquí no puedo abrirlo. ¿Me cuentas por escrito qué necesitas? Así te ayudo al instante.', necesita_humano: false }
}
