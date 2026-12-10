// Motor de cobro único (docs/47 §4): las reglas sin base de datos, para probarlas solas. El servidor está en ./servidor.ts.
// Un cobro tiene monto, concepto, lead, línea (321 o AiUDA), tipo y forma de pago. Nunca se da por pagado a ciegas: PayPhone se
// verifica con su consulta de venta; la transferencia la confirma una persona (o el aviso del banco).
import { randomBytes } from 'crypto'

export type Linea = '321' | 'aiuda'
export type TipoCobro = 'pago' | 'reserva' | 'anticipo' | 'cuota' | 'suscripcion'
/** Stripe y PayPal ya caben en la tabla, pero no se ofrecen hasta que Byron entregue sus credenciales (ver docs/handoff/comercial.md). */
export type FormaCobro = 'payphone' | 'transferencia' | 'stripe' | 'paypal'
export type EstadoCobro = 'pendiente' | 'pagado' | 'por_verificar' | 'cancelado' | 'reembolsado'

export interface Cobro {
  id: string
  lead_id: string | null
  cotizacion_id: string | null
  linea: Linea
  tipo: TipoCobro
  concepto: string
  codigo_catalogo: string | null
  monto: number
  monto_base: number | null
  motivo_ajuste: string | null
  forma: FormaCobro
  estado: EstadoCobro
  token: string
  referencia: string
  link: string | null
  link_creado_at: string | null
  intentos: { referencia: string; link: string; creado: string }[]
  acuerdo_ref: string | null
  cuota_n: number | null
  cuotas_total: number | null
  vence_el: string | null
  fuente: string
  detalle: Record<string, unknown>
  pasarela_id: string | null
  creado_por: string | null
  created_at: string
  pagado_at: string | null
  reembolsado_at: string | null
  motivo_reembolso: string | null
  /** Suscripción del sistema (SaaS) a la que paga este cobro; null en los demás. */
  suscripcion_id?: string | null
}

export const TIPOS_COBRO: Record<TipoCobro, string> = { pago: 'Pago', reserva: 'Reserva', anticipo: 'Anticipo', cuota: 'Cuota', suscripcion: 'Suscripción' }
export const FORMAS_COBRO: Record<FormaCobro, string> = { payphone: 'Tarjeta (PayPhone)', transferencia: 'Transferencia', stripe: 'Tarjeta en USD (Stripe)', paypal: 'PayPal' }
export const ESTADOS_COBRO: Record<EstadoCobro, string> = { pendiente: 'Por pagar', pagado: 'Pagado', por_verificar: 'Por verificar', cancelado: 'Cancelado', reembolsado: 'Reembolsado' }

/** Código del ítem del Catálogo 321 que fija el monto de la reserva (lo carga «Precio único»; `especificaciones.codigo`). */
export const CODIGO_RESERVA = 'RESERVA_CARGOTECTURA'
/** Lo que decidió Byron el 2026-11-02 (docs/47 §4): la reserva congela el precio 30 días. El catálogo puede cambiarlo. */
export const DIAS_RESERVA = 30

/** Referencia para la pasarela: «CB» + 13 caracteres (PayPhone acepta hasta 15). «CB» la distingue de Academy («AC») y la página («PG»). */
export const nuevaReferenciaCobro = () => 'CB' + randomBytes(7).toString('hex').slice(0, 13).toUpperCase()
/** Enlace público estable del cobro: difícil de adivinar, corto para WhatsApp. */
export const nuevoToken = () => randomBytes(9).toString('base64url')

export const redondear = (n: number) => Math.round(Number(n) * 100) / 100
export const usd = (n: number) => '$' + Number(n).toLocaleString('es-EC', { minimumFractionDigits: Number.isInteger(Number(n)) ? 0 : 2, maximumFractionDigits: 2 })

export interface PedidoCobro {
  leadId?: string | null
  linea: Linea
  tipo?: TipoCobro
  concepto: string
  monto: number
  montoBase?: number | null
  motivoAjuste?: string | null
  forma: FormaCobro
  codigoCatalogo?: string | null
  cotizacionId?: string | null
  acuerdoRef?: string | null
  cuotaN?: number | null
  cuotasTotal?: number | null
  venceEl?: string | null
  fuente?: string
  detalle?: Record<string, unknown>
  suscripcionId?: string | null
}

