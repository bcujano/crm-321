# HANDOFF · Anuncios AiUDA (subsesión de la sesión de anuncios)

> Área: pauta de Meta de **AiUDA** (@aiuda.ia). No toca 321 ni la marca personal de Byron (otras subsesiones), ni la medición
> (ctwa_clid y etapas a Meta por CAPI: sesión madre), ni el agente ni el seguimiento de AiUDA (sesión «AiUDA: seguimiento, agente y citas»).
> Regla: nada se activa, gasta, publica ni se envía sin el «dale» de Byron.

## 2026-12-11 · NUEVA PAUTA: aiuda. INMO (suscripciones del CRM) — armar EN PAUSA
Byron (a la sesión de suscripciones): «empecemos con la publicidad para este sistema en Meta Ads y ya empezar a generar dólares». **Plan completo: `docs/53-publicidad-aiuda-inmo.md`** (embudo, eventos, estructura, 4 ángulos con textos, presupuesto propuesto y reglas de decisión).
- Qué hace esta sesión (ADS AiUDA): armar la campaña **en pausa** con los conjuntos A y B y los textos de la sección 3, con destino `/sistema?utm_source=meta&utm_medium=paid&utm_campaign=inmo-registro-dic&utm_content=<angulo>`. Optimizar por `CompleteRegistration`. **No encender sin el «dale» de Byron** (él decide Pixel/cuenta, presupuesto y creativos).
- La medición ya está construida en el CRM: Pixel en `/sistema`, `/registro`, `/demo` (`INMO_PIXEL_ID` o el de AiUDA), eventos `ViewContent`, `Lead`, `CompleteRegistration`, `InitiateCheckout` y `Purchase` por la API de Conversiones con `event_id` compartido. Falta pegar `sql/127`. Dirección → Planes → Resumen muestra el dinero por campaña.
- Los videos de los anuncios se graban de pantalla en `/demo` (todo ficticio).

## 2026-11-23 · Pauta de diciembre con R-ZV8U PUBLICADA y con la campaña EN PAUSA — ADS la enciende
Orden de la sesión madre (`anuncios.md` §«Órdenes del plan estratégico (2026-11-23)», punto 2); Byron aprobó la decisión 26 vía dirección.
**Corrección de la noche del 23-nov:** al publicar el borrador, el conjunto original quedó con inicio 23-nov 22:27 y sin fin (las fechas
estaban solo en la campaña y Meta no las pasó al conjunto). ADS pausó la campaña con $0 gastados. Meta no deja cambiar el inicio de un
conjunto que ya «empezó» (error 1487057), así que: se descartó la edición en borrador que quedó colgada, se creó un conjunto nuevo con las
fechas puestas y el mismo anuncio, y el conjunto y el anuncio viejos quedaron en pausa (nunca entregaron: $0, 0 impresiones).
Leído EN VIVO (no en borrador) después de publicar:
| Qué | Identificador | Estado en vivo |
|---|---|---|
| Campaña | `120249355312670186` | **PAUSED** · $3/día de campaña · la enciende ADS, no esta sesión |
| Conjunto nuevo | `120249355939750186` | ACTIVE (en revisión) · inicio **2026-12-01 00:00 Ecuador** · fin **2026-12-08 00:00 Ecuador** (Meta lo muestra en -0600: 30-nov 23:00 y 7-dic 23:00) · Ecuador 25-65 · Advantage+ · CONVERSATIONS a WhatsApp de la página `835033990167463` |
| Anuncio nuevo | `120249355939880186` | ACTIVE (en revisión) · mismo creativo `1105768945758810` (mismo video, texto y DIAGNOSTICO) |
| Conjunto viejo | `120249355314960186` | PAUSED · inicio 23-nov sin fin · no volver a encender |
| Anuncio viejo | `120249355316430186` | PAUSED |
- Un solo conjunto activo en la campaña; no queda ninguna edición en borrador. Con la campaña encendida, no gasta nada antes del 1-dic.
- Video `40613503174930312` (58,3 s) · portada `918ecf7211e5e935c6e7ffb6207c508a` · IG `17841412271290888` · mejoras automáticas apagadas.
- **El reel se recortó para la pauta.** El original termina con «Comenta SISTEMA y te ayudo a armar el tuyo» en voz y en pantalla
  (55,8–59,0 s), y SISTEMA es de Byron en la matriz. Se cortó justo después de «El negocio lo pones tú» y pasa directo al logo de AiUDA;
  el resto es idéntico. Archivo: `ai-generated-ads/anuncios/aiuda/pauta-dic/r-zv8u/rzv8u-pauta.mp4` (y `portada.jpg`). La pieza orgánica
  (`a453d590`, publicada el 21-nov) no se tocó.
