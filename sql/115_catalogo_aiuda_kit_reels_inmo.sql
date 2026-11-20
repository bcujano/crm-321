-- 115 · catalogo aiuda kit reels inmo
-- Qué hace y por qué: encargo de dirección general (Byron, 2026-11-19): «Reels hechos con IA para inmobiliarias… $25». Compra suelta de
-- AiUDA con dos versiones (A: armador en la computadora + instrucciones para la IA del cliente; B: skill para Claude Code). La persona
-- elige UNA después de pagar y no la cambia (lib/kit-reels, docs/handoff/comercial.md). El precio vive solo aquí (precio_unitario).
-- Entra con visible_pagina = false: no aparece en la página hasta el «dale» de Byron (Mi página → Precios → mostrar en la página).
-- Ya aplicado con la llave de servicio el 2026-11-19 y actualizado ese día con los textos de motion graphics (on conflict do nothing: se puede pegar sin riesgo).

insert into public.catalogo_aiuda
  (codigo, tipo, categoria, nombre_es, nombre_en, descripcion_es, descripcion_en, caracteristicas_es, caracteristicas_en, resuelve, incluye,
   precio_setup, precio_mensual, costo_setup, costo_mensual, precio_unitario, unidad_es, unidad_en, usuarios_incluidos, semanas, estado, marca,
   visible_pagina, activo, orden)
values
('KIT_REELS_INMO', 'suelto', 'marketing', 'Kit Reels Inmo IA', 'Real estate AI reels kit',
 'Haz tú mismo reels de tus propiedades con motion graphics: plano animado, recorrido, cifras o comparativa, con voz y subtítulos. Tu IA investiga la zona y escribe el guion con gancho. Eliges una versión: en tu computadora con doble clic, o skill para Claude Code con HyperFrames.',
 'Make motion-graphics reels of your listings yourself: animated floor plan, walkthrough, figures or comparison, with voice and subtitles. Your AI researches the area and writes the hooked script. Pick one version: on your computer with a double click, or a Claude Code skill with HyperFrames.',
 array['Motion graphics: plano animado, recorrido, cifras y comparativa', 'Reel vertical 1080 × 1920, texto palabra por palabra y cifras que cuentan', 'Instrucciones para tu ChatGPT o Claude: zona investigada, 3 ganchos y guion', 'Tu voz, o voz gratis en la versión para Claude Code', 'Una versión a elegir, definitiva · licencia de uso personal']::text[],
 array['Motion graphics: animated floor plan, walkthrough, figures and comparison', 'Vertical 1080 × 1920 reel, word-by-word text and counting figures', 'Instructions for your ChatGPT or Claude: researched area, 3 hooks and script', 'Your voice, or a free voice in the Claude Code version', 'One version to choose, final · personal-use license']::text[],
 '{}'::text[], '{}', 0, 0, 0, 0, 25, 'kit', 'kit', 0, 0, 'listo', 'AiUDA', false, true, 605)
on conflict (codigo) do nothing;

-- Cierre obligatorio (multiempresa y seguridad):
select public.asegurar_empresa_id();
select public.cerrar_rls();
