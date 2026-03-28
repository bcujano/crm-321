-- Migration 016: Create roi_unit_types table for ROI calculator
-- Stores configurable unit types with suggested pricing for the public ROI calculator

-- =============================================================================
-- TABLE
-- =============================================================================
create table if not exists public.roi_unit_types (
  id                    uuid        primary key default gen_random_uuid(),
  nombre                text        not null,
  precio                numeric     not null,
  metros_cuadrados      numeric,
  tarifa_noche_sugerida numeric,
  orden                 integer     default 0,
  activo                boolean     default true,
  created_at            timestamptz default now(),
  updated_at            timestamptz default now()
);

comment on table  public.roi_unit_types                          is 'Unit types available in the public ROI calculator';
comment on column public.roi_unit_types.nombre                   is 'Display name (e.g. "Studio Container")';
comment on column public.roi_unit_types.precio                   is 'Unit purchase price in USD';
comment on column public.roi_unit_types.metros_cuadrados         is 'Unit area in square metres';
comment on column public.roi_unit_types.tarifa_noche_sugerida    is 'Suggested nightly rate in USD — user can override in calculator';
comment on column public.roi_unit_types.orden                    is 'Sort order for display (lower = first)';
comment on column public.roi_unit_types.activo                   is 'Soft-delete flag: false hides from calculator without removing data';

-- =============================================================================
-- AUTO-UPDATE updated_at
-- =============================================================================
create or replace function public.handle_roi_unit_types_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger trg_roi_unit_types_updated_at
  before update on public.roi_unit_types
  for each row
  execute function public.handle_roi_unit_types_updated_at();

-- =============================================================================
-- ROW LEVEL SECURITY
-- =============================================================================
alter table public.roi_unit_types enable row level security;

-- Public read access (anon + authenticated) — this is a public calculator
create policy "roi_unit_types_select_public"
  on public.roi_unit_types
  for select
  using (true);

-- Only authenticated users can insert
create policy "roi_unit_types_insert_authenticated"
  on public.roi_unit_types
  for insert
  to authenticated
  with check (true);

-- Only authenticated users can update
create policy "roi_unit_types_update_authenticated"
  on public.roi_unit_types
  for update
  to authenticated
  using (true)
  with check (true);

-- Only authenticated users can delete
create policy "roi_unit_types_delete_authenticated"
  on public.roi_unit_types
  for delete
  to authenticated
  using (true);

-- =============================================================================
-- SEED DATA
-- =============================================================================
insert into public.roi_unit_types (nombre, precio, metros_cuadrados, tarifa_noche_sugerida, orden)
values
  ('Studio Container', 15000, 18, 45,  1),
  ('1 Dormitorio',     25000, 35, 65,  2),
  ('2 Dormitorios',    40000, 55, 95,  3),
  ('Premium Suite',    55000, 75, 130, 4);
