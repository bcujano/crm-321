# HANDOFF · Seguimiento, agente y citas de AiUDA

Dueño único de esta área: la sesión «aiuda-seguimiento». Del lado de 321 solo toca los controles que impiden que las líneas se crucen.

## 2026-11-10 (2) · LAS PLANTILLAS DE AiUDA NO SE ENTREGAN: error de pago de la cuenta de WhatsApp

- Byron no recibió la prueba. Reenviada por Chatwoot (conversación 258, mensaje 6438) para ver el estado: **failed · «131042: Business
  eligibility payment issue»**. La cuenta de WhatsApp de AiUDA (WABA del número +593985663057) no tiene un método de pago válido: Meta acepta
  la plantilla y luego no la entrega. Lo más probable es que tampoco llegaran el paso 1 a Victor (9-nov 9:00) ni la bienvenida a Juan Montes
  (9-nov 7:00), aunque el CRM los marca como enviados (`enviarPlantilla` no guarda el id de Meta ni hay webhook de estados para AiUDA).
- Arreglo (solo Byron): WhatsApp Manager / Configuración del negocio → Pagos → método de pago de la cuenta de WhatsApp de AiUDA.
- Mientras no se arregle, todo lo que vaya por plantilla del número de AiUDA falla en silencio (paso 2 de Victor el 13-nov incluido).
- Diagnóstico repetible: enviar la plantilla desde la conversación de Chatwoot (bandeja 4) y leer `content_attributes.external_error`.

## 2026-11-10 · Victor sin respuesta; cada seguimiento deja nota en Chatwoot; prueba al número de Byron

- Victor Jouve (DKB): paso 1 salió el 9-nov 9:00; sin respuesta (ni en Actividad ni en Chatwoot). Paso 2 (`aiuda_seguimiento_cliente`) el
  viernes 13-nov desde las 9:00; paso 3 a los 10 días; luego cada 30.
- `seguimiento.ts`: cada envío deja una NOTA PRIVADA en la bandeja de AiUDA (`bandejaAiuda()` en `lib/aiuda/chatwoot.ts`, lee
  `academy_config` · `aiuda_bienvenida.chatwoot_bandeja`). Nota retroactiva del paso 1 de Victor: conversación 257.
- Prueba pedida por Byron: la misma plantilla con las variables de Victor a +593996929624 → ok; nota en la conversación 258.
  Script: `scripts/aiuda-pruebas/seguimiento-a-mi-numero.mts` (sale de verdad). Ojo: `ACADEMY_WA_*` son variables protegidas en Vercel
  (bajan vacías); para correrlo local se toman de la bandeja 4 de Chatwoot (`provider_config`), nunca se imprimen.

## 2026-11-09 (4) · 5 palabras nuevas de anuncios (pedido de la sesión Anuncios AiUDA, con el «dale» de Byron vía ADS)

- FICHAS (curso «Fichas y descripciones que venden»), DIBUJOS y COTIZADOR (regalos de descarga del bucket academy-medios/regalos/descargas/aiuda),
  REELS (PACK_REELS_5) y EBOOK (EBOOK_N2): 14 palabras en `academy_config` · `aiuda_palabras_anuncio` (fuente: scripts/aiuda-anuncios/palabras-anuncio.json).
- Venta directa: campo `pago: true` → «Aquí pides y pagas … en línea: enlace» + `lineaPrecio` (promo y precio normal leídos en vivo de
  catalogo_aiuda). Sin fechas de campaña (Byron no confirmó «hasta el 27 de noviembre»).
- `detectarPalabra(…, { enFrase })`: dentro de una frase solo cuenta en el primer mensaje o si viene de un anuncio; la palabra sola, siempre.
  Los clientes ganados nunca entran a palabras de anuncio. Probado con teléfonos 999 (las 5).

## 2026-11-09 (3) · Verificación del primer seguimiento automático (Victor Jouve · DKB courier)

