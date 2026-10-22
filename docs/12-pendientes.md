# 12 · PENDIENTES — la lista única

> **Este es el documento que manda.** Todo lo que está abierto en el sistema 321 INMO, desde el
> inicio del proyecto hasta el 2026-09-27, en un solo sitio y en orden de ataque.
>
> Antes existían cuatro listas distintas —`05-riesgos-y-pendientes.md`, la lista P0/P1/P2 del
> `08-mapa-del-sistema/00-LEEME.md`, los 9 pendientes numerados del `06` y los 25 encargos del
> recorrido de Byron— y era imposible saber qué quedaba de verdad. **Aquí están fusionadas.**
> Al cerrar algo: marcarlo ✅ con la fecha aquí, y registrar el cambio en `04-registro-cambios.md`.

**Última revisión:** 2026-09-28 · CRM en `bcujano/crm-321`, rama `main`,
última etiqueta **`E10-agente-2026-09-28`**.

---

## ▶ ACADEMY · estado y pendientes vigentes en [`HANDOFF.md`](HANDOFF.md) (cierre 2026-10-07)
Resumen: Taller de Prompting publicado (21–23 oct, Quito, $68,90 / $79,50 / $127,20); número propio de Academy +593 98 566 3057 con su agente v2; 10 landings propias; **diagnóstico de 2 preguntas** con filtro de nivel (básico sí; intermedio/avanzado a «Otro nivel», nunca se descartan); **PayPhone automático en verde** (pago real sin probar); **cursos gratuitos ($0)** y **banco de 23 cursos gratis en borrador**; **ebooks Básico y Estándar**; **Marketing → Diseño vectorial** para cursos, propiedades, Airbnb y catálogo; motor `postpro-321` arreglado (Soul Byron 3.01). 2 personas en Academy (1 real).
**Lo de Byron:** registrar las plantillas de Meta de Academy (con Claude, en paralelo), elegir el titular del hero del Taller, anuncios Click-to-WhatsApp, logos nuevos; cursos gratuitos: más adelante (no tocar lo publicado); PayPhone y voz (cuando quiera). **Lo de Claude:** HANDOFF §4.B (referral, EPUB en lectores reales, todo premium en INMO, facturación electrónica más adelante).

---

## ▶ ARRANQUE DE SESIÓN · lee esto y ya sabes dónde estamos

**Estado al cerrar el 2026-09-27 (noche):** CRM en `bcujano/crm-321`, rama `main`, todo desplegado en
Vercel y verificado en producción. **Árbol de git limpio. No hay SQL pendiente** (040 y 041 aplicados).
**No hay nada a medias:** todo lo abierto está en esta lista con su dueño.

### Lo primero, en 30 segundos
1. **Este documento manda.** El orden de ataque está abajo; no se pregunta qué hacer.
2. **Lee en `04-registro-cambios.md` las entradas (9) a (13) del 2026-09-27.** La **(11)** es la más
   importante: cambió cómo se clasifican los leads, de dónde salen los precios y cómo trabaja el agente.
3. **Las reglas de producto y de datos están en el `CLAUDE.md` del CRM** y no se negocian.
4. **Verifica producción en 5 líneas antes de construir** (CRM, motor, voz, n8n, endpoints). El
   procedimiento está en `02-runbook-operacion.md` y el truco del token en `10-sesion-2026-09-20.md` §5.
   **Cierra la sesión de prueba al terminar** (`POST /auth/v1/logout`) y, si usas el navegador
   integrado, **comprueba que la pestaña está en `crm.321archlab.com` antes de escribir la sesión**
   (el 27-sep se escribió en otro sitio por error; ver `04` entrada (12)).

### Cómo funciona ahora (cambió el 27-sep, respétalo)
| Tema | Regla | Dónde |
|---|---|---|
| **Clasificación de leads** | Una sola función. Toda entrada la usa. La guardada (`leads.familia`) manda al contar; un mensaje sin señal no baja un lead a «sin clasificar» | `lib/clasificacion.ts` (`clasificarLead`, `clasificacionDe`) |
| **Números del CRM** | Dato 321 si pasa el mínimo → dato de mercado **con enlace** → «sin dato». Nunca se rellena | `lib/fuente-dato.ts`, `components/FuenteDato.tsx` |
| **Demanda** | Sin leads de prueba, sin presupuestos del simulador, sin valores iguales a un precio publicado | `lib/demanda.ts`, `lib/demanda-contexto.ts` |
| **Precios** | **Una sola lista: el Catálogo 321.** La hoja de Google ya no es fuente. Un precio es oficial si tiene `precio_fuente` | `catalogo_321`, `/api/catalogo-321`, `lib/unidades.ts` (simulador) |
| **Agente de WhatsApp** | Lee catálogo e intención del anuncio del CRM en cada mensaje; el anuncio vale **24 h** y va en las instrucciones, no en la memoria | n8n `iAgente 321 INMO V2`, nodo `Contexto CRM` → `/api/agente/contexto` (`lib/anuncios.ts`) |
| **Anuncios de Meta** | Se sincronizan solos cada día; una persona confirma producto y precio | `/marketing/anuncios`, tabla `anuncios`, cron `/api/cron/anuncios` |
| **Notas del lead** | Resumen corto «Campo: valor». La conversación vive en **Actividad** | `lib/notas-lead.ts` |
| **Tasas del BCE** | Se leen de la tabla oficial, **sin IA** | `lib/bce.ts` |
| **Calendario Airbnb** | Reserva ≠ bloqueo; sincroniza por identificador de evento | `/api/admin-airbnb/ical` |
| **Supabase `crm-321`** | Plan gratis con **Disk IO limitado** (se cayó el 27-sep). Escribir en lote y con pausa, nunca fila por fila; publicador y seguimiento van cada 10 min | — |

