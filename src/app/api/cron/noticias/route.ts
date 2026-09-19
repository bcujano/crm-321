// Noticias inmobiliarias de Ecuador, cada mañana. Costo mínimo: los titulares salen del RSS público de los
// medios ecuatorianos y solo el resumen y la puntuación los hace gpt-4.1-mini (~$0,002 por día).
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { verifyAuth } from '@/lib/auth-helpers'
import { activa, config, registrarEjecucion } from '@/lib/automatizaciones'

export const maxDuration = 120

// Fuentes: RSS público de los propios medios ecuatorianos (se cita medio y enlace).
// Google News y Bing prohíben el uso comercial de su RSS, así que no se usan.
const FUENTES = [
  { medio: 'El Comercio', url: 'https://www.elcomercio.com/feed/' },
  { medio: 'Expreso', url: 'https://www.expreso.ec/rss.xml' },
  { medio: 'El Universo', url: 'https://www.eluniverso.com/arc/outboundfeeds/rss/?outputType=xml' },
]
// Solo lo que le importa al negocio: inmobiliario, construcción, crédito, turismo y normativa.
const CLAVES = /inmobiliari|vivienda|hipotecari|biess|catastr|predial|plusval[ií]a|construcci[oó]n|constructor|cemento|acero|arriend|alquiler|airbnb|turismo|hotel|urbaniz|suelo|municipio de quito|permiso de construcci|iess|cr[eé]dito|tasa de inter[eé]s|contenedor/i

function campo(bloque: string, etiqueta: string) {
  const m = bloque.match(new RegExp(`<${etiqueta}[^>]*>(?:<!\\[CDATA\\[)?([\\s\\S]*?)(?:\\]\\]>)?</${etiqueta}>`))
  return (m?.[1] || '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&#\d+;/g, ' ').trim()
}

async function titulares() {
  const vistos = new Set<string>()
  const items: { titulo: string; resumen: string; url: string; fuente: string; fecha: string }[] = []
  for (const f of FUENTES) {
    try {
      const xml = await (await fetch(f.url, { signal: AbortSignal.timeout(12000), headers: { 'User-Agent': 'Mozilla/5.0 (CRM 321 INMO)' }, cache: 'no-store' })).text()
      for (const bloque of xml.split('<item').slice(1, 60)) {
        const titulo = campo(bloque, 'title')
        const resumen = campo(bloque, 'description').slice(0, 400)
        if (!titulo || !CLAVES.test(`${titulo} ${resumen}`)) continue
        const clave = titulo.toLowerCase().slice(0, 50)
        if (vistos.has(clave)) continue
        vistos.add(clave)
        items.push({ titulo, resumen, url: campo(bloque, 'link'), fuente: f.medio, fecha: campo(bloque, 'pubDate') })
      }
    } catch { /* si un medio falla, seguimos con los otros */ }
  }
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
        { role: 'system', content: `Eres el analista de mercado de 321 Soluciones Inmobiliarias (Quito): corretaje, construcción, cargotectura con contenedores y Airbnb.
De la lista de titulares, elige como máximo ${maxPorDia} que de verdad le sirvan al negocio en Ecuador y descarta el ruido, lo repetido y lo de otros países.
Devuelve JSON {"noticias":[{"titulo","resumen","categoria","relevancia","por_que_importa","url"}]}.
- resumen: 2 frases, solo con lo que dice el titular. Si no hay datos suficientes, dilo; NO inventes cifras.
- categoria: mercado | credito_biess | construccion | turismo_airbnb | normativa
- relevancia: 1 a 5 (5 = afecta directamente a ventas, precios o costos de 321)
- por_que_importa: una frase concreta para Byron.
- url: exactamente la que viene en la lista.` },
        { role: 'user', content: JSON.stringify(brutos.slice(0, 40)) },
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
    fuente: brutos.find((b) => b.url === n.url)?.fuente || 'Medio ecuatoriano', url: n.url,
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