/** Revisa un pedido de cobro. Devuelve el error en palabras del usuario o null si está bien. */
export function errorDelPedido(p: PedidoCobro, formasActivas: FormaCobro[]): string | null {
  if (!['321', 'aiuda'].includes(p.linea)) return 'Elige la línea: 321 o AiUDA.'
  if (!String(p.concepto || '').trim()) return 'Escribe qué se cobra.'
  const monto = Number(p.monto)
  if (!Number.isFinite(monto) || monto <= 0) return 'El monto debe ser mayor que cero.'
  if (monto > 100000) return 'Un cobro de más de $100.000 se hace por partes (anticipo y cuotas).'
  if (!formasActivas.includes(p.forma)) return `${FORMAS_COBRO[p.forma] || 'Esa forma de pago'} no está disponible todavía.`
  const base = p.montoBase == null ? null : Number(p.montoBase)
  if (base != null && base > 0 && redondear(base) !== redondear(monto) && !String(p.motivoAjuste || '').trim())
    return `El monto cambió de ${usd(base)} a ${usd(monto)}: escribe el motivo del ajuste.`
  if (p.tipo === 'cuota' && (!p.cuotaN || !p.cuotasTotal || p.cuotaN > p.cuotasTotal)) return 'La cuota necesita su número y el total de cuotas.'
  return null
}

/** Cuánto suma un pago confirmado a la venta del lead. Un reembolso resta lo mismo; nunca queda negativo. */
export function nuevaVenta(montoCerrado: number | null | undefined, monto: number, signo: 1 | -1 = 1) {
  return Math.max(0, redondear((Number(montoCerrado) || 0) + signo * Number(monto)))
}

/** ¿El pago que reporta PayPhone es este cobro? Estado aprobado (3) y el mismo monto en centavos. */
export function ventaCoincide(venta: { statusCode?: number; amount?: number } | null, monto: number) {
  return !!venta && Number(venta.statusCode) === 3 && Number(venta.amount) === Math.round(Number(monto) * 100)
}

/** El link de PayPhone vence a las 24 h; se reutiliza solo 12 h para no mandar a nadie a uno a punto de vencer. */
export function linkVigente(c: Pick<Cobro, 'link' | 'link_creado_at'>, ahora = Date.now()) {
  return !!c.link && !!c.link_creado_at && ahora - new Date(c.link_creado_at).getTime() < 12 * 3600 * 1000
}

/** Texto de WhatsApp que Byron revisa y envía él mismo. Nada sale solo. */
export function textoWhatsApp(c: Pick<Cobro, 'concepto' | 'monto' | 'tipo' | 'forma' | 'cuota_n' | 'cuotas_total'>, o: { nombre?: string | null; enlace: string; transferencia?: string | null; diasReserva?: number; reembolso?: string | null; promo?: { nombre: string; frase: string; ahorro?: number | null; etiqueta?: string | null } | null }) {
  const nombre = String(o.nombre || '').trim().split(/\s+/)[0]
  const saludo = nombre ? `Hola ${nombre},` : 'Hola,'
  const que = c.tipo === 'cuota' && c.cuota_n ? `la cuota ${c.cuota_n}${c.cuotas_total ? ` de ${c.cuotas_total}` : ''} de ${c.concepto}` : c.concepto
  const lineas = [`${saludo} te comparto el enlace para pagar ${que}: ${usd(c.monto)}.`, '', o.enlace]
  if (c.tipo === 'reserva') {
    // En oferta (lib/oferta-reserva.ts) va el descuento de SU proyecto (si la reserva trajo sus módulos) y el texto aprobado tal cual
    // (llega en `reembolso`). Sin los módulos no se dice ningún monto: solo el «hasta».
    if (o.promo) lineas.push('', o.promo.ahorro && o.promo.etiqueta
      ? `${o.promo.nombre} ${o.promo.etiqueta}: en tu proyecto ahorras ${usd(o.promo.ahorro)} + IVA. Tu reserva de ${usd(c.monto)} se descuenta completa del total al firmar.`
      : `${o.promo.nombre}: ${o.promo.frase.toLowerCase()} en tu proyecto. Tu reserva de ${usd(c.monto)} se descuenta completa del total al firmar.`)
    else lineas.push('', `La reserva congela el precio de tu cotización ${o.diasReserva || DIAS_RESERVA} días, separa tu cupo de fabricación y se descuenta del valor al firmar.`)
    if (o.reembolso) lineas.push(o.reembolso)
  }
  if (c.forma === 'transferencia' && o.transferencia) lineas.push('', o.transferencia)
  lineas.push('', 'Cuando pagues, el sistema lo confirma solo y te escribo para el siguiente paso.')
  return lineas.join('\n')
}

