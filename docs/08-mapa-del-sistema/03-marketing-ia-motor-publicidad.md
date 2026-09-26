# Auditoría C · Marketing iA (CRM) + Motor de contenido (postpro-321)

> **Tipo:** auditoría de solo lectura para documentación interna oficial.
> **Fecha:** 2026-09-19.
> **Alcance:**
> - CRM `C:\dev\crm-321` (Next.js en Vercel):
>   - pantallas `src/app/marketing-ia/*`, `post-pro`, `contenido-ia`, `ads-manager`, `reportes/post-pro`;
>   - APIs `src/app/api/{contenido-ia, marketing-ia, post-pro, ads-manager, adsboom}` y `api/reports/post-pro`;
>   - componentes `SegmentacionAds.tsx` y `ui.tsx`;
>   - SQL `031`–`033`.
> - Servicio Python `listapro/` (FastAPI en Railway `postpro-321`):
>   - `main.py` y los generadores legacy;
>   - `motor/*` y `motor/skills/*.md`;
>   - `Dockerfile`, `railway.json` y `docs/01..07`.
> - Workflows n8n relacionados: Motor, Director y Publicador. El Publicador se leyó en vivo con n8n MCP porque no está exportado en el repo.
>
> **Regla del documento:** solo aparecen **nombres** de variables y credenciales. Ningún valor secreto.

---

## 0. Resumen ejecutivo

| Tema | Estado |
|---|---|
| **Arquitectura** | El CRM (Vercel) es la interfaz y el publicador. El motor Python (Railway) produce las piezas con OpenAI, Higgsfield CLI y Pillow. Supabase es la base de datos y el almacenamiento. n8n dispara todo por horario. |
| **Cola única** | `publicaciones_programadas` recibe las piezas manuales, las de IA, las del Plan del Mes y las de los lanzamientos. |
| **Aprobación humana** | Hay tres compuertas: idea (`propuesta`), pieza (`por_aprobar`) y plan (`marketing_planes.borrador`). AdsBoom agrega una más: `adsboom_planes.borrador`. |
| **Personaje fijo** | Soul y avatar Byron 2.0 con IDs por defecto en el código. Si no existen en la cuenta, falla con `ErrorConfiguracion`. **Pero** se pueden sobrescribir con las variables `HIGGSFIELD_SOUL_ID` y `HIGGSFIELD_AVATAR_ID`. |
| **`main.py` legacy** | Todo el generador viejo (wizard, PDF, Upload-Post) sigue expuesto **sin autenticación** y ninguna pantalla del CRM lo usa. Solo el router `/api/motor/*` está vivo. |
| **Riesgos principales** | Ver §11. Lo más grave: 1) duplicados al publicar en IG+FB con reintentos; 2) piezas que quedan en `publicando` para siempre; 3) el secreto del publicador pegado en la URL del nodo n8n y sin error workflow; 4) endpoints legacy abiertos que gastan OpenAI; 5) ninguna ruta revisa el rol (cualquier agente activo aprueba gasto o activa anuncios); 6) el flujo de creación en Meta de AdsBoom IA depende del navegador. |
| **Costo mensual estimado** | ~$3–8 variables: OpenAI del motor + Director + AdsBoom. Higgsfield usa los créditos del plan Plus (costo fijo). Meta Ads es el gasto publicitario que Byron active. Detalle en §10. |

---

## 1. Mapa de componentes

```mermaid
flowchart LR
  subgraph Vercel["CRM Next.js · crm.321archlab.com"]
    UI["/marketing-ia<br/>Estrategia · Contenido IA · Estudio manual · AdsBoom"]
    APIci["/api/contenido-ia"]
    APIest["/api/marketing-ia/estrategia"]
    APIpp["/api/post-pro (+publish, schedule, upload, ads)"]
    APIam["/api/ads-manager"]
    APIab["/api/adsboom (+metricas)"]
  end
  subgraph Railway["Railway · postpro-321 (FastAPI)"]
    MOTOR["/api/motor/* (motor/api.py)"]
    LEG["main.py legacy: /, /generate, /wizard, /publish/*, /download/*"]
    CLI["higgsfield CLI + volumen /data/higgsfield"]
  end
  subgraph n8n["n8n · Railway"]
    WM["321 Contenido IA - Motor (cada 10 min)"]
    WD["321 Marketing iA - Director (lunes 8:00 · día 24 9:00)"]
    WP["321 Post Pro - Publicar Programadas (cada 2 min)"]
    WA["321 INMO - Alertas de Error"]
  end
  SB[("Supabase: tablas + Storage")]
  META["Meta Graph API v22.0<br/>IG/FB publicación · Ads · Insights · Business Discovery"]
  OAI["OpenAI"]
  HF["Higgsfield (créditos del plan)"]

  UI --> APIci & APIest & APIpp & APIam & APIab
  APIci & APIest & APIab -->|x-motor-secret| MOTOR
  WM -->|POST /api/motor/procesar| MOTOR
  WD -->|POST /director/metricas · /director/plan| MOTOR
  WP -->|GET /api/post-pro/schedule?secret=…| APIpp
  WM & WD -.error.-> WA
  MOTOR --> SB & OAI & CLI
  CLI --> HF
  MOTOR -->|Business Discovery| META
  APIpp & APIam & APIab --> META
  APIpp & APIci & APIest & APIab & APIam --> SB
```

---

## 2. Pantallas del CRM

La ruta es `/marketing-ia` (`page.tsx`). Arriba muestra 4 tarjetas de sección y, dentro de cada una, sub-pestañas con subrayado. La URL acepta `?seccion=estrategia|contenido|estudio|publicidad`, `?tab=estudio` y `?source_type=…`; este último abre AdsBoom en «Campañas y modo manual».

### Redirecciones
| Ruta vieja | Destino |
|---|---|
| `/post-pro` | `/marketing-ia?seccion=estudio` |
| `/contenido-ia` | `/marketing-ia` |
| `/ads-manager` | `/marketing-ia?seccion=publicidad&…` (conserva la query) |

### 2.1 Planificación estratégica (`EstrategiaPanel.tsx`)
| Sub-pestaña | Qué hace | APIs |
|---|---|---|
| **Plan del mes** | Selector de mes (por defecto, el siguiente). Muestra estado, resumen, objetivos y piezas con sus créditos. En `borrador` permite: quitar piezas, «Pedir ajustes» (regenera con comentarios), Descartar y Aprobar, con la casilla «requiere aprobación por pieza». Mientras el estado es `generando` se refresca cada 15 s. | `GET /api/marketing-ia/estrategia?mes=YYYY-MM` · `POST` con las acciones `generar_plan`, `quitar_pieza_plan`, `aprobar_plan`, `descartar_plan` |
| **Competencia** | Tabla de competidores con seguidores, variación, engagement y top post. Permite agregar y quitar competidores y pedir «Actualizar métricas». | `agregar_competidor`, `quitar_competidor`, `actualizar_metricas` |
| **Informe** | Informe del mes anterior guardado en el plan (`informe_mes_anterior`) e historial de la cuenta propia. | GET |

El botón «Generar plan» solo aparece si no hay plan o si el plan está en `borrador`, `error` o `descartado`. Si un plan queda atascado en `generando` (el motor se reinició), **la UI no ofrece salida**: hay que corregirlo a mano en la base de datos. Ver B-12.

### 2.2 Contenido IA (`page.tsx`, `CalendarioMes.tsx`, `DetallePieza.tsx`, `FormContenido.tsx`)

**KPIs:**
- Por aprobar (`propuesta` + `por_aprobar`).
- Próximos 7 días.
- Programaciones activas.
- Créditos Higgsfield: se consultan con `estado_motor` → `/api/motor/estado` → `higgsfield account status`.

**Botones:**
- «Generar ahora»: `generar_ahora` → `/api/motor/procesar`.
- «Programación recurrente».
- «Nueva pieza».

**Sub-pestañas:**
- **Calendario.** Mes completo en hora de Ecuador. Clic en un día crea una pieza. Se refresca cada 20 s mientras haya piezas `por_generar` o `generando`. La leyenda no incluye `error` ni `propuesta`.
- **Por aprobar.** Tarjetas de las piezas en `propuesta`, `por_aprobar` y `error_generacion`. **No incluye `error`**, es decir, las piezas que fallaron al publicar. Esas solo se ven en el calendario.
- **Programaciones.** Lista de `contenido_reglas` con los interruptores «Requiere aprobación» y «Activa», y el botón Eliminar.

**Detalle de una pieza (`DetallePieza`):**
- Muestra la vista previa: imagen, video o carrusel con miniaturas.
- Permite editar la fecha (hora de Ecuador) y el caption, pero solo en estados editables.
- Muestra instrucciones, modelos y créditos usados.
- Botones:
  - «Aprobar idea · N créditos», si el estado es `propuesta`;
  - «Aprobar», si el estado es `por_aprobar`;
  - «Guardar cambios»;
  - «Regenerar», solo para piezas de IA que no estén `por_generar`;
  - «Cancelar».

**Formulario (`FormContenido`):**
- Origen:
  - `crm`;
  - `creativo_ia`;
  - `marca_personal`;
  - `ugc_ia`;
  - `manual`, que solo abre el Estudio manual.
