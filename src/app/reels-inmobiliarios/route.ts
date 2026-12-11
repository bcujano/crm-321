// Embudo de venta del Kit Reels Inmo IA (marca 321). Página propia, sin la marca personal de Byron.
// El precio sale del catálogo (fila KIT_REELS_INMO): un solo lugar. Los clips son reels reales de 321 (noticias) y salidas reales del kit.
import { getServiceClient } from '@/lib/supabase'
import { whatsappRedes } from '@/lib/empresa'

export const revalidate = 300

async function precioKit(): Promise<number> {
  try {
    const { data } = await getServiceClient().from('catalogo_aiuda').select('precio_unitario').eq('codigo', 'KIT_REELS_INMO').maybeSingle()
    const v = Number(data?.precio_unitario)
    return v > 0 ? v : 25
  } catch { return 25 }
}

const NOTICIAS = [
  { f: 'diorama', t: 'Tarjetas de crédito', s: 'Diorama nocturno' },
  { f: 'planta', t: 'Capital que vuelve a NYC', s: 'Planta con personitas' },
  { f: 'pizarra', t: 'Créditos por El Niño', s: 'Dúo de pizarra' },
  { f: 'papel', t: 'Constructores se recuperan', s: 'Infografía de papel' },
  { f: 'tres-d', t: 'Obras para Manabí', s: 'Por dentro en 3D' },
  { f: 'cartoon', t: 'Créditos 7x7', s: 'Cartoon en penumbra' },
]
const KIT = [
  { f: 'kit-plano', t: 'Plano animado', s: 'Los muros se dibujan y la cámara entra a cada ambiente' },
  { f: 'kit-recorrido', t: 'Recorrido', s: 'Tus fotos en una sola toma, con fichas de datos' },
  { f: 'kit-cifras', t: 'Cifras', s: 'Cada dato cuenta hasta su número' },
  { f: 'kit-comparativa', t: 'Comparativa', s: 'Cuota frente a arriendo, con la diferencia calculada' },
]