Revisión automática (solo lectura, 12:26 Ecuador).
- Interruptor `seguimiento_aiuda`: encendido. Última corrida 09:00:46 Ecuador, «1 enviado(s), 0 fallido(s)».
- Salió a Victor Jouve (+593999383702) a las 09:00:46, paso 1, plantilla `aiuda_retomar_propuesta` por el número de AiUDA, con la propuesta
  AIU-2026-0127. Ficha: `ultimo_contacto` actualizado y `seguimientos_enviados` = 1. Sin respuesta suya hasta las 12:26.
- Ningún otro lead recibió seguimiento de AiUDA hoy. La única otra salida de AiUDA fue la bienvenida de Juan Montes (07:00, flujo aparte).
  El seguimiento de 321 no le escribió a Victor (sin envíos programados ni actividades suyas de 321).
- Estado en Meta (entregado/leído/fallido): **no se puede saber desde el CRM**. `enviarPlantilla` (`lib/academy/plantillas.ts`) descarta el
  identificador del mensaje que devuelve Meta y no hay ningún webhook que guarde los estados del número de AiUDA (los de `chatwoot-estado` y
  `sync-estados` solo cubren `seguimiento_envios` de 321, donde Victor no aparece). Pendiente: guardar el id de Meta y sus estados.

## 2026-11-09 (2) · El agente atiende a los clientes ganados como clientes; la bienvenida se ve en Chatwoot

Byron: «en chatwoot no lo encuentro, asegúrate que el agente lo atienda teniendo el contexto claro».
- Chatwoot: la plantilla sale directo por Meta y Chatwoot no la registra. Ahora cada bienvenida enviada deja una NOTA PRIVADA en la bandeja
  de AiUDA (bandeja 4; `academy_config` · `aiuda_bienvenida.chatwoot_bandeja`), creando contacto y conversación si no existen
  (`lib/aiuda/chatwoot.ts`; nunca envía nada al cliente). Juan Montes: conversación 244 creada con su nota.
- El texto de la bienvenida queda en el historial del agente (`rol: 'agente'`), también el de Juan.
- Agente (`lib/aiuda/agente.ts` + `instruccionesClienteAiuda`): un lead de AiUDA en `cerrado_ganado` se atiende como CLIENTE: ve sus
  componentes, la propuesta aceptada y el plan de pagos; no se le vende ni califica; nunca pasa a Academy ni a palabras de anuncio
  («academia digital» es parte de su sistema); fechas, avances, accesos y cambios → una persona; ofrece reunión de 20 min con horarios
  reales. Cada mensaje de un cliente avisa a Byron. Prueba: `scripts/aiuda-pruebas/cliente.mts` (teléfono 999).

## 2026-11-09 · Bienvenida de clientes nuevos de AiUDA

Byron (2026-11-08): agradecer a cada cliente nuevo de AiUDA su sistema por el número de AiUDA, «debe ajustarse a cada caso automáticamente».
- Plantilla `aiuda_bienvenida_cliente` (MARKETING, es): APROBADA en Meta (la registró Byron; encabezado fijo «Tu empresa ya tiene IA!!!»).
  Variables {{1}} nombre, {{2}} componentes en una sola frase. Texto y nombre en `academy_config` · `aiuda_bienvenida` (también en SQL 106).
- Flujo: CREATOR avisa «Propuesta ACEPTADA» con `metadata.componentes` (nombres de catálogo y entregables del módulo a medida del paquete
  aceptado; commit b6fd822 en system-creator) → `webhook` → `prepararBienvenida` deja una actividad «nota» con `metadata.bienvenida`
  (pendiente/enviada/fallida/cancelada), componentes limpios (mayúsculas → tildes) y hora = 7:00 Ecuador del día siguiente.
- Ficha del cliente ganado de AiUDA: bloque «Bienvenida de AiUDA» (componentes editables, texto final, Aprobar / Cancelar / Reactivar).
- Envío: cron de Academy (n8n «iAcademy · Seguimientos», cada 5 min, todo el día) → `enviarBienvenidas`. Sale solo si está aprobada en la
  ficha o si el interruptor `bienvenida_aiuda` (Panel de Control, SQL 106, APAGADO) está encendido, y si la plantilla está APPROVED.