- Línea: inmobiliario o cargotectura. La marca personal fuerza su propia línea.
- Formato: post, carrusel, reel o story. En `ugc_ia` el formato es siempre reel.
- Duración:
  - reels: 5 o 10 s;
  - UGC: 8 o 15 s.
- Ficha: automática o una ficha concreta, filtrada por línea.
- Estilo visual: `auto`, `fotos_reales` o `render_ia`.
- Fecha y hora, o bien días, hora, desde y hasta, si es una regla.
- Plataformas.
- «Requiere mi aprobación».
- Instrucciones.
- Costo estimado en créditos, calculado con `creditosEstimados()` de `constantes.ts`.

### 2.3 Estudio manual (`PostProPanel.tsx`, el antiguo Post Pro)
| Sub-pestaña | Qué hace |
|---|---|
| **Crear** | Lista fichas de Propiedades, Airbnb y Catálogo con filtro y búsqueda. El wizard nativo tiene 4 pasos: tipo de contenido → selección de fotos o videos de la galería de la ficha (se pueden agregar URLs) → 3 captions con IA (`generate_caption`, gpt-4.1-mini) → publicar ahora (`/api/post-pro/publish`, una llamada por plataforma), programar (`schedule_publication` → cola en estado `pendiente`, **sin aprobación**) o guardar como borrador (`register_publication`). |
| **Historial** | Registros de `publicaciones_postpro` más la lista de programadas (`get_scheduled`), con las acciones cancelar, marcar publicada y eliminar. |
| **Alertas** | Fichas sin contenido o con más de 30 días sin contenido. Se calculan en `GET /api/post-pro`. |

### 2.4 AdsBoom (sección «Publicidad»)
| Sub-pestaña | Componente | Qué hace |
|---|---|---|
| **Administrador de anuncios** | `AdsManagerPanel.tsx` | Lectura en vivo de la cuenta publicitaria de Meta: gasto, impresiones, CTR, CPC, resultados, costo por resultado y hook rate, por campaña, conjunto o anuncio, con varios rangos de fechas y detalle diario. Pausar o activar pide `confirm()` → `POST /api/adsboom/metricas`. No guarda nada en la base de datos. |
| **Crear con IA** | `AdsBoomIAPanel.tsx` | Flujo AdsBoom IA con plan → aprobación → creativos → creación en Meta en pausa (ver §6). |
| **Campañas y modo manual** | `AdsBoomPanel.tsx` (1.817 líneas) | El AdsBoom clásico: wizard de campaña → conjunto → anuncio contra `/api/ads-manager`. Búsqueda de intereses y ubicaciones, imagen IA (gpt-image-1 o Google Imagen 3), guion de reel (gpt-4.1-mini), reel con ffmpeg y TTS (OpenAI `tts-1`), «Generar campaña con IA» (`ai_generate`), pausar, reanudar, eliminar y sincronizar métricas. |

### 2.5 Reportes · Post Pro (`/reportes/post-pro`)
Lee `GET /api/reports/post-pro`, que cruza `publicaciones_postpro`, `publicaciones_programadas`, `properties`, `propiedades_admin` y `campanas_meta` por período.

### 2.6 Componentes compartidos
- **`SegmentacionAds.tsx`.** Editor del bloque `segmentacion_ads` (objetivo, ubicaciones, radio, edades, género, perfil, intereses y presupuesto diario). Lo usan los formularios de `properties`, `properties/[id]`, `admin-airbnb` y `catalogo-321`. `segmentacionParaGuardar()` devuelve `null` si el bloque está vacío, y así AdsBoom sabe que debe *sugerir* la segmentación.
- **`ui.tsx`.** Incluye `PageHeader`, `Kpi`, `Pills` y `saludo()`: la línea gráfica común.

---

## 3. Máquinas de estado

### 3.1 `publicaciones_programadas.estado` (cola única)

```mermaid
stateDiagram-v2
  [*] --> propuesta: lanzamientos.py (reel de ficha nueva)
  [*] --> por_generar: crear_pieza · regla expandida · aprobar_plan · lanzamiento (carrusel/historia)
  [*] --> pendiente: Estudio manual · schedule_publication (sin aprobación)
  propuesta --> por_generar: aprobar_idea (CRM)
  por_generar --> generando: motor toma la pieza (update condicional)
  generando --> por_generar: fallo reintentable (intentos < 3) · colgada > 30 min
  generando --> error_generacion: ErrorDefinitivo / ErrorConfiguracion / 3 intentos
  generando --> por_aprobar: OK y requiere_aprobacion = true
  generando --> pendiente: OK y requiere_aprobacion = false
  por_aprobar --> pendiente: aprobar (CRM)
  pendiente --> publicando: publicador (fecha_programada <= ahora)
  publicando --> publicado: Graph OK
  publicando --> pendiente: fallo (intentos < 3)
  publicando --> error: fallo (intentos >= 3)
  error_generacion --> por_generar: regenerar
  error --> por_generar: regenerar (¡vuelve a generar, no reintenta publicar!)
  por_aprobar --> por_generar: regenerar
  pendiente --> por_generar: regenerar
  propuesta --> cancelado
  por_generar --> cancelado
  por_aprobar --> cancelado
  pendiente --> cancelado
  error --> cancelado
  error_generacion --> cancelado
```

**Notas:**
- Los estados editables son `propuesta, por_generar, por_aprobar, pendiente, error_generacion, error`. Se definen en la API y en la UI. `generando`, `publicando`, `publicado` y `cancelado` no se editan.
- `regenerar` exige `origen='ia'`: una pieza manual con `error` **no tiene botón de reintento** en Contenido IA.
- `cancel_scheduled` (Estudio manual) cancela cualquier estado distinto de `publicado`, incluidos `generando` y `publicando`.
- El motor pone `intentos = 0` al generar. El publicador suma 1 a `intentos` en cada toma.
- No hay `CHECK` de estados en la base de datos: los valores se validan solo en el código.
- **Estado huérfano:** `publicando` no tiene recuperación. Si la función de Vercel muere a mitad de camino (tiempo límite de 60 s), la pieza queda así para siempre. Ver B-2.

**Campos relevantes** (tabla original más el SQL 031/032):
- de la tabla original: `id`, `propiedad_source`, `propiedad_id`, `propiedad_nombre`, `tipo` (`post|carrusel|reel|story`), `caption`, `media_urls[]`, `plataformas[]`, `fecha_programada`, `estado`, `intentos`, `error_mensaje`, `resultado`, `created_by`;
- del SQL 031/032: `origen` (`manual|ia`), `linea`, `parametros` (jsonb: `origen, visual, duracion, instrucciones, lanzamiento, creditos_estimados`), `generacion` (jsonb: `modelos, creditos, render_ia, guion, portada, hooks_candidatos, generado_at`), `requiere_aprobacion`, `aprobado_por`, `aprobado_at`, `regla_id` (índice único con `fecha_programada`), `plan_id`, `updated_at`.

### 3.2 `marketing_planes.estado`

```mermaid
stateDiagram-v2
  [*] --> generando: director.generar_plan (upsert por mes)
  generando --> borrador: plan válido guardado
  generando --> error: excepción
  borrador --> generando: generar_plan con comentarios (ajustes)
  error --> generando: generar_plan
  descartado --> generando: generar_plan (manual)
  borrador --> aprobado: aprobar_plan → inserta piezas futuras en la cola (por_generar)
  borrador --> descartado
  error --> descartado
  aprobado --> [*]: nunca se regenera (candado en iniciar_plan)
```

- `iniciar_plan` omite la generación si el plan está `aprobado`, o si ya existe cualquier plan y `solo_nuevo=true` (la llamada de n8n del día 24).
- `aprobar_plan` descarta las piezas con fecha pasada y convierte cada pieza en una fila de la cola:
  - `origen:'ia'`, `estado:'por_generar'`, `plan_id`;
  - `plataformas`: IG+FB, o solo IG si es story;
  - `requiere_aprobacion`: sale de la casilla.
- `aprobar_plan` **no es atómico**: hace select → insert → update, sin `.eq('estado','borrador')` en el update final. Un doble clic o dos pestañas pueden duplicar las piezas del mes. Ver B-8.

### 3.3 `adsboom_planes.estado`

```mermaid
stateDiagram-v2
  [*] --> generando_plan: crear_plan (CRM) → motor adsboom/plan
  generando_plan --> borrador: plan + enrutador de costos
  generando_plan --> error
  borrador --> generando_plan: regenerar_plan
  error --> generando_plan: regenerar_plan
  borrador --> aprobado: aprobar_plan (autoriza gasto) → motor adsboom/generar
  aprobado --> generando: generar_creativos
  generando --> listo: todos procesados (cada anuncio listo|error)
  generando --> error: excepción general
  generando --> aprobado: reintentar_generacion
  error --> aprobado: reintentar_generacion (si aprobado_at)
  listo --> publicando: marcar_publicando (navegador)
  publicando --> publicado: marcar_publicado (campaña en Meta, EN PAUSA)
  publicando --> listo: fallo_publicacion
  borrador --> descartado
  listo --> descartado
  error --> descartado
```

