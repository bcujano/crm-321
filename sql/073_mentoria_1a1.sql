-- 073 · Mentoría 1 a 1 con Byron (doc 35 §16). Pegar en el SQL Editor de Supabase. Se puede editar después en Mi página → Precios.
-- Byron, 2026-10-28: «mentoría 1-1 determina tú y argumenta tú».
-- Por qué así (cuentas sobre el mismo catálogo):
--   · La Capacitación del equipo cuesta $400 por 6 horas en grupo (≈ $67 la hora, para varios).
--   · El Levantamiento de procesos cuesta $2.800 y lo hace el equipo en 3 semanas.
--   · La mentoría son 9 horas a solas con Byron (6 sesiones de 90 min) más 90 días de WhatsApp: $1.500, poco más de la mitad del
--     levantamiento, ≈ $167 por hora de sesión y $16,48 al día durante las 13 semanas. Es el paso natural después del diagnóstico gratis.
insert into public.catalogo_aiuda
  (codigo, tipo, categoria, nombre_es, nombre_en, descripcion_es, descripcion_en,
   caracteristicas_es, caracteristicas_en, resuelve, incluye,
   precio_setup, precio_mensual, costo_setup, costo_mensual, usuarios_incluidos, volumen, semanas, estado, orden)
values
('MENTORIA_1A1', 'servicio', 'consultoria',
 'Mentoría 1 a 1 con Byron · 90 días', '1-on-1 mentoring with Byron · 90 days',
 'Tres meses trabajando contigo, a solas: armamos el plan de tu negocio inmobiliario o comercial sobre tu diagnóstico, lo ejecutas con acompañamiento y revisamos cada dos semanas lo que funcionó y lo que no. Ventas, IA, procesos y proyectos.',
 'Three months working with you one-on-one: we build your real estate or sales plan on top of your check-up, you execute it with support and every two weeks we review what worked and what did not. Sales, AI, processes and projects.',
 array['6 sesiones de 90 minutos por videollamada (cada 2 semanas)','Plan de 90 días hecho sobre tu diagnóstico','Revisión de tu operación comercial, tus anuncios y tus proyectos','WhatsApp directo entre sesiones (respuesta en 24 h hábiles)','Grabación y resumen de cada sesión'],
 array['6 sessions of 90 minutes by video call (every 2 weeks)','90-day plan built on your check-up','Review of your sales operation, ads and projects','Direct WhatsApp between sessions (reply within 24 business hours)','Recording and summary of every session'],
 array['mentoria','acompanamiento','dueno','crecer','estrategia'],
 '{}', 1500, 0, 0, 0, 1, null, 13, 'listo', 405)
on conflict (codigo) do nothing;

update public.catalogo_aiuda set visible_pagina = true, activo = true where codigo = 'MENTORIA_1A1';

-- Biblioteca y estudio (Byron, 2026-10-28: «eleva el nivel, explica de qué se trata, debe vender, parecer una ganga»):
-- qué es cada producto y qué trae, tomado de lo que el estudio de ebooks y los reels ya entregan (docs/18-ebooks.md).
update public.catalogo_aiuda set
  descripcion_es = 'Tu propio ebook, con tu nombre en la portada, sobre el tema que elijas. Lo escribe y lo diseña nuestro estudio; tú lo regalas para atraer clientes o lo vendes.',
  descripcion_en = 'Your own ebook, with your name on the cover, on the topic you choose. Our studio writes and designs it; you give it away to attract clients or sell it.',
  caracteristicas_es = array['Portada con foto y tu nombre','Índice con páginas reales','Bienvenida y cierre','Por capítulo: idea clave, resumen y lista de verificación','PDF listo para regalar o vender'],
  caracteristicas_en = array['Photo cover with your name','Index with real page numbers','Welcome and closing','Per chapter: key idea, summary and checklist','PDF ready to give away or sell']
where codigo = 'EBOOK_N2';
update public.catalogo_aiuda set
  descripcion_es = 'Todo lo del Estándar más lo que convierte un ebook en una herramienta de trabajo para tu cliente: procesos paso a paso, ejercicios, plantillas imprimibles y glosario.',
  descripcion_en = 'Everything in Standard plus what turns an ebook into a working tool for your client: step-by-step processes, exercises, printable templates and glossary.',
  caracteristicas_es = array['Todo lo del nivel Estándar','Proceso paso a paso en cada capítulo','Comparación sin y con tu método','Ejercicios y plantilla imprimible','Glosario'],
  caracteristicas_en = array['Everything in Standard','Step-by-step process in every chapter','Comparison without and with your method','Exercises and printable template','Glossary']
where codigo = 'EBOOK_N3';
update public.catalogo_aiuda set
  descripcion_es = 'Tu libro listo para publicar en Amazon: los archivos que pide Kindle Direct Publishing, la cubierta completa de tapa blanda, el EPUB y un mockup para tus anuncios.',
  descripcion_en = 'Your book ready to publish on Amazon: the files Kindle Direct Publishing asks for, the full paperback cover, the EPUB and a mockup for your ads.',
  caracteristicas_es = array['Todo lo del nivel Pro','PDF interior para Amazon KDP (6×9 in)','Cubierta de tapa blanda: portada, lomo y contraportada','EPUB para Kindle y Apple Books','Mockup para anuncios','Bonos: tarjeta de ideas clave y plan de acción'],
  caracteristicas_en = array['Everything in Pro','Interior PDF for Amazon KDP (6×9 in)','Paperback cover: front, spine and back','EPUB for Kindle and Apple Books','Ad mockup','Bonuses: key-ideas card and action plan']
where codigo = 'EBOOK_N4';
update public.catalogo_aiuda set
  descripcion_es = 'Cinco reels verticales listos para publicar, sobre el tema que elijas y con tu llamada a la acción al final.',
  descripcion_en = 'Five vertical reels ready to post, on the topic you choose and with your call to action at the end.',
  caracteristicas_es = array['5 videos verticales 9:16','Guion y textos en pantalla','Tu llamada a la acción al final','Listos para Instagram, TikTok y Facebook'],
  caracteristicas_en = array['5 vertical 9:16 videos','Script and on-screen text','Your call to action at the end','Ready for Instagram, TikTok and Facebook']
where codigo = 'PACK_REELS_5';
