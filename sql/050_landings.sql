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
