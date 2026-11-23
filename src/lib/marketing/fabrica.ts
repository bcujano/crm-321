// Pedido a las fábricas (estudio de reels y Fábrica de carruseles, en la PC de la empresa). Un solo lugar (Byron, 2026-10-30: «quiero que
// las herramientas de marketing, contenido, anuncios, etc. puedan usar las fábricas»): el encargo directo, las programaciones y el plan del
// mes completan aquí lo que la fábrica necesita. Devuelve el error para mostrar al usuario, o null si la pieza puede ir a la cola.
import { listarEntregables } from '@/lib/entregables'
import { aplicarMarca, type Linea } from '@/lib/marketing/marcas'
import { generarCodigo, tipoDeParametros } from '@/lib/marketing/atribucion'
import { destinoDe, permitidaEn } from '@/lib/marketing/destino-referencia'
import { entregableDeRecurso, listarRecursos, palabrasParaPieza } from '@/lib/marketing/recursos'

export const MOTORES_FABRICA = ['hyperframes', 'remotion', 'carrusel']
export const esDeFabrica = (p: { motor_imagen?: unknown }) => MOTORES_FABRICA.includes(String(p.motor_imagen || ''))

// Cliente de la base (clienteDe o de servicio): solo lo que se usa aquí
type Db = { from: (t: string) => any }   // el cliente de Supabase tipado por tabla no cabe en una firma corta; se usa solo select