### Lo que se hizo el 2026-09-27 y NO hay que rehacer
| Hecho | Dónde quedó |
|---|---|
| Bloque A de seguridad (A4, A5, A8-redes, A9, A14 validación) | `04` entradas (4) y (9) |
| Regla R1 (lecturas) en todas las pantallas, mapa R7, Cruce de datos, Glosario | `04` entradas (5) a (8) |
| **Marketing → Resultados** con audiencia de Meta e historial diario | `04` entradas (9) y (13) |
| **PDF del ACM, de Avalúos y de Documentos** con fuente Unicode, tablas y pie numerado | `04` entrada (10) |
| **Leads reclasificados**, catálogo único, anuncios, agente corregido, memoria limpia, LP 103 | `04` entrada (11) |
| **Notas = resumen**, conversación movida a Actividad (169 leads) | `04` entrada (12) |
| Documentación consolidada: SISTEMA INMO apunta aquí; lo viejo en `_archivo_2026-05-08` | `04` entrada (11) |

### Orden de ataque de la próxima sesión
1. **G2** · Byron confirmó la Suite $23K el 28-sep; quedan 54 sin revisar (tarea suya). · **Que Byron confirme los anuncios activos** en Marketing → Anuncios (producto y precio). Mientras
   no estén confirmados, el agente dice «no verificado». Si Byron no puede, dejarlo en su lista.
2. **G7** · 🕒 **Byron, 28-sep: «yo me encargo de los productos».** No volver a proponer. · **Depurar el Catálogo 321:** «Suite Cabina 1» ($10.000) y «dISENIO» quedaron sin precio oficial y
   el agente no los ofrece; las 5 unidades viejas del simulador están bajo costo (G1). 🗣️ Byron decide
   si se desactivan, se actualizan o se vinculan a los productos de la lista.
3. **E10** ✅ **2026-09-28, completo** (`04` entrada 2026-09-28 (1)): 113 leads atribuidos, «Leads por anuncio»
   en Resultados y el agente ya manda el anuncio. Solo falta verlo con el primer lead real de un anuncio.
4. **G4** ✅ 2026-09-28 · CAE completo en el CRM; insumos y maquinaria CAMICON esperan el **SQL 042** (Byron). · **Pasar al CRM las otras hojas que usa el agente** (Honorarios Diseño/Construcción, Aranceles
   Avalúos/Inspección/Resumen CAE, INSUMOS Y MATERIALES, MAQUINARIA, Inventario de Propiedades,
   Portafolio de Proyectos, Inmuebles en administración). Mismo patrón que el catálogo: migrar y leer
   del CRM.
5. **G3** ✅ 2026-09-28 · mediana $870/mes (ENEMDU, microdatos). · **Ingreso de hogares oficial (INEC) leído sin IA**, para que la demanda de vivienda deje de
   estar «sin dato».
6. **D3** ✅ 2026-09-28 · histórico del suelo 2017-2025 en Valor del suelo y en el Index.
7. **E8** ✅ 2026-09-28 (Conocoto, Calderón, Samborondón con enlace); **E9** Quito Centro sigue indicio. · Re-medir las 4 zonas sin fuente y buscar respaldo para Quito Centro (~$0,25).
8. **D2** ✅ 2026-09-28 · `/mercado/inversion`.
9. **C2** ✅ 2026-09-28 · secuencias editables en Seguimientos (con SQL 042).

### Decisiones de Byron del 27-sep (no volver a proponer)
- **Puertos TCP de Railway (A6): «olvídate».** No se vuelven a proponer.
- **Prospectores de n8n (A1/A2): se quedan como están;** se decide más adelante.
- **Rotar claves (A1, A3, A10) y 2FA de Railway (A7): más adelante.**
- **Webhook de Chatwoot (A11): funciona, se deja para después.**
- **Prueba real del cotizador (A14): más adelante; nadie usa esa herramienta hoy.**
- **Supabase Pro ($25/mes, G6):** cuando el CRM se venda a otras inmobiliarias.
- **Token de Meta:** no hace falta renovarlo hoy (todo funciona). Solo se renueva para traer los
  **formularios de leads de Meta** (piden `pages_manage_ads` y `leads_retrieval`).

## Cómo trabajar esta lista

1. **No preguntes a Byron qué hacer.** El orden está decidido abajo. Solo se le pregunta cuando algo
   es una decisión de negocio suya, y esos casos están marcados con 🗣️.
2. **Presupuesto de IA:** Byron autorizó el 2026-09-27 gastar sin preguntar **mientras un bloque no
   pase de $1**; por encima de eso, se le pregunta. Cada consulta de `buscarWeb` cuesta **~$0,048**.
3. **Punto de restauración antes y después de cada bloque**, con etiqueta de git, y subirla.
4. Todo lo que Byron deba copiar (SQL, claves, comandos) va **en el chat**, nunca en un archivo.
5. Después de cada bloque: `npx tsc --noEmit` → `npx next build` → `npx vercel --prod --yes` →
   verificar en producción → registrar en `04` y marcar aquí.

