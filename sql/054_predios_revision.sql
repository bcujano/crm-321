-- 054 · Predios revisados o descartados (2026-10-19). Pegar en el SQL Editor de Supabase (proyecto crm-321). Seguro de correr más de una vez.
-- Sirve para no volver a revisar lo que ya se vio: un predio «revisado» o «descartado» queda señalado en toda búsqueda, sin entrar a «Mis predios marcados».
create table if not exists predios_revision (
  clave_catastral text primary key,
  estado text not null default 'revisado',          -- revisado | descartado
  created_at timestamptz not null default now(),
  created_by uuid,
  motivo text
);
alter table predios_revision enable row level security;   -- solo el servidor (clave de servicio) lee y escribe
