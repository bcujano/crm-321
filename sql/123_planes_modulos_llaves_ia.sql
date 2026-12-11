-- 123 · planes por módulos, plan gratis y llaves de IA propias de cada empresa
-- Byron, 2026-12-10: la línea de suscripciones es más económica porque no es a la medida. Cuatro planes por módulos:
--   FREE    · demo gratis con tope chico (ventas, 25 leads, 1 usuario)                       $0
--   BASICO  · solo ventas                                                                    $19,90
--   PRO     · + mercado + operación                                                          $59,90
--   LEYENDA · + marketing + municipio + agente de WhatsApp (Super Agente y gerentes)        $249,90  (próximamente)
-- Todos los planes usan SUS PROPIAS llaves de IA (OpenAI, Anthropic, Google, ElevenLabs, Groq…): ninguno consume las de la plataforma.
-- LEYENDA queda «próximamente»: sus módulos (marketing, municipio, agente) todavía usan llaves de la plataforma y WhatsApp único; no se vende hasta aislarlos.
-- Se puede correr más de una vez. No pisa precios que ya hayas editado en Dirección → Planes.

alter table public.planes_saas add column if not exists modulos text[] not null default '{ventas}';
alter table public.planes_saas add column if not exists proximamente boolean not null default false;
alter table public.planes_saas add column if not exists es_demo boolean not null default false;

-- Un plan gratis cuesta 0: se relajan los checks de precio.
alter table public.planes_saas drop constraint if exists planes_saas_precio_mensual_check;
alter table public.planes_saas add constraint planes_saas_precio_mensual_check check (precio_mensual >= 0);
alter table public.suscripciones drop constraint if exists suscripciones_precio_check;
alter table public.suscripciones add constraint suscripciones_precio_check check (precio >= 0);
alter table public.suscripciones drop constraint if exists suscripciones_forma_check;
alter table public.suscripciones add constraint suscripciones_forma_check check (forma in ('paypal', 'payphone', 'transferencia', 'gratis'));

-- Los cuatro planes. EQUIPO (propuesta de la 122) deja de venderse: se reemplaza por esta escalera.
update public.planes_saas set publicado = false where codigo = 'EQUIPO';

insert into public.planes_saas (codigo, nombre, descripcion, caracteristicas, precio_mensual, precio_anual, cuota_inicial, usuarios_max, leads_max, modulos, publicado, proximamente, es_demo, orden)
values
('FREE', 'Demo gratis', 'Pruébalo sin tarjeta, con un tope chico de uso.',
 '["1 usuario","Hasta 25 leads","Embudo de ventas y agenda","Tu gerente de Ventas IA con tu propia llave","Sin tarjeta, sin vencimiento"]'::jsonb,
 0, null, 0, 1, 25, '{ventas}', true, false, true, 5),
('BASICO', 'Básico', 'El módulo de Ventas completo, para ordenar y cerrar.',
 '["Módulo de Ventas completo","Leads ilimitados con ficha 360°","Embudo, seguimientos y agenda con Google Calendar","Calificación de leads con IA","Gerente de Ventas IA","Hasta 5 usuarios"]'::jsonb,
 19.90, 199, 0, 5, null, '{ventas}', true, false, false, 10),
('PRO', 'Pro', 'Ventas + Mercado + Operación: del lead a la obra.',
 '["Todo lo del Básico","Mercado: ACM, avalúos, simulador, inversión y noticias","Operación: propiedades, obras y administración","Gerentes IA de Inventario, Obras y Analista de Negocio","Hasta 10 usuarios"]'::jsonb,
 59.90, 599, 0, 10, null, '{ventas,mercado,operacion}', true, false, false, 20),
('LEYENDA', 'Leyenda', 'Toda la empresa dirigida por tu Super Agente.',
 '["Todo lo del Pro","Super Agente: el gerente general IA que ve toda tu empresa","Gerentes IA de Marketing y Publicidad","Marketing: contenido, reels, carruseles y anuncios","Municipio de Quito: predios, lotes, suelo y factibilidad","Agente de WhatsApp que atiende y califica 24/7","Hasta 25 usuarios"]'::jsonb,
 249.90, 2499, 0, 25, null, '{ventas,mercado,operacion,marketing,municipio,agente}', false, true, false, 30)
on conflict (codigo) do update set
  nombre = excluded.nombre, descripcion = excluded.descripcion, caracteristicas = excluded.caracteristicas, modulos = excluded.modulos,
  usuarios_max = excluded.usuarios_max, leads_max = excluded.leads_max, proximamente = excluded.proximamente, es_demo = excluded.es_demo, orden = excluded.orden;
-- Básico ya existía con su precio del catálogo ($150): se pone el precio de la escalera nueva solo si nadie lo cambió a mano.
update public.planes_saas set precio_mensual = 19.90, precio_anual = 199, publicado = true where codigo = 'BASICO' and precio_mensual = 150 and precio_anual = 1500;
update public.planes_saas set publicado = true where codigo in ('FREE', 'PRO');

-- Llaves de IA de cada empresa (cifradas por el servidor; nunca se devuelven completas).
create table if not exists public.empresa_llaves_ia (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  proveedor text not null check (proveedor in ('openai', 'anthropic', 'google', 'elevenlabs', 'groq', 'xai')),
  llave_cifrada text not null,
  ultimos4 text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (empresa_id, proveedor)
);
select public.asegurar_empresa_id();
select public.cerrar_rls();
