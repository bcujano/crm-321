# Auditoría E — Repositorios hermanos de crm-321 (`C:\dev`)

Fecha: 2026-09-19 · Modo: **solo lectura** (no se instaló, ejecutó, desplegó ni escribió nada en los repos).
Los secretos **no se reproducen**: solo se nombran variables de entorno o se indica "hay un valor literal".

---

## 0. Resumen en una tabla

| Repo | Qué es | Stack | ¿Desplegado? | Datos | Relación con crm-321 |
|---|---|---|---|---|---|
| `laundry-vip` | CRM + backend de agente IA por WhatsApp para **otro negocio** (Lavandería VIP, Quito) | Next 16.3.5, React 19.3, TS 6, Tailwind 4, Biome, Vitest, Playwright, pnpm, Node 24, Zod | **Sí**: Vercel `laundry-vip.vercel.app` (proyecto `laundry-vip`) | Supabase **propio** `cvdlslltevwxprdktmfu` | **Comparte la instancia de n8n, la de Chatwoot (cuenta 3 vs cuenta 1 de 321) y la credencial de OpenAI** con 321. Su agente es un **clon recortado del agente de 321** (`iAgente 321 INMO V2`). Es la versión más madura y disciplinada del mismo patrón |
| `ia-321` | Landing de venta "321 IA" (vender el sistema de IA a otras inmobiliarias; 4 niveles $490–$2.490) | Next 15.1.6, React 19, CSS propio | **No** (sin git, sin `.vercel`, solo `dev.log` local en puerto 3400) | Ninguno | Producto comercial *sobre* crm-321 (el "demo" apunta a `crm.321archlab.com`) |
| `cotizador-321` | Cotizador público de servicios 321 (construcción, diseño, remodelación, administración, corretaje) con PDF | Next 16 (README dice 15), Tailwind 4, jsPDF, googleapis (Drive) | **Sí**: Vercel `cotizador-321` → `cotiza.321archlab.com` | **Mismo Supabase que crm-321** (`ouvbfijqyzhqnbsddbxr`), tablas `cot_*` + `leads` | Satélite: escribe **directo** en la tabla `leads` del CRM con service role; tablas creadas por `sql/021_cotizador.sql` de crm-321 |
| `cargotectura` | Sitio de presentación para inversores (casas contenedor) | Next 16.2.6, Framer Motion, GSAP, Lenis, three/R3F, Recharts, react-simple-maps | **Sí** (hay `.vercel/project.json`, proyecto `cargotectura`) | Ninguno (estático) | Marketing; solo comparte marca y WhatsApp de contacto |
| `adsboom` | SaaS de publicidad con IA ("AdsBoom", Emprendimientum) — multi-tenant, pagos | Next 16.2.1, next-intl, Supabase SSR, PayPal/PayPhone | Repo en GitHub `bcujano/adsboom`; **sin `.vercel` local** (CLAUDE.md dice Vercel `adsboom`, dominio `adsboom.emprendimientum.com`) | Supabase **propio** `gwqzbhmpetsqwvyunugh` | Independiente; su "módulo 8 Real Estate Mode" y el nombre **AdsBoom** ya viven **dentro** de crm-321 (Marketing iA → Publicidad) |
| `_realtor_pkg` | Script Node que **genera un .docx** "Realtor IA — Productos y SLA" | Node + `docx` | No aplica (documento) | Ninguno | Documento comercial de los mismos niveles de `ia-321`; menciona Retell como requisito del nivel Premium. **No contiene código de Retell ni Twilio** |
| `*.txt` sueltos | Volcados de nodos n8n y system prompts del agente 321 | — | — | — | Borradores de trabajo del workflow de 321 (abril 2026). **Uno contiene un secreto literal** (ver §8) |

---

## 1. laundry-vip — ficha general

