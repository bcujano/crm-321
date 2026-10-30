-- 086 · Página personal (borrador): todas las fotos contigo y cada una acorde a su lugar (doc 35 §36). Pegar en el SQL Editor.
-- Byron, 2026-10-30: «las fotos en Lo que hago están mal seleccionadas, todas deberían ser conmigo en la foto», «que tengan
-- coherencia con el contexto», «iAcademy yo como speaker», «todas con foto». El orden importa: cada foto va con su panel o su hito.
-- Galería = un hito de la trayectoria cada una, en orden (1 Arquitectura … 8 iAcademy). «hago» = un panel de Lo que hago cada una.
update public.pagina_personal set contenido = jsonb_set(jsonb_set(jsonb_set(contenido,
  '{borrador,galeria}', $json$[
    { "url": "https://crm.321archlab.com/pagina/byroncujano/obra-varillas.webp", "pie": "Planos en mano" },
    { "url": "https://crm.321archlab.com/pagina/byroncujano/obra-contrapicado.webp", "pie": "Estructura" },
    { "url": "https://crm.321archlab.com/pagina/byroncujano/obra-losa-montanas.webp", "pie": "Leyendo el predio" },
    { "url": "https://crm.321archlab.com/pagina/byroncujano/obra-amanecer.webp", "pie": "De punta a punta" },
    { "url": "https://crm.321archlab.com/pagina/byroncujano/obra-muros.webp", "pie": "Conjunto residencial" },
    { "url": "https://crm.321archlab.com/pagina/byroncujano/speaker-auditorio.webp", "pie": "Mis sistemas de IA" },
    { "url": "https://crm.321archlab.com/pagina/byroncujano/speaker-keynote.webp", "pie": "AiUDA" },
    { "url": "https://crm.321archlab.com/pagina/byroncujano/speaker-frente.webp", "pie": "iAcademy" }
  ]$json$::jsonb),
  '{borrador,hago}', $json$[
    { "url": "https://crm.321archlab.com/pagina/byroncujano/obra-con-el-maestro.webp", "pie": "Leyendo el predio" },
    { "url": "https://crm.321archlab.com/pagina/byroncujano/obra-losa-terminada.webp", "pie": "En obra" },
    { "url": "https://crm.321archlab.com/pagina/byroncujano/retrato-oficina.webp", "pie": "Mis sistemas" },
    { "url": "https://crm.321archlab.com/pagina/byroncujano/speaker-escenario.webp", "pie": "Enseñando" }
  ]$json$::jsonb),
  '{borrador,retratos}', $json$[
    { "url": "https://crm.321archlab.com/pagina/byroncujano/retrato-silla.webp", "pie": "Byron Cujano" },
    { "url": "https://crm.321archlab.com/pagina/byroncujano/obra-equipo-planos.webp", "pie": "Con mi equipo" },
    { "url": "https://crm.321archlab.com/pagina/byroncujano/retrato-calle.webp", "pie": "Quito" }
  ]$json$::jsonb)
where slug = 'byroncujano' and contenido ? 'borrador';
