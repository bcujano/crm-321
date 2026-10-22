-- 063 · Clave única por empresa + las filas hijas heredan la empresa de su lead
-- 1) Cada empresa tiene UNA clave secreta (clave_api). Los webhooks y las páginas públicas la mandan (cabecera x-empresa-clave
--    o ?e=...) para que el sistema sepa de qué empresa es la llamada. Sin clave = la empresa 321 (nada cambia hoy).
-- 2) Un disparador hace que actividades, citas, seguimientos, etc. tomen el empresa_id del lead al que pertenecen:
--    así, aunque el código no lo diga, una empresa nunca queda con filas sueltas de otra.
-- Se pega en el SQL Editor de Supabase. Se puede correr más de una vez.

alter table public.empresas add column if not exists clave_api text;
update public.empresas set clave_api = replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '') where clave_api is null;
alter table public.empresas alter column clave_api set not null;
alter table public.empresas alter column clave_api set default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
create unique index if not exists empresas_clave_api_key on public.empresas (clave_api);

create or replace function public.heredar_empresa_del_lead() returns trigger
language plpgsql as $$
begin
  if new.lead_id is not null then
    select l.empresa_id into new.empresa_id from public.leads l where l.id = new.lead_id;
  end if;
  return new;
end $$;

create or replace function public.activar_herencia_de_empresa() returns integer
language plpgsql set search_path = public as $$
declare
  t record;
  n integer := 0;
begin
  for t in
    select c.table_name from information_schema.columns c
    join pg_tables p on p.schemaname = c.table_schema and p.tablename = c.table_name
    where c.table_schema = 'public' and c.column_name = 'lead_id' and c.table_name <> 'leads'
      and exists (select 1 from information_schema.columns e where e.table_schema = 'public' and e.table_name = c.table_name and e.column_name = 'empresa_id')
  loop
    execute format('drop trigger if exists heredar_empresa on public.%I', t.table_name);
    execute format('create trigger heredar_empresa before insert on public.%I for each row execute function public.heredar_empresa_del_lead()', t.table_name);
    n := n + 1;
  end loop;
  return n;
end $$;

revoke all on function public.activar_herencia_de_empresa() from public, anon, authenticated;
grant execute on function public.activar_herencia_de_empresa() to service_role;

select public.activar_herencia_de_empresa();   -- devuelve cuántas tablas quedaron con la herencia
select public.cerrar_rls();

-- Para ver la clave de 321 (guárdala; es secreta):  select nombre, clave_api from public.empresas;