- **Texto:** el mismo del reel publicado, con el cierre cambiado: «Escríbenos DIAGNOSTICO por WhatsApp y te hacemos gratis el diagnóstico
  de tu negocio con IA.» Titular: «Diagnóstico gratis de tu negocio con IA». DIAGNOSTICO ya está en el agente de AiUDA (regalo
  `/byroncujano/diagnostico-online`), así que quien escriba recibe el diagnóstico.
- No se pudo transcribir la voz (OpenAI sin crédito): el punto de corte se midió con los subtítulos del video y el volumen del audio.

## 2026-11-10 · Venta rápida (pack de 5 reels $9,99 y ebook $2,99) EN PAUSA en Meta — LEER antes de encender AiUDA
Byron (vía sesión madre): «algo de venta rápida para no perder flujo de caja». Todo en `scripts/anuncios/aiuda-2026-11/venta-rapida/`
(`venta-rapida.json` = recomendación, referentes de la Ads Library, 4 creativos con texto, palabra e ID de Meta).
- **Qué se vende y por qué:** lo único de AiUDA con ticket bajo, precio de promoción real (`catalogo_aiuda.precio_promo`) y cobro hoy:
  PACK_REELS_5 $9,99 (normal $50) en `/byroncujano/pack-reels-5` y EBOOK_N2 $2,99 (normal $9) en `/byroncujano/ebook-n2`. Sin ventas
  previas en el CRM (pagina_compras, academy_pagos y cobros vacíos salvo una prueba de $1).
- **Meta:** conjunto nuevo `120249139666840186` dentro de la campaña de arranque (CBO $1,50), PAUSED, a WhatsApp. Anuncios PAUSED:
  vr1 tachado REELS `120249139685500186` · vr2 cuenta REELS `120249139687040186` · vr3 ebook EBOOK `120249139688690186` ·
  vr4 panadería REELS `120249139690830186`. Imágenes en `ai-generated-ads/anuncios/aiuda/venta-rapida/`.
- **Falta para encender:** el «dale» de Byron y su sí o no a «Hasta el 27 de noviembre» (hoy la promoción no vence en el sistema).
  Las palabras ya están en el agente (sesión «AiUDA: seguimiento, agente y citas», main 3302381, comprobado en la base): REELS y EBOOK
  (tipo producto, `pago: true`, mandan el enlace de pago con el precio leído en vivo del catálogo), FICHAS (curso), DIBUJOS y
  COTIZADOR (regalo). 14 palabras en total.
- `subir_storage.py` sube archivos al Storage público sin pisar (para Meta y la cola de publicaciones).

