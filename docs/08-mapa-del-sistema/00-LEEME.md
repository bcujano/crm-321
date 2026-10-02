# 08 · Mapa del sistema 321 INMO (fuente de verdad)

> **Toda sesión de Claude lee este archivo antes de hacer nada.** Aquí está cómo funciona el sistema de principio a fin.
> Si algo no aparece: **búscalo tú** (código, n8n por MCP, Supabase OpenAPI, `railway`/`vercel` CLI) y agrégalo aquí.
> **Nunca le preguntes a Byron "¿qué tenemos?" ni "¿dónde está?".** Solo se le preguntan decisiones de negocio.
>
> Auditoría completa hecha el 2026-09-19, en solo lectura, con 5 auditores. Sin secretos: solo nombres de variables.

## Índice
| Archivo | Qué cubre |
|---|---|
| [01-ventas-leads-seguimientos-voz.md](01-ventas-leads-seguimientos-voz.md) | Auth y roles, leads, pipeline, secuencias de seguimiento, citas, dashboard, reportes, **Retell + Twilio (llamadas IA)**, Chatwoot/WhatsApp de ventas, rutas API |
| [02-operaciones-obras-airbnb-catalogo.md](02-operaciones-obras-airbnb-catalogo.md) | Obras (+ portal del cliente), base de precios CAMICON, cotización, calculadora ROI, Catálogo 321, Propiedades, **Admin Airbnb** (+ portal del propietario), exportaciones, checklists |
| [03-marketing-ia-motor-publicidad.md](03-marketing-ia-motor-publicidad.md) | Marketing iA (Planificación estratégica, Contenido IA, Estudio manual, Publicidad iA/AdsBoom), motor `postpro-321` (Python), skills, Higgsfield, publicador, Meta Graph y Ads |
| [04-datos-infraestructura-n8n.md](04-datos-infraestructura-n8n.md) | Las 52 tablas de Supabase con columnas y filas, migraciones, buckets, **los 26 workflows de n8n**, los 9 servicios de Railway, Vercel (variables y crons), dominios y diagrama de arquitectura |
| [../13-academy.md](../13-academy.md) | **Academy (AiUDA Academy)**: línea educativa independiente dentro del CRM: cursos con landing, pagos PayPhone, pipeline, usuarios y agente propios |
| [05-repos-hermanos-laundry-vip.md](05-repos-hermanos-laundry-vip.md) | laundry-vip (whitelist de WhatsApp, agente interno, resumen diario, freno contra respuestas inventadas), cotizador-321, ia-321, cargotectura, adsboom, _realtor_pkg |
| [06-esquema-supabase.txt](06-esquema-supabase.txt) | Esquema crudo: cada tabla con sus columnas y tipos |
| [../11-sesion-2026-09-26.md](../11-sesion-2026-09-26.md) | **Por qué** de la sesión del 20 al 26 de septiembre: Municipio, navegación nueva, Index reconstruido, bugs encontrados y decisiones cerradas |
| [../10-sesion-2026-09-20.md](../10-sesion-2026-09-20.md) | **Por qué** de cada decisión de la sesión del 19-20 de septiembre (voz reparada, mercado, obras, prospección) |
| [../09-marco-legal-avaluos.md](../09-marco-legal-avaluos.md) | Marco legal ecuatoriano de avalúos, corretaje y LOPDP, con 21 fuentes |

## El sistema en una página
- **CRM** `C:\dev\crm-321`: Next.js 16 en Vercel (`crm.321archlab.com`, alias `crm-321.vercel.app`). Supabase Auth + tabla
  `agents` (roles `superadmin`, `admin`, `agent`; el `agent` solo ve sus leads). Módulos: Dashboard, Pipeline, Leads,
  Seguimientos, Citas, Propiedades, Base de precios, Catálogo 321, Obras, Admin Airbnb, Marketing iA, Reportes, Configuración, Admin.
  - **Despliegue:** `npx vercel --prod --yes` desde `C:\dev\crm-321`. Los commits NO están en GitHub (`main` local va adelante de `origin`).
- **Supabase CRM** `ouvbfijqyzhqnbsddbxr`: 52 tablas y ~2.360 filas (198 leads). Hay un **segundo Supabase, "Emprendimientum"**
  (`bkbjbjirrsxbesvywmjd`), con la memoria de chat del agente de WhatsApp y `meta_referrals`.
