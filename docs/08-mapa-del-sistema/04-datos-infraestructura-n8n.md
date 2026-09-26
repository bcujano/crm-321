# D · Auditoría de datos e infraestructura — 321 INMO

**Fecha de la fotografía:** 2026-09-19 · **Modo:** solo lectura (no se modificó, activó, ejecutó ni desplegó nada).
**Regla de este documento:** aquí solo van **nombres** de variables y credenciales. Ningún valor secreto.

Fuentes consultadas:
- Supabase CRM: especificación OpenAPI de PostgREST (`/rest/v1/`), conteos exactos por tabla (`Prefer: count=exact`) y `/storage/v1/bucket`.
- Repo CRM `C:\dev\crm-321`: `sql/*.sql`, `supabase/*.sql`, `vercel.json`, rutas `src/app/api/**`.
- n8n (MCP): `search_workflows`, `get_workflow_details`, `list_credentials`. Los 4 workflows nuevos se leyeron de `listapro/n8n/workflows/*.json`.
- Railway CLI 4.36.1 (`status`, `list`, `variables --kv` → solo nombres).
- Vercel CLI (`env ls`, `ls`, `domains ls`, `project ls`).
- Documentación previa: `docs/03-inventario.md`, `SISTEMA INMO/PROJECT_CONTEXT.md`, `SISTEMA INMO/CHECKPOINT.md`.

---

## 1. Mapa general

| Pieza | Dónde vive | Dominio / identificador | Rol |
|---|---|---|---|
| CRM 321 (Next.js) | Vercel, proyecto `crm-321` (Node 24.x) | `crm.321archlab.com` (alias `crm-321.vercel.app`) | Interfaz y API central: leads, citas, seguimientos, obras, admin Airbnb, Post Pro, Marketing iA, AdsBoom, llamadas Retell |
| Base de datos CRM | Supabase proyecto `ouvbfijqyzhqnbsddbxr` | `NEXT_PUBLIC_SUPABASE_URL` | 52 tablas + 1 RPC + 2 buckets |
| Base "Emprendimientum" | Supabase proyecto `bkbjbjirrsxbesvywmjd` (pooler aws-1-us-east-1) | credencial n8n `Postgres account` | Memoria del iAgente (`n8n_321inmo_chat_histories`) y `meta_referrals`. **No es la base del CRM** |
| n8n | Railway, proyecto `321` (servicios `Primary` + `Worker` + `Postgres` + `Redis`) | `primary-production-ed243.up.railway.app` | Orquestación: bot WhatsApp, seguimientos, redes, cotizador PDF, motor, alertas |
| Chatwoot | Railway (`Chatwoot` + `Postgres-Kb8O` + `Valkey`) | `chatwoot-production-8564.up.railway.app` | Bandeja WhatsApp. Cuenta 1 = 321 INMO, cuenta 3 = Laundry VIP |
| Post Pro + Motor de Contenido IA (Python) | Railway `postpro-321` (volumen `/data`) | `postpro.321archlab.com` | Genera piezas (Higgsfield por CLI), Director de Marketing, publica |
| `webhook-321inmo` | Railway | `webhook-321inmo-production.up.railway.app` | **Sin despliegue**; bot Python abandonado, pero conserva secretos de Meta |
| Cotizador público | Vercel `cotizador-321` | `cotiza.321archlab.com` | Cotizador online (escribe `cotizaciones_online` / lee `cot_*`) |
| Otros proyectos Vercel | `laundry-vip`, `atmi`, `adsboom`, `cargotectura` | `*.vercel.app` | `laundry-vip` es otro negocio; `adsboom` es proyecto aparte (122 días sin cambios) |
| WhatsApp Cloud API 321 | Meta, Phone Number ID `937260122807094` | graph.facebook.com v21/v22 | Envío de mensajes/plantillas (`seguimiento_personalizado_321`, `recordatorio_cita_24h`) |
| WhatsApp Cloud API Laundry | Meta, Phone Number ID `1220603671147410` | — | Solo Laundry VIP |
| Meta página/IG 321 | Página `108060001396487`, IG `17841445688986577` (@tresdosuno.inmo), App `934427546121953` | — | Comentarios, DMs, publicación, Ads |
| Retell AI + Twilio | SaaS externos | Número Twilio de EE. UU. (inbound) + SIP LiveKit de Retell | Llamadas de voz IA salientes/entrantes desde el CRM |
| Google Workspace | OAuth proyecto `agentes-ia-2` + service account del CRM | Calendar "Citas 321 Arquitectura", Sheet "DATA 321 INMO", Drive | Agenda, CRM heredado en Sheets, PDFs de cotización |
| OpenAI | API | api.openai.com | gpt-4.1-mini (agentes, seguimientos), gpt-4o-mini (referrals), Whisper (audio) |
| Higgsfield | CLI con sesión en volumen `/data/higgsfield` | — | Imágenes/video con Soul y Avatar **Byron 2.0** |
| Dominios en Vercel | `321archlab.com`, `emprendimientum.com` | DNS de terceros | — |

---

## 2. Supabase CRM (`ouvbfijqyzhqnbsddbxr`)

**Resumen:** 52 tablas en `public`, 0 vistas expuestas, 1 función RPC (`search_catalogo`), enums `lead_stage`, `lead_temperature`, `lead_source`, `service_type`. Filas totales aprox. 2.360, de las cuales 940 son `lead_activities` y 540 `catalogo_rubros`.

Tablas con datos reales de operación: `leads` 198 · `lead_activities` 940 · `scheduled_follow_ups` 137 · `follow_up_logs` 155 · `citas` 14 · `publicaciones_programadas` 40 · `publicaciones_postpro` 20 · `obra_fases` 42 · `marketing_metricas` 17 · `marketing_competidores` 16 · `cotizaciones_online` 11.

Tablas **vacías** (0 filas): `ads_meta`, `contenido_reglas`, `documentos_admin`, `follow_up_sequences`, `gastos_propiedad`, `inventario_propiedad`, `lead_interests`, `mantenimientos`, `n8n_321inmo_chat_histories`, `novedades_admin`, `obra_asistencia`, `obra_checklists`, `obra_documentos`, `obra_entregas`, `obra_pagos`, `obra_personal`, `obra_proveedores`, `obra_registros`, `pagos_servicios`, `personal_admin`, `projects`, `unidades_vivienda` (22 de 52). Casi todo el módulo Admin Airbnb Pro y Obras Pro está construido pero sin uso.

Notas de catálogo: "PK" = clave primaria; "→tabla" = llave foránea declarada. Los conteos son exactos al 2026-09-19.

### CRM núcleo: leads, agentes, citas y seguimientos

| Tabla | Filas | Migración | Columnas (tipo) |
|---|---:|---|---|
| `leads` | 198 | supabase/schema.sql (+019, 028, agents-migration) | id uuid PK, created_at timestamptz, updated_at timestamptz, nombre text, telefono text, email text, cedula_ruc text, stage lead_stage, temperature lead_temperature, source lead_source, service_type service_type, servicio_detalle text, necesidad_score integer, urgencia_score integer, presupuesto_estimado numeric, tiene_terreno boolean, tiene_financiamiento boolean, agente_asignado text, ultimo_contacto timestamptz, proximo_seguimiento timestamptz, seguimientos_enviados integer, secuencia_activa text, ubicacion_proyecto text, metros_cuadrados numeric, tipo_proyecto text, cotizacion_numero text, cotizacion_monto numeric, cotizacion_fecha timestamptz, motivo_perdida text, fecha_cierre timestamptz, monto_cerrado numeric, notas text, whatsapp_conversation_id text, tags text[], agent_id uuid →agents, ultimo_inbound_at timestamptz |
| `lead_activities` | 940 | supabase/schema.sql | id uuid PK, lead_id uuid →leads, created_at timestamptz, type text, description text, metadata jsonb |
| `lead_interests` | 0 | 020_lead_interests | id uuid PK, lead_id uuid →leads, property_id uuid →properties, catalogo_id uuid →catalogo_321, interest_type text, notes text, created_at timestamptz |
| `agents` | 3 | supabase/agents-migration.sql (+add-agent-fields) | id uuid PK, auth_user_id uuid, nombre text, email text, role text, active boolean, created_at timestamptz, telefono text, avatar_url text, bio text |
| `citas` | 14 | 012 | id uuid PK, lead_id uuid →leads, agent_id uuid →agents, fecha_hora timestamptz, duracion_minutos integer, tipo text, estado text, google_event_id text, google_calendar_link text, retell_call_id text, notas text, ubicacion text, created_at timestamptz, updated_at timestamptz |
| `follow_up_sequences` | 0 | supabase/schema.sql | id uuid PK, name text, trigger_stage lead_stage, is_active boolean, messages jsonb |
| `scheduled_follow_ups` | 137 | supabase/schema.sql + 019 | id uuid PK, lead_id uuid →leads, sequence_id text, scheduled_at timestamptz, message_template text, message_type text, status text, sent_at timestamptz, created_at timestamptz, step_number integer, completed_at timestamptz |
| `follow_up_logs` | 155 | 029 | id uuid PK, follow_up_id uuid →scheduled_follow_ups, lead_id uuid →leads, lead_name text, lead_phone text, tipo text, sequence_id text, step_number integer, message_text text, estado text, created_at timestamptz |
| `projects` | 0 | supabase/schema.sql | id uuid PK, nombre text, tipo text, ubicacion text, metros numeric, precio_m2 numeric, duracion text, estado text, descripcion text, link_fotos text, created_at timestamptz |
| `n8n_321inmo_chat_histories` | 0 | **sin migración en repo** | id bigint PK, session_id text, message jsonb, created_at timestamptz |

### Inventario comercial y catálogos

