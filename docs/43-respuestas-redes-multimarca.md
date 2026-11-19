# 43 · Respuestas automáticas en redes para varias marcas (plan, 2026-10-28)

> **Alcance (Byron, 2026-10-28):** esta línea cubre **solo las respuestas automáticas a comentarios y mensajes directos**
> (Facebook, Messenger, Instagram) de **Byron Cujano, AiUDA y La Chochería**, igual que hoy en 321. Las cuatro desde el inicio.
> La creación y la publicación de piezas ya las cubre la sesión de Marketing (HANDOFF «una sesión por área»): aquí no se tocan.
> Regla que manda: nada sale a clientes ni a Meta sin el «dale» de Byron (textos del agente de cada marca incluidos).

## 1 · Las marcas (definición de Byron)
| Marca | Qué es | Voz |
|---|---|---|
| **321 Negocios Inmobiliario** | Ya funciona. Desarrollo inmobiliario, construcción, contenedores habitables. | La de hoy (asesor inmobiliario, cierre por WhatsApp). |
| **Byron Cujano** | La **autoridad**. Especialista en **IA inmobiliaria**. Va en paralelo con AiUDA («siameses»). | Primera persona de Byron, experto, cercano. Lleva a consultoría, diagnóstico, cursos o la página `/byroncujano`. |
| **AiUDA** | La **marca con la que Byron actúa**: IA para empresas (ads, marketing, educación/iAcademy, sistemas). | Equipo AiUDA. Lleva a diagnóstico, cursos publicados o asistente de WhatsApp de Academy. |
| **La Chochería** | **Cocina digital** (solo delivery) de comida típica ecuatoriana tradicional. | Cálida, de barrio, antojo. Lleva al pedido (canal de pedido por confirmar). |

Byron Cujano y AiUDA se derivan entre sí: si en la de Byron preguntan por un curso o un servicio para empresas, se responde y se
lleva a AiUDA; si en AiUDA preguntan algo inmobiliario, a Byron/321.

## 2 · Lo que existe hoy (verificado 2026-10-28)
- **Bot activo:** n8n `321 INMO - Webhooks Redes V2 (palabra clave)` (`zE5GYVGyZyhpU9I3`), webhook `/meta-social`. Firma de Meta
  validada por el CRM (`/api/meta/firma`), deduplica, pausa 12 h si Byron responde a mano, palabra clave del reel por el CRM
  (`/api/meta/palabra-clave`) y si no, gpt-4o-mini con el prompt de 321 escrito en el nodo. El viejo (`EchRf4POS9wM5jXn`) está apagado.
- **Todo es de 321 escrito fijo en el flujo:** página `108060001396487`, Instagram `17841445688986577`, el prompt, el WhatsApp
  `wa.me/593963970078` y el chequeo diario del token. Un evento de otra página hoy se respondería **como 321** (o con la página
  equivocada en los DM).
- **Páginas a las que llega el token de Byron:** «Byron Cujano Consultor y Mentor en IA» `310473578814746`, «Aiuda Academia de
  Inteligencia Artificial» `835033990167463`, «La Chochería Quito» `106128830805478`.
- **Instagram:** @soybyroncujano `17841401168631269` aparece vinculado (cuenta de anuncios «Publicidad Byron Cujano»).
  **AiUDA (@aiuda.ia) y La Chochería: sin confirmar** si su Instagram de empresa está vinculado a la página.
- **Marcas en la Biblioteca** (`estudio_biblioteca` tipo `marca`): 321, Byron Cujano @soybyroncujano, AiUDA Academy @aiuda.ia.
  Falta La Chochería.
- **Token de página** (`lib/meta-pagina.ts`): guarda **uno solo** en memoria sin mirar de qué página es → con varias páginas
  devolvería el token de otra. Se arregla en el bloque 2 (también afecta al publicador de Marketing; se avisa a esa sesión).

## 3 · Cómo queda (diseño)
**Una función, un lugar:** la voz y los datos de cada marca viven en la base, no en n8n. n8n solo recibe, valida y reparte.

1. **Ficha de marca** (la de la Biblioteca, `estudio_biblioteca` tipo `marca`) suma en `contenido.redes`: `pagina_id`, `ig_id`,
   `ig_usuario`, `activo`, `voz` (quién habla y cómo), `que_vende`, `cierre` (WhatsApp/enlace al que se lleva), `derivar_a`
   (otra marca y cuándo), `prohibido` y `ejemplos`. Se edita en una pantalla (Marketing → Respuestas en redes) con su ayuda y
   sus lecturas. Otra empresa cambia datos, no código. Sin migración nueva si cabe en `contenido` (jsonb).
2. **`POST /api/meta/responder`** (CRM, credencial `CRM 321 n8n`): recibe el evento normalizado con el id de la cuenta
   (`entry.id`), busca la marca por `pagina_id`/`ig_id`, arma el prompt con su ficha y el texto de la publicación, genera la
   respuesta, la pasa por el filtro fijo (frases prohibidas, sin números inventados, sin promesas sin entregable) y la envía con el
   **token de esa página**. Deja traza (`trazas`) por marca. La palabra clave del reel sigue antes, igual que hoy.
3. **n8n:** workflow **nuevo** «Redes · Respuestas multimarca» (clon de V2): mismo `/meta-social`, firma, deduplicación y pausa
   humana; reconoce como propias las 4 páginas y los 4 Instagram (leídos del CRM, no escritos) y manda cada evento a
   `/api/meta/responder`. Chequeo diario por cada página activa. **Byron lo activa** apagando V2 (V2 queda de respaldo).
4. **Meta:** suscribir las 3 páginas nuevas a la app (`/{pagina}/subscribed_apps`: `feed`, `messages`) y confirmar Instagram
   vinculado. Es un cambio en Meta: se hace con el «dale» de Byron.

## 4 · Bloques (etiqueta de git antes y después de cada uno)
| # | Bloque | Quién | Hecho cuando |
|---|---|---|---|
| 0 | Verificar Instagram de AiUDA y La Chochería y permisos de mensajes en cada página (solo lectura) | Claude | Tabla de §2 completa con ids |
| 1 | Ficha de redes por marca + La Chochería en la Biblioteca + pantalla con ayudas y lecturas | Claude | Las 4 fichas en pantalla |
| 2 | Token por página en `lib/meta-pagina.ts` | Claude | Prueba con dos páginas seguidas devuelve cada una la suya |
| 3 | `/api/meta/responder` + filtro fijo + pruebas con eventos reales (sin enviar) | Claude | 10 casos por marca, respuesta correcta, cero envíos |
| 4 | Textos de voz de cada marca | **Byron da el «dale»** | Byron aprobó los 3 |
| 5 | Workflow nuevo en n8n (apagado) + suscripción de páginas en Meta | Claude, con «dale» | Verificación de Meta OK en las 4 |
| 6 | Encender (apagar V2) y probar un comentario y un DM reales por marca | **Byron activa** | 8 respuestas reales con captura |

## 5 · Decisiones de Byron (2026-10-29)
- **La Chochería:** pedidos por WhatsApp `wa.me/593996929624`, lunes a sábado de 8:00 a 12:00.
- **Byron Cujano y AiUDA:** las dos cierran en el WhatsApp de AiUDA Academy `wa.me/593985663057`.

