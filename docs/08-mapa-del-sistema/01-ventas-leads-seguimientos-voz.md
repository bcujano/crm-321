# Auditoría A — CRM 321: Ventas, Seguimientos, Citas y Voz (Retell + Twilio)

> **Fuente de verdad** para sesiones futuras sobre el núcleo comercial del CRM (`C:\dev\crm-321`).
> Auditoría **solo lectura** hecha el 2026-09-19 leyendo el código real. No se ejecutó, desplegó ni llamó ninguna API de escritura.
> Los secretos **nunca** se escriben aquí: solo nombres de variables.
> Referencias de código con formato `ruta:línea` (rutas relativas a `C:\dev\crm-321`).

---

## 0. Resumen ejecutivo

| Tema | Estado real |
|---|---|
| Stack | Next.js **16.2** (App Router; `CLAUDE.md` dice 15, está desactualizado), React 19, Supabase (Postgres + Auth), Vercel. `retell-sdk ^5.9`, `googleapis ^171`. |
| Git | **Al día desde el 2026-09-26:** `main` y `origin/main` apuntan a `9a23163` en `bcujano/crm-321`, y las 12 etiquetas de restauración también están subidas. *Ojo histórico:* los tags `v1.5-pre-whatsapp-calling`, `v1.5-whatsapp-calling-live` y `v1.6-production-ready` apuntan **al mismo commit** que `v1.4` (`976fd66`): **no hay código de "WhatsApp calling"** en el repo, pese al nombre. |
| Autenticación | Supabase Auth (email+password) + tabla `agents`. Toda API interna exige `Authorization: Bearer <access_token>` validado en `verifyAuth`. **No hay `middleware.ts`**: la protección de páginas es solo del lado del cliente. |
| Roles | `superadmin`, `admin` (ambos = `isAdmin`), `agent`. El agente solo ve/edita **sus** leads (`leads.agent_id`). |
| Voz | Llamadas salientes con IA desde la ficha del lead (botón "Llamar con IA"). Ecuador (+593) sale por **Twilio directo + puente SIP a Retell**; otros países por Retell nativo. Llamadas entrantes al número Twilio **+1 858 298 3992** entran por `/api/retell/inbound`. El agente de voz puede **agendar citas** llamando a `/api/retell/schedule` (Google Calendar + tabla `citas`). |
| Seguimientos | 3 secuencias fijas en código (`post_contacto`, `post_cotizacion`, `post_videollamada`) que se crean al cambiar de etapa. **El CRM no envía WhatsApp**: solo encola filas en `scheduled_follow_ups`; el envío lo hace **n8n "Seguimiento Automatico 321 V6.0"** (cada 2 min, fuera del repo) leyendo `GET /api/webhook?type=due_follow_ups` y confirmando con `POST /api/webhook {action:"mark_follow_up_done"}`. |
| Crons Vercel | Solo 1 (`/api/post-pro/schedule`, 14:00 UTC). **Ninguno** del área de ventas/voz: todo lo periódico de ventas vive en n8n. |
| Datos vivos (conteo 2026-09-19) | `leads` 198 · `lead_activities` 940 · `scheduled_follow_ups` 137 · `follow_up_logs` 155 · `citas` 14 · `agents` 3 · `lead_interests` 0 · `follow_up_sequences` 0 (tabla legado sin uso). |
| Riesgos graves | (1) `/api/chatwoot` **sin autenticación** (cualquiera puede enviar WhatsApp por Chatwoot y buscar contactos). (2) Webhook de Retell acepta peticiones **sin firma**. (3) Citas agendadas por la IA y desde `/citas` quedan en Google Calendar **5 horas tarde** (bug de zona horaria). (4) Políticas RLS abiertas a `anon` en `agents` y `citas` (según los SQL del repo; verificar en Supabase). (5) Secreto de webhook de n8n escrito en claro en `n8n/seguimiento-321-v5.json` (versionado en git). |

---

## 1. Mapa de archivos del área

```
src/
├─ lib/
│  ├─ auth-helpers.ts        verifyAuth() + tipo Agent (servidor)
│  ├─ auth-context.tsx       AuthProvider/useAuth/getAuthHeaders (cliente)
│  ├─ supabase.ts            cliente anon (browser) + getServiceClient() (service role)
│  ├─ leads-service.ts       capa de datos: leads, actividades, secuencias, follow-ups, citas, métricas
│  ├─ sequences.ts           definición de las 3 secuencias
│  ├─ dates.ts               helpers de zona horaria Ecuador
│  ├─ google-calendar.ts     crear evento / disponibilidad / borrar (service account)
│  ├─ google-sheets.ts       log de seguimientos en Sheet "DATA 321 INMO"
│  ├─ api.ts                 cliente HTTP del frontend (todas las llamadas /api/*)
│  ├─ toast.ts / mock-data.ts (mock-data no se usa)
├─ types/index.ts            Lead, LeadStage, STAGE_CONFIG, etc.
├─ components/  AppShell.tsx (AuthGate) · Sidebar.tsx · LeadCard.tsx · NewLeadModal.tsx
├─ app/
│  ├─ page.tsx               Dashboard
│  ├─ pipeline/page.tsx      Kanban
│  ├─ leads/page.tsx         Lista + borrado masivo
│  ├─ leads/[id]/page.tsx    Ficha: etapa, edición, llamada IA, Chatwoot, cita, cotización
│  ├─ follow-ups/page.tsx    Seguimientos/secuencias + mensaje manual
│  ├─ citas/page.tsx         Agenda de citas
│  ├─ cotizacion/[id]/page.tsx  Cotizador (PDF jsPDF) → pone stage=cotizado
│  ├─ reportes/page.tsx      Reportes de ventas por agente
│  ├─ settings/page.tsx      Placeholder estático (no funcional)
│  ├─ admin/page.tsx, admin/[id]/page.tsx   Gestión de agentes
│  ├─ login/page.tsx
│  └─ api/  leads · follow-ups · citas · dashboard · reports · agents · auth · webhook · chatwoot · retell/{call,inbound,schedule,status,webhook}
n8n/  followup-whatsapp-automation.json (v antigua, vía Chatwoot) · seguimiento-321-v5.json (V5.0, inactiva)
docs/ retell-agent-prompt.md · Manual_Usuario_CRM_321.docx · generate-manual.js
supabase/ schema.sql · agents-migration.sql      sql/ 003…033 migraciones
vercel.json  (1 cron: post-pro)
```

---

## 2. Autenticación y roles

### 2.1 Flujo de login
1. `src/app/login/page.tsx:29` → `login(email, password)` de `useAuth`.
2. `src/lib/auth-context.tsx:91-95` → `supabase.auth.signInWithPassword` (cliente **anon**, `src/lib/supabase.ts:10`).
3. `onAuthStateChange` (`auth-context.tsx:71-83`) → `fetchAgentProfile` → `GET /api/auth/me` con el `access_token`.
4. `src/app/api/auth/me/route.ts:5-36` valida el token con `db.auth.getUser(token)` (service role), busca `agents.auth_user_id = user.id`, rechaza si no existe o `active=false`.
5. `isAdmin = role ∈ {superadmin, admin}` (`auth-context.tsx:50`).
6. `src/components/AppShell.tsx:10-56` (`AuthGate`): si no hay `agent` redirige a `/login`. Páginas públicas sin login: `/obra-publica/*`, `/admin-publica/*`, `/calculadora-roi` (`AppShell.tsx:16`).

### 2.2 Autorización en servidor
- `verifyAuth(request)` — `src/lib/auth-helpers.ts:21-43`: lee `Authorization: Bearer`, valida con Supabase Auth, carga `agents` por `auth_user_id`, exige `active`. Devuelve `{ agent, isAdmin }`.
- Todas las rutas usan **`getServiceClient()`** (service role, **salta RLS**); la separación por agente se hace **en código** (filtros por `agent_id`).
- Frontend: `src/lib/api.ts:6-21` `fetchJSON` añade el header con `getAuthHeaders()` (`auth-context.tsx:26-30`).

