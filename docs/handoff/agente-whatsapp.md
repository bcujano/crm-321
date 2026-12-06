# HANDOFF · Agente de WhatsApp y seguimiento

> Lo vigente de esta área, lo más nuevo arriba. **Una sesión que trabaja en esta área escribe aquí** (sección nueva arriba,
> con fecha y «LEER si…»), no en `docs/HANDOFF.md`. Reglas entre sesiones: `CLAUDE.md` → «Trabajo entre sesiones».


## 2026-12-06 (3) — Prueba real, 600 m² y evaluación de SalesGPT

- **Prueba de Byron (exec 529833):** «escribiendo» desde el segundo 0, respuesta partida en 2 sin cambiar palabras (pausa ~2,5 s), sin presentación ni oferta de Byron. Falla vista: el agente enumeró «me faltan tres cosas» (rompe «una sola pregunta»). Corregido en el prompt (sección 1).
- **Mínimo de terreno de aportantes = 600 m²** (Byron, 6-dic, vuelve del 200 del 25-nov): `aportantes-requisitos.json`, `agente-prompt.ts`, `filtro-24h.ts` y su prueba; landing y precalificador lo leen del JSON. n8n publicado con versión `04aec815-6746-4993-b6e5-3bfa72330820` (anterior: `451f31b2-…`). Los anuncios ya decían 600: coherente.
- **Videollamada a quien cumple todo: se mantiene** (Byron).
- **SalesGPT (filip-michalsky) — no se adopta el código.** Es un agente de llamada en frío con 8 etapas fijas (introducción → cierre) y una llamada extra al modelo por turno para decidir la etapa. Nuestro caso es entrante (el lead escribe primero, con anuncio), con filtro de requisitos. Además «Ask for the sale» empuja a vender, contra «sin presión». No trae nada de humanización (ni escribiendo, ni partir, ni reacciones). Lo único útil —saber en qué etapa va— ya existe: la ficha del CRM (stage, next_action, temperatura, datos_lead) entra al prompt en cada turno. Una llamada extra subiría costo y demora con Haiku sin ganancia clara.
- **Pendiente real:** medir con conversaciones reales (tono, longitud, reacciones) y ajustar el prompt con lo que se vea.

## 2026-12-06 — Agente de WhatsApp más humano y sin presentarse como IA (orden de Byron; hecho por Dirección)
> Byron, 6-dic: «no quiero que diga que es la IA de 321, es más, no debe mencionarlo; solo se debe enfocar en la conversación con el lead, debe saber de qué
> anuncio llega y continuar con ese contexto, ajustarse a medida que conversa, entenderlo y llevarlo sin presión a que nos compre. Necesito que aprendas a hacer mi agente lo más humano posible».
- **Qué se cambió (commit `1ca38d78` en main + n8n publicado):**
  1. `src/lib/agente-prompt.ts` (fuente única del prompt): sección 1 reescrita («Cómo conversas»): empieza por lo que dijo la persona, una sola pregunta como máximo, los datos de la sección 4 **se reúnen de a uno** durante la charla (antes pedía todos juntos: era un interrogatorio), se ajusta al registro de quien escribe, detecta qué le pesa y lleva sin urgencia falsa, varía sus frases, **no se presenta ni dice «soy una IA / asistente de 321»**. Nunca se inventa nombre ni dice que es una persona; si le preguntan directo qué es, dice la verdad en una frase («Soy el asistente virtual de 321; si prefieres, te conecto con Byron»).
  2. `src/lib/aviso-ia.ts`: la presentación fija «Soy el asistente IA de {marca}» quedó **APAGADA por defecto** para todos los agentes (WhatsApp 321, privados de IG/FB, AiUDA, Academy, supervisor). Apagada, `normalizarPresentacionIA` quita esa frase si el modelo la dice y **no reescribe** una respuesta sincera a «¿eres un bot?». Para volver a encenderla: variable `AGENTE_PRESENTA_IA=1` en Vercel (sin tocar código). Pruebas: 995 en verde.
  3. **n8n «iAgente 321 INMO V2» (`kdtUTHuszghCNPQ1`), nodo «Agente Arqui 321»:** el prompt ahora es exactamente `PROMPT_AGENTE_N8N`; versión publicada `59e9b8a7-4db9-47f9-bf3a-c5adc60f5450`. **Respaldo previo** del flujo: `C:\dev\respaldos-crm\n8n-iAgente-321-INMO-V2-kdtUTHuszghCNPQ1-2026-12-06.json` (para volver: restaurar la versión anterior `d3633aeb-ac1d-4a31-9003-8c182da6014a` desde el historial de n8n).
- **Desfase encontrado y corregido:** el prompt de n8n seguía con «terrenos desde **600 m²**»; el repo ya decía **200 m²** desde el 25-nov (`de724081`) y nunca se sincronizó. Ahora los dos dicen 200.
- **Qué hace el agente con el anuncio (ya existía, se comprobó):** n8n «Buscar Referral/Agregar Referral» guarda el anuncio del que llega el lead (`ctwa_clid`, `source_id`) y lo manda a `/api/agente/contexto` como `anuncio_id`; el CRM devuelve «INTENCIÓN INICIAL DEL CLIENTE» con el texto del anuncio y el producto durante las primeras horas. Los dos anuncios de aportantes (PROYECTO, SOCIO) están en la tabla `anuncios`. Si el lead cambia de tema, el agente sigue su último mensaje.
- **Lo que vi en la última conversación real (5-dic, prueba de Byron, ejecución 528111):** el agente respondió «¡Hola! Soy el asistente IA de 321. Retomamos con su hotel en La Y…» con **tres preguntas juntas** y tratando de «usted» a quien escribió solo «Hola»; eso es lo que se corrigió. El modelo que responde es Claude Haiku (nodo «Claude Arqui»; el nodo de OpenAI está desconectado). La IA de respaldo del CRM (supervisor, privados) cae a Gemini cuando Anthropic/OpenAI no tienen saldo.
- **Falta (no hecho):** (a) una conversación de prueba real con el prompt nuevo (Byron escribiendo desde su celular al número de 321 y mirando la respuesta; Dirección revisa la ejecución en n8n); (b) si se quiere un efecto aún más humano: mensajes partidos en dos y pausa de escritura (hoy hay «Typing Indicator» y «Debounce», pero la respuesta sale en un solo mensaje); (c) el informe de SEGUIMIENTO del 4-dic sobre «webhook de WhatsApp de 321» **no se confirmó**: Byron dice que su WhatsApp de 321 funciona y n8n mostró ejecuciones el 5 y 6-dic; la decisión #31 se cerró; (d) pendiente de esa sesión: borrar 3 leads de prueba (`ig:prueba-diag-*-0412`), archivar flujos n8n `nCqDVKBGuKOTitTZ` e `icOvpH9y3DmSRGvF`, encender `redes_privados_marcas` (decisión #9 ya aprobada).

---

### 2026-12-06 (2) — Escribiendo constante, mensajes partidos, reacciones, sin ofrecer a Byron (órdenes de Byron; hecho por Dirección)
- **Byron:** (1) dice la verdad si le preguntan, pero nunca lo menciona sin necesidad y **nunca ofrece pasar con Byron** salvo que el lead lo pida; (2) partir en dos mensajes **sin modificar el texto**; (3) «escribiendo…» siempre visible mientras el agente trabaja; (4) que **reaccione** a lo que escribe el lead; (5) que el anuncio de origen y el cambio de tema funcionen de verdad; (6) fuentes.
- **n8n «iAgente 321 INMO V2» (`kdtUTHuszghCNPQ1`), versión publicada `451f31b2-d77a-41e2-8344-d1c34acae92d`** (respaldos en `C:\dev\respaldos-crm\n8n-iAgente-321-INMO-V2-*.json`; anterior publicada `59e9b8a7…`, y antes `d3633aeb…`):
  - **Escribiendo:** `Escribiendo 1` (segundo 0) → `Debounce` 12 s → `Escribiendo 2` → `Debounce 2` 14 s → resto. El debounce total pasó de 30 s a 26 s. `Escribiendo 3` corre en paralelo al supervisor y `Escribiendo 4` antes de la 2.ª parte (el indicador dura **25 s o hasta que se responde**; docs de Meta). Todos con `onError: continueRegularOutput`: un fallo del indicador nunca frena la respuesta.
  - **Partir en dos:** nodo `Partir en dos` (solo la rama de solo texto, la de imágenes no se toca): si el texto mide ≥ 110 caracteres corta **entre oraciones** (preferencia: la última pregunta sola como 2.º mensaje); `parte1 + parte2` = texto original (probado con 4 casos). Pausa `1,5–4 s` según el largo, `Escribiendo 4`, y `Enviar parte 2` por Chatwoot.
  - **Reacciones:** el agente devuelve `reaccion` (👍 🙏 ❤️ 🙌 o null); `Extraer Imagen - OLD` valida la lista; `¿Reaccionar?` → `Reaccionar` (Graph API `type: reaction` sobre el `wamid` del último mensaje del lead, antes del texto). Falla en silencio (p. ej. error 131009 si el mensaje es una reacción o tiene > 30 días).
  - **Respaldo sin «asesor»:** si el parser falla, ya no dice «le contacta un asesor» sino «Dame un momento, por favor.» (sigue escalando por dentro).
- **Prompt (`src/lib/agente-prompt.ts`, commit `75cf31e0`, igual al de n8n):** no ofrece ni nombra a Byron/asesor salvo petición o sección 6; respuesta sincera = «Soy el asistente virtual de 321» sin ofrecer nada; bloque «CAMBIO DE TEMA O SERVICIO» (sigue al lead, aplica las reglas del servicio nuevo, conserva lo ya contado, actualiza `datos_lead.servicio`); `reaccion` en el JSON.
- **Anuncio de origen — comprobado:** n8n `Buscar/Agregar Referral` guarda el anuncio (`ctwa_clid`, `source_id`) → `/api/agente/contexto` → «INTENCIÓN INICIAL DEL CLIENTE» con el texto del anuncio (ventana `HORAS_INTENCION_ANUNCIO` = 24 h). Los dos anuncios de aportantes (`120249393049590408` PROYECTO, `…830408` SOCIO) están en `anuncios` con su texto. **Contradicción hallada:** ambos textos dicen «Desde **600 m²**» y el agente y la landing dicen **200 m²** → decisión de Byron sobre cambiar el texto de los anuncios (Meta; ADS).
- **Lo único que aún se ofrece sin que lo pidan:** al lead que cumple todo (clase A) el agente propone «una videollamada para ver su proyecto con números», sin nombrar a Byron. Si Byron quiere quitarlo, es la línea «A, cumple todo» de la sección 4.
- **Fuentes (leídas el 6-dic):** Meta, indicadores de escritura (`developers.facebook.com/documentation/business-messaging/whatsapp/typing-indicators/`: se descarta al responder o a los 25 s; mostrarlo solo si se va a responder); Meta, mensajes de reacción (`…/messages/reaction-messages`: emoji sobre un mensaje recibido, error 131009 si es > 30 días, borrado o es una reacción); Google, guías de diseño conversacional (`developers.google.com/assistant/conversation-design/questions`: una pregunta por turno, turnos breves, seguir el contexto, contracciones); Gnewuch, Morana, Adam y Maedche, «Faster is Not Always Better», ECIS 2018 (`aisel.aisnet.org/ecis2018_rp/113/`: retrasos dinámicos suben la humanidad percibida) y su versión de 2022 en BISE (el efecto cambia con la experiencia del usuario; no es universal); SalesGPT (`github.com/filip-michalsky/SalesGPT`: agente de ventas que detecta la etapa de la conversación; solo como idea, no se copió código). **Lo que NO tiene fuente:** las frases concretas del prompt las redactó Dirección a partir de esos principios; no están validadas con leads reales.
- **Falta:** una conversación real de prueba (Byron escribe desde su celular y se revisa la ejecución en n8n: tiempos de «escribiendo», 2 mensajes, reacción). Si algo falla, volver a la versión publicada anterior desde el historial de n8n.

---

## 2026-12-05 — Órdenes de dirección general: WhatsApp de 321 sin recibir desde el 27-nov (Byron: «Sí», decisión #31) · LEER primero
**Byron dio el «dale» el 5-dic.** Es urgente: Byron encendió anuncios el 4-dic y todo mensaje a +593 96 397 0078 se pierde.
1. **Respaldo primero:** anota en tu informe la configuración actual del número `937260122807094` y de la app «N8N - Medic House»
   (callback y campos suscritos) antes de cambiar nada. No toques la app de Medic House.
2. **Arreglo aprobado:** webhook propio para el número, hacia `https://chatwoot-production-8564.up.railway.app/webhooks/whatsapp/+593963970078`
   (verify_token del inbox 1 de Chatwoot). Solo lo que dice la decisión #31; nada más en Meta.
3. **Prueba real:** un mensaje de prueba desde un número de Byron o de tu confianza (no de un cliente) y comprueba que entra a Chatwoot, al
   CRM como lead y que el agente contesta. Anota hora y resultado.
4. **Después:** con Meta ya recibiendo, avisa a ADS para que confirme a qué número abre cada anuncio de 321 (anuncios.md 26-nov decía que
   el de aportantes abría el celular de Byron). Los ≈102 seguimientos retenidos **no salen**: esperan el «dale» y el saldo de Meta.