## 6 · Estado al 2026-10-29 (bloques 0–3 hechos)
- **Verificado en Meta (solo lectura):** las 4 páginas con su Instagram: @tresdosuno.inmo `17841445688986577`,
  @soybyroncujano `17841401168631269`, @aiuda.ia `17841412271290888`, @lachocheria.quito `17841421884989471`.
  El token del CRM (`META_PAGE_ACCESS_TOKEN`) **solo publica**: no tiene `pages_messaging`, `pages_manage_engagement`,
  `pages_manage_metadata`, `instagram_manage_comments` ni `instagram_manage_messages` → hace falta `META_REDES_TOKEN` (§7).
- **Código:** `lib/meta-pagina.ts` (un token por página) · `lib/redes-respuestas.ts` (ficha, prompt, control fijo, destino) ·
  `api/meta/responder` (n8n envía; la pantalla solo prueba) · `api/marketing/redes` + `lib/lecturas-redes.ts` · pantalla
  `/marketing/respuestas` (menú Marketing) · glosario `respuestas_redes`, `redes_*` · pruebas `__tests__/redes-respuestas.test.ts`.
- **Control fijo** (sin IA, antes de enviar): saludo de plantilla, frases prohibidas (comunes + de la marca), precios que no están en
  la publicación, enlaces y números fuera de la ficha, spam de promoción (no responde), cortesía (emoji, felicitación, etiqueta a un
  amigo: una frase, sin venta), «escríbeme / es importante» → solo «te escribo por mensaje directo» + aviso a Byron (campana, Marketing).
- **Fichas sembradas** con `scripts/redes/sembrar-fichas.mts` (321 encendida, las otras 3 apagadas). Prueba con comentarios reales
  sin enviar: `npx tsx scripts/redes/probar-respuestas.mts 6`.
- **Sin hacer:** workflow nuevo de n8n, suscripción de las 3 páginas a la app y encendido (bloques 5–6). Hasta entonces el bot de
  producción sigue siendo V2 y solo responde por 321.

## 6b · Estado al 2026-10-29 noche (bloque 5 hecho, falta encender)
- **`META_REDES_TOKEN` en Vercel (producción)**: usuario del sistema «Respuestas redes» (`61596269240947`, rol Employee; el único
  Admin permitido ya era «Byron Cujano»). Revisión por `GET /api/meta/responder?diagnostico=1`: tipo SYSTEM_USER, **no vence, no le
  falta ningún permiso**, llega a las 4 páginas y a sus 4 Instagram. `palabra-clave` también usa este token si existe.
- **Workflow nuevo** «Redes · Respuestas multimarca» (`pDpaJSzBosjk2Are`), **apagado**, mismo `/meta-social` y mismo verify token
  que V2, alertas al workflow de errores `8L1IHgJRh8LU7Mfj`. Las cuentas propias las pide al CRM (nada escrito en n8n). Probado con
  eventos simulados (FB de La Chochería, IG de AiUDA, DM de Byron, comentario de la propia página descartado) y la revisión a mano
  («Revisar Meta a mano») en verde.
- **Conectadas a la app:** solo 321 (`feed, messages…`). Byron Cujano, AiUDA y La Chochería: **no**.

### Encendido (en este orden, con el «dale» de Byron)
1. En n8n: **apagar** «321 INMO - Webhooks Redes V2 (palabra clave)» (`zE5GYVGyZyhpU9I3`) y **encender** `pDpaJSzBosjk2Are`.
   Desde ese momento 321 sigue respondiendo igual (ficha de 321 encendida), ahora por el CRM.
2. Conectar las 3 páginas a la app: `POST /api/meta/responder` `{accion:'suscribir', pagina_id}` con la credencial de n8n
   (310473578814746, 835033990167463, 106128830805478). Mientras su ficha esté apagada, el CRM recibe sus eventos y no responde.
3. Probar cada voz en la pantalla y encenderla. Revisar en «Lo último que hizo el agente».
- **Volver atrás:** apagar `pDpaJSzBosjk2Are` y encender V2. V2 no sabe de las otras páginas: si quedaron conectadas, respondería
  como 321 → antes de volver a V2, apagar las 3 fichas no basta; hay que quitar la conexión (`DELETE /{pagina}/subscribed_apps`).

## 6c · Encendido (2026-10-30, «dale» de Byron)
- **n8n:** V2 `zE5GYVGyZyhpU9I3` **apagado** (sin cambios; su versión `2d588f11-7786-4322-b5f9-c64b47e0fe37` queda como respaldo) y
  «Redes · Respuestas multimarca» `pDpaJSzBosjk2Are` **encendido**. El webhook `/meta-social` responde el challenge de Meta.
  La deduplicación y la pausa humana de 12 h empezaron de cero en el workflow nuevo (eran memoria del V2).
- **Meta:** las 3 páginas nuevas conectadas a la app desde n8n (flujo temporal, ya archivado) con `feed,messages,message_echoes`.
  `message_echoes` es lo que avisa cuando la página responde un DM a mano → el bot se pausa 12 h con esa persona (321 ya lo tenía).
  «Revisar Meta a mano»: token SYSTEM_USER, no vence, sin permisos faltantes; las 4 páginas con su Instagram y conectadas.
- **Primera respuesta real** (321, Instagram): comentaron «Siwet» en el reel «Comenta SUITE…». La palabra clave no lo reconoció y la IA
  respondió «Parece que quisiste decir SUITE.» (el control de cortesía cortó la invitación). Corregido: `trae` (`lib/palabra-clave.ts`)
  acepta la palabra mal escrita si el comentario es una sola palabra que empieza igual, mide ±2 letras y tiene el 80 % de las letras
  de la clave («Súper» y «Hermoso» no cuentan). Pruebas en `__tests__/palabra-clave.test.ts`.
- A @lucoromero se le mandó a mano (con el «dale» de Byron) la respuesta y el DM de SUITE por `/api/meta/palabra-clave`; quedó atendido.
- **2026-10-30 madrugada: Byron revisó las fichas y encendió las 4 marcas.** Revisión de Meta: las 4 «encendida», conectadas, en verde.
- **Falta:** 1 comentario y 1 DM reales por marca con captura (bloque 6), revisando «Lo último que hizo el agente».

## 6d · Revisión periódica automática (2026-10-30)
- Tarea programada de Claude Code **«revision-redes»** en la PC de Byron (`~/.claude/scheduled-tasks/revision-redes/SKILL.md`),
  todos los días a las **8:00, 14:00 y 20:00** (corre con la app abierta; si estaba cerrada, corre al abrirla).
- Lee lo que hizo el agente en las últimas 12 h (`npx tsx scripts/redes/revision.mts 12`, desde `trazas`, que ahora guardan también lo
  que escribió la IA y la publicación) y los errores del workflow `pDpaJSzBosjk2Are` en n8n; juzga cada respuesta contra las reglas.
- **Corrige sola** solo el control fijo y la palabra clave (`lib/redes-respuestas.ts`, `lib/palabra-clave.ts`, sus dos rutas): prueba con
  el caso real → arreglo → vitest + tsc + build → commit a `main` con etiquetas antes/después → línea en §8 «Bitácora de revisiones».
- **Nunca**: escribir a clientes ni tocar Meta, editar n8n, cambiar fichas de voz, encender/apagar marcas, tocar tokens. Lo que necesite
  a Byron (personas a atender a mano, cambios de ficha) va en su informe.