| Tabla | Filas | Migración | Columnas (tipo) |
|---|---:|---|---|
| `properties` | 1 | supabase/schema.sql (+014, 020_properties_galeria, 033) | id uuid PK, ref text, tipo text, ubicacion text, direccion text, metros_construidos numeric, metros_terreno numeric, dormitorios integer, banos integer, parqueaderos integer, precio_venta numeric, precio_alquiler numeric, estado text, propietario text, link_fotos text, link_video text, created_at timestamptz, provincia text, ciudad text, parroquia text, sector text, latitud numeric, longitud numeric, nro_predio text, propietario_cedula text, propietario_telefono text, propietario_email text, propietario_tipo text, titulo text, descripcion text, operacion text, pisos integer, anio_construccion integer, estado_conservacion text, medios_banos integer, metros_utiles numeric, espacios text[], servicios text[], tipo_agua_caliente text, amenidades text[], alicuota numeric, comision_porcentaje numeric, disponibilidad_inmediata boolean, fecha_disponible date, amoblado text, mascotas boolean, link_tour_virtual text, link_drone text, link_planos text, agent_id uuid →agents, tags text[], notas_internas text, destacada boolean, updated_at timestamptz, galeria jsonb, segmentacion_ads jsonb |
| `catalogo_321` | 2 | 025 (+033) | id uuid PK, nombre text, categoria text, subcategoria text, descripcion text, descripcion_corta text, precio numeric, precio_desde numeric, precio_hasta numeric, moneda text, galeria jsonb, video_url text, ficha_tecnica_url text, dimensiones jsonb, materiales text[], tiempo_entrega text, stock integer, variantes jsonb, especificaciones jsonb, destacado boolean, activo boolean, orden integer, token_publico uuid, created_at timestamptz, updated_at timestamptz, segmentacion_ads jsonb |
| `catalogo_rubros` | 540 | 003 (+004, 007, 008, 009) | id integer PK, codigo text, ref integer, categoria text, subcategoria text, descripcion text, unidad text, costo_materiales numeric, costo_mano_obra numeric, costo_equipo numeric, costo_directo numeric, fuente text, periodo text, created_at timestamptz, precio_desde numeric, precio_hasta numeric |
| `roi_unit_types` | 5 | 016 (+017, 018) | id uuid PK, nombre text, precio numeric, metros_cuadrados numeric, tarifa_noche_sugerida numeric, orden integer, activo boolean, created_at timestamptz, updated_at timestamptz, imagenes jsonb |

### Cotizador online (tablas cot_*)

| Tabla | Filas | Migración | Columnas (tipo) |
|---|---:|---|---|
| `cotizaciones_online` | 11 | **sin migración en repo** | id uuid PK, lead_id uuid →leads, servicio text, variante text, modo text, parametros jsonb, items jsonb, subtotal numeric, iva numeric, total numeric, pdf_url text, enviado_email boolean, created_at timestamptz |
| `cot_acabado_opciones` | 63 | **sin migración en repo** | id uuid PK, seccion text, seccion_display text, subcategoria text, camicon_code text, nombre_display text, descripcion_larga text, unidad text, costo_material numeric, factor_mano_obra numeric, precio_total_unit numeric, nivel text, orden integer, activo boolean, fuente text, created_at timestamptz |
| `cot_aranceles_cae` | 40 | **sin migración en repo** | id uuid PK, tabla text, categoria text, tramo_inicio numeric, tramo_fin numeric, honorario_basica numeric, honorario_excedente_pct numeric, notas text, fuente text, created_at timestamptz |
| `cot_ciudades` | 19 | **sin migración en repo** | id uuid PK, nombre text, provincia text, zona text, factor_flete numeric, visita_preliminar_usd numeric, orden integer, activo boolean |
| `cot_honorarios_construccion` | 11 | **sin migración en repo** | id uuid PK, codigo text, actividad text, descripcion text, honorario_pct numeric, honorario_mil numeric, base_calculo text, notas text, fuente text, created_at timestamptz |
| `cot_niveles_construccion` | 9 | **sin migración en repo** | id uuid PK, tipo_construccion text, nivel_acabado text, con_diseno boolean, precio_m2_obra numeric, descripcion text, activo boolean, created_at timestamptz |
| `cot_rubros_camicon` | 63 | **sin migración en repo** | id uuid PK, camicon_code text, categoria text, subcategoria text, descripcion text, unidad text, costo_material numeric, proveedor_codigo text, fuente text, created_at timestamptz |

### Administración de propiedades / Airbnb

| Tabla | Filas | Migración | Columnas (tipo) |
|---|---:|---|---|
| `propiedades_admin` | 1 | 005 (+010, 015, 021, 033) | id uuid PK, nombre text, tipo_admin text, direccion text, ciudad text, propietario_nombre text, propietario_telefono text, propietario_email text, comision_porcentaje numeric, renta_mensual numeric, num_habitaciones integer, num_banos integer, capacidad_huespedes integer, amenities text[], link_airbnb text, link_fotos text, notas text, estado text, created_at timestamptz, updated_at timestamptz, ical_url text, tipo_inmueble text, tipo_estructura text, tiene_guardia boolean, tiene_recepcion boolean, tiene_portero boolean, check_in_autonomo boolean, tipo_acceso text, instrucciones_acceso text, instrucciones_checkin text, instrucciones_checkout text, reglas_casa text, contacto_emergencia_nombre text, contacto_emergencia_telefono text, agent_id uuid →agents, token_publico uuid, token_publico_activo boolean, galeria jsonb, segmentacion_ads jsonb |
| `reservas` | 3 | 005 | id uuid PK, propiedad_id uuid →propiedades_admin, huesped_nombre text, huesped_telefono text, huesped_email text, plataforma text, check_in date, check_out date, noches integer, monto_total numeric, monto_limpieza numeric, monto_comision_plataforma numeric, monto_comision_321 numeric, estado text, notas text, created_at timestamptz |
| `tareas_propiedad` | 1 | 005 | id uuid PK, propiedad_id uuid →propiedades_admin, reserva_id uuid →reservas, tipo text, descripcion text, asignado_a text, fecha_programada timestamptz, completada boolean, notas text, created_at timestamptz |
| `gastos_propiedad` | 0 | 005 | id uuid PK, propiedad_id uuid →propiedades_admin, tipo text, descripcion text, monto numeric, fecha date, pagado_por text, created_at timestamptz |
| `unidades_vivienda` | 0 | 015 | id uuid PK, propiedad_id uuid →propiedades_admin, codigo text, tipo text, metros_cuadrados numeric, ocupante_nombre text, ocupante_telefono text, ocupante_email text, tipo_contrato text, fecha_inicio_contrato date, fecha_fin_contrato date, renta_mensual numeric, alicuota_mensual numeric, estado text, notas text, created_at timestamptz, updated_at timestamptz |
| `documentos_admin` | 0 | 015 | id uuid PK, propiedad_id uuid →propiedades_admin, unidad_id uuid →unidades_vivienda, tipo text, nombre text, url text, fecha_documento date, fecha_vencimiento date, estado text, visible_propietario boolean, notas text, created_at timestamptz |
| `inventario_propiedad` | 0 | 015 | id uuid PK, propiedad_id uuid →propiedades_admin, categoria text, item text, cantidad integer, estado text, valor_estimado numeric, ubicacion_en_propiedad text, foto_url text, fecha_ultima_revision date, notas text, created_at timestamptz |
| `mantenimientos` | 0 | 015 | id uuid PK, propiedad_id uuid →propiedades_admin, unidad_id uuid →unidades_vivienda, tipo text, categoria text, descripcion text, asignado_a text, telefono_tecnico text, fecha_programada date, fecha_completada date, costo numeric, estado text, recurrente boolean, frecuencia text, proxima_fecha date, notas text, created_at timestamptz |
| `novedades_admin` | 0 | 015 | id uuid PK, propiedad_id uuid →propiedades_admin, tipo text, titulo text, contenido text, visible_propietario boolean, created_at timestamptz |
| `pagos_servicios` | 0 | 015 | id uuid PK, propiedad_id uuid →propiedades_admin, servicio text, periodo text, monto numeric, fecha_pago date, fecha_vencimiento date, estado text, metodo_pago text, nro_comprobante text, pagado_por text, notas text, created_at timestamptz |
| `personal_admin` | 0 | 015 | id uuid PK, nombre text, rol text, telefono text, cedula text, propiedades_asignadas uuid[], tipo_operacion text, servicios text[], horario text, sueldo_mensual numeric, estado text, disponibilidad text, calificacion integer, fecha_ingreso date, notas text, created_at timestamptz |

### Seguimiento de obra

| Tabla | Filas | Migración | Columnas (tipo) |
|---|---:|---|---|
| `obras` | 3 | 006 | id uuid PK, lead_id uuid →leads, agent_id uuid, nombre text, descripcion text, ubicacion text, metros_cuadrados numeric, presupuesto_preliminar numeric, presupuesto_definitivo numeric, cotizacion_id text, fecha_inicio date, fecha_fin_estimada date, fecha_fin_real date, estado text, avance_global numeric, public_token text, notas text, created_at timestamptz, updated_at timestamptz |
| `obra_fases` | 42 | 006 | id uuid PK, obra_id uuid →obras, nombre text, orden integer, avance numeric, fecha_inicio date, fecha_fin_estimada date, fecha_fin_real date, estado text, notas text, created_at timestamptz |
| `obra_registros` | 0 | 006 | id uuid PK, obra_id uuid →obras, fase_id uuid →obra_fases, tipo text, descripcion text, foto_url text, monto numeric, fecha date, autor text, created_at timestamptz |
| `obra_asistencia` | 0 | 013 | id uuid PK, obra_id uuid →obras, personal_id uuid →obra_personal, fecha date, horas numeric, fase_id uuid →obra_fases, notas text, created_at timestamptz |
| `obra_checklists` | 0 | 013 | id uuid PK, obra_id uuid →obras, fase_id uuid →obra_fases, item text, completado boolean, fecha_completado date, verificado_por text, notas text, created_at timestamptz |
| `obra_documentos` | 0 | 013 | id uuid PK, obra_id uuid →obras, fase_id uuid →obra_fases, nombre text, tipo text, url text, canvas_data text, version integer, notas text, autor text, created_at timestamptz |
| `obra_entregas` | 0 | 013 | id uuid PK, obra_id uuid →obras, proveedor_id uuid →obra_proveedores, fase_id uuid →obra_fases, material text, cantidad text, fecha_programada date, fecha_entrega date, estado text, notas text, created_at timestamptz |
| `obra_pagos` | 0 | 013 | id uuid PK, obra_id uuid →obras, proveedor_id uuid →obra_proveedores, concepto text, monto numeric, fecha date, fecha_vencimiento date, metodo_pago text, nro_factura text, estado text, comprobante_url text, notas text, created_at timestamptz |
| `obra_personal` | 0 | 013 | id uuid PK, obra_id uuid →obras, nombre text, rol text, telefono text, cedula text, costo_diario numeric, estado text, created_at timestamptz |
| `obra_proveedores` | 0 | 013 | id uuid PK, obra_id uuid →obras, nombre text, ruc text, telefono text, email text, rubro text, direccion text, notas text, estado text, created_at timestamptz |

