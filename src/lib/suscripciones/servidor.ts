// Suscripciones del sistema (SaaS), lado servidor. Todo corre con el cliente de servicio: la plataforma (321) es la dueña de planes,
// suscripciones y cobros; las empresas clientes solo los ven por /api/suscripcion, siempre acotado a su empresa.
// Dos caminos de cobro: PayPal automático (PayPal cobra solo y avisa por webhook) y PayPhone o transferencia (el cron crea el enlace
// de cada período y la empresa lo ve dentro de su sistema). Reglas puras en ./reglas.ts.
import { randomBytes } from 'crypto'
import { getServiceClient } from '@/lib/supabase'
import { appUrl, EMPRESA } from '@/lib/empresa'
import { notificar } from '@/lib/notificar'
import { cifrar } from '@/lib/ia-llaves'
import { crearCobro, enlaceCobro, formasActivas } from '@/lib/cobros/servidor'
import { redondear, type Cobro } from '@/lib/cobros/reglas'
import { clienteDeEmpresa } from '@/lib/cliente-empresa'
import { cuentaDe, modulosDe, olvidarCuenta, olvidarModulos } from './cuenta'
import { eventoCompra } from './medicion'
import { auditar } from './soporte'
import { confirmarCobro } from '@/lib/cobros/servidor'
import { cancelarSuscripcionPaypal, consultarSuscripcionPaypal, crearPlanPaypal, crearProductoPaypal, crearSuscripcionPaypal, paypalConfigurado, webhookPaypalConfigurado } from './paypal'
import {
  DIAS_AVISO, DIAS_GRACIA, diasEntre, errorDelRegistro, estadoDeCuenta, hoyISO, precioDelPeriodo, puedeEntrar, slugDeEmpresa, sumarPeriodo, textoEstado, tocaCrearCobro,
  type DatosRegistro, type EstadoCuenta, type EstadoSuscripcion, type FormaSuscripcion, type PlanSaas, type Periodo,
} from './reglas'

type Cliente = ReturnType<typeof getServiceClient>

export interface Suscripcion {
  id: string; empresa_id: string; plan_id: string; periodo: Periodo; estado: EstadoSuscripcion; forma: FormaSuscripcion
  precio: number; cuota_inicial: number; paypal_subscription_id: string | null; inicio: string | null; proximo_cobro: string | null
  cancelar_al_final: boolean; cancelada_at: string | null; motivo_baja: string | null; created_at: string
}

const COLUMNAS_BASE = 'id,codigo,nombre,descripcion,caracteristicas,precio_mensual,precio_anual,cuota_inicial,usuarios_max,leads_max,publicado,orden,paypal_planes'
const COLUMNAS_PLAN = 'id,codigo,nombre,descripcion,caracteristicas,precio_mensual,precio_anual,cuota_inicial,usuarios_max,leads_max,modulos,proximamente,es_demo,a_medida,publicado,orden,paypal_planes'
const num = (v: unknown) => Number(v) || 0
const normalizarPlan = (p: Record<string, unknown>): PlanSaas => ({
  ...(p as unknown as PlanSaas), precio_mensual: num(p.precio_mensual), precio_anual: p.precio_anual == null ? null : num(p.precio_anual), cuota_inicial: num(p.cuota_inicial),
  caracteristicas: Array.isArray(p.caracteristicas) ? (p.caracteristicas as string[]) : [],
  modulos: (Array.isArray(p.modulos) && p.modulos.length ? p.modulos : ['ventas']) as PlanSaas['modulos'], proximamente: p.proximamente === true, es_demo: p.es_demo === true, a_medida: p.a_medida === true,
  paypal_planes: (p.paypal_planes as PlanSaas['paypal_planes']) || {},
})

export async function leerPlanes(db: Cliente, soloPublicados: boolean): Promise<PlanSaas[]> {
  const pedir = (cols: string) => { let q = db.from('planes_saas').select(cols).order('orden'); if (soloPublicados) q = q.eq('publicado', true); return q }
  // Antes de pegar las migraciones 123/124 faltan columnas: se lee con las de siempre en vez de romper la landing y el registro.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let { data, error } = (await pedir(COLUMNAS_PLAN)) as { data: any[] | null; error: { message: string } | null }
  if (error && /column/i.test(error.message)) ({ data, error } = (await pedir(COLUMNAS_BASE)) as { data: any[] | null; error: { message: string } | null })
  if (error) throw new Error(/planes_saas/.test(error.message) ? 'Falta pegar la migración 120 en Supabase.' : 'No se pudieron leer los planes.')
  return (data || []).map((p) => normalizarPlan(p as Record<string, unknown>))
}

/** Planes que se muestran en la landing: los publicados (se pueden comprar) y los «próximamente» (solo se ven con su precio). */
export async function leerPlanesVisibles(db: Cliente): Promise<PlanSaas[]> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let { data, error } = (await db.from('planes_saas').select(COLUMNAS_PLAN).or('publicado.eq.true,proximamente.eq.true,a_medida.eq.true').order('orden')) as { data: any[] | null; error: { message: string } | null }
  if (error && /column/i.test(error.message)) ({ data, error } = (await db.from('planes_saas').select(COLUMNAS_BASE).eq('publicado', true).order('orden')) as { data: any[] | null; error: { message: string } | null })
  if (error) throw new Error(/planes_saas/.test(error.message) ? 'Falta pegar la migración 120 en Supabase.' : 'No se pudieron leer los planes.')
  return (data || []).map((p) => normalizarPlan(p as Record<string, unknown>))
}

export async function leerPlan(db: Cliente, codigo: string): Promise<PlanSaas | null> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let { data, error } = (await db.from('planes_saas').select(COLUMNAS_PLAN).eq('codigo', codigo).maybeSingle()) as { data: any; error: { message: string } | null }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  if (error && /column/i.test(error.message)) ({ data } = (await db.from('planes_saas').select(COLUMNAS_BASE).eq('codigo', codigo).maybeSingle()) as { data: any })
  return data ? normalizarPlan(data as Record<string, unknown>) : null
}

/** Formas de pago que hoy se pueden ofrecer: PayPal solo con credenciales Y webhook (sin aviso no hay cobro automático confiable). */
export async function formasDisponibles(): Promise<FormaSuscripcion[]> {
  const otras = await formasActivas().catch(() => [] as string[])
  const f: FormaSuscripcion[] = []
  if (paypalConfigurado() && webhookPaypalConfigurado()) f.push('paypal')
  if (otras.includes('payphone')) f.push('payphone')
  if (otras.includes('transferencia')) f.push('transferencia')
  return f
}

// ── Registro de una empresa nueva ──────────────────────────────────────────────────────────────────────────────

/** Crea empresa, usuario administrador y suscripción pendiente. Si algo falla, deshace lo anterior (nunca queda una empresa a medias). */
export async function registrarEmpresa(db: Cliente, d: DatosRegistro): Promise<{ empresaId: string; suscripcion: Suscripcion; plan: PlanSaas }> {
  const error = errorDelRegistro(d)
  if (error) throw new Error(error)
  const plan = await leerPlan(db, d.plan)
  if (!plan || !plan.publicado) throw new Error('Ese plan no está disponible.')
  const precio = precioDelPeriodo(plan, d.periodo)
  if (precio == null) throw new Error('Ese plan no se ofrece en ese período.')
  const gratis = precio === 0
  if (gratis !== (d.forma === 'gratis')) throw new Error(gratis ? 'Este plan no lleva pago.' : 'Elige cómo quieres pagar.')
  if (!gratis && !(await formasDisponibles()).includes(d.forma)) throw new Error('Esa forma de pago no está disponible todavía.')

  const email = d.email.trim().toLowerCase()
  const { data: existe } = await db.from('agents').select('id').ilike('email', email).limit(1)
  if (existe?.length) throw new Error('Ya hay una cuenta con ese correo. Inicia sesión o usa otro.')

  const slug = `${slugDeEmpresa(d.empresa)}-${randomBytes(2).toString('hex')}`
  const { data: emp, error: eEmp } = await db.from('empresas').insert({
    nombre: d.empresa.trim().slice(0, 120), slug, estado_cuenta: gratis ? 'activa' : 'por_pagar', origen: 'registro', clave_api: randomBytes(24).toString('hex'),
    email_contacto: email, telefono_contacto: d.telefono.trim().slice(0, 30),
  }).select('id').single()
  if (eEmp || !emp) throw new Error('No se pudo crear la empresa. Intenta de nuevo.')
  const empresaId = emp.id as string
  const deshacer = async (usuario?: string) => {
    if (usuario) await db.auth.admin.deleteUser(usuario).catch(() => undefined)
    await db.from('agents').delete().eq('empresa_id', empresaId)
    await db.from('suscripciones').delete().eq('empresa_id', empresaId)
    await db.from('empresas').delete().eq('id', empresaId)
  }

  const { data: au, error: eAuth } = await db.auth.admin.createUser({ email, password: d.password, email_confirm: true })
  if (eAuth || !au.user) { await deshacer(); throw new Error(/registered|exists/i.test(eAuth?.message || '') ? 'Ya hay una cuenta con ese correo.' : 'No se pudo crear tu usuario. Revisa el correo y la contraseña.') }

  const { error: eAg } = await db.from('agents').insert({
    auth_user_id: au.user.id, nombre: d.nombre.trim().slice(0, 120), email, role: 'admin', active: true, empresa_id: empresaId, telefono: d.telefono.trim().slice(0, 30), acceso_inmo: true,
  })
  if (eAg) { await deshacer(au.user.id); throw new Error('No se pudo crear tu perfil.') }

  const { data: sus, error: eSus } = await db.from('suscripciones').insert({
    empresa_id: empresaId, plan_id: plan.id, periodo: d.periodo, forma: d.forma, precio, cuota_inicial: plan.cuota_inicial, estado: gratis ? 'activa' : 'pendiente', ...(gratis ? { inicio: hoyISO() } : {}),
  }).select('*').single()
  if (eSus || !sus) { await deshacer(au.user.id); throw new Error('No se pudo registrar tu suscripción.') }

  await notificar({ nivel: 'info', departamento: 'ventas', clave: `registro-${empresaId}`, titulo: `Nueva empresa registrada: ${d.empresa.trim()}`, detalle: `${plan.nombre} · ${d.periodo} · ${d.forma} · ${email} · ${d.telefono}. Falta su primer pago.` }).catch(() => undefined)
  return { empresaId, suscripcion: sus as Suscripcion, plan }
}

