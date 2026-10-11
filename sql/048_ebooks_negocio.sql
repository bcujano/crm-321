-- 048 · Ebooks como negocio (2026-10-10). Pegar en el SQL Editor de Supabase (proyecto crm-321). Es seguro correrlo más de una vez.
-- Qué guarda: cada ebook como producto, dónde está publicado y a qué precio, y lo que se ha vendido por mes.
-- Con eso Academy calcula ganancia real, proyección y cuánto hay que vender para que valga la pena.

create table if not exists ebook_productos (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  titulo text not null,
  curso_id uuid,                                   -- curso de Academy del que sale (si sale de uno)
  libro_id uuid,                                   -- libro del Estudio de ebooks del que sale (si lo creaste desde cero)
  nivel integer,                                   -- 1 básico · 2 estándar · 3 pro · 4 premium
  autor text,
  idioma text not null default 'es',
  paginas integer,
  peso_mb numeric,                                 -- tamaño del archivo (importa en Kindle: se cobra por MB)
  uso_ia text not null default 'asistida',         -- sin_ia | asistida (la IA ayuda, una persona revisa y edita) | generada (casi todo lo escribió la IA)
  costo_produccion_usd numeric not null default 0, -- IA, diseño, imágenes, tu tiempo si quieres contarlo
  notas text
);

create table if not exists ebook_publicaciones (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  producto_id uuid not null references ebook_productos(id) on delete cascade,
  plataforma text not null,                        -- kdp_kindle | kdp_tapa_blanda | hotmart | gumroad | payhip | propia | otra
  url text,
  precio_usd numeric not null default 0,           -- precio publicado al lector
  regalia_pct numeric,                             -- si lo pones, manda sobre la regla de la plataforma
  cargo_fijo_usd numeric,                          -- cargo fijo por venta (ej. Hotmart)
  cargo_por_mb_usd numeric,                        -- cargo por MB descargado (Kindle 70 %)
  costo_impresion_usd numeric,                     -- solo tapa blanda
  fecha_publicacion date,
  activo boolean not null default true
);
create index if not exists ebook_publicaciones_producto_idx on ebook_publicaciones(producto_id);

create table if not exists ebook_ventas (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  publicacion_id uuid not null references ebook_publicaciones(id) on delete cascade,
  periodo date not null,                           -- primer día del mes
  unidades integer not null default 0,
  devoluciones integer not null default 0,
  bruto_usd numeric,                               -- lo que pagaron los lectores (si lo sabes)
  neto_usd numeric,                                -- lo que la plataforma te pagó de verdad (si lo sabes); manda sobre el cálculo
  nota text,
  unique (publicacion_id, periodo)
);

alter table ebook_productos enable row level security;
alter table ebook_publicaciones enable row level security;
alter table ebook_ventas enable row level security;   -- solo el servidor (clave de servicio) lee y escribe
