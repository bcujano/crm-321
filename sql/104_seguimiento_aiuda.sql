-- 104 · seguimiento aiuda
-- Qué hace y por qué: interruptor «Seguimiento de clientes de IA (AiUDA)» del Panel de Control (Byron, 2026-11-07: «quiero que los
-- clientes IA de AiUDA reciban seguimiento desde el número de AiUDA»). Queda APAGADO; Byron lo enciende cuando Meta apruebe las
-- plantillas de AiUDA que están en `config.plantillas`.
-- Encendido: a cada lead de la línea IA (familia «servicios_ia»; nunca entra al seguimiento de 321) que no esté cerrado, ni en pausa, ni
-- de baja, le escribe por el número de AiUDA siguiendo `config.pasos` (días desde la propuesta o desde el último toque) y después cada
-- `nutricion_dias`, para siempre. Dentro de las 24 h que abre el cliente al escribir va el texto libre del paso; fuera, la plantilla del
-- paso solo si Meta la tiene APROBADA en la cuenta de WhatsApp de AiUDA. Si el cliente responde, no se le escribe nada automático durante
-- `pausa_tras_respuesta_dias`: le contesta una persona (a Byron le llega el aviso). Variables: {nombre} {empresa} {propuesta} {enlace} {marca}.
-- Todos los textos se cambian aquí (config), no en el código.

insert into automatizaciones (clave, nombre, descripcion, activa, config) values
  ('seguimiento_aiuda', 'Seguimiento de clientes de IA (AiUDA)',
   'Escribe a los clientes de IA (propuestas de AiUDA) por el número de AiUDA: primero la plantilla aprobada para retomar la propuesta, luego los pasos y una nutrición cada 30 días, sin soltarlos. Si el cliente responde, le contesta una persona y a Byron le llega el aviso. Nada sale por el número de 321.',
   false,
   '{
     "horario": {"dias": [1, 2, 3, 4, 5, 6], "desde": 9, "hasta": 18},
     "pausa_tras_respuesta_dias": 3,
     "nutricion_dias": 30,
     "maximo_por_corrida": 5,
     "respuesta_cliente": "Gracias, {nombre}. Ya le pasé tu mensaje a Byron y te responde él mismo por aquí.",
     "pasos": [
       {"dias": 2, "plantilla": "aiuda_retomar_propuesta", "texto": "Hola {nombre}, retomo la propuesta {propuesta} que preparamos para {empresa}: {enlace} ¿Agendamos 15 minutos esta semana para resolver tus dudas y definir el arranque?"},
       {"dias": 4, "plantilla": "aiuda_seguimiento_cliente", "texto": "Hola {nombre}, sigo pendiente del proyecto de IA para {empresa}. ¿Lo vemos juntos en una llamada corta esta semana?"},
       {"dias": 10, "plantilla": "aiuda_seguimiento_cliente", "texto": "Hola {nombre}, te dejo de nuevo la propuesta {propuesta} por si quieres revisarla con calma: {enlace} Cuando quieras retomarlo, respóndeme por aquí."}
     ],
     "plantillas": [
       {"nombre": "aiuda_retomar_propuesta", "texto": "Hola {nombre}, soy Byron Cujano de AiUDA. Retomo la propuesta {propuesta} que preparamos para {empresa}. ¿Te parece si agendamos 15 minutos esta semana para resolver tus dudas y definir el arranque? Si prefieres no recibir más mensajes, responde SALIR."},
       {"nombre": "aiuda_seguimiento_cliente", "texto": "Hola {nombre}, sigo pendiente del proyecto de IA para {empresa}. Si quieres retomarlo, responde a este mensaje y lo vemos juntos en una llamada corta. Si prefieres no recibir más mensajes, responde SALIR."}
     ]
   }'::jsonb)
on conflict (clave) do nothing;

-- Cierre obligatorio (multiempresa y seguridad):
select public.asegurar_empresa_id();
select public.cerrar_rls();
