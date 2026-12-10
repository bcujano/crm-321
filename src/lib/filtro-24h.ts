// Seguimiento del filtro dentro de la ventana de 24 h (Byron, 2026-11-11): «la pregunta de 4 datos es el filtro… vamos a seguirle hasta
// asegurarnos dentro de las 24 h siguientes y si no responde debemos darle el mensaje de ultimátum y ahí sí chao».
// Aplica al lead nuevo de 321 que dejó de responder antes de calificar (le falta ciudad, terreno, dinero o fecha) y cuyo último mensaje
// en WhatsApp es nuestro. Con T = su último mensaje:
//   paso 1 ≈ T+2 h  → recordatorio con lo que le falta (texto fijo, sin IA).
//   paso 2 ≈ T+8 h  → segundo recordatorio.
//   paso 3 ≈ T+20 h → ultimátum: requisitos + página de opciones. Siempre antes de que cierre la ventana (T+24 h).
//   fin ≈ T+24 h sin respuesta → queda dormido (no perdido, Byron 2026-11-16): sigue con las secuencias de siempre.
// Si el cliente responde, T cambia y la cuenta se reinicia con el mensaje nuevo. Nada sale de noche (21:30–07:00 Quito) salvo que el
// ultimátum no tenga otro hueco antes del cierre de la ventana. Lo corre la vigilancia cada ~10 min.
import { getServiceClient } from '@/lib/supabase'
import { enviarNativo } from '@/lib/whatsapp-nativo'
import { enviarPorChatwoot } from '@/lib/chatwoot-envio'
import { conversacionChatwoot } from '@/lib/freno-bots-servidor'
import { autoActivateSequence } from '@/lib/leads-service'
import { esTelefonoDireccion } from '@/lib/notificar'
import { esCargotectura } from '@/lib/enlace-proyectos'
import { primerNombre } from '@/lib/inmo-plantillas-copy'
import { puedeAtender } from '@/lib/clasificacion'
import { traza } from '@/lib/trazabilidad'
import { clienteDeEmpresa } from '@/lib/cliente-empresa'
import { EMPRESA_321 } from '@/lib/empresa-solicitud'

const H = 3600e3
const ORIGEN = 'filtro_24h'
const PAGINA_CARGO = 'https://crm.321archlab.com/cargotectura'
const PAGINA_COTIZA = 'https://cotiza.321archlab.com'

type LeadFiltro = {
  id: string; nombre: string | null; telefono: string | null; stage: string; tags?: string[] | null; familia?: string | null; es_prueba?: boolean | null
  ultimo_inbound_at: string | null; ubicacion_proyecto?: string | null; tiene_terreno?: boolean | null; presupuesto_estimado?: number | null
  service_type?: string | null; servicio_detalle?: string | null; plazo_inicio?: string | null; metros_cuadrados?: number | null
}

/** Dueño que aporta su terreno (pauta de aportantes, 2026-11-12): su filtro no es dinero ni fecha sino el terreno y su precio. */
export const esAportante = (l: LeadFiltro) => l.familia === 'aporte_terreno'

/** Hora de Quito (UTC-5 todo el año) en minutos desde la medianoche. */
const minQuito = (t: number) => { const d = new Date(t - 5 * H); return d.getUTCHours() * 60 + d.getUTCMinutes() }
const deNoche = (t: number) => { const m = minQuito(t); return m >= 21 * 60 + 30 || m < 7 * 60 }
/** Inicio del día de Quito que contiene t (ms). */
const diaQuito = (t: number) => t - minQuito(t) * 60e3 - (new Date(t).getUTCSeconds() * 1e3 + new Date(t).getUTCMilliseconds())
/** Próximas 07:00 de Quito desde t (t si ya es de día). */
const proximaManana = (t: number) => { if (!deNoche(t)) return t; const d = diaQuito(t) + 7 * H; return d > t ? d : d + 24 * H }
/** Las 21:00 de Quito de la noche en que cae t (si t es de madrugada, las del día anterior). */
const ultimaTarde = (t: number) => { const d = diaQuito(t) + 21 * H; return minQuito(t) < 7 * 60 ? d - 24 * H : d }
/** Horas de cada paso para un T dado (ms). El ultimátum siempre cae antes de T+23 h 30 min. */
export function horario(T: number) {
  const limite = T + 23.5 * H
  let u = T + 20 * H
  if (deNoche(u)) { const antes = ultimaTarde(u), despues = proximaManana(u); u = antes > T + 10 * H ? antes : despues <= limite ? despues : u }
  const p1 = deNoche(T + 2 * H) ? proximaManana(T + 2 * H) : T + 2 * H
  let p2: number | null = deNoche(T + 8 * H) ? proximaManana(T + 8 * H) : T + 8 * H
  if (p2 > u - 2 * H || p2 < p1 + 3 * H) p2 = null
  return { p1: Math.min(p1, u), p2, u, cierre: Math.max(u + 3 * H, T + 24 * H), limite }
}

