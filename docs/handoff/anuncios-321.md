# HANDOFF · Anuncios 321 (pauta de la marca 321)

> Área: **pauta pagada de 321** (cuenta Le Paysage Properties). Dueña: sesión «Anuncios 321» (subsesión del especialista de anuncios).
> No toca Byron Cujano ni AiUDA (tienen su propia subsesión), ni la medición CAPI/ctwa_clid (la lleva la sesión madre), ni el orgánico de
> Black Friday (sesión «Black Friday redes», dueña única: se trabaja en equipo, ver §1.3).
> Regla: **nada se activa, gasta, publica ni se envía a clientes sin el «dale» de Byron.** Lo creado en Meta queda en borrador.

## §11 · 2026-11-16 — 321-46 a 49 como HISTORIAS orgánicas (no como anuncios)

- **Decisión de Byron** (16-nov, vía ADS): «ahorita no vamos a mandar anuncios, los creativos los vamos a usar como orgánico primero y
  de ahí lanzamos pauta a los ganadores». Los reels y carruseles van al feed y los carteles fijos a historias. Black Friday sigue.
- **Programadas** en `publicaciones_programadas`, una por día a las **11:30 de Ecuador** (16:30 UTC). Así no chocan con las historias
  BF de las 08:30, 13:00 y 20:30.
  - Estado `pendiente`, con la aprobación de Byron registrada.
  - Llevan `parametros.fuente = anuncios-321`, `clave`, `codigo` y `palabra_clave = TERRENO`.

  | Fecha | Pieza | Id en la cola |
  |---|---|---|
  | 17-nov | 321-46 o4-obra-byron | `03f5cc3a-be9b-40bf-8dad-645628d534e6` |
  | 18-nov | 321-47 o4-obra-sello | `d14fd4eb-4ace-4ea7-baee-9794add65091` |
  | 19-nov | 321-48 o4-obra-barra | `223e4443-7bba-4ed9-9d8c-d4b122fd42b9` |
  | 20-nov | 321-49 o4-obra-cartel | `ff6ed2af-b63f-463f-8677-2e7d206d4ccf` |

- **Formato:** versión 9:16 hecha con `ola4/historias.py`. La pieza 4:5 va entera al centro, sobre la misma pieza desenfocada.
  - Está en R2: `…/anuncios-321/ola4/historia-o4-obra-*.jpg`.
  - Se programa con `ola4/cola_historias.py` (no duplica; sin `--escribir` solo muestra qué haría).
- **Nuevo `scripts/anuncios/321/r2.py`:** sube a R2 firmando S3 v4 a mano (sin boto3). Úsalo en lugar de los `subir.py` viejos.
- El borrador de Meta `120253446988020220` (321-46) queda sin publicar.
- **Siguiente:** medir las 4 historias (alcance, respuestas y mensajes TERRENO). Las ganadoras pasan a pauta cuando la cuenta pague
  el saldo y Byron dé su «dale».

## §10 · 2026-11-16 — 321-46 a 49 APROBADAS por Byron; Meta bloqueada por permiso de la página

- Byron (directo, 16-nov): «aprobadas». En la Biblioteca pasan a la etiqueta `aprobado` (`APROBADAS_O4` en `registrar.py`).
  Destino: pauta o historias, nunca al feed (§9).
- **En Meta:** subí las 4 imágenes a la cuenta Le Paysage (`459024445362530`). Sus hashes son:
  - 46: `982fcb595ac52631b2eb66f68fe58128`
  - 47: `3072e8d8d3fc385f0f7014233a1af1a2`
  - 48: `08216c62c93005440c25c9125f3b07a0`
  - 49: `807875c7b4273e857940704e79a6cef0`
- **Bloqueo:** todo creativo nuevo con la página «321 Negocios Inmobiliario» (`108060001396487`) falla con
  «Permission Error» (código 100, subcódigo 1487194). Pasa también sin Instagram. La página sí aparece entre las de la cuenta.
  - Es un permiso de la conexión de Meta sobre la página, que el 10-nov sí funcionaba. Lo tiene que revisar Byron en el Business
    Manager: el usuario de la conexión necesita el permiso de crear anuncios en esa página.
  - Quedó un solo borrador: el anuncio `120253446988020220` (321-46) en el conjunto BF `120253317532430220`. Está en borrador, sin
    publicar y con ese error activo; no gasta.
  - Las 47, 48 y 49 no se crearon.
- **Causa probable (ADS, 16-nov):** la cuenta `459024445362530` tiene un saldo pendiente de pago. Desde el 14-nov Meta rechaza
  toda escritura con «Ad account status is ineligible to manage ads» (código 200, subcódigo 2490592). Por eso fallaron los turnos
  2 y 3 de la rotación y el encendido de o3-byron. El «Permission Error» es casi seguro la misma causa.
  - **No reintentar** hasta que Byron pague y ADS avise.
  - Si después del pago el error sigue, entonces sí es el permiso de la página en el Business Manager.
- **Cuando vuelva el permiso:** crear las 3 que faltan igual que la 46, en el mismo conjunto: imagen, WhatsApp y las mejoras de
  Meta apagadas. Todo queda pausado y en borrador; se publica solo con el «dale» de Byron.

## §9 · 2026-11-16 — Piezas de anuncios: NUNCA al feed de 321

