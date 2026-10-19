// Regalos de los ebooks: lectura de un regalo desde la base (usada por las rutas públicas). Solo servidor.
import { getServiceClient } from '@/lib/supabase'
import type { LibroFila, Regalo } from './tipos'

export const ID_LIBRO = /^[0-9a-f-]{36}$/i

export async function cargarRegalo(libroId: string, regaloId: string): Promise<{ libro: Pick<LibroFila, 'id' | 'titulo' | 'brief'>; regalo: Regalo } | null> {
  if (!ID_LIBRO.test(libroId) || !/^[a-z0-9-]{4,40}$/.test(regaloId)) return null
  const { data } = await getServiceClient().from('ebook_libros').select('id,titulo,brief,extras').eq('id', libroId).maybeSingle()
  const regalo = ((data?.extras as LibroFila['extras'] | undefined)?.pro?.regalos || []).find((r) => r.id === regaloId)
  return data && regalo ? { libro: { id: data.id, titulo: data.titulo, brief: data.brief }, regalo } : null
}
