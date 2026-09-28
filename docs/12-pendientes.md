# 12 · PENDIENTES — la lista única

> **Este es el documento que manda.** Todo lo que está abierto en el sistema 321 INMO, desde el
> inicio del proyecto hasta el 2026-09-27, en un solo sitio y en orden de ataque.
>
> Antes existían cuatro listas distintas —`05-riesgos-y-pendientes.md`, la lista P0/P1/P2 del
> `08-mapa-del-sistema/00-LEEME.md`, los 9 pendientes numerados del `06` y los 25 encargos del
> recorrido de Byron— y era imposible saber qué quedaba de verdad. **Aquí están fusionadas.**
> Al cerrar algo: marcarlo ✅ con la fecha aquí, y registrar el cambio en `04-registro-cambios.md`.

**Última revisión:** 2026-09-27 (tarde, Resultados de marketing) · CRM en `bcujano/crm-321`, rama `main`,
última etiqueta `D1-pdf-acm-2026-09-27`.

---

## ▶ ARRANQUE DE SESIÓN · lee esto y ya sabes dónde estamos

**Estado al cerrar el 2026-09-27 (tarde):** CRM en `bcujano/crm-321`, rama `main`, todo desplegado en
Vercel y verificado en producción. **Árbol de git limpio. No hay SQL pendiente.**
Última etiqueta: **`datos-limpios-agente-2026-09-27`** (entradas (9) a (11) del `04`). **Leer la (11) antes de tocar leads, precios o el agente.**

### Lo primero, en 30 segundos
1. **Este documento manda.** El orden de ataque está abajo; no se pregunta qué hacer.
2. **Lee `04-registro-cambios.md`, las 5 entradas del 2026-09-27** (la (4) a la (8)): son de esta
   jornada y explican por qué el sistema está como está.
3. **Las 4 reglas de producto están en el `CLAUDE.md` del CRM** y no se negocian: icono de ayuda en
   todo término, bloque de lecturas en toda pantalla con datos, ningún número escrito por una IA, y
   lenguaje de usuario y no de desarrollador.
4. **Verifica producción en 5 líneas antes de construir** (CRM, motor, voz, n8n, endpoints). El
   procedimiento está en `02-runbook-operacion.md` y el truco del token en `10-sesion-2026-09-20.md` §5.

### Lo que se hizo el 2026-09-27 y NO hay que rehacer
| Hecho | Dónde quedó |
|---|---|
| **Bloque A de seguridad, la parte que no dependía de Byron** | `04` entrada (4) · cerrados A4, A5, A8-redes y A9 |
| **Regla R1 (todo resultado se interpreta solo) en 15 pantallas** | `lib/lecturas.ts`, `lecturas-municipio.ts`, `lecturas-mercado.ts` + `components/Lecturas.tsx` |
| **R7: mapa en Oportunidades, Propiedades y Estudio ACM** | `/api/municipio/ubicar` + `components/MapaUbicable.tsx` |
| **Cruce de datos 321** (`/cruce`), 6 cruces con fórmula y criterio | `lib/cruces.ts` + `/api/cruce` |
| **Glosario y criterios** (`/glosario`) | `lib/glosario.ts` (+14 términos) y 14 criterios con su fuente |
| **Demanda depurada por familia de producto** | `lib/demanda.ts` |
| **Precios del Index con fuente verificable** | `/api/index-mercado`, parte `sectores` |
| **Marketing → Resultados** (`/marketing/resultados`): pauta de Meta, Instagram, leads por canal, plan del mes y competencia | `lib/marketing-resultados.ts` · `04` entrada (9) |
| **Bugs corregidos:** Airbnb decía 200 % de ocupación · el cotizador por WhatsApp devolvía 500 siempre · el Pipeline tenía 16 px horizontales contra 6 verticales | `04` entradas (5) a (8) |

### Reglas nuevas del 2026-09-27 (tarde)
- **Leads:** una sola clasificación (`lib/clasificacion.ts`). **Precios:** una sola lista, el Catálogo 321
  (la hoja de Google ya no es fuente). **Números:** `lib/fuente-dato.ts` (dato 321 → mercado con enlace → sin dato).
- **Supabase `crm-321` está en plan gratis con Disk IO limitado:** escribir en lote, nunca fila por fila.

