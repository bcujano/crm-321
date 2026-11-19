-- 114 · recursos palabra clave
-- Qué hace y por qué: catálogo de recursos (Byron, 2026-11-19: «para cada recurso, regalo o lo que sea, una sola palabra clave»). Hasta hoy
-- cada pieza inventaba su palabra: 474 piezas desde el 20-oct con 281 palabras distintas, y 384 de ellas no entregaban nada más que una
-- conversación por WhatsApp. Aquí vive UNA fila por recurso (ebook, curso, página de regalo, archivo, diagnóstico o reunión) con:
--   · su palabra clave única (no se repite entre recursos activos, ni como palabra ni como palabra vieja);
--   · qué se entrega (entregable de lib/entregables.ts, o un enlace propio) y a qué marcas pertenece (ids de la ficha de marca);
--   · qué producto vende al final (su fila del catálogo de precios: catalogo_aiuda, catalogo_321 o academy_cursos);
--   · la respuesta pública, el privado y 1 o 2 preguntas de calificación que el agente hace antes de entregar;
--   · palabras viejas (alias) que responden con este recurso.
-- Solo las filas en estado «aprobado» cambian lo que reciben los clientes y lo que piden las fábricas. Las de abajo entran como
-- «propuesta»: Byron las revisa y aprueba en Marketing → Recursos. Lo editan desde el CRM, sin código.

create table if not exists public.marketing_recursos (
  id uuid primary key default gen_random_uuid(),
  palabra text not null check (palabra ~ '^[A-Z0-9Ñ]{2,20}$'),
  nombre text not null,
  tipo text not null check (tipo in ('ebook', 'curso', 'landing', 'archivo', 'diagnostico', 'reunion')),
  entregable_id text,                       -- id de lib/entregables.ts (ebook:…, curso:…, landing:…, archivo:…, regalos:…)
  url text,                                 -- enlace propio si no es un entregable listado («/byroncujano/regalo-x» = en el dominio del CRM)
  marcas text[] not null default '{}',      -- ids de la ficha de marca (estudio_biblioteca, tipo «marca»)
  producto_tabla text check (producto_tabla in ('catalogo_aiuda', 'catalogo_321', 'academy_cursos')),
  producto_id text,
  respuesta_publica text,
  mensaje_privado text,
  preguntas text[] not null default '{}',   -- 1 o 2 preguntas de calificación antes de entregar
  entrega_tras_preguntas boolean not null default true,
  alias text[] not null default '{}',       -- palabras viejas que responden con este recurso
  estado text not null default 'propuesta' check (estado in ('propuesta', 'aprobado', 'archivado')),
  nota text,
  orden int not null default 100,
  aprobado_por text,
  aprobado_en timestamptz,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);

select public.asegurar_empresa_id();
create unique index if not exists marketing_recursos_palabra_unica on public.marketing_recursos (empresa_id, palabra) where estado <> 'archivado';

