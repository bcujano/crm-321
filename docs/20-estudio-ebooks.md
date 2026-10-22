# 20 · Estudio de ebooks y Ebooks como negocio (2026-10-10)

## Sección «Ebooks» — `/academy/ebooks` (una sola sección en Academy)
Pestañas: **Biblioteca** (todos los ebooks: los de cada curso y los del Estudio, con archivos y estado de negocio; API `/api/academy/ebooks`), **Crear libro** (el Estudio; puede partir de un curso: usa su malla real como «datos propios») y **Negocio**. El motor de diseño es el mismo que el de la pestaña Ebooks del curso (`src/lib/ebook/`); el Estudio agrega bloques (`estudio/`). En Negocio, «Ebooks que ya tienes» trae los de cursos y los del Estudio (`ebook_productos.curso_id` / `libro_id`). Las rutas viejas `/academy/ebooks-negocio` y `/academy/ebooks-estudio` redirigen aquí.

## Ebooks (negocio) (SQL 048)
Catálogo de ebooks como producto, dónde están publicados y a qué precio, ventas por mes, ganancia y proyección. Solo administradores.
- `ebook_productos` (título, nivel, costo de producción, cuánto escribió la IA), `ebook_publicaciones` (plataforma, precio, regalía propia), `ebook_ventas` (unidades y, si se sabe, lo que la plataforma pagó de verdad).
- Cuentas en `src/lib/academy/ebooks-negocio.ts`: lo que queda por venta según la regla de cada plataforma (Kindle 70/35 %, tapa blanda 50/60 % menos impresión, Hotmart 9,9 % + fijo), contrastadas el 2026-10-10 con fuentes públicas y **sobrescribibles**: confirmar siempre en la fuente (`PLATAFORMAS[x].fuente`). El neto que informe la plataforma manda sobre el estimado.
- Proyección: **supuestos de la persona** (visitas, conversión, anuncios, costo por clic, meta). Se prueba la conversión a la mitad, tal cual y al doble; da ventas para la meta, máximo por venta en anuncios y conversión mínima. Con ≥ 3 meses de ventas hay una recta de tendencia; con menos no se proyecta (regla C).
- Pestaña «Vender contenido con IA»: KDP exige declarar lo creado con IA **aunque se edite después** (solo no se declara lo que escribió la persona y mejoró con IA); el texto 100 % IA no tiene derecho de autor en EE. UU. (Oficina de Derechos de Autor, ene-2025); en Ecuador consultar abogado (no se encontró regla específica). No es asesoría legal.

## Estudio de ebooks — pestaña «Crear libro» (SQL 049)
Crea un libro desde cero (sin curso): **idea → esquema → datos con fuente → capítulos → libro**. Código en `src/lib/ebook/estudio/`.
- `tipos.ts`: `Brief`, `Esquema`, `Hecho` (dato con enlace), `Bloque` (p, h, lista, destacado, cita, cifras, grafico, tabla, caso, pasos, ejercicio, checklist, imagen).
- `ia.ts`: `planificar` (esquema), `investigarCapitulo` (búsqueda web con el modelo premium; cada dato se **comprueba abriendo su página**: «verificado», «sin comprobar» o descartado), `redactarCapitulo` (bloques JSON), `redactarExtras` (bienvenida, cierre, glosario, contraportada), `ilustrarCapitulo` (gpt-image-1, opcional).
- **Regla de cifras**: `sanear()` borra del texto toda cifra (%, $, millones…) que no esté en un dato **aprobado** o en los datos propios; un gráfico con un solo valor no autorizado se descarta entero; una `cita` solo sale si hay datos propios; un caso es «real» solo si hay datos propios, si no se rotula «caso ilustrativo» en la página.
- `pdf.ts`: maquetador (cifras grandes, gráficos de barras/líneas/dona dibujados en vectores, tablas, casos, pasos, ejercicios, fuentes, glosario). Nivel Premium: portadilla, legal, aperturas, contraportada, PDF 6×9 KDP y cubierta KDP. **Falta EPUB del Estudio** (el de curso sí existe).
- Costos reales medidos: esquema ≈ $0,001; capítulo (gpt-4.1) ≈ $0,012; búsqueda de datos ≈ $0,03 por capítulo; extras ≈ $0,0014. Cada paso muestra su costo antes y manda `max_usd`.
- Límite honesto: la calidad «top» depende de **«Tu experiencia y datos propios»** y de los datos con fuente; sin eso el libro explica ideas generales bien escritas, pero no tiene conocimiento exclusivo.
- Pruebas: `scripts/estudio-prueba.mts` (IA real, ≈ $0,10), `estudio-investigar.mts`, `estudio-render.mts` (re-maqueta sin gastar).

## Estudio PRO (2026-10-11)

