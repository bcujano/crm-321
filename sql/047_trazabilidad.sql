-- 047 · Trazabilidad del seguimiento (2026-10-10). Pegar en el SQL Editor de Supabase (proyecto crm-321). Es seguro correrlo más de una vez.
-- Objetivo: que cada mensaje automático se pueda seguir de punta a punta: qué se envió (plantilla y variante), si WhatsApp lo entregó o lo leyó,
-- si falló y por qué, y si la persona respondió (y cuánto tardó). Sin esto no hay forma de saber qué funciona.

-- 1) Un renglón por mensaje enviado
create table if not exists seguimiento_envios (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  follow_up_id uuid,                          -- scheduled_follow_ups.id (null si fue manual)
  lead_id uuid references leads(id) on delete set null,
  secuencia text,                             -- post_contacto, post_cotizacion, post_videollamada, reactivacion…
  paso integer,
  modo text not null default 'plantilla',     -- 'libre' (dentro de las 24 h) | 'plantilla'
  plantilla text,                             -- crm321_…
  variante text,                              -- ángulo del texto (para comparar cuál responde más)
  texto text,                                 -- lo que recibió la persona
  chatwoot_conversation_id bigint,
  chatwoot_message_id bigint,
  wamid text,
  estado text not null default 'enviado',     -- enviado | entregado | leido | fallido
  error_detalle text,
  enviado_at timestamptz not null default now(),
  entregado_at timestamptz,
  leido_at timestamptz,
  fallido_at timestamptz,
  respondio_at timestamptz,
  respuesta_horas numeric,
  boton text,                                 -- botón de respuesta rápida que tocó (si tocó alguno)
  detalle jsonb not null default '{}'::jsonb
);
create index if not exists seguimiento_envios_lead_idx on seguimiento_envios(lead_id, enviado_at desc);
create index if not exists seguimiento_envios_cw_idx on seguimiento_envios(chatwoot_message_id);
create index if not exists seguimiento_envios_paso_idx on seguimiento_envios(secuencia, paso);
create index if not exists seguimiento_envios_plantilla_idx on seguimiento_envios(plantilla, enviado_at desc);
alter table seguimiento_envios enable row level security;   -- solo el servidor (clave de servicio) lee y escribe

-- 2) Bitácora general del sistema (para que TODO deje rastro: anuncios, Academy, agentes, seguimientos, cambios de etapa…)
create table if not exists trazas (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  entidad text not null,                      -- lead, envio, anuncio, curso, plantilla…
  entidad_id text,
  evento text not null,                       -- envio_creado, estado_entregado, respuesta, error…
  actor text not null default 'sistema',      -- sistema | agente | n8n | persona
  detalle jsonb not null default '{}'::jsonb
);
create index if not exists trazas_entidad_idx on trazas(entidad, entidad_id, created_at desc);
create index if not exists trazas_evento_idx on trazas(evento, created_at desc);
alter table trazas enable row level security;