- Código: `lib/aiuda/bienvenida(-reglas).ts`, `api/leads/[id]/bienvenida`, `components/aiuda/BienvenidaAiuda.tsx`, `lib/lecturas-bienvenida.ts`,
  término `bienvenida_aiuda` del glosario. Pruebas: `aiuda-bienvenida.test.ts` y `scripts/aiuda-pruebas/bienvenida.mts` (teléfono 999).
- Juan Montes (Tech Montes EC): bienvenida aprobada por orden de Byron para el 2026-11-09 7:00 con su lista de 8 componentes.
- SQL 106 pegado por Byron el 2026-11-09 y, por su orden, `bienvenida_aiuda` ENCENDIDO: las bienvenidas salen solas a las 7:00 sin aprobación en la ficha.

## 2026-11-08 · El agente reconoce las palabras de los anuncios de AiUDA (pedido de la sesión de anuncios)

Los anuncios de AiUDA (en pausa, sin el «dale» de Byron) abren el WhatsApp de AiUDA con una palabra. El agente ya la reconoce:
- Lista en la base: `academy_config` · `aiuda_palabras_anuncio` (copia y fuente en `scripts/aiuda-anuncios/palabras-anuncio.json`). Para
  cambiar una palabra o un regalo se edita esa fila; el código no tiene ninguna palabra.
- `lib/aiuda/palabras-anuncio.ts` (con pruebas): la reconoce con o sin tildes, espacios o mayúsculas («2 am», «Diagnóstico», «Hola, quiero el
  KIT»). Un mensaje de más de 60 letras nunca cuenta como palabra de anuncio.
- `lib/aiuda/agente.ts` → `turnoPalabra`, que se revisa antes que todo lo demás (el anuncio llega con `referral`). Deja las etiquetas
  `palabra:XXX` + `aiuda` (+ `academy` si es un curso; + `colegas_inmobiliarios` en KIT, PLANO y SINEXCEL). Regalo → responde sin IA con el
  enlace y la primera pregunta del setter. IAGENTE → ficha + precio leído en vivo de `catalogo_aiuda` IAGENTE_WA + diagnóstico gratis.
  Curso (2AM, ASISTENTE, SINEXCEL) → lo inscribe la parte de Academy con el slug del curso. Desde ahí sigue el setter, que puede volver a dar
  el enlace del regalo que ya recibió (ningún otro).
- Un lead de 321 que escribe la palabra al número de AiUDA sigue sin ser atendido por este agente (no se cruzan).
- Prueba real sin envíos: `scripts/aiuda-pruebas/palabras-anuncio.mts` (teléfonos 999, se borra todo). DIAGNOSTICO, IAGENTE ($2.500 + $190
  al mes del catálogo) y 2AM responden bien, y las etiquetas quedan en la ficha.

## 2026-11-07 (4) · Alumnos de Academy en el pipeline (Byron: «dale, pásalos»)

- **11 filas nuevas en `leads`**, una sola escritura en lote: familia «servicios_ia», etiquetas `aiuda` + `academy`, `secuencia_activa=false`,
  `clasificacion.academy_lead_id` apunta al alumno y las notas dicen el curso y el estado en Academy. Etapas: David (inscrito, pago pendiente)
  → cotizado; los otros 10 → contactado. Se conservaron la fecha de creación, el último contacto y el último mensaje.
- **No se pasó** `07ac99de…` («321 Soluciones Inmobiliarias», +593963987124): es el número de 321/Byron, no un alumno. Sigue en `academy_leads`.
- Academy sigue llevando inscripciones, pagos y su propio seguimiento (`academy_seguimientos`); nada se borró de `academy_leads`.
- Código (41fc0fe), desplegado antes de insertar: el seguimiento de AiUDA no escribe a quien tiene la etiqueta `academy` (motivo «alumno de
  Academy: lo sigue Academy», con prueba), y el agente del número de AiUDA manda a la parte de Academy a un lead con esa etiqueta (si busca un
  sistema de IA pasa al setter).
