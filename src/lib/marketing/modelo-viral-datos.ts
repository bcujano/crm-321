// Datos y guardado del modelo de viralidad (lib/marketing/modelo-viral.ts). Lee metricas_piezas (lo real de Meta) con su pieza del CRM
// (estilo, motor, duración, palabra clave, criterios de clip) y guarda el modelo en estudio_estado (clave «modelo_viral»): sin tabla nueva.
import { fichasDeMarca } from '@/lib/marketing/marcas'
import { entrenarTodo, predecir, type FilaEntreno, type ModeloViral, type Objetivo, type PiezaModelo, OBJETIVOS } from '@/lib/marketing/modelo-viral'

type Db = { from: (t: string) => any }
export const CLAVE_MODELO = 'modelo_viral'

interface Pieza { id: string; tipo: string; caption?: string | null; fecha_programada?: string | null; parametros?: Record<string, any> | null; generacion?: Record<string, any> | null }

/** Lo que el modelo sabe de una pieza del CRM antes de publicarla. `fecha`: la de publicación o, si no salió, la programada. */
export function piezaModelo(p: Pieza, extra: { cuenta?: string; fecha?: string; texto?: string | null } = {}): PiezaModelo {
  const par = p.parametros || {}, est = p.generacion?.estudio || {}
  return {
    cuenta: extra.cuenta || par.cuenta_ig || process.env.META_INSTAGRAM_USER_ID || '',
    tipo: p.tipo === 'post' ? 'imagen' : p.tipo,
    estilo: par.estilo || null,
    motor: par.motor_imagen || (par.origen === 'clip' ? 'clipping' : par.origen === 'yapping' ? 'yapping' : par.origen) || null,
    fecha: extra.fecha || p.fecha_programada || new Date().toISOString(),
    segundos: typeof est.segundos === 'number' ? est.segundos : Number(est.segundos) || (par.clip ? Number(par.clip.fin) - Number(par.clip.inicio) : null) || null,
    texto: extra.texto ?? p.caption ?? null,
    palabra_clave: par.palabra_clave || null,
    criterios: Array.isArray(par.clip?.criterios) ? par.clip.criterios : undefined,
  }
}

async function todas(db: Db, tabla: string, select: string, filtro: (q: any) => any = (q) => q) {
  const out: any[] = []
  for (let o = 0; ; o += 1000) {
    const { data, error } = await filtro(db.from(tabla).select(select)).range(o, o + 999)
    if (error) throw new Error(error.message)
    out.push(...(data || []))
    if (!data || data.length < 1000) break
  }
  return out
}

/** Piezas publicadas con su resultado real (sin historias: duran 24 h y se miden distinto). */
export async function filasEntreno(db: Db): Promise<FilaEntreno[]> {
  const m = await todas(db, 'metricas_piezas', 'media_id,cuenta_ig,tipo,pieza_id,publicado_at,texto,alcance,compartidos,guardados,seg_promedio,salto_pct', (q) => q.neq('tipo', 'historia'))
  const ids = [...new Set(m.map((x) => x.pieza_id).filter(Boolean))] as string[]
  const piezas = new Map<string, Pieza>()
  for (let i = 0; i < ids.length; i += 150) {
    const { data } = await db.from('publicaciones_programadas').select('id,tipo,caption,fecha_programada,parametros,generacion').in('id', ids.slice(i, i + 150))
    for (const p of (data || []) as Pieza[]) piezas.set(p.id, p)
  }
  return m.filter((x) => x.publicado_at && x.alcance != null).map((x) => {
    const p: Pieza = piezas.get(x.pieza_id) || { id: x.media_id, tipo: x.tipo, parametros: {}, generacion: {} }
    const pm = piezaModelo({ ...p, tipo: x.tipo }, { cuenta: x.cuenta_ig, fecha: x.publicado_at, texto: x.texto ?? p.caption })
    return { ...pm, id: x.media_id, alcance: x.alcance, compartidos: x.compartidos, guardados: x.guardados, seg_promedio: x.seg_promedio != null ? Number(x.seg_promedio) : null,
      salto_pct: x.salto_pct != null ? Number(x.salto_pct) : null }
  })
}

export async function reentrenar(db: Db, ahora = new Date()): Promise<ModeloViral> {
  const cuentas = Object.fromEntries((await fichasDeMarca(db)).map((m) => [m.contenido.redes!.ig_id!, m.nombre]))
  const modelo = entrenarTodo(await filasEntreno(db), ahora, cuentas)
  const { error } = await db.from('estudio_estado').upsert({ clave: CLAVE_MODELO, valor: modelo, updated_at: ahora.toISOString() }, { onConflict: 'clave' })
  if (error) throw new Error(error.message)
  return modelo
}

export async function modeloGuardado(db: Db): Promise<ModeloViral | null> {
  const { data } = await db.from('estudio_estado').select('valor').eq('clave', CLAVE_MODELO).maybeSingle()
  return (data?.valor as ModeloViral) || null
}

/** Las predicciones de una pieza del CRM para todos los objetivos que apliquen. */
export function prediccionesDe(m: ModeloViral, p: Pieza) {
  const pm = piezaModelo(p)
  return OBJETIVOS.map((o) => predecir(m, pm, o.id as Objetivo)).filter(Boolean)
}
