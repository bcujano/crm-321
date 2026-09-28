// Resultados de marketing (R23 del recorrido de Byron: «métele todos los juguetes, quiero poder
// gerenciar el marketing desde aquí»).
//
// Junta en una pantalla lo que antes estaba en cuatro sitios: lo que se gastó en Meta y qué devolvió,
// lo que se publicó y a cuánta gente llegó, cuántos leads entraron al CRM y por qué canal, y el plan
// del mes contra lo que de verdad salió.
//
// Aquí solo hay tipos y cuentas. La ruta `/api/marketing/resultados` trae los datos; las lecturas se
// calculan con esos datos y **ninguna la escribe un modelo de lenguaje**. Si falta el dato, la lectura
// no aparece.
//
// Atribución (E10 del docs/12, 2026-09-28): los leads guardan el anuncio de Meta por el que llegaron
// (`leads.anuncio_id`, el primero que tocaron). Con eso el costo por lead POR ANUNCIO es exacto. El
// costo por lead mensual sigue siendo «gasto del mes ÷ leads del mes», porque entran leads por otros
// canales, y se dice.

import type { Lectura } from './hoy-lectura'
import type { PerfilDemanda } from './demanda'

export type { Lectura }

export type MesPauta = {
  mes: string // 'YYYY-MM'
  gasto: number
  alcance: number
  impresiones: number
  clics: number
  /** Conversaciones de WhatsApp/Messenger/Instagram que Meta cuenta como iniciadas por un anuncio. */
  conversaciones: number
  /** Formularios de contacto que Meta cuenta como lead. */
  formularios: number
}

export type MesLeads = { mes: string; total: number; por_canal: Record<string, number> }

export type PiezaOrganica = {
  fecha: string
  formato: string
  alcance: number | null
  guardados: number | null
  compartidos: number | null
  me_gusta: number | null
  comentarios: number | null
  enlace: string
}

export type Canal = {
  canal: string
  etiqueta: string
  leads: number
  /** Leads que pasaron de «contactado»: calificado, cotizado, videollamada, negociación o ganado. */
  avanzados: number
  cotizados: number
  ganados: number
  ingreso: number
}

/** Leads que llegaron por un anuncio concreto, contra lo que Meta dice que costó ese anuncio. */
export type FilaAnuncio = Omit<Canal, 'canal' | 'etiqueta'> & {
  anuncio_id: string
  nombre: string | null
  /** Gasto de toda la vida del anuncio. null = Meta no respondió o el anuncio no aparece en la cuenta. */
  gasto: number | null
  conversaciones: number | null
}

/** Criterio único de «avanzó / cotizado / venta» para canales y anuncios. */
const AVANZADAS = ['calificado', 'cotizado', 'videollamada', 'negociacion', 'cerrado_ganado']
const COTIZADAS = ['cotizado', 'videollamada', 'negociacion', 'cerrado_ganado']
export function sumarAvance(
  c: { leads: number; avanzados: number; cotizados: number; ganados: number; ingreso: number },
  l: { stage?: string | null; cotizacion_monto?: number | null; monto_cerrado?: number | null },
) {
  c.leads++
  if (AVANZADAS.includes(String(l.stage))) c.avanzados++
  if (Number(l.cotizacion_monto) > 0 || COTIZADAS.includes(String(l.stage))) c.cotizados++
  if (String(l.stage) === 'cerrado_ganado') { c.ganados++; c.ingreso += Number(l.monto_cerrado) || 0 }
}

export type PlanMes = {
  id: string
  mes: string
  estado: string
  objetivos: string[]
  planeadas: number
  por_estado: Record<string, number>
  /** Piezas cuya fecha ya pasó y no se publicaron. */
  atrasadas: number
  proxima: string | null
}

export type CuentaIG = {
  cuenta: string
  categoria: string
  seguidores: number
  tasa_interaccion: number
  fecha: string
  propia: boolean
}

