// ¿Funcionan las secuencias de seguimiento? Todo es una CUENTA sobre datos que el CRM ya tiene (regla C): nada lo escribe un modelo.
// Una persona «respondió» si, después del envío, el cliente escribió (actividad «mensaje»). La entrega real de WhatsApp (entregado, leído,
// fallido) hoy NO se guarda: por eso un 0 % puede ser «no lo vieron» o «no llegó», y se dice así en vez de adivinar.
import { getServiceClient } from '@/lib/supabase'
import { secuencias } from '@/lib/sequences'
import type { Lectura } from '@/lib/hoy-lectura'
import { esAvance, etapaDestino, grupoPrueba, INICIO_PRUEBA, MINIMO_POR_GRUPO, PORCENTAJE_CONTROL } from '@/lib/prueba-seguimiento'
import { clienteDeEmpresa } from '@/lib/cliente-empresa'
import { EMPRESA_321 } from '@/lib/empresa-solicitud'

export const MINIMO_PARA_CONCLUIR = 30

export interface FilaPaso { clave: string; secuencia: string; paso: number | null; nombre: string; guia: string; enviados: number; responde24: number; responde72: number; suficiente: boolean }
export interface FilaPlantilla { plantilla: string; variante: string | null; enviados: number; entregados: number; leidos: number; fallidos: number; respondieron: number; botones: Record<string, number>; horasMediaRespuesta: number | null; errores: string[] }
/** Lo que pasó en los 7 días siguientes a cada plantilla: no basta con «respondió» (también responde quien dice «no me escribas»). */
export interface FilaResultado { plantilla: string; enviados: number; respondieron: number; avanzaron: number; agendaron: number; bajas: number; suficiente: boolean }
export interface GrupoResultado { grupo: 'control' | 'seguimiento'; leads: number; escribieron: number; avanzaron: number; agendaron: number }
export interface Rendimiento {
  /** Resultado a 7 días por plantilla (solo envíos que llegaron). */
  resultados: FilaResultado[]
  /** Prueba con grupo de control (desde INICIO_PRUEBA). */
  prueba: { inicio: string; porcentajeControl: number; minimo: number; grupos: GrupoResultado[] }
  /** Entrega real por plantilla (desde que está aplicado el SQL 047). `null` = todavía no se mide la entrega. */
  entrega: { total: number; plantillas: FilaPlantilla[] } | null
  pasos: FilaPaso[]
  /** Por etapa que dispara secuencias: leads que están hoy en ella y cuántos tienen un seguimiento en curso. */
  cobertura: { etapa: string; secuencia: string; cambios: number; activaciones: number }[]
  embudo: { etapa: string; leads: number }[]
  fuentes: { fuente: string; leads: number; escribieron: number }[]
  totales: { leads: number; conMensaje: number; seguimientosEnviados: number; fallidos: number; pendientes: number }
  lecturas: Lectura[]
}

async function todo<T>(consulta: (desde: number, hasta: number) => PromiseLike<{ data: T[] | null }>): Promise<T[]> {
  const out: T[] = []
  for (let desde = 0; ; desde += 1000) { const { data } = await consulta(desde, desde + 999); out.push(...(data || [])); if ((data || []).length < 1000) break }
  return out
}
const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0)

