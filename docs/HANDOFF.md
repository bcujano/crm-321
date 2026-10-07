# HANDOFF · estado exacto al cierre del 2026-10-05 (sesión 2, noche) · Academy

> **Lee esto primero y continúa sin preguntar qué hay.** Este archivo manda sobre cualquier otro resumen. Todo lo hecho está verificado como se indica; todo lo pendiente está numerado, explicado y con dueño (§4).
> Diseño vectorial / generador de piezas: [`16-diseno-vectorial.md`](16-diseno-vectorial.md) · Detalle técnico: [`13-academy.md`](13-academy.md) · WhatsApp, número propio, agente y plantillas: [`15-whatsapp-academy.md`](15-whatsapp-academy.md) · Diseño de landings (obligatoria antes de tocar diseño): [`14-diseno-landings.md`](14-diseno-landings.md) · Pendientes de INMO y del sistema: [`12-pendientes.md`](12-pendientes.md) · Mapa: [`08-mapa-del-sistema/00-LEEME.md`](08-mapa-del-sistema/00-LEEME.md). La versión anterior de este archivo (con el detalle sesión por sesión) está en el historial de git.

## 0 · Fotografía
- **Repo** `C:\dev\crm-321`, rama `main`, todo comprometido (los commits **no están en GitHub**, mismo criterio de siempre). Etiquetas de esta etapa: `pre/post-b1-2026-10-05`, `pre/post-conversion-2026-10-05`, `pre/post-disenos-2026-10-05`, `pre/post-disenos-2-2026-10-05`, `probar-payphone`, `pre/post-agente-academia`, `handoff-2026-10-05-noche` (esta). Producción desplegada y verificada.
- **Producción:** `crm.321archlab.com` (CRM) y `academy.321archlab.com` (landings). **Supabase `crm-321`: SQL 043, 044 y 045 aplicados; no hay SQL pendiente.** La configuración nueva vive en `academy_config` (sin SQL).
- **Curso real:** «Taller de Prompting» (id `aa741880-35ca-44bb-a6cd-bfe967b24a0c`, slug `taller-prompting`), presencial **21–23 oct 2026, 14:00–17:00, Auditorio FENATRAPE (Quito)**, cupo 45, speaker Byron Cujano, **estilo actual: Alta conversión** (lo cambió Byron en el editor), objetivo «captar consultorías», nivel de IA máximo 30/100.
  - Etapas (entrada → publicado con tarjeta): **Lanzamiento 4-oct 00:00 → 11-oct 23:59** $65 → **$69**; **Preventa 12 → 18 oct** $75 → **$79,60**; **Precio normal 19-oct → 21-oct 14:00** $120 → **$128**. Los publicados salen de **totales manuales** (`contenido.totales_tarjeta`) que igualan lo que cobran los links fijos de PayPhone; la fórmula sola daría $70/$80/$128. Ver A-3 y B-2.
  - Costo de cobro con tarjeta: 6 %. Efectivo/transferencia = paga la entrada y se presenta como **descuento** (nunca «recargo»).
