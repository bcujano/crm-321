-- 129 · herramientas sueltas con PayPal (cobro automático mensual)
-- Qué hace: las herramientas sueltas (extras) también se pagan con PayPal, igual que los planes. Cada herramienta guarda su plan de PayPal
-- (uno por precio) y cada activación guarda la suscripción de PayPal para saber de quién es cada cobro y cancelarla al quitar la herramienta.
-- Es seguro correrla más de una vez.

alter table public.extras_saas add column if not exists paypal_planes jsonb not null default '{}'::jsonb;
alter table public.empresa_extras add column if not exists paypal_subscription_id text;
create index if not exists empresa_extras_paypal_idx on public.empresa_extras (paypal_subscription_id) where paypal_subscription_id is not null;

-- La forma de pago de una herramienta ahora admite PayPal.
alter table public.empresa_extras drop constraint if exists empresa_extras_forma_check;
alter table public.empresa_extras add constraint empresa_extras_forma_check check (forma in ('payphone', 'transferencia', 'paypal'));

-- Cierre obligatorio (multiempresa y seguridad):
select public.asegurar_empresa_id();
select public.cerrar_rls();
