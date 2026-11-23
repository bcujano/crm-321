// Botón «Generar» de «Líneas y ofertas» (dirección general 2026-11-22 (3)): manda N piezas de una línea (o de una oferta) a la fábrica por
// el MISMO camino de encargos de la producción continua (parametrosBase, contextoMarca, textoLinea, prepararParaFabrica y filaPieza): no es
// una fábrica aparte. Las piezas llegan a «por aprobar» como siempre.
//   · Con una oferta aprobada, la pieza es «captar» y pide SU palabra (recurso_id + palabra_asignada).
//   · Una oferta sin aprobar, o una línea sin ofertas aprobadas, no pide palabra: la pieza sale para Guardar.
import { prepararParaFabrica } from '@/lib/marketing/fabrica'
import { registrarEventos } from '@/lib/marketing/eventos'
import { contextoMarca, filaPieza, parametrosBase, textoLinea, TOPE_COLA, type Marca, type TipoTurno } from '@/lib/marketing/produccion-continua'
import { lineasYOfertas } from '@/lib/marketing/lineas-ofertas'
import type { Intencion } from '@/lib/marketing/intencion'
import type { Recurso } from '@/lib/marketing/recursos'

type Db = { from: (t: string) => any }
export const MAX_GENERAR = 10
export const TIPOS_GENERAR: TipoTurno[] = ['reel', 'carrusel', 'historia']

/** `material`: tema pedido con su información y fuentes (p. ej. lo que dice un video); la fábrica lo cuenta con la voz del estilo, sin copiarlo. */
export interface PedidoGenerar { linea_id?: string; recurso_id?: string; tipo: TipoTurno; cantidad: number; material?: string }
export const MAX_MATERIAL = 6000

/** Bloque del encargo con el material pedido: cada pieza toma UNA idea distinta y solo los datos que el material trae con su fuente. */
export function textoMaterial(material: string | undefined, i: number, n: number): string {
  const m = String(material || '').trim().slice(0, MAX_MATERIAL)
  if (!m) return ''
  return [`TEMA PEDIDO (pieza ${i + 1} de ${n}): usa este material como fuente. Toma UNA idea distinta de las otras piezas del lote (la número ${i + 1} si el material trae ideas numeradas).`,
    'Cuéntala con la voz de tu estilo, NO copies frases ni la estructura del original. Cada cifra o dato que uses va con su fuente tal como viene aquí (en la pieza o en su texto); un dato que no esté en el material no se usa.',
    m].join('\n')
}
export interface ResultadoGenerar { creadas: { id: string; tipo: string; estilo: string; palabra: string | null }[]; aviso: string | null }

/** Las ofertas que rotan en las piezas pedidas: la oferta elegida, o las aprobadas de la línea. */
export function ofertasParaGenerar(ofertas: Recurso[], recursoId?: string): { lista: Recurso[]; captar: boolean } {
  if (recursoId) { const o = ofertas.find((x) => x.id === recursoId); return { lista: o ? [o] : [], captar: o?.estado === 'aprobado' } }
  const activas = ofertas.filter((o) => o.estado === 'aprobado')
  return { lista: activas, captar: activas.length > 0 }
}