// ── Pago ───────────────────────────────────────────────────────────────────────────────────────────────────────

async function planPaypalDe(db: Cliente, plan: PlanSaas, periodo: Periodo, precio: number): Promise<string> {
  const guardado = plan.paypal_planes?.[periodo]
  if (guardado && Math.abs(guardado.precio - precio) < 0.005) return guardado.id
  const productoId = (plan.paypal_planes as Record<string, unknown>).producto as string | undefined || await crearProductoPaypal(`${EMPRESA.marca} · ${plan.nombre}`, `prod-${plan.id}`)
  const id = await crearPlanPaypal({ productoId, nombre: plan.nombre, periodo, precio, cuotaInicial: 0, idPeticion: `plan-${plan.id}-${periodo}-${precio}` })
  await db.from('planes_saas').update({ paypal_planes: { ...plan.paypal_planes, producto: productoId, [periodo]: { id, precio } } }).eq('id', plan.id)
  return id
}

export type PasoPago = { tipo: 'paypal'; url: string } | { tipo: 'enlace'; url: string; cobroId: string }

/** Genera el pago pendiente de una suscripción: aprobación en PayPal, o cobro con enlace (PayPhone / transferencia). */
export async function iniciarPago(db: Cliente, s: Suscripcion, p: { plan: PlanSaas; nombre: string; email: string }): Promise<PasoPago> {
  if (s.forma === 'paypal') {
    const planId = await planPaypalDe(db, p.plan, s.periodo, s.precio)
    const { id, aprobar } = await crearSuscripcionPaypal({
      planId, suscripcionId: s.id, nombre: p.nombre, email: p.email, marca: EMPRESA.nombre,
      retorno: `${appUrl()}/api/publico/saas/paypal-retorno?s=${s.id}`, cancelar: `${appUrl()}/registro?cancelado=1`,
    })
    await db.from('suscripciones').update({ paypal_subscription_id: id, updated_at: new Date().toISOString() }).eq('id', s.id)
    return { tipo: 'paypal', url: aprobar }
  }
  // PayPhone / transferencia: un cobro por período. El primero lleva la cuota inicial si el plan la tiene.
  const primera = s.estado === 'pendiente'
  const monto = redondear(s.precio + (primera ? s.cuota_inicial : 0))
  const { data: previos } = await db.from('cobros').select('*').eq('suscripcion_id', s.id).in('estado', ['pendiente', 'por_verificar'])
  const lista = (previos || []) as Cobro[]
  // Una transferencia ya enviada y por verificar no se toca. Un cobro pendiente solo se reutiliza si es de la misma forma y el mismo monto:
  // si la empresa cambió de método o de plan, el enlace viejo se cancela y se crea uno nuevo (antes quedaba pegada al método anterior).
  const verificando = lista.find((c) => c.estado === 'por_verificar')
  if (verificando) return { tipo: 'enlace', url: enlaceCobro(verificando), cobroId: verificando.id }
  const igual = lista.find((c) => c.estado === 'pendiente' && c.forma === s.forma && Math.abs(Number(c.monto) - monto) < 0.005)
  if (igual) return { tipo: 'enlace', url: enlaceCobro(igual), cobroId: igual.id }
  const viejos = lista.filter((c) => c.estado === 'pendiente')
  if (viejos.length) await db.from('cobros').update({ estado: 'cancelado' }).in('id', viejos.map((c) => c.id))
  const cobro = await crearCobro(db, {
    linea: 'aiuda', tipo: 'suscripcion', concepto: `Suscripción ${p.plan.nombre} · ${s.periodo}`, monto, forma: s.forma as 'payphone' | 'transferencia',
    codigoCatalogo: p.plan.codigo, suscripcionId: s.id, fuente: 'saas', detalle: { empresa_id: s.empresa_id, periodo: s.periodo, primera },
  }, { creadoPor: 'sistema' })
  return { tipo: 'enlace', url: enlaceCobro(cobro), cobroId: cobro.id }
}

async function ponerCuenta(db: Cliente, empresaId: string, estado: EstadoCuenta, accesoHasta?: string | null) {
  await db.from('empresas').update({ estado_cuenta: estado, ...(accesoHasta !== undefined ? { acceso_hasta: accesoHasta } : {}), activa: estado !== 'cancelada' }).eq('id', empresaId)
  olvidarCuenta(empresaId)
}

/** Un pago confirmado (PayPhone, transferencia o PayPal) extiende el período y abre la cuenta. Lo llama confirmarCobro. */
export async function registrarPagoSuscripcion(db: Cliente, c: Pick<Cobro, 'suscripcion_id' | 'monto' | 'concepto'>, proximoCobroPaypal?: string | null) {
  const { data } = await db.from('suscripciones').select('*').eq('id', c.suscripcion_id!).maybeSingle()
  const s = data as Suscripcion | null
  if (!s) return
  const hoy = hoyISO()
  // Renovación a tiempo: el nuevo período arranca donde terminaba el anterior; atrasada o primera vez: desde hoy.
  const base = s.proximo_cobro && diasEntre(hoy, s.proximo_cobro) > 0 ? s.proximo_cobro : hoy
  const nuevo = proximoCobroPaypal || sumarPeriodo(base, s.periodo)
  await db.from('suscripciones').update({ estado: 'activa', inicio: s.inicio || hoy, proximo_cobro: nuevo, updated_at: new Date().toISOString() }).eq('id', s.id)
  await ponerCuenta(db, s.empresa_id, 'activa', nuevo)
  olvidarModulos(s.empresa_id)
  await eventoCompra(db, s.empresa_id, Number(c.monto), `pago-${s.id}-${nuevo}`)
  const { data: emp } = await db.from('empresas').select('nombre').eq('id', s.empresa_id).maybeSingle()
  await notificar({ nivel: 'importante', departamento: 'ventas', clave: `suscripcion-pago-${s.id}-${nuevo}`, titulo: `Suscripción pagada: $${c.monto} · ${emp?.nombre || 'empresa'}`, detalle: `${c.concepto}. Próximo cobro: ${nuevo}.` }).catch(() => undefined)
}

/** PayPal avisó un cobro automático. Idempotente por el id de la venta (índice único). */
export async function registrarPagoPaypal(db: Cliente, p: { suscripcionPaypalId: string; ventaId: string; monto: number }) {
  const { data } = await db.from('suscripciones').select('*').eq('paypal_subscription_id', p.suscripcionPaypalId).maybeSingle()
  const s = data as Suscripcion | null
  if (!s) return false
  const { data: plan } = await db.from('planes_saas').select('nombre,codigo').eq('id', s.plan_id).maybeSingle()
  const { error } = await db.from('cobros').insert({
    linea: 'aiuda', tipo: 'suscripcion', concepto: `Suscripción ${plan?.nombre || ''} · ${s.periodo}`.trim(), codigo_catalogo: plan?.codigo || null, monto: redondear(p.monto),
    forma: 'paypal', estado: 'pagado', pagado_at: new Date().toISOString(), pasarela_id: p.ventaId, suscripcion_id: s.id, fuente: 'saas',
    token: randomBytes(9).toString('base64url'), referencia: 'PP' + randomBytes(6).toString('hex').toUpperCase(), detalle: { empresa_id: s.empresa_id, periodo: s.periodo },
  })
  if (error) return false // la venta ya estaba registrada (índice único) o falló: no se extiende dos veces
  const est = await consultarSuscripcionPaypal(p.suscripcionPaypalId).catch(() => null)
  await registrarPagoSuscripcion(db, { suscripcion_id: s.id, monto: p.monto, concepto: `PayPal · ${s.periodo}` }, est?.proximoCobro)
  return true
}

