-- 107 · plazo de inicio del lead
-- Qué hace y por qué: la ficha del lead no guardaba cuándo quiere empezar el cliente. El agente de WhatsApp lo extrae
-- (datos_lead.timeline), pero el CRM no lo recibía, y el control de la reserva de Black Friday dependía de que el cliente
-- lo volviera a escribir. Ahora queda en el lead:
--   plazo_inicio      lo que dijo el cliente, tal cual («en enero», «en 2 meses», «inmediato»)
--   inicio_estimado   la fecha que sale de esas palabras, calculada el día que lo dijo (no se vuelve vieja con el tiempo)
--   plazo_inicio_at   cuándo se anotó
-- Solo agrega columnas a `leads`; no crea tablas.

alter table public.leads add column if not exists plazo_inicio text;
alter table public.leads add column if not exists inicio_estimado date;
alter table public.leads add column if not exists plazo_inicio_at timestamptz;

-- Cierre obligatorio (multiempresa y seguridad):
select public.asegurar_empresa_id();
select public.cerrar_rls();
