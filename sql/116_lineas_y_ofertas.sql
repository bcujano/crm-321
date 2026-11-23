-- 116 · lineas y ofertas
-- Qué hace y por qué: «Líneas y ofertas», la matriz única de la fábrica (dirección general 2026-11-22 (3), Byron: «necesito esas tablas/
-- matrices de lo que establecemos como líneas y contenido en mi sistema… que pueda editar para agregar o eliminar líneas, ofertas, etc., y
-- con eso trabaja la fábrica»). Marketing → Líneas y ofertas:
--   · marketing_lineas: las líneas de negocio de cada marca (público, peso %, encuesta de historias, estado). `clave` es la misma que usan
--     las piezas en parametros.linea_negocio (aportantes, captacion, kit…), así lo ya hecho sigue contando en su línea.
--   · marketing_recursos.linea_id: cada oferta (palabra, regalo, privado, preguntas, producto) cuelga de su línea.
--   · marketing_mezcla: la mezcla de intenciones de cada marca (captar, guardar, conversar, compartir, seguir), en %.
-- Las líneas que ya corrían en la producción entran «activa»; las demás y la mezcla entran como «propuesta» (Byron las aprueba en pantalla).

create table if not exists public.marketing_lineas (
  id uuid primary key default gen_random_uuid(),
  marca_id text not null,                   -- id de la ficha de marca (estudio_biblioteca, tipo «marca»)
  clave text not null check (clave ~ '^[a-z0-9-]{2,40}$'),
  nombre text not null,
  publico text,
  peso numeric(5, 2) not null default 0 check (peso >= 0 and peso <= 100),
  encuesta text,                            -- la encuesta de las historias de esta línea
  estado text not null default 'propuesta' check (estado in ('propuesta', 'activa', 'archivada')),
  nota text,
  orden int not null default 100,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);

create table if not exists public.marketing_mezcla (
  id uuid primary key default gen_random_uuid(),
  marca_id text not null,
  captar numeric(5, 2) not null default 0,
  guardar numeric(5, 2) not null default 0,
  conversar numeric(5, 2) not null default 0,
  compartir numeric(5, 2) not null default 0,
  seguir numeric(5, 2) not null default 0,
  estado text not null default 'propuesta' check (estado in ('propuesta', 'aprobada')),
  nota text,
  actualizado_en timestamptz not null default now()
);

alter table public.marketing_recursos add column if not exists linea_id uuid references public.marketing_lineas(id) on delete set null;

select public.asegurar_empresa_id();
create unique index if not exists marketing_lineas_clave_unica on public.marketing_lineas (empresa_id, marca_id, clave);
create unique index if not exists marketing_mezcla_marca_unica on public.marketing_mezcla (empresa_id, marca_id);
create index if not exists marketing_recursos_linea on public.marketing_recursos (linea_id);

