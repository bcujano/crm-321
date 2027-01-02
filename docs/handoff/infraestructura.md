# HANDOFF · Infraestructura (Supabase, n8n, Railway, Vercel, Git)

> **LEER si** vas a tocar n8n, Railway, Supabase, Vercel, DNS, variables de entorno, workflows programados o el estado de `main`.
> **Dueño:** la sesión «gerente de servidores». Las demás sesiones **no editan ni publican workflows de n8n** sin avisarle
> y sin respaldo previo (guardar `get_workflow_details` antes de cualquier cambio). Código de aplicación NO es de esta área.
> Mapa base (septiembre, desactualizado en conteos): `docs/08-mapa-del-sistema/04-datos-infraestructura-n8n.md`.

## 2026-12-29 — Base PROVISIONAL en uso (Supabase original sigue pausado por impago) — Dirección

**Qué pasa:** producción (Vercel) apunta a un proyecto de Supabase NUEVO y casi vacío. La base original (leads, historial, usuarios, páginas) sigue pausada; no hay copia completa en ninguna PC.
**Cómo volver al original:** al pagar y despausar, Byron (o dirección) restaura en Vercel (Production) las 3 variables `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` y `SUPABASE_SERVICE_ROLE_KEY` con los valores originales (respaldo local en la carpeta de respaldos de Documentos de la PC de Byron, subcarpeta del 2026-12-29), y fuerza un despliegue cambiando `public/.reconstruccion` (el «Ignored Build Step» cancela las recompilaciones sin cambios de app).
**Qué trae la provisional:** esquema reconstruido desde `sql/` (`sql/080` omitido; `meta_referrals` y columnas de `scheduled_follow_ups`/`properties` parchadas a mano), planes, catálogos por defecto, empresa 321 y la demo sembrada.
**Qué NO trae:** leads, conversaciones, pagos, usuarios, la página personal de Byron (`/byroncujano/...` da 404), cotizaciones, citas. n8n, postpro y el agente de redes siguen apuntando a la base original: no funcionan hasta restaurar.
**Ojo:** otro proyecto de Byron («Andra's Project») recibió por error 8 migraciones (tablas `agents`, `obras*`, `reservas`, etc.); revisar y limpiar.

## Para dirección · 2027-01-01 (~11:30 Ecuador) · URGENTE: el dominio 321archlab.com está suspendido (revisión de redes)

- **Qué pasa:** `321archlab.com`, `www` y `crm.` resuelven a `127.0.0.1` en 8.8.8.8 y 1.1.1.1: nadie puede abrir el CRM, el sitio ni las
  landings por su dirección, y n8n no llega al CRM (`ECONNREFUSED 127.0.0.1:443`). Es más grave que la base provisional: afecta a todo lo que usa el dominio.
- **Desde cuándo:** última llamada buena de n8n, 30-dic 23:33 Ecuador; primera fallida, 31-dic 07:00. El registro del dominio cambió el 31-dic 03:52.
- **Causa (del registro público, falta confirmarla en el proveedor):** el registrador (PDR / PublicDomainRegistry) cambió los servidores DNS a los
  de estacionamiento (`dns10/dns11.parkpage.foundationapi.com`), que responden como `verification-hold.suspended-domain.com`. El dominio cumplía
  año el 30/31-dic. Dos posibilidades: renovación sin pagar, o correo del titular sin verificar. Que el registro público diga que vence el
  2027-12-31 no prueba que esté pagado: puede ser la prórroga automática.
- **Vercel está bien:** `crm-321.vercel.app` responde 200, y `crm.` y `academy.` también si se fuerza la IP de Vercel. No hay que tocar código ni desplegar.
- **Necesita de Byron (hoy):** entrar al proveedor donde compró el dominio, pagar la renovación si está pendiente, y buscar en el correo del
  titular el mensaje de verificación. Entrar escribiendo la dirección del proveedor, no desde enlaces de correos. Después, comprobar que los
  DNS vuelven a ser los de antes (`A → 76.76.21.21` para Vercel).
- **Recomendación mientras tanto:** pausar los anuncios que llevan a páginas del dominio (no revisé cuáles están encendidos).
- **Redes:** además sigue apagado a propósito: las 4 fichas ya están en la provisional (`propias` llena) con `activas: []`. Al volver el dominio,
  el agente seguirá sin contestar hasta restaurar la base original.
- **Eventos sin procesar desde el informe del 30:** 25. 6 avisos de publicaciones propias, 14 de mensajes enviados por Byron (6 son la copia que
  recibe su otra cuenta) y 5 de otras cuentas (4 de una mentoría, 1 promoción). **Ningún cliente esperando.** Desde el 31-dic 10:16 no llegó
  ningún evento más. `@edkakuro` (321, «Airbnb», 26-dic) sigue sin atender.
- **Actualización 20:15 Ecuador (misma situación):** el dominio sigue en `127.0.0.1` y con los DNS de suspensión; `crm-321.vercel.app/login` responde 200.
  Fallaron las 18 ejecuciones de n8n del día desde las 09:00 (17 eventos + el chequeo diario); ninguna llegó al CRM. De los 17 eventos, todos DM de
  Instagram de Byron Cujano: 11 enviados por Byron, 5 de conocidos (saludos de año nuevo; uno es un audio que no se escuchó) y 1 de un prospector de viajes.
  **Ningún cliente esperando**; `@edkakuro` sigue sin atender.
- **No hecho:** no se registró en Dirección → Decisiones (esta rutina tiene prohibido escribir en la base).

## Para dirección · 2026-12-30 (~20:20 Ecuador) · Redes sigue parado, sin cambios desde ayer (revisión de redes)

- **Causa (la misma):** la base provisional no tiene las fichas de las marcas; `/api/meta/responder` devuelve `propias: []` y n8n se detiene.
  La base original sigue pausada (`ouvbfijqyzhqnbsddbxr` no existe en DNS). La última ejecución buena fue el 25-dic 01:37 Ecuador.
- **Eventos sin procesar desde el informe del 29:** 20, todos DM de Instagram: 8 por envíos propios de Byron (uno llegó a @aiuda.ia), 11
  mensajes automáticos de otras cuentas y 1 pregunta de seguimiento sobre trading. **Ningún cliente esperando.** Sigue sin atender
  `@edkakuro` (321, comentó «Airbnb» el 26-dic).
- **El aviso diario de n8n** (9:00) falla con «No llegan eventos de Meta hace 127 horas». Es engañoso: los eventos sí llegan, pero no se procesan.
- **Aparte:** `C:\dev\crm-321\node_modules` está vacía; los scripts que se corren desde la carpeta principal (`revision.mts`) fallan ahí.
  No se tocó (regla 6 de CLAUDE.md).
- **Necesita de Byron:** pagar y despausar la base original. **Recomendación:** eso, y no rehacer las fichas en la provisional.
- **Después:** los mismos pasos del 29, con `revision.mts 264`.

## Para dirección · 2026-12-29 (~20:15 Ecuador) · Redes sigue parado, ahora por la base provisional (revisión de redes)

- **Qué cambió:** hasta las 12:21 Ecuador `/api/meta/responder` daba 500. Desde las 14:34 responde, pero con `propias: []` y `activas: []`: la
  base provisional no tiene las fichas de las marcas. n8n se detiene a propósito («El CRM no devolvio cuentas propias»), así que no sale nada.
  Precisión a la nota de arriba: el agente de redes ya consulta la base provisional, porque pasa por el CRM.
- **Base original:** sigue pausada (`ouvbfijqyzhqnbsddbxr` no existe en DNS, 20:11 Ecuador).
- **Eventos sin procesar desde el informe del 28:** 12, todos DM de Instagram de Byron Cujano: 5 envíos o cambios propios, 5 mensajes automáticos
  de una misma cuenta ajena y 2 de una persona que contestó a Byron («Amén por eso hermano», «Qué bueno saber que estamos en la misma sintonía»).
  **Ningún cliente esperando.** Sigue sin atender `@edkakuro` (321, comentó «Airbnb» el 26-dic).
- **Necesita de Byron:** pagar y despausar la base original. **Recomendación:** eso, y no rehacer las fichas a mano en la provisional.
- **Después:** volver las 3 variables de Vercel a la original, correr `npx tsx scripts/redes/revision.mts 240` y `GET /api/meta/responder?diagnostico=1`.

## Para dirección · 2026-12-28 (~20:20 Ecuador) · Vercel volvió; Supabase SIGUE pausado (revisión de redes)

- **Vercel: resuelto.** Recibo de Vercel a las 18:25 Ecuador. Responden 200 el inicio de sesión del CRM, Academy y `/cargotectura`.
  La portada `www.321archlab.com` da 404 «Sitio en preparación» (probable efecto de no tener base; comprobar al despausar).
- **Supabase: sigue caído.** `ouvbfijqyzhqnbsddbxr.supabase.co` no existe en DNS (probado con 8.8.8.8). El CRM abre, pero sin datos:
  `/api/meta/responder` dio 500 a n8n a las 18:46.
- **Redes:** el agente no procesa nada desde el 25-dic. 18 eventos nuevos desde el informe del 26 (39 en total), todos DM de la cuenta de Byron
  Cujano: 13 envíos propios, 3 mensajes automáticos de otras cuentas y 2 saludos navideños de una misma persona a quien Byron había escrito.
  **Ningún cliente nuevo esperando.** Sigue sin atender `@edkakuro` (321, comentó «Airbnb» el 26-dic).
- **Necesita de Byron:** pagar Supabase (factura XNXFDK-00024; el correo del 25-dic la muestra en $20,62, confirmar el saldo en el panel:
  https://supabase.com/dashboard/org/fdhlmnhcbdbnwqndncri/billing#invoices) y despausar los proyectos a mano. **Recomendación:** hoy.
- **Después:** `npx tsx scripts/redes/revision.mts 168`, `GET /api/meta/responder?diagnostico=1` y abrir la portada del sitio.

## Para dirección · 2026-12-26 (~20:15 Ecuador) · TODO lo de Vercel está apagado por falta de pago (revisión de redes)

- **Qué pasa:** `crm.321archlab.com`, `321archlab.com`, `www.321archlab.com` y `academy.321archlab.com` responden **402 `DEPLOYMENT_DISABLED`**
  (comprobado 20:11 Ecuador; a las 19:35 el CRM todavía respondía 500). Correo de Vercel: cobro de **$66,63** rechazado (22, 23 y 24-dic).
- **Además sigue lo de ayer:** Supabase pausado (`ouvbfijqyzhqnbsddbxr` no resuelve en DNS).
- **Efecto:** CRM, sitio, landings y Academy fuera de línea; el agente de redes no responde. Si hay anuncios encendidos que lleven a esas
  páginas, la gente ve un error (no se revisaron los anuncios).
- **Redes:** 7 eventos nuevos desde el informe de ayer (21 en total sin procesar desde el 25 13:16). 5 son envíos propios de Byron, 1 es
  promoción ajena (useviralis, no requiere respuesta) y **1 es una persona sin contestar**: `@edkakuro` comentó «Airbnb» en
  @tresdosuno.inmo el 26-dic 09:42 (debió recibir respuesta y mensaje directo con el WhatsApp de 321).
- **Necesita de Byron:** pagar Vercel (vercel.com → equipo «bcujano's projects» → Billing) y Supabase
  (https://supabase.com/dashboard/org/fdhlmnhcbdbnwqndncri/billing#invoices) y despausar los proyectos a mano.
  **Recomendación:** hoy mismo, Vercel primero.
- **Después:** `npx tsx scripts/redes/revision.mts 72` y `GET /api/meta/responder?diagnostico=1`.

## Para dirección · 2026-12-25 (~20:30 Ecuador) · CRM sin base de datos (revisión de redes)

- **Qué pasa:** Supabase pausó todos los proyectos de la organización «Byron Cujano» por falta de pago (correo del 25-dic, 04:43 Ecuador;
  factura XNXFDK-00024, con nota de crédito: el saldo vigente se ve en el panel). La base `ouvbfijqyzhqnbsddbxr` no resuelve en DNS.
- **Efecto visto en n8n:** redes (500 en `/api/meta/responder`) y «Seguimiento Automatico 321 V6.1» fallan. No se registran mensajes a
  «iAgente 321 INMO V2» ni al router de Academy desde las 04:43.
- **Redes:** 14 eventos de Meta sin procesar (13:16–14:34 Ecuador), ninguno de un cliente esperando respuesta.
- **Aparte:** «Montes Tech · Agente de WhatsApp» falla por OpenAI sin crédito (ejecución 560163, un audio de un lead sin contestar).
- **Necesita de Byron:** pagar (https://supabase.com/dashboard/org/fdhlmnhcbdbnwqndncri/billing#invoices) y despausar los proyectos a
  mano; no vuelven solos ni regresan solos al plan de pago. **Recomendación:** hacerlo ya.
- **Después de despausar:** correr `npx tsx scripts/redes/revision.mts 48` y comprobar `GET /api/meta/responder?diagnostico=1`.
- Enviado por mensaje a DIRECTOR EJECUTIVO. No se pudo registrar en Dirección → Decisiones (usa esa base).

## 2026-12-05 · Motor de Contenido IA (n8n `Kl0fYMqT2vCYB8Kv`) REACTIVADO (orden de Byron: «plan y APIs ready… 1, 2, 3 sí»)
Dirección lo había apagado el 26-nov (sin saldo). Vuelve a llamar cada 10 min a `postpro.321archlab.com/api/motor/procesar` (la nube). Ojo: con `FABRICAS_SOLO_PLAN`,
sin `ESTUDIO_CLAUDE_TOKEN` en Railway la nube no toma piezas (esperan sin error). El estudio de la PC trabaja aparte, sin n8n.
**Para dirección:** confirmar que el token del plan está pegado en Railway (postpro → Variables) y en GitHub de `postpro-321`.

## 2026-12-05 · Ola 1 de lo traído de montestechec (N12, N14, N4, N5)

**Hecho (subido a `main`):**
- **N12 · Descargar.** Botón «Descargar» en Reels, Carruseles, ficha de la pieza y detalle de pieza: un archivo tal cual, o varios (carrusel, reel con sus portadas) en un ZIP armado en el navegador (`lib/descarga.ts`, `lib/zip.ts`). Respaldo `GET /api/marketing/descargar` solo para direcciones del almacenamiento de la empresa (R2 y Supabase, `lib/descarga-permitida.ts`).
- **N14 · «Estudio encendido» con una sola regla.** `lib/marketing/estudio-vivo.ts`: señal de hace menos de 2 min y no cerrado a propósito. Reemplaza los 5 sitios que tenían 3 min cada uno. El aviso por WhatsApp a dirección sigue esperando 30 min.
- **N4 · Cierre por fecha: RETIRADO** (Byron marcó «No aplicar»; se quitó el cron, el interruptor y la regla).
- **N5 · Pipeline.** Se mantienen las 8 etapas. Arrastre con ratón, dedo (mantener 0,35 s) y lápiz, desplazamiento automático en los bordes, «Mover a…» en cada tarjeta, buscador y filtros (asesor —solo Dirección—, fuente, etapa exacta; solo cambian la vista). Nunca se suelta una tarjeta en «Cerrado ✓»: pide abrir la ficha y registrar el monto. Mover una tarjeta SÍ cambia la secuencia de seguimiento (decisión de Byron), mirando el historial del lead (`lib/secuencia-historial.ts`): si se le escribió hace menos de 3 días, nada sale antes de que pasen; si lleva más de 30 días sin contacto, arranca con reactivación.

**Verificado:** tsc, 987 pruebas, `next build`, `revisar-repo`. No probado a mano en el navegador: el arrastre con dedo y el ZIP deben mirarse en producción.

### Para dirección
- Probar en producción: arrastrar una tarjeta con el dedo y descargar un carrusel (ZIP).

## 2026-12-05 · Fábricas solo con el plan Claude (`FABRICAS_SOLO_PLAN`, postpro-321 `c9ce7b5`)
**LEER si** tocas el motor, Railway o `render.yml`. Orden de Byron: las fábricas no usan las API por ahora; se reactiva más adelante.
- Interruptor `FABRICAS_SOLO_PLAN` (activo por defecto; `0` lo apaga). Solo cambia lo que tiene alternativa por el plan: el texto JSON del motor
  (`llm.json_chat`), el agente de la nube (`claude_max` en vez de `claude_api`) y Codex (apagado). Voz, imágenes, transcripción, visión,
  texto con imágenes y el director mensual siguen con su API porque no existen sin ella.
- Sin plan en el equipo (Railway o GitHub sin `ESTUDIO_CLAUDE_TOKEN`), `procesar` no toma piezas: esperan en la cola sin error ni gasto.
- **Para Dirección (pendiente de Byron):** pegar el token del plan (`ESTUDIO_CLAUDE_TOKEN`, el de `C:\dev\postpro-321\.env.local`) en Railway →
  postpro → Variables y como secreto de GitHub en `postpro-321`. Con eso la nube escribe con el plan. El Dockerfile ya instala Claude Code.
- CRM (Vercel) y n8n NO se tocaron: usan API sin alternativa por plan.

## 2026-11-26 (2) · Dirección: cambio en n8n «iAgente 321 INMO V2» (`kdtUTHuszghCNPQ1`)
- El nodo «Registrar Lead CRM» (Google Sheets, hoja vieja «DATA 321 INMO») falló el 25-nov 03:46 UTC con «The caller does not have permission»
  y cortó la ejecución del agente. Ahora tiene `onError: continueRegularOutput` (si falla, el agente sigue). Nada más cambió; sigue activo.
  Respaldo previo: `n8n/respaldos/iagente-321-inmo-kdtUTHuszghCNPQ1-2026-11-26.json`. Pendiente: quitar ese nodo (la hoja dejó de ser fuente).

## 2026-11-26 · Dirección general: fábrica pausada en n8n, token de Meta resuelto, R2 falta en Railway (LEER antes de tocar n8n o Railway)
- **Token de Meta (resuelto 25-nov):** `META_PAGE_ACCESS_TOKEN` en Vercel = token de usuario del sistema «Byron Cujano» (Admin), sin caducidad.
  Lo cargó el despliegue de Production de las 16:59 UTC (los redeploys de 16:11 y 16:21 quedaron CANCELADOS por el filtro de solo-docs).
  Las 6 piezas en `error` por «Error validating access token» se reencolaron y salieron (17:20–17:48 UTC). Los agentes de WhatsApp de n8n
  usan sus propias credenciales («Meta WhatsApp 321 Inmo», «Meta WhatsApp Fagal», «WhatsApp account») y no dieron error de token.
- **Motor de contenido en pausa (Byron, 26-nov: «no recargar aún»):** el plan Claude Max de la PC está suspendido por pago y las APIs sin saldo,
  así que no se fabrica nada. Dirección **desactivó** el workflow `321 Contenido IA - Motor` (`Kl0fYMqT2vCYB8Kv`) para que no siga marcando
  errores. Respaldo: `n8n/respaldos/motor-contenido-ia-Kl0fYMqT2vCYB8Kv-2026-11-26.json`. El publicador (`EUOjH9vDVTkvaGnl`) sigue activo:
  lo ya generado se publica. **Reactivar** solo cuando Byron recargue.
- **R2 falta en Railway:** el motor (postpro.321archlab.com) ya no sube a Supabase y exige `R2_*`, que Railway no tiene: desde el 24-nov 21:18 UTC
  hay 29 reels en `error_generacion`/`por_generar` con «R2 no está configurado en este equipo». Falta pegar las 5 variables `R2_*` (las de
  `C:\dev\crm-321\.env.local`) en Railway → postpro → Variables. Byron las copió también a `C:\dev\postpro-321\.env` (no era la causa).
- **Al reactivar:** 11 reels con hora del 25-nov 18:30 UTC en adelante quedaron en `por_generar` (dirección los reencoló) y 18 atrasados
  (23–25-nov) siguen en `error_generacion`. Reprogramarlos repartidos en huecos libres antes de reactivar, para que no salgan todos juntos.
- Accesos guardados por dirección en el entorno cloud «crm-321»: Supabase (service role), n8n API, Vercel (token de 1 día).

## 2026-11-25 · 🔴 Orden de dirección: publicaciones en rojo por token de Meta invalidado
- Desde el 25-nov 07:00 todas las piezas de las tres marcas salen «Error al publicar»: «Reel container: Error validating access token: The
  session has been invalidated because the user changed their password or Facebook has changed the session for security reasons».
- Causa: `META_PAGE_ACCESS_TOKEN` (Vercel) era un token atado a la sesión de usuario de Byron. Lo usan el publicador
  (`api/post-pro/schedule`), `lib/meta-cuentas.ts`, `lib/meta-diario.ts` y `lib/meta-eventos-whatsapp.ts`.
- Byron genera un token de **usuario del sistema** (no vence ni se cae al cambiar la contraseña) con pages_show_list, pages_manage_posts,
  pages_read_engagement, instagram_basic, instagram_content_publish, ads_management y business_management, con las páginas/IG de las tres
  marcas y las cuentas de anuncios asignadas, y lo pone en `META_PAGE_ACCESS_TOKEN` (Production) + Redeploy.
- **Infraestructura, después del cambio:** (1) revisar si n8n tiene el mismo token viejo pegado (workflows de Meta) y cambiarlo con respaldo;
  (2) volver a `pendiente` (intentos = 0, error_mensaje = null) las piezas en `error` desde el 25-nov 07:00 cuyo error sea «Error validating
  access token», en lote; las de hora ya pasada se reprograman espaciadas, no todas juntas; (3) comprobar que la siguiente sale en verde.
  Informe a dirección.
- **WhatsApp también:** en Vercel NO existen `INMO_WA_TOKEN` ni `ACADEMY_WA_TOKEN` (Byron, 25-nov), así que `lib/whatsapp-nativo.ts`,
  `lib/inmo-whatsapp.ts`, `lib/notificar.ts`, `lib/academy/plantillas.ts` y `api/follow-ups/plantillas` usaban el token caído: el WhatsApp
  que manda el CRM estuvo caído desde el 25-nov. El token nuevo lleva además whatsapp_business_messaging y whatsapp_business_management con
  las cuentas de WhatsApp asignadas. Comprobar después: envío de una plantilla de prueba al número de Byron y que no queden seguimientos
  o avisos en error del 25-nov (reintentarlos en lote si el sistema no lo hace solo).
- **n8n:** «Agente Social 321 - FB & IG V2.0» (`jFCAj3fL3hYvblC7`) tiene tokens de página pegados en 4 nodos (mapa 04 §441) y
  cualquier credencial de Facebook/WhatsApp hecha con el usuario de Byron: revisar y cambiar con respaldo.

## 2026-11-25 · Órdenes de dirección general — videos de /aportantes (Byron: «sí a todo»)
- Subir los 9 MP4 de la landing `/aportantes` a una carpeta pública (R2 o Storage) y poner su URL base en
  `NEXT_PUBLIC_APORTANTES_VIDEOS_URL` (Vercel, Production); la landing lee `<url>/<id>.mp4` con los id de
  `src/data/aportantes-explicaciones.ts` (fideicomiso, reparto, quien, fondos, normativa, papeles, camino, predio, construccion).
  Detalle: `scripts/videos-aportantes/LEEME.md` y `docs/handoff/webs-landings.md`. Los MP4 los tiene Byron (se los manda la sesión
  «Webs y landings»); no van a git. Después: redesplegar y comprobar que un popup reproduce su video. Informe a dirección.

## 2026-11-24 · TikTok por Zernio (M4) y reinicio del estudio desde el CRM

- **M4 · TikTok por Zernio** (Byron eligió Zernio el 2026-11-24): `lib/zernio.ts` + publicador `/api/post-pro/schedule`. Un reel sale
  también en el TikTok de su marca cuando (1) `ZERNIO_API_KEY` está en Vercel y (2) la ficha de la marca tiene su TikTok (Marcas →
  campo «TikTok», enlace o @usuario) y esa cuenta está conectada en zernio.com. La cuenta se elige por el usuario de la ficha: una marca
  nunca sale por el TikTok de otra. Un fallo de TikTok queda en el resultado de la pieza con su motivo y no tumba Instagram/Facebook.
  Las copias a cuentas adicionales también salen en el TikTok de su marca. `parametros.sin_tiktok = true` lo evita en una pieza.
  Plan gratis de Zernio: 2 cuentas de TikTok.
- **Reinicio del estudio desde el CRM**: botón «Reiniciar y actualizar» en Marketing → Animaciones (estado del estudio). Escribe
  `estudio_estado.estudio_reinicio`; la PC lo atiende entre trabajos (nunca a mitad de un reel), hace `git pull --ff-only` del motor y se
  cierra; `estudio-local.cmd` la vuelve a arrancar a los 30 s con el código nuevo (postpro-321 `da607b1`). **El primer reinicio tiene
  que ser a mano**: la versión que corre hoy en la PC todavía no sabe atender el botón. Cloud no puede tocar la PC (no comparte carpetas
  con sesiones en la nube).

### Para dirección
- **Reinicio manual del estudio (una sola vez)**, cuando el estudio diga «lista»: en la PC, en `C:\dev\postpro-321`, `git pull`, y
  cerrar y volver a abrir la ventana «Estudio local de reels». Desde ahí, los siguientes reinicios se piden con el botón del CRM.
  Con ese reinicio también arranca el medidor de Claude completo.
- **TikTok**: (1) crear cuenta en zernio.com y conectar los TikTok (máx. 2 en el plan gratis); (2) poner su llave como `ZERNIO_API_KEY`
  en Vercel (Production) y volver a desplegar; (3) en Marcas, escribir el TikTok de cada marca. Hasta entonces no sale nada a TikTok.

## 2026-11-24 · Mejoras traídas de montestechec — Ola 2 (parcial)

- **C2 · Enmascarar datos hacia la IA** (`lib/agente/privacidad.ts`, copia de montestechec): cédula, correo y teléfono se reemplazan por
  marcadores. Aplicado en `/api/agente/contexto` (historial de seguimiento que recibe el agente de n8n) y en la revisión IA del supervisor
  (ficha y seguimientos anteriores). El texto a revisar no se enmascara (la IA lo devolvería con marcadores).
- **C3 · Registro de decisiones de la IA** (`lib/agente/registro-ia.ts`): cada decisión del supervisor sobre un texto de IA (vivo y
  seguimientos) queda en `trazas` (entidad `ia`, evento `agente_whatsapp` / `supervisor_seguimiento`) con modelo, versión de
  instrucciones, entrada y salida enmascaradas. Sin migración (usa `trazas`). Lo escrito a mano no se registra.
- **A2 (montos) · Control de montos del agente en vivo**: oración con un monto ≥ $100 (o por m²) que no sale de la Lista de precios se
  quita y se agrega «El valor exacto se lo confirma una persona del equipo». Función `quitarMontosSinLista` en `lib/precios/lista.ts`
  (una sola fuente: la misma que usa el vigía de precios). Se apaga con la automatización `montos_agente`. **Ojo:** si el agente da
  totales calculados (m² × precio) que no están en la lista, ahora se quitan; vigilar las notas «🛡️ Supervisor» de los leads.
- **I4 · Medidor de uso de Claude** (Marketing → Animaciones, debajo del estado del estudio): `lib/medidor-claude.ts`,
  `/api/marketing/medidor-claude`, `MedidorClaude.tsx`, lecturas y 3 términos de glosario. Motor (`postpro-321` 6427aa5):
  `motor/uso_claude.py` + `motor/errores.py` y `_medir` en `agente.ejecutar`. **El estudio local toma el cambio en su próximo
  reinicio** (no lo reinicié: regla 7). Mientras tanto el medidor muestra lo reconstruido de los eventos de las piezas y el gasto con llave.

### Lo que sigue (no empezado)
- **A1 niveles + U3 roles**: abrir el WhatsApp del Super Agente a operadores con herramientas limitadas por nivel. Necesita migración
  (`agents.agente_whatsapp`, como montestechec sql/004) y pantalla de lista blanca. Ojo: montestechec exige `acceso_inmo === true`;
  321 hoy usa `acceso_inmo !== false`. Se conservará el criterio de 321 para no dejar a nadie fuera.
- **A2 (vigía)**: la vigía de especialidad del WhatsApp del equipo depende de A1.
- Ola 3 (E3 cola del motor, M1, M2, M4) y Ola 4 (U2, V1) como en la sección de abajo.

## 2026-11-23 · Mejoras traídas de montestechec — Ola 1 (seguridad y avisos)

Byron eligió en el tablero de comparación (https://claude.ai/artifact/BscgygY75VQB8o2LQEJUvY) qué mejoras de `bcujano/montestechec`
pasan a 321. Ola 1 hecha (sin migraciones):

- **S1 · Aislamiento por empresa falla cerrado** (`lib/cliente-empresa.ts`): si la sesión no trae empresa o falta `tablas_con_empresa`
  (061), lanza `SinAislamientoError` en vez de devolver la base sin filtro. `clienteDeEmpresa` igual. Escape: `EMPRESA_UNICA=1`.
  Todo agente tiene `empresa_id` (060: `not null default`), así que en producción no debería saltar. Una falla pasajera del rpc ya no
  deja el aislamiento apagado 5 min (no se guarda en caché).
- **S2/S3 · Secretos en tiempo constante**: `lib/auth-sistema.ts` exporta `igualSeguro`, `esCron`, `secretoN8n`. Reemplazadas todas
  las comparaciones `===`/`includes` de CRON_SECRET, N8N_WEBHOOK_SECRET(_NUEVO), service role (guardados), Retell y PayPhone (22 archivos).
- **S5** · `agente/herramientas.ts`: no manda `Authorization: Bearer` con llaves `sb_secret_…` (solo con JWT `eyJ…`).
- **S4 no aplica todavía**: el motor de 321 (`postpro-321`) no firma material con MOTOR_SECRET; traerlo solo tiene sentido si se cambia el motor.
- **S6** · `instrumentation.ts`: al arrancar registra en el log si faltan NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY o
  CRON_SECRET. En 321 solo avisa, no detiene el arranque (en montestechec sí lo detiene).
- **I3** · `lib/errores-ia.ts` (copia de montestechec) + `toast.error` lo usa: todo aviso de error de un servicio dice qué pasó
  (crédito, límite de 5 h, llave, token de Meta vencido…) y qué hacer. Falta el gemelo Python del motor (`motor/errores.py`): Ola 3 (E3).
- **E1** · `lib/agente/aviso-estudio.ts` + `/api/cron/estudio`: si el estudio local lleva 30 min sin señal (o se cerró), `notificar`
  nivel importante a dirección (campana + WhatsApp); otro aviso cuando vuelve; de noche espera a las 7:00. Cron de Vercel cada hora
  :20 de 7:20 a 21:20 de Ecuador (14 entradas en `vercel.json`). Se apaga con la automatización `aviso_estudio`. Vista previa sin
  avisar: `GET /api/cron/estudio?vista=1` con CRON_SECRET.

Pruebas: `auth-sistema.test.ts`, `cliente-empresa.test.ts` (falla cerrado), `errores-ia.test.ts`, `aviso-estudio.test.ts`. Suite 882/882, build OK.

### Siguiente (orden aprobado por Byron)
- Ola 2: C2 enmascarar datos hacia la IA · C3 registro de decisiones de la IA · I4 medidor de Claude · A1 niveles de autonomía · A2 montos y vigía.
- Ola 3: E3 cola del motor (`postpro-321`, solo con el estudio en `listo`) · M1 · M2 · M4 TikTok.
- Ola 4: U3 roles · U2 ficha única de personas (plan de fusión antes de tocar datos) · V1.
- Quizá: U4 panel de dirección, P1 licenciamiento. No: P2.

### Para dirección
- **M4 TikTok**: falta elegir vía (Zernio, Upload-Post o directo) y cuenta. Recomendación: Upload-Post (una llave, sin revisión de app
  de TikTok). Hace falta antes de la Ola 3.
- **C3/I4** necesitarán migración SQL que pega Byron; se avisará con el número reservado.


## 2026-11-22 · Para dirección: tareas programadas que le preguntan a Byron (regla 12) — propuesta, NADA cambiado

Revisé los textos de las seis tareas programadas (en `~/.claude/scheduled-tasks/<tarea>/SKILL.md`). Cuatro terminan pidiéndole algo a Byron
y dos solo le avisan.

| Tarea | Qué dice hoy al cerrar | ¿Le pregunta a Byron? |
|---|---|---|
| `copiloto-321-diario` | «Termina con *Pendiente de tu dale*» + aviso con PushNotification | **Sí** (aprobación + aviso al celular) |
| `copiloto-321-semanal` | propuesta de pauta «Pendiente de tu dale» + PushNotification | **Sí** |
| `anuncios-lectura-diaria` | «resumen para Byron: … qué necesitas que él apruebe» | **Sí** |
| `revision-redes` | «Informe final para Byron … qué queda para Byron»; caso «escríbeme»: «aviso a Byron» | **Sí** (le deja tareas y avisos) |
| `radar-explorar-cuentas-y-anuncios` | «Termina diciendo que Byron revisa y acepta o descarta en Radar» | Le deja tarea, no pregunta |
| `guardados-instagram-diario` | «si no hay sesión, termina y avisa»; ante 429 «detente y avisa» | Solo aviso |

**Cambio de texto propuesto (el mismo cierre para las seis; reemplaza las frases de la tabla):**

> **Cierre (regla 12 de CLAUDE.md: Byron habla solo con dirección general).** No le preguntes nada a Byron ni le pidas aprobaciones, y
> no uses PushNotification. Termina con un informe corto, sin preguntas. Lo que necesite una decisión o una acción de Byron (anuncio a
> apagar, persona a atender a mano, línea de ficha sugerida, cuenta sin sesión, propuesta de pauta) va con su texto exacto en dos lugares:
> una sección «Para dirección (fecha)» arriba de `docs/handoff/<área>.md` (súbela a `main`; no despliega) y un mensaje con SendMessage a
> DIRECTOR EJECUTIVO (`local_9f45e1a6-33ad-4dca-860a-4420b839101c`). Si SendMessage no está disponible en la corrida, basta el HANDOFF.

Área de cada una: copiloto → `marketing-manual-ejecucion.md`; anuncios → `anuncios.md`; revisión de redes y radar → `marketing.md`;
guardados → `marketing.md`.

**Además, por tarea:**
- `copiloto-321-diario/semanal`: «Pendiente de tu dale» → «Para dirección». Quitar «Si PushNotification está disponible, manda un aviso corto».
- `anuncios-lectura-diaria`: «Entrega: un resumen corto para Byron: … qué necesitas que él apruebe» → «Entrega: informe corto: qué pasó ayer,
  qué significa y qué decisión propones (va a dirección)».
- `revision-redes`: «Informe final (corto, en español, para Byron)» → «Informe final (corto, en español)»; «qué queda para Byron» →
  «qué queda para dirección»; en el caso «escríbeme / es importante», «aviso a Byron» → «aviso a dirección».
- `radar-explorar-cuentas-y-anuncios`: última frase → «Termina diciendo que las sugeridas esperan revisión en Marketing → Radar de referentes».
- `guardados-instagram-diario`: «termina y avisa» / «detente y avisa» → «… y déjalo para dirección» (con el cierre de arriba).

**A tener en cuenta:**
- El mensaje depende del identificador de la sesión de dirección. Si esa sesión cambia, el aviso solo llega por el HANDOFF.
- Copiloto, lectura de anuncios y revisión de redes ya tienen su reemplazo en el sistema (cron del CRM, en producción desde el 19-nov),
  que no pregunta nada a nadie. Más que reescribirlas, lo de fondo es apagarlas cuando Byron haya visto sus tableros.

## 2026-11-19 (23:55) · Aviso de la sesión de seguimientos: dos flujos más de n8n (respaldo en el historial)

- **iAgente 321 INMO V2**: «Claude Arqui» pasa de Sonnet 5.5 a **Haiku 5.5** (regla de Byron: el modelo más económico que funcione).
  Respaldo: a3c31de2. Publicada: 430b9740.
- **Seguimiento Automatico 321 V6.1**: el nodo que redactaba los seguimientos de texto libre con OpenAI (sin créditos) ahora es
  «Redactar con Claude» (HTTP a Anthropic, Haiku, credencial «Anthropic 321crm»); «Extraer Mensaje» lee la respuesta de Claude.
  Respaldo: 643c15ff. Publicada: 09ce6cf5. Solo corre de 8:00 a 22:00: primera ejecución real el 20-nov a las 8:00.

## 2026-11-19 (23:40) · Aviso de la sesión de seguimientos: tres flujos de n8n tocados (respaldo en el historial de cada uno)

- **Meta Referral Capture** (Mduk8hFNjpJXx5H1): el análisis del anuncio pasa de OpenAI (sin créditos) a Claude Haiku por HTTP con la
  credencial «Anthropic 321crm». Si falla, sigue guardando el referral sin análisis, como antes. Respaldo: versión 66d49535.
- **iAgente 321 INMO V2** y **AiUDA · Agente de WhatsApp**: el nodo «Transcribir Audio Gemini» reintenta 3 veces, cada 3 s (Gemini dio
  503 «high demand» en una prueba; sin reintento el audio se quedaba sin respuesta). En 321 también «Explicar Imagen» reintenta 2 veces.
  Respaldos: 43b05958 (321) y 59eb604b (AiUDA).
- **Ojo, seguridad:** «Prospector emprendimientum - OpenAI Proxy» (zo2d0zkY6DKqWKdE, webhook público con CORS *) tiene una llave de OpenAI
  escrita en claro dentro del nodo de código. No se tocó. Byron debe revocarla en platform.openai.com y, si el flujo sigue en uso, pasarlo
  a una credencial de n8n.

## 2026-11-19 (20:35) · Aviso de la sesión de seguimientos: fotos con Claude y audios con Gemini en dos agentes de WhatsApp

- **iAgente 321 INMO V2** (`kdtUTHuszghCNPQ1`): de dfa1d6e5 a **43b05958**.
- **AiUDA · Agente de WhatsApp** (`7DJkmVdBouSXunAP`): de 7832c9eb a **59eb604b**.
- **Qué cambió:** «Explicar Imagen» usa Claude Haiku (credencial «Anthropic 321crm»); los audios, Gemini 3.1 Flash-Lite (credencial «Gemini Aiuda», modelo `models/gemini-3.1-flash-lite`). Los nodos de OpenAI quedan desconectados.
- **Para volver atrás:** publicar la versión anterior de cada flujo.
- Detalle en `agente-whatsapp.md`, sección «2026-11-19 (10)».

## 2026-11-19 (20:15) · Aviso de la sesión de seguimientos: iAgente 321 INMO V2 pasa a Claude (orden de Byron vía dirección general)

- **Workflow:** `kdtUTHuszghCNPQ1`. **Respaldo previo:** versión 1ab66dfc, completa en `get_workflow_details`.
- **Único cambio:** nodo nuevo «Claude Arqui» (Anthropic, credencial «Anthropic 321crm», `claude-sonnet-5-5`), conectado como modelo de «Agente Arqui 321».
- «OpenAI Arqui» quedó desconectado en el lienzo.
- **Publicado:** versión activa **dfa1d6e5**.
- **Para volver atrás:** publicar 1ab66dfc.
- **Sigue con OpenAI:** «OpenAI Vision» y «Transcribir Audio».
- Detalle en `docs/handoff/agente-whatsapp.md`, sección «2026-11-19 (9)».

## 2026-11-19 (noche) · Menos despliegues en Vercel (orden de dirección general; Byron: «consolida y manda de tanto en tanto»)

**Incidente encontrado y arreglado (23c9f417):** producción estaba **trabada desde las 14:43** (39 commits sin desplegar, ~20
despliegues seguidos en «Error» en 5 s). El `ignoreCommand` del 12-nov (`git diff "$VERCEL_GIT_PREVIOUS_SHA" HEAD`) fallaba con
`fatal: bad object` cuando el último despliegue bueno quedaba a más de 10 commits (Vercel clona solo los últimos 10), y Vercel trata
cualquier salida distinta de 0/1 como error. Ahora el paso es `scripts/vercel-ignorar.sh`: sale **solo** con 0 (no desplegar) o 1
(desplegar); si el commit anterior no está en el clon, intenta traerlo y, si no puede (en Vercel no puede), **despliega por si acaso**.

**1. Hecho: los commits de solo documentos no despliegan.** Excluidos: `docs/`, `*.md`, `sql/`, `scripts/`, `n8n/`, `supabase/`,
`.github/`, `.claude/`, `orquesta/`. Revisado antes de excluir: en ejecución la app solo lee `src/` y `public/` (`plantilla.html`,
fuentes, logos); ningún archivo de `src/` importa de `scripts/` salvo una prueba, que no corre en Vercel. Compara contra el último
despliegue bueno (no contra el commit anterior), así que si se suben juntos un commit de código y uno de documentos, despliega.
Probado en un clon de 10 commits como el de Vercel: solo docs → 0; docs + sql → 0; con `src/` → 1; anterior fuera del clon → 1; sin
anterior → 1. Límite conocido: tras más de ~10 commits de documentos seguidos sin despliegue, el siguiente despliega una vez (seguro).
Regla para todas las sesiones en `docs/HANDOFF.md` → «Órdenes vigentes», punto 5.

**2. Propuesta (NO aplicada; decide Byron): despliegue por tandas.**
- **Cómo:** se apaga el despliegue automático al subir a `main` (`vercel.json` → `"git": {"deploymentEnabled": {"main": false}}`) y se
  crea un *Deploy Hook* de Vercel (una URL secreta en GitHub y en Vercel). Una acción de GitHub corre **cada 3 horas entre 07:00 y
  22:00 de Quito** (6 tandas al día como máximo) y llama al hook solo si: la revisión automática de ese commit de `main` está en
  verde **y** hubo cambios de app desde el último despliegue (el mismo script). Más un botón **«Desplegar ahora»** en Panel de
  Control (solo superadmin) para un arreglo urgente. No hace falta una rama de producción aparte: `main` sigue siendo la fuente de
  verdad y lo que está en vivo sale de ella.
- **Lo que ganamos:** de ~30 despliegues de código al día a 6 como máximo; nunca se despliega un `main` en rojo (hoy sí); cada tanda
  junta el trabajo de varias sesiones; los crons de `vercel.json` siguen igual.
- **Lo que arriesgamos:** un arreglo tarda hasta 3 h en salir si nadie aprieta el botón; si `main` queda en rojo, la tanda no sale
  hasta que alguien lo arregle (es lo que queremos, pero hay que mirarlo); si la acción de GitHub falla en silencio no hay despliegue
  (se cubre con el botón y con un aviso en el Panel de «último despliegue hace X h»). A verificar al aplicarlo: que el hook despliegue
  con el automático apagado.
- **Alternativa más simple** (si Byron no quiere cambiar nada en Vercel): quedarse con el punto 1 y la regla 5; ya corta los ~50
  despliegues diarios de documentos.

## 2026-11-19 · Sin depender del plan de Claude: auditoría (Parte 1) — respuesta a dirección general
Encargo (Byron, 19-nov): «lo que busco es que si me quedo sin plan Claude todo funcione sin depender de ti». Sesión «sin-plan-claude»
(worktrees `postpro-321/.claude/worktrees/hopeful-mccarthy-2a99f1` y `crm-321/.claude/worktrees/sin-plan-claude`). Cifras medidas en
Supabase el 19-nov (`publicaciones_programadas.generacion.estudio`, `ia_uso`), no estimadas, salvo donde dice «estimado».

**Volumen real (1–19 nov, hecho con el plan en la PC):** 72 reels y 61 carruseles → ≈ **115 reels y 95 carruseles al mes**. Además, las
fichas de referencia (hasta 20 al día sin pedir) y algún estilo nuevo. Gasto real en la API de Anthropic desde el 20-oct: **US$ 9,46**
(60 llamadas de texto del motor de la nube) — casi todo lo pesado lo paga hoy el plan.

### A. Llave de API (pago por uso): sigue funcionando sin plan
| Qué | Dónde | Llave | Nota |
|---|---|---|---|
| Texto del motor (`motor/llm.py`: guiones, captions, revisión) | Railway y GitHub Actions | `ANTHROPIC_API_KEY` (secreto de GitHub), respaldo OpenAI y Gemini | Orden `MOTOR_LLM_ORDEN`; Gemini gratis como último respaldo |
| Agente de reels en la nube (`agente.ejecutar(["claude_api","codex"])`) | GitHub Actions | `ANTHROPIC_API_KEY` | Solo toma un reel que la PC devolvió (`ejecutor: nube`). Tope por reel US$ 3 (`ESTUDIO_AGENTE_TOPE_USD`) |
| Agente de redes, del CRM, calificación, noticias, revisión de redes | Vercel / n8n | `OPENAI_API_KEY` | **OpenAI sin crédito desde el 16-nov** (no es del plan de Claude, pero hoy está caído) |
| Voz, imágenes, Higgsfield, R2, Meta | varios | sus llaves | sin relación con Claude |

### B. Plan o sesión de la app: se cae si se acaba el plan
| # | Qué | Cómo usa el plan hoy | Qué pasa sin plan | Paso a API (llave en entorno) | Costo/mes a API | Alternativa gratis |
|---|---|---|---|---|---|---|
| B1 | **Fábrica de reels** (`estudio_local.trabajar` → `agente.producir_pieza(["claude_max"])`) | `claude -p` con la sesión de Byron o `ESTUDIO_CLAUDE_TOKEN` (token del plan en `.env.local`), siempre Opus | Falla en la PC → `_a_la_nube` → la nube lo hace con la API (Opus, hasta US$ 3 por reel) **sola, sin preguntar**, hasta el tope mensual de reels (`automatizaciones.estudio_reels.tope_mes_usd`, 50 por defecto) y después error | Ejecutor `claude_api` ya existe: falta la llave en el estudio y elegir modelo | Opus: 8 intentos medidos con la API, US$ 2,79–3,48 cada uno (4 fallaron) → **≈ US$ 345** (115 × 3). Sonnet 5.5 (mitad de precio): **≈ US$ 170**. Haiku 5.5 (40× más barato por token): **≈ US$ 9, estimado, calidad sin probar** | Motor clásico (plantilla, sin agente) con texto de Gemini gratis: US$ 0, la calidad que Byron rechazó el 16-nov |
| B2 | **Fábrica de carruseles** (`carrusel.producir` → `agente.ejecutar(["claude_max"])`) | Igual que B1 | Falla y pasa a la nube (sin agente de carrusel allí) | Igual: `claude_api` en la cadena | Sin medición con la API; estimado igual a un reel: Opus **≈ US$ 140–285**, Haiku **≈ US$ 7** | `carousel_generator.py` clásico |
| B3 | **Ficha de la referencia** (`ficha_referencia.trabajar` → `_correr_supervisado("claude_max")`) | `claude -p`, hasta 20 al día | Se detiene | `claude_api` con tope | Estimado Opus US$ 0,30–1 c/u × 600 = **US$ 180–600**; con Haiku ≈ US$ 15 | Las medidas (cuadros, cortes, sonido, voz) ya son código: quedarse con eso y sin la lectura del modelo |
| B4 | **Estilos nuevos** (`estilos.py`, `carrusel.crear_estilo`) | `claude -p` | Se detienen | `claude_api` | Pocos al mes; ≈ US$ 3 c/u con Opus | — |
| B5 | **Tareas programadas de Claude** (app de escritorio) | Corren con el plan | Dejan de correr | Ya reemplazadas en el CRM (Rutinas → sistema): copiloto, lectura de anuncios, revisión de redes, plan de los lunes, explorar cuentas, apagado de BF | US$ 0–5 (OpenAI) | — |
| B6 | `radar-explorar-cuentas-y-anuncios` (parte anuncios) y `guardados-instagram-diario` | Navegador de Claude + conector de Meta | Dejan de correr | **No hace falta API: Parte 2** (Playwright en el estudio) | **US$ 0** | es la alternativa |
| B7 | Las sesiones de desarrollo (Claude Code de Byron, dirección general) | El plan | No hay quien programe | No es automatizable | — | — |

**Llaves (regla del encargo):** `ANTHROPIC_API_KEY` la pone Byron en `postpro-321/.env.local` (nunca pasa por una sesión ni por el repo).
Hoy `agente._entorno` le quita al agente todas las llaves salvo la que necesita el ejecutor `claude_api`, y `_limpiar_carpeta` borra
cualquier llave que el agente escriba en archivos. Para que **ni el agente la tenga en su entorno**, el paso a API debe ir con un proxy
local (`ANTHROPIC_BASE_URL=http://127.0.0.1:<puerto>`, una llave falsa en el agente y el proxy del estudio agregando la real): así un
`echo $ANTHROPIC_API_KEY` dentro del reel no devuelve nada que sirva.

**Fuentes de precios:** Anthropic, Opus 5.5 US$ 4/20, Sonnet 5.5 US$ 2/10, Haiku 5.5 US$ 0,10/0,50 por millón (documentación de la API,
lista del 3-nov-2026). Gemini: `gemini-3.8-flash` y `-flash-lite` tienen capa gratis por API, `gemini-3.1-pro` no (aistudio.google.com/docs/pricing,
19-nov). La CLI gratis de Gemini con cuenta personal **se retiró el 18-jun-2026** (geminicli.com/docs/resources/quota-and-pricing); su
reemplazo (Antigravity CLI) no publica cupo gratis y se reporta en ≈ 20 pedidos al día: no alcanza para un agente que hace cientos por reel.

**Conclusión:** sin plan, lo único que cuesta es el agente que arma reels, carruseles, fichas y estilos. Con Opus o Sonnet pasa con
holgura de US$ 20 al mes (**US$ 800–1.300 con Opus**). La única vía cerca de US$ 20 es **Haiku 5.5** (≈ US$ 15–30 con todo), con su
calidad sin probar. Lo demás (Biblioteca y guardados) queda en US$ 0 con la Parte 2.

### Para dirección (22-nov, sesión «sin-plan-claude»; regla 12: Byron habla solo con dirección general)
1. **Guardados de Instagram:** Byron todavía no inició sesión en los perfiles del estudio (`postpro-321/.perfiles/instagram` no existe).
   Una vez por cuenta, en PowerShell: `cd C:\dev\postpro-321; .\.venv\Scripts\python.exe -m motor.radar_estudio --iniciar-instagram soybyroncujano`
   (y `tresdosuno.inmo`, `aiuda.ia`); se abre Chrome, inicia sesión, «Guardar», cierra la ventana. Mientras tanto la tarea de Claude
   `guardados-instagram-diario` debe seguir encendida.
2. **Biblioteca de anuncios:** del 20 al 22-nov el estudio no guardó nada: Meta empezó a responder 403 a la página aunque sí trae los
   anuncios, y el estudio lo tomaba como bloqueo. Arreglado en postpro 03696f7 (probado: «departamentos Quito» en EC, 12 anuncios). Entra
   con el reinicio de la sesión de clipping: **en el estudio desde el 22-nov 21:11:46** (carpeta en 70daa48). **La tarea de Claude `radar-explorar-cuentas-y-anuncios` sigue encendida y es la que
   llenó el Radar esos días: no apagar su parte de anuncios hasta que el Radar muestre «Biblioteca de anuncios: al día» dos días seguidos.**
3. **Parte 3 cerrada** por decisión de Byron (la API solo como respaldo del plan). Opcional: bajar el tope mensual de la nube
   (`automatizaciones.estudio_reels.tope_mes_usd`, hoy 50) en Panel de Control → Automatizaciones.

### Parte 2 · Biblioteca de anuncios y guardados de Instagram en el estudio (respuesta a dirección general)
**Hecho y en `main`** (postpro `motor/radar_estudio.py` + gancho al final del bucle de `motor/estudio_local.py`; CRM Marketing → Radar →
«Lo que trae tu PC cada día»). Sin Claude, sin modelo, US$ 0.
- **Biblioteca de anuncios: FUNCIONA con datos reales** (19-nov, 17:00 EC): primera ronda, 9 búsquedas, 307 anuncios
  guardados (con ruido: los borré); ronda afinada, 85 anuncios relevantes (321: 83, 63 de USA; AiUDA: 2), por ejemplo «custom home builder»
  (US) 38 de 70 y «casa contenedor» (EC) 20 de 22. **Límite medido:** tras ≈ 15 búsquedas en 30 min (las dos pruebas juntas) Meta
  respondió **403** y devolvió vacío; el estudio ahora lo detecta (403/429 o dos búsquedas vacías seguidas), para y no insiste hasta el
  día siguiente, con el aviso en el Radar. Por eso: pausas de 45–90 s y tope de 10 al día **contando** las que pide Byron. Es el riesgo
  que ya decía el diseño: depende de la página pública de Meta.
  Toma lo que Byron pide desde el Radar (`radar_busquedas` pendiente → hecha/error con su número) y una ronda diaria por los pilares de cada
  marca, cada día: **una en Ecuador, una en Latam (MX, CO, PE, CL, AR rotando), en español, y una en USA en inglés** (Byron, 19-nov: «USA
  me encanta para referencias… pero necesito Ecuador y Latam porque es mi mercado real»), con los términos que ya funcionaron en el Radar
  en esa zona (el que hace más tiempo no se busca va primero) y las frases del pilar. Solo frases de dos o más palabras (una suelta, «curso», «startup», trae de
  todo: la primera prueba guardó 307 anuncios con mucho ruido y los borré). Filtro sin modelo: el anuncio se queda si dice la frase buscada y
  otra señal del pilar, o dos señales. Frase exacta, ordenado por impresiones.
- **Guardados de Instagram: construido y probado sin sesión** (detecta «sesión vencida» con un perfil vacío y lo deja en el aviso). Falta lo
  que solo puede hacer Byron: **iniciar sesión una vez por cuenta** en la PC del estudio, en una terminal dentro de `C:\dev\postpro-321`:
  `.venv\Scripts\python -m motor.radar_estudio --iniciar-instagram soybyroncujano` (y `tresdosuno.inmo`, `aiuda.ia`). Se abre Chrome con un
  perfil propio de esa cuenta (`postpro-321/.perfiles/instagram/<cuenta>`, fuera de git); inicia sesión, cierra la ventana. Desde ahí el
  estudio lee cada día los guardados con el mismo `scripts/guardados/leer-guardados.js` y los manda a `/api/marketing/guardados`.
  Límites: una lectura por cuenta al día, tope 40, para tras 6 ya conocidos, ≥ 1 min entre cuentas; ante 429, inicio de sesión o
  verificación se detiene sin reintentar y el aviso sale en el Radar (no en la campana). Solo lee.
- **Sin choque con los renders:** van al final del orden (solo si no hay reel, carrusel, estilo ni referencia), se miran a lo sumo cada
  5 min, desde las 5:00 EC una vez al día, y la ronda **cede el turno** entre búsquedas si llega un reel o carrusel (sigue en la próxima vuelta).
- **Para apagar las tareas de Claude** (con permiso de Byron): `radar-explorar-cuentas-y-anuncios` → su parte de anuncios ya la hace la PC (la
  parte de cuentas ya está en `cron/radar`, #5 de Rutinas, que nace apagada); `guardados-instagram-diario` → apagar **después** de que Byron
  inicie sesión en el perfil nuevo y el Radar muestre «Guardados de Instagram: al día».
- **Reinicio del estudio (regla 7):** 19-nov 17:14 EC, con `estudio_estado` en «listo» y 0 piezas generando; `C:\dev\postpro-321` pasó a
  7427588. Avisado a la sesión de clipping (su cambio en `estudio_local.py` aún no estaba en `main`: el próximo reinicio es suyo).
  Segundo reinicio: 19-nov 18:05:54 EC, también con «listo» y 0 generando; `C:\dev\postpro-321` pasó a 12a0c8f (Ecuador y Latam primero
  en la ronda + clipping/yapping de la otra sesión, con sus librerías ya instaladas). Volvió con capacidades reels, carruseles y clipping.
  Tercer reinicio (a pedido de la sesión del catálogo de recursos, fb1d827): 19-nov 19:16:47 EC, con «listo» y 0 generando; el estudio
  corre a11b432. Entre medio, la sesión de clipping reinició a las 18:41 con 307f8f4.
  Cuarto reinicio (a pedido de la sesión de clipping, viralidad 2ac104c): 19-nov 20:10:08 EC, con «listo» y 0 generando; capacidades
  reels, carruseles, clipping y viralidad.
- Prueba: `python -m motor.radar_estudio --buscar "real estate coaching" US` (no guarda); `--biblioteca --forzar`; `--guardados --forzar`.

### Parte 3 · Pasar a API lo que depende del plan: DETENIDA por costo (respuesta a dirección general)
> **Decisión de Byron (19-nov, después de leer las cifras): NO se pasa nada a API.** «Por API solo usamos como backup cuando el plan de
> Claude Max/Ultra no funciona, nada usa APIs de pago.» El plan sigue siendo lo principal; la API queda solo de respaldo, que es como ya
> funciona (la PC con el plan → si falla, la nube con la API, con el tope mensual de reels). La Parte 3 queda cerrada sin construir nada.
> Las opciones de abajo quedan como referencia para el día que el plan se acabe.

Regla del encargo: si pasa de ≈ US$ 20 al mes, parar y mandar la cifra. **Pasa.** Cifras (sección de la auditoría, arriba):
| Opción para reels + carruseles + fichas + estilos | US$/mes | Calidad |
|---|---|---|
| Opus 5.5 por API (lo mismo que hoy con el plan) | **≈ 800–1.300** (reels ≈ 345 medido: US$ 3 por reel) | igual a hoy |
| Sonnet 5.5 por API | ≈ 400–650 | sin probar |
| Haiku 5.5 por API | **≈ 15–30 (estimado)** | sin probar: puede no sostener la skill de HyperFrames |
| Sin agente: plantilla clásica + texto con Gemini gratis | 0 | la que Byron rechazó el 16-nov |
**No construí nada de la Parte 3.** Lo que necesita para seguir, decisión de Byron:
1. Elegir opción. Si es Haiku: Byron pone `ANTHROPIC_API_KEY` en `postpro-321/.env.local` (yo no la veo) y se prueba con 3 reels y 3
   carruseles (≈ US$ 0,50) antes de cambiar nada; luego la cadena pasa a `claude_max → claude_api(haiku)` con un proxy local para que el
   agente no tenga la llave real en su entorno.
2. **Riesgo hoy, ya activo:** si el plan se acaba, cada reel que falla en la PC se va solo a la nube con Opus por API (hasta US$ 3 c/u) hasta
   el tope mensual de reels (`automatizaciones.estudio_reels.tope_mes_usd`, **50 por defecto**). Si Byron quiere el techo en 20, se cambia en
   Panel de Control → Automatizaciones (sin código).
3. Las fichas de referencia (hasta 20 al día con el plan) son lo más caro por volumen: a API conviene bajar a 3–5 al día o quedarse con las
   medidas de código sin la lectura del modelo.

## 2026-11-19 · Orden de dirección general sobre las excepciones de «Rutinas al sistema» (LEER sesión rutinas-al-sistema)
Byron: «las excepciones que se quedan en Claude quiero que veas cómo hacer para que estén en el sistema». Él aceptó el estudio local
(su PC) como la única pieza fuera de la nube. Propuesta a estudiar y medir antes de construir:
- **Guardados de Instagram y Biblioteca de anuncios de Meta como trabajos del estudio local:** el CRM deja el pedido en una cola
  (igual que los encargos de reels/carruseles); el estudio local lo toma y lo corre con un navegador automatizado (Playwright) con la
  sesión de Instagram/Facebook guardada en esa PC; el resultado vuelve al CRM y se ve en su dashboard. Sin Claude de por medio.
- Comprobar: que no choque con los renders (`estudio_estado`, regla 7 de CLAUDE.md: el estudio lo reinicia una sola sesión), qué
  pasa si la sesión de Instagram vence (aviso en el dashboard, no en la campana), límites de uso de Meta/Instagram para no arriesgar
  las cuentas, y alternativas de pago con su costo (sin contratar nada).
- Plan corto a dirección general antes de construir.

## 2026-11-19 · Rutinas de Claude → al sistema (encargo de dirección general, aprobado por Byron)
> **LEER si** vas a crear una rutina, un informe o una revisión periódica. Orden de Byron (19-nov): todo lo automático corre en el CRM
> (cron de Vercel o n8n) y se ve en los dashboards; nada de tareas programadas de Claude nuevas, nada en la campana.
> Sesión dueña: «Rutinas al sistema» (worktree `mystifying-maxwell-488175`). Regla: la tarea de Claude se apaga **solo** cuando su
> reemplazo está en producción y Byron lo vio en el dashboard.

**Lo que ya existe en el sistema (se reaprovecha, no se duplica):** `cron/director` (lunes: mide cada marca, `director_informes`, se ve en
Marketing → Resultados), `cron/radar` (diario: lee referentes y valida las @menciones), `cron/anuncios` (diario: sincroniza anuncios, foto
de Meta, etapas a Meta), `cron/vigia` (gasto anormal en Meta), la tabla `automatizaciones` (interruptor + última corrida, se ve en el
Panel de Control) y `buscarWeb()` (OpenAI con búsqueda web, `lib/busqueda-web.ts`). Llaves ya en Vercel: `OPENAI_API_KEY`,
`META_PAGE_ACCESS_TOKEN`, `CRON_SECRET`. Ninguna llave nueva.

### Inventario y plan (una por una, en este orden)
| # | Tarea de Claude | Qué hace hoy | ¿Código o modelo? | Reemplazo | Dónde se ve | Costo/mes |
|---|---|---|---|---|---|---|
| 1 | `copiloto-321-diario` y `-semanal` | Corre `scripts/copiloto-tablero.mjs` (cuentas sobre leads, cola y cobros) y redacta un resumen | **Código** (el tablero ya es 100 % cuentas; las «3 tareas» salen por regla fija: vencidos, cerca del dinero, cuentas sin pieza 7 días) | `lib/copiloto.ts` + `cron/copiloto` diario; la foto del día se guarda (1 fila/día) para comparar la semana | Panel de Control → «Tablero de ejecución» (hoy, vs. hace 7 días, tareas del día) | $0 |
| 2 | `anuncios-lectura-diaria` | Lee la pauta de Meta por anuncio, cruza con leads `ctwa_clid` y `meta_eventos`, propone apagar/encender | **Código**: Graph API de insights (como `vigia`) + reglas fijas de la tarea (≥ $3 sin conversación → apagar; costo por conversación > 2× el mejor; techo $6/día) | `cron/anuncios` suma la lectura; propuestas solo como texto, **no toca Meta** | Anuncios (ads-manager) → «Lectura diaria» | $0 |
| 3 | `revision-redes` (3×/día) | Califica cada respuesta del agente de redes (error/floja/buena), lee fallos de n8n y **corrige el código** | Mixto: las reglas duras por código (número/precio que no está en la publicación, >2 frases, wa.me de otra marca, inglés, saludo de plantilla, repetida, palabra clave no tomada); «floja» con un modelo chico (gpt-4.1-mini) | `cron/revision-redes` 3×/día: guarda la calificación en la traza; los lunes, informe semanal por marca | Marketing → Respuestas → «Revisión» | < $1 |
| 4 | `plan-estrategico-lunes` | Mide las 3 marcas, ajusta el plan y escribe órdenes a CONTENIDO y ADS | La medición ya es `cron/director` (código). El ajuste del plan necesita modelo: una llamada semanal desde el servidor con las cifras ya calculadas (el modelo no escribe números: los cita) | `cron/director` suma «Plan de la semana» guardado junto al informe | Marketing → Resultados → Director | ≈ $0,50 |
| 5 | `radar-explorar-cuentas-y-anuncios` | Busca en la web cuentas nuevas (USA primero) y anuncios ganadores en la Biblioteca de Meta | **Cuentas:** modelo con búsqueda web (`buscarWeb`), 1 marca por día rotando, 1 búsqueda por pilar; la validación con Meta ya es código. **Anuncios:** la API de la Biblioteca no devuelve anuncios comerciales fuera de la UE (solo los ve el conector de Claude) → **excepción** salvo un proveedor pagado (Apify ≈ $5–49/mes, decisión de Byron) | `cron/radar` suma «explorar web» | Marketing → Radar (ya existe) | ≈ $3–5 |
| 6 | `apagar-black-friday-cargotectura` (único) | 28-nov 00:00 EC: cancela piezas BF no publicadas, vence creativos, pausa campañas «Black Friday», deja la lista manual | **Código** (hoy es Python local, `apagar.py`) | `cron/apagar-black-friday` con `schedule 0 5 28 11 *` y candado de fecha; resultado y lista manual en el Panel | Panel de Control | $0 |
| 7 | `guardados-instagram-diario` | Lee los guardados con la sesión de Instagram del navegador | **Necesita navegador con sesión**: Instagram no da los guardados por API. **Excepción**: queda como está o pasa al estudio local (PC de Byron, permitido) con un perfil de navegador propio | — | Marketing → Radar/Guardados (ya llega ahí) | $0 |

**Otras tareas de Claude encontradas (no estaban en el encargo):** `aiuda-verificar-bienvenida-juan`, `aiuda-verificar-victor-lunes`
(verificaciones únicas del 9-nov) y `anuncios-321-rotacion-turno-2/3` (rotación BF del 14 al 17-nov): ya pasaron su fecha; se
proponen para borrar con permiso de Byron.

**Reglas que siguen todas:** solo leen y proponen (nada sale a clientes ni a Meta sin el «dale»; el apagado de BF es la excepción porque
Byron lo ordenó con fecha) · sin campana · cada una registra su corrida en `automatizaciones` (interruptor en el Panel, nace encendida
solo si no gasta) · escrituras en lote · modelos solo desde el servidor, con el tope `IA_TOPE_MENSUAL_USD`. Lo que la tarea de redes
hacía de **corregir el código** no puede ser una rutina: es desarrollo. La revisión deja los errores en el dashboard y una sesión los
arregla cuando Byron lo pida.

**Estado (19-nov, tarde):**
- ✅ **#1 Copiloto** en `main` (cbd29c99): Panel de Control → pestaña **Ejecución** (Hoy toca, cerca del dinero, vencidos, atribución,
  dinero, contenido por marca). Cron `cron/copiloto` 8:00 EC guarda la foto del día. Probado con datos reales: coincide con la bitácora
  del copiloto del 19-nov (8 nuevos en 7 d, 3 de 48 con pieza, 0 ventas).
- ✅ **#2 Lectura de anuncios** en `main` (c6594c32): Marketing → Publicidad → **Lectura diaria**; corre dentro de `cron/anuncios`
  (7:00 EC). Probado con Meta real: Le Paysage con saldo pendiente, 4 anuncios de AiUDA «con problemas» (la cuenta publicitaria no tiene
  acceso al Instagram), o3-esperar 4 conversaciones y 3 leads en el CRM. No compara costos con menos de 3 conversaciones.
- ✅ **#6 Apagado de Black Friday** en `main` (7496f96e): `cron/apagar-campana` el 28-nov 00:00 EC (respaldo 06:00, no repite); el
  resultado y la lista manual de Instagram salen en Panel de Control → Ejecución. Vista previa real de hoy: 22 piezas a cancelar,
  44 creativos a vencer, 1 campaña activa a pausar («321 · Black Friday cargotectura 2026 · WhatsApp · pauta»), 13 posts a archivar.
- 🔴 **Falta que Byron pegue `sql/111_rutinas_informes.sql`** en Supabase: crea `rutinas_informes` (historial de las fotos) y los
  interruptores con su configuración (cuentas y techo de la pauta; campaña, hora y patrón del apagado). **Sin él, el apagado del 28-nov no
  corre** (responde «sin configuración») y la lectura de anuncios solo ve la cuenta predeterminada.
- ✅ **#3 Revisión de redes** en `main` (184f7364): `cron/revision-redes` 8:00, 14:00 y 20:00 EC; Marketing → Respuestas en redes →
  **Revisión de las respuestas** (lo que hay que mirar / todo; los lunes, el informe de la semana por marca). Error = reglas fijas (sin IA);
  floja/buena = gpt-4.1-mini. Probado con las trazas reales de la semana: encontró «¡Gracias por tu interés!» (frase prohibida, 321, 16-nov)
  y «PRECIOS» respondido por la IA en vez de la palabra clave. No lee errores de n8n (el CRM no tiene llave de la API de n8n): los rechazos
  de Meta ya llegan como «fallo» en las trazas. La corrección de código que hacía la tarea de Claude no es rutina: queda para una sesión.
- ✅ **#4 Plan de los lunes: ya estaba en el sistema, no se construyó nada.** `cron/director` (lunes 8:00) mide cada marca y decide por
  regla fija; Marketing → Resultados muestra el Director (decisiones, candidatas a anuncio, cumplimiento) y «Qué piezas traen clientes»
  por marca; la pauta por anuncio está en Publicidad → Lectura diaria. Escribir órdenes a las sesiones de Claude no puede ser una rutina
  del sistema: si Byron quiere un replanteo, se lo pide a la sesión de Plan estratégico.
- ✅ **#5 Radar por la web** en `main` (8111e5fc): dentro de `cron/radar`, una marca por día, una búsqueda por pilar (inglés/USA primero),
  la cola la valida Meta. **Nace apagada** (`radar_explorar`, gasta ≈ $3–5/mes). Sin probar con resultados reales: OpenAI sin crédito.
- 🔴 **OpenAI sin crédito** (429 «no credits remaining», probado el 19-nov; último uso registrado en `ia_uso`: 16-nov 11:04 UTC). Afecta
  a todo lo que usa OpenAI en el CRM (agente de redes, agente del CRM, calificación, noticias, aprendizaje) y a la parte con IA de #3 y #5.
  Avisado a dirección general. Lo resuelve Byron en platform.openai.com → Billing.
- Arreglo propio: 7496f96e dejó la revisión automática en rojo (ruta con sesión con `getServiceClient()`); corregido en 51b67196, en verde.
- Las tareas de Claude **siguen encendidas** hasta que Byron vea cada reemplazo en su dashboard y dé permiso para apagarlas.
- SQL 111 (aún sin pegar, fe355600): la lectura de anuncios también lee «321 Arquitectura» (6202275859821282), que se usará para BF. El
  apagado del 28-nov ya revisa todas las cuentas a las que llega el token (incluida esa): no hace falta agregarla.

### ENCARGO para la sesión dueña del estudio local (decisión de dirección general con Byron, 19-nov)
**Byron: nada pagado.** Las dos excepciones se construyen en el estudio local con el diseño de abajo, **después del 28-nov** y
coordinadas con la sesión que reinicia el estudio (regla 7: un solo reinicio, cuando `estudio_estado` diga `listo`).
1. **Primero: Biblioteca de anuncios de Meta** (es pública: sin sesión ni riesgo para las cuentas). Puntos 1, 3 y 4 del diseño.
2. **Después: guardados de Instagram** (perfil de navegador propio, una vez al día, pocos por corrida). Puntos 1, 2, 4 y 5.
3. Al terminar cada uno: probar con datos reales, subir a `main`, que Byron lo vea en Marketing → Radar y, con su permiso, apagar las
   tareas de Claude `radar-explorar-cuentas-y-anuncios` (la parte de anuncios) y `guardados-instagram-diario`. Avisar en este archivo.
El punto 6 (pago) queda descartado.

### Diseño: las dos excepciones como trabajos del estudio local (aprobado; NO construido)
**Cómo toma trabajo hoy el estudio** (`postpro-321/motor/estudio_local.py`): sondea Supabase cada 10 s y reclama cambiando el estado
(`publicaciones_programadas` por_generar → generando; luego estilos y referencias en `estudio_biblioteca`), un trabajo a la vez, con
latido en `estudio_estado` y un vigilante que lo reinicia. Ya tiene Playwright y Chrome (los usa el carrusel).
1. **Sin choque con los renders:** los dos trabajos nuevos van al FINAL de ese orden (solo si no hay pieza, estilo ni referencia) y
   una vez al día en hora tranquila (p. ej. 5:00–7:00). El estudio sigue haciendo una cosa a la vez; el reinicio sigue la regla 7.
2. **Guardados de Instagram:** Playwright con un perfil de navegador propio en esa PC (Byron inicia sesión una vez, a mano, en cada
   cuenta). Corre el mismo `scripts/guardados/leer-guardados.js` dentro de la página y manda a `POST /api/marketing/guardados` (ya existe).
   Límites de hoy: una lectura por cuenta y por día, tope 40, se para tras 6 ya conocidos, ≥1 min entre cuentas, se detiene ante 429
   o «espera unos minutos». Solo lee: nunca da me gusta, sigue ni comenta.
3. **Biblioteca de anuncios de Meta:** la cola ya existe (`radar_busquedas`, estado `pendiente`). Un cron del CRM deja cada día las
   búsquedas por marca y pilar (USA primero, términos que no se repiten) y también entran las que pide Byron desde el Radar. El estudio
   las toma, abre la Biblioteca pública (facebook.com/ads/library) con Playwright, lee los resultados y los guarda con la misma lógica
   de `radar-anuncios-guardar.mts`. Tope: ≈ 10 búsquedas al día, 20–40 s entre cada una. **Riesgo:** depende de la página de Meta; si
   Meta la cambia, se rompe hasta que se ajuste.
4. **Sesión vencida o desafío:** si sale la página de inicio de sesión o una verificación, el trabajo se detiene sin reintentar,
   escribe `estudio_estado` → `guardados: sesion_vencida` (o `biblioteca: bloqueada`) y Marketing → Radar lo muestra con «inicia sesión
   otra vez en la PC del estudio». Sin campana.
5. **Riesgo para las cuentas:** automatizar una sesión de Instagram va contra sus condiciones; con una lectura diaria, pausas y solo
   lectura el riesgo es bajo, pero no es cero (puede pedir verificación). Por eso va con un perfil aparte y se detiene ante la primera señal.
6. **Alternativas de pago (no contratar; precios de memoria, a verificar antes de decidir):** Biblioteca de anuncios → raspadores por
   uso como Apify (pocos dólares al mes con este volumen) o APIs como SearchApi/ScrapeCreators (≈ $20–50/mes). Guardados → **no hay
   alternativa de pago**: son privados y solo se leen con la sesión de Byron.
7. **Dueño y esfuerzo:** el código es del estudio (`postpro-321`, área Marketing/estudio) y su reinicio lo hace una sola sesión. Se
   construye con esa sesión, ≈ 1 día de trabajo. Mientras tanto las dos tareas siguen en Claude.

## 2026-12-04 · «No entra nada desde el 30-nov»: NO es la llave de Meta; son tres causas distintas (diagnóstico)
**LEER si** vas a tocar el motor del estudio, la pauta de Meta o vas a «reconectar Meta».
- **La llave de Meta de producción está sana.** Probé (sin imprimirla) la `META_PAGE_ACCESS_TOKEN` de Vercel producción: usuario del sistema «N8N iA 321 Soluciones Inmo», válida, **sin vencimiento**, con `publish_video`/`read_insights`; la página (321 Negocios Inmobiliario), el Instagram `tresdosuno.inmo`, `me/media` y `me/adaccounts` responden. Publicador (`post-pro/publish` y `schedule`), anuncios, privados de IG y envíos de WhatsApp leen ESA variable en Vercel. **No hay que reconectar ni generar llave nueva.**
- **De dónde sale el error 190/460 que vio Anuncios:** la copia local `C:\dev\crm-321\.env.local` tenía una llave vieja invalidada (cambio de contraseña/cierre de sesión). La leen las sesiones locales (lectura diaria de anuncios, scripts). **Arreglado hoy:** copié la llave válida de Vercel a `.env.local` (respaldo en el scratchpad de la sesión, nada en el repo) y la probé (ok). La decisión #28 «Reconectar Meta para vigilar pauta» queda sin objeto.
- **Causa 1 — piezas en `error_generacion` (34, no 18; desde el 27-nov):** bug de código en el motor, NO de infraestructura. `postpro-321/motor/agente.py` líneas 1015 y 1019 llaman `_medir(...)` pero esa función **no existe** en ningún archivo (commit `6427aa5`, 24-nov, «Medidor de uso… traídos de montestechec»: se trajo la llamada sin la definición). Cada pieza que pasa por `agente.ejecutar` revienta con `NameError` (144 veces en `C:\dev\postpro-321\estudio-errores.log`) y la pieza queda en `error_generacion` sin motivo en `parametros`. Dueño: CONTENIDO / motor (Marketing). Arreglo: definir `_medir` (o quitar las dos llamadas) y subir a `main` de postpro.
- **Causa 2 — estudio local caído:** la PC está viva, pero el proceso del estudio ya no corre: arrancó 10:55 (hora Ecuador) y su último latido (`estudio_estado.estudio_local`) es 16:04 UTC; el aviso de las 17:20 UTC es correcto. Reinicio (regla 7): una sola sesión, entre trabajos, **después** de arreglar la causa 1. Aparte, `guardados_instagram` marca «Falta iniciar sesión de Instagram en la PC» desde el 25-nov (le toca a Byron/Referentes, una vez por cuenta).
- **Causa 3 — sin leads: la cuenta publicitaria «321 Arquitectura» (`act_6202275859821282`, la predeterminada) está en estado 3 «Con saldo pendiente»** (saldo $2,05, tarjeta Mastercard *9002). El gasto diario se corta el 27-nov ($2,26 → $1,55 → $0,74 → $0). Su única campaña activa es la prueba de aportantes de terreno ($2/día). Chatwoot cuenta 1 (321 INMO, WhatsApp) no recibe conversaciones desde el 27-nov 11:52 UTC; la cuenta 5 (AiUDA) sí (hoy). Los n8n del CRM no están caídos; los errores de n8n desde el 30-nov son del proyecto **Andra Elite** (radar de eventos, tres workflows, no del CRM). Aviso: esos workflows traen una llave de Google y un Bearer escritos dentro de los nodos; conviene pasarlos a credenciales de n8n (dueño: Andra).
- **Pasos para Byron (por Dirección, 2):** (1) Meta → Administrador de anuncios → Facturación y pagos (`business.facebook.com/billing_hub`) → cuenta «321 Arquitectura». (2) «Pagar ahora» el saldo de $2,05 o «Cambiar método de pago» si la tarjeta *9002 falla; con la cuenta en estado «Activa» las campañas vuelven a entregar. Nada que pegar, nada de llaves.
- **Por si Meta invalida alguna vez la llave de producción** (hoy no): Meta Business Suite → Configuración del negocio → Usuarios del sistema → «N8N iA 321 Soluciones Inmo» → «Generar token» (app «N8N iA 321 Soluciones Inmo», sin vencimiento; permisos de publicar, insights, anuncios, mensajes). Lo pega Byron directo en Vercel → Settings → Environment Variables → `META_PAGE_ACCESS_TOKEN` (Production) y redespliega; yo copio ese valor a `.env.local` y a n8n/Railway si algún servicio lo guarda. Nunca en el chat ni en el repo.
- **ACTUALIZACIÓN (CONTENIDO, 4-dic noche):** `_medir` arreglado en postpro-321 `ff3807b` (en `main` y en `C:\dev\postpro-321`). **No reiniciar el estudio:** Byron desconectó su plan Max de las fábricas y las API (Anthropic, OpenAI, Gemini) están sin saldo; arrancado, cada pieza vuelve a error (decisión n.º 30 en Dirección). No hay piezas en error que reponer: todas tienen la fecha vencida; CONTENIDO canceló con respaldo 25 «por generar» vencidas. Cuando haya motor, CONTENIDO reinicia una sola vez (regla 7) y avisa; entonces solo compruebo que salgan piezas. Infraestructura no reinicia nada.

## 2026-11-23 · Revisión: Storage rebotó a 958 MB y se volvió a barrer; n8n con errores de Meta
- **Storage:** 131 MB (13-nov) → 958 MB (23-nov). Entraron 828 MB nuevos a Supabase: `estudio/guardados` 685 MB (Guardados de Instagram) y ~143 MB de reels en `contenido-ia`. **Barrido hecho hoy (mismo procedimiento aprobado el 13-nov):** 309 archivos copiados a R2 y verificados por tamaño, 187 filas reescritas a R2 (respaldo `C:\dev\respaldo-supabase\filas-antes-de-reescribir-a-r2-barrido-2026-11-23.json`), 307 archivos / 814 MB borrados de Supabase (2 se quedan: tienen referencia). **Storage ahora ≈145 MB** (ai-generated-ads 105 MB, academy-medios 40 MB).
- **Causa y arreglo de raíz:** la sesión «Referentes por cuenta» (`6ff200b5`) ya manda guardados y referencias nuevas de Instagram a R2 (`src/lib/r2.ts`). Falta confirmar que los **reels de `contenido-ia`** que nacen en la app o en el motor tampoco caigan a Supabase (el motor lo hace solo si R2 falla). Revisar Storage cada semana: si pasa de 500 MB, repetir el barrido y buscar al escritor.
- **n8n «Publicar Programadas» (`EUOjH9vDVTkvaGnl`):** 24 errores en 28 h, cada uno es `/api/post-pro/schedule` devolviendo 500 por Meta («Media upload has failed, código 2207077» en un reel; el reintento lo termina publicando, p. ej. `a2a12f96`: IG y FB con id). No es de infraestructura: dueño Marketing/publicador. Dato para ellos: los videos se sirven desde `r2.dev` y Meta los descarga por enlace; si el 2207077 se repite, probar dominio propio para R2.
- **DECIDIDO (Byron vía Dirección, decisión #22, 2026-11-23): «No» a bajar Supabase a Free antes del 11-dic.** El plan se queda como está: **no bajarlo ni programarlo.** Sigue en pie mover los archivos pesados a R2 y vigilar Storage (barrido si pasa de 500 MB).

## 2026-11-13 · Migración a R2 CERRADA: Storage de Supabase de 3,97 GB a 131 MB
- **Qué se hizo (con el «Sí, reescribe» de Byron):** (1) Fábrica de reels ya escribe a R2 y su cola quedó con 0 direcciones de Supabase; (2) reescribí las URLs `…supabase.co/storage/v1/object/public/{ai-generated-ads,academy-medios}/` → `${R2_PUBLIC_URL}/<bucket>/` en **459 filas**: `publicaciones_programadas` 73, `publicaciones_eventos` 179, `estudio_biblioteca` 207 (0 fallos; solo cambia el prefijo, la ruta es la misma); (3) borré de Supabase **2.255 archivos / 3.836 MB** de `ai-generated-ads`, cada uno verificado en R2 con el mismo tamaño y sin ninguna referencia (ni URL ni ruta) en las 130 tablas.
- **Respaldos y reversa:** filas originales en `C:\dev\respaldo-supabase\filas-antes-de-reescribir-a-r2-2026-11-13.json` (tabla, id, columnas antes). Copia íntegra en R2 (2.440 archivos). Guion de reescritura/borrado en el scratchpad de la sesión (se rehace con `scripts/r2-reescribir-cola.mts` como base).
- **Quedó en Supabase a propósito (131 MB):** `campanas/` (no borrar antes del 16-nov), `anuncios/`, `pruebas/` y todo `academy-medios` (cursos, regalos, ebooks: son públicos y r2.dev tiene tope de tráfico; migrar cuando exista dominio propio para R2).
- **ABIERTO, dueños de cada área:** ~37 archivos de la app todavía **suben a Supabase Storage** (Academy, landings, página personal, documentos de leads/obras, estudio, sitio, ebooks). Son archivos chicos y el crecimiento será lento, pero cada dueño debería moverlos a R2 (el motor ya tiene `motor/r2.py`; `src/app/descarga/[...ruta]` ya lee de ambos). Vigilar Storage < 1 GB.
- **Plan gratis:** con 131 MB Storage ya cabe. Falta que Byron baje el plan en Supabase (Billing → Change plan) cuando quiera; antes del 11-dic. Egress y base se leyeron sanos el 11-nov.

## 2026-11-12 (tarde) · Estado: CI en rojo, DNS de n8n intermitente, migración a R2
- **`gh` listo** (sesión de Byron como `bcujano`). **La revisión automática de `main` está en rojo en las últimas 8 corridas** (desde `828c56c4`, 11-nov). Causa (ADS la leyó del registro): regla «rutas con sesión que usan `getServiceClient()`» en `cron/director` (b1d288b5, Marketing), `cron/metricas` (c1bc0a33, Marketing) y `leads/[id]` (73ebabd3, Seguimiento). Dueños avisados; no son de Infraestructura. Pruebas: 416 pasan.
- **n8n con DNS intermitente (`EAI_AGAIN`)** desde las 22:26 UTC del 12-nov: Seguimiento V6.1, Motor, Post Pro y Academy fallan en ticks alternos (el siguiente tick sale bien; no se pierde dato, se retrasa). Segunda vez (la primera: 11-nov 04:46–05:32 UTC, 45 min seguidos). Resuelven bien desde la PC; es el resolvedor del contenedor de Railway. Propuesta pendiente de Byron: activar reintento (3 intentos, 5 s) en los nodos HTTP que llaman a crm/academy/postpro de esos 4 workflows, con respaldo previo; y/o abrir caso con Railway.
- **HECHO 2026-11-12 (con el «activa» de Byron): reintentos ante DNS en n8n** (3 intentos, 5 s entre cada uno), publicados. Respaldo = versión anterior de cada workflow en su historial; **reversa**: `restore_workflow_version` con el id indicado y publicar.
  - «Seguimiento Automático V6.1» (`xBmNcOiaWP9YxBCP`): reintento en Obtener Seguimientos, Buscar en Chatwoot, Listar Convs Contacto, Registrar Envío CRM y Marcar Enviado CRM. **NO** en «Enviar por Chatwoot» (un reintento tras un error posterior al envío duplicaría el mensaje al cliente). Versión anterior: `f2c14d46-eb13-41a9-bd7d-ad3567710e79`; activa ahora `643c15ff-366a-44a9-91b2-ed40961227a5`.
  - «iAcademy · Seguimientos» (`X32qzNOZqxwg9t0Q`): reintento en la llamada al cron de Academy. Anterior `033ea83f-eea0-4e38-9282-8477cd44c8b4`; activa `4ef1061c-184f-4f15-8d13-19f05ae78f8f`.
  - «321 Contenido IA – Motor» (`Kl0fYMqT2vCYB8Kv`): Ejecutar Motor de 2 a 3 intentos. Anterior `7935a516-e71d-4a78-839d-4b6f918bb6ee`; activa `c7e8a6cd-683c-406b-8615-f63e18bfadc1`.
  - **NO se tocó «Post Pro – Publicar Programadas»** (`EUOjH9vDVTkvaGnl`): su fallo habitual es el «Reel timeout» de 166 s; un reintento repetiría una publicación a medias. Se queda como está hasta que Marketing arregle el timeout.
  - Por qué un reintento ayuda: el error `EAI_AGAIN` ocurre ANTES de que la petición salga (no se pudo ni resolver el nombre), así que repetirla es seguro; y como el fallo es de unos segundos, el segundo o tercer intento casi siempre pasa. No sirve contra un corte largo (45 min el 11-nov).
- **Vercel: no compilar cuando solo cambia documentación (2026-11-12).** `vercel.json` ahora tiene `ignoreCommand`: compara con el último despliegue exitoso (`VERCEL_GIT_PREVIOUS_SHA`) y salta la compilación si lo único que cambió está en `docs/`, `sql/`, `.github/`, `.claude/` o son `*.md`. Probado con commits reales: solo-docs → salta; código, o mezcla de código y docs → compila; variable vacía o SHA inexistente → compila (falla hacia lo seguro). Motivo: el gasto de Vercel era casi todo minutos de compilación ($5,91 de $6,32) por subidas de HANDOFF. **Ojo para todas las sesiones:** un cambio solo de `docs/` o `sql/` ya NO genera despliegue; si algo de ahí debe verse en producción (no debería), tocar también un archivo de código. `scripts/revisar-repo.mjs` falla en Windows por comillas (corre bien en el CI de Linux): arreglo pendiente de quien lo mantenga.
- **CI de `main` en verde otra vez (2026-11-12 ~19:45):** las 3 rutas con `getServiceClient()` fueron corregidas por sus dueños (commit f6b89a76 y anteriores) y las dos últimas corridas pasan.
- **Reintentos en n8n:** primer resultado: tras publicarlos, en ~30 min solo falló «Post Pro – Publicar Programadas» (el que NO se tocó); Seguimiento, Motor y Academy sin errores.
- **Cuenta de servicio de Google (para re-compartir la hoja «DATA 321 INMO»):** `crm-321-calendar@agentes-ia-2.iam.gserviceaccount.com` (es un correo, no un secreto). Debe tener «Editor» sobre la hoja; sin eso `appendFollowUpLog` da «The caller does not have permission» (no bloquea el envío).
- **Migración a R2:** copia re-sincronizada (R2 = Supabase, 0 faltantes; la fábrica sigue creando archivos nuevos en Supabase). Cola: de 137 filas con Supabase se pasó a 74, todas de la fábrica `ia` (41 pendiente, 33 por_aprobar). Black Friday orgánico, anuncios-321/byron/aiuda: ya en R2. Supabase Storage hoy ≈3,8 GB; objetivo <1 GB.

## 2026-11-11 (noche) · Meta de Byron: volver a los límites del plan gratis (Pro fue solo la salida de emergencia)
**Corrección:** el 402 NO fue el cambio de plan; fue el bloqueo por pasar los límites gratis. Byron pasó a Pro para destrabar. Meta: bajar consumo
hasta caber otra vez en el plan gratis y volver a él (el ciclo Pro termina el 11-dic).

Límites gratis vs. hoy: base 500 MB (hoy 78 MB, ok) · **Storage 1 GB (hoy ≈4,4 GB)** · **Egress 5 GB + 5 GB en caché al mes (hoy ≈0,6 GB en el primer día
del ciclo)**. El problema es el Storage y, por reflejo, la salida de datos (los videos se descargan).

Storage por bucket (lectura por API, 2026-11-11): `ai-generated-ads` 4 188 MB · `post-pro-temp` 142 · `academy-medios` 40 · `clientes-documentos` 2.
Dentro de `ai-generated-ads`: `contenido-ia/` 2 079 MB (1 266 archivos: 1 046 MB de piezas ya publicadas, ~1 020 MB de piezas pendientes/por aprobar/canceladas) ·
`estudio/estilos` 1 021 (videos de ejemplo de cada estilo) · `estudio/guardados` 469 · `estudio/referencias` 260 · `estudio/originales` 90 · `estudio/archivos` 61 ·
`estudio/material` 51 (banco de material: su sesión lo está sacando de Supabase hacia Drive) · `campanas` 61 · `reels` 59 · `anuncios` 25.

**Hecho (nivel seguro, sin romper nada):** respaldo local de 131 archivos / 490 MB en `C:\dev\respaldo-supabase\<bucket>\<ruta>` (fuera del repo):
117 archivos de piezas canceladas o con error (313 MB), 6 de `reels/` y `pruebas/` de más de 30 días (59 MB) y 8 temporales de abril en `post-pro-temp` (142 MB).
Estado: respaldados Y **borrados de Supabase el 2026-11-11 con el visto bueno de Byron** (131 archivos, 514 MB; antes de borrar se verificó que cada uno existiera en el respaldo con el mismo tamaño). El respaldo está en `C:\dev\respaldo-supabase\` y copiado a Drive: `G:\My Drive\Respaldos 321\supabase-2026-11-11\` (131 archivos, 490 MB, verificado).
**Cloudflare R2 (2026-11-11):** bucket `crm321-medios` creado (cuenta de Byron, ENAM), S3-compatible, 10 GB gratis y sin cobro por salida. Variables en Vercel (producción) y `.env.local`: `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_ENDPOINT`, `R2_BUCKET` (cliente `@aws-sdk/client-s3`, region `auto`). Prueba de subir/leer/listar/borrar: OK. `CLOUDFLARE_TOKEN` (no sirve para R2) se borró de Vercel.
- **Copia TERMINADA y VERIFICADA (2026-11-11 noche):** 2359 archivos, 3 806 MB (todo `ai-generated-ads` y `academy-medios`) con la MISMA ruta: clave R2 = `<bucket>/<ruta>`. Verificación independiente (lista de Supabase vs lista de R2): 0 faltantes, 0 con tamaño distinto. Supabase NO se toca hasta que el código apunte a R2. Los archivos que se creen en Supabase después de esta fecha (p. ej. olas nuevas de anuncios) hay que recopiarlos: scripts `copiar-r2.mjs` (idempotente: salta lo que ya está) y `verificar-r2.mjs` en el scratchpad de la sesión de infraestructura.
- **Banco de material (confirmado 2026-11-11):** `ai-generated-ads/estudio/material/` (195 archivos, 51 MB) ya fue borrado de Supabase por esa sesión con el visto bueno de Byron; sus fichas leen de Drive. Su copia en R2 queda sin uso (se borra al cerrar la migración o si Byron lo pide).
- **Anuncios 321 ola 4:** 4 JPG nuevos (`o4-obra-*`) ya copiados a R2; esa sesión cambiará sus URLs y avisará para borrarlos de Supabase.
- **REGLA DE BORRADO FINAL de Supabase Storage (pedida por ADS, 2026-11-11 19:15):** antes de borrar un archivo se cruza contra TODAS las filas no finales de `publicaciones_programadas` (`pendiente`, `por_aprobar`, programadas), y contra las tablas del estudio. Hay 14 publicaciones de 321 (ola 4) programadas hasta el 15-nov 18:15 con `media_urls` a `campanas/anuncios-321/ola4/*.jpg` en Supabase (19 archivos): no tocar `campanas/` antes de que esas filas apunten a R2, y no antes del 16-nov. Las olas 1–3 y venta rápida «pendiente» igual. Los creativos de anuncios ya activos en Meta no dependen de Supabase.
- **Cruce de la cola (2026-11-11 noche):** de 137 filas no finales de `publicaciones_programadas`, 122 aún tienen URLs de Supabase Storage: fábrica `ia` 76 filas (pendiente 49 / por_aprobar 27; ≈481 archivos de `contenido-ia/`), `black-friday-2026` 44 filas (84 archivos), `anuncios-byron` 1 (7), `anuncios-aiuda` 1 (1). `anuncios-321` ya quedó en R2 (ADS reescribió 12 filas; Anuncios 321 pasó repo y Biblioteca). Dueños avisados con el detalle; nada de eso se borra hasta que cada dueño reescriba sus `media_urls` y avise. Borrados hechos: 4 JPG `o4-obra-*` (cruzados contra cola y Biblioteca antes). `ola2/o2-valor-portada.jpg` no existe en ningún lado (ya estaba rota; de Anuncios 321).
- **Sesiones avisadas del cambio:** Fábrica de reels/estudio (migrar código de subida/lectura a R2 y reescribir o resolver las URLs viejas guardadas en la base), anuncios-321 (no más archivos pesados a Supabase), banco de material (Drive).
- **URL pública de R2 ACTIVADA por Byron (2026-11-11)**: `https://pub-8837ad3d67ba44ae8ef3ec74569eda6f.r2.dev`, guardada como `R2_PUBLIC_URL` (Vercel producción y `.env.local`; no es secreta). Lectura probada sin credenciales: imagen y video con tipo y tamaño correctos. URL de un archivo = `R2_PUBLIC_URL/<bucket>/<ruta>` (p. ej. `…/ai-generated-ads/anuncios/aiuda/ola1/…/a1-numero.png`). `r2.dev` tiene tasa limitada y no es para producción; lo correcto a futuro es un dominio propio (`321archlab.com` hoy tiene DNS en Vercel, no en Cloudflare: pasarlo o delegar un subdominio). Al cambiar a dominio propio solo cambia `R2_PUBLIC_URL`: el código debe leer SIEMPRE esa variable, nunca la URL escrita.
- **Orden de migración:** (1) copia verificada → (2) Byron activa la URL pública → (3) Marketing/estudio apunta lo nuevo y las lecturas a R2 (código suyo, ya avisado) → (4) se borra de Supabase solo lo verificado en R2 → (5) se mide contra 1 GB. Regla nueva: nada pesado nuevo a Supabase Storage.
Ese nivel baja de ≈4,4 GB a ≈3,9 GB: **no alcanza**; para llegar a 1 GB hay que sacar lo estructural:
1. `contenido-ia/` de piezas ya publicadas (≈1 GB): una vez publicadas en Meta/IG ya no se necesita el archivo en Supabase; falta decidir qué ve el CRM en el historial (miniatura chica en lugar del video).
2. `estudio/estilos`, `guardados`, `referencias`, `originales` (≈1,8 GB): moverlos a disco local/Drive y que el estudio los lea de allí. Es cambio de código del área Marketing/estudio.
3. Regla nueva para todo lo que se genere: subir a Supabase solo mientras se publica y borrar después (en `post-pro-temp` ya existe esa limpieza); el material pesado nuevo va a Drive.
Alternativa a evaluar: Storage de Cloudflare R2 (10 GB gratis, sin cobro por salida) mantiene los enlaces públicos sin pagar Pro; decisión de Byron.

**Git limpiado (sin perder nada):** quitados 11 worktrees viejos (limpios y con todos sus commits ya en `origin/main`) y sus ramas: ads-multicuenta, agent-a1b56e7a…, agent-a6702fea…,
agent-adcb8004…, cobros-clientes, cotiza-sitio, historias-ig-fb, nostalgic-wing, plan-comercial, precio-unico, reverent-carson. Borrados 4 `tmp_pack_*` huérfanos. Quedan 21 worktrees.
NO tocados: los de sesiones activas, `sitio-321-panel` (133 cambios sin confirmar) y `rev-redes-1105`/`revision-redes-1105` (52 cambios sin confirmar, rama `main`): son de otras sesiones.
**`gh` instalado** (v2.103.3, `C:\Program Files\GitHub CLI\gh.exe`); falta que Byron haga `gh auth login` una vez.

## 2026-11-11 (tarde) · Supabase leído en el panel (solo lectura)
Organización «Emprendimientum», proyecto `crm-321` (rama `main`, producción). **Ya NO es plan gratis: está en Pro.** Ciclo de facturación
11-nov → 11-dic (empieza hoy; sin facturas pasadas), por lo que el 402 de la noche del 10-nov coincide con el paso de gratis a Pro (inferido, no
confirmado). CLAUDE.md regla H y varias notas aún dicen «plan gratis»: están desactualizadas.
| Medida | Valor | Límite Pro | Lectura |
|---|---|---|---|
| Base de datos | 78 MB (+96 MB WAL, 170 MB sistema) = 0,34 GB | disco 8 GB | holgado (4 %) |
| Storage (archivos) | 3,76 GB | 100 GB | holgado |
| Egress | 0,59 GB (0,40 GB en caché) | 250 GB | holgado |
| Disk IO Balance | 99 % | — | sin presión de IO |
| CPU / memoria | 6 % / 49 % | compute Micro (1 GB) | memoria a vigilar, no urgente |
| Compute | Micro, 20 h en el ciclo | $10 de crédito incluido | sin costo extra |
- **Spend cap ACTIVADO**: si alguna cuota se excediera, el proyecto pasaría a solo lectura / lentitud en vez de cobrar. Con el uso actual no hay riesgo;
  decisión de Byron si quiere desactivarlo para no tener nunca un corte.
- No hace falta recortar nada en la base. Las reglas de «escrituras en lote» (H) siguen siendo buena práctica, pero ya no es una emergencia.

## 2026-11-11 · Primera auditoría (solo lectura, nada modificado)

### Piezas y estado
| Pieza | Estado | Nota |
|---|---|---|
| Railway `321` (Primary, Worker, Postgres, Redis, Chatwoot, Valkey, postpro-321) | SUCCESS | `webhook-321inmo` sin despliegue: abandonado, a propósito |
| n8n (`primary-production-ed243.up.railway.app`) | `/healthz` 200 | 33 workflows |
| CRM Vercel (`crm.321archlab.com`) | 200 | despliega solo desde `main`, varios despliegues por hora |
| Academy (`academy.321archlab.com`) | 200 | |
| Chatwoot | 200 | |
| `postpro.321archlab.com` | `/` da 404 **a propósito** | ver abajo |

### `postpro.321archlab.com` da 404: NO es una falla
`postpro-321/main.py` tiene `SoloMotorMiddleware` (hardening): solo deja pasar `/api/motor/*` y `/salud`; todo lo demás devuelve 404 para que nadie gaste OpenAI
sin autenticación. `/salud` → `{"ok":true}` y `POST /api/motor/procesar` responde 200 a n8n (logs de Railway). Para reactivar las rutas viejas hay
que poner `POSTPRO_LEGACY=1` en Railway, **no** hacerlo sin necesidad. Para comprobar que está vivo usar `/salud`, no `/`.

### Fallos de n8n del 10–11 nov (129 ejecuciones con error) y su causa
1. **Supabase `crm-321` respondió `402 Payment Required`** el 10-nov ~19:30 hora local (00:26–00:46 UTC del 11-nov; visto en el Motor de Contenido
   y «Obtener Seguimientos»). Es el límite del plan gratis (regla H). Hoy responde bien (REST 170–300 ms). **Pendiente:** ver en el panel
   de Supabase → Settings → Billing/Usage qué cuota se pasó (egress, disco, IO) y decidir plan Pro o recorte. Requiere que Byron inicie sesión en
   supabase.com (la sesión del navegador no la tiene) o dé un Access Token.
2. **DNS `EAI_AGAIN`** en el n8n de Railway 04:46–05:32 UTC del 11-nov (~45 min) → fallaron Motor, Academy y Post Pro. Se recuperó solo. Los
   reintentos del nodo no ayudan en un corte de 45 min.
3. **«Seguimiento Automático 321 V6.1» (`xBmNcOiaWP9YxBCP`)**: ~11 % de corridas fallan en «Marcar Enviado CRM»: `/api/webhook`
   `mark_follow_up_done` responde 500 con `PGRST102 Empty or invalid json` (intermitente, PostgREST/Supabase). **El follow-up sí queda marcado
   `sent`** (verificado con el id `b0d582af…`), por eso no hay doble envío; se puede perder la actividad del lead y el contador. Arreglo = código
   (idempotente + try/catch aparte) en `src/app/api/webhook/route.ts`: es del área Agente/Seguimiento. **RESUELTO el 2026-11-11** por esa sesión
   (commit `08b63baa`, verificado en `origin/main`): ahora responde 200 aunque falle Supabase al registrar actividad/lead. Falta comprobar que en
   las próximas corridas de V6.1 ya no aparezca el error en «Marcar Enviado CRM».
4. **«Post Pro – Publicar Programadas» (`EUOjH9vDVTkvaGnl`)**: `GET /api/post-pro/schedule` → 500 «Reel timeout». El reel tarda más que el límite.
   Del área Marketing (avisada).
5. **Google Sheets**: `appendFollowUpLog: The caller does not have permission` (no bloqueante). La service account perdió permiso sobre la hoja
   «DATA 321 INMO». Pendiente de Byron: volver a compartir la hoja con la service account (o desactivar ese log).

No se editó ningún workflow: las causas son cuota de Supabase, DNS del proveedor y código de aplicación, no la lógica de los workflows.

### Sesiones avisadas (2026-11-11)
Seguimiento/Agente/Citas, Fábrica de reels, AiUDA, Redes (revisión continua): reciben los puntos 1–5 y la regla de no tocar n8n sin avisar.

### Orden de la casa (Git)
- `main` del checkout principal estaba 14 commits atrás de `origin/main` (normal: se trabaja en worktrees).
- 31 worktrees en `.claude/worktrees/`: varios de ramas viejas (`agent-*`, `ecstatic-wright`, `nostalgic-wing`, `reverent-carson`…). **Limpiar solo con
  permiso de cada dueño** (regla 3 de CLAUDE.md); no se borró ninguno.
- `.git` pesa 245 MB; 4 archivos `tmp_pack_*` huérfanos (~4,7 MB) en `.git/objects/pack/`: seguros de borrar cuando ninguna sesión esté
  haciendo `git fetch/gc`. 2 entradas en la pila de stash (ajenas, no tocar).
- 52 archivos sin seguir en `docs/capturas/` (PNG/JPG de otras sesiones): ocupan espacio; deciden sus dueñas.
- CI: `.github/workflows/ci.yml`. No hay `gh` instalado en esta PC: no pude leer el último resultado de Actions (regla 9). Pendiente instalar `gh` o
  revisar en GitHub → Actions.

### Cómo auditar Supabase hoy (lo que SÍ se puede hacer)
- Con `SUPABASE_SERVICE_ROLE_KEY` de `.env.local` por REST: conteos exactos y latencia. Conteos al 2026-11-11: `leads` 247, `lead_activities` 4 070,
  `scheduled_follow_ups` 4 103, `follow_up_logs` 672, `publicaciones_programadas` 475.
- Lo que NO se puede por REST: tamaño en disco, índices, IO, consultas lentas, cuotas. Necesita el panel (Reports/Usage) o un Access Token de
  Supabase (Account → Access Tokens) para la API de gestión.

### Pendientes de esta área (en orden)
1. ~~Leer cuota/uso de Supabase~~ HECHO (tabla de arriba): Pro, todo holgado, el 402 fue el cambio de plan.
2. Decidir si se desactiva el spend cap (hoy activo) y corregir «plan gratis» en CLAUDE.md (regla H) — CLAUDE.md lo cambia quien tenga permiso de Byron.
3. Re-compartir hoja «DATA 321 INMO» con la service account.
4. Instalar `gh` para ver Actions.
5. Alertas: confirmar que «321 INMO – Alertas de Error» (`8L1IHgJRh8LU7Mfj`) cubre Seguimiento, Motor y Post Pro (hoy cada falla se enteró por revisión manual).
6. Actualizar el mapa `04-datos-infraestructura-n8n.md` (conteos de septiembre).
