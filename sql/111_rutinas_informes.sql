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

-- Lectura diaria de la pauta: cuentas a leer además de las que usa el CRM (321 / Le Paysage, Byron Cujano, AiUDA) y las reglas de las
-- Incluye «321 Arquitectura» (6202275859821282), que ADS usa para Black Friday mientras Le Paysage siga sin pagar.
-- propuestas (techo diario aprobado por Byron, gasto sin conversación para proponer apagar, factor de costo frente al mejor anuncio).
-- Se cambian aquí, sin tocar código. Solo lee y propone: no pausa ni enciende nada en Meta.
insert into automatizaciones (clave, nombre, descripcion, activa, config) values
  ('lectura_anuncios', 'Lectura diaria de anuncios',
   'Cada mañana lee en Meta el gasto, las conversaciones y el estado de cada anuncio (ayer y 7 días), lo cruza con los leads que llegaron por anuncio y propone qué apagar o revisar. No cambia nada en Meta. Se ve en Marketing → Publicidad → Lectura diaria.',
   true, '{"cuentas": ["6202275859821282", "459024445362530", "439553886834260", "146375004761568"], "reglas": {"techo_diario": 6, "gasto_sin_conversacion": 3, "factor_costo": 2, "minimo_conversaciones": 10}}'::jsonb)
on conflict (clave) do update set nombre = excluded.nombre, descripcion = excluded.descripcion;

-- Apagado programado de la campaña de temporada (Byron: el 28-nov 00:00 de Ecuador se apaga todo lo de Black Friday de cargotectura,
-- «se borra, y nada de promos ni nada»). Cancela piezas no publicadas, vence creativos de la Biblioteca y pausa en Meta las campañas
-- activas cuyo nombre coincide con el patrón. Para otra temporada se cambia esta configuración, no el código.
insert into automatizaciones (clave, nombre, descripcion, activa, config) values
  ('apagar_campana', 'Apagado de campaña de temporada',
   'A la hora de fin cancela las piezas de la campaña que no salieron, marca vencidos sus creativos y pausa en Meta las campañas con ese nombre. Lo que Instagram no deja hacer por la API queda en una lista en Panel de Control → Ejecución.',
   true, '{"campana": "black-friday-2026", "nombre": "Black Friday de cargotectura", "fin": "2026-11-28T00:00:00-05:00", "patron_meta": "black.{0,3}friday"}'::jsonb)
on conflict (clave) do update set nombre = excluded.nombre, descripcion = excluded.descripcion, config = excluded.config;

-- Revisión de las respuestas del agente de redes (3 veces al día; los lunes, el informe de la semana por marca).
insert into automatizaciones (clave, nombre, descripcion, activa, config) values
  ('revision_redes', 'Revisión de respuestas en redes',
   'Tres veces al día califica cada respuesta del agente de comentarios y mensajes (error por reglas fijas; floja o buena con una IA chica) y los lunes arma el informe de la semana por marca. No envía ni cambia nada. Se ve en Marketing → Respuestas en redes.',
   true, '{}'::jsonb)
on conflict (clave) do update set nombre = excluded.nombre, descripcion = excluded.descripcion;

-- Radar: cuentas nuevas por la web (una marca por día, USA primero). Gasta unos $3 a $5 al mes en búsqueda web: nace APAGADA; Byron la enciende.
insert into automatizaciones (clave, nombre, descripcion, activa, config) values
  ('radar_explorar', 'Radar: buscar cuentas nuevas en la web',
   'Cada día toma una marca y busca en internet cuentas de Instagram de sus pilares (Estados Unidos primero, luego México, Colombia, España y Ecuador). Las que encuentra entran a la cola del Radar y se validan con Meta: solo quedan sugeridas las que tienen virales comprobados. Gasta unos $3 a $5 al mes.',
   false, '{}'::jsonb)
on conflict (clave) do update set nombre = excluded.nombre, descripcion = excluded.descripcion;

-- Cierre obligatorio (multiempresa y seguridad):
select public.asegurar_empresa_id();
-- Una fila por empresa, rutina y día (va después de asegurar_empresa_id, que agrega la columna):
create unique index if not exists rutinas_informes_unica on rutinas_informes (empresa_id, rutina, fecha);
select public.cerrar_rls();
