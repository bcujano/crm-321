// Pedido a las fábricas (estudio de reels y Fábrica de carruseles, en la PC de la empresa). Un solo lugar (Byron, 2026-10-30: «quiero que
// las herramientas de marketing, contenido, anuncios, etc. puedan usar las fábricas»): el encargo directo, las programaciones y el plan del
// mes completan aquí lo que la fábrica necesita. Devuelve el error para mostrar al usuario, o null si la pieza puede ir a la cola.
import { entregablesDeMarca, listarEntregables } from '@/lib/entregables'

export const MOTORES_FABRICA = ['hyperframes', 'remotion', 'carrusel']
export const esDeFabrica = (p: { motor_imagen?: unknown }) => MOTORES_FABRICA.includes(String(p.motor_imagen || ''))

// Cliente de la base (clienteDe o de servicio): solo lo que se usa aquí
type Db = { from: (t: string) => any }   // el cliente de Supabase tipado por tabla no cabe en una firma corta; se usa solo select

export async function prepararParaFabrica(db: Db, parametros: Record<string, unknown>,
  op: { marca_agua?: { marca_id?: string; modo?: string; cada?: number }; sin_marca_agua?: boolean } = {}): Promise<string | null> {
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
  // Marca de agua (Byron, 2026-10-26): el texto y el logo salen de la marca guardada en la Biblioteca, nunca del navegador
  const ma = op.marca_agua
  if (ma?.marca_id && ['texto', 'logo', 'ambos'].includes(String(ma.modo))) {
    const { data: m } = await db.from('estudio_biblioteca').select('nombre,contenido').eq('id', ma.marca_id).eq('tipo', 'marca').maybeSingle()
    const c = (m?.contenido || {}) as { cuenta?: string; logo_url?: string }
    if (!m || (!c.cuenta && !c.logo_url)) return 'Esa marca no tiene cuenta ni logo para la marca de agua'
    if (parametros.motor_imagen === 'carrusel') parametros.cuenta_nombre = m.nombre   // la marca del carrusel
    parametros.marca_agua = { marca: m.nombre, modo: ma.modo, texto: c.cuenta || '', logo_url: c.logo_url || '', cada: Math.min(20, Math.max(3, Number(ma.cada) || 5)), opacidad: 0.55 }
    if (op.sin_marca_agua && parametros.motor_imagen === 'carrusel') delete parametros.marca_agua   // la marca sigue siendo la del carrusel
  }
  // Cada marca con su WhatsApp (2026-10-30): una pieza de AiUDA Academy no ofrece el de 321, ni al revés
  if (parametros.entregables) parametros.entregables = entregablesDeMarca(parametros.entregables as never, parametros.cuenta_nombre || (parametros.marca_agua as { marca?: string } | undefined)?.marca)
  // Solo estilos aprobados, y del tipo correcto (tabla única: estudio_biblioteca, tipo «estilo»)
  if (typeof parametros.estilo === 'string' && parametros.estilo) {
    const { data: est } = await db.from('estudio_biblioteca').select('contenido').eq('tipo', 'estilo').eq('contenido->>id_estilo', parametros.estilo).maybeSingle()
    const ce = (est?.contenido || {}) as { estado?: string; kit?: string }
    if (ce.estado !== 'aprobado') return 'Ese estilo todavía no está aprobado'
    if ((ce.kit === 'carrusel') !== (parametros.motor_imagen === 'carrusel')) return ce.kit === 'carrusel' ? 'Ese es un estilo de carrusel, no de reel' : 'Ese es un estilo de reel, no de carrusel'
  }
  return null
}