export async function generarDesdeLinea(db: Db, pedido: PedidoGenerar, quien: { id: string; nombre?: string }): Promise<ResultadoGenerar | { error: string }> {
  if (!['reel', 'carrusel', 'historia'].includes(pedido.tipo)) return { error: 'Elige reel, carrusel o historia' }
  const n = Math.max(1, Math.min(MAX_GENERAR, Math.round(Number(pedido.cantidad) || 1)))
  const matriz = await lineasYOfertas(db)
  const deMarca = matriz.find((mm) => mm.lineas.some((l) => l.id === pedido.linea_id || l.ofertas.some((o) => o.id === pedido.recurso_id)))
  const linea = deMarca?.lineas.find((l) => l.id === pedido.linea_id || l.ofertas.some((o) => o.id === pedido.recurso_id))
  if (!deMarca || !linea) return { error: 'No encuentro esa línea u oferta en la matriz' }
  if (linea.estado === 'archivada') return { error: 'Esa línea está archivada' }
  const { data: fm } = await db.from('estudio_biblioteca').select('id,nombre,empresa_id,contenido').eq('id', deMarca.marca_id).maybeSingle()
  const m = fm as Marca | null
  if (!m?.contenido?.produccion || !m.contenido.redes?.ig_id) return { error: `${deMarca.marca} no tiene su ficha de producción completa (cuenta y pilares)` }
  const { count: enCola } = await db.from('publicaciones_programadas').select('id', { count: 'exact', head: true }).eq('estado', 'por_generar')
  const cupo = Math.max(0, TOPE_COLA - (enCola || 0))
  if (!cupo) return { error: `Ya hay ${enCola} piezas esperando en la cola de la PC (tope ${TOPE_COLA}). Espera a que avance.` }
  // Estilos aprobados de ese tipo que la marca ya usa en sus turnos (la misma rotación de la producción continua)
  const { data: est } = await db.from('estudio_biblioteca').select('contenido').eq('tipo', 'estilo').eq('contenido->>estado', 'aprobado')
  const aprobados = new Set(((est || []) as { contenido: { id_estilo?: string } }[]).map((e) => e.contenido.id_estilo).filter(Boolean))
  const tipoTurno = pedido.tipo === 'historia' ? ['historia', 'carrusel'] : [pedido.tipo]
  const estilos = [...new Set(m.contenido.produccion.turnos.filter((t) => tipoTurno.includes(t.tipo)).flatMap((t) => t.estilos))].filter((e) => aprobados.has(e))
  if (!estilos.length) return { error: `${m.nombre} no tiene estilos aprobados de ${pedido.tipo} en sus turnos` }

  const { lista, captar } = ofertasParaGenerar(linea.ofertas, pedido.recurso_id)
  if (pedido.recurso_id && !lista.length) return { error: 'Esa oferta no es de esta línea' }
  const intencion: Intencion = captar ? 'captar' : 'guardar'
  const filas: Record<string, unknown>[] = [], errores: string[] = []
  const cuantas = Math.min(n, cupo)
  for (let i = 0; i < cuantas; i++) {
    const oferta = lista.length ? lista[i % lista.length] : undefined
    const estilo = estilos[i % estilos.length]
    const palabra = captar && oferta ? oferta.palabra : null
    const ln = { id: linea.clave, nombre: linea.nombre, publico: linea.publico || '', regalo: oferta?.nombre || linea.ofertas[0]?.nombre || '', palabras: palabra ? [palabra] : [], encuesta: linea.encuesta || undefined, activa: !!palabra }
    const mm: Marca = { ...m, contenido: { ...m.contenido, produccion: { ...m.contenido.produccion, palabras_clave: palabra ? [{ palabra, destino: `${linea.nombre}: ${oferta!.nombre}` }] : [] } } }
    const tema = [`ENCARGO DESDE «LÍNEAS Y OFERTAS» (lo pidió ${quien.nombre || 'el equipo'}): una pieza nueva y concreta para la línea «${linea.nombre}». Elige tú la situación y el ángulo con la voz del estilo.`,
      textoMaterial(pedido.material, i, cuantas),
      textoLinea(ln),
      pedido.tipo === 'historia' && linea.encuesta ? `ENCUESTA DE ESTA HISTORIA: ${linea.encuesta}` : '',
      !captar ? (pedido.recurso_id ? 'La oferta todavía no está aprobada: esta pieza NO pide palabra clave.' : 'La línea no tiene ofertas aprobadas: esta pieza NO pide palabra clave.') : '',
      contextoMarca(mm, undefined, [], intencion)].filter(Boolean).join('\n')
    const p: Record<string, unknown> = { ...parametrosBase(mm, pedido.tipo, estilo, 'lineas', intencion), tema, linea_negocio: linea.clave,
      ...(palabra ? { palabra_asignada: palabra, recurso_id: oferta!.id } : {}) }
    const err = await prepararParaFabrica(db, p, { marca_agua: { marca_id: m.id, modo: 'texto', cada: 5 } })
    if (err) { errores.push(err); continue }
    filas.push(filaPieza(m, pedido.tipo, new Date(), p))
  }
  if (!filas.length) return { error: errores[0] || 'No se pudo encargar ninguna pieza' }
  const { data: ins, error } = await db.from('publicaciones_programadas').insert(filas).select('id,tipo,parametros')
  if (error) return { error: error.message }
  const creadas = ((ins || []) as { id: string; tipo: string; parametros: { estilo?: string; palabra_asignada?: string } }[])
    .map((c) => ({ id: c.id, tipo: c.tipo, estilo: c.parametros.estilo || '', palabra: c.parametros.palabra_asignada || null }))
  await registrarEventos(db, creadas.map((c) => ({ pieza_id: c.id, tipo: 'creada' as const, actor_id: quien.id, actor: quien.nombre || null, detalle: { herramienta: 'lineas', linea: linea.clave, palabra: c.palabra, estilo: c.estilo, tipo: c.tipo } })))
  const aviso = [cuantas < n ? `Solo entraron ${cuantas} de ${n}: la cola de la PC está cerca del tope.` : '', errores.length ? `${errores.length} no se encargaron: ${errores[0]}` : '',
    !captar ? 'Salen para Guardar, sin palabra: no hay oferta aprobada.' : ''].filter(Boolean).join(' ') || null
  return { creadas, aviso }
}
