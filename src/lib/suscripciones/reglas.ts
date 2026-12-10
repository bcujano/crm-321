// Suscripciones del sistema (SaaS): las reglas sin base de datos, para probarlas solas. El servidor está en ./servidor.ts.
// Dos maneras de cobrar (Byron, 2026-12-10): PayPal automático (PayPal cobra solo cada período) y PayPhone o transferencia
// (el sistema crea el enlace de pago de cada período y se lo muestra a la empresa dentro de su sistema, sin escribirle por WhatsApp).
import { redondear } from '@/lib/cobros/reglas'

export type Periodo = 'mensual' | 'anual'
export type FormaSuscripcion = 'paypal' | 'payphone' | 'transferencia'
export type EstadoSuscripcion = 'pendiente' | 'activa' | 'por_pagar' | 'suspendida' | 'cancelada'
export type EstadoCuenta = 'activa' | 'por_pagar' | 'suspendida' | 'cancelada'

export const PERIODOS: Periodo[] = ['mensual', 'anual']
export const FORMAS_SUSCRIPCION: FormaSuscripcion[] = ['paypal', 'payphone', 'transferencia']
export const ETIQUETA_FORMA: Record<FormaSuscripcion, string> = { paypal: 'PayPal (cobro automático)', payphone: 'Tarjeta (PayPhone)', transferencia: 'Transferencia' }

/** Días antes del vencimiento en que aparece el enlace de pago dentro del sistema de la empresa. */
export const DIAS_AVISO = 7
/** Días después del vencimiento en que la empresa sigue entrando (con aviso) antes de quedar suspendida. */
export const DIAS_GRACIA = 5

export interface PlanSaas {
  id: string
  codigo: string
  nombre: string
  descripcion: string
  caracteristicas: string[]
  precio_mensual: number
  precio_anual: number | null
  cuota_inicial: number
  usuarios_max: number | null
  leads_max: number | null
  publicado: boolean
  orden: number
  paypal_planes: Partial<Record<Periodo, { id: string; precio: number }>>
}

/** Precio del período elegido. null si el plan no ofrece ese período (el anual es opcional). */
export function precioDelPeriodo(plan: Pick<PlanSaas, 'precio_mensual' | 'precio_anual'>, periodo: Periodo): number | null {
  if (periodo === 'mensual') return plan.precio_mensual > 0 ? redondear(plan.precio_mensual) : null
  return plan.precio_anual && plan.precio_anual > 0 ? redondear(plan.precio_anual) : null
}

/** Cuánto se ahorra al pagar el año de una vez frente a 12 meses (para la tarjeta del plan). 0 si no hay ahorro. */
export function ahorroAnual(plan: Pick<PlanSaas, 'precio_mensual' | 'precio_anual'>): number {
  if (!plan.precio_anual) return 0
  return Math.max(0, redondear(plan.precio_mensual * 12 - plan.precio_anual))
}

const aFecha = (iso: string) => new Date(`${iso.slice(0, 10)}T12:00:00Z`)
export const hoyISO = (ahora = Date.now()) => new Date(ahora - 5 * 3600e3).toISOString().slice(0, 10) // hora de Ecuador (UTC-5)

/** Suma un período a una fecha (YYYY-MM-DD). Si el día no existe en el mes siguiente (31 → febrero), cae en el último día. */
export function sumarPeriodo(iso: string, periodo: Periodo): string {
  const d = aFecha(iso)
  const dia = d.getUTCDate()
  const meses = periodo === 'anual' ? 12 : 1
  d.setUTCDate(1)
  d.setUTCMonth(d.getUTCMonth() + meses)
  const ultimo = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate()
  d.setUTCDate(Math.min(dia, ultimo))
  return d.toISOString().slice(0, 10)
}

export function diasEntre(desde: string, hasta: string): number {
  return Math.round((aFecha(hasta).getTime() - aFecha(desde).getTime()) / 86400e3)
}

