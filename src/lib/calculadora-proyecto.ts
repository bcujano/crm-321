// Calculadora de /proyectos («Arma el tuyo»): el cliente arma su proyecto con varios módulos de la línea de 321 y ve
// inversión, tiempos y renta reales.
//
// Cada número sale de un dato con su origen (reglas C y F):
//  · precio de cada módulo por acabado y región → modelo de costos de 321 (src/data/cargotectura-productos.json, que genera
//    scripts/presupuesto/cargotectura.py: cantidades de obra × CAMICON, CYPE, APU públicos y datos de 321; precio = Alto costo + 20 %; Lujo costo + 30 % con techo $699/m² y piso + 20 %, salvo unidades pequeñas de Costa y Amazonía a + 15 %);
//  · extras → CAMICON o la lista oficial del fabricante o distribuidor (src/data/calculadora-proyecto.json);
//  · ocupación y tarifa → AirROI por ciudad y por número de dormitorios de cada suite (src/data/mercado-alquiler.json);
//    la diferencia de una gestión profesional → AirROI (mediana de los mercados que publica);
//  · comisión de Airbnb → su centro de ayuda; costos de operación y tiempos de obra → 321.
// Si falta un dato, la cuenta no aparece: no se rellena.
import datos from '@/data/calculadora-proyecto.json'
import mercado from '@/data/mercado-alquiler.json'
import linea from '@/data/cargotectura-productos.json'
import costos from '@/data/cargotectura-costos.json'
import percentiles from '@/data/mercado-percentiles.json'