### Post Pro y Contenido IA

| Tabla | Filas | Migración | Columnas (tipo) |
|---|---:|---|---|
| `publicaciones_postpro` | 20 | 011 | id uuid PK, propiedad_source text, propiedad_id text, propiedad_nombre text, tipo text, listing_id_postpro text, caption text, publicado_instagram boolean, fecha_publicacion timestamptz, postpro_url text, created_at timestamptz, created_by uuid →agents |
| `publicaciones_programadas` | 40 | 022 (+031, 032) | id uuid PK, propiedad_source text, propiedad_id text, propiedad_nombre text, tipo text, caption text, media_urls jsonb, plataformas jsonb, fecha_programada timestamptz, estado text, resultado jsonb, error_mensaje text, intentos integer, created_at timestamptz, created_by uuid →agents, origen text, linea text, parametros jsonb, generacion jsonb, requiere_aprobacion boolean, aprobado_por uuid →agents, aprobado_at timestamptz, regla_id uuid →contenido_reglas, updated_at timestamptz, plan_id uuid →marketing_planes |
| `contenido_reglas` | 0 | 031 | id uuid PK, nombre text, activa boolean, linea text, tipo text, fuente_source text, fuente_id text, fuente_nombre text, dias_semana integer[], hora time, plataformas jsonb, instrucciones text, parametros jsonb, requiere_aprobacion boolean, fecha_inicio date, fecha_fin date, created_by uuid →agents, created_at timestamptz, updated_at timestamptz |

### Marketing iA · Director

| Tabla | Filas | Migración | Columnas (tipo) |
|---|---:|---|---|
| `marketing_planes` | 2 | 032 | id uuid PK, mes date, estado text, resumen text, objetivos jsonb, investigacion jsonb, informe_mes_anterior jsonb, piezas jsonb, creditos_estimados numeric, comentarios text, requiere_aprobacion_piezas boolean, aprobado_por uuid →agents, aprobado_at timestamptz, error_mensaje text, created_at timestamptz, updated_at timestamptz |
| `marketing_metricas` | 17 | 032 | id uuid PK, cuenta text, fecha date, seguidores integer, publicaciones integer, engagement_promedio numeric, engagement_rate numeric, posts_por_semana numeric, formatos jsonb, top_posts jsonb, error text, created_at timestamptz |
| `marketing_competidores` | 16 | 032 | id uuid PK, nombre text, instagram text, categoria text, sitio_web text, notas text, activo boolean, created_at timestamptz |

### Publicidad Meta · AdsBoom

| Tabla | Filas | Migración | Columnas (tipo) |
|---|---:|---|---|
| `campanas_meta` | 2 | 023 (+026, 027) | id uuid PK, publicacion_id uuid →publicaciones_postpro, meta_campaign_id text, meta_adset_id text, meta_ad_id text, nombre text, objetivo text, presupuesto_diario numeric, fecha_inicio date, fecha_fin date, audiencia jsonb, estado text, metricas jsonb, error_mensaje text, created_at timestamptz, created_by uuid →agents, pixel_id text, metricas_updated_at timestamptz |
| `ad_sets` | 4 | 026 (+027) | id uuid PK, campaign_id uuid →campanas_meta, meta_adset_id text, nombre text, presupuesto_diario numeric, targeting jsonb, optimization_goal text, bid_strategy text, estado text, metricas jsonb, created_at timestamptz, instagram_user_id text, metricas_updated_at timestamptz |
| `ads_meta` | 0 | 026 (+027) | id uuid PK, adset_id uuid →ad_sets, campaign_id uuid →campanas_meta, meta_ad_id text, nombre text, copy_text text, headline text, description text, image_url text, video_url text, image_hash text, link_destino text, cta_type text, fuente_tipo text, fuente_id text, fuente_nombre text, estado text, metricas jsonb, created_at timestamptz, media_type text |
| `adsboom_planes` | 2 | 033 | id uuid PK, fuente_tipo text, fuente_id text, fuente_nombre text, objetivo text, estado text, plan jsonb, creditos_estimados numeric, costo_usd_estimado numeric, creditos_usados numeric, comentarios text, meta_campaign_id text, campana_id uuid, created_by uuid →agents, aprobado_por uuid →agents, aprobado_at timestamptz, error_mensaje text, created_at timestamptz, updated_at timestamptz |

### Función RPC
- `search_catalogo` (creada en `003`, redefinida en `008`): búsqueda de texto sobre `catalogo_rubros` (lo usa el cotizador / catálogo).

### Tablas que existen en la base pero no tienen migración en el repo
- `cot_acabado_opciones`, `cot_aranceles_cae`, `cot_ciudades`, `cot_honorarios_construccion`, `cot_niveles_construccion`, `cot_rubros_camicon`, `cotizaciones_online` → las creó el proyecto **cotizador-321** (repo aparte). Su esquema no está versionado en `crm-321`.
- `n8n_321inmo_chat_histories` → creada por error el 19-abr (según CHECKPOINT). Está vacía; la memoria real del iAgente vive en Supabase Emprendimientum.

---

## 3. Migraciones del repo CRM

