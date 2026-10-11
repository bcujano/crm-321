-- 049 · Estudio de ebooks (2026-10-10). Pegar en el SQL Editor de Supabase (proyecto crm-321). Es seguro correrlo más de una vez.
-- Guarda cada libro creado desde cero: la idea, el esquema, los datos con fuente, los capítulos redactados y los archivos generados.
create table if not exists ebook_libros (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  estado text not null default 'idea',             -- idea | esquema | datos | redaccion | listo
  titulo text not null default '',
  brief jsonb not null default '{}'::jsonb,
  esquema jsonb,
  hechos jsonb not null default '[]'::jsonb,       -- datos investigados con su enlace; la persona aprueba cuáles entran
  capitulos jsonb not null default '[]'::jsonb,    -- capítulos en bloques
  extras jsonb not null default '{}'::jsonb,       -- bienvenida, cierre, glosario, contraportada
  costo_ia_usd numeric not null default 0,
  archivos jsonb not null default '[]'::jsonb,
  paginas integer,
  created_by uuid
);
alter table ebook_libros enable row level security;   -- solo el servidor (clave de servicio) lee y escribe
