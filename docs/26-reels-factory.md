# Reels Factory — formatos, gancho, sonido y banco multimedia (2026-10-22)

Complementa [`25-reels-con-codigo.md`](25-reels-con-codigo.md) (cómo se renderiza). Código: `postpro-321/motor/reel_factory.py`.

## Cadena de recursos de un reel (orden de Byron)
1. **Banco / biblioteca multimedia nativa** (fotos y clips del producto, de Byron, de la ficha). *Fase 2: ver abajo.*
2. **Higgsfield** (créditos del plan) — primera opción de generación IA.
3. **Respaldos** si no hay créditos o falla: Gemini/OpenAI (imágenes) y Veo solo con `RESPALDO_VIDEO_VEO=1`.
4. **Fábrica de reels con código**: guion por formato + voz + música + efectos + subtítulos (`reel_factory`), y si falla, `reel_codigo` (sin audio).
5. **Foto con zoom**: último recurso.
En una pieza se puede forzar la fábrica con `parametros.motor = "codigo"` (no gasta créditos) y elegir el formato con `parametros.formato`.

## Lo que ya hace la fábrica
- **Guion** (`guion`): un solo llamado a la IA con el formato elegido; solo datos de la FUENTE (regla C). Gancho ≤ 8 palabras en pantalla, 3–4 beats de ≤ 12 palabras, cierre a WhatsApp, caption propio.
- **Voz en off** (`voz_wav`): OpenAI TTS (`gpt-4o-mini-tts`), una voz por formato; si no hay clave o falla, el reel sale igual con música, efectos y subtítulos.
- **Música original** generada por código (pad en La menor + pulso suave, sin derechos de terceros), con *ducking* de −10 dB mientras habla la voz.
- **Efectos**: golpe grave en el cuadro 0 (gancho) y *whoosh* antes de cada corte.
- **Subtítulos palabra por palabra** (para quien ve sin sonido); la palabra que suena va en naranja.
- **Mezcla final** normalizada a −14 LUFS / −1 dBTP con `loudnorm` (referencia común de redes; verificar en el teléfono).
- **Imagen**: gancho en el cuadro 0 con «pop», cortinilla de 12 cuadros con filo de acento, regla de continuidad, grano sutil, zoom que alterna acercar/alejar y desplazarse para que no parezcan diapositivas.
- **Fondos**: fotos (incluye `.heic/.heif` de iPhone/iPad por `pillow-heif`) y **clips de video** (`{"video": bytes}`), recortados a vertical.
- **Formatos**: `pov`, `mito_realidad`, `lista3`, `proceso`.

## Lo investigado sobre viralidad (fuentes en blogs de marketing: tomar las cifras como orientación)
- El gancho decide en **1,5–3 s**: va directo a lo más fuerte, no a una presentación. Prueba útil: ver el primer segundo y medio sin sonido; si no engancha, no sirve.
- Tipos de gancho: pregunta, dato sorprendente, número («3 cosas antes de…»), mito, llamado directo a la persona, escena POV (segunda persona, presente, momento concreto).
- Duración: lo más corto que entregue el mensaje; 15–30 s para negocio; una sola idea y **una sola llamada a la acción**.
- Texto en pantalla corto y de alto contraste, lejos de caras y detalles del producto; mucha gente ve sin sonido.
- Estructuras que funcionan en inmobiliaria: «qué consigues por X dólares», día a día incluyendo lo difícil, errores que cometen los compradores, mito vs realidad, recorrido.
- Falta investigar a fondo (próxima ronda): *antes/después* de obra, desglose de costos y recorrido POV de obra, que no aparecieron en la búsqueda.
- Probar variantes de gancho entre sí con la propia cuenta (medir retención a 3 s y finalización).