Carpeta `C:\dev\crm-321\supabase\` (base inicial) y `C:\dev\crm-321\sql\` (incrementales, numeradas). No hay tabla de control de migraciones: se aplican a mano en el editor SQL de Supabase.

| Archivo | Qué crea / cambia |
|---|---|
| `supabase/schema.sql` | Base original: tablas `leads`, `lead_activities`, `projects`, `properties`, `follow_up_sequences`, `scheduled_follow_ups`; enums; funciones `update_updated_at`, `log_stage_change` + triggers; índices; políticas RLS `allow_all_authenticated` / `allow_service_role` |
| `supabase/agents-migration.sql` | Tabla `agents`, columna `leads.agent_id`, índices, política service role |
| `sql/add-agent-fields.sql` | `agents` + `telefono`, `avatar_url`, `bio` (sin número) |
| `003_catalogo_rubros.sql` | Tabla `catalogo_rubros`, índices (incl. texto), RPC `search_catalogo`, políticas lectura / escritura service |
| `004_seed_camicon.sql` | Seed de rubros CAMICON en `catalogo_rubros` |
| `005_admin_airbnb.sql` | `propiedades_admin`, `reservas`, `tareas_propiedad`, `gastos_propiedad` (RLS allow_all) |
| `006_seguimiento_obra.sql` | `obras`, `obra_fases`, `obra_registros` + índices y RLS |
| `007_seed_servicios_containers.sql` | Seed de servicios de contenedores en `catalogo_rubros` |
| `008_fix_servicios_321.sql` | `catalogo_rubros` + `precio_desde`/`precio_hasta`; redefine `search_catalogo`; re-seed servicios 321 |
| `009_fix_category_uppercase.sql` | UPDATE de categorías a mayúsculas (`SERVICIOS 321`, `CONTAINERS`) |
| `010_ical_url.sql` | `propiedades_admin.ical_url` |
| `011_publicaciones_postpro.sql` | `publicaciones_postpro` + índices + RLS authenticated |
| `012_citas.sql` | `citas` + índices + trigger `citas_updated_at` |
| `013_obras_pro.sql` | `obra_asistencia`, `obra_checklists`, `obra_documentos`, `obra_entregas`, `obra_pagos`, `obra_personal`, `obra_proveedores` + índices + RLS (authenticated y service_role) |
| `014_properties_pro.sql` | `properties` + ~35 columnas (ubicación, propietario, amenidades, links, agente, etc.) |
| `015_admin_airbnb_pro.sql` | `propiedades_admin` + 16 columnas (acceso, check-in, token público); tablas `unidades_vivienda`, `documentos_admin`, `inventario_propiedad`, `mantenimientos`, `novedades_admin`, `pagos_servicios`, `personal_admin` |
| `016_roi_unit_types.sql` | `roi_unit_types` + trigger updated_at + RLS (lectura pública) + seed |
| `017_roi_unit_types_image_url.sql` | `roi_unit_types.image_url` (hoy ya no aparece en la API; reemplazada por `imagenes`) |
| `018_roi_unit_imagenes_array.sql` | `roi_unit_types.imagenes` (jsonb) |
| `019_scheduled_follow_ups.sql` | Recrea `scheduled_follow_ups` + columnas de seguimiento en `leads` + RLS |
| `020_lead_interests.sql` | `lead_interests` + índice + RLS |
| `020_properties_galeria.sql` | `properties.galeria` (**número 020 duplicado**) |
| `021_admin_airbnb_galeria.sql` | `propiedades_admin.galeria` |
| `022_publicaciones_programadas.sql` | `publicaciones_programadas` + índices + RLS |
| `023_campanas_meta.sql` | `campanas_meta` + índices + RLS |
| `024_storage_temp_media.sql` | Bucket `post-pro-temp` + políticas de storage |
| `025_catalogo_321.sql` | `catalogo_321` + índices + RLS |
| `026_adsboom.sql` | `ad_sets`, `ads_meta`; cambios en `campanas_meta` |
| `027_adsboom_v2.sql` | Columnas `instagram_user_id`, `media_type`, `metricas_updated_at`, `pixel_id`; bucket `ai-generated-ads` |
| `028_lead_ultimo_inbound.sql` | `leads.ultimo_inbound_at` + índice (ventana 24 h de WhatsApp) |
| `029_follow_up_logs.sql` | `follow_up_logs` + índices |
| `030_meta_referrals_enrichment.sql` | `meta_referrals` + `ad_image_analysis`, `service_type_inferred`. **Apunta a una tabla que no existe en la base del CRM**: `meta_referrals` vive en Supabase Emprendimientum. Si se corrió aquí, falló |
| `031_contenido_ia.sql` | `contenido_reglas`; `publicaciones_programadas` + `origen`, `linea`, `parametros`, `generacion`, `requiere_aprobacion`, `aprobado_por/at`, `regla_id`, `updated_at` |
| `032_marketing_director.sql` | `marketing_planes`, `marketing_metricas`, `marketing_competidores` (+ seed de 16 competidores); `publicaciones_programadas.plan_id` |
| `033_adsboom_ia.sql` | `adsboom_planes`; `segmentacion_ads` en `catalogo_321`, `properties`, `propiedades_admin` |

Verificación cruzada: todas las columnas que agregan `031`, `032` y `033` aparecen en la API, así que están **aplicadas**.

---

## 4. Storage (buckets)

| Bucket | Público | Límite por archivo | Origen | Uso |
|---|---|---|---|---|
| `post-pro-temp` | Sí | 100 MB | `024` | Medios temporales de Post Pro (subida desde el CRM antes de publicar en Meta) |
| `ai-generated-ads` | Sí | sin límite | `027` | Creatividades IA de AdsBoom / Motor |

Ambos son **públicos**: cualquiera con la URL puede ver el archivo. No hay bucket privado para documentos de obra, contratos o cédulas (`obra_documentos.url`, `documentos_admin.url` guardan enlaces externos).

---

## 5. n8n (`primary-production-ed243.up.railway.app`)

26 workflows en total (18 activos, 8 apagados), todos en el proyecto personal de Byron. Zona horaria configurada: `America/Guayaquil` en la mayoría.

### 5.1 Credenciales (16, solo nombres)

| ID | Nombre | Tipo | Negocio | Usado por |
|---|---|---|---|---|
| `GvNmUCZRx5ZvZerQ` | OpenAi account | openAiApi | Compartida | iAgente 321 V2, Laundry VIP, Seguimiento V6, Meta Referral, Agente Social V2, Webhooks Redes |
| `TGBJ53hagMcO6xZu` | Postgres account | postgres | 321 (Supabase Emprendimientum) | Memoria iAgente, Seguimiento V6 (Guardar en Memoria), Meta Referral |
| `Le45Kd1Lrwa2Xfuw` | Chatwoot 321 Inmo API | httpHeaderAuth | 321 | iAgente V2, Seguimiento V6, Recordatorio Citas, Cotizador PDF |
| `bvhJ1tJdYoSN3Qic` | Meta WhatsApp 321 Inmo | httpHeaderAuth | 321 | iAgente V2, Seguimiento V6, Recordatorio, Keep Alive, Dashboard, Cotizador |
| `xWvSkTp1tmhkoaXY` | WhatsApp account | whatsAppApi | 321 | Notificaciones a Byron (Recordatorio, Cotizador, iAgente) |
| `DrwRTHsXW2iYeotG` | WhatsApp OAuth account | whatsAppTriggerApi | 321 | Ninguno activo encontrado |
| `9pOorsND8snIKerY` | Meta Graph 321 INMO | httpHeaderAuth | 321 | 321 INMO - Webhooks Redes |
| `SjomWqEVtzfHtMdk` | Gmail account | gmailOAuth2 | 321 | Alertas de Error, Director, Dashboard, iAgente V2 |
| `UjG3GXwNbeCwqwPg` | Google Drive account | googleDriveOAuth2Api | 321 | Cotizador PDF |
| `Bf29cFYOZos4dYxy` | Google Sheets account | googleSheetsOAuth2Api | 321 | iAgente V2 (herramientas), Dashboard, Cotizador |
| `4yTewnHVCG0bobGD` | Google Calendar account | googleCalendarOAuth2Api | 321 | iAgente V2 (agendar/consultar/borrar), Recordatorio Citas |
| `cWceVWN1T6QUtfkJ` | Motor Contenido 321 | httpHeaderAuth | 321 | Motor, Director |
| `o6QsVAWqm57IVDJL` | CRM 321 n8n | httpHeaderAuth (`x-webhook-secret`) | 321 | Todos los nodos que llaman al CRM (desde 2026-09-19): Post Pro, Keep Alive, Mensaje Manual, Seguimiento V6/V5.2, iAgente V2/V1 |
| `9456EHfb8yxpZOmr` | CRM Laundry VIP Webhook | httpHeaderAuth | Laundry VIP | iAgente Laundry VIP |
| `uS6oHAzjK8OQg6K3` | Postgres Laundry VIP | postgres | Laundry VIP | iAgente Laundry VIP |
| `3W2BykSid0f9dMTV` | Chatwoot Laundry VIP API | httpHeaderAuth | Laundry VIP | iAgente Laundry VIP |
| `baJJfX3zWMindSEN` | Meta WhatsApp Laundry VIP | httpHeaderAuth | Laundry VIP | iAgente Laundry VIP |

### 5.2 Catálogo de workflows

Webhook base: `https://primary-production-ed243.up.railway.app/webhook/<path>`.

