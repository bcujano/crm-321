-- 089 · Página personal: tres fotos detrás del retrato principal en «Mi historia» (doc 35 §40). Pegar en el SQL Editor.
-- Byron, 2026-10-30: «añade fotos atrás de la principal, que sean tres, bien acomodadas para que se vean todas, toda la foto».
-- retratos: el primero es el principal, el último es el del final y los del medio van detrás del principal.
update public.pagina_personal set contenido = jsonb_set(contenido, '{borrador,retratos}', $json$[
  { "url": "https://crm.321archlab.com/pagina/byroncujano/retrato-silla.webp", "pie": "Byron Cujano" },
  { "url": "https://crm.321archlab.com/pagina/byroncujano/obra-equipo-planos.webp", "pie": "Con mi equipo", "posicion": "center 45%" },
  { "url": "https://crm.321archlab.com/pagina/byroncujano/obra-maestro-planos.webp", "pie": "Planos en obra", "posicion": "center 40%" },
  { "url": "https://crm.321archlab.com/pagina/byroncujano/obra-cimientos.webp", "pie": "Cimentación", "posicion": "center 50%" },
  { "url": "https://crm.321archlab.com/pagina/byroncujano/speaker-luces.webp", "pie": "Byron Cujano" }
]$json$::jsonb)
where slug = 'byroncujano' and contenido ? 'borrador';