- **Personas en Academy: 0** (sesión 2: Byron autorizó y se borraron las 3 de prueba con inscripciones, diagnósticos, actividades y seguimientos; verificado sin huérfanos). Script reutilizable: `scripts/academy-pruebas/limpiar-pruebas.mjs <teléfonos…>`. Al escribir desde su celular, la persona se vuelve a crear sola.
- **WhatsApp de Academy (número propio, EN PRODUCCIÓN):** +593 98 566 3057 · Phone Number ID `1298129666728017` · WABA `1884555459580529` (cuenta separada de 321) · app de Meta «AiUDA Academy» · webhook de Meta → Chatwoot `/webhooks/whatsapp/+593985663057` · **Chatwoot bandeja 4**. Nombre visible «Aiuda Academia de inteligencia artificial» **en revisión de Meta**. La landing usa este número (`academy_config.marca.whatsapp = 593985663057`). **Byron lo probó: cada número responde lo que le corresponde.**
- **n8n (todo activo):**

  | Workflow | ID | Versión activa | Volver atrás |
  |---|---|---|---|
  | Router 321 · INMO / Academy | `AQnDCBqaYJDmzOuK` | `6915dd7c-89e2-42ae-bfb2-b713c22388e1` (bandeja 4 → Agente v2) | restaurar `3c4cdf6c-b3aa-46d2-9259-a2f0c73226fd` |
  | **AiUDA Academy · Agente v2** (número propio) | `f25Qli1Xxvys4fha` | `c27bf76e-cae6-4077-9ec9-dc30c212ebc1` (transcribe audio con Whisper por HTTP `verbose_json` y manda `audio_segundos` al CRM; autorizado por Byron 2026-10-05) | `449fb2d4-e3d6-4769-8ca9-b16c21900d4d` (nodo OpenAI original) |
  | AiUDA Academy · Agente (v1, solo `ACA-` en el número de 321) | `yndvw0zW6c9Y6kh7` | `d7ce3c22-7890-479d-826c-9700d70d0554` | `2b403f59-df58-4550-a22b-f6c4b18a31de` |
  | AiUDA Academy · Seguimientos | `X32qzNOZqxwg9t0Q` | cada 5 min → `/api/cron/academy` | — |
  | iAgente 321 INMO V2 (**producción de 321, NO se tocó**) | `kdtUTHuszghCNPQ1` | `a4aca48d-5329-43e5-802f-102bdaf8455c` | — |

  Webhook de cuenta de Chatwoot (cuenta 1, id 1) → router. Volver al estado previo a Academy: `PATCH {CHATWOOT_URL}/api/v1/accounts/1/webhooks/1 {"url":"https://primary-production-ed243.up.railway.app/webhook/chatwoot-inmobiliaria"}`.
- **Vercel (Academy):** `ACADEMY_PIXEL_ID`, `ACADEMY_WA_PHONE_ID=1298129666728017`, `ACADEMY_WA_WABA_ID=1884555459580529`, `PAYPHONE_TOKEN`, `PAYPHONE_STORE_ID`, `PAYPHONE_NOTIF_SECRET`. Sin poner a propósito: `ACADEMY_WA_TOKEN` (usa el token del sistema `META_PAGE_ACCESS_TOKEN`), `ACADEMY_PLANTILLAS_ACTIVAS`, `ACADEMY_RETELL_AGENT_ID`, `META_TEST_EVENT_CODE`.
- **Pixel «AiUDA Academy»** `2860985190944909`: PageView, ViewContent, Lead, LeadCalificado, Contact, InitiateCheckout, Purchase; navegador y servidor con el mismo `event_id`. Audiencias y conversión personalizada en Meta (ids en `13-academy.md`). Campaña de Byron corriendo (Clientes potenciales, conversión «Academy · Lead calificado»).
- **Gasto de IA de Academy:** < $1 en el mes (pruebas). Tope de empresa $50. La transcripción de audios la hace n8n y **no** aparece en «Uso de IA» (B-6).

## 1 · Decisiones de Byron (no se renegocian)
1. **WhatsApp primero, costo cero:** nunca escribimos primero; recordatorios solo dentro de la ventana de 24 h; plantillas preparadas y **apagadas**.
2. **Precio publicado = precio con tarjeta; efectivo/transferencia = descuento.** Byron propuso calcular el publicado como **entrada × 1,06 (+ IVA si aplica), con centavos**; falta su OK final (A-3).
3. **Diagnóstico obligatorio y completo** antes de pagar, en la landing **o por el chat de WhatsApp** (mismas preguntas, mismo cálculo).
4. **Botones de WhatsApp de la landing → directo al agente**, que hace el diagnóstico y vende en el chat.
5. **El agente de Academy es el de toda la academia** (catálogo completo, información pública, sabe de dónde llega la persona) y **no se cruza con 321**. El número de 321 solo pasa a Academy un mensaje con referencia `ACA-`.
6. **Hero sin letras sobre la foto**; barra fija con precio, días y fechas; cada sección con su foto.
7. **Los 10 estilos de landing son diseños distintos** («como si los hubiera hecho otro diseñador»), con la misma funcionalidad.
8. **Todo premium**; trabajar rápido, con capturas reales (1440 y 390), todo documentado.
9. n8n: respaldo primero, workflows nuevos o clones, el de producción de 321 no se toca; citar la autorización de Byron al tocar workflows.
10. Tema «Medic House» cerrado (Byron pidió olvidarlo).

