-- 083 · Página personal: «Quién soy» con el método (doc 35 §28). Pegar en el SQL Editor de Supabase.
-- Byron, 2026-10-29: «desarrollo proyectos desde la idea hasta la venta y entrega, con inteligencia artificial en cada paso. Así
-- trabajo y así lo enseño». Las diez fases del método vienen de partida en el código (Mi página → Textos → «Tu método»).
update public.pagina_personal set contenido = jsonb_set(contenido, '{es,quien_soy}',
  to_jsonb('Empresario, constructor y corredor de bienes raíces.|Desarrollo proyectos *desde la idea hasta la venta y entrega*, con inteligencia artificial en cada paso. Así trabajo, y así lo enseño.'::text))
where contenido ? 'es' and contenido->'es' ? 'quien_soy';
update public.pagina_personal set contenido = jsonb_set(contenido, '{en,quien_soy}',
  to_jsonb('Entrepreneur, builder and licensed real estate broker.|I develop projects *from the idea to the sale and handover*, with artificial intelligence at every step. That is how I work, and how I teach it.'::text))
where contenido ? 'en' and contenido->'en' ? 'quien_soy';
