// Calculadora de /proyectos («Arma el tuyo»): inversión, retorno y tiempos de un proyecto en contenedor.
//
// Cada número sale de un dato con su origen (reglas C y F):
//  · precio base por tamaño y acabado → Catálogo 321 (llega por /api/publico/calculadora);
//  · extras → CAMICON o la lista oficial del fabricante o distribuidor (src/data/calculadora-proyecto.json);
//  · ocupación y tarifa → AirROI por ciudad y por número de dormitorios (src/data/mercado-alquiler.json);
//    la diferencia de una gestión profesional → AirROI (mediana de los mercados que publica);
//  · comisión de Airbnb → su centro de ayuda; costos de operación y tiempos de obra → 321.
// Si falta un dato, la cuenta no aparece: no se rellena.
import datos from '@/data/calculadora-proyecto.json'
import mercado from '@/data/mercado-alquiler.json'

export type Uso = 'airbnb' | 'glamping' | 'hotel' | 'casa' | 'local'
export type AcabadoId = 'basico' | 'medio' | 'premium'
export type Linea = { m2: number; precio: number; nombre: string }
export type Lineas = { basico: Linea[]; premium: Linea[]; comercial: Linea[] }
export type Ciudad = Omit<(typeof mercado.ciudades)[number], 'anuncios' | 'por_dormitorios'> & { anuncios: number | null; por_dormitorios: Record<string, { tarifa: number; ocupacion: number; anuncios: number | null }> }
export type Amenidad = (typeof datos.amenidades)[number] & {
  zonas_excluidas?: string[]; motivo_zona?: string; requiere_acabado?: string[]; motivo_acabado?: string
  incluida_en?: string[]; motivo_incluida?: string; mensual?: number
}

export const DATOS = datos
export const MERCADO = mercado
export const AMENIDADES = datos.amenidades as Amenidad[]
export const CIUDADES = mercado.ciudades as Ciudad[]
export const OTRA: Ciudad = { id: 'otra', label: 'Otra ciudad', zona: '', url: mercado.pais.url, tarifa: mercado.pais.tarifa, ocupacion: mercado.pais.ocupacion, anuncios: null, por_dormitorios: {} }

/** Para qué es el proyecto. `renta`: se calcula ganancia por noches. `unidades`: cuántas se pueden armar. */
export const USOS: { id: Uso; nombre: string; detalle: string; renta: boolean; unidades: [number, number, number]; palabra: [string, string] }[] = [
  { id: 'airbnb', nombre: 'Cabañas para Airbnb', detalle: 'Rentar por noches y ganar dinero', renta: true, unidades: [1, 10, 2], palabra: ['cabaña', 'cabañas'] },
  { id: 'glamping', nombre: 'Glamping', detalle: 'Cabañas de lujo en la naturaleza', renta: true, unidades: [1, 10, 3], palabra: ['cabaña', 'cabañas'] },
  { id: 'hotel', nombre: 'Hotel', detalle: 'Habitaciones en módulos, varias a la vez', renta: true, unidades: [4, 30, 8], palabra: ['habitación', 'habitaciones'] },
  { id: 'casa', nombre: 'Casa para vivir', detalle: 'Tu casa o la de tu familia', renta: false, unidades: [1, 1, 1], palabra: ['casa', 'casas'] },
  { id: 'local', nombre: 'Local u oficina', detalle: 'Cafetería, tienda, showroom u oficina', renta: false, unidades: [1, 1, 1], palabra: ['local', 'locales'] },
]
export const usoDe = (id: Uso) => USOS.find((u) => u.id === id)!

const lineaDe = (l: Linea[], m2: number) => l.find((x) => x.m2 === m2)

/** Tamaños que se pueden cotizar para ese uso: los que el catálogo tiene en su línea básica (o comercial). */
export function tamanos(lineas: Lineas | null, uso: Uso): number[] {
  if (!lineas) return []
  const ms = (uso === 'local' ? lineas.comercial : lineas.basico).map((b) => b.m2)
  // Un hotel y un glamping se arman con módulos chicos: habitación o cabaña de hasta 30 m².
  return uso === 'hotel' || uso === 'glamping' ? ms.filter((m) => m <= 30) : ms
}

/** Lo que el catálogo suma por pasar de Básico a Premium en ese tamaño. Si el catálogo no trae el Premium de ese
 *  tamaño, se toma la recta entre los dos tamaños vecinos que sí lo traen (y se avisa con `interpolado`). */
export function saltoPremium(lineas: Lineas, m2: number): { valor: number; interpolado: boolean } | null {
  const pares = lineas.basico.map((b) => ({ m2: b.m2, salto: (lineaDe(lineas.premium, b.m2)?.precio ?? NaN) - b.precio })).filter((p) => p.salto > 0)
  const exacto = pares.find((p) => p.m2 === m2)
  if (exacto) return { valor: exacto.salto, interpolado: false }
  const abajo = [...pares].reverse().find((p) => p.m2 < m2), arriba = pares.find((p) => p.m2 > m2)
  if (!abajo || !arriba) return null
  return { valor: Math.round(abajo.salto + ((arriba.salto - abajo.salto) * (m2 - abajo.m2)) / (arriba.m2 - abajo.m2)), interpolado: true }
}

