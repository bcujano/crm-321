-- 105 · meta eventos whatsapp
-- Qué hace y por qué:
-- Para que Meta aprenda de quién COMPRA y no solo de quién chatea, el lead que llega desde un anuncio a WhatsApp
-- guarda el id del clic (ctwa_clid) y el sistema le devuelve a Meta las etapas: lead registrado, lead calificado y
-- compra (Conversions API para mensajes de negocio, action_source = business_messaging).
-- `meta_eventos` es el registro de lo enviado: Meta NO elimina duplicados en esta API, así que cada evento tiene una
-- clave única y nunca se manda dos veces.

alter table public.leads add column if not exists ctwa_clid text;
alter table public.leads add column if not exists ctwa_at timestamptz;
-- Por qué número de WhatsApp entró (inmo = 321, aiuda = AiUDA/Academy): decide a qué dataset de Meta va el evento.
alter table public.leads add column if not exists ctwa_canal text;
create index if not exists leads_ctwa_idx on public.leads (ctwa_at) where ctwa_clid is not null;

create table if not exists public.meta_eventos (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  actualizado_at timestamptz not null default now(),
  lead_id uuid references public.leads(id) on delete cascade,
  evento text not null,             -- LeadSubmitted | QualifiedLead | Purchase
  clave text not null,              -- única por evento: lead-<id>, cal-<id>, cobro-<id>, venta-<id>
  canal text,                       -- inmo | aiuda
  dataset_id text,
  ctwa_clid text,
  valor numeric,
  enviado boolean not null default false,
  intentos int not null default 0,
  respuesta text
);
create unique index if not exists meta_eventos_clave_uq on public.meta_eventos (clave);
create index if not exists meta_eventos_lead_idx on public.meta_eventos (lead_id);


-- Cierre obligatorio (multiempresa y seguridad):
select public.asegurar_empresa_id();
select public.cerrar_rls();
