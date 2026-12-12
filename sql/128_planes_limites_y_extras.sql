-- 128 · límites de los planes y extras por herramienta
-- Byron, 2026-12-12: Free hasta 5 leads · Básico 2 usuarios · los planes Básico y Pro pueden activar HERRAMIENTAS sueltas por mes
-- (según el valor de cada una, de $3 a $35). Leyenda y Empresas se describen con lo que de verdad incluyen.
-- Se puede correr más de una vez.

-- Límites
update public.planes_saas set leads_max = 5 where codigo = 'FREE';
update public.planes_saas set usuarios_max = 2 where codigo = 'BASICO';
update public.planes_saas set caracteristicas = replace(replace(caracteristicas::text, 'Hasta 25 leads', 'Hasta 5 leads'), '25 leads', '5 leads')::jsonb where codigo = 'FREE';
update public.planes_saas set caracteristicas = replace(caracteristicas::text, 'Hasta 5 usuarios', 'Hasta 2 usuarios')::jsonb where codigo = 'BASICO';

-- Leyenda: lo que incluye (las fábricas corren en la nube con las APIs propias de cada empresa; el agente de WhatsApp es un extra con instalación)
update public.planes_saas set caracteristicas = '["Todo lo del Pro","Super Agente: el gerente general IA que ve toda tu empresa","Agente de redes: responde comentarios y mensajes con IA, a centavos","Fábrica de reels y carruseles en la nube, con tus APIs","Gerente de Publicidad: tus anuncios de Meta desde el sistema (con tu propio acceso a Meta)","Municipio de Quito: predio, lotes, valor del suelo y factibilidad","Agente de WhatsApp: se agrega con una instalación única de $120","1 semana de ajustes y personalización incluida","Hasta 25 usuarios"]'::jsonb where codigo = 'LEYENDA';

-- Empresas: el sistema propio, con todo lo que corre en local
update public.planes_saas set caracteristicas = '["Todo lo de Leyenda, en una instalación solo tuya","Tu marca, tu dominio y tu base de datos aparte","Fábricas de reels y carruseles en tu propia PC: costo de centavos, casi cero","Academy, fábrica de cursos, ebooks y PDF por nivel","Clipping, yapping y cerebro de marca","Agente de WhatsApp con tu número y llamadas con IA incluidos","Integraciones y personalización a la medida de tu proceso","Soporte y actualizaciones con contrato · usuarios sin tope"]'::jsonb where codigo = 'EMPRESAS';

-- Extras por herramienta
create table if not exists public.extras_saas (
  codigo text primary key,
  nombre text not null,
  descripcion text not null default '',
  modulo text not null,                              -- módulo al que pertenece: mercado | operacion | municipio
  rutas text[] not null default '{}',                -- pantallas y APIs que abre
  precio_mensual numeric(10, 2) not null check (precio_mensual > 0 and precio_mensual <= 35),
  publicado boolean not null default true,
  orden int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.empresa_extras (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id),
  extra_codigo text not null references public.extras_saas (codigo),
  estado text not null default 'pendiente' check (estado in ('pendiente', 'activo', 'vencido', 'cancelado')),
  precio numeric(10, 2) not null check (precio > 0),   -- precio congelado al contratar
  forma text not null check (forma in ('payphone', 'transferencia')),
  proximo_cobro date,                                  -- hasta cuándo está pagado
  cancelar_al_final boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists empresa_extras_uno_vivo_idx on public.empresa_extras (empresa_id, extra_codigo) where estado <> 'cancelado';
create index if not exists empresa_extras_cobro_idx on public.empresa_extras (proximo_cobro) where estado = 'activo';

insert into public.extras_saas (codigo, nombre, descripcion, modulo, rutas, precio_mensual, orden) values
('ACM', 'Estudio de mercado (ACM)', 'Comparables y estudio de mercado listo para mostrar a tu cliente.', 'mercado', '{/mercado/acm,/api/mercado,/api/cruce,/api/index-mercado,/api/noticias,/api/inversion,/api/simulador,/api/avaluo}', 5, 10),
('NOTICIAS', 'Noticias del sector', 'Las noticias que importan a tu negocio, resumidas.', 'mercado', '{/noticias,/api/noticias}', 3, 20),
('INDEX', 'Index de mercado', 'Series de mercado con su fuente y su fecha.', 'mercado', '{/mercado/index,/api/index-mercado,/api/mercado}', 5, 30),
('CRUCE', 'Cruce de datos', 'Cruza el mercado con tus propios datos.', 'mercado', '{/cruce,/api/cruce,/api/mercado,/api/index-mercado}', 8, 40),
('SIMULADOR', 'Simulador de rentabilidad', 'Simula la rentabilidad de un proyecto antes de comprometerte.', 'mercado', '{/mercado/simulador,/api/simulador,/api/mercado,/api/index-mercado}', 8, 50),
('INVERSION', 'Evaluación de inversión', 'Retorno, plazos y escenarios con números claros.', 'mercado', '{/mercado/inversion,/inversion,/api/inversion,/api/mercado,/api/index-mercado}', 8, 60),
('AVALUOS', 'Avalúos', 'Avalúos con comparables, lectura de fotos y sustento.', 'mercado', '{/mercado/avaluo,/api/avaluo,/api/mercado,/api/cruce}', 12, 70),
('CATALOGO', 'Catálogo de productos y servicios', 'Tus productos y servicios con sus precios en un solo lugar.', 'operacion', '{/catalogo-321,/api/catalogo}', 4, 80),
('PROPIEDADES', 'Propiedades e inventario', 'Tu inventario con ficha, fotos y precio.', 'operacion', '{/properties,/api/properties}', 6, 90),
('AIRBNB', 'Administración de Airbnb', 'Reservas, ingresos y tareas de las propiedades que administras.', 'operacion', '{/admin-airbnb,/api/admin-airbnb}', 15, 100),
('OBRAS', 'Obras', 'Avance, presupuesto y pagos de cada obra.', 'operacion', '{/obras,/api/obras,/api/roi-units}', 15, 110),
('PREDIO', 'Consulta de predio (Quito)', '«¿Qué puedo hacer en este lote?» con los datos abiertos del Municipio de Quito.', 'municipio', '{/municipio/predio,/api/municipio}', 15, 120),
('SUELO', 'Valor del suelo (Quito)', 'El mapa de valores del suelo con la variación entre bienios.', 'municipio', '{/municipio/suelo,/api/municipio}', 10, 130),
('LOTES', 'Oportunidades de lotes (Quito)', 'Buscador sobre el catastro municipal: captación para corredores y desarrolladores.', 'municipio', '{/municipio/lotes,/api/municipio}', 25, 140),
('FACTIBILIDAD', 'Factibilidad de proyecto (Quito)', '¿Este lote aguanta un proyecto y con cuánto margen?', 'municipio', '{/municipio/factibilidad,/api/municipio,/api/factibilidad}', 35, 150)
on conflict (codigo) do nothing;

-- Multiempresa y llave pública cerrada (reglas del proyecto)
select public.asegurar_empresa_id();
select public.cerrar_rls();
