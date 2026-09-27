// Lecturas del resto del CRM (regla R1 de Byron: todo resultado se interpreta solo).
//
// Misma regla dura que `lib/index-lectura.ts` y `lib/hoy-lectura.ts`, que son el modelo aprobado:
// **cada lectura es una cuenta sobre datos que el sistema ya tiene, lleva su fuente y dice para
// quién sirve. Ninguna la escribe un modelo de lenguaje. Si falta el dato, la lectura no aparece.**
//
// Criterio para no llenar la pantalla de ruido:
//   1. No repetir lo que ya dice la tarjeta de arriba; decir qué significa y qué conviene hacer.
//   2. No repetir lo que ya dice Hoy. Cada pantalla interpreta lo que se decide EN esa pantalla:
//      Pipeline habla del embudo, Leads de la calidad del dato, Seguimientos de la cobertura.
//   3. Un porcentaje nunca va solo: siempre con el número absoluto al lado (lección del Index:
//      «Pacto +70 %» era pasar de 2 a 3 dólares).
//   4. Umbrales mínimos antes de concluir, para no sacar conclusiones de 2 filas.

import type { Lectura } from './hoy-lectura'
import { SOURCE_LABELS, type Lead } from '@/types'

export type { Lectura }

const usd = (n: number) => '$' + Math.round(n).toLocaleString('es-EC')
/** «1 lead» / «3 leads». Lo hace la prueba con datos reales: salía «1 llevan más de 7 días». */
const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`
/** El origen se muestra con la misma etiqueta que el resto del CRM, no con el valor del enum. */
const origen = (v: unknown) => SOURCE_LABELS[String(v) as keyof typeof SOURCE_LABELS] || String(v || 'sin origen')
const pct = (parte: number, total: number) => (total > 0 ? (parte / total) * 100 : 0)
const dias = (desde: string | null | undefined) =>
  desde ? Math.floor((Date.now() - new Date(desde).getTime()) / 86400000) : null
const horas = (desde: string | null | undefined) =>
  desde ? Math.floor((Date.now() - new Date(desde).getTime()) / 3600000) : null

function mediana(xs: number[]) {
  if (!xs.length) return 0
  const o = [...xs].sort((a, b) => a - b)
  const m = Math.floor(o.length / 2)
  return o.length % 2 ? o[m] : (o[m - 1] + o[m]) / 2
}

const ABIERTAS: Lead['stage'][] = ['nuevo', 'contactado', 'calificado', 'cotizado', 'videollamada', 'negociacion']
const ETIQUETA_ETAPA: Record<string, string> = {
  nuevo: 'Nuevo', contactado: 'Contactado', calificado: 'Calificado', cotizado: 'Cotizado',
  videollamada: 'Videollamada', negociacion: 'Negociación',
  cerrado_ganado: 'Cerrado ganado', cerrado_perdido: 'Cerrado perdido',
}

// ─────────────────────────────────────────────────────────────────────────────
// PIPELINE · el embudo: dónde se atasca y cuánta plata hay a un paso de cerrar
// ─────────────────────────────────────────────────────────────────────────────
export function lecturaPipeline(leads: Lead[]): Lectura[] {
  const c: Lectura[] = []
  const abiertos = leads.filter((l) => (ABIERTAS as string[]).includes(String(l.stage)))
  if (abiertos.length < 5) return c

  // 1. La etapa donde se acumula el trabajo, con la antigüedad de lo acumulado.
  const porEtapa: Record<string, Lead[]> = {}
  for (const l of abiertos) (porEtapa[String(l.stage)] ||= []).push(l)
  const orden = Object.entries(porEtapa).sort((a, b) => b[1].length - a[1].length)
  const [etapaTope, enTope] = orden[0]
  const antiguedad = mediana(enTope.map((l) => dias(l.updated_at) ?? 0))
  c.push({
    titulo: `El embudo se acumula en «${ETIQUETA_ETAPA[etapaTope] || etapaTope}»`,
    texto:
      `${enTope.length} de ${abiertos.length} leads abiertos (${pct(enTope.length, abiertos.length).toFixed(0)} %) están en esa etapa, ` +
      `y la mitad lleva más de ${antiguedad} día(s) sin movimiento. ` +
      (etapaTope === 'nuevo'
        ? `Con la mayoría en «Nuevo», el cuello de botella es el primer contacto, no el cierre: sumar más publicidad ahora solo agranda la pila.`
        : `Es la etapa donde conviene mirar qué falta para pasar al siguiente paso: una etapa llena y quieta es trabajo empezado que no avanza.`),
    fuente: 'CRM 321 · etapa y fecha de última actualización de los leads abiertos',
    tono: 'alerta',
    para: 'Gerencia comercial, al repartir el trabajo de la semana',
  })

  // 2. Lo que está a un paso de cerrar. Es la plata más probable del mes.
  const filo = abiertos.filter((l) => l.stage === 'negociacion' || l.stage === 'videollamada')
  if (filo.length) {
    const plata = filo.reduce((s, l) => s + (Number(l.presupuesto_estimado) || 0), 0)
    const quietos = filo.filter((l) => (dias(l.updated_at) ?? 0) > 7)
    c.push({
      titulo: 'Lo que está a un paso de cerrarse',
      texto:
        `${plural(filo.length, 'lead', 'leads')} en videollamada o negociación suman ${usd(plata)}. ` +
        (quietos.length
          ? `De esos, ${plural(quietos.length, 'lleva', 'llevan')} más de 7 días sin movimiento: es la plata más cerca de entrar, porque ya hizo todo el recorrido. Una llamada ahí vale más que diez leads nuevos.`
          : `Todos tuvieron movimiento en la última semana, que es como debe estar esta parte del embudo.`),
      fuente: 'CRM 321 · leads en etapa videollamada y negociación',
      tono: quietos.length ? 'alerta' : 'oportunidad',
      para: 'Quien cierra: Byron o la gerencia comercial',
    })
  }

  // 3. ¿El pipeline es una previsión creíble o una lista de intenciones?
  const conMonto = abiertos.filter((l) => Number(l.presupuesto_estimado) > 0)
  const total = conMonto.reduce((s, l) => s + Number(l.presupuesto_estimado), 0)
  const avanzado = conMonto
    .filter((l) => ['cotizado', 'videollamada', 'negociacion'].includes(String(l.stage)))
    .reduce((s, l) => s + Number(l.presupuesto_estimado), 0)
  if (total > 0) {
    const share = pct(avanzado, total)
    c.push({
      titulo: 'Cuánto del pipeline es previsión de verdad',
      texto:
        `Del ${usd(total)} abierto, ${usd(avanzado)} (${share.toFixed(0)} %) está en etapas donde ya hubo cotización o reunión. ` +
        (share < 30
          ? `El resto son leads que todavía no conocen un precio: sumarlo al pronóstico del mes es prometer ingresos que aún no existen.`
          : `Es una proporción sana: la mayor parte del dinero del pipeline ya pasó por un precio.`) +
        ` Los ${abiertos.length - conMonto.length} lead(s) sin presupuesto no entran en esta cuenta.`,
      fuente: 'CRM 321 · presupuesto estimado por etapa',
      tono: share < 30 ? 'alerta' : 'dato',
      para: 'Dirección, al proyectar el mes',
    })
  }

  // 4. Por qué se pierden. Solo cuando hay motivos escritos, que es lo que hace útil la lectura.
  const perdidos = leads.filter((l) => l.stage === 'cerrado_perdido')
  const conMotivo = perdidos.filter((l) => l.motivo_perdida && String(l.motivo_perdida).trim())
  if (perdidos.length >= 5) {
    if (conMotivo.length >= 3) {
      const cuenta: Record<string, number> = {}
      for (const p of conMotivo) {
        const k = String(p.motivo_perdida).trim().toLowerCase().slice(0, 40)
        cuenta[k] = (cuenta[k] || 0) + 1
      }
      const [motivo, n] = Object.entries(cuenta).sort((a, b) => b[1] - a[1])[0]
      c.push({
        titulo: 'La razón por la que más se pierde',
        texto:
          `De ${conMotivo.length} leads perdidos con motivo escrito, ${n} dicen «${motivo}». ` +
          `Ese es el argumento que hay que resolver en la oferta o en el guion, no en el siguiente lead.`,
        fuente: 'CRM 321 · campo motivo_perdida de los leads cerrado_perdido',
        tono: 'dato',
        para: 'Dirección y marketing, al ajustar la oferta',
      })
    } else {
      c.push({
        titulo: 'Se pierde sin registrar por qué',
        texto:
          `${perdidos.length} leads están marcados como perdidos y solo ${conMotivo.length} tienen el motivo escrito. ` +
          `Sin ese dato no se puede saber si el problema es el precio, el plazo o el producto, y es el dato más barato de llenar: una línea al cerrar.`,
        fuente: 'CRM 321 · campo motivo_perdida de los leads cerrado_perdido',
        tono: 'alerta',
        para: 'Los agentes, al marcar un lead como perdido',
      })
    }
  }

  return c
}

// ─────────────────────────────────────────────────────────────────────────────
// LEADS · la calidad del dato: un lead que no se puede trabajar no es un lead
// ─────────────────────────────────────────────────────────────────────────────
export function lecturaLeads(leads: Lead[]): Lectura[] {
  const c: Lectura[] = []
  if (leads.length < 5) return c
  const abiertos = leads.filter((l) => (ABIERTAS as string[]).includes(String(l.stage)))

  // 1. Sin teléfono no hay WhatsApp ni llamada: el lead está muerto aunque figure abierto.
  const sinTelefono = abiertos.filter((l) => !l.telefono || !String(l.telefono).trim())
  if (sinTelefono.length) {
    c.push({
      titulo: 'Leads abiertos con los que no se puede hablar',
      texto:
        `${sinTelefono.length} de ${abiertos.length} leads abiertos (${pct(sinTelefono.length, abiertos.length).toFixed(0)} %) no tienen teléfono. ` +
        `Ni el agente de WhatsApp ni los seguimientos automáticos ni la llamada con IA pueden tocarlos: ocupan sitio en el embudo y en las métricas sin poder avanzar. ` +
        `O se consigue el número o se cierran para que el pipeline diga la verdad.`,
      fuente: 'CRM 321 · campo telefono de los leads abiertos',
      tono: 'alerta',
      para: 'Quien capta: revisar el formulario o el anuncio de donde vinieron',
    })
  }

  // 2. Sin dueño nadie los mueve.
  const sinAgente = abiertos.filter((l) => !l.agent_id)
  if (sinAgente.length) {
    c.push({
      titulo: 'Leads abiertos sin dueño',
      texto:
        `${plural(sinAgente.length, 'lead abierto no tiene', 'leads abiertos no tienen')} agente asignado. ` +
        `Un lead sin dueño no aparece en la lista de nadie, así que en la práctica no lo trabaja nadie, y además no cuenta en el reporte de ningún agente.`,
      fuente: 'CRM 321 · campo agent_id de los leads abiertos',
      tono: 'alerta',
      para: 'Gerencia comercial, para asignarlos hoy',
    })
  }

  // 3. Los que nunca se contactaron. Distinto de «sin movimiento»: a estos nunca se les habló.
  const nuncaContactados = abiertos.filter((l) => !l.ultimo_contacto)
  if (nuncaContactados.length) {
    const viejo = Math.max(...nuncaContactados.map((l) => dias(l.created_at) ?? 0))
    c.push({
      titulo: 'Leads que nunca recibieron un primer contacto',
      texto:
        `${plural(nuncaContactados.length, 'lead abierto no registra', 'leads abiertos no registran')} ningún contacto, y el más antiguo entró hace ${viejo} días. ` +
        `Es el peor gasto posible: se pagó por traerlos y nunca se les habló. La probabilidad de respuesta cae muchísimo después del primer día.`,
      fuente: 'CRM 321 · campo ultimo_contacto de los leads abiertos',
      tono: 'alerta',
      para: 'El agente asignado, hoy mismo',
    })
  }

  // 4. El origen que más entra no suele ser el que más cierra. Aquí se ve la diferencia.
  const ganados = leads.filter((l) => l.stage === 'cerrado_ganado')
  if (ganados.length >= 3) {
    const cuenta = (xs: Lead[]) => {
      const m: Record<string, number> = {}
      for (const x of xs) m[String(x.source || 'sin origen')] = (m[String(x.source || 'sin origen')] || 0) + 1
      return Object.entries(m).sort((a, b) => b[1] - a[1])
    }
    const [origenEntra, nEntra] = cuenta(leads)[0]
    const [origenGana, nGana] = cuenta(ganados)[0]
    if (origenEntra !== origenGana) {
      c.push({
        titulo: 'El canal que más entra no es el que más cierra',
        texto:
          `«${origen(origenEntra)}» trae la mayoría de los leads (${nEntra} de ${leads.length}), pero de los ${ganados.length} ganados, ${nGana} salieron de «${origen(origenGana)}». ` +
          `Repartir el presupuesto por cantidad de leads castiga al canal que realmente vende.`,
        fuente: 'CRM 321 · campo source de todos los leads y de los cerrado_ganado',
        tono: 'oportunidad',
        para: 'Marketing, al repartir el presupuesto del mes',
      })
    }
  }

  // 5. Temperatura sin sustento: calificado caliente pero sin un solo contacto.
  const calienteSinNada = abiertos.filter((l) => l.temperature === 'caliente' && !l.ultimo_contacto)
  if (calienteSinNada.length >= 2) {
    c.push({
      titulo: 'Calientes que nadie ha tocado',
      texto:
        `${plural(calienteSinNada.length, 'lead está calificado', 'leads están calificados')} como caliente y sin ningún contacto registrado. ` +
        `La temperatura la calcula el CRM con lo que el lead pidió, así que esto no es un error de dato: es una oportunidad sin atender.`,
      fuente: 'CRM 321 · temperatura calculada y campo ultimo_contacto',
      tono: 'oportunidad',
      para: 'Quien esté libre ahora mismo',
    })
  }

  return c
}

// ─────────────────────────────────────────────────────────────────────────────
// SEGUIMIENTOS · cobertura y cumplimiento de la promesa automática
// ─────────────────────────────────────────────────────────────────────────────
export function lecturaSeguimientos(leads: Lead[], pendientes: any[]): Lectura[] {
  const c: Lectura[] = []
  const abiertos = leads.filter((l) => (ABIERTAS as string[]).includes(String(l.stage)))

  // 1. Atrasados: el sistema prometió un mensaje y no salió.
  const ahora = Date.now()
  const atrasados = (pendientes || []).filter((f) => new Date(f.scheduled_at).getTime() < ahora)
  if (atrasados.length) {
    const masViejo = Math.max(...atrasados.map((f) => dias(f.scheduled_at) ?? 0))
    c.push({
      titulo: 'Seguimientos que ya debían haber salido',
      texto:
        `${plural(atrasados.length, 'mensaje tiene', 'mensajes tienen')} fecha pasada y sigue pendiente; el más atrasado lleva ${masViejo} días. ` +
        `El seguimiento automático corre cada 2 minutos entre 8 y 20 h, así que si algo sigue aquí es porque falló el envío o el lead quedó fuera de la ventana de WhatsApp, no porque no le haya tocado el turno.`,
      fuente: 'CRM 321 · tabla de seguimientos programados, campo scheduled_at',
      tono: 'alerta',
      para: 'Dirección, antes de asumir que el seguimiento está corriendo',
    })
  }

  // 2. Cobertura: de los leads abiertos que sí se pueden contactar, cuántos tienen algo programado.
  const contactables = abiertos.filter((l) => l.telefono && String(l.telefono).trim())
  if (contactables.length >= 5) {
    const conPendiente = new Set((pendientes || []).map((f) => f.lead_id))
    const sinNada = contactables.filter((l) => !conPendiente.has(l.id) && !l.secuencia_activa)
    if (sinNada.length) {
      c.push({
        titulo: 'Leads abiertos sin ningún seguimiento programado',
        texto:
          `${sinNada.length} de ${contactables.length} leads abiertos con teléfono (${pct(sinNada.length, contactables.length).toFixed(0)} %) no tienen secuencia activa ni un mensaje pendiente. ` +
          `Para ellos el CRM no va a hacer nada solo: dependen de que alguien se acuerde. Ahí es donde se cae la conversión.`,
        fuente: 'CRM 321 · secuencia_activa de los leads y seguimientos pendientes',
        tono: 'alerta',
        para: 'Gerencia comercial, activando la secuencia que corresponda',
      })
    }
  }

  // 3. La ventana de 24 h de WhatsApp decide si se puede escribir libre o con plantilla.
  const conInbound = abiertos.filter((l) => l.ultimo_inbound_at)
  if (conInbound.length >= 3) {
    const dentro = conInbound.filter((l) => (horas(l.ultimo_inbound_at) ?? 9999) <= 24)
    c.push({
      titulo: 'A quién se le puede escribir libre ahora mismo',
      texto:
        dentro.length === 0
          ? `Ninguno de los ${conInbound.length} leads que han escrito alguna vez está dentro de la ventana de 24 h de WhatsApp. ` +
            `Hoy hay que escribirles con una plantilla aprobada por Meta: un mensaje libre no les va a llegar. ` +
            `Para poder conversar libre, primero hay que lograr que el lead escriba.`
          : `${dentro.length} de ${conInbound.length} leads que han escrito alguna vez están dentro de la ventana de 24 h de WhatsApp. ` +
            `A esos se les puede mandar un mensaje normal; a los demás, Meta solo permite una plantilla aprobada. ` +
            `Es la razón por la que un mensaje sale distinto según el lead, y no un capricho del sistema.`,
      fuente: 'CRM 321 · último mensaje entrante de cada lead (ventana de 24 h de Meta)',
      tono: dentro.length ? 'oportunidad' : 'dato',
      para: 'Quien vaya a escribir manualmente',
    })
  }

  // 4. Concentración: muchos mensajes al mismo lead cansa y quema el número.
  if ((pendientes || []).length >= 5) {
    const porLead: Record<string, number> = {}
    for (const f of pendientes) porLead[f.lead_id] = (porLead[f.lead_id] || 0) + 1
    const repetidos = Object.values(porLead).filter((n) => n >= 3).length
    if (repetidos) {
      c.push({
        titulo: 'Varios mensajes encima al mismo lead',
        texto:
          `${plural(repetidos, 'lead tiene', 'leads tienen')} 3 o más seguimientos pendientes a la vez. ` +
          `Acumular mensajes al mismo número es lo que hace que un cliente bloquee el WhatsApp de la empresa, y Meta castiga la calidad del número cuando eso pasa.`,
        fuente: 'CRM 321 · seguimientos pendientes agrupados por lead',
        tono: 'alerta',
        para: 'Gerencia comercial, depurando la cola',
      })
    }
  }

  return c
}

// ─────────────────────────────────────────────────────────────────────────────
// AGENDA · lo que la agenda dice del mes que viene
// ─────────────────────────────────────────────────────────────────────────────
export function lecturaAgenda(citas: any[]): Lectura[] {
  const c: Lectura[] = []
  if (!citas?.length) return c
  const ahora = Date.now()
  const futuras = citas.filter((x) => new Date(x.fecha_hora).getTime() >= ahora && x.estado !== 'cancelada')
  const pasadas = citas.filter((x) => new Date(x.fecha_hora).getTime() < ahora)

  // 1. Agenda por delante: una semana vacía hoy es un mes flojo en 30 días.
  const sieteDias = futuras.filter((x) => new Date(x.fecha_hora).getTime() <= ahora + 7 * 86400000)
  c.push({
    titulo: 'Qué tan llena está la semana',
    texto:
      (futuras.length === 0
        ? `No hay ninguna cita futura en la agenda. `
        : `Hay ${plural(sieteDias.length, 'cita', 'citas')} en los próximos 7 días y ${futuras.length} en total por delante. `) +
      (sieteDias.length === 0
        ? `Una semana sin citas hoy se paga en 30 o 60 días, que es lo que tarda un lead en cerrar: el momento de llenarla es ahora, no cuando falte la venta.`
        : `La agenda es el indicador más temprano que existe de las ventas del mes que viene: se mira antes que el pipeline.`),
    fuente: 'CRM 321 · citas con fecha futura y estado distinto de cancelada',
    tono: sieteDias.length === 0 ? 'alerta' : 'dato',
    para: 'Dirección y gerencia comercial',
  })

  // 2. Citas pasadas sin cerrar: el dato del CRM deja de ser confiable.
  const colgadas = pasadas.filter((x) => x.estado !== 'completada' && x.estado !== 'cancelada' && x.estado !== 'no_asistio')
  if (colgadas.length) {
    c.push({
      titulo: 'Citas pasadas que nadie cerró',
      texto:
        `${plural(colgadas.length, 'cita ya ocurrió y sigue', 'citas ya ocurrieron y siguen')} sin marcarse como realizada, cancelada o sin asistencia. ` +
        `Mientras estén así no se puede saber cuántas reuniones se convierten en venta, que es la métrica que dice si el problema está en la reunión o en la oferta.`,
      fuente: 'CRM 321 · citas con fecha pasada y estado pendiente',
      tono: 'alerta',
      para: 'El agente que atendió cada cita',
    })
  }

  // 3. Asistencia real: solo con base suficiente.
  const cerradas = pasadas.filter((x) => ['completada', 'cancelada', 'no_asistio'].includes(String(x.estado)))
  if (cerradas.length >= 5) {
    const hechas = cerradas.filter((x) => x.estado === 'completada').length
    const tasa = pct(hechas, cerradas.length)
    c.push({
      titulo: 'Cuántas citas se concretan',
      texto:
        `De ${cerradas.length} citas ya resueltas, ${hechas} se realizaron (${tasa.toFixed(0)} %). ` +
        (tasa < 60
          ? `Perder más de 4 de cada 10 reuniones agendadas suele ser recordatorio tardío o cita puesta muy lejos en el tiempo: el recordatorio de 24 h existe justo para esto.`
          : `Es una asistencia sana; el trabajo está en llenar más agenda, no en rescatar citas.`),
      fuente: 'CRM 321 · estado de las citas ya resueltas',
      tono: tasa < 60 ? 'alerta' : 'oportunidad',
      para: 'Gerencia comercial',
    })
  }

  // 4. Citas sin lead: no alimentan el pipeline ni el reporte de nadie.
  const sinLead = citas.filter((x) => !x.lead_id)
  if (sinLead.length) {
    c.push({
      titulo: 'Citas que no están atadas a un lead',
      texto:
        `${plural(sinLead.length, 'cita no tiene', 'citas no tienen')} lead asociado. ` +
        `No mueven etapa, no cuentan como actividad y no aparecen en el reporte del agente: la reunión ocurre pero el CRM no se entera.`,
      fuente: 'CRM 321 · campo lead_id de las citas',
      tono: 'dato',
      para: 'Quien agenda',
    })
  }

  return c
}

// ─────────────────────────────────────────────────────────────────────────────
// REPORTES · leer el informe, no solo mostrarlo
// ─────────────────────────────────────────────────────────────────────────────
export function lecturaReportes(report: any, periodo: string): Lectura[] {
  const c: Lectura[] = []
  if (!report?.totals) return c
  const t = report.totals
  const agentes = (report.agents || []).filter((a: any) => (a.leads || 0) > 0)

  // 1. Ingresos en cero con cierres hechos = el dato no se está llenando (bug conocido).
  const cerrados = agentes.reduce((s: number, a: any) => s + (a.cerrados || 0), 0)
  if (cerrados > 0 && (t.revenue || 0) === 0) {
    c.push({
      titulo: 'Hay cierres pero los ingresos salen en cero',
      texto:
        `El informe cuenta ${cerrados} lead(s) cerrados y ${usd(0)} de ingresos. No es que no se haya vendido: es que al cerrar no se llenó el monto. ` +
        `Sin ese dato ningún reporte de ingresos sirve, y es un campo que se llena una vez por venta.`,
      fuente: 'CRM 321 · monto_cerrado y fecha_cierre de los leads ganados',
      tono: 'alerta',
      para: 'Los agentes, al marcar una venta',
    })
  }

  // 2. Concentración del ingreso en una persona. Riesgo de operación, no mérito.
  if (agentes.length >= 2 && (t.revenue || 0) > 0) {
    const top = [...agentes].sort((a, b) => (b.revenue || 0) - (a.revenue || 0))[0]
    const share = pct(top.revenue || 0, t.revenue)
    if (share >= 60) {
      c.push({
        titulo: 'El ingreso depende de una sola persona',
        texto:
          `${top.nombre} hizo ${usd(top.revenue)} de ${usd(t.revenue)} (${share.toFixed(0)} %) en este período. ` +
          `Está bien como mérito y mal como estructura: si esa persona se enferma o se va, el mes se cae. Lo que hay que copiar es su proceso, no su esfuerzo.`,
        fuente: `CRM 321 · ingresos por agente, período ${periodo}`,
        tono: 'alerta',
        para: 'Dirección',
      })
    }
  }

  // 3. Diferencia de conversión entre agentes: ahí está el manual de ventas.
  const conBase = agentes.filter((a: any) => (a.cerrados || 0) >= 2)
  if (conBase.length >= 2) {
    const orden = [...conBase].sort((a, b) => (b.conversion || 0) - (a.conversion || 0))
    const mejor = orden[0], peor = orden[orden.length - 1]
    if ((mejor.conversion || 0) - (peor.conversion || 0) >= 15) {
      c.push({
        titulo: 'La misma cartera se convierte muy distinto según quién la trabaja',
        texto:
          `${mejor.nombre} cierra el ${Number(mejor.conversion).toFixed(0)} % y ${peor.nombre} el ${Number(peor.conversion).toFixed(0)} %, con leads que salen del mismo sitio. ` +
          `Una diferencia así no es suerte: es guion, tiempo de respuesta o insistencia. Vale más copiar lo que hace el primero que comprar más leads.`,
        fuente: `CRM 321 · conversión por agente (mínimo 2 cierres), período ${periodo}`,
        tono: 'oportunidad',
        para: 'Gerencia comercial',
      })
    }
  }

  // 4. El canal que más leads trae contra el que más ingresos deja.
  const fuentes = report.leadsBySource || []
  if (fuentes.length >= 2) {
    const top = [...fuentes].sort((a: any, b: any) => (b.count || 0) - (a.count || 0))[0]
    c.push({
      titulo: 'De dónde viene el volumen',
      texto:
        `«${origen(top.source)}» aportó ${top.count} de ${t.leads} leads (${pct(top.count, t.leads).toFixed(0)} %) en el período. ` +
        `El volumen por sí solo no dice nada hasta cruzarlo con los cierres: un canal barato que no cierra es más caro que uno caro que sí.`,
      fuente: `CRM 321 · leads por origen, período ${periodo}`,
      tono: 'dato',
      para: 'Marketing',
    })
  }

  // 5. Seguimientos contra leads: mide si la máquina de insistir está encendida.
  if ((t.leads || 0) >= 10) {
    const porLead = (t.seguimientos || 0) / t.leads
    c.push({
      titulo: 'Cuánto insiste el sistema por cada lead',
      texto:
        `${t.seguimientos || 0} seguimientos para ${t.leads} leads: ${porLead.toFixed(1)} por lead. ` +
        (porLead < 2
          ? `Cerrar toma entre 4 y 8 interacciones, así que menos de 2 seguimientos por lead deja la mayoría del trabajo sin hacer.`
          : `Va en línea con las 4 a 8 interacciones que toma cerrar en este negocio.`),
      fuente: `CRM 321 · seguimientos enviados y leads del período ${periodo}`,
      tono: porLead < 2 ? 'alerta' : 'dato',
      para: 'Dirección',
    })
  }

  return c
}

// ─────────────────────────────────────────────────────────────────────────────
// ADMIN AIRBNB · ocupación, margen y lo que arruina una reseña
// ─────────────────────────────────────────────────────────────────────────────
export function lecturaAirbnb(propiedades: any[], reservas: any[], tareas: any[], stats: any): Lectura[] {
  const c: Lectura[] = []
  if (!propiedades?.length) return c

  // 0. Dos reservas sobre la misma noche. Va primero porque invalida todo lo demás del mes.
  //    Lo destapó la prueba con datos reales del 2026-09-27: LP 103 tenía dos reservas encima y la
  //    ocupación del mes salía en 200 %. El cálculo ya está corregido (cuenta días, no noches
  //    sumadas), pero el solape no se tapa: se dice, porque es plata y reputación.
  if (stats && Number(stats.noches_solapadas) > 0) {
    c.push({
      titulo: 'Hay noches vendidas dos veces',
      texto:
        `${plural(Number(stats.noches_solapadas), 'noche de este mes tiene', 'noches de este mes tienen')} más de una reserva activa sobre la misma propiedad. ` +
        `O son reservas duplicadas o bloqueos cargados como reserva; en cualquier caso la ocupación y los ingresos del mes no se pueden leer hasta depurarlo, ` +
        `y si el solape es real, alguien llega y no tiene dónde quedarse.`,
      fuente: 'CRM 321 · reservas activas por día de cada propiedad administrada',
      tono: 'alerta',
      para: 'Quien administra, hoy',
    })
  }

  // 1. La ocupación, contra la referencia medida del país (no contra un deseo).
  //    Si hay solape, el porcentaje no se puede comparar con nada: se dice y no se da consejo sobre
  //    un número que todavía no es confiable. Recomendar tarifa sobre un dato sucio es peor que callar.
  if (stats && typeof stats.ocupacion_mes === 'number' && (reservas || []).length) {
    const o = stats.ocupacion_mes
    const sucio = Number(stats.noches_solapadas) > 0
    c.push({
      titulo: 'La ocupación, contra el mercado real',
      texto: sucio
        ? `El mes marca ${o.toFixed(0)} % de ocupación, pero con reservas solapadas ese porcentaje todavía no se puede comparar con nada: ` +
          `primero hay que depurar las reservas duplicadas y volver a mirarlo. La referencia, para cuando el dato esté limpio, es la medición del ` +
          `27-sep de 17 mercados turísticos del Ecuador: entre 13 % (Misahuallí) y 43 % (Cuenca), con Montañita en 23 %.`
        : `Este mes vas en ${o.toFixed(0)} % de ocupación. La medición del 27-sep de 17 mercados turísticos del Ecuador da entre ` +
        `13 % (Misahuallí) y 43 % (Cuenca), y Montañita 23 %. ` +
        (o >= 40
          ? `Estás en la parte alta del país: el margen de mejora está en la tarifa, no en llenar más noches.`
          : o >= 20
            ? `Estás en el rango normal del país. Subir de ahí se consigue con tarifa dinámica y mínimos de noches, no bajando el precio.`
            : `Estás por debajo del rango del país, así que conviene revisar precio, fotos y calendario antes de sumar propiedades.`),
      fuente: 'CRM 321 · reservas del mes · referencia AirDNA/AirROI medida el 2026-09-27',
      tono: sucio ? 'dato' : o >= 40 ? 'oportunidad' : o < 20 ? 'alerta' : 'dato',
      para: 'Dirección, al fijar tarifas',
    })
  }

  // 2. El margen real de la administración: comisión menos gastos.
  if (stats && (stats.comision_mes || stats.gastos_mes)) {
    const com = Number(stats.comision_mes) || 0
    const gas = Number(stats.gastos_mes) || 0
    c.push({
      titulo: 'Lo que deja de verdad administrar',
      texto:
        `Comisión de 321 este mes: ${usd(com)}. Gastos: ${usd(gas)}. Diferencia: ${usd(com - gas)}. ` +
        (com > 0 && gas > com
          ? `Los gastos se comen la comisión: este mes administrar cuesta plata en vez de darla. O se renegocia el porcentaje o se recorta el gasto operativo.`
          : `El negocio de administración es de margen fino: la comisión hay que mirarla siempre al lado del gasto, nunca sola.`),
      fuente: 'CRM 321 · comisión y gastos del mes de las propiedades administradas',
      tono: com > 0 && gas > com ? 'alerta' : 'dato',
      para: 'Dirección',
    })
  }

  // 3. Tareas vencidas: es lo que se convierte en reseña mala.
  const hoy = new Date().toISOString().slice(0, 10)
  const vencidas = (tareas || []).filter((t: any) => !t.completada && String(t.fecha_programada || '').slice(0, 10) < hoy)
  if (vencidas.length) {
    c.push({
      titulo: 'Tareas vencidas antes de la próxima entrada',
      texto:
        `${plural(vencidas.length, 'tarea tenía', 'tareas tenían')} fecha pasada y ${vencidas.length === 1 ? 'sigue' : 'siguen'} sin completar. ` +
        `En alquiler corto esto no es papeleo: una limpieza o un mantenimiento que no se hizo llega al huésped y se convierte en una reseña que baja la ocupación durante meses.`,
      fuente: 'CRM 321 · tareas de las propiedades administradas, fecha programada y estado',
      tono: 'alerta',
      para: 'Quien opera las propiedades',
    })
  }

  // 4. Calendarios sin sincronizar = sobreventa.
  const sinIcal = propiedades.filter((p: any) => !p.ical_url)
  if (sinIcal.length) {
    c.push({
      titulo: 'Propiedades con el calendario a mano',
      texto:
        `${sinIcal.length} de ${propiedades.length} propiedades no tienen enlace iCal configurado. ` +
        `Sin eso las reservas de las plataformas no entran solas y el riesgo real es vender dos veces la misma noche, que en Airbnb se penaliza.`,
      fuente: 'CRM 321 · campo ical_url de las propiedades administradas',
      tono: 'alerta',
      para: 'Quien administra',
    })
  }

  // 5. Cancelaciones: solo con base suficiente para que el porcentaje signifique algo.
  const total = (reservas || []).length
  if (total >= 5) {
    const canceladas = reservas.filter((r: any) => r.estado === 'cancelada').length
    if (canceladas) {
      c.push({
        titulo: 'Cuánto se cancela',
        texto:
          `${canceladas} de ${total} reservas están canceladas (${pct(canceladas, total).toFixed(0)} %). ` +
          `Ojo con leer esto como demanda perdida: los bloqueos de calendario que entran como reserva y luego se anulan inflan este número, y hay que separarlos antes de tomar una decisión de precio.`,
        fuente: 'CRM 321 · estado de las reservas cargadas',
        tono: 'dato',
        para: 'Dirección',
      })
    }
  }

  return c
}

// ─────────────────────────────────────────────────────────────────────────────
// CATÁLOGO 321 · una ficha incompleta no se puede vender ni anunciar
// ─────────────────────────────────────────────────────────────────────────────
export function lecturaCatalogo(products: any[]): Lectura[] {
  const c: Lectura[] = []
  if (!products?.length) return c
  const activos = products.filter((p) => p.activo !== false)

  // 1. Sin precio no hay anuncio ni cotización.
  const sinPrecio = products.filter(
    (p) => !Number(p.precio) && !Number(p.precio_desde) && !Number(p.precio_hasta),
  )
  if (sinPrecio.length) {
    c.push({
      titulo: 'Fichas sin precio',
      texto:
        `${sinPrecio.length} de ${products.length} productos no tienen precio ni rango. ` +
        `El agente de WhatsApp tiene prohibido inventar precios fuera de la ficha, así que cuando un cliente pregunta por uno de estos la conversación se detiene y hay que contestar a mano.`,
      fuente: 'CRM 321 · campos precio, precio_desde y precio_hasta del catálogo',
      tono: 'alerta',
      para: 'Quien carga el catálogo',
    })
  }

  // 2. Sin fotos el motor de contenido no puede producir la pieza.
  const fotos = (p: any) => (Array.isArray(p.galeria) ? p.galeria.length : 0)
  const sinFotos = activos.filter((p) => fotos(p) === 0)
  const pocasFotos = activos.filter((p) => fotos(p) > 0 && fotos(p) < 3)
  if (sinFotos.length || pocasFotos.length) {
    c.push({
      titulo: 'Fichas que el motor de contenido no puede publicar',
      texto:
        (sinFotos.length
          ? `${plural(sinFotos.length, 'producto activo no tiene', 'productos activos no tienen')} ninguna foto` +
            (pocasFotos.length ? `, y ${plural(pocasFotos.length, 'tiene', 'tienen')} menos de 3. ` : '. ')
          : `${plural(pocasFotos.length, 'producto activo tiene', 'productos activos tienen')} menos de 3 fotos. `) +
        `El paquete de lanzamiento automático (carrusel + historia, a 0 créditos) exige 3 fotos reales, y el sistema no inventa imágenes de producto. ` +
        `Subir fotos es lo único que falta para que esas fichas se publiquen solas.`,
      fuente: 'CRM 321 · galería de cada producto del catálogo',
      tono: 'oportunidad',
      para: 'Quien tenga las fotos',
    })
  }

  // 3. Qué ve el público de verdad.
  const inactivos = products.length - activos.length
  const destacados = activos.filter((p) => p.destacado).length
  c.push({
    titulo: 'Qué ve el público de este catálogo',
    texto:
      `${plural(activos.length, 'producto activo', 'productos activos')} de ${products.length}${inactivos ? ` (${inactivos} ocultos)` : ''}, y ${plural(destacados, 'marcado', 'marcados')} como destacado. ` +
      (activos.length <= 3
        ? `Con tan pocos productos visibles, el catálogo no sostiene una campaña: el anuncio lleva a una vitrina casi vacía y el visitante se va.`
        : `Los destacados son los que encabezan la vitrina pública, así que conviene que sean los que de verdad se quiere vender este mes.`),
    fuente: 'CRM 321 · campos activo y destacado del catálogo',
    tono: activos.length <= 3 ? 'alerta' : 'dato',
    para: 'Marketing y dirección',
  })

  // 4. Sin segmentación, Publicidad iA no puede usar la ficha.
  const sinSegmentacion = activos.filter((p) => !p.segmentacion_ads)
  if (sinSegmentacion.length) {
    c.push({
      titulo: 'Fichas que Publicidad iA no puede pautar',
      texto:
        `${plural(sinSegmentacion.length, 'producto activo no tiene', 'productos activos no tienen')} segmentación de anuncios guardada. ` +
        `Sin ella hay que definir el público a mano en cada campaña, que es justo el trabajo que el CRM ya puede hacer solo.`,
      fuente: 'CRM 321 · campo segmentacion_ads del catálogo',
      tono: 'dato',
      para: 'Marketing, antes de la próxima campaña',
    })
  }

  return c
}
