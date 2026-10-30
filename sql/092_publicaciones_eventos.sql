-- 092 · Historial de cada pieza de contenido (Byron, 2026-10-30: «quiero trazabilidad de todo: en la cola cada pieza tiene su información»).
-- Una fila por paso, solo se agrega, nunca se edita:
--   creada, generando, entregada, error, rehacer (con sus indicaciones), aprobada, programada, publicada, cancelada,
--   etiquetada, editada, portada y anuncio.
-- La ficha de la pieza (Marketing) arma su línea de tiempo con esto. Quién: el agente del CRM (actor_id) o el sistema
-- que lo hizo (actor: «estudio», «publicador», «nube»).
-- Se pega en el SQL Editor; se puede repetir.

create table if not exists public.publicaciones_eventos (
  id bigserial primary key,
  pieza_id uuid not null references public.publicaciones_programadas(id) on delete cascade,
  tipo text not null,
  detalle jsonb not null default '{}'::jsonb,
  actor_id uuid,                 -- agente del CRM que lo hizo (null si fue un sistema)
  actor text,                    -- 'estudio' | 'publicador' | 'nube' | nombre corto
  created_at timestamptz not null default now()
);
create index if not exists idx_publicaciones_eventos_pieza on public.publicaciones_eventos (pieza_id, created_at);

select public.asegurar_empresa_id();
select public.cerrar_rls();