## Banco multimedia — fase 2 (aún NO construido)
Byron: biblioteca nativa que **jale de cada producto, servicio y todo lo que sea fuente de contenido**, y donde pueda **subir `.heic` desde iPhone/iPad y usarlos como clips de reels** («como lo hace Instagram»), también en Marketing IA.
Diseño propuesto:
- Tabla `banco_multimedia` (SQL por pegar: `empresa_id`, `origen` producto|servicio|propiedad|proyecto|subida, `origen_id`, `tipo` foto|video, `url`, `miniatura`, `etiquetas`, `orientacion`, `duracion`, `usado_en`). Se alimenta de las galerías que ya existen (catálogo, propiedades) sin duplicar archivos, y de subidas nuevas.
- Subida: acepta `.heic/.heif/.jpg/.png/.mov/.mp4`; el navegador convierte HEIC a JPEG antes de subir (los navegadores no muestran HEIC) y se guarda también el original; los `.mov` de iPhone (Live Photo y video) se guardan tal cual.
- El motor (`reel_factory.render`) ya acepta fotos y clips como fondos; solo falta que la pieza los pida del banco (`parametros.banco = [ids]`).
- Pantalla: Marketing IA → «Banco multimedia» con filtros por producto/servicio y botón «Usar en reel».
Decisión pendiente de Byron: pegar el SQL y confirmar si se arranca por la pantalla de subida o por el alimentador automático.

## Falta para llegar a «alto nivel»
- Voces: probar varias voces y elegir una de marca (o clonar la de Byron con su permiso).
- Música: hoy es una cama genérica; sumar una biblioteca de pistas libres de derechos por estado de ánimo.
- Más formatos: antes/después, desglose de costos, recorrido, testimonio (solo con casos reales), tour de obra.
- Plantillas visuales por línea (inmobiliario / cargotectura / marca personal) con sus propios tokens.
- Medición: cruzar cada reel publicado con su retención y alcance para aprender qué ganchos funcionan.

## Fuentes
- https://quso.ai/blog/instagram-reels-best-practices · https://fobetmedia.com/instagram-reel-hooks/ · https://www.teleprompter.com/blog/hooks-for-instagram-reels
- https://www.inman.com/2025/04/22/5-instagram-reel-ideas-to-grow-your-real-estate-brand-business/ · https://www.bayut.com/agentportal/?p=73897
- https://nowbam.com/the-real-estate-agents-talking-head-playbook-10-ways-to-make-better-reels/
- Loudness: https://instagit.com/browser-use/video-use/social-media-loudness-normalization-targets.md (−14 LUFS, −1 dBTP; no es un documento oficial de Meta)

## Actualización 2026-10-22 (noche)
- **Nada se corta**: `piezas.encuadrar` mete la imagen COMPLETA al formato pedido (1:1, 4:5, 3:4, 16:9, 9:16…) y rellena con ella misma ampliada y desenfocada, como Instagram; solo llena el cuadro si la proporción ya coincide (±6 %). En los reels la foto completa «respira» (94→100 %) sin recortarse. Las vistas de Marketing IA muestran la pieza entera (`object-contain`). Pendiente de revisar: las landings y las piezas del generador vectorial.
- **Reel 100 % código** (`reel_motion.py`): cabaña de contenedores en 3D isométrico (geometría propia) que se construye mientras la cámara orbita, con golpes de obra, polvo, voz y música. Los números salen de la ficha (entrega); si faltan, esa escena no los muestra.
- **Sorteo de fuentes** (`motor._elegir_motor_reel`): higgsfield · fabrica (guion+voz+música) · movimiento (3D) · montaje (cortes al ritmo con fotos/clips, HEIC incluido) · zoom. Se respeta `parametros.motor` o `parametros.motores` (lista permitida). El banco multimedia será otra fuente cuando exista.
- **HEIC**: una foto `.heic` se usa como un clip de ~2,3 s con su movimiento de cámara (como arma Instagram). Un Live Photo trae el `.heic` y su `.mov`: el `.mov` entra como clip real (`{"video": bytes}`).
