// Oferta temporal de la reserva de cargotectura (Black Friday 2026 y las que vengan). Vive en UN lugar: el ítem de reserva del
// Catálogo 321 (`especificaciones.promo`, lo carga scripts/precios/oferta-black-friday-2026.mjs). Aquí solo las reglas puras, que
// usan igual el servidor (endpoint, cobro, sitio) y el navegador (página, calculadora, PDF):
//  · vigente si ahora está entre `empieza` y `termina` (termina es exclusivo: 2026-11-28T00:00 de Ecuador). Al vencer, todo lo de la
//    oferta se borra solo y la reserva vuelve a sus condiciones normales (Byron: «se borra, y nada de promos ni nada»).
//  · un cupo es un cliente: una reserva PAGADA de la oferta (lib/cobros/servidor.ts → cuposOferta), sin importar el tamaño del proyecto.
//    Las tandas (`tanda`, 8) son INTERNAS (Byron, 2026-11-03): el conteo solo lo ve Byron en el CRM. Al público solo «Cupos limitados»,
//    sin número ni barra: `paraPublico()` quita esos campos antes de que salgan del servidor (endpoint, página, condiciones).
//  · Byron cierra la oferta antes de tiempo con `cerrada: true` en la configuración (lo mismo que si hubiera llegado la fecha).
//  · el descuento (Byron, 2026-11-03, noche): un porcentaje del precio de cada módulo según su tamaño (`descuentos`: 5 % los de 30 m²,
//    10 % desde 60 m²), sobre el precio vigente del catálogo con el flete dentro, SIN IVA («ahorras $X + IVA»). Se muestra en dólares según lo que arme el
//    cliente. La reserva es la de siempre: se descuenta completa del total al firmar (ya no «vale más»).
//  · los bonos llevan el precio real del catálogo (la misma lista de /api/publico/precios); el que no está en el catálogo va con su
//    `etiqueta` («Gratis») y sin valor.
// Sin `promo` en el catálogo no hay oferta: la página se ve como siempre.

/** Un bono tal como se configura: el código del catálogo da su precio; sin código, va sin valor y con su `etiqueta` («Gratis»).
 *  `nivel`: para un servicio con varios niveles (rango), cuál se regala («básico» = el precio más bajo del rango). */
export type BonoConfig = { codigo: string | null; texto: string; condicion?: string; nivel?: string; etiqueta?: string }
/** Un bono con su precio leído del catálogo. `minimo`: lo que vale como mínimo en dólares (null si depende del caso). */
export type Bono = BonoConfig & { precio: string | null; minimo: number | null }

/** Un tramo de descuento: módulos de `desde_m2` m² o más tienen `pct` % sobre su precio. */
export type TramoDescuento = { desde_m2: number; pct: number }

export type PromoReserva = {
  id: string
  nombre: string
  /** Fecha y hora con zona (ISO). */
  empieza: string
  /** Exclusiva: en este instante la oferta ya no vale. */
  termina: string
  /** Cómo se dice la fecha de cierre al público. */
  termina_texto: string
  /** Descuento por tamaño de módulo: a cada módulo le toca el `pct` del tramo más alto cuyo `desde_m2` alcanza. */
  descuentos: TramoDescuento[]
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
  /** Suma de lo que valen como mínimo los bonos con precio que recibe todo el que reserva. Es un piso, no un «hasta». */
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
    descuentos: leerTramos(p.descuentos), dias_firma: num(p.dias_firma), texto_reserva: texto(p.texto_reserva), tanda: Math.floor(num(p.tanda)), cerrada: p.cerrada === true,
    bonos: Array.isArray(p.bonos) ? p.bonos.map((b) => b as Record<string, unknown>).map((b) => ({ codigo: texto(b?.codigo) || null, texto: texto(b?.texto), condicion: texto(b?.condicion) || undefined, nivel: texto(b?.nivel) || undefined, etiqueta: texto(b?.etiqueta) || undefined,
      // Etapa y miedo que quita (lib/bonos-cargotectura.ts): la promo es la capa de arriba de la misma lista de bonos.
      ...(texto(b?.id) ? { id: texto(b?.id) } : {}), ...(texto(b?.etapa) ? { etapa: texto(b?.etapa) } : {}), ...(texto(b?.miedo) ? { miedo: texto(b?.miedo) } : {}), ...(texto(b?.detalle) ? { detalle: texto(b?.detalle) } : {}) })).filter((b) => b.texto) : [],
    precio_siguiente: texto(p.precio_siguiente), plazos: texto(p.plazos),
    condiciones: Array.isArray(p.condiciones) ? p.condiciones.map(texto).filter(Boolean) : [],
  }
  const fechas = !Number.isNaN(Date.parse(r.empieza)) && !Number.isNaN(Date.parse(r.termina)) && Date.parse(r.termina) > Date.parse(r.empieza)
  return r.id && r.nombre && fechas && r.descuentos.length && r.dias_firma && r.texto_reserva ? r : null
}

