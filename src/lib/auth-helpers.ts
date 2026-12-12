import { getServiceClient } from '@/lib/supabase'
import { bloqueadaPorPago, consumirDemo, modulosDe, rutaSinCuenta } from '@/lib/suscripciones/cuenta'
import { demoPermite, EMPRESA_DEMO_ID, herramientaDemo, moduloDeRuta, puedeUsarRuta, TOPE_DEMO, usaLlaveDePlataforma } from '@/lib/suscripciones/reglas'
import { empresaActiva } from '@/lib/suscripciones/soporte'

export interface Agent {
  id: string
  auth_user_id: string | null
  nombre: string
  email: string
  role: 'superadmin' | 'admin' | 'agent'
  active: boolean
  created_at: string
  telefono: string | null
  avatar_url: string | null
  bio: string | null
  /** Acceso por sistema: INMO y Academy son sistemas separados dentro del mismo CRM. */
  acceso_inmo?: boolean
  acceso_academy?: boolean
  academy_rol?: 'admin' | 'asesor' | 'facilitador' | null
  /** Empresa a la que pertenece (existe desde la migración 060 (multiempresa)). */
  empresa_id?: string | null
  /** Estado de pago de su empresa (suscripción): lo agrega /api/auth/me. */
  cuenta_estado?: 'activa' | 'por_pagar' | 'suspendida' | 'cancelada'
  /** Módulos que incluye el plan de su empresa. null o ausente = sin límites (321 e instalaciones propias). Lo agrega /api/auth/me. */
  modulos?: string[] | null
  /** Esta llamada se sirve en modo demo (lectura de un módulo que el plan no incluye): los handlers que gasten recursos de la plataforma deben negarse. */
  demo?: boolean
  /** Visitante del demo público: explora la empresa de demostración sin pagar y sin escribir. Lo agrega /api/auth/me. */
  demo_visita?: boolean
  /** Solo el superadmin de la plataforma: trabaja dentro de esta empresa cliente (soporte); su empresa propia queda en `empresa_propia_id`. */
  viendo_empresa?: boolean
  empresa_propia_id?: string | null
}

export interface AuthContext {
  agent: Agent
  isAdmin: boolean
}

export async function verifyAuth(request: Request): Promise<AuthContext | null> {
  const authHeader = request.headers.get('authorization')
  if (!authHeader?.startsWith('Bearer ')) return null

  const token = authHeader.slice(7)
  const db = getServiceClient()

  const { data: { user }, error } = await db.auth.getUser(token)
  if (error || !user) return null

  const { data: agent } = await db
    .from('agents')
    .select('*')
    .eq('auth_user_id', user.id)
    .single()

  if (!agent || !agent.active) return null
  // Quien solo tiene acceso a Academy no entra a las rutas de 321 INMO (Academy usa verifyAcademyAuth).
  if (agent.acceso_inmo === false && agent.role !== 'superadmin') return null
  // Empresa cliente suspendida o cancelada por falta de pago: solo ve su suscripción (lib/suscripciones/cuenta.ts).
  if (agent.role !== 'superadmin' && await bloqueadaPorPago(agent.empresa_id, new URL(request.url).pathname)) return null

  let demoActivo = false
  // Módulos del plan: una empresa cliente solo llama a las rutas de los módulos que contrató (Pro abre Mercado y Operación, etc.).
  if (agent.role !== 'superadmin' && agent.empresa_id === EMPRESA_DEMO_ID) {
    // Visitante del demo público (un lead que explora antes de pagar): solo LEE, con los datos ficticios de la demo. Nada de lo que escribe, genera o gasta
    // recursos de la plataforma sale de aquí, y las consultas de datos oficiales tienen su tope de 5 por herramienta y por visitante.
    const ruta = new URL(request.url).pathname
    if (request.method !== 'GET' && request.method !== 'HEAD') return null
    const m = moduloDeRuta(ruta)
    if (m === 'plataforma' || (m !== null && !demoPermite(request.method, ruta))) return null
    const herramienta = herramientaDemo(ruta)
    if (herramienta && !(await consumirDemo(EMPRESA_DEMO_ID, `${agent.id}/${herramienta}`, ruta + new URL(request.url).search, TOPE_DEMO))) return null
    demoActivo = true
  } else if (agent.role !== 'superadmin') {
    const ruta = new URL(request.url).pathname
    if (usaLlaveDePlataforma(request.method, ruta)) return null   // aún usa las llaves de la plataforma: no se le abre a una empresa cliente
    if (!rutaSinCuenta(ruta) && !puedeUsarRuta(await modulosDe(agent.empresa_id), ruta)) {
      // Módulo cerrado: solo se dejan pasar las lecturas seguras del demo; cualquier otra cosa se corta aquí.
      if (!demoPermite(request.method, ruta)) return null
      // Las consultas de datos oficiales tienen cupo: 5 por herramienta, y repetir la misma no gasta otra.
      const herramienta = herramientaDemo(ruta)
      if (herramienta && !(await consumirDemo(agent.empresa_id, herramienta, ruta + new URL(request.url).search, TOPE_DEMO))) return null
      demoActivo = true
    }
  }

  // Soporte: el superadmin de la plataforma puede trabajar «como» una empresa cliente (cabecera x-empresa-activa; queda auditado).
  const enEmpresa = agent.role === 'superadmin' ? await empresaActiva(request, agent) : null
  const yo = enEmpresa ? { ...agent, empresa_propia_id: agent.empresa_id, empresa_id: enEmpresa, viendo_empresa: true } : demoActivo ? { ...agent, demo: true, empresa_propia_id: agent.empresa_id, empresa_id: EMPRESA_DEMO_ID } : agent

  return {
    agent: yo as Agent,
    isAdmin: agent.role === 'superadmin' || agent.role === 'admin',
  }
}
