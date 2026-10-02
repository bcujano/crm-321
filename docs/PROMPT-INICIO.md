# Prompt para iniciar la próxima sesión

Copia y pega esto tal cual:

---

Continuamos el CRM 321 y el sistema Academy (AiUDA) sin pausa. Estás en `C:\dev\crm-321`.

LEE, EN ESTE ORDEN, ANTES DE HACER NADA: (1) `docs/HANDOFF.md` (estado exacto y pendientes numerados, manda sobre todo lo demás), (2) `docs/13-academy.md`, (3) `CLAUDE.md`. Nunca me preguntes qué existe ni qué falta: está ahí; investiga el código, n8n, Supabase y Vercel tú mismo. Solo me preguntas decisiones de negocio que no estén resueltas en esos documentos.

REGLAS: n8n siempre con respaldo y sin tocar el workflow de producción; el SQL lo pego yo (escríbelo y avísame, no lo ejecutes); muestra el costo de IA antes de gastar; cumple las reglas A–I del CLAUDE.md; cierra las sesiones de prueba y borra los usuarios temporales; prueba con datos reales antes de decir «listo»; al terminar cada bloque corre `npx tsc --noEmit` y `npx next build`, etiqueta en git, despliega con `npx vercel --prod --yes` y verifica en producción. Responde en español, directo, sin relleno.

QUÉ HACER: 1) corre los 3 comandos de arranque de HANDOFF §7 y confírmame en 5 líneas que el estado coincide; 2) pregúntame solo lo que siga abierto de HANDOFF §4.A (PayPhone, confirmaciones de precio/nombre/auspiciantes, aprobación de los borradores legales, publicar el curso) y, según lo que te responda, ejecuta lo que desbloquee: enlazar los legales en Configuración, probar PayPhone con un curso temporal, publicar el Taller, verificar la landing pública y el panel «Landings de Academy» con el curso real; 3) sigue con HANDOFF §4.B en orden; 4) al final actualiza `HANDOFF.md`, `12-pendientes.md` y `13-academy.md` y déjame de nuevo el prompt de la siguiente sesión. Recuerda: el precio de lanzamiento del Taller vence el 5-oct 23:59 y el taller es el 21–23 de octubre.

Empieza ya.

---
