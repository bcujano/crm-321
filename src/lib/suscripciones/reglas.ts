// Suscripciones del sistema (SaaS): las reglas sin base de datos, para probarlas solas. El servidor está en ./servidor.ts.
// Dos maneras de cobrar (Byron, 2026-12-10): PayPal automático (PayPal cobra solo cada período) y PayPhone o transferencia
// (el sistema crea el enlace de pago de cada período y se lo muestra a la empresa dentro de su sistema, sin escribirle por WhatsApp).
import { redondear } from '@/lib/cobros/reglas'

export type Periodo = 'mensual' | 'anual'
export type FormaSuscripcion = 'paypal' | 'payphone' | 'transferencia' | 'gratis'
export type EstadoSuscripcion = 'pendiente' | 'activa' | 'por_pagar' | 'suspendida' | 'cancelada'
export type EstadoCuenta = 'activa' | 'por_pagar' | 'suspendida' | 'cancelada'

export const PERIODOS: Periodo[] = ['mensual', 'anual']
export const FORMAS_SUSCRIPCION: FormaSuscripcion[] = ['paypal', 'payphone', 'transferencia', 'gratis']
export const ETIQUETA_FORMA: Record<FormaSuscripcion, string> = { paypal: 'PayPal (cobro automático)', payphone: 'Tarjeta (PayPhone)', transferencia: 'Transferencia', gratis: 'Sin costo' }

/** Días antes del vencimiento en que aparece el enlace de pago dentro del sistema de la empresa. */
export const DIAS_AVISO = 7
/** Días después del vencimiento en que la empresa sigue entrando (con aviso) antes de quedar suspendida. */
export const DIAS_GRACIA = 5

