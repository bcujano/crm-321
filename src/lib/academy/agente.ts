import { after } from 'next/server'
import { programarBienvenida } from './bienvenida'
import { NOMBRE_MADUREZ, cumplePerfil, descripcionNivel, madurezMaximaDe, madurezMinimaDe } from './diagnostico'
import { guardarDiagnostico, preguntasDelCurso } from './guardar-diagnostico'
import { confirmarGratis } from './pagos'
import { esGratis } from './precios'
// Agente de WhatsApp de AiUDA Academy. Lo llama n8n (workflow «AiUDA Academy · Agente») con el mensaje de la persona;
// responde con el catálogo de cursos vigente del CRM. Es independiente del agente de 321 INMO: otro prompt, otra
// memoria (Actividad de Academy) y otra lista de personas. Todo precio, fecha y link sale de la base (regla C);
// si la respuesta cita algo que no está en el contexto, se frena y pasa a una persona.
import { getServiceClient } from '@/lib/supabase'
import { gastoDelMes, TOPE_MENSUAL_USD } from '@/lib/agente/turno'
import { completar, fechaLarga, getMarca, horaCorta, normalizarTelefono, precioVigenteDe, proximaFecha, registrar } from './servidor'
import { dinero } from './precios'
import { enviarWhatsApp } from '@/lib/notificar'
import { conPresentacion, REGLAS_IDENTIDAD } from './identidad'
import { montoLink } from './economia'
import { objetivoDe, siguientePaso } from './objetivos'
import { getTransferencia, textoTransferencia, transferenciaLista } from './plantillas'
import type { Curso, LeadAcademy, PreguntaWizard } from './tipos'
import { academyUrl, telefonoDireccion } from '@/lib/empresa'

const db = () => getServiceClient()
const MODELO = process.env.ACADEMY_AGENTE_MODELO || 'gpt-4.1-mini'
const BASE = academyUrl()
const AVISO = telefonoDireccion()

/** ¿Este mensaje es de Academy o de 321 INMO? La referencia del botón de la landing manda; después, quién escribió último. */
export async function enrutar(p: { telefono: string; texto?: string }): Promise<{ negocio: 'academy' | 'inmo'; motivo: string; slug?: string }> {
  // Academy ya tiene su propio número: en el número de 321 solo se pasa a Academy quien trae la referencia del botón
  // de una landing (enlaces viejos). Lo demás es de 321, aunque la persona también esté en Academy.
  const ref = (p.texto || '').match(/ACA-([a-z0-9][a-z0-9-]{1,60})/i)
  if (ref) return { negocio: 'academy', motivo: 'referencia de la landing', slug: ref[1].toLowerCase() }
  return { negocio: 'inmo', motivo: 'sin referencia de Academy' }
}

interface Oferta { slug: string; titulo: string; texto: string; precios: number[]; links: string[]; cuentas: string[]; link?: string; sinDiagnostico?: boolean; fueraDePerfil?: boolean }

/** Total que cobra el link de tarjeta: el escrito a mano para la etapa (links fijos de PayPhone) o precio + recargo. */
const totalTarjetaDe = (c: Curso, vigente: { id: string; precio: number | string }) => montoLink(Number(vigente.precio), Number(c.recargo_tarjeta_pct) || 0)

/** Ebook marcado como material gratis del curso (`contenido.ebook_entrega`): enlace y cuándo se entrega. */
async function ebookDelCurso(c: Curso): Promise<{ url: string; momento: 'inicio' | 'fin' } | null> {
  const e = (c.contenido as { ebook_entrega?: { medio_id?: string; momento?: string } } | null)?.ebook_entrega
  if (!e?.medio_id || (e.momento !== 'inicio' && e.momento !== 'fin')) return null
  const { data } = await db().from('academy_medios').select('url').eq('id', e.medio_id).maybeSingle()
  return data?.url ? { url: data.url as string, momento: e.momento } : null
}