### 2.3 Alta inicial
- `POST /api/auth/setup` (`src/app/api/auth/setup/route.ts`) — **sin auth**, solo funciona si la tabla `agents` está vacía; crea usuario Auth + agente `superadmin`. Hoy hay 3 agentes → responde 400.

### 2.4 Tabla `agents`
Columnas (vivas): `id, auth_user_id, nombre, email, role ('superadmin'|'admin'|'agent'), active, created_at, telefono, avatar_url, bio`.
Migraciones: `supabase/agents-migration.sql`, `sql/add-agent-fields.sql`.

### 2.5 Matriz de permisos (lo que hace el código hoy)

| Acción | superadmin | admin | agent |
|---|---|---|---|
| Ver leads (`GET /api/leads`, `/leads/[id]`) | todos | todos | solo `agent_id = propio` (filtro en memoria, `api/leads/route.ts:18-20`; 403 en ficha `api/leads/[id]/route.ts:19`) |
| Crear lead | sí (sin auto-asignar) | sí (sin auto-asignar) | sí, se auto-asigna (`api/leads/route.ts:58-60`) |
| Editar lead / cambiar etapa | todos | todos | solo propios; no puede reasignar (`agent_id` forzado a sí mismo, `api/leads/[id]/route.ts:47-49`) |
| Eliminar lead | sí | sí | **no** (403) |
| Borrado masivo / **borrar TODOS los leads** (`DELETE /api/leads {all:true}`) | sí | **sí** | no |
| Llamada IA (`POST /api/retell/call`) | cualquier lead | cualquier lead | solo propios |
| Ver estado de llamada (`GET /api/retell/status`) | sí | sí | **cualquier call_id** (sin chequeo de dueño) |
| Seguimientos (listar/activar/cancelar/marcar) | todos | todos | solo de sus leads (**excepto** `send_manual`, que no verifica dueño) |
| Citas: listar `?upcoming=true` | todas | todas | solo `citas.agent_id = propio` |
| Citas: listar sin `upcoming`, editar, borrar | todas | todas | **todas** (sin filtro ni chequeo de dueño) |
| Dashboard `/api/dashboard`, reportes `/api/reports` | global | global | solo sus leads |
| Gestión de agentes (`/api/agents*`, `/admin`) | sí | sí | no (403 y menú oculto) |
| Crear/asignar rol `superadmin` | sí | no | no |
| Borrado permanente de agente (`?permanent=true`) | sí | no (solo desactivar) | no |
| Chatwoot `/api/chatwoot` | — | — | **sin autenticación: cualquiera, incluso anónimo** |

UI: el Sidebar muestra el bloque admin (`/admin`, `/admin/roi-units`) solo si `isAdmin` (`src/components/Sidebar.tsx:140`). La ficha de lead muestra el selector de agente solo a admins (`leads/[id]/page.tsx:609`). El botón "Eliminar lead" se muestra a todos pero la API rechaza a `agent`.

---

## 3. Modelo de datos (ventas)

### 3.1 `leads` (36 columnas vivas)
`id, created_at, updated_at, nombre, telefono, email, cedula_ruc, stage (enum lead_stage), temperature (enum frio|tibio|caliente), source (enum lead_source), service_type (enum service_type), servicio_detalle, necesidad_score (0-5), urgencia_score (0-5), presupuesto_estimado, tiene_terreno, tiene_financiamiento, agente_asignado (texto legado, default 'Byron'), ultimo_contacto, proximo_seguimiento, seguimientos_enviados, secuencia_activa, ubicacion_proyecto, metros_cuadrados, tipo_proyecto, cotizacion_numero, cotizacion_monto, cotizacion_fecha, motivo_perdida, fecha_cierre, monto_cerrado, notas, whatsapp_conversation_id, tags, agent_id (FK agents), ultimo_inbound_at`.

- `ultimo_inbound_at` (sql/028): último mensaje **del cliente**; define la ventana de 24 h de Meta. Solo se actualiza si llega explícito (`leads-service.ts:234-236`).
- `ultimo_contacto`: cualquier interacción (entrante o saliente).
- **Nunca escritos por el código**: `fecha_cierre`, `whatsapp_conversation_id`, `tags` (solo lectura). `fecha_cierre` sí se lee en reportes y dashboard → los ingresos por mes salen vacíos si nadie la llena a mano (y la UI de la ficha **no** tiene campo para ella).
- Triggers en BD (según `supabase/schema.sql`): `leads_updated_at` (actualiza `updated_at`) y **`leads_stage_change`** → inserta en `lead_activities` una fila `type='cambio_etapa'` con `metadata {from,to}` en cada cambio de etapa. Por eso el código no registra el cambio de etapa: lo hace la BD.
- Enum `service_type` en `schema.sql` tiene 11 valores; el tipo TS tiene 16 (`agente_ia, crm_ia, capacitacion, compra, renta`). Si el enum de la BD no se amplió, guardar esos valores falla. **Verificar en Supabase.**

### 3.2 Etapas (pipeline)
`src/types/index.ts:1-9, 161-181`:

| Orden | stage | Etiqueta | Dispara secuencia |
|---|---|---|---|
| 1 | `nuevo` | Nuevo | — |
| 2 | `contactado` | Contactado | `post_contacto` |
| 3 | `calificado` | Calificado | — |
| 4 | `cotizado` | Cotizado | `post_cotizacion` |
| 5 | `videollamada` | Videollamada | `post_videollamada` |
| 6 | `negociacion` | Negociación | — |
| 7 | `cerrado_ganado` | Cerrado ✓ | — |
| 8 | `cerrado_perdido` | Perdido | — |

### 3.3 Otras tablas del área

| Tabla | Columnas clave | Escrita por |
|---|---|---|
| `lead_activities` | `lead_id, type, description, metadata jsonb, created_at` | `createActivity` (`leads-service.ts:280-293`), trigger de etapa |
| `scheduled_follow_ups` | `id, lead_id, sequence_id (text), scheduled_at, message_template, message_type ('whatsapp'), status (pending/sent/failed/cancelled), sent_at, completed_at, step_number, created_at` | `autoActivateSequence`, `/api/follow-ups`, `/api/webhook` |
| `follow_up_logs` (sql/029) | `follow_up_id, lead_id, lead_name, lead_phone, tipo (manual/secuencia), sequence_id, step_number, message_text, estado (enviado/fallido)` | `/api/webhook` `mark_follow_up_done` |
| `citas` (sql/012) | `lead_id, agent_id, fecha_hora, duracion_minutos, tipo (presencial/videollamada/telefono), estado (programada/confirmada/completada/cancelada/no_asistio), google_event_id, google_calendar_link, retell_call_id, notas, ubicacion` | `/api/citas`, `/api/retell/schedule` |
| `lead_interests` (sql/020) | `lead_id, property_id XOR catalogo_id, interest_type (comprar/rentar), notes` | `createLead` si llegan `interests` (desde `NewLeadModal`). **Nada lo lee ni lo muestra** (0 filas). |
| `follow_up_sequences` | legado de `schema.sql`, 0 filas, sin uso | — |

**Tipos de actividad usados** (`type`): `mensaje`, `llamada`, `llamada_ia`, `videollamada`, `cotizacion`, `seguimiento_auto`, `nota`, `cambio_etapa`, `cita`. Iconos en `leads/[id]/page.tsx:54-63`.

---

## 4. Capa de datos `src/lib/leads-service.ts`