## 2 · Qué existe (todo en producción)
- **Landings:** 10 diseños propios (`src/components/academy/landing/<Estilo>.tsx`, piezas comunes en `landing/comun.tsx`, tabla en `14-diseno-landings.md` §2d). Alta conversión con formulario en el hero, cinta, «¿Te pasa esto?» (dolores reales del diagnóstico), «esperar te cuesta» con precios reales, cifras y WhatsApp flotante. Barra fija y pie con la paleta de cada diseño.
- **Agente de WhatsApp de Academy** (`lib/academy/agente.ts` + workflow v2): catálogo de todos los cursos, facilitadores, «Información pública de la academia» (Configuración), origen de la persona (botón de landing `ACA-`, anuncio por API de Meta, interés anterior o nada), diagnóstico por chat (`lib/academy/guardar-diagnostico.ts`, misma función que la landing; empieza solo cuando la persona quiere inscribirse), resultado + precio + link escritos por el sistema, freno de links/montos/números de cuenta, datos de transferencia (Produbanco), foto = posible comprobante → persona, audio transcrito, mensajes seguidos agrupados (15 s), «escribiendo…», temas ajenos → deriva a 321.
- **CRM Academy:** pipeline, ficha (no escribe primero fuera de 24 h; plantillas listas y apagadas), panel, economía, cursos, materiales, facilitadores, organizaciones, biblioteca, uso de IA, certificado; Configuración: marca, transferencia, plantillas (con estado leído de Meta), información pública, «Probar PayPhone».
- Pruebas: `scripts/academy-pruebas/` (ver su README). Servidor local seguro: `crm-321-seguro` (puerto 3322, sin Pixel ni WhatsApp a dirección, permite `?estilo=<id>`).

## 3 · Verificado vs NO verificado
**Verificado en sesión 2:** API de piezas en producción (401 sin sesión, prellenado del Taller real, PNG, cifra sin fuente rechazada, propuesta de IA ≈ $0,0006); piezas con datos reales del Taller a 1080×1080/1350/1920. **Verificado:** flujo de la landing (formulario → diagnóstico → pago → «Asegura tu lugar por WhatsApp» → barra); los 10 diseños a 1440 y 390 sin desbordes; formulario del hero de Alta conversión; Configuración y ficha; agente por script con teléfono falso (saludo general, botón de landing, diagnóstico completo por chat → link de pago, tema ajeno → deriva a 321); Byron en su celular: cada número responde lo que le corresponde; router: bandeja 4 → v2 y bandeja 1 → INMO; audio simulado → respuesta.
**NO verificado:** audio y foto **reales** en el número nuevo (el audio ahora usa el nodo HTTP de Whisper: **probar en B-3 antes de darlo por bueno**; si falla, volver a `449fb2d4`); anuncio Click-to-WhatsApp real (si Chatwoot entrega `referral`); PayPhone automático (da `2088`); un pago real y su Purchase; seguimientos reales; plantillas (no registradas); PPTX en PowerPoint.

