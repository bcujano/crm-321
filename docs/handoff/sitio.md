# HANDOFF · Sitio web de 321

> Lo vigente de esta área, lo más nuevo arriba. **Una sesión que trabaja en esta área escribe aquí** (sección nueva arriba,
> con fecha y «LEER si…»), no en `docs/HANDOFF.md`. Reglas entre sesiones: `CLAUDE.md` → «Trabajo entre sesiones».

## §0.40 · 2026-11-08 — Sin Stellar Suite (y Hawkay) en todo (LEER si vas a usar fotos de proyectos)

- **Orden de Byron:** «QUITA STELLAR Y HAWKAY DE TODO». **Stellar Suite / Cabina Chimborazo tampoco se usa**: ni foto, ni video, ni nombre.
- **Sitio (publicado y borrador):** `scripts/sitio/ajuste-2026-11-08-sin-stellar.mjs` (respaldo en `scripts/sitio/respaldos/`). Fuera la tarjeta
  «Stellar Suite» de Proyectos; «Tengo un terreno» → `le-paysage/jardin-muro`, frase «Y recién construimos.» → `le-paysage/fachada-dia`,
  tarjeta Cargotectura → `hd/proyectos__cabana-30m2__06`.
- **Repo:** borradas `public/proyectos/cabina-chimborazo` y las 3 fotos HD; fuera de `src/data/obras-fotos.json` (Hawkay y Stellar), de la semilla
  (`semilla.json`, `sql/093`) y de la campaña Black Friday (`fotos.json` −8, `campana.json` y `generar.py`: `chim/NN` → `ayangue/NN`, textos sin Stellar; reel con videos de Ayangue).
- **Publicaciones (`publicaciones_programadas`):** 10 pendientes con Stellar quedaron `cancelado` («Retirada: …»). **Rehacerlas** con `generar.py`
  (los textos de la Sierra ahora llevan fotos de Ayangue, que es de costa: Byron puede querer una foto de Sierra propia). Quedan **8 ya publicadas** con Stellar/Hawkay (ids en la respuesta a Byron): retirarlas a mano en Instagram.
- Se dejaron los nombres en las pruebas y comentarios de `redes-respuestas` (detectan el reclamo de Hawkay; no se publican), en docs históricos y en `docs/maquetas`.

## §0.39 · 2026-11-07 — Sin Hawkay en todo lo público (LEER si vas a usar fotos de proyectos)

- **Por qué:** Hawkay Ecostays / Hawkay Glamping (Yambo, Tungurahua; @hawkay_yambo) reclamó que 321 usa sus fotos sin autorización.
  Byron: «quitamos Hawkay de todo». **Hawkay no es obra de 321 para mostrar: no se vuelve a usar ninguna foto, video, nombre ni enlace suyo.**
- **Sitio (`sitio_empresa`, publicado y borrador, una escritura):** `scripts/sitio/ajuste-2026-11-07-sin-hawkay.mjs`. Se quitó la tarjeta
  de proyecto «Hawkay Glamping» y se cambió cada foto: «Una cabina o un contenedor» → `hd/proyectos__cabina-ayangue__09.webp`;
  cierre «Tu proyecto empieza aquí.» → `le-paysage/terraza-noche.webp`; rol «Administración de propiedades» →
  `hd/pagina__byroncujano__propiedad-edificio.webp`; negocio «Cargotectura» → `hd/proyectos__cabina-chimborazo__09.webp`.
  Respaldo de la fila completa antes del cambio: `scripts/sitio/respaldos/sitio_empresa-ab213050-…-antes-sin-hawkay-*.json`.
- **Semilla:** `scripts/sitio/semilla.json` y `sql/093_sitio_empresa.sql` sin la tarjeta ni las fotos (una siembra nueva no la devuelve).
- **/cargotectura:** `glamping-yambo` fuera de `src/data/galeria-proyectos.json`; la foto final de la portada es el primer construido
  (Cabina Ayangue) y el video de la máscara el primer construido con video; la calculadora («ver uno parecido») manda Airbnb y glamping a La Aldea.