## 2026-11-10 · Las 26 piezas de anuncios de AiUDA están en el CRM, por aprobar y SIN fecha
Byron: «todo lo que creamos para anuncios quiero que se vea en mi sistema y se programe para publicar». `cargar_cola.py` (simulacro sin
`--cargar`) metió en `publicaciones_programadas` 26 filas nuevas de @aiuda.ia (`parametros.fuente = anuncios-aiuda`, etiqueta `ads`):
ola 1 (9 imágenes, a2 con el rótulo corregido), ola 2 (4 fotos, 3 reels con voz, 3 carruseles), ola 3 (3 reels) y venta rápida (4).
- Se ven en **Marketing IA → Por aprobar** (filtro de cuenta AiUDA, chip «Ads»). Estado `por_aprobar`, `requiere_aprobacion`: nada sale solo.
- **Sin fecha:** la columna no admite vacío; llevan 2099-01-01 y `parametros.sin_fecha = true` (fuera del horizonte de la producción
  continua: no le quitan turnos). La fecha real se pone al publicar desde el panel; la confirma Byron («máximo hasta el 11 de noviembre»).
- Sin duplicar: `parametros.codigo_pieza` = id del anuncio; repetir el script no vuelve a cargar. No se tocó ninguna fila existente.
- Al publicar, el panel exige elegir el entregable de la palabra (regla del 26-oct).
- Archivos en `ai-generated-ads/anuncios/aiuda/<ola>/<id>/`.

## 2026-11-10 · Regalos nuevos alojados: DIBUJOS y COTIZADOR
En `academy-medios/regalos/descargas/aiuda/` (`dibujos-aiuda.zip`, `cotizador-aiuda.xlsx`) y registrados en `regalos_biblioteca`
(tipo descarga, etiquetas `palabra:DIBUJOS` / `palabra:COTIZADOR`): el mismo lugar que los demás regalos. Palabras FICHAS, DIBUJOS,
COTIZADOR pedidas a la sesión del agente.

## 2026-11-09 (noche, v3) · Fuera «ejemplo», «de prueba» y similares de pantalla y voz (regla de Byron)
Regla: nunca «ejemplo», «ilustrativo», «hipotético», «supuesto» ni «de prueba» en pantalla ni en la voz; datos genéricos sin rótulo,
sin personas reales ni cifras que parezcan dato. Limpiado: f1, c1 (lámina 3), r1-visto, r3-noche, o3-r1 (queda «Tiempo medido…»),
o3-r2, o3-r3 («Producto», «Cliente», mensaje «Hola, te envío…»), `cotizador.xlsx` del regalo, `COMO-PEDIRLO.md` y el texto del anuncio
aiu3-r1. Reels re-renderizados (`audio/rerender.mjs`, check en verde) y re-mezclados con la voz ya guardada (sin gastar cuota).
**Ola 1 · a2-chat-nocturno:** versión corregida en `a2-chat-nocturno-corregido.html` / `png/a2-chat-nocturno-corregido.png`. NO se
cambió en Meta: se cambia con el «dale» de Byron.

## 2026-11-09 (noche, v2) · Voz rehecha con Gemini «Leda», sonidos reales, sin música; c3 sin «ejemplo ilustrativo»
Byron: «la voz está horrible, robótica». La voz OpenAI «coral» quedó descartada.
- **Voz:** Gemini `gemini-2.5-flash-preview-tts`, voz **Leda**, una sola toma por reel, sin acelerar, con `sanear()`. Se eligió entre
  Kore, Aoede y Leda (`audio/muestra_voces.py` + `audio/comparar_voces.py`; las 3 muestras están en la carpeta compartida de las
  sesiones). Aoede se equivocó de palabras; Kore dijo bien pero lenta (14,3 s); Leda dijo exacto y cabe. Gemini solamente: si no da voz,
  el script para (nunca cae a OpenAI ni a la voz local). La llave 1 dio 429 y entró la 2; no apareció «PerDay».
- **Sonidos:** grabaciones reales con licencia de `~/estudio-sonidos` (Sonniss GDC royalty-free, Kenney CC0). Reloj antiguo real en los
  cronómetros. Nada de `musica()` ni `sfx()` por código.
- **Música: NO hay.** La Biblioteca (`estudio_biblioteca`, tipo sonido, etiqueta `musica-licencia`) tiene 0 pistas y el banco local solo
  tiene efectos. Cuando Byron suba pistas, se ponen en `MUSICA` de `poner_audio.py` y se vuelve a correr (la voz no se vuelve a pedir).