/** PayPal avisó que la suscripción quedó suspendida (falló el cobro varias veces) o cancelada. */
export async function paypalDejoDeCobrar(db: Cliente, suscripcionPaypalId: string, nuevo: 'suspendida' | 'cancelada') {
  const { data } = await db.from('suscripciones').select('*').eq('paypal_subscription_id', suscripcionPaypalId).maybeSingle()
  const s = data as Suscripcion | null
  if (!s || s.estado === 'cancelada') return
  // Cancelada en PayPal: la empresa conserva lo ya pagado hasta `proximo_cobro`; el cron la cierra después. Suspendida: por pagar.
  await db.from('suscripciones').update({ ...(nuevo === 'cancelada' ? { cancelar_al_final: true } : {}), updated_at: new Date().toISOString() }).eq('id', s.id)
  const cuenta = estadoDeCuenta({ ...s, cancelar_al_final: s.cancelar_al_final || nuevo === 'cancelada' }, hoyISO())
  await db.from('suscripciones').update({ estado: cuenta === 'cancelada' ? 'cancelada' : cuenta === 'suspendida' ? 'suspendida' : 'por_pagar' }).eq('id', s.id)
  await ponerCuenta(db, s.empresa_id, cuenta === 'activa' && nuevo === 'suspendida' ? 'por_pagar' : cuenta)
  await notificar({ nivel: 'importante', departamento: 'ventas', clave: `paypal-${nuevo}-${s.id}`, titulo: `PayPal ${nuevo === 'cancelada' ? 'canceló' : 'suspendió'} una suscripción`, detalle: `Empresa ${s.empresa_id}. Revisa Dirección → Suscripciones.` }).catch(() => undefined)
}

/** Vuelta desde PayPal: si la persona aprobó, la suscripción queda activa sin esperar el aviso (el aviso la confirma después). */
export async function confirmarRetornoPaypal(db: Cliente, suscripcionId: string): Promise<'ok' | 'pendiente'> {
  const { data } = await db.from('suscripciones').select('*').eq('id', suscripcionId).maybeSingle()
  const s = data as Suscripcion | null
  if (!s?.paypal_subscription_id) return 'pendiente'
  const est = await consultarSuscripcionPaypal(s.paypal_subscription_id).catch(() => null)
  if (est?.estado === 'ACTIVE' && s.estado === 'pendiente') {
    // El cobro lo trae el aviso de PayPal (PAYMENT.SALE.COMPLETED); aquí solo se abre la cuenta con el período que PayPal declara.
    const hasta = est.proximoCobro || sumarPeriodo(hoyISO(), s.periodo)
    await db.from('suscripciones').update({ estado: 'activa', inicio: hoyISO(), proximo_cobro: hasta, updated_at: new Date().toISOString() }).eq('id', s.id)
    await ponerCuenta(db, s.empresa_id, 'activa', hasta)
    return 'ok'
  }
  return s.estado === 'activa' ? 'ok' : 'pendiente'
}

// ── Lo que ve la empresa ───────────────────────────────────────────────────────────────────────────────────────

export { cuentaDe, olvidarCuenta, puedeEntrar }

export async function estadoParaEmpresa(empresaId: string) {
  const db = getServiceClient()
  const { data } = await db.from('suscripciones').select('*').eq('empresa_id', empresaId).neq('estado', 'cancelada').order('created_at', { ascending: false }).limit(1)
  let s = (data?.[0] as Suscripcion | undefined) || null
  if (!s) { const { data: u } = await db.from('suscripciones').select('*').eq('empresa_id', empresaId).order('created_at', { ascending: false }).limit(1); s = (u?.[0] as Suscripcion | undefined) || null }
  const { data: emp } = await db.from('empresas').select('nombre,estado_cuenta,acceso_hasta').eq('id', empresaId).maybeSingle()
  if (!s) return { empresa: emp?.nombre || '', cuenta: 'activa' as EstadoCuenta, suscripcion: null, plan: null, texto: '', cobros: [], pendiente: null, formas: [] as FormaSuscripcion[] }
  const { data: plan } = await db.from('planes_saas').select(COLUMNAS_PLAN).eq('id', s.plan_id).maybeSingle()
  const { data: cobros } = await db.from('cobros').select('id,concepto,monto,forma,estado,pagado_at,created_at,token').eq('suscripcion_id', s.id).order('created_at', { ascending: false }).limit(24)
  const hoy = hoyISO()
  const cuenta = (emp?.estado_cuenta as EstadoCuenta) || 'activa'
  const pend = (cobros || []).find((c) => c.estado === 'pendiente' || c.estado === 'por_verificar')
  return {
    empresa: emp?.nombre || '', cuenta, suscripcion: s, plan: plan ? normalizarPlan(plan as Record<string, unknown>) : null,
    texto: textoEstado(cuenta, s.proximo_cobro, hoy), cobros: cobros || [],
    pendiente: pend ? { enlace: `${appUrl()}/cobro/${pend.token}`, monto: Number(pend.monto), concepto: pend.concepto as string } : null,
    formas: await formasDisponibles(),
  }
}

/** Pagar ahora / pagar el período que viene: devuelve el enlace (PayPhone o transferencia) o la aprobación de PayPal si aún no se aprobó. */
export async function pagarAhora(empresaId: string, nombre: string, email: string): Promise<PasoPago> {
  const db = getServiceClient()
  const { data } = await db.from('suscripciones').select('*').eq('empresa_id', empresaId).neq('estado', 'cancelada').limit(1)
  const s = data?.[0] as Suscripcion | undefined
  if (!s) throw new Error('No tienes una suscripción para pagar.')
  const plan = (await db.from('planes_saas').select(COLUMNAS_PLAN).eq('id', s.plan_id).maybeSingle()).data
  if (!plan) throw new Error('Tu plan ya no existe. Escríbenos.')
  if (s.forma === 'paypal' && s.estado !== 'pendiente') throw new Error('Tu pago con PayPal es automático: si no se cobró, revisa tu cuenta de PayPal o cambia la forma de pago.')
  return iniciarPago(db, s, { plan: normalizarPlan(plan as Record<string, unknown>), nombre, email })
}

/** Cambiar la forma de pago de lo que está por pagar (la primera vez o un período vencido), sin cambiar de plan. */
export async function cambiarForma(empresaId: string, p: { forma: FormaSuscripcion; nombre: string; email: string }): Promise<PasoPago> {
  const db = getServiceClient()
  const { data } = await db.from('suscripciones').select('*').eq('empresa_id', empresaId).neq('estado', 'cancelada').limit(1)
  const s = data?.[0] as Suscripcion | undefined
  if (!s) throw new Error('No tienes una suscripción.')
  if (!(s.estado === 'pendiente' || s.estado === 'por_pagar')) throw new Error('Tu plan está al día: puedes cambiar el método cuando te toque pagar de nuevo.')
  if (p.forma === 'gratis' || !(await formasDisponibles()).includes(p.forma)) throw new Error('Esa forma de pago no está disponible todavía.')
  if (s.forma === 'paypal' && s.estado === 'por_pagar') throw new Error('Tu pago con PayPal es automático; para cambiar de método escríbenos y lo hacemos sin perder nada.')
  const plan = (await db.from('planes_saas').select(COLUMNAS_PLAN).eq('id', s.plan_id).maybeSingle()).data
  if (!plan) throw new Error('Tu plan ya no existe. Escríbenos.')
  const { data: nueva, error } = await db.from('suscripciones').update({ forma: p.forma, paypal_subscription_id: null, updated_at: new Date().toISOString() }).eq('id', s.id).select('*').single()
  if (error || !nueva) throw new Error('No se pudo cambiar el método de pago.')
  return iniciarPago(db, nueva as Suscripcion, { plan: normalizarPlan(plan as Record<string, unknown>), nombre: p.nombre, email: p.email })
}

/**
 * Mejorar el plan (del demo gratis a uno de pago). La suscripción vuelve a «pendiente» con el plan nuevo: sigue entrando con Ventas (como el demo)
 * y los módulos del plan nuevo se abren al confirmarse el primer pago. Pasar de un plan de pago a otro todavía se hace con soporte.
 */
export async function mejorarPlan(empresaId: string, p: { plan: string; periodo: Periodo; forma: FormaSuscripcion; nombre: string; email: string }): Promise<PasoPago> {
  const db = getServiceClient()
  const { data } = await db.from('suscripciones').select('*').eq('empresa_id', empresaId).neq('estado', 'cancelada').limit(1)
  const s = data?.[0] as Suscripcion | undefined
  if (!s) throw new Error('No tienes una suscripción.')
  if (!(s.precio === 0 || s.estado === 'pendiente')) throw new Error('Para cambiar entre planes de pago escríbenos y lo hacemos sin perder nada.')
  const plan = await leerPlan(db, p.plan)
  if (!plan || !plan.publicado || plan.precio_mensual === 0) throw new Error('Ese plan no está disponible.')
  const precio = precioDelPeriodo(plan, p.periodo)
  if (precio == null) throw new Error('Ese plan no se ofrece en ese período.')
  if (!(await formasDisponibles()).includes(p.forma)) throw new Error('Esa forma de pago no está disponible todavía.')
  const ahora = new Date().toISOString()
  const { data: nueva, error } = await db.from('suscripciones').update({
    plan_id: plan.id, periodo: p.periodo, forma: p.forma, precio, cuota_inicial: plan.cuota_inicial, estado: 'pendiente', proximo_cobro: null, paypal_subscription_id: null, cancelar_al_final: false, updated_at: ahora,
  }).eq('id', s.id).select('*').single()
  if (error || !nueva) throw new Error('No se pudo cambiar tu plan.')
  await ponerCuenta(db, empresaId, 'por_pagar')
  olvidarModulos(empresaId)
  return iniciarPago(db, nueva as Suscripcion, { plan, nombre: p.nombre, email: p.email })
}