/** Precio de una unidad según uso, tamaño y acabado. Medio = punto medio entre Básico y Premium. */
export function precioUnidad(lineas: Lineas, uso: Uso, m2: number, acabado: AcabadoId): number | null {
  const base = (uso === 'local' ? lineaDe(lineas.comercial, m2) : lineaDe(lineas.basico, m2))?.precio
  const salto = saltoPremium(lineas, m2)
  if (!base || !salto) return null
  const premium = base + salto.valor
  return acabado === 'basico' ? base : acabado === 'premium' ? premium : Math.round((base + premium) / 2)
}

/** Dormitorios del modelo, leídos de su nombre en el catálogo («Suite 2 Dormitorios», «Studio Cabina»). */
export function dormitoriosDe(lineas: Lineas, m2: number): number {
  const n = lineaDe(lineas.basico, m2)?.nombre || ''
  const d = n.match(/(\d+)\s*dormitorio/i)
  if (d) return Number(d[1])
  return /studio|estudio/i.test(n) ? 0 : 1
}

export type EstadoAmenidad = { a: Amenidad; disponible: boolean; incluida: boolean; motivo: string | null }
export function estadoAmenidades(uso: Uso, acabado: AcabadoId, zona: string): EstadoAmenidad[] {
  return AMENIDADES.map((a) => {
    if (!a.usos.includes(uso)) return { a, disponible: false, incluida: false, motivo: 'No aplica a este uso' }
    if (a.zonas_excluidas?.includes(zona)) return { a, disponible: false, incluida: false, motivo: a.motivo_zona || 'No aplica en esta zona' }
    if (a.requiere_acabado && !a.requiere_acabado.includes(acabado)) return { a, disponible: false, incluida: false, motivo: a.motivo_acabado || null }
    if (a.incluida_en?.includes(acabado)) return { a, disponible: true, incluida: true, motivo: a.motivo_incluida || 'Incluida' }
    return { a, disponible: true, incluida: false, motivo: null }
  })
}

/** Precio de un extra para un módulo de m2 metros (o para el proyecto). null: la fuente no publica precio y se cotiza. */
export function precioAmenidad(a: Amenidad, m2: number): number | null {
  if (a.precio === null) return null
  const s = datos.supuestos
  if (a.por === 'm2_terraza') return Math.round(a.precio * m2 * s.terraza_m2_por_m2)
  if (a.por === 'm2_vidrio') return Math.round(a.precio * m2 * s.vidrio_m2_por_m2)
  return Math.round(a.precio)
}

export type Mercado = { ocupacion: number; tarifa: number; origen: string; url: string; anuncios: number | null }

/** Ocupación y tarifa del mercado para esa ciudad y ese número de dormitorios: la fila de AirROI; si la página no
 *  la publica, el promedio de la ciudad. Un hotel se cuenta por habitación (1 dormitorio): el Ministerio de Turismo
 *  solo publica la ocupación hotelera de feriados, que no sirve como promedio del año. */
export function mercadoDe(ciudad: Ciudad, uso: Uso, dormitoriosModelo: number): Mercado | null {
  const dormitorios = uso === 'hotel' ? 1 : dormitoriosModelo
  // La fila de ese número de dormitorios; si la página no la publica, la más cercana (primero la de menos dormitorios).
  const filas = Object.entries(ciudad.por_dormitorios).map(([k, f]) => ({ d: parseInt(k, 10), f })).sort((a, b) => a.d - b.d)
  const exacta = filas.find((x) => x.d === dormitorios)
  const cercana = exacta || [...filas].reverse().find((x) => x.d < dormitorios) || filas.find((x) => x.d > dormitorios)
  if (cercana) {
    const nombre = (d: number) => (d === 0 ? 'estudio' : `${d} ${d === 1 ? 'dormitorio' : 'dormitorios'}`)
    return { ocupacion: cercana.f.ocupacion, tarifa: cercana.f.tarifa, url: ciudad.url, anuncios: cercana.f.anuncios,
      origen: `Anuncios de ${nombre(cercana.d)} en ${ciudad.label}${cercana.f.anuncios ? ` (${cercana.f.anuncios} anuncios)` : ''}${exacta ? '' : `: no se publica el dato de ${nombre(dormitorios)}, se usa el más cercano`}` }
  }
  if (ciudad.id === 'otra') return { ocupacion: ciudad.ocupacion, tarifa: ciudad.tarifa, url: ciudad.url, anuncios: null, origen: 'Promedio de todo Ecuador' }
  return { ocupacion: ciudad.ocupacion, tarifa: ciudad.tarifa, url: ciudad.url, anuncios: ciudad.anuncios,
    origen: `Promedio de todos los anuncios de ${ciudad.label} (no se publica el detalle por dormitorios)` }
}

