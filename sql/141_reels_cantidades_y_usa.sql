-- 141 · reels: cantidades a elegir y precios proporcionales en EE. UU. y Canadá (Byron, 2026-12-30)
-- Reel personalizado: 1 por $20 o 5 por $89. Plan mensual: 20 reels por $179 o 60 por $250. Fábrica completa: $500 + $150 al mes.
-- precio_usa = Ecuador × 1,66 (la proporción del plan ya aprobado, 179 → 297). El kit se queda en $39. Se puede pegar más de una vez.

-- La base en vivo no tenía estas categorías de lead: sin ellas no se puede guardar ningún contacto de la línea AiUDA
-- (la solicitud «Comprar la fábrica» responde con error).
alter type public.service_type add value if not exists 'agente_ia';
alter type public.service_type add value if not exists 'crm_ia';

alter table public.catalogo_aiuda add column if not exists precio_usa_setup numeric;
alter table public.catalogo_aiuda add column if not exists precio_usa_mensual numeric;

update public.catalogo_aiuda set precio_usa = 33 where codigo = 'REELS_SUELTO';

update public.catalogo_aiuda set tipo = 'suelto', precio_unitario = 89, precio_usa = 149, visible_pagina = true, activo = true,
  nombre_es = '5 reels personalizados', nombre_en = '5 custom reels'
where codigo = 'REELS_PACK_PROPIEDAD';

update public.catalogo_aiuda set precio_usa = 297 where codigo = 'REELS_PLAN_10';

insert into public.catalogo_aiuda
  (codigo, tipo, categoria, nombre_es, nombre_en, descripcion_es, descripcion_en, caracteristicas_es, caracteristicas_en, resuelve, incluye,
   precio_setup, precio_mensual, costo_setup, costo_mensual, precio_unitario, precio_usa, unidad_es, unidad_en, usuarios_incluidos, semanas, estado, marca,
   visible_pagina, activo, orden)
values
('REELS_PLAN_60', 'suelto', 'marketing', 'Plan mensual · 60 reels al mes', 'Monthly plan · 60 reels a month',
 'Sesenta reels animados al mes hechos para ti, con tu marca y entregas semanales. Pagas el mes y cancelas cuando quieras.',
 'Sixty animated reels a month made for you with your brand, delivered weekly. Pay monthly, cancel anytime.',
 array['60 reels verticales al mes', 'Entregas semanales', 'Tu marca, tus colores y tu voz', 'El Kit incluido']::text[],
 array['60 vertical reels a month', 'Weekly deliveries', 'Your brand, colors and voice', 'Kit included']::text[],
 '{}'::text[], '{}', 0, 0, 0, 0, 250, 415, 'mes', 'month', 0, 0, 'listo', 'AiUDA', true, true, 608)
on conflict (codigo) do update set precio_unitario = 250, precio_usa = 415, visible_pagina = true, activo = true;

update public.catalogo_aiuda set precio_usa_setup = 829, precio_usa_mensual = 249 where codigo = 'REELS_FABRICA';

-- Cierre obligatorio (multiempresa y seguridad):
select public.asegurar_empresa_id();
select public.cerrar_rls();
