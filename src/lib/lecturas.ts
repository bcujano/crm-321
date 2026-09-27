// Lecturas de Ventas y Operación (regla R1 de Byron: todo resultado se interpreta solo).
//
// Byron revisó la primera versión el 2026-09-27 y puso tres condiciones que mandan sobre todo lo que
// se escriba aquí:
//
//   1. **No repetir lo que ya está en la pantalla.** Si el tablero ya muestra «90 en Nuevo», la
//      lectura no lo relata. Usa lo que NO se ve —la antigüedad, la proporción, la comparación— y
//      dice qué decisión sale de ahí.
//   2. **Decir para qué sirve el dato**: qué decisión permite tomar, qué ventaja o qué alerta es.
//   3. **Con qué cruzarlo.** Cada pantalla es una pieza; el valor aparece al juntarla con otra
//      (campo `cruzar`, con enlace directo a la herramienta que sigue).
//
// Y la regla de fondo, que no cambia: cada conclusión es una cuenta sobre datos que el sistema ya
// tiene y lleva su origen; **ninguna la escribe un modelo de lenguaje**, así que no puede inventar.
// Eso se cumple aquí, en el código, y ya no se le explica al usuario en pantalla: no se entendía.
//
// Escribir para el usuario, no para el desarrollador: «los leads sin teléfono», nunca «el campo
// telefono». Y ningún porcentaje va solo, siempre con el número al lado.

import type { Lectura } from './hoy-lectura'
import { SOURCE_LABELS, type Lead } from '@/types'
import { perfilDemanda } from './demanda'

export type { Lectura }

