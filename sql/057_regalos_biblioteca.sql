-- 057 · Biblioteca de regalos (2026-10-20). Pegar en el SQL Editor de Supabase (proyecto crm-321). Seguro de correr más de una vez.
-- Un solo lugar con los regalos (packs de prompts, agentes de IA, mini-apps HTML, descargas, enlaces y guías). Cada libro elige de aquí cuáles regala.
create table if not exists regalos_biblioteca (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  titulo text not null,
  tipo text not null,                                -- prompts | agente | html | descarga | enlace | texto
  descripcion text,
  contenido jsonb not null default '{}'::jsonb,      -- prompts[], agente{}, html_url, url, texto
  etiquetas text[] not null default '{}',
  origen text not null default 'manual',             -- manual | ia | libro
  costo_usd numeric(10,5) not null default 0,
  activo boolean not null default true,
  created_by uuid
);
alter table regalos_biblioteca enable row level security;   -- solo el servidor (clave de servicio) lee y escribe
