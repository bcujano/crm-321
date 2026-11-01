// Noticias que tocan al negocio: inmobiliario, construcción, crédito, macroeconomía, turismo y
// cargotectura (módulos y contenedores HABITABLES, no contenedores de carga).
// Costo mínimo: los titulares salen de RSS público; solo el resumen y la puntuación usan gpt-4.1-mini.
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { verifyAuth } from '@/lib/auth-helpers'
import { activa, config, registrarEjecucion } from '@/lib/automatizaciones'
import { EMPRESA } from '@/lib/empresa'
import { noticiasAContenido } from '@/lib/marketing/noticias-contenido'

export const maxDuration = 180

type Fuente = { medio: string; url: string; ambito: 'nacional' | 'inversion' | 'modular' }

const FUENTES: Fuente[] = [
  // Ecuador: prensa general y economica.
  { medio: 'El Comercio', url: 'https://www.elcomercio.com/feed/', ambito: 'nacional' },
  { medio: 'Expreso', url: 'https://www.expreso.ec/rss.xml', ambito: 'nacional' },
  { medio: 'Expreso · Economía', url: 'https://www.expreso.ec/rss/economia.xml', ambito: 'nacional' },
  { medio: 'El Universo', url: 'https://www.eluniverso.com/arc/outboundfeeds/rss/?outputType=xml&size=100', ambito: 'nacional' },
  // Destinos de inversion y diaspora: donde entra capital y donde compran los migrantes.
  { medio: 'Bisnow (EE. UU.)', url: 'https://www.bisnow.com/rss', ambito: 'inversion' },
  { medio: 'HousingWire (EE. UU.)', url: 'https://www.housingwire.com/feed/', ambito: 'inversion' },
  { medio: 'El País · Vivienda (España)', url: 'https://elpais.com/rss/economia/vivienda.xml', ambito: 'inversion' },
  { medio: 'Bloomberg Mercados', url: 'https://feeds.bloomberg.com/markets/news.rss', ambito: 'inversion' },
  // Arquitectura modular: tendencias aplicables a la cargotectura (modulos habitables).
  { medio: 'ArchDaily', url: 'https://www.archdaily.co/co/rss/', ambito: 'modular' },
  { medio: 'Plataforma Arquitectura', url: 'https://www.plataformaarquitectura.cl/cl/rss/', ambito: 'modular' },
  { medio: 'Dezeen', url: 'https://www.dezeen.com/architecture/feed/', ambito: 'modular' },
]

// Ecuador: coyuntura que mueve el negocio.
const CLAVES_EC = new RegExp([
  'inmobiliari', 'vivienda', 'hipotecari', 'biess', 'catastr', 'predial', 'plusval[ií]a', 'arriend', 'alquiler', 'inquilinato',
  'construcci[oó]n', 'constructor', 'cemento', 'acero', 'hierro', 'materiales de construcci', 'obra p[uú]blica',
  'cr[eé]dito', 'tasa de inter[eé]s', 'banca', 'cooperativa', 'financiamiento', 'remesas', 'inflaci[oó]n', 'inversi[oó]n extranjera',
  'salario b[aá]sico', 'iess', 'impuesto', 'sri', 'aranceles', 'econom[ií]a ecuatoriana', 'pib', 'migrante', 'migraci',
  'airbnb', 'turismo', 'hotel', 'hospedaje', 'urbaniz', 'municipio de quito', 'permiso de construcci', 'irm', 'zonificaci',
  'contenedor', 'modular', 'prefabricad', 'cargotectura', 'casa modular',
].join('|'), 'i')

// Internacional: SOLO destinos de inversion, compradores extranjeros y diaspora.
const CLAVES_INVERSION = new RegExp([
  'foreign (buyer|invest|capital)', 'international buyer', 'cross-border', 'overseas (buyer|invest)',
  'inversi[oó]n inmobiliaria', 'inversores? extranjeros?', 'comprador(es)? extranjeros?', 'capital extranjero',
  'remittance', 'remesas', 'diaspora', 'di[aá]spora', 'migrant', 'expat', 'golden visa', 'visa de inversi',
  'second home', 'segunda vivienda', 'vivienda vacacional', 'short-?term rental', 'airbnb',
  'miami', 'florida', 'dubai', 'dub[aá]i', 'abu dhabi', 'madrid', 'espa[nñ]a', 'panam[aá]', 'venezuela', 'colombia',
  'latin america', 'latinoam[eé]rica', 'ecuador', 'quito', 'guayaquil', 'emerging market',
].join('|'), 'i')