| Función | Línea | Qué hace |
|---|---|---|
| `detectServiceType(text)` | 21 | Regex → service_type (container→cargotectura, arriendo/renta/airbnb→corretaje_arriendo, venta/casa/terreno…→corretaje_venta, construc→construccion_convencional). |
| `sanitizeBudget` | 29 | Quita `$ , espacios` → número > 0 o null. |
| `mapTemperature` / `mapStage` | 35 / 43 | Mapean textos de n8n (CALIENTE/TIBIO/FRIO/COTIZADO). `mapStage` **no se usa**. |
| `getLeads(filters)` | 57 | Filtros `stage, temperature, source, search` (search con `.or(ilike)` **sin escapar** la entrada). |
| `createLead` | 95 | Inserta lead + `lead_interests` (best-effort). |
| `updateLead` / `deleteLead` / `deleteLeadsInBulk` / `deleteAllLeads` | 136-162 | CRUD. |
| `findLeadByPhone` | 164 | Normaliza a 9 dígitos base y busca `base`, `0base`, `593base`, `+593base`. |
| `upsertLeadByPhone` | 182 | Si existe: **solo avanza** etapa (nunca retrocede, nunca sale de `cerrado_*`), temperatura solo sube, `notas` se **concatenan**, scores = máx(actual, nuevo) topado a 5, actualiza `ultimo_contacto`, `ultimo_inbound_at` solo si viene. Si no existe: crea. |
| `autoActivateSequence(leadId, stage)` | 310 | Cancela `pending` del lead → inserta pasos (día 0 = ahora+2 h; resto = día N a las **14:00 UTC = 09:00 Ecuador**), `sequence_id` = id textual, `step_number` 1-based → actualiza `secuencia_activa` y `proximo_seguimiento` → actividad `seguimiento_auto`. |
| `shouldActivateSequence(old,new)` | 375 | true si cambia y la nueva etapa tiene secuencia (no cerrados). |
| `getScheduledFollowUps` / `updateFollowUpStatus` | 388 / 403 | Lectura con join `leads(nombre, telefono, stage, temperature, agent_id)`. |
| `createCita` / `updateCita` / `deleteCita` / `getCitasByLead` / `getUpcomingCitas` / `getAllCitas` | 466-534 | CRUD de citas (`getCitasByLead` y `deleteCita` sin uso). |
| `getDashboardMetrics(agentId?)` | 540 | Totales, pipeline (suma `presupuesto_estimado` activos), conversión, desglose por etapa/fuente. |

---

## 5. Módulos de ventas (propósito y flujo)

### 5.1 Dashboard — `src/app/page.tsx`
- Carga **todos los leads** con `fetchLeads()` (`page.tsx:360`) y calcula todo en el navegador (no usa `/api/dashboard`, que queda sin consumidor en la UI).
- Bloques: MetricCard, StageBar, **UrgentAlerts** (calientes sin contacto >48 h; seguimientos vencidos; sin agente; "enfriándose" = contactado/calificado sin secuencia >7 días), TodayActions, SourceBreakdown, LeadsTrend (usa `fecha_cierre`).
- La misma lógica existe duplicada en servidor en `GET /api/webhook?type=daily_digest` (para n8n).

### 5.2 Pipeline Kanban — `src/app/pipeline/page.tsx`
- 6 columnas activas (sin cerrados), valor por columna = suma de `presupuesto_estimado`.
- Drag & drop → `patchLead(id,{stage})` (`pipeline/page.tsx:86-101`) → `PATCH /api/leads/[id]` → si aplica, `autoActivateSequence`.
- "Nuevo lead" → `NewLeadModal` → `POST /api/leads` (con intereses opcionales de propiedades / catálogo 321).

### 5.3 Leads — `src/app/leads/page.tsx`
- Lista con filtros en cliente; selección múltiple y **borrado masivo** para admins (`leads/page.tsx:142`: `{ids}` o `{all:true}`).

### 5.4 Ficha de lead — `src/app/leads/[id]/page.tsx` (1171 líneas)
- Carga `GET /api/leads/[id]` (lead + actividades). Admin también carga agentes para reasignar.
- **Etapa**: botones de etapa (`:378-420`) → `handleStageChange` (`:193-208`) → `patchLead` → recarga actividades (así aparece el `cambio_etapa` del trigger y la activación de secuencia).
- **Temperatura**: `handleTempChange` (`:210-220`).
- **Edición**: `saveEdit` (`:156-183`) solo envía los campos cambiados de una lista blanca (no incluye `fecha_cierre` ni `temperature`/`stage`, que van por botones).
- **Acciones** (columna derecha):
  - WhatsApp: links `wa.me` (`:355`, `:725`, `:833`, `:841`). "WA Llamada" y "WA Video" **son solo el mismo link `wa.me`**; no hay llamada real por WhatsApp.
  - **Chatwoot** (`:733-747`, modal `:1075+`): `GET /api/chatwoot?phone=` → muestra link a la conversación y permite enviar un mensaje (`handleSendChatwoot` `:222-232` → `POST /api/chatwoot`).
  - **Llamar con IA** (`:756-786`) → `createRetellCall(id)` → polling cada 3 s de `/api/retell/status` (`:109-130`) con indicador "Timbrando / En llamada / Finalizada / Error" (`:788-822`).
  - **Generar cotización** → `/cotizacion/[id]` (`:851`).
  - **Agendar cita** (modal `:902-1070`) → `createCitaManual` con `fecha_hora = "YYYY-MM-DDTHH:MM:00"` sin zona (`:1041`) → correcto (la API le añade `-05:00`).
  - Eliminar lead (`:875`).
- No hay UI para registrar actividades manuales (`addActivity` en `api.ts:61` no se usa en ninguna página).

### 5.5 Cotizador — `src/app/cotizacion/[id]/page.tsx`
- Construye ítems, IVA, PDF con jsPDF (`:167-314`). `handleSave` (`:143-160`) hace `patchLead` con `cotizacion_numero`, `cotizacion_monto`, `cotizacion_fecha` y **`stage:'cotizado'`** → activa `post_cotizacion` automáticamente (aunque el lead ya estuviera en `negociacion`: el PATCH no impide retroceder de etapa).

### 5.6 Seguimientos — `src/app/follow-ups/page.tsx` + `/api/follow-ups`
- Muestra las 3 secuencias (copia **duplicada** del array en `follow-ups/page.tsx:31-75`, no importa `lib/sequences.ts` → riesgo de divergencia; el texto del paso día 0 ya difiere).
- Acciones:
  - **Asignar secuencia a leads** → `activateSequence(leadId, seq.id, steps)` → `POST /api/follow-ups` (rama "activate"): cancela pendientes, crea pasos con **`sequence_id: null`**, sin `step_number` (queda default 1) y a la **hora actual + N días** (no 09:00; día 0 = inmediato). Guarda `secuencia_activa = seq.id`.
  - **Marcar enviado** → `PATCH /api/follow-ups/[id] {status:'sent'}` → actividad, recalcula `proximo_seguimiento`, `seguimientos_enviados+1`, limpia `secuencia_activa` si no quedan pasos.
  - **Quitar de secuencia** → `DELETE /api/follow-ups?lead_id=` → cancela pendientes y limpia campos.
  - **Mensaje manual** (`:402`) → `POST /api/follow-ups {action:'send_manual', lead_ids, message, scheduled_at?}` → inserta filas `sequence_id:null, step_number:0`; si es inmediato hace `POST` a `N8N_TRIGGER_URL` (dispara el workflow n8n "Mensaje Manual CRM 321 v4.0", best-effort).

### 5.7 Citas — `src/app/citas/page.tsx` + `/api/citas`
- Pestañas: próximas (`?upcoming=true`), completadas, todas (`citas/page.tsx:327-331`). Marca vencidas.
- Cambiar estado / editar → `PATCH /api/citas/[id]` (lista blanca de campos). Eliminar → `DELETE`. **Ni editar ni eliminar tocan Google Calendar** (`deleteCalendarEvent` existe en `google-calendar.ts:157` pero no se usa) → el evento queda huérfano/desfasado.
- "Nueva cita" desde esta página **no permite elegir lead** (el payload no lleva `lead_id`, `citas/page.tsx:77-83`) y envía `new Date(fechaHora).toISOString()` (con `Z`) → ver bug de zona horaria §9.
- El recordatorio 24 h al cliente lo hace n8n ("Recordatorio de Citas 24H - 321 V2.0", fuera del repo).

### 5.8 Reportes — `src/app/reportes/page.tsx` + `GET /api/reports?period=7d|30d|90d|all&agent_id=`
- Métricas por agente (leads, activos, pipeline, ganados/perdidos, conversión, `seguimientos_enviados`), ingresos por mes (requiere `fecha_cierre`), leads por fuente; export CSV (`reportes/page.tsx:361`). Agente no-admin: solo lo suyo (`api/reports/route.ts:161-165`). Filtra por `created_at` del lead, no por fecha de cierre.

