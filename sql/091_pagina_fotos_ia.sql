-- 091 · Página personal: las fotos nuevas en su lugar (doc 35 §43). Pegar en el SQL Editor de Supabase.
-- Byron subió las fotos pedidas: frente a las pantallas, en reunión, en la pizarra. Reemplazan a las de escenario en la trayectoria
-- (6 Mis sistemas de IA, 7 AiUDA, 8 iAcademy) y la vista cenital va en el panel «Sistemas IA» de Lo que hago.
update public.pagina_personal set contenido =
  jsonb_set(jsonb_set(jsonb_set(jsonb_set(contenido,
    '{borrador,galeria,5}', '{ "url": "https://crm.321archlab.com/pagina/byroncujano/sistemas-pantallas.webp", "pie": "Mis sistemas de IA", "posicion": "center 33%" }'::jsonb),
    '{borrador,galeria,6}', '{ "url": "https://crm.321archlab.com/pagina/byroncujano/reunion-cliente.webp", "pie": "AiUDA", "posicion": "center 22%" }'::jsonb),
    '{borrador,galeria,7}', '{ "url": "https://crm.321archlab.com/pagina/byroncujano/taller-pizarra.webp", "pie": "iAcademy", "posicion": "center 15%" }'::jsonb),
    '{borrador,hago,2}', '{ "url": "https://crm.321archlab.com/pagina/byroncujano/sistemas-cenital.webp", "pie": "Mis sistemas", "posicion": "center 40%" }'::jsonb)
where slug = 'byroncujano' and jsonb_array_length(contenido->'borrador'->'galeria') >= 8 and jsonb_array_length(contenido->'borrador'->'hago') >= 3;