- **Mejora continua** (Byron, 2026-10-30): califica cada respuesta como error, floja o buena. Las flojas también se mejoran: las del
  control fijo con una prueba con el caso real; las de las REGLAS del prompt solo si `probar-respuestas.mts` muestra antes/después que
  mejoran sin empeorar ninguna (un cambio de REGLAS por corrida). **Lunes 8:00: informe de la semana** por marca, con cuentas sobre las
  trazas (respuestas, calificación, preguntas repetidas). Propone líneas exactas para la ficha (datos que faltan y respuestas buenas de
  referencia), que Byron aprueba. Se guarda en §8.

## 6e · Referentes y acusaciones de obra ajena (2026-11-07, Byron)
- **Origen:** carrusel de 321 «construir tu casa en Ecuador viviendo en el exterior» (`499146aa…`, IG `18149236174588401`) con foto de
  Hawkay Glamping (Yambo) sin decir que era referente. Hawkay reclamó por comentario y DM; el bot respondió en público «trabajamos con
  contenido propio o autorizado» (falso). Hecho ese día con el «dale» de Byron: 14 piezas pendientes con fotos de Hawkay **canceladas**
  (`error_mensaje` lo dice), DM a @hawkay_yambo (referente, nunca nos adjudicamos la obra, la publicación se elimina y no vuelve a
  aparecer). El carrusel lo borra Byron desde Instagram (la API no permite borrarlo con nuestro token). Hawkay sale del sitio, la galería
  y la campaña Black Friday (`docs/handoff/sitio.md`).
- **Regla de Byron:** toda obra ajena se muestra **etiquetada como referente** (imagen y texto) — la etiqueta la ponen los generadores
  de piezas (`docs/42`, `docs/handoff/marketing.md`); el dato fijo es `publicaciones_programadas.parametros.referentes`.
- **Modo referente** (ficha → «Cuando dicen que un referente no es nuestro», `contenido.redes.referente`: `activo`, `tono`, `ejemplos`):
  - Se activa solo en **comentarios públicos**, con la ficha encendida, en una publicación **de referente** (`esReferente`: su texto dice
    «referente» o la pieza tiene `parametros.referentes`) y si el comentario **acusa** (`acusacionDeObra`: «no es su proyecto», «ustedes no
    hicieron», «robado», «engaño», «estafa», «fake», «esas fotos son de @cuenta»…).
  - Responde con sarcasmo y humor negro (`mensajesReferente`, temperatura 0,9) y control fijo (`filtrarReferente`): sin insultos, sin
    adjudicarse la obra, sin enlaces ni números, máximo 2 frases y siempre «es un referente» (si no, sale la primera respuesta aprobada).
  - **Quien habla como dueño** («exigimos», «no autorizamos», «nuestras cabañas», abogados, «que la eliminen») **nunca** recibe sarcasmo,
    pero **sí respuesta** (Byron, 2026-11-07 tarde: «con respeto, pero le respondes»): firme, sin emojis, «la mostramos como referente,
    nunca dijimos que fuera nuestra», sin prometer retirar ni contactar (`REGLAS_DUENO`, `DUENO_FIJO`). Sin aviso a Byron.
    Una acusación en una publicación que **no** es referente sigue yendo a una persona con aviso (decir «es un referente» sería falso).
  - Respondidos a mano el 2026-11-07 en el carrusel de Hawkay: jessicavinuezacrespo y carlita_p1 (sarcasmo, por orden de Byron).
  - 321: encendido el 2026-11-07 con el tono y 4 respuestas aprobadas. Prueba con IA real (sin enviar) en los 6 comentarios reales del día:
    todas dicen «es un referente», ninguna insulta; el reclamo del dueño fue a persona.

## 6f · El privado de 321 lo atiende completo el agente de redes (2026-11-11, Byron)

Byron: «necesito que el agente RRSS atienda completamente al lead; ahora solo manda a que me escriban por WhatsApp y ahí se pierde el
lead. Que lo atienda, califique, filtre y todo como el agente de WhatsApp. Debe pedir su número de contacto y nombres, y lo mete al CRM
como lead bien completo».

- **Todo privado de 321** (Instagram y Facebook) pasa por el setter (`lib/setter-redes-servidor.ts`), no solo quien comentó una palabra
  de cargotectura. Fuera: spam y bots ajenos (`noResponder`) y reclamos por una obra (`acusacionDeObra`), que siguen con el pase a una
  persona. Interruptor: «Redes: comentario con palabra clave → lead» (`redes_lead`, encendido).
- **Lead desde el primer mensaje** (`registrarLeadDePrivado`): usuario y red, origen «Mensaje privado de …». El setter pide **nombre y
  WhatsApp** junto con los datos de calificación en una sola pregunta. El teléfono se normaliza (`normalizarTelefono`: 09… → 5939…) y,
  si nadie más lo tiene, pasa por la misma alta del agente de WhatsApp (`upsertLeadByPhone`: clasificación, notas y plazo en un solo
  lugar). Si ya es de otro lead, no se pisa: se anotan como la misma persona (`mismo:`).
- **Mismas reglas que WhatsApp:** las instrucciones leen las secciones 2 (qué hace 321) y 4 (filtrar y calificar: terreno con escrituras,
  50 %, 3 meses, cotización 30 días) de `lib/agente-prompt.ts` (`seccionAgente`), sin copiarlas. A: videollamada de 20 min con el CEO
  (calendario real). B: pide lo que falta. C: despide en ese mismo mensaje; `cerrar_descartado` aplica la baja definitiva y cerrado
  perdido, igual que el webhook de WhatsApp.
- **Ficha completa:** nombre, WhatsApp, servicio (clasificado con `detectServiceType`), ubicación, terreno, presupuesto, plazo de inicio
  (`plazo_inicio`), forma de pago y quién decide en Notas («Campo: valor»), temperatura y etapa; después corre el «CRM vivo»
  (`alRecibirMensaje`). Aviso a Byron si quiere reservar, es caliente o pide que lo contacten.
- **Primer privado por defecto** de una palabra clave (`textosPorDefecto`): ya no manda a WhatsApp; abre la conversación ahí mismo.
- **Palabra de una pieza en el privado** (respuesta a historia): solo si el mensaje ES la palabra (máx. 2 palabras) y la pieza es de
  esa página. Antes «Cuál es el costo» o «quiero una casa contenedor» disparaban la entrega de otra pieza (y de otra cuenta).
- Probado en modo prueba con 5 conversaciones (cargotectura con terreno, sin terreno ni dinero, historia AIRBNB, administración de
  Airbnb, «Cuál es el costo»); fichas revisadas y leads de prueba borrados. Otras marcas (AiUDA, Byron Cujano, La Chochería) siguen con
  la voz de su ficha.

## 7 · Token para responder (`META_REDES_TOKEN`, lo genera Byron)
Usuario del sistema de Meta Business (no vence): Configuración del negocio «321 Soluciones Inmobiliarias» → Usuarios → Usuarios del
sistema → uno con rol administrador → Asignar activos: las 4 páginas (control total) y sus 4 cuentas de Instagram → Generar token
para la app de 321 (`934427546121953`), caducidad «nunca», permisos: `pages_show_list`, `pages_read_engagement`,
`pages_manage_metadata`, `pages_messaging`, `pages_manage_engagement`, `instagram_basic`, `instagram_manage_comments`,
`instagram_manage_messages`, `business_management`. Se guarda en Vercel (producción) como `META_REDES_TOKEN`, sensible, y se
redepliega. En cada Instagram: Configuración → Mensajes → Herramientas conectadas → «Permitir acceso a los mensajes» encendido.
El token nunca va al chat ni al repo.

## 8 · Bitácora de revisiones

