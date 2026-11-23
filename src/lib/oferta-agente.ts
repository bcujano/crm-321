// Oferta vigente en el agente de WhatsApp de 321 (Black Friday de cargotectura, Byron 2026-11-03). Parte pura: textos y control fijo.
// Los datos llegan en vivo de la reserva del Catálogo 321 (lib/oferta-agente-servidor.ts, la misma función que /api/publico/reserva);
// aquí no hay ningún número escrito. Si falta un dato, la frase que lo usa no aparece (regla C).
// Reglas de Byron que se cumplen aquí, sin IA: nunca «IA» (se dice «sistema propio»), «cupos» y nunca «turnos», la oferta se menciona
// una vez a cada lead de cargotectura y sin presionar, a quien escribe «BLACK» se le responde enseguida con el resumen y el enlace,
// con los cupos agotados la oferta se cierra («se agotó», sin segunda tanda), terminada no se menciona, nunca se prometen bonos ni
// fechas que no estén en la oferta, y a quien no tiene terreno no se le promete ninguna fecha.
// Oferta de Byron desde el 2026-11-03 (noche): descuento por tamaño de módulo sobre el precio del catálogo (10 % en 60 m² o más, 5 % en
// 30 m²), el ahorro se dice en dólares y lo calcula el sistema con el precio del catálogo; la reserva de $600 se descuenta completa del
// total y hay 10 días para firmar. Ya no se dice que la reserva «vale» más de lo que se paga.
import { quitarBonosAjenos } from './bonos-agente'

export type Oferta = {
  nombre: string
  hasta: Date
  monto: number // lo que se paga por la reserva (se descuenta completa del total al firmar)
  descuentos: Descuento[] // de mayor a menor tamaño: cada módulo toma el primero cuyo desde_m2 alcanza
  hastaPct: number // el mayor porcentaje: «Hasta 10 % de descuento»
  ahorros: Ahorro[] // ahorro en dólares por módulo del catálogo (lo calcula el sistema; vacío si no se leyó el catálogo)
  diasFirma: number | null
  reembolso: string | null
  cuposTotal: number | null
  cuposQuedan: number | null
  cuposUnidad: string | null // en qué se cuentan los cupos («contenedor»)
  mesFabricacion: string | null
  plazos: string | null // la promesa de plazos con su condición, tal cual
  bonos: { texto: string; precio: string | null; condicion: string | null }[] // capa de la promoción; precio del catálogo, nunca a mano
  permanentes: string[] // textos de la capa permanente de bonos (leerReserva().bonos): el control los acepta; el agente los lee en bloqueBonos
  precio2027: string | null
  enlace: string
  enlaceReserva: string // página de la oferta donde se reserva (COMERCIAL, 2026-11-10: /cargotectura/black-friday)
}

export type Descuento = { desdeM2: number; pct: number }
export type Zona = 'sierra' | 'sierra_resto' | 'costa' | 'oriente'
export type AhorroZona = { zona: Zona; texto: string; precio: number; ahorro: number; final: number } // precio publicado (con flete), ahorro y precio final
export type Ahorro = { nombre: string; m2: number; pct: number; precioDesde: number; precioHasta: number | null; desde: number; hasta: number | null; zonas: AhorroZona[] }
export type ModuloCatalogo = { nombre: string; metros_cuadrados?: unknown; precio?: unknown; precio_desde?: unknown; precio_hasta?: unknown; especificaciones?: unknown }

export type EstadoOferta =
  | { estado: 'apagada' } // interruptor del Panel de Control apagado: el agente sigue como siempre
  | { estado: 'sin_dato'; falta: string[] } // encendido, pero la reserva no trae la oferta completa: no se menciona
  | { estado: 'vencida'; oferta: Oferta }
  | { estado: 'agotada'; oferta: Oferta } // se acabaron los cupos: la oferta se cierra antes de la fecha
  | { estado: 'vigente'; oferta: Oferta }

export type LeadOferta = { id?: string; nombre?: string | null; cargotectura?: boolean | null; tiene_terreno?: boolean | null; presupuesto_estimado?: number | string | null; temperature?: string | null; stage?: string | null } | null

const num = (v: unknown) => (v === null || v === undefined || v === '' || !Number.isFinite(Number(v)) ? null : Number(v))
const txt = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : null)
const usd = (n: number) => '$' + (Number.isInteger(n) ? n.toLocaleString('es-EC').replace(/,/g, '.') : n.toLocaleString('es-EC', { minimumFractionDigits: 2, maximumFractionDigits: 2 }))

/** Fecha de fin: «2026-11-27» se entiende como ese día a las 23:59:59 de Ecuador (UTC−5, sin horario de verano). */
export function fechaFin(v: unknown): Date | null {
  const s = txt(v)
  if (!s) return null
  const d = new Date(/^\d{4}-\d{2}-\d{2}$/.test(s) ? `${s}T23:59:59-05:00` : s)
  return Number.isNaN(d.getTime()) ? null : d
}

/** Arma la oferta desde la reserva. Acepta los nombres acordados con la sesión de la página (docs/handoff/agente-whatsapp.md). */
/** Escalones del descuento (bf-web: `descuentos: [{ desde_m2, porcentaje }]`; si no vienen, `descuento_pct` para todos los módulos). */
export function leerDescuentos(p: Record<string, unknown>): Descuento[] {
  const lista = (Array.isArray(p.descuentos) ? p.descuentos : []).map((d) => (d && typeof d === 'object' ? d : {}) as Record<string, unknown>)
    .map((d) => ({ desdeM2: num(d.desde_m2 ?? d.m2_desde ?? d.desde) ?? 0, pct: num(d.porcentaje ?? d.pct) ?? 0 }))
    .filter((d) => d.pct > 0 && d.pct < 100)
  if (lista.length) return lista.sort((a, b) => b.desdeM2 - a.desdeM2)
  const pct = num(p.descuento_pct)
  return pct && pct > 0 && pct < 100 ? [{ desdeM2: 0, pct }] : []
}

/** Porcentaje que le toca a un módulo según sus m² (null: ese tamaño no tiene descuento). */
export const pctDeModulo = (descuentos: Descuento[], m2: number) => descuentos.find((d) => m2 >= d.desdeM2)?.pct ?? null

// El resto de la Sierra (Loja, Cuenca, Ambato…) paga el precio de la Sierra más el flete (catálogo: flete «fuera de Quito y los valles»).
const ZONAS: [Zona, string, 'sierra' | 'costa' | 'oriente'][] = [['sierra', 'Quito y los valles', 'sierra'], ['sierra_resto', 'resto de la Sierra', 'sierra'], ['costa', 'Costa', 'costa'], ['oriente', 'Amazonía', 'oriente']]

