// Decisiones de Byron (Dirección → Decisiones; Byron, 2026-11-22: «me estoy haciendo bolas con todas las sesiones… necesito hablar solo
// contigo», regla 12 de CLAUDE.md). Un solo lugar con lo que Byron tiene que decidir o hacer: cada sesión registra su «Para dirección»
// aquí (ruta interna /api/direccion/decisiones/registrar) además de en su HANDOFF, y Byron contesta Sí / No / Después desde el celular.
// Se guarda en `estudio_estado`, una fila por decisión con la clave «decision:N» (tabla que ya existe: funciona sin migración).
type Db = { from: (t: string) => any }

export const URGENCIAS = ['hoy', 'decidir', 'sin_apuro'] as const
export type Urgencia = typeof URGENCIAS[number]
export const ESTADOS_DECISION = ['pendiente', 'si', 'no', 'despues', 'hecho'] as const
export type EstadoDecision = typeof ESTADOS_DECISION[number]
export const NOMBRE_URGENCIA: Record<Urgencia, string> = { hoy: 'Hoy', decidir: 'Decidir', sin_apuro: 'Sin apuro' }
export const NOMBRE_ESTADO: Record<EstadoDecision, string> = { pendiente: 'Pendiente', si: 'Sí', no: 'No', despues: 'Después', hecho: 'Hecho' }
export const PREFIJO = 'decision:'
export const MAX_PALABRAS_TITULO = 6

export interface Decision {
  numero: number; titulo: string; contexto: string | null; urgencia: Urgencia; recomendacion: string | null
  sesion: string | null; handoff: string | null; estado: EstadoDecision
  respuesta: string | null; nota: string | null; respondio: string | null
  creada: string; actualizada: string; respondida: string | null
}

/** Ya resuelta: se tacha y baja. «Después» no está resuelta: queda abierta, debajo de las pendientes. */
export const resuelta = (d: Pick<Decision, 'estado'>) => d.estado === 'si' || d.estado === 'no' || d.estado === 'hecho'
const RANGO: Record<Urgencia, number> = { hoy: 0, decidir: 1, sin_apuro: 2 }

/** Orden de la pantalla: pendientes por urgencia (lo nuevo arriba), después «Después», al final lo resuelto (lo último resuelto primero). */
export function ordenar(ds: Decision[]): Decision[] {
  const grupo = (d: Decision) => (resuelta(d) ? 2 : d.estado === 'despues' ? 1 : 0)
  return [...ds].sort((a, b) => grupo(a) - grupo(b)
    || (grupo(a) === 2 ? String(b.respondida || b.actualizada).localeCompare(String(a.respondida || a.actualizada)) : RANGO[a.urgencia] - RANGO[b.urgencia] || b.numero - a.numero))
}

/** Conteo de las tarjetas: solo lo que sigue pendiente, por urgencia. */
export function conteo(ds: Decision[]): Record<Urgencia, number> {
  const c = { hoy: 0, decidir: 0, sin_apuro: 0 }
  for (const d of ds) if (d.estado === 'pendiente') c[d.urgencia]++
  return c
}

const texto = (x: unknown, max: number) => (typeof x === 'string' ? x.replace(/\s+/g, ' ').trim().slice(0, max) : '') || null
const palabras = (t: string) => t.split(/\s+/).filter(Boolean).length