---

## 🔴 BLOQUE A · Seguridad. Va primero porque hay claves vivas expuestas

> **Trabajado el 2026-09-27 (noche).** Detalle completo en `04-registro-cambios.md`, entrada
> «2026-09-27 (4) · BLOQUE A de seguridad». Resumen: **cerrados A4, A5, A9 y A8 para redes**;
> **A1 y A2 esperan tu decisión**; **A3, A6 y A7 necesitan una acción tuya en una consola externa**.
> El barrido de los 45 workflows encontró **7 webhooks abiertos, no 2**, y **7 secretos en claro, no 4**:
> los nuevos están abajo como **A10 a A13**.

| # | Qué | Por qué urge | Quién |
|---|---|---|---|
| **A1** | **API key de Google Places en texto plano** en el nodo «Preparar Grid» del workflow n8n `AXvBxp20t3RoaW4o` («Prospector Masivo v2»), y copiada en **cada ejecución guardada** | Cualquiera con acceso a n8n la lee y la gasta | **BLOQUEADO por el A2:** limpiar el nodo o archivar el workflow es la misma decisión. Byron rota la key en la consola de Google |
| **A2** | **Dos webhooks de n8n sin autenticación:** `/webhook/prospector-masivo` y `/webhook/prospector-ai` en `primary-production-ed243.up.railway.app`. Se comprobó llamando al primero sin credenciales: respondió 200 y **se ejecutó** | Están publicados en el código fuente de `emprendimientum.com/prospector/`. Cualquiera puede disparar gasto | 🗣️ **Byron lo dejó como pendiente el 2026-09-27.** Dato nuevo que conviene al decidir: detrás de `/prospector-ai` está la **clave de OpenAI en texto plano**, y es la clave compartida con Laundry VIP y el CRM; cualquiera puede llamar ese webhook y gastarla |
| **A3** | **Token de la página de Meta en texto plano** en el bot viejo `jFCAj3fL3hYvblC7`, que **sigue activo** | Token de producción legible | ✅ **El workflow ya estaba apagado y archivado** (Fase S). **Queda:** 🗣️ rotar el token. El mismo token está en claro en otro workflow archivado y **un workflow archivado no se puede editar por API**: la única salida es rotarlo |
| **A4** | **Secretos pegados en workflows:** el del webhook del CRM en Seguimiento V6 (y en `crm_nodes.txt` y en el git de laundry-vip); el del cron de Post Pro en la URL del publicador | Quedan en el historial de git de otro repo | ✅ **2026-09-27.** Ni Seguimiento V6 ni el publicador tenían ya el secreto: usan la credencial `CRM 321 n8n`. El secreto viejo **devuelve 401 en producción**, o sea que estaba muerto. Se retiró del export versionado `n8n/seguimiento-321-v5.json` y de `crm_nodes.txt` |
| **A5** | **Webhooks de n8n sin autenticación (resto):** `/cotizador-321` envía un PDF por WhatsApp **a cualquier número** | Se puede usar para spam desde el número de 321 | ✅ **2026-09-27.** Credencial `Webhooks n8n 321 (entrada)` (cabecera `x-n8n-secret`) en `/cotizador-321` y en `/mensaje-manual-321`. Verificado: 403 sin cabecera. **De paso se arregló un bug: el cotizador devolvía 500 siempre** y no funcionaba (ver A14) |
| **A6** | ⛔ **Byron, 27-sep: «olvídate» de los puertos de Railway. No se vuelve a proponer.** · **Portal del propietario** sin validar `token_publico_activo`; **bases de Railway expuestas por TCP**; servicio `webhook-321inmo` con secretos vivos | Datos de huéspedes y códigos de acceso | ✅ el portal **ya validaba** el token, y `/api/chatwoot` ya exige sesión. **Queda:** 🗣️ quitar los **4 proxies TCP** (Redis `shortline…:47358`, Valkey `shuttle…:17800`, Postgres-Kb8O `maglev…:40312`, Postgres `metro…:54976`) y 🗣️ borrar el servicio muerto `webhook-321inmo`. Ver el detalle abajo |
| **A7** | **Railway sin 2FA** (`R5` del doc 05). Ahí vive n8n, Chatwoot y el motor | Una cuenta comprometida es todo el sistema | 🗣️ **Byron lo dejó pendiente el 2026-09-27.** 2 minutos en railway.com → Account → Security |
| **A8** | El webhook de Meta **no valida la firma** `X-Hub-Signature-256` (`R3` del doc 05) | Eventos falsos y gasto de OpenAI | ✅ **2026-09-27 para `/meta-social`**: ruta `POST /api/meta/firma` del CRM + 3 nodos en `Webhooks Redes`, probado con firma buena, mala y ausente. **Queda `/meta-referral`** → A13 |
| **A9** | **Restringir la clave de Google Maps** a `https://crm.321archlab.com/*` y solo a Maps JavaScript API | Es pública por diseño; la restricción es lo único que la protege | ✅ **2026-09-27, hecho por Byron** en la consola de Google |

### Lo que el barrido del 2026-09-27 añadió al Bloque A