- **Motor** `listapro/` → Railway `postpro-321` (`postpro.321archlab.com`). Se despliega con push a `main` de `bcujano/postpro-321`.
  - Solo el router `/api/motor/*` es vigente; el resto de `main.py` es legacy.
  - **Ojo:** la CLI de `railway` en `listapro` está vinculada a `webhook-321inmo`. Usar siempre `-s postpro-321`.
- **n8n** `primary-production-ed243.up.railway.app`: 26 workflows (321 INMO, Laundry VIP, Emprendimientum). Hacen el trabajo
  periódico de ventas (Seguimiento V6 cada 2 min, recordatorios de 24 h), el agente de WhatsApp (iAgente 321 INMO V2 vía
  Chatwoot), el bot de redes, el publicador, el Director de marketing y los prospectores.
- **Voz: Retell + Twilio** (integrados en el CRM, no en n8n). **Reparada el 2026-09-20:** la suspensión de Twilio había
  borrado la troncal SIP; se recreó `retell321-a56569.pstn.twilio.com` (`TKd688831f...`) y el número quedó importado en Retell.
  Las llamadas salen con `createPhoneCall`, no con TwiML. Detalle en `docs/10-sesion-2026-09-20.md` §1.
  - **Saliente:** botón "Llamar con IA" en `leads/[id]` → `/api/retell/call`. Los números +593 salen por Twilio → SIP → Retell; el resto, directo por Retell.
  - **Entrante:** Twilio **+1 858 298 3992** → `/api/retell/inbound` → agente de Retell de entrada.
  - **Al terminar:** `/api/retell/webhook` guarda la transcripción, la grabación y el resumen en `lead_activities`/`notas`, mueve `nuevo → contactado` y activa `post_contacto`.
  - **Agenda:** `/api/retell/schedule` consulta Google Calendar y crea la `cita`.
  - **WhatsApp (verificado 2026-09-19):** el +1 858 298 3992 también es *sender* de WhatsApp en Twilio con voz habilitada.
    Una llamada de WhatsApp a ese número entra por la misma `voice_url` → `/api/retell/inbound` → Retell "RECEPCIÓN 321 INMO"
    (flujo `conversation_flow_d66214e31d73`, voz Claudia). Byron la probó: 9/10. Desde Ecuador, marcar ese número como
    llamada normal suele fallar (la operadora bloquea +1); por WhatsApp funciona.
  - **Agentes Retell:** entrada "RECEPCIÓN 321 INMO" (Claudia, flujo `d66214e31d73`, usa `{{current_date}}`); salida
    "LLAMA 321 INMO" (Alejandro, flujo `d91526488901`, 16 variables del lead). Herramienta `crear_cita` → `/api/retell/schedule`.
  - **Twilio:** cuenta activa ($34,60 al 2026-09-19); voice_url del número = `https://crm.321archlab.com/api/retell/inbound`
    (antes apuntaba al alias protegido `crm-321-git-main…`, y por eso las llamadas daban "ocupado").
  - **Límite de Meta:** las llamadas SALIENTES por WhatsApp no se permiten desde números +1 (EE. UU./Canadá).
  - **Meta → Retell directo por SIP NO funciona** (verificado 2026-09-19): WhatsApp usa solo el códec Opus y `sip.retellai.com`
    solo negocia PCMU, PCMA y G.722 (confirmado por el soporte de Retell en su comunidad). La ruta que funciona es
    **WhatsApp → Twilio (convierte el audio) → `<Dial><Sip>` → Retell**, la misma de las llamadas entrantes.
  - **Para llamadas salientes por WhatsApp** hace falta un *sender* de WhatsApp en Twilio con número NO +1 (p. ej. un chip
    ecuatoriano nuevo solo para llamadas IA), con voz habilitada, cuenta de Meta verificada y permiso del cliente
    (`VOICE_CALL_REQUEST`; máximo 5 llamadas cada 24 h durante 7 días). No mover el 593963970078: lo usan el agente de
    WhatsApp, Chatwoot y n8n directo con la Cloud API (su calling está en `NOT_SET`).
- **WhatsApp:** WhatsApp Cloud de 321 (`937260122807094`, número 593963970078) ↔ Chatwoot (cuenta 1; la cuenta 3 es de
  Laundry VIP, no tocar) ↔ n8n.