### 5.9 Configuración — `src/app/settings/page.tsx`
- **Placeholder estático**: inputs sin estado ni guardado; la lista de endpoints está desactualizada (no menciona `due_follow_ups`, `mark_follow_up_done`, `daily_digest`). No configura nada.

### 5.10 Admin de agentes — `src/app/admin/page.tsx`, `src/app/admin/[id]/page.tsx`, `/api/agents*`
- `GET/POST /api/agents` (admin): listar / crear (crea usuario Auth con `email_confirm:true` + fila `agents`; rollback si falla).
- `GET/PATCH/DELETE /api/agents/[id]` (admin): ver con conteo de leads; editar `nombre, active, telefono, avatar_url, bio, email (también en Auth), role`; `DELETE` = desactivar; `DELETE ?permanent=true` solo superadmin: desasigna leads (`agent_id=null`), borra fila y usuario Auth. No se puede borrar a sí mismo.

---

## 6. VOZ — Retell AI + Twilio (detalle completo)

### 6.1 Componentes y variables de entorno

| Variable (solo nombre) | Usada en | Para qué |
|---|---|---|
| `RETELL_API_KEY` | call, inbound, status, webhook | Cliente Retell y verificación de firma del webhook. |
| `RETELL_AGENT_ID` | `api/retell/call/route.ts:107` | Agente de voz **saliente**. |
| `RETELL_FROM_NUMBER` | `call/route.ts:108` | Número Retell para la ruta nativa (no-Ecuador). Es **obligatoria** incluso para llamadas a Ecuador (validación `:110`). |
| `RETELL_INBOUND_AGENT_ID` | `api/retell/inbound/route.ts:21` | Agente de voz **entrante** (distinto del saliente). |
| `RETELL_SCHEDULE_SECRET` | `api/retell/schedule/route.ts:10` | Secreto compartido; Retell lo manda en header `x-retell-schedule-secret`. |
| `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN` | `call/route.ts:149-150` | API REST de Twilio (Basic auth) para llamadas a Ecuador. |
| `TWILIO_FROM_NUMBER` | `call/route.ts:151` | Caller ID saliente; **fallback fijo en código `+18582983992`** (número de EE. UU.). |
| `GOOGLE_SERVICE_ACCOUNT_EMAIL`, `GOOGLE_PRIVATE_KEY`, `GOOGLE_CALENDAR_ID` | `lib/google-calendar.ts:6-7,50` | Calendario de citas (default `primary` de la service account). |

`.env.local` solo tiene `RETELL_API_KEY, RETELL_AGENT_ID, RETELL_FROM_NUMBER, RETELL_SCHEDULE_SECRET` y las de Google; `RETELL_INBOUND_AGENT_ID` y `TWILIO_*` viven solo en Vercel.

Servicios externos: **Retell AI** (API + agentes + análisis post-llamada), **Twilio** (PSTN a Ecuador y número entrante), **LiveKit SIP de Retell** (host fijo en código `5t4n6j0wnrl.sip.livekit.cloud`, transporte TCP — `call/route.ts:174`, `inbound/route.ts:53`), **Google Calendar**.

Configuración que **no está en el repo** (vive en los paneles): URL del webhook en los agentes de Retell (`https://crm.321archlab.com/api/retell/webhook`, según `docs/retell-agent-prompt.md`), la función/tool de agendar en el agente (URL `/api/retell/schedule` + header secreto + parámetros), el "Voice URL" del número Twilio apuntando a `/api/retell/inbound`, el prompt del agente entrante y los campos de *post-call analysis* (`custom_analysis_data.nombre`, `.servicio`).

### 6.2 Llamada saliente — `POST /api/retell/call` (`src/app/api/retell/call/route.ts`)
Entrada: `{ lead_id }` + Bearer. Punto de entrada UI: botón "Llamar con IA" en `leads/[id]/page.tsx:756-786` → `createRetellCall` (`src/lib/api.ts:165-173`).

Paso a paso:
1. `verifyAuth`; si no es admin, exige que el lead sea suyo (`:75-80`).
2. Carga lead; exige `telefono` (`:82-85`).
3. Toma las 5 actividades más recientes → `recent_history` (`:88-92`).
4. Normaliza a E.164 asumiendo Ecuador (`:95-104`): `+593…` tal cual; `593…`→`+593…`; `0XXXXXXXXX`→`+593XXXXXXXXX`; sin `+`→ se antepone `+593` (**un número extranjero sin `+` se trata como ecuatoriano**).
5. Valida `RETELL_API_KEY`, `RETELL_AGENT_ID`, `RETELL_FROM_NUMBER`.
6. Construye **variables dinámicas** (`:119-136`) para el prompt:
   `lead_name, lead_service, lead_service_detail, lead_stage (texto descriptivo), lead_temperature (texto con instrucción de tono), lead_budget, lead_location, lead_area, lead_urgency, lead_need, lead_notes (≤500), recent_history (≤500), call_objective, has_quote, agent_name (nombre del agente del CRM que pulsa), current_date (es-EC, Guayaquil)`.
   `call_objective` depende de etapa/temperatura (`buildCallObjective`, `:37-56`).
   **Metadata** de la llamada: `crm_lead_id, crm_agent_id, crm_agent_name` (`:138-142`) → es lo que usa el webhook para saber que es saliente.
7. **Ruta A — Ecuador (`+593`)** (`:148-238`), porque Retell no marca nativo a Ecuador:
   1. `client.call.registerPhoneCall({agent_id: RETELL_AGENT_ID, from_number: TWILIO_FROM_NUMBER, to_number, direction:'outbound', retell_llm_dynamic_variables, metadata})` → `call_id`.
   2. SIP URI `sip:<call_id>@5t4n6j0wnrl.sip.livekit.cloud;transport=tcp`.
   3. `POST https://api.twilio.com/2010-04-01/Accounts/{SID}/Calls.json` con `To, From, Twiml` inline: `<Dial timeout="30" answerOnBridge="false"><Sip>…</Sip></Dial><Say es-MX>La conexión con el agente falló…</Say>`. Cuando el cliente contesta, Twilio une el audio con el agente Retell.
   4. Actividad `llamada_ia` "Llamada IA iniciada (Ecuador directo)" con `metadata {retell_call_id, twilio_call_sid, to_number, agent_name, route:'twilio_direct'}`.
   5. Respuesta `{success, call_id, twilio_sid, status:'initiated', route}`.
8. **Ruta B — Retell nativo** (`:243-269`): `client.call.createPhoneCall({from_number: RETELL_FROM_NUMBER, to_number, override_agent_id, retell_llm_dynamic_variables, metadata})` + actividad `route:'retell_standard'`.
9. Logs de diagnóstico `[CALL-DIAG]` (incluyen teléfono del lead en logs de Vercel).

Estado en vivo: `GET /api/retell/status?call_id=` (`src/app/api/retell/status/route.ts`) → `client.call.retrieve` → `{status: registered|ongoing|ended|error, start/end, disconnection_reason, duration_ms}`. La UI deja de sondear en `ended`/`error`.

### 6.3 Llamada entrante — `POST /api/retell/inbound` (`src/app/api/retell/inbound/route.ts`)
Configurada como webhook de voz del número Twilio (+1 858 298 3992 según el comentario `:8`). **Sin autenticación ni validación de firma Twilio** (`X-Twilio-Signature` no se verifica).
1. Lee form-urlencoded de Twilio: `From`, `To`, `CallSid` (`:12-16`).
2. Si faltan `RETELL_API_KEY`/`RETELL_INBOUND_AGENT_ID` → TwiML `<Say voice="Polly.Mia">` de "sistema no disponible" + `<Hangup/>`.
3. `registerPhoneCall({agent_id: RETELL_INBOUND_AGENT_ID, from_number: From, to_number: To, direction:'inbound', metadata {twilio_call_sid, source:'inbound_ecuador'}})`.
4. Devuelve TwiML `<Dial><Sip>sip:<call_id>@…livekit…</Sip></Dial>`.
5. En error → TwiML de disculpa + colgar.
No se pasan variables dinámicas del lead (el agente entrante no sabe quién llama aunque el número exista en el CRM).