### Las 3 cosas que hay que saber antes de tocar datos
1. **Los leads del CRM vienen de una campaña de suites container de $23.000**, y 34 de 78 traen ese
   valor exacto. Nunca se saca «el cliente típico» promediando toda la cartera: se usa
   `perfilDemanda()` de `lib/demanda.ts`, que separa por familia de producto.
2. **Un precio de zona con menos de 30 anuncios es un indicio, no una medición.** Sale en gris y no
   encabeza rankings. Quito Centro tiene 8.
3. **Nada de raspar portales** (decisión cerrada de Byron), pero **sí se puede leer el índice de
   precios que Plusvalía y Properati publican**. La consulta de precios ya los pide primero.

### Orden de ataque de la próxima sesión
1. **Bloque A, lo que sigue abierto:** A11 (con Byron mirando: toca el agente de WhatsApp en vivo), A13
   (falta el App Secret de la app de WhatsApp) y A14 (prueba real de punta a punta, manda un WhatsApp).
   A1/A2/A3/A6/A7/A10 esperan a Byron.
2. ~~C1 (R23) · Marketing → Resultados~~ ✅ 2026-09-27.
3. ~~D1 · el PDF del Estudio ACM~~ ✅ 2026-09-27 (y el de Avalúos, con el mismo defecto).
4. **D3 · las capas del Municipio sin usar** (5.827 puntos de precio investigado y la serie 2017-2025):
   es lo que le daría al Index histórico propio y lo sacaría de depender de búsqueda web.
5. **E8 y E9** · volver a medir las 4 zonas sin fuente y buscar respaldo para Quito Centro (~$0,25).
6. **D2 · simulador por monto y parroquia**, que ahora se apoya en el Cruce de datos.
7. **C2 (R5) · Secuencias de seguimiento**: Byron pidió dejarlo para el final.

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
| **A6** | **Portal del propietario** sin validar `token_publico_activo`; **bases de Railway expuestas por TCP**; servicio `webhook-321inmo` con secretos vivos | Datos de huéspedes y códigos de acceso | ✅ el portal **ya validaba** el token, y `/api/chatwoot` ya exige sesión. **Queda:** 🗣️ quitar los **4 proxies TCP** (Redis `shortline…:47358`, Valkey `shuttle…:17800`, Postgres-Kb8O `maglev…:40312`, Postgres `metro…:54976`) y 🗣️ borrar el servicio muerto `webhook-321inmo`. Ver el detalle abajo |
| **A7** | **Railway sin 2FA** (`R5` del doc 05). Ahí vive n8n, Chatwoot y el motor | Una cuenta comprometida es todo el sistema | 🗣️ **Byron lo dejó pendiente el 2026-09-27.** 2 minutos en railway.com → Account → Security |
| **A8** | El webhook de Meta **no valida la firma** `X-Hub-Signature-256` (`R3` del doc 05) | Eventos falsos y gasto de OpenAI | ✅ **2026-09-27 para `/meta-social`**: ruta `POST /api/meta/firma` del CRM + 3 nodos en `Webhooks Redes`, probado con firma buena, mala y ausente. **Queda `/meta-referral`** → A13 |
| **A9** | **Restringir la clave de Google Maps** a `https://crm.321archlab.com/*` y solo a Maps JavaScript API | Es pública por diseño; la restricción es lo único que la protege | ✅ **2026-09-27, hecho por Byron** en la consola de Google |

### Lo que el barrido del 2026-09-27 añadió al Bloque A