- Los estados editables (`guardar_anuncios`) son `borrador` y `listo`. Solo en `borrador` se recalculan los totales de créditos y dólares.
- **Estados huérfanos:**
  - `generando_plan`: si falla la llamada al motor después del insert, o si el motor se reinicia, no hay acción de salida.
  - `publicando`: si se cierra la pestaña del navegador a mitad de la creación en Meta, no hay acción de salida (ni reintentar ni descartar).

### 3.4 Otras tablas
- **`contenido_reglas`:** `activa`, `requiere_aprobacion`, `dias_semana` (0 = domingo), `hora`, `fecha_inicio` y `fecha_fin`.
- **`marketing_competidores`:** 16 cuentas en la semilla; se desactivan con `activo=false`.
- **`marketing_metricas`:** única por `(cuenta, fecha)`.
- **`publicaciones_postpro`:** registro histórico de publicaciones, usado para alertas y reportes.
- **`campanas_meta` / `ad_sets` / `ads_meta`:** espejo local de lo creado en Meta.
- **`segmentacion_ads`:** columna jsonb en `properties`, `propiedades_admin` y `catalogo_321`.

---

## 4. Inventario de endpoints

### 4.1 CRM (Next.js · Vercel). Autenticación con `verifyAuth`

`verifyAuth` exige `Authorization: Bearer <JWT de Supabase>` y que la fila de `agents` esté activa. **No se revisa el rol en ninguna de estas rutas.** Todas usan el cliente con service role, que salta RLS. `maxDuration` es 60 s.

| Método · Ruta | Autenticación | Qué hace |
|---|---|---|
| `GET /api/contenido-ia?desde&hasta` | agente | Devuelve las piezas del rango (sin canceladas), la lista «por aprobar» (`propuesta, por_aprobar, error_generacion`) y todas las reglas. |
| `POST /api/contenido-ia` · `crear_pieza` | agente | Inserta una pieza `origen:'ia'` en `por_generar`. `requiere_aprobacion` vale true por defecto. |
| · `aprobar` | agente | `por_aprobar → pendiente`. Compare-and-set con `.eq('estado','por_aprobar')`. |
| · `aprobar_idea` | agente | `propuesta → por_generar`. Compare-and-set. |
| · `regenerar` | agente | Pasa a `por_generar` desde cualquier estado editable (solo `origen='ia'`). |
| · `editar` | agente | Cambia caption y/o fecha en estados editables. |
| · `cancelar` | agente | Pasa a `cancelado` desde estados editables. |
| · `crear_regla` / `actualizar_regla` / `eliminar_regla` | agente | CRUD de `contenido_reglas`. Desactivar cancela las piezas `por_generar` de la regla. Eliminar cancela `por_generar` y `por_aprobar`. |
| · `generar_ahora` / `estado_motor` | agente | Proxy a `POST /api/motor/procesar` o `GET /api/motor/estado`, con timeout de 20 s. |
| `GET /api/marketing-ia/estrategia?mes` | agente | Plan del mes, últimos 12 planes, competidores activos, las 1.000 métricas más recientes (última y penúltima por cuenta) e historial propio. |
| `POST /api/marketing-ia/estrategia` | agente | `agregar_competidor` (upsert por instagram), `quitar_competidor`, `actualizar_metricas` (→ motor), `generar_plan` (→ motor, con `comentarios`), `quitar_pieza_plan`, `aprobar_plan`, `descartar_plan`. |
| `GET /api/post-pro` | agente | Todas las properties (sin filtrar), Airbnb activos, catálogo activo, 200 publicaciones, estadísticas y alertas. |
| `POST /api/post-pro` | agente | `register_publication`, `mark_published`, `delete`, `generate_caption` (OpenAI gpt-4.1-mini), `schedule_publication` (videos de Drive → bucket `post-pro-temp`, inserta `pendiente`), `cancel_scheduled`, `delete_scheduled` (sin uso en la UI), `get_scheduled`. |
| `POST /api/post-pro/publish` | agente | Publicación inmediata en IG o FB (una plataforma por llamada). Ver §7.2. |
| `GET /api/post-pro/schedule` | **secreto compartido** (`CRON_SECRET`, o si falta `N8N_WEBHOOK_SECRET`) por header `Bearer` **o por query `?secret=`** | Publicador: toma hasta 10 piezas `pendiente` vencidas. Ver §7. |
| `POST/DELETE /api/post-pro/upload` | agente | Copia una URL (Drive) a `post-pro-temp` o la borra. **Sin uso en la UI** (`uploadMediaTemp` no se llama). |
| `GET/POST /api/post-pro/ads` | agente | Campañas simples legacy (`campanas_meta`). **Sin uso en la UI:** `fetchCampaigns`, `createCampaign`, etc. no se llaman. |
| `GET /api/ads-manager` | agente | Campañas locales con sus conjuntos y anuncios. |
| `POST /api/ads-manager` | agente | `search_interests`, `search_locations`, `get_instagram_account`, `ai_generate_image` (gpt-image-1 o Imagen 3), `delete_ai_image`, `ai_generate_reel_script` (gpt-4.1-mini), `generate_reel_download` (ffmpeg + `tts-1`), `create_campaign`, `create_adset`, `create_ad`, `ai_generate` (plan clásico con gpt-4.1-mini), `pause`/`resume`/`delete`, `sync_metrics`, `get_sources`. |
| `GET /api/adsboom[?id]` | agente | Lista (50, sin descartados) o detalle de `adsboom_planes`. |
| `POST /api/adsboom` | agente | `crear_plan`, `regenerar_plan`, `guardar_anuncios`, `aprobar_plan` (→ motor generar), `reintentar_generacion`, `marcar_publicando`, `marcar_publicado`, `fallo_publicacion`, `descartar`. |
| `GET /api/adsboom/metricas?rango&nivel&padre` | agente | Insights en vivo de la cuenta publicitaria (sin persistencia). |
| `POST /api/adsboom/metricas` | agente | Cambia `status` (`ACTIVE`/`PAUSED`) de cualquier campaña, conjunto o anuncio por su id numérico. |
| `GET /api/reports/post-pro` | agente | Datos del reporte. |
| **Vercel Cron** (`vercel.json`) | `CRON_SECRET` (Vercel lo envía como Bearer) | `GET /api/post-pro/schedule` diario a las `0 14 * * *` UTC (09:00 de Ecuador). Es redundante con n8n. |

### 4.2 Motor (`motor/api.py`, prefijo `/api/motor`). Autenticación con el header `x-motor-secret`

La comparación es `hmac.compare_digest` contra `MOTOR_SECRET`. Si la variable está vacía, siempre responde 401.

| Método · Ruta | Quién la llama | Qué hace |
|---|---|---|
| `POST /procesar` | n8n Motor (cada 10 min) y «Generar ahora» del CRM | Arranca `motor.procesar()` en un hilo y responde `{iniciado \| ocupado, anterior}`. `anterior` es el resumen de la corrida previa y **se entrega una sola vez**. |
| `GET /estado` | CRM (KPI de créditos) | `higgsfield account status` → `{higgsfield:'ok', creditos}`. |
| `POST /director/metricas` | n8n Director (lunes 8:00) y el CRM | Hilo `recolectar_metricas()`. |
| `POST /director/plan?mes=YYYY-MM&comentarios&solo_nuevo` | n8n (día 24, `solo_nuevo=true`) y el CRM | `iniciar_plan()`: candado + regla de no regenerar un plan aprobado. |
| `POST /adsboom/{plan\|generar}?plan_id=` | CRM `/api/adsboom` | Hilo `generar_plan` o `generar_creativos`. |

### 4.3 `main.py` legacy («321 INMO POST PRO»). **Sin autenticación**, CORS `*` y `X-Frame-Options: ALLOWALL`

| Método · Ruta | Qué hace | ¿Se usa? |
|---|---|---|
| `POST /api/from-crm` | Recibe una ficha JSON, genera descripción y copy de IG con **gpt-4o-mini** y la guarda en memoria. | **No.** Ninguna referencia en el CRM. |
| `GET /` · `POST /generate` | Formulario HTML → IA → wizard. | No. |
| `GET /results/{id}`, `GET /wizard/{id}` | Plantillas Jinja. | No. |
| `POST /wizard/{id}/generate-script` | Guion de video con gpt-4o-mini. | No. |
| `POST /wizard/{id}/generate-all` | Sube fotos → en segundo plano: PDF (reportlab), post IG, story y carrusel (Pillow), TTS (edge-tts, voces `es-CO-SalomeNeural`/`GonzaloNeural`) y video (imageio/ffmpeg). | No. |
| `GET /task-status/{id}` | Progreso. | No. |
| `GET /preview/pdf/{id}`, `/download/{pdf,image,story,carousel,video}/{id}` | Descargas. | No. |
| `POST /publish/{instagram,story,carousel,video}/{id}` | Publicación vía **Upload-Post** (`api.upload-post.com`) con `UPLOADPOST_API_KEY` y `UPLOADPOST_USER`. | No. |
| `POST /generate-video/{id}` | Video suelto. | No. |
| `/static`, `/uploads`, `/generated` | Archivos estáticos públicos. | No. |