// ── Módulos por plan (Byron, 2026-12-10): el plan decide qué partes del sistema se abren. Todo lo que no figura aquí es «Ventas». ──
export type Modulo = 'ventas' | 'mercado' | 'operacion' | 'marketing' | 'municipio' | 'agente' | 'empresas'
export const MODULOS: Modulo[] = ['ventas', 'mercado', 'operacion', 'marketing', 'municipio', 'agente', 'empresas']
export const ETIQUETA_MODULO: Record<Modulo, string> = { ventas: 'Ventas', mercado: 'Mercado', operacion: 'Operación', marketing: 'Marketing', municipio: 'Municipio', agente: 'Super Agente y WhatsApp', empresas: 'Fábricas y Academy en local' }
/** Pantallas y rutas de cada módulo. «plataforma» nunca se concede a una empresa cliente (panel de 321, Academy, dirección). */
const RUTAS_MODULO: [Modulo | 'plataforma', string[]][] = [
  ['mercado', ['/mercado', '/cruce', '/noticias', '/inversion', '/api/mercado', '/api/cruce', '/api/index-mercado', '/api/noticias', '/api/inversion', '/api/simulador', '/api/avaluo']],
  ['operacion', ['/properties', '/catalogo-321', '/admin-airbnb', '/obras', '/api/properties', '/api/obras', '/api/admin-airbnb', '/api/catalogo', '/api/roi-units']],
  // Lo que corre en la PC del estudio (costo casi cero): solo el plan Empresas. Ningún plan de suscripción lo incluye.
  // Fábrica de reels y carruseles (contenido, calendario, estudio, animaciones), Radar de referentes, Medidor de viralidad, Clipping, Yapping y lo que usan.
  ['empresas', ['/marketing/contenido', '/marketing/animaciones', '/marketing/carruseles', '/marketing/viralidad', '/marketing/radar', '/marketing/clipping', '/marketing/yapping', '/marketing/plan-claude', '/marketing/higgsfield', '/api/marketing/reels-higgsfield', '/marketing/respuestas', '/api/marketing/redes',
    '/marketing-ia', '/api/marketing-ia', '/api/contenido-ia', '/api/post-pro', '/api/retell',
    '/api/marketing/estudio', '/api/marketing/laboratorio', '/api/marketing/voz-muestra', '/api/marketing/animaciones', '/api/marketing/guardados', '/api/marketing/radar', '/api/marketing/semaforo', '/api/marketing/medidor-claude',
    '/api/marketing/clipping', '/api/marketing/yapping', '/api/marketing/entregables']],
  ['marketing', ['/marketing', '/marketing-ia', '/ads-manager', '/api/meta/cuentas', '/api/marketing', '/api/marketing-ia', '/api/ads-manager', '/api/adsboom', '/api/anuncios', '/api/landings', '/api/sitio', '/api/pagina']],
  ['municipio', ['/municipio', '/api/municipio', '/api/factibilidad']],
  ['agente', ['/super-agente', '/prospeccion', '/api/prospeccion', '/api/chatwoot', '/api/supervisor', '/api/comandante', '/api/seguimiento']],
  ['plataforma', ['/panel', '/direccion', '/saas-inmo', '/academy', '/precios', '/api/academy', '/api/direccion', '/api/panel', '/api/reuniones', '/api/precios', '/api/meta', '/api/follow-ups/plantillas', '/api/aprendizaje']],  // las dos últimas leen cuentas y plantillas de WhatsApp/Meta de la plataforma
]
const empiezaEn = (ruta: string, base: string) => ruta === base || ruta.startsWith(base + '/')
/** Módulo al que pertenece una ruta (null = Ventas o común a todos: Hoy, leads, agenda, reportes, configuración). */
export function moduloDeRuta(pathname: string): Modulo | 'plataforma' | null {
  for (const [m, rutas] of RUTAS_MODULO) if (rutas.some((r) => empiezaEn(pathname, r))) return m
  return null
}
/** ¿Puede esta empresa usar esta ruta? `modulos` null = sin límites por plan (321 y las instalaciones propias). */
export function puedeUsarRuta(modulos: string[] | null | undefined, pathname: string): boolean {
  if (!modulos) return true
  const m = moduloDeRuta(pathname)
  if (m === null) return true
  if (m === 'plataforma') return false
  if (modulos.includes(m)) return true
  // Extras por herramienta: la lista del plan trae entradas «ruta:/mercado/acm» por cada herramienta que la empresa activó aparte.
  return modulos.some((x) => x.startsWith(PREFIJO_RUTA) && empiezaEn(pathname, x.slice(PREFIJO_RUTA.length)))
}
export const PREFIJO_RUTA = 'ruta:'
/** Tope del precio mensual de una herramienta suelta (la más valiosa). */
export const PRECIO_MAX_EXTRA = 35
// ── Modo demo de un módulo cerrado (Byron, 2026-12-11): se ve y se manipula la herramienta REAL, pero no se ejecuta lo que genera resultados ──
/** Lecturas de módulos cerrados que NO se sirven en el demo porque llaman a cuentas, llaves o servicios de pago de la plataforma. */
const DEMO_GET_BLOQUEADOS: RegExp[] = [
  /^\/api\/(adsboom|ads-manager|post-pro|pagina|retell|chatwoot|supervisor|comandante|seguimiento)(\/|$)/,
  /^\/api\/marketing\/(descargar|estudio|redes|cuentas-ig|metricas-piezas|radar|semaforo|vectorial)(\/|$)/,
  /^\/api\/landings\/[^/]+/,
  /^\/api\/municipio\/ubicar/,
]
/** Empresa de demostración con datos ficticios: de ella leen los módulos cerrados en modo demo (se arma en Dirección → Planes). */
export const EMPRESA_DEMO_ID = '00000000-0000-0000-0000-0000000000d3'
/** Consultas gratis por herramienta en el demo (Byron, 2026-12-11: «lecturas gratuitas en demo con tope = 5»). */
export const TOPE_DEMO = 5
/** Lecturas que entregan datos oficiales o de la plataforma sin costo: son las que se cuentan (el resto del demo lee solo lo propio de la empresa y no gasta cupo). */
const DEMO_CONSULTAS: RegExp[] = [/^\/api\/municipio\/(predio|lotes|suelo|historico)$/, /^\/api\/factibilidad$/, /^\/api\/(index-mercado|cruce|inversion|noticias)$/]
/** Clave de la herramienta cuyo cupo gasta esta lectura (ej. «municipio/predio»), o null si no se cuenta. */
export function herramientaDemo(pathname: string): string | null {
  return DEMO_CONSULTAS.some((r) => r.test(pathname)) ? pathname.replace(/^\/api\//, '') : null
}

/** ¿Se sirve esta llamada en modo demo? Solo lecturas (GET/HEAD) de un módulo real que el plan no incluye, y que no toquen servicios de la plataforma. */
export function demoPermite(metodo: string, pathname: string): boolean {
  const m = moduloDeRuta(pathname)
  if (m === null || m === 'plataforma') return false
  if (metodo !== 'GET' && metodo !== 'HEAD') return false
  return !DEMO_GET_BLOQUEADOS.some((r) => r.test(pathname))
}
/** Lo que el demo corta antes de salir del navegador: toda escritura de ese módulo y las lecturas bloqueadas. Es la misma regla que aplica el servidor. */
export const demoCorta = (metodo: string, pathname: string) => !demoPermite(metodo, pathname)

/** Plan más barato que incluye el módulo (para decirle al usuario qué plan lo abre). */
export function planQueIncluye(modulo: Modulo | 'plataforma' | null): string {
  if (modulo === 'mercado' || modulo === 'operacion') return 'Pro'
  if (modulo === 'marketing' || modulo === 'municipio' || modulo === 'agente') return 'Leyenda'
  if (modulo === 'empresas') return 'Empresas'
  return 'Básico'
}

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
  /** Módulos que incluye (ventas, mercado, operacion, marketing, municipio, agente). */
  modulos: Modulo[]
  /** Se muestra en la landing con su precio pero todavía no se vende. */
  proximamente: boolean
  es_demo: boolean
  /** No se compra en autoservicio: se muestra con su precio y lleva a hablar con el equipo (plan Empresas). */
  a_medida: boolean
  publicado: boolean
  orden: number
  paypal_planes: Partial<Record<Periodo, { id: string; precio: number }>>
}

