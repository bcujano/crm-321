-- 082 · Página personal: la frase de la portada dice el método (doc 35 §27). Pegar en el SQL Editor de Supabase.
-- Byron, 2026-10-29: «desarrollo de proyectos inmobiliarios, de la idea a la venta… ese es mi proceso y método». Las fases del
-- método vienen de partida en el código y se editan en Mi página → Textos («Tu método, fase por fase»).
update public.pagina_personal set contenido = jsonb_set(contenido, '{es,titular}', to_jsonb('Desarrollo de proyectos inmobiliarios, de la idea a la venta.'::text))
where contenido ? 'es' and contenido->'es' ? 'titular';
update public.pagina_personal set contenido = jsonb_set(contenido, '{en,titular}', to_jsonb('Real estate project development, from the idea to the sale.'::text))
where contenido ? 'en' and contenido->'en' ? 'titular';
