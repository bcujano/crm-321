// Estudio de animación: Claude (o, si aún no hay clave de Anthropic, OpenAI) escribe la animación COMO CÓDIGO: un HTML autocontenido con CSS y SVG,
// sin scripts y sin recursos externos, a 60 fps. Mismas reglas de siempre: la IA propone formas y movimiento, nunca cifras (regla C).
import { getServiceClient } from '@/lib/supabase'
import { chatIA } from '@/lib/ia-chat'
import { gastoDelMes, TOPE_MENSUAL_USD } from '@/lib/agente/turno'

export const FORMATOS_ANIM = {
  cuadrado: { nombre: 'Cuadrado 1:1 (feed)', w: 1080, h: 1080 },
  vertical: { nombre: 'Vertical 9:16 (reel, historia)', w: 1080, h: 1920 },
  horizontal: { nombre: 'Horizontal 16:9 (video, portada)', w: 1920, h: 1080 },
  banner: { nombre: 'Banner 1.91:1 (anuncio, enlace)', w: 1200, h: 628 },
} as const
export type FormatoAnim = keyof typeof FORMATOS_ANIM

export interface MarcaAnim { nombre: string; fondo: string; texto: string; acento: string; tipografia: 'moderna' | 'editorial' | 'tecnologica' }
const FUENTES: Record<MarcaAnim['tipografia'], string> = {
  moderna: "'Inter','Helvetica Neue',Arial,sans-serif", editorial: "Georgia,'Times New Roman',serif", tecnologica: "'Space Grotesk','Segoe UI',Arial,sans-serif",
}

export const proveedorAnim = () => (process.env.ANTHROPIC_API_KEY ? 'anthropic' : process.env.OPENAI_API_KEY ? 'openai' : null)

const SISTEMA = `Eres un director de arte de movimiento (motion designer) y desarrollador front-end senior. Entregas animaciones premium como CÓDIGO.

SALIDA: un único documento HTML completo (<!doctype html> … </html>) y nada más: sin explicaciones, sin bloques de código markdown.

REGLAS TÉCNICAS (obligatorias)
- Solo HTML + CSS + SVG inline. PROHIBIDO: <script>, atributos on*, <link>, @import, <iframe>, cualquier URL externa (http/https), imágenes externas, fuentes web. Las imágenes son SVG inline o formas CSS.
- Un lienzo fijo: <div class="lienzo"> con el ancho y alto exactos pedidos, position:relative; overflow:hidden. html y body con margin:0 y fondo igual al del lienzo.
- Anima SOLO transform y opacity (y filter/clip-path con moderación). Nada de animar width, height, top o left. 60 fps. will-change solo donde haga falta.
- Define los colores y la tipografía como variables CSS en :root (--fondo, --texto, --acento, --acento-suave, --fuente). Usa solo esas.
- Incluye @media (prefers-reduced-motion: reduce) que deje el estado final visible y sin movimiento.
- La animación debe verse completa al abrir y terminar en un estado final claro y legible (o hacer un bucle perfecto si se pide). Usa animation-fill-mode: both.

PRINCIPIOS DE MOVIMIENTO (best practices)
- El movimiento tiene propósito: guía la mirada en orden de importancia (1.º titular, 2.º dato clave, 3.º llamada a la acción). Nada decorativo que compita con el mensaje.
- Entradas con ease-out fuerte: cubic-bezier(.22,1,.36,1). Salidas con ease-in: cubic-bezier(.64,0,.78,0). Nunca linear salvo rotaciones continuas o barras de progreso.
- Duraciones: elementos 400–800 ms; secuencia total de 3 a 8 s para anuncios y redes. Escalonado (stagger) de 60–140 ms entre elementos hermanos. Un solo "momento héroe" por pieza.
- Principios clásicos: anticipación (un pequeño retroceso antes del salto), seguimiento (overshoot leve: cubic-bezier(.34,1.56,.64,1)), apilar y solapar acciones, escala y peso coherentes.
- Jerarquía y composición: márgenes de seguridad del 6 % por lado, rejilla de 8 px, titular grande (≥ 7 % del alto), máximo 2 tamaños de texto principales, alineación consistente, aire.
- Para que se pueda exportar a video: todo lo visible debe ser un elemento real (div, span, svg); NO uses ::before ni ::after para contenido visible.
- Contraste de texto ≥ 4.5:1 con el fondo. Texto breve: titular ≤ 8 palabras. Sin faltas de ortografía; español con tildes y ñ.
- Estilo premium: formas limpias, gradientes sutiles, sombras suaves, geometría precisa; nada de clip-art ni efectos recargados.

CONTENIDO: usa EXACTAMENTE los textos que te dan. No inventes cifras, precios, fechas ni testimonios. Si no te dan un dato, no lo muestres.`

