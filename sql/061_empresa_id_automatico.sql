-- 061 · empresa_id automático para tablas nuevas + lista de tablas con empresa (para el aislamiento del código)
-- Las migraciones 056–059 crearon tablas nuevas DESPUÉS de la 060, y quedaron sin empresa_id. Este archivo las alcanza
-- y deja una función para repetirlo: DESDE AHORA toda migración que cree una tabla termina con  select public.asegurar_empresa_id();
-- Se pega en el SQL Editor de Supabase. Se puede correr más de una vez.

create or replace function public.asegurar_empresa_id() returns integer
language plpgsql set search_path = public as $$
declare
  t record;
  n integer := 0;
begin
  for t in
    select p.tablename from pg_tables p
    where p.schemaname = 'public' and p.tablename <> 'empresas'
      and not exists (
        select 1 from information_schema.columns c
        where c.table_schema = 'public' and c.table_name = p.tablename and c.column_name = 'empresa_id')
  loop
    execute format(
      'alter table public.%I add column empresa_id uuid not null default %L references public.empresas(id)',
      t.tablename, '00000000-0000-0000-0000-000000000321');
    execute format('create index if not exists %I on public.%I (empresa_id)', 'idx_' || left(t.tablename, 50) || '_empresa', t.tablename);
    n := n + 1;
  end loop;
  return n;
end $$;

select public.asegurar_empresa_id();   -- devuelve cuántas tablas alcanzó

-- Qué tablas ya llevan empresa_id: el código solo aísla por empresa en estas (el resto sigue como antes).
create or replace function public.tablas_con_empresa() returns text[]
language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(c.table_name::text), '{}')
  from information_schema.columns c
  join pg_tables p on p.schemaname = c.table_schema and p.tablename = c.table_name
  where c.table_schema = 'public' and c.column_name = 'empresa_id'
$$;

-- Solo el servidor (clave de servicio) puede llamarlas.
revoke all on function public.asegurar_empresa_id() from public, anon, authenticated;
revoke all on function public.tablas_con_empresa() from public, anon, authenticated;
grant execute on function public.asegurar_empresa_id() to service_role;
grant execute on function public.tablas_con_empresa() to service_role;

-- Verificación: debe devolver 0 (ninguna tabla sin empresa_id).
-- select public.asegurar_empresa_id();