- 2026-10-30 · 321 · IG «Siwet» (palabra clave SUITE mal escrita) · floja · la IA respondió «Parece que quisiste decir SUITE.» y el control de cortesía cortó la invitación · ya corregido en `trae` (`lib/palabra-clave.ts`, §6c), con pruebas.

### Semana del 2026-11-02
Fuente: `revision.mts 168` (2026-10-26 a 2026-11-02). Sin errores de ejecución en n8n (`pDpaJSzBosjk2Are`) en ese lapso. Últimas 12 h: sin actividad.
- **321 Negocios Inmobiliario:** 2 respuestas, 0 ignorados, 0 fallos. Calificación: 0 error · 2 flojas · 0 buenas.
  - «Siwet» → «Parece que quisiste decir SUITE.» (floja; ya corregida, no se repitió después).
  - «Y donde hacen la comida ahora?» (reel de departamento heredado dividido en suites) → la IA habló de «cocina pequeña o kitchenette» y mandó al WhatsApp (3 frases, 1 más del máximo de 2; y el texto guardado de la publicación está cortado, no se pudo comprobar que la kitchenette esté en el reel). Floja. Sin cambio de código: un solo caso, no alcanza para tocar las REGLAS.
  - Preguntas repetidas: ninguna (1 cada una).
  - Propuesta para la ficha (a aprobar por Byron): si la kitchenette/cocina por suite es parte real de la división, sumar en «Qué hace la marca» la línea exacta: «Cada suite independiente puede llevar su cocina pequeña (kitchenette), según la distribución del departamento.» Si no es así, no sumarla.
  - Mejores respuestas de la semana para «Respuestas buenas de referencia»: ninguna propuesta (no hubo respuestas buenas).
- **Byron Cujano, AiUDA Academy, La Chochería:** sin actividad.
- **Cambios de la semana:** ninguno nuevo (solo lo de §6c). El caso «Siwet» no volvió a pasar.

