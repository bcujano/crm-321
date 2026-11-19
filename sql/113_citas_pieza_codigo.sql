-- 113 · La cita hereda la pieza que trajo al lead (plan estratégico 2026-11-19, orden 2)
-- Por qué: hoy las citas no dicen de qué reel, carrusel o post viene la persona; la cadena pieza → cita → venta se cortaba ahí.
-- Cómo: un disparador copia leads.pieza_codigo a la cita al crearse (sirve a todos los lugares que agendan: agente, setter de redes, control de citas,
-- calendario) sin tocar su código. Las citas que ya existen se completan una sola vez. Si el lead no tiene pieza, la cita queda sin pieza.

alter table public.citas add column if not exists pieza_codigo text;
create index if not exists idx_citas_pieza_codigo on public.citas (pieza_codigo) where pieza_codigo is not null;

create or replace function public.citas_heredar_pieza() returns trigger language plpgsql as $$
begin
  if new.pieza_codigo is null and new.lead_id is not null then
    select l.pieza_codigo into new.pieza_codigo from public.leads l where l.id = new.lead_id;
  end if;
  return new;
end $$;

drop trigger if exists trg_citas_heredar_pieza on public.citas;
create trigger trg_citas_heredar_pieza before insert on public.citas for each row execute function public.citas_heredar_pieza();

-- Las citas anteriores (pocas): una sola pasada
update public.citas c set pieza_codigo = l.pieza_codigo
from public.leads l where l.id = c.lead_id and c.pieza_codigo is null and l.pieza_codigo is not null;

-- Cierre obligatorio (multiempresa y seguridad):
select public.asegurar_empresa_id();
select public.cerrar_rls();