| # | Qué | Estado |
|---|---|---|
| **A10** | 🗣️ **Rotar el token de Chatwoot.** Estaba en texto plano dentro de un nodo Code de `Seguimiento V5.2` (inactivo). Es el token vivo de la cuenta 1, el mismo que usa el CRM | Retirado del nodo el 2026-09-27. **Falta rotarlo** en Chatwoot → perfil → Access Token, y actualizar la variable `CHATWOOT_API_TOKEN` en Vercel y la credencial `Chatwoot 321 Inmo API` de n8n |
| **A11** | 🕒 **Byron, 27-sep: funciona, se deja para después.** · **`/webhook/chatwoot-inmobiliaria` sin autenticación** (iAgente 321 INMO V2). Cualquiera puede inyectar conversaciones falsas y hacer gastar OpenAI | ABIERTO. **Chatwoot no permite cabeceras propias en sus webhooks**, así que la salida es una **ruta impredecible**: cambiar el `path` del webhook a uno con un token largo y actualizar la URL en Chatwoot. Toca el agente de WhatsApp en vivo, así que se hace con Byron mirando |
| **A12** | ~~`/webhook/laundry-vip` sin autenticación~~ | **FUERA DE ALCANCE.** Byron, 2026-09-27: *«aquí no tiene nada que ver laundry vip, solo movemos crm 321»*. No se toca ese negocio ni sus workflows |
| **A13** | **`/webhook/meta-referral` sin validar la firma.** Está recibiendo eventos de verdad (varios el 26-sep) | ABIERTO por falta de un dato: los eventos vienen de **otra app de Meta**, no de la 934427546121953. Byron saca el **App Secret** de esa app (Meta → App → Configuración → Básica → Mostrar) y se pega en Vercel como `META_APP_SECRET_WABA`; **la ruta del CRM ya lo soporta** y el cableado en n8n es el mismo del A8 |
| **A14** | **El cotizador por WhatsApp estaba roto**, no solo abierto: el webhook tenía `responseMode: lastNode` teniendo un nodo `Responder Webhook` y n8n devolvía 500 en todas las llamadas. Corregido | ✅ corregido el 2026-09-27. ✅ **`Validar Datos` ya corta con «VALIDACION FALLIDA»** en vez del `TypeError` (2026-09-27 tarde, ejecución 399769). **Falta:** probar con una cotización real de punta a punta; manda un WhatsApp, así que se hace con Byron |

**Detalle del A6 (para no volver a investigarlo):** se comprobó que **ningún servicio del proyecto usa
los proxies TCP públicos** — Chatwoot, Primary (n8n) y Worker se conectan por `*.railway.internal`, y las
URL públicas solo existen como variables autogeneradas de las bases. La única incógnita es la credencial
`Postgres account` de n8n, que usa `Meta Referral Capture`; por eso **quitar los proxies de uno en uno**
(Railway → servicio → Settings → Networking → quitar TCP Proxy) mirando ese workflow después de cada uno.
El servicio `webhook-321inmo` lleva sin despliegue desde abril y su URL da 404, pero guarda vivos
`META_APP_SECRET`, `META_LL_USER_TOKEN`, `META_PAGE_ACCESS_TOKEN_LONGLIVED`, `META_WEBHOOK_VERIFY_TOKEN` y
`OPENAI_API_KEY`. **Byron decidió el 2026-09-27 NO borrarlo.** Queda entonces como pendiente **rotar esos
secretos** (A3 y A10 cubren dos de ellos); mientras no se roten, el servicio muerto sigue siendo una copia
de claves vivas. No volver a proponer borrarlo.

---

## 🟠 BLOQUE B · Operación en riesgo. Cosas que se van a caer

| # | Qué | Acción |
|---|---|---|
| **B1** | **Saldo de Twilio en $24,98** (28-sep; $25,51 el 26-sep, $34,60 el 19-sep) | 🕒 **Byron, 28-sep: «no te preocupes».** No volver a proponer. · Recargar. Una suspensión por saldo ya borró la troncal SIP una vez y dejó las llamadas rotas semanas. Si Retell cae, esto es lo primero que hay que mirar |
| **B2** | El **token de usuario de Meta** venció su `data_access_expires_at` el 2026-07-08 (`R4` del doc 05) | Reautorizar la app de forma preventiva. **Señal nueva (2026-09-27):** el chequeo diario de `Webhooks Redes` (`Verificar Token Meta`, 14:00 UTC) **falló el 26-sep**. Encaja con esto |
| **B3** | Último commit del motor en GitHub **no desplegado** en Railway (`T7` del doc 05): corría `5628097` con `78e537f` sin desplegar | Verificar hoy: el motor está en `80b61ef` y responde, pero conviene confirmar que Railway va al día |
| **B4** | **Respaldo semanal automático de los workflows de n8n** (`T8`) | **No está bloqueado:** la API key de n8n **ya existe** (vive en la configuración del MCP del proyecto). Con ella se bajaron los 45 workflows el 2026-09-27. Falta automatizarlo y versionarlo (ver F9) |
| **B5** | Estado compartido de n8n sin bloqueo (`R6`) | Solo si crece el volumen. Migrar a Postgres |

---

## 🟡 BLOQUE C · El recorrido de Byron del 26-sep. Lo que falta de los 25

> Los 25 encargos completos, con su contexto, están en `06-estado-y-continuacion.md`.
> **Hechos: 24 de 25.** Queda solo C2 (secuencias), que Byron pidió dejar para el final.