- **Orden** (plan estratégico del 16-nov, `docs/handoff/plan-estrategico.md`; Byron vía la madre ADS): no se programa ninguna pieza
  de anuncios en el feed de 321. Esto incluye los reels de oferta y los carteles que pasaban por el filtro orgánico
  (`programar_organico.py`, fuente `anuncios-*`).
- **Por qué:** la semana del 9-nov salieron 11 piezas de oferta en el feed. Sacaron entre 0,1 y 0,5 veces la mediana y bajaron la
  mediana de la cuenta de 1 198 a 264.
- **Adónde va ese material:** a historias o a la pauta.
  - Las 321-46 a 49 (con obra) siguen por aprobar. Si Byron las aprueba, van a pauta o a historias.
  - Las demás piezas de la ola 4 siguen la misma regla.
- **La cola:** ADS revisó el 16-nov y no quedaba ninguna fila futura con fuente `anuncios-*`, así que no hubo nada que cancelar.

## §8 · 2026-11-11 — Ola 4 de Black Friday: 11 creativos en 7 familias, POR APROBAR (nada en Meta ni en la cola)

- **Encargo** (Byron, vía la madre ADS): «quiero más opciones, diseños, posters, ángulos… full enfoque y agresivo Black Friday».
  - Las referencias son el tablero de la madre: 14 anuncios en 8 familias.
  - La familia D (foto real sin diseño) espera la tanda nueva del banco de material.
- **Dónde está:** `scripts/anuncios/321/ola4/`, con `ola4.py`, `ola4.json` y `subir.py`.
  - En Storage: `…/anuncios-321/ola4/`, solo los JPG finales (15 archivos, unos 2,5 MB).
  - En la Biblioteca: 11 filas con las etiquetas `ola-4` y `por-aprobar` (`registrar.py`).
- **Piezas** (códigos sugeridos para la galería):

  | Código | Pieza | Familia | Palabra |
  |---|---|---|---|
  | 321-35 | o4-sello-valle | A · sello de ahorro | TERRENO |
  | 321-36 | o4-sello-mar | A · sello de ahorro | AIRBNB |
  | 321-37 | o4-tachado-noche | B · tachado, oscuro con foto | TERRENO |
  | 321-38 | o4-bajo | B · «Bajó de precio», blanco | PRECIO |
  | 321-39 | o4-tabla | C · tabla de ahorro con 6 modelos | PRECIO |
  | 321-40 | o4-catalogo | E · carrusel de 5 láminas | PRECIO |
  | 321-41 | o4-byron-sello | F · Byron y sello | TERRENO |
  | 321-42 | o4-barra | G · barra inferior, 4:5 | TERRENO |
  | 321-43 | o4-barra-historia | G · barra inferior, 9:16 | TERRENO |
  | 321-44 | o4-cartel-negro | H · cartel negro | PRECIO |
  | 321-45 | o4-cartel-rojo | H · cartel rojo | PRECIO |

- **Versión 2 (2026-11-11, tras la elección de Byron):** entran 321-35 a 42, 44 y 45. La 321-43 queda intacta.
  - Clase `Ola4v2` en `ola4.py`.
  - «BLACK FRIDAY» gigante en todas, y se quitó «Black Friday Sale».
  - Las fotos se ven más: menos velo, imagen más grande.
  - La tabla se rehízo en negro con el ahorro en amarillo gigante.
  - La 321-44 ahora dice «hasta 10 %» (5 % en 30 m²).
  - **Una imagen distinta por pieza:**
    - Fotos reales del banco de material propio (tanda del iPhone, `G:\My Drive\Material 321\_procesado`): dormitorio con ventanal al
      mar (36), interior de contenedor transformado (37), contenedor en el patio (39, 44) y Byron con los brazos abiertos en la losa (41).
    - Dos renders nuevos con gpt-image-2: casa de 60 m² de noche (40) y sala luminosa (42).
  - En Storage se reemplazaron los JPG con el mismo nombre; no se acumulan.
- **Versión 3 (2026-11-11 noche):** Byron rechazó las fotos de 321-35, 36, 37, 39, 41 y 44. Clase `Ola4v3`.
  - Regla: la imagen dice lo mismo que el texto.
  - Imágenes nuevas:

    | Código | Imagen |
    |---|---|
    | 321-35 | Render de la casa de 60 m² de una planta, completa, con el valle alrededor |
    | 321-36 | Render de una suite de madera con terraza y el mar turquesa enfrente |
    | 321-37 | Render de un dormitorio de lujo con vista a la montaña |
    | 321-39 | Sin foto: manda la tipografía |
    | 321-41 | Retrato profesional de Byron (`public/pagina/byroncujano/retrato.webp`) |
    | 321-44 | Render de la casa de una planta en un jardín |

  - 321-41: ninguna foto en obra del banco salió nítida y bien encuadrada. Hace falta una sesión de fotos de Byron en obra.
  - 321-38, 40, 42, 43 y 45 no se tocaron, porque ya están en orgánico. Se subieron solo los seis JPG.