## 4 · Pendientes
### A · De Byron (en este orden)
1. ~~Limpieza de datos de prueba~~ **HECHO** (sesión 2).
2. **PayPhone automático (error `2088 Link Inválido`):** Byron tiene un token nuevo pero **aún no lo cargó** (`PAYPHONE_TOKEN` en Vercel sigue siendo el de antes); la clave secreta no le deja regenerarla en el panel. Para cargarlo: `npx vercel env rm PAYPHONE_TOKEN production --yes && npx vercel env add PAYPHONE_TOKEN production`, redeploy y «Probar PayPhone». Además, confirmar que `PAYPHONE_TOKEN` y `PAYPHONE_STORE_ID` en Vercel son **de la app «AiUDA ACADEMY»** (pestaña Credenciales) y que la app está en **Producción** (en modo Prueba exige un probador). Si todo está bien, preguntar a soporte de PayPhone qué es el 2088 en `POST /api/Links`. Después pulsar **Configuración → «Probar PayPhone»**. **Regenerar la clave secreta y la contraseña de codificación** (quedaron visibles en una captura del chat).
3. ~~Fórmula del precio publicado~~ **CONFIRMADA por Byron (2026-10-05): entrada × 1,06 con centavos** ($68,90 / $79,50 / $127,20). Se aplica en B-2 solo cuando «Probar PayPhone» dé verde (para que lo publicado sea lo que se cobra).
4. **Escribir «Información pública de la academia»** en Configuración (quiénes son, dónde, horarios, redes). Hoy el agente solo dice «academia de IA para negocios».
5. **Anuncios Click-to-WhatsApp:** usar un **mensaje prellenado con la referencia**, p. ej. «Hola, quiero info del Taller de Prompting (ACA-taller-prompting)». Campaña actual: Quito +40 km, edad 25+, excluir «Compradores», sin Audience Network, creativos 9:16.
6. **Plantillas de Meta:** registrarlas en la cuenta de WhatsApp **de Academy** (texto listo en Configuración → Plantillas) cuando quiera abrir la fase de seguimiento.
7. Esperar la aprobación del **nombre visible** del número en Meta (no requiere acción).
8. **Contenido del curso:** el título del curso no coincide con el de la landing; «Profesionales que usan IA» choca con el nivel máximo 30; sobra un espacio en «Fundador y CEO , experto».
9. Economía del Taller: «% de alumnos que pagan por el link» (hoy 10; con precio de tarjeta será casi 100).
10. Logos de las organizaciones AiUDA y 321; revisión de los legales con su abogado.
11. Abrir un PPTX y decidir si se regenera la presentación (≈ $0,04).
12. Opcional: agente de voz de Academy en Retell (`ACADEMY_RETELL_AGENT_ID`); titular de resultado para el hero (Claude propone 3 y Byron elige).