/** Con 321: la misma ciudad con lo que logra una gestión profesional frente al dueño que lo administra solo.
 *  Tarifa e ingreso suben lo que mide la fuente; la ocupación sale de dividir ambos. */
export function con321(m: Mercado): Mercado {
  const g = datos.gestion_321
  const tarifa = Math.round(m.tarifa * (1 + g.tarifa_pct / 100))
  const ocupacion = Number((m.ocupacion * (1 + g.ingreso_pct / 100) / (1 + g.tarifa_pct / 100)).toFixed(1))
  return { ...m, tarifa, ocupacion, origen: `${m.origen}, con la diferencia de una gestión profesional (${g.fuente})` }
}

/** Semanas de obra: el taller arma varias unidades a la vez; cada tanda dura lo que dura un módulo de ese tamaño. */
export function semanasObra(m2: number, unidades: number): number | null {
  const t = datos.tiempos
  const base = (t.semanas_por_tamano as Record<string, number>)[String(m2)]
  if (!base) return null
  return base * Math.ceil(Math.max(1, unidades) / t.unidades_a_la_vez) + t.semanas_instalacion
}

export type Entrada = {
  lineas: Lineas; uso: Uso; m2: number; acabado: AcabadoId; unidades: number; ciudad: Ciudad
  extras: string[]; mercado: Mercado | null; administra321: boolean
}
export type Renta = {
  ocupacion: number; tarifa: number
  noches: number; bruto: number; comision: number; limpieza: number; servicios: number; mantenimiento: number; internet: number
  operativo: number; gestion: number; ganancia: number; roi: number; mesInicio: number; mesRecupera: number | null; cincoAnios: number
}
export type Resultado = {
  unidad: number; base: number; extras: { id: string; nombre: string; total: number }[]; porCotizar: string[]; flete: number; inversion: number
  mensualFijo: number; semanas: number | null; semanaRenta: number | null; renta: Renta | null
}

/** Mes (1 = el mes en que firmas) en que entra la primera renta: obra + lanzamiento, contados en semanas. */
const mesDeSemana = (s: number) => Math.floor(s / 4.345) + 1

export function calcular(e: Entrada): Resultado | null {
  const unidad = precioUnidad(e.lineas, e.uso, e.m2, e.acabado)
  if (!unidad) return null
  const u = usoDe(e.uso)
  const n = Math.min(u.unidades[1], Math.max(u.unidades[0], e.unidades))
  const base = unidad * n
  const estados = estadoAmenidades(e.uso, e.acabado, e.ciudad.zona)
  const elegidos = estados.filter((s) => s.disponible && !s.incluida && e.extras.includes(s.a.id))
  const extras = elegidos.filter((s) => s.a.precio !== null)
    .map((s) => ({ id: s.a.id, nombre: s.a.nombre, total: (precioAmenidad(s.a, e.m2) || 0) * (s.a.por === 'proyecto' ? 1 : n) }))
  const porCotizar = elegidos.filter((s) => s.a.precio === null).map((s) => s.a.nombre)
  const flete = datos.flete.sin_flete.includes(e.ciudad.id) ? 0 : datos.flete.precio
  const inversion = base + extras.reduce((s, x) => s + x.total, 0) + flete
  const mensualFijo = estados.filter((s) => s.disponible && e.extras.includes(s.a.id)).reduce((s, x) => s + (x.a.mensual || 0), 0)
  const semanas = semanasObra(e.m2, n)
  const semanaRenta = semanas === null ? null : semanas + datos.tiempos.semanas_lanzamiento

  let renta: Renta | null = null
  if (u.renta && e.mercado && semanaRenta !== null) {
    const m = e.administra321 ? con321(e.mercado) : e.mercado
    const op = datos.operacion
    const noches = 30 * (m.ocupacion / 100) * n
    const bruto = noches * m.tarifa
    const comision = bruto * op.comision_plataforma_pct / 100
    const limpieza = noches * op.limpieza_por_noche
    const servicios = op.servicios_mes_unidad * n
    const mantenimiento = op.mantenimiento_mes_unidad * n
    const operativo = bruto - comision - limpieza - servicios - mantenimiento - mensualFijo
    const gestion = e.administra321 ? Math.max(0, operativo) * datos.gestion_321.pct / 100 : 0
    const ganancia = operativo - gestion
    const mesInicio = mesDeSemana(semanaRenta)
    const mesRecupera = ganancia > 0 ? mesInicio - 1 + Math.ceil(inversion / ganancia) : null
    renta = {
      ocupacion: m.ocupacion, tarifa: m.tarifa,
      noches, bruto, comision, limpieza, servicios, mantenimiento, internet: mensualFijo, operativo, gestion, ganancia,
      roi: inversion > 0 ? (ganancia * 12) / inversion * 100 : 0, mesInicio, mesRecupera, cincoAnios: ganancia * Math.max(0, 60 - (mesInicio - 1)),
    }
  }
  return { unidad, base, extras, porCotizar, flete, inversion, mensualFijo, semanas, semanaRenta, renta }
}