/** La empresa pide la baja: sigue entrando hasta que termine lo que ya pagó; no se le vuelve a cobrar. */
export async function pedirBaja(empresaId: string, motivo: string) {
  const db = getServiceClient()
  const { data } = await db.from('suscripciones').select('*').eq('empresa_id', empresaId).neq('estado', 'cancelada').limit(1)
  const s = data?.[0] as Suscripcion | undefined
  if (!s) throw new Error('No hay una suscripción activa.')
  if (s.paypal_subscription_id && !(await cancelarSuscripcionPaypal(s.paypal_subscription_id, motivo))) throw new Error('No se pudo cancelar en PayPal. Intenta de nuevo o cancélala desde tu cuenta de PayPal.')
  // Sin nada pagado (pendiente) la baja es inmediata; con período pagado, se cierra al llegar su fecha.
  const inmediata = s.estado === 'pendiente' || !s.proximo_cobro
  await db.from('suscripciones').update({
    cancelar_al_final: true, motivo_baja: motivo.slice(0, 300) || null, updated_at: new Date().toISOString(),
    ...(inmediata ? { estado: 'cancelada', cancelada_at: new Date().toISOString() } : {}),
  }).eq('id', s.id)
  await db.from('cobros').update({ estado: 'cancelado' }).eq('suscripcion_id', s.id).in('estado', ['pendiente', 'por_verificar'])
  if (inmediata) await ponerCuenta(db, empresaId, 'cancelada')
  await notificar({ nivel: 'importante', departamento: 'ventas', clave: `baja-${s.id}`, titulo: 'Una empresa pidió la baja de su suscripción', detalle: `${empresaId} · hasta ${s.proximo_cobro || 'ya'} · motivo: ${motivo || 'sin motivo'}` }).catch(() => undefined)
  return { hasta: s.proximo_cobro, inmediata }
}

/** Datos de la empresa, para que se los lleve (portabilidad). Solo tablas con empresa_id, acotadas a esa empresa; nunca las de la plataforma. */
const TABLAS_DE_PLATAFORMA = new Set(['empresas', 'planes_saas', 'suscripciones', 'suscripcion_eventos', 'cobros', 'agents', 'notificaciones'])
export async function exportarDatos(empresaId: string) {
  const raiz = getServiceClient()
  const { data: nombres } = await raiz.rpc('tablas_con_empresa')
  const db = await clienteDeEmpresa(empresaId)
  const salida: Record<string, unknown[]> = {}
  for (const t of ((nombres as string[]) || []).filter((x) => !TABLAS_DE_PLATAFORMA.has(x)).sort()) {
    const { data, error } = await db.from(t).select('*').limit(20000)
    if (!error && data?.length) salida[t] = data
  }
  const { data: equipo } = await raiz.from('agents').select('nombre,email,role,telefono,active,created_at').eq('empresa_id', empresaId)
  salida.equipo = equipo || []
  return { exportado: new Date().toISOString(), empresa_id: empresaId, tablas: salida }
}

// ── Cron diario ────────────────────────────────────────────────────────────────────────────────────────────────

/** Una pasada diaria: crea los enlaces de pago que tocan, pone cada cuenta en su estado y cierra lo que quedó sin pagar. */
export async function pasadaDiaria(db: Cliente = getServiceClient()) {
  const hoy = hoyISO()
  const res = { cobros_creados: 0, por_pagar: 0, suspendidas: 0, canceladas: 0, pendientes_vencidas: 0, errores: [] as string[] }
  const { data, error } = await db.from('suscripciones').select('*').neq('estado', 'cancelada').limit(2000)
  if (error) throw new Error(error.message)
  for (const s of (data || []) as Suscripcion[]) {
    try {
      // PayPal que ya pasó su fecha: el aviso pudo perderse; se pregunta a PayPal antes de dar nada por impago.
      if (s.forma === 'paypal' && s.paypal_subscription_id && s.proximo_cobro && diasEntre(s.proximo_cobro, hoy) > 0 && s.estado !== 'pendiente') {
        const est = await consultarSuscripcionPaypal(s.paypal_subscription_id).catch(() => null)
        if (est?.estado === 'ACTIVE' && est.proximoCobro && est.proximoCobro > s.proximo_cobro) { s.proximo_cobro = est.proximoCobro; await db.from('suscripciones').update({ proximo_cobro: est.proximoCobro }).eq('id', s.id) }
      }
      if (s.estado === 'pendiente') {
        // Registrada y nunca pagó: a los 7 días se cierra para no dejar empresas fantasma.
        if (diasEntre(s.created_at.slice(0, 10), hoy) > 7) { await db.from('suscripciones').update({ estado: 'cancelada', cancelada_at: new Date().toISOString(), motivo_baja: 'Nunca pagó el primer período' }).eq('id', s.id); await ponerCuenta(db, s.empresa_id, 'cancelada'); res.pendientes_vencidas++ }
        continue
      }
      if (tocaCrearCobro(s, hoy)) {
        const plan = (await db.from('planes_saas').select(COLUMNAS_PLAN).eq('id', s.plan_id).maybeSingle()).data
        const { data: ag } = await db.from('agents').select('nombre,email').eq('empresa_id', s.empresa_id).eq('role', 'admin').order('created_at').limit(1)
        if (plan) { await iniciarPago(db, s, { plan: normalizarPlan(plan as Record<string, unknown>), nombre: ag?.[0]?.nombre || '', email: ag?.[0]?.email || '' }); res.cobros_creados++ }
      }
      if ((s as Suscripcion & { suspension_manual?: boolean }).suspension_manual) continue // suspendida a mano: solo «reactivar» la abre
      const cuenta = estadoDeCuenta(s, hoy)
      const estadoSus: EstadoSuscripcion = cuenta === 'cancelada' ? 'cancelada' : cuenta === 'suspendida' ? 'suspendida' : cuenta === 'por_pagar' ? 'por_pagar' : 'activa'
      if (estadoSus !== s.estado) {
        await db.from('suscripciones').update({ estado: estadoSus, updated_at: new Date().toISOString(), ...(estadoSus === 'cancelada' ? { cancelada_at: new Date().toISOString() } : {}) }).eq('id', s.id)
        if (estadoSus === 'cancelada') await db.from('cobros').update({ estado: 'cancelado' }).eq('suscripcion_id', s.id).in('estado', ['pendiente', 'por_verificar'])
        await ponerCuenta(db, s.empresa_id, cuenta)
        if (cuenta === 'por_pagar') res.por_pagar++
        if (cuenta === 'suspendida') { res.suspendidas++; await notificar({ nivel: 'importante', departamento: 'ventas', clave: `suspendida-${s.id}`, titulo: 'Cuenta suspendida por falta de pago', detalle: `Empresa ${s.empresa_id}` }).catch(() => undefined) }
        if (cuenta === 'cancelada') res.canceladas++
      }
    } catch (e) { res.errores.push(`${s.id}: ${e instanceof Error ? e.message : 'error'}`) }
  }
  try { Object.assign(res, { extras: await pasadaDeExtras(db) }) } catch (e) { res.errores.push(`extras: ${e instanceof Error ? e.message : 'error'}`) }
  return res
}

// ── Panel de la plataforma (Dirección → Planes) ─────────────────────────────────────────────────────────────────

/** Todos los planes y todas las suscripciones con su empresa, más el ingreso mensual recurrente. Solo para el superadmin de la plataforma. */
export async function panelDePlanes() {
  const db = getServiceClient()
  const planes = await leerPlanes(db, false)
  const { data: sus } = await db.from('suscripciones').select('id,empresa_id,plan_id,periodo,estado,forma,precio,proximo_cobro,cancelar_al_final,suspension_manual,created_at').order('created_at', { ascending: false }).limit(300)
  const ids = [...new Set((sus || []).map((x) => x.empresa_id as string))]
  const { data: emps } = ids.length ? await db.from('empresas').select('id,nombre,estado_cuenta,email_contacto,telefono_contacto').in('id', ids) : { data: [] }
  const porId = new Map((emps || []).map((e) => [e.id as string, e]))
  const suscripciones = (sus || []).map((x) => ({ ...x, empresa: porId.get(x.empresa_id as string) || null, plan: planes.find((p) => p.id === x.plan_id)?.nombre || '' }))
  const mrr = suscripciones.filter((x) => x.estado === 'activa' || x.estado === 'por_pagar').reduce((t, x) => t + (x.periodo === 'anual' ? Number(x.precio) / 12 : Number(x.precio)), 0)
  const resumen = await resumenDePlataforma(db, suscripciones)
  return { planes, suscripciones, mrr: Math.round(mrr * 100) / 100, resumen, formas: await formasDisponibles(), cobro: { paypal: paypalConfigurado(), paypal_aviso: webhookPaypalConfigurado() } }
}