/** Precio del período elegido. null si el plan no ofrece ese período (el anual es opcional). */
export function precioDelPeriodo(plan: Pick<PlanSaas, 'precio_mensual' | 'precio_anual'>, periodo: Periodo): number | null {
  if (periodo === 'mensual') return plan.precio_mensual >= 0 ? redondear(plan.precio_mensual) : null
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

/** Lo que sigue usando recursos de LA PLATAFORMA (su Meta, su catálogo o su sitio) y por eso no se abre a una empresa cliente.
 * Marketing con IA (vectorial, landings, certificado, anuncios) ya usa las APIs y el Meta de cada empresa (lib/ia-llaves.ts, lib/meta-empresa.ts);
 * la fábrica de reels y carruseles es del plan Empresas (módulo «empresas»). «Ninguno consume mis recursos» (Byron, 2026-12-10). */
const LLAVE_PLATAFORMA_TODO: RegExp[] = [
  /^\/api\/anuncios(\/|$)/,        // catálogo de anuncios de la plataforma: lee su cuenta de Meta
  /^\/api\/(pagina|sitio)(\/|$)/,  // página personal y sitio web de 321
  /^\/api\/(comandante|chatwoot|chatwoot-estado|supervisor|seguimiento\/control)(\/|$)/,  // el WhatsApp, las plantillas y la bandeja de la plataforma (el iAgente de cada empresa lo instala nuestro equipo)
]
const LLAVE_PLATAFORMA_ESCRITURA: RegExp[] = [/^\/api\/contenido-ia(\/|$)/]
export function usaLlaveDePlataforma(method: string, pathname: string): boolean {
  if (LLAVE_PLATAFORMA_TODO.some((r) => r.test(pathname))) return true
  const m = method.toUpperCase()
  return m !== 'GET' && m !== 'HEAD' && LLAVE_PLATAFORMA_ESCRITURA.some((r) => r.test(pathname))
}