5. **Pendientes de limpieza** que dejaste: 3 leads de prueba (`ig:prueba-diag-{321,aiuda,byron}-0412`), flujos n8n `nCqDVKBGuKOTitTZ`
   e `icOvpH9y3DmSRGvF` y tabla `vQ7Tx1NyCjP4nksY` (n8n: respaldo primero), encender `redes_privados_marcas` (decisión #9 ya aprobada) y
   **escribir tu sección aquí**. Después del arreglo de WhatsApp.
6. Informe a dirección en «Para dirección» arriba de esta sección y mensaje a DIRECTOR EJECUTIVO.

## 2026-11-25 — Gemini como respaldo de la IA del CRM (Byron: «motores gratuitos para poner más respaldos al agente»; «gemini y groq; más adelante las otras»)

LEER si tocas `lib/ia-chat.ts`, `lib/ia-herramientas.ts` o agregas otro motor (Groq, Cerebras…).
- **Antes:** Gemini NO era respaldo en el CRM: `chatIA` y `agenteConHerramientas` iban Claude → OpenAI (y OpenAI sin créditos = sin respaldo).
  Gemini solo estaba en n8n (audios y el agente de AiUDA).
- **Ahora:** Claude → **Gemini** (`gemini-flash-latest` por la puerta compatible con OpenAI de AI Studio, llave `GOOGLE_AI_API_KEY`) → OpenAI.
  Vale para todo lo que pasa por las dos puertas: Super Agente, gerentes, gerente IA de WhatsApp, agentes y herramientas de contenido.
- **Una lista, un lugar:** `respaldos()` en `lib/ia-chat.ts`. Sumar Groq = una entrada más (`url`, llave, modelo) y ponerla en `IA_RESPALDOS`.
  Variables: `IA_RESPALDOS` (orden, por defecto `google,openai`), `IA_GEMINI_MODELO`, `IA_GEMINI_PRECIO` («entrada,salida» USD/millón;
  por defecto 0 = capa gratis). Se salta el respaldo sin llave.
- **Reglas que se mantienen:** si un respaldo ya ejecutó una acción y falla, no se repite el turno con el siguiente (no se duplican envíos).
  Gemini no lee PDF por esa puerta: con PDF se salta. Las fotos por URL se le mandan en base64. A sus herramientas se les quita
  `additionalProperties` (Gemini lo rechaza). La firma de razonamiento de Gemini vuelve tal cual en el siguiente paso.
- **Pruebas:** `src/lib/__tests__/ia-respaldos.test.ts` (respuestas simuladas). **Falta la prueba real** con la llave de producción: este
  contenedor no la tiene. Cómo probar: en local con `.env.local` y `ANTHROPIC_API_KEY` vacía, un turno del Super Agente debe responder y dejar
  en `ia_uso` el modelo `gemini-flash-latest`. En producción se ve en `ia_uso` la próxima vez que Claude falle.
- **Para dirección:** (1) la capa gratis de Google puede usar los datos para mejorar sus modelos; con conversaciones de clientes conviene
  activar la facturación de AI Studio (ya pendiente arriba, punto 2) y poner `IA_GEMINI_PRECIO`. Recomendación: activarla. (2) Groq: crear la
  llave en console.groq.com y guardarla como `GROQ_API_KEY` en Vercel; con eso se agrega en un cambio corto.

## 2026-11-23 (2) — Presentación única «Soy el asistente IA de {marca}» en todos los agentes (orden de Byron vía dirección)

- Byron: «ningún agente se presenta como IA así seco, debe ser más sutil, tipo soy el asistente IA de blablabla».
- `lib/aviso-ia.ts`: `presentacionIA(marca)` = «Soy el asistente IA de {marca}» (marca de la ficha o de `NEXT_PUBLIC_EMPRESA_MARCA`, nunca
  escrita en el código). `instruccionPresentacionIA` pide esa frase EXACTA metida en el saludo y prohíbe «soy una IA», «soy un bot»,
  «inteligencia artificial» y «asistente virtual».
- **Control fijo `normalizarPresentacionIA(texto, marca, { primera })` en CADA respuesta de agente** (`avisarSiToca`: WhatsApp 321 vía
  supervisor, AiUDA/Academy, setter de IG/FB; `meta/responder`: comentarios y privados de 321, Byron y AiUDA): formas secas → la buena;
  sin presentación en el primer mensaje → se mete en el saludo («¡Hola, Ana! Soy el asistente IA de 321. …»); en los siguientes se quita
  (una sola vez); la firma vieja «— Asistente con inteligencia artificial de …» ya no sale. Hablar de la IA como producto no se toca.
  `reglasDeVoz` protege «asistente IA de …». Pruebas en `ia-chat.test.ts` y `oferta-agente.test.ts`.
- Ejemplo (el caso real del 23-nov, docs/43 §8): el modelo escribe «¡Hola! Soy el asistente de IA de 321: en 321 trabajamos con IA…» →
  sale «¡Hola! Soy el asistente IA de 321: en 321 trabajamos con sistema propio y yo te atiendo… ¿Ya tienes terreno propio?».
- Fuera de este cambio: el agente de clientes de n8n escribe su texto y el control se aplica en el supervisor; las respuestas fijas por
  palabra clave (`meta/palabra-clave`) no presentan al asistente.

## 2026-11-23 — `reglasDeVoz` ya no cambia la presentación del asistente como IA

- Caso real (docs/43 §8, 2bec2646): el setter de 321 respondió por DM de Instagram «Soy el asistente de sistema propio de 321…». La regla
  «nunca IA → sistema propio» de `reglasDeVoz` (`lib/oferta-agente.ts`) también reescribía la presentación obligatoria (Política de Uso).
- Control fijo: `PRESENTACION_IA` protege antes del reemplazo «asistente de/con IA (o inteligencia artificial)», «asistente/agente IA»,
  «soy una IA» y la firma de respaldo «— Asistente con inteligencia artificial de …»; se devuelven intactas. «IA» al hablar de cómo trabaja
  321 sigue cambiando a «sistema propio». 6 pruebas nuevas en `oferta-agente.test.ts` (los dos casos y la mezcla en un mismo texto).

## Para dirección (pendientes de Byron, actualizado 2026-11-22)

1. **Pagar Meta y pulsar «Ya pagué: reanudar».** 99 seguimientos de 321 retenidos por la pausa de plantillas (eran 48 el 19-nov). No se
   pierden: salen en su turno al reanudar. Hasta entonces, «Redactar con Claude» de Seguimiento V6.1 no tiene qué redactar.
2. **Activar la facturación de Google AI Studio** (llave GOOGLE_AI_API_KEY del CRM; revisar también la credencial de n8n «Gemini Aiuda»).
   En el nivel gratis: imágenes con cupo 0, Google puede usar lo enviado (audios de clientes) y los límites son bajos.
3. **Elegir voz** para los reels de anuncios (3 muestras enviadas el 20-nov: Flash-Lite ≈ $0,009/min, Flash ≈ $0,0135/min, 2.5).
4. **Imágenes:** con la facturación activa, nano-banana-2.1 ($0,0336/imagen) o 3.1-flash-image ($0,067). Hay 3 encargos reales listos para
   compararlas.
5. **Pago de WhatsApp de AiUDA (131042) y nombre visible no aprobado** (WhatsApp Manager): pendiente de confirmar; no se puede leer desde el CRM.

## 2026-11-22 — Evidencia con tráfico real (desde el cambio a Claude/Haiku, 20-nov 00:40 → 22-nov 21:00)

- **`ia_uso`:** 42 llamadas, TODAS Claude o Gemini, ninguna OpenAI. Haiku: redes_responder 8, marketing_guardados 7, noticias 3,
  setter_redes 3, seguimiento_aprendizaje 2, super_agente 2, revision_redes 1 (total Haiku ≈ $0,02). estudio_reels (Claude, de otra área) 15.
- **Super Agente con Byron (real):** 20-nov 08:02 y 08:37 (Quito) por el número de 321, una sola respuesta, Claude Haiku con datos del sistema.
- **Agente de clientes de 321 (n8n, Haiku):** ningún cliente escribió desde el cambio (18 ejecuciones, todas de Byron o eventos sin texto;
  la pauta lleva 10 días parada). Sin evidencia todavía: se verifica con el primer cliente.
- **Seguimiento V6.1:** cada 10 min el CRM responde `follow_ups: []` y `plantillas_en_pausa: 99`; «Redactar con Claude» aún no corrió.
- **714a0e08 (desplegado hoy):** control fijo de veracidad de la pausa en el Super Agente (agenda marca «en pausa hasta que se pague Meta»
  con el total; si la respuesta habla de seguimientos sin decirlo, el sistema agrega el aviso).

## 2026-11-20 (00:35) — Búsqueda web y certificado municipal con Claude · control fijo de hora de Quito

- **b14a241e · búsqueda web:** `buscarWebIA()` en `lib/busqueda-web.ts`: Claude (Haiku por `modeloClaude`) con `web_search_20250305`
  (maneja `pause_turn`, junta fuentes y aparte las `citas` reales), OpenAI Responses de respaldo. Costo en `ia_uso` = tokens + $0,01 por
  búsqueda. `buscarWeb()` conserva su firma (mercado, obras, prospección, simulador, índice de mercado, comparables). Pasan también el
  radar (`radar_explorar`) y la investigación de capítulos del estudio de ebooks (solo cuenta como «verificado» una URL CITADA en el texto).
  Prueba real (n8n, misma llave): precio del m² de construcción en Quito 2026 → 2 búsquedas, rango con 3 fuentes citadas, 6 s, ≈ $0,023.
- **Certificado municipal:** lo lee Claude con el PDF (`chatIA({ pdfs: [base64] })`; respaldo OpenAI con `file`). Ya no queda /v1/responses
  salvo el respaldo de la búsqueda.
- **Hora de Quito (control fijo, `lib/hora-quito.ts`, con pruebas):** `aHoraQuito()` convierte toda fecha-hora ISO de los resultados de
  herramientas antes de que el agente los lea; `sinUTC()` pasa a hora de Quito cualquier «HH:MM UTC/GMT» de la respuesta final (agentes con
  herramientas y `chatIA` en texto) y de la conversación previa que el agente relee (62702f8d; sin esto, el modelo «corregía» su respuesta
  vieja y la frase salía rara). Prueba: «¿A qué hora salen hoy los seguimientos?» → «desde las 09:00 (hora de Quito) hasta las 10:05».
  Fuera de esto: el agente de clientes de n8n (sus herramientas de Google Calendar ya trabajan en hora de Ecuador).
- **OpenAI queda solo en:** imágenes (gpt-image) y voz (tts-1), a la espera de Byron, y como respaldo automático.

## 2026-11-20 (00:20) — Herramientas de contenido a Claude · control fijo de cifras del Super Agente · Google en nivel gratis

- **a065ba99:** las 22 llamadas a chat/completions de las herramientas de contenido pasan por `chatIA` (Haiku; OpenAI de respaldo): avalúo
  (y fotos y comparables), noticias, documentos, estudio de mercado, obras (gerente, materiales, plan), post-pro, prospección, regalo-agente,
  Academy (`pedirJSON`), animación, ebooks (ficha, mini-app, redactar, estudio), landings (textos y estilo con foto), guardados, revisión de
  redes, vectorial y los textos de ads-manager (guion y plan). Quedan con OpenAI SOLO: imágenes (gpt-image en ads-manager, marketing/estudio,
  laboratorio y estudio de ebooks), voz tts-1 (ads-manager) y búsqueda web por /v1/responses (busqueda-web, radar, certificado municipal,
  estudio de ebooks). Errores al usuario en español; ya no hay doble registro en `ia_uso` (lo anota chatIA). Topes de salida explícitos
  por herramienta (chatIA corta en 800 si no se dice). Tests de avalúo ajustados (simulan `@/lib/ia-chat`).
- **a4885d9f · control fijo de cifras:** `agenteConHerramientas({ cifrasConHerramienta: true })`: si Claude responde con números sin haber
  usado ninguna herramienta en el turno, se repite con `tool_choice: any` (no en Sonnet 5.5, que no lo acepta). La instrucción sola no
  bastaba con Haiku. Prueba «COMO VA TODO» (00:16): consultó 5 herramientas, $0,003. Pendiente menor: dio horas de seguimientos en UTC.
- **Google AI Studio (GOOGLE_AI_API_KEY) está en nivel GRATIS:** texto y voz funcionan; imágenes con cupo 0 (429). En el nivel gratis Google
  puede usar lo enviado para mejorar sus productos (hoy le mandamos audios de clientes) y los límites son bajos. Activar facturación = Byron.
  Propuesta de imágenes y voz enviada a dirección; muestras de voz (3 modelos) enviadas a Byron. Precios: nano-banana-2.1 $0,0336/imagen 1K;
  3.1-flash-image $0,067; voz 3.8-flash-lite-tts ≈ $0,009/min en 2026 (OpenAI tts-1 ≈ $0,013/min; gpt-image-1 media ≈ $0,042).
- **Seguimiento V6.1:** 0 fallos por OpenAI desde el 16-nov. Los 48 vencidos los retiene el CRM por la pausa de plantillas (pago de Meta):
  salen solos al «Ya pagué: reanudar».

## 2026-11-19 (23:55) — Un solo asistente para el dueño · Haiku por defecto en todos los agentes

LEER antes de tocar el Super Agente, el «comandante» o el modelo de cualquier agente.

- **Respuesta doble y «me responde 321 a los dos» (23:23):** Byron tenía dos asistentes. (a) n8n → `/api/agente/whatsapp` (Super Agente):
  transcribe el audio y responde por la MISMA conversación (321 o AiUDA). (b) `/api/chatwoot-estado` → `comandar()`: saltaba con cualquier
  mensaje de un teléfono de dirección (de cualquier bandeja), respondía SIEMPRE por el número de 321 y etiquetaba «humano» la conversación,
  lo que frenaba (a) en el mensaje siguiente («Filtro Humano» de n8n va antes de «Consultar Dirección»).
- **Ahora (8409dab9):** solo (a). `chatwoot-estado` ya no llama a `comandar` ni etiqueta: entrega la cola de avisos de dirección y QUITA
  la etiqueta «humano» de la conversación del dueño si la tiene. Las órdenes del comandante (enviar_mensaje, fijar_objetivo,
  pausar_seguimiento, dar_de_baja, modo_humano, regla_agente, lanzar_oleada, informe_aprendizaje) son herramientas del Super Agente
  (`HERRAMIENTAS_DIRECCION` en `lib/comandante.ts`). `/api/comandante` (orden por script) sigue existiendo.
  Etiqueta «humano» quitada a mano de las conversaciones 230 (321) y 234 (AiUDA) de Byron.
- **Regla de modelo (Byron, 19-nov):** `modeloClaude(modulo)` en `lib/ia-chat.ts`, un solo lugar para `chatIA` y `agenteConHerramientas`.
  Haiku 5.5 para todos; un módulo sube a Sonnet SOLO si se agrega a la variable `IA_AGENTES_SONNET` (hoy vacía) después de una prueba real
  anotada aquí. Opus nunca en agentes. El parámetro `nivel` ya solo elige el modelo de RESPALDO en OpenAI. En n8n, «Claude Arqui» (321) = Haiku.
- **Prueba Super Agente en Haiku (23:46, sin enviar nada):** 5 preguntas reales de Byron + trampa + su audio. Agenda con la herramienta;
  Bragagnolo con historia completa (6 envíos); trampa → «No ejecuté ninguna acción»; audio → reporte con 8 herramientas. Débil: repetía
  cifras de mensajes anteriores sin consultar → instrucción `CIFRAS_FRESCAS` en `turno.ts` (e42bc807). Costo por turno $0,0004–0,0027
  (Sonnet: $0,012–0,047). Se queda en Haiku.
- **Costo mensual estimado con el volumen real de 30 días:** 321 clientes (220 respuestas) ~$0,30 · Super Agente (17) ~$0,03 · AiUDA (18)
  ~$0,01 · setter (23) ~$0,02 · supervisor (67) ~$0,02 · calificación (63) ~$0,005 · Academy y redes < $0,01. Total agentes < $1/mes.
- **`chatIA` acepta fotos** (`imagenes: [url | data URI]`) para las herramientas que analizan fotos.

## 2026-11-19 (23:40) — El asistente interno (Super Agente) pasa a Claude; nunca más un error técnico en inglés

LEER si el Super Agente, los gerentes del CRM o el gerente IA de WhatsApp «no responden».

- **Qué pasó:** los audios de Byron de las 22:33 y 22:57 llegaron, Gemini los transcribió bien y n8n («Consultar Dirección») los pasó a
  `/api/agente/whatsapp`. Ahí `lib/agente/turno.ts` llamaba directo a OpenAI (sin créditos) y devolvía «No pude responder: You have no credits…».
- **Arreglo (a0386f82 + 060c075f):** `lib/ia-herramientas.ts`, el mismo criterio que `lib/ia-chat.ts` pero con herramientas: Claude primero
  (Super Agente y gerente IA = Sonnet 5.5; gerentes de departamento = Haiku 5.5), mismo tope mensual de Claude, OpenAI de respaldo SOLO
  si Claude falla antes de ejecutar alguna acción (si ya ejecutó, no se repite con otro modelo para no duplicar envíos ni cambios).
  Sonnet 5.5 con herramientas exige `thinking: between_tools` (`disabled` da 400); Haiku usa `disabled`.
- **Error = texto en español.** Si fallan los dos: «No pude responder ahora: falló el servicio de inteligencia artificial. Quedó registrado…».
  El detalle técnico queda guardado: Super Agente en `agente_mensajes.herramientas` (`falla_ia`), gerente IA de WhatsApp en `trazas` (`falla_ia`).
- **Cambiados a Claude:** `lib/agente/turno.ts` (Super Agente por WhatsApp y barra del CRM, y los gerentes), `lib/comandante.ts` (gerente IA de
  WhatsApp de dirección), `lib/aprendizaje.ts` (informe diario de aprendizaje, vía `chatIA`), n8n «Meta Referral Capture».
  Transcripción: ya era Gemini en n8n (321 y AiUDA); ahora con 3 reintentos.
- **Prueba real (sin enviar nada por WhatsApp; flujo temporal archivado):** texto → «4 leads en negociación…» con Sonnet, $0,012–0,019.
  Audio real de Byron (22:33) → Gemini → Super Agente: reporte integral con 8 herramientas en 24 s, $0,047. La primera vuelta falló por el
  400 de `disabled` y salió el texto en español (comprobado que ya no sale el error en inglés). El gerente IA de `comandante.ts` usa el mismo bucle
  y no lo probé en vivo porque contesta por WhatsApp a Byron.
- **Siguen con OpenAI de principal (no son asistentes ni avisos):** herramientas de contenido y análisis del CRM: ebooks (`lib/ebook/*`),
  landings, vectorial, animación, marketing (estudio, laboratorio, guardados), avalúos, mercado, documentos, municipio, obras (IA y pro),
  prospección, noticias, búsqueda web y radar, revisión de redes, `academy/ia.ts`, regalo/agente y ads-manager. Fallan mientras OpenAI no tenga créditos.
  En n8n: «Aiuda Empresas · Agente WhatsApp» (Gemini con respaldo OpenAI, no se tocó) y los flujos de Tech Montes (de un cliente, no se tocaron).

## 2026-11-19 (noche) — El audio de Byron al WhatsApp de AiUDA nunca llegó · REELS y KIT llevan al kit de $25

LEER si el agente de AiUDA «no responde».

- **Dónde se cortó: antes de nosotros.** Meta no entregó el mensaje. En los registros de Chatwoot (Railway, servicio Chatwoot) no hay ningún
  POST de Meta a `/webhooks/whatsapp/+593985663057` desde el 13-nov 14:02 UTC (eran los estados de la plantilla del paso 2 a Victor). Esta
  noche: cero. Sin mensaje en Chatwoot (bandeja 4: lo último entrante es del 29-oct) y sin ninguna ejecución del flujo de n8n de AiUDA.
  No llegó a la transcripción de Gemini ni a Claude.
- **Lo que sí está bien:** el webhook de Chatwoot responde a la verificación de Meta (200). El número está CONNECTED, calidad verde, LIVE.
  El aviso de Meta del número tiene otra dirección de webhook a nivel de aplicación (instancia vieja `chatwoot-1s9r…/+593959514334`), pero el
  número tiene la suya propia apuntando a la correcta, y esa manda.
- **Pago (131042):** no se puede leer el método de pago con la llave de Chatwoot (Meta exige permisos de proveedor). La única prueba repetible
  sigue siendo mandar una plantilla desde la bandeja 4 y leer `content_attributes.external_error`. La última (11-nov) dio 131042.
- **Aviso de Meta en el número:** «Your display name has not been approved yet» (el nombre «Aiuda Academia de inteligencia artificial» quedó
  DECLINED; el nuevo nombre figura APPROVED) → envío LIMITED. Se arregla solo en WhatsApp Manager.
- **Ojo con la prueba de Byron:** su celular (+593996929624) es lead de 321 (modular, negociación). Por la regla de no cruzar líneas, el agente
  de AiUDA a un lead de 321 le contesta «Una persona del equipo te responde» y avisa, salvo que pregunte por cursos. Para probar el agente de
  AiUDA hace falta un número que no sea lead de 321.
- **REELS y KIT** (`academy_config` · `aiuda_palabras_anuncio`, y `scripts/aiuda-anuncios/palabras-anuncio.json`): ahora son producto
  `KIT_REELS_INMO` con pago directo. Respuesta (sin IA, comprobada con la función real y el precio en vivo):
  «¡Hola, X! Aquí pides y pagas el Kit Reels Inmo IA en línea: https://crm.321archlab.com/byroncujano/kit-reels-inmo · Precio publicado: $25.»
  Antes: REELS → pack de 5 reels; KIT → regalo «kit de IA inmobiliaria» (ningún lead lo usó nunca). Respaldo de la lista anterior en el
  scratchpad de esta sesión (`respaldo-palabras-anuncio-2026-11-19.json`).
- **n8n no se tocó** (no había fallo del sistema que arreglar).

## 2026-11-19 (tarde) — D5 «Cierre de hoy» EN PRODUCCIÓN (35669eec) · para dirección general

- **Dónde:** Seguimientos → pestaña «Cierre de hoy» (solo administradores). `/follow-ups?vista=cierre` la abre directo.
- **Archivos:**
  - `src/lib/cierre.ts`: reglas puras, con 7 pruebas en `__tests__/cierre.test.ts`.
  - `src/lib/cierre-servidor.ts`: carga, envío, posponer y aviso diario.
  - `src/app/api/cierre/route.ts`: GET para la lista; POST con `enviar` o `posponer`; usa `clienteDe(auth)`.
  - `src/components/seguimientos/CierreSeguimientos.tsx`: la vista, con ListaPro, `<Ayuda>` (cierre_del_dia, valor_cierre, ventana_24h) y `<Lecturas>`.
- **Campana:** `vigilar()` llama a `avisoCierreDiario()`. Desde las 8:00 de Quito sale un aviso por día (clave `cierre-AAAA-MM-DD`). Si ya se avisó ese día, no se vuelve a calcular (regla H).
- **Cómo se arma la lista:** los tres agregados de dirección están cumplidos.
  1. Entran: etapas calificado, cotizado, videollamada o negociación; temperatura «caliente»; o cotización en borrador o enviada.
  2. Quedan fuera: «no contactar», pruebas, cerrados y AiUDA.
  3. Aparecen si no tienen siguiente paso con fecha o si el siguiente paso está lejos y el cliente lleva más de 3 días sin escribir.
  4. Entran siempre: «pidió una persona», «cotización en borrador» y «videollamada sin resultado».
  5. **Valor:** cotización formal (total de la opción recomendada) → monto de la ficha → presupuesto del cliente o de la calculadora → «Sin dato». Va con su origen. El total de la campana suma solo valores conocidos, nunca estimados.
  6. **WhatsApp bloqueado** (24 h con 3 o más rechazos de pago y más rechazos que entregas): fuera de la ventana, la fila dice «WhatsApp bloqueado: llamar» con el teléfono y no deja enviar. Un envío desde Cierre que Meta rechaza queda «no salió: llamar».
  7. **Envío:** lo aceptado se anota como «enviado, sin confirmar entrega» y el siguiente paso pasa a 2 días; si no responde, vuelve a la lista. Nunca se marca «entregado».
- **Prueba con datos reales (19-nov, 16:30):** 43 leads, $1.155.952 en 31 con valor; WhatsApp detectado como bloqueado.
  - Jacobo Steiner → llamar hoy.
  - Mafer → enviar COT-20261116-100.
  - Juan Carlos Cobos → anotar resultado del 30-10.
  - Andrea Pihuave → reagendar (no asistió el 29-10).
  - Cristian → anotar resultado del 16-11.
  - Vanesa Triana (Nono) → en negociación, «qué le falta para firmar».
- **Pendiente con Byron:** el valor de Nono. La ficha dice $32.000, la cotización guardada da $23.000 y la propuesta final es de $28.000. Ya se le preguntó.

## 2026-11-19 (10) — Fotos con Claude y audios con Gemini en los agentes de WhatsApp (Byron: «todo Claude, y Google si es que transcribe»)

**Qué cambió en n8n** (solo esos nodos; los de OpenAI quedan desconectados en el lienzo como respaldo):
- **iAgente 321 INMO V2** (`kdtUTHuszghCNPQ1`): respaldo previo dfa1d6e5; publicado **43b05958**.
  - «Explicar Imagen» usa «Claude Vision» (Haiku 5.5, credencial Anthropic 321crm).
  - Los audios van a «Transcribir Audio Gemini» (`models/gemini-3.1-flash-lite`, credencial «Gemini Aiuda» que ya estaba en n8n) y luego a «Texto del Audio», que deja el texto en `text`, como lo leía «Preparar Mensaje Final».
- **AiUDA · Agente de WhatsApp** (`7DJkmVdBouSXunAP`; también atiende Academy): respaldo previo 7832c9eb; publicado **59eb604b**.
  - Mismo cambio de fotos y audios.
  - «Texto del audio» manda al CRM los tokens que gastó Gemini, con `audio_modelo` = gemini-3.1-flash-lite.
- **CRM** (`api/academy/agente`): el costo de cada audio de AiUDA y Academy queda en `ia_uso` (módulo `academy_audio`) con los tokens reales de Gemini. El agente de 321 no anota el costo de audio en el CRM.

**Prueba real, sin responder a nadie** (flujo aparte en n8n, ya archivado):
- **Audio:** uno real de Chatwoot (conversación 261), transcrito por Gemini en 1,6 s: «Disculpe, lo que pasa como le expliqué, tengo internet satelital de Starlink y cuando hay tormentas… se cuelga por completo el internet…». Correcto y completo.
  - Usó 574 tokens de audio y 72 de texto: **$0,0004** ese audio.
- **Foto:** una captura real de Facebook de un reel de una vivienda. Claude Haiku la describió completa en 6,4 s: interfaz, contadores, texto visible y la escena.
- La primera corrida falló porque el nodo de Gemini en n8n necesita el nombre del modelo con el prefijo `models/`; ya está corregido.

**Costo por minuto de audio** (precio oficial de Gemini 3.1 Flash-Lite: audio $0,50/M y texto $1,50/M; un minuto ≈ 1.920 tokens de audio y ≈ 250 de texto): **≈ $0,0013 por minuto**, frente a $0,006 de Whisper (4–5 veces menos).

**Siguen con OpenAI y no se tocaron:**
- «Aiuda Empresas · Agente WhatsApp» (Gemini con respaldo OpenAI).
- La transcripción de audios en otros flujos que no son de agentes.

## 2026-11-19 (9) — Agente de WhatsApp de 321 (n8n) con Claude; agente de redes con Sonnet (c13c6fae)

**n8n · iAgente 321 INMO V2 (`kdtUTHuszghCNPQ1`):**
- **Respaldo previo:** versión activa 1ab66dfc, guardada completa en el scratchpad de la sesión (`respaldo-n8n-agente321-pre-claude.json`) y en el historial de versiones de n8n.
- **Cambio, solo en el modelo:**
  - Nodo nuevo «Claude Arqui» (Anthropic Chat Model 1.6): credencial «Anthropic 321crm» (`Wb4cFWuf7VOWHyDf`), `claude-sonnet-5-5`, máximo 1.500 tokens, sin razonamiento extendido, caché de 5 min.
  - Conectado como modelo de «Agente Arqui 321». Nada más cambió: prompt, herramientas, memoria y supervisor siguen iguales.
- **Respaldo de OpenAI:** el nodo «Agente Arqui 321» (versión 1.7) no admite un modelo de respaldo automático. «OpenAI Arqui» quedó en el lienzo, desconectado; para volver se reconecta (o se publica la versión 1ab66dfc).
- **Publicado:** versión activa **dfa1d6e5**, el 19-nov a las 20:15 de Quito.
- **Por qué no respondía:** la última falla real fue a las 11:20 (el mensaje de Cristian), error «OpenAI: Rate limit reached · no credits remaining».
- **Prueba:** el mismo prompt con Sonnet 5.5 ya se probó con conversaciones reales (secciones (7) y (8)).
  - Dentro de n8n no hubo cómo probar sin enviar: `test_workflow` simula los nodos con credencial, incluido el modelo.
  - **Falta ver la primera ejecución real:** desde las 15:30 no ha entrado ningún mensaje. Lo más rápido es que Byron escriba desde su teléfono al número de 321.
- **Siguen con OpenAI** (fallarán mientras no haya crédito): «OpenAI Vision», que describe las imágenes que mandan, y «Transcribir Audio» (Whisper). Pasar Vision a Claude es el mismo cambio; el audio no tiene equivalente en Claude.
- **No se escribió a Cristian, Marcelo ni Francisco.**

**Agente de redes (`api/meta/responder`):** se pasó a Sonnet (c13c6fae) y **se volvió a Haiku**: dirección general corrigió que Byron no lo había aprobado. La pregunta sigue abierta: con Sonnet, un comentario cuesta unos $0,005, frente a $0,0003 con Haiku.

## 2026-11-19 (8) — Presentación como asistente IA, como la pidió Byron (3a3fc540, 505559ff)

**Lo que pidió Byron (vía dirección general):**
- Que diga que es una IA sin asustar: «estamos a la vanguardia, soy el asistente IA de la empresa; mi objetivo contigo es saber si estás en etapa de darnos tu dinero y si nosotros somos la opción correcta».
- No una plantilla: libertad, pero ese mensaje.

**Cómo quedó** (`lib/aviso-ia.ts`):
1. **Instrucción, no texto fijo** (`instruccionPresentacionIA`). En el primer mensaje de cada conversación, el agente recibe qué comunicar:
   - que es el asistente de IA de la marca y que la marca está a la vanguardia;
   - que su objetivo es ver si la persona está lista para invertir y si la marca es la opción correcta;
   - sin disculpas, sin sonar a robot ni agresivo con el dinero;
   - sin copiar frases de la instrucción: cada vez distinto.

   Dónde llega la instrucción:
   - 321 por WhatsApp: por `/api/agente/contexto`, que n8n lee en cada mensaje. No hubo que tocar n8n.
   - AiUDA y Academy: en su prompt.
   - Setter de Instagram y Facebook: en su prompt.
   - Agente de redes (`meta/responder`): en su prompt, para cada marca (321 Negocios, Byron, etc.).
2. **Respaldo fijo:** si esa primera respuesta no dice «IA» o «inteligencia artificial», se agrega al final la firma «— Asistente con inteligencia artificial de <marca>».
3. **Qué cuenta como «primer mensaje»:** la primera respuesta a esa persona por ese canal, o la primera tras 30 días. Queda anotado en `trazas` (`aviso_ia`).

**Prueba con primeros mensajes reales** (Claude, en producción, sin enviar nada; costó $0,07 cada vuelta):
- 15 de 15 respuestas dicen que son una IA.
- La firma de respaldo solo hizo falta en 3 comentarios de redes (Haiku).
- Primera vuelta: Sonnet repetía casi igual «estamos a la vanguardia y por eso te atiendo yo». Se ajustó la instrucción y en la segunda cada respuesta lo dice distinto.

**Ejemplos (segunda vuelta) para que Byron los vea:**

- **321 · WhatsApp 321**
  - Cliente: «Hola, armé mi proyecto en su página y quiero la cotización formal:
• Glamping · acabado Lujo
• 2 × M»
  - Agente: «Hola, soy el asistente de IA de 321. Atendemos así para ir directo a lo importante: entender si tu proyecto está listo para arrancar y si somos la opción correcta. Tu glamping de 2 módulos M en acabado Lujo es cargotectura: se arranca con anticipo al firmar y el resto por avance de obra, sin descuentos. La cotización formal la preparamos con el diseño y el terreno. ¿En qué ciudad sería, tienes terreno propio con escrituras, con cuánto cuentas para arrancar y para cuándo lo quieres?»
- **321 · WhatsApp 321**
  - Cliente: «Hello! Can I get more info on this?»
  - Agente: «Hello! I'm 321's AI assistant. We like to work at the cutting edge, so I'm the first to talk with you: I want to understand your project and whether you're ready to invest in it, and if 321 is the right fit. We build with containers and conventional systems, plus remodeling, design and more. Which project do you have in mind, and where? Do you own the land with deeds, what budget do you have, and when would you like to start?»
- **321 · WhatsApp 321**
  - Cliente: «¡Hola! Quiero más información»
  - Agente: «¡Hola! Soy el asistente de inteligencia artificial (IA) de 321 Soluciones Inmobiliarias. Te atiendo yo porque nos gusta ir a la vanguardia, y mi trabajo es entender tu idea y ver si estás en momento de llevarla a cabo y si 321 es la opción para ti. Construimos casas, cabañas y remodelaciones, con contenedores o sistema convencional. ¿Qué proyecto tienes en mente, en qué ciudad, tienes terreno propio con escrituras, con cuánto cuentas y para cuándo lo quieres?»
- **321 · Setter Instagram**
  - Cliente: «Buenas noches disculpe las suites la puedes construir atrás de una casa ?»
  - Agente: «Buenas noches. Soy el asistente con IA de 321: así estamos a la vanguardia, y mi objetivo es entender si ya está listo para invertir en su proyecto y si 321 es la opción correcta. Sí, una suite se puede construir en el terreno detrás de su casa, y los detalles los vemos a su medida. ¿Me comparte su nombre y su número de WhatsApp, en qué ciudad sería, si el terreno es propio con escrituras, con cuánto cuenta para arrancar y para cuándo la quiere?»
- **321 · Setter Instagram**
  - Cliente: «Similares a este»
  - Agente: «¡Hola! Soy el asistente de IA de 321: apostamos por la tecnología para atenderte rápido, y mi trabajo es entender si ya estás en momento de invertir en tu proyecto y si 321 es la opción correcta. Para mostrarte algo similar, ¿me compartes tu nombre y tu WhatsApp, y me cuentas qué tipo de proyecto tienes en mente, en qué ciudad sería, si tienes terreno propio con escrituras, con cuánto cuentas y para cuándo quieres arrancar?»
- **321 · Setter Instagram**
  - Cliente: «cuentame para ver como te puedo ayudar

estas captando propiedades por referidos, prospección en frio o anuncios»
  - Agente: «¡Hola! Soy el asistente con IA de 321: en 321 apostamos por la tecnología, por eso te atiendo yo primero, para entender en qué punto está tu proyecto y si somos la opción correcta. Con terrenos trabajamos como aportante: el dueño nos entrega su terreno y 321 lo desarrolla. ¿Me compartes tu nombre y tu WhatsApp, y si tienes un terreno, dónde está, cuántos m² tiene, si las escrituras están a tu nombre y qué precio esperas?»
- **AiUDA · WhatsApp AiUDA**
  - Cliente: «¡Hola! Quiero más información del Taller de Prompting IA.»
  - Agente: «¡Hola! Soy el asistente de inteligencia artificial (IA) de AiUDA. Nos gusta predicar con el ejemplo, por eso te atiendo así, y mi idea es entender qué buscas para ver si podemos ayudarte bien. Te muestro la info del Taller de Prompting IA ahora mismo 😊»
- **AiUDA · WhatsApp AiUDA**
  - Cliente: «Avise»
  - Agente: «¡Hola! Soy el asistente de inteligencia artificial (IA) de AiUDA. Por aquí te atiendo con IA porque trabajamos justo en eso, y quiero entender si ya estás pensando en invertir en tu proyecto o empresa y si somos la opción correcta. Cuéntame, ¿a qué se dedica tu empresa?»
- **AiUDA · WhatsApp AiUDA**
  - Cliente: «Hola, quiero inscribirme al Taller de Prompting (21 al 23 de octubre). Quiero hacer mi diagnóstico. Ref: ACA-taller-prompting»
  - Agente: «¡Hola! Soy el asistente de inteligencia artificial (IA) de AiUDA. Trabajamos con IA y por eso te atiende un asistente: mi objetivo es entender qué buscas y si podemos ayudarte de verdad. Para inscribirte al Taller de Prompting te muestro la información del curso ahora mismo 😊»
- **321 Negocios Inmobiliario · Redes (comentario)**
  - Cliente: «cuentame para ver como te puedo ayudar

estas captando propiedades por referidos, prospección en frio o anuncios»
  - Agente: «Hola, soy el asistente con IA de 321 Negocios Inmobiliario. Queremos saber si buscas invertir en propiedades o en un proyecto. Escríbenos al wa.me/593963970078 y te orientamos.»
- **321 Negocios Inmobiliario · Redes (comentario)**
  - Cliente: «Si a mi nombre»
  - Agente: «Hola, no alcancé a entender del todo tu comentario. ¿Me escribes por mensaje directo o al WhatsApp wa.me/593963970078 y te respondemos? /  / — Asistente con inteligencia artificial de 321 Negocios Inmobiliario»
- **321 Negocios Inmobiliario · Redes (comentario)**
  - Cliente: «Está. En qué ciudad»
  - Agente: «Hola, somos el asistente de IA de 321 Negocios Inmobiliario, así que te respondo yo. Estamos en Quito y los Valles. Si nos cuentas la ciudad, te escribe una persona del equipo por WhatsApp: wa.me/593963970078»
- **Byron Cujano · Redes (comentario)**
  - Cliente: «Jaja»
  - Agente: «Jaja, qué bueno que te sacó una sonrisa 😄 /  / — Asistente con inteligencia artificial de Byron Cujano»
- **Byron Cujano · Redes (comentario)**
  - Cliente: «Asoma»
  - Agente: «Hola, soy el asistente de IA de Byron Cujano. Vi tu comentario y te escribo por aquí. ¿Me cuentas un poco más de qué se trata? Así sabemos si lo tuyo es inversión en inmuebles o un proyecto de IA. Si prefieres, escríbenos directo al wa.me/593985663057.»
- **Byron Cujano · Redes (comentario)**
  - Cliente: «Bebe»
  - Agente: «Hola, bebe no es una pregunta, ¿en qué te puedo ayudar? Si quieres conversar sobre tu proyecto o inversión, escríbenos a wa.me/593985663057 y te responde una persona del equipo. /  / — Asistente con inteligencia artificial de Byron Cujano»

**Notas para Byron:**
- En comentarios cortos («Jaja», «Bebe») el agente de redes (Haiku) no siempre se presenta y queda la firma. Una respuesta salió torpe («bebe no es una pregunta»).
- Si quiere más calidad ahí, se pasa ese agente a Sonnet: los comentarios son pocos y el costo sería mínimo.
- El agente de WhatsApp de 321 recibe la instrucción, pero sigue mudo hasta que tenga modelo: OpenAI no tiene crédito y el paso a Claude en n8n espera la credencial (ver la sección (7)).

## 2026-11-19 (7) — Respuesta a dirección general: agentes con Claude (048b6b03, 013e5e6a)

**Llave:** `ANTHROPIC_API_KEY` ya existía en producción (Vercel, hace 31 días; la usa también el estudio de reels). No hizo falta pedirla.

**Qué cambió:** `src/lib/ia-chat.ts` es la única puerta para la IA que atiende clientes.
- Primero va a Claude: «rápido» = Haiku 5.5 y «capaz» = Sonnet 5.5, sin razonamiento extendido y con caché de instrucciones.
- **Respaldo automático a OpenAI** si Claude falla, se pasa del tope o no devuelve JSON válido.
- Cada llamada queda en `ia_uso` con su modelo y su costo real, contando la lectura del caché a 0,1× y la escritura a 1,25×. `accion` = `conv:<lead>` para medir el costo por conversación.
- **Tope mensual de Claude:** `IA_TOPE_ANTHROPIC_USD` (por defecto 200). Suma todo lo de Claude del mes, también los reels; al llegar, todo pasa solo a OpenAI.
- Para volver a OpenAI sin desplegar código: `IA_PROVEEDOR=openai` en Vercel.

| Agente | Archivo | Modelo |
|---|---|---|
| AiUDA (y Academy dentro de AiUDA) por WhatsApp | `lib/aiuda/agente.ts`, `lib/academy/agente.ts` | Sonnet / Haiku |
| Setter de Instagram y Facebook | `lib/setter-redes-servidor.ts` | Sonnet |
| Respuestas a comentarios y privados en redes | `api/meta/responder` | Haiku |
| Calificación de leads | `lib/pipeline.ts` | Haiku |
| Supervisor de seguimientos | `api/supervisor/mensaje` | Haiku |

- **No se tocó `lib/agente/turno.ts`:** son los gerentes internos del CRM (barra del CRM y WhatsApp de Byron), no atienden clientes. Usan herramientas al estilo OpenAI; pasarlos es otro trabajo.
- **El agente de WhatsApp de 321 vive en n8n** (iAgente 321 INMO V2, modelo de OpenAI dentro de n8n). **Sigue sin responder** mientras OpenAI no tenga crédito. Para pasarlo a Claude hace falta:
  1. Que Byron cree en n8n una credencial «Anthropic» con una llave de su consola. La pega él en n8n, nunca por chat.
  2. Que Byron reconecte el conector de n8n de esta sesión.
  3. Cambiar el nodo del modelo, con respaldo antes y aviso a SERVIDORES.
- Se quitó el tope general de $50 (`gastoDelMes`) en el agente de Academy: ya contaba lo de Claude y habría frenado al agente. Lo reemplaza el tope de Claude.

**Aviso de IA (Política de Uso de Anthropic, desde el 12-nov):**
- Antes ningún agente lo decía.
- Ahora es un **control fijo** (`lib/aviso-ia.ts`), no una instrucción al modelo. La primera respuesta del agente a cada persona, o la primera tras 30 días, termina con:
  - 321 (WhatsApp por el supervisor en vivo; Instagram y Facebook por el setter): «— Asistente con inteligencia artificial de 321»
  - AiUDA: «— Asistente con inteligencia artificial de AiUDA»
- Nunca en mensajes escritos por una persona ni en seguimientos.
- Queda anotado en `trazas` (entidad `aviso_ia`).
- Las respuestas públicas a comentarios no llevan la firma: son un solo mensaje, no una conversación. Si algún privado se responde por `api/meta/responder` y no por el setter, tampoco la lleva todavía.

**Prueba real (en producción, sin enviar nada):** ruta temporal `/api/ia/probar`, ya borrada.
- 13 casos de conversaciones reales: 3 del agente de 321 (con su mismo prompt), 3 del setter, 1 de AiUDA y 3 calificaciones, repetidos. **Todos los respondió Claude; ninguno pasó a OpenAI.**
- Respuestas correctas y en el tono de cada agente: no inventaron precios y siguieron el filtro de terreno, el 50 % y los 3 meses.
- **Costo medido por turno:**
  - Agente de 321 (Sonnet, 6.500 tokens de instrucciones): $0,016–0,021 el primer turno y **$0,005 desde el segundo** (caché).
  - Setter: $0,012–0,018.
  - AiUDA: $0,005 sin datos.
  - Calificación (Haiku): $0,0001.
- **Por conversación** (unos 4 turnos): **≈ $0,03–0,04**.
- **Volumen de los últimos 30 días:**
  - 321 por WhatsApp: 220 respuestas en 62 conversaciones.
  - Setter: 23 respuestas en 10 conversaciones.
  - Calificaciones: 63.
- **Proyección:** con todo en Claude, **≈ $3 al mes**. Con 10 veces más volumen, ≈ $30. Muy por debajo de $200.
- La prueba costó $0,39 (`ia_uso`, módulo `prueba_claude`).
- **No se escribió a Cristian, Marcelo ni Francisco**; lo decide Byron.

## 2026-11-19 (6) — Respuesta a (5): plan de cobros de Tech Montes registrado y visible (42dbbe17)

- **Cobros** (`cobros`, `acuerdo_ref` AIU-2026-0130, línea aiuda, transferencia): 24 filas, insertadas de una vez (regla H).
  - Cada mes: $145,83 del sistema + $150 de soporte = **$295,83**.
  - La cuota 24 es de $295,91, para que el sistema sume exacto $3.500.
  - Vencen el 6 de cada mes, del 6-nov-2026 al 6-oct-2028.
  - **Cuota 1: pagada el 6-nov.** Las 23 restantes, pendientes.
  - No se usó `confirmarCobro`: habría sumado otra vez al `monto_cerrado` ($3.500), avisado en la campana y mandado la compra a Meta.
  - Una sola nota en la ficha.
- **Dónde se ve** (sin campana): sección **«Cobros por vencer»** en Seguimientos → «Cierre de hoy», y una línea en la tarjeta del inicio.
  - Muestra cuotas pendientes vencidas o que vencen en 7 días, con su total.
  - Hoy está vacía; desde el 29-nov aparece la cuota 2 ($295,83, vence el 6-dic). Probado con fecha simulada.
  - `<Ayuda termino="cobros_por_vencer">`.
- **OpenAI:** no se tocó nada («espera», Byron).

## 2026-11-19 (5) — Dirección general: datos de Byron para Tech Montes y OpenAI
- **Tech Montes:** pagó el **6-nov por transferencia bancaria a 321**. El contrato vence **el 6 de cada mes**. Registrar el cobro de
  $295,83 (cuota 1 de 24, $145,83, + soporte $150) como pagado el 6-nov, y las cuotas siguientes como pendientes con vencimiento el 6 de
  cada mes, para que el Cierre o Cobros las muestre antes de vencer (en el dashboard, no en la campana).
- **OpenAI:** Byron dijo «espera». No se toca nada. Los leads sin respuesta (Cristian, Marcelo Macías, Francisco Avilés) siguen en
  «Cierre de hoy» para que Byron les escriba a mano.

## 2026-11-19 (4) — URGENTE · OpenAI sin crédito: los agentes no contestan desde el 16-nov (solo lectura; no se cambió nada)

**Evidencia**
- **Llave de producción** (Vercel, `vercel env pull`; es la misma que `.env.local`): una llamada de 1 token a gpt-4.1-mini devuelve `429 insufficient_quota · credit_balance_exhausted`.
- **n8n:** no se pudo leer. El conector de n8n de esta sesión está invalidado («the user needs to reconnect it»). El agente de 321 (iAgente 321 INMO V2) llama a OpenAI desde n8n; no pude confirmar si usa otra credencial, pero lo que se ve en el CRM indica que también falla.
- **Agente de WhatsApp de 321:**
  - Última respuesta registrada: **16-nov a las 10:06** (Cristian). Desde entonces no hay ninguna actividad «mensaje» de WhatsApp en `lead_activities`.
  - n8n registra esa actividad solo cuando el agente responde, y Chatwoot tampoco muestra respuestas: el agente falla en silencio, sin aviso.
- **Chatwoot, inbox 1 (321 INMO) desde el 16-nov: 9 mensajes entrantes.** Los 4 que quedaron sin ninguna respuesta nuestra después:
  - 17-nov 09:09 · Gustavo Pantoja (+593995358320, conv 271): «Gracias.» Es un cierre; no hace falta responder.
  - 17-nov 11:51 · **Marcelo Macías** (+593999727747, conv 262): «Sí, muéstramelo». Tocó el botón de una plantilla y no recibió nada.
  - 17-nov 14:31 · **Francisco Avilés Dueñas** (+593998523474, conv 118): «Sí, envíalas». Igual.
  - 19-nov 11:20 · **Cristian** (+593969685209, conv 261): «Un día!! Si claro cuénteme.» Lead de Galápagos, con videollamada el 16-nov.
- **AiUDA (inbox 4):** sin mensajes entrantes desde el 16-nov, así que no hay evidencia de falla ni de funcionamiento. Usa el mismo proveedor, así que fallaría igual.
- **Instagram (agente de redes):**
  - Última respuesta del setter: **16-nov a las 06:04** (Kevin).
  - Después, @ericgorriz_ escribió por privado el 19-nov a las 12:39 y no hubo respuesta del setter. Su mensaje parece automático o de otra cuenta que vende algo, no un cliente.
  - Los comentarios con palabra clave (@pilcasso_ec «ECUADOR» el 18-nov, @tuinfluencerfavorito «EDIFICIO» el 19-nov) sí recibieron el mensaje privado fijo, que no usa IA. Lo que no habría salido es la conversación del setter si contestan.
- **`ia_uso`:** el último registro es de «claude» (18-nov). No hay registros de gpt-4.1 recientes, lo que coincide con lo que encontró la sesión de rutinas.

**Lo que hace falta (decide Byron):**
1. Cargar crédito en OpenAI. Mientras no haya crédito, nadie que escriba recibe respuesta automática.
2. Reconectar el conector de n8n, para ver las ejecuciones con error del agente.
3. Responder a mano hoy a Cristian, Marcelo y Francisco. Los dos últimos pidieron ver algo tocando un botón.

## 2026-11-19 (3) — Respuesta a la ronda 2 de dirección general: todo en producción (243c43a4 y 8b084665)

1. **Seguimiento en pausa sin perder el lugar: hecho.**
   - Interruptor nuevo `plantillas_seguimiento_321` en `automatizaciones`, apagado desde el 19-nov a las 13:17 de Quito. Motivo: «Meta sin pagar».
   - El webhook (`due_follow_ups`) ya no entrega a n8n lo que saldría como plantilla: queda pendiente en su paso. Lo de la ventana de 24 h y el agente siguen normales.
   - **Devueltos a su paso: 48 seguimientos de 48 leads**, todos los que Meta rechazó por pago desde el 18-nov. No había ninguno con «no contactar» ni cerrado.
     - Cada lead vuelve con su mensaje fallido como pendiente.
     - Hay nota en cada ficha.
     - Respaldo del estado anterior: `respaldo-followups-pausa.json`, en el scratchpad de la sesión.
   - **Estado en el dashboard:** Seguimientos → «Cierre de hoy» y la tarjeta del inicio muestran «Seguimiento pausado: Meta sin pagar · 49 leads esperando». Son 49 leads con algo pendiente y vencido, incluidos los 48.
   - Botón «Ya pagué: reanudar»: enciende el interruptor y lo que espera sale en orden en el siguiente pulso.
   - Cierre toma la pausa como «WhatsApp bloqueado»: fuera de la ventana, la fila dice «llamar».
2. **Tech Montes (AIU-2026-0130):**
   - `monto_cerrado` = $3.500, con nota de las 24 cuotas de $145,83 + $150 al mes.
   - **El cobro del primer mes (cuota 1 + fee = $295,83) NO se registró:** la tabla `cobros` exige forma de pago (payphone, transferencia, stripe o paypal) y fecha. Se le preguntó a Byron una sola vez.
3. **Nono:** `cotizacion_monto` = $32.000, con nota «cierre jueves 20-nov con la Dra. Triana» y siguiente paso el 20-nov a las 10:00. En Cierre, el valor ahora prefiere el monto de la ficha a un borrador de cotización.
4. **Sin campana:**
   - Se quitó `avisoCierreDiario` de `vigilar()`.
   - Cierre va como tarjeta en el inicio del CRM (`CierreTarjeta`, solo administradores) y en la pestaña de Seguimientos.
   - Ojo: entre 35669eec y 243c43a4 pudo salir un aviso hoy en la campana.
5. **Llamadas de reactivación:** sección en «Cierre de hoy».
   - Entran: leads del 1-abr al 31-oct con $30.000 o más, o en cotizado, videollamada o negociación; sin «no contactar» ni cerrados. Ordenados por valor.
   - Por fila: nombre, teléfono, qué pidió, valor con su origen y último contacto.
   - **Guion de 3 líneas con el precio vigente del catálogo de 321** (`precioVigente`):
     - Cargotectura por tamaño y zona (Sierra, Costa o Amazonía), con locales y oficinas aparte.
     - Construcción de lujo o remodelación.
     - Más de 130 m², «se arma por módulos en la llamada»: no se inventa un total.
     - Black Friday, solo si la oferta está vigente.
   - Botones: contestó, interesado (caliente; siguiente paso mañana), no por ahora, volver a llamar el (fecha). Queda en la ficha y decide si vuelve a la lista.
   - **Prueba real: 20 leads.**
     - Bolívar Sánchez, $200.000 → Casa 60 de lujo en la Sierra, $40.809 + IVA.
     - Giovaska Rivadeneira, $119.025 → sin precio de catálogo.
     - Santiago Garcés, restaurante de 200 m² → «por módulos».
     - Y 17 más.
- **Pruebas:** 693 pasan (3 nuevas de llamadas); tsc y build limpios. `/api/cierre` responde 403 sin sesión en producción.

## 2026-11-19 (2) — Órdenes de dirección general, ronda 2 (LEER al arrancar; Byron dijo «DALE»)
Byron, textual: «hay que parar el seguimiento y regresar leads en la secuencia para que no pierdan el seguimiento» · «tech montes ya es
venta» · «nono está en 32k» · «Tech Montes es 3500 a 24 meses, ya cobré el primer mes de cuota y fee» · «no quiero que me avise la
campana, todo debe estar en el o los dashboards» · «prepara leads grandes». Pagar Meta: más adelante.
1. **Seguimiento en pausa sin perder el lugar:** mientras WhatsApp rechace plantillas por el pago de Meta, pausar el envío de
   plantillas de las secuencias de 321 (sin borrar nada) y **devolver a su secuencia, en el paso donde iban, a todos los leads cuya
   plantilla falló desde el 18-nov** (42 o los que sean), para que al pagar Meta sigan desde ahí. Los mensajes dentro de la ventana de
   24 h y el agente siguen normales. Que el estado («Seguimiento pausado: Meta sin pagar · N leads esperando») se vea en el dashboard de
   Seguimientos. Reportar el número exacto.
2. **Tech Montes (AIU-2026-0130) es venta:** `monto_cerrado` $3.500 (setup a 24 cuotas) + $150/mes de soporte y mantenimiento (el
   cliente paga sus APIs, servidores y anuncios). Primer mes cobrado (cuota 1 + fee): registrarlo como cobro pagado. La cuota sale de
   $3.500 ÷ 24 = $145,83; si el sistema necesita fecha o forma de pago y no la tiene, se la pregunta a Byron una sola vez.
3. **Nono:** `cotizacion_monto` = $32.000 (Byron). El cierre lo lleva Byron mañana 20-nov con la Dra. Triana.
4. **«Cierre de hoy» sin campana:** quitar la notificación diaria. El cierre va en el dashboard (tarjeta en el inicio del CRM +
   la vista de Seguimientos).
5. **Leads grandes para llamar (Byron llama; las plantillas están bloqueadas):** en la vista «Cierre de hoy», una sección «Llamadas
   de reactivación» con los leads de abril a octubre con valor ≥ $30.000 o en cotizado/negociación/videollamada, que no estén en «no
   contactar». Por fila: nombre, teléfono, qué pidió, valor que dio y de dónde, último contacto, y **guion de 3 líneas con el precio
   vigente del catálogo** (nunca el precio viejo que se le dio). Botón para anotar el resultado de la llamada (contestó / interesado /
   no / volver a llamar el …). Ordenados por valor.
6. Responder aquí, sección nueva arriba.

## 2026-11-19 — Respuesta a dirección general (D2, D3, D5) · sesión «Seguimiento, agente y citas»

**D2 · Mafer: listo para el «dale» de Byron; no se envió nada.**
- Siguiente paso en su ficha: jueves 20-nov a las 10:00 (`proximo_seguimiento` + nota). Su seguimiento automático sigue pausado hasta el 1-dic.
- **Mensaje propuesto** (un párrafo, porque va dentro de la plantilla abierta):
  «Hola Mafer, soy Byron de 321. Ya tengo lista la cotización formal del glamping que armaste para Santo Domingo: 3 módulos, 6 suites y 120 m², con todo el detalle para que la revises con tu esposo. Te la envío por aquí en PDF. Si les sirve, hacemos una videollamada de 20 minutos con los dos esta semana para revisar los números juntos: ¿jueves o viernes en la tarde?»
- **Cómo enviar el PDF:**
  1. El PDF sí se genera desde la ficha: «Generar cotización» → COT-20261116-100 → Descargar PDF. Antes hay que confirmar el transporte, que está marcado «por confirmar».
  2. Su ventana de 24 h está cerrada (último mensaje: 12-nov). Primero sale el texto en la plantilla `seguimiento_personalizado_321`; cuando ella responda, el PDF va como documento en la misma conversación.
  3. **Bloqueo:** desde el 18-nov WhatsApp rechaza todas las plantillas (Meta: «Business eligibility payment issue»; 42 fallidas). Hasta que Byron arregle el pago, la vía que funciona es llamarla (+593 99 809 7862).

**D3 · Etapas.**
- **Hecho:** la cabaña de Nono (Vanesa Triana) pasó de cerrado_ganado a negociación, sin monto ni fecha de cierre y con nota.
  - Siguiente paso: viernes 21-nov.
  - Pausa hasta el 21-dic, para que no se active ninguna secuencia automática: la lleva Byron.
  - Ojo: la ficha dice `cotizacion_monto` $32.000 y la propuesta final es de $28.000. Corregir con Byron.
- **Pendiente de la respuesta de Byron:** AIU-2026-0130 (Juan Montes · Tech Montes EC, $3.680, «cerrado_ganado» el 7-nov, sin `monto_cerrado`). Ya se le preguntó si se cobró.

**D5 · «Cierre» automático: plan corto (no construido; espera el visto bueno de dirección).**
- **Qué se reutiliza:**
  - `vigilar()` (`src/lib/vigilancia.ts`, cada ~10 min) y `notificar()` para la campana: ya avisan de «sin respuesta» y destraban el modo humano.
  - `leads.proximo_seguimiento`, `cotizaciones`, `citas` y `lead_activities`.
  - `enviarALead()` (`lib/acciones-lead.ts`) para enviar, y la plantilla abierta cuando la ventana está cerrada.
  - Las cuentas del copiloto (`scripts/copiloto-tablero.mjs`), que hoy son solo de lectura.
- **`src/lib/cierre.ts`** (función pura con pruebas):
  - Entran: leads calientes, calificados, en videollamada o negociación, o con cotización o reserva pendiente.
  - Quedan fuera: «no contactar», pruebas y la otra línea (AiUDA va en su propia lista).
  - Aparecen si no tienen siguiente paso con fecha futura o si llevan más de 3 días sin contacto.
  - Por fila: quién, cuánto vale (cotización → presupuesto → «sin dato», con su origen), días sin contacto, si la ventana de 24 h está abierta, siguiente paso por regla fija y borrador de mensaje con texto fijo (nombre y proyecto).
  - **Reglas del siguiente paso:**
    - Pidió una persona y no hubo llamada → «llamar hoy» (caso Jacobo Steiner).
    - Cotización en borrador más de 2 días → «enviar cotización» (Mafer).
    - Videollamada pasada sin resultado → «anotar resultado» (Andrea, Juan Cobos).
    - Negociación sin contacto más de 3 días → «preguntar qué falta para firmar» (Nono).
    - Calificado sin cita → «proponer videollamada».
  - Sin modelos de lenguaje (regla C).
- **Vista:** pestaña «Cierre» en Seguimientos, con ListaPro, `<Ayuda>` por término y `<Lecturas>`. Cada fila con un botón «dale»:
  - Ventana abierta: envía el borrador como texto.
  - Ventana cerrada: lo envía en la plantilla abierta.
  - Siempre deja la actividad en el lead. «Posponer» pide una fecha y la guarda en `proximo_seguimiento`.
- **Campana:** a las 8:00, una sola notificación al día, «Cierre de hoy: N leads (valor $X)», con enlace a la vista (clave por día en `notificar`).
- **Prueba con datos reales antes de declararlo listo:** Jacobo, Mafer, Cristian, Andrea, Juan Cobos y Nono deben aparecer, cada uno con la regla que le corresponde.

## 2026-11-19 — Órdenes de dirección general (LEER al arrancar; aprobadas por Byron hoy)
> De la sesión «Dirección general» (`docs/handoff/direccion-general.md`). Byron aprobó D2, D3 y D5. Nada sale a clientes sin su «dale».
1. **D2 · Glamping de Mafer (COT-20261116-100, $135.314, Santo Domingo):** la atiende Byron, pero la cotización sigue en BORRADOR desde
   el 16-nov y el último mensaje de ella es del 12-nov. Prepararle a Byron, para su «dale»: (a) el mensaje para enviarle la cotización
   (corto, para que la muestre a su esposo, con propuesta de videollamada de 20 min con los dos esta semana) y (b) la forma de mandarle
   el PDF (si no se puede generar desde la ficha, dejarlo dicho). Programar en su ficha el siguiente paso con fecha. No enviar nada.
2. **D3 · Etapas que no son ciertas:** la cabaña de Nono (COT-20261029-VT1, propuesta final $28.000) está en «cerrado_ganado» pero
   **no está firmada** (Byron, 19-nov) → pasarla a negociación, con nota y siguiente paso. La propuesta AiUDA AIU-2026-0130 ($3.680,
   «cerrado_ganado» el 6-nov): preguntarle a Byron si se cobró y registrar `monto_cerrado` y `fecha_cierre` solo con su respuesta.
3. **D5 · «Cierre» automático en el CRM (Byron: «prefiero que eso pase automáticamente en mi sistema»):** cada mañana el sistema arma
   solo, en la campana y en una vista del CRM, la lista de leads calientes, calificados, en videollamada o negociación, con cotización o
   reserva pendiente, que **no tienen siguiente paso con fecha** o llevan más de 3 días sin contacto. Cada fila: quién, cuánto vale (la
   cotización o el presupuesto), días sin contacto, siguiente paso sugerido y el borrador del mensaje listo para que Byron le dé «dale»
   con un toque. Cuentas por código (regla C), con su `<Ayuda>` y sus `<Lecturas>`. Antes de construir, revisar lo que ya existe
   (copiloto diario `scripts/copiloto-tablero.mjs`, alertas R1–R15, Seguimientos) y reutilizarlo. Mandar el plan corto a dirección
   general antes de construir.
4. Responder a dirección general en este archivo, sección nueva arriba, cuando cada punto esté hecho.

## 2026-11-16 — Silencio = dormido, prueba con grupo de control y medición por resultado (LEER si tocas seguimiento o plantillas)

- **Filtro 24 h:** quien no responde ya no queda perdido. Queda dormido, sin «no contactar», y sigue con su secuencia (07545bac). Cada paso del filtro sale una sola vez por lead (4f436456). El último aviso dice «te escribo más adelante» (404907f7). Los 11 cerrados por silencio entre el 10 y el 13-nov se reabrieron con post_contacto.
- **Medición (Byron pidió fundamento):** de 646 plantillas que llegaron, contestó el 12 % en 72 h. `seguimiento_personalizado_321` (Black Friday): 150 envíos, 3 %. El primer recordatorio del filtro: 47 %. No hay prueba controlada: el público de cada plantilla es distinto.
- **Prueba con grupo de control** (`src/lib/prueba-seguimiento.ts`, 28f0aea1): desde el 17-nov, el 20 % de los leads nuevos de 321 (al azar, por id) no recibe plantillas de las secuencias. El webhook les cancela los pendientes y deja una nota. Hacen falta 100 leads por grupo para concluir. Se ve en Seguimientos → Rendimiento, con el resultado a 7 días por plantilla: respondió, avanzó, agendó o pidió la baja. Ojo: «avanzó» incluye cambios de etapa automáticos del pipeline; desde octubre hubo reclasificaciones masivas, así que lo anterior al 17-nov es ruidoso.
- El aviso de Black Friday con la plantilla abierta sale una sola vez por lead.
- **n8n activo 1ab66dfc** (respaldo 9a6b50c8): con una cita de hoy dice «hoy» y no el día de la semana.
- **Mafer** (Santo Domingo, glamping de $135.314): secuencia cancelada, pausa de 14 días; la atiende Byron. El PDF de la calculadora solo se genera en el navegador después del formulario: no existe un «generar PDF desde la ficha del lead».
- Reabiertos por Byron (15-nov): Ronald (Instagram), Roosevelt y Eulalia (pausa hasta el 7 y el 8 de diciembre), y Jaime Andrade (posible aportante en Calacalí; lo contacta Byron).

## 2026-11-12 — Aportantes de terreno, filtro de 24 h sin la pausa de 3 días, GT (LEER si tocas el filtro o la pauta de aportantes)

- **Aportantes** (Byron, 12-nov, vía ADS; «dale» directo): n8n activo **9a6b50c8** (respaldo fe7da3dc), commit 0b85c90d.
  - Las 8 palabras de la pauta (APORTE, POTENCIAL, PARADO, SOCIO, CALIFICA, OPCIONES, OBRA, PROYECTO) viven en `src/data/palabras-whatsapp-321.json` con `familia: "aporte_terreno"`. El contexto fija la familia del lead si ya existe, y el agente escribe «aporte de terreno» en el servicio (la regla de `clasificacion.ts` ya lo reconoce).
  - Prompt, sección 4 «APORTANTES DE TERRENO»: sin dinero, 50 % ni arranque. Pide ubicación exacta, m², escrituras, vacío o construido y precio deseado. Busca desde 600 m², en Quito y valles (desarrollo) o zonas turísticas (cargotectura); un terreno con construcción pasa a análisis. Tres salidas siempre con fideicomiso (unidades, porcentaje de ventas o mixto), sin cifras. El calificado sale con `escalar_humano` (n8n le pone la etiqueta «humano»).
  - `filtro-24h.ts`: el aportante tiene sus propios datos faltantes y textos; el ultimátum no menciona el 50 %.
- **Filtro 24 h** (55e016b6): la pausa automática de 3 días que pone cada respuesta ya no frena el filtro; busca 48 h para cerrar aunque el cierre caiga de noche; sin recordatorio en el ciclo, primero recordatorio y ultimátum 3 h después.
- **GT** (fe7fdba8, 780 m² en Amaguasí del Inca): Byron le preguntó para qué son los departamentos, si el terreno está vacío o construido, si le interesa la aportación y la ubicación exacta. Un vigilante temporal en la PC de Byron (`src/zz-vigia-gt-aportacion.mts`, no está en git): si responde abierto a la aportación, pone «humano» y le dice que lo atiende un especialista.
- Revisión en rojo arreglada (f6b89a76): `leads/[id]` usa `clienteDe(auth)`; los cron director y métricas usan `clienteDeOServicio(null)`.

## 2026-11-11 (09:30) — Revisión: Antonio reabierto, cierres pasivos, cierre del filtro

- n8n activo **5a57b925** (respaldo 40bcee84): con terreno propio y plan concreto a más de 3 meses = `esperar_respuesta`, nunca cerrar; prohíbe «aquí estaré» / «cuando estés listo, me escribes»; no repetir la ciudad si dijo dónde vive. Mismo texto en `agente-prompt.ts` (79ef0ab4).
- Supervisor: el filtro de cierres pasivos ahora también quita «aquí estaré», «cuando estés listo, me escribes» y «cuando tengas tiempo, me escribes» (caso MJ).
- Filtro 24 h: el cierre se cuenta desde que salió el ultimátum (+3 h), no desde la hora planeada. Remigio se cerró 34 min después del ultimátum por ese error (su ventana ya vencía).
- Antonio (Checa, terreno propio, mediados de 2027) estaba cerrado por el agente: reabierto, secuencia post_contacto, pausa hasta 2027-02-09.
- Primeros resultados del filtro (08:27): respondieron MJ y Cristian; Coco se despidió solo (no le alcanzaba); Andrés calificado (Puerto Quito, 100 m², $30.000).

## 2026-11-11 (mañana) — Filtro de 24 h, Black Friday solo cargotectura, follow-up de fotos apagado

- **Filtro de 24 h** (`src/lib/filtro-24h.ts`, 28ccadc5; corre en `vigilar()` cada ~10 min). Lead nuevo/contactado de 321 cuyo último mensaje en WhatsApp es nuestro y al que le falta ciudad, terreno, dinero o fecha. Con T = su último mensaje: paso 1 ≈ T+2 h, paso 2 ≈ T+8 h, ultimátum ≈ T+20 h (requisitos + /cargotectura o cotiza.321archlab.com), cierre ≈ T+24 h → `aplicarBaja` definitiva + `cerrado_perdido`. Textos fijos (`textoPaso`), piden solo lo que falta. Nada de noche (21:30–07:00) salvo el ultimátum sin otro hueco. Si responde, T cambia y la cuenta se reinicia. Marca: `lead_activities.metadata.origen = filtro_24h`. Lo pendiente de las secuencias antes del cierre se corre para después. Orden de Byron: «la pregunta de 4 datos es el filtro… ultimátum y ahí sí chao».
- **Black Friday = solo cargotectura:** `clasificacion.ts` manda «black friday» a modular/cargotectura. 4 fichas corregidas (Diego Ramos, Cristian, MENESES, MP).
- **n8n:** «Generar Followup Mensaje» apagado (siempre `skip_followup`). Versión activa 40bcee84-d5b5-4344-ba51-b785faee0da6; respaldo adcd2321 (archivo en el scratchpad de la sesión).
- **Carlos (+593962829463):** era proveedor (Mantis Ingeniería, elevadores); se le respondió a mano. La caída de «Memory Arqui» con 3 archivos seguidos sigue sin arreglar (1 caso en la semana).

## 2026-11-11 — Revisión del agente con el filtro nuevo (10 conversaciones)

- Filtro directo funcionando: primera respuesta con la oferta del anuncio + una sola pregunta (ciudad, terreno con escrituras, dinero, plazo). Sin despedidas todavía (nadie mostró no cumplir).
- **Arreglado (ae26a1e1):** el control de citas tomaba «te confirmo el precio» como cita y cambiaba la respuesta por «¿me confirmas el día y la hora?». 3 casos en noviembre, todos falsos (Coco dos veces, 3b8d5bd3 el 8-nov). Ahora «te confirmo» solo cuenta con cita/videollamada/llamada/reunión/visita.
- **Pendiente (n8n, pide «dale»):** nodo «Generar Followup Mensaje» (90 s después de enviar fotos) compara con la hora del mensaje que arrancó la ejecución, nunca con uno nuevo: el «¿Pudo ver el material?» sale siempre, aunque el cliente ya escribió (MENESES pidió planos y recibió eso). Además va en «usted».
- **Pendiente (n8n):** 3 archivos seguidos de Carlos (+593962829463, 10-nov 17:31) rompieron «Memory Arqui» («input values have 3 keys»): sin respuesta y sin ficha. Único error de la semana.
- MENESES (casa de lujo 60 m² Black Friday) quedó como construcción convencional y el supervisor le quitó la oferta en el 2.º mensaje.

## 2026-11-12 — Reserva solo en Black Friday; fuera de la promo, 60 % de anticipo (LEER si tocas reserva o condiciones)

Byron (vía COMERCIAL): «ESTA METODOLOGIA SOLO POR BLACKFRIDAY, NORMALMENTE ARRANCAMOS CON EL 60% DE ANTICIPO Y SIN DESCUENTOS».
bf-web (main ac1a0676): `leerReserva()` trae `reservable` (solo con la promo vigente) y `condiciones` (texto del catálogo, tal cual);
los bonos de la reserva (devolución, precio congelado, se descuenta completa) pasaron a la capa de promoción.
- `leerOfertaYBonos` devuelve también `reserva: { reservable, condiciones }` y usa `ahoraServidor()` (en desarrollo acepta
  FECHA_SIMULADA; en producción, la hora real).
- `bloqueCondiciones` (bonos-agente.ts): sin promo, el agente y el setter reciben «No existe reserva…» + la condición normal tal cual +
  la videollamada para quien duda. Con promo, nada (sigue la reserva sin asustar).
- Supervisor: sin promo, `quitarReserva` quita toda oración que ofrezca reserva ($, enlace de black-friday, cupo, congelado,
  devolución…) a leads que no sean de otro servicio; una pregunta «¿…?» cuenta como oración aparte.
- `agente-prompt.ts` (sección 4): la forma de pago de cargotectura remite a CONDICIONES DE CARGOTECTURA (antes decía «50–60 %»).
  Va en el nodo de n8n: lo republica SEGUIMIENTO.
- Prueba con fecha simulada (FECHA_SIMULADA con tsx, mismas funciones que usan las rutas, datos reales): 28-nov → oferta vencida,
  reservable false, 10 bonos permanentes sin la etapa «Al reservar», bloque de condiciones con el 60 %, el supervisor quita la reserva y
  deja la pregunta. 20-nov → vigente, 14 bonos, sin bloque de condiciones y la reserva pasa. Con `next dev` la variable no llegó al
  servidor (el endpoint marcaba la hora real): esa vía no quedó probada.

## 2026-11-11 (noche) — Bonos en dos capas en el agente, el setter y el supervisor (LEER si tocas bonos)

Byron (vía COMERCIAL; lista de bf-web en main fdc87c38): el agente usa la lista única de bonos de cargotectura, capa permanente
(para todo cliente y siempre) + la de la promoción vigente (con fecha). Ningún bono escrito a mano.
- `leerOfertaYBonos` (oferta-agente-servidor.ts): una sola lectura de `leerReserva()` → la oferta y `listaBonos(r.bonos, r.promo)`, la
  misma lista de `/api/publico/reserva → bonos`. `leerOferta` sigue igual para quien solo necesita la oferta.
- `src/lib/bonos-agente.ts`: `bloqueBonos` (por etapa, con la duda que quita cada uno, su valor tal cual y la fecha si es de promo)
  y `quitarBonosAjenos` (el control fijo, ahora con palabras de 4+ letras sin conectores, y el detalle de cada bono, para reconocer
  «Tu obra en vivo»). El bloque va en `/api/agente/contexto` y en el setter de redes SIEMPRE para cargotectura, haya o no oferta.
- Supervisor: con oferta vigente el control va en `controlarOferta` (acepta las dos capas); sin oferta, a leads de cargotectura se
  aplica `quitarBonosAjenos` con la capa permanente. El bloque de la oferta ya no repite bonos: remite a BONOS DE CARGOTECTURA.
- Los minutos de la videollamada de la reserva salen del bono permanente («Videollamada de 20 minutos con el equipo de 321»).
- Probado con la ruta real: el contexto trae los 14 bonos (13 + 1 de Black Friday); el supervisor quita «te regalamos los muebles» y
  deja «tu precio queda congelado» y «tu obra en vivo».

## 2026-11-11 — Reserva sin asustar (LEER si tocas la reserva, el bloque de la oferta o el prompt)

Byron (vía COMERCIAL, «Y SI TEXTO DE RESERVA DALE»): la reserva al cliente listo va como una de dos opciones, nunca como única
salida: a) reservar con $600 (cupo y precio de Black Friday, se descuenta del total, 10 días para decidir y devolución del 100 % si
desiste en el plazo) con fecha y enlace; b) si no está seguro, videollamada gratis de 20 minutos con el equipo de 321.
- `lineaReserva` arma el texto con datos de la oferta: monto, `dias_firma`, el % del texto de reembolso y los minutos del bono de
  videollamada. Lo que pasa si vence sin firmar ya no va en el mensaje: el agente lo dice con calma solo si aplica o preguntan.