- **Piezas con obra (2026-11-11 noche, Byron vía la madre):** 4 piezas ADICIONALES con fotos reales de Byron en obra. Clase `Ola4Obra`.
  No reemplazan nada: las 10 de la cola y sus JPG siguen iguales. Regla: Byron entero (cabeza, manos y pies) y nada encima de él.

  | Código | Pieza | Variante de | Foto (banco de material propio) | Palabra |
  |---|---|---|---|---|
  | 321-46 | o4-obra-byron | 321-41 | 4087e03e9229: Byron con casco caminando sobre el encofrado, foto arriba y texto abajo | TERRENO |
  | 321-47 | o4-obra-sello | 321-35 | 8028c816a5ea: Byron con chaleco sobre la losa fundida y el valle, a sangre | TERRENO |
  | 321-48 | o4-obra-barra | 321-42 | 551ccd7af517 (la reserva): Byron de brazos cruzados en la losa con una compañera, en neblina | TERRENO |
  | 321-49 | o4-obra-cartel | 321-44 | e4b05752e2a0: Byron en el terreno junto a la retroexcavadora, recuadro grande | TERRENO |

  - 321-48 no usa la del apretón de manos (50a4a84e3ad0): en el original Byron sale de espaldas y sin pies.
  - Textos: «La construye nuestro equipo»; nada de «así queda tu casa», plazos ni factibilidad. Rótulo «foto real · obra de 321».
  - Se subieron solo los 4 JPG nuevos (unos 0,9 MB) y hay 4 filas nuevas en la Biblioteca (`ola-4`, `por-aprobar`).
  - **Ya viven en Cloudflare R2** (Byron aprobó R2 y bajar Supabase Storage a lo gratis; sesión SERVIDORES 321). `ola4.json` y las
    4 filas de la Biblioteca apuntan a `${R2_PUBLIC_URL}/ai-generated-ads/campanas/anuncios-321/ola4/o4-obra-*.jpg`.
  - **Desde ahora nada nuevo a Supabase Storage:** las olas nuevas se suben a R2 (S3: `R2_ENDPOINT`, `R2_BUCKET`) o a Drive.
  - **Todo anuncios-321 pasado a R2 (2026-11-11, con el sí de Byron):** los 74 enlaces de `ola2.json`, `ola3.json`, `ola4.json`,
    `venta-rapida.json` y `black-friday/APROBAR.md` apuntan a R2 (cada copia comprobada con respuesta 200 antes de cambiarla).
    `registrar.py` lee `R2_PUBLIC_URL` de `.env.local` para la ola 1 y las portadas. Las 49 filas de la Biblioteca quedaron en R2.
  - Falta: los `subir.py` (ola2, ola3, ola4, venta-rapida) todavía suben a Supabase. No usarlos: subir a R2 o pedírselo a SERVIDORES 321.
  - La portada `ola2/o2-valor-portada.jpg` nunca existió (tampoco en Supabase): la vista previa de esa fila en la Biblioteca sale rota.
  - La cola de publicaciones (`publicaciones_programadas.media_urls`) no se tocó: es de la sesión de Black Friday redes.
- **Reglas cumplidas:**
  - Las cifras salen del catálogo en vivo, con el precio final y el flete dentro.
  - Usa los descuentos del 10 % y el 5 %, la reserva de $600 y el cierre del 27-nov a las 23:59.
  - No menciona la factibilidad, no usa «hablar con el CEO» como gancho y no promete plazos de fabricación.
  - Los renders de IA llevan «render del modelo».

## §7 · 2026-11-10 — Encargos A (venta rápida), B (todo al sistema) y C (banco para rotar)

- **C · banco para rotar, en borrador dentro del conjunto BF:** o2-mar, o2-estudio, o2-lujo, o2-semanas, o2-valle y o2-horno, más
  bf-calculadora, que ya era borrador de la ola 1.
  - Ids en `scripts/anuncios/321/black-friday/rotacion.json`.
  - Son las primeras en entrar en el corte del 13-nov.
  - bf-calculadora tiene textos sugeridos por la IA de Meta: limpiarla antes de publicarla.
- **B · todo al sistema:**
  - **Biblioteca:** `scripts/anuncios/321/registrar.py` registra todas las piezas de pauta en la Biblioteca del CRM (tipo «archivo»,
    etiquetas `anuncio`, `anuncios-321`, `ola-N` y el estado en Meta). Son 34: las olas 1, 2 y 3 y la venta rápida.
    - No duplica: busca cada pieza por `contenido.pieza`.
    - Los reels llevan su portada (`*-portada.jpg`).
  - **Cola de publicaciones:** todavía no.
    - `publicaciones_programadas.fecha_programada` es NOT NULL, y la fecha la confirma Byron con la madre («máximo hasta el 11 de
      noviembre»).
    - Le pregunté a la dueña del orgánico BF (local_5d977745…) cómo cargarlas sin chocar con sus 49 `pendiente`.
    - Las 13 palabras nuevas de la ola 2, más INFORME, se le pidieron a la sesión del agente (local_cb3e17de…).
