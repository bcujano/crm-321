-- 095 · demo sin automatizaciones
-- Qué hace y por qué: paso 2 de las demos (docs/35 §5, condición 2). Todas las automatizaciones del CRM ya saltan a los leads
-- marcados «de prueba» (es_prueba: cadencia, vigilancia, vigía, estados de Chatwoot, métricas) o «no contactar» (no_contactar:
-- seguimientos programados, renovación de cadencias, recordatorios). En vez de tocar cada automatización, la base pone esas dos
-- marcas sola a todo lead de una empresa demo, al crearlo y en cada cambio: así ninguna cadencia, seguimiento, recordatorio ni
-- métrica trabaja (ni gasta IA) con datos de demo, y las métricas de 321 no se mezclan con datos ficticios.
-- Amplía el disparador de la 094 (que ya exige teléfonos 999… y correos @demo.invalid). Para 321 no cambia nada.

create or replace function public.leads_demo_ficticios() returns trigger
language plpgsql set search_path = public as $$
begin
  if public.es_empresa_demo(new.empresa_id) then
    if coalesce(new.telefono, '') <> '' and regexp_replace(new.telefono, '\D', '', 'g') !~ '^999' then
      raise exception 'Empresa demo: el teléfono % no es ficticio (debe empezar con 999)', new.telefono;
    end if;
    if coalesce(new.email, '') <> '' and new.email !~* '@demo\.invalid$' then
      raise exception 'Empresa demo: el correo % no es ficticio (debe terminar en @demo.invalid)', new.email;
    end if;
    -- Fuera de todas las automatizaciones y de las métricas reales.
    new.es_prueba := true;
    new.no_contactar := true;
  end if;
  return new;
end $$;

-- Ahora se dispara en todo cambio (no solo de teléfono, correo o empresa): las marcas no se pueden quitar mientras la empresa sea demo.
drop trigger if exists leads_demo_ficticios on public.leads;
create trigger leads_demo_ficticios before insert or update on public.leads
  for each row execute function public.leads_demo_ficticios();

-- Cierre obligatorio (multiempresa y seguridad):
select public.asegurar_empresa_id();
select public.cerrar_rls();