| # | Qué | Detalle |
|---|---|---|
| **C1 (R23)** | ✅ **2026-09-27 · `/marketing/resultados`**. Pauta de Meta y conversaciones por mes, leads por canal y cuánto avanzan, Instagram pieza por pieza, plan del mes contra lo publicado, competencia y 8 lecturas. Detalle en `04` entrada (9). · Original: **Marketing → Resultados, al nivel del CRM** | *"métele todos los juguetes, quiero poder gerenciar el marketing desde aquí."* Era `/reportes/post-pro`, un informe de piezas publicadas. Debería juntar: gasto y retorno de Meta Ads, piezas publicadas y su alcance, **leads atribuidos por canal** (el dato ya está en la lectura de Hoy: qué canal trae los que sí cierran) y el plan del mes contra lo ejecutado |
| **C2 (R5)** | **Secuencias de seguimiento** | ✅ 2026-09-28: se ven, se editan y se crean en Seguimientos (SQL 042). · Original: Byron pidió dejarlo **para el final**. Hoy existen `post_contacto`, `post_cotizacion` y `post_videollamada`. Hay que poder verlas, editarlas y crear nuevas desde el CRM |
| **C3 (R1)** | **La regla transversal, en las pantallas que faltan** | ✅ **CERRADA el 2026-09-27 (v3).** Ya está en **todas**: Hoy, Pipeline, Leads, Seguimientos, Agenda, Reportes, Admin Airbnb, Catálogo, Consulta de predio, Oportunidades, Valor del suelo, **Estudio ACM, Avalúos, Index 321 y Panel de Control**. Resultados de marketing la recibió el 2026-09-27 con 8 lecturas: **la regla ya está en todas las pantallas con datos**. Nació además el **Cruce de datos** (`/cruce`), donde las lecturas mandan con la data ya cargada. · Detalle de la v2: Las lecturas son **plegables y cerradas por defecto**, sin el aviso que no se entendía, **no repiten lo que ya está en pantalla** y cada una dice **con qué cruzarla**. Hechas también en **Consulta de predio, Oportunidades y Valor del suelo**. **Falta:** Estudio ACM, Avalúos, Index 321 y Panel de Control, más Resultados de marketing cuando se construya (C1). Detalle en `04`, entrada «2026-09-27 (6)». · Primera versión: Hecha en las 7 que faltaban: Pipeline, Leads, Seguimientos, Agenda, Reportes, Admin Airbnb y Catálogo 321 (`lib/lecturas.ts` + `components/Lecturas.tsx`, que ahora usa también Hoy). **Solo queda Resultados de marketing, y la recibe cuando se construya (es el C1).** De la prueba con datos reales salió además el bug del 200 % de ocupación de Airbnb, ya corregido |
| **C4 (R7)** | **Mapa en las pantallas que faltan** | ✅ **2026-09-27.** Oportunidades (contorno del lote elegido), Propiedades (predio, coordenadas o dirección, en ese orden de exactitud) y Estudio ACM (la zona, antes de encargar el estudio). Ruta nueva `/api/municipio/ubicar` + `components/MapaUbicable.tsx`; si no puede ubicar, lo dice y no pinta nada |
| **C5 (R12)** | **Avalúos, seguir puliendo** | Hechos el identificador catastral, los datos del informe, las tipologías, la guía de pesos y dos fallas de exactitud. ✅ PDF arreglado el 2026-09-27 (D1). **Falta:** revisar el informe completo con un caso real de punta a punta |
| **C6 (R19)** | **Exprimir el resto de capas del Municipio** | Ver D3 |

---

## 🟢 BLOQUE D · Los 9 pendientes numerados del `docs/06`

