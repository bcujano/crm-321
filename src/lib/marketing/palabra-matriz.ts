// Control fijo de palabras (orden 2 de dirección, 2026-11-23; Byron: «palabras clave → pieza → recurso/regalo, coherentes, sin cruces»).
// Una pieza solo puede pedir comentar una palabra que es oferta APROBADA de su marca en «Líneas y ofertas» (marketing_recursos). Ni palabras
// viejas, ni de otra marca, ni inventadas. Se controla al crear (lib/marketing/fabrica.ts) y antes de aprobar y publicar (aquí).
// Lo ya publicado no se toca: la respuesta a comentarios contesta con el privado de cada pieza.
import { listarRecursos, normalPalabra, type Recurso } from '@/lib/marketing/recursos'

type Db = { from: (t: string) => any }
type Pieza = { parametros?: unknown; caption?: string | null }

/** El control de aprobar y publicar se enciende junto con la limpieza de la cola, cuando dirección dé el «sí» al conteo (2026-11-23).
 *  Encendido antes, frenaría de golpe las piezas ya aprobadas con palabras fuera de la matriz. Al crear, el control ya está activo (fabrica.ts). */
export const CONTROL_PALABRA_ACTIVO = false

/** Motivo por el que la pieza no puede aprobarse ni publicarse por su palabra, o null. `aprobados`: ofertas aprobadas (todas las marcas). */
export function motivoPalabraCon(aprobados: Recurso[], pieza: Pieza, activo = CONTROL_PALABRA_ACTIVO): string | null {
  if (!activo) return null
  const par = (pieza.parametros || {}) as { palabra_clave?: unknown; marca_id?: unknown; campana?: unknown }
  const palabra = normalPalabra(par.palabra_clave)
  // Una campaña (Black Friday) trae sus propias palabras, privado y entregable, y la lleva su sesión dueña: no entra en este control
  if (!palabra || par.campana) return null
  const marca = par.marca_id ? String(par.marca_id) : ''
  const r = aprobados.find((x) => x.estado === 'aprobado' && x.palabra === palabra)
  if (!r) return `Esta pieza pide comentar «${palabra}», que no es una oferta aprobada en Líneas y ofertas. Rehazla con una oferta aprobada de su marca, o sin palabra.`
  if (marca && r.marcas.length && !r.marcas.includes(marca)) return `Esta pieza pide comentar «${palabra}», que es oferta de otra marca. Rehazla con una oferta de su marca, o sin palabra.`
  return null
}

/** Lo mismo leyendo las ofertas aprobadas de la base. */
export async function motivoPalabra(db: Db, pieza: Pieza, aprobados?: Recurso[]): Promise<string | null> {
  if (!CONTROL_PALABRA_ACTIVO) return null
  return motivoPalabraCon(aprobados || await listarRecursos(db, { soloAprobados: true }), pieza)
}
