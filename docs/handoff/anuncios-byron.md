# HANDOFF · Anuncios de Byron Cujano (@soybyroncujano)

> Área: pauta de la marca personal de Byron. Solo Byron: nunca 321 ni AiUDA (cada una tiene su subsesión de anuncios).
> El sistema inmobiliario para colegas lo vende Byron **a través de AiUDA**: lo pauta la subsesión de AiUDA, no esta.
> Nada se activa, gasta, publica ni se envía a clientes sin el «dale» de Byron.

## 2026-11-10 · Las 20 piezas (ola 1 y ola 2) cargadas en el CRM, POR APROBAR y SIN FECHA REAL

Orden de Byron, relayada por ADS: «todo lo que creamos para anuncios quiero que se vea en mi sistema y se programe para publicar…
además de lo que ya esté programado».

Script: `scripts/anuncios/byron/registrar_crm.py`. Se puede volver a correr: actualiza por `parametros.anuncio_clave` y nunca toca una
pieza aprobada o publicada. Tiene `--probar`.

- **Cola:** 20 filas en `publicaciones_programadas` (`parametros.campana = anuncios-byron`), en `estado por_aprobar`.
  - Cuenta de Byron: `cuenta_ig 17841401168631269`, página `310473578814746`, `marca_id` de su ficha.
  - Plataformas: Instagram y Facebook.
  - Contenido:
    - ola 1: A, B, C, F, G, H e I, como publicación de una imagen;
    - ola 2: P1–P4 como publicación de una imagen, C1–C3 y V3 como carrusel, R1–R3, V1 y V2 como reel con portada.
  - Las imágenes van en JPEG, porque Instagram no acepta PNG por URL.
  - Las otras 31 piezas de @soybyroncujano no se tocaron.
- **Biblioteca:** 20 filas `tipo archivo`, con las etiquetas `anuncio`, `anuncios-byron`, `soybyroncujano`, `por-aprobar` y `ola-N`.
  Llevan el texto, la palabra, el enlace del regalo y el id de la pieza en la cola.
- **FECHA:** la columna no admite vacío. Por eso llevan **2099-12-31** y `parametros.fecha_por_confirmar = true`.
  - Si alguien las aprueba, quedan programadas para 2099 y no salen.
  - En el calendario no aparecen, pero sí en «Por aprobar».
  - Cuando ADS o Byron confirmen la fecha («máximo hasta el 11 de noviembre»), se cambia `fecha_programada`. Nunca hay que dejarles una
    fecha pasada: «Aprobar» conserva la fecha y el publicador la sacaría en 2 minutos.
- **Cierre orgánico:** «Comenta PALABRA y te lo mando por mensaje directo» (el WhatsApp de Byron sigue sin decidir).
  - Es la misma vía de las piezas de Byron que ya se publican: `parametros.palabra_clave`, y `/api/meta/palabra-clave` responde el
    comentario y manda el mensaje directo.
  - El mensaje directo lleva el enlace del regalo: `entregable` de tipo landing `crm.321archlab.com/byroncujano/regalo-…`, con
    `utm_content` igual al código de la pieza.
  - Las 8 páginas de regalo responden 200.
- **Palabra cambiada:** el anuncio F de la ola 1 pasa de PREVENTA a **VENDO**, porque PREVENTA ya es la palabra de un carrusel
  publicado de Byron (2026-11-06). En Meta, el anuncio en borrador F sigue con PREVENTA por WhatsApp.
- **Lo que no comprobé:** que el agente de redes de n8n atienda los comentarios de @soybyroncujano. Sus piezas ya publicadas usan la
  misma vía (PRESUPUESTO, MADRUGADA…), pero no revisé que esos comentarios se hayan atendido.

## 2026-11-09 (noche, 3) · Los 5 reels con voz de Gemini 3.8, efectos reales y sin música

Cerrado lo que quedó a medias en la sección de abajo, como pidió ADS.

- **Voz:** las 5 voces van con `gemini-3.8-flash-tts`, voz Charon, porque tiene cuota propia.
  - También rehice CROQUIS, para que las cinco suenen iguales.
  - A los modelos 3.x solo se les manda el texto: la dirección de tono la leerían en voz alta.
  - Transcribí las cinco y todas dicen el guion completo. «Truco» ya se oye claro.
  - Las voces saneadas están en `ola2/audio/voz-gemini/`.
