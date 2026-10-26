-- 070 · Página personal: compras sueltas y uso de las herramientas de prueba (Byron, 2026-10-26). Plan: docs/35-pagina-byron-cujano.md
-- Todo es nuevo: no cambia ninguna tabla existente. Requiere el 069.
--   pagina_compras · cada compra suelta (informe del lote, etc.): forma de pago, estado y el archivo entregado.
--   pagina_uso     · cada uso de una herramienta de prueba (p. ej. consulta de predio), para el tope semanal.

create table if not exists public.pagina_compras (
  id uuid primary key default gen_random_uuid(),
  visitante_id uuid not null references public.pagina_visitantes (id) on delete cascade,
  codigo text not null,                               -- código del catálogo de AiUDA (INFORME_LOTE…)
  detalle jsonb not null default '{}'::jsonb,         -- qué compró: clave catastral, coordenadas, cantidad…
  monto numeric(12, 2) not null,                      -- lo que se cobra (con recargo si es tarjeta)
  forma text not null check (forma in ('payphone', 'paypal', 'transferencia', 'manual')),
  estado text not null default 'creado' check (estado in ('creado', 'pagado', 'por_verificar', 'cancelado', 'entregado', 'error_entrega')),
  referencia text not null unique,
  link text,
  pasarela_id text,                                   -- id de la transacción u orden en PayPhone/PayPal
  respuesta jsonb,
  archivo text,                                       -- ruta del entregable en Storage
  error text,
  created_at timestamptz not null default now(),
  pagado_at timestamptz,
  entregado_at timestamptz
);
create index if not exists pagina_compras_visitante on public.pagina_compras (visitante_id, created_at desc);

create table if not exists public.pagina_uso (
  id bigint generated always as identity primary key,
  visitante_id uuid not null references public.pagina_visitantes (id) on delete cascade,
  recurso text not null,                              -- predio | …
  detalle jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists pagina_uso_visitante on public.pagina_uso (visitante_id, recurso, created_at desc);

-- El informe del lote ya se entrega solo: pasa de «Muy pronto» a disponible (si Byron no lo cambió antes).
update public.catalogo_aiuda set estado = 'listo' where codigo = 'INFORME_LOTE' and estado = 'proximamente';

select public.asegurar_empresa_id();
select public.cerrar_rls();
