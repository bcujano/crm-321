-- 073 · Biblioteca de APU de referencia (análisis de precios unitarios publicados por entidades públicas del Ecuador)
-- Cada fila es un APU tal como lo publicó la entidad (PDF firmado en su portal): composición completa de equipos, mano de
-- obra, materiales y transporte, con cantidades, tarifas, rendimientos y costos. Solo se cargan los APU cuyos números
-- cuadran solos (líneas = subtotales = costo directo publicado); ver scripts/apu/extraer_apu.py y docs/39-presupuesto-apu.md.
-- Es la base de rendimientos y composición: los precios de Quito se ponen después (CAMICON / proveedores), nunca aquí.
-- La carga la hace scripts/apu/cargar_apu.py en lotes con pausa (Disk IO). Se pega en el SQL Editor; se puede repetir.

create extension if not exists pg_trgm;

create table if not exists public.apu_referencias (
  id bigserial primary key,
  fuente_entidad text not null,
  fuente_proyecto text,
  fuente_url text not null,
  fuente_fecha text,                 -- 'AAAA-MM' de publicación cuando se conoce
  fuente_pagina integer not null,    -- hoja del PDF donde está el APU
  codigo_fuente text,                -- código del rubro en la fuente
  descripcion text not null,
  unidad text not null,
  rendimiento numeric,               -- horas por unidad, cuando la fuente lo publica a nivel de rubro
  grupos jsonb not null,             -- {equipo:[…], mano_obra:[…], materiales:[…], transporte:[…]} con cada línea
  subtotales jsonb not null,         -- {equipo, mano_obra, materiales, transporte}
  costo_directo numeric not null,
  indirectos jsonb not null default '[]'::jsonb,
  precio_unitario_fuente numeric,    -- con los indirectos y la utilidad de la fuente (sin IVA)
  created_at timestamptz not null default now()
);
create index if not exists idx_apu_referencias_fuente on public.apu_referencias (fuente_url);
create index if not exists idx_apu_referencias_desc on public.apu_referencias using gin (descripcion gin_trgm_ops);

select public.asegurar_empresa_id();
select public.cerrar_rls();