- **Sin música:** se usan efectos y ambientes reales de `~/estudio-sonidos` (Sonniss GDC: royalty-free y sin atribución; Kenney: CC0),
  elegidos a mano en `audio/mezcla_reels.py`:

  | Reel | Ambiente |
  |---|---|
  | CROQUIS | Obra en la calle |
  | OBJECIÓN | Patio tranquilo |
  | MINUTOS | Patio tranquilo |
  | IDEAS | Ciudad suave |
  | TRUCO | Industrial oscuro |

  - Mezcla cerca de −16 LUFS, con fundido de salida.
  - Si Byron aprueba música con licencia, se agrega encima.
- **Duraciones:** CROQUIS 14 s, OBJECIÓN 16,5 s e IDEAS 16 s no cambian. TRUCO dura 17,6 s y MINUTOS 18,5 s porque se sostiene el cuadro
  final unos 1,5 s.
- **Ola 2:** `ola2.json` ya no dice «ilustrativo» en ninguna parte.

## 2026-11-09 (noche, 2) · Voz de Gemini, sin «ejemplo ilustrativo» · A MEDIAS: falta cuota

Byron: «la voz está horrible, robótica» (la clonada con Chatterbox) y «nunca ejemplo ilustrativo, hipotético ni supuesto».

- **Hecho:**
  - Quité «EJEMPLO ILUSTRATIVO» de TRUCO y MINUTOS.
  - TRUCO ya no dice «doce departamentos»: dice «Hace departamentos» y el edificio no lleva número.
  - Volví a renderizar los dos a `reels/mudos/` (sin audio, fuera de git).
- **Voz:** Gemini `gemini-2.5-flash-preview-tts` con dirección «hombre ecuatoriano, empresario, cercano y seguro».
  - `audio/voz_reels.py` llama solo a Gemini: si no hay voz, se para. Nunca cae a la voz local ni a OpenAI.
  - Hice 3 muestras con el guion de CROQUIS (Charon, Orus, Algenib) y las 3 sonaron naturales al transcribirlas.
  - Elegí **Charon**: acento latinoamericano y la toma más fluida (13,3 s).
  - CROQUIS ya tiene su voz (la muestra de Charon).
- **Faltan 4 voces** (OBJECIÓN, IDEAS, TRUCO, MINUTOS): las dos llaves dieron
  `GenerateRequestsPerDayPerProjectPerModel-FreeTier`. Son 10 al día por llave, compartidas por las 3 sesiones, y se reinician
  unas 12 h después del 2026-11-09 ~15:00. Para seguir: `python voz_reels.py --voz Charon r2-objecion r3-ideas v1-truco v2-minutos`.
- **Música:** no hay ninguna pista con licencia.
  - La Biblioteca no tiene filas `sonido` + `musica-licencia`.
  - `~/estudio-sonidos` solo trae efectos y ambientes de Kenney y Sonniss, no música.
  - Sin música de banco no se mezcla con `musica()` por código: falta que Byron suba pistas a Biblioteca → Música con licencia
    (por ejemplo, Sound Collection de Meta) o que se decida otra salida.
- **Guiones para que Byron grabe su voz:** `ola2/guiones.md`.
- **Los MP4 en git siguen siendo los de la voz clonada** hasta tener las 5 voces y la música: no se reemplazaron a medias.

## 2026-11-09 (noche) · Ola 2: audio en los 5 reels

Byron revisó la página y dijo «está sin audio». Ahora R1, R2, R3, V1 y V2 tienen la voz de Byron, clonada en su PC
(`motor/estudio_audio.voz_wav(texto, "Byron")`, Chatterbox, sin cuota), con música y sonidos de `mezclar()`. La imagen no se tocó.

- **Voz:** se usó con el estudio en `listo: true` y la tarjeta casi libre. Esta sesión es la única que usa la voz local.
- **Guion:** primera persona, sin cifras nuevas, pasado por `pronunciar()`. Una toma por reel, saneada con `sanear()`.
- **Comprobación:** cada toma se transcribió con Gemini y se repitió la que tenía fallos. Las que empiezan con «¿» perdían el arranque, así que se reescribieron sin pregunta inicial.
- **Música:**

  | Reel | Música y sonidos |
  |---|---|
  | TRUCO | Oscura, con tensión |
  | MINUTOS | Ligera |
  | CROQUIS | De suspenso a épica |
  | OBJECIÓN | Tranquila, con un sonido por burbuja |
  | IDEAS | Alegre, con un «tic» por parada |

