# Reels hechos con código — cómo se hacen profesionales (investigado 2026-10-22)

> Byron: «reels con código no es foto con acercamiento». La foto con zoom es el **último** recurso. Este documento guarda lo investigado y cómo lo aplica el motor (`postpro-321`, `motor/reel_codigo.py`).

## Cadena de recursos para un reel
1. **Higgsfield** (primera opción siempre; usa los créditos del plan).
2. Si no hay créditos o falla → **reel con código** (`reel_codigo.render`): escenas animadas con texto, transiciones y grano. Gratis.
3. **Veo** (Gemini) solo si `RESPALDO_VIDEO_VEO=1` y hay `GOOGLE_AI_API_KEY` (de pago).
4. **Último recurso**: foto con acercamiento (`respaldo.video_desde_imagen`).
El retrato y el UGC de Byron (Soul / avatar) **nunca** se reemplazan por otro motor.

## Cómo lo hacen los profesionales (fuentes abajo)
**Principio técnico: cada fotograma es una función pura del tiempo.** Se renderiza cuadro por cuadro (nunca grabando la pantalla en tiempo real, que deriva) y se codifica con FFmpeg. Remotion (React) captura cada cuadro en Chromium sin cabeza; HyperFrames (HeyGen, HTML + GSAP) usa una línea de tiempo en pausa a la que el renderizador salta cuadro por cuadro; el patrón ligero es un HTML con `seek(t)` capturado con Playwright. Prohibido: temporizadores de reloj, `requestAnimationFrame`, transiciones CSS y aleatoriedad sin semilla. Nuestro motor aplica lo mismo sin navegador: Pillow + numpy dibujan el cuadro `f` y se envían a FFmpeg por tubería (semilla fija para el grano).

**Flujo de trabajo**
- Planificar los «beats» en cuadros (a 30 fps, 10 s = 300 cuadros): cada beat tiene un propósito, una sola acción dominante y un enlace con el siguiente.
- Construir en cuatro pasadas: (1) bloqueo en grises con cortes duros; (2) tipografía final al tamaño de salida; (3) movimiento con easing sobre las mismas posiciones; (4) color, textura y acabado. Música y sonido al final, cortados a eventos visibles.
- Un **elemento de continuidad** recorre todo el reel (en el nuestro: la regla naranja de la izquierda y el contador 01/04); sin él, el resultado se siente como diapositivas animadas.
- Los números salen del guion, nunca del diseñador (regla C del proyecto).

**Tokens de diseño en un solo archivo**: un acento, máximo tres tamaños de letra, una unidad de espaciado, una esquina, un grosor, un margen de zona segura. Las escenas solo importan de ahí.

**Reglas de movimiento**
- Entradas con *ease-out*; las salidas son más rápidas que las entradas. Nada de rebotes ni easing lineal.
- Escalonar elementos relacionados 3–6 cuadros; más de ~8 cuadros se lee como eventos separados. No escalonar elementos no relacionados.
- El elemento principal se mueve primero y los demás reaccionan.
- Transiciones de 15–25 cuadros (más rápido parece corte, más lento arrastra).
- Una sola acción dominante por beat. Títulos cortos en pantalla el tiempo de leerse dos veces. Sostener el cuadro final **≥ 1 s**.
- Retroalimentación física pequeña (por ejemplo, un 7 % de escala en ~10 cuadros) en vez de rebote.

**Reglas de diseño contra el «look de IA»**
- Evitar: degradados cambiantes, vidrio esmerilado (glassmorphism), brillos/bloom, destellos de lente, partículas decorativas, formas orbitando, inclinación 3D.
- Fondo blanco cálido y tinta casi negra (no blanco ni negro puros); **un solo color de acento**, reservado para el momento de decisión.
- Máximo tres niveles tipográficos; revisar los saltos de línea al ancho real de salida; todo el texto dentro de la zona segura (~9 % en redes).
- Grano sutil (~7 %) para quitar la planicie digital.
- Texto de marketing de relleno prohibido: toda afirmación en pantalla se verifica.

**Control de calidad antes del render completo**
- Renderizar un fotograma fijo en el inicio de cada beat, el cuadro anterior a cada inicio y el último; compararlos en una hoja de contactos (cuadros duplicados, destellos de un cuadro, texto cortado, cambios bruscos de fondo).
- Buscar en el código `setTimeout`, transiciones CSS y `requestAnimationFrame` antes del render final. Ver el video completo una vez a velocidad real.
- Orden de dibujo en los cruces: el protagonista se dibuja al final y lo demás se desvanece antes.
- Revisiones: percepción + rango de cuadros + cómo debería quedar; 3–5 notas por ronda; distinguir defectos (el espectador no entiende) de gustos.

**Límites conocidos**: la ilustración orgánica es difícil con código (se importa como imagen); el modelo no verifica hechos por sí solo.

## Lo que implementa `motor/reel_codigo.py`
Vertical 1080×1920 a 30 fps · cuatro escenas (gancho con la foto principal, dos datos con las fotos de la ficha, cierre en papel cálido con el WhatsApp) · empuje lento de cámara 1.00→1.07 · textos que entran con ease-out y escalonado de 5 cuadros · cortinilla de 20 cuadros con filo de acento · regla de continuidad · grano determinista · cierre sostenido 1 s · tokens al inicio del archivo. Un reel de 13 s tarda ≈ 35 s en renderizar. Los textos salen de lo que ya redactó el motor (`portada_*`, `laminas`, `cierre_frase`); si falta algo, la escena se omite o usa el texto genérico de la marca.

## Para mejorarlo después
- Música y efectos de sonido cortados a los eventos (pista libre de derechos + `ffmpeg amix`).
- Subtítulos con palabras resaltadas si el reel lleva voz.
- Si algún día se necesita tipografía cinética compleja o gráficos de datos: HyperFrames o Remotion en un contenedor con Chromium (más pesado; hoy no hace falta).

## Fuentes
- Discusión de Remotion: por qué renderiza cuadros en vez de grabar con Playwright — https://github.com/orgs/remotion-dev/discussions/4351
- HyperFrames (HeyGen, HTML + GSAP, con skills para Claude Code) — https://github.com/heygen-com/hyperframes
- Comparativa HyperFrames vs Remotion — https://www.wireflow.ai/blog/hyperframes-vs-remotion
- Remotion vs FFmpeg — https://snapcn.dev/remotion-vs-ffmpeg
- Cómo hacer motion graphics con Claude sin el aspecto «IA» (flujo de cuatro pasadas, tokens, reglas de movimiento y QA) — https://aiartimind.com/how-to-make-motion-graphics-with-claude-opus-5-5/