/** Números del panel de Dirección: todo es una cuenta sobre suscripciones y cobros reales; si no hay datos, salen en cero y no se estima nada. */
async function resumenDePlataforma(db: ReturnType<typeof getServiceClient>, suscripciones: Array<{ estado: string; created_at: string; proximo_cobro: string | null; forma: string; precio: number; periodo: string; empresa: { nombre: string } | null; plan: string }>) {
  const hoy = hoyISO()
  const mes = hoy.slice(0, 7)
  const meses: string[] = []
  for (let i = 5; i >= 0; i--) { const d = new Date(`${mes}-15T12:00:00Z`); d.setUTCMonth(d.getUTCMonth() - i); meses.push(d.toISOString().slice(0, 7)) }
  const registros = meses.map((m) => ({ mes: m, empresas: suscripciones.filter((x) => x.created_at.slice(0, 7) === m).length }))
  const porEstado: Record<string, number> = {}
  for (const x of suscripciones) porEstado[x.estado] = (porEstado[x.estado] || 0) + 1
  const { data: pagos } = await db.from('cobros').select('id,monto,forma,pagado_at,concepto,suscripcion_id').eq('tipo', 'suscripcion').eq('estado', 'pagado').order('pagado_at', { ascending: false }).limit(200)
  const lista = pagos || []
  const delMes = lista.filter((p) => String(p.pagado_at || '').slice(0, 7) === mes)
  const porForma: Record<string, number> = {}
  for (const p of delMes) porForma[p.forma as string] = Math.round(((porForma[p.forma as string] || 0) + Number(p.monto)) * 100) / 100
  const suscPorId = new Map<string, string>()
  for (const x of suscripciones as unknown as Array<{ id: string; empresa: { nombre: string } | null }>) suscPorId.set(x.id, x.empresa?.nombre || '')
  const proximos = suscripciones
    .filter((x) => (x.estado === 'activa' || x.estado === 'por_pagar') && x.proximo_cobro)
    .map((x) => ({ empresa: x.empresa?.nombre || '', plan: x.plan, forma: x.forma, monto: Number(x.precio), fecha: x.proximo_cobro as string, dias: diasEntre(hoy, x.proximo_cobro as string) }))
    .sort((a, b) => a.fecha.localeCompare(b.fecha)).slice(0, 15)
  // De dónde llegan las empresas (anuncios): se agrupa por campaña y se suma lo que cada una ya pagó. Sin la migración 127 sale vacío.
  const idsEmp = [...new Set((suscripciones as unknown as Array<{ empresa_id: string }>).map((x) => x.empresa_id))]
  const { data: ats } = idsEmp.length ? await db.from('empresas').select('id,atribucion').in('id', idsEmp).then((r) => r, () => ({ data: null })) : { data: null }
  const atPorEmp = new Map(((ats || []) as Array<{ id: string; atribucion: Record<string, string> | null }>).map((e) => [e.id, e.atribucion || {}]))
  const empDeSus = new Map((suscripciones as unknown as Array<{ id: string; empresa_id: string }>).map((x) => [x.id, x.empresa_id]))
  const cobradoPorEmp = new Map<string, number>()
  for (const p of lista) { const e = empDeSus.get(p.suscripcion_id as string); if (e) cobradoPorEmp.set(e, (cobradoPorEmp.get(e) || 0) + Number(p.monto)) }
  const grupos = new Map<string, { campana: string; fuente: string; registros: number; pagaron: number; cobrado: number }>()
  for (const e of idsEmp) {
    const a = atPorEmp.get(e) || {}
    const campana = a.utm_campaign || (a.fbclid ? '(anuncio de Meta sin campaña)' : 'Directo u orgánico'), fuente = a.utm_source || (a.fbclid ? 'meta' : '—')
    const g = grupos.get(campana + fuente) || { campana, fuente, registros: 0, pagaron: 0, cobrado: 0 }
    g.registros++; const c = cobradoPorEmp.get(e) || 0; if (c > 0) g.pagaron++; g.cobrado = Math.round((g.cobrado + c) * 100) / 100
    grupos.set(campana + fuente, g)
  }
  return {
    total_empresas: suscripciones.length,
    nuevas_mes: suscripciones.filter((x) => x.created_at.slice(0, 7) === mes).length,
    por_estado: porEstado,
    registros,
    ingreso_mes: Math.round(delMes.reduce((t, p) => t + Number(p.monto), 0) * 100) / 100,
    ingreso_total: Math.round(lista.reduce((t, p) => t + Number(p.monto), 0) * 100) / 100,
    ingreso_por_forma: porForma,
    ultimos_pagos: lista.slice(0, 10).map((p) => ({ id: p.id as string, empresa: suscPorId.get(p.suscripcion_id as string) || '', concepto: p.concepto as string, monto: Number(p.monto), forma: p.forma as string, pagado_at: p.pagado_at as string })),
    proximos_cobros: proximos,
    origenes: [...grupos.values()].sort((x, y) => y.cobrado - x.cobrado || y.registros - x.registros),
  }
}

export async function editarPlan(id: string, cambios: Record<string, unknown>) {
  const { data, error } = await getServiceClient().from('planes_saas').update(cambios).eq('id', id).select('*').single()
  if (error) throw new Error('No se pudo guardar el plan.')
  return data
}

/** Cuántos usuarios activos tiene la empresa y cuántos permite su plan (null = sin tope; 321 y las instalaciones propias no tienen suscripción). */
export async function cupoDeUsuarios(empresaId: string): Promise<{ max: number | null; usados: number }> {
  const db = getServiceClient()
  const { count } = await db.from('agents').select('id', { count: 'exact', head: true }).eq('empresa_id', empresaId).eq('active', true)
  const { data: s } = await db.from('suscripciones').select('plan_id').eq('empresa_id', empresaId).neq('estado', 'cancelada').limit(1)
  if (!s?.[0]) return { max: null, usados: count || 0 }
  const { data: plan } = await db.from('planes_saas').select('usuarios_max').eq('id', s[0].plan_id).maybeSingle()
  return { max: plan?.usuarios_max == null ? null : Number(plan.usuarios_max), usados: count || 0 }
}

/** Cupo de leads del plan (el demo gratis trae un tope chico). null = sin tope. Devuelve el error en palabras del usuario si ya llegó. */
export async function errorPorCupoDeLeads(empresaId: string): Promise<string | null> {
  const db = getServiceClient()
  const { data: s } = await db.from('suscripciones').select('plan_id').eq('empresa_id', empresaId).neq('estado', 'cancelada').limit(1)
  if (!s?.[0]) return null
  const { data: plan } = await db.from('planes_saas').select('leads_max,nombre').eq('id', s[0].plan_id).maybeSingle()
  if (plan?.leads_max == null) return null
  const { count } = await db.from('leads').select('id', { count: 'exact', head: true }).eq('empresa_id', empresaId)
  if ((count || 0) >= Number(plan.leads_max)) return `Llegaste al tope de ${plan.leads_max} leads del plan ${plan.nombre}. Mejora tu plan en «Mi suscripción» para seguir cargando clientes.`
  return null
}

// ── Acciones manuales del superadmin de la plataforma sobre una empresa ──────────────────────────────────────────

export type AccionSoporte = 'entrar' | 'salir' | 'suspender' | 'reactivar' | 'regalar_dias' | 'marcar_pago'

