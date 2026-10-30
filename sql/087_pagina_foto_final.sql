-- 087 · Página personal (borrador): foto del final y encuadre de cada foto de la trayectoria (doc 35 §37). Pegar en el SQL Editor.
-- Byron, 2026-10-30: «cambia la foto del final donde tengo el café por otra del mismo nivel» → la de escenario bajo las luces.
-- Hitos 6–8 sin tres fotos de escenario seguidas («es la misma pero diferente»): calle con el celular, escenario, auditorio.
-- «posicion» dice dónde estás en cada foto, para que al recortarla en la línea del tiempo salgas tú y no el cielo.
update public.pagina_personal set contenido = jsonb_set(jsonb_set(contenido,
  '{borrador,retratos,2}', '{ "url": "https://crm.321archlab.com/pagina/byroncujano/speaker-luces.webp", "pie": "Byron Cujano" }'::jsonb),
  '{borrador,galeria}', $json$[
    { "url": "https://crm.321archlab.com/pagina/byroncujano/obra-varillas.webp", "pie": "Planos en mano", "posicion": "center 42%" },
    { "url": "https://crm.321archlab.com/pagina/byroncujano/obra-contrapicado.webp", "pie": "Estructura", "posicion": "center 45%" },
    { "url": "https://crm.321archlab.com/pagina/byroncujano/obra-losa-montanas.webp", "pie": "Leyendo el predio", "posicion": "center 45%" },
    { "url": "https://crm.321archlab.com/pagina/byroncujano/obra-amanecer.webp", "pie": "De punta a punta", "posicion": "center 64%" },
    { "url": "https://crm.321archlab.com/pagina/byroncujano/obra-muros.webp", "pie": "Conjunto residencial", "posicion": "center 66%" },
    { "url": "https://crm.321archlab.com/pagina/byroncujano/retrato-calle.webp", "pie": "Mis sistemas de IA", "posicion": "center 30%" },
    { "url": "https://crm.321archlab.com/pagina/byroncujano/speaker-keynote.webp", "pie": "AiUDA", "posicion": "center 22%" },
    { "url": "https://crm.321archlab.com/pagina/byroncujano/speaker-auditorio.webp", "pie": "iAcademy", "posicion": "center 30%" }
  ]$json$::jsonb)
where slug = 'byroncujano' and contenido->'borrador'->'retratos' is not null;