- r3-noche y o3-r1 se alargaron 1,4 s y 1,2 s (último cuadro congelado). Las 6 voces se transcribieron bien (`audio/comprobacion.json`).
- **Carrusel c3, lámina 3:** sin el rótulo «ejemplo ilustrativo» y sin cifras de una casa que no existe; lámina 4 dice «datos».

## 2026-11-09 (noche) · Los 6 reels de AiUDA ya tienen audio
Byron: «está sin audio». `scripts/anuncios/aiuda-2026-11/audio/poner_audio.py` les pone voz, música y sonidos sin tocar la imagen
(los MP4 se reemplazaron con el mismo nombre). Voz OpenAI **«coral»** (AiUDA no es la voz de Byron; Gemini sin cuota y la voz local
es de la sesión de Byron), `pronunciar()` + `sanear()`, música del motor que baja cuando habla, tic del reloj y golpe final en los de
cronómetro. Guiones cortos para que la voz quepa sin acelerarla (solo r1 +0,9 s congelando el último cuadro). Cada voz se transcribió
para comprobarla (`audio/comprobacion.json`): «iAgente» se escribe «i agente» para que no lo diga en inglés.

## 2026-11-09 (tarde) · Ola 3: 3 reels que recrean los virales de los guardados — SIN subir a Meta
Todo en `scripts/anuncios/aiuda-2026-11/ola3/` (`ola3.json` = ficha con referente, enlace, cifra y qué revisar).
- **Sin demostraciones inventadas.** Los virales muestran una IA manejando Revit o AutoCAD; aquí se hizo una demostración REAL:
  `demo/plano.mjs` define un departamento de ejemplo (70 m²) y saca el DXF (abre en AutoCAD), la planta, la axonometría, el corte y las
  sombras; `demo-excel/cotizador.py` arma un cotizador en Excel con fórmulas. **Los cronómetros son tiempos medidos** (1:43 y 0:39, con
  `inicio.txt`/`fin.txt`).
- Reels (`reels/mp4/`): **o3-r1-cronometro** (lalo.construye + the.invest.room, palabra DIBUJOS), **o3-r2-dxf** (matisenese, DIBUJOS),
  **o3-r3-excel** (lalo.construye + viajatech, COTIZADOR). Mudos, 15 s, `check` en verde.
- **Regalos nuevos sin publicar** en `ola3/regalos/` (DXF + dibujos + instrucciones; cotizador.xlsx). Falta decidir dónde se alojan y
  agregar DIBUJOS y COTIZADOR (y FICHAS de la ola 2) al agente de AiUDA (`academy_config · aiuda_palabras_anuncio`).

## 2026-11-09 · Ola 2: 10 creativos nuevos, SIN subir a Meta — LEER antes de crear anuncios nuevos de AiUDA
Orden de Byron vía sesión madre: «dame más sin borrar las que ya existen… fotos, realismo, reels, carruseles… busca en la Ads Library».
Todo en `scripts/anuncios/aiuda-2026-11/ola2/` (`ola2.json` = ficha de cada uno con referente, texto, palabra y qué revisar; hoja `png/hoja-ola2.png`).
- **4 fotos realistas** (`png/f1…f4`): OpenAI gpt-image-2 (Gemini de postpro da 429 «free tier, limit 0», la otra llave es inválida;
  Higgsfield con 0 créditos). Texto encima con HTML; `node dibujar.mjs` las dibuja con el Chrome del equipo.
- **3 reels HyperFrames** (`reels/mp4/r1…r3`, 14–15 s, 1080×1920, `check` en verde, **mudos**: voz y música las pondría el Estudio).
- **3 carruseles** (`png/c1…c3`, 5–6 láminas 4:5) con las reglas de la fábrica (doc 42), dibujados aquí, no en la cola del estudio.
- Palabras: 2AM, FICHAS, SINEXCEL, DIAGNOSTICO, MENSAJES, KIT, IAGENTE, ASISTENTE, TEST, FICHAS. **FICHAS es nueva** (curso publicado
  «Fichas y descripciones que venden»): falta agregarla a `academy_config · aiuda_palabras_anuncio` (sesión de seguimiento de AiUDA).
  Ningún creativo nuevo usa PLANO (regala lo mismo que TEST).
