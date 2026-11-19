// «Cierre» (Byron, 2026-11-19: «prefiero que eso pase automáticamente en mi sistema»): cada mañana, los leads de 321 que valen la
// pena y no tienen siguiente paso con fecha, con qué hacer y el mensaje listo para su «dale». Función pura: recibe los datos y
// devuelve la lista. Todo es una cuenta sobre datos del CRM (regla C): el valor sale de una cotización o de un presupuesto con su
// origen, nunca estimado; si no hay, dice «sin dato». Los textos son fijos (nombre y proyecto); ningún modelo los escribe.
import { frasePorProyecto, primerNombre } from '@/lib/inmo-plantillas-copy'

const DIA = 864e5
export const DIAS_SIN_CONTACTO = 3
export const ETAPAS_CIERRE = ['calificado', 'cotizado', 'videollamada', 'negociacion'] as const

export type ReglaCierre = 'pidio_persona' | 'enviar_cotizacion' | 'resultado_videollamada' | 'que_falta_firmar' | 'reviso_cotizacion' | 'proponer_videollamada'

export interface LeadCierre {
  id: string; nombre: string | null; telefono: string | null; stage: string; temperature: string | null; familia: string | null
  servicio_detalle: string | null; service_type: string | null; cotizacion_monto: number | null; cotizacion_numero: string | null
  presupuesto_estimado: number | null; presupuesto_origen?: string | null; proximo_seguimiento: string | null
  ultimo_contacto: string | null; ultimo_inbound_at: string | null; no_contactar: boolean | null; es_prueba: boolean | null
}
export interface CotizacionCierre { lead_id: string; numero: string; estado: string; total: number | null; created_at: string; updated_at: string }
export interface CitaCierre { lead_id: string; fecha_hora: string; estado: string }
/** Pidió hablar con una persona (escalamiento del agente o nota de «CALIENTE»): fecha de la última vez. */
export interface PedidoPersona { lead_id: string; at: string }
/** Último envío desde esta lista (para no repetir y para decir si quedó sin confirmar o falló). */
export interface EnvioCierre { lead_id: string; at: string; estado: 'enviado' | 'fallido'; error?: string | null }

export interface FilaCierre {
  leadId: string; nombre: string; telefono: string | null; etapa: string
  valor: number | null; valorOrigen: string
  diasSinContacto: number | null; ventanaAbierta: boolean
  regla: ReglaCierre; paso: string; borrador: string
  /** «WhatsApp bloqueado: llamar»: fuera de la ventana y Meta no está entregando plantillas. */
  bloqueado: boolean
  ultimoEnvio: EnvioCierre | null
  prioridad: number
}

const ms = (s: string | null | undefined) => (s ? new Date(s).getTime() : 0)
const usd = (n: number) => '$' + Math.round(n).toLocaleString('es-EC')

/** Valor del lead: la cotización formal (la más reciente), luego el monto de cotización de la ficha, luego el presupuesto que dio. */
export function valorDe(l: LeadCierre, cots: CotizacionCierre[]): { valor: number | null; origen: string } {
  // Orden: la cotización ya enviada; el monto de la ficha (lo fija Byron al enviar o al corregir); recién después un borrador.
  const conTotal = cots.filter((x) => x.total && x.total > 0).sort((a, b) => ms(b.updated_at) - ms(a.updated_at))
  const enviada = conTotal.find((x) => x.estado === 'enviada')
  if (enviada) return { valor: Math.round(enviada.total!), origen: `Cotización ${enviada.numero} (enviada)` }
  if (Number(l.cotizacion_monto) > 0) return { valor: Math.round(Number(l.cotizacion_monto)), origen: `Monto de cotización en la ficha${l.cotizacion_numero ? ` (${l.cotizacion_numero})` : ''}` }
  const c = conTotal[0]
  if (c) return { valor: Math.round(c.total!), origen: `Cotización ${c.numero} (${c.estado})` }
  if (Number(l.presupuesto_estimado) > 0) return { valor: Math.round(Number(l.presupuesto_estimado)), origen: l.presupuesto_origen === 'simulador' ? 'Lo que armó en la calculadora de la página' : 'Presupuesto que dio el cliente' }
  return { valor: null, origen: 'Sin dato: no hay cotización ni presupuesto' }
}