| # | Qué | Estado |
|---|---|---|
| **D1** | **PDF del Estudio de mercado (ACM) + gráficos** | ✅ **2026-09-27**: fuente Unicode, tablas, pie numerado y los 5 gráficos calculados (`lib/pdf-321.ts`, `lib/estudio-pdf.ts`); arreglado también el PDF de Avalúos. Detalle en `04` entrada (10). · Original:  Archivo: `src/components/mercado/EstudioPanel.tsx`, función `exportarPDF`. **Causa confirmada:** jsPDF con Helvetica estándar solo entiende WinAnsi, así que todo carácter tipográfico se rompe: *"casas de 3–5 dormitorios"* salió **"casas de 35 dormitorios"**; *"US$ 6.000–30.000"* salió **"US$/6/000 30/000"**. Arreglar: incrustar una fuente Unicode (o normalizar antes de escribir), renderizar el markdown de verdad (tablas con `jspdf-autotable`; hoy los `---` y los `\|` se imprimen literales) y poner cabecera, pie y número de página en **todas** las páginas. **Gráficos que pidió Byron, en orden:** brecha oferta–demanda (presupuesto de sus leads contra el ticket publicado), precio por m² por zona, tendencia, mezcla de la oferta y tabla de anuncios con enlace |
| **D2** | **Simulador de inversión por monto y parroquia** | ✅ 2026-09-28 `/mercado/inversion`. Falta arriendo medido (hoy 2-3 anuncios por zona). · Original: Distinto del de contenedores y del de factibilidad: se mete un monto y una parroquia y dice qué comprar, a qué precio, qué renta esperar y en cuántos años se repaga. Lee de `rentabilidadPorSector` del Index y del suelo del Municipio. **Ya hay con qué:** 12 zonas y ciudades con venta y arriendo medidos |
| **D3** | **Capas del Municipio identificadas y sin usar** | ✅ **2026-09-28: histórico del suelo 2017-2025** (5 rondas, 14.034 puntos) en Valor del suelo y en el Index (`04` entrada 2026-09-28 (2)). **Siguen sin usar:** inversión pública por parroquia, equipamientos, mancha urbana, banco de suelos. · Original: `Hosted/puntos_investigacion_2024_2025_p` = **5.827 puntos de precio real investigado por el Municipio**; las series `1_puntos_investig_2017…` a `4_puntos_investig_2022_2023` = **serie histórica de precios 2017-2025**. Con eso el Index tiene histórico propio y deja de depender de búsqueda web. Además: `ParroquiasDMQ_Inversion_2025` (inversión pública por parroquia), `equipamientos_pugs2024` (2.359), `mancha_urbana_a_2025`, `predio_banco_suelos`, `Predios_edificios_oportunidad_privados` |
| **D4** | **Remates judiciales** | ABIERTO. `remates.funcionjudicial.gob.ec` responde 200 y **es sitio oficial del Estado**, así que no aplica la prohibición de raspar portales. Falta hallar su API: es una SPA, hay que abrirla con el navegador integrado (`preview_start`) y leer `read_network_requests`. Con `curl` no se descubre nada |
| **D5** | **WhatsApp Business Calling de Meta** (número 593963970078) | ABIERTO desde el 20-sep, sin avance. Ojo: las llamadas salientes por WhatsApp **no se permiten desde números +1**, así que haría falta un sender con número ecuatoriano |
| **D6** | **Airbnb IA y datos reales en Obras** | ABIERTO desde el 20-sep. Ver E1: el problema es que las tablas están vacías |
| **D7** | **Desarrollo inmobiliario** | ✅ **2026-09-27**, `/municipio/factibilidad`. *Queda abierto:* conectar el resultado con el método residual del avalúo |
| **D8** | Precios de arriendo de las zonas del Index | ✅ 2026-09-27 |
| **D9** | Mudanza de la documentación a `crm-321` | ✅ 2026-09-26 |

---

## 🔵 BLOQUE E · Datos. El sistema está construido y vacío

> Al revisar Operación el 2026-09-27 salió el hallazgo de fondo: **el código funciona, lo que no hay
> es con qué calcular.** Los paneles muestran ceros y parecen rotos. Ya se les puso un aviso que lo
> explica (`components/EstadoDatos.tsx`), pero el aviso no reemplaza al dato.

| # | Tabla | Filas | Qué queda inservible mientras esté vacía |
|---|---|---|---|
| **E1** | `obra_tareas`, `obra_hitos_pago`, `obra_personal`, `obra_compras`, `obra_nomina`, `obra_asistencia`, `obra_entregas`, `obra_proveedores`, `obra_checklists` | **0** | Avance real, fecha proyectada de término, alertas de atraso, «por cobrar», nómina y costo final proyectado. Hay 3 obras y 42 fases cargadas |
| **E2** | `properties` | **1** | El Index, los comparables y el ACM dependen de fuentes externas mientras no haya inventario propio |
| **E3** | `catalogo_321` | **2** | Pendiente viejo: «cargar más productos al catálogo» |
| **E4** | `propiedades_admin` / `reservas` | 1 / 3 | Admin Airbnb no tiene con qué mostrar su potencial |
| **E7** | ✅ **2026-09-27:** eran bloqueos (Byron); marcadas como bloqueo y la sincronización ya distingue bloqueo de reserva. · **Las 3 reservas de LP 103 están solapadas** (21-jun→24-mar y 21-mar→24-mar sobre la misma propiedad) | 30 noches | Es lo que hacía que la ocupación saliera en 200 %. El cálculo ya está corregido y la pantalla avisa, pero **mientras no se depuren, la ocupación y los ingresos de Admin Airbnb no se pueden leer**. Hay que decidir si son duplicados o bloqueos de calendario cargados como reserva |
| **E5** | Ocupación y tarifa de **Puerto Ayora** | sin dato | Es la única de las 19 ciudades turísticas que no trajo cifra con fuente. **No se rellenó a mano.** Reintentar |
| **E6** | Venta $/m² de **Manta** y **Galápagos** en el Index | sin dato |
| **E8** | ✅ 2026-09-28: Conocoto, Calderón y Samborondón con enlace; Valle de los Chillos queda con dato 2023. · **4 zonas del Index sin fuente verificable:** Valle de los Chillos, Conocoto, Calderón y Samborondón conservan la fuente vieja («investigación web», sin enlace) porque la medición del 27-sep no devolvió precio | 4 zonas | Salen marcadas y no se usan para concluir. Reintentar: ~$0,05 por zona |
| **E9** | **Quito Centro se mide con 8 anuncios** (rango $333–499): es un indicio, no una medición, y por eso encabezaba mal la rentabilidad | 8 anuncios | Buscar una fuente con más respaldo, o dejarla marcada |
| **E10** | ✅ **2026-09-28:** 113 de 201 leads atribuidos a su anuncio, `/api/webhook` los acepta y Resultados muestra el costo exacto por anuncio. Agente actualizado el mismo día (aprobado por Byron). · ✅ **2026-09-27 (parcial):** columnas `anuncio_id`/`anuncio_at` en leads y catálogo de anuncios; falta llenarlas desde el agente al crear el lead. · **Los leads no registran de qué campaña vienen.** El sesgo se detecta hoy por el presupuesto repetido: funciona, pero es indirecto | — | Un campo de campaña en el lead haría la depuración exacta en vez de inferida | Quedaron incompletas en la carga del 27-sep. Reintentar (~$0,10) |