- **Qué es:** CRM interno + backend del agente IA de WhatsApp de una lavandería B2B (clínicas, restaurantes, hoteles) en La Kennedy, Quito. Cotiza contra el catálogo real, agenda recolección/entrega, y permite al **personal** (operadores/admins) trabajar el negocio **por WhatsApp**.
- **Producción:** CRM `https://laundry-vip.vercel.app` · n8n `primary-production-ed243.up.railway.app` workflow `Bleb55WBKPfBdxVg` (59 nodos) · Chatwoot `chatwoot-production-8564.up.railway.app` **cuenta 3** · WhatsApp Cloud API (app Meta "Laundry VIP") (`docs/CONTINUIDAD.md` §1).
- **Repo:** local, sin remoto (39 commits, etiqueta `v1.0`). CI escrito (`.github/workflows/ci.yml`) pero sin GitHub aún.
- **Gate:** 216 pruebas (≈219 `it(` contados) + typecheck + lint + build. E2E Playwright **nunca ejecutado** (Chromium no descargó).
- **Variables de entorno (solo nombres, `.env.example`):** CRM → `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_DB_URL`, `TEST_DATABASE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `N8N_WEBHOOK_SECRET`, `OPENAI_COST_ALERT_DAILY_USD`. Solo n8n → `CRM_BASE_URL`, `OPENAI_API_KEY`, `CHATWOOT_BASE_URL`, `CHATWOOT_API_TOKEN`, `CHATWOOT_ACCOUNT_ID`, `WHATSAPP_CLOUD_API_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_VERIFY_TOKEN`.
- **Integraciones:** WhatsApp Cloud API (Graph v22.0), Chatwoot (bandeja humana), n8n (AI Agent LangChain + OpenAI `gpt-4.1-mini`, audio con `gpt-transcribe` — prohibido `whisper-1` por prueba), Postgres de Supabase para memoria de n8n. **No hay Retell ni Twilio ni llamadas de voz** (búsqueda `retell|twilio|call` sin resultados en código).
- **Reglas del repo (CLAUDE.md):** máx. 300 líneas por archivo; sin ORM ni librería de fechas (`Intl`, Quito UTC-5); el CRM **no llama a OpenAI** (lo hace n8n); `src/app/**` nunca importa el cliente admin de Supabase directo, pasa por `src/server/**`; migraciones nunca se editan; "nada de dinero por WhatsApp"; n8n se cambia **por MCP con operaciones puntuales**, nunca reimportando; **"No se toca nada de 321. Nunca."**

### 1.1 Arquitectura del agente (de `docs/CONTINUIDAD.md` §2)

```
WhatsApp → Meta (app Laundry VIP) → Chatwoot cuenta 3 → webhook → n8n
  Filtro Chatwoot → Filtro Humano (etiqueta «humano» apaga el bot)
  → WhatsApp Inicio → Debounce 30 s (relee Chatwoot, aborta si no es el último) → combina textos
  → texto | audio (gpt-transcribe) | imagen (visión → hechos estructurados)
  → Verificar Operador (CRM) → ¿Es Operador?
       sí → Agente Operador (prompt de planta + nivel, memoria aparte)
       no → Agente Laundry VIP (clientes)
  → Extraer JSON (parser robusto + GUARDIA anti-alucinación) → respuesta por Chatwoot
                                   → ¿escalar? → etiqueta humano + nota
                                   → Registrar cliente y conversación en el CRM
Resumen 8:00 (L-S) → datos del CRM → un mensaje por admin → ¿escribió en < 23 h?
       sí → texto libre · no → plantilla resumen_diario_admin
```

Toda la "fontanería" (debounce, audio, imagen, parser `Extraer JSON`, filtro humano) **viene del agente de 321**; lo nuevo y valioso para portar de vuelta es: **lista blanca con niveles, agente interno, guardia, resumen diario con ventana 24 h, registro en CRM por acciones tipadas, límites de uso/costo y la disciplina de pruebas**.

---

## 2. laundry-vip — deep dive por funcionalidad

### 2.1 Lista blanca de WhatsApp (el mecanismo clave)

**Qué hace:** un número en la tabla `operador_whitelist` deja de ser "lead" y pasa a hablar con un **agente interno** que opera el CRM por WhatsApp, con permisos por nivel decididos **en el servidor**, no en el prompt.

**Datos**
- Tabla: `supabase/migrations/0002_catalogo_y_configuracion.sql:48-54` → `id`, `telefono` (único, `CHECK` E.164 `^\+[1-9][0-9]{7,14}$`), `nombre`, `activo` (bool), `created_at`.
- Niveles: `supabase/migrations/0007_nivel_operadores.sql:6-8` → `nivel text not null default 'operador' check (nivel in ('operador','admin'))`.
- Ventana de Meta: `supabase/migrations/0008_ultimo_mensaje_autorizados.sql:6` → `ultimo_mensaje_en timestamptz`.
- RLS activado en `0005_rls.sql:10` (deniega todo; el servidor usa service role).

**Cómo se agrega un número (CRM, pantalla Configuración)**
- UI: `src/components/configuracion/lista-blanca.tsx` — `NIVELES` (l. 21) con ayuda en pantalla; `AccionesOperador` (l. 34) → Pausar/Activar y Quitar con `confirm()`; `SelectorNivel` (l. 73) cambia nivel en caliente; `ListaBlanca` (l. 102) formulario de alta con `useActionState`.
- Server actions: `src/app/(dashboard)/configuracion/actions.ts:71` `agregarOperadorWhitelist` → exige permiso `configuracion` (solo superadmin, `src/lib/permisos.ts:24`), normaliza el teléfono con `normalizarTelefono` (`src/lib/telefono.ts:7`: quita el 0 nacional, antepone 593, valida 8–15 dígitos).
- Repo: `src/server/configuracion/repo.ts` — `listarWhitelist` (l. 53), `agregarOperador` (l. 64, **upsert por teléfono** con `activo: true`), `cambiarActivoOperador` (l. 76), `cambiarNivelOperador` (l. 86), `eliminarOperador` (l. 96), `esOperadorActivo` (l. 103).

**Cómo se usa en cada mensaje (n8n → CRM)**
1. Nodo `Verificar Operador` (HTTP POST al webhook del CRM, acción `verificar_whitelist_operador`, teléfono = `+{wa_id}`) — generado en `n8n/generador/operador.cjs:70-89`, `onError: continueRegularOutput` (si el CRM falla, sigue como cliente).
2. Handler: `src/server/webhook/handlers/cliente.ts:89-115` → busca `telefono` + `activo=true`; **si existe, actualiza `ultimo_mensaje_en = now()`** (así el sistema sabe si la ventana de 24 h de Meta está abierta); responde `{es_operador, nombre, nivel}`.
3. IF `¿Es Operador?` (`operador.cjs:90-111`) → rama `Agente Operador` (clon del nodo de clientes con **otro system prompt** `n8n/prompt-operador-laundry.md` y **memoria separada** `sessionKey = operador_{wa_id}`, `operador.cjs:113-133`) o rama clientes.
4. Tools del agente interno (`operador.cjs:12-67`): `cotizar_prendas_operador`, `registrar_cliente_presencial`, `actualizar_registro`, `consultar_pedido`, `buscar_pedidos`, `avanzar_estado`, `registrar_conteo`, `consulta_admin` (SOLO ADMIN), `generar_reporte` (SOLO ADMIN). El `telefono_operador` lo inyecta n8n desde `wa_id`, **no lo decide el modelo**.
5. Permisos reales: `src/server/webhook/handlers/permisos.ts:13` `RANGO = {operador:1, admin:2}`; `exigirNivel()` (l. 15-46) vuelve a leer la whitelist en **cada acción** y rechaza con `OPERADOR_NO_AUTORIZADO` (403) y un mensaje humano ("Eso solo lo puede pedir un administrador…"). `firma()` (l. 49) deja "Por WhatsApp: Nombre (+593…)" en el historial.
6. Memoria de trabajo del operador: `handlers/operador.ts:20-50` `recordarUltimoPedido`/`ultimoPedidoDe` guardan `ultimo_pedido_id` en `conversaciones.contexto`, para que "corrige: eran 4, no 5" edite **el mismo** registro (`actualizarRegistro`, l. 133-203, reemplaza ítems declarados, nunca duplica).
7. Efectos colaterales de estar en la lista: **no consume cuota diaria** (`src/app/api/webhook/route.ts:75-87` + `rate-limit.ts:63` `esOperadorConocido`), **no cuenta como lead** en el embudo (`src/server/dashboard/leads.ts:52` y `:95`) y **no se registra como cliente** en cada turno (`n8n/generador/crm.cjs:12-15`).
8. Regla dura: **nada de dinero por WhatsApp** — pagos, montos, discrepancias, cancelar y borrar no existen como acciones del webhook; el prompt del operador lo repite (`prompt-operador-laundry.md:125`) y una prueba verifica que ninguna tool mueva dinero.

### 2.2 WhatsApp directo con el dueño/admins: resumen diario 8:00 y consultas

- **Consultas bajo demanda** (admin escribe por WhatsApp): `src/server/webhook/handlers/admin.ts:123-161` `consultaAdmin` con 5 consultas: `resumen`, `atencion` (discrepancias, esperando pago, recolectados sin contar), `cola_manana`, `leads_calientes`, `clientes_top` (top 5 facturación 30 días + 5 que dejaron de pedir, l. 67-121). Son **las mismas cifras del dashboard** (reutiliza `tablero()` y `embudoLeads()`).
- **Resumen proactivo**: `resumenDelDia` (`admin.ts:29-51`) + `resumenDiario` (l. 171-193) que devuelve la lista de admins activos con `dentro_de_ventana = ahora - ultimo_mensaje_en < 23 h` (`VENTANA_META`, l. 164; margen de 1 h bajo las 24 h de Meta).
- **n8n** (`n8n/generador/resumen.cjs`): cron `0 8 * * 1-6` (l. 67, zona America/Guayaquil) → `Datos Resumen CRM` → Code "Un Mensaje por Admin" (l. 11-43, arma texto libre **y** los 7 parámetros de plantilla) → IF `¿Dentro de 24 h?` → `Enviar Resumen WhatsApp` (texto libre por Graph API) **o** `Enviar Resumen Plantilla` (`resumen_diario_admin`, categoría Utilidad, idioma `es`). Ambos con `onError: continueRegularOutput`.
- **Por qué así:** Meta acepta el texto fuera de ventana y luego falla en silencio; por eso se decide **antes** con el dato del CRM. Texto libre dentro de ventana = sin costo de plantilla.
- Pendiente en laundry: la plantilla no está aprobada y **no hay ningún admin en la lista** (hoy el resumen no le llega a nadie).

### 2.3 Sistema de notificaciones y escalamiento

- **Escalamiento a humano:** el JSON del agente trae `escalar_humano`; n8n pone la etiqueta `humano` en Chatwoot + nota privada, y `Filtro Humano` apaga el bot en esa conversación (patrón heredado de 321). Enlaces a Chatwoot desde el CRM: `src/lib/chatwoot.ts:5-16` (bandeja, conversación por id, búsqueda por teléfono).
- **Alerta de costo OpenAI una sola vez al día:** `src/server/webhook/cost-tracking.ts:19-58` acumula tokens/costo en `uso_openai_diario` y devuelve `debe_alertar=true` **solo** en la llamada que cruza el techo (`limite_costo_diario_openai_usd` en Configuración); se reporta vía `registrar_evento_entrante` (`handlers/cliente.ts:19-43`).
- **Registro de errores:** `route.ts:41-53` inserta en `errores_agente` (tabla con índice parcial "sin resolver", `0004_agente.sql:38-49`); nunca tumba la respuesta.
- **Tope diario por teléfono** (anti-bucle y anti-abuso): `rate-limit.ts:25-51` + tabla `mensajes_diarios`; se aplica **antes** de despachar (429 `LIMITE_DIARIO_ALCANZADO`).
- **Idempotencia:** `eventos_procesados.dedupe_key` único = `message_id` de Chatwoot; el `23505` se traduce a `ya_procesado: true` (`handlers/cliente.ts:19-43`).

### 2.4 Guardia anti-alucinación (agentic safety)

- `n8n/generador/guardia.cjs:1-42`: activa `returnIntermediateSteps` en ambos agentes y, dentro de `Extraer JSON`, **reemplaza la respuesta** si (a) el modelo confirma una escritura (`crear_pedido`, `registrar_*`, `avanzar_estado`…) sin que la tool haya devuelto `"ok": true` en ese turno, o (b) escribe un UUID que no salió de ninguna observación de tool. Para clientes además escala a humano. Nació de un incidente real: "✅ Orden registrada" con ID y monto inventados.
- Complemento en prompts: "REGLA DE ORO — nada se da por hecho sin la herramienta" (`prompt-operador-laundry.md:71`).

### 2.5 Backend del agente: un solo endpoint tipado

- `src/app/api/webhook/route.ts`: secreto `x-webhook-secret` comparado con `timingSafeEqual` **antes de leer el cuerpo** (l. 18-30, 58), Zod del sobre, tope diario, despacho, errores a tabla.
- Registro de acciones: `handlers/index.ts:24-43` (`Record<Accion, Manejador>`); "añadir una acción es añadir su schema y su entrada; `route.ts` no cambia nunca". `despachar()` (l. 45-61) valida parámetros con Zod por acción (`schemas.ts`) y devuelve un error legible por el modelo (`PARAMETROS_INVALIDOS: campo: motivo`).
- Sobre único de respuesta: `src/server/webhook/respuesta.ts` → `{ok:true,data}` | `{ok:false,error:{code,message}}` con catálogo cerrado de códigos.
- **Registro en CRM en cada turno** (`n8n/generador/crm.cjs`): `find_or_create_client` + `sincronizar_memoria_conversacion` con `contexto` = temperatura, necesidad, próxima acción, último mensaje, última respuesta, escalado, tool usada y URL de Chatwoot (l. 28-41). Todo lead queda, compre o no (patrón tomado **del CRM WEB de 321**).
- **Nombre provisional de WhatsApp:** `handlers/cliente.ts:117-193` — el nombre del perfil entra como provisional; el que diga el cliente lo reemplaza; **lo editado a mano en el CRM nunca se pisa** ("solo rellena huecos").
- Datos de negocio desde Configuración, no del prompt (`proximaVentana`, `cliente.ts` final): el dueño cambió la tarifa y el prompt tenía otra escrita.

### 2.6 Dashboards

- Inicio `src/app/(dashboard)/page.tsx` (276 l.): tarjetas Discrepancias abiertas, Recolecciones hoy, Facturado/Estimado 30 días, Clientes; bloque rojo "Requieren atención" (congelados, esperando pago, sin contar); Cola de hoy con próxima ventana; Pedidos por estado; **embudo de leads** (`src/components/dashboard/leads.tsx`, lógica pura `resumirEmbudo` en `src/server/dashboard/leads.ts:42-84`: leads hoy, 30 días, convertidos, tasa, calientes sin pedido, escalados, lista de 8 sin pedido). Todo en una sola pasada (`server/dashboard/repo.ts`).
- Otras pantallas: `cola`, `pipeline` (kanban a pantalla completa), `pedidos`, `clientes` (ficha con tarjeta **"Conversación con el agente"** `src/components/clientes/conversacion.tsx`: lo que el agente dejó en el último turno + "Abrir en Chatwoot"), `reportes`, `servicios` (catálogo), `usuarios`, `configuracion`. Exportación CSV solo superadmin/admin (`server/exportar/`, rutas `/clientes/exportar`, `/pedidos/exportar`, LOPDP).

### 2.7 Checklists

- `docs/CHATWOOT_Y_WHATSAPP.md`: **checklist de lanzamiento** WhatsApp Cloud API → Meta Ads CTWA → Chatwoot → n8n → OpenAI → CRM, más **prueba de humo** de 7 pasos (incluye "pídele que borre algo: debe negarse").
- `docs/PENDIENTES_PRODUCCION.md`: lista viva de deudas (checkboxes).
- `docs/CONTINUIDAD.md`: traspaso entre sesiones con "prompt para abrir la siguiente sesión", "verificación en 1 minuto", decisiones del dueño (no revertir) y **fallos ya encontrados (no reintroducir)**. Es el equivalente del `06-estado-y-continuacion.md` de este proyecto, pero con dos secciones que conviene copiar: *Decisiones del dueño* y *Fallos ya encontrados*.
- Operativo: discrepancia de conteo en planta congela el pedido (`server/pedidos/verificacion.ts`), "nunca se cobra en silencio un monto distinto".

### 2.8 Pruebas

- **Vitest** (`vitest.config.ts`): carga `.env.local` con `process.loadEnvFile` (Node 24) para usar las mismas credenciales; alias `@`; `tests/unit` (lógica pura: teléfono, ventana, embudo, permisos, CSV, env, proxy) y `tests/integration` (contra la base real: webhook, pedidos, cotizar, niveles, operador, esquema…).
- Las pruebas de integración llaman **directo al handler** `POST` de la ruta con un `NextRequest` (`tests/integration/webhook.test.ts`) — no necesitan servidor.
- `tests/util/corrida.ts:15-22`: id aleatorio por corrida y prefijo telefónico de prueba `+5939…` → **ninguna prueba usa un número real** (lección: una prueba borró la conversación real del dueño).
- **Prueba del workflow n8n** `tests/unit/workflow-laundry-agente.test.ts`: el JSON exportado no arrastra nada de 321, solo usa credenciales permitidas, escucha en su ruta, usa `gpt-transcribe`, tiene exactamente las tools esperadas, **prompts idénticos a los `.md`** y **cero llaves literales**.
- **Playwright** (`playwright.config.ts`): proyectos `preparar` (login y guarda `storageState`), `panel` (con sesión) y `anonimo` (redirige a login); `webServer` espera `/api/health`. Escrito, **no ejecutado**.
- `scripts/check-integraciones-env.ts`: valida forma (no red) de las 9 variables de n8n; sale 1 nombrando la que falla.

### 2.9 Calidad y seguridad

- **Biome 2.5.13** (`biome.json`): formatter + linter `recommended`, respeta `.gitignore`, comillas simples, sin punto y coma, ancho 100, soporte de directivas Tailwind. Scripts `lint = biome check .`, `format = biome check --write .`.
- **CI** `.github/workflows/ci.yml`: install congelado → typecheck → lint → test → build → e2e, con secretos por nombre.
- `next.config.ts`: cabeceras `X-Content-Type-Options: nosniff` y `Referrer-Policy: strict-origin-when-cross-origin` en todas las rutas.
- `src/proxy.ts` (Next 16 reemplaza `middleware.ts`): si hay cookies `sb-*` rotas las **borra** antes de redirigir (evita el bucle login↔panel); excluye `/api` del matcher (el webhook se autentica con su secreto).
- `src/lib/auth.ts:13-40` `verifyAuth` nunca lanza; staff inactivo = anónimo. `src/lib/permisos.ts` separa "qué se ve" de "qué se puede" (el servidor decide siempre).
- `src/lib/env.ts:19` validación Zod de variables por fase; `/api/health` reporta la fase compilada (sirvió para detectar un servidor zombi).

---

## 3. Cómo portar cada idea a crm-321 (con el estado actual de crm-321)

Estado relevante de crm-321 (lectura rápida): Next 16 + React 19 + TS 5.9, **sin scripts de lint/test** (solo `dev/build/start`), sin Vitest/Biome/CI; `src/app/api/webhook/route.ts` es **un solo archivo de 472 líneas** (ya usa `timingSafeEqual` con `x-webhook-secret`); tabla `agents` con roles `superadmin/admin`; rutas Retell (`src/app/api/retell/{call,inbound,schedule,status,webhook}`); cron Vercel solo para `/api/post-pro/schedule`; el agente de 321 en n8n notifica a Byron **por Gmail** y registra en Google Sheets + CRM WEB (ver `C:\dev\crm_nodes.txt`).

| Idea de laundry-vip | Cómo portarla a crm-321 | Archivos a crear/tocar en crm-321 |
|---|---|---|
| **Lista blanca + niveles** | Migración nueva `sql/0xx_whatsapp_autorizados.sql` (tabla `whatsapp_autorizados`: `telefono` E.164 único, `nombre`, `nivel` `asesor`/`admin`, `activo`, `ultimo_mensaje_en`, `agent_id` FK opcional a `agents`). UI en `settings` (tarjeta `bg-white rounded-xl border border-border`, color `accent`). Server actions con normalización E.164 (copiar `telefono.ts`) | `src/app/settings/…`, `src/lib/telefono.ts`, nuevo `src/lib/whatsapp-autorizados.ts` |
| **Verificar número en cada mensaje** | Nueva acción `verificar_autorizado` en el webhook; en el workflow 321 insertar `Verificar Autorizado` + IF antes del agente, **como workflow nuevo o por MCP con operaciones puntuales**, respetando la regla de proceso (simulado → activar → evento real → registro → re-export) | `src/app/api/webhook/route.ts`, workflow `kdtUTHuszghCNPQ1` |
| **Agente interno para Byron/asesores** | Clonar el nodo AI Agent con prompt "interno", memoria `interno_{wa_id}` y tools de solo lectura: leads calientes, citas de hoy/mañana, seguimientos vencidos, resumen de Marketing iA pendiente de aprobar. Permisos por `exigirNivel()` en servidor. Nada de borrar/pagos por WhatsApp | nuevo `src/server/webhook/permisos.ts`, handlers de consulta |
| **Resumen diario 8:00 con ventana 24 h** | Acción `resumen_diario` + rama n8n cron → IF ventana → texto libre o plantilla Utilidad. Reemplaza/complementa el "Notificar Email Byron" (Gmail). Byron solo gerencia 1–2 veces al mes: un resumen diario o semanal por WhatsApp encaja | webhook + n8n (4 nodos) |
| **Guardia anti-alucinación** | Pegar el bloque de `guardia.cjs` en el `Extraer JSON` del agente 321 con la lista de tools de escritura de 321 (agendar cita, registrar lead, cotización) | solo n8n |
| **Registro de acciones + Zod + sobre único** | Partir `route.ts` (472 l.) en `src/server/webhook/{schemas,handlers/*,respuesta}.ts`; Zod por acción; `route.ts` solo autentica y despacha | refactor interno, sin cambiar contrato con n8n si se mantiene `accion` |
| **Idempotencia, tope diario, costo OpenAI, errores_agente** | 4 tablas pequeñas + 2 módulos (`rate-limit.ts`, `cost-tracking.ts`); alerta de costo una vez al día al WhatsApp de Byron | `sql/`, `src/server/webhook/` |
| **Nombre provisional y "solo rellenar huecos"** | En `upsertLeadByPhone` (`src/lib/leads-service.ts`) no pisar campos editados por un asesor; nombre de perfil como provisional | `leads-service.ts` |
| **Embudo de leads sin internos + tarjeta "Conversación con el agente"** | Excluir números autorizados de métricas; en `leads/[id]` mostrar temperatura, necesidad, próxima acción, último mensaje y "Abrir en Chatwoot" (cuenta 1) | `src/app/leads/[id]/page.tsx`, dashboard |
| **Pruebas + Biome + CI** | `vitest` con `loadEnvFile`, pruebas unitarias de lógica pura primero (normalización de teléfono, scoring, secuencias), luego integración llamando al handler; Biome en modo "solo archivos tocados" para no generar miles de avisos de golpe; CI **solo cuando Byron autorice GitHub** | `package.json`, `biome.json`, `vitest.config.ts`, `tests/` |
| **Prueba del workflow exportado** | Test que lee `listapro/n8n/workflows/*.json` y exige: sin secretos literales, prompts == `.md`, tools esperadas, sin `whisper-1` | encaja con la regla 6 del proyecto (re-exportar workflow) |
| **proxy.ts + cabeceras** | Limpiar cookies rotas y añadir `nosniff`/`Referrer-Policy` | `next.config.ts`, `src/proxy.ts` |
| **Docs de continuidad** | Añadir a `docs/06-estado-y-continuacion.md` secciones "Decisiones de Byron (no revertir)" y "Fallos ya encontrados" | docs |

**Costo mensual** (regla 1 de Byron): todo lo anterior corre en infraestructura ya pagada (Vercel, Supabase, n8n en Railway). El único costo incremental posible es: tokens OpenAI del agente interno (bajo, pocas consultas/día) y **plantillas de Meta** fuera de la ventana de 24 h (costo por mensaje de categoría Utilidad; dentro de la ventana el texto libre no paga plantilla). Si Byron escribe al agente al menos una vez al día, el resumen sale por texto libre.

**Cuidado con lo compartido:** n8n, Chatwoot y la credencial de OpenAI **son compartidos con Lavandería VIP**. Cualquier cambio en crm-321 debe ser en workflows/cuentas de 321 (cuenta 1 de Chatwoot, workflow `kdtUTHuszghCNPQ1`) y no tocar la cuenta 3 ni `Bleb55WBKPfBdxVg`. El webhook de Chatwoot es por **cuenta**, por eso están aislados.

---

## 4. ia-321

- Landing "321 IA — Inteligencia artificial para tu inmobiliaria": vende el ecosistema instalado en cuentas del cliente, pago único. `app/config.ts` define contacto (WhatsApp de placeholder, demo `crm.321archlab.com`), `PAGOS` con links vacíos (`#`) y 4 niveles: **Respondedor $490, Respuesta 24/7 $1.200, Captación y Cierre $1.790, Crecimiento Total $2.490**. Módulo 06 "Llama y predice" = voz IA (Retell en crm-321).
- Stack: Next **15.1.6** (el `install.log` advierte vulnerabilidad crítica CVE-2025-66478), React 19, sin Tailwind, CSS propio (Bricolage Grotesque + Hanken Grotesk).
- **No desplegado**, sin git, sin `.vercel`. Sin datos ni integraciones.
- Relación: es el escaparate comercial del producto que `_realtor_pkg` documenta y crm-321 implementa. Si se publica, subir Next a una versión parcheada primero.

## 5. cotizador-321

- Cotizador público (sin login) `cotiza.321archlab.com`, wizard de 5 servicios (`src/components/forms/*Form.tsx`, calculadoras en `src/lib/calculadoras/*.ts`), PDF con jsPDF (`src/lib/pdf.ts`, `api/cotizacion/pdf`), subida a Google Drive con cuenta de servicio (`src/lib/drive.ts`, carpeta fija en código).
- Datos: **mismo Supabase que crm-321** (`ouvbfijqyzhqnbsddbxr`), tablas `cot_acabado_opciones`, `cot_niveles_construccion`, `cot_aranceles_cae`, `cot_honorarios_construccion`, `cot_ciudades`, `cot_rubros_camicon`, `cotizaciones_online`; precios desde boletín CAMICON por script Python externo.
- `src/app/api/lead/route.ts`: crea/actualiza en la tabla **`leads` del CRM** con service role (dedupe por teléfono; no cambia stage/source si ya existe). Variables usadas: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `GOOGLE_SERVICE_ACCOUNT_EMAIL`, `GOOGLE_PRIVATE_KEY` (el ejemplo también lista `CRM_WEBHOOK_URL`, `CRM_WEBHOOK_SECRET`, `NEXT_PUBLIC_SITE_URL`, no usados en código).
- Desplegado en Vercel (`cotizador-321`). 5 commits, sin remoto listado. Observación: crm-321 también tiene `cotizacion/`, `calculadora-roi/` y `cae-aranceles.ts` → hay lógica de cotización **duplicada** entre ambos repos.

## 6. cargotectura

- Sitio de presentación para inversores de "321 Cargotectura" (casas contenedor): secciones Hero, Opportunity, WhyContainers, Gallery, HowItWorks, EcuadorMap, Numbers (calculadora de inversión y escenarios), BeforeAfter, LegalProtection, RolePicker (audiencia dual), WhyUs, CTA.
- Stack visual pesado (three/R3F, GSAP, Lenis, Framer Motion, d3-geo, Recharts). `.npmrc` con `legacy-peer-deps`. Sin variables de entorno, sin datos, sin integraciones (CTA con email y WhatsApp).
- Desplegado en Vercel (proyecto `cargotectura`). Relación con crm-321: ninguna técnica; podría enlazar al catálogo público o al cotizador.

## 7. adsboom

- SaaS "AdsBoom" (Emprendimientum): campañas con IA en Meta/Google/TikTok…, 3 modos de entrega (SaaS, licencia, **embebido en CRM-321**), planes $49–$399/mes.
- Realidad del código: landing, auth, dashboard y **páginas de app mayormente maquetadas con datos de ejemplo** (las 10 páginas de `(app)` contienen arrays locales; casi ningún `fetch`/`supabase.` real), pagos PayPal/PayPhone con webhooks (`src/app/api/payments/*`, `api/webhooks/*`), migración `001_payments.sql` (organizations, org_members multi-tenant). Checkpoints llegan a `PAYMENTS-POST-PAYPAL-PAYPHONE` / `CP8`; los módulos Campaign Studio en adelante **no están construidos** aquí.
- Variables (nombres): Supabase ×3, `OPENAI_API_KEY`, `GOOGLE_CLOUD_PROJECT_ID`, `GOOGLE_CLOUD_LOCATION`, `GOOGLE_APPLICATION_CREDENTIALS`, `RUNWAY_API_KEY`, `ANTHROPIC_API_KEY`, `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, `PAYPAL_MODE`, `NEXT_PUBLIC_PAYPAL_CLIENT_ID`, `PAYPHONE_API_TOKEN`, `PAYPHONE_STORE_ID`, `META_APP_ID`, `META_APP_SECRET`, `GOOGLE_ADS_*` ×3, `RESEND_API_KEY`, `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_APP_NAME`.
- Supabase propio `gwqzbhmpetsqwvyunugh`. GitHub `bcujano/adsboom`.
- Relación: la funcionalidad real de "AdsBoom IA" para 321 ya se construyó **dentro de crm-321** (commit `603f2b6`: planes con aprobación, ads manager, targeting en fichas). Este repo es el producto SaaS independiente, hoy casi solo fachada. No portar nada técnico salvo quizá el patrón de pagos si algún día se vende el sistema.

## 8. _realtor_pkg y archivos sueltos

### _realtor_pkg
- **No es código de Retell ni Twilio.** Es un generador de documento: `build.js` (Node + librería `docx`) produce `Realtor_IA_Productos_y_SLA.docx` (portada "Realtor IA"); `preview.docx` es la salida; `check_content.py` verifica que el .docx contenga secciones (niveles Respondedor/Respuesta 24/7/Captación/Crecimiento Total, $490–$2.490, "Verificación de negocio", "Garantía de arranque", "Retell", "Pixel ID", "Condiciones generales", "Hoja técnica", "Checklist de requisitos").
- Contenido: catálogo de productos + SLA + **checklist acumulativo de requisitos por nivel** (cuentas Railway, Google, OpenAI, Meta/WhatsApp dedicado, Supabase, Chatwoot, Vercel; nivel Premium: **cuenta Retell AI + API key + número de teléfono comprado como "from number"** para voz saliente, Google AI Imagen 3). Deja fuera del precio los consumos de OpenAI, WhatsApp, Railway, **minutos de Retell** y pauta. **Twilio no aparece** (0 menciones).
- Relación: es la versión "documento de venta" de `ia-321` y describe el producto que crm-321 implementa (las rutas Retell de crm-321 son la voz del nivel Premium).

### Archivos sueltos en `C:\dev`
| Archivo | Qué es |
|---|---|
| `crm_nodes.txt` | Volcado de 4 nodos del agente 321: `Notificar Email Byron` (Gmail, "Nueva Cita 321 INMO"), `Registrar Lead CRM` (Google Sheets "CRM de LEADS"), `Preparar CRM Body` (Code) y `Actualizar CRM WEB` (HTTP a `crm-321.vercel.app/api/webhook`). **Contiene el valor literal del header `x-webhook-secret` de crm-321** |
| `send_nodes.txt` | Nodos de envío del agente 321: `Preparar Mensaje Final`, `Extraer Imagen`, `¿Tiene Imagen?`, `Enviar Texto Limpio`, `¿Enviar Ubicación?`, `¿Tiene Cotización?` |
| `v6_nodes.txt` | Disparador `Cada Hora` + IF `Horario Laboral` (7–24 h): cabecera del workflow de seguimiento (v5/v6) |
| `tmp_sysmsg.txt` | System prompt anterior "Byron, asesor integral de 321" |
| `new_sysmsg.txt` | System prompt nuevo (abr-2026): "Byron, SETTER de primer contacto" — califica, agenda y escala; no cierra ni genera cotizaciones PDF |

---

## 9. Hallazgos de seguridad (sin valores)

1. **`C:\dev\crm_nodes.txt` tiene el secreto literal del webhook de crm-321** (`x-webhook-secret`, variable `N8N_WEBHOOK_SECRET`). Recomendación: rotar el secreto en Vercel + credencial de n8n y borrar/limpiar el archivo (acción de Byron; esta auditoría no modificó nada).
2. **`laundry-vip/n8n/referencia/iAgente-321-INMO-V2.json` está versionado en git de laundry-vip y trae un secreto literal de 321** (lo reconoce su propio `CONTINUIDAD.md` §6.7). Mismo secreto a rotar del lado de 321. El repo no tiene remoto, pero si se sube a GitHub se filtraría.
3. `laundry-vip/docs/PENDIENTES_PRODUCCION.md` (versionado) contiene en claro la contraseña provisional del superadmin del CRM de la lavandería, y `CONTINUIDAD.md` menciona el PIN de dos pasos del número de WhatsApp. Ambos marcados por el propio repo como "rotar".
4. `ia-321` usa Next 15.1.6 con CVE crítica; no está desplegado.
5. OpenAI, n8n y Chatwoot compartidos entre 321 y laundry: el gasto de OpenAI se mezcla en una factura y un error en n8n afecta a ambos negocios.

---

## 10. Qué portar de laundry-vip a crm-321 (priorizado)

Orden pensado para máximo valor con costo mensual ≈ $0 y respetando el proceso profesional de Byron (simulado → activar → evento real → registro en `04-registro-cambios.md` → re-export del workflow). Estimaciones en días de trabajo de una sesión de Claude.

| # | Qué | Por qué primero | Esfuerzo | Costo mensual extra |
|---|---|---|---|---|
| 1 | **Guardia anti-alucinación** en `Extraer JSON` del agente 321 | Evita citas/registros inventados ante leads reales; solo n8n, riesgo bajo | 0,5 día | $0 |
| 2 | **Lista blanca de WhatsApp con niveles** (tabla + pantalla en Settings + acción `verificar_autorizado` que anota `ultimo_mensaje_en`) | Base de todo lo demás; saca a Byron y asesores de las métricas de leads y del tope diario | 1,5 días | $0 |
| 3 | **Resumen diario/semanal por WhatsApp a Byron** con decisión texto libre vs plantilla por ventana de 24 h | Encaja con "Byron gerencia 1–2 veces al mes": le llega lo importante (leads calientes, citas, aprobaciones pendientes de Marketing iA) sin abrir el CRM; reemplaza el aviso por Gmail | 1 día (+ aprobación de plantilla en Meta) | $0 en ventana; centavos por mensaje de plantilla fuera de ventana |
| 4 | **Agente interno por WhatsApp** (rama n8n + tools de solo lectura + `exigirNivel` en servidor; nada de borrar ni dinero) | Byron consulta "¿leads calientes?", "¿citas de mañana?" desde su WhatsApp | 2–3 días | tokens OpenAI mínimos |
| 5 | **Refactor del webhook** (472 l.) a registro de acciones + Zod + sobre único + idempotencia (`eventos_procesados`) + `errores_agente` | Hace seguros los puntos 2–4 y evita duplicados por reintentos de n8n | 2 días | $0 |
| 6 | **Tope diario por teléfono + alerta de costo OpenAI una vez al día** | Protección de costo (regla 1) contra bucles/abuso | 1 día | $0 |
| 7 | **Nombre provisional + "solo rellenar huecos"** en `upsertLeadByPhone` y **tarjeta "Conversación con el agente"** en la ficha del lead | Datos más limpios sin pisar lo que edita un asesor | 1 día | $0 |
| 8 | **Vitest + pruebas de lógica pura + prueba del workflow exportado** (sin secretos, prompts == `.md`) | Red de seguridad para lo anterior y para la regla 6 del proyecto | 1,5 días | $0 |
| 9 | **Biome** (primero solo en archivos nuevos/tocados) + scripts `typecheck/lint/test` como gate | Calidad sin ruido masivo inicial | 0,5–1 día | $0 |
| 10 | `proxy.ts` con limpieza de cookies rotas + cabeceras de seguridad + `/api/health` con versión | Menos bucles de login, diagnóstico de despliegues | 0,5 día | $0 |
| 11 | Playwright (login + humo) y CI en GitHub | Solo cuando Byron autorice GitHub; laundry aún no lo logró ejecutar | 1–2 días | $0 (Actions gratis en privado dentro de cuota) |
| 12 | Plantilla de docs: "Decisiones de Byron (no revertir)" y "Fallos ya encontrados" en `06-estado-y-continuacion.md` | Continuidad entre sesiones | 0,25 día | $0 |

**Total estimado:** ≈ 12–15 días de sesión para todo; **puntos 1–3 (≈3 días) dan el 70 % del valor** percibido por Byron.

**No portar:** el motor de precios/ventanas/vehículo y el conteo en planta (específicos de lavandería); la regla "no usar ORM/fechas" no aplica porque crm-321 ya usa `date-fns`.