/** Ahorro en dólares por módulo: porcentaje × precio publicado, redondeado al dólar. Precio publicado por zona (bf-redes, generar.py):
 *  el del catálogo de esa zona más el flete por contenedor fuera de Quito y los valles. Sin precios por zona: el rango del catálogo. */
export function calcularAhorros(descuentos: Descuento[], modulos: ModuloCatalogo[]): Ahorro[] {
  return modulos.flatMap((m) => {
    const e = (m.especificaciones && typeof m.especificaciones === 'object' ? m.especificaciones : {}) as Record<string, unknown>
    const m2 = num(m.metros_cuadrados)
    const pct = m2 ? pctDeModulo(descuentos, m2) : null
    if (!m2 || !pct) return []
    const region = (e.precios_region && typeof e.precios_region === 'object' ? e.precios_region : {}) as Record<string, unknown>
    const flete = (num(e.flete_contenedor) ?? 0) * (num(e.contenedores) ?? 0)
    const zonas = ZONAS.flatMap(([zona, texto, columna]) => {
      const base = num(region[columna]); if (!base) return []
      // Sobre el precio sin redondear, como bf-web (ahorroOferta) y bf-redes: el redondeo va al final de cada cifra.
      const exacto = base + (zona !== 'sierra' ? flete : 0), ahorro = Math.round(exacto * pct / 100)
      return [{ zona, texto, precio: Math.round(exacto), ahorro, final: Math.round(exacto - ahorro) }]
    })
    const desde = num(m.precio) ?? num(m.precio_desde), hasta = num(m.precio) ? null : num(m.precio_hasta)
    if (!zonas.length && !desde) return []
    const ahorros = zonas.length ? zonas.map((z) => z.ahorro) : [Math.round(desde! * pct / 100), ...(hasta && hasta > desde! ? [Math.round(hasta * pct / 100)] : [])]
    const precios = zonas.length ? zonas.map((z) => z.precio) : [desde!, ...(hasta && hasta > desde! ? [hasta] : [])]
    const min = Math.min(...ahorros), max = Math.max(...ahorros)
    return [{ nombre: m.nombre, m2, pct, precioDesde: Math.min(...precios), precioHasta: precios.length > 1 ? Math.max(...precios) : null, desde: min, hasta: max > min ? max : null, zonas }]
  })
}

export function armarOferta(reserva: { monto?: unknown; dias?: unknown; reembolso?: unknown; promo?: unknown; bonos?: unknown } | null, enlace: string, ahora = new Date(), modulos: ModuloCatalogo[] = []): Exclude<EstadoOferta, { estado: 'apagada' }> {
  const p = (reserva?.promo && typeof reserva.promo === 'object' ? reserva.promo : null) as Record<string, unknown> | null
  if (!reserva || !p) return { estado: 'sin_dato', falta: [!reserva ? 'reserva' : 'promo'] }
  // Byron la cerró antes de tiempo (`cerrada`, bf-web): no se menciona y nunca se dice que «terminó el 27».
  if (p.cerrada === true) return { estado: 'sin_dato', falta: ['cerrada por Byron'] }
  // `termina` (lib/oferta-reserva.ts) es EXCLUSIVO: 2026-11-28T00:00-05:00 → el último instante es el 27-nov 23:59:59.
  const termina = fechaFin(p.termina)
  const hasta = termina ? new Date(termina.getTime() - 1) : fechaFin(p.hasta ?? p.fin ?? p.fecha_fin)
  const empieza = fechaFin(p.empieza)
  const monto = num(p.monto_reserva ?? reserva.monto)
  const descuentos = leerDescuentos(p)
  const falta = [!hasta && 'fecha de fin', !monto && 'monto de la reserva', !descuentos.length && 'porcentaje de descuento'].filter(Boolean) as string[]
  if (falta.length || !hasta || !monto || !descuentos.length) return { estado: 'sin_dato', falta }
  if (empieza && ahora.getTime() < empieza.getTime()) return { estado: 'sin_dato', falta: ['todavía no empieza'] }
  const oferta: Oferta = {
    nombre: (txt(p.nombre) || 'Black Friday').replace(/\s+de\s+cargotectura$/i, ''),
    hasta, monto, descuentos, hastaPct: Math.max(...descuentos.map((d) => d.pct)), ahorros: calcularAhorros(descuentos, modulos),
    diasFirma: num(p.dias_firma ?? reserva.dias),
    reembolso: txt(p.texto_reserva) || txt(p.reembolso) || txt(reserva.reembolso),
    cuposTotal: num(p.cupos ?? p.cupos_total),
    cuposQuedan: p.cupos_llenos === true ? 0 : num(p.cupos_quedan),
    cuposUnidad: txt(p.cupos_unidad),
    mesFabricacion: txt(p.cupos_mes ?? p.mes_fabricacion),
    plazos: txt(p.plazos),
    bonos: (Array.isArray(p.bonos) ? p.bonos : []).map((b) => (b && typeof b === 'object' ? b : {}) as Record<string, unknown>)
      .map((b) => ({ texto: txt(b.texto) || '', precio: txt(b.precio) || txt(b.etiqueta), condicion: txt(b.condicion) })).filter((b) => b.texto),
    permanentes: (Array.isArray(reserva.bonos) ? reserva.bonos : []).map((b) => { const x = (b || {}) as Record<string, unknown>; return [txt(x.texto), txt(x.detalle)].filter(Boolean).join(' ') }).filter(Boolean),
    precio2027: txt(p.precio_siguiente ?? p.precio_2027),
    enlace,
    // `promo.pagina` si la oferta la trae; si no, la página de la oferta bajo la de cargotectura (bf-web: /cargotectura/black-friday).
    enlaceReserva: txt(p.pagina) || `${enlace.replace(/\/$/, '')}/black-friday`,
  }
  if (ahora.getTime() > hasta.getTime()) return { estado: 'vencida', oferta }
  return p.cupos_llenos === true ? { estado: 'agotada', oferta } : { estado: 'vigente', oferta }
}

/** «viernes 27 de noviembre a las 23:59» en hora de Ecuador. */
export function cierreTexto(d: Date) {
  const f = new Intl.DateTimeFormat('es-EC', { timeZone: 'America/Guayaquil', weekday: 'long', day: 'numeric', month: 'long' }).format(d).replace(',', '')
  const h = new Intl.DateTimeFormat('es-EC', { timeZone: 'America/Guayaquil', hour: '2-digit', minute: '2-digit', hour12: false }).format(d)
  return `${f} a las ${h}`
}

