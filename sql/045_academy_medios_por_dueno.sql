-- 045 · Academy: cada archivo de la biblioteca pertenece a alguien (curso, facilitador u organización). Se acaba la biblioteca «general».
-- Pegar en el SQL Editor de Supabase `crm-321`. Es idempotente (se puede correr dos veces).

alter table academy_medios add column if not exists facilitador_id uuid references academy_facilitadores(id) on delete cascade;
alter table academy_medios add column if not exists organizacion_id uuid references academy_organizaciones(id) on delete cascade;
create index if not exists academy_medios_facilitador_idx on academy_medios (facilitador_id);
create index if not exists academy_medios_organizacion_idx on academy_medios (organizacion_id);

-- Lo que ya estaba como «general» se reparte: las fotos del speaker pasan a su perfil; lo demás, al curso Taller de Prompting.
update academy_medios
   set facilitador_id = (select id from academy_facilitadores where nombre = 'Byron Cujano' limit 1)
 where curso_id is null and facilitador_id is null and organizacion_id is null and uso = 'speaker';

update academy_medios
   set curso_id = (select id from academy_cursos where slug = 'taller-prompting' limit 1)
 where curso_id is null and facilitador_id is null and organizacion_id is null;

-- Un archivo tiene un solo dueño.
alter table academy_medios drop constraint if exists academy_medios_un_dueno;
alter table academy_medios add constraint academy_medios_un_dueno
  check ((curso_id is not null)::int + (facilitador_id is not null)::int + (organizacion_id is not null)::int = 1) not valid;