**Conclusión:** de `main.py` solo está vivo `app.include_router(motor_router)` y el arranque con uvicorn. Todo lo demás es legacy:
- `ai_generator`, `pdf_generator`, `image_generator`, `story_generator`, `carousel_generator`, `tts_generator` y `video_generator`;
- `templates/` y `static/`;
- `video/` (proyecto Remotion, no está en el Dockerfile ni se ejecuta);
- `generated/` y `uploads/`.

Hoy no se puede borrar sin tocar `main.py`, porque se importa al arrancar: un error de import tumbaría también el motor. Los endpoints abiertos permiten que un tercero **gaste OpenAI** (`/api/from-crm`, `/generate`, `/wizard/*/generate-script`) y llene el disco del contenedor. Ver R-4.

---

## 5. Pipelines de generación (motor)

### 5.1 Diagrama end-to-end del contenido

```mermaid
flowchart TD
  subgraph Plan["1 · Planificación"]
    D1["n8n día 24 9:00<br/>POST /director/plan?solo_nuevo=true"] --> D2["director.generar_plan<br/>métricas (Business Discovery) + tendencias (web_search, gpt-4.1-mini)<br/>+ informe + fichas CRM + reglas + créditos×0.7"]
    D2 --> D3["gpt-4.1 → JSON de piezas<br/>_validar_piezas (mes, orígenes, fichas reales)"]
    D3 --> D4[("marketing_planes = borrador")]
    D4 -->|Byron: Aprobar plan| D5["aprobar_plan (CRM)<br/>inserta piezas futuras"]
  end
  R1["contenido_reglas activas"] -->|expandir_reglas 14 días| Q
  L1["lanzamientos.detectar<br/>ficha nueva con 3+ fotos"] -->|carrusel+historia| Q
  L1 -->|reel| P0[("propuesta")]
  P0 -->|Aprobar idea| Q
  F1["Nueva pieza (CRM)"] --> Q
  D5 --> Q[("cola: por_generar")]
  subgraph Motor["2 · Motor (n8n cada 10 min → /api/motor/procesar)"]
    Q -->|máx 3 piezas, 7 días de anticipación, 240 s| M1["toma: generando"]
    M1 --> M2["¿créditos ≥ 25? · cargar ficha (lista blanca) + fotos"]
    M2 --> M3["redaccion.redactar · gpt-4.1-mini + skills<br/>revisor de frases prohibidas (1 corrección)"]
    M3 --> M4{"origen / tipo"}
    M4 -->|ugc_ia| V1["Marketing Studio UGC · avatar Byron 2.0 (40/75 cr)"]
    M4 -->|marca_personal| V2["text2image_soul_v2 · Soul Byron 2.0 (~0.12 cr)"]
    M4 -->|render IA| V3["nano_banana_pro (1–2 cr)"]
    M4 -->|crm con fotos| V4["foto real (0 cr)"]
    V2 & V3 & V4 -->|reel| V5["video_desde_imagen: kling3_0 → veo3_1_lite → seedance_2_5"]
    V2 & V3 & V4 -->|post/carrusel/story| V6["Pillow: portada, láminas, cierre WhatsApp, historia"]
    V1 & V5 & V6 --> S1[("Storage ai-generated-ads/contenido-ia/{id}/…")]
    S1 --> M5{"requiere_aprobacion"}
  end
  M5 -->|sí| A1[("por_aprobar")]
  M5 -->|no| P1[("pendiente")]
  A1 -->|Byron: Aprobar| P1
  subgraph Pub["3 · Publicación"]
    P1 --> N1["n8n cada 2 min<br/>GET CRM /api/post-pro/schedule?secret=…"]
    N1 --> N2["publicando → Graph API v22.0"]
    N2 --> IG["IG: post / carrusel / REELS (rupload) / STORIES"]
    N2 --> FB["FB: /photos · /feed multi-foto · /videos"]
    IG & FB --> OK[("publicado + publicaciones_postpro")]
    N2 -->|fallo| E1[("pendiente (<3) / error")]
  end
```

### 5.2 Ciclo `motor.procesar()` paso a paso
1. Toma el candado del proceso (`threading.Lock`). Si está ocupado, devuelve `{ocupado}`.
2. **`expandir_reglas`:**
   - para cada regla activa, crea filas `por_generar` desde hoy hasta 14 días adelante (o hasta `fecha_fin`), en los días de `dias_semana` y a la `hora` de Ecuador;
   - usa `insert … on_conflict=regla_id,fecha_programada` con `ignore-duplicates`;
   - `propiedad_source` e `id` salen de la regla o se ponen en `auto` (o en `marca_personal`).
3. **`lanzamientos.detectar`**. Se ignoran sus errores para no frenar la producción.
   - Revisa las fichas creadas desde `LANZAMIENTOS_DESDE` (por defecto 2026-09-20 -05:00):
     - `properties` con `estado=disponible`;
     - `propiedades_admin` con `estado=activo`;
     - `catalogo_321` con `activo=true` y `categoria != muebles`.
   - Con **3 o más fotos** y sin un lanzamiento previo (`parametros->>lanzamiento`), crea:
     - un carrusel D+1 a las 19:00 (`por_generar`);
     - una story D+2 a las 12:30 (`por_generar`, solo IG);
     - un reel D+3 a las 19:00 en estado **`propuesta`** (10 créditos estimados).
   - Todo con `requiere_aprobacion=true`. Evita las horas ya ocupadas con `_dia_libre`.
4. **`_recuperar_colgadas`:** las piezas `generando` con `updated_at` de más de 30 min vuelven a `por_generar`, sin sumar `intentos`.
5. **Cola:** `por_generar` con `fecha_programada ≤ ahora+7 días`, en orden ascendente, **máximo 3** piezas por corrida. Antes de cada pieza revisa el presupuesto de 240 s.
6. Toma cada pieza con un update condicional (`estado=eq.por_generar` → `generando`). Si no la consigue, la salta.
7. **`generar_pieza`:**
   - `origen='manual'` → `ErrorDefinitivo`. `ugc_ia` fuerza `tipo=reel`. Tipos válidos: `post, carrusel, reel, story`.
   - **Créditos:** `higgsfield account status`. Si hay menos de 25, lanza `ErrorDefinitivo`, **incluso para piezas de 0 créditos** (fotos reales). Ver B-9.
   - **Fuente:** lista blanca `CAMPOS_PUBLICOS` por tabla (sin propietarios, accesos ni calendarios).
     - Con `auto`, `_elegir_fuente` elige la ficha publicable **menos usada en 30 días**.
     - Las fotos salen de `galeria` (tipo foto, máximo 8). Los enlaces de Drive se convierten a `lh3.googleusercontent.com/d/…` y cada imagen se verifica con PIL. Las que no son públicas se omiten.
   - `render_ia` vale true si el origen es `creativo_ia`, o si es `crm` con `visual=render_ia`, **o si no hay fotos**. Ese último caso ocurre aunque Byron haya elegido `fotos_reales`: ver B-10.
   - **Textos:** `redaccion.redactar` con `MOTOR_MODELO_TEXTO` (por defecto `gpt-4.1-mini`), `temperature 0.8`, `response_format=json_object`.
     - Prompt: reglas duras + skills por tipo + lista de UGC o láminas + los 8 captions recientes de la línea (para no repetir).
     - Si el revisor (`skills.infracciones`) detecta frases prohibidas, pide **una** corrección.
     - Resultado: `caption_final` = caption + 3 a 5 hashtags.
   - **Visual:**
     - `ugc_ia` → `higgsfield.video_ugc` (`marketing_studio_video`, modo `ugc`, avatar fijo, 9:16, 720p, audio; 8 o 15 s; timeout de 1.800 s). El guion tiene como máximo 2,2 palabras/s (17 palabras en 8 s, 33 en 15 s).
     - `marca_personal` → `retrato_byron` (`text2image_soul_v2`, `--custom_reference_id` = Soul fijo, 1:1, 2k).
     - `render_ia` → `imagen` (`nano_banana_pro`, 1:1, con la primera foto como referencia si existe).
     - Si no, la primera foto real.
     - `reel` → `video_desde_imagen` con el cuadro vertical 720×1280 en cadena: **`kling3_0` → `veo3_1_lite` (6 s) → `seedance_2_5`** (`omni_reference`, 720p), con timeout de 1.200 s por modelo. La cadena existe porque Seedance a veces rechaza con `ip_detected`.
     - `story` → `piezas.historia` (1080×1920).
     - `post` → `portada`, o `sobre_retrato` si es marca personal.
     - `carrusel` → portada + N láminas de texto (N = max(3, fondos+1); el resumen va sobre fondo difuminado) + `cierre_whatsapp`. Si la IA no devolvió láminas, usa fotos sin texto.
     - Todo se compone con Pillow y **Montserrat** (`motor/fuentes`, licencia OFL), en naranja (232,121,43), con el pie de marca y el «WhatsApp 096 397 0078».
   - **Subida:** `Storage ai-generated-ads/contenido-ia/{pieza_id}/{01..}.jpg | reel.mp4` (upsert, URL pública).
   - **Resultado:** `generacion.creditos` = créditos antes − créditos después (medido, no estimado).
