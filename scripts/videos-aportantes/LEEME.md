# Videos explicativos de /aportantes (HyperFrames, con voz)

Un video por explicación de la landing (los mismos `id` que `src/data/aportantes-explicaciones.ts`): fideicomiso, reparto, quien, fondos,
normativa, papeles, camino, predio, construccion. 1920×1080, 30 fps, voz en español y subtítulos.

- **Estilo:** el de la portada de la landing (mundo isométrico, Anton, lava, lima, noche). Cada video es UN mundo que crece mientras la voz
  explica: aparece cada cosa cuando la voz la nombra; nada de tarjetas ni íconos en cajas. La cámara se encuadra sola en lo que está a la vista
  (zona libre a la derecha del titular y encima del subtítulo), con los tamaños de `kit.mjs` (`BBOX`).
- **Archivos:** `kit.mjs` (dibujo isométrico: lote, edificio, bóveda del fideicomiso, fiduciaria, personas, monedas, documentos, etiquetas),
  `guiones.mjs` (texto de la voz, titulares y qué aparece en cada escena), `generar.mjs` (voz → mezcla → HTML+GSAP → `check` → render).
- **Voz:** Kokoro local (`em_alex`, español) con `npx hyperframes tts`; necesita un Python con `kokoro-onnx` y `soundfile` en `HYPERFRAMES_PYTHON`.
  La voz dice «tres dos uno» donde la pantalla dice «321». Mezcla normalizada a −16 LUFS. Sin música (no hay fuente de música en el entorno).
- **Uso:** `HYPERFRAMES_PYTHON=/ruta/python node scripts/videos-aportantes/generar.mjs [id …] [--salida carpeta] [--calidad standard] [--sin-render]`.
  Sale `<id>.mp4` en `salida-videos/` (ignorado por git).
- **Publicar:** versión 720p comprimida en `public/aportantes/videos/` (excepción pedida por Byron, 25-nov). Si se mueven a Storage o R2, se pone su URL en `NEXT_PUBLIC_APORTANTES_VIDEOS_URL`
  (la landing lee `<url>/<id>.mp4`). Sin esa variable, cada popup muestra los pasos en texto.
- Reglas: ninguna cifra de lo que recibe el dueño ni promesa de ganancia; lo legal siempre remite al contrato y al abogado.
