// DEMANDA PROPIA, DEPURADA · para que el Index y los cruces se puedan creer.
//
// Byron, 2026-09-27: «la premisa es mantener los números, la data, lo más descontaminada posible» y
// «si la data 321 aún no es suficiente… cubrir esos huecos con data real pública».
//
// Cuatro pasos, en este orden:
//   1. CLASIFICAR cada lead con `clasificarLead` (lib/clasificacion.ts), en el momento: si se mejora una
//      regla, todos los números se corrigen solos. Los leads de prueba no cuentan.
//   2. LIMPIAR el presupuesto: se descarta el que repite un precio publicado (catálogo o anuncio) y el
//      que repite un valor que concentra una cuarta parte de la cartera (el precio de una campaña). Un
//      lead que contesta «23.000» a un anuncio de $23.000 repite el anuncio; no dice cuánto tiene.
//   3. PONDERAR por calidad: cotización emitida > presupuesto confirmado en conversación > declarado.
//   4. ELEGIR LA FUENTE (lib/fuente-dato.ts): si 321 no llega al mínimo, se usa el dato de mercado con
//      enlace (vivienda: lo que puede pagar un hogar de Quito según el INEC y la tasa del BCE); si
//      tampoco hay, se dice que no hay dato.
//
// Ninguna de estas cuentas la hace un modelo de lenguaje.
import type { Lead } from '@/types'
import { clasificacionDe, esEcoDePrecio, NOMBRE_FAMILIA, type Familia } from './clasificacion'
import { elegirFuente, MINIMOS, urlDe, type Fuente } from './fuente-dato'

/** Contra qué se compara el ticket de cada familia. */
const COMPARA_CON: Partial<Record<Familia, string>> = {
  vivienda: 'precio por m² del Index',
  compraventa: 'precio por m² del Index',
  modular: 'catálogo 321 y simulador de ROI',
  arriendo: 'arriendo por m² del Index',
}

const ABIERTAS = ['nuevo', 'contactado', 'calificado', 'cotizado', 'videollamada', 'negociacion']
/** Un lead que pasó de aquí ya conversó con alguien. */
const AVANZADAS = ['calificado', 'cotizado', 'videollamada', 'negociacion', 'cerrado_ganado']

export function mediana(xs: number[]) {
  if (!xs.length) return 0
  const o = [...xs].sort((a, b) => a - b)
  const m = Math.floor(o.length / 2)
  return o.length % 2 ? o[m] : (o[m - 1] + o[m]) / 2
}

/** Dato público que cubre el hueco de vivienda cuando 321 no tiene presupuestos propios suficientes. */
export type MercadoVivienda = {
  ingreso_hogar: { valor: number; fuente: string } | null
  tasa: { valor: number; fuente: string } | null
}

// Supuestos del cálculo de capacidad de compra. Son los mismos del cruce «Cuánto puede pagar tu
// cliente» (lib/cruces.ts): cuota ≤ 30 % del ingreso familiar y 30 % de entrada; plazo de 20 años.
export const SUPUESTOS_CAPACIDAD = { cuota_max: 0.3, entrada: 0.3, anios: 20 }

/** Precio de vivienda que alcanza un hogar con ese ingreso mensual, con crédito francés. */
export function precioAlcanzable(ingresoMensual: number, tasaAnualPct: number, s = SUPUESTOS_CAPACIDAD) {
  const cuota = ingresoMensual * s.cuota_max
  const r = tasaAnualPct / 100 / 12
  const n = s.anios * 12
  const prestamo = r > 0 ? (cuota * (1 - Math.pow(1 + r, -n))) / r : cuota * n
  return prestamo / (1 - s.entrada)
}

export type TicketFamilia = {
  familia: Familia
  nombre: string
  compara_con: string
  leads: number
  /** Presupuestos que quedaron después de limpiar. */
  datos_usados: number
  ticket: number | null
  calidad: 'cotizado' | 'confirmado' | 'declarado' | 'mercado' | 'insuficiente'
  descartados_por_eco: number
  explicacion: string
  fuente: Fuente
}

export type PerfilDemanda = {
  total_leads: number
  leads_de_prueba: number
  con_presupuesto: number
  /** El valor repetido que delata una campaña, si lo hay. */
  campana: { valor: number; leads: number; porcentaje: number } | null
  /** Cuántos leads llegaron con el mensaje automático de un anuncio. */
  desde_anuncio: number
  familias: TicketFamilia[]
  porOrigen: { origen: string; leads: number; ganados: number; con_presupuesto: number }[]
}

