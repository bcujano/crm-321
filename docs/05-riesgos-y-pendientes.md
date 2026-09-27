# 05 · Riesgos y pendientes

> **⚠ Esta lista está fusionada en [`12-pendientes.md`](12-pendientes.md), que es la que manda.**
> Se conserva por su detalle técnico de cada riesgo y por el historial de cerrados, pero **para saber
> qué hacer ahora se lee el 12**, no esta tabla.

Prioridad: **P1** = atender esta semana · **P2** = este mes · **P3** = cuando haya tiempo.
Al cerrar un punto, muévelo a la sección "Cerrados" con la fecha.

## Riesgos abiertos

### R1 · P1 · Claves expuestas sin rotar
La clave de OpenAI, el **App Secret** de la app de Meta y un token de usuario están en texto plano en el workflow apagado `5CujrBJuBkWOIXzx` y en sus ~4.900 ejecuciones guardadas. Cualquiera con acceso a n8n puede leerlas.
- **Estado:** riesgo aceptado por el dueño el 2026-09-19.
- **Para cerrarlo (15 min, $0):**
  1. OpenAI → platform.openai.com → API keys: crear una clave nueva, ponerla en la credencial `OpenAi account` y revocar la vieja.
  2. Meta → app 934427546121953 → Configuración → Básica → **Restablecer** el App Secret. El token de página actual sigue funcionando.
  3. Borrar el workflow viejo o, al menos, quitar las claves de su código.
- **Antes de pasar a procesos corporativos**, esto debe estar cerrado: nadie más debería tener acceso a n8n mientras esas claves sigan visibles.

### R2 · P1 · El agente de WhatsApp no registra actividad
`iAgente 321 INMO V2` está activo, pero n8n **no tiene ninguna ejecución registrada**. Lo dispara Chatwoot en `/webhook/chatwoot-inmobiliaria`. Posibles causas: Chatwoot no tiene configurado ese webhook, la bandeja de WhatsApp en Chatwoot está desconectada, o el agente vive en otro lado. Hay que verificarlo, porque se asume que WhatsApp "ya está cubierto".
- **Consecuencia:** **Chatwoot NO se debe apagar** hasta aclarar esto, porque es la tubería del WhatsApp.

### R3 · P2 · El webhook no valida la firma de Meta
Cualquiera que conozca la URL `/webhook/meta-social` puede enviar eventos falsos. El impacto es bajo, porque el bot solo puede responder a comentarios y chats de la propia página, pero podría provocar respuestas o gasto de OpenAI no deseados.
- **Solución:** validar el header `X-Hub-Signature-256` con el App Secret, idealmente después de rotarlo (R1). Requiere que el webhook guarde el cuerpo crudo de la petición.

### R4 · P2 · El acceso a datos del token de usuario de Meta venció
`data_access_expires_at` del token de usuario fue el 2026-07-08. El token de página sigue funcionando para responder, pero Meta puede empezar a negar lecturas. Si el chequeo diario empieza a fallar, seguir el runbook 3.3. Conviene reautorizar la app de forma preventiva.

### R5 · P2 · La cuenta de Railway no tiene 2FA
Railway es donde vive toda la infraestructura: n8n, Chatwoot y el generador. Activar la verificación en dos pasos en railway.com → Account → Security. Costo: $0.

### R6 · P3 · Estado compartido sin bloqueo
La deduplicación y la pausa humana usan el *static data* de n8n. Dos eventos simultáneos pueden pisarse. Con el volumen actual es poco probable. Si el volumen crece, migrar ese estado a una tabla de Postgres.

## Pendientes

| # | Prioridad | Tarea | Costo |
|---|---|---|---|
| T0 | P1 | **Byron revisa y aprueba el Plan de octubre** en Marketing iA → Estrategia → Plan del mes | $0 |
| T15 | P3 | R-F3-1: el Director no siempre cumple el ritmo (5+2 por semana) a la primera. Si vuelve a pasar el día 24, agregar en el motor un conteo por semana que reintente una vez | $0 |
| T4 | P2 | **Registrar cada interacción del bot** (canal, cliente, mensaje, respuesta, fecha) en Postgres o Google Sheets. Hoy solo queda en el historial de n8n, que se purga. Es la base para medir leads por canal y para un CRM corporativo | $0 |
| T5 | P2 | Eliminar el servicio `webhook-321inmo` de Railway (sin despliegue, solo reserva el dominio) | $0 |
| T6 | P2 | Apagar `Agente Social 321 - FB & IG V2.0` (activo, pero nunca recibe eventos) | $0 |
| T7 | P2 | El último commit en GitHub (`78e537f`, fix de memoria en video) **no está desplegado**: Railway corre `5628097`. Revisar en Railway si el despliegue falló | $0 |
| T8 | P2 | Respaldo automático semanal de **todos** los workflows de n8n (requiere crear una API key de n8n) | $0 |
| T9 | P3 | Evaluar bajar la frecuencia de `Publicar Programadas` y `Seguimiento Automático` (cada 2 min cada uno, ~700 ejecuciones/día en total) | Ahorro menor en Railway |
| T10 | P3 | Revisar el tono de las respuestas: en las primeras pruebas reales la IA empezó con "¡Por supuesto!" y "¡Claro!", aperturas genéricas que el prompt intenta evitar | $0 |
| T12 | P2 | Confirmar el precio de la Suite Cabina ($10.000 en el CRM vs $16.000 en un post) | $0 |
| T13 | P3 | Borrar el avatar viejo "Byron" (`c642740d-…`) desde la web de Higgsfield | $0 |
| T14 | ✅ | **Hecho el 2026-09-26.** El CRM está en `bcujano/crm-321` al día (`9a23163`), con las 12 etiquetas de restauración subidas. Byron lo autorizó en sesión | $0 |

## Cerrados

| Fecha | Punto |
|---|---|
| 2026-09-19 | Fase 3 activada: SQL 032, primera medición, Plan de octubre en borrador, workflow Director activo |
| 2026-09-19 | El día 24 el Director podía pisar un plan aprobado → corregido (commit `0f31313`) |
| 2026-09-19 | R1: claves rotadas por Byron |
| 2026-09-19 | R2: agente de WhatsApp verificado funcionando por Byron |
| 2026-09-19 | T11: Higgsfield integrado (Fases 1 y 2 de Marketing iA en producción) |
| 2026-09-19 | T1: prueba del correo de alertas ejecutada con éxito (ejecución `385825`) |
| 2026-09-19 | Bot fallando 1 de cada 6 ejecuciones por timeout → reemplazado por webhooks |
| 2026-09-19 | DMs de Instagram sin automatizar → automatizados |
| 2026-09-19 | Webhook de Meta apuntando a un servicio muerto → reapuntado a n8n |
| 2026-09-19 | Sin alertas ante fallas → alertas por correo + chequeo diario |
| 2026-09-19 | Cambios sin guardar que rompían el despliegue de `postpro-321` → revertidos y archivados como parche |