- **Duración:** la voz no se aceleró. TRUCO (18,9 s) y MINUTOS (20,1 s) sostienen el cuadro final unos 3 s.
- **Archivos:** los MP4 mudos quedan en `ola2/reels/mudos/` (fuera de git) para volver a mezclar. Los guiones y el plan de sonidos están en `ola2/audio/voz_reels.py` y `ola2/audio/mezcla_reels.py`. Las rutas de trabajo apuntan a la carpeta temporal de la sesión: hay que cambiarlas para volver a correrlos.

## 2026-11-09 (tarde) · Ola 2: 3 recreaciones de virales de los guardados de Byron, por revisar

ADS pasó los guardados virales (vistas ≥ 10 × seguidores; tabla en `docs/handoff/anuncios.md` §2026-11-09). Se recrearon 3, con la estructura viral intacta y el tema inmobiliario. Todo está en `ola2.json` (V1–V3):

- **V1 · TRUCO** (reel de 16 s): recrea el.lado.sucio.del.dinero, `De_ygNEhQ-d` (4,1 M, 60×). «Formas poco obvias de ganar con un terreno, parte 1»: terreno → 12 departamentos (ilustrativo) → preventa → banco. Regalo: crédito puente.
- **V2 · MINUTOS** (reel de 17 s): recrea eventos_aprender, `DfCGFIQqI38` (255 K, 16×). «¿Por qué tantos piden información y nunca contestan?»: cuadrícula que se apaga y la regla de los 5 minutos. Regalo: guion de llamada.
- **V3 · EQUIPO** (carrusel de 7 láminas): recrea jaimejjat, `DfQlMxno3N1` (216 K, 13,5×). «Promotor, constructor, fiscalizador… ¿quién hace qué?». Regalo: presentación para inversionistas.

El navegador integrado no tiene sesión de Instagram: los originales se vieron por fotogramas y texto, sin audio. Las tres piezas salen sin voz.

## 2026-11-09 · Ola 2: 10 creativos nuevos, POR REVISAR (nada subido a Meta)

Orden de Byron vía ADS: «dame más sin borrar las que ya existen… fotos, reels, carruseles… busca en la Ads Library qué funciona».
Todo está en `scripts/anuncios/byron/ola2/`, con el índice en `ola2.json`: por pieza, el ángulo, el referente con enlace, por qué
engancha, el texto, la palabra y qué revisar. Los 7 de la ola 1 y la campaña en borrador siguen intactos.

| | Formato | Palabra | Regalo |
|---|---|---|---|
| P1 | Foto, duotono periódico (Byron al teléfono) | GUION | regalo-llamada |
| P2 | Foto, libreta de obra (Byron con el maestro) | ARRANQUE | regalo-arranque-obra (no tenía anuncio) |
| P3 | Foto, lujo silencioso en arco (retrato en la calle) | SOCIO | regalo-inversionistas |
| P4 | Foto, pantalla partida lima (Byron en la pizarra) | PROMPTS | regalo-mercado |
| R1 | Reel 14 s, cámara por las obras hasta el plano | CROQUIS | regalo-anteproyecto |
| R2 | Reel 16,5 s, chat de objeciones sobre su retrato | OBJECION | regalo-llamada |
| R3 | Reel 16 s, ruleta de ideas y foto en escenario | IDEAS | regalo-lanzamiento |
| C1 | Carrusel de 6 láminas, preguntas de inversionista | PREGUNTAS | regalo-inversionistas |
| C2 | Carrusel de 6 láminas, mensajes durante la obra | AVANCE | regalo-entrega |
| C3 | Carrusel de 6 láminas, libro contable para el banco | TASA | regalo-credito-puente |

- **Referentes (Ads Library, API):**
  - Enrique V Urdaneta Real Estate, «El error costó $280,000»: activo desde el 10-jun.
  - Baker House: 12 versiones activas del mismo mensaje.
  - Lyda F Gallego: guía descargable, 40 días activa.
  - Pampanga Property Guide: activa desde el 23-jul.

  La vista de cada anuncio en el navegador devuelve 403, así que solo hay título, fecha y versiones.
