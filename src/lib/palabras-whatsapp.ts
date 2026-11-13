// Palabras clave de las piezas de 321 que llegan por WhatsApp («Escríbenos MAR»): el agente recibe qué prometió la pieza y cómo
// cumplirlo. Lista en src/data/palabras-whatsapp-321.json + las de redes (src/data/black-friday-palabras.json). Sin IA: solo se
// reconoce el texto. Las cifras no salen de aquí: las da el CATÁLOGO del contexto y los DATOS DE MERCADO que se adjuntan.
import propias from '@/data/palabras-whatsapp-321.json'
import redes from '@/data/black-friday-palabras.json'
import mercado from '@/data/mercado-percentiles.json'

/** `precios`: códigos de la lista única de precios (lib/precios) que la pieza promete; se leen en vivo, nunca se escriben aquí. */
/** `familia`: la pieza es de otro público (aporte_terreno = dueños que aportan su terreno, pauta de aportantes del 2026-11-12): el agente
 *  aplica su filtro propio y el lead se clasifica en esa familia. */
export interface PalabraWhatsApp { palabra: string; black_friday: boolean; promesa: string; entrega: string; datos?: string[]; precios?: string[]; familia?: 'aporte_terreno' }

const PALABRAS: PalabraWhatsApp[] = [
  ...(propias.palabras as PalabraWhatsApp[]),
  ...redes.palabras.map((p) => ({ palabra: p.palabra, black_friday: true, promesa: p.promesa, entrega: p.entrega, datos: p.palabra === 'AIRBNB' ? ['airroi'] : [] })),
]
const FIN_BLACK_FRIDAY = Date.parse(redes.termina)

// Palabras de saludo o relleno que acompañan a la palabra clave («Hola, MAR por favor»).
const RELLENO = new Set(('HOLA BUENAS BUENOS BUEN DIA DIAS TARDE TARDES NOCHE NOCHES QUE TAL QUIERO QUISIERA INFO INFORMACION ME TE NOS INTERESA '
  + 'PALABRA CLAVE ES DE LA EL LO LOS LAS UN UNA POR FAVOR PORFA PORFAVOR GRACIAS SI OK ESCRIBO ENVIO MANDO VI ANUNCIO PUBLICACION '
  + 'POST REEL VIDEO AQUI ESTA Y A MAS PRECIO').split(' '))

const normalizar = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z0-9Ñ]+/g, ' ').trim()

/** La palabra clave del mensaje, solo si el mensaje es esa palabra (con saludo o relleno). «Casa cerca del mar» no cuenta. */
export function detectarPalabra(texto: string | null | undefined): PalabraWhatsApp | null {
  if (!texto || texto.length > 80) return null
  const tokens = normalizar(texto).split(' ').filter(Boolean)
  let claves = [...new Set(tokens.filter((t) => PALABRAS.some((p) => p.palabra === t)))]
  // «Precio» es palabra clave y también relleno («MAR precio»): con otra palabra clave, manda la otra.
  if (claves.length > 1) claves = claves.filter((c) => c !== 'PRECIO')
  const resto = tokens.filter((t) => !RELLENO.has(t) && !claves.includes(t))
  if (claves.length !== 1 || resto.length) return null
  return PALABRAS.find((p) => p.palabra === claves[0]) || null
}

const usd = (n: number) => `$${n.toLocaleString('es-EC', { maximumFractionDigits: 0 })}`

/** Datos de AirROI por ciudad, tal cual (sin IA), para las piezas que prometen lo que factura un alojamiento. */
export function datosAirroi(): string {
  const c = mercado.ciudades as Record<string, { url: string; tarifa?: Record<string, number>; ocupacion?: Record<string, number>; ingreso_mes?: Record<string, number> }>
  const filas = Object.entries(c).map(([k, v]) => `- ${k}: ingreso al mes mediana ${v.ingreso_mes?.p50 != null ? usd(v.ingreso_mes.p50) : 'sin dato'}, 25 % que más factura ${v.ingreso_mes?.p75 != null ? usd(v.ingreso_mes.p75) : 'sin dato'}; tarifa por noche mediana ${v.tarifa?.p50 != null ? usd(v.tarifa.p50) : 'sin dato'}; ocupación mediana ${v.ocupacion?.p50 != null ? `${v.ocupacion.p50} %` : 'sin dato'}`)
  return [`DATOS DE MERCADO (${mercado.fuente}, ${mercado.periodo}; dato del mercado, no garantía):`, ...filas].join('\n')
}

/** Bloque para el contexto del agente cuando el cliente escribió una palabra clave. `precios`: filas de la lista única (código, nombre, etiqueta). */
export function bloquePalabra(p: PalabraWhatsApp, ahora = Date.now(), precios: { codigo: string; nombre: string; etiqueta: string }[] = []): string {
  const bf = p.black_friday && ahora < FIN_BLACK_FRIDAY
  const deEsta = (p.precios || []).map((c) => precios.find((f) => f.codigo === c))
  const lineasPrecio = (p.precios || []).length
    ? ['', 'PRECIOS DE ESTA PIEZA (lista de precios vigente):', ...deEsta.map((f, i) => f ? `- ${f.nombre}: ${f.etiqueta}` : `- ${p.precios![i]}: sin precio cargado; no lo des, di que Byron lo confirma`)]
    : []
  return [
    `PALABRA CLAVE DE CAMPAÑA: el cliente escribió «${p.palabra}» desde una pieza de 321 que le prometió: ${p.promesa}.`,
    `En tu respuesta CUMPLE esa promesa: ${p.entrega}`,
    p.familia === 'aporte_terreno'
      ? 'Este cliente es un APORTANTE DE TERRENO: no le pidas dinero, 50 % ni fecha de arranque. Nunca des cifras, porcentajes ni avalúos. En datos_lead.servicio escribe «aporte de terreno» seguido del precio que espera si ya lo dijo.'
      : 'Usa solo cifras del CATÁLOGO y de los datos de este bloque; si falta un dato, pídelo en una sola pregunta.',
    p.black_friday ? (bf ? 'Esta pieza es de Black Friday: aplica lo que dice el bloque de la oferta vigente.' : 'Esta pieza era de Black Friday y ya terminó: da el precio normal y no menciones descuentos.') : 'Esta pieza no es de Black Friday: no menciones descuentos.',
    ...lineasPrecio,
    ...((p.datos || []).includes('airroi') ? ['', datosAirroi()] : []),
  ].join('\n')
}
