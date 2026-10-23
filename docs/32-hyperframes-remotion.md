# Reels fluidos con HyperFrames (y qué se aprendió de Remotion) — 2026-10-23

**Pedido de Byron:** el reel debe ser **un video fluido**: sin tarjetas de acto ni de título visibles. Aprender Remotion/HyperFrames, sus skills y el oficio de motion graphics, guardarlo y hacer los reels nuevos con eso.

## Decisión
| | HyperFrames (heygen-com/hyperframes) | Remotion |
|---|---|---|
| Qué es | HTML + GSAP en pausa; se salta fotograma a fotograma en Chrome y FFmpeg lo une | React; mismo principio |
| Licencia | **Apache-2.0** (vendible a otras inmobiliarias sin pagar) | Gratis solo para individuos/equipos ≤3; empresas pagan licencia |
| Para un agente | Skills propias, `check`/`snapshot` que leen el video, reglas numéricas | Skills `remotion-best-practices`; exige proyecto React |
| Elegido | **Sí, motor de reels fluidos** | No; se usó como referencia (`interpolate`, `spring`, `TransitionSeries`) y el puente `remotion-to-hyperframes` si hay código viejo |

## Lo verificado hoy (Windows, Node 24, Chrome presente)
- `npx hyperframes@0.8.188 init|check|render` funciona. **Necesita FFmpeg y FFprobe en el PATH** (con ruta larga de Windows, no la corta `BYROND~1`). Binarios portátiles: BtbN `ffmpeg-master-latest-win64-gpl.zip`. La copia de `imageio_ffmpeg` no trae ffprobe.
- Reel de prueba 1080×1920, 14 s, 30 fps, una sola toma: **render en 23 s** (modo `draft`, 5 procesos). Fuente: `postpro-321/hyperframes/ejemplo-huevo/index.html`.
- `check --json` atrapa errores reales: `gsap.fromTo` que solo muestra el elemento en el «desde» (falla en el render en frío; poner `opacity:1` en el destino) y `first_frame_empty` (el fotograma 0 es la miniatura: nunca vacío).

## Reglas del oficio (de `motion.md`, `spec.md`, `story.md`, `vertical.md`)
1. **Una toma, un mundo.** Una cámara (`#cam`) que empuja, gira y se aleja; el texto cambia por desenfoque sobre el mismo escenario. **Nada de tarjetas de acto/título** (motor: `validar()` descarta `titulo_acto`).
2. **Fotograma 0 = gancho** (cara, resultado o frase ya en pantalla). Nunca negro ni logo.
3. **Zona segura 9:16 (1080×1920):** nada en los 168 px de arriba; texto y producto entre 168 y 1330 px; debajo solo adorno; nada bajo el riel derecho.
4. **Números, no adjetivos (SPEC.md):** fondo hex, tinta, un acento; tipografía y tamaño en px; curvas por rol.
5. **Movimiento:** mover 0,3–0,6 s; llegada con cola larga (`expo.out`/`power4.out`), cámara `power2.inOut`, salida `power3.in`, salidas 40–50 % más cortas; resortes solo en posición/tamaño (nunca opacidad/color); letras 1 fotograma, palabras 60–120 ms; solapar el siguiente al 30–50 %.
6. **Títulos aterrizan quietos.** Entradas distintas: por palabra con desenfoque 6–10 px→0 en 0,13–0,16 s; no deslizar ni escalar tras aterrizar.
7. **Ritmo:** plano de 1–2 s, algo nuevo cada 2–4 s; mantener un texto 0,5 s + 0,3 s por palabra; pausa 0,3–0,75 s antes del pago.
8. **Prohibido por defecto:** vacío azul marino con cosas flotando, brillo/partículas, degradados morados, tarjetas de cristal, todo centrado, todo entra deslizando, tres tarjetas en fila, logo en la esquina, bucles de «respiración». Tras el primer render se nombra lo que se coló y se añade a BANNED.
9. **Transiciones con causa** (3–5 tipos por video): zoom a través de un botón, el objeto se vuelve el mundo, morfeo, inundación de color, whip, iris desde el clic, corte con oscurecido, cambio con desenfoque.
10. **Personajes:** anticipación, aplastamiento, reacción; partes desfasadas (la cabeza guía, los brazos siguen); nunca todo a la vez.
11. **Historia:** una cosa, un espectador, un dato que viaja del gancho al pago; 3 guiones distintos y se elige uno (aquí lo hace la sala de guionistas).

## Contrato técnico (lo que rompe el render)
Todo elemento con tiempo: `class="clip"` + `data-start` + `data-duration` (s). Un solo timeline pausado en `window.__timelines["<id>"]`. Sin `Date.now`, `Math.random` sin semilla, timers ni `repeat:-1`. No animar `display/visibility` de un `.clip`. Sin `transform` CSS en lo que GSAP anima. Rutas `assets/...`; fuentes empaquetadas (Inter, Montserrat, Outfit, Oswald, League Gothic, Archivo Black, Poppins…) o `@font-face`. Escenas en `compositions/*.html` dentro de `<template>`, con `fromTo` (no `from`).

## Flujo (CLI)
```bash
npx hyperframes@0.8.188 init reel      # proyecto
npx hyperframes@0.8.188 check --json   # compuerta: arreglar todo error
npx hyperframes@0.8.188 snapshot --at 0,2,5   # ver el video
npx hyperframes@0.8.188 render --quality draft|looks|delivery --output out.mp4
```
Voz: `hyperframes tts` / `transcribe` / `beats`, o la voz Gemini del motor mezclada con ffmpeg.

## Integración al motor (pendiente, por pasos)
1. El director emite **guion con planos** (sin actos visibles) y una especificación SPEC (colores, tipografía, planos con tiempos).
2. Un generador (plantilla propia + LLM) escribe `index.html` HyperFrames; `check --json` y `snapshot` lo corrigen en bucle.
3. Audio: voz Gemini + música/SFX del motor → ffmpeg sobre el MP4 mudo.
4. Render en **GitHub Actions** (Node 22 + Chrome + FFmpeg); Railway queda de respaldo del motor Skia actual. Costo de render: 0 (solo minutos de Actions).
5. Hasta que 1–4 estén, el motor Skia sigue activo sin tarjetas de acto.

## Estado
- Probado: render local, `check`, fotogramas. **No probado:** audio, Actions, generación automática por LLM, personajes.
- El prototipo tiene defectos visibles (texto sobre la sartén al acercar la cámara, «ME MUERO.» en dos líneas, mango recortado): ejemplo de lo que `snapshot`/revisión debe cazar.