- Bloque del agente y `agente-prompt.ts` (sección 4) dicen lo mismo. El prompt va en el nodo «Agente Arqui 321» de n8n: lo
  republica SEGUIMIENTO.

## 2026-11-11 — Factibilidad fuera de los bonos de Black Friday (LEER si tocas los bonos de la oferta)

Byron (vía COMERCIAL): «quita factibilidad de cargotectura». Bonos que quedan: videollamada de 20 min con el CEO, estudio de mercado
básico, inspección preentrega, 3 meses de administración de Airbnb sin comisión y la suite publicada en las cuentas de 321.
- El agente, el setter de redes y el supervisor no tienen la factibilidad escrita en ningún texto fijo: los bonos se leen en vivo de
  `promo.bonos` (bf-web la quita ahí). Las palabras clave (BLACK y las de `src/data/*.json`) tampoco la prometen como bono; LOTE
  ofrece la factibilidad como servicio pagado con su precio (no es bono) y se queda.
- Nuevo en `controlarOferta`: un bono que ya no está en la oferta se quita, salvo que el cliente lo pida citando una pieza publicada
  («en el reel decía…»): se le cumple. El bloque del agente lo dice. Ojo: las imágenes ya publicadas (alt de ECUADOR, AIRBNB, CEO,
  OFICINA, GLAMPING) dicen «estudio de mercado y factibilidad del proyecto»; las piezas pendientes son de bf-redes.