/** Valida y normaliza una decisión nueva. Devuelve el error para quien la registra (corto y claro) o la decisión lista. */
export function validarNueva(x: Record<string, unknown>): { error: string } | Omit<Decision, 'numero' | 'creada' | 'actualizada'> & { numero?: number } {
  const titulo = texto(x.titulo, 80)
  if (!titulo) return { error: 'Falta el título' }
  if (palabras(titulo) > MAX_PALABRAS_TITULO) return { error: `El título tiene ${palabras(titulo)} palabras: máximo ${MAX_PALABRAS_TITULO}. Lo demás va en «contexto».` }
  const urgencia = String(x.urgencia || 'decidir') as Urgencia
  if (!URGENCIAS.includes(urgencia)) return { error: 'La urgencia es hoy, decidir o sin_apuro' }
  const n = Number(x.numero)
  return {
    ...(Number.isInteger(n) && n > 0 ? { numero: n } : {}),
    titulo, contexto: texto(x.contexto, 160), urgencia, recomendacion: texto(x.recomendacion, 60),
    sesion: texto(x.sesion, 80), handoff: texto(x.handoff, 120), estado: 'pendiente', respuesta: null, nota: null, respondio: null, respondida: null,
  }
}

export async function listarDecisiones(db: Db): Promise<{ decisiones: Decision[]; error: string | null }> {
  try {
    const { data, error } = await db.from('estudio_estado').select('clave,valor,updated_at').like('clave', `${PREFIJO}%`).limit(1000)
    if (error) return { decisiones: [], error: error.message }
    const ds = ((data || []) as { clave: string; valor: Decision }[]).map((r) => ({ ...r.valor, numero: Number(r.clave.slice(PREFIJO.length)) })).filter((d) => d.numero > 0 && d.titulo)
    return { decisiones: ordenar(ds), error: null }
  } catch (e) { return { decisiones: [], error: (e as Error).message } }
}

/** Registra una decisión (o la reemplaza si trae su número). Sin número toma el siguiente libre. */
export async function registrarDecision(db: Db, x: Record<string, unknown>, ahora = new Date().toISOString()): Promise<{ error: string } | { numero: number; nueva: boolean }> {
  const v = validarNueva(x)
  if ('error' in v) return v
  const { decisiones, error } = await listarDecisiones(db)
  if (error) return { error }
  const previa = v.numero ? decisiones.find((d) => d.numero === v.numero) : undefined
  // Una sesión que vuelve a mandar el mismo título pendiente no lo duplica
  const igual = !v.numero ? decisiones.find((d) => !resuelta(d) && d.titulo.toLowerCase() === v.titulo.toLowerCase()) : undefined
  const numero = v.numero || igual?.numero || Math.max(0, ...decisiones.map((d) => d.numero)) + 1
  const base = previa || igual
  const valor: Decision = { ...v, numero, creada: base?.creada || ahora, actualizada: ahora,
    ...(base ? { estado: base.estado, respuesta: base.respuesta, nota: base.nota, respondio: base.respondio, respondida: base.respondida } : {}) }
  const { error: e } = await db.from('estudio_estado').upsert({ clave: `${PREFIJO}${numero}`, valor, updated_at: ahora }, { onConflict: 'clave' })
  return e ? { error: e.message } : { numero, nueva: !base }
}

/** Respuesta de Byron: Sí, No, Después o Hecho, con una nota corta opcional. Volver a «pendiente» deshace la respuesta. */
export async function responderDecision(db: Db, numero: number, estado: EstadoDecision, nota: unknown, quien: string, ahora = new Date().toISOString()): Promise<{ error: string } | { ok: true }> {
  if (!ESTADOS_DECISION.includes(estado)) return { error: 'Respuesta no válida' }
  const { data, error } = await db.from('estudio_estado').select('valor').eq('clave', `${PREFIJO}${numero}`).maybeSingle()
  if (error || !data) return { error: error?.message || 'No encuentro esa decisión' }
  const previa = data.valor as Decision
  const n = texto(nota, 200)
  const valor: Decision = { ...previa, numero, estado, nota: n ?? previa.nota, actualizada: ahora,
    respuesta: estado === 'pendiente' ? null : NOMBRE_ESTADO[estado], respondio: estado === 'pendiente' ? null : quien, respondida: estado === 'pendiente' ? null : ahora }
  const { error: e } = await db.from('estudio_estado').update({ valor, updated_at: ahora }).eq('clave', `${PREFIJO}${numero}`)
  return e ? { error: e.message } : { ok: true }
}
