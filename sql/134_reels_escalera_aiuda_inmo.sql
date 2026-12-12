-- 134 · reels escalera aiuda inmo
-- Qué hace y por qué: la escalera del kit de reels de aiuda. INMO (Byron, 2026-12-12: «la escalera de precios me gusta… vamos con todo»).
-- Tres compras sueltas nuevas que se piden y se pagan desde la página /reels-inmobiliarios (PayPhone o transferencia):
--   REELS_PACK_PROPIEDAD $120 (5 reels hechos para ti) · REELS_PLAN_10 $297 (10 reels al mes) · ESTILO_PROPIO $149.
-- Son encargos: se cobra, se abre el pedido con sus datos y se produce y entrega desde Mi página → Compras (lib/pagina/pedidos.ts).
-- El kit ($25) ya existe (sql/115): aquí también se actualizan sus textos al nivel nuevo. NO aplicado todavía: Byron/dirección lo pega en Supabase
-- (on conflict do nothing: se puede pegar sin riesgo). Mientras no esté pegado, la página /reels-inmobiliarios no muestra esas tres tarjetas.

insert into public.catalogo_aiuda
  (codigo, tipo, categoria, nombre_es, nombre_en, descripcion_es, descripcion_en, caracteristicas_es, caracteristicas_en, resuelve, incluye,
   precio_setup, precio_mensual, costo_setup, costo_mensual, precio_unitario, unidad_es, unidad_en, usuarios_incluidos, semanas, estado, marca,
   visible_pagina, activo, orden)
values
('REELS_PACK_PROPIEDAD', 'suelto', 'marketing', 'Reels de tu propiedad · pack de 5', 'Your listing reels · pack of 5',
 'Te hacemos 5 reels animados de tus propiedades: tú nos das los datos y las fotos, nosotros hacemos el guion, la voz, la animación, la música y los subtítulos. Los recibes en 7 días hábiles, listos para publicar.',
 'We make 5 animated reels of your listings: you give us the data and photos, we do the script, voice, animation, music and captions. Delivered in 7 business days, ready to post.',
 array['5 reels verticales 1080 × 1920 con voz, música y subtítulos', 'Guion con gancho y datos tuyos, sin cifras inventadas', 'Estilo a elegir entre 4 o el tuyo', 'Texto para publicar con hashtags', 'Entrega en 7 días hábiles']::text[],
 array['5 vertical 1080 × 1920 reels with voice, music and captions', 'Hooked script from your data, no invented figures', 'Pick from 4 styles or yours', 'Caption text with hashtags', 'Delivered in 7 business days']::text[],
 '{}'::text[], '{}', 0, 0, 0, 0, 120, 'pack', 'pack', 0, 0, 'listo', 'AiUDA', true, true, 606),
('REELS_PLAN_10', 'suelto', 'marketing', 'Plan mensual · 10 reels al mes', 'Monthly plan · 10 reels a month',
 'Un mes de reels hechos para ti: 10 reels animados de tus propiedades, con tu marca y tus estilos, entregados en tandas. Pagas el mes y renuevas cuando quieras.',
 'A month of reels made for you: 10 animated reels of your listings with your brand and styles, delivered in batches. Pay the month and renew whenever you want.',
 array['10 reels verticales con voz, música y subtítulos', 'Tu marca, tus colores y tu voz', 'Entregas semanales', 'Texto para publicar con hashtags', 'Un solo pago por mes, sin contrato']::text[],
 array['10 vertical reels with voice, music and captions', 'Your brand, colors and voice', 'Weekly batches', 'Caption text with hashtags', 'One payment per month, no contract']::text[],
 '{}'::text[], '{}', 0, 0, 0, 0, 297, 'mes', 'mes', 0, 0, 'listo', 'AiUDA', true, true, 607),
('ESTILO_PROPIO', 'suelto', 'marketing', 'Tu propio estilo de reels', 'Your own reel style',
 'Dinos qué reel te gusta y te creamos un estilo propio para tus reels: su ritmo, su forma de comunicar y su look, sin copiar dibujos ni marcas de nadie. Incluye un reel de muestra con tu propiedad.',
 'Tell us which reel you like and we create your own style: its pace, way of communicating and look, without copying anyone''s drawings or brands. Includes a sample reel of your listing.',
 array['Un estilo propio con su guía (ESTILO.md) listo para el kit', 'Un reel de muestra de tu propiedad en ese estilo', 'Esencia tomada de tu referencia, sin copiar dibujos ni marcas', 'Entrega en 7 días hábiles']::text[],
 array['Your own style with its guide (ESTILO.md) ready for the kit', 'A sample reel of your listing in that style', 'Essence taken from your reference, without copying drawings or brands', 'Delivered in 7 business days']::text[],
 '{}'::text[], '{}', 0, 0, 0, 0, 149, 'estilo', 'estilo', 0, 0, 'listo', 'AiUDA', true, true, 608)
on conflict (codigo) do nothing;

update public.catalogo_aiuda set
  descripcion_es = 'Haz tú mismo reels de tus propiedades al nivel de una fábrica: solo motion graphics, con tus fotos como base, voz natural de Gemini, música, efectos y subtítulos sincronizados. Tu Claude (Opus) escribe el guion y anima cada plano. Eliges una versión: el armador en tu navegador conectado a tu plan de Claude, o la carpeta para tu agente de IA (Claude Code, Codex).',
  descripcion_en = 'Make your own listing reels at factory level: motion graphics only, with your photos as the base, natural Gemini voice, music, effects and synced captions. Your Claude (Opus) writes the script and animates every shot. Pick one version: the browser studio connected to your Claude plan, or the folder for your AI agent (Claude Code, Codex).',
  caracteristicas_es = array['Solo motion graphics con HyperFrames, con tus fotos y videos como base', 'Voz natural de Gemini con tu llave, música y efectos que encajan con los cortes', 'Subtítulos sincronizados palabra por palabra', '4 estilos y la guía para crear el tuyo', 'Una versión a elegir, definitiva · licencia de uso personal']::text[],
  caracteristicas_en = array['Motion graphics only (HyperFrames), with your photos and videos as the base', 'Natural Gemini voice with your key, music and effects that match the cuts', 'Word-by-word synced captions', '4 styles and the guide to create your own', 'One version to pick, final · personal-use license']::text[]
where codigo = 'KIT_REELS_INMO';

-- Cierre obligatorio (multiempresa y seguridad):
select public.asegurar_empresa_id();
select public.cerrar_rls();
