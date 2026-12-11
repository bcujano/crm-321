-- 126 · tope de consultas gratis en el modo demo
-- Byron, 2026-12-11: «lecturas gratuitas en demo con tope = 5». En un módulo que el plan no incluye, cada herramienta con datos oficiales o de la plataforma
-- (Municipio de Quito, Index, Cruce, Inversión, Noticias, Factibilidad) deja 5 consultas gratis por empresa; repetir la misma consulta en 10 minutos no gasta otra.
-- Se puede correr más de una vez. Si no se pega, esas lecturas quedan cerradas en el demo (no se regala nada).

create table if not exists public.demo_consultas (
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  herramienta text not null,
  usadas int not null default 0,
  ultima_clave text,
  ultima_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (empresa_id, herramienta)
);

create or replace function public.demo_consumir(p_empresa uuid, p_herramienta text, p_clave text, p_tope int)
returns boolean language plpgsql security definer set search_path = public as $$
declare f public.demo_consultas%rowtype;
begin
  insert into public.demo_consultas (empresa_id, herramienta) values (p_empresa, p_herramienta) on conflict do nothing;
  select * into f from public.demo_consultas where empresa_id = p_empresa and herramienta = p_herramienta for update;
  if f.ultima_clave = p_clave and f.ultima_at > now() - interval '10 minutes' then return true; end if;
  if f.usadas >= p_tope then return false; end if;
  update public.demo_consultas set usadas = usadas + 1, ultima_clave = p_clave, ultima_at = now(), updated_at = now()
    where empresa_id = p_empresa and herramienta = p_herramienta;
  return true;
end $$;
revoke all on function public.demo_consumir(uuid, text, text, int) from public, anon, authenticated;

select public.asegurar_empresa_id();
select public.cerrar_rls();