### 6.4 Webhook de eventos — `POST /api/retell/webhook` (`src/app/api/retell/webhook/route.ts`)
Configurado en el/los agente(s) Retell. Eventos: `call_started`, `call_ended`, `call_analyzed`.
- Firma: solo verifica si llega `x-retell-signature` (`:13-20`) y lo hace sobre `JSON.stringify(body)` re-serializado (no el cuerpo crudo). **Sin firma → se procesa igual.**
- Clasificación: saliente si `call.metadata.crm_lead_id` existe; entrante si no y `direction==='inbound'` (`:22-24`). Responde 204.

**Saliente** (`handleOutboundEvent`, `:50-135`):
| Evento | Efecto |
|---|---|
| `call_started` | Actividad `llamada_ia` "Llamada IA saliente conectada". |
| `call_ended` | Actividad con duración y `disconnection_reason`; `metadata` con `transcript` (≤2000) y `recording_url`. `leads.ultimo_contacto = now`. |
| `call_analyzed` | Actividad con `Resumen | Sentimiento | Exitosa` y `metadata.call_analysis` completo, `transcript` (≤3000), `recording_url`. Añade el resumen a `leads.notas` (`appendCallSummaryToNotes`, traducción EN→ES por regex, `notas` truncadas a **5000** caracteres — se pierde lo del final si ya está lleno). Si `call_successful` y la etapa es `nuevo` → `stage='contactado'` + `autoActivateSequence('contactado')`. |

**Entrante** (`handleInboundEvent`, `:140-258`):
| Evento | Efecto |
|---|---|
| `call_started` | Solo log. |
| `call_ended` | Busca lead por `from_number`. Si existe: actividad + `ultimo_contacto`. Si no: **crea lead** `nombre="Llamada entrante <tel>"`, `source='otro'`, `stage='nuevo'`, `temperature='tibio'`, **sin `agent_id`** + actividad. |
| `call_analyzed` | Actividad de análisis + resumen a `notas`. Si `custom_analysis_data.nombre` y el nombre empieza por "Llamada entrante" → renombra; si `custom_analysis_data.servicio` → `servicio_detalle`. No cambia etapa ni activa secuencia. |

### 6.5 Agendar cita durante la llamada — `POST /api/retell/schedule` (`src/app/api/retell/schedule/route.ts`)
Llamado por la función/tool del agente Retell en plena llamada.
1. Exige header `x-retell-schedule-secret == RETELL_SCHEDULE_SECRET` (`:9-12`).
2. Acepta argumentos en `body.args`, `body.arguments` o raíz: `call_id, lead_phone, lead_name, appointment_date (YYYY-MM-DD), appointment_time (HH:MM), appointment_type, notes, location` (`:18-27`).
3. Faltan fecha/hora/tipo → `{success:false, message:"Necesito la fecha…"}` (el agente lo lee en voz).
4. Convierte hora Ecuador → UTC sumando 5 h (`:40-45`; correcto solo porque Vercel corre en UTC). Fechas pasadas: solo advertencia.
5. Tipo: presencial/en persona/oficina → `presencial`; video/virtual → `videollamada`; teléfono/llamada → `telefono`; otro → `presencial`.
6. `checkAvailability` en Google Calendar para 30 min (`:72-84`); si hay evento → responde conflicto con el título del evento ocupado (se lee al cliente). Si Calendar falla, continúa.
7. Busca lead por `lead_phone`; si no existe crea lead (`source 'otro'`, `nuevo`, `tibio`, sin agente). **Si `lead_phone` viene vacío, la cita queda sin lead** (las variables dinámicas salientes no incluyen el teléfono; depende de que el agente lo pase).
8. `createCita` (`estado 'programada'`, 30 min, `retell_call_id`, ubicación por defecto "Oficina 321 - Quito" si presencial, **sin `agent_id`** → los agentes no-admin no la ven en "próximas").
9. `createCalendarEvent` con `startTime: utcDate.toISOString()` → **bug: el evento sale 5 h tarde** (ver §9-B1). Guarda `google_event_id` y `google_calendar_link`.
10. Actividad `cita` en el lead; responde `{success, message:"Perfecto, su cita queda agendada para el <día> a las <hora>…", cita_id, calendar_link}`. En excepción devuelve `debug_error` al agente.

### 6.6 Prompt del agente — `docs/retell-agent-prompt.md`
- Prompt saliente con las variables `{{lead_*}}`, `{{call_objective}}`, `{{agent_name}}`; instrucciones de tono por temperatura, llamada de 3-5 min, siempre cerrar con siguiente paso.
- **Desactualizado respecto al código**: no menciona `{{current_date}}` (que el código envía), ni la herramienta de agendar citas, ni el agente entrante; el WhatsApp de contacto sigue como "+593 99 XXX XXXX (reemplazar)"; lista de servicios sin `agente_ia/crm_ia/capacitacion`. El prompt real vive en el panel de Retell y puede diferir.
- Costos citados en el doc: ~$0.12–0.16/min Retell + número $2/mes (a lo que se suma el minuto Twilio a Ecuador, no documentado).

### 6.7 Diagrama — flujo de llamadas Retell

```mermaid
sequenceDiagram
    autonumber
    actor U as Usuario CRM
    participant UI as Ficha lead (leads/[id])
    participant API as /api/retell/call
    participant R as Retell API
    participant T as Twilio
    participant C as Cliente (tel. Ecuador)
    participant WH as /api/retell/webhook
    participant SC as /api/retell/schedule
    participant GC as Google Calendar
    participant DB as Supabase

    U->>UI: "Llamar con IA"
    UI->>API: POST {lead_id} + Bearer
    API->>DB: lead + 5 actividades
    alt Teléfono +593 (Ecuador)
        API->>R: registerPhoneCall(RETELL_AGENT_ID, vars, metadata crm_lead_id)
        R-->>API: call_id
        API->>T: Calls.json (To, From=TWILIO_FROM_NUMBER, TwiML Dial→SIP call_id@livekit)
        T->>C: Llama
        C-->>T: Contesta
        T->>R: SIP (audio) → agente IA habla
    else Otro país
        API->>R: createPhoneCall(RETELL_FROM_NUMBER, override_agent_id)
        R->>C: Llama directo
    end
    API->>DB: actividad llamada_ia "iniciada"
    loop cada 3 s
        UI->>R: GET /api/retell/status?call_id
    end
    opt Cliente acepta cita
        R->>SC: tool agendar (header x-retell-schedule-secret)
        SC->>GC: checkAvailability / createCalendarEvent
        SC->>DB: citas + actividad cita
        SC-->>R: mensaje de confirmación (se lee al cliente)
    end
    R->>WH: call_started / call_ended / call_analyzed
    WH->>DB: actividades, ultimo_contacto, resumen en notas
    WH->>DB: si exitosa y stage=nuevo → contactado + secuencia post_contacto

    Note over C,T: ENTRANTE: Cliente llama al +1 858 298 3992
    C->>T: Llamada entrante
    T->>R: (vía /api/retell/inbound) registerPhoneCall(RETELL_INBOUND_AGENT_ID) → TwiML Dial SIP
    R->>WH: call_ended → busca lead por teléfono o CREA lead "Llamada entrante…"
    R->>WH: call_analyzed → resumen a notas, renombra lead si custom_analysis_data.nombre
```

### 6.8 Qué NO existe hoy en voz
- Llamadas automáticas o programadas (no hay cron ni cola de llamadas; cada llamada la dispara una persona).
- Detección de buzón de voz (AMD) ni `statusCallback` de Twilio: "no contesta / ocupado / buzón" no queda registrado en el CRM; la UI puede quedarse en "Timbrando…" si la llamada registrada nunca se conecta.
- Almacenamiento propio de grabaciones (solo el `recording_url` de Retell en `metadata`).
- Llamadas por WhatsApp (los botones "WA Llamada/Video" solo abren `wa.me`).
- Registro de costo por llamada.

---

## 7. WhatsApp, Chatwoot y n8n (lado ventas)

### 7.1 Principio
El CRM **no tiene integración directa con la API de WhatsApp** (ninguna llamada a `graph.facebook.com/.../messages` en `src/`). Todo envío pasa por:
- **n8n** (seguimientos, mensajes manuales, recordatorios, agente conversacional) usando WhatsApp Cloud API y Chatwoot;
- **Chatwoot** vía `/api/chatwoot` (mensaje manual desde la ficha).