- **A · venta rápida:** se vende el **Informe del predio** (INFORME_LOTE, $65 + IVA).
  - **Qué es:** un PDF automático con datos abiertos del Municipio de Quito y del SRI: normativa, capacidad edificatoria, valor del
    suelo, avalúo municipal y riesgos. Solo predios de Quito. No reemplaza el IRM oficial.
  - **Ventas previas:** cero. En el CRM `pagina_compras` está vacía y `cobros` solo tiene 2 pendientes, ninguno de ticket bajo.
  - **Campaña en borrador:** `120253340713270220`, con conjunto `120253340714640220`: $1,50 al día, radio de 35 km alrededor de Quito,
    conversaciones de WhatsApp.
  - **4 anuncios:** vr-plano, vr-documento, vr-comprador y vr-chat, en estilo cartel vectorial de la ola 1. Ids en
    `scripts/anuncios/321/venta-rapida/meta.json`.
  - **Referentes:** Corey's Construction («What Can You Build Here?», desde el 5-sep-2026), Carolina Country Homes (5 anuncios desde
    el 23-jun-2026), Wolf Industries y Movilix.
  - **Palabras:** las 14 están dadas de alta en el agente (las 13 de la ola 2 más INFORME).
    - Commits 8af0367c y cb2aa4f1, lista en `src/data/palabras-whatsapp-321.json`.
    - VALOR y LOTE leen sus precios en vivo de catalogo_aiuda.
    - ESTIMACION_VALOR figura solo con la marca «Byron Cujano» (no 321): Byron decide si o2-valor la puede ofrecer.
  - **Antes de publicar:**
    - Probar de punta a punta, con un WhatsApp real, alguna palabra (lo hace Byron o la madre).
    - Que quien atiende pueda cobrar con «Cobrar» (PayPhone) y mandar el PDF el mismo día, porque el anuncio dice «te llega hoy».

## §6 · 2026-11-10 — Black Friday LANZADO con los 6 anuncios de la ola 3 (corte de 72 h: 13-nov)

- **Quién lo publicó:** Byron le dio el «Dale, lanza» a la madre ADS, y la madre publicó desde su sesión.
  - Esta sesión subió los medios, creó los 6 creativos y los 6 anuncios como borrador, y no publicó. Una aprobación que llega por otra
    sesión no basta para gastar.
- **Estado leído en Meta el 2026-11-10:**
  - Campaña `120253315270090220`: ACTIVE.
  - Conjunto `120253317532430220`: ACTIVE. $3 al día, fin el 27-nov a las 23:59 (-05:00), optimizado a conversaciones de WhatsApp al
    +593 96 397 0078, Advantage+. Gastado: $0 al momento de leer.
  - Anuncios: los 6 en ACTIVE / IN_PROCESS (en revisión de Meta).

    | Anuncio | Id | Creativo |
    |---|---|---|
    | o3-tachado · TERRENO | `120253340402870220` | `2360184778091143` |
    | o3-reloj · PRECIO | `120253340403230220` | `1661971295526111` |
    | o3-esperar · PRECIO | `120253340403400220` | `1651285213118490` |
    | o3-modelos · PRECIO | `120253340403530220` | `3333048030415954` |
    | o3-byron · CEO | `120253340403630220` | `970867195672090` |
    | o3-obra · TERRENO | `120253340403720220` | `1131061472851101` |

  - Mejoras automáticas de Meta (texto e imagen con IA): todas apagadas (OPT_OUT) en los 6.
  - Los reels llevan de portada el cuadro del gancho: `ola3/o3-*-portada.jpg` en Storage.
- **Ola 1:** sus 9 anuncios siguen como borrador sin publicar (no gastan y no se borraron).
  - 3 de ellos tienen el error de Meta «Link Title and Link Description Are Deprecated».
  - A sus textos se les agregaron sugerencias de la IA de Meta en Ads Manager. Si alguno se reactiva, primero hay que limpiarlo.
- **Reserva:** o3-tradicional y o3-600 no se subieron. Quedan para el corte.
- **Agente:** el interruptor `oferta_agente` está encendido y `/api/publico/reserva` da `promo_activa=true` hasta el 27-nov a las 23:59
  (reserva de $600, 10 días para firmar, videollamada con Byron). No se probó con un WhatsApp real.
- **Siguiente:**
  - Avisar a la madre cuando Meta apruebe o rechace cada anuncio. Si rechaza uno, no se reemplaza por cuenta propia.
  - A las 24 h, revisar LeadSubmitted en el dataset `1708446220938385`.
  - **Corte de 72 h: 13-nov-2026.** Se apaga el que peor rinda en conversaciones y leads calificados, y entra o3-tradicional u
    o3-600.

## §5 · 2026-11-10 — Ola 3: Black Friday que persuade (ahorro en dólares, ahora o nunca, 2027 sube), SIN subir a Meta

- **Encargo** (Byron, vía la madre ADS): «Me gustan pero no me matan… ninguna persuade ni toca ese ángulo: de ahorro, de más barato, de es
  ahora o nunca, en 2027 sube el precio… usa el algoritmo de Meta, Andromeda… creativos probados».
- **Dónde está todo:** `scripts/anuncios/321/ola3/`.
  - `ola3.py` hace las piezas, `audio.py` pone la voz y `subir.py` las sube.
  - `ola3.json` tiene los mismos campos que la ola 2, más `concepto` y `guion_voz`.
  - `ESTRUCTURA.md` es la propuesta de cómo va en Meta.
  - Los archivos están en Storage: `ai-generated-ads/campanas/anuncios-321/ola3/`.
- **Un solo mensaje en todas, en el segundo 0 y en la primera línea:** «te ahorras $X», con el precio tachado al lado, hasta el 27-nov
  a las 23:59, y «en 2027 sube».
  - El ahorro es una resta exacta de dos precios del Catálogo 321 en vivo (`round(precio_final) − precio_bf`). Por ejemplo, la casa de
    60 m² en la Sierra pasa de $40.809 a $36.728: te ahorras $4.081. El mayor ahorro del catálogo es $8.429 (casa de 120 m² en la
    Amazonía).
  - El catálogo no tiene precio 2027, así que se dice «sube», sin cifra.
