// Exploración diaria del radar por la web (antes: tarea programada de Claude «radar-explorar-cuentas-y-anuncios»; Byron, 2026-11-19: lo
// automático corre en el sistema). Cada día toma UNA marca (rotando) y, por cada pilar suyo, hace una búsqueda en internet pidiendo
// cuentas de Instagram concretas. Estados Unidos va primero (regla de Byron, 2026-11-02: es la fuente dura): la mitad de las búsquedas en
// inglés y orientadas a USA, el resto en español (México, Colombia, España, Ecuador). Las cuentas que salen entran a la cola sin repetir
// lo ya visto y las valida con Meta el mismo cron (virales comprobados): el modelo solo propone nombres, nunca califica ni pone cifras.
// La Biblioteca de anuncios de Meta NO está aquí: su API no devuelve anuncios comerciales fuera de la UE (excepción documentada).
import { pilaresPorMarca, proponer, type Pilar } from '@/lib/radar-descubrir'

type Db = { from: (t: string) => any }
const MODELO = 'gpt-4.1-mini'
const MAX_PILARES = 4

/** Los @usuarios de Instagram que trae un texto (sin los ya conocidos ni nombres genéricos). */
export function usuariosDe(texto: string, conocidas: Set<string>): string[] {
  const out = new Set<string>()
  const t = texto.replace(/instagram\.com\/([a-z0-9._]{2,30})/gi, ' @$1 ')
  for (const m of t.matchAll(/(?:^|[^\w.@/])@([a-z0-9._]{2,30})(?![a-z0-9_])/gi)) {
    const u = m[1].toLowerCase().replace(/\.+$/, '')
    if (u.length >= 3 && !/^(instagram|reels?|explore|p|tv|stories|accounts)$/.test(u) && !conocidas.has(u)) out.add(u)
  }
  return [...out]
}

/** La marca del día: rota por día del año entre las marcas que tienen pilares. */
export function marcaDelDia(pilares: Record<string, Pilar[]>, ahora = Date.now()): string | null {
  const marcas = Object.entries(pilares).filter(([, ps]) => ps.length).map(([m]) => m).sort()
  if (!marcas.length) return null
  const dia = Math.floor(ahora / 864e5)
  return marcas[dia % marcas.length]
}

async function buscar(pregunta: string): Promise<{ texto: string; costo: number }> {
  const res = await fetch('https://api.openai.com/v1/responses', {
    method: 'POST', headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: MODELO, tools: [{ type: 'web_search' }], input: pregunta }), signal: AbortSignal.timeout(120000),
  })
  const d = await res.json()
  if (!res.ok) throw new Error(d.error?.message || `OpenAI ${res.status}`)
  const texto = (d.output || []).flatMap((o: any) => o.content || []).map((c: any) => c.text).filter(Boolean).join('\n')
  // Tokens del modelo chico más el cobro por búsqueda web (aprox. $0,025 cada una), para el Panel de Control.
  return { texto, costo: ((d.usage?.input_tokens || 0) * 0.4 + (d.usage?.output_tokens || 0) * 1.6) / 1e6 + 0.025 }
}

export async function explorarWeb(db: Db, ahora = Date.now()): Promise<{ marca: string | null; busquedas: number; encontradas: number; nuevas: number; costo: number; error?: string }> {
  const pilares = await pilaresPorMarca(db)
  const marca = marcaDelDia(pilares, ahora)
  if (!marca) return { marca: null, busquedas: 0, encontradas: 0, nuevas: 0, costo: 0 }
  const [{ data: cuentas }, { data: cand }] = await Promise.all([db.from('radar_cuentas').select('usuario'), db.from('radar_candidatos').select('usuario').eq('marca', marca)])
  const conocidas = new Set([...(cuentas || []), ...(cand || [])].map((c: { usuario: string }) => c.usuario.toLowerCase()))
  const filas: { usuario: string; marca: string; pilar: string; origen: string }[] = []
  let busquedas = 0, costo = 0, error: string | undefined
  for (const [i, p] of pilares[marca].slice(0, MAX_PILARES).entries()) {
    const ingles = i % 2 === 0   // USA primero: el primer pilar y uno de cada dos van en inglés
    const temas = [p.nombre, ...p.palabras.slice(0, 6)].join(', ')
    const pregunta = ingles
      ? `Find 10 real Instagram accounts based in the United States that post viral reels about: ${temas}. Prefer creators, agents, coaches or companies with consistently high engagement (not one lucky post). Answer only with their Instagram handles, one per line, written as @handle. Do not invent handles: only accounts you found in sources.`
      : `Busca 10 cuentas reales de Instagram de México, Colombia, España o Ecuador que publiquen reels virales sobre: ${temas}. Prefiere creadores, agentes, coaches o empresas con buen engagement constante (no un golpe de suerte). Responde solo con sus usuarios de Instagram, uno por línea, escritos como @usuario. No inventes usuarios: solo cuentas que encontraste en las fuentes.`
    try {
      const r = await buscar(pregunta)
      busquedas++; costo += r.costo
      for (const u of usuariosDe(r.texto, conocidas)) { conocidas.add(u); filas.push({ usuario: u, marca, pilar: p.id, origen: `web${ingles ? ' (USA)' : ''}: ${p.nombre}` }) }
    } catch (e) { error = (e as Error).message.slice(0, 200); break }   // sin crédito o sin red: se para y sigue mañana
  }
  const nuevas = filas.length ? await proponer(db, filas) : 0
  if (costo) await db.from('ia_uso').insert({ modulo: 'radar_explorar', modelo: MODELO, tokens_entrada: 0, tokens_salida: 0, costo_usd: Number(costo.toFixed(5)) }).then(() => undefined, () => undefined)
  return { marca, busquedas, encontradas: filas.length, nuevas, costo: Number(costo.toFixed(4)), ...(error ? { error } : {}) }
}
