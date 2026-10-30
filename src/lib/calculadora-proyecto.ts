// Calculadora de /proyectos («Arma el tuyo»): el cliente arma su proyecto con varios módulos de la línea de 321 y ve
// inversión, tiempos y renta reales.
//
// Cada número sale de un dato con su origen (reglas C y F):
//  · precio de cada módulo por acabado y región → modelo de costos de 321 (src/data/cargotectura-productos.json, que genera
//    scripts/presupuesto/cargotectura.py: cantidades de obra × CAMICON, CYPE, APU públicos y datos de 321; contenedor a $3.000 y costo + 30 % de utilidad: un solo precio);
//  · extras → CAMICON o la lista oficial del fabricante o distribuidor (src/data/calculadora-proyecto.json);
//  · ocupación y tarifa → AirROI por ciudad y por número de dormitorios de cada suite (src/data/mercado-alquiler.json);
//    la diferencia de una gestión profesional → AirROI (mediana de los mercados que publica);
//  · comisión de Airbnb → su centro de ayuda; costos de operación y tiempos de obra → 321.
// Si falta un dato, la cuenta no aparece: no se rellena.
import datos from '@/data/calculadora-proyecto.json'
import mercado from '@/data/mercado-alquiler.json'
import linea from '@/data/cargotectura-productos.json'
import costos from '@/data/cargotectura-costos.json'

export type Uso = 'airbnb' | 'glamping' | 'hotel' | 'casa' | 'oficina' | 'local'
export type AcabadoId = 'alto' | 'lujo'
export type ZonaModelo = 'sierra' | 'costa' | 'oriente'
export type Ciudad = Omit<(typeof mercado.ciudades)[number], 'anuncios' | 'por_dormitorios'> & { anuncios: number | null; por_dormitorios: Record<string, { tarifa: number; ocupacion: number; anuncios: number | null }> }
export type Amenidad = (typeof datos.amenidades)[number] & {
  zonas_excluidas?: string[]; motivo_zona?: string; requiere_acabado?: string[]; motivo_acabado?: string
  incluida_en?: string[]; motivo_incluida?: string; mensual?: number; con_iva?: boolean
}
export type Producto = (typeof linea.productos)[number]
/** Cuántos módulos de cada producto lleva el proyecto (id del producto → cantidad). */
export type Seleccion = Record<string, number>

export const DATOS = datos
export const MERCADO = mercado
export const LINEA = linea
export const PRODUCTOS = linea.productos as Producto[]
export const AMENIDADES = datos.amenidades as Amenidad[]
export const CIUDADES = mercado.ciudades as Ciudad[]
export const OTRA: Ciudad = { id: 'otra', label: 'Otra ciudad', zona: '', url: mercado.pais.url, tarifa: mercado.pais.tarifa, ocupacion: mercado.pais.ocupacion, anuncios: null, por_dormitorios: {} }
export const ACABADOS = datos.acabados as { id: AcabadoId; nombre: string; incluye: string[]; origen: string }[]

/** Para qué es el proyecto, en el orden que más le importa a 321 como negocio (primero lo que 321 construye y además
 *  administra). `renta`: se calcula la ganancia por noches. */
export const USOS: { id: Uso; nombre: string; detalle: string; renta: boolean }[] = [
  { id: 'airbnb', nombre: 'Suites para Airbnb', detalle: 'Rentar por noches y ganar dinero', renta: true },
  { id: 'glamping', nombre: 'Glamping', detalle: 'Suites de lujo en la naturaleza', renta: true },
  { id: 'hotel', nombre: 'Hotel', detalle: 'Habitaciones en módulos, varias a la vez', renta: true },
  { id: 'casa', nombre: 'Casa para vivir', detalle: 'Tu casa o la de tu familia', renta: false },
  { id: 'oficina', nombre: 'Oficina', detalle: 'Oficina, consultorio o estudio', renta: false },
  { id: 'local', nombre: 'Local comercial', detalle: 'Cafetería, tienda o showroom', renta: false },
]
export const usoDe = (id: Uso) => USOS.find((u) => u.id === id)!

