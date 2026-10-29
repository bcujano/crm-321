-- 081 · Página personal: los cuatro pilares dicen lo que Byron hace por quien llega (doc 35 §26). Pegar en el SQL Editor de Supabase.
-- Byron, 2026-10-29: «Diseño, Construyo, Gobierno con IA, Enseño… no tiene sentido, dale sentido». Van en el orden de un proyecto
-- y cada uno lleva a donde se ve hecho: Consulta tu predio, Obras, IA para tu empresa, Cursos. Se cambian en Mi página → Textos.
update public.pagina_personal set contenido = jsonb_set(contenido, '{es,palabras}', '["Analizo tu predio", "Construyo tu obra", "Vendo con IA", "Te enseño a hacerlo"]'::jsonb)
where contenido ? 'es' and contenido->'es' ? 'palabras';
update public.pagina_personal set contenido = jsonb_set(contenido, '{en,palabras}', '["I analyze your property", "I build your project", "I sell with AI", "I teach you how"]'::jsonb)
where contenido ? 'en' and contenido->'en' ? 'palabras';
