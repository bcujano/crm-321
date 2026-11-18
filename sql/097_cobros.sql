-- 097 · cobros
-- Qué hace y por qué (docs/47 §4–5, 2026-11-02): un solo motor de cobro para 321 y AiUDA y los documentos de cada cliente.
--   cobros              · cada cobro (pago suelto, reserva de cargotectura, anticipo o cuota de un acuerdo) con su forma de pago.
--                         Al confirmarse con la pasarela, el sistema suma el monto a la venta del lead (monto_cerrado) y deja la
--                         actividad: así ninguna venta queda sin medir. `fuente` dice de dónde vino (crm, sitio, creator, utm).
--                         `intentos` guarda cada link de PayPhone creado (vencen a las 24 h) para verificar el pago de cualquiera.
--   cliente_documentos  · razón social y RUC, acuerdo, facturas, acta de entrega-recepción, autorización de uso público, métricas
--                         y testimonio. El archivo vive en el bucket PRIVADO «clientes-documentos» y solo se abre con URL firmada.
-- Pega este archivo completo en el SQL Editor de Supabase.

create table if not exists public.cobros (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid references public.leads (id) on delete set null,
  cotizacion_id uuid,
  linea text not null default '321' check (linea in ('321', 'aiuda')),
  tipo text not null default 'pago' check (tipo in ('pago', 'reserva', 'anticipo', 'cuota')),
  concepto text not null,
  codigo_catalogo text,
  monto numeric(12, 2) not null check (monto > 0),
  monto_base numeric(12, 2),           -- lo que decía el catálogo o la cotización antes de ajustar
  motivo_ajuste text,                  -- obligatorio en el código cuando monto ≠ monto_base
  forma text not null check (forma in ('payphone', 'transferencia', 'stripe', 'paypal')),
  estado text not null default 'pendiente' check (estado in ('pendiente', 'pagado', 'por_verificar', 'cancelado', 'reembolsado')),
  token text not null unique,          -- enlace público estable: /cobro/<token> (el link de PayPhone se renueva detrás)
  referencia text not null unique,     -- referencia vigente en la pasarela (PayPhone: máx. 15 caracteres)
  link text,
  link_creado_at timestamptz,
  intentos jsonb not null default '[]'::jsonb,
  acuerdo_ref text,                    -- acuerdo de creator u otro, para agrupar anticipo y cuotas
  cuota_n int,
  cuotas_total int,
  vence_el date,                       -- cuotas: fecha en que toca cobrarla
  fuente text not null default 'crm',
  detalle jsonb not null default '{}'::jsonb,
  pasarela_id text,
  respuesta jsonb,
  creado_por text,
  created_at timestamptz not null default now(),
  pagado_at timestamptz,
  reembolsado_at timestamptz,
  motivo_reembolso text
);
create index if not exists cobros_lead_idx on public.cobros (lead_id, created_at desc);
create index if not exists cobros_estado_idx on public.cobros (estado, created_at desc);
create index if not exists cobros_acuerdo_idx on public.cobros (acuerdo_ref) where acuerdo_ref is not null;

create table if not exists public.cliente_documentos (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads (id) on delete cascade,
  tipo text not null check (tipo in ('razon_social', 'acuerdo', 'factura', 'acta', 'autorizacion', 'metricas', 'testimonio')),
  titulo text not null default '',
  ruta text,                           -- ruta dentro del bucket privado; null = solo datos (p. ej. razón social y RUC)
  nombre_archivo text,
  tipo_mime text,
  tamano int,
  datos jsonb not null default '{}'::jsonb,  -- razón social y RUC, alcance de la autorización, métricas con su fuente
  subido_por text,
  created_at timestamptz not null default now()
);
create index if not exists cliente_documentos_lead_idx on public.cliente_documentos (lead_id, tipo);

-- Bucket privado: nunca público. Se lee y se escribe solo desde el servidor con URL firmada.
insert into storage.buckets (id, name, public, file_size_limit)
values ('clientes-documentos', 'clientes-documentos', false, 52428800)
on conflict (id) do update set public = false;

-- Cierre obligatorio (multiempresa y seguridad):
select public.asegurar_empresa_id();
select public.cerrar_rls();
