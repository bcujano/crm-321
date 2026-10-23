---
name: reels-hyperframes
description: Hacer reels fluidos (una sola toma, sin tarjetas de acto ni título) con HyperFrames: HTML + GSAP renderizado a MP4. Usar para cualquier reel, motion graphics o video vertical de CRM 321 / Academy.
---

# Reels fluidos con HyperFrames

Lee primero `docs/32-hyperframes-remotion.md` (decisión, reglas, estado). Ejemplo que renderiza: `C:\dev\postpro-321\hyperframes\ejemplo-huevo\index.html`.

## Regla de Byron
Un video fluido. **Nunca** tarjetas de acto, de capítulo ni de título. El texto cambia sobre el mismo escenario con desenfoque; la cámara empuja, gira y se aleja.

## Preparación (Windows)
- Node 22+, Chrome, FFmpeg **y FFprobe** en el PATH con ruta larga (no `BYROND~1`). Usar PowerShell para fijar `$env:PATH`.
- `npx hyperframes@0.8.188 init <dir>` → editar `index.html`.

## Método
1. Escribe `SPEC.md`: 1080×1920, 30 fps, fondo/tinta/acento en hex, tipografía en px, curvas por rol, planos con segundos, BANNED.
2. Un escenario (`#cam`) + capas; un timeline pausado `window.__timelines["main"]`.
3. Fotograma 0 con gancho visible. Texto entre 168 y 1330 px de alto.
4. Entradas de texto por palabra: blur 10→0 px, 0,16 s, 0,08 s entre palabras; salida 0,14 s.
5. Resortes solo en posición/tamaño. Cámara `power2.inOut`; llegadas `power4.out`; salidas `power3.in`.
6. `npx hyperframes@0.8.188 check --json` (arreglar todo error; `fromTo` con `opacity:1` en destino) → `snapshot` → `render --quality draft`.
7. Mira los fotogramas (hoja de contactos con ffmpeg `tile`) antes de decir que está listo; nombra defectos reales.

## Prohibido
Fondo oscuro vacío con cosas flotando, brillo/partículas, degradados morados, tarjetas de cristal, tres tarjetas en fila, logo en la esquina, bucles de respiración, todo entrando deslizando igual.

## Audio
Voz Gemini del motor (`estudio_audio.py`) + música/SFX, mezclados sobre el MP4 con ffmpeg (loudnorm −14 LUFS). Nada sale a Instagram sin el clic de Byron.
