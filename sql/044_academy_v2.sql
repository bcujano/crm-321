-- 044 · ACADEMY v2: objetivo de negocio por curso, facilitadores y organizaciones como fuentes reales,
-- recargo de tarjeta, materiales (presentación, manuales, tarjetas del speaker), biblioteca multimedia y
-- trazabilidad del gasto de IA por curso. Pegar completo en el SQL Editor de Supabase. Es idempotente.

-- ───────── Cursos: objetivo de negocio, recargo y organización ─────────
alter table academy_cursos add column if not exists objetivo_negocio text not null default 'consultorias';
-- {siguiente_paso, meta_valor, meta_unidad, conversion_pct, ticket_usd, nota}
alter table academy_cursos add column if not exists meta_negocio jsonb not null default '{}'::jsonb;
-- Recargo (%) que se suma al precio cuando se paga con tarjeta por el link de pago. Es público: sale en la landing.
alter table academy_cursos add column if not exists recargo_tarjeta_pct numeric(5,2) not null default 0;
alter table academy_cursos add column if not exists organizacion_id uuid;

-- ───────── Quién dicta: organizaciones ─────────
create table if not exists academy_organizaciones (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  descripcion text,
  logo_url text,
  sitio_web text,
  es_propia boolean not null default false,        -- una marca tuya (AiUDA, 321) frente a un aliado externo
  created_at timestamptz not null default now()
);

-- ───────── Facilitadores: perfiles (con o sin usuario del sistema) ─────────
create table if not exists academy_facilitadores (
  id uuid primary key default gen_random_uuid(),
  agent_id uuid references agents(id) on delete set null,   -- si tiene usuario, entra y ve sus cursos
  organizacion_id uuid references academy_organizaciones(id) on delete set null,
  nombre text not null,
  titulo text,
  bio text,
  foto_url text,
  credenciales text[] not null default '{}',
  stats jsonb not null default '[]'::jsonb,                 -- [{valor, etiqueta}]
  contacto text,
  honorario_tipo text,                                      -- fijo | por_hora | porcentaje_ventas | por_alumno | por_sesion
  honorario_valor numeric(10,2),
  activo boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists academy_facilitadores_agent_idx on academy_facilitadores(agent_id);

-- ───────── Materiales del curso ─────────
-- tipo: presentacion | manual_instructor | manual_alumno | tarjetas
create table if not exists academy_materiales (
  id uuid primary key default gen_random_uuid(),
  curso_id uuid not null references academy_cursos(id) on delete cascade,
  tipo text not null check (tipo in ('presentacion','manual_instructor','manual_alumno','tarjetas')),
  contenido jsonb not null default '{}'::jsonb,
  generado_con_ia boolean not null default false,
  modelo text,
  updated_by uuid references agents(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (curso_id, tipo)
);

-- ───────── Biblioteca multimedia ─────────
create table if not exists academy_medios (
  id uuid primary key default gen_random_uuid(),
  curso_id uuid references academy_cursos(id) on delete cascade,   -- null = biblioteca general
  tipo text not null default 'imagen' check (tipo in ('imagen','video','documento','audio')),
  uso text not null default 'otro',     -- hero | speaker | galeria | referencia_diseno | anuncio | flyer | logo | otro
  nombre text not null,
  url text not null,
  storage_path text,
  mime text,
  bytes bigint,
  etiquetas text[] not null default '{}',
  created_by uuid references agents(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists academy_medios_curso_idx on academy_medios(curso_id, uso);

-- Bucket público de lectura (las subidas las firma el servidor).
insert into storage.buckets (id, name, public) values ('academy-medios', 'academy-medios', true) on conflict (id) do nothing;

-- ───────── Inscripciones: lo realmente cobrado (con recargo) ─────────
alter table academy_inscripciones add column if not exists monto_cobrado numeric(10,2);

-- ───────── Gasto de IA: de qué curso y de qué acción ─────────
alter table ia_uso add column if not exists curso_id uuid;
alter table ia_uso add column if not exists accion text;

-- ───────── Seguridad: solo el servidor lee y escribe ─────────
alter table academy_organizaciones enable row level security;
alter table academy_facilitadores enable row level security;
alter table academy_materiales enable row level security;
alter table academy_medios enable row level security;

-- ───────── Datos de partida ─────────
insert into academy_organizaciones (nombre, descripcion, es_propia)
select 'AiUDA', 'Sistemas operativos con IA para empresas.', true where not exists (select 1 from academy_organizaciones where nombre = 'AiUDA');
insert into academy_organizaciones (nombre, descripcion, es_propia)
select '321 Soluciones Inmobiliarias', 'Soluciones inmobiliarias y construcción.', true where not exists (select 1 from academy_organizaciones where nombre = '321 Soluciones Inmobiliarias');

-- Los cursos que ya existían apuntaban a usuarios (agents) como facilitadores: se convierten en perfiles.
insert into academy_facilitadores (agent_id, nombre, bio, foto_url)
select a.id, a.nombre, a.bio, a.avatar_url from agents a
where a.id in (select unnest(facilitador_ids) from academy_cursos)
  and not exists (select 1 from academy_facilitadores f where f.agent_id = a.id);
update academy_cursos c
set facilitador_ids = coalesce((select array_agg(f.id) from academy_facilitadores f where f.agent_id = any(c.facilitador_ids)), '{}')
where exists (select 1 from academy_facilitadores f where f.agent_id = any(c.facilitador_ids));
update academy_cursos c set organizacion_id = (select id from academy_organizaciones where nombre = case c.dicta_marca when '321' then '321 Soluciones Inmobiliarias' else 'AiUDA' end limit 1)
where organizacion_id is null and c.dicta_marca in ('aiuda', '321');

-- Mensaje de después del curso: ahora depende del objetivo de cada curso ({siguiente_paso}).
update academy_secuencias set mensaje = 'Gracias por participar en *{curso}*, {nombre}. {siguiente_paso} ¿Te cuento cómo es?' where tipo = 'post_curso';
