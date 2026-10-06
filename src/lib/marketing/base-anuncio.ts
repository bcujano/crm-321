// Fuentes de piezas de publicidad: todo lo que se anuncia (cursos, propiedades, administración Airbnb, productos y servicios del
// Catálogo 321) entrega sus datos con la misma forma. Los números salen de la base; nunca los escribe un modelo (regla C).
import { getServiceClient } from '@/lib/supabase'
import { baseAnuncioDeCurso } from '@/lib/academy/anuncio-vectorial'
import type { BaseAnuncio, DatosAnuncio, FuenteAnuncio, MarcaVec } from '@/lib/vectorial/tipos'

/** Marca de la empresa para INMO y Catálogo. Pendiente de moverla a configuración editable (producto replicable). */
const MARCA_EMPRESA: MarcaVec = { nombre: process.env.MARCA_NOMBRE || '321 Soluciones Inmobiliarias', fondo: '#1a1a2e', texto: '#ffffff', acento: '#e94560', tipografia: 'inter' }

const usd = (n: number | null | undefined) => (n == null ? undefined : '$' + new Intl.NumberFormat('es-EC', { maximumFractionDigits: 0 }).format(Math.round(Number(n))))
const fotosDe = (g: unknown): string[] => (Array.isArray(g) ? g.map((x) => (typeof x === 'string' ? x : (x as { tipo?: string }).tipo === 'video' ? '' : (x as { url?: string }).url || '')).filter(Boolean) : [])
const partes = (...x: (string | number | null | undefined | false)[]) => x.filter(Boolean).join(' · ')
const lista = (...x: (string | null | undefined | false | 0)[]) => x.filter((v): v is string => !!v).slice(0, 4)

export const FUENTES: Record<string, string> = {
  curso: 'Cursos de Academy', propiedad: 'Propiedades en venta y alquiler', airbnb: 'Administración Airbnb', catalogo: 'Catálogo 321 (productos y servicios)',
}

export async function listarFuentes(): Promise<FuenteAnuncio[]> {
  const db = getServiceClient()
  const [cursos, props, admin, cat] = await Promise.all([
    db.from('academy_cursos').select('id,titulo').eq('estado', 'publicado').order('publicado_at', { ascending: false }).limit(50),
    db.from('properties').select('id,ref,titulo,operacion,estado').order('created_at', { ascending: false }).limit(200),
    db.from('propiedades_admin').select('id,nombre,estado').eq('estado', 'activo').order('created_at', { ascending: false }).limit(100),
    db.from('catalogo_321').select('id,nombre,categoria').eq('activo', true).order('orden').limit(300),
  ])
  return [
    ...(cursos.data || []).map((c) => ({ fuente: 'curso', id: c.id, nombre: c.titulo })),
    ...(props.data || []).map((p) => ({ fuente: 'propiedad', id: p.id, nombre: p.titulo || p.ref || 'Propiedad', detalle: partes(p.ref, p.operacion, p.estado) })),
    ...(admin.data || []).map((a) => ({ fuente: 'airbnb', id: a.id, nombre: a.nombre || 'Unidad' })),
    ...(cat.data || []).map((c) => ({ fuente: 'catalogo', id: c.id, nombre: c.nombre, detalle: c.categoria || undefined })),
  ]
}

