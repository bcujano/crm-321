# Estudio de reels (2026-10-22) — cualquier tema, cualquier historia

**Qué es:** un motor de video 100 % código que convierte un TEMA LIBRE («cómo freír un huevo», un curso, una historia, un negocio) en un reel de 20–30 s con escenas de ~2 s, voz, música y efectos. No tiene sesgo inmobiliario: el tema lo pone quien lo pide. Código: `postpro-321/motor/estudio*.py`.

## Cómo funciona
1. **Director IA** (`estudio_director.crear`): recibe `tema`, `formato`, `objetivo`, `tono`, y opcionalmente `datos` y `marca`. Devuelve un **storyboard JSON**: estilo, música, voz, personajes y 11–15 escenas con plantilla, texto, emojis y voz (≤ 7 palabras por escena).
2. **Motor de dibujo** (`estudio.py`, Skia): fondos con parallax, **emojis vectoriales Twemoji** (CC-BY 4.0, ilustraciones infinitas), **personajes** con sincronía labial, texto cinético por palabra, chispas de «pop», cámara (empuje, golpe, temblor), transiciones (whip con estela, zoom, flash, cortina) y subtítulos palabra por palabra.
3. **Sonido** (`estudio_audio.py`): música original por código (5 estilos: alegre, suspenso, épico, chill, enérgico), efectos (pop, ding, thud, whoosh, tick, sizzle, coin, magic, buzz, click), **voz por personaje** (OpenAI TTS a 1,35×; tope 1,5×), mezcla con *ducking* y −14 LUFS.
4. **Render** (`estudio_render.py`): cuadros en paralelo (un proceso por núcleo) → ffmpeg. ~3 min para 25 s en 16 núcleos; en GitHub Actions (2 núcleos) ~10–15 min.

## Plantillas de escena (el director solo llena huecos; el motor compone)
`pregunta` · `texto_grande` · `emoji_texto` · `persona` (diálogo con personaje) · `paso` (numerado) · `dato` (cifra que cuenta) · `comparar` (mito vs realidad, antes/después) · `cta`.
Formatos de guion: `como_hacer` · `mito_realidad` · `historia` · `pov` · `lista` · `pregunta_respuesta` · `comparacion` · `dato_curioso`.
Estilos: `calido` · `neon` · `pastel` · `cine` · `retro` · `sobrio` (`marca321`).

## Cómo pedir un reel
En la pieza programada (`publicaciones_programadas.parametros`): `{"tema": "…", "formato_estudio": "historia", "objetivo": "…", "tono": "…", "datos": {…}, "marca": "…"}`. Con `tema` el motor ignora fichas y fotos y usa el Estudio. Sin `tema`, el Estudio participa del sorteo de motores (con el nombre de la ficha como tema). Pendiente: pantalla en Marketing IA para escribir el tema a mano.

## Reglas
- Todo número en pantalla debe venir de `datos` o de conocimiento general verificable (nada de cifras inventadas). En temas de riesgo (fuego, dinero, salud) el director da pasos prudentes.
- Los emojis son ilustraciones; no se dibujan dentro del texto (se limpian).
- Atribución: iconos Twemoji © Twitter/jdecked, CC-BY 4.0 (https://github.com/jdecked/twemoji).

## Qué falta para subir el nivel
Más plantillas (mapa, línea de tiempo, gráfico de barras, chat de WhatsApp animado, plano que se dibuja), más poses y vestuarios de personajes, ilustraciones propias además de emojis, escenas con foto/clip del banco, voz de marca, medición de retención para aprender qué ganchos funcionan.