const usd = (n: number) => '$' + Math.round(n).toLocaleString('es-EC')
/** «1 lead» / «3 leads». Lo pidió la prueba con datos reales: salía «1 llevan más de 7 días». */
const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`
const pct = (parte: number, total: number) => (total > 0 ? (parte / total) * 100 : 0)
const dias = (desde: string | null | undefined) =>
  desde ? Math.floor((Date.now() - new Date(desde).getTime()) / 86400000) : null
const horas = (desde: string | null | undefined) =>
  desde ? Math.floor((Date.now() - new Date(desde).getTime()) / 3600000) : null
/** El origen se muestra con la etiqueta del CRM, no con el valor interno. */
const origen = (v: unknown) => SOURCE_LABELS[String(v) as keyof typeof SOURCE_LABELS] || String(v || 'sin origen')

function mediana(xs: number[]) {
  if (!xs.length) return 0
  const o = [...xs].sort((a, b) => a - b)
  const m = Math.floor(o.length / 2)
  return o.length % 2 ? o[m] : (o[m - 1] + o[m]) / 2
}

const ABIERTAS = ['nuevo', 'contactado', 'calificado', 'cotizado', 'videollamada', 'negociacion']
const ETIQUETA_ETAPA: Record<string, string> = {
  nuevo: 'Nuevo', contactado: 'Contactado', calificado: 'Calificado', cotizado: 'Cotizado',
  videollamada: 'Videollamada', negociacion: 'Negociación',
}

// ─────────────────────────────────────────────────────────────────────────────
// PIPELINE · el tablero ya dice cuántos y cuánto. Aquí: qué hacer con eso.
// ─────────────────────────────────────────────────────────────────────────────
export function lecturaPipeline(leads: Lead[]): Lectura[] {
  const c: Lectura[] = []
  const abiertos = leads.filter((l) => ABIERTAS.includes(String(l.stage)))
  if (abiertos.length < 5) return c

  const porEtapa: Record<string, Lead[]> = {}
  for (const l of abiertos) (porEtapa[String(l.stage)] ||= []).push(l)
  const [etapaTope, enTope] = Object.entries(porEtapa).sort((a, b) => b[1].length - a[1].length)[0]

  // 1. Dónde poner a la gente esta semana. El tablero muestra el reparto; esto dice qué significa.
  const antesDeCotizar = ['nuevo', 'contactado', 'calificado'].includes(etapaTope)
  c.push({
    titulo: antesDeCotizar
      ? 'Tu problema esta semana es conversar, no cerrar'
      : 'Tu problema esta semana es cerrar, no conseguir leads',
    texto: antesDeCotizar
      ? `El grueso del tablero está antes de la cotización, en «${ETIQUETA_ETAPA[etapaTope]}». Mientras siga así, más ` +
        `publicidad solo agranda la pila: lo que falta es conversación, no interesados. La decisión de la semana es poner ` +
        `gente a contactar lo que ya está adentro, y recién después subir pauta.`
      : `El grueso del tablero ya pasó por un precio y está esperando una decisión del cliente. Lo que falta no son leads: ` +
        `es quitar lo que frena el sí —plazo, forma de pago, garantía—. Ahí conviene meter tiempo de dirección, no de captación.`,
    fuente: 'Reparto de los leads abiertos entre las etapas del embudo',
    tono: 'dato',
    para: antesDeCotizar ? 'Gerencia comercial, al repartir la semana' : 'Byron, que es quien cierra',
    cruzar: antesDeCotizar
      ? { texto: 'Seguimientos, para activar la secuencia de los que están parados', href: '/follow-ups' }
      : { texto: 'Documentos, para sacar la propuesta que destraba el cierre', href: '/documentos' },
  })

  // 2. La antigüedad NO se ve en el tablero, y es la que dice si el embudo está vivo o es un archivo.
  const antiguedad = mediana(enTope.map((l) => dias(l.updated_at) ?? 0))
  const muertos = abiertos.filter((l) => (dias(l.updated_at) ?? 0) > 45)
  if (antiguedad >= 7 || muertos.length) {
    c.push({
      titulo: 'Parte de este tablero ya no es pipeline, es archivo',
      texto:
        `La mitad de lo que se acumula lleva más de ${antiguedad} días sin una sola actividad` +
        (muertos.length ? `, y ${plural(muertos.length, 'lead pasa', 'leads pasan')} de 45 días` : '') +
        `. Un embudo con leads viejos adentro miente en las dos direcciones: infla el pronóstico y esconde los pocos que ` +
        `sí están vivos. La decisión es incómoda pero simple: o se reactiva esta semana con una razón concreta, o se marca perdido.`,
      fuente: 'Días desde la última actividad de cada lead abierto',
      tono: 'alerta',
      para: 'El agente dueño de cada lead',
      cruzar: { texto: 'Leads, para filtrarlos y depurarlos de una vez', href: '/leads' },
    })
  }

  // 3. Qué parte de este dinero se puede prometer. El total se ve arriba; la calidad del total, no.
  const conMonto = abiertos.filter((l) => Number(l.presupuesto_estimado) > 0)
  const total = conMonto.reduce((s, l) => s + Number(l.presupuesto_estimado), 0)
  const avanzado = conMonto
    .filter((l) => ['cotizado', 'videollamada', 'negociacion'].includes(String(l.stage)))
    .reduce((s, l) => s + Number(l.presupuesto_estimado), 0)
  if (total > 0) {
    const share = pct(avanzado, total)
    c.push({
      titulo: share < 30 ? 'No prometas este pipeline en una reunión' : 'Este pipeline se puede defender',
      texto:
        `Solo ${usd(avanzado)} del total abierto viene de gente que ya vio un precio (el ${share.toFixed(0)} %). ` +
        (share < 30
          ? `El resto son intenciones: sirven para planificar trabajo, no ingresos. Si necesitas una cifra para el banco o ` +
            `para el mes, usa esa parte y no el total.`
          : `Es una base sana para proyectar el mes, porque la mayor parte del dinero ya pasó por una cotización.`) +
        (abiertos.length - conMonto.length > 0
          ? ` Ojo: ${plural(abiertos.length - conMonto.length, 'lead abierto no tiene', 'leads abiertos no tienen')} presupuesto y queda fuera de esta cuenta.`
          : ''),
      fuente: 'Presupuesto estimado de los leads abiertos, separando los que ya pasaron por cotización',
      tono: share < 30 ? 'alerta' : 'oportunidad',
      para: 'Dirección, al proyectar el mes',
      cruzar: { texto: 'Reportes, para ver cuánto de lo proyectado terminó cerrando', href: '/reportes' },
    })
  }

  // 4. Qué le estás vendiendo y a quién. Reescrita el 2026-09-27: la versión anterior promediaba el
  //    presupuesto de toda la cartera, y como casi toda viene de una campaña de container, repetía el
  //    precio del anuncio como si fuera «el cliente típico». Ahora se separa por producto y solo se da
  //    una cifra cuando esa familia tiene datos propios suficientes y limpios.
  const cartera = lecturaCartera(leads)
  if (cartera) c.push(cartera)

  // 5. Por qué se pierde: es lo único que dice qué cambiar en la oferta.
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
        titulo: 'Lo que más te tumba negocios',
        texto:
          `«${motivo}» aparece en ${n} de los ${conMotivo.length} cierres perdidos que sí anotaron el motivo. Eso no se ` +
          `arregla con el siguiente lead: se arregla en la oferta, en el guion o en el precio. Es el cambio con más ` +
          `retorno que puedes hacer este mes.`,
        fuente: 'Motivo escrito al marcar un lead como perdido',
        tono: 'dato',
        para: 'Dirección, al ajustar la oferta',
        cruzar: { texto: 'Estudio ACM, para ver si el precio va con el mercado de esa zona', href: '/mercado/acm' },
      })
    } else {
      c.push({
        titulo: 'Estás perdiendo negocios sin saber por qué',
        texto:
          `De ${perdidos.length} negocios perdidos, solo ${conMotivo.length} tienen anotado el motivo. Sin eso no hay forma ` +
          `de saber si el problema es el precio, el plazo o el producto, y el mes que viene se repite igual. Es una línea ` +
          `al cerrar el lead: el dato más barato del CRM.`,
        fuente: 'Leads cerrados como perdidos, con y sin motivo anotado',
        tono: 'alerta',
        para: 'Los agentes, al dar un lead por perdido',
      })
    }
  }

  return c
}

// ─────────────────────────────────────────────────────────────────────────────
// LEADS · la lista ya está a la vista. Aquí: cuáles no se pueden trabajar y qué hacer.
// ─────────────────────────────────────────────────────────────────────────────
export function lecturaLeads(leads: Lead[]): Lectura[] {
  const c: Lectura[] = []
  if (leads.length < 5) return c
  const abiertos = leads.filter((l) => ABIERTAS.includes(String(l.stage)))

  // 1. Sin teléfono el lead no existe para ninguna automatización.
  const sinTelefono = abiertos.filter((l) => !l.telefono || !String(l.telefono).trim())
  if (sinTelefono.length) {
    c.push({
      titulo: 'Hay leads que ninguna herramienta puede tocar',
      texto:
        `${plural(sinTelefono.length, 'lead abierto no tiene', 'leads abiertos no tienen')} teléfono. Ni el agente de ` +
        `WhatsApp, ni los seguimientos, ni la llamada con IA pueden trabajarlos: ocupan sitio en el embudo y bajan todas ` +
        `tus tasas sin poder avanzar. Decisión: conseguir el número o cerrarlos. Y si son muchos, el problema está antes, ` +
        `en el formulario o en el anuncio por donde entraron.`,
      fuente: 'Leads abiertos que no tienen ningún teléfono guardado',
      tono: 'alerta',
      para: 'Quien capta',
      cruzar: { texto: 'Publicidad iA, para revisar qué pide el formulario del anuncio', href: '/marketing/publicidad' },
    })
  }

  // 2. Sin dueño, nadie los trabaja.
  const sinAgente = abiertos.filter((l) => !l.agent_id)
  if (sinAgente.length) {
    c.push({
      titulo: 'Leads que no están en la lista de nadie',
      texto:
        `${plural(sinAgente.length, 'lead abierto no tiene', 'leads abiertos no tienen')} agente asignado. En la práctica ` +
        `eso es no trabajarlos: no le aparecen a nadie al abrir su pantalla y tampoco cuentan en el reporte de ningún ` +
        `agente, así que nadie responde por ellos. Asignarlos es el arreglo más rápido del día.`,
      fuente: 'Leads abiertos sin agente asignado',
      tono: 'alerta',
      para: 'Gerencia comercial',
      cruzar: { texto: 'Equipo y accesos, para repartirlos entre los agentes activos', href: '/settings' },
    })
  }

  // 3. Los que nunca se contactaron: es plata ya gastada.
  const nuncaContactados = abiertos.filter((l) => !l.ultimo_contacto)
  if (nuncaContactados.length) {
    const viejo = Math.max(...nuncaContactados.map((l) => dias(l.created_at) ?? 0))
    c.push({
      titulo: 'Pagaste por estos leads y nunca les hablaste',
      texto:
        `${plural(nuncaContactados.length, 'lead abierto no registra', 'leads abiertos no registran')} ni un contacto, y el ` +
        `más viejo entró hace ${viejo} días. La probabilidad de que contesten cae a la mitad pasado el primer día, así que ` +
        `esto es presupuesto de publicidad tirado. Si el equipo no da abasto, la salida no es contratar: es activarles hoy ` +
        `la secuencia automática.`,
      fuente: 'Leads abiertos que no tienen ninguna fecha de contacto',
      tono: 'alerta',
      para: 'El agente asignado, hoy',
      cruzar: { texto: 'Seguimientos, para que el sistema les escriba solo', href: '/follow-ups' },
    })
  }

  // 4. El canal que llena la lista no suele ser el que paga las cuentas.
  const ganados = leads.filter((l) => l.stage === 'cerrado_ganado')
  if (ganados.length >= 3) {
    const cuenta = (xs: Lead[]) => {
      const m: Record<string, number> = {}
      for (const x of xs) m[String(x.source || 'sin origen')] = (m[String(x.source || 'sin origen')] || 0) + 1
      return Object.entries(m).sort((a, b) => b[1] - a[1])
    }
    const [origenEntra] = cuenta(leads)[0]
    const [origenGana, nGana] = cuenta(ganados)[0]
    if (origenEntra !== origenGana) {
      c.push({
        titulo: 'Estás midiendo el canal equivocado',
        texto:
          `La lista se llena con «${origen(origenEntra)}», pero los negocios que se ganan vienen sobre todo de ` +
          `«${origen(origenGana)}» (${nGana} de ${ganados.length}). Repartir la pauta por cantidad de leads castiga ` +
          `justamente al canal que vende. Decisión: mover presupuesto al que cierra, aunque traiga menos gente.`,
        fuente: 'Origen de todos los leads comparado con el origen de los que se ganaron',
        tono: 'oportunidad',
        para: 'Marketing, al repartir el presupuesto del mes',
        cruzar: { texto: 'los cierres de cada canal, para ver cuál deja plata y no solo leads', href: '/cruce?c=canal-rentable' },
      })
    }
  }

  // 5. Calientes sin tocar: la oportunidad más cara de dejar pasar.
  const calienteSinNada = abiertos.filter((l) => l.temperature === 'caliente' && !l.ultimo_contacto)
  if (calienteSinNada.length >= 2) {
    c.push({
      titulo: 'Lo más fácil de vender está sin tocar',
      texto:
        `${plural(calienteSinNada.length, 'lead caliente no tiene', 'leads calientes no tienen')} ningún contacto. La ` +
        `temperatura no la puso nadie a dedo: sale de lo que el propio cliente pidió, de su presupuesto y de la urgencia ` +
        `que declaró. Son los que más rápido cierran y los que más rápido se van con otro.`,
      fuente: 'Leads calientes según necesidad y urgencia, sin ninguna fecha de contacto',
      tono: 'oportunidad',
      para: 'Quien esté libre ahora',
    })
  }

  return c
}

// ─────────────────────────────────────────────────────────────────────────────
// SEGUIMIENTOS · las columnas ya muestran la cola. Aquí: si la máquina cubre la cartera.
// ─────────────────────────────────────────────────────────────────────────────
export function lecturaSeguimientos(leads: Lead[], pendientes: any[]): Lectura[] {
  const c: Lectura[] = []
  const abiertos = leads.filter((l) => ABIERTAS.includes(String(l.stage)))
  const cola = pendientes || []

  // 1. Cobertura: lo que el sistema NO está cubriendo, que es lo que no se ve en esta pantalla.
  const contactables = abiertos.filter((l) => l.telefono && String(l.telefono).trim())
  if (contactables.length >= 5) {
    const conPendiente = new Set(cola.map((f) => f.lead_id))
    const sinNada = contactables.filter((l) => !conPendiente.has(l.id) && !l.secuencia_activa)
    if (sinNada.length) {
      c.push({
        titulo: 'El seguimiento cubre menos de lo que parece',
        texto:
          `Esta pantalla muestra la cola, pero fuera de ella ${plural(sinNada.length, 'lead abierto con teléfono no tiene', 'leads abiertos con teléfono no tienen')} ` +
          `nada programado: ni secuencia activa ni mensaje en espera. Para ellos el CRM no va a hacer absolutamente nada y ` +
          `dependen de que alguien se acuerde. Ahí es donde se cae la conversión, y se arregla activando la secuencia en bloque.`,
        fuente: 'Leads abiertos con teléfono, sin secuencia activa ni mensajes pendientes',
        tono: 'alerta',
        para: 'Gerencia comercial',
        cruzar: { texto: 'Leads, para elegir a quiénes activarles la secuencia', href: '/leads' },
      })
    }
  }

  // 2. La ventana de 24 h de WhatsApp: explica por qué un mensaje sale distinto según el lead.
  const conInbound = abiertos.filter((l) => l.ultimo_inbound_at)
  if (conInbound.length >= 3) {
    const dentro = conInbound.filter((l) => (horas(l.ultimo_inbound_at) ?? 9999) <= 24)
    c.push({
      titulo:
        dentro.length === 0
          ? 'Hoy solo puedes escribir con plantilla aprobada'
          : `Hay ${plural(dentro.length, 'lead al que puedes', 'leads a los que puedes')} escribir libre ahora`,
      texto:
        dentro.length === 0
          ? `Meta solo deja mandar un mensaje escrito a mano si el cliente te escribió en las últimas 24 horas, y ahora ` +
            `mismo nadie está en esa ventana. Todo lo que salga hoy tiene que ir con plantilla aprobada; un texto libre ` +
            `no llega. Si necesitas conversar de verdad con alguien, primero hay que darle un motivo para que escriba él.`
          : `Meta solo deja escribir a mano dentro de las 24 horas siguientes a que el cliente te escriba, y ese es el ` +
            `grupo que está adentro ahora mismo. Es la cola con más probabilidad de respuesta del día: lo que se haga con ` +
            `ellos hoy no se puede hacer igual mañana.`,
      fuente: 'Hora del último mensaje recibido de cada lead (regla de 24 horas de WhatsApp)',
      tono: dentro.length ? 'oportunidad' : 'dato',
      para: 'Quien vaya a escribir a mano',
    })
  }

  // 3. Atrasados: la promesa incumplida del sistema.
  const atrasados = cola.filter((f) => new Date(f.scheduled_at).getTime() < Date.now())
  if (atrasados.length) {
    const masViejo = Math.max(...atrasados.map((f) => dias(f.scheduled_at) ?? 0))
    c.push({
      titulo: 'El sistema prometió mensajes que no salieron',
      texto:
        `Hay mensajes con fecha vencida y el más viejo lleva ${masViejo} días esperando. El envío corre cada 2 minutos ` +
        `entre 8 y 20 h, así que si algo sigue ahí no es que no le haya tocado el turno: o falló el envío o el lead quedó ` +
        `fuera de la ventana de WhatsApp. Conviene mirarlo antes de asumir que el seguimiento funciona solo.`,
      fuente: 'Mensajes programados con fecha pasada que siguen pendientes',
      tono: 'alerta',
      para: 'Dirección',
      cruzar: { texto: 'Panel de Control, para ver si alguna automatización está caída', href: '/panel' },
    })
  }

  // 4. Concentración: quemar el número es un riesgo real de negocio.
  if (cola.length >= 5) {
    const porLead: Record<string, number> = {}
    for (const f of cola) porLead[f.lead_id] = (porLead[f.lead_id] || 0) + 1
    const repetidos = Object.values(porLead).filter((n) => n >= 3).length
    if (repetidos) {
      c.push({
        titulo: 'Riesgo de quemar el WhatsApp de la empresa',
        texto:
          `${plural(repetidos, 'lead tiene', 'leads tienen')} tres o más mensajes encima esperando salir. Amontonar ` +
          `mensajes al mismo número es lo que hace que un cliente bloquee, y Meta baja la calificación del número cuando ` +
          `eso pasa: si cae demasiado, se reduce cuántos mensajes puedes enviar al día. Conviene depurar la cola antes de ` +
          `que salgan.`,
        fuente: 'Mensajes pendientes agrupados por lead',
        tono: 'alerta',
        para: 'Gerencia comercial',
      })
    }
  }

  return c
}

// ─────────────────────────────────────────────────────────────────────────────
// AGENDA · el calendario ya está a la vista. Aquí: qué anticipa.
// ─────────────────────────────────────────────────────────────────────────────
export function lecturaAgenda(citas: any[]): Lectura[] {
  const c: Lectura[] = []
  if (!citas?.length) return c
  const ahora = Date.now()
  const futuras = citas.filter((x) => new Date(x.fecha_hora).getTime() >= ahora && x.estado !== 'cancelada')
  const pasadas = citas.filter((x) => new Date(x.fecha_hora).getTime() < ahora)
  const sieteDias = futuras.filter((x) => new Date(x.fecha_hora).getTime() <= ahora + 7 * 86400000)

  // 1. La agenda predice el mes que viene, no el de ahora.
  c.push({
    titulo: sieteDias.length === 0 ? 'Esta agenda anuncia un mes flojo en 60 días' : 'Esta agenda es tu previsión más temprana',
    texto:
      sieteDias.length === 0
        ? `Sin reuniones esta semana, y sabiendo que un cliente tarda entre uno y dos meses en decidir, el hueco no se nota ` +
          `hoy: se nota cuando ya no hay nada que facturar. Llenar agenda es lo único que arregla eso, y hay que hacerlo ` +
          `justo cuando parece que no hace falta.`
        : `Lo que está agendado esta semana es lo que se factura dentro de uno o dos meses, que es lo que tarda un cliente ` +
          `en decidir. Es el indicador que se mira antes que el pipeline: primero cae la agenda y después las ventas.`,
    fuente: 'Citas futuras no canceladas, y cuántas caen en los próximos 7 días',
    tono: sieteDias.length === 0 ? 'alerta' : 'dato',
    para: 'Dirección y gerencia comercial',
    cruzar: { texto: 'Pipeline, para ver a quién se le puede pedir una reunión', href: '/pipeline' },
  })

  // 2. Citas sin cerrar: rompen la única métrica que dice si el problema es la reunión o la oferta.
  const colgadas = pasadas.filter((x) => !['completada', 'cancelada', 'no_asistio'].includes(String(x.estado)))
  if (colgadas.length) {
    c.push({
      titulo: 'No puedes saber si tus reuniones sirven',
      texto:
        `${plural(colgadas.length, 'reunión ya pasó y sigue', 'reuniones ya pasaron y siguen')} sin marcar como realizada, ` +
        `cancelada o sin asistencia. Mientras estén así no hay forma de calcular cuántas reuniones terminan en venta, que ` +
        `es el número que separa dos problemas muy distintos: que no te compren, o que ni siquiera lleguen. Son dos clics.`,
      fuente: 'Citas con fecha pasada que siguen en estado pendiente',
      tono: 'alerta',
      para: 'El agente que atendió cada cita',
    })
  }

  // 3. Asistencia: solo con base suficiente para que signifique algo.
  const cerradas = pasadas.filter((x) => ['completada', 'cancelada', 'no_asistio'].includes(String(x.estado)))
  if (cerradas.length >= 5) {
    const hechas = cerradas.filter((x) => x.estado === 'completada').length
    const tasa = pct(hechas, cerradas.length)
    c.push({
      titulo: tasa < 60 ? 'Se te caen demasiadas reuniones' : 'Las reuniones que agendas se sostienen',
      texto:
        tasa < 60
          ? `Solo ${hechas} de ${cerradas.length} reuniones resueltas llegaron a hacerse (${tasa.toFixed(0)} %). Cuando ` +
            `pasa esto casi siempre es una de dos: la cita se puso muy lejos en el tiempo, o el recordatorio llegó tarde. ` +
            `El recordatorio automático de 24 h existe para esto y conviene revisar que esté encendido.`
          : `${hechas} de ${cerradas.length} reuniones resueltas se hicieron (${tasa.toFixed(0)} %). Con esa asistencia el ` +
            `trabajo no está en rescatar citas sino en agendar más: cada reunión que entra tiene buena probabilidad de ocurrir.`,
      fuente: 'Citas ya resueltas, separando realizadas de canceladas y sin asistencia',
      tono: tasa < 60 ? 'alerta' : 'oportunidad',
      para: 'Gerencia comercial',
      cruzar: tasa < 60 ? { texto: 'Panel de Control, para revisar el recordatorio de 24 h', href: '/panel' } : undefined,
    })
  }

  // 4. Citas sin lead: la reunión ocurre y el CRM no se entera.
  const sinLead = citas.filter((x) => !x.lead_id)
  if (sinLead.length) {
    c.push({
      titulo: 'Hay reuniones que el CRM no cuenta',
      texto:
        `${plural(sinLead.length, 'cita no está atada', 'citas no están atadas')} a ningún lead. No mueven la etapa de ` +
        `nadie, no cuentan como actividad y no aparecen en el reporte del agente: el trabajo se hace pero no se ve, y ` +
        `después el reporte parece decir que ese agente no hizo nada.`,
      fuente: 'Citas que no tienen un lead asociado',
      tono: 'dato',
      para: 'Quien agenda',
    })
  }

  return c
}

// ─────────────────────────────────────────────────────────────────────────────
// REPORTES · las tablas ya están. Aquí: qué decisión de dirección sale.
// ─────────────────────────────────────────────────────────────────────────────
export function lecturaReportes(report: any, periodo: string): Lectura[] {
  const c: Lectura[] = []
  if (!report?.totals) return c
  const t = report.totals
  const agentes = (report.agents || []).filter((a: any) => (a.leads || 0) > 0)
  const cerrados = agentes.reduce((s: number, a: any) => s + (a.cerrados || 0), 0)

  // 1. Si no se llena el monto al cerrar, este informe no sirve para nada.
  if (cerrados > 0 && (t.revenue || 0) === 0) {
    c.push({
      titulo: 'Este informe no puede medir ingresos',
      texto:
        `Hay ventas cerradas en el período y la columna de ingresos está en cero. No es que no se haya vendido: es que al ` +
        `cerrar el lead nadie escribió por cuánto. Mientras falte ese dato no se pueden calcular ingresos, ni comisiones, ` +
        `ni proyecciones. Se llena una sola vez por venta.`,
      fuente: 'Ventas cerradas del período sin monto registrado',
      tono: 'alerta',
      para: 'Los agentes, al marcar una venta',
    })
  }

  // 2. Concentración: riesgo de estructura, no mérito personal.
  if (agentes.length >= 2 && (t.revenue || 0) > 0) {
    const top = [...agentes].sort((a, b) => (b.revenue || 0) - (a.revenue || 0))[0]
    const share = pct(top.revenue || 0, t.revenue)
    if (share >= 60) {
      c.push({
        titulo: 'La empresa depende de una sola persona',
        texto:
          `${top.nombre} pone el ${share.toFixed(0)} % de los ingresos del período. Como mérito está muy bien; como ` +
          `estructura es frágil: si esa persona se enferma, se va o se cansa, el mes se cae entero. Lo que hay que sacarle ` +
          `no es más esfuerzo sino el proceso —qué dice, cuándo llama, qué manda— para que el resto lo repita.`,
        fuente: `Reparto de los ingresos entre agentes en el período de ${periodo}`,
        tono: 'alerta',
        para: 'Dirección',
      })
    }
  }

  // 3. Brecha de conversión: ahí está el manual de ventas, gratis.
  const conBase = agentes.filter((a: any) => (a.cerrados || 0) >= 2)
  if (conBase.length >= 2) {
    const orden = [...conBase].sort((a, b) => (b.conversion || 0) - (a.conversion || 0))
    const mejor = orden[0], peor = orden[orden.length - 1]
    if ((mejor.conversion || 0) - (peor.conversion || 0) >= 15) {
      c.push({
        titulo: 'Tu manual de ventas ya existe, solo hay que copiarlo',
        texto:
          `${mejor.nombre} convierte ${(Number(mejor.conversion) - Number(peor.conversion)).toFixed(0)} puntos por encima ` +
          `de ${peor.nombre}, con leads que salen del mismo sitio. Una diferencia así no es suerte: es tiempo de respuesta, ` +
          `guion o insistencia. Sentarse una hora a ver qué hace distinto rinde más que comprar más leads.`,
        fuente: `Conversión por agente con al menos 2 cierres, período de ${periodo}`,
        tono: 'oportunidad',
        para: 'Gerencia comercial',
      })
    }
  }

  // 4. Insistencia: mide si la máquina está encendida.
  if ((t.leads || 0) >= 10) {
    const porLead = (t.seguimientos || 0) / t.leads
    c.push({
      titulo: porLead < 2 ? 'Se está insistiendo poco' : 'El nivel de insistencia es el correcto',
      texto:
        porLead < 2
          ? `Salieron ${porLead.toFixed(1)} seguimientos por lead en el período. En este negocio hacen falta entre 4 y 8 ` +
            `contactos para cerrar, así que la mayoría se queda a medio camino: no se pierden por precio, se pierden por ` +
            `abandono. Es lo más barato de corregir, porque lo hace el sistema.`
          : `Salieron ${porLead.toFixed(1)} seguimientos por lead, en línea con los 4 a 8 contactos que toma cerrar aquí. ` +
            `Si aun así no cierran, el problema ya no es de insistencia: es de oferta o de precio.`,
      fuente: `Seguimientos enviados divididos para los leads del período de ${periodo}`,
      tono: porLead < 2 ? 'alerta' : 'dato',
      para: 'Dirección',
      cruzar: { texto: 'Seguimientos, para ver qué cola está corriendo hoy', href: '/follow-ups' },
    })
  }

  return c
}

// ─────────────────────────────────────────────────────────────────────────────
// ADMIN AIRBNB · los KPI ya están arriba. Aquí: margen, riesgo y comparación con el país.
// ─────────────────────────────────────────────────────────────────────────────
export function lecturaAirbnb(propiedades: any[], reservas: any[], tareas: any[], stats: any): Lectura[] {
  const c: Lectura[] = []
  if (!propiedades?.length) return c

  // 0. Solape: invalida todo lo demás del mes, así que va primero.
  if (stats && Number(stats.noches_solapadas) > 0) {
    c.push({
      titulo: 'Hay noches vendidas dos veces',
      texto:
        `${plural(Number(stats.noches_solapadas), 'noche de este mes tiene', 'noches de este mes tienen')} más de una ` +
        `reserva activa sobre la misma propiedad. O son reservas duplicadas, o son bloqueos de calendario cargados como si ` +
        `fueran reserva. Hasta depurarlo, ni la ocupación ni los ingresos del mes se pueden leer; y si el solape fuera ` +
        `real, alguien llega y no tiene dónde quedarse.`,
      fuente: 'Reservas activas que se pisan sobre la misma propiedad el mismo día',
      tono: 'alerta',
      para: 'Quien administra, hoy',
    })
  }

  // 1. La ocupación no dice nada sola: dice algo contra el mercado medido.
  if (stats && typeof stats.ocupacion_mes === 'number' && (reservas || []).length) {
    const o = stats.ocupacion_mes
    const sucio = Number(stats.noches_solapadas) > 0
    c.push({
      titulo: sucio
        ? 'La ocupación de este mes todavía no se puede comparar'
        : o >= 40
          ? 'Tu ocupación está en la parte alta del país: sube tarifa'
          : o < 20
            ? 'Tu ocupación está por debajo del país: revisa precio y fotos'
            : 'Estás en el rango normal del país',
      texto: sucio
        ? `Con reservas pisándose, el porcentaje del mes no significa nada hasta depurarlas. Cuando esté limpio, la ` +
          `referencia para compararlo es la medición de 17 mercados turísticos del Ecuador: va de 13 % en Misahuallí a ` +
          `43 % en Cuenca, con Montañita en 23 %.`
        : o >= 40
          ? `La medición de 17 mercados turísticos del Ecuador va de 13 % (Misahuallí) a 43 % (Cuenca). Estando arriba de ` +
            `ese rango, llenar más noches ya no es donde está la plata: subir tarifa sí, porque la demanda la aguanta.`
          : o < 20
            ? `La medición de 17 mercados turísticos del Ecuador va de 13 % (Misahuallí) a 43 % (Cuenca), y estás por ` +
              `debajo. Antes de sumar propiedades conviene arreglar lo que ya tienes: precio, fotos y calendario ` +
              `sincronizado suelen explicar la mayor parte del hueco.`
            : `La medición de 17 mercados turísticos del Ecuador va de 13 % (Misahuallí) a 43 % (Cuenca), así que estás ` +
              `donde está el país. De aquí se sube con tarifa dinámica y mínimo de noches: bajar el precio en este rango ` +
              `suele dar la misma ocupación con menos ingreso.`,
      fuente: 'Ocupación del mes contra la medición de AirDNA y AirROI del 2026-09-27',
      tono: sucio ? 'dato' : o >= 40 ? 'oportunidad' : o < 20 ? 'alerta' : 'dato',
      para: 'Dirección, al fijar tarifas',
      cruzar: { texto: 'la rentabilidad de comprar para arrendar en cada zona', href: '/cruce?c=rentabilidad-zona' },
    })
  }

  // 2. El margen real de administrar. La comisión sola engaña.
  if (stats && (stats.comision_mes || stats.gastos_mes)) {
    const com = Number(stats.comision_mes) || 0
    const gas = Number(stats.gastos_mes) || 0
    const enRojo = com > 0 && gas > com
    c.push({
      titulo: enRojo ? 'Administrar te está costando plata' : 'Mira la comisión siempre junto al gasto',
      texto: enRojo
        ? `Los gastos del mes se comieron la comisión y la diferencia queda en ${usd(com - gas)}. Administrar con margen ` +
          `negativo solo se sostiene si trae otra cosa: inventario para vender, contactos o reputación. Si no, hay que ` +
          `renegociar el porcentaje o recortar el gasto operativo.`
        : `La administración es un negocio de margen fino: la comisión suena bien hasta que se le restan limpieza, ` +
          `mantenimiento y servicios. Este mes la diferencia es ${usd(com - gas)}, y ese —no la comisión— es el número que ` +
          `dice si conviene tomar una propiedad más.`,
      fuente: 'Comisión de 321 menos los gastos cargados en el mes',
      tono: enRojo ? 'alerta' : 'dato',
      para: 'Dirección',
    })
  }

  // 3. Tareas vencidas: es lo que se convierte en reseña mala.
  const hoy = new Date().toISOString().slice(0, 10)
  const vencidas = (tareas || []).filter((t: any) => !t.completada && String(t.fecha_programada || '').slice(0, 10) < hoy)
  if (vencidas.length) {
    c.push({
      titulo: 'Esto es lo que termina en una reseña mala',
      texto:
        `${plural(vencidas.length, 'tarea quedó', 'tareas quedaron')} con fecha vencida sin completar. En alquiler corto ` +
        `eso no es papeleo: una limpieza o un arreglo que no se hizo lo encuentra el huésped, y una reseña baja arrastra ` +
        `la ocupación durante meses. Cuesta mucho más recuperar la calificación que hacer la tarea.`,
      fuente: 'Tareas de las propiedades con fecha pasada y sin completar',
      tono: 'alerta',
      para: 'Quien opera las propiedades',
    })
  }

  // 4. iCal: el riesgo de sobreventa.
  const sinIcal = propiedades.filter((p: any) => !p.ical_url)
  if (sinIcal.length) {
    c.push({
      titulo: 'Calendarios a mano: riesgo de vender dos veces',
      texto:
        `${plural(sinIcal.length, 'propiedad no tiene', 'propiedades no tienen')} el calendario conectado con la ` +
        `plataforma. Eso obliga a copiar reservas a mano y es la causa más común de vender la misma noche dos veces, que ` +
        `en Airbnb se penaliza con posición y con dinero. Conectarlo es pegar un enlace, una vez por propiedad.`,
      fuente: 'Propiedades administradas sin enlace de calendario configurado',
      tono: 'alerta',
      para: 'Quien administra',
    })
  }

  return c
}

// ─────────────────────────────────────────────────────────────────────────────
// CATÁLOGO 321 · la vitrina ya se ve. Aquí: qué ficha está lista para vender y anunciar.
// ─────────────────────────────────────────────────────────────────────────────
export function lecturaCatalogo(products: any[]): Lectura[] {
  const c: Lectura[] = []
  if (!products?.length) return c
  const activos = products.filter((p) => p.activo !== false)

  // 1. Sin precio, el agente de WhatsApp se queda mudo. Ese es el costo real.
  const sinPrecio = products.filter((p) => !Number(p.precio) && !Number(p.precio_desde) && !Number(p.precio_hasta))
  if (sinPrecio.length) {
    c.push({
      titulo: 'Hay fichas que dejan mudo al agente de WhatsApp',
      texto:
        `${plural(sinPrecio.length, 'producto no tiene', 'productos no tienen')} precio ni rango. El agente tiene ` +
        `prohibido inventar precios que no estén en la ficha —es la regla que evita prometer lo que no se puede cumplir—, ` +
        `así que cuando alguien pregunta por uno de estos la conversación se corta y hay que contestar a mano. Poner ` +
        `aunque sea un rango «desde – hasta» destraba la venta automática.`,
      fuente: 'Productos del catálogo sin precio ni rango de precio',
      tono: 'alerta',
      para: 'Quien carga el catálogo',
    })
  }

  // 2. Fotos: es lo único que separa una ficha de una campaña automática.
  const fotos = (p: any) => (Array.isArray(p.galeria) ? p.galeria.length : 0)
  const sinFotos = activos.filter((p) => fotos(p) === 0)
  const pocasFotos = activos.filter((p) => fotos(p) > 0 && fotos(p) < 3)
  if (sinFotos.length || pocasFotos.length) {
    c.push({
      titulo: 'Con 3 fotos, estas fichas se publican solas',
      texto:
        (sinFotos.length
          ? `${plural(sinFotos.length, 'producto activo no tiene', 'productos activos no tienen')} ninguna foto` +
            (pocasFotos.length ? `, y ${plural(pocasFotos.length, 'tiene', 'tienen')} menos de tres. ` : '. ')
          : `${plural(pocasFotos.length, 'producto activo tiene', 'productos activos tienen')} menos de tres fotos. `) +
        `Con tres fotos reales el motor arma solo el carrusel y la historia, sin gastar créditos. El sistema nunca inventa ` +
        `imágenes de producto, así que esto es literalmente lo único que falta para que esas fichas salgan publicadas.`,
      fuente: 'Fotos cargadas en cada producto activo del catálogo',
      tono: 'oportunidad',
      para: 'Quien tenga las fotos',
      cruzar: { texto: 'Contenido iA, para ver el calendario donde entrarían esas piezas', href: '/marketing/contenido' },
    })
  }

  // 3. Vitrina: si es corta, la campaña no se sostiene.
  if (activos.length <= 3) {
    c.push({
      titulo: 'La vitrina es demasiado corta para pautar',
      texto:
        `Con ${plural(activos.length, 'producto visible', 'productos visibles')}, un anuncio lleva a una vitrina casi ` +
        `vacía: el visitante no encuentra alternativas, no compara y se va. Antes de poner plata en publicidad conviene ` +
        `cargar más fichas, porque el mismo presupuesto rinde mucho más con una vitrina que retiene.`,
      fuente: 'Productos activos, que son los que ve el público',
      tono: 'alerta',
      para: 'Marketing y dirección',
    })
  }

  // 4. Segmentación: trabajo que el CRM puede ahorrarte en cada campaña.
  const sinSegmentacion = activos.filter((p) => !p.segmentacion_ads)
  if (sinSegmentacion.length) {
    c.push({
      titulo: 'Estás definiendo el público a mano cada vez',
      texto:
        `${plural(sinSegmentacion.length, 'producto activo no tiene', 'productos activos no tienen')} guardado a quién va ` +
        `dirigido. Guardarlo una vez en la ficha hace que Publicidad iA arme la campaña sola con ese público; sin eso hay ` +
        `que volver a elegir ciudad, edad e intereses en cada anuncio, y cada vez sale un poco distinto.`,
      fuente: 'Productos activos sin segmentación de anuncios guardada',
      tono: 'dato',
      para: 'Marketing, antes de la próxima campaña',
      cruzar: { texto: 'Publicidad iA, que es donde se usa esa segmentación', href: '/marketing/publicidad' },
    })
  }

  return c
}

// ─────────────────────────────────────────────────────────────────────────────
// CARTERA · la misma lectura en Hoy y en Pipeline, para que no digan cosas distintas.
// ─────────────────────────────────────────────────────────────────────────────
export function lecturaCartera(leads: Lead[]): Lectura | null {
  const p = perfilDemanda(leads)
  const total = p.familias.reduce((s, f) => s + f.leads, 0)
  const mayor = p.familias[0]
  if (!mayor || total < 5) return null
  const share = pct(mayor.leads, total)
  const conCifra = p.familias.filter((f) => f.ticket !== null && f.fuente.tipo === '321')
  return {
    titulo: share >= 70 ? `Tu cartera es de un solo producto: ${mayor.nombre.toLowerCase()}` : 'Qué pide cada tipo de cliente',
    texto:
      `${mayor.leads} de ${total} leads abiertos (${share.toFixed(0)} %) piden ${mayor.nombre.toLowerCase()}. ` +
      (share >= 70 ? 'Eso no es el mercado: es el reflejo de lo que se anunció. Cualquier promedio de toda la cartera repite el precio del anuncio. ' : '') +
      (conCifra.length
        ? `Con datos propios suficientes: ${conCifra.map((f) => `${f.nombre.toLowerCase()} ${usd(f.ticket || 0)}`).join(', ')}.`
        : 'Ninguna familia tiene todavía presupuestos propios suficientes y limpios para dar una cifra; el Cruce de datos usa el dato de mercado donde existe.'),
    fuente: 'Leads abiertos clasificados por lo que pidieron, sin leads de prueba ni presupuestos que repiten un precio de campaña',
    tono: share >= 70 ? 'alerta' : 'dato',
    para: 'Dirección y marketing, al decidir qué anunciar',
    cruzar: { texto: 'la demanda depurada por producto', href: '/cruce?c=demanda-depurada' },
  }
}
