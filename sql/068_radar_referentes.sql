-- 068 · Radar de referentes (Byron, 2026-10-26: «espiar cuentas de Instagram referentes para tener contenido fresco, analizar la
-- competencia y elevar nuestros estándares»). Se leen con la vía oficial de Meta (Business Discovery, con la cuenta de Instagram de la
-- empresa): solo cuentas de empresa o de creador; las personales no se pueden leer. No se bajan videos.
-- radar_cuentas: las cuentas que se siguen. radar_publicaciones: sus últimas publicaciones con likes y comentarios (se actualizan a diario).

create table if not exists public.radar_cuentas (
  id uuid primary key default gen_random_uuid(),
  usuario text not null,                           -- sin @, en minúsculas
  nombre text,
  tipo text not null default 'referente' check (tipo in ('referente', 'competencia')),
  seguidores integer,
  publicaciones integer,
  foto_url text,
  activa boolean not null default true,
  nota text,                                       -- por qué la seguimos (opcional)
  ultimo_error text,                               -- si Meta no la deja leer (cuenta personal, usuario cambiado…)
  actualizado_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.radar_publicaciones (
  id uuid primary key default gen_random_uuid(),
  cuenta_id uuid not null references public.radar_cuentas(id) on delete cascade,
  media_id text not null,
  fecha timestamptz,
  formato text,                                    -- REELS | FEED | CAROUSEL_ALBUM…
  texto text,                                      -- el texto de la publicación tal cual
  gancho text,                                     -- su primera línea
  palabra_clave text,                              -- «Comenta X»: si la pide
  likes integer,
  comentarios integer,
  enlace text,
  vista_at timestamptz not null default now(),
  unique (cuenta_id, media_id)
);
create index if not exists radar_publicaciones_cuenta on public.radar_publicaciones (cuenta_id, fecha desc);

insert into automatizaciones (clave, nombre, descripcion, activa, config) values
  ('radar_referentes', 'Radar de referentes', 'Cada día lee las últimas publicaciones de las cuentas del radar (Marketing → Radar de referentes) con la vía oficial de Meta.', true, '{}')
on conflict (clave) do nothing;

select public.asegurar_empresa_id();
select public.cerrar_rls();
