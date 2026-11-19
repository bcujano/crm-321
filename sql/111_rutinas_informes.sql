-- 111 · rutinas informes
-- Qué hace y por qué: Byron (2026-11-19): «quiero que todo el sistema y todo lo automatizado se ejecute en mi sistema, no quiero nada
-- que corra aquí en Claude» y «todo debe estar en el o los dashboards». Las rutinas que hacían las tareas programadas de Claude
-- (copiloto diario y semanal, lectura de anuncios, revisión de redes, plan de los lunes, apagado de Black Friday) pasan a crons del CRM.
-- Cada corrida deja su resultado aquí: una fila por rutina y por día (se reescribe si corre dos veces el mismo día), que los dashboards
-- leen para mostrar hoy y compararlo con la semana anterior. Poco peso: una fila diaria por rutina.
-- Plan completo: docs/handoff/infraestructura.md (2026-11-19).

create table if not exists rutinas_informes (
  id uuid primary key default gen_random_uuid(),
  rutina text not null,              -- 'copiloto', 'lectura_anuncios', 'revision_redes', 'plan_semanal', 'apagar_black_friday'
  fecha date not null,               -- día de Ecuador de la corrida
  datos jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists rutinas_informes_rutina_fecha on rutinas_informes (rutina, fecha desc);

-- Interruptores del Panel de Control (solo leen y proponen; no gastan ni envían nada). Si la fila ya existía, no se cambia el encendido.
insert into automatizaciones (clave, nombre, descripcion, activa, config) values
  ('copiloto', 'Copiloto de ejecución',
   'Cada mañana cuenta leads, seguimientos vencidos, ventas, cobros y piezas programadas por marca, arma las tareas del día y guarda la foto para compararla con la semana anterior. Se ve en Panel de Control → Ejecución.',
   true, '{}'::jsonb)
on conflict (clave) do update set nombre = excluded.nombre, descripcion = excluded.descripcion;

-- Cierre obligatorio (multiempresa y seguridad):
select public.asegurar_empresa_id();
-- Una fila por empresa, rutina y día (va después de asegurar_empresa_id, que agrega la columna):
create unique index if not exists rutinas_informes_unica on rutinas_informes (empresa_id, rutina, fecha);
select public.cerrar_rls();
