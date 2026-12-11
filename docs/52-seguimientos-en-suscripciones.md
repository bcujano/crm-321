# 52 · Seguimientos automáticos en las suscripciones (y suscripción vs sistema propio) — 2026-12-11

Respuesta a Byron: «¿cómo funcionarían los seguimientos automáticos en las suscripciones, cómo se envían, plantillas de Meta y todo eso?». **Es una propuesta de diseño; nada de esto está construido todavía.** Por eso el plan Leyenda (donde viven el agente y los seguimientos) sale «muy pronto».

## 1 · Cómo funciona hoy en 321 (referencia)
1. El CRM agenda cada paso en `scheduled_follow_ups` (secuencias por etapa y la nutrición sin fin de `lib/cadencia.ts`; ver doc 22).
2. El envío lo hace n8n (flujo «Seguimiento Automático 321 V6.1»): toma lo vencido, respeta la ventana de 8:00 a 22:00 (hora de Ecuador) y manda por la API de WhatsApp (Meta) a través de Chatwoot.
3. Fuera de las 24 h desde el último mensaje del cliente, WhatsApp **solo deja enviar plantillas aprobadas por Meta** (las `crm321_*`). Dentro de las 24 h se manda texto libre.
4. Si el cliente responde, entra por el webhook del CRM: se clasifica (baja, pausa de 45 días, interés) y el agente sigue la conversación. «No me escriban» corta todo.
5. Política vigente de Byron: el lead escribe primero y las plantillas fuera de ventana están apagadas hasta que se pague Meta; mientras tanto solo salen los seguimientos que caen dentro de la ventana de 24 h.

## 2 · Reglas de Meta que no cambian (valen para 321 y para cualquier suscriptor)
- El número debe ser de la empresa que escribe (WhatsApp Business Platform), con su negocio verificado en Meta.
- **Ventana de 24 h:** abierta cuando el cliente escribe. Dentro, texto libre. Fuera, plantilla aprobada.
- **Plantillas:** categorías utilidad, marketing y autenticación. Cada una se envía a aprobación a Meta y puede ser rechazada. Las de marketing exigen que la persona haya aceptado recibirlas.
- **Costo:** Meta cobra las plantillas al dueño de la cuenta de WhatsApp Business, según categoría y país (las tarifas vigentes se consultan en Meta; aquí no fijo cifras). La conversación que el cliente inicia dentro de la ventana no lleva cobro de plantilla.
- **Calidad y límites:** si muchos clientes bloquean o reportan, Meta baja la calidad del número y limita cuántos mensajes puede mandar por día.

## 3 · Cómo sería en una suscripción (plan Leyenda)
**Principio:** cada empresa usa SU número, SU cuenta de Meta y SUS llaves de IA. Nada pasa por el WhatsApp de 321 ni se cobra a Byron.

1. **Conectar su WhatsApp.** En Configuración → WhatsApp la empresa conecta su número. Dos caminos:
   - **Asistido (recomendado para empezar):** el equipo conecta con ella el número y el token permanente de su cuenta de Meta durante la **semana de ajustes** que incluye Leyenda. Las credenciales se guardan cifradas por empresa (igual que las llaves de IA).
   - **Autoservicio (Embedded Signup):** inicio de sesión con Facebook dentro del sistema. Exige que Aiuda se registre como *Tech Provider* en Meta (verificación del negocio y revisión de la app: toma semanas). Es la meta de largo plazo.
2. **Entrada.** Un solo webhook de la plataforma recibe los mensajes de todas las empresas y los entrega a cada una según el identificador del número (`phone_number_id`).
3. **Salida.** Para que escale, el envío deja de depender de n8n: un proceso del CRM recorre los seguimientos pendientes **de cada empresa** (siempre acotado a ella), respeta los horarios y el límite diario de esa empresa y envía:
   - dentro de la ventana de 24 h → texto libre del agente;
   - fuera de la ventana → una plantilla **aprobada de esa empresa**, solo si la empresa activó las plantillas (por defecto apagadas: solo ventana de 24 h, como hoy en 321).
4. **Plantillas.** Pantalla «Plantillas» por empresa: parte de una biblioteca en español sin marca (adaptada de las 41 de 321), la empresa la personaliza, el sistema la envía a aprobación a Meta con su cuenta y muestra el estado (pendiente, aprobada, rechazada). Solo se usan las aprobadas.
5. **Protecciones por defecto:** cancelar y no volver a escribir ante «stop / no me escriban», pausa si dicen «ahora no», máximo de intentos, nada de urgencias falsas (reglas del doc 22).
6. **Costos:** WhatsApp lo cobra Meta a la empresa; la IA, su proveedor; la suscripción es solo por el sistema.

## 4 · Qué falta construir (en orden)
1. Tabla de credenciales de WhatsApp por empresa (cifradas) y pantalla de conexión.
2. Webhook multiempresa por `phone_number_id`.
3. Remitente propio del CRM, por empresa, con horarios y límites (reemplaza a n8n para las suscripciones; n8n sigue para 321).
4. Plantillas por empresa (crear, enviar a Meta, estado).
5. Cadencia por empresa (hoy `lib/cadencia.ts` y los cron son de 321).
6. Bandeja de conversaciones por empresa (hoy Chatwoot compartido de 321).
7. Migrar a las llaves propias los sitios de IA que faltan (marketing, municipio, agente) y probar con dos empresas.

**Decisión para Byron:** empezar asistido (semana de Leyenda) y registrar a Aiuda como Tech Provider en paralelo. Recomiendo empezar el trámite de Tech Provider ya, porque es lo que más tarda.

## 5 · Suscripción vs sistema propio (plan Empresas)
Tabla completa en la landing (`components/sistema/Comparativa.tsx`). Lo que las suscripciones **no** tienen y el sistema propio **sí**: tu marca y dominio; base de datos y servidores solo tuyos; instalación y puesta en marcha por el equipo; personalización a la medida del proceso; WhatsApp y agente con tu protocolo; llamadas con IA entrantes y salientes; integraciones con tu web, portales o ERP; agentes con instrucciones totalmente tuyas; usuarios sin tope; actualizaciones por versión acordada; soporte con contrato y tiempos de respuesta; respaldos propios. Precio: desde $2.500 de instalación + desde $150 al mes (plan `EMPRESAS`, `sql/124`).
Nota de precios: el catálogo de AiUDA todavía dice $3.500 de instalación para `CRM_BASICO`; si el desde $2.500 aplica a todo el catálogo, hay que alinearlo en Mi página → Precios (un solo lugar por precio).