| ID | Nombre | Negocio | Activo | Disparador | Qué hace (resumen) | Servicios externos |
|---|---|---|---|---|---|---|
| `kdtUTHuszghCNPQ1` | iAgente 321 INMO V2 | 321 | ✅ | Webhook POST `/chatwoot-inmobiliaria` | Agente WhatsApp principal (80 nodos). Ver 5.3 | Chatwoot, OpenAI, WhatsApp Cloud, Google Sheets/Calendar/Drive, Gmail, Supabase Emprendimientum, CRM `/api/webhook`, n8n Cotizador |
| `NRQQa549NaWIYh1K` | Seguimiento Automatico 321 V6.0 | 321 | ✅ | Schedule **cada 2 min** (el nodo se llama "Cada Hora") | Pide al CRM `GET /api/webhook?type=due_follow_ups`; por cada seguimiento arma prompt y genera mensaje (gpt-4.1-mini) o usa texto manual; si hubo inbound < 24 h envía texto libre, si no la plantilla `seguimiento_personalizado_321`; marca `mark_follow_up_done` (sent/failed) en el CRM (credencial `CRM 321 n8n`); guarda en memoria Postgres; registra nota privada en Chatwoot (busca/crea contacto y conversación) | CRM, OpenAI, WhatsApp Cloud, Chatwoot, Postgres Emprendimientum |
| `CNZtP1KD4EYYUJIs` | Recordatorio de Citas 24H - 321 V2.0 | 321 | ✅ | Schedule diario 9:00 | Lee eventos de mañana del calendario "Citas 321 Arquitectura", extrae `Tel:` y `ConvID:` de la descripción, envía plantilla `recordatorio_cita_24h`, deja nota en Chatwoot y avisa a Byron por WhatsApp | Google Calendar, WhatsApp Cloud, Chatwoot |
| `pfryZgQkgb0LI0RL` | Cotizador PDF 321 V1.0 | 321 | ✅ | Webhook POST `/cotizador-321` (llamado por el iAgente) | Valida JSON de cotización, toma el siguiente número en la hoja "Contador Cotizaciones", copia plantilla de Google Sheets, llena celdas y fórmulas (IVA 15 %), exporta PDF, lo sube a Meta y lo envía por WhatsApp al cliente y a Byron, registra en "Historial de Cotizaciones" y "CRM de LEADS" (Sheets), nota en Chatwoot, mueve el archivo a la carpeta de Drive | Google Sheets/Drive, WhatsApp Cloud, Chatwoot |
| `Mduk8hFNjpJXx5H1` | Meta Referral Capture | 321 | ✅ | Webhook GET+POST `/meta-referral` | Handshake de Meta; si el mensaje trae `referral` (anuncio Click-to-WhatsApp) analiza el anuncio con gpt-4o-mini Vision e infiere `service_type`; hace UPSERT en `meta_referrals` (Emprendimientum). El iAgente lo lee después ("Buscar Referral") | Meta, OpenAI, Postgres Emprendimientum |
| `a3pBRZ2mpTbtpJ3m` | Keep Alive WhatsApp Byron 321 | 321 | ✅ | Schedule diario 8:00 | Envía ping a Byron para mantener abierta la ventana de 24 h; luego trae `daily_digest` del CRM (`GET https://crm.321archlab.com/api/webhook?type=daily_digest`, credencial `CRM 321 n8n` desde 2026-09-19; la URL rota y la falta de auth ya se corrigieron) y manda "BRIEFING 321" | WhatsApp Cloud, CRM |
| `WiaQk993IPnuiHoW` | Dashboard Semanal 321 V1.0 | 321 | ✅ | Schedule 20:00 (**sin día de la semana configurado → corre a diario**, aunque se llama "Cada Domingo") | Lee "CRM de LEADS" e "Historial de Cotizaciones" de Google Sheets, calcula métricas y las manda por WhatsApp y Gmail. Usa los datos de Sheets, no los del CRM Supabase | Google Sheets, WhatsApp Cloud, Gmail |
| `fTEWBXTrjvjf2DlK` | Mensaje Manual CRM 321 v4.0 | 321 | ✅ | Webhook POST `/mensaje-manual-321` (sin auth) | Trae los seguimientos manuales vencidos del CRM, los envía por WhatsApp (texto libre o plantilla según ventana 24 h), deja nota privada en Chatwoot y marca sent/failed en el CRM. Detalle en 11.1 | CRM (credencial `CRM 321 n8n`), WhatsApp Cloud, Chatwoot |
| `EchRf4POS9wM5jXn` | 321 INMO - Webhooks Redes | 321 | ✅ | Webhook GET+POST `/meta-social` + schedule diario 9:00 | Bot de redes principal: normaliza eventos FB/IG (comentarios y DMs), trae contexto de la publicación, genera respuesta con OpenAI y responde por Graph API; pausa 12 h si Byron respondió a mano. Chequeo diario del token de Meta y alerta si no hubo actividad en 72 h | Meta Graph, OpenAI |
| `8L1IHgJRh8LU7Mfj` | 321 INMO - Alertas de Error | 321 | ✅ | Error Trigger | Recibe fallos de workflows de producción y manda correo a Byron (máx. 1 cada 30 min por workflow) | Gmail |
| `Kl0fYMqT2vCYB8Kv` | 321 Contenido IA - Motor | 321 | ✅ | Schedule cada 10 min | `POST postpro.321archlab.com/api/motor/procesar`; si una pieza falla definitivamente, alerta | postpro-321 |
| `VSiINByXjgCDpyca` | 321 Marketing iA - Director | 321 | ✅ | Lunes 8:00 + día 24 9:00 | Lunes: `/api/motor/director/metricas` (competencia). Día 24: `/api/motor/director/plan?mes=<siguiente>&solo_nuevo=true` y correo a Byron | postpro-321, Gmail |
| `EUOjH9vDVTkvaGnl` | 321 Post Pro - Publicar Programadas | 321 | ✅ | Schedule cada 2 min | `GET crm.321archlab.com/api/post-pro/schedule` con header `x-webhook-secret` de la credencial `CRM 321 n8n` (desde 2026-09-19 ya no lleva `?secret=` en la URL) (el CRM publica lo que esté vencido en `publicaciones_programadas`). ~720 ejecuciones/día | CRM → Meta |
| `jFCAj3fL3hYvblC7` | Agente Social 321 - FB & IG V2.0 | 321 | ✅ (sin tráfico) | Webhook GET+POST `/meta-321` | Versión anterior del bot de redes (4 ramas IA para IG DM, IG comentario, FB Messenger, FB comentario). Meta ya no apunta aquí. **Tiene tokens de página pegados en los headers de 4 nodos** | Meta Graph, OpenAI |
| `5CujrBJuBkWOIXzx` | 321 INMO - Bot Redes Sociales | 321 | ⏸ | Schedule cada 1 min (polling) | Plan B de rollback del bot de redes. **Confirmado: token de Meta de larga duración, app secret de Meta y API key de OpenAI pegados en el código** (riesgo abierto, ver 9) | Meta, OpenAI |
| `tbshjX8OiBO96iwB` | Generador Contenido Redes 321 V1.0 | 321 | ⏸ | — | Antecesor de Post Pro. No accesible por MCP | — |
| `Wzv4Roi6Fg9KhDmU` | iAgente 321 V3 - Agentes Especializados | 321 | ⏸ | Webhook `/v3-agentes-especializados` | Experimental: 5 agentes (Triage, Containers, Construcción, Inmobiliario, iA) con enrutamiento persistente en Postgres | — |
| `nZ9vp8O52XPPfyzd` | iAgente 321 INMO + Chatwoot + CRM | 321 | ⏸ | Webhook `/chatwoot-inmobiliaria` (**mismo path que V2**) | Versión 1 del agente | — |
| `HqNtbeFAkjceNV0n` | iAgente 321 INMO + Chatwoot + CRM | 321 | ⏸ | — | Clon huérfano de V1 (no MCP) | — |
| `mCIUWzZtyPYhtxve` | iAgente 321 INMO + ChatWoot | 321 | ⏸ | — | Clon antiguo (no MCP) | — |
| `LW3Sb7CMpa69o2wL` | Seguimiento Automático 321 V5.2 | 321 | ⏸ | Schedule | Versión anterior del seguimiento. Llama al CRM con la credencial `CRM 321 n8n`; **el nodo Code "Crear Contacto + Enviar CW" tiene un token de Chatwoot pegado** (riesgo abierto) | CRM, OpenAI, WhatsApp Cloud, Chatwoot |
| `Bleb55WBKPfBdxVg` | iAgente Laundry VIP | **Laundry VIP** | ✅ | Webhook `/laundry-vip` + schedule L–S 8:00 | Agente de lavandería (cliente y operador), herramientas contra `laundry-vip.vercel.app/api/webhook`, resumen diario a admins | Chatwoot cuenta 3, OpenAI, WhatsApp Laundry, Postgres Laundry, CRM Laundry |
| `ksk8bnj19phzMJHU` | iAgente Laundry VIP | **Laundry VIP** | ⏸ | Webhook `/laundry-vip` (mismo path) | Versión anterior | — |
| `AXvBxp20t3RoaW4o` | Prospector Masivo v2 - Google Places API | **Otro (Emprendimientum)** | ✅ | Webhook POST `/prospector-masivo` (público, sin auth) | Geocodifica la ciudad, busca en una cuadrícula de 25 puntos con Places Text Search y enriquece hasta 200 resultados con Place Details. **API key de Google pegada en el código**. Detalle en 11.3 | Google Geocoding + Places API |
| `zo2d0zkY6DKqWKdE` | Prospector emprendimientum - OpenAI Proxy | **Otro (Emprendimientum)** | ✅ | Webhook POST `/prospector-ai` (público, sin auth) | Con gpt-4o-mini sugiere de 5 a 12 categorías de negocio a prospectar. **API key de OpenAI pegada en el código**. Detalle en 11.4 | OpenAI |
| `KwXcA9aLHMiJadTn` | MCP Server - Control n8n | Infraestructura | ✅ | MCP trigger `claude-mcp` (sin auth) | Herramientas para listar, leer, activar, desactivar y ver ejecuciones de workflows vía la API pública de n8n. **API key de n8n pegada en 6 nodos**. Detalle en 11.2 | API pública de n8n |

> **Retell y Twilio no están en n8n.** Ningún workflow usa Retell ni Twilio: las llamadas de voz se hacen directamente desde el CRM (ver 7.3).

### 5.3 iAgente 321 INMO V2 en detalle (`kdtUTHuszghCNPQ1`, 80 nodos)

1. **Entrada:** webhook de Chatwoot (`/chatwoot-inmobiliaria`) → filtros (solo mensajes entrantes y sin etiqueta humano) → "WhatsApp Inicio" normaliza.
2. **Agrupación:** consulta los últimos mensajes de la conversación en Chatwoot, espera (debounce) y combina textos para responder una sola vez.
3. **Multimedia:** audio → descarga desde Chatwoot → transcripción OpenAI (Whisper). Imagen → descarga → descripción con gpt-4.1-mini Vision.
4. **Contexto de anuncio:** "Buscar Referral" en `meta_referrals` (Emprendimientum, espera hasta 5 s si no existe aún) y agrega el contexto del anuncio al mensaje.
5. **Agente "Agente Arqui 321"** (gpt-4.1-mini, memoria Postgres `n8n_321inmo_chat_histories` por `wa_id`). Herramientas: Google Sheets "Catálogo de Servicios y Precios", "Inventario de Propiedades", "Portafolio de Proyectos", "Inmuebles en administración"; Calculadora; Google Calendar (consultar, agendar, borrar). Herramientas CAMICON/CAE desactivadas.
6. **Salida:** parser robusto del JSON del agente ("Extraer Imagen - OLD") → responde en Chatwoot; opcionalmente envía hasta 5 imágenes y 2 videos (descarga desde Google Drive y sube a Meta), pin de ubicación, y si hay cotización llama al webhook `/cotizador-321`.
7. **Escalamiento:** si "Necesita Humano" → etiqueta `humano` + nota privada en Chatwoot + registro en Sheets.
8. **Registro:** "Registrar Lead CRM" en Google Sheets y "Actualizar CRM WEB" → `POST https://crm.321archlab.com/api/webhook` con la credencial `CRM 321 n8n` (desde 2026-09-19; antes `crm-321.vercel.app` con el secreto pegado) (acción `new_lead`/`update_lead`). Si agenda cita → correo y WhatsApp a Byron.
9. **Follow-up de 90 s:** si el lead no respondió, prepara mensaje de seguimiento; el nodo de envío por WhatsApp está **desactivado**, pero sigue registrándolo en Chatwoot (como no privado) y en la memoria.

### 5.4 Prospectores (fuera de 321 INMO)

- `AXvBxp20t3RoaW4o` **Prospector Masivo v2 - Google Places API** y `zo2d0zkY6DKqWKdE` **Prospector emprendimientum - OpenAI Proxy** están **activos** desde el 19-mar-2026 y nunca se han editado.
- El 2026-09-19 Byron activó "Available in MCP" y ya están documentados nodo por nodo en 11.3 y 11.4. Los dos son webhooks públicos a demanda (sin horario) y tienen claves pegadas en el código: una API key de Google Places y una API key de OpenAI. Siguen siendo riesgos abiertos (ver 9) y la decisión le toca a Byron porque son de Emprendimientum.
- Pertenecen al proyecto **Emprendimientum** (mismo nombre que la segunda base Supabase y que el dominio `emprendimientum.com`). Consumen la cuota de OpenAI/Google del mismo n8n y comparten los recursos de Railway con 321.

---

## 6. Railway (proyecto `321`, entorno `production`, workspace "Byron Cujano's Projects")

`railway status` en `listapro` está **vinculado al servicio `webhook-321inmo`** (no a `postpro-321`). `railway list` muestra un solo proyecto: `321`.