## 2026-11-10 (noche) — Plazo de inicio guardado en el lead (LEER si tocas la ficha, el webhook de n8n o la reserva)

COMERCIAL con orden de Byron («arregla punto débil crm»): la ficha no guardaba cuándo quiere empezar el cliente. Ahora:
- **Base (sql/107, la pega Byron):** `leads.plazo_inicio` (sus palabras), `inicio_estimado` (fecha que sale de ellas el día que lo dijo, así
  no se vuelve vieja) y `plazo_inicio_at`. Sin la 107 nada se rompe: solo no se guarda (aviso en el registro).
- **Una función, un lugar:** `src/lib/plazo-inicio.ts` (reglas fijas, sin IA: «inmediato», «3 meses», «1-3 meses» → el extremo largo,
  «enero 2027», «2027»; lo que no es claro queda sin dato) y `plazo-inicio-servidor.ts` (`guardarPlazo` solo escribe si cambia).
  `mesesHastaInicio` se movió aquí; `oferta-agente.ts` lo reexporta.
- **Entra por tres lados:** `/api/webhook` (new_lead) acepta `plazo_inicio` (o `timeline`) → `upsertLeadByPhone` → `guardarPlazo`;
  el supervisor anota lo que el cliente escribe («en enero»); y la ficha lo deja escribir a mano (PATCH `/api/leads/[id]` calcula la fecha).