8. **Éxito:** guarda caption, `media_urls`, tipo y `generacion`, y cambia el estado a `por_aprobar` o `pendiente` según `requiere_aprobacion`. Si la fuente era `auto`, fija la ficha elegida.
9. **Error:** suma `intentos`. Es definitivo si es `ErrorDefinitivo`, `ErrorConfiguracion` o si ya van 3 intentos → `error_generacion`. Si no, vuelve a `por_generar`.
10. Guarda el resumen en `_ultimo_resumen`, que la **siguiente** llamada a `/procesar` entrega en `anterior`. El nodo n8n «Revisar Errores Definitivos» lanza un error si hay errores definitivos → workflow de alertas → correo a Byron.

### 5.3 Director (Fase 3, `director.py`)
- **Métricas** (`recolectar_metricas`):
  - Business Discovery sobre `IG_BUSINESS_ID` (por defecto la cuenta propia) con `META_INSIGHTS_TOKEN`, para la cuenta propia más los competidores activos.
  - Por cuenta calcula: seguidores, publicaciones, engagement promedio (likes + comentarios de los últimos 25), engagement rate, posts por semana (28 días), formatos y top 3.
  - Upsert en `marketing_metricas`. Las cuentas que fallan se guardan con `error`.
- **Tendencias:** OpenAI **Responses API** con la herramienta `web_search_preview` y `DIRECTOR_MODELO_INVESTIGACION` (por defecto `gpt-4.1-mini`). Devuelve un JSON con mercado, cargotectura, fechas clave, tendencias y fuentes.
- **Informe:** piezas del mes anterior por estado y crecimiento de seguidores. Como el plan se genera el día 24, el «mes anterior» del plan es **el mes en curso, todavía incompleto**.
- **Plan:** `DIRECTOR_MODELO` (por defecto **`gpt-4.1`**), temperature 0.6, `json_object`.
  - Entrada:
    - cantidades exactas: 5 × semanas de posts, carruseles e historias y 2 × semanas de reels;
    - presupuesto = 70 % de los créditos;
    - tabla de costos;
    - **todas** las fichas del CRM (sin filtrar por estado);
    - reglas activas, métricas, competencia, tendencias, informe y comentarios.
  - `_validar_piezas` descarta:
    - piezas fuera del mes o con fecha de hoy o pasada;
    - orígenes o tipos inválidos;
    - piezas `crm` sin ficha real.
  - `_validar_piezas` normaliza:
    - UGC: reel de 8 o 15 s;
    - marca personal: su propia línea;
    - calcula los créditos de cada pieza.
- **Candado:** un proceso a la vez (`_candado_plan`). Un plan `aprobado` no se regenera nunca.

### 5.4 Skills (`motor/skills/*.md` + `skills.py`)
| Trabajo | Skills que recibe |
|---|---|
| Todo | `voz-y-reglas` y `hooks` |
| post | caption |
| carrusel | caption y carrusel |
| reel | caption y reel |
| story | historia |
| plan | caption, carrusel, reel e historia |
| anuncio | anuncios-meta, segmentación-meta y reel |

- `{whatsapp}` se reemplaza por `wa.me/593963970078`.
- El **revisor** tiene 15 regex de frases prohibidas: «descubre», «sumérgete», «no dudes en», «hola», «plusvalía garantizada», «rentabilidad asegurada», «la mejor inversión», «espectacular», «increíble», «de ensueño», «potencial de renta», etc. Aplica una sola corrección. En AdsBoom, si tras corregir quedan infracciones, se guardan en `infracciones_restantes`, pero **no bloquean**.
- Las skills se basan en `coreyhaines31/marketingskills` (MIT) y están reescritas para 321.

---

## 6. AdsBoom IA (plan → aprobación → creativos → Meta)

```mermaid
sequenceDiagram
  actor B as Byron (navegador)
  participant C as CRM /api/adsboom
  participant M as Motor /api/motor/adsboom
  participant O as OpenAI gpt-4.1
  participant H as Higgsfield CLI
  participant S as Supabase
  participant A as CRM /api/ads-manager
  participant G as Meta Marketing API
  B->>C: crear_plan (ficha, objetivo, comentarios)
  C->>S: insert adsboom_planes (generando_plan)
  C->>M: POST adsboom/plan?plan_id
  M->>S: ficha (lista blanca + segmentacion_ads) + fotos
  M->>H: account status (créditos)
  M->>O: plan JSON (skills anuncio) + 1 corrección si hay frases prohibidas
  M->>M: máx 8 anuncios · máx 1 UGC · enrutar() costos (≤70 % créditos)
  M->>S: borrador (plan, creditos_estimados, costo_usd_estimado)
  B->>C: guardar_anuncios (incluir/excluir, textos)
  B->>C: aprobar_plan (= autorización de gasto)
  C->>M: POST adsboom/generar
  loop cada anuncio incluido, en serie
    M->>H: imagen_ia / video_ia / ugc_byron (o foto real, 0 cr)
    M->>S: Storage ai-generated-ads/adsboom/{plan}/{anuncio}/… y guarda el avance
  end
  M->>S: listo (creditos_usados medidos)
  B->>C: marcar_publicando
  B->>A: create_campaign (PAUSED, ABO)
  loop cada conjunto
    B->>A: search_locations / search_interests
    B->>A: create_adset (PAUSED; CONVERSATIONS si WhatsApp/IG DM)
    loop cada anuncio listo
      B->>A: create_ad (adimages/advideos → creative → ad PAUSED)
    end
  end
  B->>C: marcar_publicado (meta_campaign_id, campana_id)
  Note over B,G: Todo queda EN PAUSA. Byron activa desde el Administrador.
```

### Detalles
- **Objetivos del CRM → Meta:**

  | Objetivo del CRM | Objetivo en Meta | Destino |
  |---|---|---|
  | `mensajes_whatsapp` | `OUTCOME_ENGAGEMENT` | whatsapp |
  | `mensajes_instagram` | `OUTCOME_ENGAGEMENT` | instagram_dm |
  | `formulario` | `OUTCOME_LEADS` | form |
  | `trafico` | `OUTCOME_TRAFFIC` | web |

- **Enrutador** (`enrutar`). Presupuesto = créditos × 0,7.

  | Formato | Motor | Créditos |
  |---|---|---|
  | `foto_real`, `carrusel_real` | fotos reales | 0 |
  | `imagen_ia` | Nano Banana Pro | 2 |
  | `video_ia` 5 s / 10 s | Kling | 10 / 20 |
  | `ugc_byron` 8 s / 15 s | Marketing Studio | 40 / 75 |

  - Si los créditos no alcanzan, **baja** el formato: UGC15 → UGC8 → video10 → video5 → imagen.
  - Si ni la imagen cabe, usa un **respaldo de pago**, visible en el plan: Gemini `gemini-3-pro-image-preview` (~$0,14 por imagen, requiere `GOOGLE_AI_API_KEY`) o OpenAI `gpt-image-1` (~$0,07, 1024×1536, calidad media).
  - Una ficha sin fotos convierte `foto_real` y `carrusel_real` en `imagen_ia`.
- **Creativos:**
  - `foto_real` devuelve la URL de la foto (sin copia).
  - `carrusel_real` usa hasta 5 fotos.
  - `imagen_ia` sale en 4:5.
  - `video_ia` usa la cadena de video. Si no hay foto, primero genera un cuadro con Nano Banana (2 créditos extra).
  - `ugc_byron` es un UGC de 8 o 15 s. El media devuelto es `[video, foto]`, y la foto puede ser `""` si no hay fotos. Ver B-17.
- **Candado:** hay uno solo para `generar_creativos`. `generar_plan` no tiene candado.

---

## 7. Cadena de programación y publicación

### 7.1 Publicador programado (`GET /api/post-pro/schedule`)
**Disparadores:**
- **n8n `EUOjH9vDVTkvaGnl` «321 Post Pro - Publicar Programadas».** Tiene 2 nodos: Schedule cada 2 min → HTTP Request GET a `https://crm.321archlab.com/api/post-pro/schedule?secret=<valor pegado en el nodo>`.
  - **No usa credencial de n8n** y **no tiene `errorWorkflow`**.
  - **No está exportado** en `listapro/n8n/workflows/`.
  - ~720 ejecuciones al día.
- **Vercel Cron:** diario a las 14:00 UTC.

**Algoritmo:**
1. Valida el secreto: header `Bearer` o `?secret`, igualdad simple (sin comparación en tiempo constante).
2. Selecciona `estado='pendiente' AND fecha_programada ≤ now`, hasta **10** piezas, en orden ascendente.
3. Para cada pieza, **en serie**:
   1. update `estado='publicando', intentos=intentos+1`, sin condición de estado;
   2. para cada plataforma:
      - **Instagram** (`META_INSTAGRAM_USER_ID`):
        - `post`: `/media` (`image_url`, caption) → consulta `status_code` cada 2 s (hasta 30 veces) → `/media_publish`;
        - `carrusel` (solo con 2 o más medios): hijos `is_carousel_item` (solo imágenes) → contenedor `CAROUSEL` → `publish`;
        - `story`: `/media` con `media_type=STORIES` (`video_url` o `image_url`) → consulta (hasta 60 veces) → `publish`;
        - `reel`: `/media` (`REELS`, `upload_type=resumable`) → descarga el binario (Drive o URL) → `POST rupload.facebook.com/ig-api-upload/v22.0/{container}` → consulta (hasta 60 veces) → `publish`.
      - **Facebook** (`META_PAGE_ID`; las stories se saltan):
        - video → `/{page}/videos` con `file_url` (video normal, **no Reel de FB**);
        - una imagen → `/{page}/photos`;
        - varias imágenes → `/photos published=false` para cada una → `/{page}/feed` con `attached_media`.
   3. Registra en `publicaciones_postpro`.
   4. Pasa a `estado='publicado'` y guarda `resultado`.
   5. Si hay error: vuelve a `pendiente` si `intentos < 3`; si no, pasa a `error`. Guarda `error_mensaje`.
