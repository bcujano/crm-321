-- 140 · reels: tres opciones (Byron, 2026-12-30, capturas rayadas)
-- Reel personalizado $20 · Kit $25 · Plan mensual de 20 reels al mismo precio. Fábrica completa: $500 de instalación + $150 al mes.
-- El pack de 5 se oculta (no se borra). Se puede pegar más de una vez.

update public.catalogo_aiuda set precio_unitario = 20, nombre_es = 'Un reel personalizado', nombre_en = 'One custom reel'
where codigo = 'REELS_SUELTO';

update public.catalogo_aiuda set
  nombre_es = 'Plan mensual · 20 reels al mes', nombre_en = 'Monthly plan · 20 reels a month',
  descripcion_es = 'Veinte reels animados al mes hechos para ti, con tu marca y tus estilos, con entregas semanales. Pagas el mes y cancelas cuando quieras.',
  descripcion_en = 'Twenty animated reels a month made for you with your brand and styles, delivered weekly. Pay monthly, cancel anytime.',
  caracteristicas_es = array['20 reels verticales al mes con voz, música y subtítulos', 'Entregas semanales', 'Tu marca, tus colores y tu voz', 'Calendario de ideas y texto para publicar', 'El Kit incluido']::text[],
  caracteristicas_en = array['20 vertical reels a month with voice, music and captions', 'Weekly deliveries', 'Your brand, colors and voice', 'Idea calendar and caption text', 'Kit included']::text[]
where codigo = 'REELS_PLAN_10';

update public.catalogo_aiuda set visible_pagina = false where codigo = 'REELS_PACK_PROPIEDAD';

insert into public.catalogo_aiuda
  (codigo, tipo, categoria, nombre_es, nombre_en, descripcion_es, descripcion_en, caracteristicas_es, caracteristicas_en, resuelve, incluye,
   precio_setup, precio_mensual, costo_setup, costo_mensual, precio_unitario, unidad_es, unidad_en, usuarios_incluidos, semanas, estado, marca,
   visible_pagina, activo, orden)
values
('REELS_FABRICA', 'servicio', 'marketing', 'Fábrica completa de reels', 'Full reel factory',
 'Reels todos los días con tus estilos, tus cuentas y publicación automática. Usa tu propio plan de Claude.',
 'Daily reels with your styles, your accounts and automatic publishing. Uses your own Claude plan.',
 '{}'::text[], '{}'::text[], '{}'::text[], '{}', 500, 150, 0, 0, null, 'mes', 'month', 0, 0, 'listo', 'AiUDA', false, true, 609)
on conflict (codigo) do update set precio_setup = 500, precio_mensual = 150;

-- Cierre obligatorio (multiempresa y seguridad):
select public.asegurar_empresa_id();
select public.cerrar_rls();
