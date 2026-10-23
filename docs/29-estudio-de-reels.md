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


## Actualización 2026-10-23: voz de Google, niveles, cortometrajes y publicación
- **Voz:** Gemini TTS (Google) con voces por personaje (mujer: Kore, Leda, Aoede, Zephyr, Sulafat, Achernar…; hombre: Puck, Charon, Fenrir, Orus, Gacrux, Algenib…) y dirección de tono. OpenAI queda de respaldo. Misma clave de AI Studio (`GOOGLE_AI_API_KEY`).
- **Duración (10–180 s) y nivel de producción** (Básico · Estándar · Avanzado · Cortometraje) se eligen al crear el reel (`parametros.duracion_s`, `parametros.nivel`). Avanzado y Cortometraje usan un director de dos pasos: **biblia de la historia** (personajes con carácter, conflicto, 3 actos, giro, final) y **storyboard por actos** (un acto por llamada, con la duración repartida), con pausas de respiración si las voces no alcanzan la duración pedida.
- **Motor:** ambientes ilustrados con parallax (cocina, oficina, sala, calle, café, exterior, noche), diálogo entre 1–3 personajes con accesorios (gafas, barba, sombrero, audífonos, casco, corbata, delantal), títulos de acto, cámara lenta, transiciones (whip, zoom, flash, cortina, disolver, negro), acabado de cine (gradación, grano, barras, fundidos), música por actos, ambientes sonoros y efectos nuevos (puerta, pasos, celular, notificación, corazón, riser, impacto, teclas).
- **Publicar:** en cada reel listo, elegir la cuenta de Instagram (las 9 vinculadas a Meta, leídas en vivo de `/api/marketing/cuentas-ig`), «Publicar ahora» o «Programar», y opcionalmente también su página de Facebook. Siempre con clic de un administrador (`publicar` en `/api/contenido-ia`). El límite de Reels del publicador subió a 180 s.

## Costo y topes (2026-10-23)
- **Qué cuesta un reel:** (1) texto de IA (guion; Claude principal, OpenAI respaldo), (2) voz de Google (≈ US$ 10 por millón de tokens de audio, ~25 tokens por segundo → ≈ US$ 0,015 por minuto de voz) y (3) cómputo de render (minutos de GitHub Actions o Railway). El render por código no gasta créditos de IA.
- **Antes de crear:** la pantalla muestra el estimado (IA + render y minutos de render). **Después:** el motor mide tokens, segundos de voz y minutos de render y los deja en la tarjeta del reel (`generacion.costos`) y en el gasto de IA del mes (`ia_uso`, módulo `estudio_reels`).
- **Topes:** `sql/066_estudio_topes.sql` crea la fila `estudio_reels` en Panel de Control → Automatizaciones con `tope_reel_usd` (2) y `tope_mes_usd` (50). No se crea un reel cuyo estimado pase el tope por reel, ni se genera uno si el mes ya pasó el tope (también lo automatizado).
- **Velocidad:** el dibujo bajó de ≈ 920 ms a ≈ 180 ms por cuadro (se quitó el giro de cámara, que hacía 25× más lento cada imagen; la superposición de cine se precalcula; los fondos se dibujan a media resolución y se reutilizan; las sombras no usan desenfoque; leer los píxeles premultiplicados). El cine va a 24 cuadros/s. Los precios son de referencia: **verificarlos** en cada proveedor.
