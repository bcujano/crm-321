# 22 · Seguimiento perpetuo (2026-10-19)

## Regla de Byron
A un lead **no se le suelta nunca** (dure un año o diez) hasta que pida expresamente que no lo contactemos, o cierre como ganado. «Perdido» no es baja: pasa a nutrición de largo plazo.

## Cómo funciona
- **Fase intensiva**: pasos de la secuencia de su etapa (`follow_up_sequences`): nuevo → `post_nuevo`, contactado → `post_contacto`, calificado → `post_calificado`, cotizado → `post_cotizacion`, videollamada → `post_videollamada`, negociación → `post_negociacion`, perdido → `perdido_nutricion`.
- **Nutrición sin fin** (`src/lib/cadencia.ts`): tras el último paso, a los 30, 60, 90 días y luego cada 45 días. Un año por delante en `scheduled_follow_ups`; el cron `/api/cron/cadencia` (14:15 UTC) renueva el horizonte e inscribe leads sin cadencia en oleadas (`automatizaciones.reactivacion.config.max_por_dia`, hoy 10; la automatización está **apagada** hasta que Byron la encienda en el Panel de Control).
- **Plantilla de cada paso**: `plantillaDelPaso` (`inmo-plantillas-copy.ts`). En la nutrición rota 8 plantillas `crm321_nutre_*` y no repite una que el lead ya recibió mientras queden otras. Si la elegida no está aprobada por Meta, se usa `crm321_general_retomar`.
- **Baja y pausa** (`/api/chatwoot-estado` → `clasificarRespuesta`): «no me escriban», «ya no me interesa», «no más mensajes», «stop»… → `leads.no_contactar` (SQL 052) y se cancela todo. «Ahora no / más adelante» → pausa 45 días. Cualquier otra respuesta → pausa 3 días (que hable una persona). `due_follow_ups` no devuelve leads dados de baja ni en pausa.
- **Inscripción de leads antiguos**: primero una plantilla de reactivación (rotan 3 ángulos) y la secuencia arranca 7 días después.

## Plantillas (41 en total; 20 nuevas el 2026-10-19, en revisión de Meta)
`nuevo_*` (4), `calificado_*` (4), `negociacion_*` (4), `nutre_*` (8). Cada una lleva en el código su `objetivo` y su `principio`.

## Técnicas aplicadas (siempre con hechos verdaderos)
Preguntas calibradas y «¿sería mala idea…?» (Voss) · etiquetado · resumen que provoca un «eso es» · cierre de alternativas · cierre asuntivo suave · anticipar la objeción (Sandler/Challenger) · reciprocidad · brecha de curiosidad · aversión a la pérdida con hechos · prueba social solo real · autonomía y salida digna.
**No se usa**: urgencia o escasez falsa, cifras o testimonios inventados. Meta penaliza el número y la confianza se pierde.

## Audio, video y documentos
WhatsApp **no admite audio como encabezado de plantilla** (solo texto, imagen, video y documento). Estrategia: la plantilla lleva un botón («Escuchar audio», «Mándalo», «Envíalo»); al tocarlo se abre la ventana de 24 h y entonces sí se envía el audio/video/PDF como mensaje libre. Los pasos de secuencia tienen `media_url`/`media_tipo` para imagen y video dentro de la ventana.
Pendiente: biblioteca de recursos (audios, casos con fotos, guías) en el CRM y respuesta automática al tocar el botón.

## Para activar
1. Byron pega `sql/052_no_contactar.sql`.
2. Esperar aprobación de las 20 plantillas nuevas (Seguimientos → Plantillas).
3. Confirmar que n8n V6.1 es el flujo activo (los envíos recientes quedaron trazados en `seguimiento_envios`).
4. Encender «reactivacion» en el Panel de Control: inscribe 10 leads por día.