/** Lo que le falta para calificar, en palabras del cliente. */
export function faltantes(l: LeadFiltro): string[] {
  const f: string[] = []
  if (esAportante(l)) {
    if (!l.ubicacion_proyecto) f.push('la ubicación exacta de tu terreno (el pin de Google Maps sirve)')
    if (!l.metros_cuadrados) f.push('el tamaño del terreno en m²')
    if (l.tiene_terreno !== true) f.push('si tiene escrituras a tu nombre')
    if (!/\$\s?\d|precio|\d\s?(mil|usd|d[oó]lares)/i.test(String(l.servicio_detalle || ''))) f.push('el precio que esperas por él')
    return f
  }
  if (!l.ubicacion_proyecto) f.push('en qué ciudad sería')
  if (l.tiene_terreno !== true) f.push('si tienes terreno propio con escrituras')
  if (!l.presupuesto_estimado) f.push('con cuánto cuentas para arrancar')
  if (!l.plazo_inicio) f.push('para cuándo lo quieres')
  return f
}
const lista = (xs: string[]) => xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} y ${xs[xs.length - 1]}`

/** Texto fijo de cada paso. Nada de cifras: solo los requisitos que fijó Byron (2026-11-10). */
export function textoPaso(paso: 1 | 2 | 3, l: LeadFiltro): string {
  const n = primerNombre(l.nombre)
  const hola = n === 'buen día' ? 'Hola' : `Hola ${n}`
  const falta = lista(faltantes(l))
  if (esAportante(l)) {
    if (paso === 1) return `${hola}, ¿pudiste ver mi mensaje? Para revisar si tu terreno encaja en un proyecto de 321 me falta saber ${falta}. Con eso te respondo enseguida.`
    if (paso === 2) return `${hola}, te escribo otra vez para no dejar tu consulta a medias. Respóndeme ${falta} y te digo si tu terreno encaja.`
    return `${hola}, este es mi último mensaje. Buscamos terrenos desde 600 m², con escrituras a nombre del dueño, en Quito y sus valles (o en zonas turísticas, para cargotectura). Si tu terreno encaja, respóndeme hoy con ${falta} y un especialista de 321 lo revisa contigo. Si ahora no es el momento, te escribo más adelante.`
  }
  if (paso === 1) return `${hola}, ¿pudiste ver mi mensaje? Para darte el precio exacto de tu proyecto me falta saber ${falta}. Con eso te respondo enseguida.`
  if (paso === 2) return `${hola}, te escribo otra vez para no dejar tu consulta a medias. Respóndeme ${falta} y hoy mismo te digo si tu proyecto aplica y cuánto costaría.`
  const pagina = esCargotectura(l) === true ? PAGINA_CARGO : PAGINA_COTIZA
  return `${hola}, este es mi último mensaje. Trabajamos solo con personas listas para arrancar: terreno propio con escrituras, al menos el 50 % del proyecto y fecha en los próximos 3 meses. Si es tu caso, respóndeme hoy y avanzamos. Si ahora no es el momento, te escribo más adelante; cuando quieras, aquí puedes ver opciones: ${pagina}`
}

type Envio = { paso: number; at: number }

/** Corre el filtro de 24 h. simular = no envía ni escribe, solo dice qué haría. */
export async function filtro24h(opts: { simular?: boolean; ahora?: number } = {}) {
  const ahora = opts.ahora ?? Date.now()
  const db = (await clienteDeEmpresa(EMPRESA_321))
  // 48 h: el cierre puede caer de noche y la vigilancia no corre de madrugada; con 30 h el lead se salía antes de cerrarlo (MSS, 2026-11-11).
  const desde = new Date(ahora - 48 * H).toISOString()
  const campos = 'id,nombre,telefono,stage,tags,familia,es_prueba,ultimo_inbound_at,ubicacion_proyecto,tiene_terreno,presupuesto_estimado,service_type,servicio_detalle,metros_cuadrados,no_contactar,pausa_hasta'
  const { data: leads, error } = await db.from('leads').select(campos).in('stage', ['nuevo', 'contactado'])
    .gte('ultimo_inbound_at', desde).or('no_contactar.is.null,no_contactar.eq.false').limit(200)
  if (error) throw new Error(error.message)
  const salida: { lead: string; nombre: string | null; accion: string; texto?: string }[] = []

  for (const l0 of (leads || []) as (LeadFiltro & { pausa_hasta?: string | null })[]) {
    const tel = l0.telefono
    if (!tel || l0.es_prueba || esTelefonoDireccion(tel) || !puedeAtender('321', l0)) continue
    const T = new Date(String(l0.ultimo_inbound_at)).getTime()
    // Toda respuesta del cliente pone una pausa automática de 3 días (chatwoot-estado) para las secuencias; esa no frena el filtro.
    // Solo frena una pausa pedida o puesta a mano (más de 4 días desde su último mensaje).
    if (l0.pausa_hasta && new Date(l0.pausa_hasta).getTime() > Math.max(ahora, T + 4 * 24 * H)) continue
    if (!T || ahora - T < 1.5 * H) continue
    // Plazo de inicio (sql/107); si la columna aún no existe, se sigue sin él.
    const { data: pl } = await db.from('leads').select('plazo_inicio').eq('id', l0.id).maybeSingle()
    const l: LeadFiltro = { ...l0, plazo_inicio: (pl as { plazo_inicio?: string | null } | null)?.plazo_inicio ?? null }
    if (!faltantes(l).length) continue // ya calificó: lo lleva el agente / Byron
    // Con cita por venir no se le persigue.
    const { data: cita } = await db.from('citas').select('id').eq('lead_id', l.id).neq('estado', 'cancelada').gte('fecha_hora', new Date(ahora).toISOString()).limit(1)
    if (cita?.length) continue

    const { data: acts } = await db.from('lead_activities').select('metadata,created_at').eq('lead_id', l.id).eq('type', 'seguimiento_auto')
      .gte('created_at', new Date(T).toISOString()).order('created_at')
    const enviados: Envio[] = (acts || []).filter((a) => (a.metadata as { origen?: string } | null)?.origen === ORIGEN)
      .map((a) => ({ paso: Number((a.metadata as { paso?: number }).paso), at: new Date(a.created_at).getTime() }))
    const pasos = new Set(enviados.map((e) => e.paso))
    const h = horario(T)
    // Cada paso sale UNA sola vez por lead, aunque responda y la cuenta se reinicie (Diego Ramos, 2026-11-13: recibió el
    // recordatorio 4 veces y el último aviso 3, y terminó pidiendo «Cierra»). Si ya recibió el último aviso y después respondió,
    // el filtro no le escribe más: lo llevan el agente y las secuencias, sin cierre automático.
    const { data: previas } = await db.from('lead_activities').select('metadata').eq('lead_id', l.id).eq('type', 'seguimiento_auto')
      .gte('created_at', new Date(T - 14 * 24 * H).toISOString()).lt('created_at', new Date(T).toISOString())
    const pasosPrevios = new Set((previas || []).filter((a) => (a.metadata as { origen?: string } | null)?.origen === ORIGEN).map((a) => Number((a.metadata as { paso?: number }).paso)))
    if (pasosPrevios.has(3)) continue
    for (const p of pasosPrevios) pasos.add(p)

    // Ya quedó dormido en este ciclo: el filtro terminó con él.
    if (pasos.has(4)) continue
    // Fin del filtro: último aviso enviado y sin respuesta. Byron, 2026-11-16: el silencio NO es «perdido»: el lead queda dormido
    // (sigue en su etapa, sin «no contactar») y lo siguen las secuencias de siempre con plantillas. Perdido solo con un motivo real.
    if (pasos.has(3)) {
      // Se cuenta 3 h después de que salió el ultimátum (no de la hora planeada) y nunca antes de que se cierre su ventana.
      const enviadoU = enviados.find((e) => e.paso === 3)!.at
      if (ahora >= Math.max(enviadoU + 3 * H, T + 24 * H)) {
        salida.push({ lead: l.id, nombre: l.nombre, accion: 'dormido' })
        if (!opts.simular) {
          const { data: pend } = await db.from('scheduled_follow_ups').select('id').eq('lead_id', l.id).eq('status', 'pending').limit(1)
          if (!pend?.length) await autoActivateSequence(l.id, l.stage).catch(() => false)
          await db.from('lead_activities').insert({ lead_id: l.id, type: 'seguimiento_auto', description: 'No respondió al filtro en 24 h: queda dormido (no perdido). Lo siguen las secuencias de siempre.', metadata: { origen: ORIGEN, paso: 4, T: new Date(T).toISOString() } })
          await traza('lead', l.id, 'filtro_24h_dormido', { T: new Date(T).toISOString() }, 'sistema')
        }
      }
      continue
    }
    if (ahora > h.limite) continue // la ventana se cerró sin ultimátum (sistema caído): no se cierra a ciegas
    let paso: 1 | 2 | 3 | null = null
    const ultimoEnvio = enviados.length ? Math.max(...enviados.map((e) => e.at)) : 0
    if (ahora >= h.u) {
      // Si no salió ningún recordatorio en este ciclo, primero el recordatorio y el último aviso 3 h después, si cabe en la ventana.
      const sinRecordatorio = !pasos.has(1) && !pasos.has(2)
      paso = sinRecordatorio && !deNoche(ahora) && ahora + 3 * H <= h.limite ? 1 : 3
      if (paso === 3 && !sinRecordatorio && ahora - ultimoEnvio < 3 * H && ultimoEnvio + 3 * H <= h.limite) paso = null
    }
    else if (!pasos.has(1) && !pasos.has(2) && ahora >= h.p1 && !deNoche(ahora)) paso = 1
    else if (h.p2 && pasos.has(1) && !pasos.has(2) && ahora >= h.p2 && !deNoche(ahora) && ahora - Math.max(...enviados.map((e) => e.at)) >= 3 * H) paso = 2
    if (!paso) continue

    // El último mensaje de la conversación tiene que ser nuestro (si es del cliente, falta responderle: eso no es un seguimiento).
    const conv = await conversacionChatwoot(tel).catch(() => null)
    if (!conv) continue
    if (conv.labels.includes('humano')) continue
    const ultimo = conv.msgs[conv.msgs.length - 1]
    if (!ultimo || ultimo.entrante) continue

    const texto = textoPaso(paso, l)
    salida.push({ lead: l.id, nombre: l.nombre, accion: `paso ${paso}`, texto })
    if (opts.simular) continue
    const r = await enviarNativo({ telefono: tel, tipo: 'texto', texto })
    if (r.ok) await enviarPorChatwoot({ cuenta: Number(process.env.CHATWOOT_ACCOUNT_ID || 1), conversacion: conv.id, private: true, texto: `✉️ Seguimiento del filtro (paso ${paso} de 3): «${texto}»` }).catch(() => undefined)
    else {
      const c = await enviarPorChatwoot({ cuenta: Number(process.env.CHATWOOT_ACCOUNT_ID || 1), conversacion: conv.id, texto })
      if (!c.ok) { salida[salida.length - 1].accion += ` (falló: ${r.error || c.error})`; continue }
    }
    await db.from('lead_activities').insert({ lead_id: l.id, type: 'seguimiento_auto', description: `Seguimiento del filtro, paso ${paso} de 3${paso === 3 ? ' (último aviso)' : ''}: ${texto}`, metadata: { origen: ORIGEN, paso, T: new Date(T).toISOString() } })
    // Las secuencias de siempre no se cruzan con esto: lo pendiente antes del cierre se corre para después.
    await db.from('scheduled_follow_ups').update({ scheduled_at: new Date(h.cierre + H).toISOString() }).eq('lead_id', l.id).eq('status', 'pending').lt('scheduled_at', new Date(h.cierre + H).toISOString())
  }
  return salida
}
