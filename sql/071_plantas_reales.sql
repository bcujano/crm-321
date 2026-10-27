-- 071 · Banco de plantas reales (Byron, 2026-10-27: «las plantas deben venir de algún lugar real, no puede inventarse arquitectura»).
-- Cada planta es el redibujo en cm de un dibujo publicado, con su fuente; vive en estudio_biblioteca con tipo «planta_real».
-- La tabla solo aceptaba los tipos de la 067: se suma este (y «plantilla»/«sonido» siguen igual).

alter table public.estudio_biblioteca drop constraint if exists estudio_biblioteca_tipo_check;
alter table public.estudio_biblioteca add constraint estudio_biblioteca_tipo_check
  check (tipo in ('prompt', 'estilo', 'plantilla', 'elemento', 'sonido', 'personaje', 'marca', 'archivo', 'planta_real'));

select public.asegurar_empresa_id();
select public.cerrar_rls();
