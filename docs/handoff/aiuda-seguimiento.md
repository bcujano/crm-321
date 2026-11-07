# HANDOFF · Seguimiento, agente y citas de los clientes de IA (AiUDA)

Dueño único de esta área: la sesión «aiuda-seguimiento». No toca el seguimiento de 321 salvo para excluir de él a los clientes de IA.

## 2026-11-07 · Seguimiento de clientes de IA por el número de AiUDA (construido, APAGADO)

Byron: «quiero que los clientes IA de AiUDA reciban seguimiento desde el número de AiUDA».

### Qué existe (verificado el 2026-11-07, solo lectura)
- **Número de AiUDA:** +593 98 566 3057, Phone Number ID `1298129666728017`, nombre verificado «Aiuda Academia de inteligencia artificial»,
  calidad GREEN, CONNECTED. **El nombre visible está RECHAZADO (`name_status: DECLINED`)**: los mensajes salen, pero Meta no muestra el nombre;
  conviene que Byron lo corrija en WhatsApp Manager.
- **Cuenta de WhatsApp (WABA) de AiUDA** (`ACADEMY_WA_WABA_ID`): tiene dos números, el de AiUDA y el de Fagal Abogados (+593 99 258 0707).
  Plantillas APROBADAS: `academy_recordatorio_pagos`, `academy_post_curso`, `academy_pago_confirmado` (marketing) y `academy_recordatorio_curso`
  (utilidad, idioma `en` por error) —todas de cursos—, `hello_world` y seis `fagal_*` del cliente Fagal. **Ninguna sirve para un cliente de
  servicios de IA**; hay que crear una (abajo, pendiente del «dale»).
- **Token:** `ACADEMY_WA_TOKEN` no existe; todo lo de Academy sale con `META_PAGE_ACCESS_TOKEN` (token de usuario de la app «N8N iA 321
  Soluciones Inmo», sin vencimiento, con `whatsapp_business_management` sobre 4 WABA —entre ellas la de AiUDA— y `whatsapp_business_messaging`
  sin restricción). Prueba de que sirve: 16 seguimientos de Academy enviados por ese número (el último el 2026-10-24) y el nodo «Escribiendo…»
  de n8n usa el mismo número.
- **Chatwoot:** bandeja 4 = número de AiUDA. n8n `7DJkmVdBouSXunAP` «AiUDA · Agente de WhatsApp» (ACTIVO) recibe la bandeja 4 y pide la
  respuesta a `/api/academy/agente` (`turnoAcademy`). Ese agente **solo conoce cursos** y escribe en `academy_leads`: a un cliente de servicios
  le habría ofrecido talleres. Los workflows viejos `f25Qli1Xxvys4fha` y `yndvw0zW6c9Y6kh7` están apagados. `X32qzNOZqxwg9t0Q` llama cada 5 min
  a `/api/cron/academy`.
- **Citas en AiUDA hoy:** no hay agenda propia. La agenda automática de la página personal (`lib/pagina/agenda-servidor.ts`) solo sirve a
  compras de la página y **no está configurada** (`pagina_personal.byroncujano.ajustes.agenda` vacío). Las citas del CRM las crea el agente de
  321 o Byron a mano.
- **Clientes de IA en el CRM (`leads`, etiquetas creator/aiuda o propuesta AIU-):** 3.
  - Victor Jouve · DKB courier — negociación, caliente, AIU-2026-0127 ($4.200 + $379,99/mes), nunca recibió nada, nunca escribió a AiUDA.
  - Juan Montes · Tech Montes EC — cerrado ganado (no recibe seguimiento).
  - Alexis Salazar · Codigo F. — **caso mixto**: propuesta AiUDA AIU-2026-0129 pero conversó con el agente de 321 sobre una remodelación
    (familia «remodelacion») y Byron le activó a mano `post_calificado` (321). Recibe seguimiento de 321 (hoy 19:05 salió el paso 1). No lo
    toqué: **Byron decide** si es cliente de IA (cambiar familia a «servicios_ia» lo pasa a AiUDA) o de remodelación.

