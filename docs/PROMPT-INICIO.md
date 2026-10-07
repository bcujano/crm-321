# Prompt para iniciar la próxima sesión

Copia y pega esto tal cual:

---

Continuamos el CRM 321, AiUDA Academy, el generador vectorial de Marketing y el motor de contenido exactamente donde quedamos el 2026-10-07. Estás en `C:\dev\crm-321` (el motor Python está en `C:\dev\postpro-321`, repo `bcujano/postpro-321`).

LEE EN ESTE ORDEN ANTES DE HACER NADA: (1) `docs/HANDOFF.md` (estado exacto, decisiones de Byron, procesos en marcha, trampas aprendidas y pendientes numerados con dueño; **manda sobre todo**), (2) `docs/13-academy.md`, (3) `docs/15-whatsapp-academy.md`, (4) `docs/14-diseno-landings.md` (obligatoria antes de tocar diseño), (5) `docs/16-diseno-vectorial.md`, `docs/17-banco-cursos-gratis.md` y `docs/18-ebooks.md`, (6) `CLAUDE.md` y tu memoria. No me preguntes qué existe ni qué falta: está ahí; investiga el código, n8n, Supabase, Vercel, Railway y Meta tú mismo. Solo pregúntame decisiones de negocio que no estén resueltas (HANDOFF §0.4 y §4.A).

REGLAS: rápido y optimizando tokens; dime qué vas a ejecutar antes de hacer cambios grandes; n8n siempre con respaldo, sin tocar el agente de producción de 321 y citando mi autorización; el SQL lo pego yo; muestra el costo de IA antes de gastar; reglas A–I del `CLAUDE.md`; WhatsApp primero y costo cero (nunca escribimos primero, plantillas apagadas); precio publicado = tarjeta (entrada × 1,06 con centavos), efectivo = descuento (nunca «recargo»); es cliente del Taller quien usa la IA a nivel básico (chat, textos, imágenes simples) y NO el intermedio (páginas web/apps) ni el avanzado (n8n, Vercel, Supabase), pero **todo el que llena el diagnóstico queda en el pipeline** (etapa «Otro nivel»); ninguna letra sobre la foto del hero; todo premium; verifica con capturas reales (1440 y 390, Playwright contra el servidor local seguro `crm-321-seguro`); datos y usuarios temporales que se borran; **nunca dispares Pixel ni WhatsApp reales en pruebas y nunca uses `?vp=` sobre un curso publicado (crea personas reales)**; no hagas pagos reales de prueba; al terminar cada bloque `npx tsc --noEmit`, `npx next build` (revisa que no diga «Build error»), etiqueta de git antes y después, `npx vercel --prod --yes` y verifica en producción. Responde en español, directo, sin relleno.

QUÉ HACER: 1) corre los comandos de HANDOFF §7 y confírmame en 5 líneas que el estado coincide (incluye: pieza `5030d40c` del motor, cuántas personas hay en `academy_leads` —esperado 2: Ivan Ubillus V. (real, apto, aún no escribió por WhatsApp) y mi prueba— y cuántos cursos —esperado 26—); 2) pregúntame solo lo que siga abierto de HANDOFF §4.A (empezando por: ¿probé el audio/foto/mensajes seguidos del número de Academy?, ¿pongo fechas y publico los cursos del banco?, ¿subimos los 64 commits a GitHub?); 3) ejecuta HANDOFF §4.B en orden (primero B-1, luego ebooks Pro y Premium, entrega automática del ebook, ebooks como producto y de cada curso gratis, conocimiento de diseño en el motor de contenido, reels de Instagram…); 4) al terminar cada bloque deja todo documentado, y **al final de la sesión actualiza `HANDOFF.md`, `12-pendientes.md`, `13`–`18` y este prompt, audita que no queden datos de prueba, procesos ni servidores abiertos, y déjame el prompt de la siguiente sesión**.

Empieza ya.

---
