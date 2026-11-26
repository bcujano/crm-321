-- 119 · aliados
-- Qué hace y por qué: programa de aliados de 321 (inmobiliarias, corredores, lotizadoras y arquitectos que traen clientes).
-- Hasta hoy no había lista ni registro de aliados. Esta tabla guarda a cada aliado y cada lead referido queda marcado con su aliado
-- (leads.aliado_id), para saber quién trajo a quién y pagar la comisión (3 % del contrato firmado, IVA incluido, en dos mitades).
-- Regla «un aliado por cliente: el primero que lo registra en el CRM»: el servidor solo pone aliado_id si el lead no existía.
-- La landing /aliados funciona sin esta tabla (guarda el aliado en las notas del lead), pero sin ella no hay lista de aliados.

create table if not exists public.aliados (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  empresa text,
  tipo text not null default 'otro' check (tipo in ('inmobiliaria', 'corredor', 'lotizadora', 'arquitecto', 'otro')),
  telefono text not null,              -- formato del CRM: 593… sin «+»
  email text,
  estado text not null default 'nuevo' check (estado in ('nuevo', 'activo', 'pausado')),
  origen text,                          -- de dónde se registró (landing /aliados, a mano…)
  utm jsonb,
  notas text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists aliados_telefono_unico on public.aliados (telefono);

alter table public.leads add column if not exists aliado_id uuid references public.aliados (id) on delete set null;
alter table public.leads add column if not exists aliado_at timestamptz;
create index if not exists leads_aliado_id_idx on public.leads (aliado_id) where aliado_id is not null;

comment on table public.aliados is 'Aliados comerciales de 321 que refieren clientes (landing /aliados).';
comment on column public.leads.aliado_id is 'Aliado que refirió al lead (el primero que lo registró en el CRM).';

-- Cierre obligatorio (multiempresa y seguridad):
select public.asegurar_empresa_id();
select public.cerrar_rls();
