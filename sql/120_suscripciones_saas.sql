-- 120 · suscripciones saas
-- Qué hace y por qué (Byron, 2026-12-10: «quiero empezar a vender el sistema; desde la landing se registran, compran su plan y lo pagan
-- recurrente mensual o anual»; PayPal = automático, PayPhone = enlace de pago por período con recordatorio en el sistema):
--   empresas            · estado de la cuenta (activa, por_pagar, suspendida, cancelada) y hasta cuándo tiene acceso.
--   planes_saas         · los planes que se venden. NADA se vende hasta que Byron marca un plan como `publicado`.
--   suscripciones       · una por empresa cliente: plan, período (mensual o anual), forma de pago, próxima fecha de cobro.
--                         `empresa_id` aquí es la empresa CLIENTE (no la plataforma): se declara antes del cierre para que no tome el valor 321.
--   suscripcion_eventos · avisos de PayPal ya procesados (un aviso repetido no cobra ni activa dos veces).
--   cobros              · cada período pagado queda como cobro de tipo «suscripcion» (historial único con PayPhone, transferencia y PayPal).
-- Se pega completo en el SQL Editor de Supabase. Se puede correr más de una vez.

alter table public.empresas add column if not exists estado_cuenta text not null default 'activa';
alter table public.empresas add column if not exists acceso_hasta date;            -- null = sin vencimiento (321)
alter table public.empresas add column if not exists email_contacto text;
alter table public.empresas add column if not exists telefono_contacto text;
alter table public.empresas add column if not exists origen text not null default 'interno';  -- 'interno' o 'registro' (autoservicio)
alter table public.empresas drop constraint if exists empresas_estado_cuenta_check;
alter table public.empresas add constraint empresas_estado_cuenta_check check (estado_cuenta in ('activa', 'por_pagar', 'suspendida', 'cancelada'));

create table if not exists public.planes_saas (
  id uuid primary key default gen_random_uuid(),
  codigo text not null unique,
  nombre text not null,
  descripcion text not null default '',
  caracteristicas jsonb not null default '[]'::jsonb,   -- lista de frases para la tarjeta del plan
  precio_mensual numeric(10, 2) not null check (precio_mensual > 0),
  precio_anual numeric(10, 2) check (precio_anual is null or precio_anual > 0),  -- null = no se ofrece anual
  cuota_inicial numeric(10, 2) not null default 0 check (cuota_inicial >= 0),     -- instalación; 0 en autoservicio
  usuarios_max int,                                      -- null = sin tope
  leads_max int,
  publicado boolean not null default false,
  orden int not null default 0,
  paypal_planes jsonb not null default '{}'::jsonb,      -- { mensual: {id, precio}, anual: {id, precio} } planes creados en PayPal
  created_at timestamptz not null default now()
);

create table if not exists public.suscripciones (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id),
  plan_id uuid not null references public.planes_saas (id),
  periodo text not null check (periodo in ('mensual', 'anual')),
  estado text not null default 'pendiente' check (estado in ('pendiente', 'activa', 'por_pagar', 'suspendida', 'cancelada')),
  forma text not null check (forma in ('paypal', 'payphone', 'transferencia')),
  precio numeric(10, 2) not null check (precio > 0),     -- precio del período, congelado al contratar
  cuota_inicial numeric(10, 2) not null default 0,
  paypal_subscription_id text unique,
  inicio date,
  proximo_cobro date,                                    -- hasta cuándo está pagado el período en curso
  cancelar_al_final boolean not null default false,
  cancelada_at timestamptz,
  motivo_baja text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists suscripciones_una_viva_idx on public.suscripciones (empresa_id) where estado <> 'cancelada';
create index if not exists suscripciones_cobro_idx on public.suscripciones (proximo_cobro) where estado in ('activa', 'por_pagar');

create table if not exists public.suscripcion_eventos (
  id text primary key,                                   -- id del aviso de PayPal
  tipo text not null,
  suscripcion_id uuid references public.suscripciones (id) on delete set null,
  created_at timestamptz not null default now()
);

-- Cobros: nuevo tipo «suscripcion» y a qué suscripción pertenece.
do $$
declare c text;
begin
  for c in select conname from pg_constraint
    where conrelid = 'public.cobros'::regclass and contype = 'c' and pg_get_constraintdef(oid) like '%''reserva''%'
  loop
    execute format('alter table public.cobros drop constraint %I', c);
  end loop;
end $$;
alter table public.cobros add constraint cobros_tipo_check check (tipo in ('pago', 'reserva', 'anticipo', 'cuota', 'suscripcion'));
alter table public.cobros add column if not exists suscripcion_id uuid references public.suscripciones (id) on delete set null;
create index if not exists cobros_suscripcion_idx on public.cobros (suscripcion_id) where suscripcion_id is not null;
create unique index if not exists cobros_paypal_pasarela_idx on public.cobros (pasarela_id) where forma = 'paypal' and pasarela_id is not null;

-- Primer plan: «CRM IA Básico» sale del catálogo (un solo lugar para el precio). Queda SIN publicar y con el anual propuesto
-- en 10 meses (dos meses gratis): Byron lo cambia o lo publica en Dirección → Planes.
insert into public.planes_saas (codigo, nombre, descripcion, caracteristicas, precio_mensual, precio_anual, usuarios_max, orden)
select 'BASICO', coalesce(nombre_es, 'CRM IA Básico'), 'El CRM con agente de WhatsApp para una inmobiliaria.',
  '["Leads, pipeline y seguimiento", "Cotizaciones y catálogo propio", "Agente de WhatsApp con tu información", "Soporte por WhatsApp"]'::jsonb,
  precio_mensual, round(precio_mensual * 10, 2), 5, 1
from public.catalogo_aiuda where codigo = 'CRM_BASICO' and coalesce(precio_mensual, 0) > 0
on conflict (codigo) do nothing;

-- Claves únicas POR EMPRESA (antes eran globales: dos empresas no podían tener el mismo predio marcado, el mismo prospecto ni la misma
-- secuencia). Se reemplazan solo las que una empresa cliente puede chocar; los slugs de páginas públicas siguen siendo únicos de todos.
do $$
begin
  if to_regclass('public.predios_marcados') is not null then
    alter table public.predios_marcados drop constraint if exists predios_marcados_clave_catastral_key;
    create unique index if not exists predios_marcados_clave_por_empresa on public.predios_marcados (empresa_id, clave_catastral);
  end if;
  if to_regclass('public.prospectos') is not null then
    drop index if exists public.idx_prospectos_telefono;
    create unique index if not exists prospectos_telefono_por_empresa on public.prospectos (empresa_id, telefono) where telefono is not null;
  end if;
  if to_regclass('public.follow_up_sequences') is not null then
    drop index if exists public.follow_up_sequences_codigo_idx;
    create unique index if not exists follow_up_sequences_codigo_por_empresa on public.follow_up_sequences (empresa_id, codigo);
  end if;
  if to_regclass('public.notificaciones') is not null then
    drop index if exists public.idx_notif_clave;
    create unique index if not exists notificaciones_clave_por_empresa on public.notificaciones (empresa_id, clave) where clave is not null;
  end if;
  if to_regclass('public.aliados') is not null then
    drop index if exists public.aliados_telefono_unico;
    create unique index if not exists aliados_telefono_por_empresa on public.aliados (empresa_id, telefono);
  end if;
end $$;

-- Cierre obligatorio (multiempresa y seguridad):
select public.asegurar_empresa_id();
select public.cerrar_rls();