const pct = (n: number) => `${String(n).replace('.', ',')} %`
/** «10 % en los módulos de 60 m² o más y 5 % en los de 30 m²», de los escalones de la oferta. */
export function escalonesTexto(o: Oferta) {
  if (o.descuentos.length === 1 && !o.descuentos[0].desdeM2) return `${pct(o.descuentos[0].pct)} sobre el precio del catálogo`
  const partes = o.descuentos.map((d, i) => {
    const siguiente = o.descuentos[i - 1] // escalón más grande
    const rango = i === 0 ? `los módulos de ${d.desdeM2} m² o más` : siguiente && siguiente.desdeM2 - d.desdeM2 <= 30 ? `los de ${d.desdeM2} m²` : `los de ${d.desdeM2} m² o más`
    return `${pct(d.pct)} en ${rango}`
  })
  return `${partes.slice(0, -1).join(', ')}${partes.length > 1 ? ' y ' : ''}${partes.at(-1)}, sobre el precio del catálogo`
}

/** El ahorro en dólares de un módulo, como se le dice al cliente («$4.194» o «de $3.780 a $4.194»). */
export const ahorroTexto = (a: Ahorro) => (a.hasta ? `de ${usd(a.desde)} a ${usd(a.hasta)}` : usd(a.desde))
/** Por zona, para el agente: «Quito y los valles $36.728 (ahorras $4.081) · Costa $39.906 (ahorras $4.434) · …», + IVA, flete incluido. */
export const ahorroZonasTexto = (a: Ahorro) => a.zonas.length
  ? a.zonas.map((z) => `${z.texto} ${usd(z.final)} (antes ${usd(z.precio)}, ahorras ${usd(z.ahorro)})`).join(' · ')
  : `ahorras ${ahorroTexto(a)}`

/** El resumen corto que va al cliente. Sin terreno: sin fechas de fabricación. Cada frase aparece solo si su dato existe. */
export function resumenOferta(o: Oferta, opts: { sinTerreno?: boolean } = {}) {
  const partes = [`${o.nombre}: hasta ${pct(o.hastaPct)} de descuento en cargotectura (${escalonesTexto(o)}).`,
    `Reservas con ${usd(o.monto)}, que se descuentan completos del total${o.diasFirma ? `, y tienes ${o.diasFirma} días para firmar` : ''}.`]
  if (opts.sinTerreno) partes.push('Te congela el precio, y la fecha de fabricación se define cuando tengas el terreno.')
  else partes.push('Los cupos son limitados.')
  partes.push(`La reserva cierra el ${cierreTexto(o.hasta)}.`)
  if (o.precio2027) partes.push(o.precio2027)
  partes.push(`Arma tu proyecto y reserva aquí: ${o.enlace}`)
  return partes.join(' ')
}

// ── Qué dijo el cliente ──
const PREGUNTA = /\bblack\b|black\s*friday|\bpromo(ci[oó]n)?\b|\boferta\b|\bdescuento\b|\bcupos?\b/i
const RESERVAR = /\breserv(a|ar|o|e|ar[ée]|amos)\b|\bseparar\s+(el\s+|mi\s+)?cupo\b|c[oó]mo\s+(pago|pagar|deposito|transfiero)|\bquiero\s+(pagar|firmar)\b|link\s+de\s+pago/i
export const preguntaPorOferta = (m: string) => PREGUNTA.test(m || '') || RESERVAR.test(m || '')
export const pideReservar = (m: string) => RESERVAR.test(m || '')

// ── Qué dice la respuesta ──
// El ahorro en dólares del módulo que quiere no cuenta como «mencionar la oferta»: es la respuesta a lo que pregunta (y se revisa aparte).
const MENCION = /black\s*friday|hasta\s+(un\s+)?\d+\s?%|\d+\s?%\s+de\s+descuento|vale\s+\$\s?1[.,]?200|\breserva\b[^.!?\n]{0,60}\bvale\b|\bcupos?\b[^.!?\n]{0,40}(diciembre|fabricaci[oó]n)|precio\s+2026/i
export const mencionaOferta = (t: string) => MENCION.test(t || '')
// Después de la oferta, además de la mención, fuera todo lo que suene a promoción: segunda tanda, descuentos, precio especial o congelado.
const TERMINADA = new RegExp(MENCION.source + String.raw`|segunda\s+tanda|\bpromo(ci[oó]n)?\b|\bdescuento|\bahorr\w*\b[^.!?\n]{0,40}\$|precio\s+(especial|congelado)|congel\w*\s+(el|tu)\s+precio|\bcupos?\b`, 'i')

// Un punto seguido de algo que no es espacio («$1.200», un enlace) no corta la oración.
// «CBR. Byron Cujano» tampoco: el título no cierra la oración.
const oraciones = (t: string) => t.match(/(?:\bCBR\.\s|[^.!?\n]|[.!?](?=\S))+[.!?]*[ \t]*|\n+/g) || [t]
const quitarOraciones = (t: string, re: RegExp) => oraciones(t).filter((o) => !re.test(o)).join('').replace(/\s{2,}/g, ' ').trim()

/** Cómo se nombra a Byron (Byron, 2026-11-03). */
export const BYRON = 'CBR. Byron Cujano, empresario, constructor y CEO de 321 Soluciones Inmobiliarias'
const FECHA_PROMETIDA = /\b(entreg\w*|list[oa]s?|fabric\w*|arranc\w*|empez\w*|instal\w*)\b[^.!?\n]{0,50}\b(diciembre|enero|febrero|marzo|navidad|\d+\s*(semanas|d[ií]as|meses))\b|\b(diciembre|enero)\b[^.!?\n]{0,40}\b(entreg\w*|list[oa]s?|fabric\w*)\b|\b(toma|tarda|demora|dura|en un plazo de)\b[^.!?\n]{0,25}\b\d+(\s*(a|y|-)\s*\d+)?\s*(semanas|d[ií]as|meses)\b/i

/** Plazos y fechas prometidas (Byron, 2026-11-03): sin terreno, ninguna; con terreno, solo las palabras de fecha que trae la oferta. */
export function quitarFechasPrometidas(texto: string, permitidas: string[], sinTerreno: boolean): { texto: string; quitado: boolean } {
  const ok = permitidas.map((f) => f.toLowerCase()).filter((f) => f.length > 4)
  const ajena = (s: string) => FECHA_PROMETIDA.test(s) && (sinTerreno || !ok.some((f) => s.toLowerCase().includes(f)))
  if (!oraciones(texto).some(ajena)) return { texto, quitado: false }
  return { texto: oraciones(texto).filter((s) => !ajena(s)).join('').replace(/\s{2,}/g, ' ').trim(), quitado: true }
}