- **Archivos borrados:** `public/proyectos/glamping-yambo/` (5 fotos, 2 videos, 2 pósters) y `public/sitio/fotos/hd/proyectos__glamping-yambo__01.webp`.
- **Black Friday:** fotos `yambo/*` fuera de `fotos.json`; `campana.json` con fotos de Stellar Suite, Ayangue y La Aldea (el día del glamping
  ahora es La Aldea, Olón); `generar.py` sin la carpeta `yambo`; el reel (`reel/index.html`) sin los clips de Yambo. El reel ya renderizado el 3-nov
  los lleva: no se reutiliza. Las publicaciones programadas ya estaban canceladas (otra sesión).
- Quedan menciones solo en bitácoras e historia (docs, ajustes viejos del sitio que no se vuelven a correr) y en `lib/redes-respuestas.ts` (el caso del reclamo).

## §0.38 · 2026-11-03 — Aviso de la oferta de cargotectura (Black Friday) en el sitio

- `armarSitio` agrega antes de `</body>` un aviso negro fijo abajo (`lib/sitio/aviso-oferta.ts`) que lleva a /cargotectura#black-friday.
  Sale de la oferta del Catálogo 321 (`leerReserva().promo`); sin oferta no se pinta nada y se quita solo al vencer. La plantilla no se tocó.
  Detalle completo: `cargotectura.md` (2026-11-03).

## §0.37 · 2026-11-02 — Enlaces: cotiza.321 en Todo 321, menú y pie elegibles, legales en el pie (sesión «cotiza.321 y enlaces»)

- Campo nuevo `todo.enlaces[].menu` («También en el menú y el pie», casilla en el panel; se guarda solo marcado): el menú y el pie
  muestran hasta 6 marcados; sin ninguno, los 3 primeros (como antes). Pie: Privacidad · Términos.
- «Cotiza tu obra» (cotiza.321archlab.com) en el grupo «Construir con 321». Datos: `scripts/sitio/ajuste-2026-11-02c.mjs` (solo `todo`,
  borrador y publicado). Inventario completo de URL y lo que queda para Byron: `docs/handoff/comercial.md` (2026-11-02, cotiza.321).

## §0.37 · 2026-11-07 — Móvil: sin desborde horizontal y sin textos tapados

- **Causa del desborde:** el precio de «Estudio de mercado» (`white-space:nowrap`) ensanchaba la fila de Entregables a 669 px en un celular de 375 (la página se podía arrastrar de lado). Ahora el precio salta de línea y la columna es `minmax(0,1fr)`. Medido a 320/360/390/430 px: ancho del documento = ancho de la pantalla.
- **No poner `overflow-x` en `html`:** rompe el `position:sticky` de los textos de las escenas (el scroll pasa al `body`).
- **Cinta de Black Friday (`aviso-oferta.ts`):** en celular se salía de la pantalla («Ver oferta» cortado) y tapaba los textos de portada, escenas y pie. Ahora cabe (texto con puntos suspensivos), los textos de portada y escenas suben por encima y el `body` deja 72 px abajo.
- **Rótulos del despiece de Le Paysage:** en pantalla angosta se voltean y se mantienen dentro de la pantalla.
- La palabra gigante de la portada se desvanece 3× más rápido al salir en celular (ya no se encima con el índice).

## §0.36 · 2026-11-02 — Portada corta (3 escenas), precios por aranceles del CAE, testimonios, vista previa con logo, medición

