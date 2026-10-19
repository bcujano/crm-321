-- 051 · Predios marcados del Municipio (2026-10-19). Pegar en el SQL Editor de Supabase (proyecto crm-321). Es seguro correrlo más de una vez.
-- Qué guarda: los predios (lotes del catastro y del reciclaje edificatorio) que la persona marca como interesantes, con su estado de tratamiento y sus notas,
-- y un registro de cada vez que se ve el nombre de un propietario persona natural (quién, cuándo y para qué: lo que pide la LOPDP).

create table if not exists predios_marcados (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  clave_catastral text not null unique,
  origen text not null default 'catastro',          -- catastro | reciclaje
  estado text not null default 'nuevo',             -- nuevo | interesante | investigando | contactado | negociando | descartado | lead
  etiquetas text[] not null default '{}',
  notas jsonb not null default '[]'::jsonb,         -- [{fecha, autor, texto}] más reciente primero
  datos jsonb not null default '{}'::jsonb,         -- lo que el catastro decía cuando se marcó (parroquia, áreas, avalúo, destino…)
  lead_id uuid,                                     -- lead del CRM si se pasó a lead
  created_by uuid,
  responsable uuid
);
create index if not exists predios_marcados_estado_idx on predios_marcados(estado);

create table if not exists predios_accesos (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  clave_catastral text not null,
  agente_id uuid,
  finalidad text not null,                          -- captacion_terreno | avaluo | factibilidad | otra
  detalle text
);
create index if not exists predios_accesos_clave_idx on predios_accesos(clave_catastral);

alter table predios_marcados enable row level security;
alter table predios_accesos enable row level security;   -- solo el servidor (clave de servicio) lee y escribe
