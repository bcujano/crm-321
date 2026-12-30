// Embudo de venta del Kit Reels Inmo IA (marca aiuda. INMO). Página propia, sin la marca personal de Byron. Compra completa dentro de la página: PayPhone o transferencia; en EE. UU. y Canadá, PayPal y su propio precio.
// El precio sale del catálogo (fila KIT_REELS_INMO): un solo lugar. Los clips son reels reales de 321 (noticias) y salidas reales del kit.
import { pixelReels } from '@/lib/pagina/reels'
import { getServiceClient } from '@/lib/supabase'
import { whatsappRedes } from '@/lib/empresa'
import { VERSIONES_KIT, KIT_REELS } from '@/lib/kit-reels/kit'
import { PRODUCTOS } from '@/lib/pagina/pedidos'
import { paypalConfigurado } from '@/lib/pagina/paypal'
import { PLAN_REELS, PLANES_REELS, esPlanReels } from '@/lib/pagina/plan-reels'
import { esMercadoUsa } from '@/lib/pagina/precio-pais'
import { aIngles, idioma } from './en'

// La compra reutiliza el motor de cobro de la página «byroncujano» (PayPhone + transferencia a nombre de Tresdosuno Soluciones Inmobiliarias SAS).
// Es solo el nombre interno de ese motor: la persona nunca lo ve en esta página.
const PAGINA_COBRO = 'byroncujano'

// El precio cambia según el país: la página se arma en cada visita y el catálogo se guarda 5 minutos en memoria (disco limitado).
export const dynamic = 'force-dynamic'

// Tres tarjetas, en este orden; donde hay dos códigos la persona elige la cantidad con un interruptor (Byron, 2026-12-30).
const GRUPOS = [['REELS_SUELTO', 'REELS_PACK_PROPIEDAD'], [KIT_REELS], [PLAN_REELS, 'REELS_PLAN_60']] as const
const CODIGOS = GRUPOS.flat()
const OPCION: Record<string, string> = { REELS_SUELTO: '1 reel', REELS_PACK_PROPIEDAD: '5 reels', [PLAN_REELS]: '20 reels', REELS_PLAN_60: '60 reels' }
const FABRICA = 'REELS_FABRICA'
let filaFabrica: Fila | undefined
type Fila = { codigo: string; precio_unitario: number | null; precio_usa?: number | null; precio_setup?: number | null; precio_mensual?: number | null; precio_usa_setup?: number | null; precio_usa_mensual?: number | null; visible_pagina: boolean; activo: boolean }
let guardado: { hasta: number; filas: Fila[] } | null = null
/** Precios de la escalera: salen del catálogo (un solo lugar). Una compra que no está en el catálogo no se muestra. */
async function preciosCatalogo(usa: boolean): Promise<Record<string, number>> {
  const out: Record<string, number> = {}
  try {
    if (!guardado || guardado.hasta < Date.now()) {
      const { data, error } = await getServiceClient().from('catalogo_aiuda').select('*').in('codigo', [...CODIGOS, FABRICA])
      if (error) throw error
      guardado = { hasta: Date.now() + 300_000, filas: (data || []) as Fila[] }
      filaFabrica = (data || []).find((x) => x.codigo === FABRICA && x.activo)
    }
    for (const f of guardado.filas.filter((x) => x.codigo !== FABRICA)) {
      const precio = Number((usa && f.precio_usa) || f.precio_unitario)
      if (f.visible_pagina && f.activo && precio > 0) out[f.codigo] = precio
    }
    if (!paypalConfigurado()) Object.keys(PLANES_REELS).forEach((c) => delete out[c])   // el plan mensual solo se vende con la suscripción de PayPal
  } catch { /* sin catálogo: solo el kit con su precio de siempre */ }
  if (!out[KIT_REELS]) out[KIT_REELS] = 25
  return out
}
/** Precio de la fábrica completa (se lee después de `preciosCatalogo`, que llena la fila). */
function precioFabrica(usa: boolean) {
  const f = filaFabrica
  const instalacion = Number((usa && f?.precio_usa_setup) || f?.precio_setup), mensual = Number((usa && f?.precio_usa_mensual) || f?.precio_mensual)
  return instalacion > 0 && mensual > 0 ? { instalacion, mensual } : null
}
const LADO = {
  [KIT_REELS]: { tag: 'Tu fábrica en tu equipo', nombre: 'Kit · tu propia fábrica de reels', para: 'Fabricas tus reels animados con tu Claude y tu voz de Gemini: propiedades, planos, inversión y consejos.', lista: ['El armador en tu navegador conectado a tu plan de Claude, o la carpeta para tu agente de IA', '4 estilos animados y la guía para crear el tuyo', 'Voz natural, música, efectos y subtítulos sincronizados', 'Bonos: 30 ideas de reel con su gancho y lista de revisión', 'Garantía de instalación de 7 días · entrega al instante · sin mensualidades'], unidad: 'pago único' },
  REELS_SUELTO: { tag: 'Personalizado', nombre: 'Un reel personalizado', para: 'Nos cuentas qué quieres vender o explicar; recibes un reel listo para publicar.', lista: ['1 reel vertical con voz, música y subtítulos', 'Guion con gancho y solo tus datos, sin cifras inventadas', 'Texto para publicar', 'Después de pagar te pedimos tus datos y fotos por WhatsApp', 'Entrega en 7 días hábiles desde que los recibimos'], unidad: 'por reel' },
  REELS_PACK_PROPIEDAD: { tag: 'Personalizado', nombre: '5 reels personalizados', para: 'Nos cuentas qué quieres vender o explicar; recibes cinco reels listos para publicar.', lista: ['5 reels verticales con voz, música y subtítulos', 'Guion con gancho y solo tus datos, sin cifras inventadas', 'Texto para publicar', 'Después de pagar te pedimos tus datos y fotos por WhatsApp', 'Entrega en 7 días hábiles desde que los recibimos'], unidad: '5 reels' },
  REELS_PLAN_60: { tag: 'Cada mes', nombre: 'Plan mensual · 60 reels', para: 'Para equipos y promotoras: 60 reels animados al mes con tu marca.', lista: ['60 reels al mes, con entregas semanales', 'Tu marca, tus colores y tu voz', 'Calendario de ideas del mes, texto para publicar y una ronda de correcciones', 'El Kit incluido: fabrica los que quieras además', 'Se cobra solo cada mes con PayPal; lo cancelas cuando quieras', 'Primera entrega en 7 días hábiles desde que recibimos tus datos'], unidad: 'por mes' },
  REELS_PLAN_10: { tag: 'Cada mes', nombre: 'Plan mensual · 20 reels', para: 'Tu inmobiliaria siempre en movimiento: 20 reels animados al mes con tu marca.', lista: ['20 reels al mes, con entregas semanales', 'Tu marca, tus colores y tu voz', 'Calendario de ideas del mes, texto para publicar y una ronda de correcciones', 'El Kit incluido: fabrica los que quieras además', 'Se cobra solo cada mes con PayPal; lo cancelas cuando quieras', 'Primera entrega en 7 días hábiles desde que recibimos tus datos'], unidad: 'por mes' },
} as const

const NOTICIAS = [
  { f: 'diorama', ig: 'Df0KJOHj6cz', t: 'Tarjetas de crédito', s: 'Diorama nocturno' },
  { f: 'planta', ig: 'Df-dVPsHH0Q', t: 'Capital que vuelve a NYC', s: 'Planta con personitas' },
  { f: 'pizarra', ig: 'DfxlZzFnB4w', t: 'Créditos por El Niño', s: 'Dúo de pizarra' },
  { f: 'papel', ig: 'Df2sploEuC1', t: 'Constructores se recuperan', s: 'Infografía de papel' },
  { f: 'cartoon', ig: 'DgDl0HKlIuS', t: 'Créditos 7x7', s: 'Cartoon en penumbra' },
]
const KIT = [
  { f: 'fab-plantas', ig: 'DfirVWMCYw0', t: 'La planta que se dibuja y se vive', s: 'Un plano antes y después, con personajes y la vida diaria' },
  { f: 'fab-maqueta', ig: 'DfQYmftDV_m', t: 'La maqueta en corte', s: 'Isométrica, con cifras que aterrizan en cada frase' },
  { f: 'fab-gemelo', ig: 'DgQcp6gBWCv', t: 'El gemelo digital', s: 'El edificio se arma y se mide en pantalla' },
  { f: 'fab-3d', ig: 'DfVsfyXDq5D', t: 'Por dentro de la casa', s: 'Un corte en 3D que muestra lo que la foto no ve' },
]

