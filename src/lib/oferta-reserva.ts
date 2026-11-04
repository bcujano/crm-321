// Oferta temporal de la reserva de cargotectura (Black Friday 2026 y las que vengan). Vive en UN lugar: el ítem de reserva del
// Catálogo 321 (`especificaciones.promo`, lo carga scripts/precios/oferta-black-friday-2026.mjs). Aquí solo las reglas puras, que
// usan igual el servidor (endpoint, cobro, sitio) y el navegador (página, calculadora, PDF):
//  · vigente si ahora está entre `empieza` y `termina` (termina es exclusivo: 2026-11-28T00:00 de Ecuador). Al vencer, todo lo de la
//    oferta se borra solo y la reserva vuelve a sus condiciones normales (Byron: «se borra, y nada de promos ni nada»).
//  · un cupo es un cliente: una reserva PAGADA de la oferta (lib/cobros/servidor.ts → cuposOferta), sin importar el tamaño del proyecto.
//    Las tandas (`tanda`, 8) son INTERNAS (Byron, 2026-11-03): el conteo solo lo ve Byron en el CRM. Al público solo «Cupos limitados»,
//    sin número ni barra: `paraPublico()` quita esos campos antes de que salgan del servidor (endpoint, página, condiciones).
//  · Byron cierra la oferta antes de tiempo con `cerrada: true` en la configuración (lo mismo que si hubiera llegado la fecha).
//  · los bonos llevan el precio real del catálogo (la misma lista de /api/publico/precios); el que no está en el catálogo va con su
//    `etiqueta` («Gratis») y sin valor.
// Sin `promo` en el catálogo no hay oferta: la página se ve como siempre.

/** Un bono tal como se configura: el código del catálogo da su precio; sin código, va sin valor y con su `etiqueta` («Gratis»).
 *  `nivel`: para un servicio con varios niveles (rango), cuál se regala («básico» = el precio más bajo del rango). */
export type BonoConfig = { codigo: string | null; texto: string; condicion?: string; nivel?: string; etiqueta?: string }
/** Un bono con su precio leído del catálogo. `minimo`: lo que vale como mínimo en dólares (null si depende del caso). */
export type Bono = BonoConfig & { precio: string | null; minimo: number | null }

export type PromoReserva = {
  id: string
  nombre: string
  /** Fecha y hora con zona (ISO). */
  empieza: string
  /** Exclusiva: en este instante la oferta ya no vale. */
  termina: string
  /** Cómo se dice la fecha de cierre al público. */
  termina_texto: string
  /** Lo que vale la reserva al firmar durante la oferta (se descuenta del total). */
  valor_reserva: number
  /** Descuento como porcentaje del precio del proyecto (COMERCIAL, 2026-11-03: preparado, Byron decide el número). Si está, el ahorro
   *  es ese porcentaje del total en lugar de lo que la reserva vale de más (valor − monto). null: descuento fijo. */
  descuento_pct: number | null
  dias_firma: number
  /** Texto aprobado de la reserva, tal cual (Byron y Fagal Abogados). */
  texto_reserva: string
  /** INTERNO: reservas pagadas por tanda. Al llenarse una se abre la siguiente. Nunca se publica. */
  tanda: number
  /** Byron la cierra antes de la fecha. */
  cerrada: boolean
  bonos: BonoConfig[]
  /** Texto del cambio de precios del año siguiente. */
  precio_siguiente: string
  /** Promesa de plazos y su condición. */
  plazos: string
  /** Condiciones que completan la página de condiciones (una por línea). */
  condiciones: string[]
}

/** Lo que devuelve GET /api/publico/reserva en `promo` (y lo que leen la página, el PDF, el sitio y el agente). */
export type OfertaPublica = Omit<PromoReserva, 'bonos' | 'tanda'> & {
  /** INTERNO (solo CRM). */
  tanda?: number
  /** Lo que paga hoy quien reserva. */
  monto_reserva: number
  /** INTERNO (solo CRM): reservas pagadas en la oferta; null si no se puede calcular. */
  reservas_pagadas?: number | null
  /** INTERNO (solo CRM): cupos que quedan en la tanda actual. */
  cupos_quedan?: number | null
  bonos: Bono[]
  /** Suma de lo que valen como mínimo los bonos con precio, más lo que la reserva vale de más. Es un piso, no un «hasta». */
  bonos_minimo: number
}

const texto = (v: unknown) => (typeof v === 'string' ? v.trim() : '')
const num = (v: unknown) => { const n = Number(v); return Number.isFinite(n) && n > 0 ? n : 0 }