// Arquitectura: solo lo que aplica a construir modulos habitables.
const CLAVES_MODULAR = /modular|prefab|prefabricad|container home|shipping container|contenedor|tiny house|off-?site construction|industrializ|3d print/i

const FILTROS: Record<string, RegExp> = { nacional: CLAVES_EC, inversion: CLAVES_INVERSION, modular: CLAVES_MODULAR }

function campo(bloque: string, etiqueta: string) {
  const m = bloque.match(new RegExp(`<${etiqueta}[^>]*>(?:<!\\[CDATA\\[)?([\\s\\S]*?)(?:\\]\\]>)?</${etiqueta}>`))
  return (m?.[1] || '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&#\d+;/g, ' ').trim()
}

async function titulares() {
  const vistos = new Set<string>()
  const items: { titulo: string; resumen: string; url: string; fuente: string; ambito: string; fecha: string }[] = []
  await Promise.all(FUENTES.map(async (f) => {
    try {
      const xml = await (await fetch(f.url, { signal: AbortSignal.timeout(15000), headers: { 'User-Agent': 'Mozilla/5.0 (CRM 321 INMO)' }, cache: 'no-store' })).text()
      for (const bloque of xml.split('<item').slice(1, 70)) {
        const titulo = campo(bloque, 'title')
        const resumen = campo(bloque, 'description').slice(0, 400)
        if (!titulo) continue
        // Cada ambito tiene su filtro: Ecuador por coyuntura, internacional solo por inversion, arquitectura solo modular.
        if (!FILTROS[f.ambito].test(`${titulo} ${resumen}`)) continue
        const clave = titulo.toLowerCase().slice(0, 50)
        if (vistos.has(clave)) continue
        vistos.add(clave)
        items.push({ titulo, resumen, url: campo(bloque, 'link'), fuente: f.medio, ambito: f.ambito, fecha: campo(bloque, 'pubDate') })
      }
    } catch { /* si un medio falla, seguimos con los otros */ }
  }))
  return items
}

async function generar(maxPorDia: number) {
  const s = getServiceClient()
  const brutos = await titulares()
  if (!brutos.length) return { revisados: 0, guardadas: 0, nota: 'Ningún titular del día toca temas del negocio' }

  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'gpt-4.1-mini', temperature: 0.2, response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: `Eres el analista de mercado de ${EMPRESA.nombre} (Quito, Ecuador): corretaje, construcción, administración de inmuebles, Airbnb y CARGOTECTURA.
Aclaración importante: la cargotectura de 321 son **módulos y contenedores HABITABLES** (arquitectura modular), NO contenedores de carga usados. Trata como relevante todo lo de construcción modular, prefabricada e industrializada.
De la lista elige como máximo ${maxPorDia} titulares con valor real para el negocio:
(a) ECUADOR: mercado inmobiliario, construcción y materiales, crédito e hipotecas (BIESS, banca), macro que afecta al comprador (tasas, inflación, remesas, empleo, impuestos), normativa y municipio, turismo y alquiler corto.
(b) INVERSIÓN Y DIÁSPORA: dónde está entrando capital inmobiliario (Miami, Dubái, España, Panamá, Venezuela, Latinoamérica), compradores extranjeros, remesas, visas de inversión y segunda vivienda. Sirve para decidir campañas hacia ecuatorianos en el exterior.
(c) CARGOTECTURA: construcción modular, prefabricada e industrializada.
DESCARTA la coyuntura interna de otros países que no afecte a Ecuador ni a la inversión (por ejemplo: tasas o vivienda social de México, política local extranjera, permisos municipales de otra ciudad).
Devuelve JSON {"noticias":[{"titulo","resumen","categoria","relevancia","por_que_importa","url"}]}.
- resumen: 2 frases con lo que dice el titular. Si no hay datos suficientes, dilo; NO inventes cifras.
- categoria: mercado | credito_biess | construccion | turismo_airbnb | normativa | macro | cargotectura | inversion_diaspora
- relevancia: 1 a 5 (5 = afecta directamente a ventas, precios o costos de 321).
- por_que_importa: una frase concreta para Byron, dueño del negocio.
- url: exactamente la que viene en la lista.
Prioriza Ecuador. Incluye hasta 3 de inversión o diáspora si son accionables para captar compradores, y como mucho 1 de arquitectura modular.` },
        { role: 'user', content: JSON.stringify(brutos.slice(0, 60)) },
      ],
    }),
  })
  const datos = await res.json()
  if (!res.ok) throw new Error(datos.error?.message || `OpenAI ${res.status}`)
  const elegidas0 = JSON.parse(datos.choices[0].message.content).noticias || []
  // Cuotas por ambito: Ecuador manda, inversion hasta 3, modular hasta 1.
  const ambitoDe = (u: string) => brutos.find((b) => b.url === u)?.ambito || 'nacional'
  const cupo: Record<string, number> = { nacional: 99, inversion: 3, modular: 1 }
  const usados: Record<string, number> = {}
  const elegidas = elegidas0.filter((n: any) => {
    const a = ambitoDe(n.url)
    usados[a] = (usados[a] || 0) + 1
    return usados[a] <= cupo[a]
  })
  const hoy = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Guayaquil' })
  const filas = elegidas.slice(0, maxPorDia).map((n: any) => ({
    fecha: hoy, titulo: String(n.titulo).slice(0, 300),
    resumen: `${n.resumen}${n.por_que_importa ? `\n\nPor qué importa: ${n.por_que_importa}` : ''}`.slice(0, 1200),
    categoria: n.categoria, relevancia: Math.max(1, Math.min(5, Number(n.relevancia) || 3)),
    fuente: brutos.find((b) => b.url === n.url)?.fuente || 'Medio', url: n.url,
  }))
  const { data, error } = await s.from('noticias').upsert(filas, { onConflict: 'fecha,titulo', ignoreDuplicates: true }).select('id')
  if (error) throw error
  await s.from('ia_uso').insert({ modulo: 'noticias', modelo: 'gpt-4.1-mini', tokens_entrada: datos.usage?.prompt_tokens || 0, tokens_salida: datos.usage?.completion_tokens || 0,
    costo_usd: ((datos.usage?.prompt_tokens || 0) * 0.4 + (datos.usage?.completion_tokens || 0) * 1.6) / 1e6 })
  await registrarEjecucion('noticias', `${data?.length || 0} noticias de ${brutos.length} titulares revisados`)
  return { revisados: brutos.length, guardadas: data?.length || 0, noticias: filas }
}

async function autorizado(request: NextRequest) {
  const bearer = request.headers.get('authorization')?.replace('Bearer ', '')
  const cabecera = request.headers.get('x-webhook-secret')
  if (bearer && bearer === process.env.CRON_SECRET) return true
  if (cabecera && [process.env.N8N_WEBHOOK_SECRET, process.env.N8N_WEBHOOK_SECRET_NUEVO].includes(cabecera)) return true
  return !!(await verifyAuth(request))?.isAdmin
}

export async function GET(request: NextRequest) {
  if (!(await autorizado(request))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!(await activa('noticias'))) return NextResponse.json({ apagada: true })
  const max = Number((await config('noticias')).max_por_dia) || 10
  const r = await generar(max)
  // Con las noticias del día ya guardadas, las fábricas hacen sus reels y carruseles (cada cuenta que lo tenga activo en su ficha)
  const contenido = await noticiasAContenido(getServiceClient()).catch((e) => ({ creadas: [], omitidos: [(e as Error).message] }))
  return NextResponse.json({ ...r, contenido: { creadas: contenido.creadas.length, detalle: contenido.creadas, omitidos: contenido.omitidos } })
}