- **Ads Library**: 10 referentes con enlace en `ola2.json`. La herramienta solo devuelve anuncios iniciados del 7 al 9-nov: «> 30 días» no
  se pudo comprobar; se usó como señal el número de versiones activas y los relanzamientos (Conekta, Punto Digital, Inmobiliaria Airbnb).
- Los 9 de la ola 1 siguen igual (en pausa). La ola 2 no está en el Administrador de anuncios: Byron la ve primero en la página única de creativos.

## 2026-11-08 (noche) · Campaña de arranque creada EN PAUSA — LEER antes de tocar la pauta de AiUDA
Encargo de la sesión madre: techo de arranque $6/día entre las tres marcas (321 $3, Byron $1,50, **AiUDA $1,50**); una campaña,
un conjunto, todos los creativos, a conversaciones de WhatsApp; nada de Black Friday (solo 321).
- **Campaña** `120249118803950186` «AiUDA · WhatsApp · arranque · nov-2026» · OUTCOME_ENGAGEMENT · CBO **$1,50/día** · PAUSED.
- **Conjunto** `120249118804350186` «AiUDA · Ecuador 25-65 · Advantage+ · WhatsApp» · CONVERSATIONS · destino WhatsApp · página
  `835033990167463` · PAUSED. **Meta aceptó la página** aunque aún no sale en la lista de páginas de la cuenta.
- **9 anuncios** (PAUSED), cada uno con IG @aiuda.ia, botón WhatsApp y **mensaje precargado con su palabra** (`page_welcome_message`
  autofill): a1 DIAGNOSTICO `120249118805610186` · a2 2AM `120249118806760186` · a3 MENSAJES `120249118807250186` ·
  a4 ASISTENTE `120249118807660186` · a5 IAGENTE `120249118807830186` · a6 TEST `120249118809180186` · b1 KIT `120249118810200186` ·
  b2 PLANO `120249118812400186` · b3 SINEXCEL `120249118813550186`. Texto = `campana.json` + «Escríbenos PALABRA por WhatsApp.».
- Imágenes subidas a la biblioteca de la cuenta por `/adimages` (hashes en los anuncios). El plan de 2 campañas/$15 de `campana.json`
  queda como plan de escala; hoy rige el arranque de $1,50.
- Medición: dataset de AiUDA para WhatsApp `1146299174462628` (sesión madre); lead, calificado y compra salen solos desde el CRM.
- **Nada se activa sin el «dale» de Byron.** Al activar, revisar que el WhatsApp 3057 siga conectado a la página (si no, Meta lo rechaza).

## 2026-11-08 (tarde) · Estado de la cuenta AiUDA — LEER antes de crear anuncios
Verificado hoy en Meta sobre `act_146375004761568`:
- **@aiuda.ia ya está en la cuenta** (Instagram `17841412271290888`).
- **La página de Facebook de AiUDA `835033990167463` todavía NO** (solo Fagal y Tu Mapa Viajero). Un anuncio a WhatsApp necesita la
  página en el creativo y el número 3057 conectado a esa página: **sigue bloqueado el paso 1** (asignar la página a la cuenta y conectar
  el WhatsApp).
- **El dataset «AiUDA Academy» `2860985190944909` tampoco está compartido** con la cuenta (paso 4).
- Sesión madre: el token del sistema aún no tiene permiso sobre la WABA de AiUDA `1884555459580529`; Byron lo da en Integraciones
  empresariales de Facebook. Hasta entonces los eventos de AiUDA quedan en espera (detalle en `anuncios.md`).