4. Responde 200 con el resumen **aunque haya fallos**. Por eso n8n nunca alerta.

### 7.2 Publicación inmediata (`POST /api/post-pro/publish`, Estudio manual)
- Es la misma lógica, pero con **una plataforma por llamada**. La UI hace un bucle por plataformas.
- **`story` se publica como `REELS`**: el arreglo de historias solo existe en el publicador programado. Además, una story de imagen intenta subirse como video. Ver B-6.
- Soporta hijos de video en el carrusel de IG.

### 7.3 Almacenamiento (Supabase Storage)
| Bucket | Quién escribe | Contenido | Limpieza |
|---|---|---|---|
| `ai-generated-ads` (público) | Motor (`contenido-ia/{id}/`, `adsboom/{plan}/{anuncio}/`) · CRM (`temp/ai_*.jpg`, `reels/reel_*.mp4`) | Piezas IA, creativos AdsBoom, imágenes IA y reels clásicos | Solo `temp/` se borra al crear el anuncio o con `delete_ai_image`. El resto **crece sin límite**. |
| `post-pro-temp` (público) | CRM `schedule_publication`, `publish`, `upload` | Videos de Drive convertidos a URL directa | `publish` limpia. **`schedule_publication` nunca limpia**: `tempPaths` del publicador siempre está vacío. |
| Disco del contenedor `postpro-321` | `main.py` legacy | `generated/`, `uploads/` | Nunca. Es efímero en cada redeploy. |
| Volumen Railway `/data/higgsfield` | CLI | Sesión y refresh token rotado | Persistente (necesario). |

---

## 8. Meta Graph API: todos los usos

Todos los usos van a `graph.facebook.com/v22.0`.

| Uso | Dónde | Token | Endpoints |
|---|---|---|---|
| Publicar en IG | `post-pro/schedule`, `post-pro/publish` | `META_PAGE_ACCESS_TOKEN` | `/{ig}/media`, `/{container}?fields=status_code`, `/{ig}/media_publish`, `rupload.facebook.com/ig-api-upload` |
| Publicar en FB | ídem | ídem | `/{page}/photos`, `/{page}/feed`, `/{page}/videos` |
| Crear anuncios | `ads-manager` (y el legacy `post-pro/ads`) | ídem + `META_AD_ACCOUNT_ID` | `/{act}/campaigns`, `/{act}/adsets`, `/{act}/adimages`, `/{act}/advideos`, `/{act}/ads`, `/search?type=adinterest|adgeolocation`, `/{page}?fields=instagram_business_account` |
| Controlar anuncios | `ads-manager` (pause/resume), `adsboom/metricas` POST, `post-pro/ads` | ídem | `POST /{id}` con `status` |
| Insights de Ads | `adsboom/metricas` GET, `ads-manager sync_metrics`, `post-pro/ads sync_metrics` | ídem | `/{act}`, `/{act}/insights` (con `time_increment`, `level`, `filtering`), `/{act}/campaigns|adsets|ads` |
| Business Discovery | `motor/director.py` | `META_INSIGHTS_TOKEN` (Railway) | `/{IG_BUSINESS_ID}?fields=business_discovery.username(…)` |
| Bot de comentarios y DMs | n8n (fuera de alcance, ver 01) | credencial `Meta Graph 321 INMO` | — |

**Observaciones:**
- El token viaja en la **query string** en casi todas las llamadas GET y en algunas POST. Puede quedar en los logs de Vercel y en los de Meta.
- Los anuncios se crean con `special_ad_categories: []`. Hay que verificar si los anuncios inmobiliarios en Ecuador exigen la categoría `HOUSING`: de ser así, Meta puede rechazarlos o suspender la cuenta.
- `create_adset` fuerza `age_min ≤ 25` y `age_max = 65` (restricción de Advantage+ Audience). **La segmentación de edades que propone AdsBoom IA se ignora.**
- `instagram_user_id` en el creativo solo se envía si existe `META_IG_USER_ID`. Esa variable **no aparece** en `.env.local`, donde sí está `META_INSTAGRAM_USER_ID`. Ver B-15.

---

## 9. Higgsfield (solo CLI, créditos del plan)

- **Instalación:** en el `Dockerfile`, con `curl -fsSL https://raw.githubusercontent.com/higgsfield-ai/cli/main/install.sh | sh` (**sin fijar versión**). Además, `ENV HIGGSFIELD_DIR=/data/higgsfield`.
- **Sesión:** `preparar_sesion()` se ejecuta al importar `motor/api.py`.
  - Si no existe `credentials.json` en el volumen, lo crea a partir de `HIGGSFIELD_SESSION_B64` (JSON `{credentials, config}` en base64).
  - Enlaza `~/.config/higgsfield` al volumen, para que la rotación del refresh token sobreviva a los reinicios.
- **Comandos:**

  | Uso | Comando |
  |---|---|
  | Créditos | `account status --json` (60 s) |
  | Generar | `generate create <modelo> --prompt … [extra] --wait --json`, luego descarga `result_url` |
  | Soul | `soul-id list` (verifica `SOUL_BYRON` con `status=completed`) |
  | Avatar | `marketing-studio avatars list` (verifica `AVATAR_BYRON`) |

- **Modelos:**
  - `nano_banana_pro` (imagen con referencia opcional);
  - `text2image_soul_v2` (Soul, `--custom_reference_id`, 2k);
  - `marketing_studio_video` (modo `ugc`, `--avatars @archivo.json`, `--generate_audio true`);
  - `kling3_0`, `veo3_1_lite`, `seedance_2_5` (video desde imagen, 9:16).
- **Personaje fijo:** Soul `a9238991-…` y avatar `4830213f-…` como valores por defecto. El código **nunca elige otro**, pero `HIGGSFIELD_SOUL_ID` y `HIGGSFIELD_AVATAR_ID` los reemplazan si alguien los cambia en Railway. Ver R-9.
- **Costos medidos** (doc 03), en créditos:

  | Generación | Créditos |
  |---|---|
  | Imagen | 1–2 |
  | Soul | 0,12 |
  | Kling 5 s | 10 |
  | Veo 3.1 Lite 6 s | 6 |
  | Seedance 5 s | 35 |
  | UGC 8 s | 40 |
  | UGC 15 s | 75 |

  - La cadena de video puede terminar en Seedance: **35 créditos en lugar de 10**, sin aviso previo.
  - El estimado de Kling 10 s (20) no está medido.

---

## 10. OpenAI y otros modelos: dónde y cuánto

| Componente | Modelo | Llamadas | Costo aproximado |
|---|---|---|---|
| Motor · textos de pieza (`redaccion.py`) | `gpt-4.1-mini` (`MOTOR_MODELO_TEXTO`) | 1–2 por pieza (~4–6k tokens de entrada por las skills) | ~$0,003–0,006 por pieza → ~30 piezas/mes ≈ **$0,15** |
| Director · tendencias | `gpt-4.1-mini` + `web_search_preview` (Responses) | 1 por plan | Llamada a la herramienta de búsqueda (~$0,025–0,03) + tokens ≈ **$0,05** |
| Director · plan | `gpt-4.1` (`DIRECTOR_MODELO`) | 1 por plan o por ajuste; la entrada incluye **todas** las fichas del CRM | 20–60k tokens de entrada → ~$0,05–0,15 por plan; con 2–3 ajustes al mes ≈ **$0,5** |
| AdsBoom IA · plan | `gpt-4.1` (`ADSBOOM_MODELO`) | 1–2 por plan | ~$0,03–0,06 por plan |
| AdsBoom IA · respaldo de imagen | `gpt-image-1` o Gemini `gemini-3-pro-image-preview` | Solo sin créditos | $0,07 / $0,14 por imagen |
| CRM · captions del Estudio manual | `gpt-4.1-mini` | Por clic | Céntimos |
| CRM · AdsBoom clásico | `gpt-4.1-mini` (plan y guion), `gpt-image-1` 1024 medio (~$0,04), Imagen 3 (~$0,03–0,04), `tts-1` ($15 por 1M de caracteres) | Por clic | Céntimos por uso |
| `main.py` legacy | `gpt-4o-mini` | Endpoints sin autenticación | Riesgo de abuso |
| TTS legacy | edge-tts (gratis) | — | $0 |