/**
 * Control fijo de la respuesta del agente (lo llama el supervisor en vivo, antes de enviar). Devuelve el texto final y por qué cambió.
 * Con el interruptor apagado no toca nada.
 */
export function controlarOferta(a: { texto: string; mensajeCliente: string; estado: EstadoOferta; lead: LeadOferta; yaMencionada: boolean; seguimiento?: boolean }): { texto: string; motivos: string[]; mencionada: boolean } {
  const motivos: string[] = []
  let t = a.texto
  if (a.estado.estado === 'apagada') return { texto: t, motivos, mencionada: false }

  if (a.estado.estado !== 'vigente') {
    // Terminada (Byron, 2026-11-03: desde el 28-nov 00:00 «se borra, y nada de promos ni nada»), agotada (se acabaron los cupos) o la
    // reserva ya no trae la promo: ninguna mención, ni segunda tanda ni precios especiales. Si el cliente pregunta, se le dice y se sigue normal.
    if (TERMINADA.test(t)) {
      const limpio = quitarOraciones(t, TERMINADA)
      t = limpio.length >= 8 ? limpio : 'Cuéntame, ¿qué proyecto tienes en mente y en qué zona sería?'
      motivos.push({ vencida: 'La oferta ya terminó', agotada: 'La oferta se agotó', sin_dato: 'La reserva ya no trae la oferta' }[a.estado.estado] + ': se quitó la mención')
    }
    if (PREGUNTA.test(a.mensajeCliente || '') && !/\b(termin|finaliz|agot|ya no est)/i.test(t)) {
      const aviso = a.estado.estado === 'vencida' ? `La promoción ${a.estado.oferta.nombre} terminó el ${cierreTexto(a.estado.oferta.hasta).replace(/ a las .*/, '')}.`
        : a.estado.estado === 'agotada' ? `${a.estado.oferta.nombre} se agotó: ya se tomaron todos los cupos.` : 'Esa promoción ya no está vigente.'
      t = `${aviso} ${t}`.trim()
      motivos.push('Preguntó por la promoción cerrada: se le dijo que terminó')
    }
    return { texto: t, motivos, mencionada: false }
  }

  // Reglas de voz de Byron (IA, cupos, tandas, su título): las mismas aquí, en el setter y en las respuestas de redes.
  const v = reglasDeVoz(t)
  t = v.texto; motivos.push(...v.motivos)

  const o = a.estado.oferta
  const sinTerreno = a.lead?.tiene_terreno === false
  const pregunto = preguntaPorOferta(a.mensajeCliente)

  // Fechas: sin terreno, ninguna. Con terreno, solo las de la oferta (el mes de los cupos y lo que digan sus plazos).
  const fechasOferta = [o.mesFabricacion || '', ...((o.plazos || '').toLowerCase().match(/\p{L}+/gu) || [])].filter((f) => f.length > 4).map((f) => f.toLowerCase())
  const fechaAjena = (s: string) => FECHA_PROMETIDA.test(s) && (sinTerreno || !fechasOferta.some((f) => s.toLowerCase().includes(f)))
  if (oraciones(t).some(fechaAjena)) {
    const limpio = oraciones(t).filter((s) => !fechaAjena(s)).join('').replace(/\s{2,}/g, ' ').trim()
    t = limpio.length >= 8 ? limpio : resumenOferta(o, { sinTerreno })
    motivos.push(sinTerreno ? 'Sin terreno: se quitó la fecha prometida' : 'Fecha que no está en la oferta: quitada')
  }

  // Bonos: solo los de las dos capas (permanente y de la oferta). Una promesa de algo gratis que no es ningún bono se quita, salvo que
  // el cliente lo pida citando una pieza publicada (lib/bonos-agente.ts).
  const b = quitarBonosAjenos(t, a.mensajeCliente, [...o.bonos.map((x) => x.texto), ...o.permanentes])
  if (b.quitado) { t = b.texto; motivos.push('Bono que no está en la oferta: quitado') }

  // La oferta vieja («tu reserva de $600 vale $1.200») ya no existe (Byron, 2026-11-03): ninguna frase así sale.
  if (oraciones(t).some((s) => VALE_VIEJO.test(s))) {
    const limpio = quitarOraciones(t, VALE_VIEJO)
    t = limpio.length >= 8 ? limpio : resumenOferta(o, { sinTerreno })
    motivos.push('«La reserva vale más» es de la oferta anterior: quitado')
  }

  // Los precios de cargotectura del catálogo son + IVA (`mas_iva`): nunca «incluye IVA».
  const iva = t.replace(/\b(ya\s+)?incluye\s+(el\s+)?IVA\b/gi, 'es + IVA').replace(/\bcon\s+(el\s+)?IVA\s+incluido\b|\bIVA\s+incluido\b/gi, '+ IVA')
  if (iva !== t) { t = iva; motivos.push('Precio + IVA: se corrigió «incluye IVA»') }

  // Ahorro en dólares: solo cifras que salen de la cuenta del sistema (porcentaje × precio del catálogo, o la suma de varios módulos).
  const ah = revisarAhorros(t, o)
  if (ah.quitado) { t = ah.texto.length >= 8 ? ah.texto : resumenOferta(o, { sinTerreno }); motivos.push('Ahorro en dólares que no sale de la cuenta del sistema: quitado') }

  // Preguntó por la oferta (BLACK, promoción, reservar): descuento, reserva, cierre, precio 2027 y enlace van siempre, enseguida.
  if (pregunto) {
    const tieneDescuento = new RegExp(String.raw`hasta\s+(un\s+)?` + String(o.hastaPct) + String.raw`\s?%`, 'i').test(t)
    // Ya conoce la oferta y el agente le da el ahorro en dólares de lo que quiere armar: no se le repite el resumen, solo el enlace.
    // Igual si ya la conoce y pide reservar: el enlace y el aviso, sin el resumen otra vez.
    const conAhorro = a.yaMencionada && (/\bahorr\w*\b[^.!?\n]{0,60}\$/i.test(t) || pideReservar(a.mensajeCliente))
    if (conAhorro) {
      if (!t.includes(o.enlace)) { t = antesDeLaPregunta(t, `Arma tu proyecto y mira el total exacto aquí: ${o.enlace}`); motivos.push('Ya conoce la oferta: solo se agregó el enlace') }
    } else if (!tieneDescuento) {
      // El resumen completo va primero; del texto del agente se quita lo que el resumen ya dice (reserva, cupos, precio, fechas, enlace).
      // El ahorro en dólares del módulo que quiere (ya revisado arriba) se queda: es lo que el resumen no dice.
      const repetido = new RegExp(MENCION.source + String.raw`|\b(reserv\w*|cupos?|precio\s+20\d\d|fecha de (fabricaci|entrega)\w*)\b|` + escapar(o.enlace), 'i')
      const resto = oraciones(t).filter((s) => !repetido.test(s) || (AHORRO.test(s) && !/hasta\s+(un\s+)?\d+\s?%|\breserv/i.test(s))).join('').replace(/\s{2,}/g, ' ').trim()
      t = `${resumenOferta(o, { sinTerreno })}${resto ? `\n\n${resto}` : ''}`
      motivos.push('Preguntó por la oferta: se agregó el resumen con el enlace')
    } else {
      // El texto del precio 2027 de la oferta reemplaza la versión corta del agente («aseguras el precio 2026»): nunca dos veces.
      if (o.precio2027 && !/2027/.test(t) && /precio\s+2026/i.test(t)) t = quitarOraciones(t, /precio\s+2026/i)
      const faltan = [
        !new RegExp(String.raw`\$\s?` + miles(o.monto) + String.raw`\b`).test(t) ? `Reservas con ${usd(o.monto)}, que se descuentan completos del total${o.diasFirma ? `, y tienes ${o.diasFirma} días para firmar` : ''}.` : '',
        !/(cierra|hasta el)[^.!?\n]{0,40}\d{1,2} de \w+/i.test(t) ? `La reserva cierra el ${cierreTexto(o.hasta)}.` : '',
        o.precio2027 && !/2027/.test(t) ? o.precio2027 : '',
        !t.includes(o.enlace) ? `Arma tu proyecto y reserva aquí: ${o.enlace}` : '',
      ].filter(Boolean)
      if (faltan.length) { t = antesDeLaPregunta(t, faltan.join(' ')); motivos.push('Preguntó por la oferta: se completó el resumen') }
    }
    return { texto: t.trim(), motivos, mencionada: true }
  }

  // Otro servicio (no es cargotectura): la oferta no se le menciona (Byron, 2026-11-07).
  if (a.lead?.cargotectura === false && mencionaOferta(t)) {
    const limpio = quitarOraciones(t, MENCION)
    if (limpio.length >= 8) { t = limpio; motivos.push('No es cargotectura: se quitó la oferta') }
    return { texto: t.trim(), motivos, mencionada: false }
  }
  // Seguimiento automático de cargotectura: cada uno empuja la oferta, aunque ya se le haya contado (Byron, 2026-11-07).
  if (a.seguimiento && a.lead?.cargotectura === true) {
    if (!mencionaOferta(t)) { t = antesDeLaPregunta(t, `Por ${o.nombre}, reservas con ${usd(o.monto)} (se descuenta completa del total), congelas el precio 2026 y recibes hasta ${pct(o.hastaPct)} de descuento, hasta el ${cierreTexto(o.hasta).replace(/ a las .*/, '')}: ${o.enlace}`); motivos.push('Seguimiento de cargotectura sin la oferta: se agregó') }
    return { texto: t.trim(), motivos, mencionada: true }
  }
  // No preguntó y ya se la mencionamos: no se repite (una vez y sin presionar).
  if (a.yaMencionada && mencionaOferta(t)) {
    const limpio = quitarOraciones(t, MENCION)
    if (limpio.length >= 8) { t = limpio; motivos.push('La oferta ya se le mencionó: no se repite') }
  }
  // Lead de cargotectura que aún no la conoce: una sola línea, sin presionar, antes de la pregunta del agente.
  if (!a.yaMencionada && a.lead?.cargotectura === true && !mencionaOferta(t)) {
    t = antesDeLaPregunta(t, lineaOferta(o))
    motivos.push('Lead de cargotectura sin mención: se agregó la oferta una vez')
  }
  return { texto: t.trim(), motivos, mencionada: mencionaOferta(t) }
}