### Qué se construyó
- `src/lib/aiuda/seguimiento-reglas.ts` (reglas puras, con pruebas en `src/lib/__tests__/aiuda-seguimiento.test.ts`) y
  `src/lib/aiuda/seguimiento.ts`:
  - `seguimientoAiuda()` lo llama el cron de Academy (n8n cada 5 min). Clientes = leads con familia `servicios_ia` sin cerrar, sin baja, sin
    pausa, no de prueba. Pasos y textos en `automatizaciones.seguimiento_aiuda.config` (SQL 104). Fuera de 24 h solo plantilla APROBADA en
    la WABA de AiUDA (si no, espera y lo dice); dentro, texto libre. Lunes a sábado 9:00–18:00 de Ecuador, máximo 5 por corrida, pausa 400 ms.
    Terminados los pasos, nutrición cada 30 días para siempre. El estado vive en Actividad del lead (`metadata.canal = 'aiuda'`), sin cola nueva.
  - `atenderClienteAiuda()` en `/api/academy/agente`: si quien escribe al número de AiUDA es un cliente de IA, **no le contesta el agente de
    cursos**: queda en su Actividad, se respeta baja/pausa (`clasificarRespuesta`, `aplicarBaja`, `aplicarPausa` de 321), a Byron le llega el
    aviso y la conversación queda con la etiqueta «humano» (contesta Byron desde Chatwoot). La acción `humano` (que n8n ya mandaba y daba 400)
    ahora registra los mensajes siguientes. Esto está activo siempre (no envía nada a clientes salvo la respuesta a quien escribió).
  - Simulación sin enviar: `seguimientoAiuda({ simular: true })`. Con datos reales (2026-11-07): Victor → «esperar: la plantilla
    aiuda_retomar_propuesta no está aprobada en Meta (no registrada)», texto listo.
- **Fuera de 321:** `esClienteAiuda` (lib/cadencia.ts) ahora incluye la familia `servicios_ia` y lo usa también `autoActivateSequence`;
  `due_follow_ups` (webhook) cancela y no entrega a n8n ningún seguimiento de 321 de un lead `servicios_ia`. Hoy no cambia nada en 321
  (los dos `servicios_ia` ya tenían etiqueta aiuda y ninguno tenía seguimiento de 321).
- `sql/104_seguimiento_aiuda.sql`: interruptor «Seguimiento de clientes de IA (AiUDA)» APAGADO con su configuración.

### Pendiente (solo Byron)
1. Aprobar los textos de las plantillas y del primer mensaje a Victor (abajo). Con su «dale»: crearlas en la WABA de AiUDA (categoría
   Marketing, español) — nada se ha mandado a Meta.
2. Pegar `sql/104_seguimiento_aiuda.sql` en Supabase.
3. Cuando Meta las apruebe: encender «Seguimiento de clientes de IA (AiUDA)» en Panel de Control → Automatizaciones. El primer toque a Victor
   sale en la siguiente corrida en horario.
4. Corregir el nombre visible rechazado del número de AiUDA en WhatsApp Manager.
5. Decidir Alexis Salazar (IA o remodelación).

### Textos propuestos (esperan el «dale»)
- `aiuda_retomar_propuesta` (Marketing, es): «Hola {{1}}, soy Byron Cujano de AiUDA. Retomo la propuesta {{2}} que preparamos para {{3}}.
  ¿Te parece si agendamos 15 minutos esta semana para resolver tus dudas y definir el arranque? Si prefieres no recibir más mensajes, responde
  SALIR.» Ejemplo: Victor / AIU-2026-0127 / DKB courier.
- `aiuda_seguimiento_cliente` (Marketing, es): «Hola {{1}}, sigo pendiente del proyecto de IA para {{2}}. Si quieres retomarlo, responde a
  este mensaje y lo vemos juntos en una llamada corta. Si prefieres no recibir más mensajes, responde SALIR.»
- Respuesta automática cuando el cliente escribe: «Gracias, {nombre}. Ya le pasé tu mensaje a Byron y te responde él mismo por aquí.»