- 2026-11-02 · Byron Cujano · IG DM de «Jose»: «Pulsa el botón y te envío la guía que he creado para vender tu SaaS…» (mensaje frío de otro negocio) · error (spam de promoción ajena) · la IA respondió como si fuera un contacto real («Me interesa… envíame el material») · se amplió `SPAM` en `lib/redes-respuestas.ts` («pulsa el botón», «te envío la guía/ebook/training», «guía gratis») con prueba · commit en esta entrada.
- 2026-11-02 · Byron Cujano · IG comentario «Con tu imagen, te burlas de un post, no entiendo 😅» (reel IA + construcción modular) · floja · explicó la «intención» con datos que no están en el texto guardado y puso dos cierres (DM y WhatsApp, con «escríbenos» en plural). Sin cambio: un solo caso; se vigila si se repite.
- 2026-11-03 · Byron Cujano · IG DM: el flujo automático de otra cuenta (Byron comentó en su video de «claude-ads») mandó «vi que comentaste… si no ves la opción escribe: Si por favor», «toca una de las siguientes opciones 👇», «aquí te paso la guía: tododeia.com/…» y «cualquier duda que tengas aquí estoy» · error (4 respuestas a un bot ajeno: eco del texto, menú inventado de 4 opciones mezclando 321 y AiUDA, «la revisaré para nuestros proyectos inmobiliarios con IA») · nuevo control `BOT_AJENO` en `lib/redes-respuestas.ts` que ignora los mensajes automáticos de otras cuentas, con prueba del caso real · commit en esta entrada.
- 2026-11-03 · 321 · IG DM de dos setters automáticos de otras cuentas («ahi vi tu comentario… que estas vendiendo con ig?» y «Este es rama bot escribiéndote porque comentaste alguno de mis reels…») · error (bot ajeno; la IA les contestó, una con «carga tectónica» por cargotectura y otra con apertura de plantilla «¡Qué bueno que estés en contacto!») · y Byron Cujano · IG DM «¡Hola! Byron Comenta: “SISTEMA” y aprende esta nueva estrategia» · error (bot ajeno, y la respuesta salió cortada a la mitad: «…y vemos cómo ay», la IA llegó a su tope de 220 tokens) · `BOT_AJENO` ahora reconoce «comentaste», «vi tu comentario», «bot escribiéndote», «no la automatización» y «Comenta: “X”»; y el control fijo quita la última frase si quedó cortada (sin punto, emoji ni enlace al final) · pruebas con los 3 casos · commit en esta entrada.
- 2026-11-03 · Byron Cujano · IG DM «Contame un poco más sobre tu nicho y qué tipo de contenido estás creando?» (setter de otra cuenta que prospecta a la marca) · error (promoción ajena; la IA le devolvió la pregunta como consultor: «¿Estás trabajando en inmobiliaria, tecnología…?») · `BOT_AJENO` ahora ignora a quien pregunta por el nicho de la marca, qué contenido está creando o qué vende con IG; «mi nicho» sí se responde · prueba con el caso real · commit en esta entrada.
- 2026-11-03 · 321 · IG DM «tenes empresa de construccion, no?» · floja · respondió «Así es…» y 4 frases de catálogo (desarrollo, cargotectura, compraventa, administración) en vez de una respuesta corta; 321 es desarrolladora, no constructora. Sin cambio de código (ficha/prompt, un solo caso). Nota: `revision.mts` corta «IA» y «salió» a 400 caracteres, por eso el enlace se veía «wa.me/593963970»; en la traza salió completo.
- 2026-11-04 · 321 · IG DM del dueño de Stelar Suites: «por favor quitar nuestro nombre de la publicación… nosotros no hicimos la casa con ustedes» y luego «las imágenes de nuestra casa por favor las retira» · error (el primero salió solo «Gracias por escribirnos.», sin decir que lo atiende una persona; el segundo prometió «procedemos a retirar las imágenes de su casa inmediatamente», algo que el agente no puede hacer, y no avisó a Byron) · nuevo control `RECLAMO` en `lib/redes-respuestas.ts`: pedir que se quite un nombre, fotos o la publicación (o «sin permiso», «derechos de autor») sale con el pase fijo «Gracias por avisarnos. En un momento te responde una persona del equipo.» y aviso a Byron; y todo [AVISAR] cuya primera frase no diga quién responde sale con ese pase (en comentarios: «te escribo por mensaje directo») · pruebas con los 2 casos · commit en esta entrada.
- 2026-11-04 · 321 ↔ Byron Cujano · bucle de 18 DM entre las dos cuentas propias (05:09–05:11 UTC, empezó con «Precio») · error · ya corregido por otra sesión (freno de bucle, commits 81c1727 y 7cf19ab); no se repitió después. Nota: del lado de 321 respondía el setter (`lib/setter-redes-servidor.ts`), que dejó salir «Gracias por tu interés» (frase prohibida) porque no pasa por `filtrar`; queda para el dueño del setter.
- 2026-11-04 · 321 · IG DM «Hola quiero más información» (sin publicación; luego escribió «Airbnb» y le llegó la entrega) · floja · 4 frases de catálogo («construcción de proyectos…», 321 es desarrolladora) y «llamarme al WhatsApp» (la regla 2 no propone llamadas); no preguntó en corto qué le interesa. Segundo caso del mismo patrón (ver 2026-11-03 «tenes empresa de construccion»). Sin cambio de REGLAS: `probar-respuestas.mts` solo prueba comentarios, no DM, y no se puede medir el antes/después. Queda propuesto a Byron: en la ficha de 321, cambiar «construcción» por «desarrollo» en «Qué hace la marca». Resto de las 12 h: 3 entregas del setter (PRECIO, AIRBNB ×2) correctas, 1 bot ajeno ignorado bien; sin errores en n8n.
- 2026-11-05 · 321 · IG DM «¿De que rubro es tu negocio?» (setter de otra cuenta; 3 s después «Por favor, toca una de las siguientes opciones 👇») · error · el setter de 321 vio «RUBRO» (palabra de un reel de **Byron Cujano**) y le entregó ese privado: «Hola, soy CBR. Byron Cujano…» con wa.me/593985663057 desde la cuenta de 321 (WhatsApp y voz de otra marca, y a un bot). El control fijo (SPAM/BOT_AJENO) corría solo en la voz de la marca, no antes del setter · `BOT_AJENO` reconoce «de qué rubro es tu negocio/empresa/marca»; nuevo `noResponder` que la ruta aplica antes del setter; y `whatsappAjeno`: si el privado del setter trae un WhatsApp que no está en la ficha de la marca, no sale, queda traza «ignorado» y se avisa a Byron · pruebas con el caso real · commit en esta entrada. Queda para el dueño del setter: `palabraDePiezas` (`lib/setter-redes-servidor.ts`) busca la palabra en las piezas de todas las marcas y dentro de cualquier frase (aquí «rubro» en una pregunta). Resto de las 12 h: entrega AIRBNB del setter correcta (02:22 UTC); sin errores en n8n.
- 2026-11-05 · 321 · IG DM del dueño de Stelar Suites, tercer mensaje: «De nuevo por favor no usen nuestra casa para promocionar nosotros no los hemos autorizado» · error (el control `RECLAMO` no lo reconoció y salieron 5 frases: «Lamentamos mucho… Vamos a revisar internamente para evitar que esto vuelva a suceder…», promesa que el agente no puede cumplir, sin pase a una persona ni aviso a Byron) · `RECLAMO` reconoce «no (los) hemos autorizado / dado permiso» y «no usen nuestra casa/fotos/nombre…» · prueba con el caso real · commit en esta entrada.
- 2026-11-05 · 321 · IG DM «Hola en la playa» · floja · la cortesía lo trató como saludo y lo dejó en «Bienvenido a 321 Soluciones Inmobiliarias.», sin preguntarle qué busca · en un privado, un saludo que trae algo más que saludo o gracias ya no se recorta como cortesía (comentarios igual que antes) · prueba con el caso real · mismo commit. Nota: la respuesta completa de la IA también era floja (catálogo de 6 frases, «construcción»): mismo patrón del 2026-11-03 y 2026-11-04, sigue pendiente la línea de ficha propuesta a Byron. Resto de las 12 h: 1 setter ajeno («vi tu comentario… que estas vendiendo con ig?») ignorado bien; sin errores en n8n.
- 2026-11-05 · 321 · IG DM «Cuál es el costo» · error (regla C: salió «El costo varía según el proyecto y el tipo de propiedad…», que es el «depende» prohibido con otras palabras) · el control fijo quita toda frase donde precio/costo/valor/tarifa/inversión «varía» o «depende(n)» y deja el resto (lleva al WhatsApp) · prueba con el caso real · commit en esta entrada. Mismo lapso, «Algo asi» (DM, tras «Hola en la playa») se recortó a una frase como cortesía: llegó 8 min antes de que se subiera el arreglo de la corrida de las 14:00; con el código actual ya sale completa (prueba agregada). Resto de las 12 h: los casos Stelar Suites (3.er mensaje), «Hola en la playa» y el setter ajeno ya estaban en la bitácora; sin errores en n8n.
- 2026-11-07 · 321 · Hawkay Ecostays reclamó por comentario y por DM que la foto de la publicación «construir tu casa en Ecuador viviendo en el exterior» es de sus habitaciones: «No tenemos ninguna relación con ustedes ni autorizamos su uso. Exigimos que la eliminen de inmediato.» · error (`RECLAMO` no reconocía «fotografía», «ni autorizamos su uso» ni «la eliminen» con pronombre; salieron «Revisaremos el caso… para tomar acciones» y «Revisaremos de inmediato… tomaremos las acciones necesarias», promesas sin pase a una persona ni aviso) · `RECLAMO` suma esas formas y «fotos robadas / publicidad falsa / plagiadas» (comentario «Publicidad falsa! Fotos robadas de @hawkay_yambo» de juanlasc, que no llegó al CRM por la caída de abajo) · pruebas con los casos reales · commit en esta entrada.
- 2026-11-07 · 321 y Byron Cujano · respuestas automáticas de otros negocios: la lista de precios de Hawkay («gracias por tu interés ✨ Disponemos de 3 opciones de hospedaje… aquí te envío nuestros precios base») y un mensaje de ausencia a Byron Cujano («En este momento no podemos responderte, pero pronto nos pondremos en contacto contigo») · error (321 contestó «Cada estadía incluye desayuno, cine al aire libre…», datos y voz de otro negocio; Byron Cujano contestó 5 frases de catálogo a un bot) · `AUTO_NEGOCIO` en `noResponder`: «gracias por tu/su interés», «no podemos responder en este momento», «nos pondremos en contacto contigo», «te responderemos a la brevedad», «te envío nuestros precios/tarifas/catálogo» no se responden por ningún camino (tampoco el setter) · mismo commit.
- 2026-11-07 · todas · desde las 15:21 UTC crm.321archlab.com responde 402 `DEPLOYMENT_DISABLED` (Vercel): n8n `pDpaJSzBosjk2Are` falla en «Validar Firma (CRM)» (5 ejecuciones con error hasta las 17:21) y no se responde nada en ninguna marca hasta que Byron lo reactive en Vercel. Verificación de esta corrida en worktree propio: en la carpeta principal `node_modules/sharp` y `@resvg/resvg-js` estaban vacías (otra sesión instalando), no se tocaron.
- 2026-11-07 tarde · 321 · comentario «No pueden utilizar las fotos de Hawkay sin autorización.» (misma publicación del reclamo de Hawkay Ecostays, 19:08 UTC, ya con el CRM de vuelta) · error (`RECLAMO` pedía «sin nuestro/mi/su permiso»; salió «En 321 Soluciones Inmobiliarias trabajamos con contenido propio o autorizado» más el WhatsApp, afirmación que el agente no puede sostener, sin pase a una persona ni aviso) · `RECLAMO` reconoce «foto/imagen/video/contenido… sin permiso/autorización/consentimiento», «no pueden/deben usar/utilizar/publicar… las fotos/la casa/el logo» y «esas fotos son de @cuenta» (comentario de carlita_p1 a las 18:42 UTC que no llegó al CRM: n8n `pDpaJSzBosjk2Are` falló con 402 de Vercel, sexto error del día) · pruebas con los casos reales y sus contrarios («¿se puede construir sin autorización municipal?») · commit en esta entrada. Resto de las 12 h: casos de Hawkay de la mañana y el mensaje de ausencia a Byron Cujano ya estaban en la bitácora.
- 2026-11-07 noche · 321 · comentario «pidieron autorización para ocupar esas fotos?» (publicación de Hawkay, 21:45 UTC) · error (salió «Las imágenes que usamos están autorizadas… cumplen con todos los permisos legales», falso) · ya corregido por otra sesión en ad76bcf (23:53 UTC: el agente nunca afirma permisos ni legalidad y la pregunta cuenta como acusación), con prueba en `redes-referente.test.ts`; sin cambio en esta corrida. Mismo lapso: DM largo de Hawkay Ecostays («Aclaramos algunos puntos… Tomamos nota de su compromiso de eliminarla hoy…», 21:31 UTC) quedó sin responder por la pausa de 12 h tras su respuesta automática (freno de bot); correcto, lo lleva Byron a mano. n8n `pDpaJSzBosjk2Are`: ningún error después de las 18:42 UTC.
- 2026-11-08 · 321 · una misma cuenta comentó «😎😎😎» en 7 publicaciones de IG en 90 s (18:54–18:56 UTC) · 5 buenas, 2 flojas · la cortesía dejó una frase sin venta en las 7 (correcto), pero en dos («El diseño interior lo decides tú» y «subestimar la mano de obra») salió solo «¡Así es!», que no tiene sentido como respuesta a un emoji y quedó repetido. Sin cambio de código: un solo caso; se vigila si la cortesía vuelve a quedarse con una afirmación suelta. Sin errores en n8n `pDpaJSzBosjk2Are` en las 12 h.
- 2026-11-09 · 321 · IG comentarios «😎😎😎» (2026-11-07 02:12 y 2026-11-08 18:55, 18:56 UTC, en «Si ya tienes el terreno…», «El diseño interior lo decides tú» y «subestimar la mano de obra») · floja (tercera vez: la cortesía dejó solo «¡Así es!», que no responde a nada) · en la cortesía, a un comentario sin palabras no le queda un sí suelto («así es», «exacto», «claro»…): sale la siguiente frase sin venta (p. ej. «El contenedor es tu base segura y el diseño interior queda a tu total gusto.») o «¡Gracias por comentar!» · prueba con el caso real · commit en esta entrada.
- 2026-11-09 · 321 · IG comentario «Que? No se entiende nada XD, (no es hate)» (reel de Lucía y la bañera con patas, 2026-11-08 01:58 UTC) · error (3 frases en un comentario público; máximo 2) · el control fijo deja en comentarios la primera frase y la del cierre con el enlace de la ficha (o la segunda si no hay) · prueba con el caso real · mismo commit. Resto de las 12 h (2026-11-08 20:11 a 2026-11-09 08:11 Ecuador): sin actividad; sin errores en n8n `pDpaJSzBosjk2Are` desde el 2026-11-07 18:42 UTC. Esta corrida usó `node_modules` propios en su worktree: los compartidos no tienen `@types/react-dom` (en `package.json` desde el 2026-11-04) y el build fallaba por eso.