- **Otros externos:** OpenAI (una sola credencial compartida con Laundry VIP y los prospectores), Google Sheets/Calendar/Drive/Gmail,
  Higgsfield (CLI, créditos del plan), Meta Graph y Ads (cuenta `act_6202275859821282`, página `108060001396487`),
  Google Places (prospectores) y Upload-Post (variables en `postpro-321`, sin documentar).
- **Otras apps:** `cotizador-321` (`cotiza.321archlab.com`, escribe en `leads` del mismo Supabase), `laundry-vip` (otro negocio).

Diagrama completo de servicios: [04 §8](04-datos-infraestructura-n8n.md).

## Módulos del CRM agregados el 2026-09-19 y 20
| Ruta | Qué es | Depende de |
|---|---|---|
| `/panel` | Panel de Control del superadmin: ventas, operación, IA, automatizaciones, salud, auditoría | `automatizaciones`, `auditoria`, `ia_uso` (SQL 037) |
| `/super-agente` y barra del gerente | Agentes IA por departamento con herramientas y tope de gasto | `agente_*`, `ia_uso` (SQL 035) |
| `/registro-reuniones` | Llamadas y decisiones de dirección | `reuniones_direccion` (SQL 036) |
| `/noticias` | Noticias del sector: Ecuador, inversión y diáspora, cargotectura | `noticias` (SQL 037), cron 11:00 UTC |
| `/mercado/acm` | Estudio de mercado con investigación web citada, PDF y Word | `avaluos` (tipo estudio_mercado) |
| `/mercado/avaluo` `321` | **Avalúos v2**: comparativo, costo (Ross-Heidecke o edad-mantenimiento), renta y residual + **normativa del Municipio** (COS/CUS/retiros/AIVA/catastro), **comparables automáticos con citas**, **fotos con visión**, alícuotas y **valor de realización**. PDF, Word y Excel | `avaluos`, `avaluo_comparables`; API abierta del DMQ |
| `/mercado/index` | **Index 321 en 5 pestañas** (Resumen con conclusiones calculadas, Suelo, Venta y alquiler, Rentabilidad, Economía), semáforo de frescura y Excel de 8 hojas | `index_series`, `index_321`, `lib/index-lectura.ts`, API del DMQ. `POST /api/index-mercado` tiene 4 partes: `macro`, `coyuntura`, `sectores` (venta) y **`arriendos`** (aparte a propósito: el arriendo por m² casi no se publica y se calcula de 3 formas, con banda de plausibilidad 1,5–30 USD/m² mes) |
| `/mercado/simulador` | El simulador de ROI **dentro** del CRM. La URL pública `/calculadora-roi` sigue abierta para los clientes | reusa el mismo componente |
| `/municipio/predio` `321` | Qué se puede construir en un lote: busca por coordenadas, número de predio, clave catastral o dirección. COS, CUS, pisos, altura, retiros, capacidad edificatoria, **costo del m² construible**, ficha catastral, AIVA, amenazas, ficha del SRI si el dueño es empresa y **enlace al IRM oficial** | `lib/geoquito.ts`, `lib/municipio.ts` |
| `/municipio/lotes` `321` | Buscador del catastro (1.014.714 predios) con filtros de desarrollador + pestaña de **reciclaje edificatorio** (8.369 lotes). Paginación y descarga Excel/CSV | `lib/municipio.ts` |
| `/municipio/suelo` `321` | Mediana del suelo por zona y parroquia con la **variación oficial entre bienios** | `lib/municipio.ts`, caché de 24 h |
| `/marketing/[seccion]` | Cada herramienta de Marketing en su página: estrategia, contenido, estudio, publicidad | — |
| `/documentos` | 12 plantillas + redacción IA, descarga Word y PDF | `documentos_*` (SQL 038) |
| `/cruce` `321` | **Cruce de datos 321**: las cuentas que solo aparecen al juntar dos herramientas. 6 cruces con su fórmula y su criterio de industria (ticket contra precio de zona, rentabilidad de arriendo, incidencia del suelo, capacidad de compra con cuota francesa, canal que deja plata, demanda depurada por producto). Se entra desde cualquier lectura con `?c=<id>` y acepta el caso concreto de otra pantalla por URL | `lib/cruces.ts`, `lib/demanda.ts`, `/api/cruce` |
| `/marketing/anuncios` | **Anuncios de Meta**: los anuncios de la cuenta con su texto, producto del catálogo y precio del anuncio (promoción calculada contra el catálogo). Sincronización diaria. Es lo que lee el agente de WhatsApp | `lib/anuncios.ts`, tabla `anuncios` (SQL 040), `/api/anuncios`, `/api/cron/anuncios` |
| `/marketing/resultados` | **Resultados de marketing**: gasto y conversaciones de Meta por mes, leads por canal y cuánto avanzan, Instagram pieza por pieza, plan del mes contra lo publicado y competencia, con 8 lecturas. Meta se lee en vivo; si falla, lo dice | `lib/marketing-resultados.ts`, `/api/marketing/resultados` |
| `/glosario` | **Glosario y criterios**: el diccionario completo del sistema y los 14 umbrales con los que juzga, cada uno con su fuente | `lib/glosario.ts`, `lib/cruces.ts` |
| `/prospeccion` | Prospección con IA, deduplicación y paso a leads | `prospectos` (SQL 037) |
| `/obras` y `/obras/[id]` | Panel de portafolio y panel por obra + Herramientas IA + Cronograma, Cobros y Nómina | `obra_tareas`, `obra_hitos_pago`, `obra_compras`, `obra_nomina` (SQL 037) |

