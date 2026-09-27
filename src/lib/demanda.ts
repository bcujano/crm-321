// DEMANDA PROPIA, DEPURADA · para que el Index se pueda creer.
//
// Byron, 2026-09-27: «el CRM debería poder ver de dónde llegan los leads y debe poder discriminar y
// ponderar y calcular y todos los criterios necesarios para poder sacar data verídica y mantener el
// index confiable».
//
// El problema concreto que resuelve: los leads del CRM entraron por una campaña que promocionaba una
// suite container de $23.000, y **34 de 78 leads con presupuesto tienen exactamente esa cifra**. Una
// mediana sobre esa base no mide lo que puede pagar el mercado: repite el precio del anuncio. Peor
// aún, mezcla productos que no se comparan entre sí —una suite container y un departamento no tienen
// el mismo ticket ni el mismo cliente—, así que cualquier conclusión sobre «mi cliente típico» sale
// mal por partida doble.
//
// La depuración tiene tres pasos, en este orden:
//
//   1. **DISCRIMINAR por producto.** Un presupuesto solo se compara contra el precio del producto que
//      esa persona pidió. Los leads se agrupan en familias (vivienda, cargotectura, corretaje,
//      servicios) y cada familia tiene su propio ticket. Nunca se promedian entre sí.
//   2. **PONDERAR por calidad del dato.** No todos los presupuestos valen igual:
//        · el que pasó por una cotización real es el más confiable (alguien puso un número por él);
//        · el de un lead que avanzó de etapa fue confirmado en conversación;
//        · el que sigue en «nuevo» y coincide exacto con el precio del anuncio es, casi seguro, el
//          precio del anuncio y no el del cliente.
//   3. **CALCULAR con lo que queda**, y decir con cuánta confianza. Si después de depurar quedan menos
//      de 5 datos, no se entrega una cifra: se dice que no alcanza. Un número con 2 datos detrás hace
//      más daño que un casillero vacío.
//
// Ninguna de estas cuentas la hace un modelo de lenguaje.

import type { Lead } from '@/types'

/** Familias de producto. Dentro de una familia los tickets se comparan; entre familias, jamás. */
export const FAMILIAS: Record<string, { nombre: string; servicios: string[]; compara_con: string }> = {
  vivienda: {
    nombre: 'Vivienda terminada',
    servicios: ['corretaje_venta', 'compra', 'construccion_convencional', 'remodelacion', 'diseno_arquitectonico'],
    compara_con: 'precio por m² del Index',
  },
  cargotectura: {
    nombre: 'Cargotectura y modular',
    servicios: ['cargotectura'],
    compara_con: 'catálogo 321 y simulador de ROI',
  },
  renta: {
    nombre: 'Arriendo y renta',
    servicios: ['corretaje_arriendo', 'renta', 'administracion_inmueble'],
    compara_con: 'arriendo por m² del Index',
  },
  servicios: {
    nombre: 'Servicios profesionales',
    servicios: ['avaluo', 'inspeccion', 'consultoria', 'agente_ia', 'crm_ia', 'capacitacion'],
    compara_con: 'tarifario propio',
  },
}

const familiaDe = (servicio: string) =>
  Object.entries(FAMILIAS).find(([, f]) => f.servicios.includes(String(servicio)))?.[0] || 'otros'

const ABIERTAS = ['nuevo', 'contactado', 'calificado', 'cotizado', 'videollamada', 'negociacion']
/** Un lead que pasó de aquí ya conversó: su presupuesto fue confirmado, no heredado del anuncio. */
const AVANZADAS = ['calificado', 'cotizado', 'videollamada', 'negociacion', 'cerrado_ganado']

function mediana(xs: number[]) {
  if (!xs.length) return 0
  const o = [...xs].sort((a, b) => a - b)
  const m = Math.floor(o.length / 2)
  return o.length % 2 ? o[m] : (o[m - 1] + o[m]) / 2
}

export type TicketFamilia = {
  familia: string
  nombre: string
  compara_con: string
  leads: number
  /** Presupuestos que quedaron después de depurar. */
  datos_usados: number
  ticket: number | null
  /** 'cotizado' > 'confirmado' > 'declarado': de dónde salió el número que se entrega. */
  calidad: 'cotizado' | 'confirmado' | 'declarado' | 'insuficiente'
  /** Cuántos presupuestos se descartaron por coincidir exacto con el precio de una campaña. */
  descartados_por_campana: number
  explicacion: string
}

export type PerfilDemanda = {
  total_leads: number
  con_presupuesto: number
  /** El valor repetido que delata una campaña, si lo hay. */
  campana: { valor: number; leads: number; porcentaje: number } | null
  familias: TicketFamilia[]
  porOrigen: { origen: string; leads: number; ganados: number; con_presupuesto: number }[]
}

/**
 * Perfil de demanda depurado. Es lo que el Index y los cruces deben usar en vez de la mediana cruda.
 */