export async function GET(request: Request) {
  const usa = esMercadoUsa(request.headers)
  const lang = idioma(request, usa)
  const IVA = usa ? 'USD' : 'precio final'
  const precios = await preciosCatalogo(usa)
  const precio = precios[KIT_REELS]
  const wa = whatsappRedes()
  const usd = (n: number) => '$' + (Number.isInteger(n) ? String(n) : n.toFixed(2).replace('.', lang === 'en' ? '.' : ','))
  const plan = precios[PLAN_REELS]
  const pack = precios.REELS_PACK_PROPIEDAD, plan60 = precios.REELS_PLAN_60
  const fabrica = precioFabrica(usa)
  // Solo dígitos: el id va escrito dentro de un <script>.
  const pixel = (pixelReels() || '').replace(/\D/g, '')
  const paypalOk = paypalConfigurado()
  // Comparación con un reel hecho a pedido: la frase sale de los precios reales; si no se sostiene, no aparece.
  const unReel = precios.REELS_SUELTO || 0
  const frente = !unReel ? '' : precio === unReel ? 'lo mismo que un solo reel hecho a pedido' : precio < unReel ? 'menos que un solo reel hecho a pedido' : precio <= unReel * 1.15 ? 'casi lo mismo que un solo reel hecho a pedido' : ''
  const PROD: Record<string, unknown> = {}
  for (const c of CODIGOS) if (precios[c]) PROD[c] = { nombre: LADO[c].nombre, precio: precios[c], servicio: c !== KIT_REELS, recurrente: esPlanReels(c), campos: c !== KIT_REELS ? PRODUCTOS[c]?.campos || [] : [], plazo: c !== KIT_REELS ? PRODUCTOS[c]?.plazo_es || '' : '' }
  const unaOpcion = (c: (typeof CODIGOS)[number]) => `<h3>${LADO[c].nombre}</h3><p class="para">${LADO[c].para}</p><div class="pr"><b>${usd(precios[c])}</b><span>${IVA} · ${LADO[c].unidad}</span></div><ul>${LADO[c].lista.map((x) => `<li>${x}</li>`).join('')}</ul><button class="pill${c === KIT_REELS ? '' : ' out'}" data-comprar="${c}">Lo quiero</button>`
  const escalera = GRUPOS.map((grupo) => {
    const hay = grupo.filter((c) => precios[c])
    if (!hay.length) return ''
    const sel = hay.length > 1 ? `<div class="sel">${hay.map((c, i) => `<button type="button" class="${i ? '' : 'on'}" data-ver="${c}"><b>${OPCION[c]}</b>${usd(precios[c])}</button>`).join('')}</div>` : ''
    return `<article class="tier${hay[0] === KIT_REELS ? ' hoy' : ''}"><span class="mono">${LADO[hay[0]].tag}</span>${sel}${hay.map((c, i) => `<div class="var${i ? '' : ' on'}" data-v="${c}">${unaOpcion(c)}</div>`).join('')}</article>`
  }).join('')
  const msg = encodeURIComponent('Hola, vengo de la página del Kit Reels Inmo IA y lo quiero. (Ref: P-321-kit-reels)')
  const waUrl = `https://wa.me/${wa}?text=${msg}`
  const waDuda = `https://wa.me/${wa}?text=${encodeURIComponent('Hola, tengo una pregunta sobre el Kit Reels Inmo IA. (Ref: P-321-kit-reels-duda)')}`
  const post = (id: string) => `href="https://www.instagram.com/reel/${id}/" target="_blank" rel="noopener"`
  const card = (c: { f: string; ig: string; t: string; s: string }, i: number) =>
    `<a class="card" data-i="${i}" ${post(c.ig)}><video muted loop playsinline preload="none" poster="/kit-reels-321/${c.f}.jpg" data-src="/kit-reels-321/${c.f}.mp4"></video><div class="cap"><b>${c.t}</b><span>${c.s}</span><span class="ig">Ver en Instagram ↗</span></div></a>`
  const kitCard = (c: { f: string; ig: string; t: string; s: string }) =>
    `<figure class="kc"><a ${post(c.ig)}><video muted loop playsinline preload="none" poster="/kit-reels-321/${c.f}.jpg" data-src="/kit-reels-321/${c.f}.mp4"></video><figcaption><b>${c.t}</b><span>${c.s}</span><span class="ig">Ver en Instagram ↗</span></figcaption></a></figure>`

  const html = `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>La fábrica de reels para inmobiliarias · desde $${precio} · aiuda. INMO</title>
<meta name="description" content="Reels animados para vender propiedades, con voz, música, subtítulos y cifras con su fuente. Hazlos tú desde $${precio} (pago único), te los hacemos o monta tu fábrica completa. Pagas en dólares, desde Ecuador, Estados Unidos o Canadá.">
<link rel="canonical" href="https://crm.321archlab.com/reels-inmobiliarios">
<meta property="og:title" content="La fábrica de reels para inmobiliarias · aiuda. INMO"><meta property="og:description" content="Reels animados con cifras verdaderas. Tu fábrica por $${precio}, pago único. Hazlos tú, te los hacemos o monta tu fábrica completa.">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Instrument+Serif:ital@0;1&family=DM+Mono:wght@400;500&display=swap" rel="stylesheet">
<style>
:root{--ink:#0a0a0a;--mut:#6b6b6b;--line:#e8e8e8;--bg:#fff;--soft:#f5f5f4;--azul:#e2b21b;--oroTxt:#a77d00}
*{box-sizing:border-box;margin:0;padding:0}html{scroll-behavior:smooth}
body{font-family:Inter,system-ui,sans-serif;color:var(--ink);background:var(--bg);-webkit-font-smoothing:antialiased;overflow-x:hidden}
a{color:inherit;text-decoration:none}
.mono{font-family:'DM Mono',monospace;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:var(--mut)}
.serif{font-family:'Instrument Serif',serif;font-style:italic;font-weight:400;letter-spacing:-.01em}
nav{position:fixed;top:0;left:0;right:0;z-index:30;display:flex;align-items:center;justify-content:space-between;padding:16px 4vw;background:rgba(255,255,255,.82);backdrop-filter:blur(14px)}
nav .logo{display:inline-flex;align-items:center;gap:2px;background:#17171a;color:#fff;border-radius:10px;padding:8px 14px;font-weight:800;font-size:20px;letter-spacing:-.04em}nav .logo i{color:var(--azul);font-style:normal}nav .logo small{font-family:'DM Mono',monospace;font-size:11px;font-weight:500;letter-spacing:.14em;color:var(--azul);margin-left:8px}
nav .der{display:flex;align-items:center;gap:12px}.idi{display:inline-flex;border:1.5px solid var(--line);border-radius:99px;padding:3px;background:#fff}.idi a{padding:6px 11px;border-radius:99px;font-size:12.5px;font-weight:700;color:var(--mut)}.idi a.on{background:var(--ink);color:#fff}
nav ul{display:flex;gap:30px;list-style:none;font-size:14px;color:var(--mut);font-weight:500}nav ul a:hover{color:var(--ink)}
.pill{display:inline-flex;align-items:center;gap:8px;background:var(--ink);color:#fff;border-radius:999px;padding:12px 22px;font-weight:600;font-size:14px;transition:transform .2s,background .2s}
.pill:hover{transform:translateY(-2px);background:var(--azul);color:#17171a}.pill.lg{padding:18px 34px;font-size:17px}
.pill.out{background:transparent;color:var(--ink);border:1.5px solid var(--ink)}.pill.out:hover{background:var(--ink);color:#fff}
section{padding:120px 4vw}.wrap{max-width:1180px;margin:0 auto}
h1{font-weight:700;font-size:clamp(46px,8.4vw,128px);line-height:.92;letter-spacing:-.055em}
h2{font-weight:700;font-size:clamp(36px,5.2vw,78px);line-height:.96;letter-spacing:-.045em}
h1 em,h2 em{font-family:'Instrument Serif',serif;font-style:italic;font-weight:400;letter-spacing:-.02em}
.hero{padding-top:150px;text-align:center;min-height:100svh;display:flex;flex-direction:column;align-items:center}
.hero .mono{margin-bottom:26px}
.hero p.sub{max-width:640px;margin:30px auto 0;font-size:clamp(17px,1.6vw,21px);color:var(--mut);line-height:1.5}
.hero .acc{display:flex;gap:12px;margin-top:36px;flex-wrap:wrap;justify-content:center}
.swap{display:inline-block;position:relative;color:var(--oroTxt);min-width:3ch}
.swap span{transition:opacity .35s,filter .35s}
.price-tag{margin-top:18px;font-size:14px;color:var(--mut)}
/* abanico */
.fan{height:260vh;position:relative}
.fan .stick{position:sticky;top:0;height:100svh;display:flex;align-items:center;justify-content:center;overflow:hidden}
.fan h2{position:absolute;top:13vh;text-align:center;width:90%;left:5%;z-index:1;transition:opacity .3s}
.fan .stage{position:relative;width:100%;height:100%}
.card{position:absolute;left:50%;top:54%;width:clamp(150px,19vw,250px);aspect-ratio:9/16;margin-left:calc(clamp(150px,19vw,250px)/-2);margin-top:calc(clamp(150px,19vw,250px)*-0.89);border-radius:22px;overflow:hidden;background:#111;box-shadow:0 30px 60px -20px rgba(0,0,0,.35);will-change:transform}
.card video,.kc video{width:100%;height:100%;object-fit:cover;display:block}
.card .cap{position:absolute;left:0;right:0;bottom:0;padding:34px 12px 12px;background:linear-gradient(transparent,rgba(0,0,0,.78));color:#fff;display:flex;flex-direction:column;gap:2px;opacity:0;transition:opacity .4s}
.fan.open .card .cap{opacity:1}.card .cap b{font-size:13px;font-weight:600}.card .cap span{font-size:11px;opacity:.75}
.fan .nota{position:absolute;bottom:11vh;left:0;right:0;text-align:center;padding:0 6vw;opacity:0;transition:opacity .5s}.fan.open .nota{opacity:1}
/* kit */
.kitgrid{display:grid;grid-template-columns:repeat(4,1fr);gap:18px;margin-top:56px}
.kc{border-radius:20px;overflow:hidden;background:var(--soft)}.kc video{width:100%;height:auto;aspect-ratio:9/16;object-fit:cover;background:#111}
.kc figcaption{padding:16px 18px 20px;display:flex;flex-direction:column;gap:4px}.kc b{font-size:17px;letter-spacing:-.02em}.kc span{font-size:13.5px;color:var(--mut);line-height:1.4}
.head{display:flex;flex-direction:column;gap:18px;max-width:760px}.head p{font-size:19px;color:var(--mut);line-height:1.55}
/* qué recibes */
.dark{background:var(--ink);color:#fff;border-radius:36px;margin:0 2vw}.dark .mono{color:#9a9a9a}.dark .head p{color:#a8a8a8}
.vers{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-top:56px}
.ver{border:1px solid #2b2b2b;border-radius:26px;padding:34px;display:flex;flex-direction:column;gap:18px;background:#111}
.ver h3{font-size:28px;letter-spacing:-.035em}.ver .tag{align-self:flex-start;background:var(--azul);color:#17171a;font-size:11px;padding:5px 12px;border-radius:99px;font-family:'DM Mono',monospace;letter-spacing:.06em;text-transform:uppercase}
.ver ul{list-style:none;display:flex;flex-direction:column;gap:11px;font-size:15.5px;color:#cfcfcf;line-height:1.45}.ver li::before{content:'→ ';color:var(--azul)}
.ver .para{font-size:14px;color:#8d8d8d;border-top:1px solid #2b2b2b;padding-top:16px;margin-top:auto}
.regla{margin-top:22px;text-align:center;color:#a8a8a8;font-size:15px}
/* pasos */
.pasos{margin-top:60px;display:grid;grid-template-columns:repeat(5,1fr);gap:14px;counter-reset:p}
.paso{border-top:2px solid var(--ink);padding-top:18px;counter-increment:p}.paso::before{content:'0' counter(p);font-family:'DM Mono',monospace;font-size:12px;color:var(--oroTxt)}
.paso b{display:block;font-size:19px;letter-spacing:-.03em;margin:8px 0}.paso p{font-size:14.5px;color:var(--mut);line-height:1.5}
.skill{margin-top:60px;display:grid;grid-template-columns:1.1fr .9fr;gap:30px;align-items:start}
.term{background:#0d0d0d;color:#e6e6e6;border-radius:20px;padding:26px;font-family:'DM Mono',monospace;font-size:13px;line-height:1.75;overflow:auto}
.term .c{color:#6d6d6d}.term .g{color:#7ee787}.term .b{color:#79b8ff}
.skill ul{list-style:none;display:flex;flex-direction:column;gap:16px}.skill li{padding-bottom:16px;border-bottom:1px solid var(--line);font-size:15.5px;line-height:1.5;color:var(--mut)}.skill li b{color:var(--ink);display:block;font-size:17px;margin-bottom:3px;letter-spacing:-.02em}
/* para quién */
.quien{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-top:50px}
.quien div{background:var(--soft);border-radius:24px;padding:32px}.quien h3{font-size:22px;letter-spacing:-.03em;margin-bottom:16px}
.quien ul{list-style:none;display:flex;flex-direction:column;gap:11px;font-size:15.5px;color:#4a4a4a;line-height:1.45}.quien li::before{content:'✓ ';color:var(--oroTxt);font-weight:700}.quien .no li::before{content:'× ';color:#c33}
/* precio */
.oferta{text-align:center}.oferta .big{font-size:clamp(90px,16vw,220px);font-weight:800;letter-spacing:-.07em;line-height:.9;margin:20px 0 8px}.oferta .big sup{font-size:.32em;vertical-align:top;position:relative;top:.18em;margin-right:4px}
.oferta .iva{color:var(--mut);font-size:15px}.oferta .incl{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;max-width:820px;margin:36px auto}
.oferta .incl span{border:1px solid var(--line);border-radius:99px;padding:9px 16px;font-size:14px;color:#3c3c3c;background:#fff}
.oferta .acc{display:flex;gap:12px;justify-content:center;flex-wrap:wrap;margin-top:8px}
.garantia{max-width:560px;margin:34px auto 0;color:var(--mut);font-size:14.5px;line-height:1.55}
/* faq */
.faq{max-width:820px;margin:50px auto 0}details{border-bottom:1px solid var(--line);padding:22px 0}summary{cursor:pointer;font-size:19px;font-weight:600;letter-spacing:-.02em;list-style:none;display:flex;justify-content:space-between;gap:20px}summary::after{content:'+';font-size:26px;line-height:.8;color:var(--oroTxt);transition:transform .2s}details[open] summary::after{transform:rotate(45deg)}
details p{margin-top:14px;color:var(--mut);line-height:1.6;font-size:16px}
footer{padding:60px 4vw 120px;text-align:center;color:var(--mut);font-size:13.5px;line-height:1.7}footer b{color:var(--ink)}
.barra{position:fixed;left:50%;bottom:18px;transform:translate(-50%,120px);z-index:40;transition:transform .4s;display:flex;align-items:center;gap:16px;background:var(--ink);color:#fff;border-radius:99px;padding:8px 8px 8px 24px;box-shadow:0 14px 40px -10px rgba(0,0,0,.5)}
.barra.on{transform:translate(-50%,0)}.barra span{font-size:14px;font-weight:600}.barra button{background:var(--azul);color:#17171a;border:0;border-radius:99px;padding:11px 20px;font-weight:700;font-size:14px;cursor:pointer;font-family:inherit}
button.pill{border:0;cursor:pointer;font-family:inherit}button.pill.out{border:1.5px solid var(--ink)}
@media(max-width:900px){nav ul{display:none}section{padding:80px 5vw}.kitgrid{grid-template-columns:repeat(2,1fr)}.vers,.quien,.skill{grid-template-columns:1fr}.pasos{grid-template-columns:1fr 1fr}.dark{margin:0}.card{border-radius:16px}}

/* escalera */
.esc4{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:16px;margin-top:50px}
.tier{border:1.5px solid var(--line);border-radius:26px;padding:28px 26px;display:flex;flex-direction:column;gap:12px;background:#fff}
.tier.hoy{border-color:var(--ink);box-shadow:0 0 0 1px var(--ink)}.tier h3{font-size:24px;letter-spacing:-.035em;line-height:1.05}.tier .para{color:var(--mut);font-size:14.5px;line-height:1.45}
.tier .pr{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}.tier .pr b{font-size:54px;letter-spacing:-.05em;font-weight:800;line-height:1}.tier .pr span{color:var(--mut);font-size:13px}
.tier ul{list-style:none;display:flex;flex-direction:column;gap:9px;font-size:14px;color:#3c3c3c;line-height:1.4;margin-bottom:8px}.tier li::before{content:'→ ';color:var(--oroTxt);font-weight:800}
.tier .var{display:none;flex-direction:column;gap:12px;flex:1}.tier .var.on{display:flex}.tier>.sel{display:grid;grid-template-columns:1fr 1fr;gap:4px;background:var(--soft);border-radius:14px;padding:4px}.sel button{margin:0;border:0;background:transparent;border-radius:11px;padding:9px 6px;font-family:inherit;font-size:13px;color:var(--mut);cursor:pointer;line-height:1.3}.sel button b{display:block;font-size:15px}.sel button.on{background:var(--ink);color:#fff}.ig{font-weight:700;text-decoration:underline}.card .cap .ig{font-size:11px;opacity:1}.kc a{display:block}.tier button.pill{margin-top:auto}.fabrica{margin-top:50px;background:var(--ink);color:#fff;border:2px solid var(--azul);border-radius:28px;padding:38px 36px;display:flex;justify-content:space-between;align-items:center;gap:28px;flex-wrap:wrap}.fabrica>div:first-child{max-width:520px}.fabrica .mono{color:var(--azul);display:block;margin-bottom:10px}
.fabrica>div>b{font-size:40px;letter-spacing:-.045em}.fabrica>div:first-child>p{color:#c8c8c8;font-size:16px;line-height:1.5;margin-top:10px}.fpr{display:flex;align-items:flex-end;gap:22px;flex-wrap:wrap}.fpr p b{display:block;font-size:52px;letter-spacing:-.05em;font-weight:800;line-height:1}.fpr p span,.fpr small{color:#9a9a9a;font-size:13px}.fpr .pill{background:var(--azul);color:#17171a}
.fld small{display:block;color:var(--mut);font-size:12.5px;margin-top:4px;line-height:1.4}.caja textarea,.caja select{width:100%;border:1.5px solid var(--line);border-radius:12px;padding:12px;font-size:16px;font-family:inherit;outline:0}
/* caja de compra */
.vel{position:fixed;inset:0;z-index:100;background:rgba(10,10,10,.55);backdrop-filter:blur(6px);display:none;align-items:flex-end;justify-content:center;padding:0}
.vel.on{display:flex}
.caja{background:#fff;width:100%;max-width:560px;max-height:94svh;overflow:auto;border-radius:28px 28px 0 0;padding:30px 26px 34px;position:relative;animation:sube .3s ease}
@keyframes sube{from{transform:translateY(40px);opacity:0}to{transform:none;opacity:1}}
@media(min-width:700px){.vel{align-items:center}.caja{border-radius:28px}}
.caja h3{font-size:26px;letter-spacing:-.04em;margin-bottom:6px}.caja .mut{color:var(--mut);font-size:14.5px;line-height:1.5}
.caja .x{position:absolute;top:14px;right:16px;border:0;background:var(--soft);width:34px;height:34px;border-radius:50%;font-size:18px;cursor:pointer}
.caja .tot{display:flex;justify-content:space-between;align-items:baseline;border:1px solid var(--line);border-radius:16px;padding:14px 18px;margin:18px 0}.caja .tot b{font-size:26px;letter-spacing:-.04em}
.caja label{display:block;font-size:13px;font-weight:600;margin:14px 0 6px}
.caja input[type=text],.caja input[type=email],.caja input[type=tel]{width:100%;border:1.5px solid var(--line);border-radius:12px;padding:14px;font-size:16px;font-family:inherit;outline:0}
.caja input:focus{border-color:var(--ink)}
.caja .chk{display:flex;gap:10px;align-items:flex-start;font-size:13px;color:var(--mut);margin-top:16px;line-height:1.45}.caja .chk input{margin-top:3px}
.caja .btn{width:100%;margin-top:18px;border:0;border-radius:14px;padding:16px;font-size:16px;font-weight:700;background:var(--ink);color:#fff;cursor:pointer;font-family:inherit}
.caja .btn:hover{background:var(--azul);color:#17171a}.caja .btn[disabled]{opacity:.5;cursor:wait}
.caja .btn.sec{background:var(--soft);color:var(--ink)}.caja .btn.sec:hover{background:#e9e9e7}
.caja .err{color:#c0322b;font-size:14px;margin-top:12px}
.formas{display:grid;gap:10px;margin-top:16px}.formas button{display:flex;align-items:center;justify-content:space-between;text-align:left;border:1.5px solid var(--line);background:#fff;border-radius:16px;padding:16px 18px;font-size:16px;font-weight:600;cursor:pointer;font-family:inherit}
.formas button:hover{border-color:var(--ink)}.formas small{display:block;font-weight:400;color:var(--mut);font-size:13px;margin-top:2px}
.cuenta{background:var(--soft);border-radius:16px;padding:16px 18px;font-size:14.5px;line-height:1.6;white-space:pre-wrap;margin-top:14px}
.ref{display:inline-block;background:#17171a;color:var(--azul);font-family:'DM Mono',monospace;border-radius:10px;padding:8px 14px;font-size:18px;letter-spacing:.08em;margin:6px 0}
.eleg{display:grid;gap:10px;margin-top:14px}.eleg button{text-align:left;border:1.5px solid var(--line);border-radius:16px;background:#fff;padding:16px;cursor:pointer;font-family:inherit;font-size:14px;line-height:1.45}
.eleg button.on{border-color:var(--ink);box-shadow:0 0 0 2px var(--ink)}.eleg b{display:block;font-size:16px;margin-bottom:3px}.eleg em{font-style:normal;color:var(--mut)}
.paso-n{font-family:'DM Mono',monospace;font-size:11px;letter-spacing:.1em;color:var(--oroTxt);text-transform:uppercase;margin-bottom:8px}
.spin{display:inline-block;width:16px;height:16px;border:2px solid currentColor;border-right-color:transparent;border-radius:50%;animation:g .7s linear infinite;vertical-align:-3px;margin-right:8px}@keyframes g{to{transform:rotate(360deg)}}
.hero p.sub b{color:var(--ink)}
.cmp{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:16px;margin-top:50px}
.cm{border:1.5px solid var(--line);border-radius:24px;padding:26px;display:flex;flex-direction:column;gap:8px}.cm>b{font-size:56px;letter-spacing:-.05em;line-height:1;font-weight:800}.cm p{color:var(--mut);font-size:14.5px;line-height:1.5}.cm p b{color:var(--ink)}
.cm.uno{background:var(--ink);color:#fff;border-color:var(--ink)}.cm.uno .mono{color:#9a9a9a}.cm.uno p{color:#c8c8c8}.cm.uno p b{color:#fff}
.calc{margin-top:18px;border:1.5px dashed var(--line);border-radius:24px;padding:24px 26px;display:grid;grid-template-columns:1fr auto;gap:12px 24px;align-items:center}
.calc b{font-size:19px;letter-spacing:-.03em}.calc p{color:var(--mut);font-size:14.5px;margin-top:3px}
.calc .cin{display:flex;align-items:center;gap:6px;border:1.5px solid var(--ink);border-radius:14px;padding:6px 14px;background:#fff}.calc .cin span{font-weight:700}.calc input{border:0;outline:0;font-size:20px;width:190px;font-family:inherit;padding:8px 0}
.calc .cres{grid-column:1/-1;font-size:17px;color:var(--ink);background:var(--soft);border-radius:14px;padding:14px 18px;margin:0;line-height:1.5}
.vs{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-top:50px}
.vs>div{border-radius:26px;padding:32px}.vs h3{font-size:24px;letter-spacing:-.035em;margin-bottom:16px}.vs ul{list-style:none;display:flex;flex-direction:column;gap:12px;font-size:16px;line-height:1.45}
.vs .mal{background:var(--soft);color:#555}.vs .mal li::before{content:'× ';color:#c33;font-weight:800}
.vs .bien{background:var(--ink);color:#fff}.vs .bien li::before{content:'✓ ';color:var(--azul);font-weight:800}
.fuen{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:18px;margin-top:50px}.fuen div{border-top:2px solid var(--azul);padding-top:16px}.fuen b{display:block;font-size:19px;letter-spacing:-.03em;margin-bottom:8px}.fuen p{font-size:14.5px;color:#a8a8a8;line-height:1.55}
.caja2{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-top:50px}.caja2 ul{list-style:none;display:flex;flex-direction:column;gap:14px}
.caja2 li{border:1.5px solid var(--line);border-radius:20px;padding:18px 22px;font-size:15px;line-height:1.5;color:var(--mut)}.caja2 li b{display:block;color:var(--ink);font-size:17px;letter-spacing:-.02em;margin-bottom:3px}
.caja2 li.bono{border-color:var(--azul);background:#fffaf0}.caja2 li.bono .mono{color:var(--oroTxt);display:block;margin-bottom:4px}
.acc2{display:flex;gap:12px;margin-top:34px;justify-content:center}
.gar{background:var(--soft)}.gar .head p{font-size:18px}
.oferta .costo{max-width:560px;margin:26px auto 0;font-size:16.5px;line-height:1.55;font-weight:600}
@media(max-width:900px){.vs,.caja2,.calc{grid-template-columns:1fr}}
@media(prefers-reduced-motion:reduce){*{scroll-behavior:auto!important}}
</style>${pixel ? `<script>!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${pixel}');fbq('track','PageView')</script>` : ''}</head><body>
<nav><a class="logo" href="#top">aiuda<i>.</i><small>INMO</small></a><ul><li><a href="#cuenta">La cuenta</a></li><li><a href="#kit">Ejemplos</a></li><li><a href="#recibes">Qué incluye</a></li><li><a href="#escalera">Planes</a></li><li><a href="#preguntas">Preguntas</a></li></ul><div class="der"><span class="idi"><a href="?lang=es" data-l="es">ES</a><a href="?lang=en" data-l="en">EN</a></span><a class="pill" href="#comprar">Comprar →</a></div></nav>

<header class="hero" id="top">
<div class="mono">aiuda. INMO · La fábrica de reels</div>
<h1>La fábrica de reels<br><span class="swap" id="swap"><span>para inmobiliarias.</span></span></h1>
<p class="sub">Mientras decides si grabar, otro corredor ya publicó. Con tus fotos o solo una idea, tienes un reel animado con voz, música y subtítulos, y con cifras de tu propiedad y de la zona <b>con su fuente</b>. Hazlo tú, o lo hacemos nosotros.</p>
<div class="acc"><a class="pill lg" href="#comprar">Quiero mi fábrica · ${usd(precio)}</a><a class="pill lg out" href="#kit">Ver ejemplos</a></div>
<p class="price-tag">${usd(precio)} ${IVA} · pago único · sin mensualidades · garantía de instalación de 7 días${precio === unReel ? ' · lo que cuesta un solo reel hecho a pedido' : ''}</p>
</header>

<div class="fan" id="fan"><div class="stick"><h2>Así se ve una<br><em>fábrica de reels.</em></h2>
<div class="stage" id="stage">${NOTICIAS.map(card).join('')}</div>
<p class="nota mono">Reels reales de nuestra fábrica, publicados en nuestras cuentas. Toca uno para verlo en Instagram.</p></div></div>

<section id="cuenta"><div class="wrap">
<div class="head"><span class="mono">La cuenta que nadie te hace</span><h2>${unReel ? `1 reel personalizado cuesta ${usd(unReel)}${usa ? ' USD' : ''}.` : 'Publicar cuesta.'}<br><em>La fábrica cuesta ${usd(precio)}, una sola vez.</em></h2>
<p>A pedido pagas por cada reel; con la fábrica los haces tú y no nos vuelves a pagar.</p></div>
<div class="cmp">
${unReel ? `<div class="cm"><span class="mono">Personalizado</span><b>${usd(unReel)}</b><p>${usa ? 'USD' : 'Precio final'}. Te hacemos <b>1 reel</b>.${pack ? ` O <b>5 reels</b> por ${usd(pack)}.` : ''}</p></div>` : ''}
<div class="cm uno"><span class="mono">La fábrica · kit</span><b>${usd(precio)}</b><p>${usa ? 'USD' : 'Precio final'}, <b>una sola vez</b>. Los reels los haces tú con tu plan de Claude, sin pagarnos por cada uno.</p></div>
${plan ? `<div class="cm"><span class="mono">Plan mensual</span><b>${usd(plan)}</b><p>${usa ? 'USD' : 'Precio final'} al mes. Te hacemos <b>20 reels</b>, con entregas semanales.${plan60 ? ` O <b>60 reels</b> por ${usd(plan60)} al mes.` : ''}</p></div>` : ''}
</div>
<div class="calc">
<div><b>¿Cuánto ganas por una venta?</b><p>Escribe tu comisión promedio y mira cuánto pesa el kit.</p></div>
<div class="cin"><span>$</span><input id="com" type="text" inputmode="decimal" placeholder="escribe tu comisión" aria-label="Tu comisión promedio por una venta"></div>
<p class="cres" id="res">Escribe tu comisión y mira cuánto pesa el kit.</p>
</div>
</div></section>

<section class="dos"><div class="wrap">
<div class="head"><span class="mono">Dos corredores, el mismo mercado</span><h2>La diferencia no es el talento.<br><em>Es una herramienta de ${usd(precio)}.</em></h2></div>
<div class="vs">
<div class="mal"><h3>El que sigue igual</h3><ul><li>Graba el recorrido el domingo y lo edita el lunes, cuando le queda tiempo.</li><li>Dice la cifra «de memoria». Si se equivoca, el comprador lo nota.</li><li>Paga un editor y cada cambio cuesta otro día.</li><li>Su reel se parece al de todas las demás inmobiliarias.</li><li>Publica tres veces al mes y se pregunta por qué no le escriben.</li></ul></div>
<div class="bien"><h3>El que fabrica</h3><ul><li>Tiene tres reels listos antes del almuerzo.</li><li>Cada cifra viene de su ficha o de una fuente que se cita.</li><li>Cambia un dato y vuelve a generar. Sin esperar a nadie.</li><li>Su estilo es reconocible: plano que se dibuja, cuenta clara, recorrido con cifras.</li><li>Cuando el comprador le escribe, ya vio el reel entero.</li></ul></div>
</div>
</div></section>

<section id="escalera"><div class="wrap">
<div class="head"><span class="mono">Elige cómo fabricarlos</span><h2>Elige cómo tener <em>tus reels.</em></h2>
<p>El mismo oficio en cada escalón: ganchos que se entienden sin sonido, una sola toma, voz natural, música y efectos que encajan con los cortes, subtítulos sincronizados y solo tus datos. Tú decides cuánto quieres hacer y cuánto hacemos nosotros.</p></div>
<div class="esc4">${escalera}</div>
<div class="fabrica"><div><span class="mono">Solución empresarial · B2B</span><b>Fábrica completa</b><p>Reels todos los días, con tus estilos, tus cuentas y publicación automática, para inmobiliarias, promotoras y constructoras con equipo de ventas. Usa tu propio plan de Claude.</p></div>
<div class="fpr">${fabrica ? `<p><b>${usd(fabrica.instalacion)}</b><span>instalación</span></p><p><b>${usd(fabrica.mensual)}</b><span>al mes</span></p><small>${IVA}</small>` : ''}<button class="pill lg" data-fabrica>Comprar la fábrica</button></div></div>
</div></section>

<section id="kit"><div class="wrap">
<div class="head"><span class="mono">Lo que fabricamos</span><h2>Reels animados de <em>todo lo que vende una inmobiliaria.</em></h2>
<p>Planos que se dibujan, maquetas en corte, gemelos digitales, casas por dentro, cuentas de inversión, noticias del mercado. Estos cuatro salieron de nuestra fábrica completa. El kit aplica el mismo oficio —una sola toma, voz natural, música y efectos con los cortes, subtítulos sincronizados— a tu propiedad, con tus datos y tu marca. Vertical 1080 × 1920.</p></div>
<div class="kitgrid">${KIT.map(kitCard).join('')}</div>
</div></section>

<section id="verdad" class="dark"><div class="wrap">
<div class="head"><span class="mono">Por qué no es otro «reel con IA»</span><h2>Un reel bonito con una cifra inventada <em>te cuesta la credibilidad.</em></h2>
<p>La IA suelta números con total seguridad. Aquí no la dejamos: es lo que más nos importa y lo que nadie más te dice.</p></div>
<div class="fuen">
<div><b>Ninguna cifra la inventa la IA</b><p>Todo número sale de tu ficha o de una fuente que se cita. Un dato sin fuente no entra al reel.</p></div>
<div><b>Lo calculado se comprueba</b><p>Diferencias y totales se calculan y se revisan; el reel no se entrega si algo no cuadra.</p></div>
<div><b>Tú apruebas antes de armar</b><p>Ves el guion y el estilo. Nada se renderiza hasta que dices «dale».</p></div>
<div><b>Revisión automática</b><p>Texto cortado, tramos quietos y primer cuadro: se miden antes de darte el video.</p></div>
</div>
</div></section>

<section id="recibes"><div class="wrap">
<div class="head"><span class="mono">Todo lo que entra por ${usd(precio)}</span><h2>Tu fábrica, <em>con todo adentro.</em></h2>
<p>Pagas una vez. Después del pago eliges una de las dos versiones y descargas al instante, con la licencia a tu nombre.</p></div>
<div class="caja2">
<ul>
<li><b>Tu fábrica de reels</b>El armador con pantallas, o la carpeta para tu agente de IA: la eliges tú después de pagar.</li>
<li><b>4 estilos de reel</b>El recibo que se va, el plano que se dibuja, recorrido con cifras y la cuenta clara, más la guía para crear el tuyo.</li>
<li><b>Voz, música, efectos y subtítulos</b>Voz natural de Gemini con tu llave gratuita de Google, música original y subtítulos palabra por palabra.</li>
<li><b>Instalador con prueba</b>Comprueba que tu equipo renderiza un reel antes de que armes el primero.</li>
<li><b>Texto para publicar</b>Descripción y etiquetas listas, con el mismo dato que el reel.</li>
</ul>
<ul>
<li class="bono"><span class="mono">Bono</span><b>30 ideas de reel inmobiliario, cada una con su gancho</b>Para el que arrienda, para el que invierte, para ti como corredor y para el mercado. Con los datos que debes poner en cada una.</li>
<li class="bono"><span class="mono">Bono</span><b>Lista de revisión antes de publicar</b>El primer segundo, los datos, la pantalla, el sonido, el cierre y los permisos, en una hoja.</li>
<li><b>Licencia a tu nombre</b>Para las propiedades que tú o tu oficina venden o arriendan, todas las veces que quieras.</li>
<li><b>Actualizaciones</b>Siempre la última versión en tu enlace de «Mis compras».</li>
<li><b>Garantía de instalación de 7 días</b>Si no logras que funcione en tu equipo y no lo resolvemos contigo, te devolvemos tu dinero.</li>
</ul>
</div>
<div class="acc2"><button class="pill lg" data-comprar="KIT_REELS_INMO">Quiero mi fábrica · ${usd(precio)}</button></div>
</div></section>

<section id="versiones" class="dark"><div class="wrap">
<div class="head"><span class="mono">Si la fabricas tú: el kit</span><h2>Tu fábrica en dos formas.<br><em>Eliges una.</em></h2>
<p>Las dos usan tu Claude y tu voz de Gemini: el gasto de IA es tuyo, no nuestro.</p></div>
<div class="vers">
<div class="ver"><span class="tag">Versión A · Armador</span><h3>El estudio en tu navegador</h3><ul>
<li><b>Abrir aqui.html</b> + un <b>puente local</b> que conecta con tu plan de Claude en un clic (o con tu llave de Anthropic, o copiando y pegando en claude.ai)</li>
<li><b>Opus escribe el guion y anima cada plano</b> con los tiempos exactos de la voz; el armador lo revisa solo (texto cortado, tramos quietos) y te deja pedir ajustes</li>
<li><b>Voz natural de Gemini con tu llave de Google</b> (gratis), música original y efectos que encajan con cada corte</li>
<li>Tus fotos como base, subtítulos sincronizados palabra por palabra, MP4 vertical 1080 × 1920</li>
<li><b>Instalador tipo skill</b>: tu agente lo instala y lo abre por ti</li></ul>
<div class="para">Para ti si: prefieres pantallas y botones. Todo corre en tu equipo; tus llaves no salen de él.</div></div>
<div class="ver"><span class="tag">Versión B · Estudio</span><h3>La carpeta para tu agente de IA</h3><ul>
<li><b>Una carpeta (SKILL.md y AGENTS.md)</b> que usa Claude Code, Codex y cualquier agente con consola; Opus por defecto</li>
<li>Investiga la zona con fuentes, escribe la historia y el guion, <b>escribe cada plano a mano</b> y lo revisa cuadro por cuadro como un director duro</li>
<li>Tus <b>fotos y videos como base</b>, voz de Gemini con tu llave, música y efectos sincronizados, subtítulos exactos</li>
<li><b>4 estilos y la guía para crear el tuyo</b> a partir de cualquier reel que te guste, con ejemplo completo y prueba de instalación</li>
<li>Siempre la última versión en tu enlace de «Mis compras»</li></ul>
<div class="para">Para ti si: ya trabajas con un agente de IA y quieres lo más completo.</div></div>
</div>
<p class="regla">Una sola versión por compra, y la elección es definitiva. Las cuentas de IA (Claude y Google) las pagas tú; la voz de Gemini con su llave gratuita casi no cuesta.</p>
</div></section>

<section id="skill"><div class="wrap">
<div class="head"><span class="mono">Cómo funciona la fábrica</span><h2>De una idea a <em>un reel</em> en minutos.</h2>
<p>La fábrica es un procedimiento que sigue tu Claude paso a paso, con un director de guion, voz, música y render.</p></div>
<div class="pasos">
<div class="paso"><b>Tema y datos</b><p>Una propiedad, un consejo, una cuenta de inversión o una noticia; tus datos, fotos y contacto. Si falta algo, te lo pregunta una sola vez.</p></div>
<div class="paso"><b>Zona</b><p>Busca datos que le importan a quien compra ahí, con su fuente. Un dato sin fuente no entra.</p></div>
<div class="paso"><b>Director</b><p>Tu Claude (Opus o Sonnet) escribe gancho, escenas, cámara, transiciones y sonidos. Marca cualquier cifra que no esté en tus datos.</p></div>
<div class="paso"><b>Tu visto bueno</b><p>Ves el guion y el estilo. Nada se arma hasta que tú lo apruebes.</p></div>
<div class="paso"><b>Voz y render</b><p>Voz de Gemini, música y efectos, una sola toma en 1080 × 1920 y el texto para publicar.</p></div>
</div>
<div class="skill"><div class="term"><span class="c"># tú, en Claude Code</span><br><span class="b">&gt;</span> haz un reel de mi casa de campo en Puembo, 120 m², $168.000<br><br><span class="c"># la skill trabaja</span><br><span class="g">✓</span> te pregunta: ¿Opus o Sonnet?<br><span class="g">✓</span> investiga Puembo y guarda las fuentes<br><span class="g">✓</span> el director escribe el guion<br><span class="g">✓</span> te lo muestra · tú dices «dale»<br><span class="g">✓</span> voz de Gemini + música + efectos<br><span class="g">✓</span> una toma con HyperFrames y revisa los cuadros<br><br><span class="b">→</span> reel.mp4 · texto para publicar · fuentes</div>
<ul><li><b>Cuida el diseño por ti</b>El gancho ya está en el primer cuadro, el texto no se sale del área segura y el cierre sostiene precio, lugar y contacto.</li>
<li><b>Código abierto, sin sorpresas</b>Renderiza con HyperFrames (Apache-2.0) y GSAP. No usa herramientas con licencia que te obliguen a pagar por persona.</li>
<li><b>Tú mandas</b>Ves y editas el guion antes de armar el reel, y el proyecto queda en archivos para retocarlo y volver a generar.</li></ul></div>
</div></section>

<section id="norteamerica"><div class="wrap">
<div class="head"><span class="mono">Ecuador · Estados Unidos · Canadá</span><h2>¿Vendes en Estados Unidos <em>o en Canadá?</em></h2>
<p>La fábrica sirve igual donde vendas. Hoy está probada en español, que es justo lo que necesitas para llegar a compradores hispanos desde tu marca. ${paypalOk ? 'Pagas en dólares (USD) con PayPal: con tu cuenta o con tarjeta de cualquier país.' : 'Para pagar desde fuera de Ecuador, escríbenos y te indicamos cómo.'} Los datos de zona se citan con su fuente en cualquier ciudad.</p>
<p style="margin-top:14px">¿Quieres reels en inglés? Escríbenos antes de comprar y te decimos qué está listo hoy y qué no. No te vendemos lo que todavía no hemos probado.</p></div>
<div class="acc2" style="justify-content:flex-start"><a class="pill out" href="${waDuda}" target="_blank" rel="noopener">Preguntar por WhatsApp</a></div>
</div></section>

<section><div class="wrap">
<div class="head"><span class="mono">Para quién es</span><h2>Hecha para quien <em>vende inmuebles.</em></h2></div>
<div class="quien"><div><h3>Es para ti si…</h3><ul><li>Eres corredor, inmobiliaria o promotor y quieres presencia diaria en redes</li><li>Quieres reels animados con cifras, planos y dibujos, no solo fotos con música</li><li>Prefieres fabricarlos tú sin depender de un editor, o que te los hagamos</li><li>Tienes un plan de Claude.ai (Pro o Max) o una llave de la API de Anthropic, y una llave gratuita de Google para la voz</li></ul></div>
<div class="no"><h3>No es para ti si…</h3><ul><li>Esperas que se publique solo en tus redes (el kit y los reels a pedido entregan el video; la fábrica completa publica por ti)</li><li>Quieres video generado con IA con personas o actores</li><li>Esperas que el reel venda por sí solo: el reel abre la conversación, la venta es tuya</li><li>Prefieres seguir publicando tres veces al mes y esperar</li></ul></div></div>
</div></section>

<section id="garantia" class="gar"><div class="wrap">
<div class="head" style="margin:0 auto;text-align:center;align-items:center"><span class="mono">El riesgo es nuestro</span><h2>Garantía de instalación <em>de 7 días.</em></h2>
<p>Si en los 7 días siguientes a tu compra no logras que el kit funcione en tu equipo y no lo resolvemos contigo, te devolvemos lo que pagaste. Escríbenos por WhatsApp con tu referencia de compra.</p>
<p style="font-size:15px">Para ser claros: la garantía cubre que el kit funcione. No garantiza vistas, ventas ni resultados en redes; nadie honesto puede prometerte eso.</p></div>
</div></section>

<section id="comprar" class="oferta"><div class="wrap">
<span class="mono">Kit · tu propia fábrica de reels</span>
<div class="big"><sup>$</sup>${precio}</div><p class="iva">${IVA} · pago único · entrega al instante</p>
<div class="incl"><span>4 estilos y la guía del tuyo</span><span>Voz natural de Gemini</span><span>Música y efectos con los cortes</span><span>Subtítulos sincronizados</span><span>Armador o carpeta para tu agente</span><span>30 ideas con su gancho</span><span>Lista de revisión</span><span>Licencia a tu nombre</span><span>Garantía de 7 días</span></div>
<div class="acc"><button class="pill lg" data-comprar="KIT_REELS_INMO">Quiero mi fábrica · ${usd(precio)}</button></div>
<p class="costo">Cada semana sin publicar con datos verdaderos es una semana en que otro corredor se queda con la conversación.${frente ? ` ${usd(precio)} es ${frente}.` : ''}</p>
<p class="garantia">${usa && paypalOk ? 'Pagas en dólares con PayPal, con tu cuenta o con tarjeta.' : `Pagas con tarjeta (PayPhone), por transferencia bancaria${paypalOk ? ' o en dólares con PayPal' : ''}.`} Apenas se confirma, eliges tu versión y descargas el ZIP aquí mismo. El cobro es a nombre de Tresdosuno Soluciones Inmobiliarias SAS.</p>
</div></section>

<section id="preguntas"><div class="wrap">
<div class="head" style="margin:0 auto;text-align:center"><span class="mono">Preguntas</span><h2>Lo que <em>nos preguntan.</em></h2></div>
<div class="faq">
<details><summary>¿Necesito saber de edición de video o de programación?</summary><p>No. Con el kit, en la versión A abres el armador y sigues pantallas: tus datos, tu estilo, el guion, la voz y el MP4. En la B, tu agente de IA hace el trabajo y tú apruebas el guion. Si no quieres hacer nada, un reel personalizado o el plan mensual te entregan los reels listos.</p></details>
<details><summary>¿Cuánto tarda un reel?</summary><p>Depende de tu equipo y de tu plan de Claude. El guion y la voz son cuestión de minutos; el render de un reel de unos 30 segundos tarda más en equipos modestos. El instalador te muestra lo que tarda en el tuyo antes de que armes el primero.</p></details>
<details><summary>¿Qué más tengo que pagar?</summary><p>Tu Claude: el plan que ya tienes (Pro o Max) o una llave de la API de Anthropic, que se cobra aparte. La llave de Google para la voz de Gemini es gratuita y, con uso normal, casi no cuesta. El kit usa herramientas de código abierto y no tiene mensualidades. En «Te los hacemos» no pagas nada más: nosotros ponemos todo.</p></details>
<details><summary>¿Los reels de arriba salen igual con el kit?</summary><p>No son idénticos: los de esta página son de nuestra fábrica completa, que genera reels a diario con personajes, estilos propios y publicación automática. El kit aplica el mismo oficio a tu propiedad, un reel a la vez, con tus fotos y tus datos. Si quieres la fábrica completa, cotízala arriba.</p></details>
<details><summary>¿Qué diferencia hay entre la versión A y la B?</summary><p>El resultado es del mismo nivel. La A es un armador con pantallas que se abre en tu navegador y se conecta a tu plan de Claude en un clic, a tu llave de Anthropic, o por copiar y pegar en claude.ai. La B es una carpeta para tu agente de IA (Claude Code, Codex…): hace todo sola, usa también tus videos como base y te deja crear estilos propios. Eliges una después de pagar y no se cambia.</p></details>
<details><summary>¿Se inventan las cifras?</summary><p>No. Toda cifra sale de los datos que tú pones o de una fuente que la IA debe citar. Un dato sin fuente no entra al reel.</p></details>
<details><summary>¿Los reels son míos? ¿Puedo usarlo con mis clientes?</summary><p>Los reels que hagas son tuyos. La licencia es de uso personal, a tu nombre: para las propiedades que tú o tu oficina venden o arriendan, todas las veces que quieras. No se puede revender ni redistribuir el kit.</p></details>
<details><summary>¿Funciona en Mac? ¿Y con ChatGPT?</summary><p>Lo probamos en Windows con Chrome; en Mac no está probado todavía, escríbenos antes de comprar. La carpeta B la leen Claude Code, Codex y otros agentes con consola y archivos; un chat sin consola (como ChatGPT en el navegador) no puede renderizar video, para eso está el armador.</p></details>
<details><summary>¿Y si no me funciona?</summary><p>Tienes 7 días de garantía de instalación: si no lo resolvemos contigo, te devolvemos tu dinero. Escríbenos por WhatsApp con tu referencia.</p></details>
</div></div></section>

<footer><b>aiuda. INMO</b><br>Cobros a nombre de Tresdosuno Soluciones Inmobiliarias SAS · Ecuador<br>¿Dudas? <a href="${waDuda}" target="_blank" rel="noopener" style="text-decoration:underline">Escríbenos por WhatsApp</a><br>© 2026 Todos los derechos reservados</footer>
<div class="barra" id="barra"><span>Tu fábrica de reels · ${usd(precio)} una vez</span><button data-ir="comprar">Comprar</button></div>

<div class="vel" id="vel" role="dialog" aria-modal="true" aria-label="Comprar el kit"><div class="caja" id="caja"></div></div>
<script>
var VERS=${JSON.stringify(VERSIONES_KIT).replace(/</g,'\u003c')},PAGINA=${JSON.stringify(PAGINA_COBRO)},PRECIO=${precio},PAYPAL=${paypalOk},USA=${usa},IVA='${IVA}',PROD=${JSON.stringify(PROD).replace(/</g,'\\u003c')};
(function(){
var $=function(s){return document.querySelector(s)};
var idm=document.querySelector('.idi a[data-l="'+document.documentElement.lang+'"]');if(idm)idm.classList.add('on');
// palabra que cambia
var w=['para inmobiliarias.','para corredores.','para promotores.','para tu marca.'],k=0,sw=$('#swap span');
setInterval(function(){sw.style.opacity=0;sw.style.filter='blur(6px)';setTimeout(function(){k=(k+1)%w.length;sw.textContent=w[k];sw.style.opacity=1;sw.style.filter='none'},350)},2600);
// abanico según el scroll
var fan=$('#fan'),cards=[].slice.call(document.querySelectorAll('.card')),h2=fan.querySelector('h2');
function ease(t){return 1-Math.pow(1-t,3)}
function pos(){var r=fan.getBoundingClientRect(),vh=innerHeight,p=Math.min(1,Math.max(0,-r.top/(r.height-vh)));var e=ease(Math.min(1,p/0.7));var n=cards.length,m=(n-1)/2,wd=innerWidth<700?0.15:0.33,sp=Math.min(innerWidth*wd/ m, 300);
cards.forEach(function(c,i){var o=i-m;var x=o*sp*e,y=Math.abs(o)*Math.abs(o)*(innerWidth<700?6:14)*e,rot=o*(innerWidth<700?7:9)*e;c.style.transform='translate('+x+'px,'+y+'px) rotate('+rot+'deg)';c.style.zIndex=n-Math.abs(Math.round(o))});
h2.style.opacity=p>0.05?1:1;fan.classList.toggle('open',p>0.7)}
addEventListener('scroll',pos,{passive:true});addEventListener('resize',pos);pos();
// videos: cargan y juegan solo si se ven
var io=new IntersectionObserver(function(es){es.forEach(function(e){var v=e.target;if(e.isIntersecting){if(!v.src&&v.dataset.src)v.src=v.dataset.src;v.play().catch(function(){})}else v.pause()})},{rootMargin:'200px'});
document.querySelectorAll('video').forEach(function(v){io.observe(v)});
// calculadora de comisión
var com=$('#com'),res=$('#res');
function calc(){var v=parseFloat(String(com.value).replace(/[^0-9.,]/g,'').replace(',','.'));if(!(v>0)){res.textContent='Escribe tu comisión y mira cuánto pesa el kit.';return}
var pc=PRECIO/v*100,veces=Math.floor(v/PRECIO),nf=function(n){return n.toLocaleString('es-EC')};
res.innerHTML='El kit (<b>$'+PRECIO+'</b>) es el <b>'+(pc<0.1?'menos del 0,1':pc.toFixed(1).replace('.',','))+' %</b> de una sola comisión de <b>$'+nf(v)+'</b>. Si un reel te trae la venta, pagas el kit <b>'+nf(veces)+' veces</b>.'}
if(com)com.addEventListener('input',calc);

// barra fija de compra
var b=$('#barra'),cmp=$('#comprar'),fanEl=$('#fan');
document.querySelectorAll('[data-ir]').forEach(function(b){b.addEventListener('click',function(){var e=document.getElementById(b.getAttribute('data-ir'));if(e)e.scrollIntoView({behavior:'smooth'})})});
function bar(){var cr=cmp.getBoundingClientRect(),fr=fanEl.getBoundingClientRect();b.classList.toggle('on',fr.bottom<innerHeight*0.5&&(cr.top>innerHeight||cr.bottom<0))}
addEventListener('scroll',bar,{passive:true});bar();

// ───── compra dentro de la página (PayPhone o transferencia), sin salir a WhatsApp ─────
var LSA='aiudaInmoOrigen';
try{var qo=new URLSearchParams(location.search),ao={};['utm_source','utm_medium','utm_campaign','utm_content','utm_term','fbclid'].forEach(function(k){if(qo.get(k))ao[k]=qo.get(k).slice(0,200)});if(Object.keys(ao).length){ao.t=Date.now();localStorage.setItem(LSA,JSON.stringify(ao))}}catch(e){}
var caja=$('#caja'),vel=$('#vel'),LS='aiudaInmoCompra',est={cod:'KIT_REELS_INMO',pase:'',compra:'',estado:'',monto:0,forma:'',tr:null,link:'',ver:'',timer:0,det:{},codGuardado:''};
function guardar(){try{localStorage.setItem(LS,JSON.stringify({pase:est.pase,compra:est.compra,cod:est.cod}))}catch(e){}}
function pr(){return PROD[est.cod]||{nombre:'Kit Reels Inmo IA',precio:PRECIO,servicio:false,campos:[],plazo:''}}
function esc(t){return String(t==null?'':t).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function api(ruta,cuerpo){return fetch('/api/publico/pagina/'+ruta,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(cuerpo)}).then(function(r){return r.json().catch(function(){return {}}).then(function(j){if(!r.ok)throw new Error(j.error||'No se pudo completar. Intenta de nuevo.');return j})})}
function abrir(){vel.classList.add('on');document.body.style.overflow='hidden'}
function cerrar(){vel.classList.remove('on');document.body.style.overflow='';clearInterval(est.timer)}
vel.addEventListener('click',function(e){if(e.target===vel||e.target.classList.contains('x'))cerrar()});
document.addEventListener('keydown',function(e){if(e.key==='Escape')cerrar()});
function hayForm(){return !!(pr().campos&&pr().campos.length)}
function pasos(){return hayForm()?4:3}
function cab(n,t,sub){return '<button class="x" aria-label="Cerrar">×</button><div class="paso-n">Paso '+n+' de '+pasos()+'</div><h3>'+t+'</h3>'+(sub?'<p class="mut">'+sub+'</p>':'')}
function cuerpoVersion(v){var x=VERS[v];return '<b>Versión '+x.letra+' · '+esc(x.nombre)+'</b>'+esc(x.para)+'<br><em>Necesitas: '+x.necesitas.map(esc).join(' · ')+'</em>'}

function pantallaDatos(error){
  caja.innerHTML=cab(1,'Tus datos',esc(pr().nombre)+'. Total: <b>$'+pr().precio+' '+IVA+'</b>'+(pr().recurrente?' cada mes':(pr().servicio?'':', pago único'))+'.')+
  '<label for="n">Nombre completo</label><input id="n" type="text" autocomplete="name">'+
  '<label for="t">WhatsApp</label><input id="t" type="tel" autocomplete="tel" placeholder="09 9999 9999">'+
  '<label for="e">Correo</label><input id="e" type="email" autocomplete="email">'+
  '<label class="chk"><input id="c" type="checkbox"><span>Autorizo que aiuda. INMO me contacte para entregarme mi compra y darme soporte.</span></label>'+
  (error?'<p class="err">'+esc(error)+'</p>':'')+'<button class="btn" id="sig">Continuar</button>';
  $('#sig').onclick=registrar}
function origen(){try{return JSON.parse(localStorage.getItem(LSA)||'{}')}catch(e){return {}}}
function utm(){var a=origen(),o={};['utm_source','utm_medium','utm_campaign','utm_content','utm_term'].forEach(function(k){if(a[k])o[k]=a[k]});return o}
function ck(n){var m=document.cookie.match('(^|; )'+n+'=([^;]*)');return m?m[2]:''}
function meta(){var a=origen();return {fbp:ck('_fbp'),fbc:ck('_fbc')||(a.fbclid?'fb.1.'+a.t+'.'+a.fbclid:'')}}
function eid(p){return p+'-'+Date.now().toString(36)+Math.random().toString(36).slice(2,8)}
function px(ev,d,id){try{window.fbq&&fbq('track',ev,d||{},id?{eventID:id}:undefined)}catch(e){}}
function datos(valor){return {content_ids:[est.cod],content_name:pr().nombre,content_type:'product',currency:'USD',value:valor}}
function registrar(){
  var b=$('#sig'),n=$('#n').value.trim(),t=$('#t').value.trim(),e=$('#e').value.trim();
  if(n.length<3||t.replace(/\\D/g,'').length<9||!/.+@.+\\..+/.test(e)||!$('#c').checked){return pantallaDatos('Escribe tu nombre, un WhatsApp, un correo válido y acepta la autorización.')}
  b.disabled=true;b.innerHTML='<span class="spin"></span>Un momento…';
  var lid=eid('lead'),m=meta();
  api('registro',{event_id:lid,fbp:m.fbp,fbc:m.fbc,slug:PAGINA,nombre:n,telefono:t,email:e,consentimiento:true,compra:est.cod,origen:'reels-inmobiliarios',utm:utm(),sitio:''}).then(function(j){
    est.pase=j.pase;guardar();px('Lead',datos(pr().precio),lid);siguientePedido()}).catch(function(x){pantallaDatos(x.message)})}
function siguientePedido(){hayForm()?pantallaPedido():revisar()}
function revisar(){
  caja.innerHTML=cab(2,'Revisando tu pedido…')+'<p class="mut"><span class="spin"></span>Un momento.</p>';
  api('comprar',{pase:est.pase,codigo:est.cod,accion:'revisar',detalle:est.det,origen:'reels'}).then(function(r){est.monto=r.precio;pantallaForma()}).catch(function(x){hayForm()?pantallaPedido(x.message):pantallaDatos(x.message)})}

function campoHtml(c){
  var id='f_'+c.id,v=est.det[c.id]!=null?est.det[c.id]:(c.defecto!=null?c.defecto:''),lab='<label for="'+id+'">'+esc(c.es)+(c.requerido?' *':'')+'</label>',ay=c.ayuda_es?'<small>'+esc(c.ayuda_es)+'</small>':'';
  if(c.tipo==='largo')return '<div class="fld">'+lab+'<textarea id="'+id+'" rows="4">'+esc(v)+'</textarea>'+ay+'</div>';
  if(c.tipo==='opciones')return '<div class="fld">'+lab+'<select id="'+id+'">'+(c.opciones||[]).map(function(o){return '<option value="'+esc(o.v)+'"'+(String(v)===o.v?' selected':'')+'>'+esc(o.es)+'</option>'}).join('')+'</select>'+ay+'</div>';
  return '<div class="fld">'+lab+'<input id="'+id+'" type="'+(c.tipo==='numero'?'number':'text')+'" value="'+esc(v)+'">'+ay+'</div>'}
function pantallaPedido(error){
  caja.innerHTML=cab(2,'Cuéntanos qué necesitas','Con esto lo hacemos. '+(pr().plazo?'Plazo: <b>'+esc(pr().plazo)+'</b>.':''))+pr().campos.map(campoHtml).join('')+(error?'<p class="err">'+esc(error)+'</p>':'')+'<button class="btn" id="sigp">Continuar al pago</button>';
  $('#sigp').onclick=function(){
    var det={},falta=[];pr().campos.forEach(function(c){var el=$('#f_'+c.id),v=el?el.value.trim():'';if(v)det[c.id]=v;if(c.requerido&&!v)falta.push(c.es)});
    if(falta.length)return pantallaPedido('Falta: '+falta.join(', ')+'.');
    est.det=det;revisar()}}

function pantallaForma(error){
  var rec=pr().recurrente;
  caja.innerHTML=cab(hayForm()?3:2,'¿Cómo pagas?','Cobro a nombre de Tresdosuno Soluciones Inmobiliarias SAS.')+
  '<div class="tot"><span>'+esc(pr().nombre)+'</span><b>$'+est.monto.toFixed(2)+(rec?' /mes':'')+'</b></div>'+
  '<p class="mut" style="margin-top:-8px">'+(USA?'En dólares. ':'Precio final, sin recargos. ')+''+(rec?' Se cobra solo cada mes y lo cancelas cuando quieras desde tu PayPal.':'')+'</p>'+
  (rec?'<div class="formas"><button data-f="paypal"><span>PayPal · cobro automático cada mes<small>Apruebas una vez; PayPal cobra $'+pr().precio+' cada mes</small></span><span>→</span></button></div>'
   :USA&&PAYPAL?'<div class="formas"><button data-f="paypal"><span>PayPal · en dólares<small>Con tu cuenta PayPal o con tarjeta de crédito o débito</small></span><span>→</span></button></div>':'<div class="formas"><button data-f="payphone"><span>Tarjeta (PayPhone)<small>Débito o crédito, confirmación inmediata</small></span><span>→</span></button>'+
  '<button data-f="transferencia"><span>Transferencia bancaria<small>Recibes los datos y subes tu comprobante</small></span><span>→</span></button>'+(PAYPAL?'<button data-f="paypal"><span>PayPal · en dólares, desde cualquier país<small>Con tu cuenta PayPal o con tarjeta de crédito o débito</small></span><span>→</span></button>':'')+'</div>')+
  (error?'<p class="err">'+esc(error)+'</p>':'');
  [].forEach.call(caja.querySelectorAll('[data-f]'),function(bt){bt.onclick=function(){crear(bt.dataset.f)}})}
function crear(f){
  px('AddPaymentInfo',datos(est.monto));
  caja.innerHTML=cab(hayForm()?3:2,'Preparando tu pago…')+'<p class="mut"><span class="spin"></span>Un momento.</p>';
  api('comprar',{pase:est.pase,codigo:est.cod,forma:f,detalle:est.det,origen:'reels',meta:meta(),event_id:est.ic}).then(function(j){
    est.compra=j.compra;est.monto=j.monto;est.forma=f;est.tr=j.transferencia||null;est.link=j.url||'';guardar();
    f==='payphone'?pantallaPayphone():f==='paypal'?pantallaPaypal():pantallaTransferencia()}).catch(function(x){pantallaForma(x.message)})}

function pantallaPayphone(){
  caja.innerHTML=cab(hayForm()?3:2,'Paga con tu tarjeta','Se abrirá la página segura de PayPhone en otra pestaña. Cuando termines, vuelve aquí: esta pantalla se actualiza sola.')+
  '<div class="tot"><span>Total a pagar</span><b>$'+est.monto.toFixed(2)+'</b></div>'+
  '<a class="btn" style="display:block;text-align:center;text-decoration:none" target="_blank" rel="noopener" href="'+esc(est.link)+'">Ir a pagar con PayPhone →</a>'+
  '<p class="mut" id="esp" style="margin-top:16px"><span class="spin"></span>Esperando tu pago…</p>';
  vigilar()}
function pantallaPaypal(){
  var rec=pr().recurrente;
  caja.innerHTML=cab(hayForm()?3:2,rec?'Activa tu plan con PayPal':'Paga con PayPal',rec?'Te llevamos a PayPal para que apruebes el cobro mensual. Al terminar vuelves aquí y tu plan queda activo.':'Te llevamos a PayPal para pagar en dólares, con tu cuenta o con tarjeta. Al terminar vuelves aquí y descargas tu compra.')+
  '<div class="tot"><span>'+(rec?'Cada mes':'Total a pagar')+'</span><b>$'+est.monto.toFixed(2)+'</b></div>'+
  '<a class="btn" style="display:block;text-align:center;text-decoration:none" href="'+esc(est.link)+'">Ir a PayPal →</a>'+
  '<p class="mut" style="margin-top:14px">Tus datos ya quedaron guardados. Si cierras esta ventana, al volver de PayPal se retoma sola.</p>';
  vigilar()}
function pantallaTransferencia(){
  var t=est.tr||{};
  caja.innerHTML=cab(hayForm()?3:2,'Paga por transferencia','Transfiere el valor exacto y escribe esta referencia en la descripción.')+
  '<div class="tot"><span>Total a transferir</span><b>$'+est.monto.toFixed(2)+'</b></div>'+
  '<div>Referencia: <span class="ref">'+esc(t.referencia)+'</span></div>'+
  '<div class="cuenta">'+esc(t.texto)+'</div>'+
  '<label for="f">Sube la foto o PDF de tu comprobante</label><input id="f" type="file" accept="image/jpeg,image/png,image/webp,application/pdf">'+
  '<p class="mut" id="esp" style="margin-top:16px"><span class="spin"></span>Esperando la confirmación del banco… Apenas llegue, avanzas solo.</p>';
  $('#f').onchange=subirComprobante;vigilar()}
function subirComprobante(){
  var f=this.files[0];if(!f)return;var esp=$('#esp');esp.innerHTML='<span class="spin"></span>Subiendo comprobante…';
  api('comprobante',{pase:est.pase,compra:est.compra,accion:'firmar',mime:f.type}).then(function(j){
    return fetch(j.url,{method:'PUT',headers:{'Content-Type':f.type},body:f}).then(function(r){if(!r.ok)throw new Error('No se pudo subir el archivo.');return api('comprobante',{pase:est.pase,compra:est.compra,accion:'listo',path:j.path})})
  }).then(function(){esp.innerHTML='✓ Comprobante recibido. Apenas el banco avise, tu compra se confirma sola y avanzas aquí.'}).catch(function(x){esp.textContent=x.message})}

function leer(){return api('compras',{pase:est.pase}).then(function(j){return (j.compras||[]).filter(function(c){return c.id===est.compra})[0]||null})}
function vigilar(){clearInterval(est.timer);var n=0;est.timer=setInterval(function(){n++;leer().then(function(c){if(!c)return;est.estado=c.estado;
  if(c.estado==='entregado'||c.estado==='pagado'){clearInterval(est.timer);fin(c)}}).catch(function(){})},4000)}
function fin(c){try{if(!localStorage.getItem('px_'+c.id)){localStorage.setItem('px_'+c.id,'1');px('Purchase',datos(Number(c.monto)),'compra-'+c.id)}}catch(e){}
  if(pr().servicio)return pantallaServicio(c);c.version_kit?pantallaEntrega(c):pantallaElegir()}

function pantallaServicio(c){
  caja.innerHTML='<button class="x" aria-label="Cerrar">×</button><div class="paso-n">Listo</div><h3>'+(pr().recurrente?'¡Tu plan está activo!':'¡Pago confirmado!')+'</h3><p class="mut">Recibimos tu pedido de <b>'+esc(pr().nombre)+'</b>.'+(pr().recurrente?' PayPal te cobra $'+pr().precio+' cada mes; lo cancelas cuando quieras desde tu PayPal.':'')+' Te escribimos por WhatsApp para pedirte tus datos y fotos.'+(pr().plazo?' Plazo: <b>'+esc(pr().plazo)+'</b>.':'')+' Cuando esté listo lo verás aquí.</p>'+
  '<div class="tot"><span>Referencia</span><b style="font-size:20px">'+esc(c&&c.referencia||'')+'</b></div>'+
  (c&&c.descarga?'<a class="btn" style="display:block;text-align:center;text-decoration:none" href="'+esc(c.descarga)+'">Descargar mi entrega</a>':'<p class="mut">Guarda esta referencia: con ella te atendemos más rápido.</p>')}
function pantallaElegir(error){
  caja.innerHTML=cab(3,'¡Pago confirmado! Elige tu versión','Es una sola vez: no se puede cambiar ni recibir las dos.')+
  '<div class="eleg"><button data-v="a">'+cuerpoVersion('a')+'</button><button data-v="b">'+cuerpoVersion('b')+'</button></div>'+
  '<div id="conf"></div>'+(error?'<p class="err">'+esc(error)+'</p>':'');
  [].forEach.call(caja.querySelectorAll('[data-v]'),function(bt){bt.onclick=function(){
    [].forEach.call(caja.querySelectorAll('[data-v]'),function(o){o.classList.remove('on')});bt.classList.add('on');est.ver=bt.dataset.v;
    $('#conf').innerHTML='<button class="btn" id="ok">Quiero la versión '+VERS[est.ver].letra+'</button>';$('#ok').onclick=confirmar}})}
function confirmar(){
  $('#conf').innerHTML='<p class="mut" style="margin-top:14px">Elegiste la <b>versión '+VERS[est.ver].letra+' · '+esc(VERS[est.ver].nombre)+'</b>. <b>No se puede cambiar.</b> ¿Confirmas?</p><button class="btn" id="si">Sí, confirmo la '+VERS[est.ver].letra+'</button><button class="btn sec" id="no">Volver</button>';
  $('#no').onclick=function(){$('#conf').innerHTML=''};
  $('#si').onclick=function(){this.disabled=true;this.innerHTML='<span class="spin"></span>Armando tu kit…';
    api('kit',{pase:est.pase,compra:est.compra,version:est.ver,confirmo:true}).then(function(){return leer()}).then(function(c){pantallaEntrega(c)}).catch(function(x){pantallaElegir(x.message)})}}
function pantallaEntrega(c){
  var v=c&&c.version_kit;
  caja.innerHTML='<button class="x" aria-label="Cerrar">×</button><div class="paso-n">Listo</div><h3>Tu kit está entregado</h3><p class="mut">Versión '+(v?VERS[v].letra+' · '+esc(VERS[v].nombre):'')+'. Descárgalo ahora; también queda en tus compras y te llega a tu WhatsApp.</p>'+
  (c&&c.descarga?'<a class="btn" style="display:block;text-align:center;text-decoration:none" href="'+esc(c.descarga)+'">Descargar mi kit (ZIP)</a>':'<p class="mut" style="margin-top:16px"><span class="spin"></span>Preparando la descarga…</p>')+
  '<p class="mut" style="margin-top:16px">Dentro del ZIP está la guía paso a paso y tu licencia. Gracias por comprar en aiuda. INMO.</p>';
  if(!(c&&c.descarga)){setTimeout(function(){leer().then(pantallaEntrega)},3000)}}

function pantallaFabrica(error,v){
  v=v||{};
  var campo=function(id,et,tipo,ac){return '<label for="fb_'+id+'">'+et+'</label><input id="fb_'+id+'" type="'+(tipo||'text')+'" autocomplete="'+(ac||'off')+'" value="'+esc(v[id]||'')+'">'};
  var lista=function(id,et,op){return '<label for="fb_'+id+'">'+et+'</label><select id="fb_'+id+'">'+op.map(function(o){return '<option'+(v[id]===o?' selected':'')+'>'+o+'</option>'}).join('')+'</select>'};
  caja.innerHTML='<button class="x" aria-label="Cerrar">×</button><div class="paso-n">Solución empresarial · B2B</div><h3>Comprar la fábrica completa</h3><p class="mut">${fabrica ? `${usd(fabrica.instalacion)} de instalación y ${usd(fabrica.mensual)} al mes, ${IVA}. ` : ''}Déjanos tus datos y te escribimos por WhatsApp para coordinar el pago y la instalación.</p>'+
  campo('nombre','Nombre completo','text','name')+campo('empresa','Empresa','text','organization')+campo('cargo','Cargo')+campo('telefono','WhatsApp con código de país','tel','tel')+campo('email','Correo','email','email')+campo('ciudad','Ciudad y país')+
  lista('equipo','Personas en ventas',['1 a 5','6 a 20','Más de 20'])+lista('reels','Reels que necesitas al mes',['Hasta 30','31 a 90','Más de 90'])+campo('redes','Instagram o sitio web')+lista('cuando','¿Cuándo quieres empezar?',['Ya','En 1 a 3 meses','Más adelante'])+
  '<label for="fb_mensaje">Algo más que debamos saber (opcional)</label><textarea id="fb_mensaje" rows="3">'+esc(v.mensaje||'')+'</textarea>'+
  '<label class="chk"><input id="fb_c" type="checkbox"><span>Autorizo que aiuda. INMO me contacte sobre esta solicitud.</span></label>'+
  (error?'<p class="err">'+esc(error)+'</p>':'')+'<button class="btn" id="fb_ok">Enviar solicitud</button>';
  $('#fb_ok').onclick=enviarFabrica}
function enviarFabrica(){
  var b=$('#fb_ok'),v={};['nombre','empresa','cargo','telefono','email','ciudad','equipo','reels','redes','cuando','mensaje'].forEach(function(k){v[k]=$('#fb_'+k).value.trim()});
  if(!v.nombre||!v.empresa||v.telefono.replace(/\\D/g,'').length<9||!/.+@.+\\..+/.test(v.email)||!$('#fb_c').checked)return pantallaFabrica('Escribe tu nombre, empresa, WhatsApp, un correo válido y acepta la autorización.',v);
  b.disabled=true;b.innerHTML='<span class="spin"></span>Un momento…';
  var d={};for(var k in v)d[k]=v[k];d.consentimiento=true;d.utm=utm();d.idioma=document.documentElement.lang;d.sitio='';var lid=eid('b2b'),m=meta();d.event_id=lid;d.fbp=m.fbp;d.fbc=m.fbc;
  fetch('/api/publico/reels-fabrica',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(d)}).then(function(r){return r.json().catch(function(){return {}}).then(function(j){if(!r.ok)throw new Error(j.error||'No se pudo enviar. Intenta de nuevo.');
    px('Lead',{content_name:'Fábrica de reels B2B',content_category:'b2b'},lid);
    caja.innerHTML='<button class="x" aria-label="Cerrar">×</button><div class="paso-n">Listo</div><h3>Recibimos tu solicitud</h3><p class="mut">Te escribimos por WhatsApp para coordinar el pago y la instalación.</p>'})}).catch(function(x){pantallaFabrica(x.message,v)})}

function iniciar(cod){
  est.cod=PROD[cod]?cod:'KIT_REELS_INMO';abrir();
  est.ic=eid('ic');px('InitiateCheckout',datos(pr().precio),est.ic);
  var seguir=est.pase&&est.compra&&est.codGuardado===est.cod;
  if(seguir){leer().then(function(c){
    if(!c)return empezar();
    if(c.estado==='entregado'||c.estado==='pagado')return fin(c);
    est.monto=Number(c.monto);est.forma=c.forma;pantallaForma()}).catch(function(){empezar()});return}
  empezar()}
function empezar(){est.compra='';est.det={};est.pase?siguientePedido():pantallaDatos()}
try{var g=JSON.parse(localStorage.getItem(LS)||'null');if(g&&g.pase){est.pase=g.pase;est.compra=g.compra||'';est.codGuardado=g.cod||''}}catch(e){}
document.querySelectorAll('[data-ver]').forEach(function(b){b.addEventListener('click',function(){var t=b.closest('.tier');t.querySelectorAll('[data-ver]').forEach(function(x){x.classList.toggle('on',x===b)});t.querySelectorAll('.var').forEach(function(v){v.classList.toggle('on',v.getAttribute('data-v')===b.getAttribute('data-ver'))})})});
document.querySelectorAll('[data-fabrica]').forEach(function(b){b.addEventListener('click',function(){abrir();pantallaFabrica()})});
document.querySelectorAll('[data-comprar]').forEach(function(b){b.addEventListener('click',function(){iniciar(b.getAttribute('data-comprar'))})});
px('ViewContent',datos(PRECIO));
document.addEventListener('click',function(e){if(e.target.closest&&e.target.closest('a[href^="https://wa.me"]'))px('Contact')});
var pagoRet=new URLSearchParams(location.search).get('pago');
if(pagoRet&&est.pase&&est.compra&&PROD[est.codGuardado]){est.cod=est.codGuardado;abrir();
  if(pagoRet==='cancelado'){caja.innerHTML='<button class="x" aria-label="Cerrar">×</button><div class="paso-n">PayPal</div><h3>No terminaste la suscripción</h3><p class="mut">No se cobró nada. Si quieres tu plan, puedes intentarlo de nuevo.</p><button class="btn" id="otra">Intentarlo de nuevo</button>';$('#otra').onclick=function(){iniciar(est.cod)}}
  else{caja.innerHTML='<button class="x" aria-label="Cerrar">×</button><div class="paso-n">PayPal</div><h3>'+(pr().recurrente?'Confirmando tu suscripción…':'Confirmando tu pago…')+'</h3><p class="mut"><span class="spin"></span>Un momento: PayPal nos avisa y '+(pr().recurrente?'tu plan queda activo.':'tu compra queda lista.')+'</p>';leer().then(function(c){if(c&&(c.estado==='pagado'||c.estado==='entregado'))fin(c);else vigilar()}).catch(function(){vigilar()})}}
else if(est.pase&&est.compra&&PROD[est.codGuardado]){est.cod=est.codGuardado;leer().then(function(c){if(c&&c.estado==='pagado'&&!pr().servicio&&!c.version_kit){iniciar(est.cod)}}).catch(function(){})}
})();
</script></body></html>`
  const headers = new Headers({ 'content-type': 'text/html; charset=utf-8', 'cache-control': 'private, no-store' })
  const pedido = new URL(request.url).searchParams.get('lang')
  if (pedido === 'es' || pedido === 'en') headers.set('set-cookie', `rlang=${pedido}; Path=/; Max-Age=31536000; SameSite=Lax`)
  return new Response(lang === 'en' ? aIngles(html) : html, { headers })
}
