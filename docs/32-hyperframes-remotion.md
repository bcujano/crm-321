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

## Integración al motor (hecha 2026-10-23)
- **Selector en el panel** (Marketing → Animaciones y reels → «Motor de imagen»): HyperFrames (por defecto), Remotion (solo uso personal, según Byron) o Clásico (Skia). Llega como `motor_imagen` → `estudio_director.elegir_motor`; si el elegido no está disponible o falla, cae a Skia y lo anota en el log.
- `estudio_render.preparar(sb)`: guion → voces Gemini, tiempos por escena, música/SFX mezclados (lo comparten los tres motores).
- `estudio_hf.py`: compila los planos a `index.html` de HyperFrames (un solo escenario; revelado por iris/barrido/inmersión; cámara por plano; texto por palabra con 3 variantes; personajes SVG con boca al ritmo de la voz), corre `check --json` (si falla, error → Skia), renderiza mudo y mezcla el audio con ffmpeg.
- `estudio_remotion.py` + `motor/remotion_plantilla/` (React, Remotion 4.0.538): la misma composición como componente con `interpolate`/`spring`; props en JSON; `npm install` una sola vez (caché en la carpeta temporal).
- **GitHub Actions** (`render.yml`): Node 22, FFmpeg, fuentes de emojis y el Chrome de HyperFrames. Railway no tiene Node: allí responde el motor clásico.
- Licencia: Remotion es gratis para individuos; si el CRM lo usa otra empresa, debe comprar licencia. Por eso el panel lo marca «solo uso personal».

## Estado
- Probado en Windows con un guion de 5 planos (emoji, personaje, dato, comparar, cta): HyperFrames y Remotion renderizan y se ven equivalentes. **Probado de punta a punta en GitHub Actions (2026-10-23):** guion real del director (OpenAI) + voz Gemini + música + HyperFrames, 13 escenas, 34,5 s, costo US$ 0,10, corrida total ≈ 5 min (instalación 1 min, render 4 min). Emojis salen con `fonts-noto-color-emoji`. **Remotion en Actions probado (2026-10-23):** reel «captar propiedades sin salir a buscarlas», 8 escenas, voz Gemini, 27 s, con un workflow de un solo uso en una rama temporal (ya borrada). **No probado:** reels de 2–3 min, Claude como motor de texto.
- El prototipo tiene defectos visibles (texto sobre la sartén al acercar la cámara, «ME MUERO.» en dos líneas, mango recortado): ejemplo de lo que `snapshot`/revisión debe cazar.

## Estado para producción (2026-10-24)
- **Modelo:** `llm.py` — Claude por defecto; Sonnet 5.5 sin `temperature`, sin prefill, sin `tool_choice` forzado (la API los rechaza); pensamiento apagado con `between_tools` para JSON del guion y adaptativo para componer. Precios (documentación Anthropic): Haiku 5.5 US$ 0,10/0,50 · Sonnet 5.5 US$ 2/10 · Opus 5.5 US$ 4/20 por millón. Se elige en el panel (`modelo_ia`); si falla, respaldo Sonnet; sin elección vuelve al por defecto (no hereda del reel anterior).
- **Tope por reel:** US$ 0,50 en código (`costos.TOPE_REEL_USD`, texto + voz); si el Panel de Control tiene `tope_reel_usd` menor, manda ese.
- **Medido (Actions, reel de 40 s, Sonnet 5.5, HyperFrames con skill):** US$ 0,37 en total, ~6 min.
- **Aislamiento:** cada motor recibe solo su configuración (`__hf` / `__rm`); Remotion trabaja en su propia carpeta de caché; cada reel guarda la suya en `parametros` y `generacion`.
- **Pendiente conocido:** conexión inmediata a GitHub (`GITHUB_ACTIONS_TOKEN` en Vercel); sin ella la espera es hasta 1 h. Sin medir: Opus 5.5 y Haiku 5.5 en producción; Remotion compuesto por la IA (hoy es plantilla fija: el modelo solo escribe su guion); arte generado por imagen (gpt-image-2 probado aparte: calidad muy superior, no integrado).
