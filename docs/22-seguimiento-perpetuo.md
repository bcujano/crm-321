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

## Escalera del cierre (2026-10-20)
Cada secuencia sube un peldaño: interés → datos clave → llamada → propuesta → decisión. Pedido explícito de siguiente paso: nuevo d7/d14 (conversar y audio), calificado d2 (llamada de 15 min), cotizado d10 (videollamada), contacto d30 (reservar videollamada), negociación d1/d4/d9/d16 (objeción real, resumen, fecha de arranque, salida digna). La nutrición mantiene el vínculo y reabre la escalera cuando responden.
El agente de WhatsApp sigue la misma escalera y FILTRA: `src/lib/agente-protocolo.ts` (descubrimiento, puntaje 1-10 con A/B/C, filtros duros, objeciones, cierre con dos opciones). Se agrega a «DATOS DEL CRM» en cada mensaje: se mejora aquí, sin tocar n8n.

## n8n (2026-10-20)
Flujo `iAgente 321 INMO V2` (id kdtUTHuszghCNPQ1): único cambio, nodo «Contexto CRM» manda también `telefono` (dentro de try/catch). Versión nueva activa: c95304de-a070-4a10-8f83-0373fc3eb059. Reversa: restaurar a4aca48d-5329-43e5-802f-102bdaf8455c. Respaldo completo: `docs/n8n/agente-321-inmo-v2-respaldo-2026-10-20.json`.

## Arranque (2026-10-21)
- Todos los leads (salvo ganados y clientes de AiUDA/Creator, tags `creator`/`aiuda`) pasaron a «nuevo» y recibieron la reactivación + secuencia `post_nuevo` en oleadas: **9:00 y 20:00 hora de Ecuador, 35 leads cada una** (`/api/cron/cadencia`, automatización `reactivacion`). Primera oleada: 2026-10-21. Respaldos en `Documentos\respaldos-crm321`.
- Tipos nuevos de lead (clasificación `lib/clasificacion.ts`): `turistico` (Airbnb, hotel, hostal), `aporte_terreno`, `venta_terreno`. Cada uno con su secuencia (`nuevo_turistico`, `nuevo_aporte`, `nuevo_venta`: días 1, 3, 7 y 14 + nutrición), 12 plantillas y textos de botones. Un lead nuevo queda con su secuencia desde que se crea.
- Agente: protocolo por tipo en `lib/agente-protocolo.ts` (preguntas, puntaje A/B/C y qué NO prometer).
- Historia por lead (SQL 058): `scripts/generar-historia-leads.mts` deja la frase de su proyecto y un resumen que leen las plantillas y el agente.

## Mejora continua (2026-10-21, SQL 059)
- **Aprendizaje diario** (`lib/aprendizaje.ts`, cron 8:00 Ecuador, panel Seguimientos → Aprendizaje): mide ayer (envíos, entregas, respuestas, fallas, frustración), la IA analiza y propone. Reglas de conducta de riesgo bajo para el agente se activan solas (`agente_reglas`, visibles y apagables); lo demás se aprueba con un clic. Las reglas activas se suman al protocolo del agente en cada mensaje.
- **Vigilancia cada ~10 min** (`lib/vigilancia.ts`, colgada del pulso de n8n a `due_follow_ups`): aviso si un lead que respondió espera más de 10 min; recordatorio de cada cita 30 min antes con su enlace (y aviso si no tiene enlace).
- **Escalamientos**: aviso inmediato a dirección (`chatwoot-estado`, eventos `conversation_updated` y la nota «ESCALADO A HUMANO»).
- **Leads prioritarios** (cita, videollamada o cotización previas): los atiende una persona primero; etiqueta `prioridad`, sin seguimiento automático.

## Cierre 2026-10-21 (estado final)
- 53 plantillas `crm321_*` APROBADAS (las 12 de turismo/aporte/venta incluidas). Estado: `npx --yes tsx --env-file=.env.local scripts/estado-plantillas-nuevas.mts`.
- Tiempo real: `lib/useVivo.ts` (pantallas) y `moverPipeline()` en `lib/vigilancia.ts` (re-evalúa la etapa de los leads con actividad o cita en los últimos 20 min, en cada pulso de n8n). `alRecibirMensaje` sigue moviendo la etapa por cada mensaje del agente.
- «¿Qué está funcionando?» (`lib/rendimiento-seguimientos.ts`): la cobertura es «leads hoy en la etapa vs. con seguimiento en curso»; ya no cuenta cambios históricos.
- **Regla de Byron: ninguna plantilla ni mensaje a clientes se envía sin su visto bueno explícito.**

## Cambios del 2026-10-23 (pedido de Byron)
- **Baja**: la PRIMERA vez que un lead pide no ser contactado NO se suelta: pausa de 45 días y se retoma con un solo mensaje suave (`aplicarBaja` en `lib/cadencia.ts`, actividad con `metadata.recontacto`). La SEGUNDA vez (o una orden de dirección) es baja definitiva (`no_contactar`). Riesgo avisado a Byron: seguir escribiendo a quien pidió la baja puede dañar la calidad del número de WhatsApp.
- **Pausa**: `leads.pausa_hasta`; lo pendiente se corre a esa fecha y `due_follow_ups` no entrega al lead mientras dure; termina sola. «Reanudar ahora» (Control) la termina antes.
- **Oleadas**: 9:00 y **19:00** Ecuador (crons `0 14` y `0 0` UTC), **1 min** entre leads (`ESPACIADO_OLEADA_MIN`), 35 por oleada (`automatizaciones.reactivacion.config.max_por_dia`). Envío de **8:00 a 22:00** (`lib/ventana-envio.ts` y nodo «Horario Laboral» de n8n V6.1: versión nueva f2c14d46…, reversa a la activa anterior 0e7b2b0f-ba65-4732-a738-53c7fc2276ae).
- **Control** (`Seguimientos → Control`, `/api/seguimiento/control`): vencidos con su causa (espera horario, sale en el próximo ciclo, atrasado, pausa, baja), pausas, bajas, fallidos y botones (enviar ahora, reprogramar, cancelar, reanudar, reactivar baja, reintentar, lanzar oleada). La alerta «Seguimientos vencidos» de Hoy solo cuenta atrasos de más de 20 min dentro del horario.