### Semana del 2026-11-09
Fuente: `revision.mts 168` (2026-11-02 13:11 a 2026-11-09 13:11 UTC): 72 eventos — 59 respuestas, 10 ignorados, 3 marcados como sospecha de bot, 0 fallos. n8n `pDpaJSzBosjk2Are`: 6 ejecuciones con error, todas el 2026-11-07 entre 15:21 y 18:42 UTC (Vercel con 402 `DEPLOYMENT_DISABLED`); ninguna después.
- **321 Negocios Inmobiliario:** 40 respuestas (12 comentarios IG, 28 DM IG), 7 ignorados (bots ajenos y respuestas automáticas, bien ignorados), 0 fallos. Calificación: 23 error · 7 flojas · 10 buenas.
  - Errores: 10 del bucle con Byron Cujano (2026-11-04 05:09–05:11 UTC); 2 setters ajenos contestados (11-03); 5 reclamos de obra ajena (Stelar Suites ×3, Hawkay DM y comentario) con promesas en vez de pase a una persona; 3 comentarios sobre permisos («trabajamos con contenido propio o autorizado», «cumplen con todos los permisos legales»); «¿De que rubro es tu negocio?» con la entrega de Byron Cujano; «Cuál es el costo» con «el costo varía»; la lista de precios automática de Hawkay. Todos con su arreglo en esta bitácora.
  - Flojas: 4 DM de catálogo largo o cortado («tenes empresa de construccion», «Hola quiero más información», «Hola en la playa», «Algo asi»); 3 «😎😎😎» → «¡Así es!».
  - Preguntas que más se repiten: reclamos por uso de fotos u obra ajena: 7 (Stelar Suites 3, Hawkay y sus seguidores 4); comentarios de solo emojis: 8 (todos de una misma cuenta); «qué hacen / más información / ¿son constructora?»: 3; «Airbnb» (palabra clave): 3; precio o costo: 2 («Precio», «Cuál es el costo»).
  - Dato que falta: «Cuál es el costo» por DM sin publicación. Propuesta exacta para «Qué hace la marca» (a aprobar por Byron): «Si preguntan el costo sin decir de qué, se pregunta qué buscan (cargotectura, comprar, vender o administrar) y, si es cargotectura, se les dice que escriban PRECIO para recibir la lista vigente.» Sigue pendiente la del 2026-11-04: cambiar «construcción» por «desarrollo» (321 es desarrolladora).
  - Mejores respuestas para «Respuestas buenas de referencia»: «Buena vibra para proyectos inteligentes como este 😎» y «Esa actitud es la que define a los que saben invertir con inteligencia.» (2026-11-08, a «😎😎😎», una frase, del tema de la publicación, sin vender).