/** Entrar/salir de una empresa y gestionar su suscripción a mano. Todo queda en `plataforma_auditoria`. Devuelve el nombre de la empresa. */
export async function accionDeSoporte(agente: { id: string; nombre: string }, p: { accion: AccionSoporte; empresaId: string; dias?: number }) {
  const db = getServiceClient()
  const { data: emp } = await db.from('empresas').select('id,nombre').eq('id', p.empresaId).maybeSingle()
  if (!emp) throw new Error('Esa empresa no existe.')
  const { data: ss } = await db.from('suscripciones').select('*').eq('empresa_id', p.empresaId).neq('estado', 'cancelada').limit(1)
  const s = ss?.[0] as (Suscripcion & { suspension_manual?: boolean }) | undefined
  const hoy = hoyISO()
  const ahora = new Date().toISOString()
  let detalle: Record<string, unknown> = {}

  if (p.accion === 'entrar' || p.accion === 'salir') { await auditar(p.empresaId, agente, p.accion); return { empresa: emp.nombre as string } }
  if (!s) throw new Error('Esa empresa no tiene una suscripción vigente.')

  if (p.accion === 'suspender') {
    await db.from('suscripciones').update({ estado: 'suspendida', suspension_manual: true, updated_at: ahora }).eq('id', s.id)
    await ponerCuenta(db, p.empresaId, 'suspendida')
  } else if (p.accion === 'reactivar') {
    await db.from('suscripciones').update({ suspension_manual: false, updated_at: ahora }).eq('id', s.id)
    const cuenta = estadoDeCuenta({ ...s, estado: s.estado === 'suspendida' ? 'activa' : s.estado }, hoy)
    const estado: EstadoSuscripcion = cuenta === 'suspendida' ? 'por_pagar' : cuenta === 'cancelada' ? 'cancelada' : cuenta === 'por_pagar' ? 'por_pagar' : 'activa'
    await db.from('suscripciones').update({ estado }).eq('id', s.id)
    // Reactivar una cuenta vencida le da su período de gracia desde hoy, no la deja en suspendida otra vez al instante.
    await ponerCuenta(db, p.empresaId, cuenta === 'suspendida' ? 'por_pagar' : cuenta)
  } else if (p.accion === 'regalar_dias') {
    const dias = Math.floor(Number(p.dias))
    if (!(dias >= 1 && dias <= 365)) throw new Error('Los días deben estar entre 1 y 365.')
    const base = s.proximo_cobro && diasEntre(hoy, s.proximo_cobro) > 0 ? s.proximo_cobro : hoy
    const nuevo = new Date(new Date(`${base}T12:00:00Z`).getTime() + dias * 86400e3).toISOString().slice(0, 10)
    await db.from('suscripciones').update({ estado: s.estado === 'pendiente' ? 'activa' : 'activa', proximo_cobro: nuevo, suspension_manual: false, inicio: s.inicio || hoy, updated_at: ahora }).eq('id', s.id)
    await ponerCuenta(db, p.empresaId, 'activa', nuevo)
    detalle = { dias, hasta: nuevo }
  } else if (p.accion === 'marcar_pago') {
    if (s.forma === 'paypal') throw new Error('Esta empresa paga con PayPal: el pago lo confirma PayPal solo.')
    let { data: pend } = await db.from('cobros').select('id').eq('suscripcion_id', s.id).in('estado', ['pendiente', 'por_verificar']).limit(1)
    if (!pend?.length) {
      const plan = (await db.from('planes_saas').select(COLUMNAS_PLAN).eq('id', s.plan_id).maybeSingle()).data
      if (!plan) throw new Error('El plan de esta empresa ya no existe.')
      const paso = await iniciarPago(db, s, { plan: normalizarPlan(plan as Record<string, unknown>), nombre: '', email: '' })
      if (paso.tipo === 'enlace') pend = [{ id: paso.cobroId }]
    }
    if (!pend?.length) throw new Error('No hay un cobro por confirmar.')
    await confirmarCobro(db, pend[0].id as string, { por: `${agente.nombre} (plataforma)` })
    await db.from('suscripciones').update({ suspension_manual: false }).eq('id', s.id)
    detalle = { cobro: pend[0].id }
  } else throw new Error('Acción no válida.')

  await auditar(p.empresaId, agente, p.accion, detalle)
  return { empresa: emp.nombre as string }
}

/** Registro de lo que el superadmin hizo dentro de una empresa (para mostrárselo a ella). */
export async function registroDeSoporte(empresaId: string, limite = 100) {
  const { data } = await getServiceClient().from('plataforma_auditoria').select('accion,agente_nombre,detalle,created_at').eq('empresa_id', empresaId).order('created_at', { ascending: false }).limit(limite)
  return data || []
}

// ── Extras por herramienta (Básico y Pro activan herramientas sueltas, de $3 a $35 al mes según su valor) ──────────────────────────────

export interface ExtraVista { codigo: string; nombre: string; descripcion: string; modulo: string; precio_mensual: number; estado: 'disponible' | 'pendiente' | 'activo' | 'vencido' | 'incluido'; proximo_cobro: string | null; cancelar_al_final: boolean }

/** Las herramientas sueltas que puede activar una empresa: solo planes de pago que no incluyen todo (Básico y Pro). */
export async function extrasDe(empresaId: string): Promise<{ puedeComprar: boolean; motivo: string; formas: FormaSuscripcion[]; extras: ExtraVista[] }> {
  const db = getServiceClient()
  const { data: s } = await db.from('suscripciones').select('plan_id,estado,precio').eq('empresa_id', empresaId).neq('estado', 'cancelada').limit(1)
  const plan = s?.[0] ? (await db.from('planes_saas').select('codigo,modulos').eq('id', s[0].plan_id).maybeSingle()).data : null
  const modulosPlan = ((plan?.modulos as string[]) || ['ventas'])
  const { data: cat } = await db.from('extras_saas').select('codigo,nombre,descripcion,modulo,precio_mensual').eq('publicado', true).order('orden')
  const { data: mios } = await db.from('empresa_extras').select('extra_codigo,estado,proximo_cobro,cancelar_al_final').eq('empresa_id', empresaId).neq('estado', 'cancelado')
  const porCodigo = new Map((mios || []).map((m) => [m.extra_codigo as string, m]))
  const extras: ExtraVista[] = (cat || []).map((e) => {
    const m = porCodigo.get(e.codigo as string)
    const estado: ExtraVista['estado'] = modulosPlan.includes(e.modulo as string) ? 'incluido' : m ? (m.estado as ExtraVista['estado']) : 'disponible'
    return { codigo: e.codigo as string, nombre: e.nombre as string, descripcion: e.descripcion as string, modulo: e.modulo as string, precio_mensual: Number(e.precio_mensual), estado, proximo_cobro: (m?.proximo_cobro as string | null) ?? null, cancelar_al_final: !!m?.cancelar_al_final }
  })
  const esDePago = !!plan && !!s?.[0] && Number(s[0].precio) > 0 && s[0].estado !== 'pendiente'
  const puedeComprar = esDePago && (plan!.codigo === 'BASICO' || plan!.codigo === 'PRO' || plan!.codigo === 'LEYENDA')
  const motivo = puedeComprar ? '' : !s?.[0] || !esDePago ? 'Las herramientas sueltas se activan desde un plan de pago. Empieza con el Básico y suma lo que necesites.' : 'Tu plan ya incluye las herramientas de estos módulos o se amplía con tu equipo.'
  return { puedeComprar, motivo, formas: await formasDisponibles(), extras }
}

/** Activar una herramienta: crea el cobro del primer mes. Se abre al confirmarse el pago (PayPhone o transferencia). */
export async function comprarExtra(empresaId: string, p: { codigo: string; forma: FormaSuscripcion }): Promise<PasoPago> {
  const db = getServiceClient()
  const info = await extrasDe(empresaId)
  if (!info.puedeComprar) throw new Error(info.motivo)
  if (!info.formas.includes(p.forma)) throw new Error('Esa forma de pago no está disponible todavía.')
  const ex = info.extras.find((e) => e.codigo === p.codigo)
  if (!ex) throw new Error('Esa herramienta no existe.')
  if (ex.estado === 'incluido') throw new Error('Tu plan ya incluye esa herramienta.')
  if (ex.estado === 'activo') throw new Error('Esa herramienta ya está activa.')
  const { data: s } = await db.from('suscripciones').select('id').eq('empresa_id', empresaId).neq('estado', 'cancelada').limit(1)
  const suscripcionId = s?.[0]?.id as string
  const ahora = new Date().toISOString()
  const { data: previo } = await db.from('empresa_extras').select('id').eq('empresa_id', empresaId).eq('extra_codigo', p.codigo).neq('estado', 'cancelado').maybeSingle()
  let id = previo?.id as string | undefined
  if (id) await db.from('empresa_extras').update({ forma: p.forma, precio: ex.precio_mensual, paypal_subscription_id: null, updated_at: ahora }).eq('id', id)
  else {
    const { data: n, error } = await db.from('empresa_extras').insert({ empresa_id: empresaId, extra_codigo: p.codigo, estado: 'pendiente', precio: ex.precio_mensual, forma: p.forma }).select('id').single()
    if (error || !n) throw new Error('No se pudo activar la herramienta.')
    id = n.id as string
  }
  if (p.forma === 'gratis') throw new Error('Elige cómo pagar la herramienta.')
  if (p.forma === 'paypal') return pasoPaypalDeExtra(db, { empresaExtraId: id!, empresaId, codigo: p.codigo, nombre: ex.nombre, precio: ex.precio_mensual })
  return cobroDeExtra(db, { empresaExtraId: id!, empresaId, suscripcionId, nombre: ex.nombre, codigo: p.codigo, precio: ex.precio_mensual, forma: p.forma })
}

/** PayPal: un plan mensual por herramienta y precio (se crea la primera vez); la suscripción lleva `custom_id = x:<id de la activación>`. */
async function pasoPaypalDeExtra(db: Cliente, p: { empresaExtraId: string; empresaId: string; codigo: string; nombre: string; precio: number }): Promise<PasoPago> {
  const { data: cat } = await db.from('extras_saas').select('paypal_planes').eq('codigo', p.codigo).maybeSingle()
  const pl = ((cat?.paypal_planes as Record<string, unknown>) || {}) as { producto?: string; mensual?: { id: string; precio: number } }
  let planId = pl.mensual && Math.abs(pl.mensual.precio - p.precio) < 0.005 ? pl.mensual.id : ''
  if (!planId) {
    const productoId = pl.producto || await crearProductoPaypal(`${EMPRESA.marca} · Herramienta ${p.nombre}`, `prod-extra-${p.codigo}`)
    planId = await crearPlanPaypal({ productoId, nombre: `Herramienta ${p.nombre}`, periodo: 'mensual', precio: p.precio, cuotaInicial: 0, idPeticion: `plan-extra-${p.codigo}-${p.precio}` })
    await db.from('extras_saas').update({ paypal_planes: { producto: productoId, mensual: { id: planId, precio: p.precio } } }).eq('codigo', p.codigo)
  }
  const { data: ag } = await db.from('agents').select('nombre,email').eq('empresa_id', p.empresaId).order('created_at').limit(1)
  const { id, aprobar } = await crearSuscripcionPaypal({
    planId, suscripcionId: `x:${p.empresaExtraId}`, nombre: (ag?.[0]?.nombre as string) || 'Cliente', email: (ag?.[0]?.email as string) || '', marca: EMPRESA.nombre,
    retorno: `${appUrl()}/api/publico/saas/paypal-retorno?e=${p.empresaExtraId}`, cancelar: `${appUrl()}/suscripcion?extra=${p.codigo}#herramientas`,
  })
  await db.from('empresa_extras').update({ paypal_subscription_id: id, updated_at: new Date().toISOString() }).eq('id', p.empresaExtraId)
  return { tipo: 'paypal', url: aprobar }
}

