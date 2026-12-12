# Bloques de movimiento probados (cópialos y adáptalos; no son plantillas de reel)

Todos funcionan con el contrato de HyperFrames (timeline pausado, nada aleatorio). `tl` es el timeline; `t` es el segundo exacto (de `voz.json`).

```js
const blurIn = (sel, t, d = 0.14) => tl.fromTo(sel, {opacity:0, filter:"blur(8px)"}, {opacity:1, filter:"blur(0px)", duration:d, ease:"power4.out"}, t);
const fmt = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");          // 9000 → 9.000
```

**Sello** (un objeto que cae sobre otro con peso; va con golpe de sonido):
```js
tl.fromTo("#sello", {opacity:0, scale:2.4}, {opacity:1, scale:1, duration:0.18, ease:"power4.out"}, t);
tl.fromTo("#plano1", {x:0}, {x:8, duration:0.05, yoyo:true, repeat:3, ease:"none"}, t);      // golpe de cámara
```
**Contador que rueda** (la cifra cuenta hasta su número exactamente cuando la voz la dice):
```js
const c = {v:0};
tl.fromTo("#cifra", {opacity:0, scale:0.8}, {opacity:1, scale:1, duration:0.2, ease:"power4.out"}, t);
tl.fromTo(c, {v:0}, {v:9000, duration:0.95, ease:"power2.out", onUpdate:() => { document.getElementById("cifra").textContent = "$" + fmt(c.v); }}, t);
```
**Cambio de mundo por un objeto** (nunca por fundido): iris desde el número, barrido del plano, círculo desde donde estaba el contador.
```js
tl.fromTo("#mundo2", {clipPath:"circle(0% at 50% 44%)"}, {clipPath:"circle(150% at 50% 44%)", duration:0.6, ease:"power2.inOut"}, t);   // iris
tl.fromTo("#mundo3", {clipPath:"inset(100% 0 0 0)"},    {clipPath:"inset(0% 0 0 0)", duration:0.45, ease:"power3.inOut"}, t);             // barrido hacia arriba
tl.fromTo("#mundo4", {clipPath:"inset(0 100% 0 0)"},    {clipPath:"inset(0 0% 0 0)", duration:0.45, ease:"power3.inOut"}, t);             // barrido lateral
tl.fromTo("#mundo5", {x:1080}, {x:0, duration:0.35, ease:"power3.out"}, t);                                                                // whip
```
Cada mundo es un `.clip` a pantalla completa que dura hasta 0,4 s después del inicio del siguiente (queda debajo mientras el nuevo entra).

**Foto del usuario como base** con empuje lento; el texto va en barras negras encima:
```js
tl.fromTo("#foto2", {scale:1.0}, {scale:1.12, duration:3.1, ease:"none"}, t0);
tl.fromTo("#barraA", {x:-1000}, {x:0, duration:0.3, ease:"power4.out"}, tPrimeraPalabra - 0.05);
```
```css
.ph{position:absolute;left:-60px;top:-100px;width:1200px;height:2120px;object-fit:cover}   /* sobrante para el empuje */
.bar{position:absolute;background:#111;color:#fff;padding:14px 34px 10px;white-space:nowrap}
```
**Barras de comparación** (la diferencia se calcula, no se escribe a ojo): dos `div` con `transform-origin:0 50%`, `scaleX:0→1` en 0,7–1,1 s `power3.out`; el valor dentro rueda con otro contador; la diferencia (`a − b`) entra con `scale:2→1` en el instante en que la voz la dice.

**Plano que se dibuja** (SVG, muros de 6–7 px, un `rect` por ambiente):
```js
tl.fromTo("#plan rect, #puerta", {strokeDasharray:2400, strokeDashoffset:2400}, {strokeDashoffset:0, duration:0.75, ease:"power2.out", stagger:0.06}, t);
tl.to("#dorm1", {fillOpacity:0.38, duration:0.2}, tPalabraDormitorio);
```
**Subtítulos**: no se escriben a mano. `subtitulos` (script de la carpeta; en el armador, automático) genera los grupos y el código de tiempos a partir de `voz.json`; pégalos al final del `<script>` y deja `<div id="caps">` dentro de la raíz, con `z-index:50` y `top:1190px`.

**Sacudida y golpe por sonido**: cada golpe de sonido (`thud`) coincide con un golpe de imagen (sello, cifra que cae, palabra que aterriza). Si hay sonido sin imagen que lo cause, o imagen fuerte sin sonido, es un defecto.
