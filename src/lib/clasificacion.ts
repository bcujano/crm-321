// Clasificación de leads: UNA sola función para todo el CRM.
//
// Por qué existe (auditoría del 2026-09-27): de 203 leads, 176 pedían lo mismo —cabaña, suite o
// container para Airbnb— y el CRM los repartía en cinco familias. «airbnb» caía en arriendo, «cabaña» en
// construcción convencional. Así, «el cliente de vivienda» salía con $21.000, que era el eco del anuncio
// de la suite, no el mercado. Byron: «la premisa es mantener los números lo más descontaminados posible».
//
// Reglas de uso:
//   · Toda entrada de leads (WhatsApp, web, simulador, llamadas) clasifica con `clasificarLead`.
//   · Toda cuenta sobre demanda clasifica con `clasificarLead` en el momento, no con lo guardado: si se
//     mejora una regla, todos los números se corrigen solos.
//   · Se lee solo lo que escribió el CLIENTE: las respuestas del agente siempre mencionan containers y
//     contaminarían la clasificación.
//   · Las reglas se evalúan en orden y gana la primera. Son datos, no lógica: para otra inmobiliaria se
//     cambia la tabla `REGLAS`, no el código que la usa.
import type { ServiceType } from '@/types'

export type Familia =
  | 'modular'        // unidades habitables tipo container / cabaña / suite, casi siempre para renta corta
  | 'vivienda'       // casa o vivienda de construcción convencional
  | 'compraventa'    // comprar o vender un inmueble existente (casa, departamento, edificio, lote)
  | 'arriendo'       // arriendo tradicional de largo plazo
  | 'remodelacion'
  | 'servicios'      // avalúo, inspección, diseño, consultoría
  | 'servicios_ia'   // AiUDA: agentes e IA para empresas (otra línea de negocio)
  | 'turistico'      // proyecto turístico o de renta corta (Airbnb, hotel, hostal, glamping) sin pedir un producto modular concreto
  | 'aporte_terreno' // dueño de un terreno que lo aportaría a un desarrollo inmobiliario (aporte, permuta, socio)
  | 'venta_terreno'  // dueño de un terreno que quiere venderlo
  | 'sin_clasificar'

export const NOMBRE_FAMILIA: Record<Familia, string> = {
  modular: 'Cargotectura y modular',
  vivienda: 'Vivienda convencional',
  compraventa: 'Compra y venta de inmuebles',
  arriendo: 'Arriendo',
  remodelacion: 'Remodelación',
  servicios: 'Servicios profesionales',
  servicios_ia: 'Servicios de IA',
  turistico: 'Proyectos turísticos y Airbnb',
  aporte_terreno: 'Aportantes de terreno',
  venta_terreno: 'Venta de terreno',
  sin_clasificar: 'Sin clasificar',
}

/** El tipo de servicio que se guarda en el lead para cada familia. */
export const SERVICIO_DE_FAMILIA: Record<Familia, ServiceType> = {
  modular: 'cargotectura',
  vivienda: 'construccion_convencional',
  compraventa: 'corretaje_venta',
  arriendo: 'corretaje_arriendo',
  remodelacion: 'remodelacion',
  servicios: 'consultoria',
  servicios_ia: 'agente_ia',
  turistico: 'cargotectura',
  aporte_terreno: 'consultoria',
  venta_terreno: 'corretaje_venta',
  sin_clasificar: 'otro',
}

