# Black Friday de cargotectura (321) · piezas, textos y archivos

Para quien revise o rehaga estas piezas (Byron o la sesión de redes y contenido). Estado e historia: `docs/handoff/marketing.md` §0.34.

## Qué hay y dónde está

| Pieza | En el CRM | Archivos |
|---|---|---|
| Reel principal, 3-nov 20:00 | Marketing → Animaciones y Reels (`bf_clave` `2026-11-03-reel`) | Storage `ai-generated-ads/contenido-ia/<id>/reel.mp4` y `portada.jpg`; fuente HyperFrames en `reel/` |
| 24 carruseles, 4 al 27-nov 19:00 | Marketing → Carruseles (`bf_clave` `<fecha>-carrusel`) | `contenido-ia/<id>/lamina-01…05.jpg` |
| 75 historias (3 por día, 3 al 27-nov) | Marketing → Contenido → Por aprobar (`bf_clave` `<fecha>-historia-1…3`) | `contenido-ia/<id>/historia.jpg` |
| 6 creativos de Meta (5 segmentos + reel) | Biblioteca, etiquetas `anuncio`, `black-friday-2026` | `campanas/black-friday-2026/bf-costa.jpg`, `bf-sierra.jpg`, `bf-migrante.jpg`, `bf-amazonia.jpg`, `bf-comercial.jpg` y el reel |

Todas las filas: `publicaciones_programadas` con `parametros.campana = black-friday-2026`, estado `por_aprobar`, cuenta @tresdosuno.inmo,
palabra clave BLACK, `codigo_pieza` para la atribución. Texto de cada pieza: columna `caption`; textos alternativos: `parametros.alt_textos`.

## Archivos de esta carpeta

- `campana.json`: la oferta, el texto de cada día (ángulo, fotos, títulos de las láminas, caption), la cola común de los captions, los
  3 anuncios y `anuncios_config` (Meta a $5/día). Las cifras van como marcas que se llenan al generar: `{precio:…}`, `{m2:…}`, `{trad:…}`,
  `{airroi:…}`, `{cat:CODIGO}` (precio del Catálogo 321), `{cupos_titulo}`, `{cupos_frase}`, `{faltan}`, `{semanas_carnaval}`.
- `generar.py`: dibuja láminas, historias y anuncios (plantillas HTML en el mismo archivo), pone la marca de agua y, con `--subir`,
  sube y crea o actualiza las filas. Nunca toca una fila aprobada o publicada.
- `apagar.py`: apagado del 28-nov 00:00 (ver el docstring).
- `medir.py`: reservas pagadas por pieza, palabra y anuncio (el éxito de la campaña). `MEDICION.md`: cómo se mide y qué hace Meta con pocas compras.
- `SEGMENTOS.md`: el creativo como segmentación (Andromeda y Advantage+, con fuentes).
- `reel/`: el reel en HyperFrames (ver `reel/LEEME.md`).

## Reglas que cumplen las piezas (no romperlas al rehacer)

- Cada pieza y cada anuncio le hablan a UN segmento (Costa/Airbnb, terreno en la Sierra, migrante, glamping en la Amazonía, oficina o
  local, CEO, general): imagen, precio y palabra de ese segmento. Ver `SEGMENTOS.md` (investigación de Andromeda y Advantage+ con fuentes).
- Llamada a la acción: «Comenta PALABRA y PROMESA» (historias: «Responde PALABRA»). Palabras, promesas y lo que entrega el agente:
  `src/data/black-friday-palabras.json`, compartido con la sesión del agente. Cada promesa se cumple con datos del sistema.
- Precios solo cuando el ángulo lo pide, del Catálogo 321 (`/api/publico/precios`), con región y acabado (lujo) y + IVA; fuera de
  Quito y valles, + flete. «Menos de $700 por m²» solo en 60 m² o más, Quito y valles.
- Byron: siempre «CBR. Byron Cujano, empresario, constructor y CEO de 321 Soluciones Inmobiliarias». Nunca solo «constructor desde
  2015». Gancho: «habla directo con el CEO, gratis» (videollamada de 20 minutos).
- Cupos: solo «Cupos limitados» (o «Cupos agotados» si el sistema dice que se llenaron). Nunca un número ni la palabra «tanda».
- Bonos: 20 minutos gratis con el CEO, estudio de mercado, factibilidad, inspección preentrega con informe firmado,
  3 meses de administración de Airbnb sin comisión y la suite publicada en las cuentas de 321. Sin crédito acompañado. Sin total sumado.
- Fotos y videos de obra real; nunca renders como obra. Nunca dicen «nuestra obra». Nada después del 27 a las 23:59.
- Nunca «IA»: «sistema propio». «Cupos», nunca «turnos». Español con tildes. Negro, crema y latón; sin neón.
