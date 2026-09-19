// Noticias inmobiliarias de Ecuador, cada mañana. Costo mínimo: las fuentes salen de RSS gratuito de
// Google News y solo el resumen y la puntuación los hace gpt-4.1-mini (~$0,002 por día).
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { verifyAuth } from '@/lib/auth-helpers'
import { activa, config, registrarEjecucion } from '@/lib/automatizaciones'

export const maxDuration = 120

const BUSQUEDAS = [
  'mercado inmobiliario Ecuador',
  'crédito hipotecario BIESS Ecuador',
  'construcción vivienda Ecuador precios',
  'Airbnb regulación Ecuador turismo',
  'catastro predial Quito ordenanza',
  'contenedores modulares construcción Ecuador',
]
const RSS = (q: string) => `https://news.google.com/rss/search?q=${encodeURIComponent(q)}+when:7d&hl=es-419&gl=EC&ceid=EC:es-419`

async function titulares() {
  const vistos = new Set<string>()
  const items: { titulo: string; url: string; fuente: string; fecha: string; busqueda: string }[] = []
  for (const q of BUSQUEDAS) {
    try {
      const xml = await (await fetch(RSS(q), { signal: AbortSignal.timeout(12000), headers: { 'User-Agent': 'Mozilla/5.0 (CRM 321)' } })).text()
      for (const bloque of xml.split('<item>').slice(1, 11)) {
        const t = (s: string) => bloque.match(new RegExp(`<${s}[^>]*>(?:<!\\[CDATA\\[)?([\\s\\S]*?)(?:\\]\\]>)?</${s}>`))?.[1]?.trim() || ''
        const titulo = t('title').replace(/&amp;/g, '&').replace(/<[^>]+>/g, '')
        if (!titulo || vistos.has(titulo.toLowerCase().slice(0, 60))) continue
        vistos.add(titulo.toLowerCase().slice(0, 60))
        items.push({ titulo, url: t('link'), fuente: t('source') || 'Google News', fecha: t('pubDate'), busqueda: q })
      }
    } catch { /* si una búsqueda falla, seguimos con las otras */ }
  }
  return items
}

async function generar(maxPorDia: number) {
  const s = getServiceClient()
  const brutos = await titulares()
  if (!brutos.length) return { revisados: 0, guardadas: 0, nota: 'Sin titulares (RSS sin respuesta)' }

  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'gpt-4.1-mini', temperature: 0.2, response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: `Eres el analista de mercado de 321 Soluciones Inmobiliarias (Quito): corretaje, construcción, cargotectura con contenedores y Airbnb.
De la lista de titulares, elige como máximo ${maxPorDia} que de verdad le sirvan al negocio en Ecuador y descarta el ruido, lo repetido y lo de otros países.
Devuelve JSON {"noticias":[{"titulo","resumen","categoria","relevancia","por_que_importa","url"}]}.
- resumen: 2 frases, solo con lo que dice el titular. Si no hay datos suficientes, dilo; NO inventes cifras.
- categoria: mercado | credito_biess | construccion | turismo_airbnb | normativa
- relevancia: 1 a 5 (5 = afecta directamente a ventas, precios o costos de 321)
- por_que_importa: una frase concreta para Byron.
- url: exactamente la que viene en la lista.` },
        { role: 'user', content: JSON.stringify(brutos.map((b) => ({ titulo: b.titulo, fuente: b.fuente, fecha: b.fecha, url: b.url }))) },
      ],
    }),
  })
  const datos = await res.json()
  if (!res.ok) throw new Error(datos.error?.message || `OpenAI ${res.status}`)
  const elegidas = JSON.parse(datos.choices[0].message.content).noticias || []
  const hoy = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Guayaquil' })
  const filas = elegidas.slice(0, maxPorDia).map((n: any) => ({
    fecha: hoy, titulo: String(n.titulo).slice(0, 300), resumen: `${n.resumen}${n.por_que_importa ? `\n\nPor qué importa: ${n.por_que_importa}` : ''}`.slice(0, 1200),
    categoria: n.categoria, relevancia: Math.max(1, Math.min(5, Number(n.relevancia) || 3)),
    fuente: brutos.find((b) => b.url === n.url)?.fuente || 'Google News', url: n.url,
  }))
  const { data, error } = await s.from('noticias').upsert(filas, { onConflict: 'fecha,titulo', ignoreDuplicates: true }).select('id')
  if (error) throw error
  await s.from('ia_uso').insert({ modulo: 'noticias', modelo: 'gpt-4.1-mini', tokens_entrada: datos.usage?.prompt_tokens || 0, tokens_salida: datos.usage?.completion_tokens || 0,
    costo_usd: ((datos.usage?.prompt_tokens || 0) * 0.4 + (datos.usage?.completion_tokens || 0) * 1.6) / 1e6 })
  await registrarEjecucion('noticias', `${data?.length || 0} noticias guardadas de ${brutos.length} titulares`)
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
  const max = Number((await config('noticias')).max_por_dia) || 8
  return NextResponse.json(await generar(max))
}
