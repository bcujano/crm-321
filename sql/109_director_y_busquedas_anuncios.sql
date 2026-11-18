-- 109 · Director de marketing automático y explorador de la Biblioteca de anuncios
-- Qué hace y por qué (Byron, 2026-11-11: «todo lo que debe hacer el sistema debe ser automático… como si fuera mi gerente director de
-- marketing» y «necesito poder explorar el ads library de meta desde mi sistema, en radar de referentes»; «dale las dos»).
--  · radar_busquedas: lo que se pide buscar en la Biblioteca de anuncios desde el Radar. La búsqueda la hace el conector oficial de Meta
--    (la app no tiene permiso para anuncios comerciales fuera de la UE); queda en cola y la tarea del Radar la resuelve y guarda los
--    anuncios en radar_anuncios con su `busqueda_id`.
--  · director_informes: lo que el director mide y decide cada semana por marca (números con su origen, decisiones aplicadas o por
--    aprobar). Es la bitácora: se puede ver qué cambió y deshacerlo.

create table if not exists public.radar_busquedas (
  id uuid primary key default gen_random_uuid(),
  marca text not null,
  termino text,                              -- palabras a buscar (vacío si se busca por anunciante)
  page_id text,                              -- anunciante: todas sus versiones
  page_name text,
  paises text[] not null default '{US}',
  estado text not null default 'pendiente' check (estado in ('pendiente', 'hecha', 'error')),
  resultados integer,
  nota text,                                 -- error o comentario de la búsqueda
  pedida_por text,
  created_at timestamptz not null default now(),
  hecha_at timestamptz
);
create index if not exists radar_busquedas_estado on public.radar_busquedas (estado, created_at);
alter table public.radar_anuncios add column if not exists busqueda_id uuid;

create table if not exists public.director_informes (
  id uuid primary key default gen_random_uuid(),
  marca_id uuid not null,
  marca text not null,
  semana date not null,                      -- lunes de la semana medida (hora de Ecuador)
  datos jsonb not null default '{}'::jsonb,  -- números: cumplimiento, estilos, ganchos, horas, fuentes, ganadores
  decisiones jsonb not null default '[]'::jsonb,   -- [{tipo, que, por_que, estado: aplicada|por_aprobar|aprobada|descartada|deshecha, antes, despues}]
  enviado_at timestamptz,
  created_at timestamptz not null default now(),
  unique (marca_id, semana)
);

-- Cierre obligatorio (multiempresa y seguridad):
select public.asegurar_empresa_id();
select public.cerrar_rls();