export async function baseAnuncio(fuente: string, id: string): Promise<BaseAnuncio | null> {
  const db = getServiceClient()
  if (fuente === 'curso') return baseAnuncioDeCurso(id)

  if (fuente === 'propiedad') {
    const { data: p } = await db.from('properties').select('*').eq('id', id).maybeSingle()
    if (!p) return null
    const alquiler = p.operacion === 'alquiler' || (!p.precio_venta && !!p.precio_alquiler)
    const lugar = partes(p.sector, p.ciudad) || p.ubicacion || undefined
    const m2 = p.metros_construidos || p.metros_utiles
    const fotos = fotosDe(p.galeria)
    const datos: DatosAnuncio = {
      titular: p.titulo || `${p.tipo || 'Propiedad'} en ${p.sector || p.ciudad || 'Quito'}`,
      subtitulo: partes(m2 && `${Number(m2)} m²`, p.dormitorios && `${p.dormitorios} dormitorios`, p.banos && `${p.banos} baños`, p.parqueaderos && `${p.parqueaderos} parqueaderos`) || undefined,
      etiqueta: alquiler ? 'En alquiler' : 'En venta', precio: usd(alquiler ? p.precio_alquiler : p.precio_venta), nota_precio: alquiler && p.precio_alquiler ? 'por mes' : undefined,
      lugar, cta: 'Agenda tu visita por WhatsApp', foto_url: fotos[0], foco: 'centro',
      puntos: lista(m2 && `${Number(m2)} m² de construcción`, p.dormitorios && `${p.dormitorios} dormitorios`, p.parqueaderos && `${p.parqueaderos} parqueaderos`, p.disponibilidad_inmediata && 'Disponible de inmediato'),
    }
    return {
      origen: { fuente, id, nombre: datos.titular }, marca: MARCA_EMPRESA, datos, fotos, cuenta: null,
      contexto: [`Propiedad: ${datos.titular}`, p.tipo && `Tipo: ${p.tipo}`, lugar && `Ubicación: ${lugar}`, datos.subtitulo && `Características: ${datos.subtitulo}`, p.descripcion && `Descripción: ${String(p.descripcion).slice(0, 600)}`, `Operación: ${datos.etiqueta}`].filter(Boolean).join('\n'),
    }
  }

  if (fuente === 'airbnb') {
    const { data: a } = await db.from('propiedades_admin').select('*').eq('id', id).maybeSingle()
    if (!a) return null
    const fotos = fotosDe(a.galeria)
    const amenities = ((a.amenities as string[]) || []).slice(0, 2)
    const datos: DatosAnuncio = {
      titular: a.nombre || 'Alojamiento',
      subtitulo: partes(a.num_habitaciones && `${a.num_habitaciones} habitaciones`, a.num_banos && `${a.num_banos} baños`, a.capacidad_huespedes && `hasta ${a.capacidad_huespedes} huéspedes`, a.ciudad) || undefined,
      etiqueta: 'Reserva ahora', cta: 'Reserva por WhatsApp', lugar: a.ciudad || undefined, foto_url: fotos[0], foco: 'centro',
      puntos: lista(a.capacidad_huespedes && `Hasta ${a.capacidad_huespedes} huéspedes`, a.num_habitaciones && `${a.num_habitaciones} habitaciones`, a.check_in_autonomo && 'Check-in autónomo', ...amenities),
    }
    return {
      origen: { fuente, id, nombre: datos.titular }, marca: MARCA_EMPRESA, datos, fotos, cuenta: null,
      contexto: [`Alojamiento: ${datos.titular}`, a.tipo_inmueble && `Tipo: ${a.tipo_inmueble}`, datos.subtitulo && `Capacidad: ${datos.subtitulo}`, amenities.length && `Servicios: ${((a.amenities as string[]) || []).slice(0, 8).join(', ')}`].filter(Boolean).join('\n'),
    }
  }

  if (fuente === 'catalogo') {
    const { data: c } = await db.from('catalogo_321').select('*').eq('id', id).maybeSingle()
    if (!c) return null
    const fotos = fotosDe(c.galeria)
    const datos: DatosAnuncio = {
      titular: c.nombre, subtitulo: (c.descripcion_corta || '').slice(0, 140) || undefined,
      etiqueta: c.destacado ? 'Destacado' : c.categoria ? String(c.categoria).replace(/_/g, ' ').slice(0, 28) : undefined,
      precio: usd(c.precio ?? c.precio_desde), nota_precio: c.precio == null && c.precio_desde != null ? 'desde' : undefined,
      lugar: c.tiempo_entrega ? `Entrega en ${c.tiempo_entrega}` : undefined, cta: 'Cotiza por WhatsApp', foto_url: fotos[0], foco: 'centro',
      puntos: lista(...((c.materiales as string[]) || []).slice(0, 2).map((m) => `Materiales: ${m}`), c.tiempo_entrega && `Entrega en ${c.tiempo_entrega}`),
    }
    return {
      origen: { fuente, id, nombre: c.nombre }, marca: MARCA_EMPRESA, datos, fotos, cuenta: null,
      contexto: [`Producto o servicio: ${c.nombre}`, c.categoria && `Categoría: ${c.categoria}`, c.descripcion_corta && `Resumen: ${c.descripcion_corta}`, c.descripcion && `Detalle: ${String(c.descripcion).slice(0, 600)}`].filter(Boolean).join('\n'),
    }
  }
  return null
}