export function armarCierre(d: {
  leads: LeadCierre[]; cotizaciones: CotizacionCierre[]; citas: CitaCierre[]; pedidos: PedidoPersona[]; envios: EnvioCierre[]
  /** Meta está rechazando las plantillas (p. ej. «Business eligibility payment issue»). */
  whatsappBloqueado: boolean; ahora?: number
}): FilaCierre[] {
  const ahora = d.ahora ?? Date.now()
  const finDeHoy = ahora + DIA - (((ahora - 5 * 3600e3) % DIA) + DIA) % DIA // fin del día de Quito
  const filas: FilaCierre[] = []
  for (const l of d.leads) {
    if (l.no_contactar || l.es_prueba || l.familia === 'servicios_ia' || /cerrado/.test(l.stage)) continue
    const cots = d.cotizaciones.filter((c) => c.lead_id === l.id)
    const citas = d.citas.filter((c) => c.lead_id === l.id && c.estado !== 'cancelada')
    const enCierre = (ETAPAS_CIERRE as readonly string[]).includes(l.stage) || l.temperature === 'caliente' || cots.some((c) => c.estado === 'borrador' || c.estado === 'enviada')
    if (!enCierre) continue
    const citaFutura = citas.some((c) => ms(c.fecha_hora) > ahora)
    // Días desde el último mensaje del cliente (las plantillas automáticas no cuentan como contacto).
    const contacto = ms(l.ultimo_inbound_at) || ms(l.ultimo_contacto)
    const diasSin = contacto ? Math.floor((ahora - contacto) / DIA) : null
    const prox = ms(l.proximo_seguimiento)
    const sinPaso = !prox || prox <= finDeHoy
    const estancado = (diasSin ?? 99) > DIAS_SIN_CONTACTO && prox > finDeHoy + DIAS_SIN_CONTACTO * DIA

    // Siguiente paso por regla fija, de la más urgente a la menos.
    const pedido = d.pedidos.filter((p) => p.lead_id === l.id).sort((a, b) => ms(b.at) - ms(a.at))[0]
    const borradorCot = cots.find((c) => c.estado === 'borrador' && ahora - ms(c.created_at) > 2 * DIA)
    const citaPasada = citas.filter((c) => ms(c.fecha_hora) < ahora && ahora - ms(c.fecha_hora) < 30 * DIA).sort((a, b) => ms(b.fecha_hora) - ms(a.fecha_hora))[0]
    let regla: ReglaCierre | null = null
    if (pedido && !citaFutura && ms(pedido.at) > ahora - 45 * DIA) regla = 'pidio_persona'
    else if (l.stage === 'negociacion') regla = 'que_falta_firmar'
    else if (borradorCot) regla = 'enviar_cotizacion'
    else if (l.stage === 'videollamada' && citaPasada && !citaFutura) regla = 'resultado_videollamada'
    else if (l.stage === 'cotizado' || cots.some((c) => c.estado === 'enviada')) regla = 'reviso_cotizacion'
    else if (!citaFutura) regla = 'proponer_videollamada'
    if (!regla) continue
    // Las señales fuertes (pidió una persona, cotización sin enviar) entran siempre; el resto, si no tiene paso con fecha o está estancado.
    const fuerte = regla === 'pidio_persona' || regla === 'enviar_cotizacion' || regla === 'resultado_videollamada'
    if (!fuerte && !sinPaso && !estancado) continue

    const n = primerNombre(l.nombre)
    const hola = n === 'buen día' ? 'Hola' : `Hola ${n}`
    const proyecto = frasePorProyecto(l.servicio_detalle, l.service_type, l.familia)
    const fechaCita = citaPasada ? new Date(ms(citaPasada.fecha_hora) - 5 * 3600e3).toISOString().slice(0, 10).split('-').reverse().slice(0, 2).join('-') : ''
    const PASOS: Record<ReglaCierre, [string, string]> = {
      pidio_persona: ['Llamar hoy: pidió hablar con una persona y no hay una llamada ni una cita después', `${hola}, soy Byron de 321. Te debo una llamada por ${proyecto}: ¿te llamo hoy o mañana? Dime la hora que te quede mejor.`],
      enviar_cotizacion: [`Enviar la cotización ${borradorCot?.numero || ''} (está en borrador)`.trim(), `${hola}, soy Byron de 321. Ya tengo lista la cotización formal de ${proyecto}, con todo el detalle. ¿Te la envío por aquí? Si te sirve, la revisamos juntos en una videollamada de 20 minutos.`],
      resultado_videollamada: citaPasada?.estado === 'no_asistio'
        ? [`Reagendar: no se conectó a la videollamada del ${fechaCita}`, `${hola}, soy Byron de 321. El ${fechaCita} no alcanzamos a conectarnos para ver ${proyecto}. ¿Te parece si la hacemos esta semana? Dime qué día y hora te quedan bien.`]
        : [`Anotar el resultado de la videollamada del ${fechaCita} y acordar el siguiente paso`, `${hola}, gracias por la videollamada. ¿Cómo lo ven? Si quieres, te preparo el siguiente paso para ${proyecto}.`],
      que_falta_firmar: ['Preguntar qué le falta para firmar', `${hola}, soy Byron de 321. ¿Qué te falta para dar el siguiente paso con ${proyecto}? Si hay algo que ajustar, lo vemos juntos.`],
      reviso_cotizacion: ['Preguntar si revisó la cotización', `${hola}, ¿pudiste revisar la cotización de ${proyecto}? Cualquier duda la vemos en una llamada corta.`],
      proponer_videollamada: ['Proponer una videollamada', `${hola}, soy Byron de 321. Para avanzar con ${proyecto}, ¿te parece una videollamada de 20 minutos esta semana? Dime qué día y hora te quedan bien.`],
    }
    const ventanaAbierta = ms(l.ultimo_inbound_at) > ahora - DIA
    const v = valorDe(l, cots)
    const ultimoEnvio = d.envios.filter((e) => e.lead_id === l.id).sort((a, b) => ms(b.at) - ms(a.at))[0] || null
    const PRIO: Record<ReglaCierre, number> = { pidio_persona: 1, enviar_cotizacion: 2, que_falta_firmar: 3, resultado_videollamada: 4, reviso_cotizacion: 5, proponer_videollamada: 6 }
    filas.push({
      leadId: l.id, nombre: l.nombre || 'Sin nombre', telefono: l.telefono, etapa: l.stage, valor: v.valor, valorOrigen: v.origen,
      diasSinContacto: diasSin, ventanaAbierta, regla, paso: PASOS[regla][0], borrador: PASOS[regla][1],
      bloqueado: !ventanaAbierta && (d.whatsappBloqueado || ultimoEnvio?.estado === 'fallido'), ultimoEnvio, prioridad: PRIO[regla],
    })
  }
  return filas.sort((a, b) => a.prioridad - b.prioridad || (b.valor ?? 0) - (a.valor ?? 0))
}