### B · De Claude (en este orden)
1. ~~Limpieza de datos de prueba~~ **HECHO** (sesión 2).
2. ~~PayPhone automático~~ **HECHO (2026-10-06)** — ver §8. Lo que decía: (**BLOQUEADO por A-2**; la fórmula ya está aprobada): «Probar PayPhone» en verde → cambiar `totalTarjeta` (`lib/academy/precios.ts`) a la fórmula aprobada (una sola función: landing, agente, economía, pago), quitar el campo «Total publicado con tarjeta» y los totales manuales del Taller, probar un link dinámico con un curso temporal y la notificación de PayPhone; actualizar `scripts/academy-pruebas/prueba-payphone.mjs`. El botón de prueba se quita borrando `src/app/api/academy/payphone/probar/` y `src/components/academy/ProbarPayphone.tsx` (y su línea en Configuración).
3. **Pruebas reales del número nuevo** con Byron: audio (se transcribe y responde), foto con inscripción pendiente (pasa a persona como comprobante), varios mensajes seguidos (una sola respuesta). Revisar las ejecuciones de `f25Qli1Xxvys4fha`.
4. **Anuncio Click-to-WhatsApp real** (sesión 2: las 33 ejecuciones de v2 son pruebas y ninguna trae `referral`; sigue abierto hasta que entre un lead por anuncio): ver en la ejecución de v2 si Chatwoot trae `referral` (`conversation.additional_attributes` o `content_attributes`). Si no lo trae, capturarlo como en 321 (webhook de Meta del número de Academy) a costo cero; mientras tanto funciona la referencia del mensaje prellenado (A-5).
5. ~~Plantillas en la fase de seguimiento~~ **HECHO en código (sesión 2):** `enviarAcademy` ya nunca cae a la plantilla de 321; `enviarVencidos` usa, solo con `ACADEMY_PLANTILLAS_ACTIVAS=1` y plantilla **APPROVED** en Meta, la de Academy que corresponde a cada tipo (`PLANTILLA_DE_SEGUIMIENTO` en `lib/academy/plantillas.ts`); sin aprobada queda «fallido» con motivo. Sigue **apagada**: encender solo tras registrar y aprobar las plantillas (A-6). Contexto original: si hoy se encendiera `ACADEMY_PLANTILLAS_ACTIVAS=1`, los recordatorios automáticos intentarían la plantilla de 321 (`seguimiento_personalizado_321`), que **no existe** en la cuenta de Academy. Antes de encender: que los recordatorios usen las plantillas de Academy (`academy_config.plantillas`, `lib/academy/plantillas.ts`). **No encender la variable hasta hacerlo.**
6. ~~Costo de la transcripción en «Uso de IA»~~ **HECHO (falta verlo con un audio real):** Whisper devuelve la duración exacta; el CRM guarda `modulo=academy_audio`, `modelo=whisper-1`, costo = minutos × $0,006 en `ia_uso`.
7. **Clase gratis en vivo como imán** (patrón Juan Osorio, `14-diseno-landings.md` §2c): Byron pidió (sesión 2) un tema **distinto, impactante, que haga ganar o ahorrar dinero, relacionado con el Taller del 21–23 oct pero sin regalar su contenido pago**. Se le propusieron 3 temas (ver respuesta de la sesión 2); espera su elección. Fecha propuesta: jue 15-oct 19:00 (dentro de la preventa), Zoom, 45 min.
8. ~~Generador de anuncios vectoriales~~ **HECHO (sesión 2)** en **Marketing → Diseño vectorial** (herramienta del sistema grande; Academy la abre desde la ficha del curso). Detalle: [`16-diseno-vectorial.md`](16-diseno-vectorial.md). **Pendiente derivado (B-8b):** que el motor de contenido IA (`/api/contenido-ia` y el repo hermano `postpro-321`) incluya `promptDiseno()` de `lib/vectorial/conocimiento.ts`; hoy solo lo usa la propuesta de textos del generador. Pendiente de probar con Byron: la pantalla en su navegador.
9. Meta: tras el primer inscrito real, confirmar Compra/LeadCalificado/Contact en el Pixel sin duplicados.
10. **«Todo premium»** en el resto de pantallas: Cursos, Personas, Facilitadores, Materiales, Economía general, Uso de IA, Equipo, Configuración; luego INMO. Una por vez, con captura.
11. (Sesión 2: el cuerpo antiguo comparte hooks y kit con los diseños; retirarlo exige capturas de los 10 estilos; no urgente.) Retirar el cuerpo antiguo de `LandingCurso.tsx` (ningún estilo lo usa; queda como respaldo) y, cuando no llegue tráfico con `ACA-` al número de 321, retirar el agente v1 (`yndvw0zW6c9Y6kh7`).
12. Facturación electrónica (la inscripción ya guarda cédula/RUC, nombre y correo).
13. Pendientes de INMO: `12-pendientes.md`.

## 5 · Reglas de trabajo (de Byron)
- **n8n:** respaldo primero; el de producción de 321 no se modifica; documentar cómo volver atrás; citar la autorización del chat.
- **SQL:** lo pega Byron; nunca se ejecuta solo. Escrituras de configuración por la API de servicio: permitidas.
- **IA:** costo mostrado antes de gastar; tope $50/mes.
- Reglas A–I del `CLAUDE.md`. Academy no mezcla datos con INMO.
- Pruebas con datos y usuarios temporales que **se borran**; nunca disparar Pixel ni WhatsApp reales; servidor local seguro para la landing.
- Al terminar cada bloque: `npx tsc --noEmit`, `npx next build` (revisar que no diga «Build error», no solo la última línea), etiqueta de git, `npx vercel --prod --yes`, verificar en producción.