const escapar = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const miles = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '[.,]?')
// Frases con el ahorro o el precio con descuento («ahorras $4.194», «baja de $55.863 a $50.277», «queda en $37.746»).
const AHORRO = /\bahorr\w*|\bte\s+descontamos\b|\bmenos\s+\$|\bqueda(r[ií]a)?\s+en\s+\$|\bbaja\s+(de|a)\s+\$/i
const VALE_VIEJO =/\breserva\b[^.!?\n]{0,60}\bvale\s+\$|vale\s+\$\s?1[.,]?200\b/i

/** Cifras en dólares que el agente puede decir junto a «ahorro»: el ahorro de cada módulo (o la suma de hasta 4 módulos), el precio del
 *  catálogo, el precio con el descuento y la reserva. Lo demás no sale de ninguna cuenta del sistema y se quita (regla C). */
export function revisarAhorros(texto: string, o: Oferta): { texto: string; quitado: boolean } {
  const cifras = (s: string) => [...s.matchAll(/\$\s?(\d{1,3}(?:[.,]\d{3})+|\d+)(?:[.,](\d{1,2}))?(?!\d)/g)].map((m) => Number(m[1].replace(/[.,]/g, '')) + (m[2] ? Number(`0.${m[2]}`) : 0))
  const sueltas = new Set<number>([o.monto])
  const unidades = new Set<number>()
  for (const a of o.ahorros) {
    const pares: [number | null, number | null][] = a.zonas.length ? a.zonas.map((z) => [z.ahorro, z.precio]) : [[a.desde, a.precioDesde], [a.hasta, a.precioHasta]]
    for (const [ah, p] of pares) {
      if (ah === null || p === null) continue
      unidades.add(ah); sueltas.add(Math.round(p)); sueltas.add(Math.round(p - ah))
    }
  }
  // Varios módulos: sumas de hasta 4 ahorros (pares precalculados; 3 o 4 = un par más uno o dos).
  const pares = new Set<number>()
  for (const x of unidades) for (const u of unidades) pares.add(x + u)
  const uno = (n: number) => unidades.has(n) || sueltas.has(n)
  const suma = (n: number) => uno(n) || pares.has(n) || [...pares].some((p) => n - p > 0 && (unidades.has(n - p) || pares.has(n - p)))
  const vale = (n: number) => [Math.round(n) - 1, Math.round(n), Math.round(n) + 1].some(suma)
  const mala = (s: string) => AHORRO.test(s) && cifras(s).some((n) => !vale(n))
  if (!oraciones(texto).some(mala)) return { texto, quitado: false }
  return { texto: oraciones(texto).filter((s) => !mala(s)).join('').replace(/\s{2,}/g, ' ').trim(), quitado: true }
}