- Simulación del lunes 9:05 después de insertar: 12 clientes de IA, **solo Victor** recibe mensaje; los 11 alumnos, «lo sigue Academy».

## 2026-11-07 (3) · Seguimiento ENCENDIDO por Byron; primer envío el lunes 9 de noviembre a las 9:00

- Plantillas de AiUDA aprobadas en Meta (las creó Byron a mano) y `sql/104` pegada.
- Byron encendió «Seguimiento de AiUDA» desde el Panel de Control el sábado 2026-11-07 a las 20:37 (hora de Ecuador), fuera de horario. El
  domingo no se envía nada, así que lo primero sale el **lunes 2026-11-09 a las 9:00**, que es lo que Byron pidió («lunes temprano»).
- Simulación sin envíos para el lunes 9:05: solo sale **Victor Jouve · DKB courier**, paso 1, `aiuda_retomar_propuesta` (propuesta AIU-2026-0127).
  Ningún otro cliente de IA tiene un paso pendiente.
- Alexis Salazar: Byron lo eliminó del CRM (verificado: no hay ningún lead «Salazar»). Caso cerrado.
- Revisión de entrega programada (tarea local `aiuda-verificar-victor-lunes`, lunes 9:30, solo lectura): actividad del lead, estado en Meta y
  que no se cruce con el seguimiento de 321.
- Sigue pendiente el «dale» para pasar a los 12 alumnos de Academy al pipeline.

## 2026-11-07 (2) · Un solo agente para todo AiUDA, mismo CRM, líneas que nunca se cruzan

Byron corrigió el alcance: «aiuda es todo lo que se refiere a ia, sistemas ia a medida, sistemas ia inmobiliario… y también academy, que
es de aiuda. La marca se llama aiuda, no academy… este agente atiende todo aiuda, no solo cursos… los clientes de ia no deben salir del
crm 321, solo el agente que los atiende es diferente… nunca los agentes se cruzan».

**Cuenta de WhatsApp de AiUDA (verificado hoy, solo lectura):** `ACADEMY_WA_WABA_ID` = 1884555459580529 y hoy tiene **un solo número**:
1298129666728017 (+593 98 566 3057). El número y las plantillas de Fagal ya no están en ella (en la primera revisión de hoy sí estaban).
Aprobadas: `academy_recordatorio_pagos`, `academy_post_curso`, `academy_pago_confirmado` (marketing, es), `academy_recordatorio_curso`
(utilidad, **en**) y `hello_world`. El token del sistema lee y envía en esa cuenta, pero **no puede crear plantillas** (`#200 Permissions
error`) ni leer los datos de la cuenta (nombre, negocio): no está asignado a esa cuenta en el Business Manager.

**Plantillas:** se intentaron crear las 5 con la autorización de Byron (`scripts/aiuda-plantillas/crear-plantillas.mts --crear`, que primero
comprueba que la cuenta tiene exactamente el número de AiUDA). Meta respondió `#200 Permissions error` en las 5: **no se creó ninguna**.
Textos en el script y en `sql/104`. Para crearlas: Byron las crea a mano en WhatsApp Manager (cuenta «Aiuda sistemas ia para empresas»)
o asigna esa cuenta de WhatsApp, con control total, al usuario/app del token («N8N iA 321 Soluciones Inmo») y se vuelve a correr el script.

**Nombre visible del número:** `name_status` DECLINED («Aiuda Academia de inteligencia artificial»), pero ya hay un nombre nuevo
**«Aiuda» APROBADO** (`new_display_name`, `new_name_status: APPROVED`) que falta aplicar. No se puede aplicar con este token: en WhatsApp
Manager → Números de teléfono → +593 98 566 3057 → aplicar el nombre aprobado; si no aparece la opción, volver a registrar el número con su PIN
de 6 dígitos (lo hace Byron). Pedir «AiUDA» con otras mayúsculas sería una revisión nueva.

