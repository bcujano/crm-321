-- 104 · seguimiento aiuda
-- Qué hace y por qué: interruptor «Seguimiento de AiUDA» del Panel de Control (Byron, 2026-11-07: «quiero que los clientes IA de AiUDA
-- reciban seguimiento desde el número de AiUDA» y «seguimiento para todo lo que es aiuda»). Queda APAGADO; Byron lo enciende cuando Meta
-- apruebe las plantillas de AiUDA que están en `config.plantillas` (se mandaron a revisión el 2026-11-07 con su autorización).
-- Encendido: a cada lead de la línea AiUDA (familia «servicios_ia»; nunca entra al seguimiento de 321) que no esté cerrado, ni en pausa, ni
-- de baja, le escribe por el número de AiUDA siguiendo `config.pasos` (si tiene propuesta) o `config.pasos_sin_propuesta` (si no), con los
-- días desde la propuesta, su último mensaje o el último toque, y después cada `nutricion_dias`, para siempre. Dentro de las 24 h que abre
-- el cliente va el texto libre del paso; fuera, la plantilla del paso solo si Meta la tiene APROBADA en la cuenta de WhatsApp de AiUDA.
-- Si el cliente responde, no se le escribe nada automático durante `pausa_tras_respuesta_dias` (lo atiende el agente de AiUDA o una persona).
-- `anfitrion`: con quién es la videollamada que agenda el agente de AiUDA. Variables: {nombre} {empresa} {propuesta} {enlace} {marca}.
-- Todos los textos se cambian aquí (config), no en el código. Si la fila ya existía, se actualizan los textos pero NO el encendido.

insert into automatizaciones (clave, nombre, descripcion, activa, config) values
  ('seguimiento_aiuda', 'Seguimiento de AiUDA',
   'Escribe a los leads de AiUDA (sistemas de IA, IA inmobiliaria, servicios de IA) por el número de AiUDA: plantilla aprobada para retomar la propuesta o la conversación, luego los pasos y una nutrición cada 30 días, sin soltarlos. Si el lead responde, lo atiende el agente de AiUDA. Nada sale por el número de 321.',
   false,
   '{
     "anfitrion": "Byron Cujano",
     "horario": {"dias": [1, 2, 3, 4, 5, 6], "desde": 9, "hasta": 18},
     "pausa_tras_respuesta_dias": 3,
     "nutricion_dias": 30,
     "maximo_por_corrida": 5,
     "pasos": [
       {"dias": 2, "plantilla": "aiuda_retomar_propuesta", "texto": "Hola {nombre}, retomo la propuesta {propuesta} que preparamos para {empresa}: {enlace} ¿Agendamos 20 minutos esta semana para resolver tus dudas y definir el arranque?"},
       {"dias": 4, "plantilla": "aiuda_seguimiento_cliente", "texto": "Hola {nombre}, seguimos pendientes de tu proyecto de inteligencia artificial para {empresa}. ¿Lo vemos en una llamada corta esta semana?"},
       {"dias": 10, "plantilla": "aiuda_seguimiento_cliente", "texto": "Hola {nombre}, te dejo de nuevo la propuesta {propuesta} por si quieres revisarla con calma: {enlace} Cuando quieras retomarlo, respóndeme por aquí."}
     ],
     "pasos_sin_propuesta": [
       {"dias": 2, "plantilla": "aiuda_retomar_conversacion", "texto": "Hola {nombre}, ¿sigues buscando cómo usar inteligencia artificial en tu negocio? Cuéntame qué te gustaría automatizar y vemos si te podemos ayudar."},
       {"dias": 7, "plantilla": "aiuda_retomar_conversacion", "texto": "Hola {nombre}, si quieres lo vemos en una llamada corta esta semana: cuéntame qué te gustaría resolver."}
     ],
     "plantillas": [
       {"nombre": "aiuda_retomar_propuesta", "categoria": "MARKETING", "texto": "Hola {nombre}, te escribe Byron Cujano de AiUDA. Retomo la propuesta {propuesta} que preparamos para {empresa}. ¿Agendamos 20 minutos esta semana para resolver tus dudas y definir el arranque? Si prefieres no recibir más mensajes, responde SALIR."},
       {"nombre": "aiuda_seguimiento_cliente", "categoria": "MARKETING", "texto": "Hola {nombre}, te escribe el equipo de AiUDA. Seguimos pendientes de tu proyecto de inteligencia artificial para {empresa}. Si quieres retomarlo, responde a este mensaje y lo vemos en una llamada corta. Si prefieres no recibir más mensajes, responde SALIR."},
       {"nombre": "aiuda_retomar_conversacion", "categoria": "MARKETING", "texto": "Hola {nombre}, te escribe el equipo de AiUDA. Hace un tiempo conversamos sobre inteligencia artificial para tu negocio. ¿Sigues buscando cómo automatizar tus ventas o tu atención? Responde a este mensaje y te contamos cómo te podemos ayudar. Si prefieres no recibir más mensajes, responde SALIR."}
     ]
   }'::jsonb)
on conflict (clave) do update set nombre = excluded.nombre, descripcion = excluded.descripcion, config = excluded.config;

-- Cierre obligatorio (multiempresa y seguridad):
select public.asegurar_empresa_id();
select public.cerrar_rls();
