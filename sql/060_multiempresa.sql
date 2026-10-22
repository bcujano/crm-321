-- 060 · Base multiempresa (paso 1 de 2)
-- Qué hace: crea la tabla `empresas`, registra a 321 como la primera y agrega `empresa_id` a TODAS las tablas del esquema público.
-- Es seguro con el código actual: la columna tiene valor por defecto (321), así que nada de lo que hoy inserta o lee cambia.
-- Es rápido y liviano: un valor por defecto constante no reescribe las tablas (regla H: Disk IO limitado).
-- Paso 2 (otra sesión): que el código escriba el empresa_id de quien inició sesión y activar las políticas por empresa (ver abajo).
-- Se pega en el SQL Editor de Supabase. Se puede correr más de una vez.

create table if not exists empresas (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  slug text not null unique,
  activa boolean not null default true,
  created_at timestamptz not null default now()
);

insert into empresas (id, nombre, slug)
values ('00000000-0000-0000-0000-000000000321', '321 Soluciones Inmobiliarias', '321')
on conflict (id) do nothing;

do $$
declare
  t record;
begin
  for t in
    select tablename from pg_tables
    where schemaname = 'public' and tablename <> 'empresas'
  loop
    execute format(
      'alter table public.%I add column if not exists empresa_id uuid not null default %L references public.empresas(id)',
      t.tablename, '00000000-0000-0000-0000-000000000321'
    );
    execute format('create index if not exists %I on public.%I (empresa_id)', 'idx_' || left(t.tablename, 50) || '_empresa', t.tablename);
  end loop;
end $$;

-- Empresa de quien está conectado: la usarán las políticas del paso 2.
create or replace function public.empresa_del_usuario() returns uuid
language sql stable security definer set search_path = public as $$
  select empresa_id from public.agents where auth_user_id = auth.uid() limit 1
$$;

-- Verificación (debe devolver 0 filas: ninguna tabla se quedó sin empresa_id):
-- select t.tablename from pg_tables t
-- where t.schemaname = 'public' and t.tablename <> 'empresas'
--   and not exists (select 1 from information_schema.columns c where c.table_schema = 'public' and c.table_name = t.tablename and c.column_name = 'empresa_id');

-- Paso 2 · ejemplo de política por empresa (NO activar todavía; probar primero en una copia):
--   alter table leads enable row level security;
--   create policy aislar_empresa on leads using (empresa_id = public.empresa_del_usuario()) with check (empresa_id = public.empresa_del_usuario());
