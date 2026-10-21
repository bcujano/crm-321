-- 059 · Aprendizaje diario del seguimiento y del agente (2026-10-21). Pegar en el SQL Editor de Supabase (proyecto crm-321). Seguro de correr más de una vez.
-- mejoras_diarias: cada día el sistema mide lo que pasó, la IA lo analiza y deja un informe con propuestas.
-- agente_reglas: reglas que se agregan al protocolo del agente en cada mensaje (las de riesgo bajo se activan solas; el resto las apruebas tú).
create table if not exists mejoras_diarias (
  id uuid primary key default gen_random_uuid(),
  fecha date not null unique,
  created_at timestamptz not null default now(),
  metricas jsonb not null default '{}'::jsonb,
  informe text,
  hallazgos jsonb not null default '[]'::jsonb,
  propuestas jsonb not null default '[]'::jsonb,      -- [{id, tipo, propuesta, evidencia, riesgo, estado: pendiente|aplicada|rechazada}]
  costo_usd numeric(10,5) not null default 0
);
create table if not exists agente_reglas (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  texto text not null,
  activa boolean not null default true,
  origen text not null default 'manual',               -- manual | ia_auto | ia_aprobada
  evidencia text,
  fecha_informe date
);
alter table mejoras_diarias enable row level security;
alter table agente_reglas enable row level security;     -- solo el servidor (clave de servicio) lee y escribe
