-- 096 · Radar por cuenta, descubrimiento de cuentas nuevas y anuncios ganadores
-- Qué hace y por qué (Byron, 2026-11-02): «quiero que el radar divida los referentes y todo por cuentas, 321, Byron, AiUDA… que no se me
-- cruce el contenido»; «que funcione el radar de Ads Library para tener referencias de los anuncios ganadores»; «que me dé los resultados que
-- necesito, no siempre el mismo resultado… virales comprobados, no golpes de suerte».
--  · radar_cuentas.pilar: la temática de la marca a la que sirve la cuenta (los pilares viven en la ficha de la marca: contenido.radar.pilares).
--  · radar_candidatos: cuentas descubiertas (menciones de referentes, búsqueda en la web, anunciantes) que el sistema valida con Meta y
--    propone; lo aceptado entra al radar, lo descartado no vuelve a salir nunca. Así cada día salen cuentas distintas.
--  · radar_anuncios: anuncios de la Biblioteca de anuncios de Meta por marca y pilar; «ganador» = sigue activo tras muchos días o el
--    anunciante tiene varias versiones activas (cuentas sobre fechas, ningún modelo lo decide).

alter table public.radar_cuentas add column if not exists pilar text;
alter table public.radar_cuentas add column if not exists origen text not null default 'manual';   -- manual | descubierta

create table if not exists public.radar_candidatos (
  id uuid primary key default gen_random_uuid(),
  usuario text not null,
  marca text not null,
  pilar text,
  origen text not null,                     -- «mención de @x», «web: …», «anunciante: …»
  veces_visto integer not null default 1,   -- cuántas veces apareció (más menciones = más señal)
  estado text not null default 'por_validar' check (estado in ('por_validar', 'sugerida', 'aceptada', 'descartada', 'no_legible', 'no_sirve')),
  motivo text,                              -- por qué se propone o por qué no sirve (cuentas, no opiniones)
  seguidores integer,
  virales integer,                          -- publicaciones de las últimas 25 con ≥3× lo normal de la cuenta
  virales_fuertes integer,                  -- además con interacciones grandes de verdad (no un golpe de suerte sobre una base chica)
  mejor_interacciones integer,
  mediana integer,
  relevancia integer,                       -- palabras del pilar en la biografía y los textos
  puntaje numeric,
  ultima_publicacion timestamptz,
  biografia text,
  validada_at timestamptz,
  created_at timestamptz not null default now(),
  unique (usuario, marca)
);
create index if not exists radar_candidatos_estado on public.radar_candidatos (marca, estado, puntaje desc);

create table if not exists public.radar_anuncios (
  id uuid primary key default gen_random_uuid(),
  ad_id text not null unique,
  marca text not null,
  pilar text,
  termino text,                             -- la búsqueda que lo trajo
  pais text,
  page_id text,
  page_name text,
  titulo text,
  cuerpo text,
  inicio timestamptz,                       -- desde cuándo corre
  activo boolean,
  snapshot_url text,
  plataformas text[],
  visto_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index if not exists radar_anuncios_marca on public.radar_anuncios (marca, inicio);

-- Lo que estaba «para todas» se asigna a una marca: nada queda mezclado.
update public.radar_cuentas set marca = '321 Negocios Inmobiliario' where marca is null and usuario = 'viralecuador';
update public.radar_cuentas set marca = 'AiUDA Academy' where marca is null and usuario = 'emprendimientoecuador';

insert into automatizaciones (clave, nombre, descripcion, activa, config) values
  ('radar_descubrir', 'Radar: cuentas nuevas', 'Cada día busca cuentas nuevas para cada marca (menciones de sus referentes y propuestas), las valida con Meta y propone las que tienen virales comprobados.', true, '{}')
on conflict (clave) do nothing;

-- Cierre obligatorio (multiempresa y seguridad):
select public.asegurar_empresa_id();
select public.cerrar_rls();