/** Estado que le toca a la cuenta según su suscripción y la fecha. Pura: el cron la aplica. */
export function estadoDeCuenta(s: { estado: EstadoSuscripcion; proximo_cobro: string | null; cancelar_al_final: boolean }, hoy: string): EstadoCuenta {
  if (s.estado === 'pendiente') return 'por_pagar'
  if (s.estado === 'cancelada') return 'cancelada'
  if (!s.proximo_cobro) return s.estado === 'suspendida' ? 'suspendida' : 'activa'
  const atraso = diasEntre(s.proximo_cobro, hoy)
  if (atraso <= 0) return 'activa'
  // Si pidió la baja, al terminar el período se cierra; si no, hay días de gracia para pagar.
  if (s.cancelar_al_final) return 'cancelada'
  return atraso <= DIAS_GRACIA ? 'por_pagar' : 'suspendida'
}

/** ¿La cuenta puede usar el sistema? Por pagar todavía entra (con aviso); suspendida y cancelada solo ven su suscripción. */
export const puedeEntrar = (e: EstadoCuenta) => e === 'activa' || e === 'por_pagar'

/** ¿Toca crear ya el enlace de pago del próximo período (PayPhone o transferencia)? */
export function tocaCrearCobro(s: { estado: EstadoSuscripcion; forma: FormaSuscripcion; proximo_cobro: string | null; cancelar_al_final: boolean }, hoy: string): boolean {
  if (s.forma === 'paypal' || s.cancelar_al_final || !s.proximo_cobro) return false
  if (s.estado !== 'activa' && s.estado !== 'por_pagar') return false
  return diasEntre(hoy, s.proximo_cobro) <= DIAS_AVISO
}

/** Texto corto en español para el usuario: qué pasa con su pago. */
export function textoEstado(e: EstadoCuenta, proximoCobro: string | null, hoy: string): string {
  if (e === 'suspendida') return 'Tu cuenta está suspendida por falta de pago. Paga para volver a entrar con todos tus datos.'
  if (e === 'cancelada') return 'Tu suscripción está cancelada. Puedes exportar tus datos o contratar de nuevo.'
  if (e === 'por_pagar') return proximoCobro ? `Tu pago venció el ${proximoCobro}. Págalo antes de ${DIAS_GRACIA} días para no perder el acceso.` : 'Falta tu primer pago para activar el sistema.'
  if (proximoCobro) {
    const d = diasEntre(hoy, proximoCobro)
    return d >= 0 ? `Tu plan está al día. Próximo cobro: ${proximoCobro} (en ${d} día${d === 1 ? '' : 's'}).` : 'Tu plan está al día.'
  }
  return 'Tu plan está al día.'
}

/** Nombre de la empresa → código corto único y legible para la dirección interna (sin tildes ni símbolos). */
export function slugDeEmpresa(nombre: string): string {
  const base = nombre.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40)
  return base || 'empresa'
}

export interface DatosRegistro {
  empresa: string; nombre: string; email: string; password: string; telefono: string
  plan: string; periodo: Periodo; forma: FormaSuscripcion; consentimiento: boolean
}

/** Revisa el formulario de registro. Devuelve el error en palabras del usuario o null. */
export function errorDelRegistro(d: Partial<DatosRegistro>): string | null {
  if (!String(d.empresa || '').trim() || String(d.empresa).trim().length < 2) return 'Escribe el nombre de tu empresa.'
  if (!String(d.nombre || '').trim()) return 'Escribe tu nombre.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(d.email || '').trim())) return 'Escribe un correo válido.'
  if (String(d.password || '').length < 8) return 'La contraseña debe tener al menos 8 caracteres.'
  if (String(d.telefono || '').replace(/\D/g, '').length < 9) return 'Escribe un WhatsApp válido.'
  if (!d.plan) return 'Elige un plan.'
  if (!PERIODOS.includes(d.periodo as Periodo)) return 'Elige si pagas cada mes o cada año.'
  if (!FORMAS_SUSCRIPCION.includes(d.forma as FormaSuscripcion)) return 'Elige cómo quieres pagar.'
  if (!d.consentimiento) return 'Debes aceptar los términos y la política de privacidad.'
  return null
}