-- La matriz de dirección general (2026-11-22 (3)). 321 = 408e9218…, Byron = a08afc6b…, AiUDA = 434a1df5….
insert into public.marketing_lineas (marca_id, clave, nombre, publico, peso, encuesta, estado, orden)
select * from (values
  ('408e9218-163c-4845-9b30-d9fbf337d841', 'cargotectura', 'Cargotectura de lujo', 'Dueños de terreno, ecuatorianos que viven afuera e inversionistas de playa', 30, '«¿Tienes terreno?» → SÍ · AÚN NO · BUSCO.', 'activa', 10),
  ('408e9218-163c-4845-9b30-d9fbf337d841', 'aportantes', 'Aportantes de terreno', 'Dueños de un terreno parado en Quito y los valles', 20, '«¿Tienes un terreno sin usar en Quito o los valles?» → SÍ · NO · ES DE MI FAMILIA.', 'activa', 20),
  ('408e9218-163c-4845-9b30-d9fbf337d841', 'inversionistas', 'Inversionistas', 'Personas con capital que buscan rendimiento', 15, '«¿Invertirías en un proyecto inmobiliario?» → SÍ · TAL VEZ · YA INVIERTO.', 'propuesta', 30),
  ('408e9218-163c-4845-9b30-d9fbf337d841', 'captacion', 'Captación de propiedades', 'Quien quiere vender o arrendar su propiedad', 15, '«¿Tienes una propiedad para vender o arrendar?» → VENDER · ARRENDAR · NO.', 'activa', 40),
  ('408e9218-163c-4845-9b30-d9fbf337d841', 'administracion', 'Administración y Airbnb', 'Dueños de un departamento vacío o mal arrendado', 10, '«¿Tu departamento está vacío o mal arrendado?» → VACÍO · ARRENDADO · NO TENGO.', 'propuesta', 50),
  ('408e9218-163c-4845-9b30-d9fbf337d841', 'construccion', 'Construcción y servicios', 'Quien va a construir o remodelar', 10, '«¿Vas a construir o remodelar este año?» → CONSTRUIR · REMODELAR · AÚN NO.', 'propuesta', 60),
  ('a08afc6b-f987-4275-9bf5-1e837824a2db', 'sistemas', 'Sistemas IA para constructoras e inmobiliarias', 'Dueños de constructora o inmobiliaria', 40, '«¿Tu constructora ya usa IA?» → NADA · CHATGPT · MÁS.', 'activa', 10),
  ('a08afc6b-f987-4275-9bf5-1e837824a2db', 'desarrollo', 'Desarrollo inmobiliario', 'Quien quiere empezar o crecer como desarrollador', 35, '«¿Ya desarrollaste tu primer proyecto?» → SÍ · EN CAMINO · QUIERO EMPEZAR.', 'activa', 20),
  ('a08afc6b-f987-4275-9bf5-1e837824a2db', 'socios', 'Socios de proyecto', 'Inversionistas que buscan un desarrollador', 25, '«¿Pondrías tu dinero en el proyecto de otro?» → SÍ · DEPENDE · NO.', 'activa', 30),
  ('434a1df5-96c0-4a5d-9203-6606fbf8557f', 'kit', 'Kit de reels', 'Corredores inmobiliarios', 35, '«¿Eres corredor inmobiliario?» → SÍ · NO · EMPEZANDO.', 'activa', 10),
  ('434a1df5-96c0-4a5d-9203-6606fbf8557f', 'sistemas', 'Sistemas IA a medida', 'Dueños de negocio (no inmobiliario)', 30, '«¿Ya usas IA en tu negocio?» → NADA · CHATGPT · MÁS.', 'activa', 20),
  ('434a1df5-96c0-4a5d-9203-6606fbf8557f', 'academy', 'Academy', 'Personas en nivel básico de IA', 20, '«¿Tu WhatsApp ya responde solo?» → SÍ · NO · QUIERO.', 'activa', 30),
  ('434a1df5-96c0-4a5d-9203-6606fbf8557f', 'ebooks', 'Ebooks', 'Personas que aprenden solas', 15, '«¿Cómo aprendes mejor?» → LEYENDO · VIDEOS · LAS DOS.', 'activa', 40)
) as v(marca_id, clave, nombre, publico, peso, encuesta, estado, orden)
where not exists (select 1 from public.marketing_lineas l where l.marca_id = v.marca_id and l.clave = v.clave);

-- Mezcla de intenciones (Plan estratégico 38368a66), propuesta hasta el «dale» de Byron
insert into public.marketing_mezcla (marca_id, captar, guardar, conversar, compartir, seguir, nota)
select * from (values
  ('408e9218-163c-4845-9b30-d9fbf337d841', 25, 35, 25, 10, 5, 'Propuesta de Plan estratégico (38368a66)'),
  ('a08afc6b-f987-4275-9bf5-1e837824a2db', 35, 15, 20, 5, 25, 'Propuesta de Plan estratégico (38368a66)'),
  ('434a1df5-96c0-4a5d-9203-6606fbf8557f', 45, 20, 20, 5, 10, 'Propuesta de Plan estratégico (38368a66)')
) as v(marca_id, captar, guardar, conversar, compartir, seguir, nota)
where not exists (select 1 from public.marketing_mezcla x where x.marca_id = v.marca_id);

-- Cierre obligatorio (multiempresa y seguridad):
select public.asegurar_empresa_id();
select public.cerrar_rls();