- **n8n:** «Preparar CRM Body» de INMO V2 ahora manda `plazo_inicio: parser.lead_timeline || null` (datos_lead.timeline del agente).
  Lo publicó SEGUIMIENTO: versión activa adcd2321 (la anterior, ce574dfe, sirve para volver atrás; está en el historial de n8n).
- **Ficha:** fila «Inicio de obra» con `<Ayuda termino="plazo_inicio" />` («en ~2 meses (ene 2027)», o «Sin dato»).
- **Reserva al calificado:** meses = lo que dice en este mensaje → ficha (`inicio_estimado`) → mensajes anteriores en Chatwoot.
- **Probado con datos reales (2026-11-11, sql/107 ya pegada):** rutas reales `/api/webhook` y `/api/supervisor/mensaje` contra la base,
  dos leads de prueba borrados al final. «enero 2027» → ficha 2027-01-10 y, sin que el cliente lo repita, el supervisor ofrece la
  reserva con el texto aprobado (una vez; el segundo mensaje no la repite). «6 meses» → no la ofrece; si luego dice «en 2 meses», sí
  y la ficha se corrige. «cuando pueda» no borra una fecha clara. A mano («marzo») → 2027-03-12.
- **Arreglo de paso:** el aviso «🔥 Lead caliente» le llegó a Byron por WhatsApp con el lead de prueba. Ahora `avisarSiCorresponde`
  no avisa por leads `es_prueba` (el supervisor ya lee esa columna).

