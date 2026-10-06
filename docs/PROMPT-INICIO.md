# Prompt para iniciar la próxima sesión

Copia y pega esto tal cual:

---

Continuamos el CRM 321 y AiUDA Academy exactamente donde quedamos el 2026-10-05 (noche). Estás en `C:\dev\crm-321`.

LEE EN ESTE ORDEN ANTES DE HACER NADA: (1) `docs/HANDOFF.md` (estado exacto, decisiones y pendientes numerados; manda sobre todo), (2) `docs/15-whatsapp-academy.md` (número propio, agente de toda la academia, plantillas), (3) `docs/14-diseno-landings.md` (obligatoria antes de tocar diseño: los 10 estilos son diseños distintos), (4) `docs/13-academy.md`, (5) `CLAUDE.md` y tu memoria. No me preguntes qué existe ni qué falta: está ahí; investiga el código, n8n, Supabase, Vercel y Meta tú mismo. Solo pregúntame decisiones de negocio que no estén resueltas.

REGLAS: rápido y optimizando tokens; dime qué vas a ejecutar antes de hacer cambios grandes; n8n siempre con respaldo, sin tocar el agente de producción de 321 y citando mi autorización; el SQL lo pego yo; muestra el costo de IA antes de gastar; reglas A–I del CLAUDE.md; WhatsApp primero y costo cero (nunca escribimos primero, plantillas apagadas); precio publicado = tarjeta, efectivo = descuento (nunca «recargo»); ninguna letra sobre la foto del hero; todo premium; verifica con capturas reales (1440 y 390, Playwright contra el servidor local seguro); datos y usuarios temporales que se borran; nunca dispares Pixel ni WhatsApp reales en pruebas; al terminar cada bloque `npx tsc --noEmit`, `npx next build` (revisa que no diga «Build error»), etiqueta de git, `npx vercel --prod --yes` y verifica en producción. Responde en español, directo, sin relleno.

QUÉ HACER: 1) corre los 3 comandos de HANDOFF §7 y confírmame en 5 líneas que el estado coincide (incluye cuántas personas reales hay en `academy_leads` y si «Probar PayPhone» ya da verde); 2) pregúntame solo lo que siga abierto de HANDOFF §4.A (empezando por: ¿borro los datos de prueba?, ¿PayPhone ya está con el token de la app «AiUDA ACADEMY» en Producción?, ¿confirmo la fórmula ×1,06 con centavos?); 3) ejecuta HANDOFF §4.B en orden; 4) al final actualiza `HANDOFF.md`, `12-pendientes.md`, `13-academy.md`, `14-diseno-landings.md` y `15-whatsapp-academy.md`, y déjame el prompt de la siguiente sesión.

Empieza ya.

---