/** Total de la campana: solo filas con valor de cotización o presupuesto (nunca estimado). */
export function resumenCierre(filas: FilaCierre[]) {
  const conValor = filas.filter((f) => f.valor != null)
  const total = conValor.reduce((s, f) => s + (f.valor || 0), 0)
  return { leads: filas.length, conValor: conValor.length, total, texto: `${filas.length} lead${filas.length === 1 ? '' : 's'} para cerrar hoy${conValor.length ? ` · ${usd(total)} en cotizaciones y presupuestos de ${conValor.length}` : ''}` }
}

// ───────── Llamadas de reactivación (Byron, 19-nov: «prepara leads grandes»; las plantillas están bloqueadas, Byron llama) ─────────

export interface PrecioCatalogo { codigo: string; nombre: string; etiqueta: string; regiones: Partial<Record<'sierra' | 'costa' | 'oriente', number>> | null; valor: number; mas_iva: boolean }
export interface LlamadaLead extends LeadCierre { created_at: string; metros_cuadrados: number | null; ubicacion_proyecto: string | null; tipo_proyecto?: string | null }
export interface ResultadoLlamada { lead_id: string; at: string; resultado: 'contesto' | 'interesado' | 'no' | 'volver'; volver?: string | null }
export interface FilaLlamada {
  leadId: string; nombre: string; telefono: string | null; etapa: string; pidio: string; valor: number | null; valorOrigen: string
  ultimoContacto: string | null; precio: { texto: string; codigo: string | null }; guion: [string, string, string]; ultimoResultado: ResultadoLlamada | null
}

