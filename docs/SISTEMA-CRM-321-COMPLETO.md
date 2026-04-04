# CRM 321 Soluciones Inmobiliarias — Documentación Completa del Sistema

**Última actualización:** 2026-04-04
**Checkpoint:** v1.1-adsboom-reel-working (commit 57a1a75)
**URL Producción:** https://crm.321archlab.com
**Stack:** Next.js 15, React 19, TypeScript, Tailwind CSS, Supabase, Meta API v22.0, OpenAI, Retell AI

---

## Módulos del Sistema

### 1. VENTAS (Sales Pipeline)
| Página | Ruta | Estado |
|--------|------|--------|
| Dashboard | `/` | Funcional |
| Pipeline Kanban | `/pipeline` | Funcional |
| Lista de Leads | `/leads` | Funcional |
| Detalle Lead | `/leads/[id]` | Funcional |
| Seguimientos automáticos | `/follow-ups` | Funcional |
| Citas / Agenda | `/citas` | Funcional |

**Tablas:** leads, lead_activities, scheduled_follow_ups, citas
**Integraciones:** Retell AI (llamadas), Google Calendar, ChatWoot, n8n (WhatsApp)

### 2. CATÁLOGO
| Página | Ruta | Estado |
|--------|------|--------|
| Propiedades | `/properties` | Funcional |
| Detalle Propiedad | `/properties/[id]` | Funcional |
| Base de Precios CAMICON | `/catalogo` | Funcional |
| Catálogo 321 | `/catalogo-321` | Funcional |
| Catálogo Público | `/catalogo-publico` | Funcional |

**Tablas:** properties, catalogo_rubros, catalogo_321

### 3. OPERACIONES
| Página | Ruta | Estado |
|--------|------|--------|
| Obras / Proyectos | `/obras` | Funcional |
| Detalle Obra | `/obras/[id]` | Funcional |
| Admin Airbnb | `/admin-airbnb` (dentro de sidebar) | Funcional |
| 321 Post Pro | `/post-pro` | Funcional |
| **321 AdsBoom** | `/ads-manager` | **Funcional (v1.1)** |

**Tablas:** obras, obra_fases, obra_registros, propiedades_admin, reservas, gastos_propiedad, publicaciones_postpro, campanas_meta, ad_sets, ads_meta

### 4. ANÁLISIS
| Página | Ruta | Estado |
|--------|------|--------|
| Reportes Ventas | `/reportes` | Funcional |
| Reportes Post Pro | `/reportes/post-pro` | Funcional |
| Configuración | `/settings` | Funcional |

### 5. ADMIN
| Página | Ruta | Estado |
|--------|------|--------|
| Calculadora ROI | `/calculadora-roi` | Funcional |
| Gestión Agentes | `/admin` (sidebar) | Funcional |
| Cotizaciones | `/cotizacion/[id]` | Funcional |
| Portal Público Obra | `/obra-publica/[token]` | Funcional |

---

## 321 AdsBoom — Estado Detallado (v1.1)

### Funciona correctamente:
- Crear campaña (ABO y CBO)
- Crear conjuntos de anuncios (targeting, intereses, ciudades, placements)
- Crear anuncios: imagen individual
- Crear anuncios: carousel (2-10 imágenes)
- Crear anuncios: **reel/video real MP4** (ffmpeg, 9:16, H.264, fade transitions)
- Flujo IA completo (GPT-4.1-mini genera plan → usuario revisa → publica)
- Flujo Manual completo
- WhatsApp como destino de conversión
- Búsqueda de intereses vía Meta API
- Búsqueda de ciudades Ecuador vía Meta API
- Métricas (sync desde Meta: reach, impressions, clicks, spend, CTR)
- Generación de imágenes IA (OpenAI gpt-image-1 / Google Imagen 3)
- Instagram User ID asociado a creatives
- Advantage+ audience (age_min max 25, age_max fijo 65)
- Conversión de URLs Google Drive a descarga directa

### Pendiente (Reel Pro):
- Texto overlay en video (drawtext ffmpeg)
- Voiceover con OpenAI TTS
- Subtítulos sincronizados
- Plan documentado en: `docs/ADSBOOM-REEL-PRO-PLAN.md`

### Variables de entorno requeridas:
```
META_PAGE_ACCESS_TOKEN=...
META_AD_ACCOUNT_ID=act_...
META_PAGE_ID=...
META_PIXEL_ID=698958766431367
META_IG_USER_ID=17841445688986577
OPENAI_API_KEY=...
GOOGLE_AI_API_KEY=AIzaSy...
```

---

## Integraciones Externas

