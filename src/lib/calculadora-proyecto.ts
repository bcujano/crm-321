// Calculadora de /proyectos («Arma el tuyo»): inversión, retorno y tiempos de un proyecto en contenedor.
//
// Cada número sale de un dato con su origen (reglas C y F):
//  · precio base por tamaño y acabado → Catálogo 321 (llega por /api/publico/calculadora);
//  · extras, flete, costos de operación y tiempos → src/data/calculadora-proyecto.json, cada uno con su fuente;
//  · ocupación y tarifa → la medición de la ciudad (o la mediana medida de su zona, dicho así).
// Si falta un dato, la cuenta no aparece: no se rellena.
import datos from '@/data/calculadora-proyecto.json'

export type Uso = 'airbnb' | 'casa' | 'local'
export type AcabadoId = 'basico' | 'medio' | 'premium'
export type Linea = { m2: number; precio: number; nombre: string; tarifa?: number | null }
export type Lineas = { basico: Linea[]; premium: Linea[]; comercial: Linea[] }
export type Medida = { valor: number; min: number; max: number; mediciones: number; nota: string | null; fuente: string | null; periodo: string | null }
export type Ciudad = { id: string; label: string; zona: string; ocupacion: Medida | null; tarifa: Medida | null }
export type Amenidad = (typeof datos.amenidades)[number] & { zonas_excluidas?: string[]; motivo_zona?: string; requiere_acabado?: string[]; motivo_acabado?: string; incluida_en?: string[]; motivo_incluida?: string; mensual?: number }

export const DATOS = datos
export const AMENIDADES = datos.amenidades as Amenidad[]
export const USOS: { id: Uso; nombre: string; detalle: string }[] = [
  { id: 'airbnb', nombre: 'Cabaña para Airbnb', detalle: 'Para rentar por noches y ganar dinero' },
  { id: 'casa', nombre: 'Casa para vivir', detalle: 'Tu casa o la de tu familia' },
  { id: 'local', nombre: 'Local u oficina', detalle: 'Cafetería, tienda, showroom u oficina' },
]
/** Ciudades fuera de la lista de mercados turísticos medidos (se agregan a las que vienen del servidor). */
export const CIUDADES_EXTRA: Ciudad[] = [
  { id: 'quito', label: 'Quito y valles', zona: 'Sierra', ocupacion: null, tarifa: null },
  { id: 'otra', label: 'Otra ciudad', zona: '', ocupacion: null, tarifa: null },
]

const lineaDe = (l: Linea[], m2: number) => l.find((x) => x.m2 === m2)

/** Tamaños que se pueden cotizar para ese uso: los que el catálogo tiene en Básico y en Premium. */
export function tamanos(lineas: Lineas | null, uso: Uso): number[] {
  if (!lineas) return []
  const ambos = lineas.basico.map((b) => b.m2).filter((m2) => lineaDe(lineas.premium, m2))
  return uso === 'local' ? ambos.filter((m2) => lineaDe(lineas.comercial, m2)) : ambos
}