/** Curso en el que se centra la conversación: datos completos, link de pago (si ya hizo el diagnóstico) y forma de pago. */
async function ofertaDelCurso(c: Curso, leadId: string | null, leadEnEspera: boolean): Promise<Oferta> {
  const cc = await completar(c)
  const { vigente, restante_s } = precioVigenteDe(cc)
  const f = proximaFecha(cc.fechas)
  const landing = `${BASE}/${c.slug}`
  const acceso = ((c.contenido as { acceso_url?: string })?.acceso_url || '').trim()
  let link = ''
  if (leadId && vigente && !cc.lleno && !leadEnEspera) {
    const { data: insc } = await db().from('academy_inscripciones').upsert({ lead_id: leadId, curso_id: c.id, precio_id: vigente.id, monto: vigente.precio, fecha_id: f?.id || null }, { onConflict: 'lead_id,curso_id', ignoreDuplicates: true }).select('id').maybeSingle()
    const id = insc?.id || (await db().from('academy_inscripciones').select('id').eq('lead_id', leadId).eq('curso_id', c.id).single()).data?.id
    if (id) link = `${BASE}/pagar/${id}`
  }
  // El diagnóstico es obligatorio para reservar: sin él no hay link de pago; se hace por este mismo chat (o en la página).
  let sinDiagnostico = false, fueraDePerfil = false
  const links: string[] = []
  if (link && leadId) {
    const { data: diag } = await db().from('academy_diagnosticos').select('resultado').eq('lead_id', leadId).order('created_at', { ascending: false }).limit(1)
    if (!diag?.length) { sinDiagnostico = true; link = '' }
    else if (!cumplePerfil(diag[0].resultado, madurezMaximaDe(c.contenido), madurezMinimaDe(c.contenido))) { fueraDePerfil = true; link = '' }
  }
  // Ebook gratis del curso: se entrega dentro de la conversación que abre la persona (WhatsApp primero), solo si ya está confirmada
  // (al inscribirse o al terminar el curso, según lo elegido) y sin dárselo a quien no tiene su lugar.
  let ebookLinea = ''
  const ebook = await ebookDelCurso(c)
  if (ebook && leadId) {
    const { data: ins } = await db().from('academy_inscripciones').select('estado').eq('lead_id', leadId).eq('curso_id', c.id).maybeSingle()
    const confirmada = !!ins && ['pagada', 'asistio'].includes(ins.estado)
    const terminado = cc.fechas.length > 0 && cc.fechas.every((x) => new Date(x.fin || x.inicio).getTime() < Date.now())
    if (confirmada && (ebook.momento === 'inicio' || terminado || ins?.estado === 'asistio')) { ebookLinea = `EBOOK GRATIS del curso (material incluido): ${ebook.url} — entrégalo con calidez si la persona lo pide o si encaja en la conversación, una sola vez.`; links.push(ebook.url) }
    else ebookLinea = ebook.momento === 'fin' ? 'Este curso incluye un ebook gratis que se entrega al terminar el curso. No des ningún enlace de ebook todavía; si preguntan, di que se les entrega al finalizar.' : 'Este curso incluye un ebook gratis que se entrega al confirmar la inscripción. No des ningún enlace de ebook todavía.'
  }
  const dias = restante_s != null ? Math.ceil(restante_s / 86400) : null
  const tr = await getTransferencia()
  const conTransferencia = !!link && transferenciaLista(tr)
  const pagoEfectivo = conTransferencia
    ? `Si elige TRANSFERENCIA, entrégale estos datos EXACTOS, sin cambiar un dígito, para transferir ${dinero(Number(vigente!.precio))}: ${textoTransferencia(tr)}. Pídele que envíe por este chat la foto del comprobante y dile que una persona del equipo lo confirma y le aparta su lugar. Si quiere pagar en EFECTIVO, di que una persona del equipo coordina con él y marca necesita_humano.`
    : 'Para efectivo o transferencia no des datos bancarios todavía.'
  const texto = [
    `CURSO EN CONVERSACIÓN: ${c.titulo} (ref ${c.slug}) · página: ${landing}`,
    c.landing?.promesa ? `Promesa: ${c.landing.promesa}` : '',
    `Modalidad: ${c.modalidad}${c.lugar ? ` en ${c.lugar}` : ''}. Duración: ${c.duracion_horas ?? '—'} horas en ${c.sesiones ?? '—'} sesión(es). Dicta: ${c.dicta_nombre || (c.dicta_marca === '321' ? '321' : 'AiUDA')}.`,
    f ? `Próxima fecha: ${fechaLarga(f.inicio)} a las ${horaCorta(f.inicio)}${f.lugar ? ` en ${f.lugar}` : ''}.` : 'Próxima fecha: por confirmar.',
    vigente && esGratis(vigente.precio) ? `CURSO GRATUITO (etapa «${vigente.nombre}»): no hay pago. NUNCA hables de precios, tarjeta, transferencia, efectivo ni descuentos. La inscripción se confirma al terminar el diagnóstico.${acceso ? ' Entrega el acceso solo cuando el sistema confirme el lugar.' : ''}` : vigente ? `Precio publicado (${vigente.nombre}): ${dinero(totalTarjetaDe(c, vigente))} pagando con tarjeta por link. Si paga en EFECTIVO o TRANSFERENCIA tiene descuento: ${dinero(Number(vigente.precio))} (ahorra ${dinero(Math.round((totalTarjetaDe(c, vigente) - Number(vigente.precio)) * 100) / 100)}). Preséntalo siempre como descuento por pago en efectivo; NUNCA uses la palabra «recargo». ${pagoEfectivo}${dias != null ? ` Esta etapa termina en ${dias} día(s).` : ''}` : 'Precio: no hay una etapa vigente; ofrece que una persona lo confirme.',
    `Objetivo de quien dicta: ${objetivoDe(c.objetivo_negocio).nombre}. ${siguientePaso(c) ? `Después del curso se ofrece: ${siguientePaso(c)}` : ''}`,
    ebookLinea,
    fueraDePerfil ? `Esta persona NO cumple el perfil del curso (su nivel de IA queda fuera del rango para el que es). No des link de pago ni la inscribas: dile con amabilidad que este curso es para ${descripcionNivel(madurezMaximaDe(c.contenido), madurezMinimaDe(c.contenido))}, que pronto abrirán uno para su nivel y que le avisarán.` : '',
    link ? (vigente && esGratis(vigente.precio) ? `Link para confirmar su lugar gratis: ${link}` : `Link de pago exacto: ${link}`) : sinDiagnostico ? 'Link de pago: todavía no; primero el diagnóstico por este chat (ver DIAGNÓSTICO POR CHAT).' : 'Link de pago: no entregues ninguno; di que la inscripción queda registrada y que el equipo la confirma por WhatsApp.',
    c.malla?.length ? `Malla: ${c.malla.map((m) => `${m.titulo} (${m.horas} h)`).join('; ')}.` : '',
    c.landing?.para_quien?.length ? `Para quién es: ${c.landing.para_quien.join(', ')}.` : '',
    c.landing?.faq?.length ? `Preguntas frecuentes: ${c.landing.faq.map((q) => `${q.q} → ${q.a}`).join(' | ')}` : '',
  ].filter(Boolean).join('\n')
  const recargo = Number(c.recargo_tarjeta_pct) > 0 && vigente ? totalTarjetaDe(c, vigente) : null
  return { slug: c.slug, titulo: c.titulo, texto, link, sinDiagnostico, fueraDePerfil, precios: [vigente?.precio, vigente?.precio_lista, recargo, vigente?.precio_lista != null ? montoLink(Number(vigente.precio_lista), Number(c.recargo_tarjeta_pct)) : null].filter((x): x is number => x != null).map(Number), links: [link, landing, acceso, ...links].filter(Boolean), cuentas: conTransferencia ? [tr.numero, tr.identificacion].filter(Boolean).map((x) => x.replace(/\D/g, '')) : [] }
}