| # | Qué | Estado |
|---|---|---|
| **A10** | 🗣️ **Rotar el token de Chatwoot.** Estaba en texto plano dentro de un nodo Code de `Seguimiento V5.2` (inactivo). Es el token vivo de la cuenta 1, el mismo que usa el CRM | Retirado del nodo el 2026-09-27. **Falta rotarlo** en Chatwoot → perfil → Access Token, y actualizar la variable `CHATWOOT_API_TOKEN` en Vercel y la credencial `Chatwoot 321 Inmo API` de n8n |
| **A11** | **`/webhook/chatwoot-inmobiliaria` sin autenticación** (iAgente 321 INMO V2). Cualquiera puede inyectar conversaciones falsas y hacer gastar OpenAI | ABIERTO. **Chatwoot no permite cabeceras propias en sus webhooks**, así que la salida es una **ruta impredecible**: cambiar el `path` del webhook a uno con un token largo y actualizar la URL en Chatwoot. Toca el agente de WhatsApp en vivo, así que se hace con Byron mirando |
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
| **B1** | **Saldo de Twilio en $25,51** (estaba en $34,60 el 19-sep) | 🗣️ **Recargar.** Una suspensión por saldo ya borró la troncal SIP una vez y dejó las llamadas rotas semanas. Si Retell cae, esto es lo primero que hay que mirar |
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
| **C2 (R5)** | **Secuencias de seguimiento** | Byron pidió dejarlo **para el final**. Hoy existen `post_contacto`, `post_cotizacion` y `post_videollamada`. Hay que poder verlas, editarlas y crear nuevas desde el CRM |
| **C3 (R1)** | **La regla transversal, en las pantallas que faltan** | ✅ **CERRADA el 2026-09-27 (v3).** Ya está en **todas**: Hoy, Pipeline, Leads, Seguimientos, Agenda, Reportes, Admin Airbnb, Catálogo, Consulta de predio, Oportunidades, Valor del suelo, **Estudio ACM, Avalúos, Index 321 y Panel de Control**. Resultados de marketing la recibió el 2026-09-27 con 8 lecturas: **la regla ya está en todas las pantallas con datos**. Nació además el **Cruce de datos** (`/cruce`), donde las lecturas mandan con la data ya cargada. · Detalle de la v2: Las lecturas son **plegables y cerradas por defecto**, sin el aviso que no se entendía, **no repiten lo que ya está en pantalla** y cada una dice **con qué cruzarla**. Hechas también en **Consulta de predio, Oportunidades y Valor del suelo**. **Falta:** Estudio ACM, Avalúos, Index 321 y Panel de Control, más Resultados de marketing cuando se construya (C1). Detalle en `04`, entrada «2026-09-27 (6)». · Primera versión: Hecha en las 7 que faltaban: Pipeline, Leads, Seguimientos, Agenda, Reportes, Admin Airbnb y Catálogo 321 (`lib/lecturas.ts` + `components/Lecturas.tsx`, que ahora usa también Hoy). **Solo queda Resultados de marketing, y la recibe cuando se construya (es el C1).** De la prueba con datos reales salió además el bug del 200 % de ocupación de Airbnb, ya corregido |
| **C4 (R7)** | **Mapa en las pantallas que faltan** | ✅ **2026-09-27.** Oportunidades (contorno del lote elegido), Propiedades (predio, coordenadas o dirección, en ese orden de exactitud) y Estudio ACM (la zona, antes de encargar el estudio). Ruta nueva `/api/municipio/ubicar` + `components/MapaUbicable.tsx`; si no puede ubicar, lo dice y no pinta nada |
| **C5 (R12)** | **Avalúos, seguir puliendo** | Hechos el identificador catastral, los datos del informe, las tipologías, la guía de pesos y dos fallas de exactitud. ✅ PDF arreglado el 2026-09-27 (D1). **Falta:** revisar el informe completo con un caso real de punta a punta |
| **C6 (R19)** | **Exprimir el resto de capas del Municipio** | Ver D3 |

---

## 🟢 BLOQUE D · Los 9 pendientes numerados del `docs/06`