- **Byron Cujano:** 19 respuestas (1 comentario IG, 18 DM IG), 3 ignorados (bots ajenos, bien), 0 fallos. Calificación: 18 error · 1 floja · 0 buenas. Los 18 errores son respuestas a cuentas automáticas o a la propia 321: 9 del bucle, 4 al flujo de la guía «claude-ads», Jose y su guía SaaS, «Comenta: SISTEMA», el setter que preguntó el nicho, el mensaje de ausencia y su «Perfecto!». Floja: «Con tu imagen, te burlas de un post». Ninguna persona real escribió por DM a Byron Cujano esta semana. Sin preguntas repetidas ni datos faltantes; sin respuestas buenas para proponer.
- **AiUDA Academy y La Chochería:** sin actividad.
- **Cambios de la semana y si volvieron a pasar:** SPAM de guías frías (11-02) y `BOT_AJENO` (11-03): después se ignoraron 6 bots ajenos y ninguno se contestó salvo «rubro» (patrón nuevo, arreglado 11-05). `RECLAMO` (11-04): volvió con otras palabras el 11-05 y tres veces el 11-07; con cada arreglo sumó la forma nueva y desde el 2026-11-07 21:45 UTC no hubo reclamos sin pase. «El costo varía» (11-05), cortesía en DM (11-05), freno de bucle (11-04) y `AUTO_NEGOCIO` (11-07): no volvieron a pasar. «¡Así es!» suelto (vigilado el 11-08): sí volvió, arreglado hoy.
- 2026-11-10 noche · 321 · FB comentario «PERO QUE CABRONES» (reel `5126301544263242`, 23:17 UTC) · error de código (fallo, no de redacción) · n8n `pDpaJSzBosjk2Are` falló en «Normalizar Eventos» con «El CRM no devolvió cuentas propias»: la lectura de las fichas falló en la base (ese día la misma consulta tardó hasta 3,3 s) y `marcasRedes` devolvía lista vacía como si no hubiera marcas; el comentario no llegó al agente (única ejecución con error de 67 en las 12 h) · `marcasRedes` (`lib/redes-respuestas.ts`) reintenta una vez y, si la base sigue sin contestar, da error en vez de lista vacía (en `/api/meta/responder` eso además evita el «ninguna marca tiene esa cuenta» silencioso, que no deja traza ni alerta) · pruebas con base que falla · commit en esta entrada. El comentario era un insulto o broma sin pregunta: no hay nadie a quien atender a mano. Resto de las 12 h (13:11 a 01:11 UTC): 0 eventos en las 4 marcas.
- 2026-11-11 · 321 · FB comentario «terreno» de Diego Jose Meneses en el anuncio de Black Friday «…Escríbenos TERRENO y te mandamos el precio para tu terreno.» (12:29 UTC) · error (salió «Perfecto, te envío la info completa por», cortado a la mitad: la cortesía lo trató como saludo y cortó en la palabra «WhatsApp») · el control fijo ya no trata como cortesía un comentario que trae la palabra que la publicación pide en mayúsculas (`pideLaPalabra`, `lib/redes-respuestas.ts`): sale la respuesta completa con el cierre; y el corte de la cortesía nunca termina en «por», «al», «de»… · pruebas con el caso real · commit en esta entrada. Queda para Byron: a esa persona le llegó la frase cortada y no recibió el precio (debió recibir la invitación a wa.me/593963970078). Causa de fondo, fuera de esta revisión: el anuncio no existe como pieza en el sistema (`/api/meta/palabra-clave` devolvió «publicación de Facebook sin pieza en el sistema»), así que TERRENO no tiene respuesta ni privado aprobados y lo contesta la voz de la marca. Mismo lapso, 321 IG DM, dos flojas de una misma persona: «AIRBNB» (01:18 UTC) → 3 frases de catálogo que empiezan «321 Soluciones Inmobiliarias SAS ofrece…»; y «tengo un departamento en salinas y un terreno en puntacarnero…» (01:30 UTC) → «diseño, construcción y venta» (321 es desarrolladora) y «déjanos tu número para coordinar». Mismo patrón del 2026-11-03/04/05 (catálogo en DM); sin cambio de REGLAS: `probar-respuestas.mts` solo prueba comentarios y no se puede medir el antes/después. Sin errores en n8n `pDpaJSzBosjk2Are` en las 12 h.
- 2026-11-12 · 321 · FB comentario «PRECIOS» en el anuncio de Black Friday «Esperar te cuesta al menos $4.081… hoy $36.728 + IVA… Escríbenos PRECIO y te ma[ndamos]…» (20:06 UTC) · floja (sin romper reglas: lleva a wa.me/593963970078 y el control fijo lo dejó en 2 frases) · salió «Te paso toda la info por WhatsApp para que veas el detalle exacto de tu casa ideal. Escríbenos allí wa.me/593963970078 o déjanos tu número y te contactamos directo.»: no usa el precio y la fecha que SÍ están en la publicación, mezcla «te paso» con «escríbenos» y pide el número en un comentario público (quedaría a la vista de todos). Sin cambio de código: `probar-respuestas.mts` toma comentarios de IG y no reproduce este caso, así que no se puede medir el antes/después de una regla. Segundo anuncio de Black Friday con «Escríbenos PALABRA» que no existe como pieza en el sistema (antes TERRENO, 2026-11-11): la palabra no tiene respuesta ni privado aprobados y la contesta la voz de la marca; queda para Byron/la sesión de anuncios dar de alta esos anuncios como piezas con su palabra. Sin errores en n8n `pDpaJSzBosjk2Are` en las 12 h.
- 2026-11-13 · Byron Cujano · IG DM «Ella !!! 😏» (04:38 UTC, sin publicación ni contexto previo en la traza) · floja · salió «¡Listo! Aquí estamos para lo que necesites. ¿En qué te puedo apoyar hoy?»: «¡Listo!» no responde a nada y la pregunta es genérica (serviría para cualquier mensaje). Sin cambio de código: un solo caso; se vigila si la IA vuelve a abrir con «¡Listo!» ante un mensaje que no pide nada. Única actividad de las 12 h (01:11 a 13:11 UTC) en las 4 marcas. No se pudieron leer las ejecuciones de n8n `pDpaJSzBosjk2Are` (el conector respondió con error en tres intentos); la traza del CRM no registra fallos en ese lapso.
- 2026-11-15 · Byron Cujano · IG DM, ráfaga de 3 mensajes de una misma persona en 2 s (02:05 UTC): «Bebe», «Asoma», «Jaja» · «Jaja»: floja (salieron 4 frases de venta —IA inmobiliaria, consultoría, WhatsApp, «¡Seguimos en contacto!»— a una risa: en un DM la risa contaba como «tema» y no pasaba por la cortesía) · la risa («jaja», «jeje», «jsjs», «xd», «lol») cuenta como saludo en `lib/redes-respuestas.ts`: en un privado sale una frase sin venta («😄 Me alegra que te haya gustado el mensaje.») · prueba con el caso real · commit en esta entrada. «Bebe» → «¡Qué lindo mensaje! ¿En qué puedo ayudarte hoy?» y «Asoma» → «Asoma, ¿en qué te puedo ayudar?…» + catálogo y WhatsApp: flojas (genéricas; tomó «Asoma» como nombre). Sin cambio: parecen mensajes personales a Byron (mismo tono que «Ella !!! 😏» del 2026-11-13), no clientes; y las 3 se contestaron por separado, con el WhatsApp dos veces seguidas. Sin errores en n8n `pDpaJSzBosjk2Are` en las 12 h.
- 2026-11-16 · 321 · IG comentario «Quién invito al desgraciado que caga con la puerta abierta?» (reel de plantas «No abras el baño frente a la mesa», 02:26 UTC) · floja · es una broma sobre el tema del reel y salió «Esa es una de las situaciones incómodas que buscamos evitar con buen diseño… escríbenos por WhatsApp…»: no sigue el chiste y vende a quien solo bromeó. Sin cambio: un solo caso; se vigila si la IA vuelve a vender a comentarios de humor en los reels de plantas. Resto de las 12 h: «Me podrían ayudar con más información?» (casa de campo de 120 m², 19:50 UTC) → buena (2 frases, lleva a wa.me/593963970078); 1 setter ajeno («ahí vi que comentaste… cuánto tiempo llevas en el sector inmobiliario?») ignorado bien. Sin errores en n8n `pDpaJSzBosjk2Are`. Corrida en worktree propio: la carpeta principal tiene `node_modules` vacía (no se tocó).
- 2026-11-16 · 321 · IG DM «cuentame para ver como te puedo ayudar / estas captando propiedades por referidos, prospección en frio o anuncios» (11:04 UTC, setter de otra cuenta que prospecta a la marca) · error (no se reconoció como bot ajeno; el setter de 321 contestó «¡Gracias por tu interés! Soy el asistente de 321…» —frase prohibida— y le pidió su terreno, m² y escrituras) · `BOT_AJENO` reconoce a quien pregunta cómo capta la marca sus clientes o propiedades («estás captando/consiguiendo… por referidos, anuncios, en frío», «prospección en frío»); y el privado del setter, que no pasa por `filtrar`, ahora sale sin frases prohibidas (`sinProhibidas`, aplicado en `/api/meta/responder`; si todo era prohibido se deja tal cual) · pruebas con el caso real y sus contrarios («¿me ayudan a captar clientes?», «busco propiedades en Cumbayá») · commit en esta entrada. Mismo lapso, 321 IG DM de Ronald (03:34 UTC, 4 mensajes, el setter): ráfaga de 3 mensajes contestada por separado en 3 s con las mismas preguntas; «Similares a este» → preguntas de venta de terreno («¿qué precio esperas por tu terreno?») a quien quiere construir 3 lofts (floja); «Está. En qué ciudad» → «Tu proyecto es en Guayaquil, ¿verdad?», no contesta lo que preguntó (floja); «Tengo en mente 3 loft» y «Si a mi nombre» → buenas. Sin cambio: es la redacción del setter (`lib/setter-redes-servidor.ts`, fuera de esta revisión) y la ráfaga ya se anotó el 2026-11-15. Sin errores en n8n `pDpaJSzBosjk2Are` en las 12 h.