**Qué se construyó:**
- `lib/clasificacion.ts`: `lineaDeLead` (AiUDA = familia «servicios_ia»), `puedeAtender(canal, lead)` y `conservarLinea` (al reclasificar,
  un lead existente nunca cambia de línea solo; lo usan `upsertLeadByPhone` y `/api/leads/reclasificar`). La regla de IA va primero: «agente
  de IA para mi hotel», «inteligencia artificial», «IA inmobiliaria», «chatbot» son AiUDA.
- **Agente del número de AiUDA** (`lib/aiuda/agente.ts` + `agente-reglas.ts`, lo llama `/api/academy/agente` → `turnoAiuda`; n8n
  `7DJkmVdBouSXunAP` sin cambios, versión `7832c9eb-7dda-40dd-ad88-f1ee89ecf043`): setter simple para sistemas de IA, IA inmobiliaria y
  servicios (5 datos, califica, ofrece dos horarios libres reales del calendario de Byron, agenda en el mismo calendario y en `citas` con
  «AiUDA ·», mueve la etapa, nunca afirma una cita que no creó, ningún monto fuera del catálogo de AiUDA o de la propuesta, solo el enlace de
  la propuesta). Si busca cursos, responde la parte de Academy (con «AiUDA» como marca; Academy ya no manda a 321). Lead nuevo que escribe al
  número de AiUDA → nace en `leads` (mismo pipeline) con familia «servicios_ia» y etiquetas `aiuda`, `whatsapp_aiuda`. Se quitó el «pasa
  directo a persona» de la versión anterior: los atiende el agente salvo etiqueta «humano».
- **Nunca se cruzan (controles fijos, con pruebas en `lineas-aiuda-321.test.ts`):** el supervisor de 321 (`/api/supervisor/mensaje`, antes
  de su interruptor) bloquea todo seguimiento y cambia toda respuesta en vivo del agente de 321 a un lead de AiUDA por «una persona te
  escribe» y avisa a Byron; `due_follow_ups` cancela lo de 321 a leads de AiUDA; los recordatorios de cita (`vigilancia.ts`) salen por el
  número de la línea del lead (`lib/aiuda/canal.ts`; fuera de 24 h solo `aiuda_recordatorio_cita`, nunca la general de 321); el agente de
  AiUDA no atiende a un lead de 321 (solo cursos) y avisa a Byron. La cita de AiUDA no lleva «Tel:» en el calendario, así que el flujo n8n
  «Recordatorio de Citas 24H - 321» (número de 321) no la toma.
- **Seguimiento:** cubre todo AiUDA: `pasos` (con propuesta) y `pasos_sin_propuesta` (leads nuevos o fríos). `sql/104` reescrita (aún no
  pegada): nombre «Seguimiento de AiUDA», `anfitrion`, 3 plantillas; si la fila ya existe actualiza textos sin tocar el encendido.
- Pipeline: la tarjeta del lead muestra la etiqueta «AiUDA».
- Prueba real sin enviar: `scripts/aiuda-pruebas/agente-aiuda.mts` (teléfono de demo 999, se borra todo; 0 citas creadas). Simulación del
  seguimiento: Victor → espera la aprobación de `aiuda_retomar_propuesta`.

**Alumnos de Academy (`academy_leads`):** 12 (11 contactado, 1 inscrito), ninguno está en `leads`. No se migró nada. Cómo quedaría: una fila
en `leads` por alumno (familia «servicios_ia», etiquetas `aiuda` y `academy`, etapa contactado/cotizado/cerrado_ganado según pago) con la
referencia al alumno; Academy sigue llevando inscripciones y pagos. 12 filas, una sola escritura en lote. Falta el «dale» de Byron.