| Servicio | Variables (solo nombres, sin las `RAILWAY_*` automáticas) |
|---|---|
| `Primary` (n8n principal) | `DB_TYPE`, `DB_POSTGRESDB_DATABASE`, `DB_POSTGRESDB_HOST`, `DB_POSTGRESDB_PORT`, `DB_POSTGRESDB_USER`, `DB_POSTGRESDB_PASSWORD`, `EXECUTIONS_MODE`, `N8N_EDITOR_BASE_URL`, `N8N_ENCRYPTION_KEY`, `N8N_ENFORCE_SETTINGS_FILE_PERMISSIONS`, `N8N_LISTEN_ADDRESS`, `N8N_RUNNERS_ENABLED`, `NODE_OPTIONS`, `OFFLOAD_MANUAL_EXECUTIONS_TO_WORKERS`, `PORT`, `QUEUE_BULL_REDIS_HOST`, `QUEUE_BULL_REDIS_PORT`, `QUEUE_BULL_REDIS_USERNAME`, `QUEUE_BULL_REDIS_PASSWORD`, `QUEUE_BULL_REDIS_DUALSTACK`, `ENABLE_ALPINE_PRIVATE_NETWORKING`, `WEBHOOK_URL` |
| `Worker` (n8n ejecutor) | Las mismas que `Primary` excepto `N8N_EDITOR_BASE_URL` |
| `Postgres` (base de n8n) | `DATABASE_URL`, `DATABASE_PUBLIC_URL`, `PGDATA`, `PGDATABASE`, `PGHOST`, `PGPORT`, `PGUSER`, `PGPASSWORD`, `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `SSL_CERT_DAYS` |
| `Redis` (cola n8n) | `REDISHOST`, `REDISPORT`, `REDISUSER`, `REDISPASSWORD`, `REDIS_PASSWORD`, `REDIS_URL`, `REDIS_PUBLIC_URL` |
| `Chatwoot` | `ACTIVE_STORAGE_SERVICE`, `DATABASE_URL`, `DEFAULT_LOCALE`, `FRONTEND_URL`, `INSTALLATION_ENV`, `NODE_ENV`, `PGHOST`, `PGPORT`, `RAILS_ENV`, `REDIS_URL`, `SECRET_KEY_BASE` (no hay variables SMTP/mailer) |
| `Postgres-Kb8O` (base Chatwoot) | Mismo set que `Postgres` |
| `Valkey` (caché Chatwoot) | `VALKEY_HOST`, `VALKEY_PORT`, `VALKEY_USER`, `VALKEY_PASSWORD`, `VALKEY_URL`, `VALKEY_PUBLIC_HOST`, `VALKEY_PUBLIC_PORT`, `VALKEY_PUBLIC_URL` |
| `postpro-321` (Motor) | `SUPABASE_URL`, `SUPABASE_SERVICE_KEY`, `MOTOR_SECRET`, `OPENAI_API_KEY`, `HIGGSFIELD_SESSION_B64`, `HIGGSFIELD_SOUL_ID`, `HIGGSFIELD_AVATAR_ID`, `META_INSIGHTS_TOKEN`, `UPLOADPOST_API_KEY`, `UPLOADPOST_USER` (+ volumen `/data`) |
| `webhook-321inmo` (sin despliegue) | `INSTAGRAM_ACCOUNT_ID`, `META_APP_ID`, `META_APP_SECRET`, `META_LL_USER_TOKEN`, `META_PAGE_ACCESS_TOKEN_LONGLIVED`, `META_PAGE_ID`, `META_WEBHOOK_VERIFY_TOKEN`, `OPENAI_API_KEY`, `POLL_INTERVAL` |

Observaciones:
- `postpro-321` tiene `UPLOADPOST_API_KEY` / `UPLOADPOST_USER` (servicio Upload-Post), que no aparecen en `03-inventario.md`.
- `Postgres`, `Postgres-Kb8O`, `Redis` y `Valkey` exponen variables `*_PUBLIC_URL`: tienen proxy TCP público habilitado.

---

## 7. Vercel

### 7.1 Proyectos (equipo `bcujanos-projects`)
`crm-321` (crm-321.vercel.app → crm.321archlab.com), `laundry-vip`, `atmi`, `adsboom`, `cotizador-321` (cotiza.321archlab.com), `cargotectura`. Dominios: `321archlab.com`, `emprendimientum.com`.

### 7.2 Variables de `crm-321` (solo nombres)

| Grupo | Variables | Entornos |
|---|---|---|
| Supabase | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | Dev, Preview, Prod |
| Seguridad webhooks/cron | `N8N_WEBHOOK_SECRET`, `CRON_SECRET`, `RETELL_SCHEDULE_SECRET` | Dev, Preview, Prod |
| Motor | `MOTOR_SECRET` (solo Prod, creada hace 14 h), `POSTPRO_SERVICE_URL`, `NEXT_PUBLIC_POSTPRO_URL` | — |
| Meta | `META_PAGE_ACCESS_TOKEN`, `META_PAGE_ID`, `META_INSTAGRAM_USER_ID`, `META_IG_USER_ID`, `META_AD_ACCOUNT_ID`, `META_PIXEL_ID` | Dev, Preview, Prod |
| Retell | `RETELL_API_KEY`, `RETELL_AGENT_ID`, `RETELL_INBOUND_AGENT_ID`, `RETELL_FROM_NUMBER` | Dev, Preview, Prod |
| Twilio | `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM_NUMBER` | Dev, Preview, Prod |
| Google | `GOOGLE_SERVICE_ACCOUNT_EMAIL`, `GOOGLE_PRIVATE_KEY`, `GOOGLE_CALENDAR_ID`, `GOOGLE_AI_API_KEY` | Dev, Preview, Prod |
| IA | `OPENAI_API_KEY` | Dev, Preview, Prod |
| Chatwoot / n8n | `CHATWOOT_URL`, `CHATWOOT_API_TOKEN`, `N8N_TRIGGER_URL` | Dev, Preview, Prod |

Variables que el código lee pero **no están en Vercel**: `CHATWOOT_ACCOUNT_ID`, `META_WHATSAPP_NUMBER`, `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_APP_URL` (el código debe tener valor por defecto; revisar).
`.env.local` (local) solo tiene 17 variables: faltan las de Twilio, Chatwoot, n8n, Meta Pixel/IG, Google AI, `RETELL_INBOUND_AGENT_ID`, `N8N_WEBHOOK_SECRET` y `MOTOR_SECRET`.

### 7.3 Crons y rutas de integración
- `vercel.json`: un cron → `GET /api/post-pro/schedule` a las **14:00 UTC (09:00 Quito)** diario. En paralelo n8n llama la misma ruta cada 2 min (`EUOjH9vDVTkvaGnl`).
- `/api/webhook` (POST, header `x-webhook-secret` = `N8N_WEBHOOK_SECRET`): acciones `new_lead`, `update_lead`, `log_activity`, `follow_up_sent`, `mark_follow_up_done`. GET: `pending_follow_ups`, `hot_leads`, `due_follow_ups`, `daily_digest`.
- `/api/retell/call`: llamadas salientes. Para números `+593` usa **Twilio directo** (registra la llamada en Retell y Twilio marca y puentea por SIP al agente Retell); para otros países usa Retell con `RETELL_FROM_NUMBER`.
- `/api/retell/inbound`: webhook de Twilio para llamadas entrantes al número de EE. UU. → registra en Retell y devuelve TwiML.
- `/api/retell/webhook` (firma `x-retell-signature`), `/api/retell/schedule` (header `x-retell-schedule-secret`), `/api/retell/status`.
- `/api/post-pro/*`, `/api/ads-manager`, `/api/adsboom*`: Graph API de Meta (publicación, anuncios, subida `rupload.facebook.com`).
- `/api/contenido-ia`, `/api/marketing-ia/estrategia`: hablan con `postpro-321` usando `MOTOR_SECRET`.
- Públicas sin sesión: `/api/catalogo-publico`, `/api/admin-publica`, `/api/obra-publica/[token]`.

### 7.4 Despliegues recientes de `crm-321`
4 despliegues a Producción en las últimas 14 h (todos Ready); el anterior fue hace 142 días. Todos por `bcujano`.

---

## 8. Diagrama de arquitectura

```mermaid
flowchart LR
  subgraph Usuarios
    LEAD[Lead en WhatsApp]
    SOC[Seguidores FB / IG]
    BYRON[Byron y agentes]
    TEL[Llamada telefónica]
  end

  subgraph Meta
    WA321[WhatsApp Cloud 321<br/>937260122807094]
    GRAPH[Graph API<br/>Página 108060001396487 / IG]
    ADS[Meta Ads]
  end

  subgraph Vercel
    CRM[CRM crm-321<br/>crm.321archlab.com]
    COT[cotizador-321<br/>cotiza.321archlab.com]
    LAUNDRY[laundry-vip.vercel.app]
  end

  subgraph Railway_321[Railway · proyecto 321]
    N8N[n8n Primary + Worker<br/>primary-production-ed243]
    N8NPG[(Postgres n8n)]
    REDIS[(Redis)]
    CW[Chatwoot<br/>chatwoot-production-8564]
    CWPG[(Postgres-Kb8O)]
    VALKEY[(Valkey)]
    POSTPRO[postpro-321 Motor IA<br/>postpro.321archlab.com]
    DEAD[webhook-321inmo<br/>sin despliegue]
  end

  subgraph Supabase
    SBCRM[(CRM ouvbfijqyzhqnbsddbxr<br/>52 tablas + 2 buckets)]
    SBEMP[(Emprendimientum bkbjbjirrsxbesvywmjd<br/>chat memory + meta_referrals)]
  end

  subgraph Externos
    OPENAI[OpenAI]
    GOOGLE[Google Sheets / Calendar / Drive / Gmail]
    RETELL[Retell AI]
    TWILIO[Twilio]
    HIGGS[Higgsfield CLI]
    PLACES[Google Places]
    UPLOADPOST[Upload-Post]
  end

  LEAD <--> WA321
  WA321 <--> CW
  CW -- webhook /chatwoot-inmobiliaria --> N8N
  WA321 -- webhook /meta-referral --> N8N
  SOC <--> GRAPH
  GRAPH -- webhook /meta-social --> N8N
  N8N --> WA321
  N8N --> GRAPH
  N8N --> CW
  N8N <--> OPENAI
  N8N <--> GOOGLE
  N8N <--> SBEMP
  N8N -- /api/webhook con secreto --> CRM
  N8N -- /api/post-pro/schedule cada 2 min --> CRM
  N8N -- /api/motor/* cada 10 min, lunes, día 24 --> POSTPRO
  N8N --- N8NPG
  N8N --- REDIS
  CW --- CWPG
  CW --- VALKEY
  BYRON --> CRM
  CRM <--> SBCRM
  CRM --> GRAPH
  CRM --> ADS
  CRM <--> POSTPRO
  CRM --> RETELL
  CRM --> TWILIO
  TWILIO <-- SIP --> RETELL
  TEL <--> TWILIO
  CRM --> GOOGLE
  POSTPRO <--> SBCRM
  POSTPRO --> HIGGS
  POSTPRO --> OPENAI
  POSTPRO --> GRAPH
  POSTPRO --> UPLOADPOST
  COT <--> SBCRM
  N8N -. Laundry VIP .-> LAUNDRY
  N8N -. Prospectores Emprendimientum .-> PLACES
```

---

## 9. Riesgos y hallazgos (ordenados por gravedad)

### Críticos (seguridad)
1. **Tokens de Meta pegados en texto plano en un workflow activo.** `Agente Social 321 - FB & IG V2.0` (`jFCAj3fL3hYvblC7`) tiene tokens de acceso de página en los headers `Authorization` de 4 nodos HTTP. Cualquiera con acceso a n8n, a un export o a un historial de versiones los ve. Recomendación: apagar el workflow (no recibe tráfico), rotar el token de página y dejar solo la credencial `Meta Graph 321 INMO`.
2. **Secretos pegados en workflows.**
   - **Resuelto el 2026-09-19 para el CRM:** se rotaron los secretos viejos del webhook y del cron del CRM (los viejos ahora devuelven 401). Todos los workflows 321 llaman al CRM con la credencial `CRM 321 n8n` (header `x-webhook-secret`) y la URL de Post Pro ya no lleva `?secret=`. Detalle en 11.5.
   - **Siguen abiertos**, con claves pegadas en texto plano:
     - `MCP Server - Control n8n`: API key de n8n con permisos completos en 6 nodos, y el trigger no tiene autenticación. **Es el más grave.**
     - `Prospector Masivo v2`: API key de Google Places/Geocoding en el código.
     - `Prospector emprendimientum`: API key de OpenAI en el código.
     - `321 INMO - Bot Redes Sociales` (apagado): token de Meta de larga duración, app secret y API key de OpenAI.
     - `Seguimiento Automático 321 V5.2` (apagado): token de Chatwoot en un nodo Code.
   - Recomendación: rotar cada una de esas claves y pasarlas a credenciales de n8n (o apagar y borrar los workflows que no se usan).
3. **`webhook-321inmo` guarda secretos vivos sin uso:** `META_APP_SECRET`, `META_LL_USER_TOKEN`, `META_PAGE_ACCESS_TOKEN_LONGLIVED`, `OPENAI_API_KEY`. El servicio no está desplegado; es superficie de fuga sin beneficio. Eliminar el servicio tras confirmar.
4. **Buckets públicos** (`post-pro-temp`, `ai-generated-ads`): correcto para medios de marketing, pero no deben usarse para documentos privados.
5. **Webhooks de n8n sin autenticación:** `/chatwoot-inmobiliaria`, `/cotizador-321`, `/meta-referral`, `/meta-social`, `/laundry-vip` aceptan cualquier POST. `/cotizador-321` en particular genera y envía un PDF por WhatsApp a cualquier número que venga en el cuerpo.
6. **Bases con acceso público TCP:** `Postgres` (n8n), `Postgres-Kb8O` (Chatwoot), `Redis` y `Valkey` exponen `*_PUBLIC_URL`. Si no se usan desde fuera, desactivar el proxy público.

### Altos (operación y datos)
7. **Dos Supabase.** La memoria del iAgente y `meta_referrals` están en Emprendimientum (`bkbjbjirrsxbesvywmjd`), no en el CRM. Si ese proyecto se pausa o se deja de pagar, el agente pierde memoria y contexto de anuncios. En el CRM existe una `n8n_321inmo_chat_histories` vacía que confunde. La migración `030` apunta a una tabla que no existe en el CRM.
8. **Tres fuentes de verdad para leads:** Supabase CRM (198 leads), Google Sheets "DATA 321 INMO" (iAgente, Cotizador y Dashboard escriben y leen de aquí) y Chatwoot. El Dashboard semanal reporta con Sheets, no con el CRM.
9. **Prospectores con webhooks públicos.** `Prospector Masivo v2` y `Prospector emprendimientum` ya están auditados (11.3 y 11.4). Corren a demanda y sin autenticación en el mismo n8n que 321. Una búsqueda masiva cuesta hasta ≈ $7–8 en Google Places, y cualquiera que conozca la URL puede gastar la cuota.
10. **Duplicación de envíos:** `/api/post-pro/schedule` lo disparan n8n cada 2 min **y** el cron de Vercel diario. Si la ruta no es idempotente con bloqueo por estado, una pieza podría publicarse dos veces en una carrera.
11. **Paths de webhook duplicados:** `/chatwoot-inmobiliaria` (V1 apagado y V2 activo) y `/laundry-vip` (2 versiones). Activar por error la versión vieja rompe el registro del webhook.
12. **Bot de redes duplicado:** `Agente Social V2.0` (`/meta-321`) sigue activo junto a `Webhooks Redes` (`/meta-social`). Hoy Meta solo apunta a `/meta-social`, pero si alguien cambia la suscripción ambos responderían.
13. **Credenciales compartidas entre negocios:** `OpenAi account` la usan 321 INMO, Laundry VIP y (probablemente) los prospectores. No se puede separar el gasto por negocio y un corte afecta a todos.

### Medios (calidad)
14. ~~Keep Alive con URL rota y sin header secreto~~ **Resuelto:** la URL es `https://crm.321archlab.com/api/webhook?type=daily_digest` y usa la credencial `CRM 321 n8n` (2026-09-19). Falta confirmarlo con una ejecución real a las 8:00.
15. **Dashboard "Cada Domingo 8PM" corre todos los días** (el trigger no tiene día de semana).
16. **Seguimiento V6:** el nodo "Cada Hora" en realidad corre cada 2 min y el filtro "Horario Laboral" (0–24 h) siempre es verdadero: puede enviar WhatsApp a leads de madrugada.
17. ~~iAgente V2 llama al CRM por `crm-321.vercel.app`~~ **Resuelto:** desde el 2026-09-19 ningún workflow 321 usa ya `crm-321.vercel.app`; todos van a `crm.321archlab.com`.
18. **Migraciones sin control:** no hay tabla de versiones, hay un número duplicado (`020`), un archivo sin número (`add-agent-fields.sql`), y 7 tablas (`cot_*`, `cotizaciones_online`) sin su SQL en el repo.
19. **Módulos construidos sin uso:** 22 de 52 tablas están vacías (Obras Pro, Admin Airbnb Pro, `follow_up_sequences`, `lead_interests`, `projects`). Mantenimiento sin valor.
20. **Variables inconsistentes:** Vercel tiene `META_IG_USER_ID` y `META_INSTAGRAM_USER_ID` (duplicado probable); el código lee 4 variables que no existen en Vercel; `.env.local` está incompleto para desarrollo local.
21. **Railway CLI vinculado al servicio equivocado:** en `listapro` apunta a `webhook-321inmo`; un `railway up` o `railway variables --set` sin `-s` caería en ese servicio.
22. **Upload-Post no documentado:** `postpro-321` tiene `UPLOADPOST_API_KEY`/`UPLOADPOST_USER`, ausentes del inventario oficial (posible costo mensual no registrado).

---

## 10. Pendientes para cerrar la auditoría
- ~~Leer `Prospector Masivo v2`, `Prospector emprendimientum`, `Mensaje Manual CRM 321 v4.0` y `MCP Server - Control n8n`~~ **Hecho el 2026-09-19** (sección 11).
- Siguen sin poder leerse por MCP `HqNtbeFAkjceNV0n`, `mCIUWzZtyPYhtxve` y `tbshjX8OiBO96iwB` (los tres están apagados; podrían tener los secretos viejos del CRM, que ya no sirven).
- Rotar las claves que siguen pegadas en workflows (lista en el punto 2 de la sección 9).
- Inspeccionar el esquema de Supabase Emprendimientum (`meta_referrals`, `n8n_321inmo_chat_histories`) con su propia llave.
- Confirmar en Retell/Twilio los números y agentes activos (no se consultaron sus APIs).

---

## 11. Workflows antes ocultos (documentados 2026-09-19)

El 19-sep-2026 Byron activó "Available in MCP" en estos 4 workflows y se leyeron nodo por nodo. Cierra el primer pendiente de la sección 10. Ningún workflow se ejecutó para documentarlos.

### 11.1 Mensaje Manual CRM 321 v4.0 (`fTEWBXTrjvjf2DlK`, 19 nodos, activo)

- **Disparador:** webhook `POST /webhook/mensaje-manual-321` (sin autenticación). Lo llama el CRM cuando un agente programa un mensaje manual. Responde con el JSON del último nodo. **Frecuencia:** bajo demanda.
- **Nodos, en orden:**
  1. **Webhook**: recibe la llamada del CRM (el cuerpo no se usa).
  2. **Obtener Pendientes**: `GET https://crm.321archlab.com/api/webhook?type=due_follow_ups` con la credencial **CRM 321 n8n**.
  3. **Hay Pendientes?**: sigue solo si `follow_ups` trae elementos.
  4. **Solo Manuales**: se queda con los seguimientos sin `sequence_id` (los automáticos los maneja Seguimiento V6).
  5. **Procesar Uno**: los recorre de uno en uno (loop).
  6. **Buscar en Chatwoot**: busca el teléfono del lead en Chatwoot (`/accounts/1/search`), con la credencial **Chatwoot 321 Inmo API**.
  7. **Verificar Ventana 24h**: saca la conversación y decide si el lead escribió en las últimas 24 h.
  8. **Lead Escribio en 24h?**: si sí, va a texto libre; si no, a la plantilla.
  9. **WhatsApp Texto Libre** / **WhatsApp Template**: envía el texto por WhatsApp Cloud (`graph.facebook.com/v21.0/937260122807094/messages`), como texto libre o con la plantilla `seguimiento_personalizado_321`. Credencial **Meta WhatsApp 321 Inmo**. Si falla, sale por la rama de error.
  10. **Preparar para Chatwoot**: normaliza el teléfono a `593…` y arma el mensaje.
  11. **Buscar/Crear Contacto CW** → **Obtener Contacto CW** → **Extraer Conv ID** → **Ya tiene Conv**: crea el contacto en Chatwoot si no existe y busca su conversación.
  12. **Crear Conversacion CW** (si no tiene) → **Enviar Mensaje CW**: deja el mensaje como **nota privada** en Chatwoot (inbox 1).
  13. **Marcar Enviado CRM**: `POST /api/webhook` con `mark_follow_up_done`, `status: sent` y el texto (credencial **CRM 321 n8n**).
  14. **Marcar Fallido**: si WhatsApp falla, `mark_follow_up_done` con `status: failed` (credencial **CRM 321 n8n**).
- **Servicios externos:** CRM 321, WhatsApp Cloud (Meta), Chatwoot.
- **Credenciales:** CRM 321 n8n, Chatwoot 321 Inmo API, Meta WhatsApp 321 Inmo.
- **Qué escribe y dónde:** estado del seguimiento en el CRM (Supabase, vía `/api/webhook`), mensaje al lead por WhatsApp y nota privada en Chatwoot.
- **Costo:** $0 en n8n. Solo cobra Meta si se usa la plantilla fuera de la ventana de 24 h (conversación de tipo *utility/marketing* según la tarifa de Meta para Ecuador).
- **Observaciones:** el webhook no tiene autenticación: cualquiera que conozca la URL puede disparar el envío de los pendientes (aunque solo envía lo que el CRM tenga vencido). "Marcar Fallido" lee `$json.id` desde la salida de error de WhatsApp, que puede no traer el id del seguimiento; conviene leerlo de `Procesar Uno`, como en Seguimiento V6.

### 11.2 MCP Server - Control n8n (`KwXcA9aLHMiJadTn`, 7 nodos, activo)

- **Disparador:** MCP Server Trigger en el path `claude-mcp` (`/mcp/claude-mcp`). **No tiene autenticación configurada.** **Frecuencia:** bajo demanda, cada vez que un cliente MCP llama una herramienta.
- **Nodos (herramientas expuestas al cliente MCP):**
  1. **Listar Workflows**: `GET /api/v1/workflows` de este mismo n8n.
  2. **Obtener Workflow**: `GET /api/v1/workflows/{workflow_id}`.
  3. **Activar Workflow**: `PATCH /api/v1/workflows/{id}/activate`.
  4. **Desactivar Workflow**: `PATCH /api/v1/workflows/{id}/deactivate`.
  5. **Ejecutar Workflow**: `POST /api/v1/workflows/{id}/run`. Ese endpoint no existe en la API pública de n8n, así que probablemente esta herramienta falla.
  6. **Ver Ejecuciones**: `GET /api/v1/executions?limit=20`.
- **Servicios externos:** solo la API pública del propio n8n (`primary-production-ed243.up.railway.app`).
- **Credenciales:** ninguna credencial de n8n. **La API key de n8n está pegada en texto plano en el header `X-N8N-API-KEY` de los 6 nodos.**
- **Qué escribe y dónde:** puede activar o desactivar cualquier workflow del n8n (incluidos los de Laundry VIP y Emprendimientum). No guarda datos.
- **Costo:** $0.
- **Riesgo crítico:** el endpoint MCP abierto más una API key con permisos completos permite a cualquiera que conozca la URL listar, leer (con sus secretos pegados), activar y desactivar workflows. Recomendación: apagarlo si ya no se usa (hoy Claude usa el MCP oficial de n8n) y **rotar esa API key de n8n**. Si se mantiene, poner autenticación Bearer en el trigger y mover la key a una credencial Header Auth.

### 11.3 Prospector Masivo v2 - Google Places API (`AXvBxp20t3RoaW4o`, 5 nodos, activo · proyecto Emprendimientum)

- **Disparador:** webhook `POST /webhook/prospector-masivo`, CORS abierto (`*`), sin autenticación. Responde con el nodo "Responder Webhook". **Frecuencia:** bajo demanda (lo llama un frontend del prospector de Emprendimientum). No tiene horario.
- **Nodos:**
  1. **Webhook Entrada**: recibe `query` (por defecto "restaurantes"), `location` (por defecto "Quito"), `radius` (por defecto 5000 m) y `gridSearch`.
  2. **Preparar Grid** (Code): geocodifica la ciudad con la Geocoding API y, si el radio es ≥ 5 km, arma una **cuadrícula de 5×5 = 25 puntos**.
  3. **Buscar Places API** (Code): por cada punto llama a Places **Text Search** (legacy) con hasta 3 páginas (espera 2 s entre páginas) y quita duplicados por `place_id`.
  4. **Enriquecer Detalles** (Code): llama a **Place Details** para los primeros 200 resultados (teléfono, web, horarios, rating, URL de Maps).
  5. **Responder Webhook**: devuelve la lista (total, cuántos tienen teléfono y web, resultados).
- **Servicios externos:** Google Geocoding API, Google Places API (Text Search y Place Details, versión legacy).
- **Credenciales:** ninguna de n8n. **La API key de Google está pegada en texto plano en el código de "Preparar Grid"** y viaja en el JSON entre nodos (queda guardada en cada ejecución).
- **Qué escribe y dónde:** nada. Solo devuelve el resultado a quien llamó.
- **Costo por búsqueda (precios de lista de Google, aproximados):** 1 geocodificación (~$0.005) + hasta 75 Text Search (~$0.032 c/u ≈ $2.40) + hasta 200 Place Details con campos de contacto y atmósfera (~$0.025 c/u ≈ $5). **Peor caso ≈ $7–8 por búsqueda.** El crédito o las cuotas gratis mensuales de Google Maps Platform cubren parte, pero como el webhook es público sin autenticación, cualquiera que descubra la URL puede consumir la cuota de Byron.
- **Recomendación:** poner autenticación al webhook, mover la key a una credencial, restringir la key de Google por API y por IP en Google Cloud, y ponerle tope de gasto.

### 11.4 Prospector emprendimientum - OpenAI Proxy (`zo2d0zkY6DKqWKdE`, 3 nodos, activo · solo lectura, proyecto Emprendimientum)

- **Disparador:** webhook `POST /webhook/prospector-ai`, CORS abierto (`*`), sin autenticación. **Frecuencia:** bajo demanda (el frontend del prospector).
- **Nodos:**
  1. **Webhook AI**: recibe `query` (lo que vende el usuario) y `location`.
  2. **Llamar OpenAI** (Code): llama a `api.openai.com/v1/chat/completions` con **gpt-4o-mini** (temperatura 0.3) y un prompt de prospección que devuelve `{razonamiento, categorias[]}`: de 5 a 12 tipos de negocio para buscar en Google Maps. Luego esas categorías alimentan al Prospector Masivo.
  3. **Responder**: devuelve el JSON.
- **Servicios externos:** OpenAI.
- **Credenciales:** ninguna de n8n. **Una API key de OpenAI (`sk-proj-…`) está pegada en texto plano en el código** y es distinta de la credencial `OpenAi account`.
- **Qué escribe y dónde:** nada.
- **Costo:** gpt-4o-mini, ~1 000 tokens por llamada ≈ **$0.0005 por consulta**. Es despreciable, salvo abuso: el endpoint es público y funciona como proxy gratis de OpenAI con la key de Byron.
- **Recomendación:** decisión de Byron (proyecto Emprendimientum; no se tocó): rotar la key, pasarla a una credencial y autenticar el webhook.

### 11.5 Migración a credencial CRM 321 n8n

El 19-sep-2026 se quitaron los secretos del CRM escritos a mano en n8n. Ahora todos los nodos que llaman al CRM se autentican con la credencial **CRM 321 n8n** (`o6QsVAWqm57IVDJL`, Header Auth `x-webhook-secret` con el secreto nuevo). También se cambió el dominio `crm-321.vercel.app` por `crm.321archlab.com` y se quitó el `?secret=` de la URL de Post Pro. Ningún workflow se ejecutó para hacer este cambio.

| Workflow | ID | Nodos cambiados | Publicado |
|---|---|---|---|
| 321 Post Pro - Publicar Programadas | `EUOjH9vDVTkvaGnl` | Publicar Vencidas (CRM): sin `?secret=` + credencial | Sí |
| Keep Alive WhatsApp Byron 321 | `a3pBRZ2mpTbtpJ3m` | Traer Briefing CRM: antes no tenía auth, ahora credencial | Sí |
| Mensaje Manual CRM 321 v4.0 | `fTEWBXTrjvjf2DlK` | Obtener Pendientes, Marcar Enviado CRM, Marcar Fallido (+ dominio) | Sí |
| Seguimiento Automatico 321 V6.0 | `NRQQa549NaWIYh1K` | Obtener Seguimientos, Error Marcar Fallido, Marcar Enviado CRM | Sí |
| iAgente 321 INMO V2 | `kdtUTHuszghCNPQ1` | Actualizar CRM WEB (+ dominio) | Sí |
| iAgente 321 INMO + Chatwoot + CRM (apagado) | `nZ9vp8O52XPPfyzd` | Actualizar CRM WEB (+ dominio) | No (sigue apagado) |
| Seguimiento Automático 321 V5.2 (apagado) | `LW3Sb7CMpa69o2wL` | Obtener Seguimientos, Marcar Enviado CRM, Error Marcar Fallido (+ dominio) | No (sigue apagado) |

Verificación: se volvió a leer cada workflow cambiado y ninguno contiene ya los secretos viejos del webhook ni del cron, ni `crm-321.vercel.app`. Con esto quedan resueltos los hallazgos 14 y 17 de la sección 9, y la parte del CRM del hallazgo 2. Los secretos viejos del CRM se rotaron y ahora devuelven 401. Export local sin secretos en `listapro/n8n/workflows/`. No se pudieron revisar `HqNtbeFAkjceNV0n`, `mCIUWzZtyPYhtxve` ni `tbshjX8OiBO96iwB` (siguen sin "Available in MCP"; los tres están apagados).