/** Ficha breve de un curso para el catálogo de la academia (no crea inscripción ni link de pago). */
async function resumenDelCurso(c: Curso): Promise<Oferta> {
  const cc = await completar(c)
  const { vigente } = precioVigenteDe(cc)
  const f = proximaFecha(cc.fechas)
  const gratis = !!vigente && esGratis(vigente.precio)
  const pub = vigente && !gratis ? totalTarjetaDe(c, vigente) : null
  const landing = `${BASE}/${c.slug}`
  const texto = `- ${c.titulo} (ref ${c.slug}): ${c.landing?.promesa || c.tema || ''} ${c.modalidad}${c.lugar ? ` en ${c.lugar}` : ''}; ${f ? `empieza el ${fechaLarga(f.inicio)}` : 'fecha por confirmar'}; ${gratis ? 'GRATUITO (sin costo)' : pub != null ? `precio ${dinero(pub)} con tarjeta (efectivo ${dinero(Number(vigente!.precio))})` : 'precio por confirmar'}. Página: ${landing}`
  return { slug: c.slug, titulo: c.titulo, texto, precios: [vigente?.precio, pub].filter((x): x is number => x != null).map(Number), links: [landing], cuentas: [] }
}

/** Datos del anuncio de Meta desde el que llegó la persona (Click-to-WhatsApp). Lectura directa de la API, sin IA ni costo. */
export interface ReferenciaAnuncio { source_id?: string; source_url?: string; headline?: string; body?: string; source_type?: string; ctwa_clid?: string }
async function cursoDelAnuncio(ref: ReferenciaAnuncio, publicados: Curso[]): Promise<{ curso: Curso | null; descripcion: string }> {
  const textos: string[] = [ref.source_url, ref.headline, ref.body].filter((x): x is string => !!x)
  if (ref.source_id && /^\d{6,}$/.test(ref.source_id) && process.env.META_PAGE_ACCESS_TOKEN) {
    try {
      const r = await fetch(`https://graph.facebook.com/v22.0/${ref.source_id}?fields=name,adset{name},campaign{name},creative{title,body,link_url,object_story_spec,asset_feed_spec}&access_token=${process.env.META_PAGE_ACCESS_TOKEN}`, { signal: AbortSignal.timeout(6000) })
      if (r.ok) textos.push(JSON.stringify(await r.json()))
    } catch { /* sin datos del anuncio: se sigue con lo que trajo el mensaje */ }
  }
  const todo = textos.join(' ').toLowerCase()
  const curso = publicados.find((c) => todo.includes(`/${c.slug}`) || todo.includes(`aca-${c.slug}`) || todo.includes(c.titulo.toLowerCase().slice(0, 28))) || null
  return { curso, descripcion: [ref.headline, ref.body].filter(Boolean).join(' — ').slice(0, 400) }
}

