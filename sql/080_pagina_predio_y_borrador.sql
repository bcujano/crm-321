-- 080 · Página personal: «predio» en vez de terreno/lote y «Quién soy» corregido (doc 35 §26). Pegar en el SQL Editor de Supabase.
-- Byron, 2026-10-29: «EMPRESARIO, CONSTRUCTOR Y CORREDOR DE BIENES RAÍCES — DE LA IDEA A LA VENTA… TERRENO/LOTE SE CAMBIA POR
-- PREDIO EN DONDE CORRESPONDA». Cambia los textos de la página (los dos recorridos, el actual y el borrador) y los nombres del catálogo.
-- No toca los anclajes (#lote) ni los códigos (INFORME_LOTE…). Se puede volver a editar en Mi página → Textos.

-- 1. Textos en español: terreno/lote → predio, con su plural y su mayúscula.
update public.pagina_personal set contenido = jsonb_set(contenido, '{es}', (
  replace(replace(
    regexp_replace(regexp_replace(regexp_replace(regexp_replace(regexp_replace(regexp_replace(
      (contenido->'es')::text,
      '(?<!#)\mterrenos\M', 'predios', 'g'), '(?<!#)\mterreno\M', 'predio', 'g'),
      '(?<!#)\mlotes\M', 'predios', 'g'), '(?<!#)\mlote\M', 'predio', 'g'),
      '\mTerreno\M', 'Predio', 'g'), '\mLote\M', 'Predio', 'g'),
    'adquirir un predio', 'comprar un predio'), 'se puede edificar en él', 'se puede construir en él')
)::jsonb)
where contenido ? 'es';

-- 2. Quién soy, como lo pidió Byron.
update public.pagina_personal set contenido = jsonb_set(contenido, '{es,quien_soy}',
  to_jsonb('Empresario, constructor y corredor de bienes raíces.|Llevo un proyecto *de la idea a la venta*, con inteligencia artificial en cada paso. Así trabajo, y así lo enseño.'::text))
where contenido ? 'es' and contenido->'es' ? 'quien_soy';
update public.pagina_personal set contenido = jsonb_set(contenido, '{en,quien_soy}',
  to_jsonb('Entrepreneur, builder and licensed real estate broker.|I take a project *from the idea to the sale*, with artificial intelligence at every step. That is how I work, and how I teach it.'::text))
where contenido ? 'en' and contenido->'en' ? 'quien_soy';

-- 3. Textos en inglés: lot → property.
update public.pagina_personal set contenido = jsonb_set(contenido, '{en}', (
  regexp_replace(regexp_replace(regexp_replace(
    (contenido->'en')::text,
    '(?<!#)\mlots\M', 'properties', 'g'), '(?<!#)\mlot\M', 'property', 'g'), 'acquiring a property', 'buying a property', 'g')
)::jsonb)
where contenido ? 'en';

-- 4. Catálogo (nombre, descripción y características en español).
update public.catalogo_aiuda set
  nombre_es = regexp_replace(regexp_replace(regexp_replace(regexp_replace(regexp_replace(regexp_replace(nombre_es,
    '\mterrenos\M', 'predios', 'g'), '\mterreno\M', 'predio', 'g'), '\mlotes\M', 'predios', 'g'), '\mlote\M', 'predio', 'g'), '\mLotes\M', 'Predios', 'g'), '\mLote\M', 'Predio', 'g'),
  descripcion_es = regexp_replace(regexp_replace(regexp_replace(regexp_replace(regexp_replace(regexp_replace(descripcion_es,
    '\mterrenos\M', 'predios', 'g'), '\mterreno\M', 'predio', 'g'), '\mlotes\M', 'predios', 'g'), '\mlote\M', 'predio', 'g'), '\mLotes\M', 'Predios', 'g'), '\mLote\M', 'Predio', 'g'),
  caracteristicas_es = case when caracteristicas_es is null then null else (
    select array_agg(regexp_replace(regexp_replace(regexp_replace(regexp_replace(c, '\mterrenos\M', 'predios', 'g'), '\mterreno\M', 'predio', 'g'), '\mlotes\M', 'predios', 'g'), '\mlote\M', 'predio', 'g') order by n)
    from unnest(caracteristicas_es) with ordinality as u(c, n)) end
where nombre_es ~ '\m([Tt]erreno|[Ll]ote)s?\M' or descripcion_es ~ '\m([Tt]erreno|[Ll]ote)s?\M' or array_to_string(caracteristicas_es, ' ') ~ '\m([Tt]erreno|[Ll]ote)s?\M';