**Total OpenAI estimado del departamento:** **~$1–3 al mes** con el ritmo acordado (27–30 piezas + 1 plan + algunos planes de Ads). Queda muy por debajo del tope de $50 decidido en 07.
- **Higgsfield:** el costo fijo del plan Plus. El ritmo del plan de octubre consume ~147 créditos de 537 disponibles.
- **Infraestructura:** Railway `postpro-321` cuesta ~$0,20 al mes y sube durante los renders.
- **Meta Ads:** el presupuesto diario que proponga la IA, normalmente $5–10 por conjunto. Solo se gasta cuando Byron activa la campaña.

---

## 11. Variables de entorno (solo nombres)

### Railway `postpro-321` (Python)
| Variable | Usada en | Nota |
|---|---|---|
| `SUPABASE_URL`, `SUPABASE_SERVICE_KEY` | `supabase_rest.py` | Service role: salta RLS. |
| `MOTOR_SECRET` | `motor/api.py` | Si está vacía, bloquea todo (401). |
| `OPENAI_API_KEY` | `OpenAI()` implícito en `redaccion`, `director` y `adsboom`; `ai_generator` legacy; detección del respaldo de AdsBoom | — |
| `MOTOR_MODELO_TEXTO`, `DIRECTOR_MODELO`, `DIRECTOR_MODELO_INVESTIGACION`, `ADSBOOM_MODELO` | Motor | Opcionales. Por defecto: `gpt-4.1-mini`, `gpt-4.1`, `gpt-4.1-mini` y `gpt-4.1`. |
| `META_INSIGHTS_TOKEN` | `director._token()` | Obligatoria para el Director (`KeyError` si falta). |
| `IG_BUSINESS_ID` | `director.py` | Por defecto, el id de @tresdosuno.inmo. |
| `HIGGSFIELD_SESSION_B64`, `HIGGSFIELD_DIR` (Dockerfile), `HIGGSFIELD_BIN` | `higgsfield.py` | Semilla de la sesión y ruta del volumen. |
| `HIGGSFIELD_SOUL_ID`, `HIGGSFIELD_AVATAR_ID` | `higgsfield.py` | Sobrescriben el personaje fijo. |
| `LANZAMIENTOS_DESDE` | `lanzamientos.py` | Fecha de corte de las fichas nuevas. |
| `GOOGLE_AI_API_KEY` | `adsboom.py` (respaldo Gemini) | Opcional. |
| `UPLOADPOST_API_KEY`, `UPLOADPOST_USER` | `main.py` legacy | Sin uso real. |
| `PORT` | `main.py` | Railway. |

### Vercel (CRM)
| Variable | Usada en |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | `lib/supabase.ts` (todas las APIs usan `getServiceClient`) |
| `POSTPRO_SERVICE_URL`, `MOTOR_SECRET` | `contenido-ia`, `marketing-ia/estrategia`, `adsboom` (proxy al motor) |
| `CRON_SECRET` (respaldo: `N8N_WEBHOOK_SECRET`) | `post-pro/schedule` |
| `META_PAGE_ACCESS_TOKEN` | publish, schedule, ads-manager, adsboom/metricas, post-pro/ads |
| `META_INSTAGRAM_USER_ID` | publish, schedule (publicación IG) |
| `META_IG_USER_ID` | ads-manager (`instagram_user_id` del creativo, `ad_sets.instagram_user_id`). **Distinta de la anterior.** |
| `META_PAGE_ID` | publish, schedule, ads-manager |
| `META_AD_ACCOUNT_ID` | ads-manager, adsboom/metricas, post-pro/ads |
| `META_PIXEL_ID` | ads-manager (`LANDING_PAGE_VIEWS`, `OUTCOME_SALES`) |
| `META_WHATSAPP_NUMBER` | ads-manager (`promoted_object` de WhatsApp; hay un valor por defecto en el código) |
| `OPENAI_API_KEY` | post-pro (captions), ads-manager |
| `GOOGLE_AI_API_KEY` | ads-manager (Imagen 3) |
| `VERCEL_URL`, `NEXT_PUBLIC_SITE_URL` | schedule (se calcula `baseUrl` y **no se usa**: código muerto) |

### n8n
| Credencial o dato | Dónde se usa |
|---|---|
| `Motor Contenido 321` (Header Auth `x-motor-secret`) | Workflows Motor y Director |
| `Gmail account` | Director (aviso a Byron) y Alertas |
| Secreto del publicador | **Pegado en la URL** del nodo HTTP del workflow `EUOjH9vDVTkvaGnl`, no en una credencial. Ver R-2. |

---

## 12. Hallazgos: bugs, brechas y riesgos

Prioridad: **P1** = esta semana · **P2** = este mes · **P3** = cuando haya tiempo.

### 12.1 Bugs
| # | Pri. | Dónde | Hallazgo | Impacto |
|---|---|---|---|---|
| B-1 | P1 | `post-pro/schedule` | Publicar en varias plataformas no es atómico. Si IG sale bien y FB falla, la pieza vuelve a `pendiente` y en la siguiente vuelta **se publica de nuevo en IG** (hasta 3 veces). | Publicaciones duplicadas en la cuenta. |
| B-2 | P1 | `post-pro/schedule` | Hasta 10 piezas en serie, con consultas de hasta 120 s (reel o story), dentro de `maxDuration=60`. Si Vercel corta la función, la pieza queda en **`publicando` para siempre**: nada la recupera y la UI no la muestra como error. Si Meta ya publicó, tampoco se registra. | Piezas perdidas o invisibles. |
| B-3 | P1 | n8n Publicador | Sin `errorWorkflow`, y el endpoint responde 200 aunque haya fallos. | Nadie se entera de un fallo al publicar. |
| B-4 | P2 | `post-pro/schedule` | Un `carrusel` con 1 solo medio o un `tipo` desconocido no publica nada en IG (`result=null`), pero la pieza se marca **`publicado`**. | Falso éxito. |
| B-5 | P2 | `post-pro/schedule` | La toma no es condicional (`update … eq id`, sin `eq estado pendiente`). Una ejecución de n8n y el Vercel Cron simultáneos, o un reintento de n8n, pueden tomar la misma pieza. | Duplicados (poco probable). |
| B-6 | P2 | `post-pro/publish` | En el Estudio manual, `story` se publica como **REELS** (el arreglo de 2026-09-19 solo se aplicó al publicador programado). | Las historias manuales salen como reels. |
| B-7 | P2 | `post-pro` · `schedule_publication` | Las piezas manuales programadas entran directo en `pendiente` (sin aprobación) y los videos de Drive copiados a `post-pro-temp` **nunca se borran**. | Uso de almacenamiento. |
| B-8 | P2 | `marketing-ia/estrategia` · `aprobar_plan` | No es atómico: select → insert → update sin comprobar el estado. Un doble clic duplica todas las piezas del mes. | Doble gasto de créditos y doble publicación. |
| B-9 | P2 | `motor.generar_pieza` | La revisión de créditos (≥ 25 y que el CLI responda) se aplica **también a piezas de 0 créditos**. Si Higgsfield se cae o se acaban los créditos, los carruseles con fotos reales también fallan (`error_generacion`). | Se frena contenido gratuito. |
| B-10 | P2 | `motor.generar_pieza` | `visual='fotos_reales'` se ignora cuando no hay fotos descargables (por ejemplo, un Drive privado): hace un render IA (2 créditos + «Imagen referencial») en vez de fallar. | Va contra lo que eligió Byron. |
| B-11 | P2 | `contenido-ia` · `actualizar_regla` | Cambiar `hora` o `dias_semana` no cancela las filas ya expandidas (14 días): quedan piezas a la hora vieja **y** a la nueva. Reactivar una regla no recrea las piezas canceladas, porque el índice único `(regla_id, fecha)` bloquea la inserción. | Duplicados o huecos. |
| B-12 | P2 | Director y AdsBoom | Si el motor se reinicia (deploy o caída), los hilos mueren: `marketing_planes` queda en `generando` (la UI no ofrece salida) y `adsboom_planes` queda en `generando_plan` (sin acción de salida). | Estados atascados. |
| B-13 | P2 | `adsboom` · `crear_plan` | Si `llamarMotor` falla después del insert, el plan queda en `generando_plan` y la UI muestra un error. | Estado atascado. |
| B-14 | P2 | AdsBoom IA · `crearEnMeta` | Se orquesta **desde el navegador**. Si se cierra la pestaña, el plan queda en `publicando` sin salida (no se puede reintentar ni descartar). Un reintento después de `fallo_publicacion` **crea otra campaña** (la parcial queda en pausa en Meta). | Campañas duplicadas y basura en la cuenta publicitaria. |
| B-15 | P2 | `ads-manager` | Hay dos variables distintas para la cuenta de IG (`META_IG_USER_ID` y `META_INSTAGRAM_USER_ID`). Si falta la primera, los anuncios no llevan identidad de Instagram. | Anuncios de IG sin la cuenta correcta o rechazados. |
| B-16 | P2 | `ads-manager` · `create_adset` | Edades forzadas a 25–65. Con el objetivo `formulario` (`OUTCOME_LEADS` + `LEAD_GENERATION`), el anuncio enlaza a la web `/contacto` sin formulario instantáneo. Con `mensajes_instagram`, el CTA queda `LEARN_MORE` con link en vez de un CTA de mensaje. Meta probablemente rechazará esas combinaciones. **Verificar con una prueba real.** | Fallos al crear en Meta. |
| B-17 | P3 | `adsboom._crear_creativo` | En un UGC sin fotos, `media[1]=""` → `create_ad` usa la URL del video como miniatura (`image_url`). | Meta rechaza el anuncio. |
| B-18 | P3 | `motor._recuperar_colgadas` | Recupera sin sumar `intentos`. Una pieza que mata al proceso (OOM en un video) se reintenta para siempre. | Bucle de gasto. |
| B-19 | P3 | Director | `_fichas_crm` envía **todas** las fichas (vendidas, inactivas y del catálogo de muebles) al plan. Solo `_validar_piezas` comprueba que la ficha exista, no que esté disponible. | Plan con fichas no publicables y prompt caro. |
| B-20 | P3 | Director | El «informe del mes anterior» se calcula el día 24 sobre el mes en curso, todavía incompleto. `date.today()` usa la hora UTC del servidor. | Informe engañoso. |
| B-21 | P3 | `schedule` | `baseUrl` y `tempPaths` son código muerto. La comparación del secreto no es en tiempo constante y el secreto se acepta por query. | Higiene. |
| B-22 | P3 | UI Contenido IA | Las piezas en estado `error` (falló la publicación) no aparecen en «Por aprobar», y la leyenda del calendario no las incluye. «Regenerar» sobre `error` **vuelve a generar** (gasta créditos) en lugar de reintentar la publicación. | Pérdida de visibilidad y gasto innecesario. |
| B-23 | P3 | `generarAhora` (CRM) | Consume `anterior` del motor. Si Byron pulsa «Generar ahora», los errores definitivos de la corrida previa **no llegan a n8n** y no se envía la alerta. | Alertas perdidas. |

