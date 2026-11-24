-- 118 · Arreglo urgente: Academy no puede guardar inscripciones, seguimientos, actividad ni diagnósticos desde el 2026-10-21.
-- Qué pasa: la 063 puso en toda tabla con `lead_id` un disparador que copia el empresa_id del lead buscándolo en `leads` (321).
-- En las tablas de Academy (`academy_inscripciones`, `academy_seguimientos`, `academy_actividades`, `academy_diagnosticos`) el
-- `lead_id` es de `academy_leads`: no lo encuentra, deja empresa_id en NULL y la fila se rechaza («violates not-null constraint»).
-- El código no ve el error (lo ignora), así que la persona queda como lead, pero sin inscripción, sin mensajes programados y sin
-- actividad. Última fila buena en las cuatro tablas: 2026-10-21 20:33. Visto el 2026-11-23 al probar los regalos del ebook GUIA.
-- Arreglo: busca el lead en `leads` y, si no está, en `academy_leads`; si no lo encuentra en ninguna, NO pisa el empresa_id que ya
-- traía la fila (su valor por defecto). Se puede correr más de una vez. Pegar en el SQL Editor de Supabase `crm-321`.
create or replace function public.heredar_empresa_del_lead() returns trigger
language plpgsql as $$
declare
  e uuid;
begin
  if new.lead_id is not null then
    select l.empresa_id into e from public.leads l where l.id = new.lead_id;
    if e is null then
      select a.empresa_id into e from public.academy_leads a where a.id = new.lead_id;
    end if;
    if e is not null then
      new.empresa_id := e;
    end if;
  end if;
  return new;
end $$;

-- Verificación (debe devolver 1 fila y luego se borra sola con el rollback):
-- begin; insert into academy_actividades (lead_id, type, description) select id, 'sistema', 'prueba 118' from academy_leads limit 1 returning id, empresa_id; rollback;

-- Cierre obligatorio (multiempresa y seguridad):
select public.asegurar_empresa_id();
select public.cerrar_rls();
