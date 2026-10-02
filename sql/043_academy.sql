-- 043 · ACADEMY (AiUDA Academy): línea de negocio educativa, independiente de 321 INMO.
-- Corre dentro del mismo sistema pero con tablas propias: nada de esto toca `leads`, el pipeline
-- ni las secuencias de INMO. Lo único compartido es `agents` (login) con tres columnas nuevas.
-- Pegar completo en el SQL Editor de Supabase (proyecto crm-321). Es idempotente.

-- ───────── Acceso por sistema ─────────
alter table agents add column if not exists acceso_inmo boolean not null default true;
alter table agents add column if not exists acceso_academy boolean not null default false;
-- 'admin' | 'asesor' | 'facilitador'. El superadmin entra a todo sin necesitar rol de Academy.
alter table agents add column if not exists academy_rol text;
update agents set acceso_academy = true, academy_rol = coalesce(academy_rol, 'admin') where role = 'superadmin';

-- ───────── Configuración de la marca (clave/valor, editable desde el sistema) ─────────
create table if not exists academy_config (
  clave text primary key,
  valor jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
insert into academy_config (clave, valor) values
  ('marca', '{"nombre":"AiUDA Academy","whatsapp":"593963970078","color_primario":"#0f172a","color_acento":"#e8501c","logo_url":"/academy/marca/logo-oscuro.png","logo_blanco_url":"/academy/marca/logo-blanco.png","correo":"","privacidad_url":"","terminos_url":""}')
on conflict (clave) do nothing;

-- ───────── Cursos ─────────
create table if not exists academy_cursos (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  titulo text not null,
  tema text,
  -- borrador → revision → publicado → cerrado | archivado
  estado text not null default 'borrador' check (estado in ('borrador','revision','publicado','cerrado','archivado')),
  estilo text not null default 'tecnologico',
  -- parámetros del curso
  duracion_horas numeric,
  sesiones integer,
  modalidad text not null default 'presencial',
  lugar text,
  cupo integer,
  nivel text,
  perfil_asistente text,
  objetivo text,
  -- quién dicta: 'aiuda' | '321' | 'otro'
  dicta_marca text not null default 'aiuda',
  dicta_nombre text,
  facilitador_ids uuid[] not null default '{}',
  auspiciantes jsonb not null default '[]'::jsonb,   -- [{nombre, logo_url}]
  -- contenido generado y editable
  malla jsonb not null default '[]'::jsonb,           -- [{titulo, horas, objetivos[], temas[], practica}]
  contenido jsonb not null default '{}'::jsonb,       -- guion de sesiones, ejercicios, materiales
  landing jsonb not null default '{}'::jsonb,         -- hero, para_quien, aprenderas, faq, testimonios, colores, imagen...
  wizard jsonb,                                       -- preguntas propias del curso (si es null usa las de la marca)
  anuncio jsonb not null default '{}'::jsonb,         -- textos sugeridos para Meta
  wa_mensaje text,
  token_vista_previa text not null default substr(replace(gen_random_uuid()::text, '-', ''), 1, 24),
  publicado_at timestamptz,
  created_by uuid references agents(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists academy_cursos_estado_idx on academy_cursos(estado);

-- Fechas de dictado (un curso puede tener varias convocatorias)
create table if not exists academy_fechas (
  id uuid primary key default gen_random_uuid(),
  curso_id uuid not null references academy_cursos(id) on delete cascade,
  inicio timestamptz not null,
  fin timestamptz,
  lugar text,
  cupo integer,                                       -- si es null usa el del curso
  created_at timestamptz not null default now()
);
create index if not exists academy_fechas_curso_idx on academy_fechas(curso_id, inicio);

-- Etapas de precio: preventa, lanzamiento, normal… cada una con su ventana y su link de pago.
create table if not exists academy_precios (
  id uuid primary key default gen_random_uuid(),
  curso_id uuid not null references academy_cursos(id) on delete cascade,
  nombre text not null,
  orden integer not null default 0,
  precio numeric(10,2) not null,
  precio_lista numeric(10,2),                         -- precio normal, para mostrarlo tachado
  iva_pct numeric(5,2) not null default 0,            -- 0 = el precio ya es final y sin IVA aparte
  desde timestamptz,
  hasta timestamptz,
  cupo_etapa integer,                                 -- opcional: la etapa se cierra al venderse N
  link_pago text,                                     -- link fijo de PayPhone de esta etapa (respaldo manual)
  activo boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists academy_precios_curso_idx on academy_precios(curso_id, orden);

-- ───────── Personas ─────────
create table if not exists academy_leads (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  telefono text not null,
  email text,
  empresa text,
  curso_id uuid references academy_cursos(id) on delete set null,
  -- inscrito → contactado → pagado → asistio → consultoria → sistema_ia | perdido
  etapa text not null default 'inscrito' check (etapa in ('inscrito','contactado','pagado','asistio','consultoria','sistema_ia','perdido')),
  temperatura text not null default 'tibio' check (temperatura in ('frio','tibio','caliente')),
  lista_espera boolean not null default false,
  fuente text,
  utm jsonb not null default '{}'::jsonb,
  fbp text, fbc text,
  anuncio_id text,
  consentimiento boolean not null default false,
  consentimiento_at timestamptz,
  agent_id uuid references agents(id) on delete set null,
  notas text,
  motivo_perdida text,
  ultimo_contacto timestamptz,
  ultimo_inbound_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists academy_leads_tel_curso_uk on academy_leads(telefono, coalesce(curso_id, '00000000-0000-0000-0000-000000000000'::uuid));
create index if not exists academy_leads_etapa_idx on academy_leads(etapa);
create index if not exists academy_leads_curso_idx on academy_leads(curso_id);
create index if not exists academy_leads_agent_idx on academy_leads(agent_id);

create table if not exists academy_actividades (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references academy_leads(id) on delete cascade,
  type text not null,                                 -- mensaje_in | mensaje_out | nota | pago | etapa | sistema | llamada
  description text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists academy_actividades_lead_idx on academy_actividades(lead_id, created_at desc);

create table if not exists academy_diagnosticos (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references academy_leads(id) on delete cascade,
  respuestas jsonb not null default '{}'::jsonb,
  resultado jsonb not null default '{}'::jsonb,       -- cuentas sobre las respuestas, nunca texto inventado
  created_at timestamptz not null default now()
);
create index if not exists academy_diagnosticos_lead_idx on academy_diagnosticos(lead_id);

-- ───────── Inscripciones y pagos ─────────
create table if not exists academy_inscripciones (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references academy_leads(id) on delete cascade,
  curso_id uuid not null references academy_cursos(id) on delete cascade,
  fecha_id uuid references academy_fechas(id) on delete set null,
  precio_id uuid references academy_precios(id) on delete set null,
  monto numeric(10,2),
  estado text not null default 'pendiente' check (estado in ('pendiente','pagada','lista_espera','cancelada','asistio','no_asistio')),
  pagado_at timestamptz,
  forma_pago text,                                    -- payphone | manual
  facturacion jsonb not null default '{}'::jsonb,     -- {nombre, documento, email, direccion}
  factura_numero text,
  asistencia boolean,
  certificado_codigo text unique,
  certificado_at timestamptz,
  created_at timestamptz not null default now(),
  unique (lead_id, curso_id)
);
create index if not exists academy_inscripciones_curso_idx on academy_inscripciones(curso_id, estado);

create table if not exists academy_pagos (
  id uuid primary key default gen_random_uuid(),
  inscripcion_id uuid not null references academy_inscripciones(id) on delete cascade,
  referencia text not null unique,                    -- clientTransactionId (máx. 15)
  monto numeric(10,2) not null,
  estado text not null default 'creado' check (estado in ('creado','pagado','cancelado','por_verificar')),
  link text,
  payphone_id text,
  autorizacion text,
  respuesta jsonb,
  created_at timestamptz not null default now(),
  pagado_at timestamptz
);
create index if not exists academy_pagos_insc_idx on academy_pagos(inscripcion_id);

-- ───────── Seguimientos (los envía el cron de Academy por WhatsApp) ─────────
create table if not exists academy_seguimientos (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references academy_leads(id) on delete cascade,
  curso_id uuid references academy_cursos(id) on delete cascade,
  tipo text not null,                                 -- bienvenida | recordatorio_pago | recordatorio_curso | empuje_cierre | post_curso | manual
  mensaje text not null,
  programado_at timestamptz not null,
  estado text not null default 'pendiente' check (estado in ('pendiente','enviado','fallido','cancelado')),
  enviado_at timestamptz,
  error text,
  created_at timestamptz not null default now()
);
create index if not exists academy_seg_due_idx on academy_seguimientos(estado, programado_at);

-- Secuencias editables (plantillas por tipo y desfase respecto de un evento)
create table if not exists academy_secuencias (
  id uuid primary key default gen_random_uuid(),
  tipo text not null unique,
  evento text not null,                               -- inscripcion | pago | inicio_curso | fin_curso
  desfase_minutos integer not null,                   -- negativo = antes del evento
  mensaje text not null,
  activa boolean not null default true
);
insert into academy_secuencias (tipo, evento, desfase_minutos, mensaje) values
  ('bienvenida', 'inscripcion', 2, 'Hola {nombre} 👋 Soy el asistente de {marca}. Ya quedó registrada tu inscripción a *{curso}*. Si quieres asegurar tu cupo ahora, aquí puedes pagar: {link_pago}. Cualquier duda, respóndeme por aquí.'),
  ('recordatorio_pago', 'inscripcion', 1440, 'Hola {nombre}, ¿pudiste ver lo de *{curso}*? Tu precio actual ({etapa}) termina pronto. Aquí tienes el link: {link_pago}'),
  ('empuje_cierre', 'inscripcion', 4320, 'Hola {nombre}, te escribo por última vez sobre *{curso}*. Si ya no te interesa no pasa nada; si quieres ir, esta es la etapa de precio vigente: {link_pago}'),
  ('pago_confirmado', 'pago', 1, '¡Pago recibido, {nombre}! 🎉 Tu lugar en *{curso}* está confirmado. Te escribiremos con los detalles de fecha y lugar.'),
  ('recordatorio_curso', 'inicio_curso', -1440, 'Hola {nombre}, mañana empieza *{curso}*. Lugar: {lugar}. Hora: {hora}. ¡Te esperamos!'),
  ('post_curso', 'fin_curso', 1440, 'Gracias por participar en *{curso}*, {nombre}. Si quieres aplicar lo aprendido a tu negocio, podemos agendar una consultoría ajustada a tu caso. ¿Te cuento cómo es?')
on conflict (tipo) do nothing;

-- ───────── Seguridad: solo el servidor (service role) lee y escribe. La landing pública pasa por /api/academy/publico/*. ─────────
alter table academy_config enable row level security;
alter table academy_cursos enable row level security;
alter table academy_fechas enable row level security;
alter table academy_precios enable row level security;
alter table academy_leads enable row level security;
alter table academy_actividades enable row level security;
alter table academy_diagnosticos enable row level security;
alter table academy_inscripciones enable row level security;
alter table academy_pagos enable row level security;
alter table academy_seguimientos enable row level security;
alter table academy_secuencias enable row level security;

-- Lista de usuarios con acceso a Academy (para el selector de facilitadores): sin nada sensible.
-- (se consulta desde el servidor; no requiere vista)