export function perfilDemanda(
  todos: Lead[],
  opts: { publicados?: number[]; mercado?: MercadoVivienda | null } = {},
): PerfilDemanda {
  const clas = todos.map((l) => ({ l, c: clasificacionDe(l as never) }))
  const reales = clas.filter((x) => !x.c.es_prueba)
  const abiertos = reales.filter((x) => ABIERTAS.includes(String(x.l.stage)) || String(x.l.stage) === 'cerrado_ganado')
  const conPres = abiertos.filter((x) => Number(x.l.presupuesto_estimado) > 0)

  // Precio de campaña: el valor que se repite en una cuarta parte o más de la cartera.
  const cuenta: Record<number, number> = {}
  for (const { l } of conPres) cuenta[Number(l.presupuesto_estimado)] = (cuenta[Number(l.presupuesto_estimado)] || 0) + 1
  const top = Object.entries(cuenta).map(([v, n]) => [Number(v), n] as [number, number]).sort((a, b) => b[1] - a[1])[0]
  const pctTop = top && conPres.length ? (top[1] / conPres.length) * 100 : 0
  const campana = top && pctTop >= 25 ? { valor: top[0], leads: top[1], porcentaje: Math.round(pctTop) } : null
  const ecos = [...(opts.publicados || []), ...(campana ? [campana.valor] : [])]
  const limpio = (v: number) => v > 0 && !esEcoDePrecio(v, ecos)
  // El monto que alguien simuló en la calculadora es el precio de la unidad que eligió, no su presupuesto.
  const valePresupuesto = (l: Lead) => (l as Lead & { presupuesto_origen?: string }).presupuesto_origen !== 'simulador'

  const porFamilia: Partial<Record<Familia, typeof abiertos>> = {}
  for (const x of abiertos) (porFamilia[x.c.familia] ||= []).push(x)

  const familias: TicketFamilia[] = (Object.entries(porFamilia) as [Familia, typeof abiertos][]).map(([familia, xs]) => {
    // La cotización es el dato más firme y no se limpia: alguien puso ese número por ese cliente.
    const cotizados = xs.map((x) => Number(x.l.cotizacion_monto) || 0).filter((v) => v > 0)
    const declarados = xs.filter((x) => valePresupuesto(x.l)).map((x) => Number(x.l.presupuesto_estimado) || 0).filter((v) => v > 0)
    const confirmados = xs.filter((x) => AVANZADAS.includes(String(x.l.stage)) && valePresupuesto(x.l)).map((x) => Number(x.l.presupuesto_estimado) || 0).filter(limpio)
    const declaradosLimpios = declarados.filter(limpio)
    const descartados = declarados.length - declaradosLimpios.length

    let propio: number | null = null, n = 0, calidad: TicketFamilia['calidad'] = 'insuficiente', que = 'presupuestos limpios'
    if (cotizados.length >= MINIMOS.cotizaciones) { propio = mediana(cotizados); n = cotizados.length; calidad = 'cotizado'; que = 'cotizaciones emitidas' }
    else if (confirmados.length >= MINIMOS.presupuestos) { propio = mediana(confirmados); n = confirmados.length; calidad = 'confirmado'; que = 'presupuestos confirmados' }
    else if (declaradosLimpios.length >= MINIMOS.presupuestos) { propio = mediana(declaradosLimpios); n = declaradosLimpios.length; calidad = 'declarado'; que = 'presupuestos declarados' }
    else n = Math.max(cotizados.length, declaradosLimpios.length)
    const minimo = calidad === 'cotizado' ? MINIMOS.cotizaciones : MINIMOS.presupuestos

    // Hueco de vivienda: lo cubre la capacidad de compra del mercado, con fuente oficial.
    const m = opts.mercado
    const publico = familia === 'vivienda' && m?.ingreso_hogar && m?.tasa && urlDe(m.ingreso_hogar.fuente)
      ? {
          valor: Math.round(precioAlcanzable(m.ingreso_hogar.valor, m.tasa.valor)),
          etiqueta: 'Mercado · INEC + BCE',
          url: urlDe(m.ingreso_hogar.fuente),
          detalle: `Precio de vivienda que alcanza un hogar de Quito con el ingreso mediano de $${Math.round(m.ingreso_hogar.valor)} al mes (INEC), ` +
            `crédito al ${String(m.tasa.valor).replace(".", ",")} % a ${SUPUESTOS_CAPACIDAD.anios} años, cuota del ${SUPUESTOS_CAPACIDAD.cuota_max * 100} % del ingreso y ${SUPUESTOS_CAPACIDAD.entrada * 100} % de entrada.`,
        }
      : null
    const dato = elegirFuente({ valor: propio === null ? null : Math.round(propio), n, minimo, que }, publico)

    return {
      familia, nombre: NOMBRE_FAMILIA[familia], compara_con: COMPARA_CON[familia] || '—',
      leads: xs.length, datos_usados: n, ticket: dato.valor,
      calidad: (dato.fuente.tipo === 'mercado' ? 'mercado' : dato.valor === null ? 'insuficiente' : calidad) as TicketFamilia['calidad'],
      descartados_por_eco: descartados, explicacion: dato.fuente.detalle, fuente: dato.fuente,
    }
  }).sort((a, b) => b.leads - a.leads)

  const orig: Record<string, { leads: number; ganados: number; con_presupuesto: number }> = {}
  for (const { l } of reales) {
    const k = String(l.source || 'sin origen')
    orig[k] ||= { leads: 0, ganados: 0, con_presupuesto: 0 }
    orig[k].leads++
    if (String(l.stage) === 'cerrado_ganado') orig[k].ganados++
    if (Number(l.presupuesto_estimado) > 0) orig[k].con_presupuesto++
  }

  return {
    total_leads: reales.length,
    leads_de_prueba: clas.length - reales.length,
    con_presupuesto: conPres.length,
    campana,
    desde_anuncio: reales.filter((x) => x.c.vino_de_anuncio).length,
    familias,
    porOrigen: Object.entries(orig).map(([origen, v]) => ({ origen, ...v })).sort((a, b) => b.leads - a.leads),
  }
}

/** El ticket de una familia concreta, o null si no hay con qué. Es lo que deben usar los cruces. */
export function ticketDe(perfil: PerfilDemanda | null | undefined, familia: Familia) {
  return perfil?.familias.find((f) => f.familia === familia) || null
}