/** En orden: gana la primera que coincide. */
export const REGLAS: { familia: Familia; patron: RegExp; nombre: string }[] = [
  // Línea AiUDA (Byron, 2026-11-07: «aiuda es todo lo que se refiere a ia»): va primero para que «un agente de IA para mi hotel» no caiga en turístico.
  { familia: 'servicios_ia', nombre: 'IA para empresas (AiUDA)', patron: /aiuda|sistemas? (con|de) ia\b|agentes? (de )?ia\b|servicios (de )?ia\b|chatbot|automatizar (mi|la) empresa|inteligencia artificial|\bia inmobiliaria|crm (con|de) ia\b/i },
  // Terrenistas: se evalúan primero porque «terreno» aparece también en quien quiere construir su casa.
  { familia: 'venta_terreno', nombre: 'dueño de terreno que quiere vender', patron: /vender (mi|el|un|este|nuestro)?\s*(terreno|lote|predio)|(terreno|lote|predio) (que )?(quiero|queremos|deseo) vender|(mi|el) (terreno|lote|predio).{0,40}(en venta|a la venta|vender)|tengo (un )?(terreno|lote).{0,40}vender|venta de (mi |un )?(terreno|lote)/i },
  { familia: 'aporte_terreno', nombre: 'aportante de terreno para desarrollo', patron: /permut|aport(ar|e|o|ante|antes)\b.{0,30}(terreno|lote|predio)|(terreno|lote|predio).{0,40}(aport|permut|socio|asociar|desarrollo inmobiliario|desarrollar (un )?(edificio|proyecto))|asociar(me|nos)? .{0,40}(terreno|lote)|(terreno|lote|predio).{0,80}(desarrollador|aportarl[oa]\b)|co-?desarroll|desarrollador(es)? .{0,30}(terreno|lote)/i },
  // Black Friday es solo de cargotectura (Byron, 2026-11-11): «casa de lujo 60 m² Black Friday» es un container, no vivienda convencional.
  { familia: 'modular', nombre: 'container, cabaña, suite o Airbnb', patron: /black ?friday|container|contenedor|cargotect|kaiyowai|caba[ñn]a|cabina|\bsuite|glamping|modular|prefabricad|airbnb|casa de campo|duplex|d[uú]plex|cafeter[ií]a|\b(15|20|32|40|45) ?m2\b/i },
  { familia: 'turistico', nombre: 'proyecto turístico o de renta corta', patron: /airbnb|renta (corta|vacacional|tur[ií]stica)|tur[ií]stic|hostal|hotel|eco ?lodge|hospedaje|alojamiento|booking/i },
  { familia: 'remodelacion', nombre: 'remodelación', patron: /remodel|showroom|adecuaci[oó]n/i },
  { familia: 'servicios', nombre: 'avalúo, inspección o diseño', patron: /aval[uú]o|inspecci[oó]n|planos|dise[nñ]o arquitect|consultor/i },
  { familia: 'arriendo', nombre: 'arriendo de largo plazo', patron: /arriend|alquil|renta mensual/i },
  { familia: 'compraventa', nombre: 'compra o venta de inmueble', patron: /edificio|departamento|\bdpto|comprar|\bcompra\b|vender|\blote\b|terreno en venta|propiedad|le paysage|prados/i },
  { familia: 'vivienda', nombre: 'vivienda convencional', patron: /vivienda|casa de \d|habitaciones|dormitorios|\bcasa\b|construir|construcci[oó]n tradicional/i },
]

/** Mensajes que escribe Meta por defecto al tocar un anuncio: son prueba de que el lead vino de ahí. */
const MENSAJE_DE_ANUNCIO = /quiero m[aá]s informaci[oó]n (de|sobre)|me interesa (este|el) (anuncio|producto)|vi (su|tu) anuncio|precio (inicial )?de \$/i

export type EntradaLead = {
  nombre?: string | null
  servicio_detalle?: string | null
  tipo_proyecto?: string | null
  notas?: string | null
  tags?: string[] | null
}

export type Clasificacion = {
  familia: Familia
  service_type: ServiceType
  regla: string
  es_prueba: boolean
  vino_de_anuncio: boolean
}