export async function GET() {
  const precio = await precioKit()
  const wa = whatsappRedes()
  const msg = encodeURIComponent('Hola, vengo de la página del Kit Reels Inmo IA y lo quiero. (Ref: P-321-kit-reels)')
  const waUrl = `https://wa.me/${wa}?text=${msg}`
  const waDuda = `https://wa.me/${wa}?text=${encodeURIComponent('Hola, tengo una pregunta sobre el Kit Reels Inmo IA. (Ref: P-321-kit-reels-duda)')}`
  const card = (c: { f: string; t: string; s: string }, i: number) =>
    `<article class="card" data-i="${i}"><video muted loop playsinline preload="none" poster="/kit-reels-321/${c.f}.jpg" data-src="/kit-reels-321/${c.f}.mp4"></video><div class="cap"><b>${c.t}</b><span>${c.s}</span></div></article>`
  const kitCard = (c: { f: string; t: string; s: string }) =>
    `<figure class="kc"><video muted loop playsinline preload="none" poster="/kit-reels-321/${c.f}.jpg" data-src="/kit-reels-321/${c.f}.mp4"></video><figcaption><b>${c.t}</b><span>${c.s}</span></figcaption></figure>`

  const html = `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Kit Reels Inmo IA · 321 Soluciones Inmobiliarias</title>
<meta name="description" content="Haz tú mismo reels de tus propiedades con motion graphics: plano animado, recorrido, cifras y comparativa. Tu IA investiga la zona y escribe el guion. $${precio} + IVA, entrega al instante.">
<link rel="canonical" href="https://crm.321archlab.com/reels-inmobiliarios">
<meta property="og:title" content="Kit Reels Inmo IA · 321"><meta property="og:description" content="Reels de tus propiedades con motion graphics, hechos por ti.">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Instrument+Serif:ital@0;1&family=DM+Mono:wght@400;500&display=swap" rel="stylesheet">
<style>
:root{--ink:#0a0a0a;--mut:#6b6b6b;--line:#e8e8e8;--bg:#fff;--soft:#f5f5f4;--azul:#2f6bff}
*{box-sizing:border-box;margin:0;padding:0}html{scroll-behavior:smooth}
body{font-family:Inter,system-ui,sans-serif;color:var(--ink);background:var(--bg);-webkit-font-smoothing:antialiased;overflow-x:hidden}
a{color:inherit;text-decoration:none}
.mono{font-family:'DM Mono',monospace;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:var(--mut)}
.serif{font-family:'Instrument Serif',serif;font-style:italic;font-weight:400;letter-spacing:-.01em}
nav{position:fixed;top:0;left:0;right:0;z-index:30;display:flex;align-items:center;justify-content:space-between;padding:16px 4vw;background:rgba(255,255,255,.82);backdrop-filter:blur(14px)}
nav .logo{font-weight:800;font-size:24px;letter-spacing:-.05em}nav .logo i{color:var(--azul);font-style:normal}
nav ul{display:flex;gap:30px;list-style:none;font-size:14px;color:var(--mut);font-weight:500}nav ul a:hover{color:var(--ink)}
.pill{display:inline-flex;align-items:center;gap:8px;background:var(--ink);color:#fff;border-radius:999px;padding:12px 22px;font-weight:600;font-size:14px;transition:transform .2s,background .2s}
.pill:hover{transform:translateY(-2px);background:var(--azul)}.pill.lg{padding:18px 34px;font-size:17px}
.pill.out{background:transparent;color:var(--ink);border:1.5px solid var(--ink)}.pill.out:hover{background:var(--ink);color:#fff}
section{padding:120px 4vw}.wrap{max-width:1180px;margin:0 auto}
h1{font-weight:700;font-size:clamp(46px,8.4vw,128px);line-height:.92;letter-spacing:-.055em}
h2{font-weight:700;font-size:clamp(36px,5.2vw,78px);line-height:.96;letter-spacing:-.045em}
h1 em,h2 em{font-family:'Instrument Serif',serif;font-style:italic;font-weight:400;letter-spacing:-.02em}
.hero{padding-top:150px;text-align:center;min-height:100svh;display:flex;flex-direction:column;align-items:center}
.hero .mono{margin-bottom:26px}
.hero p.sub{max-width:640px;margin:30px auto 0;font-size:clamp(17px,1.6vw,21px);color:var(--mut);line-height:1.5}
.hero .acc{display:flex;gap:12px;margin-top:36px;flex-wrap:wrap;justify-content:center}
.swap{display:inline-block;position:relative;color:var(--azul);min-width:3ch}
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
.kc{border-radius:20px;overflow:hidden;background:var(--soft)}.kc video{aspect-ratio:9/16;background:#111}
.kc figcaption{padding:16px 18px 20px;display:flex;flex-direction:column;gap:4px}.kc b{font-size:17px;letter-spacing:-.02em}.kc span{font-size:13.5px;color:var(--mut);line-height:1.4}
.head{display:flex;flex-direction:column;gap:18px;max-width:760px}.head p{font-size:19px;color:var(--mut);line-height:1.55}
/* qué recibes */
.dark{background:var(--ink);color:#fff;border-radius:36px;margin:0 2vw}.dark .mono{color:#9a9a9a}.dark .head p{color:#a8a8a8}
.vers{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-top:56px}
.ver{border:1px solid #2b2b2b;border-radius:26px;padding:34px;display:flex;flex-direction:column;gap:18px;background:#111}
.ver h3{font-size:28px;letter-spacing:-.035em}.ver .tag{align-self:flex-start;background:var(--azul);color:#fff;font-size:11px;padding:5px 12px;border-radius:99px;font-family:'DM Mono',monospace;letter-spacing:.06em;text-transform:uppercase}
.ver ul{list-style:none;display:flex;flex-direction:column;gap:11px;font-size:15.5px;color:#cfcfcf;line-height:1.45}.ver li::before{content:'→ ';color:var(--azul)}
.ver .para{font-size:14px;color:#8d8d8d;border-top:1px solid #2b2b2b;padding-top:16px;margin-top:auto}
.regla{margin-top:22px;text-align:center;color:#a8a8a8;font-size:15px}
/* pasos */
.pasos{margin-top:60px;display:grid;grid-template-columns:repeat(5,1fr);gap:14px;counter-reset:p}
.paso{border-top:2px solid var(--ink);padding-top:18px;counter-increment:p}.paso::before{content:'0' counter(p);font-family:'DM Mono',monospace;font-size:12px;color:var(--azul)}
.paso b{display:block;font-size:19px;letter-spacing:-.03em;margin:8px 0}.paso p{font-size:14.5px;color:var(--mut);line-height:1.5}
.skill{margin-top:60px;display:grid;grid-template-columns:1.1fr .9fr;gap:30px;align-items:start}
.term{background:#0d0d0d;color:#e6e6e6;border-radius:20px;padding:26px;font-family:'DM Mono',monospace;font-size:13px;line-height:1.75;overflow:auto}
.term .c{color:#6d6d6d}.term .g{color:#7ee787}.term .b{color:#79b8ff}
.skill ul{list-style:none;display:flex;flex-direction:column;gap:16px}.skill li{padding-bottom:16px;border-bottom:1px solid var(--line);font-size:15.5px;line-height:1.5;color:var(--mut)}.skill li b{color:var(--ink);display:block;font-size:17px;margin-bottom:3px;letter-spacing:-.02em}
/* para quién */
.quien{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-top:50px}
.quien div{background:var(--soft);border-radius:24px;padding:32px}.quien h3{font-size:22px;letter-spacing:-.03em;margin-bottom:16px}
.quien ul{list-style:none;display:flex;flex-direction:column;gap:11px;font-size:15.5px;color:#4a4a4a;line-height:1.45}.quien li::before{content:'✓ ';color:var(--azul);font-weight:700}.quien .no li::before{content:'× ';color:#c33}
/* precio */
.oferta{text-align:center}.oferta .big{font-size:clamp(90px,16vw,220px);font-weight:800;letter-spacing:-.07em;line-height:.9;margin:20px 0 8px}.oferta .big sup{font-size:.32em;vertical-align:top;position:relative;top:.18em;margin-right:4px}
.oferta .iva{color:var(--mut);font-size:15px}.oferta .incl{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;max-width:820px;margin:36px auto}
.oferta .incl span{border:1px solid var(--line);border-radius:99px;padding:9px 16px;font-size:14px;color:#3c3c3c;background:#fff}
.oferta .acc{display:flex;gap:12px;justify-content:center;flex-wrap:wrap;margin-top:8px}
.garantia{max-width:560px;margin:34px auto 0;color:var(--mut);font-size:14.5px;line-height:1.55}
/* faq */
.faq{max-width:820px;margin:50px auto 0}details{border-bottom:1px solid var(--line);padding:22px 0}summary{cursor:pointer;font-size:19px;font-weight:600;letter-spacing:-.02em;list-style:none;display:flex;justify-content:space-between;gap:20px}summary::after{content:'+';font-size:26px;line-height:.8;color:var(--azul);transition:transform .2s}details[open] summary::after{transform:rotate(45deg)}
details p{margin-top:14px;color:var(--mut);line-height:1.6;font-size:16px}
footer{padding:60px 4vw 120px;text-align:center;color:var(--mut);font-size:13.5px;line-height:1.7}footer b{color:var(--ink)}
.barra{position:fixed;left:50%;bottom:18px;transform:translate(-50%,120px);z-index:40;transition:transform .4s;display:flex;align-items:center;gap:16px;background:var(--ink);color:#fff;border-radius:99px;padding:8px 8px 8px 24px;box-shadow:0 14px 40px -10px rgba(0,0,0,.5)}
.barra.on{transform:translate(-50%,0)}.barra span{font-size:14px;font-weight:600}.barra a{background:#fff;color:var(--ink);border-radius:99px;padding:11px 20px;font-weight:700;font-size:14px}
@media(max-width:900px){nav ul{display:none}section{padding:80px 5vw}.kitgrid{grid-template-columns:repeat(2,1fr)}.vers,.quien,.skill{grid-template-columns:1fr}.pasos{grid-template-columns:1fr 1fr}.dark{margin:0}.card{border-radius:16px}}
@media(prefers-reduced-motion:reduce){*{scroll-behavior:auto!important}}
</style></head><body>
<nav><a class="logo" href="#top">321<i>.</i></a><ul><li><a href="#kit">Qué sale del kit</a></li><li><a href="#recibes">Qué recibes</a></li><li><a href="#skill">La skill</a></li><li><a href="#preguntas">Preguntas</a></li></ul><a class="pill" href="#comprar">Lo quiero →</a></nav>

<header class="hero" id="top">
<div class="mono">321 Soluciones Inmobiliarias · Entrega al instante</div>
<h1>Reels de tus propiedades,<br><em>hechos por </em><span class="swap" id="swap"><span>ti.</span></span></h1>
<p class="sub">Motion graphics inmobiliarios: plano animado, recorrido, cifras y comparativa. Tu IA investiga la zona y escribe el guion con gancho. Tú solo subes los datos y descargas el video.</p>
<div class="acc"><a class="pill lg" href="#comprar">Lo quiero · $${precio}</a><a class="pill lg out" href="#kit">Ver qué sale</a></div>
<p class="price-tag">$${precio} + IVA · pago único · sin mensualidades</p>
</header>

<div class="fan" id="fan"><div class="stick"><h2>Así se ve cuando<br><em>un reel está bien hecho.</em></h2>
<div class="stage" id="stage">${NOTICIAS.map(card).join('')}</div>
<p class="nota mono">Reels reales de 321, hechos con nuestra fábrica de contenido.</p></div></div>

<section id="kit"><div class="wrap">
<div class="head"><span class="mono">Lo que sale del kit</span><h2>Cuatro estilos de <em>motion graphics</em>, con tus datos.</h2>
<p>Estos cuatro reels salieron del kit tal como se entrega, con datos de prueba. Texto palabra por palabra, cifras que cuentan hasta su número y subtítulos. Vertical 1080 × 1920, listo para Instagram, TikTok y WhatsApp.</p></div>
<div class="kitgrid">${KIT.map(kitCard).join('')}</div>
</div></section>

<section id="recibes" class="dark"><div class="wrap">
<div class="head"><span class="mono">Qué recibes por la compra</span><h2>Dos formas de usarlo.<br><em>Eliges una.</em></h2>
<p>Pagas una vez. Después del pago eliges la versión que te conviene y te llega al momento un ZIP con todo, con la licencia a tu nombre.</p></div>
<div class="vers">
<div class="ver"><span class="tag">Versión A</span><h3>En tu computadora, doble clic</h3><ul>
<li><b>Abrir aqui.html</b> — el armador: pegas el guion, subes fotos o clips y descargas el MP4</li>
<li>Los 4 estilos de motion graphics más 3 estilos con fotos</li>
<li>Tu voz grabada escena por escena, o un audio que subas</li>
<li>Subtítulos palabra por palabra, MP4 vertical 1080 × 1920</li>
<li><b>Instrucciones para tu IA</b>: el prompt guionista para tu ChatGPT o Claude</li>
<li>Guía en 5 pasos y licencia de uso</li></ul>
<div class="para">Para ti si: no programas y quieres abrir un archivo y listo. Todo corre en tu navegador; nada se sube a ningún servidor.</div></div>
<div class="ver"><span class="tag">Versión B</span><h3>Skill para Claude Code</h3><ul>
<li><b>La skill reels-inmo</b>: tu Claude Code hace todo el proceso, de los datos al MP4</li>
<li>Investiga la zona con fuentes y escribe el guion con 3 ganchos</li>
<li>Voz gratis con marcas por palabra, o la tuya</li>
<li>Render con HyperFrames (código abierto): el proyecto queda editable</li>
<li>Scripts de armado, plantilla y guionista incluidos</li>
<li>Licencia de uso personal a tu nombre</li></ul>
<div class="para">Para ti si: ya usas Claude Code y quieres que lo haga tu IA de punta a punta.</div></div>
</div>
<p class="regla">Una sola versión por compra, y la elección es definitiva. Las cuentas de IA (Claude, ChatGPT) las pagas tú.</p>
</div></section>

<section id="skill"><div class="wrap">
<div class="head"><span class="mono">Cómo funciona la skill</span><h2>De «tengo una casa» a <em>un reel</em> en minutos.</h2>
<p>La skill es un procedimiento que tu Claude Code sigue paso a paso. No inventa cifras: todo número sale de lo que tú le das o de una fuente que cita.</p></div>
<div class="pasos">
<div class="paso"><b>Datos</b><p>Tipo, sector, precio, metros, ambientes y tu contacto. Si falta algo, te lo pregunta una sola vez.</p></div>
<div class="paso"><b>Zona</b><p>Busca 3 datos que le importan a quien compra ahí, con su fuente. Un dato sin fuente no entra.</p></div>
<div class="paso"><b>Guion</b><p>Elige el ángulo y el estilo, escribe 3 ganchos y usa el más fuerte. De 3 a 5 escenas, 25 a 45 s.</p></div>
<div class="paso"><b>Tu visto bueno</b><p>Te muestra el guion y el estilo. Nada se arma hasta que tú lo apruebes.</p></div>
<div class="paso"><b>Render</b><p>Voz, motion graphics y mezcla. Revisa seis cuadros y te entrega el MP4 con el texto para publicar.</p></div>
</div>
<div class="skill"><div class="term"><span class="c"># tú, en Claude Code</span><br><span class="b">&gt;</span> haz un reel de mi casa de campo en Puembo, 120 m², $168.000<br><br><span class="c"># la skill trabaja</span><br><span class="g">✓</span> pregunta lo que falta (una sola vez)<br><span class="g">✓</span> investiga Puembo y guarda las fuentes<br><span class="g">✓</span> guion: 3 ganchos → elige el más fuerte<br><span class="g">✓</span> te lo muestra · tú dices «dale»<br><span class="g">✓</span> voz + plano animado + subtítulos<br><span class="g">✓</span> revisa 6 cuadros del video<br><br><span class="b">→</span> reel.mp4 · texto para publicar · fuentes</div>
<ul><li><b>Cumple reglas de diseño por ti</b>El gancho ya está en el primer cuadro, el texto no se sale del área segura y el cierre sostiene precio, lugar y contacto.</li>
<li><b>Código abierto, sin sorpresas</b>Renderiza con HyperFrames (Apache-2.0) y GSAP. No usa herramientas con licencia que te obliguen a pagar por persona.</li>
<li><b>Tú mandas</b>El proyecto queda como archivos editables. Puedes retocar el texto y volver a generar.</li></ul></div>
</div></section>

<section><div class="wrap">
<div class="head"><span class="mono">Para quién es</span><h2>Hecho para quien <em>vende propiedades.</em></h2></div>
<div class="quien"><div><h3>Es para ti si…</h3><ul><li>Eres corredor, inmobiliaria o dueño directo y publicas propiedades</li><li>Quieres reels con cifras y planos, no solo fotos con música</li><li>Prefieres hacerlo tú mismo y no depender de un editor</li><li>Tienes una cuenta de ChatGPT o Claude para el guion</li></ul></div>
<div class="no"><h3>No es para ti si…</h3><ul><li>Buscas que se publique solo en tus redes (el kit entrega el video, tú lo subes)</li><li>Quieres video generado con IA con personas o actores</li><li>Necesitas reels diarios en automático para varias cuentas</li></ul></div></div>
<p style="margin-top:24px;color:var(--mut);font-size:15px">¿Quieres que los reels salgan solos todos los días, con estilos propios y publicación automática? Eso es la fábrica completa de 321; pregúntanos por WhatsApp.</p>
</div></section>

<section id="comprar" class="oferta"><div class="wrap">
<span class="mono">Kit Reels Inmo IA</span>
<div class="big"><sup>$</sup>${precio}</div><p class="iva">+ IVA · pago único · entrega al instante</p>
<div class="incl"><span>4 estilos de motion graphics</span><span>3 estilos con fotos</span><span>Prompt guionista para tu IA</span><span>Armador HTML o skill Claude Code</span><span>Voz tuya o voz gratis</span><span>Licencia a tu nombre</span></div>
<div class="acc"><a class="pill lg" href="${waUrl}" target="_blank" rel="noopener">Lo quiero · escríbenos por WhatsApp</a><a class="pill lg out" href="${waDuda}" target="_blank" rel="noopener">Tengo una pregunta</a></div>
<p class="garantia">Te respondemos por WhatsApp, te enviamos el enlace de pago (transferencia o tarjeta) y, apenas se confirma, recibes el ZIP al instante.</p>
</div></section>

<section id="preguntas"><div class="wrap">
<div class="head" style="margin:0 auto;text-align:center"><span class="mono">Preguntas</span><h2>Lo que <em>nos preguntan.</em></h2></div>
<div class="faq">
<details><summary>¿Necesito saber de edición de video o de programación?</summary><p>No. En la versión A abres un archivo y sigues cinco pasos. En la B, tu Claude Code hace el trabajo y tú apruebas el guion.</p></details>
<details><summary>¿Los reels de arriba salen igual con el kit?</summary><p>Los cuatro de «Lo que sale del kit» sí: son salidas reales del kit con datos de prueba. Los reels de noticias del abanico los hace la fábrica de 321 (generación diaria, estilos propios y publicación); el kit te da el motor de motion graphics para tus propiedades, no esa fábrica.</p></details>
<details><summary>¿Qué diferencia hay entre la versión A y la B?</summary><p>La A es un archivo que abres con doble clic y corre en tu navegador. La B es una skill para Claude Code que además investiga la zona, escribe el guion y hace la voz gratis. Eliges una sola, después de pagar, y no se cambia.</p></details>
<details><summary>¿Qué más tengo que pagar?</summary><p>Solo tu cuenta de IA para el guion (ChatGPT o Claude). El kit usa herramientas de código abierto y no tiene mensualidades.</p></details>
<details><summary>¿Se inventan las cifras?</summary><p>No. Toda cifra sale de los datos que tú pones o de una fuente que la IA debe citar. Un dato sin fuente no entra al reel.</p></details>
<details><summary>¿Funciona en Mac?</summary><p>Lo probamos en Windows con Chrome. En Mac no está probado todavía; si tienes Mac, escríbenos antes de comprar.</p></details>
<details><summary>¿Puedo usarlo para mis clientes?</summary><p>La licencia es de uso personal, a tu nombre: puedes hacer reels de tus propias propiedades y de las que corretees. No se puede revender ni redistribuir el kit.</p></details>
</div></div></section>

<footer><b>321 Soluciones Inmobiliarias</b><br>Quito y los Valles · Ecuador<br>© 2026 Todos los derechos reservados</footer>
<div class="barra" id="barra"><span>Kit Reels Inmo IA · $${precio}</span><a href="#comprar">Lo quiero</a></div>

<script>
(function(){
var $=function(s){return document.querySelector(s)};
// palabra que cambia
var w=['ti.','tu equipo.','tu celular.','tu IA.'],k=0,sw=$('#swap span');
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
// barra fija de compra
var b=$('#barra'),cmp=$('#comprar'),fanEl=$('#fan');
function bar(){var cr=cmp.getBoundingClientRect(),fr=fanEl.getBoundingClientRect();b.classList.toggle('on',fr.bottom<innerHeight*0.5&&(cr.top>innerHeight||cr.bottom<0))}
addEventListener('scroll',bar,{passive:true});bar();
})();
</script></body></html>`
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, s-maxage=300, stale-while-revalidate=600' } })
}
