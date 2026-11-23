// Recursos de entrega de «Líneas y ofertas» que no tenían página (dirección general 2026-11-23, «dale» de Byron: «coherente con el contenido
// y recurso»). Se ven en crm.321archlab.com/recurso/<id> y los entrega el agente después de las preguntas de calificación.
// Ningún número se escribe aquí: RETORNO y RENTA salen del MISMO motor y la MISMA fuente que la calculadora de /cargotectura
// (lib/calculadora-proyecto.ts: precios vivos del Catálogo 321, flete, operación, gestión de 321 y AirROI por ciudad). Si cambia un precio
// o el dato de mercado, cambia aquí también (precio único).
import { CIUDADES, DATOS, MERCADO, PRODUCTOS, aplicarPrecios, calcular, con321, mercadoDe, type Ciudad, type Mercado, type Resultado } from '@/lib/calculadora-proyecto'
import { preciosCargotectura } from '@/lib/precios/servidor'

export const RECURSOS_PUBLICOS = ['retorno', 'renta', 'presupuesto'] as const
export type RecursoPublico = typeof RECURSOS_PUBLICOS[number]

export interface CasoRetorno { producto: string; nombre: string; con321: Resultado; solo: Resultado }

/** RETORNO: los números de una cabaña en contenedor para Airbnb en la ciudad del caso (Olón), administrada por 321 y por su dueño. */
export async function casoRetorno(ciudadId = 'olon', productos = ['m30-suite', 'm60-2x30']): Promise<{ ciudad: Ciudad; casos: CasoRetorno[] } | null> {
  aplicarPrecios(await preciosCargotectura().catch(() => null))   // precios vivos; si la base no responde, los del repo
  const ciudad = CIUDADES.find((c) => c.id === ciudadId)
  if (!ciudad) return null
  const casos: CasoRetorno[] = []
  for (const id of productos) {
    const p = PRODUCTOS.find((x) => x.id === id)
    if (!p) continue
    const base = { sel: { [id]: 1 }, uso: 'airbnb' as const, acabado: 'lujo' as const, ciudad, extras: [] }
    const con = calcular({ ...base, administra321: true }), solo = calcular({ ...base, administra321: false })
    if (con?.renta && solo?.renta) casos.push({ producto: id, nombre: p.nombre, con321: con, solo })
  }
  return casos.length ? { ciudad, casos } : null
}

export interface ZonaRenta { id: string; label: string; zona: string; url: string; porDorm: { dorm: number; medido: Mercado; conGestion: Mercado; brutoMes: number; brutoMesCon: number }[] }

/** RENTA: lo que factura al mes un departamento en Airbnb por zona y dormitorios (anuncios activos de AirROI), solo donde hay dato. */
export function rentaPorZona(): { zonas: ZonaRenta[]; fuente: string; periodo: string } {
  const zonas: ZonaRenta[] = CIUDADES.map((c) => {
    const porDorm = [1, 2, 3].map((dorm) => {
      const medido = mercadoDe(c, 'airbnb', dorm)
      if (!medido || !(c.por_dormitorios as Record<string, unknown>)[String(dorm)]) return null   // solo el dato exacto de ese número de dormitorios
      const conGestion = con321(medido)
      return { dorm, medido, conGestion, brutoMes: 30 * (medido.ocupacion / 100) * medido.tarifa, brutoMesCon: 30 * (conGestion.ocupacion / 100) * conGestion.tarifa }
    }).filter((x): x is NonNullable<typeof x> => !!x)
    return { id: c.id, label: c.label, zona: c.zona, url: c.url, porDorm }
  }).filter((z) => z.porDorm.length)
  return { zonas, fuente: MERCADO.fuente, periodo: MERCADO.periodo }
}

export const OPERACION = DATOS.operacion
export const GESTION = DATOS.gestion_321

/** PRESUPUESTO: lo que hay que revisar antes de construir (sin cifras: los números los pone el presupuesto con precios unitarios). */
export const LISTA_PRESUPUESTO: { titulo: string; items: string[] }[] = [
  { titulo: 'El terreno y sus papeles', items: [
    'La escritura está a tu nombre (o de quien firma) y el terreno está libre de hipotecas, embargos o juicios.',
    'Tienes el certificado de gravámenes actualizado del Registro de la Propiedad.',
    'Los linderos y el área de la escritura coinciden con lo que hay en el sitio (si no, levantamiento topográfico).',
    'Los impuestos prediales están al día.',
  ] },
  { titulo: 'Lo que permite construir el municipio', items: [
    'Tienes el informe de regulación del municipio (en Quito, el IRM): altura, retiros, ocupación del suelo y uso permitido.',
    'Lo que quieres construir cabe en esa norma (pisos, metros y uso). Si no, se ajusta el diseño antes de presupuestar.',
    'Sabes qué permisos pide tu municipio para obra nueva o remodelación y cuánto tardan.',
  ] },
  { titulo: 'El suelo y los servicios', items: [
    'El terreno tiene acceso para que entren materiales (y, si es cargotectura, una grúa).',
    'Hay agua, luz y alcantarillado en el lindero, o sabes cómo se conectan (y quién lo autoriza).',
    'Para más de un piso o en pendiente, tienes o vas a pedir un estudio de suelos.',
  ] },
  { titulo: 'El diseño', items: [
    'Tienes planos arquitectónicos con cotas (no solo una idea o una foto de referencia).',
    'Están definidos los acabados: pisos, baños, cocina, ventanas y fachada. Cada acabado cambia el presupuesto.',
    'Si hay estructura, instalaciones eléctricas o sanitarias nuevas, hay planos de cada una.',
  ] },
  { titulo: 'El dinero y el tiempo', items: [
    'Sabes con cuánto cuentas y cómo lo vas a pagar (contado, por avance de obra o con crédito).',
    'Si es con crédito, ya preguntaste al banco qué papeles pide y cuánto financia.',
    'Tienes una fecha meta para empezar y otra para terminar.',
    'Dejas un margen para imprevistos: toda obra tiene alguno.',
  ] },
  { titulo: 'Con eso, el presupuesto', items: [
    'Con los planos y los acabados definidos, 321 arma tu presupuesto por cantidades de obra y análisis de precios unitarios: cada rubro con su cantidad y su precio.',
    'El presupuesto dice qué incluye y qué no, la forma de pago y el plazo.',
  ] },
]
