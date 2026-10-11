-- ═══════════════════════════════════════════════════════════════════════════════
-- PEGAR TODO ESTE ARCHIVO de una vez en el SQL Editor de Supabase (proyecto crm-321) y ejecutar.
-- Contiene las migraciones 048 (Ebooks · negocio), 049 (Estudio de ebooks) y 050 (Landings).
-- Es seguro correrlo más de una vez. Los archivos originales están en la carpeta sql/.
-- ═══════════════════════════════════════════════════════════════════════════════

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


-- 050 · Landings de 321 (2026-10-10). Pegar en el SQL Editor de Supabase (proyecto crm-321). Es seguro correrlo más de una vez.
-- Páginas públicas de venta para los productos, servicios y propiedades de 321 (misma idea que las landings de Academy, con los datos de 321).
create table if not exists landings (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  slug text not null unique,
  tipo text not null default 'servicio',          -- producto | servicio | propiedad | proyecto
  angulo text not null default 'servicio',        -- vender_unidades | levantar_fondos | presentar_proyecto | propiedad | servicio | producto (qué se quiere lograr; no es el diseño)
  fuente_tabla text,                              -- catalogo_321 | properties | null (landing libre)
  fuente_id uuid,                                 -- fila de origen: el precio y las fotos se leen de ahí, no se copian
  titulo text not null,
  estado text not null default 'borrador',        -- borrador | publicado | archivado
  estilo text not null default 'editorial',
  objetivo text not null default 'cotizar',       -- cotizar | visita | whatsapp | reservar | dossier
  landing jsonb not null default '{}'::jsonb,     -- textos, beneficios, preguntas, fotos elegidas…
  ficha_manual jsonb not null default '{}'::jsonb,-- datos de una landing libre (sin fuente): precio, especificaciones
  wa_mensaje text,
  token_vista_previa text not null default substr(replace(gen_random_uuid()::text, '-', ''), 1, 24),
  publicado_at timestamptz,
  created_by uuid
);
create index if not exists landings_estado_idx on landings(estado);
alter table landings enable row level security;

-- Contadores diarios (poco peso para la base): vistas, clics en los botones y formularios enviados.
create table if not exists landings_metricas (
  landing_id uuid not null references landings(id) on delete cascade,
  dia date not null default (now() at time zone 'America/Guayaquil')::date,
  titular_idx integer not null default 0,
  vistas integer not null default 0,
  clics integer not null default 0,
  envios integer not null default 0,
  primary key (landing_id, dia, titular_idx)
);
alter table landings_metricas enable row level security;

create or replace function landing_sumar(p_landing uuid, p_titular integer, p_campo text) returns void
language plpgsql as $$
begin
  insert into landings_metricas(landing_id, titular_idx, vistas, clics, envios)
  values (p_landing, p_titular, (p_campo='vistas')::int, (p_campo='clics')::int, (p_campo='envios')::int)
  on conflict (landing_id, dia, titular_idx) do update set
    vistas = landings_metricas.vistas + (p_campo='vistas')::int,
    clics  = landings_metricas.clics  + (p_campo='clics')::int,
    envios = landings_metricas.envios + (p_campo='envios')::int;
end $$;