const COSTA = /manta|monta[ñn]ita|ol[oó]n|salinas|playa|guayaquil|esmeraldas|santa elena|manab|ayangue|punta|canoa|atacames|machala|portoviejo|puerto l[oó]pez|bah[ií]a|gal[aá]pagos|santo domingo|quevedo|babahoyo|daule|samborond/i
const ORIENTE = /\btena\b|puyo|macas|\bcoca\b|lago agrio|zamora|\bmera\b|misahuall|archidona/i
const zonaDe = (u: string | null) => (u && ORIENTE.test(u) ? 'oriente' : u && COSTA.test(u) ? 'costa' : 'sierra') as 'sierra' | 'costa' | 'oriente'
const NOMBRE_ZONA = { sierra: 'Sierra', costa: 'Costa', oriente: 'Amazonía' }

/** Precio vigente del catálogo para lo que pidió (nunca el precio viejo que se le dio). Si no hay uno que corresponda, se dice. */
export function precioVigente(l: LlamadaLead, catalogo: PrecioCatalogo[]): { texto: string; codigo: string | null } {
  const pidio = `${l.servicio_detalle || ''} ${l.tipo_proyecto || ''}`.toLowerCase()
  const zona = zonaDe(l.ubicacion_proyecto)
  const cargo = l.familia === 'modular' || l.familia === 'turistico' || /contene|container|cargotect|caba[ñn]a|suite|glamping|modular/.test(pidio)
  if (cargo) {
    const m = Number(l.metros_cuadrados) || (/(\d{2,3}) ?m/.exec(pidio)?.[1] ? Number(/(\d{2,3}) ?m/.exec(pidio)![1]) : 60)
    const renta = /suite|airbnb|glamping|renta|hotel|hostal/.test(pidio) || l.familia === 'turistico'
    // Más de 130 m² no es un producto del catálogo: se arma por módulos en la llamada (no se inventa un total).
    if (m > 130) return { codigo: null, texto: `Proyecto de ${m} m²: no es un módulo del catálogo; el valor se arma por módulos en la llamada` }
    const local = /restaurant|local|cafeter|tienda|comercial/.test(pidio), oficina = /oficina|consultorio/.test(pidio)
    const codigo = local ? (m <= 45 ? 'CARGO_L30' : 'CARGO_L60_2X30') : oficina ? (m <= 45 ? 'CARGO_O30' : 'CARGO_O60')
      : m <= 45 ? (renta ? 'CARGO_M30_SUITE' : 'CARGO_C30_1D') : m <= 75 ? (renta ? 'CARGO_S60_2D' : 'CARGO_C60_2D') : m <= 105 ? 'CARGO_C90_3D' : 'CARGO_C120_3D'
    const f = catalogo.find((x) => x.codigo === codigo)
    const v = f?.regiones?.[zona]
    if (f && v) return { codigo, texto: `${f.nombre.replace('Cargotectura de lujo · ', '')} de lujo en la ${NOMBRE_ZONA[zona]}: ${usd(v)}${f.mas_iva ? ' + IVA' : ''}` }
  }
  if (/remodel|ampliaci/.test(pidio)) { const f = catalogo.find((x) => x.codigo === 'REMODELACION'); if (f) return { codigo: f.codigo, texto: `Remodelación: ${f.etiqueta}` } }
  if (/casa|vivienda|construc|departament|edificio/.test(pidio) || l.familia === 'vivienda') { const f = catalogo.find((x) => x.codigo === 'CONSTRUCCION_LUJO'); if (f) return { codigo: f.codigo, texto: `Construcción llave en mano de lujo: ${f.etiqueta}` } }
  return { codigo: null, texto: 'Sin precio de catálogo para lo que pidió: el valor se arma en la llamada' }
}