/** Lee la promo guardada en el catálogo; si le falta algo esencial, no hay promo (mejor nada que una oferta a medias). */
export function leerPromo(e: unknown): PromoReserva | null {
  const p = (e && typeof e === 'object' ? e : null) as Record<string, unknown> | null
  if (!p) return null
  const r: PromoReserva = {
    id: texto(p.id), nombre: texto(p.nombre), empieza: texto(p.empieza), termina: texto(p.termina), termina_texto: texto(p.termina_texto),
    valor_reserva: num(p.valor_reserva), descuento_pct: num(p.descuento_pct) && num(p.descuento_pct) < 100 ? num(p.descuento_pct) : null, dias_firma: num(p.dias_firma), texto_reserva: texto(p.texto_reserva), tanda: Math.floor(num(p.tanda)), cerrada: p.cerrada === true,
    bonos: Array.isArray(p.bonos) ? p.bonos.map((b) => b as Record<string, unknown>).map((b) => ({ codigo: texto(b?.codigo) || null, texto: texto(b?.texto), condicion: texto(b?.condicion) || undefined, nivel: texto(b?.nivel) || undefined, etiqueta: texto(b?.etiqueta) || undefined })).filter((b) => b.texto) : [],
    precio_siguiente: texto(p.precio_siguiente), plazos: texto(p.plazos),
    condiciones: Array.isArray(p.condiciones) ? p.condiciones.map(texto).filter(Boolean) : [],
  }
  const fechas = !Number.isNaN(Date.parse(r.empieza)) && !Number.isNaN(Date.parse(r.termina)) && Date.parse(r.termina) > Date.parse(r.empieza)
  return r.id && r.nombre && fechas && r.valor_reserva && r.dias_firma && r.texto_reserva ? r : null
}

export const promoVigente = (p: Pick<PromoReserva, 'empieza' | 'termina'> & { cerrada?: boolean } | null | undefined, ahora = Date.now()): boolean =>
  !!p && !p.cerrada && ahora >= Date.parse(p.empieza) && ahora < Date.parse(p.termina)

/** Lo que sale al público (endpoint, página, condiciones, sitio, cotiza.321): sin tandas ni conteos, que son internos. */
export function paraPublico(o: OfertaPublica): OfertaPublica {
  const { tanda: _t, reservas_pagadas: _r, cupos_quedan: _c, ...resto } = o
  return resto as OfertaPublica
}

/** La oferta se puede tomar: está en fecha (las tandas no la cierran: al llenarse una se abre la siguiente). */
export const ofertaAbierta = (o: OfertaPublica | null | undefined, ahora = Date.now()): o is OfertaPublica => !!o && promoVigente(o, ahora)

/** Cupos que quedan en la tanda actual con las reservas pagadas; null si no se sabe cuántas hay o no hay tanda configurada.
 *  Con 8 por tanda: 0 pagadas → 8; 3 → 5; 8 → 8 (se abrió la siguiente); 11 → 5. */
export function cuposQuedan(tanda: number, pagadas: number | null): number | null {
  if (pagadas == null || !(tanda > 0)) return null
  return tanda - (pagadas % tanda)
}

const usd = (n: number) => '$' + n.toLocaleString('es-EC', { maximumFractionDigits: 0 })

/** Precio de un bono desde la fila del catálogo (la forma única de lib/precios/lista.ts). Fijo: su valor; rango con `nivel`: el precio
 *  más bajo del rango (el nivel básico); con mínimo: el mínimo; porcentaje sin mínimo: sin piso en dólares. Sin fila: sin precio. */
export function bonoConPrecio(b: BonoConfig, fila: { modalidad: string; valor: number; minimo: number | null; etiqueta: string; mas_iva?: boolean } | null | undefined): Bono {
  if (!b.codigo || !fila) return { ...b, precio: null, minimo: null }
  if (fila.modalidad === 'rango' && b.nivel) return { ...b, precio: `${usd(fila.valor)} (${b.nivel})${fila.mas_iva === false ? '' : ' + IVA'}`, minimo: fila.valor }
  const minimo = fila.modalidad === 'fijo' ? fila.valor : fila.minimo && fila.minimo > 0 ? fila.minimo : null
  return { ...b, precio: fila.etiqueta || null, minimo }
}