**Librerías propias:** `lib/busqueda-web.ts` (OpenAI web_search con citas), `lib/avaluo.ts` (motor de valuación),
`lib/geoquito.ts` (**normativa municipal del predio**: ArcGIS REST público del DMQ, sin token y sin costo; devuelve
zonificación PUOS, PUGS 2024, AIVA del bienio, ficha catastral y grado de amenazas. Descarta los datos del
propietario por LOPDP. Reintenta cada capa: el servidor del Municipio corta consultas en paralelo),
`lib/pipeline.ts` (CRM vivo), `lib/automatizaciones.ts` (interruptores), `lib/glosario.ts` (ayuda educativa),
`lib/notificar.ts` (campana, WhatsApp y llamada), `lib/agente/turno.ts` (turno común de los agentes IA),
`lib/municipio.ts` (**catastro, AIVA, reciclaje edificatorio, callejero y SRI**; pagina, cachea 24 h y nunca
devuelve la cédula de una persona natural) y `lib/lecturas.ts`, `lib/lecturas-municipio.ts` y `lib/lecturas-mercado.ts` (**la regla R1: cada
pantalla dice qué decisión sale de lo que muestra, sin repetirlo, y con qué cruzarlo**; se pintan con
`components/Lecturas.tsx`, plegable y cerrado por defecto), `lib/cruces.ts` (**las fórmulas del Cruce
de datos, cada una con su criterio de industria y su fuente**), `lib/demanda.ts` (**depura la demanda
propia: separa los leads por familia de producto y pondera por calidad del dato, porque la cartera
viene de una campaña de suites container de $23.000 y promediarla entera miente**),
`lib/index-lectura.ts` (**convierte los números del Index en
conclusiones de negocio**; cada una es una cuenta con su fuente, ninguna la escribe un modelo de lenguaje).

## Reglas de producto que aplican a TODO lo nuevo (2026-09-27)

Están en el `CLAUDE.md` del CRM y no se negocian. Una pantalla que no las cumpla no está terminada:
**A.** todo término lleva su icono de ayuda y su entrada en el glosario ·
**B.** toda pantalla con datos lleva su bloque de lecturas, plegable y cerrado por defecto ·
**C.** ningún número lo escribe un modelo de lenguaje; si falta el dato, se dice ·
**D.** escrito para el usuario, no para el desarrollador.

**Reglas de datos (27-sep, tarde):** una sola clasificación de leads (`lib/clasificacion.ts`), una sola
lista de precios (Catálogo 321), y cada número con su fuente (`lib/fuente-dato.ts`: dato 321 → mercado con
enlace → sin dato). Notas del lead = resumen corto; la conversación vive en Actividad (`lib/notas-lead.ts`).
El agente de WhatsApp lee catálogo e intención del anuncio (24 h) de `/api/agente/contexto`.
Supabase `crm-321` tiene Disk IO limitado: escribir en lote.

Y dos criterios de datos que nacieron el 27-sep: un precio de zona con **menos de 30 anuncios** es un
indicio y no una medición (sale en gris, no encabeza rankings), y **la demanda propia se depura por
familia de producto** antes de concluir nada sobre «el cliente típico».

## Navegación del CRM (2026-09-26)

**Super Agente** fijo arriba, y **6 categorías de las que solo se abre aquella donde estás** (así nunca hace falta
scroll sin esconder nada; la que abres a mano queda fijada en `localStorage: sidebar-fijadas`).
La etiqueta `iA` marca lo que usa inteligencia artificial y la etiqueta `321`, lo que **solo tiene 321**.