El Estudio ya no es un asistente de 5 pasos: es un editor con **7 pestañas** (Idea · Esquema · Investigación · Escribir · Diseño · Calidad · Publicar). Código en `src/components/academy/ebooks/estudio/`.
- **Autoguardado** (900 ms, sin recargar) con indicador «Guardado». Los pasos de IA guardan lo pendiente antes de llamar al servidor.
- **Lista de libros** con `ListaPro`: progreso, palabras, páginas, calidad, archivos, IA gastada; filtros, agrupar, duplicar, borrar. La Biblioteca usa la misma lista.
- **Escribir:** esquema lateral con reordenar/agregar/quitar capítulos (los datos siguen a su capítulo), editor de los 13 tipos de bloque, rehacer con instrucción (`instruccion`, parte del texto actual salvo `desde_cero`), ilustración con IA o imagen propia (se convierte a PNG 1600 px), nota interna por capítulo, bienvenida/cierre/contraportada/glosario editables.
- **Investigación:** tablero con filtros, «Aprobar los verificados» y búsqueda por lote con costo previo.
- **Diseño:** estilo, portada editable (título, subtítulo, etiqueta, autor, colores) con vista previa PNG al instante y vista de páginas.
- **Calidad:** puntaje 0-100 = cuenta sobre el libro (`lib/ebook/estudio/calidad.ts`, regla C), mapa de capítulos y fuentes.
- **Publicar:** ficha de venta (título, descripción, 7 palabras clave, categorías, precio, ISBN), archivos (PDF, **EPUB** desde Pro, **Markdown**, KDP/cubierta/mockup en Premium), 5 versiones guardadas con restaurar, notas y etiquetas.
- Todo lo «pro» vive en `ebook_libros.extras.pro` (JSON): **no hay migración nueva**. API: `PATCH {brief,esquema,capitulos,hechos,extras,pro}`; `POST` acciones `portada_vista`, `markdown`, `subir_imagen`, `version_guardar|restaurar|borrar`; `POST /api/academy/ebooks-estudio {accion:'duplicar'}`.
- Se corrigió que `GET` no devolvía `capitulo` ni `investigar_uno` en las estimaciones.

## Humanidad, Plataformas y Hotmart (2026-10-11)

- **Humanidad del texto** (`lib/ebook/estudio/humanidad.ts`, puro): puntaje 0-100 por capítulo y global = 100 menos penalizaciones (muletillas de relleno, ritmo plano por variación del largo de frase, inicios repetidos, enumeraciones de tres, «no es X, sino Y», rayas, falta de detalle concreto). **No es un detector de IA**; mide señales de texto de plantilla (regla C). Léxico en `MULETILLAS`.
- **Tu voz** (`extras.pro.voz.muestras`): se mide el estilo del autor (`guiaDeVoz`) y se pasa a la IA al redactar (`textoGuiaVoz`). **Tu material** por capítulo (`capitulo.material`, 5 preguntas, dictado por voz del navegador): prioridad máxima al redactar y sus cifras quedan autorizadas.
- **Reescribir pasajes marcados** (`humanizarCapitulo`, acción `humanizar`): reescribe solo los párrafos marcados, sin agregar cifras, y descarta toda reescritura que no mejore o cambie el largo más de lo razonable. Probado: capítulo de 30 → 60/100 por $0,0007. Para pasar de ~70 hace falta material propio.
- **Tu mano en el texto** (`tuMano`): compara cada párrafo con el que dejó la IA (`capitulo.ia`). **Declaración de uso de IA** en Publicar (`extras.pro.declaracion`).
- **Plataformas** (pestaña nueva en Ebooks): lista de lo que falta para lanzar, pasos y campos para copiar de Hotmart, KDP Kindle, KDP tapa blanda y Gumroad.
- **Hotmart (solo lectura)**: `lib/ebook/hotmart.ts` + `hotmart-sync.ts`, API `/api/academy/ebooks-plataformas`, webhook `/api/webhook/hotmart` (valida `hottok`). Variables de Vercel: `HOTMART_CLIENT_ID`, `HOTMART_CLIENT_SECRET`, `HOTMART_HOTTOK`, opcional `HOTMART_SANDBOX=1`. Los vínculos publicación↔producto viven en `academy_config.hotmart_vinculos` (sin migración). Sincroniza ventas por mes a `ebook_ventas` y respeta los meses cargados a mano. **Pendiente verificar contra el sandbox real:** nombres de campos de `/products/api/v1/products` y `/payments/api/v1/sales/history`. Hotmart y KDP no permiten crear productos por API.

### Detección y emparejamiento automático con Hotmart (2026-10-11)
`lib/ebook/hotmart-match.ts`: compara por título (normalizado, sin acentos ni plurales ni palabras vacías) los productos de Hotmart con los ebooks de Negocio y del Estudio. Empareja solo si el parecido es ≥ 0,60 y el ganador supera al segundo por ≥ 0,15; si hay duda, pide confirmar (≥ 0,30); si el ebook del Estudio no tiene producto en Negocio, lo crea. Nunca crea dos publicaciones de Hotmart para un ebook ni vincula un producto de Hotmart dos veces (`hotmart_vincular` también lo impide). Se ejecuta al abrir Plataformas, con el cron diario `/api/cron/hotmart` (10:30 Ecuador) y con el primer webhook de un producto desconocido. El precio sale de la oferta principal (`precioPrincipal`, en USD; si no, 0 y se ajusta en Negocio).

## Biblioteca de regalos (2026-10-20, SQL 057)
Academy → Ebooks → **Regalos**: la fuente central (tabla `regalos_biblioteca`). Tipos: mini-app interactiva (HTML con su JS, la escribe Claude con respaldo OpenAI, blindada con CSP y mostrada en iframe aislado), agente de IA, pack de prompts, guía, descarga y enlace. Se nutre con material propio, IA (tema → prompts, agente o mini-app) y regalos de libros («Guardar en la biblioteca»). En cada libro, pestaña Regalos → «Agregar desde la biblioteca» (copia editable con `biblioteca_id`). La página pública `/regalo/<libro>/<regalo>` lee el HTML desde Storage y lo muestra aislado. Código: `src/lib/ebook/miniapp.ts`, `/api/academy/regalos-biblioteca`, `BibliotecaRegalos.tsx`.
