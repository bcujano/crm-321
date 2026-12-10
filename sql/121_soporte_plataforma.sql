-- 121 · soporte de plataforma
-- Qué hace y por qué (Byron, 2026-12-10: «yo necesito ser superadmin de todo»): el superadmin de la plataforma puede «entrar como» una
-- empresa cliente (para dar soporte) y gestionar su suscripción a mano. Todo queda escrito en `plataforma_auditoria`: quién, cuándo,
-- en qué empresa y qué hizo. Las empresas clientes pueden pedir ver su propio registro.
--   plataforma_auditoria · `empresa_id` = la empresa cliente afectada (se declara antes del cierre para que no tome el valor 321).
--   suscripciones.suspension_manual · una suspensión hecha a mano no la deshace la pasada diaria; solo «reactivar».
-- Se pega en el SQL Editor de Supabase. Se puede correr más de una vez.

create table if not exists public.plataforma_auditoria (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  agente_id uuid,
  agente_nombre text,
  accion text not null,                 -- entrar, salir, cambio (cualquier escritura estando dentro), suspender, reactivar, regalar_dias, marcar_pago
  detalle jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists plataforma_auditoria_empresa_idx on public.plataforma_auditoria (empresa_id, created_at desc);

alter table public.suscripciones add column if not exists suspension_manual boolean not null default false;

-- Cierre obligatorio (multiempresa y seguridad):
select public.asegurar_empresa_id();
select public.cerrar_rls();