-- Propuesta inicial (no sale nada a clientes hasta que Byron la apruebe). Marcas: 321 = 408e9218…, AiUDA = 434a1df5…, Byron = a08afc6b….
-- Productos por su código o nombre en el catálogo de precios (precio único: se leen en vivo, aquí solo se guarda la fila).
insert into public.marketing_recursos (palabra, nombre, tipo, entregable_id, url, marcas, producto_tabla, producto_id, respuesta_publica, mensaje_privado, preguntas, alias, nota, orden)
select * from (values
  ('SISTEMA', 'Diagnóstico del área comercial → Sistema de Gestión IA', 'diagnostico', null::text, '/byroncujano/regalo-diagnostico',
   array['434a1df5-96c0-4a5d-9203-6606fbf8557f', 'a08afc6b-f987-4275-9bf5-1e837824a2db'], 'catalogo_aiuda', (select id::text from public.catalogo_aiuda where codigo = 'CRM_BASICO'),
   '¡Listo! Te escribí por mensaje directo 📩', '¡Hola! Gracias por comentar SISTEMA. Para armarte el diagnóstico: ¿de qué es tu negocio y cuántas personas trabajan contigo?',
   array['¿De qué es tu negocio y cuántas personas trabajan contigo?', '¿Con qué sigues hoy a tus clientes: Excel, cuaderno o algún sistema?'],
   array['IAGENTE', 'DIAGNOSTICO', 'SINEXCEL'], 'El «Sistema de Gestión IA a $3.500 + $150» no existe en el catálogo de AiUDA: se propone CRM IA · Básico ($3.500 + $250) hasta que Byron cree su fila.', 10),
  ('PROMPTING', 'Taller de Prompting', 'curso', 'curso:taller-prompting', null,
   array['434a1df5-96c0-4a5d-9203-6606fbf8557f'], 'academy_cursos', (select id::text from public.academy_cursos where slug = 'taller-prompting'),
   '¡Listo! Te escribí por mensaje directo 📩', '¡Hola! Gracias por comentar PROMPTING. Antes de pasarte el taller: ¿para qué usas hoy la IA en tu trabajo?',
   array['¿Para qué usas hoy la IA en tu trabajo?', '¿De qué es tu negocio?'], array['TECLADO', 'DATOS'], null, 20),
  ('CASA', 'Ebook «Construye tu casa con contenedores en Ecuador»', 'ebook', 'ebook:eb69a832-6a88-49a0-9211-abb99c6574cd', null,
   array['408e9218-163c-4845-9b30-d9fbf337d841', 'a08afc6b-f987-4275-9bf5-1e837824a2db'], 'catalogo_321', (select id::text from public.catalogo_321 where nombre = 'Reserva de cargotectura' limit 1),
   '¡Listo! Te escribí por mensaje directo 📩', '¡Hola! Gracias por comentar CASA. Te paso el ebook enseguida: ¿en qué ciudad sería tu casa?',
   array['¿En qué ciudad sería tu casa?', '¿Ya tienes terreno y para cuándo quieres construir?'], array['CONTENEDOR'], null, 30),
  ('SUITE', 'Videollamada de 20 min: suite, glamping o Airbnb en contenedor', 'reunion', null, null,
   array['408e9218-163c-4845-9b30-d9fbf337d841'], 'catalogo_321', (select id::text from public.catalogo_321 where nombre = 'Cargotectura de lujo · Suite 60 · 1 dormitorio amplio' limit 1),
   '¡Listo! Te escribí por mensaje directo 📩', '¡Hola! Gracias por comentar SUITE. ¿Dónde te gustaría tener tu suite y es para vivir o para rentar?',
   array['¿Dónde sería y es para vivir o para rentar?', '¿Ya tienes terreno con papeles?'], array['GLAMPING', 'AIRBNB'], null, 40),
  ('TERRENO', 'Videollamada de 20 min: aportar o desarrollar tu terreno', 'reunion', null, null,
   array['408e9218-163c-4845-9b30-d9fbf337d841'], 'catalogo_321', (select id::text from public.catalogo_321 where nombre = 'Desarrollo integral de proyectos' limit 1),
   '¡Listo! Te escribí por mensaje directo 📩', '¡Hola! Gracias por comentar TERRENO. ¿Dónde está tu terreno y cuántos metros tiene?',
   array['¿Dónde está tu terreno y cuántos metros tiene?', '¿Tiene escrituras a tu nombre?'], array['LOTE', 'PREDIO', 'APORTE'], null, 50),
  ('PROYECTO', 'Guion de llamada para la preventa → proyecto con 321', 'landing', null, '/byroncujano/regalo-llamada',
   array['a08afc6b-f987-4275-9bf5-1e837824a2db'], 'catalogo_321', (select id::text from public.catalogo_321 where nombre = 'Desarrollo integral de proyectos' limit 1),
   '¡Listo! Te escribí por mensaje directo 📩', '¡Hola! Gracias por comentar PROYECTO. ¿Qué proyecto tienes en mente y dónde?',
   array['¿Qué proyecto tienes en mente y dónde?', '¿Ya tienes el terreno?'], array['PREVENTA'], 'Falta decidir si el agente de Byron lo pasa al WhatsApp de 321 (plan estratégico §3).', 60),
  ('GUIA', 'Ebook «Tu negocio con IA en 7 días»', 'ebook', null, null,
   array['434a1df5-96c0-4a5d-9203-6606fbf8557f'], 'catalogo_aiuda', (select id::text from public.catalogo_aiuda where codigo = 'CRM_BASICO'),
   '¡Listo! Te escribí por mensaje directo 📩', '¡Hola! Gracias por comentar GUIA. ¿De qué es tu negocio y cuántas personas son?',
   array['¿De qué es tu negocio y cuántas personas son?', '¿Qué usas hoy para atender a tus clientes?'], '{}'::text[], 'Falta el ebook: no se puede aprobar hasta que exista y tenga su enlace.', 70),
  ('INVERSIONISTAS', 'Guion para presentar tu proyecto a inversionistas', 'landing', null, '/byroncujano/regalo-inversionistas',
   array['a08afc6b-f987-4275-9bf5-1e837824a2db'], 'catalogo_aiuda', (select id::text from public.catalogo_aiuda where codigo = 'PITCH_SITE'),
   '¡Listo! Te escribí por mensaje directo 📩', '¡Hola! Gracias por comentar INVERSIONISTAS. ¿Qué proyecto quieres presentar y cuánto capital buscas?',
   array['¿Qué proyecto quieres presentar y cuánto capital buscas?'], array['SOCIO'], null, 80),
  ('MERCADO', '20 prompts para tu estudio de mercado inmobiliario', 'landing', null, '/byroncujano/regalo-mercado',
   array['a08afc6b-f987-4275-9bf5-1e837824a2db'], 'catalogo_aiuda', (select id::text from public.catalogo_aiuda where codigo = 'INMO_MERCADO'),
   '¡Listo! Te escribí por mensaje directo 📩', '¡Hola! Gracias por comentar MERCADO. ¿En qué ciudad está el proyecto que quieres estudiar?',
   array['¿En qué ciudad está el proyecto que quieres estudiar?'], '{}'::text[], null, 90),
  ('CREDITO', 'Lo que pide el banco para tu crédito puente', 'landing', null, '/byroncujano/regalo-credito-puente',
   array['a08afc6b-f987-4275-9bf5-1e837824a2db'], 'catalogo_321', (select id::text from public.catalogo_321 where nombre = 'Acompañamiento de crédito' limit 1),
   '¡Listo! Te escribí por mensaje directo 📩', '¡Hola! Gracias por comentar CREDITO. ¿Para qué proyecto buscas el crédito y en qué ciudad?',
   array['¿Para qué proyecto buscas el crédito y en qué ciudad?'], '{}'::text[], null, 100),
  ('LANZAMIENTO', 'Plan de lanzamiento en 30 días + 30 ideas de contenido', 'landing', null, '/byroncujano/regalo-lanzamiento',
   array['a08afc6b-f987-4275-9bf5-1e837824a2db'], 'catalogo_aiuda', (select id::text from public.catalogo_aiuda where codigo = 'MARKETING'),
   '¡Listo! Te escribí por mensaje directo 📩', '¡Hola! Gracias por comentar LANZAMIENTO. ¿Qué proyecto vas a lanzar y para cuándo?',
   array['¿Qué proyecto vas a lanzar y para cuándo?'], '{}'::text[], null, 110),
  ('ANTEPROYECTO', 'Lista de control del anteproyecto', 'landing', null, '/byroncujano/regalo-anteproyecto',
   array['a08afc6b-f987-4275-9bf5-1e837824a2db'], 'catalogo_321', (select id::text from public.catalogo_321 where nombre = 'Diseño arquitectónico' limit 1),
   '¡Listo! Te escribí por mensaje directo 📩', '¡Hola! Gracias por comentar ANTEPROYECTO. ¿Qué vas a construir y dónde?',
   array['¿Qué vas a construir y dónde?'], array['PLANO'], null, 120),
  ('OBRA', 'Lista de control para arrancar la obra', 'landing', null, '/byroncujano/regalo-arranque-obra',
   array['a08afc6b-f987-4275-9bf5-1e837824a2db'], 'catalogo_321', (select id::text from public.catalogo_321 where nombre = 'Control de obra (dirección técnica + administración)' limit 1),
   '¡Listo! Te escribí por mensaje directo 📩', '¡Hola! Gracias por comentar OBRA. ¿Qué obra vas a arrancar y cuándo?',
   array['¿Qué obra vas a arrancar y cuándo?'], '{}'::text[], null, 130),
  ('ENTREGA', 'Lista de entrega y cierre + mensajes para tus compradores', 'landing', null, '/byroncujano/regalo-entrega',
   array['a08afc6b-f987-4275-9bf5-1e837824a2db'], 'catalogo_aiuda', (select id::text from public.catalogo_aiuda where codigo = 'DOCUMENTOS'),
   '¡Listo! Te escribí por mensaje directo 📩', '¡Hola! Gracias por comentar ENTREGA. ¿Cuántas unidades estás por entregar?',
   array['¿Cuántas unidades estás por entregar?'], '{}'::text[], null, 140),
  ('ASISTENTE', 'Curso gratis «Tu primer asistente de WhatsApp con IA»', 'curso', 'curso:tu-primer-asistente-de-whatsapp-con-ia', null,
   array['434a1df5-96c0-4a5d-9203-6606fbf8557f'], 'catalogo_aiuda', (select id::text from public.catalogo_aiuda where codigo = 'IAGENTE_WA'),
   '¡Listo! Te escribí por mensaje directo 📩', '¡Hola! Gracias por comentar ASISTENTE. ¿De qué es tu negocio y cuántos mensajes recibes al día?',
   array['¿De qué es tu negocio y cuántos mensajes recibes al día?'], array['AGENTE'], null, 150),
  ('FICHAS', 'Curso gratis «Fichas y descripciones que venden»', 'curso', 'curso:fichas-y-descripciones-que-venden', null,
   array['434a1df5-96c0-4a5d-9203-6606fbf8557f'], 'catalogo_aiuda', (select id::text from public.catalogo_aiuda where codigo = 'MARKETING'),
   '¡Listo! Te escribí por mensaje directo 📩', '¡Hola! Gracias por comentar FICHAS. ¿Qué vendes y dónde lo publicas hoy?',
   array['¿Qué vendes y dónde lo publicas hoy?'], array['VITRINA', 'PRODUCTO', 'DETALLE'], null, 160),
  ('MADRUGADA', 'Curso gratis «Responde en minutos, también a las 2 a. m.»', 'curso', 'curso:responde-en-minutos-tambien-a-las-2-a-m', null,
   array['434a1df5-96c0-4a5d-9203-6606fbf8557f'], 'catalogo_aiuda', (select id::text from public.catalogo_aiuda where codigo = 'IAGENTE_WA'),
   '¡Listo! Te escribí por mensaje directo 📩', '¡Hola! Gracias por comentar MADRUGADA. ¿De qué es tu negocio y cuánto tardas hoy en responder?',
   array['¿De qué es tu negocio y cuánto tardas hoy en responder?'], array['2AM'], null, 170),
  ('CLIENTES', 'Curso gratis «Ordena tus clientes sin Excel»', 'curso', 'curso:ordena-tus-clientes-sin-excel', null,
   array['434a1df5-96c0-4a5d-9203-6606fbf8557f'], 'catalogo_aiuda', (select id::text from public.catalogo_aiuda where codigo = 'CRM_BASICO'),
   '¡Listo! Te escribí por mensaje directo 📩', '¡Hola! Gracias por comentar CLIENTES. ¿Cuántos clientes atiendes al mes y dónde los anotas?',
   array['¿Cuántos clientes atiendes al mes y dónde los anotas?'], '{}'::text[], null, 180)
) as v(palabra, nombre, tipo, entregable_id, url, marcas, producto_tabla, producto_id, respuesta_publica, mensaje_privado, preguntas, alias, nota, orden)
where not exists (select 1 from public.marketing_recursos r where r.palabra = v.palabra);

-- Cierre obligatorio (multiempresa y seguridad):
select public.asegurar_empresa_id();
select public.cerrar_rls();
