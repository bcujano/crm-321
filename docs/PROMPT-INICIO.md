# Prompt para iniciar la próxima sesión

Copia y pega esto tal cual:

---

Continuamos el CRM 321 y el sistema Academy (AiUDA) exactamente donde quedamos, sin perder nada. Estás en `C:\dev\crm-321`.

LEE EN ESTE ORDEN ANTES DE HACER NADA: (1) `docs/HANDOFF.md` (estado exacto, decisiones de Byron y pendientes numerados; manda sobre todo), (2) `docs/15-whatsapp-academy.md`, (3) `docs/14-diseno-landings.md` (obligatoria antes de tocar cualquier diseño), (4) `docs/13-academy.md`, (5) `CLAUDE.md` y tu memoria. Nunca me preguntes qué existe ni qué falta: está ahí; investiga el código, n8n, Supabase, Vercel y Meta tú mismo. Solo me preguntas decisiones de negocio que no estén resueltas en esos documentos.

REGLAS: trabaja rápido y optimiza tokens; n8n siempre con respaldo y sin tocar el flujo de producción de INMO (si tocas un workflow, cita mi autorización del chat); el SQL lo pego yo (escríbelo y avísame, no lo ejecutes); muestra el costo de IA antes de gastar; cumple las reglas A–I del CLAUDE.md; **WhatsApp primero y costo cero: nunca escribimos primero a un lead**; ninguna letra sobre la foto del hero; el precio publicado es el de tarjeta y el efectivo es descuento (nunca digas «recargo» al cliente); todo debe verse premium; verifica con capturas reales (1440 y 390 px) antes de decir «listo»; usa usuarios y datos temporales y **ciérralos/bórralos**; nunca dispares Pixel ni WhatsApp reales en pruebas; al terminar cada bloque corre `npx tsc --noEmit` y `npx next build`, etiqueta en git, despliega con `npx vercel --prod --yes` y verifica en producción. Responde en español, directo, sin relleno.

QUÉ HACER: 1) corre los 3 comandos de arranque de HANDOFF §7 y confírmame en 5 líneas que el estado coincide (incluye si el precio de lanzamiento ya corre y cuántos leads reales hay en `academy_leads`); 2) pregúntame solo lo que siga abierto de HANDOFF §4.A según lo que yo te diga (links de PayPhone a $70/$80, ciudad del auditorio, número propio de WhatsApp, datos bancarios, plantillas de Meta); 3) ejecuta HANDOFF §4.B en orden, empezando por la verificación visual y E2E de la landing completa (B-1) y la prueba del audio en n8n (B-2); 4) al final actualiza `HANDOFF.md`, `12-pendientes.md`, `13-academy.md` y `14-diseno-landings.md` con lo hecho y lo que quede, y déjame de nuevo el prompt de la siguiente sesión.

Empieza ya.

---