export type ResultadosMarketing = {
  generado: string
  pauta: { meses: MesPauta[]; cuenta: string; error?: string }
  organico: {
    piezas: PiezaOrganica[]
    cuenta28: { alcance: number | null; visitas_perfil: number | null; clics_web: number | null }
    error?: string
  }
  leads: { meses: MesLeads[]; canales: Canal[]; primer_mes: string | null }
  campana: PerfilDemanda['campana']
  planes: PlanMes[]
  competencia: CuentaIG[]
  audiencia: Audiencia
  /** Leads atribuidos a su anuncio de Meta. `total` = leads del CRM sin los de prueba. */
  anuncios: { filas: FilaAnuncio[]; atribuidos: number; total: number; error?: string }
}

export type Segmento = { etiqueta: string; valor: number }
export type SegmentoPauta = { etiqueta: string; gasto: number; conversaciones: number | null }
export type Audiencia = {
  seguidores_ig: number | null
  seguidores_fb: number | null
  ciudades: Segmento[]
  edades: Segmento[]
  generos: Segmento[]
  /** Gasto de los últimos 12 meses por región (Meta no reporta conversaciones por región). */
  pauta_region: SegmentoPauta[]
  /** Gasto y conversaciones por edad y género, últimos 12 meses. */
  pauta_edad_genero: SegmentoPauta[]
  error?: string
}

export const usd = (n: number, dec = 0) =>
  '$' + n.toLocaleString('es-EC', { minimumFractionDigits: dec, maximumFractionDigits: dec })
const num = (n: number) => Math.round(n).toLocaleString('es-EC')
const plural = (n: number, uno: string, varios: string) => `${num(n)} ${n === 1 ? uno : varios}`
const dec1 = (n: number) => n.toLocaleString('es-EC', { maximumFractionDigits: 1 })

export function mediana(xs: number[]) {
  if (!xs.length) return 0
  const o = [...xs].sort((a, b) => a - b)
  const m = Math.floor(o.length / 2)
  return o.length % 2 ? o[m] : (o[m - 1] + o[m]) / 2
}

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
export const nombreMes = (ym: string) => {
  const [y, m] = ym.split('-').map(Number)
  return `${MESES[m - 1]} ${String(y).slice(2)}`
}
const MESES_LARGO = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
/** Para escribir dentro de una frase: «mayo de 2026», no «may 26». */
export const mesLargo = (ym: string) => {
  const [y, m] = ym.split('-').map(Number)
  return `${MESES_LARGO[m - 1]} de ${y}`
}
// Una fecha sola ('2026-09-21') se lee como medianoche UTC y en Ecuador caía el día anterior: se ancla
// al mediodía para que el día que se muestra sea el que dice el dato.
export const fechaCorta = (iso: string) =>
  new Date(/^\d{4}-\d{2}-\d{2}$/.test(iso) ? `${iso}T12:00:00Z` : iso).toLocaleDateString('es-EC', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'America/Guayaquil' })
export const diasDesde = (iso: string | null | undefined) =>
  iso ? Math.floor((Date.now() - new Date(iso).getTime()) / 86400000) : null

/** Los últimos `n` meses terminando en el actual, en formato 'YYYY-MM'. */
export function ultimosMeses(n: number, hoy = new Date()) {
  const out: string[] = []
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(hoy.getUTCFullYear(), hoy.getUTCMonth() - i, 1))
    out.push(d.toISOString().slice(0, 7))
  }
  return out
}

/** Una fila por mes con la pauta y los leads juntos: es lo que pinta el gráfico. */
export function serieMensual(r: ResultadosMarketing) {
  const leads = Object.fromEntries(r.leads.meses.map((m) => [m.mes, m.total]))
  return r.pauta.meses.map((p) => ({
    mes: p.mes,
    etiqueta: nombreMes(p.mes),
    gasto: p.gasto,
    conversaciones: p.conversaciones,
    // Antes del primer lead el CRM no existía: ahí no hay «cero leads», hay «sin dato».
    leads: r.leads.primer_mes && p.mes >= r.leads.primer_mes ? leads[p.mes] || 0 : null,
  }))
}

