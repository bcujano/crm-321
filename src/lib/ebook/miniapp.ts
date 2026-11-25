// Mini-apps de regalo («juguetes» que hacen volver al PDF): calculadoras, checklists interactivos, quizzes, planificadores…
// La IA (Claude; si falla, OpenAI) escribe UN archivo HTML con su CSS y su JavaScript. Se blinda: sin recursos externos, sin red (política CSP)
// y se muestra en un iframe aislado (sin acceso a la sesión ni a la página). Regla C: la app no trae cifras inventadas; los valores los pone quien la usa.
import { chatIA } from '@/lib/ia-chat'
import { gastoDelMes, TOPE_MENSUAL_USD } from '@/lib/agente/turno'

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
  if (!process.env.ANTHROPIC_API_KEY && !process.env.OPENAI_API_KEY) throw new Error('Falta la clave de IA en el servidor.')
  // Puerta única: Claude primero y OpenAI de respaldo; chatIA anota el uso en ia_uso.
  let texto: string, costo: number, modelo: string, respaldo: boolean
  try {
    const r = await chatIA({
      modulo: 'academy_regalo_miniapp', nivel: 'rapido', system: SISTEMA, mensajes: [{ role: 'user', content: usuario }],
      maxTokens: 12000, temperature: 0.6, timeoutMs: 150000, openaiModelo: 'gpt-4.1',
      extra: { accion: 'miniapp', agent_id: a.agentId || null },
    })
    texto = r.texto; costo = r.costo; modelo = r.modelo; respaldo = r.proveedor !== 'anthropic' && !!process.env.ANTHROPIC_API_KEY
  } catch (e) {
    console.error('[ebook/miniapp]', (e as Error).message)
    throw new Error('No se pudo crear la mini-app (la IA no respondió). Intenta de nuevo con una idea más concreta.')
  }
  const html = limpiar(texto)
  if (!/<html/i.test(html) || !/<script/i.test(html)) throw new Error('No se pudo crear la mini-app (la respuesta no era una mini-app válida). Intenta de nuevo con una idea más concreta.')
  return { html: blindarHtml(html), costo_usd: costo, modelo, aviso: respaldo ? 'Claude no respondió y se usó el modelo de respaldo.' : undefined }
}
