-- 108 · metricas piezas
-- Qué hace y por qué: Byron (2026-11-11): «las métricas de cada reel deberían estar en algún lado en tiempo real en el sistema… guarda las
-- métricas de cada pieza --- métricas de historias debe existir de ley». Hasta hoy el semáforo las leía de Meta al abrir la pantalla y no las
-- guardaba. Aquí queda la foto más reciente de cada pieza publicada en Instagram (reel, carrusel, imagen e historia) y una fila por día para ver
-- cómo crece. Lo llena /api/cron/metricas (cada 6 h; las historias solo dan métricas mientras están vivas, 24 h). Números tal cual los da Meta.

create table if not exists public.metricas_piezas (
  media_id       text primary key,                 -- id de Instagram de la publicación o historia
  cuenta_ig      text not null,                    -- id de la cuenta de Instagram de la marca
  tipo           text not null,                    -- reel | carrusel | imagen | historia
  pieza_id       uuid,                             -- publicaciones_programadas.id si salió del CRM
  publicado_at   timestamptz,
  enlace         text,
  texto          text,
  alcance        integer,
  vistas         integer,
  me_gusta       integer,
  comentarios    integer,
  guardados      integer,
  compartidos    integer,
  interacciones  integer,
  seg_promedio   numeric,                          -- reels: segundos vistos en promedio
  salto_pct      numeric,                          -- reels: % que lo pasa en los primeros segundos
  respuestas     integer,                          -- historias
  toques_adelante integer,                         -- historias
  toques_atras   integer,                          -- historias
  salidas        integer,                          -- historias
  siguiente      integer,                          -- historias: pasó a la siguiente cuenta
  visitas_perfil integer,
  seguidores_nuevos integer,
  datos          jsonb not null default '{}'::jsonb,  -- todo lo que entregó Meta, sin tocar
  medido_at      timestamptz not null default now()
);
create index if not exists metricas_piezas_cuenta on public.metricas_piezas (cuenta_ig, tipo, publicado_at desc);
create index if not exists metricas_piezas_pieza on public.metricas_piezas (pieza_id);

create table if not exists public.metricas_piezas_dia (
  media_id      text not null,
  dia           date not null,
  alcance       integer,
  vistas        integer,
  guardados     integer,
  compartidos   integer,
  interacciones integer,
  medido_at     timestamptz not null default now(),
  primary key (media_id, dia)
);

-- Cierre obligatorio (multiempresa y seguridad):
select public.asegurar_empresa_id();
select public.cerrar_rls();