/** Solo lo que escribió el cliente dentro de las notas del CRM («Cliente: … ->»). */
export function textoDelCliente(notas?: string | null) {
  return [...String(notas || '').matchAll(/Cliente:\s*([\s\S]*?)(?:->|\n\[|$)/g)].map((m) => m[1]).join(' ')
}

export function clasificarLead(l: EntradaLead): Clasificacion {
  const cliente = textoDelCliente(l.notas)
  // Se evalúa el texto del cliente junto con el resumen. Probado con los 203 leads reales: leer solo al
  // cliente hacía que una palabra suelta («casa») le ganara a la señal fuerte del resumen («Suite
  // Container»), y 7 leads de container se iban a vivienda.
  const texto = [l.servicio_detalle, l.tipo_proyecto, cliente].filter(Boolean).join(' ')
  const es_prueba = /\bprueba\b|\btest\b|\bdemo\b/i.test(`${l.nombre || ''} ${l.servicio_detalle || ''}`)
    || (l.tags || []).some((t) => /prueba|test/i.test(t))
  const regla = REGLAS.find((r) => r.patron.test(texto))
  const familia: Familia = regla?.familia || ((l.tags || []).some((t) => /aiuda/i.test(t)) ? 'servicios_ia' : 'sin_clasificar')
  return {
    familia,
    service_type: SERVICIO_DE_FAMILIA[familia],
    regla: regla?.nombre || 'ninguna regla coincide',
    es_prueba,
    vino_de_anuncio: MENSAJE_DE_ANUNCIO.test(cliente) || MENSAJE_DE_ANUNCIO.test(String(l.servicio_detalle || '')),
  }
}

/**
 * ¿Este presupuesto es eco de un precio publicado? Un lead que responde «23.000» a un anuncio de una
 * suite de $23.000 no está diciendo cuánto puede pagar: está repitiendo el anuncio. Se descarta
 * cualquier valor igual (±1 %) a un precio del catálogo o de un anuncio.
 */
export function esEcoDePrecio(valor: number, publicados: number[]) {
  return publicados.some((p) => p > 0 && Math.abs(valor - p) / p <= 0.01)
}

/**
 * La clasificación de un lead para contar: la GUARDADA si existe (familia, prueba, anuncio) y, si no, la
 * calculada. Desde el 2026-09-27 la conversación ya no vive en las notas sino en Actividad, así que
 * recalcular sobre las notas perdería el texto del cliente; la guardada se hizo con todo.
 */
export function clasificacionDe(l: EntradaLead & { familia?: string | null; es_prueba?: boolean | null; clasificacion?: { vino_de_anuncio?: boolean } | null }): Clasificacion {
  const c = clasificarLead(l)
  const f = l.familia as Familia | undefined
  if (!f || !(f in NOMBRE_FAMILIA)) return c
  return {
    ...c, familia: f, service_type: SERVICIO_DE_FAMILIA[f],
    es_prueba: l.es_prueba ?? c.es_prueba,
    vino_de_anuncio: l.clasificacion?.vino_de_anuncio ?? c.vino_de_anuncio,
  }
}

// ───────── Línea de negocio (Byron, 2026-11-07): todos los clientes viven en el mismo CRM y pipeline; la línea solo decide QUÉ agente y QUÉ
// número los atienden. AiUDA = todo lo de IA (sistemas a medida, IA inmobiliaria, servicios de IA y cursos de Academy); 321 = lo inmobiliario.
// Regla dura: nunca se cruzan. Un lead de AiUDA nunca recibe nada del agente ni del número de 321, y uno de 321 nunca del de AiUDA.

export type Linea = 'aiuda' | '321'
export const NOMBRE_LINEA: Record<Linea, string> = { aiuda: 'AiUDA', '321': '321' }

/** La línea de un lead sale de su familia guardada (una sola fuente). */
export const lineaDeLead = (l: { familia?: string | null } | null | undefined): Linea => (l?.familia === 'servicios_ia' ? 'aiuda' : '321')

/** ¿Puede este canal (agente o número) escribirle a este lead? */
export const puedeAtender = (canal: Linea, l: { familia?: string | null } | null | undefined) => lineaDeLead(l) === canal

/**
 * Al reclasificar un lead que ya existe, su línea no cambia sola: un cliente de AiUDA que menciona «hotel» no pasa a 321 ni uno de 321 que
 * pregunta por un chatbot pasa a AiUDA (eso cruzaría los agentes). Dentro de la misma línea la familia sí se afina. Cambiar de línea = una persona.
 */
export function conservarLinea(anterior: string | null | undefined, nueva: Familia): Familia {
  if (!anterior || anterior === 'sin_clasificar' || !(anterior in NOMBRE_FAMILIA)) return nueva
  if (lineaDeLead({ familia: anterior }) !== lineaDeLead({ familia: nueva })) return anterior as Familia
  return nueva
}