## 2026-11-08 · Plan, 9 creativos y lo que bloquea crear en Meta — LEER si vas a lanzar AiUDA

### Lo que se encontró (verificado hoy en Meta y en el CRM)
- **La cuenta publicitaria «AiUDA» (`act_146375004761568`) no tiene la página de AiUDA.** Solo promueve «IA de Fagal Abogados» y
  «Tu Mapa Viajero», y hoy la usa el **cliente Fagal** para sus anuncios (diagnóstico legal a concesionarias, registro de marca).
  La página de AiUDA existe en el negocio 321: «Aiuda Academia de Inteligencia Artificial» `835033990167463`, con @aiuda.ia
  (1.630 seguidores, 26 publicaciones). Sin asignarla, no se puede crear ningún anuncio de AiUDA en esa cuenta.
- **WhatsApp 593 98 566 3057** (WABA de Academy, número `1298129666728017`): calidad VERDE, pero el **nombre visible
  «Aiuda Academia de inteligencia artificial» está RECHAZADO por Meta**. Se comparte con Byron por diseño (docs/43).
- **Píxel/dataset de AiUDA:** se usa «AiUDA Academy» `2860985190944909` (ya lo disparan las landings de los cursos). No se crea uno
  nuevo: uno vacío no tiene historia. Hay que compartirlo con la cuenta AiUDA.
- **Dominio:** AiUDA no tiene dominio propio; sus destinos viven en `crm.321archlab.com` y `academy.321archlab.com` (el enlace
  visible dice «321»). Por eso el destino principal es WhatsApp (no muestra URL) y las URL van como regalo dentro del chat.
- **Catálogo:** el producto de entrada que pidió Byron (iAgente + Chatwoot + módulo de ventas del CRM) **no existe como fila**:
  `IAGENTE_WA` = $2.500 + $190/mes, 3 semanas, sin módulo de ventas. Los anuncios solo dicen lo que está en el catálogo.
- **Casos** (TIEME, SIP, VIP Laundry, DKB, Fagal): `docs/handoff/comercial.md` dice que falta su autorización. Ningún anuncio los nombra.

### Plan (todo en `scripts/anuncios/aiuda-2026-11/campana.json`)
- Dos campañas, mensajes a WhatsApp (`OUTCOME_ENGAGEMENT` → `CONVERSATIONS`), Ecuador 25–65 con Advantage+, sin intereses:
  el creativo segmenta. Cuando la sesión madre mande «lead calificado» a Meta, se optimiza por ese evento.
  1. **AiUDA · iAgente · empresas** — $10/día — 6 anuncios.
  2. **AiUDA · sistema inmobiliario para colegas (Byron como cara)** — $5/día — 3 anuncios.
- **Cada anuncio = un diseñador distinto** (concepto, tipografía, paleta y mensaje propios; solo se repite el logo de AiUDA) y **un regalo real**:

| id | Palabra | Estilo | Regalo (URL comprobada 200) |
|---|---|---|---|
| aiu-a1-numero | DIAGNOSTICO | Suizo editorial, «02:14» gigante | Diagnóstico de tu negocio con IA (`/byroncujano/diagnostico-online`) |
| aiu-a2-chat | 2AM | Interfaz nocturna, degradado del emblema | Curso gratis «Responde en minutos, también a las 2 a. m.» |
| aiu-a3-cuaderno | MENSAJES | Cuaderno rayado y nota adhesiva | 12 mensajes de seguimiento (`/byroncujano/regalo-whatsapp`) |
| aiu-a4-bandeja | ASISTENTE | Ilustración plana antes/después | Curso gratis «Tu primer asistente de WhatsApp con IA» |
| aiu-a5-ticket | IAGENTE | Ticket térmico con precio del catálogo | Ficha del iAgente (`/byroncujano/iagente-wa`) |
| aiu-a6-test | TEST | Revista, serifa itálica, dona | Diagnóstico del área comercial (`/byroncujano/regalo-diagnostico`) |
| aiu-b1-escenario | KIT | Cinematográfico, Byron en escenario | Kit de IA inmobiliaria (`/byroncujano/regalo-kit`) |
| aiu-b2-plano | PLANO | Plano técnico azul | Diagnóstico del área comercial |
| aiu-b3-clasificado | SINEXCEL | Periódico antiguo, clasificados | Curso gratis «Ordena tus clientes sin Excel» |