export async function calcularRendimiento(): Promise<Rendimiento> {
  const db = (await clienteDeEmpresa(EMPRESA_321))
  const [acts, envios, leads, secs] = await Promise.all([
    todo<{ lead_id: string; type: string; created_at: string; description: string; metadata: { to?: string } | null }>((a, b) => db.from('lead_activities').select('lead_id,type,created_at,description,metadata').in('type', ['mensaje', 'cambio_etapa', 'seguimiento_auto']).order('created_at').range(a, b)),
    todo<{ lead_id: string; sequence_id: string | null; step_number: number; status: string; sent_at: string | null; created_at: string }>((a, b) => db.from('scheduled_follow_ups').select('lead_id,sequence_id,step_number,status,sent_at,created_at').range(a, b)),
    todo<{ id: string; stage: string; source: string | null; secuencia_activa: string | null; no_contactar: boolean | null; created_at: string; es_prueba: boolean | null; familia: string | null }>((a, b) => db.from('leads').select('id,stage,source,secuencia_activa,no_contactar,created_at,es_prueba,familia').range(a, b)),
    secuencias(),
  ])
  const mensajes: Record<string, number[]> = {}
  for (const a of acts) if (a.type === 'mensaje') (mensajes[a.lead_id] ||= []).push(new Date(a.created_at).getTime())
  const nombre = (id: string | null) => (id === 'reactivacion' ? 'Reactivación' : id ? secs.find((s) => s.id === id)?.name || id : 'Mensajes manuales')

  const porPaso: Record<string, FilaPaso> = {}
  for (const f of envios.filter((x) => x.status === 'sent')) {
    const clave = `${f.sequence_id || 'manual'}|${f.step_number}`
    const t0 = new Date(f.sent_at || f.created_at).getTime()
    const mios = mensajes[f.lead_id] || []
    const fila = (porPaso[clave] ||= { clave, secuencia: nombre(f.sequence_id), paso: f.sequence_id && f.sequence_id !== 'reactivacion' ? f.step_number : null, nombre: nombre(f.sequence_id), guia: f.sequence_id ? (secs.find((s) => s.id === f.sequence_id)?.steps[f.step_number - 1]?.message || '') : '', enviados: 0, responde24: 0, responde72: 0, suficiente: false })
    fila.enviados++
    if (mios.some((t) => t > t0 && t < t0 + 24 * 3600e3)) fila.responde24++
    if (mios.some((t) => t > t0 && t < t0 + 72 * 3600e3)) fila.responde72++
  }
  const pasos = Object.values(porPaso).map((p) => ({ ...p, suficiente: p.enviados >= MINIMO_PARA_CONCLUIR })).sort((a, b) => a.secuencia.localeCompare(b.secuencia) || (a.paso ?? 0) - (b.paso ?? 0))

  // Cobertura: de los leads que HOY están en la etapa que dispara secuencias, cuántos ya tienen un seguimiento en curso (los que pidieron no ser contactados no cuentan).
  const cobertura = [...new Set(secs.filter((s) => s.triggerStage).map((s) => s.triggerStage))].map((etapa) => {
    const enEtapa = leads.filter((l) => l.stage === etapa && !l.no_contactar)
    const nombres = secs.filter((s) => s.triggerStage === etapa).map((s) => s.name)
    return { etapa, secuencia: nombres.length > 2 ? `${nombres[0]} y ${nombres.length - 1} más` : nombres.join(' / '), cambios: enEtapa.length, activaciones: enEtapa.filter((l) => l.secuencia_activa).length }
  })

  const orden = ['nuevo', 'contactado', 'calificado', 'cotizado', 'videollamada', 'negociacion', 'cerrado_ganado', 'cerrado_perdido']
  const embudo = orden.map((e) => ({ etapa: e, leads: leads.filter((l) => l.stage === e).length }))
  const fuentes = Object.entries(leads.reduce<Record<string, { leads: number; escribieron: number }>>((acc, l) => { const k = l.source || 'sin dato'; (acc[k] ||= { leads: 0, escribieron: 0 }).leads++; if (mensajes[l.id]?.length) acc[k].escribieron++; return acc }, {})).map(([fuente, v]) => ({ fuente, ...v })).sort((a, b) => b.leads - a.leads)
  // Entrega real (SQL 047): cada envío con su plantilla, si llegó, si lo leyeron, si falló y si respondieron.
  let entrega: Rendimiento['entrega'] = null
  const { data: envs, error: errEnvs } = await db.from('seguimiento_envios').select('plantilla,variante,estado,error_detalle,respondio_at,respuesta_horas,boton').order('enviado_at', { ascending: false }).limit(5000)
  if (!errEnvs && envs) {
    const por: Record<string, FilaPlantilla & { _h: number[] }> = {}
    for (const e of envs) {
      const k = `${e.plantilla || 'texto libre'}|${e.variante || ''}`
      const f = (por[k] ||= { plantilla: e.plantilla || 'Texto libre (dentro de 24 h)', variante: e.variante || null, enviados: 0, entregados: 0, leidos: 0, fallidos: 0, respondieron: 0, botones: {}, horasMediaRespuesta: null, errores: [], _h: [] })
      f.enviados++
      if (e.estado === 'entregado' || e.estado === 'leido') f.entregados++
      if (e.estado === 'leido') f.leidos++
      if (e.estado === 'fallido') { f.fallidos++; if (e.error_detalle && !f.errores.includes(e.error_detalle) && f.errores.length < 3) f.errores.push(e.error_detalle) }
      if (e.respondio_at) { f.respondieron++; if (e.respuesta_horas != null) f._h.push(Number(e.respuesta_horas)) }
      if (e.boton) f.botones[e.boton] = (f.botones[e.boton] || 0) + 1
    }
    entrega = { total: envs.length, plantillas: Object.values(por).map(({ _h, ...f }) => ({ ...f, horasMediaRespuesta: _h.length ? Math.round((_h.reduce((a, b) => a + b, 0) / _h.length) * 10) / 10 : null })).sort((a, b) => b.enviados - a.enviados) }
  }

  // Resultado a 7 días de cada plantilla y prueba con grupo de control: avanzar de etapa, agendar o pedir la baja (cuentas, no opiniones).
  const avances: Record<string, number[]> = {}, bajas: Record<string, number[]> = {}
  for (const a of acts) {
    if (a.type === 'cambio_etapa' && esAvance(etapaDestino(a.description))) (avances[a.lead_id] ||= []).push(new Date(a.created_at).getTime())
    if (a.type === 'seguimiento_auto' && a.description.startsWith('Pidió no ser contactado')) (bajas[a.lead_id] ||= []).push(new Date(a.created_at).getTime())
  }
  const citas: Record<string, number[]> = {}
  for (const c of await todo<{ lead_id: string; created_at: string }>((a, b) => db.from('citas').select('lead_id,created_at').range(a, b))) (citas[c.lead_id] ||= []).push(new Date(c.created_at).getTime())
  const en = (xs: number[] | undefined, t0: number, dias: number) => (xs || []).some((t) => t > t0 && t < t0 + dias * 864e5)
  const { data: envR } = await db.from('seguimiento_envios').select('lead_id,plantilla,estado,enviado_at').neq('estado', 'fallido').not('plantilla', 'is', null).order('enviado_at', { ascending: false }).limit(5000)
  const porR: Record<string, FilaResultado> = {}
  for (const e of envR || []) {
    const t0 = new Date(e.enviado_at).getTime()
    const f = (porR[e.plantilla] ||= { plantilla: e.plantilla, enviados: 0, respondieron: 0, avanzaron: 0, agendaron: 0, bajas: 0, suficiente: false })
    f.enviados++
    if (en(mensajes[e.lead_id], t0, 7)) f.respondieron++
    if (en(avances[e.lead_id], t0, 7)) f.avanzaron++
    if (en(citas[e.lead_id], t0, 7)) f.agendaron++
    if (en(bajas[e.lead_id], t0, 7)) f.bajas++
  }
  const resultados = Object.values(porR).map((f) => ({ ...f, suficiente: f.enviados >= MINIMO_PARA_CONCLUIR })).sort((a, b) => b.enviados - a.enviados)
  const grupos: GrupoResultado[] = (['seguimiento', 'control'] as const).map((g) => {
    const ls = leads.filter((l) => !l.es_prueba && l.familia !== 'servicios_ia' && grupoPrueba(l.id, l.created_at) === g)
    return { grupo: g, leads: ls.length, escribieron: ls.filter((l) => (mensajes[l.id] || []).length >= 2).length, avanzaron: ls.filter((l) => avances[l.id]?.length || esAvance(l.stage)).length, agendaron: ls.filter((l) => citas[l.id]?.length).length }
  })
  const prueba = { inicio: INICIO_PRUEBA, porcentajeControl: PORCENTAJE_CONTROL, minimo: MINIMO_POR_GRUPO, grupos }

  const totales = {
    leads: leads.length, conMensaje: leads.filter((l) => mensajes[l.id]?.length).length,
    seguimientosEnviados: envios.filter((e) => e.status === 'sent').length, fallidos: envios.filter((e) => e.status === 'failed').length, pendientes: envios.filter((e) => e.status === 'pending').length,
  }

  // Lecturas (R1): qué decisión sale y con qué cruzarlo. Si falta el dato, la lectura dice que falta (regla C).
  const lecturas: Lectura[] = []
  const reac = pasos.find((p) => p.clave === 'reactivacion|1')
  if (reac && reac.enviados >= MINIMO_PARA_CONCLUIR && reac.responde72 === 0) {
    lecturas.push({ titulo: `La reactivación no tiene ni una respuesta en ${reac.enviados} envíos`, texto: 'Con tantos envíos, lo normal sería ver respuestas. Cero puede significar que a la gente no le interesó o que el mensaje no llegó. Hoy el sistema no guarda si WhatsApp lo entregó o lo leyó, así que no se puede distinguir: lo primero es registrar la entrega (entregado, leído, fallido) antes de cambiar el texto o apagar la reactivación.', fuente: 'Seguimientos enviados vs. mensajes del cliente en las 72 h siguientes', tono: 'alerta', para: 'Gerencia comercial', cruzar: { texto: 'Chatwoot: revisar el estado de entrega de un envío reciente' } })
  }
  const faltantes = cobertura.filter((c) => c.cambios >= 10 && pct(c.activaciones, c.cambios) < 50)
  for (const c of faltantes) lecturas.push({ titulo: `Solo ${c.activaciones} de ${c.cambios} leads en «${c.etapa}» tienen un seguimiento en curso`, texto: `Un ${pct(c.activaciones, c.cambios)} % de quienes están hoy en «${c.etapa}» recibe seguimiento. Los demás no están en cola: en Seguimientos puedes ver quiénes son y activarles la secuencia. Si acabas de reiniciar las etapas, las oleadas (9:00 y 20:00) los van inscribiendo de a poco.`, fuente: 'Leads en la etapa hoy vs. leads con seguimiento en curso', tono: 'alerta', para: 'Gerencia comercial', cruzar: { texto: 'Pipeline, para ver cuántos están en esa etapa', href: '/pipeline' } })
  const pocos = pasos.filter((p) => p.paso != null && p.enviados < MINIMO_PARA_CONCLUIR)
  if (pocos.length) lecturas.push({ titulo: 'Todavía no hay datos para juzgar los mensajes de cada paso', texto: `Cada paso de las secuencias se envió a muy pocas personas (${Math.max(...pocos.map((p) => p.enviados))} como máximo). Con menos de ${MINIMO_PARA_CONCLUIR} envíos por paso, un 33 % o un 0 % no significa nada. Mientras tanto no se deben cambiar textos «porque no funcionan»: hay que hacer llegar las secuencias a más gente y volver a mirar.`, fuente: 'Envíos por paso (mínimo de 30 para concluir)', tono: 'dato', para: 'Gerencia comercial' })
  const nuevos = embudo.find((e) => e.etapa === 'nuevo')?.leads || 0
  const nuevosSin = leads.filter((l) => l.stage === 'nuevo' && !l.no_contactar && !l.secuencia_activa).length
  if (nuevos >= 20 && nuevosSin >= 10) lecturas.push({ titulo: `${nuevosSin} de los ${nuevos} leads en «Nuevo» aún no tienen seguimiento`, texto: 'Todavía no les toca su turno en las oleadas diarias (9:00 y 20:00) o se excluyeron a propósito (clientes de Academy, pruebas, quienes pidieron no ser contactados). Revisa que las oleadas sigan corriendo hasta vaciar la lista.', fuente: 'Leads en Nuevo sin seguimiento en curso', tono: 'oportunidad', para: 'Gerencia comercial', cruzar: { texto: 'Leads, para ver quiénes son', href: '/leads' } })
  if (totales.fallidos) lecturas.push({ titulo: `${totales.fallidos} seguimiento(s) marcados como fallidos`, texto: 'Un envío fallido es un cliente al que no le llegó nada. Revísalos antes de reintentar.', fuente: 'Seguimientos con estado fallido', tono: 'alerta', para: 'Operación' })
  if (!entrega) lecturas.unshift({ titulo: 'Todavía no se mide si los mensajes llegan', texto: 'Falta aplicar la migración 047 en Supabase (la pega Byron en el SQL Editor). Con ella cada envío queda registrado con su plantilla y se sabe si WhatsApp lo entregó, si lo leyeron, si falló y por qué, y si la persona respondió. Mientras tanto no se puede saber si un 0 % es desinterés o mensajes que no llegaron.', fuente: 'Registro de envíos (aún no existe)', tono: 'alerta', para: 'Gerencia comercial' })
  else if (entrega.total >= 10) {
    const fall = entrega.plantillas.reduce((t, p) => t + p.fallidos, 0)
    const ent = entrega.plantillas.reduce((t, p) => t + p.entregados, 0)
    lecturas.unshift({ titulo: `${pct(ent, entrega.total)} % de los mensajes llegó${fall ? ` y ${fall} falló` : ''}`, texto: fall ? 'Los que fallaron tienen su motivo anotado abajo: es lo primero que hay que arreglar, porque un cliente al que no le llega nada no puede responder.' : 'La entrega es sana: cuando una plantilla no responde, el problema es el mensaje y no el envío.', fuente: 'Envíos registrados con su estado de entrega', tono: fall ? 'alerta' : 'dato', para: 'Gerencia comercial' })
  }
  const ctrl = grupos.find((g) => g.grupo === 'control')!, seg = grupos.find((g) => g.grupo === 'seguimiento')!
  lecturas.push(ctrl.leads >= MINIMO_POR_GRUPO && seg.leads >= MINIMO_POR_GRUPO
    ? { titulo: `Con plantillas avanza el ${pct(seg.avanzaron, seg.leads)} %; sin ellas, el ${pct(ctrl.avanzaron, ctrl.leads)} %`, texto: 'La diferencia entre los dos grupos es lo que aporta de verdad el seguimiento con plantillas: si es chica, el gasto en plantillas no se justifica; si es grande, conviene reforzarlo.', fuente: 'Prueba con grupo de control (leads nuevos desde el 17-nov)', tono: 'dato', para: 'Gerencia comercial' }
    : { titulo: 'La prueba con grupo de control todavía no alcanza para concluir', texto: `Hay ${seg.leads} leads con plantillas y ${ctrl.leads} sin ellas; hacen falta ${MINIMO_POR_GRUPO} en cada grupo. Hasta entonces, la diferencia puede ser casualidad: no se decide con ella.`, fuente: 'Prueba con grupo de control (leads nuevos desde el 17-nov)', tono: 'dato', para: 'Gerencia comercial' })
  return { resultados, prueba, entrega, pasos, cobertura, embudo, fuentes, totales, lecturas }
}