- **Fotos reales, no IA.** Higgsfield pide un plan pagado y la llave de Google AI tiene agotada la cuota de imágenes (429). No se gastó nada en ninguno de los dos.
- **Reels sin audio.** Se renderizaron con HyperFrames; voz y música quedan pendientes. Los carruseles siguen el método y las reglas de la fábrica (doc 42), pero no pasaron por la cola del estudio local.
- **Palabras:** no chocan con AiUDA, ni con Black Friday, ni con la ola 1. Como todas, necesitan que el agente que atienda el WhatsApp las conozca (pendiente de la ola 1).
- **Siguiente paso:** la sesión madre las pone en la página única de creativos. Byron elige cuáles entran al conjunto de $1,50/día. No se sube nada antes de su visto bueno.

## 2026-11-08 (noche) · Campaña a WhatsApp de $1,50/día creada EN BORRADOR (LEER antes de activar)
Decisión de Byron (vía sesión madre ADS): techo de $6/día entre las tres marcas → 321 $3 (Black Friday), **Byron $1,50**, AiUDA $1,50.
Byron: un solo conjunto, los 7 regalones, **optimiza a conversaciones de WhatsApp**, nada de Black Friday, en pausa hasta su «dale».
Esto reemplaza la propuesta anterior de $10/día al registro (sigue abajo como historia).

| Objeto | ID | Estado |
|---|---|---|
| Campaña «BYRON · Regalos → WhatsApp» (Interacción) | `120254829512010528` | borrador (no publicada, no gasta) |
| Conjunto «Ecuador amplio · 7 regalos · WhatsApp» · $1,50/día · conversaciones · Advantage+ · 25–65 · excluye «ya registrados» | `120254829512290528` | borrador |

| Anuncio | Palabra (mensaje ya escrito al abrir WhatsApp) | Creativo WA | Anuncio |
|---|---|---|---|
| A · cartel suizo · guion para inversionistas | `Hola Byron, quiero el regalo: INVERSIONISTA` | `1105259755682854` | `120254829512730528` |
| B · terminal · 20 prompts de mercado | `… MERCADO` | `1448163524068739` | `120254829513130528` |
| C · expediente · crédito puente | `… PUENTE` | `1118426851081909` | `120254829513240528` |
| F · retrato · guion de preventa | `… PREVENTA` | `1100548169275158` | `120254829513370528` |
| G · calendario · lanzamiento 30 días | `… LANZAMIENTO` | `1916054376432196` | `120254829513440528` |
| H · calco · control del anteproyecto | `… ANTEPROYECTO` | `4470095279875505` | `120254829513530528` |
| I · revista · entrega y cierre | `… ENTREGA` | `1808880936680273` | `120254829513580528` |

Texto de cada anuncio = el del creativo original + «Escríbeme PALABRA por WhatsApp y te lo mando.» Imagen = la misma PNG de `creativos/png/`.
Creativos armados por la API con `page_welcome_message` (autofill), igual que `api/ads-manager` (script en el scratchpad de esta sesión, `ctwa.mjs`).
Los creativos con enlace al regalo (tabla de abajo) siguen en la biblioteca, sin anuncio.

**Bloquea activar (no es de esta sesión resolverlo):**
1. **La página de Byron no tiene un WhatsApp conectado** (Graph no devuelve número). Sin eso, Meta rechaza publicar. Byron conecta el número en
   la página «Byron Cujano Consultor y Mentor en IA» → Configuración → WhatsApp. ¿Cuál? Hoy el único es 593 98 566 3057 (compartido con AiUDA,
   nombre visible rechazado por Meta).
2. **Si es el 3057, contesta el agente de AiUDA**: no conoce estas 7 palabras (lista `academy_config · aiuda_palabras_anuncio`, la edita
   Anuncios AiUDA) y su regla es «nada inmobiliario». Hay que cargar las 7 palabras con su regalo (`/byroncujano/regalo-…`) y un «modo Byron»
   en la respuesta — lo hace la sesión del agente de AiUDA, no esta. Sin eso, el lead de Byron cae en el setter de IA para empresas.
3. Medición: las conversaciones de WhatsApp no pasan por el píxel; el `ctwa_clid` y las etapas por CAPI son de la sesión madre.