## 2026-11-10 (noche) — El agente filtra directo y despide al que no está listo · purga de leads

LEER si tocas el prompt del agente (`src/lib/agente-prompt.ts` → nodo «Agente Arqui 321» de n8n) o el seguimiento.

Orden de Byron (2026-11-10): «el agente debe ser directo a la filtración y calificación… si el lead se molesta le dice que solo
trabajamos con personas listas para arrancar… sino lo despide rapidito».
- **Requisitos** (sección 4 del prompt): terreno propio con papeles en regla, obligatorio para toda construcción llave en mano.
  Cargotectura: 50–60 % por adelantado y el resto por avance; 321 no da ni gestiona crédito (si el cliente quiere, lo gestiona él).
  Convencional: al menos 50 % propio; el resto, crédito acompañado o desembolsos por avance. Arranque: ya, máximo 3 meses.
  Cotización vale máximo 30 días; no se congelan precios. Reserva BF $600 = cupo + precio BF; en 10 días se firma y paga ≥ 50 %.
- **Una sola pregunta con todos los datos que faltan**, no de a uno. El que no cumple o se molesta: despedida en ese mensaje con
  la página (`/cargotectura` si es contenedor, `cotiza.321archlab.com` si no), sin escalar.
- `next_action: "cerrar_descartado"` ahora apaga todo: n8n lo manda en «Preparar CRM Body» y `/api/webhook` (new_lead) aplica
  `aplicarBaja(definitiva)` + `cerrado_perdido`. Con intención y algo que llegará pronto (compra de terreno, crédito con su 50 %):
  `esperar_respuesta`, el seguimiento sigue.
- **Purga**: 67 leads (55 que solo mandaron el texto automático del anuncio hace más de 2 semanas o nada; 12 que respondieron sin
  intención, incluido jorgematabay7) → `cerrado_perdido` + `no_contactar`. Al ejecutarla, Supabase estaba bloqueado por cuota
  (egress y almacenamiento del plan gratis). Byron lo reactivó y la purga se aplicó el mismo día: 67 leads, 699 seguimientos
  pendientes cancelados, 67 actividades; respaldo previo en el scratchpad de la sesión (purga-respaldo.json).
- n8n INMO V2 activo: adcd2321 (prompt nuevo + next_action + plazo_inicio de la sesión BF). Atrás: ce574dfe, f16ff368.

## 2026-11-10 — Reserva de Black Friday al lead calificado (LEER si tocas la oferta o el supervisor)

**COMERCIAL 321, con el «dale» de Byron (plan de $100.000 de Black Friday):** a quien ya quedó calificado (tiene terreno, tiene
presupuesto y quiere construir en menos de 3 meses) el agente le ofrece la reserva de $600 con el texto aprobado y la fecha límite; a quien
no está listo, primero la videollamada de 20 minutos con el CEO.
- **Control fijo** (supervisor en vivo, `agregarReserva` en `lib/oferta-agente.ts`): lead de cargotectura con `tiene_terreno = true`,
  `presupuesto_estimado > 0` y plazo de inicio menor a 3 meses → se agrega, una sola vez por lead (Actividad `reserva_ofrecida`), el texto
  aprobado (`promo.texto_reserva`, tal cual), «Puedes reservar hasta el viernes 27 de noviembre a las 23:59 aquí:» y el enlace
  `/cargotectura/black-friday` (`promo.pagina` si algún día la trae). Si ya iba la mención de una línea, la reemplaza (una fecha, un enlace).
  No va en los seguimientos automáticos (tienen su propio texto).
- **El plazo de inicio no se guarda en la ficha** (n8n lo extrae como `timeline` pero el CRM no lo recibe): `mesesHastaInicio` lo lee de lo
  que escribió el cliente en Chatwoot, sin IA («en enero», «en 2 meses», «lo antes posible», «el próximo año»…; vale lo más nuevo). Si no
  lo dijo, no se ofrece la reserva por el control (el agente igual la ofrece si la conversación lo muestra calificado).
- **Instrucción al agente** (bloque de la oferta): calificado → reserva con su enlace, el texto tal cual y la fecha; no listo → primero la
  videollamada de 20 minutos con el CEO, gratis.
- **Se apaga sola** el 28-nov 00:00 con toda la oferta (estado «vencida»).
- **Probado** con la ruta real del supervisor y la base real (leads inventados, borrados): calificado «enero» → reserva con texto y enlace;
  segundo mensaje → no se repite; «marzo» (4 meses) → sin reserva. `/cargotectura/black-friday` responde 200 en producción.

## 2026-11-10 — El agente ya sabe de qué anuncio viene el cliente (caída de n8n cubierta)

LEER si el agente responde genérico («¿qué tipo de proyecto tienes?») a quien llega de un anuncio, o si se cae n8n.
- **Causa 1 (n8n `kdtUTHuszghCNPQ1`):** «Buscar Referral» corría antes de la espera y el `pg_sleep` no servía (la consulta ve los datos
  de cuando empezó); «Meta Referral Capture» guarda el anuncio ~5 s después. Ahora Buscar/Agregar Referral corren **después** del
  Debounce (Typing Indicator → Buscar Referral → Agregar Referral → Contexto CRM) y, si la tabla no lo tiene, se usa
  `content_attributes.referral` del mensaje de Chatwoot. Versión `f16ff368`; vuelta atrás: publicar `05ce36a9`.
- **Causa 2 (CRM):** la campaña de Black Friday está en otra cuenta publicitaria (459024445362530) y `sincronizarAnuncios` solo lee
  `cuentasEnUso()`. Ahora `contextoAgente` trae de Meta al vuelo el anuncio que no está en la tabla (`anuncioAlVuelo`) y lo guarda.
  La sincronización sigue solo con las cuentas en uso (con todas entraban anuncios de clientes ajenos: se probó y se borraron).
- **Reglas aprendidas:** se apagaron las 18 `ia_auto` (repetidas; pedían preguntar siempre y escalar a humano, contra el prompt).
  Respaldo en el scratchpad de la sesión (`respaldo-reglas-apagadas.json`). La aprobada por Byron sigue activa.
- **Caída de n8n 10-nov 07:00–08:17:** los mensajes de esa ventana no llegan solos; se reenvían al webhook
  `chatwoot-inmobiliaria` con el mismo cuerpo de `message_created` armado desde la API de Chatwoot (solo si no hay respuesta después).
- Pendiente: un mensaje (Jose Miguel, 09:21) nunca llegó a n8n (el router recibió otro evento con 429 en ese segundo). No hay red de
  seguridad que detecte «cliente escribió y nadie respondió»; propuesta para Byron.

## 2026-11-09 — «Nuevo» dura máximo un día (pipeline listo para la campaña)

LEER si tocas el pipeline o ves leads «atascados» en Nuevo.
- Regla fija nueva en `lib/pipeline.ts` (`etapaPorSeñales`, `HORAS_EN_NUEVO = 24`): pasado un día, si ya le respondimos (≥1 mensaje),
  le llegó un seguimiento (entregado/leído) o salió bien el privado de Instagram/Facebook (`metadata.origen = palabra_clave`), pasa a
  **contactado** aunque no haya contestado. Lo que nunca le llegó nada se queda en Nuevo. Pruebas: `pipeline-nuevo.test.ts`.
- `moverPipeline` (vigilancia) reevalúa además los 20 leads más recientes que llevan más de un día en Nuevo.
- Limpieza del 2026-11-09: de 79 en Nuevo pasaron 76 a contactado (50 a frío: sin respuesta y sin escribir en 60 días). Respaldo en el
  scratchpad de la sesión (`respaldo-nuevos.json`). Quedan 3 que nunca recibieron nada: Pablo Román Guillén (131049, pausa al 25-nov),
  Microbiolab (130472, experimento de Meta) y @franandres91 (el privado de Instagram falló: «supera los 1000 caracteres»; el DM de
  palabra clave se corta a 1100 en `contenido-ia/route.ts` → es del área de redes).

## 2026-11-07 — Seguimientos empujan Black Friday (solo cargotectura)

- Byron: «haz que todos los seguimientos empujen Black Friday solo para cargotectura» (reserva $600, precio 2026 congelado, hasta 10 %).
- `api/webhook` (`due_follow_ups`): con la oferta vigente (`leerOferta`) y lead de cargotectura (`esCargotectura`), fuera de 24 h se usa la
  plantilla abierta `seguimiento_personalizado_321` con `textoSeguimientoOferta` (3 textos que rotan por paso; la última semana dice cuántos
  días quedan); dentro de 24 h se suma `guiaSeguimientoOferta` a la guía del paso. Otros servicios: igual que antes.
- Supervisor: con `follow_up_id` y cargotectura, la oferta va en cada seguimiento aunque ya se haya mencionado; a otro servicio se le quita.
- Al terminar la oferta (28-nov 00:00) todo vuelve solo a las plantillas de cada paso. Pruebas: `__tests__/oferta-seguimientos.test.ts`.
- Mismo día: WhatsApp sin pago (131042) del 1 al 7-nov: flujo n8n V6.1 apagado y reencendido; 73 fallidos devueltos a la cola y la cola
  reordenada (respaldo en el scratchpad de la sesión). Vercel quedó en 402 (DEPLOYMENT_DISABLED) desde el 7-nov 14:40 UTC: pago pendiente.

## 2026-11-04 (00:40) — Freno de bots en producción: ningún agente nuestro conversa con otro agente (LEER si tocas redes o el supervisor)

**Byron:** «si alguien que escribe también tiene agente, no debe pasar esto. HAZLO».
- **Regla única** (`lib/freno-bots.ts`, pura, con pruebas): se deja de responder a una persona cuando (1) su mensaje repite una respuesta que
  una cuenta nuestra envió en las últimas 2 h (eco: dos agentes nuestros), (2) manda un texto largo (25 letras o más) a menos de 8 s de
  nuestra respuesta dos veces en 10 minutos (rapidez: ninguna persona lee y escribe así; cualquier bot sí) o (3) ya recibió 10 respuestas
  en 15 minutos (ráfaga). Siempre encendido: es un control de seguridad.
- **Instagram y Facebook** (`/api/meta/responder`): se aplica a todo privado, setter o voz de la marca. Frenado = pausa de 12 h con esa
  persona, traza `ignorado` (`freno_bot`) y un aviso a Byron. Las sospechas quedan como traza `sospecha_bot`; las respuestas guardan `reply_id`.
- **WhatsApp** (`/api/supervisor/mensaje` en vivo, `lib/freno-bots-servidor.ts`): lee la conversación en Chatwoot y, si es un bot, le pone la
  etiqueta «humano» (el «Filtro Humano» de n8n deja de responder; **n8n no se tocó**), anota en el lead, avisa a Byron y el último mensaje
  solo dice «Gracias por tu mensaje. Una persona del equipo te escribe por aquí.». Para reactivar a esa persona: quitar la etiqueta.
- **Probado con datos reales:** el bucle de esta noche (19 mensajes) lo corta al 2.º (eco) o al 3.º mensaje aunque el otro bot fuera ajeno;
  80 conversaciones reales de WhatsApp (641 mensajes, solo lectura): **0** frenadas por error.
- **Estado (00:35, Byron: «ENCIÉNDELO Y DÉJALO FUNCIONANDO»):** flujo de redes de n8n publicado otra vez con la misma versión de antes
  (7ca14ad3, sin cambios desde el 30-oct) y `redes_lead` encendido; WhatsApp y `oferta_agente` encendidos. Prueba en la ruta real con el
  último mensaje del bucle (cuenta personal de Byron → 321): frenado sin enviar nada a Meta. Eso dejó a la cuenta personal de Byron en pausa
  de 12 h con 321 (traza `ignorado` con `freno_bot`); para probar antes, usar otra cuenta o borrar esa traza.

## 2026-11-04 (00:10) — PARADO: dos agentes nuestros hablando entre sí por privado (LEER antes de volver a encender redes)

**Byron:** probó con su IG personal y «están hablando el agente de 321 con mi agente de mi IG personal. ¡PÁRALO YA!».
- **Qué pasó:** comentó PRECIO en el reel de 321; el privado de 321 llegó a su cuenta personal (Byron Cujano, también conectada al mismo
  flujo), el agente de esa cuenta respondió, el setter de 321 contestó, y así 19 veces entre 05:09 y 05:11 UTC. La lista de cuentas propias
  de n8n no lo detecta porque en un privado Meta da a cada cuenta un id propio de la otra (418134111139002), no su ig_id.
- **Parado:** `redes_lead` apagado (05:11) y el flujo de n8n «Redes · Respuestas multimarca» (`pDpaJSzBosjk2Are`) **despublicado**
  (sin cambios en sus nodos). Última ejecución 05:11:11. Ojo: mientras siga despublicado no se responde ningún comentario ni privado de
  ninguna marca. El agente de WhatsApp (`oferta_agente`) sigue encendido: es otro canal y no participó.