- **Portada:** 3 escenas ≈ 15 s (antes 4 ≈ 26 s): «DESARROLLO INMOBILIARIO» (torre de lujo: losas que giran y se afinan, barandas de cristal, luz interior, terraza con piscina; 18 pisos, liviana) → «CARGOTECTURA» (modelo nuevo y detallado: dos contenedores de 40', uno volado, vidrio, piscina, terraza, escalera, techo verde y paneles) → «CONSTRUCCIÓN LLAVE EN MANO» que se transforma en «LE PAYSAGE». Se quitó Glamping (`hacerHotel`). Campo nuevo `portada.secuencia[].antes` (palabra gigante previa que se transforma al terminar el dibujo); `gigante` pasa de 20 a 40 letras. Pin 240vh, HOLD 1,4 s.
- **Precios (CAE, Reglamento Nacional de Aranceles, mínimos):** fiscalización 4 %, administración de construcción 5 %, avalúos 2 por mil. En el sitio: Avalúo «0,3 % del valor avaluado», Control de obra «5 % del costo de obra». **Estudio de mercado: el CAE no fija tarifa («de común acuerdo»); «0,5 % del valor del proyecto» es referencia propia, por confirmar con Byron.** Administración de propiedades queda sin precio (no es la del CAE).
- **Testimonios:** lista `equipo.testimonios` (nombre, qué hizo con 321, texto textual, foto). Sin testimonios, no aparece nada (regla C: nada inventado).
- **Al compartir el enlace:** `og.png` = logo 321 sobre crema (`public/sitio/og.png`).
- **Medición:** además de PageView y Contact (clic a WhatsApp), eventos personalizados `Seccion` (cada sección alcanzada) y `Destino` (cada enlace externo).
- Datos: `scripts/sitio/ajuste-2026-11-02b.mjs`.

## §0.35 · 2026-11-02 — Tanda de Byron: frases del 03, «Obra de verdad», nadie en oscuro, portada móvil, enlaces exactos, núcleo y portada propia

- **03:** frases nuevas en el orden del método («Primero, el terreno… Y seguimos contigo»).
- **Lo que nadie hace:** vuelve el fondo oscuro; fotos enteras en escritorio (sobre su propio fondo desenfocado) y a tarjeta llena en celular.
- **Portada en celular:** la cámara encuadra el cuerpo del edificio (`nucleo` por maqueta), no el lote completo.
- **04:** «Obra de verdad.» / «Obra real. Experiencia real. Cero fotos de stock.»
- **Enlaces exactos:** proyectos → `/cargotectura#carrusel` o `#modelos`; «Arma tu contenedor» → `#arma`; «Comprar o arrendar» → `/catalogo-publico`; cada negocio y servicio de la tarjeta Todo abre su propia fila. Esquema nuevo: `elige.opciones.url` y `todo.nucleo_texto`.
- **Desarrollo inmobiliario** es la tarjeta principal de «Todo lo que hacemos» (ancho completo, título grande, texto y 5 enlaces).
- **Portada sin réplicas:** `hacerCabina` y `hacerHotel` rehechos como diseños genéricos de 321 Cargotectura; secuencia Cargotectura → Glamping → Desarrollo (torre en concepto) → Le Paysage al final. Datos: `scripts/sitio/ajuste-2026-11-02.mjs`.
- No verificado: velocidad real de la animación ni el navegador de Byron.

## §0.34 · 2026-11-01 — «Obra que funciona»: las fotos pasan al ritmo del scroll

- Byron: «las fotos pasan muy rápido, no se ven algunas, bájale». Medido: las columnas recorrían 2.586 px mientras el scroll de la sección era de 450 px
  (5,7× más rápido; hasta 8× la columna veloz). Ahora el largo de `#cols` sale del recorrido real de las columnas (`ajustarCols`): 1 px de foto por
  1 px de scroll, también en celular. Costo: la sección pasa de 1.350 a ~3.490 px de alto en escritorio.

## §0.33 · 2026-11-01 — La torre se ve grande en la portada

- Byron: «la torre se ve muy pequeña en la pantalla 1». Causa: todas las maquetas se escalaban por el mismo criterio (alto ×1,05), que para una torre
  delgada la dejaba al 48 % del alto de la pantalla. Ahora las maquetas altas se escalan por su ancho y un alto menos exigente (`tAlto`: alto ×0,85;
  Le Paysage no cambia) y la cámara apunta al centro de la maqueta que se muestra (`x.enc.tg`), no siempre al de Le Paysage.
- En celular (vertical) el alejamiento de la cámara ahora depende del ancho de cada maqueta (`factorMovil`): Le Paysage es ancho, la torre es angosta.

## §0.32 · 2026-11-01 — Blindaje: el sitio ya no se queda en blanco al volver (LEER si tocas la escena 3D)

- **Reporte de Byron:** al entrar a un proyecto (Hawkay), cerrar la galería y volver al sitio, «deja de responder y carga todo en blanco».
  **No se pudo reproducir exacto** (visor del sitio y recuperación de la tarjeta de video probados en local); se cerraron los puntos frágiles:
  - Bucles de animación (`tick` y `loop`) con `try/catch`: un error suelto ya no los mata; 5 errores seguidos activan `body.sin3d`.
  - Plan B `body.sin3d`: si el navegador le quita el 3D (`webglcontextlost`) o falla, queda la foto de Le Paysage de fondo con todo el texto y
    la página sigue viva; si el 3D vuelve (`webglcontextrestored`) se retira solo.
  - Al volver a la pestaña (`visibilitychange`) o con «atrás» desde el caché (`pageshow` persistido): si el bucle murió o el contexto sigue perdido
    tras 3,5 s, la página se recarga sola (máximo 2 veces seguidas; contador en `sessionStorage`, se limpia a los 20 s).
  - El texto de la portada ya no espera al primer dibujo del 3D (`listo` por temporizador a 1,8 s).
  - **GPU más liviana:** resolución máxima 1,5× (antes 2×), sombra 1024 (antes 2048) y el cristal sin `transmission` (esa opción obliga a dibujar la
    escena dos veces por cuadro; ahora es transparencia simple).
- Si vuelve a pasar: pedir navegador y equipo, y revisar la consola (`sitio 3D` marca los errores del bucle).

## §0.31 · 2026-11-01 — La portada se fija y el scroll adelanta la secuencia (LEER si tocas la portada o la caché)

- **Falla real (Byron: «no veo, sigue Stellar y LP»):** la secuencia era solo de tiempo y la portada duraba ~130 px de scroll: al bajar un poco,
  Le Paysage se armaba de una y se saltaba Hawkay, la Torre y las mutaciones. Mis pruebas la dejaban correr sola y no lo vieron.
- **Ahora:** la portada es un tramo fijo (`--pin:360vh` en `#hero`; la cámara no se mueve ahí: `s` solo avanza pasado el tramo). La secuencia
  corre sola y el scroll la **adelanta** (hasta 6× más rápido; no la rebobina). Al terminar, el tramo fijo se acorta justo donde estás
  (`pinCerrado`), así nunca se baja por una portada quieta. Con «reducir movimiento» no hay tramo fijo. El pie de la portada pasó a `fixed`
  y se desvanece al salir; la palabra gigante también.
- **Caché:** el HTML del sitio tenía `s-maxage=300, stale-while-revalidate=3600`: tras publicar, un visitante podía ver la versión vieja hasta una
  hora. Ahora `s-maxage=60, stale-while-revalidate=120`.
- Probado en local simulando scroll (rápido, a medio camino, sin tocar nada): sin errores, sin scroll muerto.

## §0.30 · 2026-11-01 — Mutación real entre objetos, órbita completa de Le Paysage y Todo 321 con tarjetas (LEER si tocas la escena 3D)

- **Mutación (Byron: «no se ve nada de mutación ni cambio entre objetos»):** antes un objeto salía y otro entraba. Ahora los proyectos son el
  mismo material: **7.000 puntos de tinta** se reparten por la superficie de cada maqueta (`muestrear`, según el área de cada triángulo) y fluyen
  de una forma a la siguiente (`nube`, shader con ola que sube por altura, arco y giro). Línea de tiempo por proyecto (`FLOW 1,8 s` los puntos
  toman su forma · `DRAW 2,6 s` se dibuja y sube el sólido · `HOLD 1,2 s` · `DISS 1 s` se deshace en puntos y muta al siguiente). El primero
  se forma desde polvo disperso. La secuencia pasa una vez y termina en Le Paysage, que se queda.
- **Escenario común:** todas las maquetas se escalan para verse del mismo tamaño en cámara (`aEscena`; la de referencia es Le Paysage, escala 1)
  y apoyan su base en el mismo piso (y = −2). Las cotas muestran las medidas reales, no las escaladas. Las sombras ya respetan el plano de corte
  (`clipShadows`): antes la sombra aparecía completa antes de que subiera el sólido.
- **Órbita (Byron: «quiero que se vea Le Paysage completo»):** la cámara va en coordenadas polares y gira siempre en el mismo sentido:
  frente-izquierda → costado izquierdo (despiece) → atrás («Dale la vuelta») → costado derecho (noche) → frente-derecha encendido → de frente
  (el plano). Apunta al cuerpo del edificio (x≈−5), no al centro del lote: la rampa de 40 m lo arrastraba y el edificio quedaba chico.
- **Todo lo que hacemos:** vuelven las tarjetas de colores (Desarrollo inmobiliario, Cargotectura, negocios, servicios, Comprar o arrendar) y la
  sección sube: va entre Servicios y Hablemos (capítulo 6). El pie con el directorio desapareció (el cierre 3·2·1 no se tocó).
- **Depuración:** el navegador de pruebas sin tarjeta de video va a ~1 cuadro/s; se probó saltando el reloj de la secuencia con un gancho temporal
  que ya no está. Scripts: `ajuste-2026-11-01c.mjs` (orden de las tarjetas).

## §0.29 · 2026-11-01 — El sitio en 7 capítulos con un hilo (LEER si tocas la estructura, los capítulos o Todo 321)

- **Por qué (Byron: «siento desorden, no cuenta una historia»):** eran 11 capítulos en lenguajes distintos, tres finales seguidos y Le Paysage
  repetido 4 veces. Ahora la historia es: **1** Portada → **2** Del plano a la obra → **3** Cómo lo hacemos (método + negocios) →
  **4** Lo que ya hicimos (proyectos + obra real) → **5** Quiénes (Byron y los roles) → **6** Servicios (con precio) → **7** Hablemos
  («¿Qué quieres hacer?» + el cierre 3·2·1, que **no se tocó**: Byron «muy bien, no cambies nada»). **Todo 321 ya no es capítulo: es el pie.**
- **El hilo:** una línea de cota (`.hilo`) se dibuja al abrir cada capítulo (3–7) y lleva su número; tres tonos: crema (contar), azul plano
  con retícula (lo técnico: plano y servicios) y oscuro (probar y cerrar). El botón «Hablemos» ya no cambia de color con cada fondo (píldora
  oscura fija); el «321» de la izquierda es el único que se invierte con el fondo.
- **Datos:** `GRUPOS` en `pagina.ts` define qué secciones forman cada capítulo (la numeración sale de ahí). El panel conserva su lista de 11
  capítulos para editar rótulos y titulares. Nuevo en Equipo: `lider_nombre`, `lider_cargo`, `lider_foto` (Byron, retrato de su página).
- **Proyectos:** mismos nombres que Cargotectura (Stellar Suite, Hawkay Glamping…) y sin Le Paysage (ya protagoniza la portada). **Obra real**
  = fotos de obra en proceso (excavación, varillas, encofrado…), no espacios terminados.
- **Todo 321:** «Preventas en planos» y «Avance de obra» ya no mandan a Cargotectura (no tienen página): abren WhatsApp con el tema.
- **Arreglos de celular que venían de antes:** la tarjeta abierta de Negocios medía 100 px (la regla de escritorio le ganaba a la de celular);
  el nombre del capítulo en el índice se partía en dos líneas y se cortaba.
- Largo del recorrido: de ~25.300 px a ~22.400 px (−12 %). La mayor parte son las animaciones que Byron pidió conservar (portada, plano y 3·2·1).
- Script de datos: `scripts/sitio/ajuste-2026-11-01b.mjs`.

## §0.28 · 2026-11-01 — Portada con 4 proyectos, 01→02 del modelo al plano, mapa de enlaces (LEER si tocas la escena 3D o Todo 321)

- **Portada (Byron):** ya no es solo Le Paysage. Secuencia en orden: Le Paysage → Stellar Suite (contenedor) → Hawkay Glamping (suites
  en contenedor apiladas = hotel) → torre tope de gama **marcada «en concepto»** (321 no la ha construido; no se presenta como obra).
  Cada proyecto se dibuja en trazos de abajo arriba, sube el sólido detrás de un plano de corte, muestra sus cotas (medidas del propio
  modelo) sobre una retícula de dibujo, y se desarma para dar paso al siguiente; el nombre gigante y la frase cambian. Al bajar, Le Paysage
  queda para el recorrido. Dato: `portada.secuencia` (panel → Portada → «Proyectos de la portada»; modelos: paysage, cabina, hotel, torre).
  Cabina, hotel y torre se modelan en código (`hacerCabina/hacerHotel/hacerTorre` en la plantilla).
- **Orden (Byron, 1-nov): Stellar Suite → Hawkay → Torre → Le Paysage.** La secuencia pasa una sola vez y se queda en Le Paysage armado
  (no vuelve a empezar), para no romper el recorrido ni el paso a 02. La portada abre con los textos del primer proyecto.
- **01→02 (Byron: «parece barato»):** sin destellos ni cortes. La cámara cierra el lente (dolly zoom) hasta quedar de frente; Le Paysage se
  vuelve azul plano y sus aristas quedan en blanco: el modelo ES su elevación. La sección 02 es transparente sobre el 3D y la foto de la obra
  entra por el corte. Si el panel tiene la elevación SVG de Revit, se usa esa.
- **03:** espacios entre palabras en las frases que se deslizan (un espacio dentro de un bloque en línea no ocupa lugar: va como espacio duro).
- **04:** sin giro: al pasar el cursor el fondo pasa del naranja a la foto (con velo) y el texto se queda.
- **Fotos:** 11 fotos reales de Le Paysage (`scripts/sitio/fotos-le-paysage.py`, de «FOTOS FINALES»; las de «AGOSTO 2025» no: son
  departamentos habitados) en `public/sitio/fotos/le-paysage/`. Cada sección usa una distinta; 6 se suman a «Obra real».
- **Regla de marcas (docs/43-marcas.md, 31-oct): 321 nunca cursos ni IA.** Salieron del sitio la tarjeta iAcademy y el grupo «IA en todo el
  proceso» del equipo (titular: «Cuerpo técnico y operativo.»).
- **Todo 321:** + costos de contenedores y calculadora de rentabilidad; las landings publicadas se suman solas («En venta ahora»).
- **Mapa de enlaces en el CRM:** Marketing → Sitio web → «Mapa de enlaces» (`lib/sitio/mapa.ts`, `Mapa.tsx`, `/api/sitio?mapa=1`): las
  21 páginas/destinos públicos por marca, columnas entrada → páginas → dónde termina, líneas entre ellos, árbol con lo publicado hoy y
  lecturas (páginas sueltas, sin Pixel, a dónde no lleva el sitio, sin vuelta al sitio). Prueba: `scripts/sitio/prueba-mapa.mts` 5/5.
- **Aprendido:** `overflow-anchor:none` en la página; el navegador de pruebas sin tarjeta de video dibuja a ~1 cuadro/s (el reloj de la
  portada usa tiempo real); los scripts de Playwright guardan rutas relativas en la carpeta principal: usar rutas absolutas.
- **Sin precio todavía (falta la cifra de Byron):** Avalúo con informe, Estudio de mercado, Control de obra, Administración de propiedades.

## §0.27 · 2026-10-31 — Primera pulida en vivo (LEER si tocas la entrada, Negocios o Entregables)

- **Entrada 3D:** la última toma ya no se mete contra la fachada (se veía «página blanca»): cierra con el edificio entero encendido de noche,
  visto desde arriba; el paso a 02 es un fundido corto al azul del plano (antes blanco).
- **03:** todas las frases que se deslizan reaccionan al cursor (las cursivas crecen y suben: su letra no tiene ejes variables).
  Texto nuevo del método (Byron): «Proyectos llave en mano y desarrollo inmobiliario. Nuestro método propio: primero vendemos, después
  construimos.» Lo que va después de «:» sale en color.
- **04 Negocios: 6 tarjetas** (Byron): Desarrollo inmobiliario = terrenos en aportación + fondos e inversionistas; Consultoría para tu
  proyecto = consultorías + construcción por encargo (lo que incluía cada una, junto). Al pasar el cursor la tarjeta se abre y gira a su foto;
  tocarla vuelve al texto con su botón. Script: `scripts/sitio/ajuste-2026-10-31b.mjs`.
- **08 Entregables: precio desde el catálogo** (`catalogo_aiuda.precio_unitario`, campo «Producto del catálogo» en el panel; regla E):
  Consulta de tu lote = INFORME_LOTE $65, Factibilidad = FACTIBILIDAD $59. **Sin precio todavía:** Avalúo con informe, Estudio de mercado,
  Control de obra, Administración de propiedades (no hay precio en ningún lado; Byron pidió «nada menos de $25»: falta su cifra).
- El worktree ya tiene sus propios `node_modules` (antes era un enlace a los de la carpeta principal; otra sesión estaba reinstalando `sharp` ahí).

## §0.26 · 2026-10-31 — SITIO PUBLICADO (LEER antes de tocar el sitio)

- Byron: «publícalo, de aquí en adelante lo vamos puliendo». Publicado el 31-oct con `scripts/sitio/publicar.mts` (misma limpieza que el
  botón «Publicar»). En vivo: `crm.321archlab.com/sitio` (indexa, Pixel activo, canónica /sitio). Verificado con curl: 200, sin campos vacíos.
- **Desde ahora lo publicado es lo que ve la gente:** cambios de diseño (plantilla) salen al subir a `main`; cambios de contenido, al publicar
  desde el panel. Vercel guarda la página unos 5 minutos en caché.
- **Dominio conectado (31-oct):** Byron agregó 321archlab.com y www en Vercel; en QUIC.cloud apagó el CDN (Bypass CDN), borró el A viejo (23.111.178.102) y puso www en CNAME a Vercel. 321archlab.com → 308 → **www.321archlab.com** (principal; canónica www). Verificado con curl: 200, Pixel, modelo y fotos. No se tocaron mail/MX ni arq.
- Pendiente de Byron: fotos reales de Le Paysage (3.354 en su carpeta). Opcional: academy.321archlab.com pide en Vercel pasar de 76.76.21.21 a la IP nueva (la vieja sigue funcionando).

## §0.25 · 2026-10-31 — Fase 1: sitio real en /sitio y Le Paysage real desde Revit (LEER si tocas el sitio público)

- **Le Paysage real (Byron mandó el FBX de Revit, `LP-3DView-{3D}.fbx`):** `scripts/sitio/modelo-3d.mjs` lo convierte en
  `public/sitio/3d/le-paysage.bin` (0,56 MB gzip, ~99 mil triángulos). Revit no exporta materiales: se dan por el nombre de cada
  familia (hormigón, vidrio, esmerilado, madera, corten, negro, blanco, césped, «luz» = cielos rasos que brillan de noche); el mobiliario
  interior se quita. Agrupado por nivel (base, p1–p3, techo) para el despiece; girado para que la fachada de vidrio mire a la cámara;
  la calle en y = 0. Para cambiar el modelo: `node scripts/sitio/modelo-3d.mjs <archivo.fbx>`.
- **Sitio real:** `src/app/sitio/route.ts` → `crm.321archlab.com/sitio`. Plantilla = el diseño de la maqueta en
  `src/lib/sitio/plantilla.html` (**desde ahora es la fuente del diseño**; `docs/maquetas/paysage.html` queda como historia).
  `src/lib/sitio/pagina.ts` la llena: textos escritos en el HTML (Google los lee), listas como datos. Capítulos ocultos se saltan y la
  numeración se corre. Sin publicar muestra «Muy pronto». Pixel (LANDINGS_PIXEL_ID o META_PIXEL_ID) solo en lo publicado; cada clic a
  WhatsApp manda `Contact`.
- **Vista previa:** el panel tiene «Ver borrador» → `/sitio?vp=<pase firmado, 24 h>`; sin indexar y sin Pixel. «Ver sitio» cuando está publicado.
- **Esquema:** portada.foto_real, portada.elevacion, portada.modelo_3d y el apartado nuevo «Obra real» (fotos). `scripts/sitio/ajuste-2026-10-31.mjs`
  los llenó en el borrador, más la foto de cada rol, los textos v8 de Entregables y Todo 321 y /proyectos → /cargotectura (sin publicar).
- **Dominio 321archlab.com:** hoy apunta a un hosting suspendido (cPanel, 216.238.104.48). `next.config.ts` ya reescribe `/` de
  321archlab.com y www a `/sitio` (variable `SITIO_DOMINIO`). **Falta (Byron):** agregar el dominio en Vercel y cambiar el DNS; y pulsar «Publicar».
- **Probado en local** con el borrador real (servidor del worktree en el puerto 3323; el de launch.json corre en la carpeta principal, no
  sirve para el worktree): todas las listas, 11 capítulos, celular sin desplazamiento lateral.

## §0.24 · 2026-10-30 (noche) — Maqueta v8 y fotos en HD (LEER si tocas fotos del sitio o la maqueta)

- **v8 de `paysage.html`** (revisión de Byron): solo servicios inmobiliarios, desarrollo y cargotectura de lujo (nada de tecnología ni IA);
  tarjetas que giran en «Lo que nadie hace» (color al frente, foto coherente atrás); vuelve el efecto del cursor; entregables = 6
  inmobiliarios; Todo 321 con fondos de color, «Desarrollo inmobiliario» e **iAcademy**. Detalle: doc 40 «v8».
- **Fotos HD:** 18 fotos ampliadas x4 con Real-ESRGAN local en `public/sitio/fotos/hd/` (`scripts/sitio/upscale.py`, ~5 min c/u en CPU,
  modelo ONNX fuera del repo: `imgdesignart/realesrgan-x4-onnx`). La maqueta prueba banco → HD → original.
  `scripts/sitio/fotos-hd.mjs` cambia en el **borrador** del CRM cada foto con versión HD ya desplegada (no publica).
  Comparación: `docs/capturas/hd-antes-despues.jpg`. Una foto que ya venía borrosa (Gas Plaza 02) mejora poco: pedir foto real.
- **Pendiente de Byron:** cifras de la landing Flipping, export de Revit, fotos reales del banco y la decisión de «Publicar».

## §0.23 · 2026-10-30 — Sitio web de 321: maquetas + panel en el CRM (LEER si tocas el sitio, sus landings o «Sitio web»)

- Detalle completo: [`40-sitio-web-321.md`](40-sitio-web-321.md) (todo el recorrido de diseño y las decisiones de Byron, §7–§10 y lo de abajo).
- **Rama `sitio-321-panel`** (worktree `.claude/worktrees/sitio-321-panel`, para no cruzarse con la sesión de reels que trabaja en
  `C:\dev\crm-321`). **SQL 093 pegado por Byron (30-oct); rama unida a `main` el 30-oct** (ver verificación en producción abajo).
- **Maquetas aprobadas como dirección** (HTML sueltos, no producción): `docs/maquetas/paysage.html` (sitio: entrada 3D de Le Paysage
  + 11 capítulos) y `docs/maquetas/flipping.html` (landing modelo de un negocio). Servir con `python -m http.server` desde la raíz del repo.
  Descartadas (no volver): `quito-viva.html` («parece videojuego»), `galeria.html`, `cabina.html`, `direcciones-sitio-321.html`.
- **Banco de fotos:** `public/sitio/fotos/` + `LEEME.md` (qué foto va en cada carpeta). Las maquetas usan la del banco si existe.
- **Panel (fase 0):** CRM → Marketing → **Sitio web** (`/marketing/sitio-web`, solo admin/superadmin), API `/api/sitio`,
  esquema único en `lib/sitio/esquema.ts` (el panel dibuja y el servidor limpia con la misma lista), lecturas en `lib/lecturas-sitio.ts`,
  3 términos nuevos en el glosario. Borrador → «Publicar» (lo publicado solo cambia con ese botón). **SQL 093** (`sql/093_sitio_empresa.sql`)
  crea `sitio_empresa` y siembra el borrador de 321 con el contenido de la maqueta. Pegado: 1 fila (321), 8 negocios, sin publicar; la llave pública recibe 401.
- Verificado: `tsc` y `next build` limpios; `scripts/sitio/prueba-esquema.mts` 7/7 (la semilla pasa la limpieza sin perder nada,
  descarta lo ajeno, rechaza enlaces no https, «qué falta» cuenta bien); en el navegador con sesión temporal (borrada): sin SQL muestra
  «Falta pegar el SQL 093»; con datos simulados, las 12 pestañas se dibujan y «Guardar» manda el cambio. **No verificado:** guardar y
  publicar contra la tabla real.
- **En producción (30-oct, `main`):** `scripts/sitio/prueba-produccion.mjs` **9/9** sin navegador (401 sin sesión, GET con los 8
  negocios, «qué falta», guardar sin perder nada y sin publicar, firma y subida real de foto, foto visible, rechaza no-imagen); usuario
  temporal y foto de prueba borrados. **Sin probar a propósito:** «Publicar» (cambia lo público; lo decide Byron).
  La carpeta principal `C:\dev\crm-321` (sesión de reels) quedó detrás de `main`: debe hacer `git pull` antes de su próximo commit.
- **Reglas de Byron (memoria):** lujo pero cercano, nunca videojuego; el sitio es **solo 321** (Academy solo con cursos inmobiliarios);
  321 es **desarrolladora** (también construye por encargo; el método «primero vendemos, después construimos» es para proyectos propios);
  Cargotectura → `crm.321archlab.com/proyectos`; flipping/split son **servicios** para el inversionista, terrenos **en aportación**;
  corretaje exclusivo 5 % en todos los portales (Plusvalía). Ninguna cifra inventada: honorarios, plazos e inversión mínima los pone Byron.
- **Siguientes pasos:** (1) Byron pega el 093 y revisa el panel; (2) fase 1: el sitio público en `src/app/sitio` leyendo lo publicado
  (rewrite de host de `321archlab.com`), con la maqueta como diseño; (3) una landing por negocio con la plantilla de flipping;
  (4) modelo de Revit (FBX/glTF/IFC) para el 3D y la elevación SVG para «Del plano a la obra».

