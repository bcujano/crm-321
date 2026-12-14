-- 138 · eliminar una empresa cliente (Dirección → Planes → Suscriptores → Eliminar)
-- Qué hace: borra TODOS los datos de una empresa (cada tabla con `empresa_id`) y la empresa misma. No se puede deshacer.
-- Nunca borra la empresa 321 (la plataforma). Lo llama solo el servidor, con la llave de servicio. Se puede correr más de una vez.

create or replace function public.eliminar_empresa(p_empresa uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  t record;
  pasada int := 0;
  pendientes int;
  borradas bigint := 0;
  n bigint;
begin
  if p_empresa = '00000000-0000-0000-0000-000000000321' then
    raise exception 'La empresa de la plataforma no se puede eliminar.';
  end if;
  if not exists (select 1 from public.empresas where id = p_empresa) then
    raise exception 'Esa empresa no existe.';
  end if;

  -- Varias pasadas: una tabla puede depender de otra; la que falla por llave foránea se reintenta.
  loop
    pasada := pasada + 1;
    pendientes := 0;
    for t in
      select c.table_name from information_schema.columns c
      join information_schema.tables tb on tb.table_schema = c.table_schema and tb.table_name = c.table_name and tb.table_type = 'BASE TABLE'
      where c.table_schema = 'public' and c.column_name = 'empresa_id' and c.table_name <> 'empresas'
    loop
      begin
        execute format('delete from public.%I where empresa_id = $1', t.table_name) using p_empresa;
        get diagnostics n = row_count;
        borradas := borradas + n;
      exception when foreign_key_violation then
        pendientes := pendientes + 1;
      end;
    end loop;
    exit when pendientes = 0 or pasada >= 8;
  end loop;

  if pendientes > 0 then
    raise exception 'No se pudo borrar todo: quedan % tablas con datos enlazados.', pendientes;
  end if;

  delete from public.empresas where id = p_empresa;
  return jsonb_build_object('filas', borradas, 'pasadas', pasada);
end;
$$;

revoke all on function public.eliminar_empresa(uuid) from public, anon, authenticated;
grant execute on function public.eliminar_empresa(uuid) to service_role;