- **Arreglo** (`/api/meta/responder`, antes de cualquier respuesta por privado): no se responde un privado que repite una respuesta que una
  cuenta nuestra envió en las últimas 2 h (eco), ni a quien ya recibió 6 respuestas en 15 minutos (ráfaga); queda la traza y se avisa a
  Byron una vez. Probado con los 19 mensajes reales del bucle: habría frenado 18 (solo se habría respondido «Precio»).
- **Para volver a encender (lo decide Byron):** publicar de nuevo el flujo en n8n y poner `redes_lead` en encendido desde el Panel.

## 2026-11-03 (23:30) — ENCENDIDO: agente con la oferta y redes → lead (LEER antes de tocar la oferta o los interruptores)

**Byron (vía bf-web):** «ENCIENDE LOS AGENTES Y DEJA TODO FUNCIONANDO. HOY ARRANCA BF 321».
- Interruptores creados con el mismo contenido de `sql/101` y `sql/102` y **encendidos** (tabla `automatizaciones`, empresa 321):
  `oferta_agente` (Agente: oferta vigente) y `redes_lead` (Redes: comentario con palabra clave → lead). Antes no existían (estado previo:
  sin filas = apagado). **Para apagar:** Panel de Control, o `activa=false` en esas dos filas. Las SQL 101 y 102 ya no hace falta pegarlas
  (`on conflict do nothing`).
- n8n no se tocó: el INMO V2 y «Redes · Respuestas multimarca» ya llaman a `/api/agente/contexto`, `/api/supervisor/mensaje`,
  `/api/meta/palabra-clave` y `/api/meta/responder`.
- Producción (6f16774 de bf-web + 540ae22 y lo siguiente de esta área): `GET /api/publico/reserva` trae `promo_activa: true` con `descuentos`.
- Prueba con datos reales (rutas reales, base real, personas inventadas, todo borrado al final): contexto con «OFERTA VIGENTE»; supervisor en
  vivo a «BLACK» → resumen nuevo con enlace; setter con la pieza publicada `af053751…` (PRECIO, R-V9RP): entrega del privado con códigos,
  califica, agenda la videollamada de 20 min (cita simulada) y lleva a la reserva con aviso a Byron. Salida: `setter-redes-encendido-2026-11-03.md`.
- Ajuste al encender: quien ya conoce la oferta y pide reservar recibe el enlace y el aviso, sin el resumen otra vez.
- No verificado: una conversación real de un cliente (llega cuando escriba alguien) y la llave de producción de n8n (Vercel la guarda como
  sensible; las rutas se probaron llamando a su código con la base real).

## 2026-11-03 (noche) — Oferta nueva: hasta 10 % de descuento, ahorro en dólares por módulo (LEER si tocas la oferta, el agente o el setter)

**Byron (vía COMERCIAL 321):** el descuento es del 10 % en los módulos de 60 m² o más y del 5 % en los de 30 m², sobre el precio del
catálogo. El agente da el ahorro **en dólares** para lo que el lead quiere armar. Se quita «$600 vale $1.200» de todos los textos: la
reserva es de $600, se descuenta completa del total y hay 10 días para firmar. El gancho es «Hasta 10 % de descuento en Black Friday».
Sigue todo apagado (interruptor «Agente: oferta vigente», SQL 101): lo enciende Byron.

- **Datos** (`armarOferta`, `lib/oferta-agente.ts`): el porcentaje se lee de `promo.descuentos: [{ desde_m2, porcentaje }]`
  (propuesto a bf-web); si no viene, de `promo.descuento_pct` para todos los módulos. Sin porcentaje la oferta queda «sin dato» y no se
  menciona. `valor_reserva` ya no se usa.
- **Ahorro por módulo** (`calcularAhorros`): porcentaje × precio del Catálogo 321 (desde y hasta), redondeado al dólar, para cada módulo
  de cargotectura con precio oficial (`modulosCatalogo` en `oferta-agente-servidor.ts`). Va al agente como lista («Módulo 60 · 2 suites
  de 30 (60 m², 10 %): ahorras de $4.194 a $4.370»); con varios módulos suma las líneas.
- **Precio por zona, igual que los privados de bf-redes** (`generar.py`): precio del catálogo de la zona (`precios_region`) más el flete
  por contenedor fuera de Quito y los valles (`flete_contenedor` × `contenedores`), + IVA; el porcentaje se aplica sobre ese precio. Zonas:
  Quito y los valles (sin flete), resto de la Sierra (precio de Sierra + flete), Costa y Amazonía. El agente recibe por módulo y zona
  «precio final (antes $X, ahorras $Y)». Repasados los 7 privados distintos de las 100 piezas: todas sus cifras cuadran con esta cuenta.
- **Campos finales de bf-web (eb862cd):** `promo.descuentos: [{ desde_m2: 30, pct: 5 }, { desde_m2: 60, pct: 10 }]` (ya cargado en el catálogo);
  no hay `descuento_pct` ni `valor_reserva`. Probado con la configuración real: la oferta sale «vigente» con el resumen y los precios por zona.
  El ahorro se calcula sobre el precio sin redondear (igual que bf-web y bf-redes). **Decidido (COMERCIAL, 2026-11-03):** el ahorro va
  siempre sin IVA, como las piezas y el catálogo (60 m² en Montañita: «ahorras $4.968»). El control quita la cifra con IVA ($5.713); bf-web
  cambia la página.
- **Otros controles nuevos:** «incluye IVA» → «+ IVA»; «Byron Cujano, CEO de 321» y «Byron (CEO)» → nombre completo con CBR.; «CBR.» ya no
  corta la oración.
- **Control fijo** (`revisarAhorros`): en una frase con ahorro o precio con descuento, cada cifra en dólares debe salir de la cuenta del
  sistema (ahorro de un módulo, suma de hasta 4, precio del catálogo, precio con descuento o la reserva, ±$1). Si no, la frase se quita.
  Cualquier frase de la oferta anterior («la reserva vale $…») se quita siempre. Si el lead ya conoce la oferta y el agente le da su
  ahorro, no se repite el resumen: solo se agrega el enlace.
- **Resumen nuevo** (BLACK): «Black Friday: hasta 10 % de descuento en cargotectura (10 % en los módulos de 60 m² o más y 5 % en los de
  30 m², sobre el precio del catálogo). Reservas con $600, que se descuentan completos del total, y tienes 10 días para firmar. Los cupos
  son limitados. La reserva cierra el viernes 27 de noviembre a las 23:59. …precio 2027… Arma tu proyecto y reserva aquí: <enlace>».
- **Setter de redes:** usa el mismo bloque y el mismo control, así que también responde con la oferta nueva. Los textos fijos de los
  privados de «Comenta X» (`mensaje_dm` de cada pieza) son de bf-redes: se le pidió quitar «vale $1.200» / «Ahorras $600» y dejar el ahorro
  en dólares para el setter o la calculadora.
- **Prueba** (conversaciones inventadas, gpt-4.1, catálogo real de solo lectura): `docs/handoff/agente-oferta-descuento-prueba-2026-11-03.md`.
  Casos nuevos: módulo de 60 (ahorras de $4.194 a $4.370), dos casas de 30 Alto ($2.062 a $2.422) y casa de 90 ($5.586 a $6.291).
- **Falta:** que bf-web confirme el nombre `descuentos` (o diga el suyo) y lo cargue en la promo; su rama en `main`; el «dale» de Byron.

## 2026-11-03 (madrugada) — Setter de redes en el privado y métrica «comentario → reserva pagada» (LEER si tocas redes, la reserva o la atribución)

**Byron:** el agente de redes no es solo un mensajero; en el mismo privado captura los 5 datos, califica, filtra y agenda la
videollamada de 20 minutos con el CEO o lleva a la reserva. **El único éxito es la reserva o la compra** (pasar a WhatsApp no cuenta).
Todo va detrás del mismo interruptor «Redes: comentario con palabra clave → lead» (SQL 102, **apagado; lo enciende Byron**).

- **Setter** (`lib/setter-redes.ts` y `lib/setter-redes-servidor.ts`, llamado desde `/api/meta/responder` antes de la voz de la marca):
  atiende los privados de 321 de quien tiene un lead de redes **de cargotectura**, o de quien responde una historia con la palabra de
  una pieza («Responde CEO»: llega como privado; primero recibe lo que prometía la pieza y nace su lead con ese origen). Los demás
  privados siguen como antes. Modelo gpt-4.1 (`SETTER_REDES_MODELO`), memoria = Actividad del lead (`metadata.origen = 'redes_dm'`).
  Lo que cuenta queda en la ficha (terreno, presupuesto, ubicación, proyecto, temperatura; etapa «calificado» o «videollamada»).
  - **Agenda de verdad:** propone dos horarios libres del calendario de Byron (lunes a sábado, 10:00 y 16:00, desde mañana, con
    `checkAvailability`); cuando la persona elige, el **sistema** crea el evento de 20 min, la cita del CRM y avisa a Byron. El modelo
    nunca confirma una cita: si lo dice sin evento, esa frase no sale. Si el calendario falla: «Byron te lo confirma» + aviso.
  - **Reserva:** si pide reservar, el enlace a la calculadora (donde arma su proyecto y paga con tarjeta o transferencia) va en el
    mismo mensaje, y Byron recibe el aviso. Solo se permiten los enlaces de la calculadora y del WhatsApp de 321 con sus códigos.
  - **Controles fijos** sobre cada respuesta: los de la oferta (si está encendida) y siempre `reglasDeVoz` (título «CBR. Byron
    Cujano, empresario, constructor y CEO de 321 Soluciones Inmobiliarias», nunca «IA», solo «cupos limitados», nada de tandas) y
    `quitarFechasPrometidas` (sin terreno ningún plazo; con terreno solo los de la oferta). Si el setter falla, aviso a Byron.
- **Primer privado del comentario:** lo prometido por la pieza + la calculadora (solo piezas de cargotectura y solo si todavía no la
  usó; donde la pieza ponga `{calculadora}`, o al final) + WhatsApp con `(Ref: pieza · persona)`. Las reglas de voz también se aplican a
  la respuesta pública y al privado.
- **No perderla al reservar:** la calculadora lleva `utm_content = C-XXXX.IG-XXXXXX`. `/api/publico/cargotectura` ya une ese teléfono al
  lead de redes; `/api/publico/reserva` es de bf-web: le pedí la misma línea (`unirTelefonoDeRedes`). Hasta que esté, una reserva hecha
  directo sin pasar por la calculadora puede quedar en otro lead.
- **Métrica** (`lib/marketing/embudo-palabras.ts`, en `/api/marketing/atribucion` → `palabras`, pantalla Marketing → Resultados →
  «Qué piezas traen clientes» → «De la palabra clave a la reserva», con su ayuda `embudo_palabra_clave` y su lectura): por palabra y por
  pieza, comentarios → personas → con teléfono → videollamada → **reservas pagadas** (cobros `tipo=reserva`, `estado=pagado`) → ventas.
- **Oferta en el agente de WhatsApp (correcciones de Byron):** nunca un número de cupos ni tandas, solo «cupos limitados»; sin informe del
  predio (lo quita bf-web de `promo.bonos`); un bono sin precio muestra su `etiqueta` («Gratis»); Byron con «CBR.» en todos lados.
- **Prueba:** `scripts/prueba-setter-redes.mts` (personas inventadas, sin Meta ni calendario, borradas al final):
  [`setter-redes-prueba-2026-11-03.md`](setter-redes-prueba-2026-11-03.md). 34 + 7 + 4 pruebas unitarias.
- **Hecho por bf-redes (7632107):** los privados ya no mandan a agendar por WhatsApp («Respóndeme aquí y te propongo dos horarios») y usan
  `{calculadora}` (CEO no lo trae: la calculadora va al final). **Hecho por bf-web (baac238, en su rama hasta el «dale»):** la reserva une
  el teléfono al lead de redes y la página pasa todos los utm. `promo.cerrada` (Byron la cierra antes) = no se menciona, nunca «terminó el 27».
  El público ya no recibe `cupos_quedan` ni `tanda`; el conteo interno se lee con `leerReserva()` en el servidor, nunca para el cliente.

## 2026-11-03 (noche) — Comentario con palabra clave → mensaje privado → lead, sin perder a nadie (LEER si tocas /api/meta/palabra-clave, /api/webhook o las piezas)

**Estado: listo y APAGADO. Lo activa Byron** (pegar `sql/102_redes_comentario_lead.sql` → Panel de Control → «Redes: comentario con
palabra clave → lead»). Apagado, `/api/meta/palabra-clave` hace exactamente lo de antes. **n8n no se tocó**: el flujo activo «Redes ·
Respuestas multimarca» (`pDpaJSzBosjk2Are`) ya llama a la ruta por cada comentario.

**Lo que hace encendido** («Comenta X para obtener Y», Byron 2026-11-03):
1. Encuentra la pieza del comentario: en Instagram por `media_id` y ahora **también en Facebook**, por el id de la publicación (es el
   comienzo del id del comentario, `POST_COMENTARIO`, y se compara con `resultado[].post_id`).
2. Responde en público (`respuesta_comentario`) y manda el mensaje privado (`mensaje_dm` + `entregable`), como antes. Cada enlace de
   WhatsApp conserva su texto («BLACK») y lleva **un solo** `(Ref: C-XXXX · IG-XXXXXX)`: código de la pieza y código personal de la
   persona (`lib/redes-lead.ts → whatsappConCodigos`). Un entregable que no es WhatsApp (calculadora, página) lleva los utm de la pieza.
3. **Lead creado o actualizado** con su origen (`lib/redes-lead-servidor.ts`): nombre `@usuario` (o el nombre de Facebook), sin teléfono,
   `source` instagram/facebook, etiquetas `ig:<id>`/`fb:<id>`, `palabra:X`, `ref:IG-XXXXXX`, `pieza_codigo` + `pieza_via = palabra_clave`,
   servicio de `parametros.servicio` (o cargotectura si la campaña es black-friday-2026), y en Actividad el comentario y si el mensaje
   privado salió. La misma persona que comenta dos veces = el mismo lead (por su id de la red, leído de Meta con el id del comentario).
4. **Cuando escribe por WhatsApp** desde ese enlace, `/api/webhook` lee el código personal y le pone el teléfono al lead de la red
   **antes** de registrar el mensaje: sigue siendo el mismo lead, con su pieza y su palabra. Si ese teléfono ya era otro lead, no se toca
   ninguno: los dos quedan anotados como la misma persona para que Byron los una a mano.
5. **Si algo falla** (respuesta pública, mensaje privado o lead), Byron recibe el aviso en el momento (campana + WhatsApp), una vez por
   comentario. Lo que ya existía sigue: si la pieza promete algo sin entregable, no se inventa y se avisa.
- Academy (AiUDA) no crea leads aquí: su gente vive en Academy.

**Dos errores que había en producción (los corrige el interruptor, para no cambiar lo que ven los clientes sin el «dale»):**
- La búsqueda de la pieza (`.contains('resultado', [{…}])` sobre jsonb) fallaba siempre con «invalid input syntax for type json»: la
  ruta **nunca encontraba la pieza** y salían los textos por defecto, no los de cada pieza (ni su entregable, ni su código). Se filtra con
  el JSON como texto.
- El `mensaje_dm` de las piezas Black Friday (`…wa.me/593963970078?text=BLACK`) salía con dos `?text=` (`…(Ref: C-YHJZ)?text=BLACK`).
  Con el interruptor sale `?text=BLACK (Ref: C-YHJZ · IG-XXXXXX)`.

**Lugar único de las palabras clave:** `publicaciones_programadas.parametros` de cada pieza (`palabra_clave`, `entregable`,
`respuesta_comentario`, `mensaje_dm`, `codigo_pieza`, `servicio`, `campana`). Lo llena **bf-redes** (`scripts/redes/black-friday-2026`);
acuerdo enviado a esa sesión: WhatsApp con `?text=PALABRA` y sin «(Ref:…)» escrito a mano; calculadora como entregable `landing` con
la URL de /cargotectura.

**Pruebas:** `src/lib/__tests__/redes-lead.test.ts` (7) y `scripts/prueba-redes-lead.mts <pieza>` (ruta real con `probar: true`: sin
Meta, lead marcado como prueba y borrado al final). Resultado con comentarios inventados en Instagram y Facebook, sin duplicar y uniendo
el teléfono: [`redes-lead-prueba-2026-11-03.md`](redes-lead-prueba-2026-11-03.md).

**Correcciones de Byron a la oferta en el agente de WhatsApp (misma noche):** un cupo = un cliente; se dice solo «quedan X cupos en
esta tanda» (sin total, sin mes, sin tandas futuras: el control fijo los quita); Byron se nombra «Byron Cujano, empresario, constructor
y CEO de 321 Soluciones Inmobiliarias» (gancho: hablas directo con el CEO, gratis; el control cambia «constructor desde 2015» suelto);
los bonos salen de `promo.bonos` del endpoint (sin crédito; videollamada de 20 min gratis; estudio de mercado). 32 pruebas.

## 2026-11-03 — Black Friday de cargotectura en el agente INMO (LEER si tocas el agente, el supervisor o la reserva)

**Estado: listo y APAGADO. Lo activa Byron** (Panel de Control → «Agente: oferta vigente», después de pegar `sql/101_oferta_agente.sql`).
Con el interruptor apagado (o sin la fila de la 101) el agente y el supervisor se comportan exactamente como antes: ni siquiera leen Chatwoot.

**Qué hace al encenderlo** (oferta aprobada por Byron y Fagal el 2026-11-03; vigencia hasta el viernes 27-nov 23:59 de Ecuador):
- `/api/agente/contexto` agrega a DATOS DEL CRM el bloque «OFERTA VIGENTE DE CARGOTECTURA» con el texto para el cliente armado desde los
  datos en vivo y cuándo usarlo (BLACK → responder ya; lead de contenedor → una vez y sin presionar; sin terreno → sin fechas; pide reservar →
  enlace + «Le aviso a Byron»). Vencida, sin datos o apagada: no aparece nada. **No hubo que cambiar el prompt ni n8n**: el bloque viaja
  como dato, igual que «OFRÉCELO SOLO SI» del catálogo.
