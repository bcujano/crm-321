// Oferta temporal de la reserva de cargotectura (Black Friday 2026 y las que vengan). Vive en UN lugar: el ítem de reserva del
// Catálogo 321 (`especificaciones.promo`, lo carga scripts/precios/oferta-black-friday-2026.mjs). Aquí solo las reglas puras, que
// usan igual el servidor (endpoint, cobro, sitio) y el navegador (página, calculadora, PDF):
//  · vigente si ahora está entre `empieza` y `termina` (termina es exclusivo: 2026-11-28T00:00 de Ecuador). Al vencer, la reserva
//    vuelve sola a sus condiciones normales: nadie tiene que apagar nada.
//  · los cupos se cuentan por unidades de módulo de las reservas PAGADAS de la oferta (lib/cobros/servidor.ts → cuposOferta).
//    Si un cobro pagado no dice cuántos módulos lleva, el contador es `null` y no se muestra (regla C: nunca se inventa).
// Sin `promo` en el catálogo no hay oferta: la página se ve como siempre.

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
  dias_firma: number
  /** Texto aprobado de la reserva, tal cual (Byron y Fagal Abogados). */
  texto_reserva: string
  cupos: number
  /** Mes de fabricación de los cupos («diciembre»). */
  cupos_mes: string
  /** Lo que se muestra cuando ya no quedan cupos del mes. */
  lleno: string
  bono: string
  /** Texto del cambio de precios del año siguiente. */
  precio_siguiente: string
  /** Promesa de plazos y su condición. */
  plazos: string
  /** Condiciones que completan la página de condiciones (una por línea). */
  condiciones: string[]
}

/** Lo que devuelve GET /api/publico/reserva en `promo` (y lo que leen la página, el PDF, el sitio y el agente). */
export type OfertaPublica = PromoReserva & {
  /** Lo que paga hoy quien reserva. */
  monto_reserva: number
  /** Unidades de módulo ya reservadas y pagadas; null si no se puede calcular. */
  cupos_usados: number | null
  cupos_quedan: number | null
  /** true cuando los cupos del mes se acabaron (la oferta sigue para la segunda tanda). */
  cupos_llenos: boolean
}

const texto = (v: unknown) => (typeof v === 'string' ? v.trim() : '')
const num = (v: unknown) => { const n = Number(v); return Number.isFinite(n) && n > 0 ? n : 0 }

/** Lee la promo guardada en el catálogo; si le falta algo esencial, no hay promo (mejor nada que una oferta a medias). */
export function leerPromo(e: unknown): PromoReserva | null {
  const p = (e && typeof e === 'object' ? e : null) as Record<string, unknown> | null
  if (!p) return null
  const r: PromoReserva = {
    id: texto(p.id), nombre: texto(p.nombre), empieza: texto(p.empieza), termina: texto(p.termina), termina_texto: texto(p.termina_texto),
    valor_reserva: num(p.valor_reserva), dias_firma: num(p.dias_firma), texto_reserva: texto(p.texto_reserva), cupos: Math.floor(num(p.cupos)),
    cupos_mes: texto(p.cupos_mes), lleno: texto(p.lleno), bono: texto(p.bono), precio_siguiente: texto(p.precio_siguiente), plazos: texto(p.plazos),
    condiciones: Array.isArray(p.condiciones) ? p.condiciones.map(texto).filter(Boolean) : [],
  }
  const fechas = !Number.isNaN(Date.parse(r.empieza)) && !Number.isNaN(Date.parse(r.termina)) && Date.parse(r.termina) > Date.parse(r.empieza)
  return r.id && r.nombre && fechas && r.valor_reserva && r.dias_firma && r.texto_reserva ? r : null
}

export const promoVigente = (p: Pick<PromoReserva, 'empieza' | 'termina'> | null | undefined, ahora = Date.now()): boolean =>
  !!p && ahora >= Date.parse(p.empieza) && ahora < Date.parse(p.termina)

/** Cupos que quedan con las unidades ya usadas; null si no se sabe cuántas se usaron. */
export function cuposQuedan(total: number, usados: number | null) {
  if (usados == null || !(total > 0)) return { quedan: null, llenos: false }
  const quedan = Math.max(0, total - usados)
  return { quedan, llenos: quedan === 0 }
}

/** Unidades de módulo de un cobro de reserva: lo que armó en la calculadora (`config.modulos`) o lo que anotó quien lo creó
 *  en el CRM (`modulos`). null si no lo dice. */
export function modulosDeCobro(detalle: unknown): number | null {
  const d = (detalle && typeof detalle === 'object' ? detalle : {}) as Record<string, unknown>
  const c = (d.config && typeof d.config === 'object' ? d.config : {}) as Record<string, unknown>
  const n = Number(c.modulos ?? d.modulos)
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : null
}

/** Lo que se descuenta del total al firmar: el valor de la reserva en la oferta o, sin oferta, lo que se pagó. */
export const descuentoAlFirmar = (montoReserva: number, o: Pick<OfertaPublica, 'valor_reserva'> | null) => o ? o.valor_reserva : montoReserva

/** Tiempo que falta hasta `termina`, en partes (para la cuenta regresiva). */
export function faltan(termina: string, ahora = Date.now()) {
  const ms = Math.max(0, Date.parse(termina) - ahora)
  const s = Math.floor(ms / 1000)
  return { ms, dias: Math.floor(s / 86400), horas: Math.floor((s % 86400) / 3600), minutos: Math.floor((s % 3600) / 60), segundos: s % 60 }
}

/** Frase de cupos para el público: «Quedan 3 de 4 cupos de diciembre» o el texto de mes lleno. null si no se sabe. */
export function fraseCupos(o: Pick<OfertaPublica, 'cupos' | 'cupos_quedan' | 'cupos_llenos' | 'cupos_mes' | 'lleno'>) {
  if (o.cupos_quedan == null) return null
  if (o.cupos_llenos) return o.lleno || null
  return `Quedan ${o.cupos_quedan} de ${o.cupos} cupos${o.cupos_mes ? ` de fabricación en ${o.cupos_mes}` : ''}`
}

/** Lo que se guarda en el cobro de una reserva hecha durante la oferta: quien reservó dentro del plazo conserva estas condiciones
 *  aunque la oferta pública ya se haya borrado (Byron, 2026-11-03). */
export type CondicionesReserva = Pick<PromoReserva, 'id' | 'nombre' | 'valor_reserva' | 'dias_firma' | 'texto_reserva' | 'termina'>
export const condicionesDe = (p: PromoReserva): CondicionesReserva =>
  ({ id: p.id, nombre: p.nombre, valor_reserva: p.valor_reserva, dias_firma: p.dias_firma, texto_reserva: p.texto_reserva, termina: p.termina })

/** Condiciones de oferta de un cobro: valen si el cobro las guardó y se pagó antes del cierre (o sigue pendiente dentro del plazo). */
export function condicionesDeCobro(c: { detalle?: unknown; estado?: string; pagado_at?: string | null }, ahora = Date.now()): CondicionesReserva | null {
  const d = (c.detalle && typeof c.detalle === 'object' ? c.detalle : {}) as Record<string, unknown>
  const p = d.promo as CondicionesReserva | null | undefined
  if (!p || !(Number(p.valor_reserva) > 0) || !p.termina) return null
  const cierre = Date.parse(p.termina)
  const cuando = c.estado === 'pagado' && c.pagado_at ? Date.parse(c.pagado_at) : ahora
  return cuando < cierre ? p : null
}
