# 19 · Seguimiento trazable y plantillas `crm321_*` (2026-10-10)

## Por qué
Las secuencias antiguas no llegaban: el paso fuera de 24 h usaba una plantilla genérica y nada medía la entrega.
Ahora **cada envío queda registrado** (qué plantilla, si llegó, si lo leyeron, si falló y por qué, si respondió, qué botón tocó).

## Piezas
- **Plantillas**: `src/lib/inmo-plantillas-copy.ts` (21, todas con prefijo `crm321_`; Meta no admite espacios ni guiones). Crear/reenviar: `scripts/inmo-plantillas/crear-plantillas.mts` (`--crear`). Estado en CRM → Seguimientos → Plantillas.
- **Decisión de envío** (la toma el CRM, no n8n): `GET /api/webhook?type=due_follow_ups` devuelve por seguimiento `decision` (`texto_libre` dentro de 24 h, `plantilla` fuera), `plantilla_*`, `plantilla_aprobada`.
- **Registro**: `POST /api/webhook` acción `envio_whatsapp` → `seguimiento_envios` (SQL 047, lo pega Byron). `src/lib/trazabilidad.ts`.
- **Entrega y respuesta**: segundo webhook de Chatwoot (id 4) → `/api/chatwoot-estado` (firma HMAC, secreto en `CHATWOOT_WEBHOOK_SECRET`). Para deshacer: borrar el webhook 4 en Chatwoot.
- **Panel**: Seguimientos → «¿Qué está funcionando?» muestra entrega por plantilla.
- **n8n**: `Seguimiento Automatico 321 V6.1 (trazable)` id `xBmNcOiaWP9YxBCP`, **inactivo**. Copia de V6.0 (`NRQQa549NaWIYh1K`, intacto, versión `a8b9545a-67e0-4e5a-9fb0-fb4328373968`). Respaldo del código: `docs/n8n/seguimiento-v61.sdk.txt`. Envía todo por Chatwoot (inbox 1).

## Principios del copy (persuasión honesta)
Reciprocidad (dar una idea útil primero), compromiso (preguntas de sí pequeñas), prueba social solo con casos reales, aversión a la pérdida (costo real de esperar), preguntas «¿te parece mal si…?» (Voss), bucle abierto, autoridad con hechos, autonomía (siempre una salida cómoda).
Nada de urgencia falsa, cifras inventadas ni presión engañosa: Meta rechaza y quema la reputación del número. Cada plantilla lleva `principio` y `objetivo` en el código.

## Para activar (orden)
1. Byron pega `sql/047_trazabilidad.sql`.
2. Esperar aprobación de Meta de las 21 (Seguimientos → Plantillas).
3. Prueba real con UNA plantilla a su número (autorizar) y revisar que Chatwoot respete `processed_params`.
4. Desactivar V6.0 y activar V6.1 (nunca los dos a la vez). Reversa: desactivar V6.1, activar V6.0.
5. Reactivar leads antiguos por oleadas pequeñas.