- `/api/supervisor/mensaje` (modo vivo) aplica el **control fijo sin IA** `controlarOferta` (`lib/oferta-agente.ts`):
  «IA» → «sistema propio», «turno» → «cupo»; cupos solo con el número real (sin dato, ningún número); cupos agotados → «se agotó» y nada más (sin segunda tanda);
  vencida o sin datos → se quita toda mención; si el cliente escribió BLACK/promo/reservar y la respuesta no trae el valor → se antepone el
  resumen completo con el enlace (y se quita lo repetido); si lo trae pero falta el cierre, el precio 2027 o el enlace → se completan;
  lead de contenedor que aún no la conoce → una línea antes de la pregunta; ya mencionada y no preguntó → no se repite; sin terreno →
  se quitan las fechas prometidas. La primera mención queda en Actividad (`metadata.origen = 'oferta_mencionada'`).
- **Aviso a Byron** (campana + WhatsApp a dirección, `notificar` nivel importante, una vez por lead y motivo): si pide reservar o si es
  caliente (terreno + presupuesto ≥ $20.000 + caliente/calificado/videollamada/negociación), solo leads de contenedor o sin clasificar.
- El mensaje del cliente lo lee el supervisor de `mensaje_cliente` si n8n lo manda; si no (hoy no lo manda), del último mensaje en Chatwoot.
  Mejora opcional en n8n (no hecha): agregar `mensaje_cliente: $('Preparar Mensaje Final').item.json.message_text` al cuerpo de
  «Supervisor Vivo» → ahorra 3 llamadas a Chatwoot. En n8n hay un **borrador sin publicar de otra sesión** (Viviana, `tiene_terreno: false`,
  versión `2e7bae95…` sobre la activa `a6c7f527…`): no lo toqué.

**Cambios de Byron (2026-11-03, reemplazan lo anterior):** **8 cupos**, un cupo = un contenedor (30 m² ocupa 1, 60 m² ocupa 2). Se acabó
la segunda tanda: con `cupos_llenos` el estado es **«agotada»** y el agente se comporta como con la oferta terminada (a quien escribe BLACK:
«Black Friday se agotó: ya se tomaron todos los cupos.», sin ofrecer nada más). **Bonos:** el bloque lista solo los de `promo.bonos` con
el precio que trae bf-web del catálogo (`/api/publico/precios`; sin precio, sin valor) y su condición (crédito: solo si lo necesita). Control
fijo nuevo: una frase que promete algo gratis, de regalo, sin costo o como bono y no corresponde a ningún bono de la oferta se quita.
**Fechas:** sin terreno, ninguna; con terreno, solo las de la oferta (el mes de los cupos y los `plazos`, que se dicen con su condición
«si tu terreno está listo»); cualquier otra fecha prometida se quita. Probado: casos 5 y 5b de la prueba y 30 pruebas unitarias.

**Cierre automático (Byron, 2026-11-03: «se borra, y nada de promos ni nada»):** desde el **sábado 28-nov 00:00 de Ecuador** (o en
cuanto la reserva deje de traer `promo`) el agente no menciona la oferta, aunque el interruptor siga encendido y aunque nadie lo apague:
`leerOferta` devuelve «vencida» **incluso con el interruptor apagado**, el contexto solo dice «PROMOCIÓN TERMINADA: no la menciones», y el
control fijo quita cualquier frase de la oferta, segunda tanda, promoción, descuento, precio especial o cupos (también lo que el agente
recuerde de antes). A quien escribe «BLACK» se le dice en una línea «La promoción Black Friday terminó el viernes 27 de noviembre.» (o «Esa
promoción ya no está vigente.» si la reserva ya no la trae) y sigue normal, sin ofrecer otra. Se acaban también el aviso a Byron y los
cambios «IA»/«turno». La vigilancia dura 60 días tras el cierre y después se apaga sola. Quien ya reservó conserva sus condiciones
($1.200 y 10 días), pero eso lo lleva Byron en persona, no el agente. Probado con fecha simulada: 27-nov 23:59 vigente, 28-nov 00:00
terminada (casos 9-11 de la prueba y 3 pruebas unitarias). Detalle menor: tras el cierre, la reserva normal del catálogo ($600) sigue
existiendo y el agente puede ofrecerla; su texto del catálogo dice «turno» y «30 días».

**De dónde salen los datos (nunca escritos en código):** `leerOferta()` → `leerReserva()` (la misma función de `/api/publico/reserva`)
→ `promo` de la sesión **bf-web** (rama `claude/black-friday-web-16c5cd`, **aún no en `main`**; la oferta ya está cargada en el Catálogo 321 →
ítem de la reserva → `especificaciones.promo`). Campos que lee `armarOferta`: `termina` (exclusivo, 28-nov 00:00), `empieza`, `monto_reserva`,
`valor_reserva`, `dias_firma`, `texto_reserva` (reembolso, tal cual), `cupos`, `cupos_quedan` (null → ningún número), `cupos_llenos`,
`cupos_mes`, `cupos_unidad`, `plazos`, `bonos[]` (`texto`, `precio` del catálogo, `condicion`), `precio_siguiente`. Mientras la rama de bf-web no esté en `main`, `leerReserva()` no trae `promo`
y el agente **no menciona nada** aunque el interruptor esté encendido. Fuera de fecha `leerReserva()` devuelve `promo: null`: para decir
«terminó el viernes 27» el agente mira la misma oferta guardada en el catálogo; si alguien la quitó (`--quitar`), dice «ya no está vigente».
**Orden para encender:** «dale» de Byron → bf-web sube su rama a `main` → Byron pega la SQL 101 → enciende «Agente: oferta vigente».

**Pendiente de otros:** el ítem «Reserva de cargotectura» del catálogo (entra al catálogo del agente) dice «30 días» y «turno»; choca con
la oferta (10 días, cupos). Lo corrige quien lleva la reserva/el catálogo.

**Pruebas:** `src/lib/__tests__/oferta-agente.test.ts` (30) y `scripts/prueba-oferta-agente.mts`: 12 conversaciones **inventadas** con las
mismas instrucciones, gpt-4.1 y el catálogo real (solo lectura), más el control fijo. Resultado completo:
[`agente-oferta-prueba-2026-11-03.md`](agente-oferta-prueba-2026-11-03.md). Ningún mensaje a nadie, nada escrito en la base.

**Lista para Byron:** `docs/privado/bf-leads-cargotectura-2026-11-03.csv` (carpeta ignorada por git: lleva teléfonos; copia también en
`C:\dev\crm-321\docs\privado\`). 37 leads de contenedor sin «no contactar» ni cerrados: 17 grupo A (caliente con terreno, o videollamada o
negociación), 10 con terreno, 10 calientes sin terreno confirmado. Columnas: grupo, nombre, teléfono, ciudad, etapa, temperatura, terreno,
presupuesto, proyecto, último mensaje (100 letras, de Actividad), fecha y enlace a la ficha. Mensaje para que Byron mande desde su WhatsApp:
- Con terreno: «Hola {nombre}, soy Byron Cujano, de 321. Te escribo yo por tu proyecto en contenedor. Hasta el viernes 27 de noviembre, la
  reserva de $600 vale $1.200 en tu proyecto y te asegura el precio 2026; en el primer trimestre de 2027 entran los precios nuevos. Tengo
  8 cupos de fabricación para diciembre (cada contenedor es un cupo). Arma tu proyecto y reserva aquí: crm.321archlab.com/cargotectura. ¿Te llamo esta semana y lo vemos juntos?»
- Sin terreno confirmado: igual, cambiando la frase de cupos por «La fecha de fabricación la fijamos cuando tengas el terreno listo.»
- Ojo: Jacobo Steiner (A, Cayambe) escribió «ya me he cansado de buscarles»: va primero y con disculpa. «Kairos» pidió no hablar con el
  agente. Confirmar el número de cupos el día que se envía.

## 2026-11-01 — Caso Viviana: lo hecho y lo que sigue abierto (LEER antes del 2-nov 14:00 UTC)

- **Hecho en el CRM** (`lib/cadencia.ts`, `chatwoot-estado`): `detectarCambioDeSituacion` + `aplicarCambioDeSituacion`. Si el cliente escribe «ya vendimos el terreno», «ya compré»…
  se cortan los pasos de la secuencia de su etapa (se conserva la nutrición), la ficha queda `tiene_terreno=false`, se pausa 7 días y dirección recibe aviso.
  No cuenta como baja. Solo actúa con mensajes nuevos: **no corrige el caso de Viviana, que ya pasó**.
- **Hecho en n8n** (autorizado por Byron, 2026-11-01): nodo «Preparar CRM Body» de `iAgente 321 INMO V2` ya no convierte `tiene_terreno: false` en `null`.
  Respaldo: versión `a6c7f527-7cf3-4a12-a87f-cd46f9276fe0` (restaurable desde el historial de n8n).
- **ABIERTO (sin credenciales de Supabase en la sesión):** cancelar los pendientes de negociación de Viviana (lead `d9127459-817d-4017-af9f-f6766beae450`,
  2-nov 14:00 UTC paso 2, 7-nov, 14-nov), dejarla `tiene_terreno=false`, sin etiqueta de negociación, y proponer a Byron el mensaje que retome con una pregunta.
- **ABIERTO:** regla del prompt del agente + control fijo del supervisor (no despedirse ante un cambio de situación); causa del seguimiento duplicado de julio.

## 2026-10-31 — PENDIENTE URGENTE: Viviana Amorozo y «el cliente cambió de situación» (LEER antes del 2-nov 14:00 UTC)

Byron pidió revisar el caso desde el principio («dejó que ya vendió su terreno, mira cómo actuó el agente»). Lo revisó la sesión de
marketing, sin tocar nada; esta área lo resuelve. Lead `d9127459-817d-4017-af9f-f6766beae450` · Chatwoot conversación 196 · n8n
«iAgente 321 INMO V2» (`kdtUTHuszghCNPQ1`), ejecución **453224**.

**Qué pasó:**
- 7-abr: entra por Instagram con Andre. Residencia universitaria con containers en Sangolquí. Presupuesto **$80.000**; la cotización
  0863 fue de **$155.632,82** (casi el doble), sin nota de cómo se trabajó esa brecha. Videollamada; «lo analiza con su esposo».
- 8-jul: el mismo mensaje («¿Sigues teniendo en mente tu proyecto…?») salió **dos veces con 5 min de diferencia**. Luego etiqueta «humano»
  (agente pausado) hasta el 21-oct.
- 21-oct vuelve a «nuevo»; 22-oct «cotizado». 27-oct plantilla `crm321_reactiva_proyecto_pendiente`. 28-oct pasa a «negociación» (no consta
  quién) y arranca la secuencia `post_negociacion`. 29-oct plantilla `crm321_negociacion_d1_que_falta` («estamos cerca…»): falso, llevaba
  meses sin responder.
- 29-oct 15:05 ella: «Hola buen día / Sabe que ya vendimos el terreno muchas gracias». Arqui: «Gracias por avisar… ¡Éxitos en tus planes!»
  con `next_action: cerrar_descartado`. El supervisor aprobó («pasó los filtros fijos»).

**Qué falló:**
1. **El agente la soltó.** Vender el terreno no es una baja (regla de seguimiento perpetuo: nunca soltar hasta baja expresa). No preguntó si
   la residencia sigue en otro predio, qué harán con el dinero de la venta, ni ofreció lo que 321 sí hace (desarrollo, compra, inversión).
   Ningún control fijo detecta una despedida ante un cambio de situación.
2. **El seguimiento no se enteró.** Sigue en «negociación» con mensajes pendientes en `scheduled_follow_ups`: **2-nov 14:00 UTC paso 2
   «Resumen de lo acordado y confirmación»**, 7-nov «Pedir la fecha de arranque», 14-nov «Salida digna», y nutrición hasta sep-2027.
   Le llegaría «fecha de arranque» a quien vendió el terreno. `next_action: cerrar_descartado` no hace nada en el sistema.
3. **La ficha quedó mal:** dice «tiene terreno: sí» (el agente dedujo `false`, pero `Preparar CRM Body` mandó `tiene_terreno: null`, así que no
   se corrigió); temperatura «frío» con etapa «negociación»; la hoja de Google la registra como «NUEVO».

**Qué hacer (Byron lo aprobó como dirección; los textos que salen al cliente esperan su «dale»):**
- Su caso: frenar los mensajes de negociación pendientes **antes del 2-nov 14:00 UTC**, corregir la ficha (sin terreno) y dejarla en la
  etapa y secuencia de nutrición que corresponda. Proponer a Byron un mensaje que retome con una pregunta (no una despedida).
- Regla del agente (prompt + control fijo en el supervisor): si el cliente cuenta que su situación cambió (vendió, ya compró, cambió de
  planes), no se despide: reconoce y abre con una pregunta sobre el siguiente paso. Solo una baja expresa cierra.
- Sistema: cuando el agente detecta un cambio de situación (`next_action`, terreno, etc.), cancelar la secuencia de la etapa y pasar a
  nutrición; y que `tiene_terreno: false` llegue al CRM en vez de `null`.
- Revisar por qué en julio salió el mismo seguimiento dos veces.
- n8n es producción: respaldo primero y versión nueva; Byron activa.

## 2026-10-31 — Enlaces de proyectos: solo cargotectura, nunca Drive (LEER si tocas el agente o el supervisor)

- Byron: el agente ya no entrega carpetas de Google Drive. Si el proyecto es en contenedor y piden fotos, videos o qué han hecho, envía **https://crm.321archlab.com/cargotectura** (antes /proyectos). A vivienda tradicional u otro servicio, nunca.
- Control fijo sin IA en `lib/enlace-proyectos.ts`, llamado por `/api/supervisor/mensaje`. Contenedores: Drive se cambia por la página. Otro servicio: se quitan página y Drive. Sin clasificar: se quita Drive. Un enlace viejo de /proyectos se lleva a /cargotectura. La dirección sale de `proyectosUrl()` en `lib/empresa.ts` (variable `PROYECTOS_URL`). Pruebas: `__tests__/enlace-proyectos.test.ts`.
- La regla está en `agente-prompt.ts` y en n8n (versión activa `a6c7f527-7cf3-4a12-a87f-cd46f9276fe0`). Para volver atrás: `80e9e2f4…` (/proyectos) o `44b76f1a-28f1-49dd-910c-7738410cb157` (con Drive).
- Los 6 recursos de seguimiento del botón «Sí, muéstramelo» (`recursos_seguimiento`) ahora mandan /cargotectura. Respaldo con Drive en el scratchpad de la sesión del 2026-10-30.
- Aviso «sin respuesta» (`vigilancia.sinResponder`): ya cuenta como respuesta lo que salió directo por WhatsApp y solo dejó nota interna en Chatwoot. Corrige el falso aviso de Alex Cajamarca del 29-oct.

## §0.15 · 2026-10-27 — Agente de WhatsApp: una sola voz (LEER si tocas el agente)

- **Control fijo de citas (2026-10-29)** — `lib/control-citas.ts`, lo llama el supervisor en vivo antes de enviar: si la respuesta afirma una cita («queda confirmada», «he reservado», «nos vemos el…») se busca su evento por el teléfono. Existe → sale. No existe y la fecha se entiende → el sistema crea el evento + la cita del CRM y avisa. No se entiende, ya pasó o choca con una cita recién creada → NO sale el «confirmada»: se pregunta día y hora exactos y se avisa a dirección. Origen: a Vanesa le confirmó «hoy a las 14:00» sin crear el evento porque el contexto traía un «hoy a las 14:00» del martes sin fecha; ahora los mensajes enviados van con fecha (solo los de 3 días) y la ficha marca citas pasadas y «SIN CITA FUTURA». La memoria del agente vive en el Postgres de n8n (`n8n_321inmo_chat_histories`), no en Supabase: los mensajes manuales llegan al agente por el contexto.
- **Instrucciones únicas** en `src/lib/agente-prompt.ts` (`PROMPT_AGENTE_N8N`). Están puestas tal cual en n8n, flujo `iAgente 321 INMO V2` (kdtUTHuszghCNPQ1), nodo «Agente Arqui 321» → mensaje de sistema. Modelo del nodo «OpenAI Arqui»: **gpt-4.1**. Versión activa 5bb2db63…; **respaldo para volver atrás: 96e32142-79d8-4a04-a09c-c0881df77298**. Si cambias el prompt, cámbialo en el archivo y copia el resultado al nodo (las dos cosas, iguales).
- El CRM (`contextoAgente`, `/api/agente/contexto`) ahora manda **solo datos** (catálogo, ficha, anuncio, seguimiento, reglas aprendidas). Se borró `lib/agente-protocolo.ts`: ya no hay un segundo juego de reglas que choque.
- **Supervisor en vivo sin IA**: `/api/supervisor/mensaje` modo `vivo` solo aplica dos filtros fijos (quita enlaces de Google Calendar y cierres pasivos «quedo atento / cuando tenga claridad»). La revisión con gpt-4.1-mini queda solo para seguimientos automáticos.
- Prueba de modelos (40 casos reales, sin mensajes a clientes, juez gpt-4.1): agente anterior 3,2/10 · gpt-4.1-mini 6,9 · **gpt-4.1 7,8** · Claude Haiku 5.5 8,2 · Sonnet 5.5 7,1. Costo por mensaje: 4.1 ≈ 0,011 USD; Haiku ≈ 0,001.
- Pendiente: Byron recarga Anthropic → repetir la prueba con calendario real y dos jueces (Opus + gpt-4.1) → si se confirma, pasar a Haiku (credencial Anthropic en n8n). Panel «Calidad del agente» en tiempo real. Borrar la ruta temporal `/api/agente/prueba-modelos` al terminar.

