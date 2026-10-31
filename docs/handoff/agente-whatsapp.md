# HANDOFF · Agente de WhatsApp y seguimiento

> Lo vigente de esta área, lo más nuevo arriba. **Una sesión que trabaja en esta área escribe aquí** (sección nueva arriba,
> con fecha y «LEER si…»), no en `docs/HANDOFF.md`. Reglas entre sesiones: `CLAUDE.md` → «Trabajo entre sesiones».

## §0.15 · 2026-10-27 — Agente de WhatsApp: una sola voz (LEER si tocas el agente)

- **Control fijo de citas (2026-10-29)** — `lib/control-citas.ts`, lo llama el supervisor en vivo antes de enviar: si la respuesta afirma una cita («queda confirmada», «he reservado», «nos vemos el…») se busca su evento por el teléfono. Existe → sale. No existe y la fecha se entiende → el sistema crea el evento + la cita del CRM y avisa. No se entiende, ya pasó o choca con una cita recién creada → NO sale el «confirmada»: se pregunta día y hora exactos y se avisa a dirección. Origen: a Vanesa le confirmó «hoy a las 14:00» sin crear el evento porque el contexto traía un «hoy a las 14:00» del martes sin fecha; ahora los mensajes enviados van con fecha (solo los de 3 días) y la ficha marca citas pasadas y «SIN CITA FUTURA». La memoria del agente vive en el Postgres de n8n (`n8n_321inmo_chat_histories`), no en Supabase: los mensajes manuales llegan al agente por el contexto.
- **Instrucciones únicas** en `src/lib/agente-prompt.ts` (`PROMPT_AGENTE_N8N`). Están puestas tal cual en n8n, flujo `iAgente 321 INMO V2` (kdtUTHuszghCNPQ1), nodo «Agente Arqui 321» → mensaje de sistema. Modelo del nodo «OpenAI Arqui»: **gpt-4.1**. Versión activa 5bb2db63…; **respaldo para volver atrás: 96e32142-79d8-4a04-a09c-c0881df77298**. Si cambias el prompt, cámbialo en el archivo y copia el resultado al nodo (las dos cosas, iguales).
- El CRM (`contextoAgente`, `/api/agente/contexto`) ahora manda **solo datos** (catálogo, ficha, anuncio, seguimiento, reglas aprendidas). Se borró `lib/agente-protocolo.ts`: ya no hay un segundo juego de reglas que choque.
- **Supervisor en vivo sin IA**: `/api/supervisor/mensaje` modo `vivo` solo aplica dos filtros fijos (quita enlaces de Google Calendar y cierres pasivos «quedo atento / cuando tenga claridad»). La revisión con gpt-4.1-mini queda solo para seguimientos automáticos.
- Prueba de modelos (40 casos reales, sin mensajes a clientes, juez gpt-4.1): agente anterior 3,2/10 · gpt-4.1-mini 6,9 · **gpt-4.1 7,8** · Claude Haiku 5.5 8,2 · Sonnet 5.5 7,1. Costo por mensaje: 4.1 ≈ 0,011 USD; Haiku ≈ 0,001.
- Pendiente: Byron recarga Anthropic → repetir la prueba con calendario real y dos jueces (Opus + gpt-4.1) → si se confirma, pasar a Haiku (credencial Anthropic en n8n). Panel «Calidad del agente» en tiempo real. Borrar la ruta temporal `/api/agente/prueba-modelos` al terminar.

