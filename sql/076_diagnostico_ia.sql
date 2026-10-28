-- 076 · Diagnóstico gratis con IA (CREATOR) y lo que se paga después (doc 35 §21). Pegar en el SQL Editor de Supabase.
-- Byron, 2026-10-28: «el diagnóstico es gratis y debería ser automático en línea usando creator… ahí paga lo que lanza el creator
-- o agenda una cita conmigo para conversar al respecto pero le cuesta… depende del perfil, desde 60 hasta 450».
-- Se puede cambiar después en Mi página (Precios y Ajustes).

-- El diagnóstico vuelve a ser gratis, ahora sin reunión: formulario en el celular, análisis con IA y propuesta con precios.
update public.catalogo_aiuda set
  nombre_es = 'Diagnóstico de tu negocio con IA · gratis', nombre_en = 'AI check-up of your business · free',
  descripcion_es = 'Respondes unos 5 minutos de preguntas desde el celular y en minutos recibes lo que tu negocio pierde hoy (con la cuenta de cada cifra), la solución con inteligencia artificial y tres propuestas con precio. Te llega por WhatsApp.',
  descripcion_en = 'Answer about 5 minutes of questions from your phone and within minutes get what your business is losing today (with the math behind each figure), the AI solution and three priced proposals. It reaches you on WhatsApp.',
  caracteristicas_es = array['Formulario de 5 minutos en el celular','Lo que te cuesta hoy, con la cuenta de cada cifra','Problemas que no estás viendo','La solución con IA para tu negocio','Tres paquetes con precio e IVA','Presentación y archivos para descargar'],
  caracteristicas_en = array['5-minute form on your phone','What it costs you today, with the math behind each figure','Problems you are not seeing','The AI solution for your business','Three packages with price and VAT','Presentation and files to download'],
  precio_unitario = 0, precio_registrado = 0, unidad_es = 'diagnóstico', unidad_en = 'check-up', estado = 'listo', visible_pagina = true, activo = true
where codigo = 'DIAGNOSTICO_ONLINE';

-- Lo que sale del diagnóstico. No se muestran en la página (su precio es de cada persona): se ofrecen en «Tu diagnóstico».
--   · Revisión con Byron: el precio lo da el perfil (Mi página → Ajustes → Diagnóstico con IA): $60 a $450.
--   · Arranque del paquete: se paga el anticipo que fija CREATOR sobre la implementación con IVA del paquete elegido.
insert into public.catalogo_aiuda (codigo, tipo, categoria, nombre_es, nombre_en, descripcion_es, descripcion_en, precio_unitario, precio_registrado, unidad_es, unidad_en, estado, orden, visible_pagina, activo) values
 ('REVISION_DIAGNOSTICO', 'suelto', 'consultoria', 'Revisión de tu diagnóstico con Byron · 60 min', 'Check-up review with Byron · 60 min',
  '60 minutos por videollamada para revisar tu diagnóstico: tus números, tus dudas y por dónde empezar.', '60 minutes by video call to review your check-up: your numbers, your questions and where to start.',
  60, 60, 'sesión de 60 min', '60-min session', 'listo', 501, false, true),
 ('PAQUETE_AIUDA', 'suelto', 'consultoria', 'Anticipo de tu paquete AiUDA', 'AiUDA package deposit',
  'El anticipo de la implementación del paquete que elegiste en tu diagnóstico. Después eliges la hora de la reunión de arranque.', 'The implementation deposit of the package you chose in your check-up. Then you pick the time of the kickoff meeting.',
  0, 0, 'anticipo', 'deposit', 'listo', 502, false, true)
on conflict (codigo) do nothing;