/** Tramos válidos (porcentaje entre 0 y 100, sin repetir tamaño), de menor a mayor. */
function leerTramos(v: unknown): TramoDescuento[] {
  const l = (Array.isArray(v) ? v : []).map((x) => (x && typeof x === 'object' ? x : {}) as Record<string, unknown>)
    .map((x) => ({ desde_m2: num(x.desde_m2), pct: num(x.pct) })).filter((x) => x.desde_m2 && x.pct && x.pct < 100)
  return l.filter((x, i) => l.findIndex((y) => y.desde_m2 === x.desde_m2) === i).sort((a, b) => a.desde_m2 - b.desde_m2)
}

/** Porcentaje que le toca a un módulo de `m2` m² (0 si ningún tramo lo alcanza). */
export const pctModulo = (tramos: TramoDescuento[], m2: number) => tramos.reduce((x, t) => (m2 >= t.desde_m2 && t.desde_m2 >= x.desde ? { desde: t.desde_m2, pct: t.pct } : x), { desde: 0, pct: 0 }).pct

/** El porcentaje más alto de la oferta, para el titular («Hasta 10 % de descuento»). */
export const descuentoMaximo = (o: { descuentos: TramoDescuento[] }) => Math.max(0, ...o.descuentos.map((t) => t.pct))
export const fraseDescuento = (o: { descuentos: TramoDescuento[] }) => `Hasta ${descuentoMaximo(o)} % de descuento`
/** Los tramos dichos al público: «10 % en módulos de 60 m² o más y 5 % en los de 30 a 59 m²». */
export function textoTramos(o: { descuentos: TramoDescuento[] }) {
  const l = [...o.descuentos].sort((x, y) => y.desde_m2 - x.desde_m2)
  return l.map((t, i) => i === 0 ? `${t.pct} % en módulos de ${t.desde_m2} m² o más` : `${t.pct} % en los de ${t.desde_m2} a ${l[i - 1].desde_m2 - 1} m²`).join(unirTramos(l.length))
}
const unirTramos = (n: number) => (n > 2 ? ', ' : ' y ')

/** Lo que ahorra un proyecto: el porcentaje de cada módulo sobre su precio con flete, SIN IVA (COMERCIAL, 2026-11-03: el mismo número
 *  en la web, el PDF, el cobro, los privados de redes y el agente; se escribe «ahorras $4.968 + IVA»). Se redondea al dólar una sola vez.
 *  `conIva`: lo que de verdad baja el total con IVA; solo para restar del total, nunca se muestra como ahorro.
 *  `modulos`: una fila por línea, con el m² del módulo y el precio de la línea sin IVA. `pcts`: los porcentajes aplicados («−10 %»). */
export function ahorroOferta(tramos: TramoDescuento[], modulos: { m2: number; monto: number }[], ivaTasa: number) {
  let exacto = 0
  const pcts = new Set<number>()
  for (const m of modulos) { const p = pctModulo(tramos, m.m2); if (p > 0 && m.monto > 0) { exacto += m.monto * p / 100; pcts.add(p) } }
  const ahorro = Math.round(exacto)
  return { ahorro, conIva: Math.round(exacto * (1 + Math.max(0, ivaTasa))), pcts: [...pcts].sort((a, b) => a - b) }
}
/** El ahorro de la configuración que guardó la reserva (`detalle.config`: `modulos` con m² y precio sin IVA, `subtotal` e `iva`).
 *  null si la reserva no trae sus módulos: entonces no se dice ningún monto (regla C). */