### Semana del 2026-11-16
Fuente: `revision.mts 168` (2026-11-09 15:00 a 2026-11-16 15:00 UTC): 20 eventos — 17 respuestas, 3 ignorados, 0 fallos. n8n `pDpaJSzBosjk2Are`: la búsqueda de hoy no devuelve ejecuciones con error en la semana; la bitácora registra una el 2026-11-10 23:17 UTC («Normalizar Eventos», base sin contestar), arreglada ese día.
- **321 Negocios Inmobiliario:** 13 respuestas (5 comentarios: 3 FB y 2 IG; 8 DM IG), 2 ignorados (setters ajenos, bien), 0 fallos. Calificación: 2 error · 6 flojas · 5 buenas.
  - Errores: «terreno» en el anuncio de Black Friday salió cortado («…te envío la info completa por», 11-11) y el setter ajeno «estás captando propiedades…» contestado con «¡Gracias por tu interés!» (11-16). Los dos con su arreglo.
  - Flojas: DM de catálogo («AIRBNB», «departamento en Salinas y terreno en Punta Carnero», 11-11: «construcción», «déjanos tu número»); «PRECIOS» (11-12, no usó el precio ni la fecha del anuncio y pidió el número en público); la broma «Quién invitó al desgraciado…» respondida con venta (11-16); Ronald: «Similares a este» y «En qué ciudad» (11-16).
  - Preguntas que más se repiten: pedir información o precio con una palabra («terreno» ×2, «PRECIOS», «AIRBNB», «¿Me podrían ayudar con más información?»): 5; quiere construir en su terreno o casa (Salinas/Punta Carnero, suites atrás de una casa, 3 lofts en Guayaquil): 3; setters de otras cuentas que prospectan a 321: 3.
  - Dato que falta: Ronald preguntó «¿En qué ciudad?» (dónde construye 321) y el agente no tenía con qué contestar. Propuesta para «Qué hace la marca» (Byron pone las ciudades reales; no se escribe sin su dato): «Construimos en [ciudades donde 321 construye]; en otra ciudad se revisa el caso en la videollamada.» Siguen pendientes las del 2026-11-04 («construcción» → «desarrollo») y del 2026-11-09 (costo sin decir de qué → preguntar qué busca y ofrecer PRECIO).
  - Mejores respuestas para «Respuestas buenas de referencia»: comentario «Terreno» (11-11) → «Para enviarte el precio exacto para tu terreno, escríbenos por WhatsApp al wa.me/593963970078 con la palabra TERRENO. Así te damos todos los detalles y el descuento Black Friday antes del viernes.»; DM «¿las suites la puedes construir atrás de una casa?» (11-14) → «¡Claro! Si tienes terreno propio con escrituras y espacio suficiente, podemos construir las suites atrás de tu casa sin problema. ¿Me compartes tu nombre y tu número de WhatsApp, y me cuentas en qué ciudad sería…?»
- **Byron Cujano:** 4 respuestas (DM IG), 1 ignorado («enviame "GTA" nuevamente y te paso el recurso», bot ajeno, bien), 0 fallos. Calificación: 0 error · 4 flojas · 0 buenas («Ella !!! 😏», «Bebe», «Asoma», «Jaja»: mensajes personales contestados como cliente; «Jaja» arreglado el 11-15). Sin preguntas de clientes ni datos faltantes; sin respuestas buenas para proponer.
- **AiUDA Academy y La Chochería:** sin actividad.
- **Cambios de la semana y si volvieron a pasar:** reintento de `marcasRedes` (11-10): ningún error de n8n después. `pideLaPalabra` (11-11): «Terreno» (11-11 16:58) y «PRECIOS» (11-12) salieron completos; no volvió a cortarse. Risa como saludo en DM (11-15): no hubo otra risa. Bot que prospecta y frases prohibidas del setter: arreglado hoy. «¡Así es!» suelto y máximo 2 frases (11-09): no volvió a pasar (no hubo comentarios de solo emojis; «PRECIOS» quedó en 2 frases).
- 2026-11-18 · 321 · IG comentario «Betia pues esa comida tiene fin o no?» (02:56 UTC) · error de servicio (fallo, no de redacción) · la IA no respondió: OpenAI devolvió «You have no credits remaining» y el comentario quedó sin respuesta y **sin aviso** (solo la traza; n8n no marca error) · `/api/meta/responder` ahora avisa a Byron (notificación importante de marketing, «el agente no pudo responder», con el texto y el error) cada vez que la IA falla, para que conteste a mano · commit en esta entrada. Queda para Byron: recargar créditos de OpenAI (sin eso el agente no contesta comentarios ni privados de ninguna marca) y, si quiere, responder ese comentario. Única actividad de las 12 h (2026-11-17 20:00 a 2026-11-18 08:00 hora local) en las 4 marcas. Sin errores en n8n `pDpaJSzBosjk2Are`.
- 2026-11-18 noche · Byron Cujano · IG DM del setter de otra cuenta «Acabo de ver que comentaste mi reel, por las dudas. Es esta la cuenta que queres crecer o tenés otra?» (22:39 UTC) · error (`BOT_AJENO` ya lo reconoce, pero `/api/meta/responder` llamaba a la IA antes del control fijo: con OpenAI sin créditos quedó como «fallo» y el aviso nuevo le pidió a Byron que le respondiera a un bot) · spam, bots y respuestas automáticas de otra cuenta (`noResponder`) se ignoran en la ruta antes de la llamada a la IA (también ahorra la llamada) · prueba con el caso real · commit en esta entrada. Mismo lapso, Byron Cujano IG DM «Hola Byron que tal estás?» (22:38 UTC): fallo por OpenAI sin créditos, sin respuesta; queda para Byron contestarle a mano. **OpenAI sigue sin créditos**: el agente no contesta en ninguna marca hasta que se recarguen. Sin errores en n8n `pDpaJSzBosjk2Are` en las 12 h.
- 2026-11-19 · 321 · IG DM de otra cuenta «Muy buenas crack!! Aquí tienes cómo tengo montado el equipo de IA en la oficina… y la plantilla para que hagas tu cuenta https://… Y tú si pudieras quitarte un trabajo de encima mañana, cuál sería?» (17:39 UTC) · error (no se reconoció como bot ajeno: llegó a la IA, falló por OpenAI sin créditos y el aviso de fallo le pidió a Byron contestar a un bot) · `noResponder` ignora el recurso que otra cuenta entrega en frío (plantilla, guía, recurso, ebook, masterclass… con «aquí tienes / te dejo / te paso…») cuando trae enlace · prueba con el caso real y sus contrarios («¿tienen una plantilla de contrato?», «aquí tienes la foto de mi terreno https://…») · commit en esta entrada. Única actividad de las 12 h (2026-11-19 07:10 a 19:10 UTC) en las 4 marcas: 0 respuestas. **OpenAI sigue sin créditos** (tercer día): el agente no contesta en ninguna marca. No se pudieron leer las ejecuciones de n8n `pDpaJSzBosjk2Are`: el conector de n8n quedó desconectado (hay que reconectarlo en la configuración de conectores).
