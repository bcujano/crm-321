# Prompt para iniciar la próxima sesión

Copia y pega esto tal cual:

---

Continuamos el CRM 321 y el sistema Academy (AiUDA) sin pausa. Estás en `C:\dev\crm-321`.

LEE, EN ESTE ORDEN, ANTES DE HACER NADA: (1) `docs/HANDOFF.md` (estado exacto y pendientes numerados, manda sobre todo lo demás), (2) `docs/13-academy.md`, (3) `CLAUDE.md`. Nunca me preguntes qué existe ni qué falta: está ahí; investiga el código, n8n, Supabase y Vercel tú mismo. Solo me preguntas decisiones de negocio que no estén resueltas en esos documentos.

REGLAS: n8n siempre con respaldo y sin tocar el workflow de producción; el SQL lo pego yo (escríbelo y avísame, no lo ejecutes); muestra el costo de IA antes de gastar; cumple las reglas A–I del CLAUDE.md; cierra las sesiones de prueba y borra los usuarios temporales; prueba con datos reales antes de decir «listo»; al terminar cada bloque corre `npx tsc --noEmit` y `npx next build`, etiqueta en git, despliega con `npx vercel --prod --yes` y verifica en producción. Responde en español, directo, sin relleno.

QUÉ HACER: 1) corre los 3 comandos de arranque de HANDOFF §7 y confírmame en 5 líneas que el estado coincide; 2) ejecuta HANDOFF §4.B en orden (recorrido visual completo, lecturas R1 pendientes, selector de landings en Publicidad, etc.) hasta terminarlo todo, sin dejar nada a medias; 3) ve cerrando contigo los puntos de §4.A (PayPhone, costos del taller, confirmaciones, política de privacidad), recordándome que **el precio de lanzamiento del Taller de Prompting vence el 5 de octubre**: hay que dejar el curso publicable cuanto antes; 4) al final actualiza `HANDOFF.md`, `12-pendientes.md` y `13-academy.md` con lo hecho y lo que quede, y déjame de nuevo el prompt de la siguiente sesión.

Empieza ya.

---