## 6 · Trucos del entorno
- `Bash` con heredoc falla con comillas mezcladas: escribir el script con **Write** y ejecutarlo (`python archivo.py`, `node archivo.mjs`).
- TypeScript suelto: `npx --yes tsx --env-file=.env.local archivo.mts`. Lo que usa `after()` de Next falla fuera de una petición: envolver en `try { after(f) } catch { void f() }`.
- **Capturas:** el panel integrado a veces no pinta; usar **Playwright** contra el servidor local seguro y armar hojas de contacto con PIL. Nunca abrir producción en un navegador de pruebas (dispara el Pixel): para producción, leer el HTML con `curl`.
- Ver otro estilo sobre un curso publicado: solo local, `?estilo=<id>` (`ACADEMY_PROBAR_ESTILOS=1`, lo pone `dev-seguro.mjs`).
- Usuarios temporales: `scripts/academy-pruebas/usuario-temporal.mjs crear|borrar <archivo>`; para APIs de producción, pedir el token con el password grant de Supabase (sin navegador) y cerrar sesión y borrar al terminar.
- Agente: `scripts/academy-pruebas/agente-diagnostico-chat.mts` (teléfono falso, se borra; ≈ $0,02).
- Vercel: las variables «sensibles» no se bajan con `env pull`; ponerlas con `printf "valor" | npx vercel env add NOMBRE production`.
- n8n por MCP: leer la referencia del SDK antes de crear; `update_workflow` + `publish_workflow`; credenciales existentes por id.
- Tailwind v4: clases arbitrarias raras pueden no generarse; usar `style`.

## 7 · Arranque de la próxima sesión
```bash
cd C:/dev/crm-321 && git status --short && git log --oneline | head -5
node --env-file=.env.local scripts/academy-pruebas/verifica-sql-044.mjs
npx vercel ls 2>&1 | head -6
```
Después: confirmar a Byron el estado en 5 líneas, preguntarle solo lo de §4.A que siga abierto y ejecutar §4.B en orden. Prompt: [`PROMPT-INICIO.md`](PROMPT-INICIO.md).

## 8 · Sesión 2026-10-06 (continuación) · Marketing y Contenido
- **Contenido IA — «errores» que no eran errores (corregido):** (1) `META_PAGE_ACCESS_TOKEN` es un token de **usuario**; publicar en la página de Facebook exige el token **de la página** (`#200 publish_actions deprecated` y `#100 No permission to publish the video` eran eso, mientras Instagram sí salía). Nuevo `src/lib/meta-pagina.ts` (`tokenDePagina`) usado por `post-pro/schedule` y `post-pro/publish`. (2) Al publicar con éxito el `error_mensaje` anterior no se borraba (la pieza salía «publicada» con el error pegado): ahora se limpia. (3) Si una red ya publicó y la otra agota los 3 intentos, la pieza queda **publicada con aviso** (ya no «error»); `DetallePieza` muestra rojo solo si la pieza está en error y ámbar si fue aviso. Datos corregidos: 4 piezas que habían salido en Instagram estaban en «error» (ahora publicadas con aviso). **Facebook de esas 4 no salió** (se pueden republicar a mano). (4) **Sin resolver:** `ValueError: images do not match` (pieza `1fd43cfd…`, post de marca personal con 0 imágenes) viene del motor Python `postpro-321` (Railway, repo `listapro`), **que no está en esta máquina**; hace saltar el workflow «321 Contenido IA - Motor» (`Kl0fYMqT2vCYB8Kv`) cada 10 min con «fallaron sin remedio». Hace falta el código del motor (Pillow `Image.composite`/`ImageChops` con imágenes de distinto tamaño). También: «Personaje no encontrado» de Higgsfield (reel) y los reels de IG con errores `2207076`/`2207082`/timeout (cancelados).
- **PayPhone:** Byron dio el Store ID `1793232459001` (cargado en Vercel el 2026-10-06); token nuevo cargado antes. Falta redeploy y «Probar PayPhone» (ver estado en la sesión).
- **Diseño vectorial ampliado** (todas las fuentes + 10 estilos): [`16-diseno-vectorial.md`](16-diseno-vectorial.md) §0.
- **Pedidos nuevos de Byron, SIN construir (esperan su OK al plan):** (a) **banco de cursos gratis** ordenados por complejidad, con lo que ya tiene el sistema 321 (agentes IA, CRM, WhatsApp, Marketing, avalúos…); (b) **ebooks** en Academy: de básico a premium, uno por curso (material gratuito al inicio o al final) y como producto final para Hotmart/Amazon, con portada y gráficos vectoriales usando el generador. Plan propuesto en la conversación; documentar en `docs/17-*` al aprobarlo.
- **B-2 HECHO (2026-10-06):** «Probar PayPhone» en **verde**. Causa del `2088`: el «Store ID» `1793232459001` es un RUC, no el identificador de tienda de PayPhone; sin `storeId` (opcional en la API de links) PayPhone responde bien con el token nuevo. Ahora `payphoneConfigurado()` pide solo `PAYPHONE_TOKEN`; `PAYPHONE_STORE_ID` se **quitó de Vercel** (si PayPhone confirma el identificador real, se vuelve a poner y se envía). Fórmula única `totalTarjeta` = **entrada × (1 + costo %) con centavos** (`lib/academy/precios.ts`; landing, agente, economía, pago, anuncios y plantillas la usan); se quitaron los totales manuales (`contenido.totales_tarjeta`, también borrados del Taller) y el campo del formulario de precios (ahora muestra el publicado calculado). Taller: $68,90 / $79,50 / $127,20 verificado en la landing en producción. `prueba-payphone.mjs` actualizada (crea diagnóstico y «escribió primero»); pasa completa. **No verificado:** un pago real y su notificación/Purchase. **Pendiente de Byron:** regenerar la clave secreta y la contraseña de codificación (no le deja en el panel; preguntar a PayPhone) y, si quiere, pedir a PayPhone el Store ID real. **Nota de economía:** con ×1,06 la comisión de 6 % se calcula sobre el total publicado, así que al alumno que paga con tarjeta le quedan ≈ entrada − 0,36 %; revisar con `TabEconomia` si importa.

