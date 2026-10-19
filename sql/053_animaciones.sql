-- 053 · Estudio de animación (2026-10-19). Pegar en el SQL Editor de Supabase (proyecto crm-321). Seguro de correr más de una vez.
-- Guarda las animaciones que genera la IA como código (HTML + CSS, sin scripts) para usarlas en contenido, anuncios, landings y ebooks.
create table if not exists animaciones (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  nombre text not null,
  formato text not null default 'cuadrado',          -- cuadrado | vertical | horizontal | banner
  brief text,
  html text not null,
  marca jsonb not null default '{}'::jsonb,           -- colores y tipografía usados
  version int not null default 1,
  modelo text,
  costo_usd numeric(10,5) not null default 0,
  created_by uuid
);
alter table animaciones enable row level security;     -- solo el servidor (clave de servicio) lee y escribe