/** Inserta una frase antes de la pregunta final del agente (así la respuesta sigue terminando en su única pregunta). */
function antesDeLaPregunta(t: string, frase: string) {
  const partes = oraciones(t.trim())
  const ultima = partes.at(-1) || ''
  if (partes.length > 1 && /\?\s*$/.test(ultima)) return `${partes.slice(0, -1).join('').trim()} ${frase}\n\n${ultima.trim()}`
  return `${t.trim()}\n\n${frase}`
}

/** La mención de una línea para quien no preguntó (sin cupos ni fechas: nada de urgencia). */
export const lineaOferta = (o: Oferta) => `Por cierto: hasta el ${cierreTexto(o.hasta)} tenemos hasta ${pct(o.hastaPct)} de descuento en cargotectura (${o.enlace}).`

/** Reglas de voz de Byron (2026-11-03), sin IA: nunca «IA» (se dice «sistema propio»), «cupo» y nunca «turno», solo «cupos limitados»
 *  (nunca cuántos quedan), nada de tandas (información interna) y Byron con su título completo. */
/** Frases con las que el asistente dice que es una IA (obligatorias por la Política de Uso): `reglasDeVoz` nunca las cambia. */
const PRESENTACION_IA = /\basistente\s+(?:virtual\s+)?(?:de|con)\s+(?:la\s+)?(?:inteligencia\s+artificial|IA)\b|\bsoy\s+(?:una|un\s+asistente\s+de)\s+(?:inteligencia\s+artificial|IA)\b|\b(?:asistente|agente)\s+(?:de\s+)?(?:IA|inteligencia\s+artificial)\b/gi

export function reglasDeVoz(texto: string): { texto: string; motivos: string[] } {
  const motivos: string[] = []
  let t = texto
  // Palabras que no se usan nunca (Byron): «IA» al hablar de cómo trabaja 321 → «sistema propio».
  // EXCEPCIÓN (Política de Uso de Anthropic; dirección, 23-nov): la presentación del asistente como IA no se toca. Se protege antes y se
  // devuelve igual («Soy el asistente de IA de 321», «asistente con inteligencia artificial», «soy una IA», la firma de respaldo).
  const protegidas: string[] = []
  const proteger = (s: string) => s.replace(PRESENTACION_IA, (m) => { protegidas.push(m); return `\u0000${protegidas.length - 1}\u0000` })
  const restaurar = (s: string) => s.replace(/\u0000(\d+)\u0000/g, (_m, i: string) => protegidas[Number(i)])
  const sinIA = restaurar(proteger(t).replace(/\b(una|la|nuestra)\s+inteligencia\s+artificial\b/gi, 'nuestro sistema propio').replace(/\binteligencia\s+artificial\b/gi, 'sistema propio')
    .replace(/\b(una|la|nuestra)\s+IA\b/g, 'nuestro sistema propio').replace(/\bIA\b/g, 'sistema propio'))
  if (sinIA !== t) { t = sinIA; motivos.push('«IA» cambiado por «sistema propio»') }
  const sinTurnos = t.replace(/\bturnos\b/g, 'cupos').replace(/\bTurnos\b/g, 'Cupos').replace(/\bturno\b/g, 'cupo').replace(/\bTurno\b/g, 'Cupo')
  if (sinTurnos !== t) { t = sinTurnos; motivos.push('«turno» cambiado por «cupo»') }

  // Cupos (Byron, 2026-11-03, última versión): el agente nunca dice cuántos quedan ni habla de tandas; solo «cupos limitados».
  const antes = t
  t = t.replace(/\b(quedan|hay|tenemos|solo|sólo|apenas|últimos|ultimos)\s+(\d+)(\s+de\s+\d+)?\s+cupos?((\s+de\s+fabricaci[oó]n)?(\s+(en|para)\s+(diciembre|enero|febrero|noviembre))?(\s+\(cada [^)]*\))?(\s+en\s+esta\s+tanda)?)/gi,
    (m, verbo: string) => {
      const mayus = /^[A-ZÁÉÍÓÚ]/.test(verbo)
      const f = 'hay cupos limitados'
      return mayus ? f[0].toUpperCase() + f.slice(1) : f
    })
  if (t !== antes) motivos.push('Cupos: solo «cupos limitados», sin número')
  // Las tandas son información interna (Byron, 2026-11-03): ninguna frase que hable de tandas sale al cliente.
  const TANDAS = /\btandas?\b/i
  if (oraciones(t).some((s) => TANDAS.test(s))) { t = quitarOraciones(t, TANDAS); motivos.push('Tandas: información interna, quitada') }
  // Byron se nombra completo (Byron, 2026-11-03): nunca solo «constructor desde 2015».
  if (/constructor desde 2015/i.test(t) && !/\bCEO\b/.test(t)) {
    t = t.replace(/(Byron( Cujano)?,?\s*)?(es\s+|un\s+)?constructor desde 2015/i, BYRON)
    motivos.push('Byron nombrado como empresario, constructor y CEO')
  }
  // «CBR.» delante de su nombre completo, en todos lados (Byron, 2026-11-03).
  // «Byron, nuestro CEO» o «el CEO Byron» también: se nombra completo.
  t = t.replace(/(CBR\.\s?)?\bByron Cujano,\s+(el\s+)?CEO de 321(?! Soluciones Inmobiliarias)/g, BYRON)
    .replace(/\bByron(?! Cujano)\s*\((nuestro\s+|el\s+)?CEO[^)]*\)/g, BYRON).replace(/\bByron(?! Cujano)(,)?\s+((nuestro|el)\s+)?CEO( de 321( Soluciones Inmobiliarias)?)?\b/g, BYRON).replace(/\b(nuestro|el)\s+CEO,?\s+Byron(?! Cujano)\b/g, BYRON)
  const conTitulo = t.replace(/(?<!CBR\.\s?)\bByron Cujano\b/g, 'CBR. Byron Cujano')
  if (conTitulo !== t) { t = conTitulo; motivos.push('Byron con su título «CBR.»') }
  return { texto: t, motivos }
}

/** Lead caliente para el aviso a Byron: tiene terreno, presupuesto de $20.000 o más y quiere empezar pronto (el agente lo marca
 *  «caliente» solo con inicio en 6 meses o menos), o ya está en una etapa de cierre. */