**Corte con $1,50/día** ($10,50/semana entre 7 anuncios): Meta concentra el gasto en 1–3 anuncios; no se pausa por anuncio la primera
semana. A los 7 días se mira costo por conversación y cuántas pidieron diagnóstico/visita; con datos, se dejan los 3 mejores.

## 2026-11-08 · Arranque: activos, píxel propio, 7 creativos regalones y plan (LEER si vas a tocar pauta de Byron)

### Activos verificados en Meta
| Activo | ID | Estado |
|---|---|---|
| Cuenta publicitaria | «Publicidad Byron Cujano» `act_439553886834260` | Activa, con medio de pago, nunca gastó |
| Página de Facebook | «Byron Cujano Consultor y Mentor en IA» `310473578814746` | Es la dueña de @soybyroncujano. No aparece en la lista de páginas «promocionadas» de la cuenta porque nunca pautó; sirve igual (Byron tiene permiso de anuncios sobre ella) |
| Instagram | @soybyroncujano `17841401168631269` | 2.696 seguidores, 240 publicaciones. Ya disponible en la cuenta de Byron |
| Píxel | **«Byron Cujano» `690860821360424`** | Era «VACIO 3» (nunca usado). Renombrado, compartido con la cuenta de Byron y con **coincidencia avanzada automática encendida**. No se pudo crear uno nuevo por API: el negocio no ha aceptado los términos de píxel (error 1784018) |

### Separación del píxel (hecho, commit `fbed7f1`)
- Antes: la página `/byroncujano` disparaba el píxel de 321 (`LANDINGS_PIXEL_ID || META_PIXEL_ID`) en el navegador, en el Lead/LeadCalificado por CAPI y en el Purchase. Las audiencias y la optimización de Byron se mezclaban con las de 321.
- Ahora: `ajustes.pixel_id` por página (dato, no código: sirve para cualquier empresa). `pixelDePagina()` en `lib/pagina/base.ts` es el único lugar; lo usan `servidor.ts` (navegador), `api/publico/pagina/registro` (Lead/LeadCalificado) y `lib/pagina/compras.ts` (Purchase). Vacío = el de las landings, como antes.
- Panel: Mi página → «Píxel de Meta de tu página» con su ayuda (`glosario.ts` → `pixel_pagina`).
- Dato puesto: `pagina_personal.ajustes.pixel_id = 690860821360424` para `byroncujano`.
- **En producción (verificado 2026-11-08):** `/byroncujano` ya carga `690860821360424` y no el de 321. Falta comprobar con un registro de prueba que el Lead llegue al píxel de Byron (Administrador de eventos → Probar eventos) y borrar ese registro después.

### WhatsApp: diagnóstico (sin tocar nada; el agente es de otra sesión)
- Byron y AiUDA comparten **593 98 566 3057** a propósito (doc 43: «AiUDA es la marca con la que Byron presta sus servicios»).
- **El choque real:** la regla de AiUDA dice «nunca ofrecer nada inmobiliario», y Byron vende consultoría de desarrollo inmobiliario, mentoría, visita e informes de predio. Un lead de Byron que pregunta por su terreno llega a un agente que no puede atenderlo.
- **Propuesta (decide Byron):**
  1. **Ya, sin cambiar números:** los anuncios de Byron no mandan a WhatsApp sino a su página (regalo → registro), que ya registra el lead con origen «Página personal de Byron». El WhatsApp solo aparece después del registro, con la referencia `(Ref: P-byroncujano-…)`. Así esta campaña no depende del agente.
  2. **Siguiente:** que el agente de AiUDA lea esa referencia y atienda en «modo Byron» (la persona, ambas líneas), o un número propio para Byron. Lo decide Byron y lo hace la sesión del agente de AiUDA.

### Productos de Byron que se pueden pautar (precios solo de `catalogo_aiuda`, marca «Byron Cujano»)
Diagnóstico de tu negocio con IA (gratis) · Visita presencial con Byron 90 min ($250) · Mentoría 1 a 1, 90 días ($1.500) · Informe del predio ($65) · Factibilidad ($59) · Estimación de valor ($20) · Valor del suelo ($15) · Lista de lotes ($25) · Estudio de mercado + Index ($2.500 + $120/mes).
**No están en el catálogo y no se pautan con precio hasta que Byron los cargue:** consultoría de IA inmobiliaria, capacitaciones de IA aplicada y gestión, desarrollo de sistemas IA y «súper inteligencias» como servicio de Byron. (La capacitación de $400 es de AiUDA.)