| Servicio | Uso | Archivos |
|----------|-----|----------|
| **Meta Marketing API v22.0** | Campañas, AdSets, Ads, métricas | `api/ads-manager/route.ts` |
| **OpenAI** | Copies IA (gpt-4.1-mini), imágenes (gpt-image-1), TTS futuro | `api/ads-manager/route.ts` |
| **Google Imagen 3** | Generación de imágenes alternativa | `api/ads-manager/route.ts` |
| **Retell AI** | Llamadas de voz IA a leads | `api/retell/*` |
| **Google Calendar** | Sincronización de citas | `lib/google-calendar.ts` |
| **ChatWoot** | Inbox unificado de conversaciones | `api/chatwoot/route.ts` |
| **n8n** | Workflows automáticos (seguimientos, WhatsApp) | `n8n/` |
| **Supabase Storage** | Almacenamiento de imágenes, videos temporales | Bucket: `ai-generated-ads` |
| **ffmpeg** | Generación de video MP4 para Reels | `lib/video-generator.ts` |

---

## Base de Datos — Tablas Principales

### CRM Core
- `leads` — Prospectos y clientes
- `lead_activities` — Historial de actividades por lead
- `agents` — Equipo de ventas
- `citas` — Agenda de reuniones
- `scheduled_follow_ups` — Secuencias automáticas de seguimiento

### Propiedades
- `properties` — Inmuebles en venta/arriendo
- `propiedades_admin` — Propiedades administradas (Airbnb/arriendo)
- `reservas` — Reservaciones
- `gastos_propiedad` — Gastos por propiedad
- `tareas_propiedad` — Tareas de mantenimiento/limpieza

### Obras
- `obras` — Proyectos de construcción
- `obra_fases` — Fases del proyecto
- `obra_registros` — Registros de avance, fotos, gastos

### Marketing
- `publicaciones_postpro` — Posts de redes sociales
- `campanas_meta` — Campañas Meta Ads
- `ad_sets` — Conjuntos de anuncios
- `ads_meta` — Anuncios individuales

### Catálogo
- `catalogo_rubros` — Precios CAMICON
- `catalogo_321` — Productos/servicios 321
- `roi_unit_types` — Tipos de unidad para calculadora ROI

---

## Flujos de Datos Clave

### Lead → Venta
```
Lead creado → Pipeline → Seguimiento automático (n8n/WhatsApp)
→ Llamada IA (Retell) → Cita agendada (Google Calendar)
→ Cotización → Cierre
```

### Propiedad → Publicidad
```
Propiedad creada → Post Pro (contenido IA) → Instagram
→ AdsBoom (campaña Meta) → Métricas → Optimización
```

### Obra → Entrega
```
Obra creada → Fases definidas → Personal asignado
→ Registros diarios → Avance % → Portal público (token)
→ Entrega final
```

---

## Archivos Clave

| Archivo | Propósito |
|---------|-----------|
| `src/lib/api.ts` | Funciones cliente para todas las APIs |
| `src/lib/supabase.ts` | Cliente Supabase (anon + service) |
| `src/lib/auth-context.tsx` | Contexto de autenticación React |
| `src/lib/auth-helpers.ts` | Verificación JWT en API routes |
| `src/lib/leads-service.ts` | Lógica de negocio de leads |
| `src/lib/sequences.ts` | Templates de seguimiento automático |
| `src/lib/google-calendar.ts` | Integración Google Calendar |
| `src/lib/video-generator.ts` | Generador de video MP4 con ffmpeg |
| `src/components/Sidebar.tsx` | Navegación principal |
| `src/components/AppShell.tsx` | Layout wrapper con auth guards |
| `next.config.ts` | Config Next.js (serverExternalPackages: ffmpeg) |

---

## Migraciones SQL

| Archivo | Contenido |
|---------|-----------|
| `003-009` | Catálogo CAMICON, servicios |
| `010` | iCal URL para Airbnb |
| `011` | Publicaciones Post Pro |
| `012` | Citas |
| `013-015` | Obras Pro, Properties Pro, Admin Airbnb Pro |
| `016-018` | ROI unit types e imágenes |
| `019` | Seguimientos programados |
| `020-021` | Galerías (properties + admin_airbnb) |
| `022` | Publicaciones programadas |
| `023` | Campañas Meta |
| `024` | Storage temp media |
| `025` | Catálogo 321 |
| `026` | AdsBoom (ad_sets, ads_meta) |
| `027` | AdsBoom v2 (media_type, pixel_id, instagram_user_id) |

---

## Roles y Permisos

| Rol | Acceso |
|-----|--------|
| **superadmin** | Todo el sistema, gestión de agentes |
| **admin** | Todo excepto gestión de agentes |
| **agent** | Solo sus propios leads y propiedades |

---

## Git Tags (Checkpoints)

| Tag | Descripción |
|-----|-------------|
| `v0.9-last-working` | Último estado pre-rewrite de AdsBoom |
| `v1.0-adsboom-working` | AdsBoom funcional (imagen, carousel, WhatsApp) |
| `v1.1-adsboom-reel-working` | AdsBoom con reels MP4 reales (ffmpeg) |