export function esCaliente(l: LeadOferta) {
  if (!l || l.tiene_terreno !== true) return false
  const p = num(l.presupuesto_estimado)
  if (p === null || p < 20000) return false
  return l.temperature === 'caliente' || ['calificado', 'videollamada', 'negociacion'].includes(String(l.stage || ''))
}

/** El bloque que el agente recibe dentro de DATOS DEL CRM. Solo datos y cuándo usarlos; con la oferta apagada o vencida no aparece. */
export function bloqueOferta(e: EstadoOferta, lead: LeadOferta, yaMencionada: boolean) {
  if (e.estado === 'vencida') return `PROMOCIÓN TERMINADA: ${e.oferta.nombre} terminó el ${cierreTexto(e.oferta.hasta)}. No la menciones. Si el cliente la pide, dile en una línea que terminó y sigue normal: no ofrezcas otra promoción, ni segunda tanda, ni precios especiales.`
  if (e.estado === 'agotada') return `PROMOCIÓN AGOTADA: ${e.oferta.nombre} se agotó (se tomaron todos los cupos). No la menciones. Si el cliente la pide, dile en una línea que se agotó y sigue normal: no ofrezcas otra promoción, ni segunda tanda, ni precios especiales.`
  if (e.estado !== 'vigente') return ''
  const o = e.oferta
  const sinTerreno = lead?.tiene_terreno === false
  return [
    `OFERTA VIGENTE DE CARGOTECTURA (${o.nombre}; datos en vivo del sistema, no cambies ninguna cifra ni fecha):`,
    `- Texto para el cliente: «${resumenOferta(o, { sinTerreno })}»`,
    `- El gancho: «Hasta ${pct(o.hastaPct)} de descuento en Black Friday». El descuento es ${escalonesTexto(o)}.`,
    o.ahorros.length
      ? `- Precio de Black Friday y ahorro en dólares por módulo y zona (calculado por el sistema: precio del catálogo con el flete fuera de Quito y los valles, + IVA; dilo tal cual, no calcules porcentajes tú):\n${o.ahorros.map((a) => `  · ${a.nombre} (${a.m2} m², ${pct(a.pct)}): ${ahorroZonasTexto(a)}`).join('\n')}\n` +
        '- Zonas: «Quito y los valles» es Quito, Cumbayá, Tumbaco, Puembo, Pifo, Los Chillos y Nayón; «resto de la Sierra» es Loja, Vilcabamba, Cuenca, Ambato, Riobamba, Baños, Latacunga, Ibarra, Otavalo y demás ciudades andinas; «Costa» es la playa y el litoral; «Amazonía» es Tena, Puyo, Macas, Coca y la selva. Si no estás seguro de la zona, pregúntala antes de dar el precio.\n' +
        '- Cuando sepas qué quiere armar y dónde, dile su precio de Black Friday y cuánto ahorra en dólares con la línea de ese módulo y esa zona. Si son varios módulos, suma sus líneas. Si todavía no sabes qué quiere, pregúntaselo; el total exacto lo ve en el enlace.'
      : '- Ahorro en dólares: sin precios del catálogo en este momento; no digas cifras de ahorro, solo el porcentaje y el enlace.',
    `- Reserva: ${usd(o.monto)}, se descuenta completa del total${o.diasFirma ? `; después tiene ${o.diasFirma} días para firmar` : ''}. Nunca digas que la reserva «vale» más de lo que se paga.`,
    o.reembolso ? `- Reembolso (si preguntan, dilo tal cual y con calma): «${o.reembolso}»` : '- Reembolso: sin dato; si preguntan, lo explica Byron en la llamada.',
    // Los bonos (los de la oferta incluidos, con su fecha) van en BONOS DE CARGOTECTURA (lib/bonos-agente.ts → bloqueBonos): una sola lista.
    o.bonos.length ? '- Bonos: los de BONOS DE CARGOTECTURA; los marcados «solo …» son de esta oferta y terminan con ella.' : '',
    o.plazos && !sinTerreno ? `- Plazos (dilo tal cual, siempre con su condición): «${o.plazos}»` : '',
    '- Si el cliente escribe «BLACK», «Black Friday» o pregunta por la promoción: responde YA con el texto para el cliente, completo y con el enlace, y después sigue calificando con una sola pregunta (el dato que falte).',
    `- Cliente calificado (tiene terreno, tiene presupuesto y quiere empezar en menos de 3 meses): ofrécele la reserva sin asustar, como una de dos opciones y nunca como única salida. Dilo así: «${lineaReserva(o)}». Sin presión, sin urgencia falsa y sin tandas.`,
    '- Siempre que hables de la reserva menciona la devolución dentro del plazo, que el precio queda congelado y que se descuenta del total. Lo que pasa si vence el plazo sin firmar dilo solo si aplica o si el cliente pregunta, con calma y con el texto de reembolso.',
    `- Cliente que todavía no está listo (le falta terreno, presupuesto o quiere empezar en 3 meses o más): primero ofrécele la videollamada gratis${minutosLlamada(o) ? ` de ${minutosLlamada(o)}` : ''}; la reserva, después.`,
    '- Si pide reservar o pagar: dale el enlace (ahí arma su proyecto y paga con tarjeta o transferencia) y dile «Le aviso a Byron ahora mismo». No pidas datos bancarios ni ofrezcas enviar otro enlace.',
    lead?.cargotectura === false ? '- Este cliente no busca contenedores: menciónala solo si la pide.'
      : yaMencionada ? '- Ya se le mencionó la oferta a este cliente: no la repitas salvo que pregunte por ella.'
        : '- Si el proyecto es en contenedor y aún no se la mencionaste: menciónala UNA vez, en una línea y sin presionar, cuando encaje.',
    sinTerreno ? '- Este cliente NO tiene terreno: no le prometas ninguna fecha de fabricación ni de entrega.' : '- Si el cliente no tiene terreno, no le prometas fecha de fabricación ni de entrega.',
    '- Cupos: di solo «cupos limitados». Nunca cuántos quedan, el total, el mes ni nada de tandas (es información interna).',
    `- Byron se presenta como «${BYRON}». El gancho: hablas directo con el CEO, gratis. Nunca lo describas solo como «constructor desde 2015».`,
    '- Di «cupos», nunca «turnos». Nunca digas «IA»: di «sistema propio». No inventes cupos, testimonios ni urgencia. Nunca prometas fechas ni bonos que no estén aquí.',
  ].filter(Boolean).join('\n')
}

// ── Reserva al calificado (COMERCIAL con el «dale» de Byron, 2026-11-10, plan de Black Friday) ──
// A quien ya quedó calificado (terreno, presupuesto e inicio en menos de 3 meses) se le ofrece el enlace de reserva con el texto aprobado y
// la fecha límite, una vez. El plazo de inicio sale de la ficha del lead (sql/107); si falta, de lo que el cliente escribió (reglas fijas, sin IA).