export function armarLlamadas(d: { leads: LlamadaLead[]; cotizaciones: CotizacionCierre[]; catalogo: PrecioCatalogo[]; resultados: ResultadoLlamada[]; oferta?: string | null; ahora?: number }): FilaLlamada[] {
  const ahora = d.ahora ?? Date.now()
  const filas: FilaLlamada[] = []
  for (const l of d.leads) {
    if (l.no_contactar || l.es_prueba || l.familia === 'servicios_ia' || /cerrado/.test(l.stage)) continue
    if (l.created_at < '2026-04-01' || l.created_at >= '2026-11-01') continue
    const cots = d.cotizaciones.filter((c) => c.lead_id === l.id)
    const v = valorDe(l, cots)
    if (!((v.valor ?? 0) >= 30000 || ['cotizado', 'negociacion', 'videollamada'].includes(l.stage))) continue
    const ult = d.resultados.filter((r) => r.lead_id === l.id).sort((a, b) => ms(b.at) - ms(a.at))[0] || null
    // Ya se llamó: sale de la lista; vuelve solo si quedó «volver a llamar» y llegó la fecha, o si contestó sin decidir hace más de 7 días.
    if (ult) {
      if (ult.resultado === 'no' || ult.resultado === 'interesado') continue
      if (ult.resultado === 'volver' && ms(ult.volver) > ahora) continue
      if (ult.resultado === 'contesto' && ahora - ms(ult.at) < 7 * DIA) continue
    }
    const n = primerNombre(l.nombre)
    const proyecto = frasePorProyecto(l.servicio_detalle, l.service_type, l.familia)
    const precio = precioVigente(l, d.catalogo)
    const mes = new Date(ms(l.created_at) - 5 * 3600e3).toLocaleDateString('es-EC', { month: 'long', timeZone: 'UTC' })
    filas.push({
      leadId: l.id, nombre: l.nombre || 'Sin nombre', telefono: l.telefono, etapa: l.stage,
      pidio: [l.servicio_detalle, l.ubicacion_proyecto, l.metros_cuadrados ? `${l.metros_cuadrados} m²` : null].filter(Boolean).join(' · ') || 'Sin detalle',
      valor: v.valor, valorOrigen: v.origen, ultimoContacto: l.ultimo_inbound_at || l.ultimo_contacto,
      precio,
      guion: [
        `Hola${n === 'buen día' ? '' : ` ${n}`}, soy Byron Cujano, de 321. En ${mes} conversamos sobre ${proyecto}; te llamo para saber si sigue en pie.`,
        precio.codigo ? `Hoy el precio vigente es ${precio.texto}${d.oferta && precio.codigo.startsWith('CARGO') ? `, y ${d.oferta}` : ''}.` : 'Con tus datos de hoy te armo el valor actualizado.',
        '¿Tienes el terreno y para cuándo lo quieres? Si te sirve, agendamos 20 minutos esta semana para revisarlo con números.',
      ],
      ultimoResultado: ult,
    })
  }
  return filas.sort((a, b) => (b.valor ?? 0) - (a.valor ?? 0))
}