### 7.2 `/api/webhook` — puerta de entrada de n8n (`src/app/api/webhook/route.ts`)
Auth: header `x-webhook-secret` comparado con `N8N_WEBHOOK_SECRET` con `timingSafeEqual` (`:27-33`).

POST `{action, data}`:
| action | Línea | Efecto |
|---|---|---|
| `new_lead` | 46 | Con teléfono: quita `activity_description` y `agente_asignado`, asigna agente por defecto (primer admin/superadmin activo, caché 5 min, `:12-25`), normaliza `ultimo_contacto` "YYYY/MM/DD - HH:MM" a ISO Ecuador, **`upsertLeadByPhone`**, y registra actividad `mensaje` si venía descripción. Sin teléfono: crea lead. Respuesta `{lead_id, is_new}`. Lo usa el agente de WhatsApp (iAgente 321 INMO V2) y Meta Referral Capture. |
| `update_lead` | 103 | Update directo por `id` (**sí puede retroceder etapa**, a diferencia de `new_lead`) + `autoActivateSequence` si cambia etapa. |
| `log_activity` | 127 | Inserta actividad tal cual. |
| `follow_up_sent` | 132 | Actividad + `ultimo_contacto` + `seguimientos_enviados` (legado). |
| `mark_follow_up_done` | 147 | Marca `scheduled_follow_ups.status` (`sent`/`failed`) + `completed_at`; actividad `seguimiento_auto` ("Mensaje manual" si `sequence_id` es null, "Seguimiento auto (paso N)" si no) con `message_text`; `ultimo_contacto`, `seguimientos_enviados+1` (**también cuenta los fallidos**), `proximo_seguimiento` = siguiente pendiente (no limpia `secuencia_activa`); inserta en `follow_up_logs`; añade fila en Google Sheet **"DATA 321 INMO" › "Seguimientos Enviados"** (ID de hoja fijo en `lib/google-sheets.ts:33`). |

GET `?type=`:
| type | Línea | Devuelve |
|---|---|---|
| `pending_follow_ups` | 293 | Leads con `proximo_seguimiento <= ahora` no cerrados (legado). |
| `hot_leads` | 302 | Leads calientes activos. |
| `due_follow_ups` | 308 | Filas `pending` con `scheduled_at <= ahora` + datos del lead (incluye `lead_ultimo_inbound` para la ventana 24 h). **Es lo que consume Seguimiento V6.0.** |
| `daily_digest` | 379 | Resumen para Byron: urgentes (calientes sin contacto 48 h, vencidos, sin agente, enfriándose), resumen del pipeline, acciones de hoy. (El cálculo de "fin del día" usa hora UTC.) |

### 7.3 Workflows n8n en el repo (`C:\dev\crm-321\n8n\`)
- `followup-whatsapp-automation.json` — "CRM 321 - Follow-up WhatsApp Automation" (versión inicial): cada hora, `GET due_follow_ups`, busca/crea contacto y conversación en Chatwoot y envía el `message_template` **literal** por Chatwoot; marca sent/failed. Usa `$env.CRM_WEBHOOK_URL`, `$env.CHATWOOT_*`. Obsoleto.
- `seguimiento-321-v5.json` — "Seguimiento Automático 321 V5.0" (`active:false`): cada hora en horario 08-20 Ecuador → `due_follow_ups` (URL fija `crm-321.vercel.app`) → OpenAI `gpt-4.1-mini` redacta el mensaje con el contexto del lead y la guía del paso → si `lead_ultimo_contacto` < 24 h envía texto libre, si no **plantilla `seguimiento_personalizado_321`** por WhatsApp Cloud API (phone number id fijo en la URL) → copia nota privada en Chatwoot → `mark_follow_up_done`. **Contiene el `x-webhook-secret` en claro** (3 nodos). Usa `ultimo_contacto` para la ventana 24 h (bug corregido después con `ultimo_inbound_at`, sql/028).
- **La versión en producción (V6.0, id `NRQQa549NaWIYh1K`, cada 2 min) y "Mensaje Manual CRM 321 v4.0", "Recordatorio de Citas 24H V2.0", "Dashboard Semanal 321 V1.0" NO están exportadas en el repo** (ver `docs/03-inventario.md`). La documentación de su lógica exacta requiere leerlas en n8n.

### 7.4 `/api/chatwoot` (`src/app/api/chatwoot/route.ts`) — **sin `verifyAuth`**
- Vars: `CHATWOOT_URL`, `CHATWOOT_API_TOKEN`, `CHATWOOT_ACCOUNT_ID` (default `1`).
- `GET ?phone=`: busca contacto (search general y `/contacts/search`), devuelve conversación más reciente, URLs y lista de conversaciones.
- `POST {conversation_id, message}`: envía mensaje **saliente público** (llega al cliente por WhatsApp). No registra actividad en el lead ni actualiza `ultimo_contacto`.

### 7.5 Regla de la ventana de 24 h de Meta
- Columna `leads.ultimo_inbound_at` (sql/028) + `upsertLeadByPhone` solo la actualiza con mensajes entrantes. `due_follow_ups` la expone como `lead_ultimo_inbound`. La decisión libre/plantilla se toma en n8n.

---

## 8. Ciclo de vida del lead

```mermaid
flowchart TD
    subgraph Entradas
      A1[WhatsApp / Chatwoot<br/>iAgente n8n] -->|POST /api/webhook new_lead| U
      A2[Meta Referral Capture n8n] -->|new_lead| U
      A3[Manual: Pipeline → NewLeadModal] -->|POST /api/leads| C
      A4[Llamada entrante Retell] -->|webhook call_ended| U
      A5[Tool agendar Retell con tel. nuevo] -->|/api/retell/schedule| U
    end
    U[upsertLeadByPhone<br/>dedupe por teléfono · solo avanza etapa] --> L
    C[createLead<br/>agente = creador si es 'agent'] --> L
    L((Lead<br/>stage=nuevo))

    L -->|drag&drop / botones / update_lead n8n| S2
    L -->|Llamada IA saliente exitosa<br/>call_analyzed| S2
    S2[contactado] -->|autoActivateSequence| Q1[[post_contacto<br/>d1,3,7,14,30 · 09:00]]
    S2 --> S3[calificado]
    S3 --> S4[cotizado]
    L -.->|Cotizador guarda| S4
    S4 -->|autoActivateSequence| Q2[[post_cotizacion<br/>d1,3,5,10,15]]
    S4 --> S5[videollamada]
    S5 -->|autoActivateSequence| Q3[[post_videollamada<br/>+2h, d2…d50]]
    S5 --> S6[negociacion]
    S6 --> W[cerrado_ganado]
    S6 --> P[cerrado_perdido]

    Q1 & Q2 & Q3 --> F[(scheduled_follow_ups<br/>status=pending)]
    F -->|GET due_follow_ups cada 2 min| N8N[n8n Seguimiento V6.0<br/>OpenAI redacta · WhatsApp libre o plantilla · nota en Chatwoot]
    N8N -->|mark_follow_up_done| R[status sent/failed · actividad · follow_up_logs · Google Sheet ·<br/>proximo_seguimiento · seguimientos_enviados+1]

    X[Cualquier cambio de etapa] -.->|trigger BD| ACT[(lead_activities<br/>cambio_etapa)]
    NS[Nueva secuencia] -.->|cancela pendientes anteriores| F
```

Reglas clave:
- Entrar a `contactado`, `cotizado` o `videollamada` **cancela** los pendientes previos y crea la secuencia nueva. Pasar a `calificado`, `negociacion` o `cerrado_*` **no** cancela los pendientes: un lead cerrado puede seguir recibiendo seguimientos de su secuencia anterior (n8n V5 no filtra por etapa; V6 no verificada).
- `PATCH /api/leads/[id]` y `update_lead` permiten mover a cualquier etapa (incluso retroceder); `new_lead`/upsert solo avanza.
- Volver a la misma etapa (p. ej. re-guardar cotización estando en `cotizado`) no reactiva la secuencia; desde `negociacion` → `cotizado` sí la reinicia.