| Categoría | Ítems |
|---|---|
| Ventas | Dashboard · Pipeline · Leads · Seguimientos `iA` · **Agenda** · Prospección `iA` `321` |
| Mercado | Estudio ACM `iA` · Avalúos `iA` `321` · Index 321 `321` · Simulador · Noticias `iA` |
| Municipio | Consulta de predio `321` · Lotes y oportunidades `321` · Valor del suelo `321` |
| Operación | Propiedades · Catálogo 321 · Admin Airbnb · Obras `iA` |
| Marketing | Contenido `iA` · Publicidad `iA` · Resultados (`/marketing/resultados`) |
| Dirección | Panel de Control · Documentos `iA` · Configuración |

Lo que salió de la barra quedó enlazado **dentro** de su pantalla (`components/Atajos.tsx`): Precios CAMICON en
Obras; Reportes y Registro de reuniones en el Panel; Equipo y accesos en Configuración.

**Redirecciones vigentes** (`next.config.ts`): `/inteligencia?h=...` y `/valoracion` → pantallas de Mercado;
`/marketing-ia?seccion=...` → `/marketing/<seccion>`.

## Estado por módulo (2026-09-19)
| Módulo | Estado |
|---|---|
| Leads, pipeline, seguimientos, citas | Funciona. Bugs: citas de IA y de `/citas` quedan 5 h corridas en Google Calendar; los leads cerrados siguen recibiendo seguimientos; `fecha_cierre` nunca se llena (ingresos vacíos en Reportes) |
| Pipeline (hallazgo 2026-09-19) | 190/199 en "nuevo" porque el iAgente V2 ("Preparar CRM Body") copia el ESTADO de la hoja de Sheets, que se queda en NUEVO. 170 de ellos ya conversaron. `upsertLeadByPhone` no activa secuencias. `source` 'meta_ads'/'proppit' no existen en el enum `lead_source`. No hay tabla `eventos_crm` ni `cotizaciones` |
| Super Agente por WhatsApp | `/api/agente/whatsapp`: la lista blanca = `agents.telefono` (superadmin/admin). Falta el nodo en el iAgente V2 |
| Voz (Retell/Twilio) | Funciona (saliente, entrante, agenda). Faltan: validar firmas, llamadas programadas, registro de "no contestó" |
| Marketing iA / motor / Publicidad iA | Funciona. Bugs del publicador: duplica en Instagram si falla Facebook, piezas atascadas en "publicando", fallos silenciosos |
| Obras | **A medias:** 6 de 8 subrutas escriben columnas que no existen (Proveedores, Entregas, Pagos, Personal, Asistencia, Checklists). Faltan cronograma, desembolsos, APU, compras, materiales, nómina y doble verificación |
| Admin Airbnb | **A medias:** 5 de 7 subrutas apuntan a tablas inexistentes; el portal del propietario sale vacío; iCal sin cron; reservas falsas por bloqueos |
| Cotización | Funciona con 540 rubros (CAMICON), PDF, sin margen; las líneas no se guardan |
| Catálogo público | Pide login (rompe el destino por defecto de los anuncios) |

## Correcciones prioritarias (consolidado)

> **⚠ Esta lista P0/P1/P2 está fusionada en [`../12-pendientes.md`](../12-pendientes.md).**
> Lo que sigue abierto de aquí son los puntos 3, 4, 6 y 10 de P0, y están en el **Bloque A** del 12.

> **Actualización 2026-09-19, Fase S:** aplicados 1, 5, 7, 8, 9 (parcial) y el portal del propietario de P0, más catálogo público, publicador, citas −5 h, seguimientos a cerrados, `fecha_cierre` y las 11 pestañas de P1. Detalle en `docs/04`. Pendientes: 2 (SQL 034), 3, 4, 6, 10 y los arreglos en n8n.
> **Llamadas entrantes rotas:** Twilio apunta a un alias protegido de Vercel (ver `docs/04`).
**P0 · Seguridad (primero):**
1. `/api/chatwoot` sin autenticación (cualquiera puede enviar WhatsApp).
2. Políticas RLS abiertas a `anon`: se pueden leer obras, reservas (datos de huéspedes), propiedades administradas
   (códigos de acceso), `agents` y `citas`.