export function totales(r: ResultadosMarketing) {
  const m = r.pauta.meses
  const gasto = m.reduce((s, x) => s + x.gasto, 0)
  const conversaciones = m.reduce((s, x) => s + x.conversaciones, 0)
  const alcance = m.reduce((s, x) => s + x.alcance, 0)
  const conGasto = m.filter((x) => x.gasto > 0)
  const ultimoGasto = conGasto.length ? conGasto[conGasto.length - 1].mes : null
  const leads12 = r.leads.meses.filter((x) => m.some((p) => p.mes === x.mes)).reduce((s, x) => s + x.total, 0)
  // El costo por lead solo puede usar el gasto de los meses en que el CRM ya registraba leads: el gasto
  // de antes no tiene leads contra qué dividirse (salió en la prueba con datos reales: daba $1,74 en vez
  // de $0,35 porque sumaba seis meses de pauta anteriores al CRM).
  const primer = r.leads.primer_mes
  const gastoConCRM = primer ? m.filter((x) => x.mes >= primer).reduce((s, x) => s + x.gasto, 0) : 0
  const ultimaPieza = r.organico.piezas.map((p) => p.fecha).sort().pop() || null
  return {
    gasto, conversaciones, alcance, leads12, ultimoGasto, ultimaPieza, gastoConCRM,
    costoLead: gastoConCRM > 0 && leads12 > 0 ? gastoConCRM / leads12 : null,
    costoConversacion: conversaciones > 0 ? gasto / conversaciones : null,
    diasSinPublicar: diasDesde(ultimaPieza),
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// LECTURAS · qué decisión sale de lo que se ve, sin repetirlo.
// ─────────────────────────────────────────────────────────────────────────────
export function lecturaMarketing(r: ResultadosMarketing): Lectura[] {
  const c: Lectura[] = []
  const t = totales(r)
  const serie = serieMensual(r)

  // 1. Con pauta y sin pauta. Solo cuenta los meses en que el CRM ya existía y el mes actual se deja
  //    fuera porque está a medias.
  const actual = new Date().toISOString().slice(0, 7)
  const comparables = serie.filter((s) => s.leads !== null && s.mes !== actual)
  const con = comparables.filter((s) => s.gasto > 0)
  const sin = comparables.filter((s) => s.gasto === 0)
  if (con.length >= 2 && sin.length >= 2) {
    const lCon = con.reduce((s, x) => s + (x.leads || 0), 0) / con.length
    const lSin = sin.reduce((s, x) => s + (x.leads || 0), 0) / sin.length
    if (lCon > lSin * 2) {
      c.push({
        titulo: 'Sin publicidad, los leads casi desaparecen',
        texto:
          `En los ${con.length} meses con pauta entraron en promedio ${dec1(lCon)} leads por mes; en los ${sin.length} ` +
          `meses sin pauta, ${dec1(lSin)}. Hoy el negocio no tiene una fuente de clientes que funcione sola: ni el ` +
          `orgánico, ni referidos, ni portales llenan el embudo. Apagar la pauta no ahorra: vacía el embudo del que ` +
          `salen las ventas de los meses siguientes.`,
        fuente: `Leads creados en el CRM por mes contra gasto mensual de la cuenta de anuncios de Meta (${con.map((x) => x.etiqueta).join(', ')} con pauta; ${sin.map((x) => x.etiqueta).join(', ')} sin pauta)`,
        tono: 'alerta',
        para: 'Dirección',
        cruzar: { texto: 'Publicidad, para preparar la próxima campaña', href: '/marketing/publicidad' },
      })
    }
  }

  // 2. Silencio en redes.
  if (t.diasSinPublicar !== null && t.diasSinPublicar > 21) {
    c.push({
      titulo: `Instagram lleva ${t.diasSinPublicar} días sin una publicación`,
      texto:
        `La última pieza salió el ${fechaCorta(t.ultimaPieza!)}. Mientras la cuenta está callada nadie nuevo la ` +
        `descubre, y quien llega por un anuncio encuentra un perfil detenido en el tiempo. Si el plan del mes ya está ` +
        `aprobado, lo urgente es que las piezas salgan en su fecha.`,
      fuente: 'Fecha de la última publicación de la cuenta de Instagram, leída de Meta',
      tono: 'alerta',
      para: 'Quien gestiona el contenido',
      cruzar: { texto: 'Contenido, para ver qué hay en cola', href: '/marketing/contenido' },
    })
  }

  // 3. Precio de una conversación, y lo que realmente frena.
  const utiles = r.pauta.meses.filter((m) => m.conversaciones >= 10)
  if (utiles.length) {
    const ult = utiles[utiles.length - 1]
    const costo = ult.gasto / ult.conversaciones
    const leadsMes = r.leads.meses.find((m) => m.mes === ult.mes)?.total || 0
    c.push({
      titulo: `Cada conversación costó ${usd(costo, 2)} en ${mesLargo(ult.mes)}`,
      texto:
        `Con ${usd(ult.gasto, 2)} de pauta Meta contó ${plural(ult.conversaciones, 'conversación iniciada', 'conversaciones iniciadas')}` +
        (leadsMes ? ` y ese mes entraron ${plural(leadsMes, 'lead', 'leads')} al CRM (${usd(ult.gasto / leadsMes, 2)} por lead)` : '') +
        `. A ese precio, $100 abrirían unas ${num(100 / costo)} conversaciones: conseguir gente que escriba no es el ` +
        `problema. Lo que decide si esa plata vuelve es cuántas de ellas se convierten en cotización.`,
      fuente: `Gasto y conversaciones iniciadas de la cuenta de anuncios de Meta en ${mesLargo(ult.mes)}; leads del CRM creados ese mes, por cualquier canal (gasto del mes ÷ leads del mes). El costo exacto por anuncio está en «Leads por anuncio»`,
      tono: 'dato',
      para: 'Dirección y quien maneja la pauta',
      cruzar: { texto: 'Cruce «Qué canal deja plata»', href: '/cruce?c=canal-rentable' },
    })
  }

  // 3b. Qué anuncio trajo a quién (E10). Solo anuncios con 10 o más leads, igual que los canales.
  const fuertes = r.anuncios.filas.filter((a) => a.leads >= 10 && a.gasto !== null && a.gasto > 0)
  if (fuertes.length) {
    const a = fuertes[0]
    const deAnuncio = r.anuncios.filas.reduce((s, x) => s + x.leads, 0)
    const pct = (x: number, de: number) => Math.round((x / de) * 100)
    const otros = r.anuncios.filas.filter((x) => x !== a && x.leads > 0)
    c.push({
      titulo: `«${a.nombre || a.anuncio_id}» trajo ${pct(a.leads, deAnuncio)} % de los leads que llegaron por un anuncio`,
      texto:
        `${plural(a.leads, 'lead', 'leads')} a ${usd(a.gasto! / a.leads, 2)} cada uno, y ${pct(a.avanzados, a.leads)} % pasó de ` +
        `«contactado»` + (a.cotizados ? ` (${plural(a.cotizados, 'cotizado', 'cotizados')})` : '') + '. ' +
        (otros.length
          ? `Los otros ${plural(otros.length, 'anuncio', 'anuncios')} sumaron ${plural(otros.reduce((s, x) => s + x.leads, 0), 'lead', 'leads')}: ` +
            `con tan pocos no se puede decir cuál funciona mejor. `
          : '') +
        `Un anuncio que concentra casi toda la cartera define quién te escribe: antes de repetirlo, mira en «Por dónde ` +
        `entran» si esos leads avanzan tanto como los de otros canales.`,
      fuente: `Leads del CRM con el anuncio de Meta por el que llegaron (${r.anuncios.atribuidos} de ${r.anuncios.total}); gasto de toda la vida del anuncio, leído de Meta`,
      tono: 'dato',
      para: 'Dirección y quien maneja la pauta',
      cruzar: { texto: 'Anuncios, para confirmar su producto y precio', href: '/marketing/anuncios' },
    })
  }

  // 4. La pauta trajo un solo producto.
  if (r.campana) {
    c.push({
      titulo: 'La última pauta trajo interesados en un solo producto',
      texto:
        `${r.campana.porcentaje} % de los leads con presupuesto (${plural(r.campana.leads, 'lead', 'leads')}) traen ` +
        `exactamente ${usd(r.campana.valor)}, que es el precio del anuncio y no lo que esa gente puede pagar. ` +
        `Antes de volver a pautar, decide qué producto quieres vender: la campaña define quién te escribe, y con ello ` +
        `todo lo que el CRM concluye sobre «tu cliente».`,
      fuente: 'Presupuesto repetido en la cartera de leads, detectado por la depuración de demanda',
      tono: 'alerta',
      para: 'Dirección',
      cruzar: { texto: 'Cruce «Demanda depurada por producto»', href: '/cruce?c=demanda-depurada' },
    })
  }

  // 5. Qué canal avanza más. Se exige volumen mínimo para no comparar contra dos leads.
  const canales = r.leads.canales.filter((x) => x.leads >= 10)
  if (canales.length >= 2) {
    const tasa = (x: Canal) => (x.avanzados / x.leads) * 100
    const orden = [...canales].sort((a, b) => tasa(b) - tasa(a))
    const mejor = orden[0], peor = orden[orden.length - 1]
    const ganados = r.leads.canales.reduce((s, x) => s + x.ganados, 0)
    if (tasa(mejor) - tasa(peor) >= 10) {
      c.push({
        titulo: `Los leads de ${mejor.etiqueta} avanzan más que los de ${peor.etiqueta}`,
        texto:
          `De ${mejor.etiqueta} pasó de «contactado» el ${tasa(mejor).toFixed(0)} % (${mejor.avanzados} de ${mejor.leads}); ` +
          `de ${peor.etiqueta}, el ${tasa(peor).toFixed(0)} % (${peor.avanzados} de ${peor.leads}). ` +
          (ganados === 0
            ? 'Todavía no hay ventas cerradas en el CRM, así que esto mide interés, no plata: sirve para decidir dónde poner el siguiente dólar, no para juzgar la campaña.'
            : 'Compáralo con el ingreso por lead antes de mover presupuesto.'),
        fuente: 'Etapa actual de los leads del CRM por canal de origen, canales con al menos 10 leads. El CRM mueve la etapa con reglas fijas (cita, cotización, mensajes), no por criterio de una persona',
        tono: 'oportunidad',
        para: 'Quien maneja la pauta',
        cruzar: { texto: 'Cruce «Qué canal deja plata»', href: '/cruce?c=canal-rentable' },
      })
    }
  }

  // 6. Qué pieza funcionó, para repetirla.
  const conAlcance = r.organico.piezas.filter((p) => (p.alcance || 0) > 0)
  if (conAlcance.length >= 5) {
    const med = mediana(conAlcance.map((p) => p.alcance || 0))
    const valor = (p: PiezaOrganica) => (p.guardados || 0) + (p.compartidos || 0)
    const top = [...conAlcance].sort((a, b) => valor(b) - valor(a))[0]
    if (med > 0 && (top.alcance || 0) >= med * 1.5) {
      c.push({
        titulo: `Una pieza llegó a ${dec1((top.alcance || 0) / med)} veces la gente de una publicación normal`,
        texto:
          `El ${top.formato.toLowerCase()} del ${fechaCorta(top.fecha)} alcanzó ${num(top.alcance || 0)} cuentas contra una ` +
          `mediana de ${num(med)}, y sumó ${num(valor(top))} guardados y compartidos. Guardar y compartir es la señal de ` +
          `que el contenido le sirvió a alguien. Ese tema y ese formato son los que hay que repetir antes de inventar otros.`,
        fuente: `Alcance, guardados y compartidos de las últimas ${conAlcance.length} publicaciones de Instagram, leídos de Meta`,
        tono: 'oportunidad',
        para: 'Quien produce el contenido',
        cruzar: { texto: 'Ver la pieza en Instagram', href: top.enlace },
      })
    }
  }

  // 7. El plan contra lo ejecutado.
  const hoy = new Date().toISOString().slice(0, 10)
  for (const p of r.planes) {
    const publicadas = p.por_estado['publicado'] || 0
    const vencido = p.mes.slice(0, 7) < hoy.slice(0, 7)
    const enCurso = p.mes.slice(0, 7) === hoy.slice(0, 7)
    if ((vencido || enCurso) && p.planeadas > 0 && publicadas === 0) {
      c.push({
        titulo: `El plan de ${mesLargo(p.mes.slice(0, 7))} no publicó ninguna de sus ${p.planeadas} piezas`,
        texto:
          `El plan quedó en estado «${p.estado}» y ninguna pieza llegó a publicarse. No es un problema de ideas sino de ` +
          `ejecución: el plan existe y nadie lo empujó hasta el final. Si pasa dos meses seguidos, el Director de ` +
          `marketing está trabajando para nada.`,
        fuente: 'Plan del mes del Director de marketing y estado de sus piezas en la cola de publicación',
        tono: 'alerta',
        para: 'Dirección',
        cruzar: { texto: 'Estrategia, para revisar el plan', href: '/marketing/estrategia' },
      })
    } else if (p.atrasadas > 0) {
      c.push({
        titulo: `${plural(p.atrasadas, 'pieza atrasada', 'piezas atrasadas')} del plan de ${mesLargo(p.mes.slice(0, 7))}`,
        texto: `Su fecha ya pasó y no se publicaron. Cada una que se salta es un hueco en el calendario que el algoritmo cobra.`,
        fuente: 'Piezas del plan con fecha vencida y sin publicar',
        tono: 'alerta',
        para: 'Quien gestiona el contenido',
        cruzar: { texto: 'Contenido, para destrabarlas', href: '/marketing/contenido' },
      })
    }
  }

  // 8. Contra la competencia, con la misma vara.
  const propia = r.competencia.find((x) => x.propia)
  const pares = r.competencia.filter((x) => !x.propia && ['inmobiliario', 'cargotectura'].includes(x.categoria) && x.tasa_interaccion > 0)
  if (propia && pares.length >= 5) {
    const med = mediana(pares.map((x) => x.tasa_interaccion))
    const debajo = pares.filter((x) => x.tasa_interaccion < propia.tasa_interaccion).length
    const pct = (v: number) => (v * 100).toLocaleString('es-EC', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' %'
    // Dentro de ±10 % de la mediana no se declara ganador: con cifras iguales, «mejor» sería ruido.
    const razon = med > 0 ? propia.tasa_interaccion / med : 1
    const nivel = razon > 1.1 ? 'arriba' : razon < 0.9 ? 'abajo' : 'igual'
    c.push({
      titulo: nivel === 'arriba'
        ? 'Tu cuenta interactúa mejor que la mayoría de tu competencia'
        : nivel === 'abajo'
          ? 'Tu cuenta interactúa menos que la mayoría de tu competencia'
          : 'Tu cuenta interactúa como la cuenta típica de tu competencia',
      texto:
        `Tu tasa de interacción es ${pct(propia.tasa_interaccion)} contra una mediana de ${pct(med)} en ${pares.length} ` +
        `cuentas inmobiliarias y de cargotectura; superas a ${debajo}. Con ${num(propia.seguidores)} seguidores, ` +
        (nivel === 'abajo'
          ? 'publicar más no resuelve: hay que mirar qué publican las cuentas de arriba y por qué les responden.'
          : 'el contenido no es el cuello de botella: lo que falta es constancia y pauta para que lo vea más gente.'),
      fuente: `Medición semanal del Director de marketing sobre Instagram, ${fechaCorta(propia.fecha)}. No incluye las cuentas de referencia internacional`,
      tono: nivel === 'abajo' ? 'alerta' : 'dato',
      para: 'Quien produce el contenido',
    })
  }

  // 9 y 10. Audiencia: dónde está la gente que te sigue contra dónde pones la plata.
  c.push(...lecturaAudiencia(r.audiencia))

  return c
}

/** Las regiones de Meta vienen como «Pichincha Province»; las ciudades como «Quito, Pichincha Province». */
const provinciaDe = (t: string) => (t.split(',').pop() || t).replace(/ Province$/i, '').trim().toLowerCase()

export function lecturaAudiencia(a: Audiencia): Lectura[] {
  const c: Lectura[] = []
  if (!a || a.error) return c

  // Seguidores contra pauta, por provincia.
  const totalSeg = a.ciudades.reduce((s, x) => s + x.valor, 0)
  const totalGasto = a.pauta_region.reduce((s, x) => s + x.gasto, 0)
  if (totalSeg >= 200 && totalGasto >= 50) {
    const seg: Record<string, number> = {}
    for (const x of a.ciudades) seg[provinciaDe(x.etiqueta)] = (seg[provinciaDe(x.etiqueta)] || 0) + x.valor
    const topSeg = Object.entries(seg).sort((x, y) => y[1] - x[1])[0]
    const topGasto = [...a.pauta_region].sort((x, y) => y.gasto - x.gasto)[0]
    const pctGasto = (topGasto.gasto / totalGasto) * 100
    const segEnGasto = seg[provinciaDe(topGasto.etiqueta)] || 0
    if (topSeg && provinciaDe(topGasto.etiqueta) !== topSeg[0]) {
      c.push({
        titulo: `La pauta va a ${topGasto.etiqueta.replace(/ Province$/i, '')}, pero tu audiencia está más en ${topSeg[0].replace(/\b\w/g, (m) => m.toUpperCase())}`,
        texto:
          `El ${pctGasto.toFixed(0)} % del gasto de los últimos 12 meses fue a ${topGasto.etiqueta.replace(/ Province$/i, '')}, ` +
          `donde viven ${num(segEnGasto)} de tus seguidores de las ciudades principales; en ${topSeg[0]} viven ${num(topSeg[1])}. ` +
          `Si vendes en todo el país, probar un conjunto de anuncios aparte para esa provincia es barato y dice rápido si responde.`,
        fuente: 'Seguidores de Instagram por ciudad y gasto de la cuenta de anuncios por región, leídos de Meta',
        tono: 'oportunidad',
        para: 'Quien maneja la pauta',
        cruzar: { texto: 'Publicidad, para armar el conjunto de anuncios', href: '/marketing/publicidad' },
      })
    }
  }

  // El segmento más barato y el más caro por conversación, con volumen mínimo para no concluir de 3 casos.
  const conVolumen = a.pauta_edad_genero.filter((x) => (x.conversaciones || 0) >= 20 && x.gasto > 0)
  if (conVolumen.length >= 3) {
    const costo = (x: SegmentoPauta) => x.gasto / (x.conversaciones || 1)
    const orden = [...conVolumen].sort((x, y) => costo(x) - costo(y))
    const barato = orden[0], caro = orden[orden.length - 1]
    if (costo(caro) >= costo(barato) * 1.8) {
      c.push({
        titulo: `Una conversación de ${barato.etiqueta} cuesta ${usd(costo(barato), 2)}; de ${caro.etiqueta}, ${usd(costo(caro), 2)}`,
        texto:
          `Con el mismo anuncio, conseguir que escriba alguien de ${caro.etiqueta} cuesta ${dec1(costo(caro) / costo(barato))} veces más. ` +
          `Antes de subir el presupuesto, conviene concentrarlo en los grupos que responden barato y revisar si los caros ` +
          `luego compran: si no cotizan, se pueden excluir.`,
        fuente: `Gasto y conversaciones iniciadas por edad y género, últimos 12 meses, grupos con al menos 20 conversaciones (cuenta de anuncios de Meta)`,
        tono: 'oportunidad',
        para: 'Quien maneja la pauta',
      })
    }
  }
  return c
}