/** Piso del valor de los bonos: lo que la reserva vale de más al firmar + el mínimo de cada bono con precio que recibe todo el que
 *  reserva. Los que dependen de una condición («si lo necesitas») no suman: el total nunca se infla. Con descuento en porcentaje el
 *  ahorro depende del proyecto, así que no entra en el piso. */
export const bonosMinimo = (bonos: Bono[], valorReserva: number, montoReserva: number, descuentoPct?: number | null) =>
  (descuentoPct ? 0 : Math.max(0, valorReserva - montoReserva)) + bonos.reduce((s, b) => s + (b.condicion ? 0 : b.minimo || 0), 0)

/** Tiempo que falta hasta `termina`, en partes (para la cuenta regresiva). */
export function faltan(termina: string, ahora = Date.now()) {
  const ms = Math.max(0, Date.parse(termina) - ahora)
  const s = Math.floor(ms / 1000)
  return { ms, dias: Math.floor(s / 86400), horas: Math.floor((s % 86400) / 3600), minutos: Math.floor((s % 3600) / 60), segundos: s % 60 }
}

/** Último día de la oferta dicho al público («27 de noviembre de 2026»), en hora de Ecuador: `termina` es exclusivo, así que es el día
 *  del instante anterior al cierre. */
export const ultimoDia = (termina: string) =>
  new Date(Date.parse(termina) - 1).toLocaleDateString('es-EC', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Guayaquil' })

/** Nombre corto de la oferta para rótulos («Black Friday de cargotectura» → «Black Friday»). */
export const marcaOferta = (nombre: string) => nombre.replace(/\s+de\s+.*$/i, '').trim() || nombre

/** Frase de cupos para el público: siempre «Cupos limitados», sin número (las tandas y el conteo son internos). */
export const fraseCupos = (_o?: unknown) => 'Cupos limitados'

/** Lo que se guarda en el cobro de una reserva hecha durante la oferta: quien reservó dentro del plazo conserva estas condiciones
 *  (valor al firmar, días y bonos) aunque la oferta pública ya se haya borrado (Byron, 2026-11-03). */
export type CondicionesReserva = Pick<PromoReserva, 'id' | 'nombre' | 'valor_reserva' | 'dias_firma' | 'texto_reserva' | 'termina'> & { descuento_pct?: number | null; bonos?: Bono[] }
export const condicionesDe = (p: PromoReserva | OfertaPublica): CondicionesReserva =>
  ({ id: p.id, nombre: p.nombre, valor_reserva: p.valor_reserva, descuento_pct: p.descuento_pct ?? null, dias_firma: p.dias_firma, texto_reserva: p.texto_reserva, termina: p.termina, bonos: p.bonos as Bono[] })

/** Condiciones de oferta de un cobro: valen si el cobro las guardó y se pagó antes del cierre (o sigue pendiente dentro del plazo). */
export function condicionesDeCobro(c: { detalle?: unknown; estado?: string; pagado_at?: string | null }, ahora = Date.now()): CondicionesReserva | null {
  const d = (c.detalle && typeof c.detalle === 'object' ? c.detalle : {}) as Record<string, unknown>
  const p = d.promo as CondicionesReserva | null | undefined
  if (!p || !(Number(p.valor_reserva) > 0) || !p.termina) return null
  const cierre = Date.parse(p.termina)
  const cuando = c.estado === 'pagado' && c.pagado_at ? Date.parse(c.pagado_at) : ahora
  return cuando < cierre ? p : null
}

/** La cuenta honesta de la oferta (COMERCIAL, 2026-11-03): el cliente paga la reserva hoy y al firmar se le descuenta lo que vale.
 *  · ahorro: lo único que baja. Fijo: valor − monto. Con `descuentoPct`: ese porcentaje del total, redondeado al dólar.
 *  · precioTotal: lo que paga en total = total − ahorro. Nunca se muestra un total menor a lo que paga de verdad.
 *  · descuentoAlFirmar: la reserva + el ahorro.  · saldo: lo que falta pagar DESPUÉS de la reserva = precioTotal − reserva. */
export function cuentaOferta(total: number, montoReserva: number, valorReserva: number, descuentoPct?: number | null) {
  const ahorro = descuentoPct && descuentoPct > 0 ? Math.round(Math.max(0, total) * descuentoPct / 100) : Math.max(0, valorReserva - montoReserva)
  const precioTotal = Math.max(0, total - ahorro)
  return { precioTotal, ahorro, reserva: montoReserva, descuentoAlFirmar: montoReserva + ahorro, saldo: Math.max(0, precioTotal - montoReserva) }
}