/** Región del modelo de costos según la zona de la ciudad (protección del acero, techo y transporte cambian). */
export function zonaModelo(c: Ciudad): ZonaModelo {
  if (c.zona === 'Playa' || c.zona === 'Galápagos') return 'costa'
  if (c.zona === 'Oriente') return 'oriente'
  return 'sierra'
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

/** Precio al cliente (sin IVA) de un extra para un módulo de m2 metros (o para el proyecto): su costo sin IVA más
 *  indirectos y la utilidad de 321, igual que el resto de la obra. null: la fuente no publica precio y se cotiza. */
export function precioAmenidad(a: Amenidad, m2: number): number | null {
  if (a.precio === null) return null
  const s = datos.supuestos
  const costo = a.con_iva ? a.precio / (1 + linea.iva) : a.precio
  const k = (1 + linea.indirectos) * (1 + linea.utilidad)
  if (a.por === 'm2_terraza') return Math.round(costo * m2 * s.terraza_m2_por_m2 * k)
  if (a.por === 'm2_vidrio') return Math.round(costo * m2 * s.vidrio_m2_por_m2 * k)
  return Math.round(costo * k)
}

export type Mercado = { ocupacion: number; tarifa: number; origen: string; url: string; anuncios: number | null }

/** Ocupación y tarifa del mercado para esa ciudad y ese número de dormitorios: la fila de AirROI; si la página no
 *  la publica, la más cercana; si no hay ninguna, el promedio de la ciudad. Un hotel se cuenta por habitación (1 dormitorio):
 *  el Ministerio de Turismo solo publica la ocupación hotelera de feriados, que no sirve como promedio del año. */
export function mercadoDe(ciudad: Ciudad, uso: Uso, dormitoriosModelo: number): Mercado | null {
  const dormitorios = uso === 'hotel' ? 1 : dormitoriosModelo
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

/** Valor oficial del m² de una casa tradicional del mismo nivel en esa región (catastro municipal): con eso se compara
 *  el precio por m² de la obra de 321. Sierra: Quito; Costa: Guayaquil; Amazonía: el menor de los dos. */
export function tradicional(c: Ciudad, acabado: AcabadoId): { m2: number; fuente: string } {
  return { m2: costos.topes[zonaModelo(c)][acabado], fuente: costos.topes_fuente }
}

/** Semanas de obra: el taller arma varios módulos a la vez; cada tanda dura lo que dura el módulo más grande. */
export function semanasObra(modulos: { m2: number; cant: number }[]): number | null {
  const t = datos.tiempos
  const n = modulos.reduce((s, x) => s + x.cant, 0)
  if (!n) return null
  const base = Math.max(...modulos.filter((x) => x.cant > 0).map((x) => (t.semanas_por_tamano as Record<string, number>)[String(x.m2)] || 0))
  if (!base) return null
  return base * Math.ceil(n / t.unidades_a_la_vez) + t.semanas_instalacion
}

/** Supuesto propio del visitante: su ocupación y su precio por noche de cada tipo de suite (clave `m2-dormitorios`).
 *  Lo que no pone sale del dato medido. `con321`: si lo puso mirando la gestión de 321 o la suya; para la otra opción se
 *  convierte con la misma diferencia medida de una gestión profesional (así la comparación sigue siendo justa). */
export type Ajuste = { ocupacion: number | null; tarifas: Record<string, number>; con321: boolean }
export type Suite = { m2: number; dorm: number; producto: string }
export type LineaInversion = { id: string; nombre: string; cant: number; unitario: number; precio: number }
export type Renta = {
  noches: number; bruto: number; comision: number; limpieza: number; servicios: number; mantenimiento: number; internet: number
  operativo: number; gestion: number; ganancia: number; roi: number; mesInicio: number; mesRecupera: number | null; cincoAnios: number
  porTipo: { clave: string; etiqueta: string; cant: number; mercado: Mercado; medido: Mercado; noches: number; bruto: number; ganancia: number }[]
}
export type Resultado = {
  lineas: LineaInversion[]; modulos: number; contenedores: number; m2: number; suites: Suite[]
  base: number; ahorroAcometida: number; flete: number
  /** Precio por m² de la obra (módulos, acometida y transporte; sin extras), sin IVA: lo que se compara con la casa tradicional. */
  obraM2: number
  extras: { id: string; nombre: string; total: number }[]; porCotizar: string[]
  /** Precio único sin IVA: costo con el contenedor al valor con que 321 cotiza, más indirectos y utilidad. */
  inversion: number; iva: number; inversionConIva: number
  mensualFijo: number; semanas: number | null; semanaRenta: number | null; renta: Renta | null
}

const mesDeSemana = (s: number) => Math.floor(s / 4.345) + 1

export function calcular(e: { sel: Seleccion; uso: Uso; acabado: AcabadoId; ciudad: Ciudad; extras: string[]; administra321: boolean; ajuste?: Ajuste | null }): Resultado | null {
  const zona = zonaModelo(e.ciudad)
  const elegidos = PRODUCTOS.map((p) => ({ p, cant: Math.max(0, Math.floor(e.sel[p.id] || 0)) })).filter((x) => x.cant > 0)
  if (!elegidos.length) return null
  const lineas: LineaInversion[] = elegidos.map(({ p, cant }) => {
    const pr = Math.round(p.precios[e.acabado][zona].precio)
    return { id: p.id, nombre: p.nombre, cant, unitario: pr, precio: pr * cant }
  })
  const modulos = elegidos.reduce((s, x) => s + x.cant, 0)
  const contenedores = elegidos.reduce((s, x) => s + x.cant * x.p.contenedores, 0)
  const m2 = elegidos.reduce((s, x) => s + x.cant * x.p.m2, 0)
  const suites: Suite[] = elegidos.flatMap(({ p, cant }) => Array.from({ length: cant }, () => p.suites.map((s) => ({ ...s, producto: p.id }))).flat())
  const base = lineas.reduce((s, l) => s + l.precio, 0)
  // En un mismo terreno basta una acometida eléctrica: se descuenta la de los módulos extra (con indirectos y utilidad).
  const ahorroAcometida = Math.round(linea.acometida_directo * (1 + linea.indirectos) * (1 + linea.utilidad) * (modulos - 1))
  // Transporte: el modelo ya lo incluye en Costa y Amazonía; en la Sierra fuera de Quito y los valles se cobra el flete de 321.
  const flete = zona === 'sierra' && !datos.flete.sin_flete.includes(e.ciudad.id) && e.ciudad.zona !== 'Quito y valles' ? datos.flete.precio : 0

  const estados = estadoAmenidades(e.uso, e.acabado, e.ciudad.zona)
  const elegidas = estados.filter((s) => s.disponible && !s.incluida && e.extras.includes(s.a.id))
  const extras = elegidas.filter((s) => s.a.precio !== null).map((s) => {
    const total = s.a.por === 'proyecto' ? precioAmenidad(s.a, 0) || 0
      : s.a.por === 'unidad' ? (precioAmenidad(s.a, 0) || 0) * suites.length
      : elegidos.reduce((t, x) => t + (precioAmenidad(s.a, x.p.m2) || 0) * x.cant, 0)
    return { id: s.a.id, nombre: s.a.nombre, total }
  })
  const porCotizar = elegidas.filter((s) => s.a.precio === null).map((s) => s.a.nombre)
  const sumaExtras = extras.reduce((s, x) => s + x.total, 0)
  const inversion = base - ahorroAcometida + flete + sumaExtras
  const iva = Math.round(inversion * linea.iva)
  const inversionConIva = inversion + iva
  const mensualFijo = estados.filter((s) => s.disponible && e.extras.includes(s.a.id)).reduce((s, x) => s + (x.a.mensual || 0), 0)
  const semanas = semanasObra(elegidos.map((x) => ({ m2: x.p.m2, cant: x.cant })))
  const semanaRenta = semanas === null ? null : semanas + datos.tiempos.semanas_lanzamiento

  let renta: Renta | null = null
  if (usoDe(e.uso).renta && semanaRenta !== null) {
    const op = datos.operacion
    const grupos = new Map<string, { clave: string; etiqueta: string; dorm: number; cant: number }>()
    for (const s of suites) {
      const k = `${s.m2}-${s.dorm}`
      const etiqueta = `Suite de ${s.m2} m² · ${s.dorm === 0 ? 'estudio' : `${s.dorm} ${s.dorm === 1 ? 'dormitorio' : 'dormitorios'}`}`
      grupos.set(k, { clave: k, etiqueta, dorm: s.dorm, cant: (grupos.get(k)?.cant || 0) + 1 })
    }
    let noches = 0, bruto = 0, limpieza = 0, faltaDato = false
    const porTipo: Renta['porTipo'] = []
    for (const g of grupos.values()) {
      const medido = mercadoDe(e.ciudad, e.uso, g.dorm)
      if (!medido) { faltaDato = true; break }
      // El supuesto propio (ocupación y precio por noche) es el final: ya con o sin la gestión de 321.
      const conGestion = e.administra321 ? con321(medido) : medido
      const gt = datos.gestion_321
      const kTarifa = !e.ajuste || e.ajuste.con321 === e.administra321 ? 1 : e.administra321 ? 1 + gt.tarifa_pct / 100 : 1 / (1 + gt.tarifa_pct / 100)
      const kOcup = !e.ajuste || e.ajuste.con321 === e.administra321 ? 1 : ((1 + gt.ingreso_pct / 100) / (1 + gt.tarifa_pct / 100)) ** (e.administra321 ? 1 : -1)
      const propia = e.ajuste?.tarifas[g.clave] ? Math.round(e.ajuste.tarifas[g.clave] * kTarifa) : undefined
      const ocup = e.ajuste?.ocupacion != null ? Math.min(100, Number((e.ajuste.ocupacion * kOcup).toFixed(1))) : null
      const m = propia || ocup != null ? { ...conGestion, tarifa: propia || conGestion.tarifa, ocupacion: ocup ?? conGestion.ocupacion, origen: 'Tu propio supuesto' } : conGestion
      const n = 30 * (m.ocupacion / 100) * g.cant
      const b = n * m.tarifa
      noches += n; bruto += b; limpieza += n * op.limpieza_por_noche
      const neto = b * (1 - op.comision_plataforma_pct / 100) - n * op.limpieza_por_noche - (op.servicios_mes_unidad + op.mantenimiento_mes_unidad) * g.cant
      porTipo.push({ clave: g.clave, etiqueta: g.etiqueta, cant: g.cant, mercado: m, medido, noches: n, bruto: b, ganancia: e.administra321 ? Math.max(0, neto) * (1 - datos.gestion_321.pct / 100) : neto })
    }
    if (!faltaDato) {
      const comision = bruto * op.comision_plataforma_pct / 100
      const servicios = op.servicios_mes_unidad * suites.length
      const mantenimiento = op.mantenimiento_mes_unidad * suites.length
      const operativo = bruto - comision - limpieza - servicios - mantenimiento - mensualFijo
      const gestion = e.administra321 ? Math.max(0, operativo) * datos.gestion_321.pct / 100 : 0
      const ganancia = operativo - gestion
      const mesInicio = mesDeSemana(semanaRenta)
      const total = inversionConIva   // lo que de verdad paga el cliente: con IVA
      const mesRecupera = ganancia > 0 ? mesInicio - 1 + Math.ceil(total / ganancia) : null
      renta = {
        noches, bruto, comision, limpieza, servicios, mantenimiento, internet: mensualFijo, operativo, gestion, ganancia,
        roi: total > 0 ? (ganancia * 12) / total * 100 : 0, mesInicio, mesRecupera, cincoAnios: ganancia * Math.max(0, 60 - (mesInicio - 1)), porTipo,
      }
    }
  }
  return { lineas, modulos, contenedores, m2, suites, base, ahorroAcometida, flete, obraM2: (base - ahorroAcometida + flete) / m2, extras, porCotizar, inversion, iva, inversionConIva, mensualFijo, semanas, semanaRenta, renta }
}