### Estructura propuesta (escalera de valor)
1. **Regalos → registro (frío, Ecuador amplio, Advantage+).** Objetivo Clientes potenciales, optimiza el evento `Lead` del píxel de Byron. Un conjunto, 7 anuncios distintos; excluye a los ya registrados (180 días). El registro dispara Lead y, si califica, `LeadCalificado`; el lead entra al CRM con su anuncio (`utm_content={{ad.id}}` → `anuncio_id`).
2. **Calentamiento → oferta (tibio).** Público: interactuaron con @soybyroncujano en 365 días + visitantes de su página en 180 días, menos los registrados. Lleva al diagnóstico gratis y, después, a la visita ($250) y la mentoría ($1.500). Se crea cuando el conjunto 1 tenga datos.
3. Cuando haya ≥ 50 `LeadCalificado` por semana, se pasa la optimización del 1 a `LeadCalificado` (conversión personalizada).

### Públicos creados (cuenta de Byron)
| Público | ID |
|---|---|
| IG @soybyroncujano · interactuaron 365 d | `120254827889230528` |
| Visitantes de su página · 180 d (píxel de Byron) | `120254827889820528` |
| Ya registrados (Lead) · 180 d · para excluir | `120254827890200528` |

### Creativos (7, cada uno de «otro diseñador»; solo se repite la firma BYRON/CUJANO, lima y lava)
Fuente en `scripts/anuncios/byron/creativos/*.html` (HTML → PNG 1080×1350), PNG en `png/`. Botón «Descargar» al regalo de su página.

| | Estilo | Regalo (URL) | Creativo Meta |
|---|---|---|---|
| A | Cartel suizo editorial (papel caqui, número gigante) | `/byroncujano/regalo-inversionistas` | `2267625703820002` |
| B | Terminal de código (noche, monoespaciada) | `/regalo-mercado` (20 prompts) | `1493755499626549` |
| C | Expediente de banco (hoja mecanografiada, sello) | `/regalo-credito-puente` | `1586994736514312` |
| D | Producto limpio (teléfono con chat) | `/regalo-whatsapp` (12 mensajes) | `1105461432116230` |
| E | Lámina técnica azul (plano con cotas, lote ilustrativo) | `/regalo-kit` (Kit de IA inmobiliaria) | `1136021292457630` |
| F | Retrato de cine (foto real de Byron, letra a mano) | `/regalo-llamada` (guion de preventa) | `1113241795103238` |
| G | Calendario pop (lima, bloques de color) | `/regalo-lanzamiento` (plan 30 días) | `4476037655984418` |

| H | Croquis en papel de calco (lápiz, notas a mano) | `/regalo-anteproyecto` (lista de control) | `2632724923819349` |
| I | Portada de revista (foto real de Byron en obra, serif clásica) | `/regalo-entrega` (entrega y cierre) | `2055084822418135` |

**Reparto acordado con Anuncios AiUDA (2026-11-08):** AiUDA usa `/regalo-whatsapp`, `/regalo-kit`, `/regalo-diagnostico`, `/diagnostico-online` y los cursos gratis de Academy. Por eso **D y E no se usan en la cuenta de Byron** (sus creativos siguen en la biblioteca, sin anuncio). Byron usa A, B, C, F, G, H e I: mentoría, desarrollo inmobiliario y los regalos del método. AiUDA también informó que el nombre visible del WhatsApp 593 98 566 3057 («Aiuda Academia de inteligencia artificial») está **rechazado por Meta**: pendiente común.

Las 11 páginas de regalo responden 200 (comprobado hoy).

### Presupuesto y regla de corte (propuesta, decide Byron)
- **Sin crear todavía:** la campaña y el conjunto esperan el presupuesto de Byron (Meta no deja suponerlo). Propuesta: **$10/día** en el conjunto 1 y **$3/día** en el 2 cuando se abra.
- Corte por anuncio: con **$15 gastados y 0 registros**, se pausa. Por conjunto, a los 7 días: si el costo por registro pasa de **$8**, se cambian creativos (no el público). Escala: **+20 % cada 3–5 días** si el costo por registro está en $5 o menos y al menos 30 % califica. Estos umbrales son de partida: se recalibran con los datos reales de las primeras 72 h.