/** El curso de una referencia `ACA-<slug>[-<lead>]`, probando del más largo al más corto. */
const cursoPorReferencia = (ref: string, publicados: Curso[]) => {
  const partes = ref.toLowerCase().split('-')
  for (let n = partes.length; n > 0; n--) { const c = publicados.find((x) => x.slug === partes.slice(0, n).join('-')); if (c) return c }
  return null
}

/** `servicios`: la persona busca un sistema o servicio de IA para su empresa, no un curso → lo atiende el setter de AiUDA (lib/aiuda/agente.ts). */
export interface RespuestaAgente { respuesta: string; necesita_humano: boolean; motivo?: string; lead_id: string; servicios?: boolean }

export async function turnoAcademy(p: { telefono: string; nombre?: string; texto: string; slug?: string; referral?: ReferenciaAnuncio | null }): Promise<RespuestaAgente> {
  const tel = normalizarTelefono(p.telefono), ult9 = tel.slice(-9)
  const marca = await getMarca()
  const { data: pubs } = await db().from('academy_cursos').select('*').eq('estado', 'publicado').order('publicado_at', { ascending: false }).limit(8)
  const publicados = (pubs || []) as Curso[]

  // La persona (la fila más reciente) y su conversación.
  let { data: lead } = await db().from('academy_leads').select('*').like('telefono', `%${ult9}`).order('created_at', { ascending: false }).limit(1).maybeSingle() as { data: LeadAcademy | null }
  const historialDe = async (id: string) => (await db().from('academy_actividades').select('type,description,created_at').eq('lead_id', id).in('type', ['mensaje_in', 'mensaje_out']).order('created_at', { ascending: false }).limit(30)).data || []
  let hist = lead ? await historialDe(lead.id) : []

  // ¿De qué curso habla? 1) referencia del botón de la landing (este mensaje o las últimas 24 h); 2) anuncio de Meta; si no, ninguno.
  let curso: Curso | null = null
  let origen: 'referencia' | 'anuncio' | 'anterior' | 'ninguno' = 'ninguno'
  let anuncio = ''
  const refAhora = p.slug || p.texto.match(/ACA-([a-z0-9][a-z0-9-]{1,60})/i)?.[1]
  if (refAhora) { curso = cursoPorReferencia(refAhora, publicados); if (curso) origen = 'referencia' }
  if (!curso) {
    const reciente = hist.find((h) => h.type === 'mensaje_in' && Date.now() - new Date(h.created_at).getTime() < 24 * 3600 * 1000 && /ACA-[a-z0-9]/i.test(String(h.description)))
    const r2 = reciente ? String(reciente.description).match(/ACA-([a-z0-9][a-z0-9-]{1,60})/i)?.[1] : null
    if (r2) { curso = cursoPorReferencia(r2, publicados); if (curso) origen = 'referencia' }
  }
  if (!curso && p.referral && (p.referral.source_id || p.referral.headline || p.referral.source_url)) {
    const a = await cursoDelAnuncio(p.referral, publicados)
    anuncio = a.descripcion || 'anuncio sin texto'
    curso = a.curso
    origen = 'anuncio'
  }
  // Interés anterior: se recuerda, pero no se asume que escribe por eso.
  const anterior = !curso && lead?.curso_id ? publicados.find((c) => c.id === lead!.curso_id) || null : null
  if (anterior && origen === 'ninguno') origen = 'anterior'

  // Fila de la persona para ese curso (cada inscripción es persona + curso).
  if (curso && lead && lead.curso_id && lead.curso_id !== curso.id) {
    const { data: delCurso } = await db().from('academy_leads').select('*').like('telefono', `%${ult9}`).eq('curso_id', curso.id).maybeSingle()
    if (delCurso) lead = delCurso as LeadAcademy
    else {
      const { data: nuevo } = await db().from('academy_leads').insert({ nombre: lead.nombre, telefono: lead.telefono, email: lead.email, curso_id: curso.id, fuente: 'whatsapp', agent_id: lead.agent_id, consentimiento: false }).select('*').single()
      lead = nuevo as LeadAcademy
      await registrar(lead.id, 'sistema', `Escribió por WhatsApp interesada en ${curso.titulo}`)
    }
    hist = await historialDe(lead.id)
  }
  if (!lead) {
    const { data: adm } = await db().from('agents').select('id').eq('active', true).eq('role', 'superadmin').order('created_at').limit(1)
    const { data } = await db().from('academy_leads').insert({ nombre: (p.nombre || 'Contacto de WhatsApp').slice(0, 120), telefono: tel, curso_id: curso?.id || null, fuente: 'whatsapp', agent_id: adm?.[0]?.id || null, consentimiento: false, anuncio_id: p.referral?.source_id || null }).select('*').single()
    lead = data as LeadAcademy
    await registrar(lead.id, 'sistema', origen === 'anuncio' ? `Escribió por WhatsApp desde un anuncio: ${anuncio}` : 'Escribió por WhatsApp a Academy')
  } else if (curso && !lead.curso_id) {
    await db().from('academy_leads').update({ curso_id: curso.id }).eq('id', lead.id); lead.curso_id = curso.id
  }
  if (p.referral?.source_id) await db().from('academy_leads').update({ anuncio_id: p.referral.source_id }).eq('id', lead.id)

  const primeraVez = !lead.ultimo_inbound_at
  await registrar(lead.id, 'mensaje_in', p.texto)
  await db().from('academy_leads').update({ ultimo_inbound_at: new Date().toISOString(), etapa: lead.etapa === 'inscrito' ? 'contactado' : lead.etapa }).eq('id', lead.id)
  const leadId = lead.id
  if (primeraVez) { const prog = async () => { await programarBienvenida(leadId).catch((e) => console.error('[academy] recordatorios', e)) }; try { after(prog) } catch { void prog() } }

  // Contexto: el curso en conversación (completo) + el catálogo de toda la academia (breve) + información pública.
  const foco = curso ? await ofertaDelCurso(curso, lead.id, lead.lista_espera) : null
  const catalogo = await Promise.all(publicados.filter((c) => c.id !== curso?.id).map(resumenDelCurso))
  const ofertas = [foco, ...catalogo].filter((x): x is Oferta => !!x)
  const { data: info } = await db().from('academy_config').select('valor').eq('clave', 'info_publica').maybeSingle()
  const infoPublica = typeof info?.valor === 'string' ? info.valor : (info?.valor as { texto?: string } | null)?.texto || ''
  const { data: facis } = await db().from('academy_facilitadores').select('nombre,credenciales').limit(6)
  const equipo = (facis || []).map((f) => `${f.nombre}${Array.isArray(f.credenciales) && f.credenciales.length ? ` (${f.credenciales.slice(0, 3).join('; ')})` : ''}`).join(' · ')

  const { data: diag } = await db().from('academy_diagnosticos').select('resultado,respuestas').eq('lead_id', lead.id).order('created_at', { ascending: false }).limit(1)
  const historial = hist.slice().reverse().map((h) => ({ role: h.type === 'mensaje_in' ? 'user' : 'assistant', content: String(h.description) }))

  // Diagnóstico por chat: mismas preguntas que la página del curso; el resultado lo calcula el sistema, no la IA.
  let bloqueDiagnostico = ''
  let preguntasDiag: PreguntaWizard[] = []
  if (curso && foco?.sinDiagnostico) {
    preguntasDiag = (await preguntasDelCurso(curso.id)).preguntas
    bloqueDiagnostico = `DIAGNÓSTICO POR CHAT (obligatorio antes de pagar): NO lo empieces por un saludo ni por una pregunta general; empiézalo solo cuando la persona diga que quiere inscribirse, reservar, pagar o hacer su diagnóstico (el botón de la página escribe «Quiero hacer mi diagnóstico»). Entonces dile que son ${preguntasDiag.length} preguntas rápidas por aquí mismo y hazlas UNA POR MENSAJE, en este orden, sin cambiar su sentido. En las de opción muestra las opciones numeradas y acepta el número o el texto. No pases a la siguiente sin respuesta; las de texto necesitan una respuesta real.
${preguntasDiag.map((q, i) => `${i + 1}) [${q.id}] ${q.texto}${q.opciones?.length ? ` — opciones: ${q.opciones.map((o) => `${o.valor}=«${o.etiqueta}»`).join(', ')}` : ' — respuesta libre'}${q.si ? ` — SOLO si la respuesta a [${q.si.id}] fue «${q.si.valor}»; si no, no la preguntes ni la incluyas` : ''}`).join('\n')}
SOLO cuando ya tengas todas las respuestas que corresponden (${preguntasDiag.filter((q) => !q.si).length} fijas${preguntasDiag.some((q) => q.si) ? ' más las condicionales que apliquen' : ''}; haz las preguntas de a una y brevísimas) (revisa la conversación), devuelve "diagnostico" con cada id y su respuesta (en las de opción, el VALOR exacto) y en "respuesta" solo agradece en una frase SIN decir que el diagnóstico o el link están listos: el sistema añade el resultado y el link. Mientras falte UNA sola, "diagnostico": null y haz la siguiente pregunta. Si prefiere hacerlo en la página, también puede: ${BASE}/${curso.slug}`
  }

  const origenTexto = {
    referencia: `La persona viene del botón de la página de «${curso?.titulo}»: habla de ese curso.`,
    anuncio: curso ? `La persona llegó desde un anuncio de «${curso.titulo}» (dice: «${anuncio}»): habla de ese curso.` : `La persona llegó desde un anuncio que dice: «${anuncio}». Si coincide con un curso del catálogo, preséntalo; si no, pregunta qué busca.`,
    anterior: `Antes se interesó en «${anterior?.titulo}», pero NO asumas que escribe por eso: salúdala, pregunta en qué la puedes ayudar y, si retoma ese curso, continúa con él.`,
    ninguno: `No sabemos por qué escribe: preséntate como el asistente de ${marca.nombre}, pregunta qué busca y, si aplica, muestra los cursos.`,
  }[origen]

  const sistema = `Eres el asistente de WhatsApp de ${marca.nombre} (inteligencia artificial para negocios en Ecuador). En esta conversación atiendes la parte de cursos de ${marca.nombre} (Academy): cursos, fechas, precios, inscripciones, pagos y dudas. La marca es ${marca.nombre}; «Academy» es solo el nombre de su área de cursos. Hablas español de Ecuador, cálido, directo y breve (máximo 4 frases, sin listas largas, salvo para mostrar opciones). Estás hablando con ${lead.nombre}.
DE DÓNDE VIENE: ${origenTexto}
OBJETIVO: entender qué busca, recomendar el curso que le sirve y cerrar la inscripción (diagnóstico y luego el link de pago EXACTO). ${curso ? objetivoDe(curso.objetivo_negocio).agente : ''}
REGLAS: (1) Usa SOLO los datos del contexto: precios, fechas, lugar, malla, links y cuentas. Si algo no está, di que lo confirma el equipo. (2) Nunca inventes descuentos, cupos, garantías ni resultados económicos. (3) Nunca digas que no hay cupo o que el curso está lleno. (4) Pega los links tal cual. (5) Si pregunta por descuentos, garantía, devolución, reembolso, factura, cuotas o una política que no esté en el contexto, NO afirmes ni niegues: di que una persona del equipo se lo confirma y marca necesita_humano. Lo mismo si pide hablar con una persona o está molesta. (6) Si busca un sistema, agente, CRM, automatización o servicio de IA para su empresa (no un curso para aprender), pon "servicios": true y en "respuesta" una frase corta: el asesor de sistemas lo atiende. Si escribe por algo que no es de inteligencia artificial (por ejemplo, construir o comprar una casa), dile con amabilidad que por aquí atendemos soluciones de inteligencia artificial y cursos; no nombres otras empresas ni lo conviertas en un curso. ${REGLAS_IDENTIDAD}
${lead.etapa === 'pagado' || lead.etapa === 'asistio' ? 'ESTA PERSONA YA PAGÓ ese curso: no se lo vendas; resuelve sus dudas de logística.' : ''}
${diag?.[0] ? `DIAGNÓSTICO DE SU NEGOCIO (calculado por el sistema): madurez en IA ${diag[0].resultado.madurez}/100; principal brecha: ${diag[0].resultado.brecha?.titulo}. Respuestas: ${JSON.stringify(diag[0].respuestas).slice(0, 700)}` : ''}
${bloqueDiagnostico}
LA ACADEMIA: ${infoPublica || `${marca.nombre}, academia de inteligencia artificial aplicada a negocios.`}${equipo ? ` Facilitadores: ${equipo}.` : ''}
${foco ? foco.texto : ''}
CATÁLOGO DE LA ACADEMIA:\n${catalogo.map((o) => o.texto).join('\n') || (foco ? '(solo el curso en conversación)' : 'No hay cursos publicados ahora. Ofrece avisarle cuando abra el próximo.')}
Responde SOLO JSON: {"respuesta":"...","necesita_humano":false,"motivo":"","diagnostico":null,"servicios":false}`

  if ((await gastoDelMes()) >= TOPE_MENSUAL_USD) return await escalar(lead, p.texto, 'Tope mensual de IA alcanzado')

  let r: { respuesta?: string; necesita_humano?: boolean; motivo?: string; diagnostico?: Record<string, unknown> | null; servicios?: boolean }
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

  // Busca un sistema de IA, no un curso: lo atiende el setter de AiUDA (sin registrar aquí una respuesta que no se envía).
  if (r.servicios === true) { await registrar(lead.id, 'sistema', 'Busca un sistema o servicio de IA: lo atiende el setter de AiUDA'); return { respuesta: '', necesita_humano: false, lead_id: lead.id, servicios: true } }
  let respuesta = String(r.respuesta || '').trim()
  // Freno: ningún link, monto ni número de cuenta que no esté en el contexto. Se revisa lo que escribió la IA (antes de añadir lo del sistema).
  const permitidos = new Set(ofertas.flatMap((o) => o.links))
  const linksFuera = (respuesta.match(/https?:\/\/[^\s)]+/g) || []).filter((u) => !permitidos.has(u.replace(/[.,;!?]+$/, '')))
  // «$2.000» o «$2,000» = 2000 (miles); «$79,60» = 79.6 (centavos).
  const aMonto = (m: string) => { const x = m.replace(/[^\d.,]/g, '').replace(/[.,]$/, ''); return /^\d{1,3}([.,]\d{3})+$/.test(x) ? Number(x.replace(/[.,]/g, '')) : Number(x.replace(',', '.')) }
  const montos = (respuesta.match(/\$\s?\d[\d.,]*/g) || []).map(aMonto)
  // Montos permitidos: precios de los cursos y los rangos que muestran las opciones del diagnóstico (p. ej. «$2.000 a $10.000»).
  const montosDiagnostico = preguntasDiag.flatMap((q) => (q.opciones || []).flatMap((o) => (o.etiqueta.match(/\$\s?\d[\d.,]*/g) || []).map(aMonto)))
  const montosPermitidos = new Set([...ofertas.flatMap((o) => o.precios), ...montosDiagnostico])
  const montoFuera = montos.some((m) => !montosPermitidos.has(m))
  const cuentasPermitidas = new Set(ofertas.flatMap((o) => o.cuentas))
  const cuentaFuera = (respuesta.match(/\d[\d\s.-]{7,}\d/g) || []).map((x) => x.replace(/\D/g, '')).some((x) => x.length >= 8 && !cuentasPermitidas.has(x) && !tel.endsWith(x.slice(-9)))
  if (!respuesta || linksFuera.length || montoFuera || cuentaFuera) return await escalar(lead, p.texto, linksFuera.length ? 'La IA quiso citar un link que no está en el catálogo' : montoFuera ? 'La IA quiso citar un monto que no está en el catálogo' : cuentaFuera ? 'La IA quiso citar un número de cuenta que no está en Configuración' : 'Respuesta vacía')

  // Primer mensaje de la conversación: el servidor garantiza que se presente como asistente virtual automático (SPDP).
  respuesta = conPresentacion(respuesta, !historial.some((h) => h.role === 'assistant'), marca.nombre)

  // Diagnóstico completo por chat: lo valida y calcula el sistema; el resultado, el precio y el link los escribe el sistema (regla C).
  if (curso && foco?.sinDiagnostico && r.diagnostico && typeof r.diagnostico === 'object') {
    const g = await guardarDiagnostico(lead.id, r.diagnostico, 'whatsapp')
    if (g.ok) {
      const res = g.resultado
      if (res.apto) {
        const o2 = await ofertaDelCurso(curso, lead.id, lead.lista_espera)
        const { vigente } = precioVigenteDe(await completar(curso))
        if (vigente && esGratis(vigente.precio)) {
          // Curso gratuito: el sistema confirma el lugar (sin pago) y entrega el acceso; la IA no interviene en esto.
          const { data: ins } = await db().from('academy_inscripciones').select('id').eq('lead_id', lead.id).eq('curso_id', curso.id).maybeSingle()
          if (ins?.id) await confirmarGratis(ins.id)
          const cont = (curso.contenido || {}) as { acceso_url?: string; acceso_texto?: string }
          const eb = await ebookDelCurso(curso)
          respuesta += `\n\n✅ Tu diagnóstico: *${NOMBRE_MADUREZ[res.madurez_nivel]}*. ${curso.titulo} trabaja justo lo que más te frena: ${res.brecha.titulo.toLowerCase()}.\n\n🎉 ¡Tu lugar en ${curso.titulo} quedó confirmado! Es gratis. ${cont.acceso_texto || (cont.acceso_url ? `Aquí está tu acceso 👉 ${cont.acceso_url}` : 'Te enviamos el acceso por este chat antes de que empiece.')}${eb?.momento === 'inicio' ? `\n\n📘 Y de regalo, tu ebook de ${curso.titulo}: ${eb.url}` : eb ? '\n\n📘 Al terminar el curso te entregamos también un ebook de regalo.' : ''}`
        } else {
        respuesta += `\n\n✅ Tu diagnóstico: *${NOMBRE_MADUREZ[res.madurez_nivel]}* (uso de IA ${res.madurez}/100). Lo que más te frena: ${res.brecha.titulo.toLowerCase()}. ${curso.titulo} trabaja justo eso.`
        if (o2.link && vigente) respuesta += `\n\nTu lugar (${vigente.nombre}): ${dinero(totalTarjetaDe(curso, vigente))} con tarjeta en este link 👉 ${o2.link}\nSi prefieres transferencia o efectivo pagas ${dinero(Number(vigente.precio))}: dime y te paso los datos.`
        else respuesta += '\n\nTu inscripción quedó registrada; una persona del equipo te confirma el pago por aquí.'
        }
      } else {
        respuesta += `\n\nGracias por tus respuestas 🙌 Este curso es para ${descripcionNivel(madurezMaximaDe(curso.contenido), madurezMinimaDe(curso.contenido))} y por tus respuestas no es el indicado todavía. Te avisaremos cuando abramos uno para tu nivel.`
      }
    }
    // Si la IA lo mandó incompleto no se dice nada: la conversación sigue con la siguiente pregunta.
  }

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