/** Vuelta desde PayPal tras aprobar una herramienta: se abre sin esperar el aviso (el aviso confirma después). */
export async function confirmarRetornoExtra(db: Cliente, empresaExtraId: string): Promise<'ok' | 'pendiente'> {
  const { data } = await db.from('empresa_extras').select('*').eq('id', empresaExtraId).maybeSingle()
  if (!data?.paypal_subscription_id) return 'pendiente'
  const est = await consultarSuscripcionPaypal(data.paypal_subscription_id as string).catch(() => null)
  if (est?.estado !== 'ACTIVE') return 'pendiente'
  if (data.estado === 'pendiente' || data.estado === 'vencido') {
    await db.from('empresa_extras').update({ estado: 'activo', proximo_cobro: est.proximoCobro || sumarPeriodo(hoyISO(), 'mensual'), updated_at: new Date().toISOString() }).eq('id', empresaExtraId)
    olvidarModulos(data.empresa_id as string)
    await avisarInstalacionExtra(data.empresa_id as string, data.extra_codigo as string, empresaExtraId)
  }
  return 'ok'
}

/** PayPal avisó un cobro automático de una herramienta. Idempotente por el id de la venta (índice único). Devuelve true si era de una herramienta. */
export async function registrarPagoPaypalExtra(db: Cliente, p: { suscripcionPaypalId: string; ventaId: string; monto: number }): Promise<boolean> {
  const { data } = await db.from('empresa_extras').select('*').eq('paypal_subscription_id', p.suscripcionPaypalId).maybeSingle()
  if (!data) return false
  const { data: s } = await db.from('suscripciones').select('id').eq('empresa_id', data.empresa_id).neq('estado', 'cancelada').limit(1)
  const { data: ex } = await db.from('extras_saas').select('nombre').eq('codigo', data.extra_codigo).maybeSingle()
  const { error } = await db.from('cobros').insert({
    linea: 'aiuda', tipo: 'suscripcion', concepto: `Herramienta ${ex?.nombre || data.extra_codigo} · mensual`, codigo_catalogo: data.extra_codigo, monto: redondear(p.monto),
    forma: 'paypal', estado: 'pagado', pagado_at: new Date().toISOString(), pasarela_id: p.ventaId, suscripcion_id: s?.[0]?.id || null, fuente: 'saas',
    token: randomBytes(9).toString('base64url'), referencia: 'PP' + randomBytes(6).toString('hex').toUpperCase(), detalle: { empresa_id: data.empresa_id, empresa_extra_id: data.id, extra: data.extra_codigo },
  })
  if (error) return true // la venta ya estaba registrada: no se extiende dos veces
  const est = await consultarSuscripcionPaypal(p.suscripcionPaypalId).catch(() => null)
  await db.from('empresa_extras').update({ estado: 'activo', proximo_cobro: est?.proximoCobro || sumarPeriodo(hoyISO(), 'mensual'), updated_at: new Date().toISOString() }).eq('id', data.id)
  olvidarModulos(data.empresa_id as string)
  await avisarInstalacionExtra(data.empresa_id as string, data.extra_codigo as string, data.id as string)
  await eventoCompra(db, data.empresa_id as string, Number(p.monto), `extra-${data.id}-${p.ventaId}`)
  return true
}

/** PayPal suspendió o canceló el cobro de una herramienta. Devuelve true si era de una herramienta. */
export async function paypalDejoDeCobrarExtra(db: Cliente, suscripcionPaypalId: string, nuevo: 'suspendida' | 'cancelada'): Promise<boolean> {
  const { data } = await db.from('empresa_extras').select('id,empresa_id,estado').eq('paypal_subscription_id', suscripcionPaypalId).maybeSingle()
  if (!data) return false
  // Cancelada: conserva lo ya pagado hasta el próximo cobro y la pasada diaria la cierra. Suspendida (falló el cobro): queda vencida.
  await db.from('empresa_extras').update(nuevo === 'cancelada' ? { cancelar_al_final: true, updated_at: new Date().toISOString() } : { estado: 'vencido', updated_at: new Date().toISOString() }).eq('id', data.id)
  olvidarModulos(data.empresa_id as string)
  return true
}

async function cobroDeExtra(db: Cliente, p: { empresaExtraId: string; empresaId: string; suscripcionId: string; nombre: string; codigo: string; precio: number; forma: 'payphone' | 'transferencia' }): Promise<PasoPago> {
  const { data: previos } = await db.from('cobros').select('*').eq('suscripcion_id', p.suscripcionId).in('estado', ['pendiente', 'por_verificar']).contains('detalle', { empresa_extra_id: p.empresaExtraId })
  const lista = (previos || []) as Cobro[]
  const verificando = lista.find((c) => c.estado === 'por_verificar')
  if (verificando) return { tipo: 'enlace', url: enlaceCobro(verificando), cobroId: verificando.id }
  const igual = lista.find((c) => c.estado === 'pendiente' && c.forma === p.forma && Math.abs(Number(c.monto) - p.precio) < 0.005)
  if (igual) return { tipo: 'enlace', url: enlaceCobro(igual), cobroId: igual.id }
  const viejos = lista.filter((c) => c.estado === 'pendiente')
  if (viejos.length) await db.from('cobros').update({ estado: 'cancelado' }).in('id', viejos.map((c) => c.id))
  const cobro = await crearCobro(db, {
    linea: 'aiuda', tipo: 'suscripcion', concepto: `Herramienta ${p.nombre} · mensual`, monto: redondear(p.precio), forma: p.forma, codigoCatalogo: p.codigo,
    suscripcionId: p.suscripcionId, fuente: 'saas', detalle: { empresa_id: p.empresaId, empresa_extra_id: p.empresaExtraId, extra: p.codigo },
  }, { creadoPor: 'sistema' })
  return { tipo: 'enlace', url: enlaceCobro(cobro), cobroId: cobro.id }
}

/** Algunas herramientas sueltas se instalan a mano con la Meta de la empresa (agente de redes): al activarse, Dirección recibe el aviso. */
async function avisarInstalacionExtra(empresaId: string, codigo: string, extraId: string) {
  if (codigo !== 'AGENTE_REDES') return
  await notificar({ nivel: 'importante', departamento: 'ventas', clave: `instalar-${codigo}-${extraId}`, titulo: 'Instalar agente de redes (activado)', detalle: `Empresa ${empresaId} activó el agente de redes. Instalarlo a mano con su Meta (conexión en Configuración → Mi conexión con Meta).` }).catch(() => undefined)
}

/** Un pago de herramienta confirmado: la activa un mes más (a tiempo se suma al período vigente). Lo llama confirmarCobro. */
export async function registrarPagoExtra(db: Cliente, c: Pick<Cobro, 'monto' | 'concepto'> & { detalle?: unknown }) {
  const idExtra = (c.detalle as { empresa_extra_id?: string } | null)?.empresa_extra_id
  if (!idExtra) return false
  const { data } = await db.from('empresa_extras').select('*').eq('id', idExtra).maybeSingle()
  if (!data) return false
  const hoy = hoyISO()
  const base = data.proximo_cobro && diasEntre(hoy, data.proximo_cobro as string) > 0 ? (data.proximo_cobro as string) : hoy
  const nuevo = sumarPeriodo(base, 'mensual')
  await db.from('empresa_extras').update({ estado: 'activo', proximo_cobro: nuevo, updated_at: new Date().toISOString() }).eq('id', idExtra)
  olvidarModulos(data.empresa_id as string)
  await avisarInstalacionExtra(data.empresa_id as string, data.extra_codigo as string, idExtra)
  await eventoCompra(db, data.empresa_id as string, Number(c.monto), `extra-${idExtra}-${nuevo}`)
  return true
}

/** Quitar una herramienta suelta: sigue activa hasta que termine lo ya pagado y no se vuelve a cobrar. */
export async function quitarExtra(empresaId: string, codigo: string) {
  const db = getServiceClient()
  const { data } = await db.from('empresa_extras').select('id,estado,paypal_subscription_id').eq('empresa_id', empresaId).eq('extra_codigo', codigo).neq('estado', 'cancelado').maybeSingle()
  if (!data) throw new Error('Esa herramienta no está activa.')
  if (data.paypal_subscription_id && !(await cancelarSuscripcionPaypal(data.paypal_subscription_id as string, 'Herramienta quitada por la empresa'))) throw new Error('No se pudo cancelar en PayPal. Intenta de nuevo o cancélala desde tu cuenta de PayPal.')
  if (data.estado === 'pendiente') await db.from('empresa_extras').update({ estado: 'cancelado', updated_at: new Date().toISOString() }).eq('id', data.id)
  else await db.from('empresa_extras').update({ cancelar_al_final: true, updated_at: new Date().toISOString() }).eq('id', data.id)
  olvidarModulos(empresaId)
  return { ok: true }
}

