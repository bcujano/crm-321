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
  const c = cots.filter((x) => x.total && x.total > 0).sort((a, b) => ms(b.updated_at) - ms(a.updated_at))[0]
  if (c) return { valor: Math.round(c.total!), origen: `Cotización ${c.numero} (${c.estado})` }
  if (Number(l.cotizacion_monto) > 0) return { valor: Math.round(Number(l.cotizacion_monto)), origen: `Monto de cotización en la ficha${l.cotizacion_numero ? ` (${l.cotizacion_numero})` : ''}` }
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
