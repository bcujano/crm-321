// Mini-apps de regalo («juguetes» que hacen volver al PDF): calculadoras, checklists interactivos, quizzes, planificadores…
// La IA (Claude; si falla, OpenAI) escribe UN archivo HTML con su CSS y su JavaScript. Se blinda: sin recursos externos, sin red (política CSP)
// y se muestra en un iframe aislado (sin acceso a la sesión ni a la página). Regla C: la app no trae cifras inventadas; los valores los pone quien la usa.
import { getServiceClient } from '@/lib/supabase'
import { gastoDelMes, TOPE_MENSUAL_USD } from '@/lib/agente/turno'

const PRECIO = { anthropic: { ent: 3, sal: 15, modelo: 'claude-sonnet-5-5' }, openai: { ent: 2, sal: 8, modelo: 'gpt-4.1' } }

const SISTEMA = `Eres un desarrollador front-end senior y diseñador de producto. Construyes MINI-APPS de regalo para lectores de un libro: herramientas pequeñas, útiles y muy bien hechas (calculadora, checklist interactivo, quiz con resultado, planificador, simulador, generador de textos con plantillas…).

SALIDA: un único documento HTML completo (<!doctype html> … </html>) y nada más: sin explicaciones, sin bloques de código markdown.

REGLAS TÉCNICAS (obligatorias)
- Todo en un solo archivo: CSS en <style> y JavaScript en <script> (vanilla, sin librerías). PROHIBIDO cualquier recurso externo (http/https), fuentes web, CDN, fetch, XMLHttpRequest, WebSocket, localStorage, sessionStorage, cookies, window.open, formularios que envíen a otra página.
- Mobile-first (se abre en el celular desde un QR), funciona también en escritorio. Accesible: etiquetas en los campos, contraste ≥ 4.5:1, foco visible, botones de 44 px mínimo.
- Diseño premium y limpio: buena tipografía del sistema (system-ui), espaciado generoso, una paleta sobria con un color de acento, tarjetas suaves, micro-animaciones discretas (transform/opacity).
- Español con tildes y ñ. Textos cortos y claros. Un título, una línea que diga para qué sirve y la herramienta.

REGLAS DE CONTENIDO
- NO inventes cifras, precios, tasas ni datos del mercado. Si la herramienta necesita valores (precio por m², tasa, costo), son CAMPOS que llena la persona, con un ejemplo en el placeholder marcado como «ejemplo».
- Las fórmulas deben ser correctas y explicarse en una línea bajo el resultado («Cómo se calcula»).
- Valida entradas (vacías, negativas, absurdas) con mensajes amables. Nunca muestres NaN ni Infinity.
- Al final, un botón «Copiar resultado» que copie un resumen en texto (navigator.clipboard, con alternativa si falla).`

/** Blinda el HTML: quita lo que llama afuera e impone una política que bloquea la red. */
export function blindarHtml(html: string) {
  let h = html
  h = h.replace(/<script[^>]*\ssrc\s*=[^>]*>\s*<\/script>/gi, '').replace(/<link[^>]*>/gi, '').replace(/<(iframe|object|embed|base)[^>]*>/gi, '')
  h = h.replace(/@import[^;]*;?/gi, '').replace(/url\(\s*['"]?\s*(https?:)?\/\/[^)]*\)/gi, 'none')
  const csp = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src 'none'; form-action 'none'">`
  h = /<head[^>]*>/i.test(h) ? h.replace(/<head[^>]*>/i, (m) => `${m}${csp}<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">`) : `<!doctype html><html lang="es"><head>${csp}<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body>${h}</body></html>`
  return h
}

function limpiar(crudo: string) {
  let t = crudo.trim()
  const f = t.match(/```(?:html)?\s*([\s\S]*?)```/i); if (f) t = f[1].trim()
  const i = t.search(/<!doctype html|<html/i); if (i > 0) t = t.slice(i)
  return t
}

export async function generarMiniApp(a: { idea: string; tema?: string; publico?: string; previo?: string; ajuste?: string; agentId?: string }) {
  if ((await gastoDelMes()) >= TOPE_MENSUAL_USD) throw new Error('Se alcanzó el tope mensual de gasto en IA.')
  const usuario = `${a.tema ? `TEMA DEL LIBRO: ${a.tema}\n` : ''}${a.publico ? `PÚBLICO: ${a.publico}\n` : ''}MINI-APP QUE QUIERO: ${a.idea}` + (a.previo && a.ajuste ? `\n\nVERSIÓN ACTUAL:\n${a.previo.slice(0, 60000)}\n\nCAMBIO PEDIDO: ${a.ajuste}\nDevuelve el HTML completo actualizado.` : '')
  const intentos = [process.env.ANTHROPIC_API_KEY ? 'anthropic' : null, process.env.OPENAI_API_KEY ? 'openai' : null].filter(Boolean) as ('anthropic' | 'openai')[]
  if (!intentos.length) throw new Error('Falta la clave de IA en el servidor.')
  const errores: string[] = []
  for (const pv of intentos) {
    try {
      let texto = '', ent = 0, sal = 0
      if (pv === 'anthropic') {
        const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'x-api-key': process.env.ANTHROPIC_API_KEY!, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' }, body: JSON.stringify({ model: PRECIO.anthropic.modelo, max_tokens: 12000, system: SISTEMA, messages: [{ role: 'user', content: usuario }] }), signal: AbortSignal.timeout(150000) })
        const j = await r.json(); if (!r.ok) throw new Error(j.error?.message || `Anthropic ${r.status}`)
        texto = (j.content || []).map((c: { text?: string }) => c.text || '').join(''); ent = j.usage?.input_tokens || 0; sal = j.usage?.output_tokens || 0
      } else {
        const r = await fetch('https://api.openai.com/v1/chat/completions', { method: 'POST', headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ model: PRECIO.openai.modelo, max_tokens: 12000, temperature: 0.6, messages: [{ role: 'system', content: SISTEMA }, { role: 'user', content: usuario }] }), signal: AbortSignal.timeout(150000) })
        const j = await r.json(); if (!r.ok) throw new Error(j.error?.message || `OpenAI ${r.status}`)
        texto = j.choices?.[0]?.message?.content || ''; ent = j.usage?.prompt_tokens || 0; sal = j.usage?.completion_tokens || 0
      }
      const html = limpiar(texto)
      if (!/<html/i.test(html) || !/<script/i.test(html)) throw new Error('mini-app inválida')
      const p = PRECIO[pv], costo = Number(((ent * p.ent + sal * p.sal) / 1e6).toFixed(5))
      const fila = { modulo: 'academy_regalo_miniapp', modelo: p.modelo, tokens_entrada: ent, tokens_salida: sal, costo_usd: costo, agent_id: a.agentId || null }
      const db = getServiceClient(); const ins = await db.from('ia_uso').insert({ ...fila, accion: 'miniapp' }); if (ins.error) await db.from('ia_uso').insert(fila)
      return { html: blindarHtml(html), costo_usd: costo, modelo: p.modelo, aviso: pv !== intentos[0] ? 'Claude no respondió y se usó el modelo de respaldo.' : undefined }
    } catch (e) { errores.push(`${pv}: ${e instanceof Error ? e.message : 'error'}`) }
  }
  throw new Error(`No se pudo crear la mini-app (${errores.join(' · ')}). Intenta de nuevo con una idea más concreta.`)
}