/** Pasada diaria de herramientas: cobro del mes que viene (7 días antes), vencidas sin pago y bajas pedidas. */
export async function pasadaDeExtras(db: Cliente = getServiceClient()) {
  const hoy = hoyISO()
  const res = { cobros: 0, vencidas: 0, canceladas: 0 }
  const { data } = await db.from('empresa_extras').select('*').eq('estado', 'activo').limit(3000)
  for (const x of data || []) {
    try {
      const prox = x.proximo_cobro as string | null
      if (!prox) continue
      const falta = diasEntre(hoy, prox)
      if (x.cancelar_al_final) { if (falta <= 0) { await db.from('empresa_extras').update({ estado: 'cancelado', updated_at: new Date().toISOString() }).eq('id', x.id); olvidarModulos(x.empresa_id as string); res.canceladas++ } continue }
      if (falta <= -DIAS_GRACIA) { await db.from('empresa_extras').update({ estado: 'vencido', updated_at: new Date().toISOString() }).eq('id', x.id); olvidarModulos(x.empresa_id as string); res.vencidas++; continue }
      if (falta <= DIAS_AVISO && x.forma !== 'paypal') {
        const { data: s } = await db.from('suscripciones').select('id').eq('empresa_id', x.empresa_id).neq('estado', 'cancelada').limit(1)
        const { data: ex } = await db.from('extras_saas').select('nombre').eq('codigo', x.extra_codigo).maybeSingle()
        if (s?.[0]) { await cobroDeExtra(db, { empresaExtraId: x.id as string, empresaId: x.empresa_id as string, suscripcionId: s[0].id as string, nombre: (ex?.nombre as string) || x.extra_codigo as string, codigo: x.extra_codigo as string, precio: Number(x.precio), forma: x.forma as 'payphone' | 'transferencia' }); res.cobros++ }
      }
    } catch (e) { console.error('[extras] pasada', x.id, e) }
  }
  return res
}

// ── Agente de WhatsApp por empresa (Leyenda): instalación única de $120 con SU número y SU Meta ──────────────────────────────────────
export const PRECIO_INSTALACION_WHATSAPP = 120

export interface EstadoWhatsapp { puede: boolean; motivo: string; precio: number; formas: FormaSuscripcion[]; solicitud: { numero: string; nombre_negocio: string; phone_number_id: string; waba_id: string; tiene_token: boolean; estado: string } | null }

export async function estadoWhatsapp(empresaId: string): Promise<EstadoWhatsapp> {
  const db = getServiceClient()
  const modulos = await modulosDe(empresaId).catch(() => [] as string[] | null)
  const incluido = modulos === null            // instalación propia: viene incluido y lo instala el equipo
  const puede = !incluido && !!modulos?.includes('agente')
  const { data } = await db.from('empresa_whatsapp').select('numero,nombre_negocio,phone_number_id,waba_id,token_cifrado,estado').eq('empresa_id', empresaId).maybeSingle()
  const formas = (await formasDisponibles()).filter((f) => f === 'payphone' || f === 'transferencia')
  return {
    puede, precio: PRECIO_INSTALACION_WHATSAPP, formas,
    motivo: incluido ? 'El agente de WhatsApp viene incluido en tu sistema: lo instala nuestro equipo contigo.' : puede ? '' : 'El agente de WhatsApp se agrega desde el plan Leyenda.',
    solicitud: data ? { numero: data.numero as string, nombre_negocio: data.nombre_negocio as string, phone_number_id: data.phone_number_id as string, waba_id: data.waba_id as string, tiene_token: !!data.token_cifrado, estado: data.estado as string } : null,
  }
}

/** Guarda la solicitud (con los datos de SU Meta, el token cifrado) y devuelve el pago de la instalación. */
export async function solicitarWhatsapp(empresaId: string, d: { numero: string; nombre_negocio: string; phone_number_id?: string; waba_id?: string; token?: string; forma: FormaSuscripcion }): Promise<PasoPago | { tipo: 'pagada' }> {
  const info = await estadoWhatsapp(empresaId)
  if (!info.puede) throw new Error(info.motivo)
  const numero = String(d.numero || '').replace(/\D/g, '')
  if (numero.length < 9 || numero.length > 15) throw new Error('Escribe tu WhatsApp con código de país y sin espacios, por ejemplo 593985663057.')
  const nombre = String(d.nombre_negocio || '').trim().slice(0, 120)
  if (nombre.length < 2) throw new Error('Escribe el nombre de tu negocio como lo verán tus clientes.')
  const token = String(d.token || '').trim()
  if (token && (token.length < 30 || /\s/.test(token))) throw new Error('Ese token no parece válido. Cópialo completo, sin espacios.')
  const db = getServiceClient()
  const { data: previa } = await db.from('empresa_whatsapp').select('id,estado,token_cifrado').eq('empresa_id', empresaId).maybeSingle()
  const cambios: Record<string, unknown> = {
    empresa_id: empresaId, numero, nombre_negocio: nombre, phone_number_id: String(d.phone_number_id || '').replace(/\D/g, ''), waba_id: String(d.waba_id || '').replace(/\D/g, ''),
    updated_at: new Date().toISOString(), estado: previa?.estado || 'por_pagar',
    ...(token ? { token_cifrado: cifrar(token) } : previa?.token_cifrado ? {} : {}),
  }
  const { data: fila, error } = await db.from('empresa_whatsapp').upsert(cambios, { onConflict: 'empresa_id' }).select('id,estado').single()
  if (error || !fila) throw new Error('No se pudo guardar la solicitud.')
  if (fila.estado !== 'por_pagar') return { tipo: 'pagada' }   // ya pagada: solo se actualizaron los datos
  if (d.forma !== 'payphone' && d.forma !== 'transferencia') throw new Error('Elige cómo pagar la instalación.')
  if (!info.formas.includes(d.forma)) throw new Error('Esa forma de pago no está disponible todavía.')
  const { data: s } = await db.from('suscripciones').select('id').eq('empresa_id', empresaId).neq('estado', 'cancelada').limit(1)
  const suscripcionId = s?.[0]?.id as string | undefined
  if (!suscripcionId) throw new Error('Tu cuenta no tiene suscripción activa.')
  const { data: previos } = await db.from('cobros').select('*').eq('suscripcion_id', suscripcionId).in('estado', ['pendiente', 'por_verificar']).contains('detalle', { whatsapp_empresa_id: fila.id })
  const lista = (previos || []) as Cobro[]
  const verificando = lista.find((c) => c.estado === 'por_verificar')
  if (verificando) return { tipo: 'enlace', url: enlaceCobro(verificando), cobroId: verificando.id }
  const igual = lista.find((c) => c.estado === 'pendiente' && c.forma === d.forma)
  if (igual) return { tipo: 'enlace', url: enlaceCobro(igual), cobroId: igual.id }
  const viejos = lista.filter((c) => c.estado === 'pendiente')
  if (viejos.length) await db.from('cobros').update({ estado: 'cancelado' }).in('id', viejos.map((c) => c.id))
  const cobro = await crearCobro(db, {
    linea: 'aiuda', tipo: 'suscripcion', concepto: 'Instalación del agente de WhatsApp (pago único)', monto: PRECIO_INSTALACION_WHATSAPP, forma: d.forma, codigoCatalogo: 'WHATSAPP_INSTALACION',
    suscripcionId, fuente: 'saas', detalle: { empresa_id: empresaId, whatsapp_empresa_id: fila.id },
  }, { creadoPor: 'sistema' })
  await db.from('empresa_whatsapp').update({ cobro_id: cobro.id }).eq('id', fila.id)
  return { tipo: 'enlace', url: enlaceCobro(cobro), cobroId: cobro.id }
}

/** Se confirmó el pago de la instalación: queda «pagada» y se avisa a Dirección para que el equipo la instale. Lo llama confirmarCobro. */
export async function registrarPagoWhatsapp(db: Cliente, c: Pick<Cobro, 'monto'> & { detalle?: unknown }): Promise<boolean> {
  const id = (c.detalle as { whatsapp_empresa_id?: string } | null)?.whatsapp_empresa_id
  if (!id) return false
  const { data } = await db.from('empresa_whatsapp').select('empresa_id,numero,nombre_negocio,estado').eq('id', id).maybeSingle()
  if (!data) return false
  if (data.estado === 'por_pagar') await db.from('empresa_whatsapp').update({ estado: 'pagada', updated_at: new Date().toISOString() }).eq('id', id)
  await notificar({ nivel: 'importante', departamento: 'ventas', clave: `wa-instalar-${id}`, titulo: 'Instalar agente de WhatsApp (pagado)', detalle: `Empresa ${data.empresa_id} · ${data.nombre_negocio} · ${data.numero}. Datos en Dirección → Planes. Instalar con su número y su Meta.` })
  await eventoCompra(db, data.empresa_id as string, Number(c.monto), `whatsapp-${id}`)
  return true
}
