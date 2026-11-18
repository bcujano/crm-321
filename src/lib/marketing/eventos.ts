// Historial de cada pieza de contenido (2026-10-30, trazabilidad): una fila por paso en `publicaciones_eventos` (sql/092).
// Un solo lugar para escribirlo desde el CRM; el estudio de la PC escribe los suyos (postpro-321/motor/estudio_local.py).
// Nunca rompe la acción que lo llama: si la tabla aún no existe o la base no responde, el paso se omite.
export type TipoEvento =
  | 'creada' | 'generando' | 'entregada' | 'error' | 'rehacer' | 'aprobada' | 'programada' | 'publicando' | 'publicada'
  | 'error_publicacion' | 'cancelada' | 'etiquetada' | 'editada' | 'portada' | 'anuncio' | 'copia'

interface Insertable { from: (t: string) => { insert: (f: unknown) => PromiseLike<{ error: unknown }> } }

// `empresa_id`: solo con el cliente de servicio (publicador), que no la pone solo; con clienteDe(auth) la pone el cliente.
export async function registrarEvento(db: unknown, piezaId: string, tipo: TipoEvento, detalle: Record<string, unknown> = {}, actor: { id?: string | null; nombre?: string; empresa_id?: string | null } = {}) {
  try {
    await (db as Insertable).from('publicaciones_eventos').insert({ pieza_id: piezaId, tipo, detalle, actor_id: actor.id || null, actor: actor.nombre || null,
      ...(actor.empresa_id ? { empresa_id: actor.empresa_id } : {}) })
  } catch { /* el historial nunca frena la acción */ }
}

/** Para varias piezas creadas a la vez (una serie): una sola escritura (disco limitado, regla H). */
export async function registrarEventos(db: unknown, filas: { pieza_id: string; tipo: TipoEvento; detalle?: Record<string, unknown>; actor_id?: string | null; actor?: string | null }[]) {
  if (!filas.length) return
  try {
    await (db as Insertable).from('publicaciones_eventos').insert(filas.map((f) => ({ detalle: {}, actor_id: null, actor: null, ...f })))
  } catch { /* idem */ }
}

/** Nombre corto y legible de cada paso, para la línea de tiempo de la ficha. */
export const NOMBRE_EVENTO: Record<TipoEvento, string> = {
  creada: 'Encargada', generando: 'Empezó a hacerse', entregada: 'Lista (pasó la revisión)', error: 'Falló al hacerse', rehacer: 'Pediste rehacerla',
  aprobada: 'Aprobada', programada: 'Programada', publicando: 'Subiéndose', publicada: 'Publicada', error_publicacion: 'Falló al publicar',
  cancelada: 'Cancelada', etiquetada: 'Etiqueta o cuenta', editada: 'Texto o fecha editados', portada: 'Portada elegida', anuncio: 'Pasó a anuncio', copia: 'Copia en otra cuenta',
}