- **8 conceptos distintos** (Andromeda agrupa los parecidos):

  | Concepto | Pieza | Formato |
  |---|---|---|
  | a · precio tachado | o3-tachado | foto |
  | b · cuenta regresiva | o3-reloj | reel de 16 s |
  | c · lo que cuesta esperar | o3-esperar | reel de 16 s |
  | d · ahorro modelo por modelo | o3-modelos | carrusel de 6 |
  | e · Byron de frente | o3-byron | foto real |
  | f · obra real | o3-obra | reel de 18 s con fotos reales |
  | g · contra construir tradicional | o3-tradicional | carrusel de 6 |
  | h · $600 congelan tu precio | o3-600 | foto real |

  - Los reels van en 9:16, con lo importante dentro de la zona segura de Historias: el mismo archivo sirve para Reels y para Historias.
  - Las fotos y los carruseles van en 4:5.
- **Material propio:** fotos reales de Byron en obra de la Biblioteca (etiqueta `material-propio`). Se bajan a `ola3/fotos/` y no van al
  repo.
- **Referentes de Black Friday en la Biblioteca de anuncios** (con enlace en cada pieza): Maestro Casas (repite en 2026 con más de 25
  versiones), Pineca.es (2025, y repite el 6-nov-2026 con «Asegúra hoy los precios»), Movilix (11 versiones), Casas de Madera Bálticas,
  PuertoInmobiliaria («DEL 3 % AL 1,5 %», 2026) y Grupo Eurocasa. En Ecuador, México, Colombia y Estados Unidos no apareció ninguno del
  rubro con Black Friday.
- **Voz:** Gemini `gemini-3.8-flash-tts` con la voz «Charon», una toma por reel (3 voces en total). Sin música, porque no hay pista con
  licencia. Efectos Kenney y ambiente de obra Sonniss. Transcrito con Whisper: los tres dicen el guion completo.
- **Palabras de WhatsApp:** solo las que el agente ya conoce: PRECIO, TERRENO y CEO.
- **Propuesta en Meta** (en `ESTRUCTURA.md`, nada activado):
  - La misma campaña y el mismo conjunto amplio de $3 al día, con Advantage+ y optimizado a conversaciones.
  - 6 activos: reloj, esperar, obra, tachado, byron y modelos. Tradicional y 600 quedan de reserva para el corte de las 72 h.
  - Los 9 de la ola 1 se apagan (no se borran). Si Byron quiere conservar uno, que sea bf-fecha.
- **Pendiente de Byron:**
  - Confirmar que firma la frase entre comillas de o3-byron.
  - Confirmar la comparación con lo tradicional: «desde $1.100 por m²» × 60 m² es un mínimo, por eso dice «al menos».
  - Decidir de dónde sale la música.

## §4 · 2026-11-09 — Ola 2: 10 creativos nuevos con fotos, carruseles y reels, SIN subir a Meta (LEER antes de pautar la ola 2)
- Orden de Byron vía la madre: «dame más sin borrar las que ya existen… fotos, realismo… reels… carruseles… busca en la Ads Library qué
  funciona». Los 9 de Black Friday (§3) **no se tocaron**. Nada de la ola 2 está en Meta: Byron la ve primero en la página de la madre.
- **Todo en** `scripts/anuncios/321/ola2/`: `ola2.json` (id, formato, archivos, urls públicas, ángulo, referente con enlace de la
  Biblioteca de anuncios, por qué, en el negocio, por qué engancha, título, texto, palabra, qué revisar), `ola2.py` (genera todo con
  precios en vivo del catálogo y AirROI), `imagen.py` (fotos de IA), `subir.py` (Storage `ai-generated-ads/campanas/anuncios-321/ola2/`),
  `reels/*.html` (fuente HyperFrames). Los JPG, MP4 y PNG no van al repo: están en Storage.
- **Las 10:** 4 fotos (MAR y ESTUDIO con Black Friday; CERCA y LUJO normales; LUJO es foto real de Le Paysage), 3 carruseles de 6
  láminas (TOTAL con Black Friday; PLAYA con datos de AirROI y LOTE, normales) y 3 reels de 16–18 s sin voz (SEMANAS con Black Friday;
  VALLE normal; LLAVE con fotos reales de Byron en obra y Le Paysage). Las palabras no se repiten con las de las publicaciones.
- **Referentes (Biblioteca de anuncios, activos al 9-nov):** Eco Casitas Life (mismo anuncio desde el 2-jul, más de 15 versiones, video +
  WhatsApp), ContainerSolutions («el precio cotizado es el que pagas», «te mudas meses antes»), Casitas by LasVentanas (anuncia desde
  ago-2025: «dos casas para vivir cerca sin apretarse»), Residences Quito (proyección financiera + chat) y Wolf Industries (empezar por
  el terreno del cliente). La búsqueda por palabra en EC/MX devuelve casi solo ruido (dramas, estafas); lo útil salió de `radar_anuncios`
  y de buscar por página.
- **Herramientas:** las llaves de Google están en plan gratis y la imagen da 429 (cuota 0); Higgsfield tiene 0 créditos. Las fotos de IA
  salieron con **gpt-image-2** (llave OpenAI del servidor, 6 imágenes) y llevan «render del modelo» abajo, casi imperceptible. Las láminas y
  reels se hicieron con el mismo método de las fábricas (HTML dibujado en Chrome; HyperFrames 0.8.188 en `C:\Users\Byron David\hf-ola2-321`),
  pero **no pasaron por la cola del estudio local** (no se metió nada en `publicaciones_programadas`): son anuncios, no publicaciones.