3. Token de la página de Meta en texto plano en el bot viejo `jFCAj3fL3hYvblC7` (sigue activo) → apagar el bot y rotar el token.
4. Secretos pegados en workflows: el del webhook del CRM en Seguimiento V6 (y en `crm_nodes.txt` y el git de laundry-vip);
   el del cron de Post Pro en la URL del publicador → pasarlos a credenciales y rotar.
5. El secreto del webhook que crea leads está escrito en la calculadora ROI (página pública).
6. Webhooks de n8n sin autenticación (`/cotizador-321` envía un PDF por WhatsApp a cualquier número).
7. Firmas sin validar: Retell webhook y Twilio inbound.
8. `main.py` legacy expuesto sin auth (gasta OpenAI).
9. Rutas sin control de rol: cualquier agente puede aprobar gasto de créditos o anuncios; un admin puede degradar al superadmin o borrar todos los leads.
10. Portal del propietario sin validar `token_publico_activo`; bases de Railway expuestas por TCP; `webhook-321inmo` con secretos vivos.

**P1 · Funciones rotas:** 11 pestañas de Obras y Airbnb (desfase de columnas), catálogo público tras login, publicador
(duplicados y atascos), citas con 5 h de desfase, seguimientos a leads cerrados y de madrugada (V6 sin horario),
`fecha_cierre`, Keep Alive con URL rota (el briefing nunca llega), dashboard "domingo" que corre todos los días.

**P2 · Orden:** exportar a `listapro/n8n/workflows/` los workflows de ventas y los prospectores; unificar las 3 fuentes de leads (CRM,
Google Sheets, Chatwoot); migraciones con control de versión; variables duplicadas (`META_IG_USER_ID`/`META_INSTAGRAM_USER_ID`).

## Cómo investigar sin preguntar
- **Esquema en vivo:** `GET {SUPABASE_URL}/rest/v1/` con la service key de `C:\dev\crm-321\.env.local` (OpenAPI).
- **n8n:** herramientas MCP (`search_workflows`, `get_workflow_details`, `list_credentials`). Los workflows con
  `availableInMCP=false` (prospectores, Mensaje Manual, MCP Server) se exportan desde la interfaz.
- **Railway:** `railway variables -s <servicio> --kv | cut -d= -f1` (solo nombres). **Vercel:** `npx vercel env ls`.
- **Código:** Grep en `C:\dev\crm-321` (excluir `node_modules`) y en `listapro/`.
- **Municipio de Quito (datos abiertos, sin clave):** `https://geoquito.quito.gob.ec/server/rest/services`.
  Capas útiles ya identificadas: `web_reference_dmot/plan_de_uso_y_ocupacion_del_suelo/MapServer/0` (zonificación con
  COS, CUS, pisos, altura y retiros), `web_reference_dmot/plan_de_uso_y_gestion_del_suelo_2024/MapServer/60`
  (uso y edificabilidad) y `/18`, `/19`, `/22` (amenazas con su grado), `web_reference_dmc/valoracion_del_suelo/MapServer/0`
  (AIVA con el valor del suelo por m²) y `web_reference_dmc/catastro_dmc_view/MapServer/14` (predio regularizado).
  Se consultan por punto con `?geometry=lon,lat&geometryType=esriGeometryPoint&inSR=4326&outFields=*&f=json`.
- **SRI (datos abiertos, sin clave):** contribuyente en
  `https://srienlinea.sri.gob.ec/sri-catastro-sujeto-servicio-internet/rest/ConsolidadoContribuyente/obtenerPorNumerosRuc?&ruc=<RUC>`
  y establecimientos en `.../rest/Establecimiento/consultarPorNumeroRuc?numeroRuc=<RUC>`. Devuelven razón social,
  estado, actividad, contribuyente fantasma, **representantes legales** y **direcciones**.
  El RUC de una compañía se arma con el identificador de 10 dígitos del catastro **+ "001"**.
- **IRM:** no se puede descargar (captcha). Enlace oficial:
  `https://pam.quito.gob.ec/mdmq_web_irm/irm/buscarPredio.jsf`, acepta número de predio o clave catastral.
- **Ojo con el catastro:** la **clave catastral NO es única** (hay predios distintos que la comparten) y el centro
  del polígono de un lote irregular cae dentro del vecino. Para leer la ficha correcta hay que usar el mismo
  criterio con el que se halló el predio.
- **Pendiente:** confirmar en las consolas de Retell y Twilio los agentes y números activos; leer el esquema de Emprendimientum.