function limpiarHtml(crudo: string) {
  let t = crudo.trim()
  const fence = t.match(/```(?:html)?\s*([\s\S]*?)```/i)
  if (fence) t = fence[1].trim()
  const i = t.search(/<!doctype html|<html/i)
  if (i > 0) t = t.slice(i)
  return t
}

/** Quita todo lo que pueda ejecutar código o llamar afuera. La vista previa además corre en un iframe sin permisos. */
export function sanearHtml(html: string) {
  let h = html
  h = h.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<\/?(script|iframe|object|embed|link|base)[^>]*>/gi, '')
  h = h.replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
  h = h.replace(/@import[^;]*;?/gi, '').replace(/javascript:/gi, '')
  h = h.replace(/url\(\s*['"]?\s*(https?:)?\/\/[^)]*\)/gi, 'none')
  h = h.replace(/\s(src|href|xlink:href)\s*=\s*("\s*(https?:)?\/\/[^"]*"|'\s*(https?:)?\/\/[^']*')/gi, '')
  return h
}

export async function generarAnimacion(a: {
  brief: string; formato: FormatoAnim; marca: MarcaAnim; textos?: string; previo?: string; ajuste?: string; agentId?: string
}) {
  const prov = proveedorAnim()
  if (!prov) throw new Error('Falta la clave de IA en el servidor (ANTHROPIC_API_KEY).')
  if ((await gastoDelMes()) >= TOPE_MENSUAL_USD) throw new Error('Se alcanzó el tope mensual de gasto en IA.')
  const f = FORMATOS_ANIM[a.formato] || FORMATOS_ANIM.cuadrado
  const m = a.marca
  const datos = `LIENZO: ${f.w}×${f.h} px (${f.nombre}).
MARCA: nombre «${m.nombre || 'sin nombre'}» · fondo ${m.fondo} · texto ${m.texto} · acento ${m.acento} · --fuente: ${FUENTES[m.tipografia] || FUENTES.moderna}.
IDEA / OBJETIVO: ${a.brief}
${a.textos ? `TEXTOS EXACTOS A MOSTRAR (no cambies ni inventes otros):\n${a.textos}` : 'TEXTOS: usa solo textos genéricos y cortos derivados de la idea; no inventes cifras.'}`
  const usuario = a.previo && a.ajuste
    ? `${datos}\n\nESTA ES LA VERSIÓN ACTUAL (HTML):\n${a.previo}\n\nCAMBIO PEDIDO: ${a.ajuste}\nDevuelve el HTML completo actualizado, conservando lo que funciona.`
    : datos
  // Nunca se queda sin entregar: la puerta única (Claude primero; si falla, OpenAI); si la IA no responde o devuelve algo inválido, una plantilla propia con tus textos.
  let html = '', modelo = '', usado: 'anthropic' | 'google' | 'openai' | 'plantilla' = 'plantilla', costo = 0, anotado = false
  const errores: string[] = []
  try {
    const r = await chatIA({
      modulo: 'marketing_animacion', nivel: 'rapido', system: SISTEMA, mensajes: [{ role: 'user', content: usuario }],
      maxTokens: 9000, temperature: 0.7, timeoutMs: 110000, openaiModelo: 'gpt-4.1',
      extra: { accion: 'animacion', agent_id: a.agentId || null },
    })
    anotado = true
    modelo = r.modelo; usado = r.proveedor; costo = r.costo
    const h = sanearHtml(limpiarHtml(r.texto))
    if (!/<html/i.test(h) || !/@keyframes|animation/i.test(h)) throw new Error('animación inválida')
    html = h
  } catch (e) { errores.push(e instanceof Error ? e.message : 'error'); console.error('[animacion]', e); usado = 'plantilla' }
  if (!html) {
    html = plantillaRespaldo(f, m, a.textos || a.brief); modelo = 'plantilla propia'; costo = anotado ? costo : 0
    // Si la IA ni respondió, se deja constancia del intento sin costo (si respondió, chatIA ya lo anotó).
    if (!anotado) {
      const fila = { modulo: 'marketing_animacion', modelo, tokens_entrada: 0, tokens_salida: 0, costo_usd: 0, agent_id: a.agentId || null }
      const db = getServiceClient()
      const ins = await db.from('ia_uso').insert({ ...fila, accion: 'animacion' })
      if (ins.error) await db.from('ia_uso').insert(fila)
    }
  }
  return { html, costo_usd: costo, modelo, proveedor: usado, aviso: usado === 'plantilla' ? 'La IA no respondió y se armó con la plantilla propia (puedes reintentar).' : usado !== prov ? 'Claude no respondió y se usó el modelo de respaldo.' : undefined, errores }
}

/** Respaldo sin IA: una tarjeta animada limpia con los textos dados (cada línea, un elemento que entra escalonado). */
function plantillaRespaldo(f: { w: number; h: number }, m: MarcaAnim, textos: string) {
  const esc = (x: string) => x.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] as string))
  const lineas = textos.split(/\r?\n/).map((x) => x.trim()).filter(Boolean).slice(0, 4)
  const [titulo, ...resto] = lineas.length ? lineas : ['Tu mensaje aquí']
  const base = Math.round(f.h * 0.075)
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><style>
:root{--fondo:${m.fondo};--texto:${m.texto};--acento:${m.acento};--fuente:${FUENTES[m.tipografia] || FUENTES.moderna}}
html,body{margin:0;background:var(--fondo)}
.lienzo{position:relative;width:${f.w}px;height:${f.h}px;overflow:hidden;background:var(--fondo);color:var(--texto);font-family:var(--fuente);display:flex;flex-direction:column;justify-content:center;padding:${Math.round(f.w * 0.08)}px;box-sizing:border-box;gap:${Math.round(base * 0.5)}px}
.halo{position:absolute;right:-${Math.round(f.w * 0.2)}px;top:-${Math.round(f.w * 0.2)}px;width:${Math.round(f.w * 0.7)}px;height:${Math.round(f.w * 0.7)}px;border-radius:50%;background:radial-gradient(circle,var(--acento),transparent 65%);opacity:.35;animation:respira 6s ease-in-out infinite alternate}
.barra{width:${Math.round(f.w * 0.12)}px;height:8px;border-radius:4px;background:var(--acento);transform-origin:left;animation:crece .7s cubic-bezier(.22,1,.36,1) both}
h1{margin:0;font-size:${base}px;line-height:1.08;animation:entra .8s .15s cubic-bezier(.22,1,.36,1) both}
p{margin:0;font-size:${Math.round(base * 0.45)}px;line-height:1.3;opacity:.9;animation:entra .8s cubic-bezier(.22,1,.36,1) both}
.marca{position:absolute;left:${Math.round(f.w * 0.08)}px;bottom:${Math.round(f.w * 0.05)}px;font-size:${Math.round(base * 0.32)}px;letter-spacing:.12em;text-transform:uppercase;opacity:.7}
@keyframes entra{from{opacity:0;transform:translateY(40px)}to{opacity:1;transform:none}}
@keyframes crece{from{transform:scaleX(0)}to{transform:scaleX(1)}}
@keyframes respira{from{transform:scale(1)}to{transform:scale(1.12)}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style></head><body><div class="lienzo"><div class="halo"></div><div class="barra"></div><h1>${esc(titulo)}</h1>${resto.map((x, i) => `<p style="animation-delay:${0.35 + i * 0.14}s">${esc(x)}</p>`).join('')}<div class="marca">${esc(m.nombre)}</div></div></body></html>`
}