### 12.2 Riesgos de seguridad y operación
| # | Pri. | Riesgo | Recomendación |
|---|---|---|---|
| R-1 | P1 | **Ninguna ruta revisa el rol.** Cualquier agente activo del CRM puede aprobar planes (gasto de créditos), activar campañas de Meta (`POST /api/adsboom/metricas` con `ACTIVE`: gasto real), borrar campañas o publicar. | Exigir `isAdmin` en las acciones que gastan dinero o publican. |
| R-2 | P1 | El secreto del publicador está pegado en la URL del nodo HTTP de n8n (visible en el workflow y en el historial de ejecuciones) y se acepta por query. | Moverlo a una credencial Header Auth, rotar `CRON_SECRET` y aceptar solo el header. Exportar el workflow al repo. |
| R-3 | P1 | Contenido de IA publicado sin revisión humana cuando `requiere_aprobacion=false` (en reglas, piezas o planes). | Mantener la aprobación activada por defecto. Considerar bloquear `false` en `ugc_ia` y `creativo_ia`. |
| R-4 | P1 | Los endpoints legacy de `main.py` son públicos: gastan OpenAI (`gpt-4o-mini`), escriben en disco y sirven `/uploads` y `/generated`. CORS `*` y un encabezado de iframe inválido. | Retirar las rutas legacy (o protegerlas con `MOTOR_SECRET`) y quitar los imports de los generadores. |
| R-5 | P2 | El prompt de `ai_generate` (AdsBoom clásico) **pide explícitamente** «prueba social», escasez («Solo quedan 2»), testimonios y «Precio de preventa». Choca con la regla «no inventar datos». | Reemplazarlo por el flujo IA con skills, o inyectar las skills `voz-y-reglas` y `anuncios-meta`. |
| R-6 | P2 | Los tokens de Meta viajan en la query string (logs). Un solo `META_PAGE_ACCESS_TOKEN` sirve para publicar y para Ads. | Mover a POST, al body o a headers donde se pueda. |
| R-7 | P2 | `special_ad_categories: []` en campañas inmobiliarias. | Confirmar la política de Meta para vivienda en Ecuador. |
| R-8 | P2 | El Dockerfile instala el CLI de Higgsfield con `curl \| sh` desde `main` sin fijar versión: un cambio aguas arriba puede romper el build o el motor. | Fijar la versión o el hash. |
| R-9 | P2 | El «personaje fijo» se puede sobrescribir con variables de entorno. | Quitar la lectura de las variables o validar que el ID sea exactamente el de Byron 2.0. |
| R-10 | P2 | Estado del motor en memoria (candados, `_ultimo_resumen`). Con más de 1 réplica o en un reinicio se pierde, y el resumen se consume una sola vez. | Llevar el estado a Supabase (tabla de corridas). |
| R-11 | P3 | Storage `ai-generated-ads` sin política de retención (videos de 5–20 MB por pieza). | Retención de 90 días para lo publicado o lo cancelado. |
| R-12 | P3 | Los workflows Motor y Director tienen `retryOnFail` con 2 intentos. Como la llamada es asíncrona, no duplica, pero `anterior` se pierde en la segunda respuesta. | Aceptable. |
| R-13 | P3 | Business Discovery depende de un token de usuario o del CRM cuyo `data_access` venció (doc 05 R4). | Vigilar las filas con `error` en `marketing_metricas`. |

### 12.3 Brechas de documentación y de proceso
- **G-1.** El workflow Publicador (`EUOjH9vDVTkvaGnl`) no está en `listapro/n8n/workflows/`, a pesar de la regla de re-exportar.
- **G-2.** `docs/06` §5 lista 4 endpoints del motor; faltan `/api/motor/adsboom/{plan|generar}`, que sí están en 04.
- **G-3.** `docs/03` no lista las variables `META_IG_USER_ID`, `META_PIXEL_ID`, `META_WHATSAPP_NUMBER`, `GOOGLE_AI_API_KEY`, `CRON_SECRET` ni las de modelo (`*_MODELO*`).
- **G-4.** `docs/03` pone el Director como «⏸ Apagado hasta aplicar el SQL 032», pero `04` y `06` lo dan por activo: el inventario está desactualizado.
- **G-5.** El Vercel Cron diario (`vercel.json`) no está documentado. Duplica al publicador de n8n.
- **G-6.** El comentario del SQL 031 dice `tipo … historia`, pero el código usa `story`.
- **G-7.** `/api/post-pro/ads`, `/api/post-pro/upload` y `delete_scheduled` son rutas sin uso: candidatas a eliminar.
- **G-8.** No hay registro de costos reales por pieza en dólares (solo créditos), aunque el plan 07 lo pide como «contador de gasto».

---

## 13. Qué sigue vivo y qué es legacy

| Componente | Estado |
|---|---|
| `motor/*` (api, motor, director, adsboom, lanzamientos, redaccion, skills, piezas, higgsfield, supabase_rest) | **Vivo** |
| `main.py`: `app`, CORS/iframe, `include_router(motor_router)`, `uvicorn` | **Vivo** (es el contenedor del motor) |
| `main.py`: el resto de las rutas, más `ai_generator`, `pdf_generator`, `image_generator`, `story_generator`, `carousel_generator`, `tts_generator`, `video_generator`, `templates/`, `static/` | **Legacy** (el CRM no lo usa; se importa al arrancar) |
| `video/` (Remotion) | Legacy (no se construye) |
| `legacy/bot-python-polling/` | Archivado (ver 01 D2) |
| CRM `/api/post-pro` (GET, captions, programar, historial), `/publish`, `/schedule` | **Vivo** |
| CRM `/api/post-pro/ads`, `/api/post-pro/upload` | Sin uso |
| CRM `/api/ads-manager` | **Vivo**: lo usan AdsBoom clásico y AdsBoom IA para crear en Meta |
| CRM `/api/adsboom`, `/api/adsboom/metricas`, `/api/contenido-ia`, `/api/marketing-ia/estrategia` | **Vivo** |

---

## 14. Recomendaciones priorizadas (todas $0 salvo que se indique)

1. **Publicador (B-1, B-2, B-3, B-5):**
   - guardar el resultado por plataforma y no repetir las que ya salieron;
   - toma condicional (`eq('estado','pendiente')`);
   - procesar 1–2 piezas por invocación;
   - recuperar las piezas en `publicando` con más de 15 min (consultando Meta antes de reintentar);
   - responder distinto de 200 o agregar un `errorWorkflow` en n8n cuando haya errores.
2. **Mover el secreto del publicador a una credencial de n8n y rotarlo** (R-2). Exportar el workflow (G-1).
3. **Control de rol** en aprobar plan, aprobar AdsBoom, activar anuncios y publicar (R-1).
4. **Apagar las rutas legacy de `main.py`** (R-4) en un deploy aparte, con punto de restauración.
5. **`aprobar_plan` atómico** (B-8) y acciones de «desatascar» para los planes en `generando`/`generando_plan`/`publicando` (B-12, B-13, B-14).
6. Omitir la revisión de créditos en piezas de 0 créditos (B-9). Respetar `fotos_reales` (B-10).
7. Arreglar las stories del Estudio manual (B-6) y unificar `META_IG_USER_ID` con `META_INSTAGRAM_USER_ID` (B-15).
8. Hacer una prueba real con cada objetivo de AdsBoom IA (formulario, IG DM) antes del primer uso (B-16).
9. Retención de Storage (R-11) y limpieza de `post-pro-temp` (B-7).
10. Actualizar `docs/03` y `docs/06` con lo que señala §12.3.
