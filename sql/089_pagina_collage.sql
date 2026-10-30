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

-- Encuadres revisados foto por foto para que siempre se vea a la persona (Byron: «coloca las fotos para que se vea correctamente
-- el sujeto»): trayectoria y paneles de «Lo que hago».
update public.pagina_personal set contenido = jsonb_set(jsonb_set(contenido, '{borrador,galeria}', $json$[
  { "url": "https://crm.321archlab.com/pagina/byroncujano/obra-varillas.webp", "pie": "Planos en mano", "posicion": "center 46%" },
  { "url": "https://crm.321archlab.com/pagina/byroncujano/obra-contrapicado.webp", "pie": "Estructura", "posicion": "center 40%" },
  { "url": "https://crm.321archlab.com/pagina/byroncujano/obra-losa-montanas.webp", "pie": "Leyendo el predio", "posicion": "center 50%" },
  { "url": "https://crm.321archlab.com/pagina/byroncujano/obra-amanecer.webp", "pie": "De punta a punta", "posicion": "center 60%" },
  { "url": "https://crm.321archlab.com/pagina/byroncujano/obra-muros.webp", "pie": "Conjunto residencial", "posicion": "center 45%" },
  { "url": "https://crm.321archlab.com/pagina/byroncujano/retrato-calle.webp", "pie": "Mis sistemas de IA", "posicion": "center 26%" },
  { "url": "https://crm.321archlab.com/pagina/byroncujano/speaker-keynote.webp", "pie": "AiUDA", "posicion": "center 22%" },
  { "url": "https://crm.321archlab.com/pagina/byroncujano/speaker-auditorio.webp", "pie": "iAcademy", "posicion": "center 33%" }
]$json$::jsonb), '{borrador,hago}', $json$[
  { "url": "https://crm.321archlab.com/pagina/byroncujano/obra-con-el-maestro.webp", "pie": "Leyendo el predio", "posicion": "center 40%" },
  { "url": "https://crm.321archlab.com/pagina/byroncujano/obra-losa-terminada.webp", "pie": "En obra", "posicion": "center 50%" },
  { "url": "https://crm.321archlab.com/pagina/byroncujano/retrato-oficina.webp", "pie": "Mis sistemas", "posicion": "center 35%" },
  { "url": "https://crm.321archlab.com/pagina/byroncujano/speaker-escenario.webp", "pie": "Enseñando", "posicion": "center 30%" }
]$json$::jsonb)
where slug = 'byroncujano' and contenido ? 'borrador';
