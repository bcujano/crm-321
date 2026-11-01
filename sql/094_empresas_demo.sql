-- 094 · empresas demo
-- Qué hace y por qué: primer paso para abrir las demos del Sistema Operativo 321 (docs/35 §5, condición 2: «una demo nunca envía
-- nada real»). Marca qué empresas son demo y, dentro de la base, impide que un lead de una empresa demo tenga un teléfono o un
-- correo reales: solo teléfonos que empiezan con 999 (código de país que no existe; Meta y Retell los rechazan) y correos
-- @demo.invalid (dominio reservado que nunca entrega). Así ningún envío del sistema, de n8n ni de otra herramienta puede llegarle
-- a una persona real desde una demo, aunque alguna automatización todavía no filtre por empresa. Las empresas actuales quedan
-- como reales (es_demo = false): nada cambia para 321.

alter table public.empresas add column if not exists es_demo boolean not null default false;
alter table public.empresas add column if not exists demo_vence timestamptz;
comment on column public.empresas.es_demo is 'Empresa de demostración: sus leads solo pueden tener teléfonos 999… y correos @demo.invalid.';
comment on column public.empresas.demo_vence is 'Cuándo se borra la demo (14 días después de creada, salvo que pague).';

create or replace function public.es_empresa_demo(p_empresa uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select es_demo from public.empresas where id = p_empresa), false)
$$;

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
  end if;
  return new;
end $$;

drop trigger if exists leads_demo_ficticios on public.leads;
create trigger leads_demo_ficticios before insert or update of telefono, email, empresa_id on public.leads
  for each row execute function public.leads_demo_ficticios();

-- Cierre obligatorio (multiempresa y seguridad):
select public.asegurar_empresa_id();
select public.cerrar_rls();
