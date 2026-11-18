// Un reel para varias cuentas (Byron, 2026-11-17: «poder seleccionar varias cuentas a las que subir el contenido»).
// La cuenta PRINCIPAL da la marca al reel (su voz, su marca de agua, sus reglas). Las demás (`parametros.cuentas_extra`) reciben una COPIA cuando la principal
// sale: una publicación nueva, con el mismo video y texto, por la cuenta y la marca de cada una. Antes de crearla se aplica el mismo control de marca de
// siempre (`puedeSalirPor`): un reel que dice «321» no sale por la cuenta de otra marca; se omite y queda dicho por qué (docs/43-marcas.md).
// Los colaboradores de Instagram siguen siendo del post de la cuenta principal. Se llama desde el publicador y desde las acciones de contenido-ia.
import { idCuentaValido } from './etiquetas'
import { registrarEvento } from './eventos'
import { fichaPorCuenta, puedeSalirPor, reglasDe, type FichaMarca } from './marcas'

export const MAX_CUENTAS_EXTRA = 5

/** Lista limpia de cuentas de Instagram: solo ids válidos, sin repetir y sin la cuenta principal. */
export function limpiarCuentasExtra(valor: unknown, principal?: string | null): string[] {
  if (!Array.isArray(valor)) return []
  const out: string[] = []
  for (const x of valor) {
    const id = String(x ?? '').trim()
    if (idCuentaValido(id) && id !== principal && !out.includes(id)) out.push(id)
    if (out.length >= MAX_CUENTAS_EXTRA) break
  }
  return out
}

/** Activa o quita una cuenta de la lista de adicionales (la pantalla). Nunca agrega la principal ni pasa del máximo. */
export function alternarCuentaExtra(actuales: string[], ig: string, principal?: string | null): string[] {
  if (actuales.includes(ig)) return actuales.filter((x) => x !== ig)
  return limpiarCuentasExtra([...actuales, ig], principal)
}

type Pieza = { id: string; caption?: string | null; parametros?: Record<string, any> | null; generacion?: Record<string, any> | null; plataformas?: string[] | null; empresa_id?: string | null; [k: string]: unknown }
export type Destino = { ig_id: string; pagina_id?: string; ficha: FichaMarca }
export type CopiaOmitida = { ig_id: string; nombre?: string; motivo: string }

/** A qué cuentas adicionales puede salir ESTA pieza y a cuáles no (con el motivo). */
export function planCopias(pieza: Pieza, fichas: FichaMarca[]): { crear: Destino[]; omitidas: CopiaOmitida[] } {
  const p = pieza.parametros || {}
  if (p.copia_de) return { crear: [], omitidas: [] }                 // una copia no genera copias de sí misma
  const crear: Destino[] = [], omitidas: CopiaOmitida[] = []
  for (const ig of limpiarCuentasExtra(p.cuentas_extra, p.cuenta_ig)) {
    const ficha = fichaPorCuenta(fichas, ig)
    if (!ficha) { omitidas.push({ ig_id: ig, motivo: 'Esa cuenta no tiene su ficha de marca en la Biblioteca.' }); continue }
    const motivo = puedeSalirPor(pieza as never, ficha)
    if (motivo) omitidas.push({ ig_id: ig, nombre: ficha.nombre, motivo })
    else crear.push({ ig_id: ig, pagina_id: ficha.contenido.redes?.pagina_id || undefined, ficha })
  }
  return { crear, omitidas }
}

/** La publicación nueva para una cuenta adicional. Sale en la próxima vuelta del publicador. */
export function filaCopia(pieza: Pieza, destino: Destino, ahora: string): Record<string, unknown> {
  const { id, created_at: _c, updated_at: _u, resultado: _r, error_mensaje: _e, intentos: _i, regla_id: _g, parametros, ...resto } = pieza as Record<string, any>
  const par = { ...(parametros || {}) }
  for (const k of ['cuentas_extra', 'colaboradores', 'publicar_al_terminar', 'copias']) delete par[k]   // los colaboradores y las copias son de la principal
  par.cuenta_ig = destino.ig_id
  if (destino.pagina_id) par.pagina_id = destino.pagina_id; else delete par.pagina_id
  par.marca_id = destino.ficha.id
  par.reglas_marca = reglasDe(destino.ficha)
  par.copia_de = id
  const plataformas = destino.pagina_id && (pieza.plataformas || []).includes('facebook') ? ['instagram', 'facebook'] : ['instagram']
  return { ...resto, estado: 'pendiente', intentos: 0, fecha_programada: ahora, plataformas, parametros: par, aprobado_at: ahora }
}

type Fila = { id: string; parametros?: Record<string, any> | null }
/**
 * Crea las copias de una pieza ya publicada. Idempotente: si una copia ya existe no se repite. Nunca lanza: devuelve lo que pasó.
 * `db` debe ser el cliente de servicio (publicador) o el de la sesión; la fila copia lleva la empresa de la pieza.
 */
export async function propagarACuentasExtra(db: any, pieza: Pieza, fichas: FichaMarca[], actor: { id?: string | null; nombre?: string } = { nombre: 'publicador' }) {
  const vacio = { creadas: [] as { ig_id: string; id?: string }[], omitidas: [] as CopiaOmitida[] }
  try {
    const plan = planCopias(pieza, fichas)
    if (!plan.crear.length && !plan.omitidas.length) return vacio
    const { data: existentes } = await db.from('publicaciones_programadas').select('id,parametros').eq('parametros->>copia_de', pieza.id)
    const ya = new Set(((existentes || []) as Fila[]).map((e) => String(e.parametros?.cuenta_ig || '')))
    const ahora = new Date().toISOString()
    const nuevas = plan.crear.filter((d) => !ya.has(d.ig_id))
    let creadas: { ig_id: string; id?: string }[] = []
    if (nuevas.length) {
      const { data, error } = await db.from('publicaciones_programadas').insert(nuevas.map((d) => filaCopia(pieza, d, ahora))).select()
      if (error) throw error
      creadas = ((data || []) as Fila[]).map((f) => ({ ig_id: String(f.parametros?.cuenta_ig || ''), id: f.id }))
    }
    // Lo que pasó queda en la pieza (se ve en su ficha) y en su historial.
    const previas = (Array.isArray(pieza.parametros?.copias) ? pieza.parametros!.copias : []) as { ig_id: string }[]
    const registro = [
      ...previas.filter((c) => !creadas.some((n) => n.ig_id === c.ig_id) && !plan.omitidas.some((o) => o.ig_id === c.ig_id)),
      ...creadas.map((c) => ({ ig_id: c.ig_id, estado: 'creada', id: c.id, at: ahora })),
      ...plan.omitidas.map((o) => ({ ig_id: o.ig_id, nombre: o.nombre, estado: 'omitida', motivo: o.motivo, at: ahora })),
    ]
    await db.from('publicaciones_programadas').update({ parametros: { ...(pieza.parametros || {}), copias: registro }, updated_at: ahora }).eq('id', pieza.id)
    for (const c of creadas) await registrarEvento(db, pieza.id, 'copia', { estado: 'creada', cuenta_ig: c.ig_id, copia_id: c.id }, { ...actor, empresa_id: pieza.empresa_id })
    for (const o of plan.omitidas) await registrarEvento(db, pieza.id, 'copia', { estado: 'omitida', cuenta_ig: o.ig_id, motivo: o.motivo }, { ...actor, empresa_id: pieza.empresa_id })
    return { creadas, omitidas: plan.omitidas }
  } catch (e) {
    console.error('[CuentasExtra]', e instanceof Error ? e.message : e)
    return vacio
  }
}