| # | Qué | Estado |
|---|---|---|
| **D1** | **PDF del Estudio de mercado (ACM) + gráficos** | ✅ **2026-09-27**: fuente Unicode, tablas, pie numerado y los 5 gráficos calculados (`lib/pdf-321.ts`, `lib/estudio-pdf.ts`); arreglado también el PDF de Avalúos. Detalle en `04` entrada (10). · Original:  Archivo: `src/components/mercado/EstudioPanel.tsx`, función `exportarPDF`. **Causa confirmada:** jsPDF con Helvetica estándar solo entiende WinAnsi, así que todo carácter tipográfico se rompe: *"casas de 3–5 dormitorios"* salió **"casas de 35 dormitorios"**; *"US$ 6.000–30.000"* salió **"US$/6/000 30/000"**. Arreglar: incrustar una fuente Unicode (o normalizar antes de escribir), renderizar el markdown de verdad (tablas con `jspdf-autotable`; hoy los `---` y los `\|` se imprimen literales) y poner cabecera, pie y número de página en **todas** las páginas. **Gráficos que pidió Byron, en orden:** brecha oferta–demanda (presupuesto de sus leads contra el ticket publicado), precio por m² por zona, tendencia, mezcla de la oferta y tabla de anuncios con enlace |
| **D2** | **Simulador de inversión por monto y parroquia** | ABIERTO. Distinto del de contenedores y del de factibilidad: se mete un monto y una parroquia y dice qué comprar, a qué precio, qué renta esperar y en cuántos años se repaga. Lee de `rentabilidadPorSector` del Index y del suelo del Municipio. **Ya hay con qué:** 12 zonas y ciudades con venta y arriendo medidos |
| **D3** | **Capas del Municipio identificadas y sin usar** | ABIERTO, y es la mejor materia prima que queda. `Hosted/puntos_investigacion_2024_2025_p` = **5.827 puntos de precio real investigado por el Municipio**; las series `1_puntos_investig_2017…` a `4_puntos_investig_2022_2023` = **serie histórica de precios 2017-2025**. Con eso el Index tiene histórico propio y deja de depender de búsqueda web. Además: `ParroquiasDMQ_Inversion_2025` (inversión pública por parroquia), `equipamientos_pugs2024` (2.359), `mancha_urbana_a_2025`, `predio_banco_suelos`, `Predios_edificios_oportunidad_privados` |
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
| **E8** | **4 zonas del Index sin fuente verificable:** Valle de los Chillos, Conocoto, Calderón y Samborondón conservan la fuente vieja («investigación web», sin enlace) porque la medición del 27-sep no devolvió precio | 4 zonas | Salen marcadas y no se usan para concluir. Reintentar: ~$0,05 por zona |
| **E9** | **Quito Centro se mide con 8 anuncios** (rango $333–499): es un indicio, no una medición, y por eso encabezaba mal la rentabilidad | 8 anuncios | Buscar una fuente con más respaldo, o dejarla marcada |
| **E10** | ✅ **2026-09-27 (parcial):** columnas `anuncio_id`/`anuncio_at` en leads y catálogo de anuncios; falta llenarlas desde el agente al crear el lead. · **Los leads no registran de qué campaña vienen.** El sesgo se detecta hoy por el presupuesto repetido: funciona, pero es indirecto | — | Un campo de campaña en el lead haría la depuración exacta en vez de inferida | Quedaron incompletas en la carga del 27-sep. Reintentar (~$0,10) |

---

## 🟣 BLOQUE G · Nuevo del 2026-09-27

| # | Qué | Estado |
|---|---|---|
| **G1** | **Precios de las unidades container al mercado.** La investigación (entrada (11)) mostró que la lista vieja del simulador está bajo el costo puesto en Ecuador (arancel 25 %, flete, ISD) | 🗣️ Byron no tiene cotización FOB ni m² reales. Cuando los tenga, se calcula costo y margen por modelo |
| **G2** | **Confirmar los 55 anuncios** en Marketing → Anuncios (producto y precio) | Byron o quien maneje la pauta |
| **G3** | **Ingreso de hogares oficial** (INEC) leído sin IA, para cubrir el hueco de demanda de vivienda | Abierto |
| **G4** | Pasar al CRM las otras hojas que usa el agente (honorarios, aranceles, insumos, maquinaria, inventario) | Abierto |
| **G5** | **Traer todo de Meta** | ✅ 2026-09-27: audiencia, pauta por región y por edad/género, historial diario (SQL 041). **Falta:** formularios de leads de Meta (piden renovar el token con `pages_manage_ads` y `leads_retrieval`) |
| **G6** | Supabase plan Pro ($25/mes) cuando el CRM se venda a otras inmobiliarias | 🗣️ decisión de Byron |

## ⚪ BLOQUE F · Calidad y orden

| # | Qué |
|---|---|
| **F1** | La lista oficial (hoja migrada al CRM) trae «15 m² Cabina Suite Inteligente» a **$16.000**; la ficha «Suite Cabina 1» sigue en $10.000 y **el agente no la ofrece** hasta que alguien fije su precio en el Catálogo. · 🗣️ **Confirmar el precio de la Suite Cabina:** el CRM dice **$10.000** y un post dice **$16.000** (`T12`). Byron decide cuál es y se corrige la ficha |
| **F2** | **Rehacer la prueba de Factibilidad con datos reales.** La del 27-sep usó tres inputs inventados por Claude —costo de construcción $650/m², unidad de 70 m² y ritmo de 1,5/mes— y se presentó como prueba real. Byron lo detectó. **Hay que derivar el costo de construcción de la base CAMICON** (`catalogo_rubros`, 540 rubros con `costo_directo` y `unidad`) o de un proyecto real de 321, y volver a probar |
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