---

## 9. Hallazgos: bugs, brechas y riesgos

### 9.1 Seguridad (prioridad alta)
- **S1 — `/api/chatwoot` abierto** (`src/app/api/chatwoot/route.ts:21,82`): sin `verifyAuth`. Cualquiera en Internet puede buscar contactos por teléfono y **enviar mensajes de WhatsApp a clientes** en nombre de 321. Arreglo: añadir `verifyAuth` (el frontend ya manda el Bearer).
- **S2 — Webhook Retell sin firma obligatoria** (`retell/webhook/route.ts:13-20`): si falta `x-retell-signature` se procesa igual → cualquiera puede crear leads falsos, escribir en `notas` o mover leads `nuevo→contactado` (y disparar secuencias de WhatsApp) con un `crm_lead_id` conocido. Además verifica sobre JSON re-serializado (puede fallar con firmas válidas).
- **S3 — `/api/retell/inbound` sin validar `X-Twilio-Signature`**: permite registrar llamadas en Retell (costo) desde fuera.
- **S4 — RLS abiertas a `anon`** (según SQL del repo; **verificar en Supabase**): `agents` → política `FOR ALL USING (true)` sin `TO` (aplica a `public`/anon) en `supabase/agents-migration.sql`; `citas` → `allow_all_citas FOR ALL USING (true)` (sql/012). Con la anon key (pública en el bundle) se podría leer/modificar agentes (p. ej. subirse a `superadmin`) y citas. Además `leads`, `lead_activities`, `scheduled_follow_ups`, `lead_interests` permiten **todo a cualquier usuario autenticado**: un `agent` con su token puede leer todos los leads llamando a Supabase directo, saltándose el filtro por `agent_id` de la API.
- **S5 — Secreto de n8n en git**: `n8n/seguimiento-321-v5.json` tiene `x-webhook-secret` literal en 3 nodos. Si es el mismo `N8N_WEBHOOK_SECRET` vigente, conviene rotarlo y limpiar el archivo.
- **S6 — Admin puede degradar/desactivar al superadmin** (`api/agents/[id]/route.ts:70-82`): solo se protege la asignación *hacia* superadmin, no el cambio *desde* superadmin.
- **S7 — Admin puede borrar TODOS los leads** con un clic (`DELETE /api/leads {all:true}`, `api/leads/route.ts:36-38`) sin confirmación de servidor ni papelera.
- **S8 — Permisos incompletos para rol `agent`**: `GET /api/citas` (sin `upcoming`), `PATCH/DELETE /api/citas/[id]`, `GET /api/retell/status`, `POST /api/follow-ups` `send_manual` no verifican dueño.
- **S9 — Filtro `search` sin escapar** en `getLeads` (`leads-service.ts:75-77`): caracteres `,()` alteran el filtro PostgREST (bajo impacto; usa service role).
- **S10 — Sin `middleware.ts`**: las páginas se protegen solo en el cliente (los datos sí están protegidos por la API).

### 9.2 Bugs funcionales
- **B1 — Citas 5 h tarde en Google Calendar** (regresión del commit `9c0b69d`): `createCalendarEvent` ahora espera hora **local** Ecuador sin zona (`google-calendar.ts:65-70,85`) y le quita la `Z`. `retell/schedule/route.ts:125` le pasa `utcDate.toISOString()` (UTC con `Z`) y `citas/page.tsx:79` manda `toISOString()` → una cita a las 10:00 aparece a las 15:00 en el calendario. En Supabase la hora está bien. Solo la cita desde la ficha del lead (`leads/[id]/page.tsx:1041`) funciona bien. Consecuencia extra: `checkAvailability` compara contra eventos mal ubicados.
- **B2 — Urgencia/necesidad siempre "BAJA/MEDIA" en la llamada**: `call/route.ts:128-129` usa umbrales `>7` y `>4`, pero los scores van de 0 a 5.
- **B3 — Secuencias asignadas desde la UI de Seguimientos** (`api/follow-ups/route.ts:314-325`): `sequence_id:null`, sin `step_number`, hora = ahora (no 09:00), día 0 inmediato (no +2 h). En los logs aparecen como "Mensaje manual" y n8n no recibe el nombre de la secuencia para redactar.
- **B4 — Secuencias duplicadas** en `follow-ups/page.tsx:31-75` vs `lib/sequences.ts` (ya divergen).
- **B5 — Cotizar fuerza `stage='cotizado'`** aunque el lead esté más avanzado (`cotizacion/[id]/page.tsx:150`) → retrocede y reinicia secuencia.
- **B6 — Seguimientos siguen tras cerrar**: pasar a `cerrado_*`/`calificado`/`negociacion` no cancela pendientes.
- **B7 — `mark_follow_up_done` cuenta fallidos** en `seguimientos_enviados` y no limpia `secuencia_activa` al terminar.
- **B8 — `fecha_cierre` nunca se llena** (no hay campo en la UI ni lógica al pasar a `cerrado_ganado`) → "ingresos por mes" en reportes/dashboard vacíos.
- **B9 — Citas sin agente/lead**: las creadas por Retell no tienen `agent_id` (invisibles en "próximas" para agentes) y pueden no tener `lead_id` si el agente de voz no pasa `lead_phone`; las de `/citas` nunca tienen lead.
- **B10 — Editar/eliminar/cancelar cita no sincroniza Google Calendar.**
- **B11 — Leads creados por llamada entrante/Retell sin `agent_id`** (el webhook n8n sí asigna agente por defecto; estos flujos no).
- **B12 — Notas truncadas a 5000 caracteres** al añadir resúmenes de llamada (se corta el final, que es lo más reciente).
- **B13 — Normalización de teléfono asume Ecuador** para cualquier número sin `+` (`call/route.ts:102-104`).
- **B14 — `RETELL_FROM_NUMBER` obligatorio** aunque solo se llame a Ecuador (vía Twilio).
- **B15 — `daily_digest`** calcula "fin del día" en UTC (`webhook/route.ts:427-428`): después de las 19:00 Ecuador incluye pasos del día siguiente.
- **B16 — Posible desajuste de enum `service_type`** en BD vs 16 valores del tipo TS (verificar).

### 9.3 Deuda / documentación
- `CLAUDE.md` del repo desactualizado (Next 15, checkpoint v1.4, `META_IG_USER_ID` vs `.env` `META_INSTAGRAM_USER_ID`, no lista vars de Twilio/Chatwoot/Google/n8n).
- `docs/retell-agent-prompt.md` desactualizado (§6.6). `settings/page.tsx` es decorativa.
- Código sin uso: `/api/dashboard` (UI no lo usa), `addActivity`, `cancelFollowUp`, `deleteCalendarEvent`, `getCitasByLead`, `deleteCita`, `mapStage`, `lib/mock-data.ts`, tabla `follow_up_sequences`, `lead_interests` (se guarda, no se muestra).
- Workflows n8n de producción (V6.0, Mensaje Manual v4.0, Recordatorio 24H, Dashboard Semanal) no están versionados en el repo.
- Tags de "whatsapp-calling" que no contienen código de esa función (los commits locales ya se subieron el 2026-09-26).

---

## 10. Inventario de rutas API del área