**Pendiente (Byron):** crear las plantillas (o dar el permiso), aplicar el nombre «Aiuda», pegar `sql/104`, encender el seguimiento cuando
Meta apruebe, decidir Alexis Salazar y la migración de alumnos.

## 2026-11-07 · Seguimiento de clientes de IA por el número de AiUDA (construido, APAGADO)

Byron: «quiero que los clientes IA de AiUDA reciban seguimiento desde el número de AiUDA».

### Qué existe (verificado el 2026-11-07, solo lectura)
- **Número de AiUDA:** +593 98 566 3057, Phone Number ID `1298129666728017`, nombre verificado «Aiuda Academia de inteligencia artificial»,
  calidad GREEN, CONNECTED. **El nombre visible está RECHAZADO (`name_status: DECLINED`)**: los mensajes salen, pero Meta no muestra el nombre;
  conviene que Byron lo corrija en WhatsApp Manager.
- **Cuenta de WhatsApp (WABA) de AiUDA** (`ACADEMY_WA_WABA_ID`): tiene dos números, el de AiUDA y el de Fagal Abogados (+593 99 258 0707).
  Plantillas APROBADAS: `academy_recordatorio_pagos`, `academy_post_curso`, `academy_pago_confirmado` (marketing) y `academy_recordatorio_curso`
  (utilidad, idioma `en` por error) —todas de cursos—, `hello_world` y seis `fagal_*` del cliente Fagal. **Ninguna sirve para un cliente de
  servicios de IA**; hay que crear una (abajo, pendiente del «dale»).
- **Token:** `ACADEMY_WA_TOKEN` no existe; todo lo de Academy sale con `META_PAGE_ACCESS_TOKEN` (token de usuario de la app «N8N iA 321
  Soluciones Inmo», sin vencimiento, con `whatsapp_business_management` sobre 4 WABA —entre ellas la de AiUDA— y `whatsapp_business_messaging`
  sin restricción). Prueba de que sirve: 16 seguimientos de Academy enviados por ese número (el último el 2026-10-24) y el nodo «Escribiendo…»
  de n8n usa el mismo número.
- **Chatwoot:** bandeja 4 = número de AiUDA. n8n `7DJkmVdBouSXunAP` «AiUDA · Agente de WhatsApp» (ACTIVO) recibe la bandeja 4 y pide la
  respuesta a `/api/academy/agente` (`turnoAcademy`). Ese agente **solo conoce cursos** y escribe en `academy_leads`: a un cliente de servicios
  le habría ofrecido talleres. Los workflows viejos `f25Qli1Xxvys4fha` y `yndvw0zW6c9Y6kh7` están apagados. `X32qzNOZqxwg9t0Q` llama cada 5 min
  a `/api/cron/academy`.
- **Citas en AiUDA hoy:** no hay agenda propia. La agenda automática de la página personal (`lib/pagina/agenda-servidor.ts`) solo sirve a
  compras de la página y **no está configurada** (`pagina_personal.byroncujano.ajustes.agenda` vacío). Las citas del CRM las crea el agente de
  321 o Byron a mano.
- **Clientes de IA en el CRM (`leads`, etiquetas creator/aiuda o propuesta AIU-):** 3.
  - Victor Jouve · DKB courier — negociación, caliente, AIU-2026-0127 ($4.200 + $379,99/mes), nunca recibió nada, nunca escribió a AiUDA.
  - Juan Montes · Tech Montes EC — cerrado ganado (no recibe seguimiento).
  - Alexis Salazar · Codigo F. — **caso mixto**: propuesta AiUDA AIU-2026-0129 pero conversó con el agente de 321 sobre una remodelación
    (familia «remodelacion») y Byron le activó a mano `post_calificado` (321). Recibe seguimiento de 321 (hoy 19:05 salió el paso 1). No lo
    toqué: **Byron decide** si es cliente de IA (cambiar familia a «servicios_ia» lo pasa a AiUDA) o de remodelación.

