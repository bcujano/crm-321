// Aviso de la oferta de la reserva de cargotectura (Black Friday 2026 y las que vengan) en el sitio de la empresa. Va pegado al
// pie de la pantalla en todo el recorrido y lleva a /cargotectura. Sale de la misma oferta del Catálogo 321 (lib/oferta-reserva.ts):
// sin oferta vigente no se pinta nada. El sitio se guarda en caché 60 s: un script lo quita en el navegador al llegar el cierre.
import { descuentoMaximo, ultimoDia, type OfertaPublica } from '@/lib/oferta-reserva'

const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]!)

export function avisoOferta(o: OfertaPublica | null, destino: string): string {
  if (!o) return ''
  const cierre = Date.parse(o.termina)
  const pct = descuentoMaximo(o)
  return `<style>
#oferta321{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:35;display:flex;align-items:center;gap:16px;max-width:calc(100vw - 32px);padding:10px 10px 10px 20px;border-radius:999px;background:#0b0a0f;color:#fdf8ec;font:400 15px/1.2 'Bricolage Grotesque',system-ui,sans-serif;text-decoration:none;box-shadow:0 20px 50px -20px rgba(0,0,0,.6)}
#oferta321 .bf{font-weight:700;letter-spacing:.18em;text-transform:uppercase;font-size:12px;color:#fcbd1c;white-space:nowrap}
#oferta321 .tx{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#oferta321 .tx b{font-weight:700}
#oferta321 .co{display:none;white-space:nowrap}
#oferta321 .fin{opacity:.7;white-space:nowrap;font-variant-numeric:tabular-nums}
#oferta321 .ir{flex:none;padding:9px 16px;border-radius:999px;background:#fcbd1c;color:#0b0a0f;font-weight:700;white-space:nowrap}
@media (max-width:720px){#oferta321{left:12px;right:12px;transform:none;max-width:none;bottom:12px;gap:10px;font-size:13px;padding-left:14px}#oferta321 .fin,#oferta321 .tx{display:none}#oferta321 .co{display:block;flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis}#oferta321 .bf{letter-spacing:.08em;font-size:11px}#oferta321 .ir{padding:9px 12px}body{padding-bottom:72px}}
</style>
<a id="oferta321" href="${esc(destino)}#black-friday" data-cierre="${cierre}" aria-label="${esc(`${o.nombre}: hasta ${pct} % de descuento, hasta el ${o.termina_texto}`)}">
<span class="bf">Black Friday</span><span class="tx">Cargotectura: hasta <b>${pct} % de descuento</b> hasta el ${esc(ultimoDia(o.termina))}</span><span class="co">Hasta <b style="color:#fcbd1c">${pct} %</b> de descuento</span><span class="fin" data-fin></span><span class="ir">Ver oferta</span></a>
<script>(function(){var a=document.getElementById('oferta321');if(!a)return;var c=+a.dataset.cierre,f=a.querySelector('[data-fin]');function t(){var ms=c-Date.now();if(ms<=0){a.remove();return}var d=Math.floor(ms/864e5),h=Math.floor(ms%864e5/36e5);f.textContent='Quedan '+d+' d '+h+' h';setTimeout(t,6e4)}t()})();</script>`
}