- **Guardados de Instagram (2.º tramo, mismo día):** la madre pasó los virales de 321 (`anuncios.md` §2026-11-09). Se recrearon 3 como reels,
  conservando gancho, formato y ritmo; quedaron en `ola2.json` (13 piezas en total):
  - **o2-horno** (HORNO, 27 s): formato @stupy.doo (7,7 M, 26×): plano azul, «Ese techo encima del techo NO está de adorno», la casa
    contenedor de la Costa se arma problema por problema con la tropicalización real (`scripts/presupuesto/cargotectura.py`).
  - **o2-valor** (VALOR, 27 s): @theainmobiliaria (95 K, 47×) + la idea de @martilleropro: precio emocional vs. valor de mercado, el
    método sin números de ejemplo; cierra con estimación $20 y avalúo 1 % (mín. $150) del catálogo. Línea de captación.
  - **o2-sol** (SOL, 16 s): @arqalejandroguzman (34 K, 16×): «Estudia para que no andes en el sol, decían…» sobre fotos reales de Byron
    en obra; remate «Constructor, CEO… y en el sol».
  - No se recrearon: antorr.co (tablero de avance: 321 no tiene esa herramienta y sería prometer algo que no existe), fiallosinmobiliaria
    (golpe aislado, arriendo puntual) y re.arq (queda para un carrusel de diseño interior).
  - **Audio (3.er tramo, Byron: «está sin audio»):** `scripts/anuncios/321/ola2/audio.py` les pone voz, música, efectos y ambiente real a
    los 6 reels sin tocar la imagen. Voz OpenAI «ash» (Gemini sin cuota; la voz local es solo de la sesión de Byron), una toma por reel,
    `sanear` y `pronunciar` (321 = «tres dos uno», verificado). Música del estudio con caída bajo la voz; ambiente del banco Sonniss
    (bosque, obra con maquinaria, olas). Si la voz no cabe, el reel se **alarga entero** con `setpts` (SOL: se sostiene el cartel final).
    Duraciones finales: SEMANAS 22 s, VALLE 22 s, LLAVE 29 s, HORNO 46 s, VALOR 43 s, SOL 19 s. Hallazgos: «más IVA» sonaba
    «masiva» → «más el IVA»; el modelo de voz se comía la última frase corta «Escríbenos LLAVE.» (en mayúsculas) → «Escríbenos la
    palabra llave por WhatsApp…». Verificado con Whisper el final de cada voz y que el MP4 público trae pista de audio.
  - **Audio v2 (4.º tramo, Byron: «la voz está horrible, robótica»):** se descartó OpenAI y la música hecha por código.
    - **Voz:** Gemini `gemini-2.5-flash-preview-tts`, voz «Charon». Se genera con `voz_wav` y rota las dos llaves. El script bloquea
      el respaldo a OpenAI o a la voz local y no marca «voz agotada» para el resto del estudio.
    - **Imagen sin cámara lenta:** la voz cabe en la duración original porque los guiones son más cortos y las cifras que ya están en
      pantalla no se repiten. Si la voz se pasa, se sostiene el cartel final hasta 1,5 s; si se pasa más, el script para.
    - **Hechos y comprobados con Whisper:** HORNO 27,8 s, VALOR 27 s, SEMANAS 16 s y VALLE 18 s.
    - **LLAVE y SOL:** el modelo 2.5 agotó las dos llaves (10 voces al día cada una). Estos dos reels se hicieron con
      `--modelo gemini-3.8-flash-tts`, que tiene cuota aparte (200 al día con las dos llaves) y recibe solo el texto, sin dirección
      de tono.
      - LLAVE: 18 s.
      - SOL: la voz hace pausas largas y dura 6 s. Arranca en 10,9 s y el cartel final se sostiene 1,5 s, así que el reel dura 17,5 s.
    - **Música:** no hay ninguna pista con licencia. La Biblioteca no tiene filas de tipo `sonido` / `musica-licencia`,
      `~/estudio-sonidos` solo tiene efectos, y HeyGen no tiene sesión iniciada. Por eso los reels van con voz, ambiente Sonniss y
      efectos Kenney (CC0). Cuando haya una pista, `audio.py --musica pista.mp3` la mezcla sin pedir otra voz, porque las voces quedan
      guardadas en `hf-ola2-321/audio/*-gemini.wav`.
  - El Instagram del navegador integrado **no tiene sesión**: los reels se leyeron sin entrar (texto completo y un cuadro); no se pudo ver
    el video entero.
- **Para pautar (con el «dale»):** las de Black Friday van al conjunto `120253317532430220` (fin 27-nov); las normales, a un conjunto nuevo
  que empiece el 28-nov. Puntos a confirmar con Byron: en `ola2.json → revisa` (sobre todo «lo diseñamos y lo construimos» de LUJO y si
  las fotos de obra son de Le Paysage, en LLAVE).

## §3 · 2026-11-08 — Black Friday armado con $3/día, en borrador, esperando el visto bueno de Byron (LEER antes de activar)
- **Decisión de Byron (vía la madre):** $3/día para 321; techo de arranque $6/día entre las tres marcas; se sube cuando funcione.
  Esto **reemplaza** la estructura de dos conjuntos de §1.2 (tibio $10 + amplio $15): con $3 no se reparte.
