-- 070 · Radar por marca y por temas (Byron, 2026-10-26: «el radar debe hacer un estudio automáticamente dependiendo de la cuenta elegida:
-- 321 busca inmobiliario, construcción, cargotectura; @soybyroncujano busca IA inmobiliaria, IA aplicada, IA para negocios… y todos buscan
-- viralidad y van sacando patrones»). Un «tema» es un hashtag que se lee con la búsqueda oficial de Meta (sus publicaciones más fuertes).
-- Meta permite hasta 30 temas distintos por semana por cuenta de Instagram.

alter table public.radar_cuentas drop constraint if exists radar_cuentas_tipo_check;
alter table public.radar_cuentas add constraint radar_cuentas_tipo_check check (tipo in ('referente', 'competencia', 'tema'));
alter table public.radar_cuentas add column if not exists marca text;          -- a qué marca le sirve (null = a todas: viralidad general)

select public.asegurar_empresa_id();
select public.cerrar_rls();
