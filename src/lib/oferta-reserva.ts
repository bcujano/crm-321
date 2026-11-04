// Oferta temporal de la reserva de cargotectura (Black Friday 2026 y las que vengan). Vive en UN lugar: el ítem de reserva del
// Catálogo 321 (`especificaciones.promo`, lo carga scripts/precios/oferta-black-friday-2026.mjs). Aquí solo las reglas puras, que
// usan igual el servidor (endpoint, cobro, sitio) y el navegador (página, calculadora, PDF):
//  · vigente si ahora está entre `empieza` y `termina` (termina es exclusivo: 2026-11-28T00:00 de Ecuador). Al vencer, todo lo de la
//    oferta se borra solo y la reserva vuelve a sus condiciones normales (Byron: «se borra, y nada de promos ni nada»).
//  · los cupos se cuentan en contenedores (`cupos_unidad`) de las reservas PAGADAS de la oferta (lib/cobros/servidor.ts → cuposOferta):
//    un módulo de 30 m² ocupa 1 y uno de 60 m² ocupa 2. Si un cobro pagado no lo dice, el contador es `null` y no se muestra (regla C).
//  · cuando se acaban los cupos, la oferta se cierra antes de tiempo: se muestra el texto `agotado` y nadie más recibe sus condiciones.
//  · los bonos llevan el precio real del catálogo (la misma lista de /api/publico/precios); el que no tiene precio va sin valor.
// Sin `promo` en el catálogo no hay oferta: la página se ve como siempre.

/** Un bono tal como se configura: el código del catálogo da su precio; sin código, va sin valor. */
export type BonoConfig = { codigo: string | null; texto: string; condicion?: string }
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
  dias_firma: number
  /** Texto aprobado de la reserva, tal cual (Byron y Fagal Abogados). */
  texto_reserva: string
  cupos: number
  /** En qué se cuentan los cupos («contenedor»). */
  cupos_unidad: string
  /** Mes de fabricación de los cupos («diciembre»). */
  cupos_mes: string
  /** Lo que se muestra cuando se acaban los cupos (la oferta se cierra). */
  agotado: string
  bonos: BonoConfig[]
  /** Texto del cambio de precios del año siguiente. */
  precio_siguiente: string
  /** Promesa de plazos y su condición. */
  plazos: string
  /** Condiciones que completan la página de condiciones (una por línea). */
  condiciones: string[]
}

/** Lo que devuelve GET /api/publico/reserva en `promo` (y lo que leen la página, el PDF, el sitio y el agente). */
export type OfertaPublica = Omit<PromoReserva, 'bonos'> & {
  /** Lo que paga hoy quien reserva. */
  monto_reserva: number
  /** Contenedores ya reservados y pagados; null si no se puede calcular. */
  cupos_usados: number | null
  cupos_quedan: number | null
  /** true cuando se acabaron los cupos: la oferta está cerrada aunque la fecha no haya llegado. */
  cupos_llenos: boolean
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
    valor_reserva: num(p.valor_reserva), dias_firma: num(p.dias_firma), texto_reserva: texto(p.texto_reserva), cupos: Math.floor(num(p.cupos)),
    cupos_unidad: texto(p.cupos_unidad) || 'contenedor', cupos_mes: texto(p.cupos_mes), agotado: texto(p.agotado) || 'Cupos agotados',
    bonos: Array.isArray(p.bonos) ? p.bonos.map((b) => b as Record<string, unknown>).map((b) => ({ codigo: texto(b?.codigo) || null, texto: texto(b?.texto), condicion: texto(b?.condicion) || undefined })).filter((b) => b.texto) : [],
    precio_siguiente: texto(p.precio_siguiente), plazos: texto(p.plazos),
    condiciones: Array.isArray(p.condiciones) ? p.condiciones.map(texto).filter(Boolean) : [],
  }
  const fechas = !Number.isNaN(Date.parse(r.empieza)) && !Number.isNaN(Date.parse(r.termina)) && Date.parse(r.termina) > Date.parse(r.empieza)
  return r.id && r.nombre && fechas && r.valor_reserva && r.dias_firma && r.texto_reserva ? r : null
}

export const promoVigente = (p: Pick<PromoReserva, 'empieza' | 'termina'> | null | undefined, ahora = Date.now()): boolean =>
  !!p && ahora >= Date.parse(p.empieza) && ahora < Date.parse(p.termina)

/** La oferta se puede tomar: está en fecha y quedan cupos. Con los cupos agotados, se muestra el aviso pero nadie más la recibe. */
export const ofertaAbierta = (o: OfertaPublica | null | undefined, ahora = Date.now()): o is OfertaPublica => !!o && promoVigente(o, ahora) && !o.cupos_llenos

