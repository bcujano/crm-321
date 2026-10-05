# 15 · WhatsApp de Academy: la persona escribe primero + número propio + plantillas

## 1 · Regla (Byron, 2026-10-05)
**Nunca escribimos primero.** La persona abre la conversación (botón de la landing con el mensaje listo y la referencia `ACA-<slug>-<id>`); así Meta no cobra la apertura y el agente responde gratis durante 24 h. Si compra, también escribe primero: el link de pago y los datos de transferencia solo se entregan dentro de esa conversación.

Cómo está implementado:
- Landing: «Pagar ahora», la barra fija y el resultado del diagnóstico llevan a una pantalla «Asegura tu lugar por WhatsApp» con dos botones (tarjeta o efectivo/transferencia) que abren WhatsApp con el mensaje listo.
- `/pagar/<inscripción>` exige que la persona ya haya escrito (`academy_leads.ultimo_inbound_at`); si no, vuelve a la landing con el aviso «escríbenos primero».
- Los mensajes programados (recordatorios) solo salen **dentro de la ventana de 24 h**. Fuera de ella quedan marcados «fallido · sin ventana» y no se envía nada (costo cero). Se programan cuando la persona escribe por primera vez; el saludo lo da el agente.
- El agente nunca habla de «recargo»: el precio publicado es el de tarjeta y el efectivo/transferencia se presenta como descuento.

## 2 · Fase de plantillas (preparada, APAGADA)
Se activa con `ACADEMY_PLANTILLAS_ACTIVAS=1` en Vercel. Entonces, si la ventana está cerrada, `notificar.enviarWhatsApp` usa la plantilla ya aprobada `seguimiento_personalizado_321` (un parámetro) y Meta cobra el envío. Plantillas recomendadas para registrar en Meta (categoría **Utilidad**, español):
1. `academy_recordatorio_pago` — «Hola {{1}}, tu lugar en {{2}} sigue apartado. Escríbenos «LISTO» y te enviamos tu link de pago.» (pide respuesta: reabre la ventana).
2. `academy_pago_confirmado` — «Hola {{1}}, recibimos tu pago de {{2}}. ¡Tu lugar en {{3}} está confirmado! Fecha: {{4}}.»
3. `academy_recordatorio_curso` — «Hola {{1}}, tu taller {{2}} es {{3}} a las {{4}} en {{5}}. Responde «CONFIRMO» para asistir.»
4. `academy_post_curso` — «Hola {{1}}, gracias por asistir a {{2}}. ¿Te cuento cómo aplicarlo en tu negocio? Responde «SÍ».»
Mientras no estén aprobadas y activadas, esos mensajes no salen.

## 3 · Número propio de Academy con su propio agente (SÍ es posible)
El agente de n8n sigue siendo subagente del enrutador de 321, pero con su número y su API de WhatsApp.
**Lo que hace Byron:**
1. En Meta Business → WhatsApp Manager: agregar un **número nuevo** a la cuenta de WhatsApp Business (verificación por código) y anotar su **Phone Number ID**.
2. En Chatwoot: **Nueva bandeja → WhatsApp Cloud** con ese número (Phone Number ID, token de sistema, webhook que Chatwoot indica) y anotar el **ID de la bandeja (inbox)**.
3. Pasarme: Phone Number ID, token del sistema (a Vercel: `ACADEMY_WA_PHONE_ID`, `ACADEMY_WA_TOKEN`) e ID de la bandeja.
**Lo que hago yo (ya preparado en código):** los envíos de Academy usan `ACADEMY_WA_PHONE_ID`/`ACADEMY_WA_TOKEN` si existen; falta cambiar en el router (n8n `AQnDCBqaYJDmzOuK`) una regla: si `conversation.inbox_id` = bandeja de Academy → mandar directo al agente de Academy (sin adivinar por palabras clave); y poner el número nuevo en Academy → Configuración (WhatsApp de la marca) para que los botones de la landing lo usen. La respuesta del agente sale por Chatwoot en esa misma bandeja, o sea, con el número de Academy.