- **Creado en Meta (borrador):** un conjunto `120253317532430220` bajo la campaña `120253315270090220`: $3/día, Ecuador 25–65,
  Advantage+ con los 4 públicos tibios como sugerencia, conversaciones de WhatsApp, fin 27-nov 23:59 (Ecuador). Los 9 anuncios dentro,
  nombrados `bf-xxx · PALABRA` (ids en `meta.json`). Sin errores de validación. Gasto máximo hasta el cierre ≈ $58.
- **Para aprobar:** `scripts/anuncios/321/black-friday/APROBAR.md` (imagen, título, texto y palabra de cada anuncio + puntos a mirar).
  Se envió a la madre para que se lo presente a Byron. **Activar** = `ads_activate_entity` sobre la campaña, solo con su «dale».
- **Fecha de cierre revisada:** el agente (`oferta-agente.ts`, estado `vencida`), `/api/publico/reserva`, `/cargotectura/black-friday`
  y los seguimientos ya se apagan solos el 28-nov 00:00 (verificado en código y en vivo). No hubo que cambiar código.
- Pendiente después del «dale»: registrar los 9 anuncios en `/marketing/anuncios`; a las 24 h revisar que lleguen LeadSubmitted al
  dataset `1708446220938385`; a las 72 h aplicar la regla de corte.

## §2 · 2026-11-08 — Medición en vivo (aviso de la sesión madre)
- La madre confirma: migración 105 pegada, n8n publicado (versión dff4dd5a), el `ctwa_clid` llega al CRM y el CRM manda a Meta
  **LeadSubmitted, QualifiedLead y Purchase** al dataset de mensajes `1708446220938385` («321 Soluciones Inmobiliarias Event Data»).
  Coincidencia avanzada del píxel 321 encendida. Detalle en `anuncios.md`.
- Verificado en Meta hoy: dataset activo, creado 2026-11-08, **0 eventos todavía** (normal: aún no corre ningún anuncio a WhatsApp).
  Revisar a las 24 h de activar que aparezcan LeadSubmitted del servidor; si no, avisar a la madre antes de subir presupuesto.
- Decisión: Black Friday arranca optimizando a **conversaciones**; cuando haya volumen de compras (~10–15 Purchase en 7 días), se crea un
  conjunto nuevo con `MESSAGING_PURCHASE_CONVERSION` sobre este dataset (no se edita el que aprende).
- Sigue faltando solo: presupuesto diario y «dale» de Byron (más el sí a la lista del CRM).

## §1 · 2026-11-08 — Arranque: públicos, 9 creativos de Black Friday y campaña en borrador (LEER antes de tocar la pauta de 321)

### 1.1 Lo hecho (verificado)
- **Públicos tibios en Meta** (sin datos personales, se llenan solos): IG @tresdosuno.inmo interacciones 365 d `120253315068320220`,
  página 321 interacciones 365 d `120253315070790220`, web todos 180 d `120253315074970220`, web cargotectura 180 d `120253315077610220`.
  La **lista de clientes del CRM** (213 teléfonos) NO se subió: espera el sí de Byron (sale dato de clientes hacia Meta).
- **9 creativos de Black Friday**, cada uno con concepto, composición y mensaje propios (pedido de Byron: «ninguno se parece, ni siquiera
  dice lo mismo»). Lo común es la marca: emblema y nombre de 321, @tresdosuno.inmo, paleta del sitio (tinta `#141210`, crema `#f4efe7`,
  madera `#b4582b`) y sus fuentes (Instrument Serif, Bricolage Grotesque, DM Mono).

  | id | Concepto | Segmento · palabra | Regalo |
  |---|---|---|---|
  | bf-ticket | Comprobante impreso con la cuenta del ahorro | Costa Airbnb · AIRBNB | cuánto factura su playa |
  | bf-plano | Lámina de arquitectura, planta 60 m² y rótulo | Terreno Sierra · TERRENO | precio para su terreno |
  | bf-ceo | Portada de revista con Byron, sin precio | Quien decide · CEO | 20 min con el CEO |
  | bf-fecha | Cartel suizo «27 11»: el precio 2027 sube | General · PRECIO | precio de su suite |
  | bf-perfil | Perfil Costa–Andes–Amazonía con 3 precios | Migrante · ECUADOR | precio y cómo reservar desde fuera |
  | bf-costos | Gráfico de barras $/m² vs. tradicional de lujo | Terreno, datos · TERRENO | informe abierto de costos |
  | bf-calculadora | Celular con nuestra calculadora en vivo | Calculadora · PRECIO | precio y renta en 1 minuto |
  | bf-glamping | Póster de viaje en dos tintas | Amazonía · GLAMPING | precio y renta de la zona |
  | bf-cronograma | Cronograma: 5 semanas contra meses de obra | Comercial · OFICINA | precio de oficina o local |

  Script: `scripts/anuncios/321/black-friday/creativos.py` (precios en vivo con `Datos` del generador orgánico: catálogo + flete − descuento,
  + IVA; nada escrito a mano). Subida: `scripts/anuncios/321/subir.mjs` → Storage `ai-generated-ads/campanas/anuncios-321/black-friday/`.
  En Meta (biblioteca de la cuenta, botón WhatsApp confirmado): ids en `scripts/anuncios/321/black-friday/meta.json`.
- **Fotos:** solo propias (Byron) o captura de nuestra propia calculadora. **Ninguna obra ajena (referente) va en un anuncio pagado**: en
  orgánico se etiqueta, en pauta es riesgo de reclamo de derechos y de «engaño» con dinero de por medio.