// El plazo de inicio vive en lib/plazo-inicio.ts (una función, un lugar); aquí se reexporta para no romper a quien ya lo usa.
export { mesesHastaInicio } from './plazo-inicio'

/** Calificado para la reserva: terreno, presupuesto y empezar en menos de 3 meses. */
export const calificadoReserva = (lead: LeadOferta, meses: number | null) =>
  !!lead && lead.tiene_terreno === true && (num(lead.presupuesto_estimado) ?? 0) > 0 && meses !== null && meses < 3

// Reserva sin asustar (Byron, 2026-11-11: «ofrece la reserva si está listo pero sin asustar, y dando opción a otra cosa, tipo la
// videollamada… siempre menciona la devolución»). Dos opciones, tono tranquilo; lo que pasa si vence sin firmar solo si pregunta.
// Todo sale de la oferta: monto, días, % de devolución (del texto de reembolso) y minutos de la videollamada (del bono).
const devolucionPct = (o: Oferta) => { const m = /(\d{1,3})\s?%/.exec(o.reembolso || ''); return m ? `${m[1]} %` : null }
const minutosLlamada = (o: Oferta) => { const b = [...o.bonos.map((x) => x.texto), ...o.permanentes].find((x) => /videollamada/i.test(x)); const m = b && /(\d+)\s*minutos/i.exec(b); return m ? `${m[1]} minutos` : null }

/** La línea de la reserva: dos opciones (reservar con devolución, o una videollamada gratis si aún no está seguro), con fecha y enlace. */
export function lineaReserva(o: Oferta) {
  const dev = devolucionPct(o)
  const min = minutosLlamada(o)
  const reservar = [
    `Si ya te sientes listo, puedes reservar con ${usd(o.monto)}: guardan tu cupo y el precio de ${o.nombre}, y se descuentan completos del total.`,
    o.diasFirma ? `Tienes ${o.diasFirma} días para decidir con calma${dev ? ` y, si dentro de ese plazo desistes, te devolvemos el ${dev}` : ''}.` : '',
    `Puedes reservar hasta el ${cierreTexto(o.hasta)} aquí: ${o.enlaceReserva}`,
  ].filter(Boolean).join(' ')
  return `${reservar}\n\nY si todavía no estás seguro, no pasa nada: hacemos una videollamada gratis${min ? ` de ${min}` : ''} con el equipo de 321 para ver tu proyecto, tus dudas y los números antes de decidir.`
}

/** Agrega la reserva antes de la pregunta final si el texto todavía no trae su enlace. */
export function agregarReserva(t: string, o: Oferta): { texto: string; agregada: boolean } {
  if (t.includes(o.enlaceReserva)) return { texto: t, agregada: false }
  // Si el control ya puso la mención de una línea, la reserva la reemplaza (una sola fecha y un solo enlace).
  const mencion = lineaOferta(o)
  if (t.includes(mencion)) return { texto: t.replace(mencion, `Por ${o.nombre} tienes hasta ${pct(o.hastaPct)} de descuento. ${lineaReserva(o)}`).trim(), agregada: true }
  return { texto: antesDeLaPregunta(t, lineaReserva(o)).trim(), agregada: true }
}

// ── Seguimientos automáticos (Byron, 2026-11-07: «haz que todos los seguimientos empujen Black Friday solo para cargotectura») ──
// Mientras la oferta está vigente, cada seguimiento de un lead de cargotectura la empuja: reserva, precio 2026 congelado y el descuento.
// Fuera de las 24 h va en la plantilla abierta (`seguimiento_personalizado_321`, un solo parámetro, sin saltos de línea); dentro, como
// guía para el mensaje del paso. A los demás servicios no se les menciona. Todos los datos salen de la oferta; nada escrito aquí.

/** Texto del seguimiento (parámetro de la plantilla). Cambia según el paso para que no sea el mismo mensaje cada vez. */
export function textoSeguimientoOferta(o: Oferta, a: { nombre: string; proyecto: string; paso: number; ahora?: Date }): string {
  const ahora = a.ahora ?? new Date()
  const dias = Math.ceil((o.hasta.getTime() - ahora.getTime()) / 86400e3)
  const cierre = cierreTexto(o.hasta).replace(/ a las .*/, '')
  const n = a.nombre ? `${a.nombre}, ` : ''
  const Nn = (s: string) => (a.nombre ? s : s.charAt(0).toUpperCase() + s.slice(1))
  const reserva = `con una reserva de ${usd(o.monto)}, que se descuenta completa del total`
  const opciones = [
    `${n}${Nn(`hasta el ${cierre} tenemos Black Friday en cargotectura: ${reserva}, congelas el precio 2026 y recibes hasta ${pct(o.hastaPct)} de descuento en ${a.proyecto}. Los cupos son limitados. Arma tu proyecto y mira tu precio con el descuento aquí: ${o.enlace}`)}`,
    `${n}${Nn(`¿seguimos con ${a.proyecto}? Por Black Friday, ${reserva}, aseguras el precio 2026 y hasta ${pct(o.hastaPct)} de descuento. Vale hasta el ${cierre}: ${o.enlace}`)}`,
    `${n}${Nn(`${dias <= 7 ? `quedan ${dias <= 1 ? 'horas' : `${dias} días`} del` : 'sigue abierto el'} Black Friday de cargotectura (hasta el ${cierre}). Reserva con ${usd(o.monto)}, congela el precio 2026 y recibe hasta ${pct(o.hastaPct)} de descuento. Mira los modelos y arma el tuyo: ${o.enlace}`)}`,
  ]
  return opciones[(Math.max(1, a.paso) - 1) % opciones.length].replace(/[\n\r\t]+/g, ' ').replace(/ {2,}/g, ' ').trim()
}

/** Guía que se suma al paso cuando el mensaje se redacta libre (dentro de las 24 h). */
export function guiaSeguimientoOferta(o: Oferta): string {
  return `OFERTA VIGENTE (obligatorio en este mensaje): ${o.nombre} de cargotectura hasta el ${cierreTexto(o.hasta)}. Reserva con ${usd(o.monto)} (se descuenta completa del total), congela el precio 2026 y recibe hasta ${pct(o.hastaPct)} de descuento. Cupos limitados. Termina con el enlace ${o.enlace} para que arme su proyecto y vea su precio con descuento. No prometas fechas, bonos ni otros descuentos.`
}