export async function prepararParaFabrica(db: Db, parametros: Record<string, unknown>,
  op: { marca_agua?: { marca_id?: string; modo?: string; cada?: number }; sin_marca_agua?: boolean; linea?: Linea } = {}): Promise<string | null> {
  if (esDeFabrica(parametros)) {
    // Lo que la pieza puede prometer con su palabra clave: solo entregables reales (el agente elige uno; nunca inventa un regalo)
    parametros.entregables = (await listarEntregables(db as never)).slice(0, 40)
    // Byron (2026-10-26): «todos dicen CASA». Cada pieza lleva su propia palabra clave y sus propios dibujos (no repite los de su estilo).
    // La PC los vuelve a leer al tomar la pieza (estudio_local.py): una programación creada hace semanas no queda con la lista vieja.
    const { data: otros } = await db.from('publicaciones_programadas').select('palabra:parametros->>palabra_clave,estilo:parametros->>estilo,dibujos:generacion->estudio->dibujos')
      .neq('estado', 'cancelado').order('created_at', { ascending: false }).limit(300)
    const filas = (otros || []) as { palabra?: string | null; estilo?: string | null; dibujos?: string[] | null }[]
    parametros.palabras_usadas = [...new Set(filas.map((o) => o.palabra?.toUpperCase()).filter(Boolean))].slice(0, 200)
    if (typeof parametros.estilo === 'string') parametros.motivos_usados = filas.filter((o) => o.estilo === parametros.estilo).flatMap((o) => (Array.isArray(o.dibujos) ? o.dibujos : [])).slice(0, 40)
  }
  // Marca (2026-10-31): cuenta, página, marca de agua, reglas y entregables salen de la misma ficha (lib/marketing/marcas.ts). Las piezas de
  // las fábricas tienen que decir su cuenta o su marca; las del motor anterior (fichas del CRM) salen por la cuenta principal de la empresa.
  const ma = op.marca_agua
  if (!esDeFabrica(parametros) && !parametros.cuenta_ig && !ma?.marca_id && process.env.META_INSTAGRAM_USER_ID) parametros.cuenta_ig = process.env.META_INSTAGRAM_USER_ID
  const errMarca = await aplicarMarca(db, parametros, { marca_id: ma?.marca_id, modo: ma?.modo, cada: ma?.cada, sin_marca_agua: op.sin_marca_agua || (!!ma && !ma.marca_id), linea: op.linea })
  if (errMarca) return errMarca
  // Catálogo de recursos (SQL 114): la fábrica no inventa la palabra. Con un recurso elegido, la pieza pide ESA palabra y entrega ese
  // recurso; si no, una de las palabras aprobadas de su marca (la del destino que toque). La revisión del motor rechaza cualquier otra.
  if (esDeFabrica(parametros)) {
    const recursos = await listarRecursos(db, { soloAprobados: true })
    const elegido = parametros.recurso_id ? recursos.find((r) => r.id === parametros.recurso_id) : undefined
    if (parametros.recurso_id && !elegido) return 'Ese recurso no está aprobado en el catálogo (Marketing → Recursos)'
    if (elegido && elegido.marcas.length && !elegido.marcas.includes(String(parametros.marca_id))) return `La palabra ${elegido.palabra} no es de esta marca: elige un recurso de su marca`
    const captar = !parametros.intencion || parametros.intencion === 'captar'
    if (elegido && !captar) return `Esta pieza es para ${String(parametros.intencion)}: no lleva palabra clave. Quita el recurso o hazla para Captar.`
    // Control fijo (orden 2 de dirección, 2026-11-23): una palabra asignada que no es de una oferta aprobada se quita
    if (parametros.palabra_asignada && !palabrasParaPieza(recursos, { ...parametros, recurso_id: undefined })) delete parametros.palabra_asignada
    const palabras = palabrasParaPieza(recursos, parametros)
    if (palabras) parametros.palabras_permitidas = palabras.map((x) => ({ palabra: x.palabra, destino: x.destino }))
    // Sin ninguna oferta aprobada que pueda pedir, la pieza no inventa palabra: pasa a Guardar (una oferta sin aprobar sale sin palabra)
    else if (captar) {
      delete parametros.palabras_permitidas; parametros.intencion = 'guardar'; parametros.sin_oferta_aprobada = true
      if (parametros.estrategia && typeof parametros.estrategia === 'object') parametros.estrategia = { ...(parametros.estrategia as object), llamada: 'guardar' }
    }
    if (elegido) {
      parametros.palabra_clave = elegido.palabra
      const e = entregableDeRecurso(elegido, Array.isArray(parametros.entregables) ? parametros.entregables as never : [])
      if (e) parametros.entregable = e
    }
  }
  // Código de la pieza (atribución, 2026-11-02): corto y estable; viaja en el enlace y en el mensaje de WhatsApp para saber qué lead trajo.
  if (!parametros.codigo_pieza) {
    const { data: usados } = await db.from('publicaciones_programadas').select('c:parametros->>codigo_pieza').not('parametros->>codigo_pieza', 'is', null).limit(5000)
    parametros.codigo_pieza = generarCodigo(tipoDeParametros(parametros), ((usados || []) as { c?: string | null }[]).map((u) => u.c || '').filter(Boolean))
  }
  // Solo estilos aprobados, y del tipo correcto (tabla única: estudio_biblioteca, tipo «estilo»)
  if (typeof parametros.estilo === 'string' && parametros.estilo) {
    const { data: est } = await db.from('estudio_biblioteca').select('contenido').eq('tipo', 'estilo').eq('contenido->>id_estilo', parametros.estilo).maybeSingle()
    const ce = (est?.contenido || {}) as { estado?: string; kit?: string; cuentas?: string[] }
    if (ce.estado !== 'aprobado') return 'Ese estilo todavía no está aprobado'
    if ((ce.kit === 'carrusel') !== (parametros.motor_imagen === 'carrusel')) return ce.kit === 'carrusel' ? 'Ese es un estilo de carrusel, no de reel' : 'Ese es un estilo de reel, no de carrusel'
    // Byron decide en qué cuentas se usa cada estilo (2026-11-19): fuera de ellas, no sale
    if (permitidaEn(ce.cuentas, parametros.marca_id as string) === false) return `Ese estilo lo elegiste solo para ${await nombresDe(db, ce.cuentas!)}: elige otro estilo o agrega esta cuenta en la configuración del estilo`
  }
  // Y en qué cuentas aporta cada referencia (Biblioteca → Referencias): la referencia adjunta o el guardado que la pieza recrea
  const ids = [...new Set([...(Array.isArray(parametros.adjuntos) ? (parametros.adjuntos as { clave?: string }[]).map((a) => a?.clave) : []), parametros.guardado_id]
    .filter((x): x is string => typeof x === 'string' && /^[0-9a-f-]{36}$/i.test(x)))]
  if (ids.length) {
    const { data: refs } = await db.from('estudio_biblioteca').select('nombre,contenido').in('id', ids).eq('tipo', 'archivo')
    for (const r of (refs || []) as { nombre: string; contenido: unknown }[]) {
      const d = destinoDe(r.contenido)
      if (permitidaEn(d?.cuentas, parametros.marca_id as string) === false) return `La referencia «${r.nombre.slice(0, 60)}» la elegiste solo para ${await nombresDe(db, d!.cuentas)}: quítala o agrega esta cuenta en su tarjeta`
    }
  }
  return null
}

async function nombresDe(db: Db, ids: string[]): Promise<string> {
  const { data } = await db.from('estudio_biblioteca').select('id,nombre').in('id', ids)
  return ((data || []) as { nombre: string }[]).map((m) => m.nombre).join(', ') || 'otras cuentas'
}