- Imágenes 1080×1350 en `scripts/anuncios/aiuda-2026-11/png/` (fuente HTML al lado; hoja de contactos `png/hoja-de-contactos.png`).
- **Regla de corte:** $15 sin conversación → se apaga; a los 7 días quedan los que están en o bajo la mediana de costo por conversación
  y los demás se reemplazan por conceptos nuevos; con el evento de lead calificado se juzga por él; 30 días o $450 sin un diagnóstico
  agendado → se revisa la oferta.
- **Reparto con la subsesión de Byron:** AiUDA usa diagnóstico online, diagnóstico del área comercial, 12 mensajes, Kit de IA inmobiliaria y
  los cursos gratis; a Byron le quedan mentoría, desarrollo inmobiliario y los regalos del método. **Confirmado por la subsesión de Byron
  (2026-11-08):** cambia sus creativos con /regalo-whatsapp y /regalo-kit por regalos del método. Sus anuncios van a su página con su píxel
  propio «Byron Cujano» `690860821360424` (no se usa en AiUDA) y su página `310473578814746` queda en la cuenta «Publicidad Byron Cujano».

### Lo que necesita Byron (en este orden)
1. **Business Manager → Configuración del negocio → Cuentas → Páginas → «Aiuda Academia de Inteligencia Artificial» → Asignar
   activos/Socios: agregar la cuenta publicitaria «AiUDA»** (y en Cuentas de Instagram, @aiuda.ia a la misma cuenta). Conectar el WhatsApp
   593 98 566 3057 a esa página (Página → Configuración → Cuentas vinculadas → WhatsApp).
2. **Fagal:** que sus anuncios pasen a su propia cuenta («LIMPIA», negocio Fagal Abogados, hoy sin método de pago) para que la cuenta AiUDA
   mida solo AiUDA. Decide Byron.
3. **Nombre visible de WhatsApp:** volver a enviar («AiUDA» o «AiUDA · IA para empresas») en el Administrador de WhatsApp.
4. **Dataset:** compartir «AiUDA Academy» `2860985190944909` con la cuenta AiUDA (Orígenes de datos → Conjuntos de datos → Asignar).
5. **Ver y aprobar los 9 creativos** y el presupuesto ($15/día en total ≈ $450/mes).
6. **Producto de entrada:** ¿se crea en el catálogo «iAgente + Chatwoot + módulo de ventas» con su precio? Hasta entonces los anuncios
   solo venden `IAGENTE_WA`.
7. **Casos:** ¿hay autorización escrita de algún cliente para nombrarlo? Sin ella, no se usan.

### Siguiente paso de esta subsesión
Con 1 y 4 hechos: subir las 9 imágenes, crear las 2 campañas, los 2 conjuntos y los 9 anuncios **en pausa** y mostrarle a Byron las
vistas previas de Meta. **El agente de AiUDA ya reconoce las 9 palabras** (sesión «AiUDA: seguimiento, agente y citas», commit 2aa9b81): la lista vive en
`academy_config` · `aiuda_palabras_anuncio` (se cambia una palabra o URL editando esa fila, sin código). Etiqueta `palabra:XXX` + `aiuda`;
`academy` en los cursos y `colegas_inmobiliarios` en KIT, PLANO y SINEXCEL. Regalos sin IA con el enlace y la primera pregunta del setter;
IAGENTE lee el precio en vivo de `IAGENTE_WA`; los cursos los inscribe Academy. Probado con teléfonos 999, sin enviar nada.