| Ruta | Métodos | Auth | Propósito |
|---|---|---|---|
| `/api/auth/me` | GET | Bearer (manual) | Perfil del agente logueado. |
| `/api/auth/setup` | POST | ninguna (solo si no hay agentes) | Crear primer superadmin. |
| `/api/agents` | GET, POST | admin | Listar / crear agente (+ usuario Auth). |
| `/api/agents/[id]` | GET, PATCH, DELETE | admin (borrado permanente: superadmin) | Ver con conteo de leads / editar / desactivar o borrar. |
| `/api/leads` | GET, POST, DELETE | Bearer; DELETE admin | Listar (filtros `stage,temperature,source,search`) / crear / borrado masivo (`ids` o `all`). |
| `/api/leads/[id]` | GET, PATCH, DELETE, POST | Bearer + dueño; DELETE admin | Lead + actividades / actualizar (+secuencia) / borrar / crear actividad. |
| `/api/dashboard` | GET | Bearer | Métricas (no usado por la UI). |
| `/api/reports` | GET | Bearer | Reportes por agente (`period`, `agent_id`). |
| `/api/follow-ups` | GET, POST, DELETE | Bearer + dueño (parcial) | Listar por `status` / activar secuencia o `send_manual` / sacar de secuencia. |
| `/api/follow-ups/[id]` | PATCH | Bearer + dueño | Cambiar estado (sent/cancelled) + recalcular lead. |
| `/api/citas` | GET, POST | Bearer | Listar (`lead_id, estado, upcoming`) / crear + Google Calendar. |
| `/api/citas/[id]` | PATCH, DELETE | Bearer (sin dueño) | Editar / borrar (sin Calendar). |
| `/api/retell/call` | POST | Bearer + dueño | Llamada IA saliente (Twilio+SIP o Retell). |
| `/api/retell/status` | GET | Bearer | Estado de llamada en vivo. |
| `/api/retell/inbound` | POST | **ninguna** (Twilio) | TwiML para llamadas entrantes. |
| `/api/retell/webhook` | POST | firma Retell **opcional** | Eventos de llamada. |
| `/api/retell/schedule` | POST | header `x-retell-schedule-secret` | Agendar cita desde la llamada. |
| `/api/webhook` | GET, POST | header `x-webhook-secret` | Puerta de n8n (leads, actividades, seguimientos, digest). |
| `/api/chatwoot` | GET, POST | **ninguna** | Buscar conversación / enviar mensaje. |

Funciones cliente (`src/lib/api.ts`): `fetchLeads:24`, `fetchLead:36`, `createNewLead:43`, `patchLead:52`, `addActivity:61`, `removeLeadApi:70`, `fetchDashboard:122`, `fetchAgents:128`, `createAgent:133`, `updateAgent:142`, `deactivateAgent:151`, `deleteAgentPermanent:156`, `fetchAgent:160`, `createRetellCall:165`, `getRetellCallStatus:175`, `fetchCitas:187`, `createCitaManual:196`, `patchCita:205`, `removeCita:214`, `fetchFollowUps:237`, `activateSequence:243`, `markFollowUpSent:252`, `cancelFollowUp:261`, `removeFromSequence:270`, `sendManualFollowUp:274`, `getChatwootConversation:283`, `sendChatwootMessage:287`.

---

## 11. Variables de entorno del área (solo nombres)

| Grupo | Variables |
|---|---|
| Supabase | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` |
| n8n | `N8N_WEBHOOK_SECRET` (entrante a `/api/webhook`), `N8N_TRIGGER_URL` (saliente, dispara envío de mensaje manual) |
| Retell | `RETELL_API_KEY`, `RETELL_AGENT_ID`, `RETELL_INBOUND_AGENT_ID`, `RETELL_FROM_NUMBER`, `RETELL_SCHEDULE_SECRET` |
| Twilio | `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM_NUMBER` (fallback en código `+18582983992`) |
| Google | `GOOGLE_SERVICE_ACCOUNT_EMAIL`, `GOOGLE_PRIVATE_KEY`, `GOOGLE_CALENDAR_ID` (Sheet ID de "DATA 321 INMO" fijo en código) |
| Chatwoot | `CHATWOOT_URL`, `CHATWOOT_API_TOKEN`, `CHATWOOT_ACCOUNT_ID` |
| En workflows n8n (repo) | `CRM_WEBHOOK_URL`, `CHATWOOT_URL`, `CHATWOOT_ACCOUNT_ID`, `CHATWOOT_API_TOKEN` (como `$env`), credenciales `openAiApi` y `httpHeaderAuth` |

---

## 12. Crons y automatizaciones

| Qué | Dónde | Frecuencia | Relación con ventas |
|---|---|---|---|
| `/api/post-pro/schedule` | `vercel.json` | 14:00 UTC diario | Ninguna (Marketing). |
| Seguimiento Automatico 321 V6.0 | n8n (no en repo) | cada 2 min | Envía `scheduled_follow_ups` vencidos por WhatsApp. |
| Mensaje Manual CRM 321 v4.0 | n8n (no en repo) | on-demand vía `N8N_TRIGGER_URL` | Envío inmediato de mensajes manuales. |
| Recordatorio de Citas 24H V2.0 | n8n (no en repo) | — | Recordatorio de citas. |
| Dashboard Semanal 321 V1.0 | n8n (no en repo) | — | Probablemente usa `daily_digest`/métricas (no verificado). |
| iAgente 321 INMO V2 | n8n (no en repo) | webhook Chatwoot | Crea/actualiza leads (`new_lead`, `update_lead`, `log_activity`). |
| Triggers Postgres | Supabase | por fila | `updated_at`, `cambio_etapa`. |
| Webhooks Retell | Retell → CRM | por evento | Actividades, notas, avance a `contactado`. |

---

## 13. Qué está automatizado vs. manual hoy

| Proceso | Automatizado | Manual |
|---|---|---|
| Captura de leads de WhatsApp / anuncios Meta | Sí (n8n → `new_lead`, dedupe por teléfono, agente por defecto) | — |
| Captura de leads por llamada entrante | Sí (lead creado al terminar la llamada, sin agente) | Asignar agente |
| Alta de lead de otras fuentes (letrero, referido, portal) | — | Formulario en Pipeline |
| Cambio de etapa | Parcial: `nuevo→contactado` si la llamada IA saliente es exitosa; `→cotizado` al guardar cotización; el agente de WhatsApp puede avanzar etapas | Kanban / botones de etapa |
| Registro del cambio de etapa | Sí (trigger BD) | — |
| Secuencias de seguimiento | Sí: se crean al entrar a contactado/cotizado/videollamada; n8n redacta con IA y envía | Asignar/quitar secuencias a mano; marcar enviado a mano |
| Mensajes manuales masivos/programados | Envío por n8n | Redactar y elegir leads |
| Llamadas de venta | La conversación la hace la IA; el resumen y la transcripción se guardan solos | **Iniciar cada llamada** (botón) |
| Agendar citas | Sí durante la llamada IA (Calendar + CRM) | Desde ficha o `/citas`; confirmar/completar/cancelar estados |
| Recordatorio de cita | Sí (n8n 24 h) | — |
| Cotización | PDF y datos en el lead | Armar ítems y enviar el PDF al cliente |
| Cierre (ganado/perdido) | — | Botón; `monto_cerrado`/`motivo_perdida` a mano; `fecha_cierre` sin UI |
| Alertas / resumen diario | `daily_digest` disponible para n8n; dashboard calcula urgentes | Revisar dashboard |
| Reportes | Cálculo automático | Consultar/exportar CSV |
| Gestión de agentes | — | Página `/admin` |

---

## 14. Recomendaciones priorizadas (sin implementar)
1. Proteger `/api/chatwoot` con `verifyAuth` y registrar actividad al enviar.
2. Hacer obligatoria la firma en `/api/retell/webhook` (sobre el cuerpo crudo) y validar `X-Twilio-Signature` en `/api/retell/inbound`.
3. Corregir B1: pasar a `createCalendarEvent` la hora local (`"${appointment_date}T${appointment_time}:00"`) en `retell/schedule`, y en `citas/page.tsx` enviar el valor del input sin `toISOString()`.
4. Revisar en Supabase las políticas RLS de `agents` y `citas` (restringir a `service_role`) y considerar políticas por `agent_id` en `leads`.
5. Rotar `N8N_WEBHOOK_SECRET` y quitarlo de `n8n/seguimiento-321-v5.json`; exportar V6.0 y demás workflows de ventas al repo o a `listapro/n8n/workflows/`.
6. Cancelar pendientes al pasar a `cerrado_*`; unificar secuencias en `lib/sequences.ts`; que la UI de Seguimientos use `autoActivateSequence`.
7. Llenar `fecha_cierre` al pasar a `cerrado_ganado`; umbrales de urgencia/necesidad 0-5; pasar `lead_phone`/`crm_lead_id` al tool de agenda y asignar `agent_id` a citas y leads creados por voz.
8. Actualizar `CLAUDE.md` del repo y `docs/retell-agent-prompt.md`.