---

## 🟣 BLOQUE G · Nuevo del 2026-09-27

| # | Qué | Estado |
|---|---|---|
| **G1** | **Precios de las unidades container al mercado.** La investigación (entrada (11)) mostró que la lista vieja del simulador está bajo el costo puesto en Ecuador (arancel 25 %, flete, ISD) | 🗣️ Byron no tiene cotización FOB ni m² reales. Cuando los tenga, se calcula costo y margen por modelo |
| **G2** | **Confirmar los 55 anuncios** en Marketing → Anuncios (producto y precio) | Byron o quien maneje la pauta |
| **G3** | **Ingreso de hogares oficial** (INEC) leído sin IA | ✅ 2026-09-28: $870/mes, `scripts/inec_ingreso_hogares.py`, repetir cada junio y diciembre |
| **G4** | Pasar al CRM las otras hojas que usa el agente | ✅ 2026-09-28: CAE completo. **Falta:** SQL 042 para insumos y maquinaria CAMICON; inventario/portafolio/administración siguen en la hoja |
| **G5** | **Traer todo de Meta** | ✅ 2026-09-27: audiencia, pauta por región y por edad/género, historial diario (SQL 041). **Falta:** formularios de leads de Meta (piden renovar el token con `pages_manage_ads` y `leads_retrieval`) |
| **G6** | Supabase plan Pro ($25/mes) cuando el CRM se venda a otras inmobiliarias | 🗣️ decisión de Byron |
| **G7** | **Depurar el Catálogo 321**: «Suite Cabina 1» ($10.000) y «dISENIO» sin precio oficial; 5 unidades viejas del simulador bajo costo | 🗣️ Byron decide; ver orden de ataque |
| **G8** | **Formularios de leads de Meta** al CRM | Requiere renovar el token de Meta con `pages_manage_ads` y `leads_retrieval` (Byron, 5 min) |
| **G9** | Los 17 leads «sin clasificar» dijeron poco; revisarlos a mano o esperar a que escriban | Bajo |

## ⚪ BLOQUE F · Calidad y orden

| # | Qué |
|---|---|
| **F1** | La lista oficial (hoja migrada al CRM) trae «15 m² Cabina Suite Inteligente» a **$16.000**; la ficha «Suite Cabina 1» sigue en $10.000 y **el agente no la ofrece** hasta que alguien fije su precio en el Catálogo. · 🗣️ **Confirmar el precio de la Suite Cabina:** el CRM dice **$10.000** y un post dice **$16.000** (`T12`). Byron decide cuál es y se corrige la ficha |
| **F2** | ✅ 2026-09-28: costo CAMICON $453,26/m² derivado de 90 rubros emparejados exactos; el formulario ya no trae números inventados. **Falta:** una prueba con un lote y un ritmo de venta reales de Byron. · **Rehacer la prueba de Factibilidad con datos reales.** La del 27-sep usó tres inputs inventados por Claude —costo de construcción $650/m², unidad de 70 m² y ritmo de 1,5/mes— y se presentó como prueba real. Byron lo detectó. **Hay que derivar el costo de construcción de la base CAMICON** (`catalogo_rubros`, 540 rubros con `costo_directo` y `unidad`) o de un proyecto real de 321, y volver a probar |
| **F3** | **Registrar cada interacción del bot** (canal, cliente, mensaje, respuesta, fecha) en Postgres (`T4`). Hoy solo queda en el historial de n8n, que se purga. Es la base para medir leads por canal |
| **F4** | Eliminar el servicio Railway `webhook-321inmo` (`T5`) y apagar `Agente Social 321 - FB & IG V2.0` (`T6`), activo pero sin eventos |
| **F5** | Borrar el avatar viejo «Byron» (`c642740d-…`) desde la web de Higgsfield (`T13`). El CLI no tiene comando para borrarlo |
| **F6** | ✅ **2026-09-27:** cada 10 min (por el Disk IO de Supabase). · Evaluar bajar la frecuencia de `Publicar Programadas` y `Seguimiento Automático`, cada 2 min, ~700 ejecuciones/día (`T9`) |
| **F7** | Revisar el tono de la IA: empezaba con «¡Por supuesto!» y «¡Claro!», que el prompt intenta evitar (`T10`) |
| **F8** | Unificar las 3 fuentes de leads (CRM, Google Sheets, Chatwoot). `source` `'meta_ads'` y `'proppit'` **no existen en el enum** `lead_source` |
| **F9** | Exportar a `listapro/n8n/workflows/` los workflows de ventas y los prospectores, que no están versionados |
| **F10** | Variables duplicadas: `META_IG_USER_ID` y `META_INSTAGRAM_USER_ID` |
| **F11** | Consolidar los **dos Supabase** en uno (CRM `ouvbfijqyzhqnbsddbxr` y Emprendimientum `bkbjbjirrsxbesvywmjd`) |
| **F12** | ✅ **2026-09-27:** consolidado, un solo `CLAUDE.md` que apunta al CRM y lo viejo archivado. · 🗣️ **La carpeta `SISTEMA INMO` tiene su propio `CLAUDE.md`, `CHECKPOINT.md` y `BITACORA.docx` de abril/mayo**, que compiten con esta documentación. Byron decide si se retiran o se mantienen. Se preguntó el 26-sep y quedó sin responder |
| **F13** | Rehacer la medición de las ciudades turísticas **una segunda vez** para que la mediana tenga rango. Con una sola medición el número no tiene dispersión. Cuesta ~$0,95 las 19, o ~$0,05 por ciudad |