### Qué se construyó
- `src/lib/aiuda/seguimiento-reglas.ts` (reglas puras, con pruebas en `src/lib/__tests__/aiuda-seguimiento.test.ts`) y
  `src/lib/aiuda/seguimiento.ts`:
  - `seguimientoAiuda()` lo llama el cron de Academy (n8n cada 5 min). Clientes = leads con familia `servicios_ia` sin cerrar, sin baja, sin
    pausa, no de prueba. Pasos y textos en `automatizaciones.seguimiento_aiuda.config` (SQL 104). Fuera de 24 h solo plantilla APROBADA en
    la WABA de AiUDA (si no, espera y lo dice); dentro, texto libre. Lunes a sábado 9:00–18:00 de Ecuador, máximo 5 por corrida, pausa 400 ms.
    Terminados los pasos, nutrición cada 30 días para siempre. El estado vive en Actividad del lead (`metadata.canal = 'aiuda'`), sin cola nueva.
  - `atenderClienteAiuda()` en `/api/academy/agente`: si quien escribe al número de AiUDA es un cliente de IA, **no le contesta el agente de
    cursos**: queda en su Actividad, se respeta baja/pausa (`clasificarRespuesta`, `aplicarBaja`, `aplicarPausa` de 321), a Byron le llega el
    aviso y la conversación queda con la etiqueta «humano» (contesta Byron desde Chatwoot). La acción `humano` (que n8n ya mandaba y daba 400)
    ahora registra los mensajes siguientes. Esto está activo siempre (no envía nada a clientes salvo la respuesta a quien escribió).
  - Simulación sin enviar: `seguimientoAiuda({ simular: true })`. Con datos reales (2026-11-07): Victor → «esperar: la plantilla
    aiuda_retomar_propuesta no está aprobada en Meta (no registrada)», texto listo.
- **Fuera de 321:** `esClienteAiuda` (lib/cadencia.ts) ahora incluye la familia `servicios_ia` y lo usa también `autoActivateSequence`;
  `due_follow_ups` (webhook) cancela y no entrega a n8n ningún seguimiento de 321 de un lead `servicios_ia`. Hoy no cambia nada en 321
  (los dos `servicios_ia` ya tenían etiqueta aiuda y ninguno tenía seguimiento de 321).
- `sql/104_seguimiento_aiuda.sql`: interruptor «Seguimiento de clientes de IA (AiUDA)» APAGADO con su configuración.

### Pendiente (solo Byron)
1. Aprobar los textos de las plantillas y del primer mensaje a Victor (abajo). Con su «dale»: crearlas en la WABA de AiUDA (categoría
   Marketing, español) — nada se ha mandado a Meta.
2. Pegar `sql/104_seguimiento_aiuda.sql` en Supabase.
3. Cuando Meta las apruebe: encender «Seguimiento de clientes de IA (AiUDA)» en Panel de Control → Automatizaciones. El primer toque a Victor
   sale en la siguiente corrida en horario.
4. Corregir el nombre visible rechazado del número de AiUDA en WhatsApp Manager.
5. Decidir Alexis Salazar (IA o remodelación).

### Textos propuestos (esperan el «dale»)
- `aiuda_retomar_propuesta` (Marketing, es): «Hola {{1}}, soy Byron Cujano de AiUDA. Retomo la propuesta {{2}} que preparamos para {{3}}.
  ¿Te parece si agendamos 15 minutos esta semana para resolver tus dudas y definir el arranque? Si prefieres no recibir más mensajes, responde
  SALIR.» Ejemplo: Victor / AIU-2026-0127 / DKB courier.
- `aiuda_seguimiento_cliente` (Marketing, es): «Hola {{1}}, sigo pendiente del proyecto de IA para {{2}}. Si quieres retomarlo, responde a
  este mensaje y lo vemos juntos en una llamada corta. Si prefieres no recibir más mensajes, responde SALIR.»
- Respuesta automática cuando el cliente escribe: «Gracias, {nombre}. Ya le pasé tu mensaje a Byron y te responde él mismo por aquí.»