export function perfilDemanda(leads: Lead[]): PerfilDemanda {
  const abiertos = leads.filter((l) => ABIERTAS.includes(String(l.stage)) || String(l.stage) === 'cerrado_ganado')
  const conPres = abiertos.filter((l) => Number(l.presupuesto_estimado) > 0)

  // 1. ¿Hay un precio de campaña repetido? Se busca sobre toda la base, no por familia: la campaña es
  //    una sola y contamina donde caiga.
  const cuenta: Record<number, number> = {}
  for (const l of conPres) {
    const v = Number(l.presupuesto_estimado)
    cuenta[v] = (cuenta[v] || 0) + 1
  }
  const top = Object.entries(cuenta).map(([v, n]) => [Number(v), n] as [number, number]).sort((a, b) => b[1] - a[1])[0]
  const pct = top && conPres.length ? (top[1] / conPres.length) * 100 : 0
  // Umbral: un mismo valor en una cuarta parte de la cartera no es coincidencia, es el anuncio.
  const campana = top && pct >= 25 ? { valor: top[0], leads: top[1], porcentaje: Math.round(pct) } : null

  // 2. Por familia de producto.
  const porFamilia: Record<string, Lead[]> = {}
  for (const l of abiertos) (porFamilia[familiaDe(String(l.service_type))] ||= []).push(l)

  const familias: TicketFamilia[] = Object.entries(porFamilia).map(([clave, ls]) => {
    const meta = FAMILIAS[clave] || { nombre: 'Otros', compara_con: '—', servicios: [] }

    // 3. Ponderación por calidad del dato, de más confiable a menos.
    const cotizados = ls.map((l) => Number(l.cotizacion_monto) || 0).filter((x) => x > 0)
    const confirmadosTodos = ls
      .filter((l) => AVANZADAS.includes(String(l.stage)) && Number(l.presupuesto_estimado) > 0)
      .map((l) => Number(l.presupuesto_estimado))
    const declarados = ls
      .filter((l) => Number(l.presupuesto_estimado) > 0)
      .map((l) => Number(l.presupuesto_estimado))

    // El precio de la campaña se descarta EN TODAS LAS VÍAS menos en la cotización.
    //
    // La primera versión lo conservaba cuando el lead había avanzado de etapa, asumiendo que entonces
    // alguien lo había confirmado hablando. Al probarlo con los datos reales se vio que no: vivienda
    // seguía devolviendo los $23.000 de la campaña de suites container. La razón es conocida y está
    // documentada: el CRM mueve etapas solo, con reglas —una cita, una cotización, dos mensajes—, así
    // que haber avanzado no prueba que nadie preguntara el presupuesto. Lo único que lo prueba es que
    // se haya emitido una cotización por ese lead.
    const limpiar = (xs: number[]) => (campana ? xs.filter((v) => v !== campana.valor) : xs)
    const confirmados = limpiar(confirmadosTodos)
    const declaradosLimpios = limpiar(declarados)
    const descartados = (declarados.length - declaradosLimpios.length)

    let ticket: number | null = null
    let calidad: TicketFamilia['calidad'] = 'insuficiente'
    let datos = 0
    let explicacion = ''
    if (cotizados.length >= 3) {
      ticket = Math.round(mediana(cotizados)); calidad = 'cotizado'; datos = cotizados.length
      explicacion = `Sale de ${cotizados.length} cotizaciones reales emitidas a estos clientes. Es el dato más firme que tiene el CRM.`
    } else if (confirmados.length >= 5) {
      ticket = Math.round(mediana(confirmados)); calidad = 'confirmado'; datos = confirmados.length
      explicacion = `Sale de ${confirmados.length} leads que avanzaron de etapa` +
        (descartados ? `, quitando los ${descartados} que repetían exacto el precio de la campaña` : '') +
        `. Es un dato decente, pero no tan firme como una cotización emitida.`
    } else if (declaradosLimpios.length >= 5) {
      ticket = Math.round(mediana(declaradosLimpios)); calidad = 'declarado'; datos = declaradosLimpios.length
      explicacion = `Sale de ${declaradosLimpios.length} presupuestos declarados al entrar` +
        (descartados ? `, quitando ${descartados} que repetían exacto el precio de la campaña.` : '.') +
        ' Es el dato más flojo: nadie lo confirmó todavía.'
    } else {
      explicacion = `Quedan ${declaradosLimpios.length} presupuestos utilizables después de depurar, y hacen falta al menos 5. ` +
        `Con menos, cualquier cifra sería un accidente.`
    }

    return {
      familia: clave, nombre: meta.nombre, compara_con: meta.compara_con,
      leads: ls.length, datos_usados: datos, ticket, calidad,
      descartados_por_campana: descartados, explicacion,
    }
  }).sort((a, b) => b.leads - a.leads)

  // 4. De dónde llegan, que es la otra mitad de la pregunta.
  const orig: Record<string, { leads: number; ganados: number; con_presupuesto: number }> = {}
  for (const l of leads) {
    const k = String(l.source || 'sin origen')
    orig[k] = orig[k] || { leads: 0, ganados: 0, con_presupuesto: 0 }
    orig[k].leads++
    if (String(l.stage) === 'cerrado_ganado') orig[k].ganados++
    if (Number(l.presupuesto_estimado) > 0) orig[k].con_presupuesto++
  }

  return {
    total_leads: leads.length,
    con_presupuesto: conPres.length,
    campana,
    familias,
    porOrigen: Object.entries(orig).map(([origen, v]) => ({ origen, ...v })).sort((a, b) => b.leads - a.leads),
  }
}

/** El ticket de una familia concreta, o null si no hay con qué. Es lo que deben usar los cruces. */
export function ticketDe(perfil: PerfilDemanda | null | undefined, familia: string) {
  return perfil?.familias.find((f) => f.familia === familia) || null
}