export function ahorroDeConfig(tramos: TramoDescuento[], config: unknown) {
  const c = (config && typeof config === 'object' ? config : {}) as Record<string, unknown>
  const modulos = (Array.isArray(c.modulos) ? c.modulos : []).map((x) => (x && typeof x === 'object' ? x : {}) as Record<string, unknown>)
    .map((x) => ({ m2: Number(x.m2) || 0, monto: Number(x.monto) || 0 })).filter((x) => x.m2 > 0 && x.monto > 0)
  const subtotal = Number(c.subtotal) || 0, iva = Number(c.iva) || 0
  if (!modulos.length || !(subtotal > 0)) return null
  const r = ahorroOferta(tramos, modulos, iva / subtotal)
  return r.ahorro > 0 ? r : null
}
/** La oferta sobre una cotización armada (calculadora, PDF, tarjeta de reserva): `lineas` con el m² del módulo y el precio de la línea
 *  sin IVA. null si no hay módulos con descuento. */
export function cuentaDeCotizacion(o: Pick<OfertaPublica, 'descuentos' | 'monto_reserva'>, d: { lineas: { m2?: number; monto: number }[]; subtotal: number; iva: number; total: number }) {
  const a = ahorroOferta(o.descuentos, d.lineas.map((l) => ({ m2: l.m2 || 0, monto: l.monto })), d.subtotal > 0 ? d.iva / d.subtotal : 0)
  return a.ahorro > 0 ? { pcts: a.pcts, etiqueta: etiquetaPct(a.pcts), ahorro: a.ahorro, k: cuentaOferta(d.total, o.monto_reserva, a.conIva) } : null
}
/** «−10 %» o, con módulos de dos tamaños, «−5 % y −10 %». */
export const etiquetaPct = (pcts: number[]) => pcts.map((p) => `−${p} %`).join(' y ')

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

/** Piso del valor de los bonos: el mínimo de cada bono con precio que recibe todo el que reserva. Los que dependen de una condición
 *  («si lo necesitas») no suman: el total nunca se infla. El descuento no entra: depende del proyecto y se muestra aparte. */
export const bonosMinimo = (bonos: Bono[]) =>
  bonos.reduce((s, b) => s + (b.condicion ? 0 : b.minimo || 0), 0)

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
export type CondicionesReserva = Pick<PromoReserva, 'id' | 'nombre' | 'descuentos' | 'dias_firma' | 'texto_reserva' | 'termina'> & { bonos?: Bono[] }
export const condicionesDe = (p: PromoReserva | OfertaPublica): CondicionesReserva =>
  ({ id: p.id, nombre: p.nombre, descuentos: p.descuentos, dias_firma: p.dias_firma, texto_reserva: p.texto_reserva, termina: p.termina, bonos: p.bonos as Bono[] })

/** Condiciones de oferta de un cobro: valen si el cobro las guardó y se pagó antes del cierre (o sigue pendiente dentro del plazo). */
export function condicionesDeCobro(c: { detalle?: unknown; estado?: string; pagado_at?: string | null }, ahora = Date.now()): CondicionesReserva | null {
  const d = (c.detalle && typeof c.detalle === 'object' ? c.detalle : {}) as Record<string, unknown>
  const p = d.promo as CondicionesReserva | null | undefined
  if (!p || !Array.isArray(p.descuentos) || !p.descuentos.length || !p.termina) return null
  const cierre = Date.parse(p.termina)
  const cuando = c.estado === 'pagado' && c.pagado_at ? Date.parse(c.pagado_at) : ahora
  return cuando < cierre ? p : null
}

/** La cuenta honesta de la oferta: lo que paga en total con el descuento y lo que falta después de la reserva.
 *  `ahorro` aquí es lo que baja el total que se le pasa (con IVA si el total lleva IVA); al cliente el ahorro se le dice sin IVA.
 *  · precioTotal = total − ahorro. Nunca se muestra un total menor a lo que paga de verdad.
 *  · reserva: se descuenta completa al firmar.  · saldo = precioTotal − reserva. */
export function cuentaOferta(total: number, montoReserva: number, ahorro: number) {
  const precioTotal = Math.max(0, total - Math.max(0, ahorro))
  return { precioTotal, ahorro: total - precioTotal, reserva: montoReserva, saldo: Math.max(0, precioTotal - montoReserva) }
}
