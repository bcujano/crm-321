-- 062 · Seguridad: cerrar TODAS las tablas a la llave pública (anon) y a cualquier usuario con sesión (authenticated)
-- Por qué: la llave anónima de Supabase viaja en el navegador. Con RLS apagado, o con políticas «using (true)»
-- (todavía quedan, p. ej. leads y catalogo_321), cualquiera con esa llave puede leer o escribir esas tablas por la API REST.
-- Es seguro: el navegador solo usa Supabase para iniciar sesión y subir archivos con URL firmada; TODO el acceso a
-- tablas pasa por el servidor con la llave de servicio, que ignora RLS. n8n entra por la API del CRM.
-- Qué hace: activa RLS en todas las tablas de `public`, borra todas sus políticas, quita los permisos de anon/authenticated
-- y deja una función para repetirlo con las tablas futuras: toda migración nueva termina con  select public.cerrar_rls();
-- Se pega en el SQL Editor de Supabase. Se puede correr más de una vez. No toca Storage ni el esquema auth.

create or replace function public.cerrar_rls() returns text
language plpgsql set search_path = public as $$
declare
  t record;
  p record;
  tablas integer := 0;
  politicas integer := 0;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t.tablename);
    tablas := tablas + 1;
  end loop;

  for p in select tablename, policyname from pg_policies where schemaname = 'public' loop
    execute format('drop policy %I on public.%I', p.policyname, p.tablename);
    politicas := politicas + 1;
  end loop;

  revoke all on all tables in schema public from anon, authenticated;
  revoke all on all sequences in schema public from anon, authenticated;
  revoke all on all functions in schema public from anon, authenticated;

  return format('%s tablas con RLS, %s políticas borradas', tablas, politicas);
end $$;

revoke all on function public.cerrar_rls() from public, anon, authenticated;
grant execute on function public.cerrar_rls() to service_role;

-- Lo que se cree de aquí en adelante también nace cerrado para anon y authenticated.
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke all on functions from anon, authenticated;

select public.cerrar_rls();   -- devuelve cuántas tablas cerró y cuántas políticas borró

-- Verificación 1 (debe devolver 0 filas): tablas sin RLS.
-- select tablename from pg_tables where schemaname = 'public' and not rowsecurity;
-- Verificación 2 (debe devolver 0 filas): políticas que quedaron.
-- select tablename, policyname from pg_policies where schemaname = 'public';