export type Uso = 'airbnb' | 'glamping' | 'hotel' | 'casa' | 'oficina' | 'local'
export type AcabadoId = 'alto' | 'lujo'
export type ZonaModelo = 'sierra' | 'costa' | 'oriente'
export type Ciudad = Omit<(typeof mercado.ciudades)[number], 'anuncios' | 'por_dormitorios'> & { anuncios: number | null; por_dormitorios: Record<string, { tarifa: number; ocupacion: number; anuncios: number | null }> }
export type Amenidad = (typeof datos.amenidades)[number] & {
  zonas_excluidas?: string[]; motivo_zona?: string; requiere_acabado?: string[]; motivo_acabado?: string
  incluida_en?: string[]; motivo_incluida?: string; mensual?: number; con_iva?: boolean; precio_cliente?: boolean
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
/** Precio por acabado y región de cada producto publicado en el Catálogo 321 (id del producto → alto/lujo → sierra/costa/oriente). */
export type PreciosVivos = Record<string, Partial<Record<AcabadoId, Partial<Record<ZonaModelo, number>>>>>
/** Precio por unidad de un producto, sin IVA (el mismo con cualquier cantidad). */
export function precioUnidad(p: Producto, acabado: AcabadoId, zona: ZonaModelo): number {
  return Math.round((p.precios as Record<string, Record<string, { precio: number }>>)[acabado][zona].precio)
}
/** Flete de un contenedor hasta la obra en esa ciudad: 0 en Quito y los valles (en la Costa se compra en Guayaquil, junto al puerto). */
export function fleteContenedor(c: Ciudad): number {
  return !datos.flete.sin_flete.includes(c.id) && c.zona !== 'Quito y valles' ? datos.flete.precio : 0
}
/** Precio de un módulo puesto en la obra, sin IVA: su precio más el flete de sus contenedores (Byron, 2026-11-03: «incluyelo en el
 *  costo… no quiero numero que no cuadre»). Así la suma de las tarjetas da el subtotal. */
export function precioModulo(p: Producto, acabado: AcabadoId, c: Ciudad): number {
  return precioUnidad(p, acabado, zonaModelo(c)) + fleteContenedor(c) * p.contenedores
}
/** Pone los precios vivos del Catálogo 321 sobre los del archivo del repo (que queda como respaldo si la base no responde).
 *  Así cambiar un precio en su fuente se ve en la página, la calculadora y el PDF sin desplegar. Alto y Lujo (Byron, 2026-11-03). */
export function aplicarPrecios(vivos: PreciosVivos | null | undefined) {
  if (!vivos) return
  for (const p of PRODUCTOS) {
    for (const a of ['alto', 'lujo'] as AcabadoId[]) {
      const v = vivos[p.id]?.[a]
      if (!v) continue
      for (const z of ['sierra', 'costa', 'oriente'] as ZonaModelo[]) {
        if (Number(v[z]) > 0) p.precios[a][z].precio = Number(v[z])
      }
    }
  }
}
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

/** Un proyecto puede mezclar tipos (oficina + hotel + casa): cada módulo es de renta (suites), casa, oficina o local. */
export type Categoria = 'renta' | 'casa' | 'oficina' | 'local'
export const categoriaDe = (p: Producto): Categoria => (p.usos.includes('airbnb') ? 'renta' : (p.usos[0] as Categoria))
export const esRenta = (u: Uso) => usoDe(u).renta
/** Suites de renta del proyecto: define si es Airbnb (hasta 4), glamping (5 a 7) o hotel (8 o más). */
export function suitesRenta(sel: Seleccion): number {
  return PRODUCTOS.reduce((t, p) => t + (categoriaDe(p) === 'renta' ? (sel[p.id] || 0) * p.unidades : 0), 0)
}
/** Categorías que lleva lo elegido, en el orden de la lista de usos. */
export function categoriasDe(sel: Seleccion): Categoria[] {
  const c = new Set(PRODUCTOS.filter((p) => (sel[p.id] || 0) > 0).map(categoriaDe))
  return (['renta', 'casa', 'oficina', 'local'] as Categoria[]).filter((k) => c.has(k))
}
/** El uso con que se calcula y se dibuja: si hay suites de renta, el que corresponde a su número; si no, el tipo que lleva
 *  (o, mezclando tipos sin renta, el que se está mirando). Con nada elegido, el que se está mirando. */
export function usoEfectivo(sel: Seleccion, mirando: Uso): Uso {
  const cats = categoriasDe(sel)
  if (cats.includes('renta')) {
    const n = suitesRenta(sel)
    return n >= datos.suites_por_uso.hotel ? 'hotel' : n >= datos.suites_por_uso.glamping ? 'glamping' : 'airbnb'
  }
  if (!cats.length) return mirando
  return cats.includes(mirando as Categoria) ? mirando : (cats[0] as Uso)
}
/** Todos los usos que lleva el proyecto (para saber qué extras aplican). */
export function usosDelProyecto(sel: Seleccion, uso: Uso): Uso[] {
  const cats = categoriasDe(sel)
  if (!cats.length) return [uso]
  return cats.map((k) => (k === 'renta' ? (esRenta(uso) ? uso : 'airbnb') : (k as Uso)))
}

/** Región del modelo de costos según la zona de la ciudad (protección del acero, techo y transporte cambian). */
export function zonaModelo(c: Ciudad): ZonaModelo {
  if (c.zona === 'Playa' || c.zona === 'Galápagos') return 'costa'
  if (c.zona === 'Oriente') return 'oriente'
  return 'sierra'
}

export type EstadoAmenidad = { a: Amenidad; disponible: boolean; incluida: boolean; motivo: string | null }
export function estadoAmenidades(uso: Uso | Uso[], acabado: AcabadoId, zona: string): EstadoAmenidad[] {
  const usos = Array.isArray(uso) ? uso : [uso]
  return AMENIDADES.map((a) => {
    if (!usos.some((u) => a.usos.includes(u))) return { a, disponible: false, incluida: false, motivo: 'No aplica a este uso' }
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
  // Un precio que 321 ya fijó para el cliente (precio_cliente) se usa tal cual, sin sumarle indirectos ni utilidad.
  const k = a.precio_cliente ? 1 : (1 + linea.indirectos) * (1 + linea.utilidad_extras)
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

/** m² de la construcción tradicional (bloque, cemento, hierro) de lujo en esa región (comparable de cargotectura.py): con eso se compara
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
/** `unitario`: precio del módulo con su flete; `sinFlete`: el mismo sin el flete (para el precio por m² del módulo). */
export type LineaInversion = { id: string; nombre: string; cant: number; /** m² de un módulo de la línea. */ m2: number; unitario: number; sinFlete: number; precio: number }
export type Renta = {
  noches: number; bruto: number; comision: number; limpieza: number; servicios: number; mantenimiento: number; internet: number
  operativo: number; gestion: number; ganancia: number; roi: number; mesInicio: number; mesRecupera: number | null; diezAnios: number
  /** Lo que se recupera con la renta, con IVA: todo el proyecto o, con tipos mezclados, solo la parte de renta (la base de roi y mesRecupera). */
  inversion: number
  porTipo: { clave: string; etiqueta: string; cant: number; mercado: Mercado; medido: Mercado; noches: number; bruto: number; ganancia: number }[]
}
export type Resultado = {
  lineas: LineaInversion[]; modulos: number; contenedores: number; m2: number; suites: Suite[]
  /** base: los módulos con su flete; flete: la parte de flete que ya va dentro de base (no se suma otra vez). */
  base: number; flete: number
  /** Precio por m² de la obra (los módulos puestos en la obra, sin extras), sin IVA: lo que se compara con la construcción tradicional. */
  obraM2: number
  extras: { id: string; nombre: string; total: number }[]; porCotizar: string[]
  /** Precio sin IVA: módulos con su flete y extras. */
  inversion: number; iva: number; inversionConIva: number
  mensualFijo: number; semanas: number | null; semanaRenta: number | null; renta: Renta | null
}

const mesDeSemana = (s: number) => Math.floor(s / 4.345) + 1

export function calcular(e: { sel: Seleccion; uso: Uso; acabado: AcabadoId; ciudad: Ciudad; extras: string[]; administra321: boolean; ajuste?: Ajuste | null }): Resultado | null {
  const zona = zonaModelo(e.ciudad)
  const elegidos = PRODUCTOS.map((p) => ({ p, cant: Math.max(0, Math.floor(e.sel[p.id] || 0)) })).filter((x) => x.cant > 0)
  if (!elegidos.length) return null
  const lineas: LineaInversion[] = elegidos.map(({ p, cant }) => {
    const unitario = precioModulo(p, e.acabado, e.ciudad)
    return { id: p.id, nombre: p.nombre, cant, m2: p.m2, unitario, sinFlete: precioUnidad(p, e.acabado, zona), precio: unitario * cant }
  })
  const modulos = elegidos.reduce((s, x) => s + x.cant, 0)
  const contenedores = elegidos.reduce((s, x) => s + x.cant * x.p.contenedores, 0)
  const m2 = elegidos.reduce((s, x) => s + x.cant * x.p.m2, 0)
  const suites: Suite[] = elegidos.flatMap(({ p, cant }) => Array.from({ length: cant }, () => p.suites.map((s) => ({ ...s, producto: p.id }))).flat())
  const base = lineas.reduce((s, l) => s + l.precio, 0)
  // Flete: ya va dentro del precio de cada módulo (precioModulo); aquí solo se informa cuánto es.
  const flete = fleteContenedor(e.ciudad) * contenedores

  const estados = estadoAmenidades(usosDelProyecto(e.sel, e.uso), e.acabado, e.ciudad.zona)
  const elegidas = estados.filter((s) => s.disponible && !s.incluida && e.extras.includes(s.a.id))
  const extras = elegidas.filter((s) => s.a.precio !== null).map((s) => {
    const total = s.a.por === 'proyecto' ? precioAmenidad(s.a, 0) || 0
      : s.a.por === 'unidad' ? (precioAmenidad(s.a, 0) || 0) * suites.length
      : elegidos.reduce((t, x) => t + (precioAmenidad(s.a, x.p.m2) || 0) * x.cant, 0)
    return { id: s.a.id, nombre: s.a.nombre, total }
  })
  const porCotizar = elegidas.filter((s) => s.a.precio === null).map((s) => s.a.nombre)
  const sumaExtras = extras.reduce((s, x) => s + x.total, 0)
  const inversion = base + sumaExtras
  const iva = Math.round(inversion * linea.iva)
  const inversionConIva = inversion + iva
  const mensualFijo = estados.filter((s) => s.disponible && e.extras.includes(s.a.id)).reduce((s, x) => s + (x.a.mensual || 0), 0)
  const semanas = semanasObra(elegidos.map((x) => ({ m2: x.p.m2, cant: x.cant })))
  const semanaRenta = semanas === null ? null : semanas + datos.tiempos.semanas_lanzamiento

  let renta: Renta | null = null
  // Con tipos mezclados, la renta solo cuenta las suites de renta y se compara con lo que cuesta esa parte (su proporción de la obra).
  const deRenta = elegidos.filter((x) => categoriaDe(x.p) === 'renta')
  const suitesDeRenta = suites.filter((s) => deRenta.some((x) => x.p.id === s.producto))
  const baseRenta = deRenta.reduce((t, x) => t + precioModulo(x.p, e.acabado, e.ciudad) * x.cant, 0)
  if (usoDe(e.uso).renta && suitesDeRenta.length > 0 && semanaRenta !== null) {
    const op = datos.operacion
    const grupos = new Map<string, { clave: string; etiqueta: string; dorm: number; cant: number }>()
    for (const s of suitesDeRenta) {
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
      const servicios = op.servicios_mes_unidad * suitesDeRenta.length
      const mantenimiento = op.mantenimiento_mes_unidad * suitesDeRenta.length
      const operativo = bruto - comision - limpieza - servicios - mantenimiento - mensualFijo
      const gestion = e.administra321 ? Math.max(0, operativo) * datos.gestion_321.pct / 100 : 0
      const ganancia = operativo - gestion
      const mesInicio = mesDeSemana(semanaRenta)
      const total = base > 0 ? inversionConIva * (baseRenta / base) : inversionConIva   // lo que de verdad paga el cliente por la parte de renta: con IVA
      const mesRecupera = ganancia > 0 ? mesInicio - 1 + Math.ceil(total / ganancia) : null
      renta = {
        noches, bruto, comision, limpieza, servicios, mantenimiento, internet: mensualFijo, operativo, gestion, ganancia,
        roi: total > 0 ? (ganancia * 12) / total * 100 : 0, mesInicio, mesRecupera, diezAnios: ganancia * Math.max(0, 120 - (mesInicio - 1)), porTipo, inversion: total,
      }
    }
  }
  return { lineas, modulos, contenedores, m2, suites, base, flete, obraM2: base / m2, extras, porCotizar, inversion, iva, inversionConIva, mensualFijo, semanas, semanaRenta, renta }
}

/** Escenario de arranque (Byron, 2026-10-31): que el proyecto se recupere entre 5 y 8 años con números de un anuncio de lujo bien
 *  gestionado, sin pasar lo que de verdad logran los mejores de esa ciudad. Primero sube la ocupación hasta la del 25 % de anuncios
 *  que más se llena; si no alcanza, sube el precio por noche hasta el del 10 % más caro (los dos topes los publica AirROI por ciudad).
 *  Se detiene en cuanto llega a 5 años. Si la ciudad no tiene esos datos, no ajusta nada (regla C). */
export const RETORNO_META = { minimo: 5, maximo: 8 }
export type Escenario = {
  ajuste: Ajuste | null; anios: number | null; ajustado: boolean
  ocupacion: { usada: number; mercado: number; tope: number | null } | null
  precio: { subePct: number; tope: number | null } | null
  llegaAlMaximo: boolean
}
type Percentiles = { tarifa?: { p90?: number | null; p75?: number | null }; ocupacion?: { p90?: number | null; p75?: number | null } }

export function escenarioRetorno(e: { sel: Seleccion; uso: Uso; acabado: AcabadoId; ciudad: Ciudad; extras: string[]; administra321: boolean }, pct: Percentiles | null): Escenario {
  const sinAjuste = (anios: number | null): Escenario => ({ ajuste: null, anios, ajustado: false, ocupacion: null, precio: null, llegaAlMaximo: anios !== null && anios <= RETORNO_META.maximo })
  const base = calcular({ ...e, ajuste: null })?.renta
  if (!base) return sinAjuste(null)
  const anios = (x: Renta | null | undefined) => (x?.mesRecupera ? (x.mesRecupera - (x.mesInicio - 1)) / 12 : null)
  const a0 = anios(base)
  if (a0 !== null && a0 <= RETORNO_META.minimo) return sinAjuste(a0)
  if (!pct) return sinAjuste(a0)
  const suites = base.porTipo.reduce((s, t) => s + t.cant, 0) || 1
  const ocuMercado = base.porTipo.reduce((s, t) => s + t.mercado.ocupacion * t.cant, 0) / suites
  const topeOcu = pct.ocupacion?.p75 ?? null
  const relTarifa = pct.tarifa?.p90 && e.ciudad.tarifa ? pct.tarifa.p90 / e.ciudad.tarifa : null
  const listo = (x: Renta | null | undefined) => { const a = anios(x); return a !== null && a <= RETORNO_META.minimo }
  const con = (ocupacion: number | null, tarifas: Record<string, number>) => {
    const ajuste: Ajuste = { ocupacion, tarifas, con321: e.administra321 }
    return { ajuste, renta: calcular({ ...e, ajuste })?.renta }
  }
  // 1 · Ocupación, de a un punto, hasta la del 25 % de anuncios que más se llena.
  let ocu: number | null = null
  let ultimo = { ajuste: null as Ajuste | null, renta: base as Renta | null | undefined }
  if (topeOcu && topeOcu > ocuMercado) {
    for (let o = Math.ceil(ocuMercado); o <= Math.floor(topeOcu); o++) {
      ultimo = con(o, {}); ocu = o
      if (listo(ultimo.renta)) break
    }
  }
  // 2 · Precio por noche: todas las suites suben en la misma proporción, cada una sin pasar el precio de lujo de la ciudad.
  let sube = 0
  if (!listo(ultimo.renta) && relTarifa) {
    const topes = Object.fromEntries(base.porTipo.map((t) => [t.clave, Math.round(t.medido.tarifa * relTarifa)]))
    for (let f = 1.02; f <= 4; f += 0.02) {
      const tarifas = Object.fromEntries(base.porTipo.map((t) => [t.clave, Math.min(topes[t.clave], Math.round(t.mercado.tarifa * f))]))
      ultimo = con(ocu, tarifas); sube = Math.round((f - 1) * 100)
      if (listo(ultimo.renta) || base.porTipo.every((t) => tarifas[t.clave] >= topes[t.clave])) break
    }
  }
  if (!ultimo.ajuste) return sinAjuste(a0)
  const a1 = anios(ultimo.renta)
  return {
    ajuste: ultimo.ajuste, anios: a1, ajustado: true,
    ocupacion: ocu !== null ? { usada: ocu, mercado: Math.round(ocuMercado * 10) / 10, tope: topeOcu } : null,
    precio: sube > 0 ? { subePct: sube, tope: pct.tarifa?.p90 ?? null } : null,
    llegaAlMaximo: a1 !== null && a1 <= RETORNO_META.maximo,
  }
}

/** Ejemplo del resumen de /cargotectura (Byron, 2026-11-04: «el ejemplo más rentable en Cumbayá»): de los módulos de renta, uno solo,
 *  en lujo, administrado por 321 y con el mismo escenario de arranque que muestra la calculadora, el de mayor rentabilidad. La ciudad
 *  sale de `resumen.ciudad` (datos, no código). null si la ciudad no existe o ningún módulo da renta (regla C). */
export function ejemploMasRentable(ciudadId = (datos as { resumen?: { ciudad?: string } }).resumen?.ciudad || '') {
  const ciudad = CIUDADES.find((c) => c.id === ciudadId)
  if (!ciudad) return null
  let mejor: { producto: Producto; r: Resultado; ciudad: Ciudad; tradicionalM2: number } | null = null
  for (const p of PRODUCTOS.filter((x) => categoriaDe(x) === 'renta')) {
    const e = { sel: { [p.id]: 1 }, uso: 'airbnb' as Uso, acabado: 'lujo' as AcabadoId, ciudad, extras: [] as string[], administra321: true }
    const r = calcular({ ...e, ajuste: escenarioRetorno(e, percentilesDe(ciudad.id)).ajuste })
    if (r?.renta && r.renta.ganancia > 0 && (!mejor || r.renta.roi > mejor.r.renta!.roi)) mejor = { producto: p, r, ciudad, tradicionalM2: tradicional(ciudad, 'lujo').m2 }
  }
  return mejor
}

/** Percentiles publicados de la ciudad (tarifa y ocupación); null si la página no los trae. */
export function percentilesDe(id: string): Percentiles | null {
  const c = (percentiles.ciudades as Record<string, Percentiles | undefined>)[id] || (id === 'otra' ? (percentiles.pais as Percentiles) : undefined)
  return c && (c.tarifa?.p90 || c.ocupacion?.p75) ? c : null
}