/** Cupos que quedan con las unidades ya usadas; null si no se sabe cuántas se usaron. */
export function cuposQuedan(total: number, usados: number | null) {
  if (usados == null || !(total > 0)) return { quedan: null, llenos: false }
  const quedan = Math.max(0, total - usados)
  return { quedan, llenos: quedan === 0 }
}

/** Contenedores de un cobro de reserva: lo que armó en la calculadora (`config.contenedores`) o lo que anotó quien lo creó en el CRM
 *  (`contenedores`). null si no lo dice. */
export function contenedoresDeCobro(detalle: unknown): number | null {
  const d = (detalle && typeof detalle === 'object' ? detalle : {}) as Record<string, unknown>
  const c = (d.config && typeof d.config === 'object' ? d.config : {}) as Record<string, unknown>
  const n = Number(c.contenedores ?? d.contenedores)
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : null
}

/** Precio de un bono desde la fila del catálogo (la forma única de lib/precios/lista.ts). Fijo: su valor; con mínimo: el mínimo;
 *  porcentaje sin mínimo: sin piso en dólares. Sin fila: sin precio (nunca se inventa). */
export function bonoConPrecio(b: BonoConfig, fila: { modalidad: string; valor: number; minimo: number | null; etiqueta: string } | null | undefined): Bono {
  if (!b.codigo || !fila) return { ...b, precio: null, minimo: null }
  const minimo = fila.modalidad === 'fijo' ? fila.valor : fila.minimo && fila.minimo > 0 ? fila.minimo : null
  return { ...b, precio: fila.etiqueta || null, minimo }
}

/** Piso del valor de los bonos: lo que la reserva vale de más al firmar + el mínimo de cada bono con precio que recibe todo el que
 *  reserva. Los que dependen de una condición («si lo necesitas») no suman: el total nunca se infla. */
export const bonosMinimo = (bonos: Bono[], valorReserva: number, montoReserva: number) =>
  Math.max(0, valorReserva - montoReserva) + bonos.reduce((s, b) => s + (b.condicion ? 0 : b.minimo || 0), 0)

/** Tiempo que falta hasta `termina`, en partes (para la cuenta regresiva). */
export function faltan(termina: string, ahora = Date.now()) {
  const ms = Math.max(0, Date.parse(termina) - ahora)
  const s = Math.floor(ms / 1000)
  return { ms, dias: Math.floor(s / 86400), horas: Math.floor((s % 86400) / 3600), minutos: Math.floor((s % 3600) / 60), segundos: s % 60 }
}

/** Frase de cupos para el público: «Quedan 6 de 8 cupos de fabricación en diciembre» o «Cupos agotados». null si no se sabe. */
export function fraseCupos(o: Pick<OfertaPublica, 'cupos' | 'cupos_quedan' | 'cupos_llenos' | 'cupos_mes' | 'agotado'>) {
  if (o.cupos_quedan == null) return null
  if (o.cupos_llenos) return o.agotado
  return `Quedan ${o.cupos_quedan} de ${o.cupos} cupos${o.cupos_mes ? ` de fabricación en ${o.cupos_mes}` : ''}`
}

/** Lo que se guarda en el cobro de una reserva hecha durante la oferta: quien reservó dentro del plazo conserva estas condiciones
 *  (valor al firmar, días y bonos) aunque la oferta pública ya se haya borrado (Byron, 2026-11-03). */
export type CondicionesReserva = Pick<PromoReserva, 'id' | 'nombre' | 'valor_reserva' | 'dias_firma' | 'texto_reserva' | 'termina'> & { bonos?: Bono[] }
export const condicionesDe = (p: PromoReserva | OfertaPublica): CondicionesReserva =>
  ({ id: p.id, nombre: p.nombre, valor_reserva: p.valor_reserva, dias_firma: p.dias_firma, texto_reserva: p.texto_reserva, termina: p.termina, bonos: p.bonos as Bono[] })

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
 *  · precioTotal: lo que paga en total = total − (valor − monto). Nunca se muestra un total menor a lo que paga de verdad.
 *  · ahorro: valor − monto (lo único que baja).  · saldo: lo que falta pagar DESPUÉS de la reserva = total − valor. */
export function cuentaOferta(total: number, montoReserva: number, valorReserva: number) {
  const ahorro = Math.max(0, valorReserva - montoReserva)
  return { precioTotal: Math.max(0, total - ahorro), ahorro, reserva: montoReserva, descuentoAlFirmar: valorReserva, saldo: Math.max(0, total - valorReserva) }
}