- **Campaña** `120253315270090220` «321 · Black Friday cargotectura 2026 · WhatsApp · pauta» en **borrador**, objetivo interacción,
  termina el 27-nov 23:59 (el nombre lleva «Black Friday»: `apagar.py` la pausa sola). Sin conjuntos: falta el presupuesto.
- El borrador viejo de octubre lo borró la sesión madre.

### 1.2 Estructura propuesta de Black Friday (a crear con el presupuesto)
- **Conjunto A · Tibio** (lo que pidió Byron: «público que ya nos conoce»): los 4 públicos + lista del CRM; Advantage+ audiencia apagada
  con motivo «solo público propio». Los 9 creativos.
- **Conjunto B · Amplio**: Ecuador, 25–65, Advantage+ audiencia, excluye el tibio. Los 9 creativos (Andrómeda elige a quién mostrar cada uno).
- **Optimización:** conversaciones de WhatsApp hoy. La cuenta ya ofrece `MESSAGING_PURCHASE_CONVERSION` (compras en conversaciones):
  apenas la madre tenga en vivo la compra por CAPI con `ctwa_clid`, se crea un conjunto nuevo optimizado a compras (no se edita el que
  aprende). Éxito = reserva pagada (`medir.py`), no chats.
- **Regla de corte (propuesta):** a las 72 h, un creativo con gasto ≥ 3 × el costo por conversación del conjunto y 0 conversaciones
  calificadas se pausa; frecuencia > 3 en el tibio → entra creativo nuevo; el ganador recibe +20 % cada 3 días como máximo.
- **El mensaje de bienvenida** (la palabra que se escribe sola) no se puede fijar por anuncio desde esta vía: el texto pide escribir la
  palabra, y el agente igual sabe de qué anuncio llega (`anuncio_id` → `/marketing/anuncios`). Pendiente: registrar los 9 anuncios en
  `/marketing/anuncios` con su producto y precio cuando existan.

### 1.3 Equipo con el orgánico (sesión «Black Friday redes cargotectura», `local_5d977745…`)
Propuesta enviada por mensaje el 2026-11-08: (1) una sola medida, reservas pagadas con `medir.py`; (2) la pieza orgánica que gane a la
mediana a las 72 h pasa a pauta tal cual (desde la publicación de IG); (3) lunes y jueves la pauta devuelve qué segmento y palabra trajeron
chats calificados y reservas; (4) la pauta no toca archivos ni piezas del orgánico, pide en «Solicitudes» de `black-friday-redes.md`.
Sus 6 creativos viejos de la Biblioteca usan **fotos de referentes** y la misma plantilla en todos: no se usan en pauta.

### 1.4 Plan por línea (después de Black Friday o en paralelo, según presupuesto)
Destino de todas: WhatsApp 593963970078 (el agente califica). Hoy **no hay landings publicadas** de 321 para estas líneas (tabla `landings`:
solo borradores); las que existen y sirven de regalo: `/cargotectura`, `/cargotectura/costos`, `/calculadora-roi` (sin píxel),
`cotiza.321archlab.com` (construcción, diseño, remodelación, administración, corretaje). Precios solo de `catalogo_321`.

| Línea | Público (amplio + creativo que segmenta) | Regalo | Precio que se nombra |
|---|---|---|---|
| Desarrollo · dueños de terreno | Ecuador, 30–65 | «Qué se puede hacer en tu terreno»: factibilidad express | Desarrollo integral 5 % |
| Desarrollo · socios (contenido, NO se levanta capital) | Ecuador + diáspora; video y carrusel educativo, retarget a quien vio 50 % | Casos y método «primero vendo, luego construyo» | ninguno |
| Captación · dueños que no logran vender | Quito y valles | Informe de precio real de su propiedad | Corretaje 5 % con exclusiva |
| Captación · alto valor (+$500k) | Quito, Cumbayá, Tumbaco, costa | Plan de venta privado | Corretaje 5 % |
| Llave en mano de lujo | Quito y valles | Presupuesto con APU en 72 h (garantía) | Construcción de lujo desde $1.100/m² |
| Airbnb en contenedor | Ecuador + diáspora | Renta por zona (calculadora) | catálogo cargotectura |
| Administración (Airbnb, arriendo, condominio) | Quito, valles, costa | «Cuánto te deja tu propiedad en Airbnb vs. arriendo» | 30 % / 12 % / 10 % (mín. $350) |
| Split y flipping | Quito, 30–65 | Análisis de una propiedad para split | Split 34,4 % · Flipping 50 % |
| Inspección preentrega y avalúos | sin pauta propia; solo retarget | — | $3/m² (mín. $350) · 1 % (mín. $150) |

### 1.5 Pendiente / necesito de Byron
1. **Presupuesto diario** de Black Friday (y mensual por línea). Propuesta: tibio $10/día + amplio $15/día hasta el 27-nov (~$475).
2. Sí para **subir la lista de clientes del CRM** a Meta (cifrada; 213 teléfonos).
3. ¿Las fotos de «modelos listos» (`public/proyectos/cabana-30m2`, `casa-de-campo-120m2`) son diseños de 321? Si sí, se marcan propias
   y sirven para pauta.
4. Error visto en la página en vivo `/cargotectura` (ventana de bienvenida): «1 proyectos ya reciben huéspedes». Es de la sesión de cargotectura.