// ── Documentos del cliente (docs/47 §5) ──
export type TipoDocumento = 'razon_social' | 'acuerdo' | 'factura' | 'acta' | 'autorizacion' | 'metricas' | 'testimonio'
export interface DocumentoCliente {
  id: string
  lead_id: string
  tipo: TipoDocumento
  titulo: string
  ruta: string | null
  nombre_archivo: string | null
  tipo_mime: string | null
  tamano: number | null
  datos: { razon_social?: string; ruc?: string; alcance?: string[]; antes?: string; despues?: string; fuente?: string; [k: string]: unknown }
  subido_por: string | null
  created_at: string
}

/** Las siete piezas de cada cliente, en el orden de docs/47 §5. `glosario` = término de <Ayuda>. */
export const DOCUMENTOS: { tipo: TipoDocumento; nombre: string; archivo: 'si' | 'no' | 'opcional'; glosario: string }[] = [
  { tipo: 'razon_social', nombre: 'Razón social y RUC', archivo: 'opcional', glosario: 'doc_razon_social' },
  { tipo: 'acuerdo', nombre: 'Acuerdo firmado', archivo: 'si', glosario: 'doc_acuerdo' },
  { tipo: 'factura', nombre: 'Facturas y comprobantes', archivo: 'si', glosario: 'doc_factura' },
  { tipo: 'acta', nombre: 'Acta de entrega-recepción firmada', archivo: 'si', glosario: 'doc_acta' },
  { tipo: 'autorizacion', nombre: 'Autorización de uso público', archivo: 'si', glosario: 'doc_autorizacion' },
  { tipo: 'metricas', nombre: 'Métricas de antes y después', archivo: 'opcional', glosario: 'doc_metricas' },
  { tipo: 'testimonio', nombre: 'Testimonio', archivo: 'opcional', glosario: 'doc_testimonio' },
]
/** Lo que el cliente puede autorizar que se muestre (docs/47 §5, punto 5). */
export const ALCANCES = ['nombre', 'logo', 'cifras', 'capturas', 'testimonio'] as const

const RUC = /^\d{13}$/
export function errorDelDocumento(tipo: TipoDocumento, datos: DocumentoCliente['datos'], conArchivo: boolean): string | null {
  const def = DOCUMENTOS.find((d) => d.tipo === tipo)
  if (!def) return 'Tipo de documento desconocido.'
  if (def.archivo === 'si' && !conArchivo) return `${def.nombre}: sube el archivo.`
  if (tipo === 'razon_social') {
    if (!String(datos.razon_social || '').trim()) return 'Escribe la razón social.'
    if (datos.ruc && !RUC.test(String(datos.ruc).replace(/\D/g, ''))) return 'El RUC tiene 13 dígitos.'
  }
  if (tipo === 'autorizacion' && !(datos.alcance || []).length) return 'Marca qué autorizó a mostrar (nombre, logo, cifras…).'
  if (tipo === 'metricas') {
    if (!String(datos.antes || '').trim() || !String(datos.despues || '').trim()) return 'Escribe la métrica de antes y la de después.'
    if (!String(datos.fuente || '').trim()) return 'Di de dónde salen las métricas: sin fuente no valen para un caso.'
  }
  return null
}

/** «Caso publicable» solo con el acta firmada, la autorización (con su alcance) y las métricas con fuente (docs/47 §5). */
export function casoPublicable(docs: Pick<DocumentoCliente, 'tipo' | 'ruta' | 'datos'>[]) {
  const acta = docs.some((d) => d.tipo === 'acta' && d.ruta)
  const autorizacion = docs.some((d) => d.tipo === 'autorizacion' && d.ruta && (d.datos.alcance || []).length > 0)
  const metricas = docs.some((d) => d.tipo === 'metricas' && String(d.datos.fuente || '').trim())
  const faltan = [!acta && 'el acta de entrega-recepción firmada', !autorizacion && 'la autorización de uso público con su alcance', !metricas && 'las métricas de antes y después con su fuente'].filter(Boolean) as string[]
  return { publicable: faltan.length === 0, faltan }
}

/** Nombre seguro para el archivo dentro del bucket. */
export const nombreSeguro = (n: string) => n.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w.-]+/g, '_').slice(-80) || 'archivo'
