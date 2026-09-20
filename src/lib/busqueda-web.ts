// Búsqueda en internet con citas (OpenAI Responses + web_search). Se usa para precios de obra,
// estudios de mercado y comparables de avalúo. Siempre devuelve las fuentes para poder verificar.
// Nota: no se raspa ningún portal; se consulta el buscador y se cita el enlace, como lo haría una persona.
import { getServiceClient } from '@/lib/supabase'

export type Fuente = { titulo?: string; url: string }

export async function buscarWeb(pregunta: string, opciones: { modelo?: string; contexto?: string; agentId?: string; modulo?: string } = {}) {
  const modelo = opciones.modelo || 'gpt-4.1'
  const res = await fetch('https://api.openai.com/v1/responses', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: modelo,
      tools: [{ type: 'web_search' }],
      input: `${opciones.contexto ? opciones.contexto + '\n\n' : ''}${pregunta}

Reglas: usa fuentes reales y cítalas. Si un dato no lo encuentras, dilo explícitamente en vez de estimarlo.
Prioriza fuentes de Ecuador y del año en curso. Español de Ecuador.`,
    }),
    signal: AbortSignal.timeout(180000),
  })
  const d = await res.json()
  if (!res.ok) throw new Error(d.error?.message || `OpenAI ${res.status}`)

  const bloques = (d.output || []).flatMap((o: any) => o.content || [])
  const texto = bloques.map((c: any) => c.text).filter(Boolean).join('\n')
  const vistos = new Set<string>()
  const fuentes: Fuente[] = bloques
    .flatMap((c: any) => c.annotations || [])
    .filter((a: any) => a.url && !vistos.has(a.url) && vistos.add(a.url))
    .map((a: any) => ({ titulo: a.title, url: String(a.url).replace(/\?utm_source=openai/, '') }))
    .slice(0, 12)

  // El costo de la búsqueda web va aparte de los tokens; se registra aproximado para el Panel de Control.
  const costo = ((d.usage?.input_tokens || 0) * 2 + (d.usage?.output_tokens || 0) * 8) / 1e6 + 0.01
  try {
    await getServiceClient().from('ia_uso').insert({
      modulo: opciones.modulo || 'busqueda_web', modelo, tokens_entrada: d.usage?.input_tokens || 0,
      tokens_salida: d.usage?.output_tokens || 0, costo_usd: Number(costo.toFixed(5)), agent_id: opciones.agentId || null,
    })
  } catch { /* el registro de costo nunca bloquea la respuesta */ }

  return { texto, fuentes }
}