/** Precio de una unidad según uso, tamaño y acabado. Medio = punto medio entre Básico y Premium. */
export function precioUnidad(lineas: Lineas, uso: Uso, m2: number, acabado: AcabadoId): number | null {
  const b = lineaDe(lineas.basico, m2)?.precio, p = lineaDe(lineas.premium, m2)?.precio
  if (!b || !p) return null
  // Para locales el básico es el módulo comercial y el salto a Premium es el mismo que en hospedaje.
  const base = uso === 'local' ? lineaDe(lineas.comercial, m2)?.precio : b
  if (!base) return null
  const premium = base + (p - b)
  return acabado === 'basico' ? base : acabado === 'premium' ? premium : Math.round((base + premium) / 2)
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

/** Precio de un extra para un módulo de m2 metros (o para el proyecto, según la amenidad). */
export function precioAmenidad(a: Amenidad, m2: number): number {
  const s = datos.supuestos
  if (a.por === 'm2_terraza') return Math.round(a.precio * m2 * s.terraza_m2_por_m2)
  if (a.por === 'm2_vidrio') return Math.round(a.precio * m2 * s.vidrio_m2_por_m2)
  return Math.round(a.precio)
}

/** Escenario «Meta 321»: la ocupación que proyecta 321 con gestión profesional y la tarifa de referencia del
 *  catálogo para ese tamaño. Si el catálogo no trae tarifa para el tamaño, no hay escenario. */
export function meta321(lineas: Lineas, m2: number): Mercado {
  const t = lineaDe(lineas.basico, m2)?.tarifa
  if (!t) return null
  return { ocupacion: datos.meta_321.ocupacion_pct, tarifa: t, medida: false, fuente: datos.meta_321.fuente, origen: datos.meta_321.detalle }
}

/** Mediana de una lista de números (para la referencia de zona cuando la ciudad no tiene medición). */
const med = (xs: number[]) => { const v = [...xs].sort((a, b) => a - b); const m = Math.floor(v.length / 2); return v.length ? (v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2) : null }

export type Mercado = { ocupacion: number; tarifa: number; origen: string; fuente: string | null; medida: boolean } | null
/** Ocupación y tarifa para la ciudad: su medición; si no tiene, la mediana medida de su zona; si no, nada. */
export function mercadoDe(ciudad: Ciudad | undefined, todas: Ciudad[]): Mercado {
  if (!ciudad) return null
  if (ciudad.ocupacion && ciudad.tarifa) {
    return { ocupacion: ciudad.ocupacion.valor, tarifa: ciudad.tarifa.valor, medida: true, fuente: ciudad.ocupacion.fuente,
      origen: `Medido en ${ciudad.label}${ciudad.ocupacion.mediciones > 1 ? ` (mediana de ${ciudad.ocupacion.mediciones} mediciones)` : ''}` }
  }
  const zona = todas.filter((c) => c.zona === ciudad.zona && c.ocupacion && c.tarifa)
  if (!zona.length) return null
  const o = med(zona.map((c) => c.ocupacion!.valor)), t = med(zona.map((c) => c.tarifa!.valor))
  if (!o || !t) return null
  return { ocupacion: Number(o.toFixed(1)), tarifa: Number(t.toFixed(0)), medida: false, fuente: zona[0].ocupacion!.fuente,
    origen: `${ciudad.label} no tiene medición propia: se usa la mediana de ${zona.length} ${zona.length === 1 ? 'ciudad' : 'ciudades'} de la zona ${ciudad.zona}` }
}

export type Entrada = {
  lineas: Lineas; uso: Uso; m2: number; acabado: AcabadoId; unidades: number; ciudadId: string; zona: string
  extras: string[]; ocupacion: number | null; tarifa: number | null; administra321: boolean
}
export type Resultado = {
  unidad: number; base: number; extras: { id: string; nombre: string; total: number }[]; flete: number; inversion: number
  mensualFijo: number
  renta: null | {
    noches: number; bruto: number; comision: number; limpieza: number; servicios: number; mantenimiento: number; internet: number
    operativo: number; gestion: number; ganancia: number; roi: number; mesInicio: number; mesRecupera: number | null; cincoAnios: number
  }
}

export function calcular(e: Entrada): Resultado | null {
  const unidad = precioUnidad(e.lineas, e.uso, e.m2, e.acabado)
  if (!unidad) return null
  const n = Math.max(1, e.unidades)
  const base = unidad * n
  const estados = estadoAmenidades(e.uso, e.acabado, e.zona)
  const extras = estados
    .filter((s) => s.disponible && !s.incluida && e.extras.includes(s.a.id))
    .map((s) => ({ id: s.a.id, nombre: s.a.nombre, total: precioAmenidad(s.a, e.m2) * (s.a.por === 'proyecto' ? 1 : n) }))
  const flete = datos.flete.sin_flete.includes(e.ciudadId) ? 0 : datos.flete.precio
  const inversion = base + extras.reduce((s, x) => s + x.total, 0) + flete
  const mensualFijo = estados.filter((s) => s.disponible && e.extras.includes(s.a.id)).reduce((s, x) => s + (x.a.mensual || 0), 0)

  let renta: Resultado['renta'] = null
  if (e.uso === 'airbnb' && e.ocupacion && e.tarifa) {
    const op = datos.operacion
    const noches = 30 * (e.ocupacion / 100) * n
    const bruto = noches * e.tarifa
    const comision = bruto * op.comision_plataforma_pct / 100
    const limpieza = noches * op.limpieza_por_noche
    const servicios = op.servicios_mes_unidad * n
    const mantenimiento = op.mantenimiento_mes_unidad * n
    const operativo = bruto - comision - limpieza - servicios - mantenimiento - mensualFijo
    const gestion = e.administra321 ? Math.max(0, operativo) * op.gestion_321_pct / 100 : 0
    const ganancia = operativo - gestion
    const mesInicio = datos.tiempos.obra_meses + datos.tiempos.lanzamiento_meses + 1
    const mesRecupera = ganancia > 0 ? mesInicio - 1 + Math.ceil(inversion / ganancia) : null
    const mesesRenta = Math.max(0, 60 - (mesInicio - 1))
    renta = {
      noches, bruto, comision, limpieza, servicios, mantenimiento, internet: mensualFijo, operativo, gestion, ganancia,
      roi: inversion > 0 ? (ganancia * 12) / inversion * 100 : 0, mesInicio, mesRecupera, cincoAnios: ganancia * mesesRenta,
    }
  }
  return { unidad, base, extras, flete, inversion, mensualFijo, renta }
}