---

## 📌 Lo que NO hay que volver a preguntar ni proponer

- Byron **sí** emite avalúos. El foco es la precisión, no los descargos.
- **Nada de raspar portales inmobiliarios.** Plusvalía, Properati, Mitula, Remax, eXp/Tokko y OMNI MLS
  están descartados de forma definitiva. **La API de Wasi / ACBIR Guayas tampoco fue aprobada.**
- Solo **fuentes oficiales abiertas + búsqueda con citas + datos propios**. Todo número con fuente.
- El **IRM no se puede descargar**: tiene captcha. Se entrega el enlace con los identificadores copiables.
- **Cargotectura = contenedores habitables y construcción modular**, nunca contenedores de carga usados.
- El simulador de ROI **es solo para contenedores**; si hace falta otro, se crea uno nuevo.
- **No renombrar `bcujano/postpro-321`:** Railway despliega el motor desde ese repo.
- Costo cero al máximo, y decir el costo antes de proponer.

## Marketing · Diseño vectorial (2026-10-05)
Hecho: generador de piezas vectoriales en Marketing, usado desde Academy (`docs/16-diseno-vectorial.md`). Falta: que el motor de contenido IA (Marketing → Contenido, y `postpro-321`) consuma `promptDiseno()`; guardar las piezas generadas en el CRM; carrusel; marca predefinida de 321/INMO.

## Pendientes · Ebooks (2026-10-21, dejados para más adelante por Byron)
- Primer libro real a Hotmart (probar el emparejamiento automático) y primera prueba de escritura con su voz.
- Crear con IA las primeras mini-apps en Ebooks → Regalos (calculadora, checklist, quiz) y agregarlas al libro.
- Regalos con código único por comprador y entregados por Hotmart; EPUB y requisitos de KDP; rotar el secreto de Hotmart expuesto.
- Cargar los 7 recursos de botones que necesitan audio o contenido de Byron (Seguimientos → Recursos de los botones).

## Pendientes · Anuncios Meta a WhatsApp y selector de cuenta publicitaria (2026-10-22, pedido por Byron, NO ejecutado)
Plan y conocimiento: [`27-anuncios-meta-plan.md`](27-anuncios-meta-plan.md). Cuenta de esta campaña: **Le Paysage Properties `459024445362530`**; IG @tresdosuno.inmo `17841445688986577` (vinculado y verificado el 2026-10-22); página «321 Negocios Inmobiliario» `108060001396487`.
1. **Selector de cuenta publicitaria en el CRM (Byron: «debo poder elegir la cuenta publicitaria a revisar o trabajar»; todas las secciones deben verlo).** Hoy todo lee una sola cuenta fija de una variable de entorno, `META_AD_ACCOUNT_ID`, en: `api/cron/vigia`, `api/adsboom/metricas`, `api/post-pro/ads`, `api/ads-manager`, `api/marketing/resultados`, `lib/meta-diario.ts`, `lib/agente/herramientas.ts`, `lib/anuncios.ts`. Hacer: (a) lista de cuentas que el token puede ver, leída de Meta desde el servidor; (b) cuenta activa guardada por empresa y por usuario (nunca en el navegador con la llave pública; regla multiempresa: `clienteDe(auth)`); (c) que Anuncios, Resultados, AdsBoom, Administrador y Cruce lean la cuenta activa y la muestren arriba; (d) la variable queda solo como cuenta por defecto; (e) lo que se cruza con leads (`anuncio_id`) no mezcla cuentas; (f) glosario `<Ayuda>` y `<Lecturas>` (reglas A y B). Dueño: Claude, tras el «dale» de Byron al diseño.
2. **Guardar `ctwa_clid` por conversación** (viene en el `referral` del webhook de WhatsApp) y mapear etapas del CRM a eventos de Conversions API para mensajería (`QualifiedLead`, `Purchase`), sin duplicar. Revisar Chatwoot, n8n `Meta Referral Capture` y el CRM. Dueño: Claude.
3. **Textos y estructura de la campaña** (Split, administración Airbnb, cabinas; luego terreno y turismo): mostrar a Byron, esperar «dale», crear **en pausa** en Le Paysage, Byron sube creativos y activa. Dueño: Claude/Byron.
4. Verificar en pantalla que Le Paysage no imponga la categoría especial de vivienda y que el WhatsApp de ventas esté vinculado a la página 321 (Byron dijo que sí; no es verificable por API desde aquí).

## Pendientes · Seguimiento y operación (2026-10-21)
Lista completa con dueño en `HANDOFF.md` §0.12. Resumen: revisar los 12 textos nuevos (turismo/aporte/venta, aprobados por Meta pero sin supervisión previa de Byron) · atender a los 5 prioritarios · cargar los 7 recursos de botones · mañana revisar informe de las 8:00 y oleada de las 9:00 · comprobar en pantalla el refresco en vivo · ListaPro en Avalúo/Resultados · INEC ESED (decidir fuente) · MP4 de animaciones.
