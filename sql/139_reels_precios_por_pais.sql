-- 139 · precios de reels por país (aprobado por Byron, 2026-12-29: docs/handoff/competencia-reels-narrativa-y-pagina.md §10)
-- precio_unitario = Ecuador y resto (+ IVA) · precio_usa = Estados Unidos y Canadá (en dólares, sin IVA).
-- Agrega el reel suelto y oculta el estilo propio (no se borra). Se puede pegar más de una vez.

alter table public.catalogo_aiuda add column if not exists precio_usa numeric;

insert into public.catalogo_aiuda
  (codigo, tipo, categoria, nombre_es, nombre_en, descripcion_es, descripcion_en, caracteristicas_es, caracteristicas_en, resuelve, incluye,
   precio_setup, precio_mensual, costo_setup, costo_mensual, precio_unitario, unidad_es, unidad_en, usuarios_incluidos, semanas, estado, marca,
   visible_pagina, activo, orden)
values
('REELS_SUELTO', 'suelto', 'marketing', 'Un reel animado hecho para ti', 'One animated reel made for you',
 'Te hacemos un reel animado: tú nos das los datos y las fotos, nosotros hacemos el guion, la voz, la animación, la música y los subtítulos.',
 'We make one animated reel: you give us the data and photos, we do the script, voice, animation, music and captions.',
 array['1 reel vertical 1080 × 1920 con voz, música y subtítulos', 'Guion con gancho y tus datos, sin cifras inventadas', 'Texto para publicar con hashtags', 'Entrega en 7 días hábiles']::text[],
 array['1 vertical 1080 × 1920 reel with voice, music and captions', 'Hooked script from your data, no invented figures', 'Caption text with hashtags', 'Delivered in 7 business days']::text[],
 '{}'::text[], '{}', 0, 0, 0, 0, 25, 'reel', 'reel', 0, 0, 'listo', 'AiUDA', true, true, 605)
on conflict (codigo) do nothing;

update public.catalogo_aiuda set precio_unitario = 25,  precio_usa = 39  where codigo = 'KIT_REELS_INMO';
update public.catalogo_aiuda set precio_unitario = 25,  precio_usa = 39  where codigo = 'REELS_SUELTO';
update public.catalogo_aiuda set precio_unitario = 99,  precio_usa = 169 where codigo = 'REELS_PACK_PROPIEDAD';
update public.catalogo_aiuda set precio_unitario = 179, precio_usa = 297 where codigo = 'REELS_PLAN_10';
update public.catalogo_aiuda set visible_pagina = false where codigo = 'ESTILO_PROPIO';

-- Cierre obligatorio (multiempresa y seguridad):
select public.asegurar_empresa_id();
select public.cerrar_rls();
