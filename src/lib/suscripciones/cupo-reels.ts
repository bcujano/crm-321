// CUPO MENSUAL DE REELS EN LA NUBE (Byron, 2026-12-13: «un cupo mensual de reels por plan en Leyenda, para que ningún cliente te dispare el gasto»).
// Una empresa cliente hace sus reels en la nube con SUS APIs (el costo de IA es suyo), pero el cómputo de armar el video y guardarlo es de la plataforma:
// por eso cada plan tiene un tope al mes (planes_saas.cupo_reels_mes; 0 = ninguno, null = sin tope). Función pura de decisión + lectura del uso.
import { getServiceClient } from '@/lib/supabase'

export interface Cupo { cupo: number | null; usados: number; quedan: number | null }

/** ¿Puede pedir otro reel? Lo dice con palabras de usuario. */
export function decidirCupo(cupo: number | null | undefined, usados: number): { ok: true } | { ok: false; error: string } {
  if (cupo == null) return { ok: true }
  if (cupo <= 0) return { ok: false, error: 'Tu plan no incluye reels en la nube. Con el plan Leyenda tienes un cupo cada mes; con Empresas los haces en tu propia PC sin tope.' }
  if (usados >= cupo) return { ok: false, error: `Ya usaste los ${cupo} reels de este mes en la nube. El cupo se renueva el día 1. Si necesitas más, activa el paquete de reels extra en Mi suscripción → Herramientas sueltas; con el plan Empresas los haces en tu PC sin tope.` }
  return { ok: true }
}

export const inicioDeMes = (d = new Date()) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1)).toISOString()

export async function cupoDe(empresaId: string): Promise<Cupo> {
  const db = getServiceClient()
  const { data: s } = await db.from('suscripciones').select('plan_id').eq('empresa_id', empresaId).neq('estado', 'cancelada').limit(1)
  const plan = s?.[0] ? (await db.from('planes_saas').select('cupo_reels_mes').eq('id', s[0].plan_id).maybeSingle()).data : null
  const base = plan ? (plan.cupo_reels_mes as number | null) : 0
  // Los paquetes de reels extra activos (herramientas sueltas con reels_extra > 0) suman al cupo del plan.
  const { data: mios } = base == null ? { data: [] } : await db.from('empresa_extras').select('extra_codigo').eq('empresa_id', empresaId).eq('estado', 'activo')
  const codigos = (mios || []).map((m) => m.extra_codigo as string)
  const { data: paquetes } = codigos.length ? await db.from('extras_saas').select('reels_extra').in('codigo', codigos).gt('reels_extra', 0) : { data: [] }
  const extra = (paquetes || []).reduce((n, p) => n + Number(p.reels_extra || 0), 0)
  const cupo = base == null ? null : base + extra
  const { count } = await db.from('publicaciones_programadas').select('id', { count: 'exact', head: true }).eq('empresa_id', empresaId).eq('tipo', 'reel').neq('estado', 'cancelado').gte('created_at', inicioDeMes())
  const usados = count || 0
  return { cupo, usados, quedan: cupo == null ? null : Math.max(0, cupo - usados) }
}

/** Antes de crear un reel de una empresa cliente: revisa el cupo y que tenga APIs conectadas. Devuelve el error para mostrar o null. */
export async function revisarPedidoEnNube(empresaId: string, nuevos = 1): Promise<string | null> {
  const { hayAlguna, llavesDe } = await import('@/lib/ia-llaves')
  if (!hayAlguna(await llavesDe(empresaId))) return 'Conecta tu API de IA en Configuración → Mis APIs de IA para hacer reels en la nube.'
  const c = await cupoDe(empresaId)
  const d = decidirCupo(c.cupo, c.usados + nuevos - 1)
  return d.ok ? null : d.error
}
