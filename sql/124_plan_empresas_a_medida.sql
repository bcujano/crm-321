-- 124 · plan «Empresas» (sistema propio a la medida) y ajustes del plan Leyenda
-- Byron, 2026-12-11: «agrega ese plan Empresas para quienes quieran y puedan pagar el sistema completo propio, desde $2.500 de instalación y
-- desde $150 de cuota mensual». Y: «el plan Leyenda incluye 1 semana de ajustes y personalización; ese nivel debe poder configurar todo desde su mismo sistema».
-- Empresas NO se compra en autoservicio: la landing lo muestra con su precio y lleva a hablar con el equipo (a_medida = true). Se puede correr más de una vez.

alter table public.planes_saas add column if not exists a_medida boolean not null default false;

insert into public.planes_saas (codigo, nombre, descripcion, caracteristicas, precio_mensual, precio_anual, cuota_inicial, usuarios_max, leads_max, modulos, publicado, proximamente, es_demo, a_medida, orden)
values (
  'EMPRESAS', 'Empresas', 'Tu propio sistema completo, con tu marca y tu base de datos aparte.',
  '["Todo lo de Leyenda, en una instalación solo tuya","Tu marca, tu dominio y tu base de datos aparte","WhatsApp, llamadas con IA e integraciones propias","Personalización a la medida de tu proceso","Soporte y actualizaciones con contrato","Usuarios sin tope"]'::jsonb,
  150, null, 2500, null, null, '{ventas,mercado,operacion,marketing,municipio,agente}', false, false, false, true, 40
)
on conflict (codigo) do update set
  descripcion = excluded.descripcion, caracteristicas = excluded.caracteristicas, precio_mensual = excluded.precio_mensual,
  cuota_inicial = excluded.cuota_inicial, modulos = excluded.modulos, a_medida = true, orden = excluded.orden;

-- Leyenda: la semana de personalización y la configuración propia entran en lo que incluye.
update public.planes_saas set
  caracteristicas = '["Todo lo del Pro","Super Agente: el gerente general IA que ve toda tu empresa","Gerentes IA de Marketing y Publicidad","Marketing: fábrica de contenido, radar de referentes y medidor de viralidad","Municipio de Quito: predios, lotes, suelo y factibilidad","Agente de WhatsApp que atiende y califica 24/7","1 semana de ajustes y personalización incluida","Configuras todo desde tu propio sistema","Hasta 25 usuarios"]'::jsonb
where codigo = 'LEYENDA';