## 9 · Diagnóstico de 2 preguntas (2026-10-06)
Ver `13-academy.md` («Diagnóstico de DOS preguntas»). Pendiente: medir el abandono antes/después (la landing no mide el paso a paso; el Pixel solo ve Lead y LeadCalificado). Etiqueta de vuelta atrás: `pre-wizard-2-preguntas-2026-10-06`.

## 10 · Niveles de IA, «Otro nivel» y motor de contenido (2026-10-06)
- Niveles de IA corregidos y etapa «Otro nivel»: ver `13-academy.md`. **Pendiente de Byron: pegar `sql/046_etapa_otro_nivel.sql`.**
- **Motor de contenido (`postpro-321`)**: el repo se llama **`bcujano/postpro-321`** (rama `main`, Railway auto-despliega; «listapro» era el nombre viejo), clonado en `C:\dev\postpro-321`. Arreglado `motor/piezas.py::sobre_retrato` (`ValueError: images do not match`: la capa negra medía LADO×LADO y su máscara 0,72·LADO; fallaba en TODOS los posts de marca personal); commit `6855354`, desplegado. La pieza `1fd43cfd…` se reactivó (`por_generar`). Sin resolver: «Personaje no encontrado» (Higgsfield, solo reels/UGC con avatar; el Soul de marca personal sí funciona) y reels de IG con `2207076`/`2207082` (formato de video: IG exige H.264/AAC, vertical, ≤ 90 s; falta validar/transcodificar antes de subir).
- Railway CLI con sesión (`railway link --project 321`); servicios: `postpro-321`, Chatwoot, n8n (Primary/Worker), Postgres, Redis, Valkey, `webhook-321inmo` (sin deployment).
- Banco de cursos gratis: `17-banco-cursos-gratis.md`. Ebooks (4 niveles aprobados): `18-ebooks.md`.

## 11 · Banco de cursos gratis creado y cursos a $0 (2026-10-07)
- 23 cursos gratuitos creados en borrador (nivel 5 → 1) y soporte de cursos de $0: ver `17-banco-cursos-gratis.md` §F. **Pendiente de Byron:** fechas de lanzamiento, fotos, revisión del contenido y publicar uno a uno.
- Higgsfield: el Soul fijo del motor es **Byron 3.01** (`46e6679a-5e7d-4c51-83fd-956182152091`; variable `HIGGSFIELD_SOUL_ID` de Railway y valor por defecto en `postpro-321`, commit `d0b765c`).
- SQL 046 (etapa «Otro nivel») aplicado por Byron el 2026-10-07.
- PayPhone: sin pago real de prueba (Byron no quiso pagar $1); el cobro automático está verificado hasta la creación del link.
