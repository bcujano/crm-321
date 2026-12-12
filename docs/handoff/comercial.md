# HANDOFF · Comercial (dirección comercial, marketing y ventas)

> Lo vigente de esta área, lo más nuevo arriba. Plan completo, inventario de repos, precio único, botones de pago y actas:
> [`../47-plan-comercial.md`](../47-plan-comercial.md).

## 2026-12-12 (5) — Punto 2: Pixel de Meta en /reels-inmobiliarios (listo, apagado hasta que haya Pixel)

- `src/app/reels-inmobiliarios/route.ts`: carga el Pixel solo si existe `INMO_PIXEL_ID` (o `ACADEMY_PIXEL_ID`) en Vercel; sin Pixel no sale nada a Meta. Eventos: `PageView` + `ViewContent` (al abrir), `InitiateCheckout` (al pulsar «Lo quiero»), `Lead` (al dejar sus datos), `Purchase` (al quedar pagado, una sola vez por compra). El `fbclid` viaja con los UTM al registro.
- Sin probar en navegador: el entorno en la nube no pudo instalar dependencias (`cdn.sheetjs.com` bloqueado), así que solo pasó el chequeo de tipos de este archivo. Falta `next build` y ver la página con un Pixel de prueba.
- **Para dirección:** ¿qué Pixel usar? Recomendación: el de aiuda. INMO (`INMO_PIXEL_ID`). Sin ese dato queda apagado. Falta aún: página de gracias propia y seguimiento de quien deja datos y no paga.

## 2026-12-12 (4) — Sesión en la nube: punto 1 bloqueado, falta de llaves (para dirección)

**Qué comprobé (sesión en la nube, worktree `kit-reels`):** `claude -p --model opus` SÍ responde aquí (usa el plan de la cuenta de esta sesión); `ffmpeg`, `node` y `python3` están. **No hay** llave de Gemini ni credenciales de PayPal (ni sandbox) en el entorno, y no existe `.env.local`.

**Para dirección (decisiones/datos que necesito):**
1. **Reel completo en A y B con Opus + Gemini.** Falta la llave de Gemini (pasarla por `request_credential` del entorno, nunca en el chat). Un reel con Opus gasta plan compartido (semanal al 80 %, reinicia 14-dic 08:00 UTC). Recomendación: hacerlo después del reinicio del 14-dic, de a uno. Sin llave de Gemini, solo se puede probar con voz de Edge.
2. **Suscripción PayPal del plan $297.** Falta cuenta sandbox (client id/secret) o el «dale» para una compra real de $297 y cancelarla. Recomendación: sandbox.
3. Pegar `sql/136_reels_extra_y_cupo_10.sql` en Supabase (lo lleva Byron).

Mientras tanto no toqué método, marca ni precios. Pauta del Kit $25: la lleva otra sesión, no es de esta.

## RETOMAR DESDE OTRA CUENTA (kit de reels aiuda. INMO) — 2026-12-12 · leer esto primero

**Encargo de Byron:** vender el «Kit Reels Inmo IA» y su escalera de precios desde una página propia de aiuda. INMO (nada de Byron ni de 321), con reels de nivel fábrica. **Meta comercial: $5.000 USD hasta Navidad (25-dic-2026)**. Byron lleva la producción de los reels de los packs y planes; el kit lo hace el comprador con su propio Claude y su propia llave de Gemini (nada gasta de Byron).

**Dónde está todo (rama `main` de `bcujano/crm-321`, todo subido; último commit del tema: «Plan mensual de reels: suscripción recurrente de PayPal»):**
| Qué | Dónde |
|---|---|
| Página de venta y compra en la misma ventana | `src/app/reels-inmobiliarios/route.ts` → https://crm.321archlab.com/reels-inmobiliarios (HTML propio; clips en `public/kit-reels-321/`) |
| Cobro: PayPhone, transferencia, **PayPal recurrente (plan mensual)** | motor existente `src/lib/pagina/*` (slug interno `byroncujano`, el comprador no lo ve); plan mensual en `src/lib/pagina/plan-reels.ts`; webhook `src/app/api/publico/saas/paypal-aviso/route.ts` (llama primero a `avisoReels`) |
| Productos y formularios | `src/lib/pagina/pedidos.ts` (`REELS_PACK_PROPIEDAD`, `REELS_PLAN_10`, `ESTILO_PROPIO`, encargos) + `sql/134_reels_escalera_aiuda_inmo.sql` (**ya pegado por Byron**) + kit `KIT_REELS_INMO` ($25, `sql/115`) |
| El kit (fuente) | `kits/reels-inmo/` · `comun/` (metodo.md, bloques.md, estilos/×4, captura.js, audio.js, licencia) · `skill/` (versión B) · `armador/` (versión A) |
| Empaquetado a ZIP | `node scripts/kit-reels/empaquetar.mjs` → `src/lib/kit-reels/archivos.ts` (GENERADO; se vuelve a correr tras tocar `kits/`) · pruebas `src/lib/kit-reels/kit.test.ts` y `src/lib/pagina/plan-reels.test.ts` |
| Entrega al comprador | tras pagar elige A o B (definitiva) y descarga el ZIP firmado desde la misma ventana y «Mis compras» |

**Los dos productos del kit (el comprador elige UNO):**
- **A «Armador»** (`reels-inmo-armador.zip`): `Abrir aqui.html` + `servidor.py` (puente local 127.0.0.1 con clave al azar que llama `claude -p --model opus|sonnet`, o sea el plan del comprador) + `Iniciar.bat/.command` + skill `instalar-armador`. También se conecta con llave de Anthropic o copiar/pegar en claude.ai. Dos llamadas a Claude (guion, animación), voz de Gemini con la llave del comprador, revisión automática y MP4 por WebCodecs. Modelo por defecto Opus; Sonnet opcional.
- **B «Estudio»** (`reels-inmo-estudio.zip`): carpeta con `SKILL.md` + `AGENTS.md` (Claude Code, Codex, agentes con consola); scripts `instalar`, `fotos`, `voz`, `subtitulos`, `sonido`, `revisar`, `render`; ejemplo completo; «Crear un estilo propio». Probada con Opus: un subagente la siguió solo y entregó un reel de 35 s.

**El método (por qué los reels ya no son de plantilla):** Opus escribe cada plano a mano (HTML + GSAP, contrato de HyperFrames 0.10.39): historia → SPEC con números → voz primero (tiempos reales por palabra) → composición → sonido con causa → revisión cuadro a cuadro (P0/P1). Todo en `kits/reels-inmo/comun/metodo.md`. **No volver nunca a compiladores de plantillas** (Byron los calificó de «terribles»). Los estilos son carpetas `ESTILO.md` (fijo / nuevo en cada reel / look en números / planos / voz y sonido / prohibido / QA), igual que los kits de la fábrica (`postpro-321`, tabla `estudio_biblioteca`).

**Reglas de Byron que mandan:** solo motion graphics con HyperFrames (fotos/videos del usuario como base); motor Opus; todo conectado a las cuentas del usuario; marca **aiuda. INMO** (nada de 321 ni de Byron en lo que ve el comprador; cobros a nombre de Tresdosuno Soluciones Inmobiliarias SAS); nada sale mudo (voz, música, efectos, subtítulos); nada a clientes ni a Meta sin su «dale»; la escalera de precios está aprobada: Kit $25 · Pack 5 reels $120 · Plan mensual 10 reels $297 (PayPal recurrente) · Estilo propio $149 · Fábrica completa (cotizar).

**Cómo trabajar (CLAUDE.md manda):** worktree propio; `git pull --rebase origin main`; `npx tsc --noEmit` y `npx next build` antes de subir; la carpeta principal `C:\dev\crm-321` tiene `node_modules` vacío (instalar solo en el worktree: `npm ci`). Para probar la página sin tocar la base real: servidor local `npx next dev -p 3399` y respuestas simuladas en el navegador (no crear leads/compras de prueba en producción: el sistema lo bloquea y la regla J/I lo prohíbe). Probar el kit empaquetado: `NEXT_PUBLIC_SUPABASE_URL=http://x.local NEXT_PUBLIC_SUPABASE_ANON_KEY=x SUPABASE_SERVICE_ROLE_KEY=x npx tsx <script que llame armarKit('a'|'b', …)>`.

**Qué NO está probado (hacerlo primero):**
1. Un reel completo con un Claude vivo: `claude -p` (en la PC de pruebas la sesión estaba vencida) y la API de Anthropic. El puente se probó con un Claude simulado.
2. La voz de Gemini con una llave real (no había llave). Los reels de muestra usaron la voz de Edge.
3. Una **suscripción real de PayPal** del plan de $297 (ni siquiera en sandbox) y que el webhook traiga los eventos de suscripción y `PAYMENT.SALE.COMPLETED`.
4. Un pago real con PayPhone/transferencia desde la página; Mac; ChatGPT (un chat sin consola no puede renderizar video; está dicho en las preguntas de la página).

**Pendiente en orden:**
1. Probar la suscripción de PayPal (sandbox o compra real de $297 y cancelar) y un reel completo con las llaves de Byron (Opus + Gemini) en A y en B.
2. Analítica y seguimiento de la página: píxel de Meta, página de gracias con evento, seguimiento de quien deja datos y no paga.
3. Plan de ventas de los $5.000 (hipótesis, medir en 3 días): reel de muestra gratis de la propiedad del cliente a corredores e inmobiliarias de Quito/Guayaquil/Cuenca; los reels de noticias de 321 como prueba con la palabra «REELS»; los 37 leads «contactado» del HANDOFF de dirección (10-dic). Mezcla de referencia: ~40 kits + 15 packs + 6 planes + 4 estilos ≈ $5.178. **No hay conversión probada: medir antes de prometer.**
4. Capacidad de producción de los packs/planes (Byron: la tiene cubierta; falta medir costo y tiempo de un reel con Opus).
5. Si se quiere: los dos reels de ejemplo de la página pueden renovarse con salidas de otros estilos; añadir más estilos a `comun/estilos/`.

**Archivos locales NO subidos (solo en la PC de Byron, worktree `.claude/worktrees/embudo-kit-reels`):** `prueba-opus/reel-cabana/` (el reel de 35 s hecho por Opus siguiendo la skill, con REVIEW.md), `prueba-estudio/`, `prueba-kit*/`, `prueba-skill/`, `prueba-pk/`. Son pruebas; no hace falta subirlas. Las llaves (`.env.local`) nunca van al repo.

**Mensaje para arrancar la otra cuenta (pegar tal cual):**
> Retoma el trabajo del kit de reels de aiuda. INMO. Lee primero `docs/handoff/comercial.md`, sección «RETOMAR DESDE OTRA CUENTA», y `CLAUDE.md`. Crea tu propio worktree desde `origin/main`. No cambies el método (composición a mano con Opus ni plantillas), la marca ni los precios aprobados. Empieza por el punto 1 de «Pendiente en orden» y no mandes nada a clientes ni a Meta sin el «dale» de Byron; si necesitas una decisión, escríbela en «Para dirección».

## 2026-12-12 (3) — Plan mensual de reels con PayPal recurrente

Byron (12-dic): «sql listo · yo tengo cubierta la producción de reels · el plan mensual se paga recurrente con PayPal, como lo hace /sistemas». `sql/134` ya está pegado: la escalera completa sale en `/reels-inmobiliarios`.
- **`REELS_PLAN_10` ($297 al mes) se cobra SOLO con una suscripción de PayPal** (cobro automático cada mes; otra forma de pago la rechaza el servidor). Módulo nuevo `src/lib/pagina/plan-reels.ts`: busca o crea el producto y el plan de PayPal (el nombre del plan lleva el precio: si el catálogo cambia, nace otro plan), crea la suscripción con `custom_id = reels:<id de la compra>` y la deja en `pagina_compras` (forma `paypal`, `pasarela_id` = id de la suscripción). Reutiliza `lib/suscripciones/paypal.ts` (el de SaaS).
- **Confirmación:** al volver de PayPal (`/api/publico/pagina/paypal?compra=…&plan=1`, que consulta el estado real de la suscripción) y por el aviso ACTIVATED / PAYMENT.SALE.COMPLETED del webhook existente (`/api/publico/saas/paypal-aviso` ahora llama primero a `avisoReels`; solo atiende lo que es de reels). Cada mes cobrado avisa a ventas («toca la tanda 10 reels») y queda en `detalle.renovaciones`; si PayPal suspende, falla el cobro, cancela o vence, avisa y marca `detalle.plan_estado`.
- **Página:** la tarjeta del plan solo se muestra si PayPal está configurado; el modal ofrece únicamente «PayPal · cobro automático cada mes», va a PayPal en la misma pestaña y al volver (`?pago=listo|pendiente|cancelado`) retoma sola.
- **Requisito de PayPal:** el webhook (`PAYPAL_WEBHOOK_ID`) debe incluir BILLING.SUBSCRIPTION.ACTIVATED/CANCELLED/SUSPENDED/EXPIRED/PAYMENT.FAILED y PAYMENT.SALE.COMPLETED (ya lo pide el SaaS). Sin webhook igual se confirma al volver de PayPal, pero no se registran las renovaciones.
- **Probado:** pantallas con respuestas simuladas; pruebas unitarias del plan (`plan-reels.test.ts`: reutiliza, crea mensual sin fin con el precio exacto, otro plan si cambia el precio). **No probado:** una suscripción real en PayPal (ni sandbox); hacerlo con $297 o con el plan en sandbox antes de pautar. La producción de los packs y los planes la lleva Byron.

## 2026-12-12 (2) — Kit Reels: método de Opus, dos productos nuevos, puente a tu Claude y escalera de precios

Byron (12-dic): «solo motion graphics con HyperFrames (fotos y videos como base); el motor obligatorio es Opus; todo conectado a lo del usuario; B como carpeta que cualquier agente use; la A conectada a su Claude con un instalador tipo skill; la escalera de precios me gusta; apliquemos todo». **Meta comercial: $5.000 USD hasta Navidad** (no 5.000 videos).
- **Qué cambió de fondo:** se descartó el compilador de plantillas (daba reels de plantilla, «terribles»). Ahora Opus escribe cada plano a mano (HTML + GSAP, contrato de HyperFrames) a partir de historia → SPEC con números → tiempos reales de la voz → revisión cuadro a cuadro. El método está en `kits/reels-inmo/comun/metodo.md` y `bloques.md`; 4 estilos en `comun/estilos/` (recibo-que-se-va, plano-que-se-dibuja, recorrido-con-cifras, la-cuenta-clara).
- **B = «Estudio»** (`kits/reels-inmo/skill/`, carpeta con SKILL.md + AGENTS.md para Claude Code, Codex y agentes con consola): scripts `instalar` (prueba de humo), `fotos`, `voz` (Gemini con la llave del usuario; sin llave cae a Edge), `subtitulos`, `sonido`, `revisar`, `render`; ejemplo completo; «Crear un estilo propio». **Probada con Opus:** un subagente Opus siguió solo la skill y entregó un reel de cabaña de 35 s (plano azul, cotas, barras $410 contra $520, cierre sostenido) con REVIEW.md; sus 10 correcciones ya están aplicadas.
- **A = «Armador»** (`kits/reels-inmo/armador/`): `Abrir aqui.html` + `servidor.py` (puente local en 127.0.0.1 con clave al azar que llama `claude -p --model opus|sonnet`, o sea el plan del usuario) + `Iniciar.bat/.command` + skill `instalar-armador`. Tres vías a Claude: puente (un clic), llave de Anthropic, copiar y pegar en claude.ai. Dos llamadas a Claude: guion y animación (con los tiempos exactos de la voz de Gemini); revisión automática en el navegador (texto fuera de cuadro, tramos quietos, primer cuadro, tamaño); ajustes; MP4 por WebCodecs. Probada de punta a punta con un Claude simulado (puente real, iframe, subtítulos, audio, MP4 H.264+AAC de 32,5 s).
- **Entrega:** `src/lib/kit-reels/archivos.ts` (generado por `node scripts/kit-reels/empaquetar.mjs`): A = `reels-inmo-armador.zip`, B = `reels-inmo-estudio.zip`; la elección sigue siendo única. Pruebas: `src/lib/kit-reels/kit.test.ts`.
- **Escalera en `/reels-inmobiliarios`:** Kit $25 · Pack de 5 reels de tus propiedades $120 (`REELS_PACK_PROPIEDAD`) · Plan mensual 10 reels $297 (`REELS_PLAN_10`) · Estilo propio $149 (`ESTILO_PROPIO`) · Fábrica completa (cotizar). Los tres nuevos son encargos con formulario en la misma ventana de compra (PayPhone o transferencia a Tresdosuno Soluciones Inmobiliarias SAS); al pagar se abre el encargo y se avisa a ventas (`pedidos.ts`, `pedidos-servidor.ts`). **Falta pegar `sql/134_reels_escalera_aiuda_inmo.sql` en Supabase** (también actualiza los textos del kit): hasta entonces la página solo muestra la tarjeta del kit. No pude escribirlo yo: la escritura directa al catálogo de producción me la bloquearon.
- **NO probado:** el director real (`claude -p`, API de Anthropic) con una sesión viva —la CLI de esta PC tenía la sesión vencida—; la voz de Gemini con una llave real (aquí no hay); Mac; un pago real. Hacer un reel completo con las llaves de Byron antes de pautar.
- **Para dirección:** (1) pegar sql/134; (2) quién produce los packs y el plan (Opus con la skill B; ~10 reels por día de capacidad por medir); (3) precio y plazo de «Plan mensual» (hoy se paga mes a mes, sin cobro recurrente).

## 2026-12-12 — Kit Reels Inmo IA **nivel fábrica**: director de Claude, voz de Gemini del usuario, una sola toma

Byron: «las dos versiones deben estar disponibles y funcionales con productos entregados de altísimo nivel como los de las fábricas; las dos deben conectarse a su plan de Claude (solo Opus o Sonnet); voces de Gemini con la API del usuario».
- **Núcleo compartido** (`kits/reels-inmo/comun/`): `estudio.js` (compositor DOM + GSAP, portado de `estudio_hf.py`: una toma, cámara, transiciones, texto por palabra; plantillas foto, plano, dato, barras, pregunta, paso, comparar, cta, persona), `director.txt` (el prompt del director adaptado a inmobiliario: oficio de gancho/retención, prohibidos y regla de que ninguna cifra sale de la ficha), `audio.js` y `estudio_audio.py` (música y efectos por código, ducking, voz de Gemini con la llave del usuario), `captura.js` (dibuja la composición cuadro por cuadro en el navegador).
- **Versión A** (`a/Abrir aqui.html`, un solo archivo): ficha → guion → voz → vista → MP4 (WebCodecs H.264+AAC). Claude: «con mi plan de Claude.ai» (copiar el pedido y pegar la respuesta, sin llaves) o «con mi llave de Anthropic» (un clic, `claude-opus-5-5` / `claude-sonnet-5-5`, y búsqueda web para la zona). Un navegador no puede usar un plan Pro/Max por sí solo: por eso las dos rutas. Llaves solo en el navegador del usuario (opcional «recordar»).
- **Versión B** (skill `reels-inmo`): `scripts/armar_estudio.py` llama a `claude -p --model opus|sonnet` (plan del usuario), valida cifras, graba la voz con `GEMINI_API_KEY` del usuario (sin llave cae a la voz de Edge), arma con HyperFrames 0.8.188 y deja `reel.mp4`, `reel.txt` y `reel_hoja.jpg`. `--solo-guion` para aprobar antes de gastar.
- **Quitado:** el motor canvas viejo (`motor.js`, `armar_motion.py`) y `guionista.md`. Se regenera con `node scripts/kit-reels/empaquetar.mjs`; pruebas en `src/lib/kit-reels/kit.test.ts`.
- **Probado (12-dic):** A desde el ZIP entregado: 802 cuadros en 10 s, MP4 H.264+AAC 1080×1920 a 30 fps con música y efectos. B desde el ZIP entregado: reel de 29 s con HyperFrames. Mismo diseño en las dos. Con guion escrito a mano (storyboard de prueba) y voz de Edge.
- **NO probado, falta antes de pautar:** (1) el director real por `claude -p` (la sesión de la PC de pruebas estaba vencida) y por la API de Anthropic; (2) la voz de Gemini con una llave real (no hay llave de prueba en esta PC); (3) grabar el reel con Claude Opus; (4) Mac. Lo ideal: Byron o dirección corren un reel con sus llaves.
- **Para dirección:** el kit ahora lleva el método de la fábrica (director, oficio de guion, compositor) pero no el motor Skia, los personajes con voces por personaje, la publicación ni la medición. Decisión pendiente: si el prompt del director en el ZIP está bien o se deja más corto.

## 2026-12-11 — Embudo del Kit Reels Inmo IA: marca **aiuda. INMO**, compra cerrada dentro de la página

- **URL:** https://crm.321archlab.com/reels-inmobiliarios (`src/app/reels-inmobiliarios/route.ts`). Marca aiuda. INMO (Byron, 11-dic: «la marca no es 321 es aiuda inmo»). Sin Byron ni 321 en la vista.
- **Compra sin salir de la página** (Byron: «nada de mandar a WhatsApp, ahí se debe cerrar la compra»): datos → PayPhone o transferencia → elegir versión A/B (definitiva) → descarga del ZIP. Reutiliza el motor existente (`registro` con `compra=KIT_REELS_INMO`, `comprar`, `comprobante`, `compras`, `kit`) con el slug interno `byroncujano`; el comprador no lo ve. El lead entra con las etiquetas `aiuda` y `pagina-personal`, y la nota de origen dice «Página personal de Byron» (solo interno).
- **Cobros a nombre de Tresdosuno Soluciones Inmobiliarias SAS** (PayPhone y datos de transferencia salen de la configuración del motor). PayPal no se ofrece aquí.
- **Precio:** `catalogo_aiuda` → `KIT_REELS_INMO`, $25 + IVA. Un recargo de tarjeta, si Byron lo fijó en Mi página, se suma solo en PayPhone.
- **Probado:** pantallas de punta a punta con respuestas simuladas (no se escribió nada en la base real); el motor de cobro ya estaba probado el 19-nov. **No probado:** un pago real con PayPhone desde esta página ni una transferencia real; antes de pautar, que Byron compre uno.
- **Falta:** píxel de Meta en esta página, página de gracias con evento propio, seguimiento de quien dejó datos y no pagó.

## 2026-12-05 — Órdenes de dirección general: monto de la comisión de aliados (Byron: «Sí», decisión #27) · CORREGIDA el mismo día
- **Regla de Byron (5-dic, corrige mi primera orden):** la comisión es el **3 % del valor del costo del proyecto**, y **ese 3 % ya incluye el IVA**
  del pago al comisionista (el aliado no recibe 3 % más IVA). Pagada en dos mitades: al cobrar el 50 % de inicio y al cobrar el 30 %.
- **El texto de la landing /aliados («IVA incluido») está bien: no se toca.** Mi primera orden decía «3 % sobre el total con IVA»: era un error de dirección.
- **Hecho por dirección (5-dic, Byron confirmó):** «costo del proyecto» = subtotal **sin IVA** de la cotización aceptada. `src/lib/aliados-comision.ts` y
  `aliados-servidor.ts` ya calculan el 3 % sobre ese subtotal; el total con IVA solo mide cuánto pagó el cliente (50 % y 80 %). Si la cotización no tiene
  subtotal, la comisión sale «sin dato». Ejemplo: contrato $11.500 con IVA → costo $10.000 → comisión $300. Pruebas (7), tsc y build en verde.
- El mensaje a los aliados no sale sin el «dale» de Byron.

## 2026-11-26 — Órdenes de dirección general: aliados y Bolívar
- **Aliados (Byron: «debemos trabajar sobre eso»):** no existe lista de aliados en el sistema. Armar la lista (inmobiliarias, corredores,
  lotizadoras y arquitectos de Quito y valles): desde Prospección del CRM más los contactos que dé Byron. Comisión aprobada: **3 % del contrato
  firmado, IVA incluido**, en dos mitades (50 % de inicio y 30 %). Preparar el mensaje y el registro del aliado en el CRM; nada sale sin el «dale».
- **Bolívar Sánchez (US$ 200.000):** Byron lo llama el 26-nov a primera hora. Dejar su ficha lista para la llamada.

## 2026-11-23 — CRM IA Básico a $150/mes y comisión de aliados · **Para dirección**

**#14 CRM IA Básico (Byron: «Sí 150»). Hecho.** Queda en $3.500 de instalación + $150 al mes, más IVA.
- Lugar único: fila `CRM_BASICO` de `catalogo_aiuda` (Mi página → Precios). Cambiada en producción con la llave de servicio:
  `precio_mensual` 250 → 150. De ahí leen la página de AiUDA, Cobrar, `/api/publico/precios` (Creator y piezas) y el agente.
  La caché de precios vence sola en 5 minutos.
- Texto fijo corregido: el ejemplo del glosario (`src/lib/glosario.ts`, término SISTEMA) decía «$250/mes».
- No se tocó: `sql/069` (semilla vieja, ya aplicada) ni la prueba de `producto.test.ts` (usa 250 como dato de ejemplo, no es el precio).

**#13 Comisión de aliados (Byron: «Sí», falta el monto). Propuesta para Byron:**
- **Recomendación: 3 % del contrato firmado, sin IVA**, para corredores, lotizadoras y arquitectos que traen al cliente.
  Se paga en dos partes iguales: la mitad cuando el cliente paga el 50 % de inicio y la otra mitad cuando paga el 30 %.
  Si el cliente no paga el inicio, no hay comisión. Un aliado por cliente: el primero que lo registra en el CRM.
- **Ejemplo** (precios del catálogo de hoy, sin IVA): Casa 60 · 2 dormitorios de lujo en la Sierra, $40.809,13 → comisión
  **$1.224,27** ($612,14 con el inicio y $612,13 con el 30 %). Casa 30 · 1 dormitorio en la Sierra, $22.450,84 → $673,53.
- Por qué 3 %: el lujo deja entre 15 % y 23 % sobre el costo; 3 % se lleva una parte chica del margen y, para un corredor,
  $1.224 por una presentación es más que los $500 del cliente que refiere. Con el monto fijo de $500 (igual al referido de
  clientes) un profesional no se mueve; con 5 % se come casi un tercio del margen en las unidades de 30 m² (lujo a costo × 1,15).
- Alternativa más simple: monto fijo de $1.000 por contrato, sin importar el tamaño.
- El mensaje a los aliados sigue sin salir hasta que Byron apruebe el monto.

**Aprobado también:** la lista de papeles del bono «¿Mi terreno sirve?» en /cargotectura (se cierra ese pendiente).

## 2026-11-23 — Black Friday: Byron dice NO al empuje final (vía dirección general)
Byron, desde su WhatsApp: «eso ya murió, solo faltan 4 días». No se preparan más mensajes de Black Friday para Byron. Los 66 leads de
`docs/privado/bf-lista-diaria-2026-11-10.csv` siguen su seguimiento normal. Llamar a Bolívar Sánchez: queda para después.
De la lista «Para dirección» del 2026-11-22 (más abajo) se cierran los puntos 3 (escribir a la lista), 4 (enlace de reserva en la bio y la
firma) y 8 (videollamada grupal). La oferta en la web y en el agente sigue hasta el 27 a las 23:59 y se apaga sola el 28.

## 2026-11-22 — Kit: solo en AiUDA con la palabra KIT · **Para dirección**

**Hecho** (orden de Byron por dirección: «el kit queda solo en AiUDA, con la palabra KIT»). En Marketing → Recursos, el recurso del kit
pasó de REELS a **KIT**, con la marca **AiUDA** solamente (se quitó Byron Cujano), en estado **aprobado**, y con el mensaje privado
«Gracias por comentar KIT…». **REELS queda como palabra vieja**, así las piezas que ya dicen REELS siguen llevando al kit. KIT no chocaba
con ninguna palabra ni palabra vieja. El enlace de compra no cambia: `https://crm.321archlab.com/byroncujano/kit-reels-inmo`.

### Para dirección
1. **Dónde se compra el kit.** El único motor de cobro con página está en la página de Byron (`/byroncujano/…`); AiUDA no tiene página
   propia. Por eso el enlace de compra vive ahí y el kit también aparece en la lista de productos de la página de Byron.
   - **Recomendación: dejarlo así.** Es solo el lugar del cobro (el titular es 321 SAS, que está bien) y se llega por la palabra KIT o por
     el enlace que manda el agente de AiUDA.
   - **Otra opción:** que no aparezca en la lista de la página de Byron, pero que el enlace directo siga funcionando. Es un cambio chico
     de código.
2. **Palabra de la fábrica dentro del kit.** El ZIP termina invitando a la fábrica completa con la palabra del recurso aprobado de
   FABRICA_REELS; hoy no hay ninguna, así que la invitación sale sin palabra y solo con el WhatsApp de AiUDA. **Recomendación:** que la
   sesión dueña del catálogo de recursos registre una (por ejemplo FABRICA). Cuando esté aprobada, entra sola en los kits que se
   entreguen desde ahí, sin tocar código.
3. **Nombre comercial.** Hoy se llama «Kit Reels Inmo IA». **Recomendación: dejarlo**; si Byron quiere otro, se cambia en el catálogo y
   el resto lo lee de ahí.

## 2026-11-19 (8) — Kit: «Lo quiero» va directo al pago (arreglo urgente, la prueba real de Byron terminó en WhatsApp)

**Qué pasaba.** Quien llegaba sin haberse registrado antes (todo comprador nuevo) tocaba «Lo quiero» y le salía el registro de la
página: «Entra al Sistema Operativo 321», tres pasos con tipo de cliente, ventas y comisiones (el filtro del sistema de $3.500), y al
final WhatsApp. Mi prueba anterior no lo vio porque ese navegador ya tenía su pase de una prueba previa.

**Qué cambió** (`PaginaPublica.tsx`, `Registro.tsx`, `api/publico/pagina/registro`):
- Todo producto que se compra en la página (kit, ebooks, informes, visita, diagnóstico pagado, mentoría), sin pase, abre **«Tus datos
  para la compra»**: nombre, WhatsApp, correo y la autorización. Al tocar **«Continuar al pago»** sigue solo a «¿Cuál te conviene?»
  → resumen de $25 → formas de pago. Sin filtro, sin código por WhatsApp, sin pasar por WhatsApp.
- Solo el **Diagnóstico gratis con IA** sigue con el registro completo (ahí sí se califica).
- En el CRM el lead queda con «Quiere comprar: KIT_REELS_INMO», no como calificado, y sin aviso a la campana al dejar datos (avisa el pago).
- Los botones «Regístrate» de la página siguen igual (el filtro es para el sistema).

**Prueba como comprador** (servidor local contra la base real, Pixel bloqueado): celular (390 px) y computadora (1366 px), desde
`/byroncujano/kit-reels-inmo?utm_source=instagram&utm_campaign=kit-reels` (el enlace de los reels) y desde la página → el formulario
corto → «¿Cuál te conviene?» → resumen → formas de pago. En local solo sale transferencia porque la llave de PayPhone vive solo en
producción.

**En producción** (desplegado con `bc3519e9`): celular desde el enlace de los reels y computadora entrando desde `/byroncujano` →
tarjeta del kit → «Lo quiero» → formulario corto → «¿Cuál te conviene?» → resumen de $25 → «Tarjeta (PayPhone)» / «Transferencia
bancaria» → **pantalla de PayPhone con $25,00**, sin pagar. Para no mandarle a Meta un Lead falso, en producción se siguió con el pase
de la prueba local en vez de volver a llenar el formulario (el formulario en producción sí se vio). Capturas:
`docs/capturas/kit-reels/compra-directa/1…8`. Borrados: 2 visitantes, 3 compras sin pagar, el lead y su actividad; ningún aviso quedó.

**Titular del cobro: correcto, cerrado.** PayPhone y la transferencia muestran «Tresdosuno Soluciones Inmobiliarias Sas». Byron,
19-nov: «AIUDA ES UNA LÍNEA DE NEGOCIO DE 321». Los cobros de AiUDA a nombre de 321 SAS están bien; no se cambia nada.

## 2026-11-19 (7) — Kit Reels Inmo IA **publicado** (Byron: «publicamos el kit de $25»)

LEER si vas a vender o promocionar el kit.
- **Enlace de compra:** https://crm.321archlab.com/byroncujano/kit-reels-inmo. También aparece en la página
  (https://crm.321archlab.com/byroncujano) y en `/api/publico/precios?marca=AiUDA` como «$25 + IVA», el mismo rótulo que los demás
  sueltos. Se publicó con un solo cambio en la base, `visible_pagina = true` en `KIT_REELS_INMO`. **No hizo falta otro despliegue:** el
  código ya estaba en producción desde `5290169a`.
- **Cobro en producción:** PayPhone y transferencia (`GET /api/publico/pagina/comprar` → `["payphone","transferencia"]`).
- **Palabra clave: REELS**, registrada en Marketing → Recursos. No choca con ninguna palabra ni palabra vieja del catálogo. Lleva a la
  página del kit, es de las marcas AiUDA y Byron, y su producto es `KIT_REELS_INMO`. Trae respuesta pública, privado y 2 preguntas.
  **Entró como «propuesta»: Byron la aprueba con un clic** en Marketing → Recursos. Hasta entonces no cambia lo que reciben los clientes.
- **Compra de prueba de punta a punta** (19-nov, código de producción en el servidor local seguro, contra la base real):
  1. Página del kit → «Lo quiero». Antes de pagar, «¿Cuál te conviene?» con las dos versiones
     ([captura](../capturas/kit-reels/compra/1-antes-de-pagar-cual-te-conviene.png)).
  2. «Revisar mi pedido»: total $25 y la regla de la versión única ([captura](../capturas/kit-reels/compra/2-resumen-y-total.png)).
  3. Pago por transferencia: se creó la compra con su referencia ([formas de pago](../capturas/kit-reels/compra/3-formas-de-pago.png)).
     El pago se dio por confirmado con la misma función que usa el aviso del banco. Así no se mandó a Meta un evento de compra falso.
  4. La compra quedó «Pagado · elige tu versión». Se eligió B y se confirmó: «No se puede cambiar»
     ([captura](../capturas/kit-reels/compra/5-confirmar-version-B.png)).
  5. Entregada al momento, con «Versión B · Skill para Claude Code (definitiva)». El enlace de descarga respondió 200 y bajó
     `reels-inmo-ia-claude-code.zip` (8 archivos, licencia a nombre del comprador, invitación con el WhatsApp de AiUDA)
     ([captura](../capturas/kit-reels/compra/6-entregado-version-B.png)).
  6. Registro en la venta: `estado = entregado`, monto $25, forma, `pagado_at`, `entregado_at` y
     `detalle = {version_kit: "b", version_kit_at}`. Pedir la versión A después devolvió «Ya elegiste la versión B. No se puede cambiar.».
  7. Se borraron el visitante, la compra, el ZIP de Storage y el aviso de «Venta desde tu página».
- **No se hizo un pago real con tarjeta** (PayPhone): eso lo hace una persona. El cobro con PayPhone es el mismo motor de las demás
  compras sueltas.
- **(Cerrado el 19-nov: Byron, «AiUDA es una línea de negocio de 321»; el titular 321 SAS es correcto.)** En la transferencia, el comprador ve como titular de la cuenta «TresDosUno Soluciones
  Inmobiliarias SAS», aunque el producto es de AiUDA y AiUDA nunca nombra a 321 (`docs/43`). Pasa en todas las compras sueltas de la
  página de Byron: los datos salen de la configuración de transferencia del motor de cobro. Hay que decidir la cuenta de AiUDA o de
  Byron. No se tocó.

## 2026-11-19 (6) — Kit Reels Inmo IA: **el corazón son los motion graphics** (HyperFrames + GSAP), listo para que Byron lo vea

LEER si vas a vender, entregar o cambiar el kit. Indicación de Byron (19-nov, por dirección general): «lo que de verdad es el core del producto
son los videos motion graphics con HyperFrames y Remotion. Eso debe estar en el kit. Nuestra fábrica de reels, en el HTML». Lo de (5)
sigue valiendo (elección única, cobro, entrega, límites). Esto cambia **qué** hace cada versión.

**Licencias (leídas el 19-nov):**
- **Remotion queda fuera.** Es gratis solo para personas y empresas de hasta 3 personas. Una oficina más grande paga $25 al mes por cada
  persona que lo usa. Además, su licencia prohíbe vender derivados de su código y no deja claro si se puede distribuir código que lo
  llama. Fuentes: https://github.com/remotion-dev/remotion/blob/main/LICENSE.md, https://www.remotion.dev/license y
  https://www.remotion.dev/docs/license/faq. La skill le dice al Claude del cliente que no lo use.
- **HyperFrames: Apache-2.0** (https://github.com/heygen-com/hyperframes/blob/main/LICENSE). Uso comercial libre. No va dentro del ZIP: el
  Claude del cliente lo descarga con `npx`.
- **GSAP: gratis también en productos que se venden** (https://gsap.com/licensing/). La única prohibición que aplica es ofrecer una
  herramienta visual de animación sin código que compita con Webflow. El kit no lo es: el cliente llena un guion y descarga un video. Se
  carga desde el CDN y no va copiado en el ZIP.

**Qué se construyó**
- **Un solo motor de motion graphics** (`kits/reels-inmo/comun/motor.js`, escrito para el kit). Es HTML + GSAP, con un escenario y una
  cámara, y cada cuadro es una función del tiempo (el mismo principio de nuestra fábrica). Sigue las reglas de `docs/32` y `docs/25`:
  - el gancho ya está en el cuadro 0, y el texto queda entre 168 y 1330 px de alto;
  - una sola toma, sin tarjetas de título;
  - texto palabra por palabra que entra con desenfoque, y curvas power4/expo/power2;
  - un solo color de acento, regla de continuidad y contador, grano fijo;
  - el cierre sostiene precio, lugar y contacto.

  **Ninguna cifra la inventa el motor:** salen del guion, y la diferencia de la comparativa y la suma del plano se calculan.

  Cuatro plantillas inmobiliarias:
  - **Plano animado:** los ambientes se reparten por su área, los muros se dibujan y la cámara entra al ambiente del que habla la voz.
  - **Recorrido:** las fotos en una sola toma, con fichas de datos.
  - **Cifras:** cada dato cuenta hasta su número.
  - **Comparativa:** dos barras y la diferencia porcentual calculada.

  El estilo de fotos de (5) queda como un estilo más.
- **Guion:** las instrucciones para la IA ahora eligen el estilo y devuelven `ESTILO:`, `AMBIENTE: nombre | m²`, `DATO: etiqueta | número |
  unidad` y `COMPARA: A | valor | B | valor | unidad`, solo con datos que dio el corredor. Piden de 3 a 5 escenas, para reels de 25 a 45 s.
- **Versión A (HTML en su computadora):** el armador trae el motor adentro (un solo archivo). Exporta **cuadro por cuadro con el codificador
  del navegador** (WebCodecs, H.264 + AAC a 30 fps fijos, empaquetado con mp4-muxer), sin grabar la pantalla. Si el navegador no tiene el
  codificador, cae a la grabación en tiempo real. Los estilos de fotos se siguen grabando en tiempo real.
- **Versión B (skill para Claude Code):** trae `plantilla/index.html`, una composición de HyperFrames (un lienzo y un timeline en pausa,
  `window.__timelines['main']`), más el mismo `motor.js` y `scripts/armar_motion.py`. El script hace la voz gratis con marcas por palabra
  (o usa la del cliente), arma `datos.js` con los tiempos, corre `npx hyperframes@0.8.188 check` y `render`, y mezcla el audio con ffmpeg.
  Deja el proyecto editable. La receta completa está en `SKILL.md`. El estilo de fotos (`armar_reel.py`) quedó corregido con lo que
  encontró la prueba de (5): la caja de «ficha» ahora se lee, dos frases ya no se montan, «elegante» lleva borde y el velo del cierre es
  más firme.
- Catálogo: la descripción y las características de `KIT_REELS_INMO` ahora dicen «motion graphics» (actualizado en producción; el
  precio sigue igual y la fila sigue oculta).

**Prueba real (19-nov, en esta PC con Windows y Chrome).** Las dos versiones salieron del ZIP que se entrega. Fotos reales de obras y
datos de un corredor ficticio.
- **Versión A: 4 reels motion graphics** (plano, recorrido, cifras y comparativa), con una voz de IA subida como audio completo. Todos
  salen en MP4 H.264 + AAC, 1080 × 1920 y 30 fps fijos. El navegador tiene los dos codificadores.
  | Estilo | Propiedad | Video | Tiempo de armado | Cuadros | Video (540p) |
  |---|---|---|---|---|---|
  | Plano animado | Casa de campo, Puembo | 29,9 s | 15 s | [hoja](../capturas/kit-reels/motion/A-plano.png) | [mp4](../capturas/kit-reels/motion/A-plano.mp4) |
  | Recorrido | Cabaña, Tumbaco | 18,9 s | 10 s | [hoja](../capturas/kit-reels/motion/A-recorrido.png) | [mp4](../capturas/kit-reels/motion/A-recorrido.mp4) |
  | Cifras | Casa de playa, Olón | 20,0 s | 9 s | [hoja](../capturas/kit-reels/motion/A-cifras.png) | [mp4](../capturas/kit-reels/motion/A-cifras.mp4) |
  | Comparativa | Olón: cuota frente a arriendo | 23,4 s | 11 s | [hoja](../capturas/kit-reels/motion/A-comparativa.png) | [mp4](../capturas/kit-reels/motion/A-comparativa.mp4) |
  - **¿Lo logra una computadora normal?** Esta PC tiene 16 núcleos. Con el procesador frenado 4 veces (simulación del navegador), los
    30 s del plano se armaron en **17 s**. El dibujo es liviano y la codificación la hace el video del equipo. Pantalla del armador:
    [captura](../capturas/kit-reels/motion/armador-A.png).
  - Peso: unos 8 Mbps (20–31 MB por reel).
- **Versión B: 3 reels motion graphics con HyperFrames 0.8.188**, calidad `looks`, voz gratis con marcas por palabra. Cada uno con un solo
  comando, `armar_motion.py`, que se encarga de la voz, el `check`, el render y la mezcla:
  | Estilo | Propiedad | Video | Tiempo total | Cuadros | Video (540p) |
  |---|---|---|---|---|---|
  | Plano animado | Casa de campo, Puembo | 26,9 s | 102 s | [hoja](../capturas/kit-reels/motion/B-plano.png) | [mp4](../capturas/kit-reels/motion/B-plano.mp4) |
  | Recorrido | Cabaña, Tumbaco (dato del Chaquiñán con fuente) | 25,2 s | 103 s | [hoja](../capturas/kit-reels/motion/B-recorrido.png) | [mp4](../capturas/kit-reels/motion/B-recorrido.mp4) |
  | Cifras | Casa de playa, Olón (escuelas de surf con fuente) | 22,4 s | 89 s | [hoja](../capturas/kit-reels/motion/B-cifras.png) | [mp4](../capturas/kit-reels/motion/B-cifras.mp4) |
  - El primer render de una computadora descarga HyperFrames y su Chrome. En esta PC ya estaba.
- **Versión B, estilo fotos (de la prueba de (5)):** un subagente de Claude Code siguió la skill al pie de la letra. Sacó 3 reels de 3
  propiedades: investigó la zona con fuentes (Expreso, El Universo, El Comercio) y no usó datos sin fuente. Hojas:
  [cabaña](../capturas/kit-reels/fotos-B1.png) · [casa de campo](../capturas/kit-reels/fotos-B2.png) ·
  [Olón](../capturas/kit-reels/fotos-B3.png) · [Olón con la caja «ficha» corregida](../capturas/kit-reels/fotos-B3-ficha-corregida.png).
  Sus hallazgos quedaron corregidos en el script y en la skill: la ruta completa del script, de 3 a 5 escenas para no pasar de 45 s, y
  que el cierre también lleva foto.
- **Prueba de la compra, la elección única y la entrega:** la de (5). No cambió.

**Lo que falta o no se probó**
- **Grabar la voz con el micrófono** (versión A): el navegador de prueba no tiene micrófono. Antes de vender, Byron graba un reel en su PC.
- **Una computadora de verdad modesta** (4 GB de RAM, sin aceleración de video): solo se simuló con el procesador frenado. Si el navegador
  no tiene el codificador, el armador cae solo a la grabación en tiempo real.
- **Mac:** no se probó ninguna versión.
- La voz gratis a veces quita signos (por ejemplo «¿»). El motor los recupera cuando puede emparejar las palabras; si no, el subtítulo sale
  sin ese signo.
- **La versión A necesita internet al abrirse** (letra, GSAP y el empaquetador MP4 desde el CDN). Sin conexión, el armador no carga.

**Byron decide:** (1) el «dale» para mostrar el kit en la página (Mi página → Precios); (2) el nombre comercial; (3) la palabra de la
invitación a la fábrica (cuando se pegue `sql/114` y se apruebe el recurso).

## 2026-11-19 (5) — Kit Reels Inmo IA ($25): **construido y probado, listo para que Byron lo vea** · oculto en la página hasta su «dale»

LEER si vas a vender, entregar o cambiar el kit. Decisión de Byron (19-nov, por dirección general): «que el usuario elija cuál le conviene.
Una sola vez. No puede tener las dos. Se debe explicar bien eso al momento de entregarlo».

**Qué hay**
- **Precio en un solo lugar:** fila `KIT_REELS_INMO` de `catalogo_aiuda` ($25, `precio_unitario`, marca AiUDA). Ya está en producción con
  la llave de servicio (rastro: `sql/115_catalogo_aiuda_kit_reels_inmo.sql`) y entró con `visible_pagina = false`. **Para venderlo:**
  Mi página → Precios → mostrarlo en la página. Se vende desde la página de Byron (y desde cualquier página que muestre lo de AiUDA).
- **Antes de pagar** (`src/components/pagina/KitReels.tsx` → `CompararKit`, dentro del pedido): las dos versiones lado a lado, con
  para quién es cada una, qué necesita, qué sale y sus límites. Abajo, la regla: «Eliges una sola versión, después del pago, y no se
  cambia». También dice que las cuentas de IA las paga el cliente y que la licencia es de uso personal. El resumen del pedido lo repite.
- **Después de pagar** (`ElegirKit` en «Mis compras»): la compra queda «Pagado · elige tu versión». Primero elige, luego confirma
  («Elegiste la versión A… No se puede cambiar. ¿Confirmas?») y recién ahí se arma y se entrega el ZIP de esa versión. La elección queda en
  la venta (`pagina_compras.detalle.version_kit` y la fecha). Además se anota en la actividad del lead y se muestra en la compra como
  «Versión A · … (definitiva)». Cambiarla da error en el servidor: «Ya elegiste la versión A. No se puede cambiar.». Si llegan dos clics a
  la vez, gana el primero (escritura condicional). Por WhatsApp de AiUDA se le avisa que elija (sin plantilla, solo si la conversación
  está abierta).
- **Cobro:** el motor que ya existe (PayPhone y transferencia con aviso del banco; PayPal o Stripe entran solos cuando haya credenciales).
- **Entrega automática** (`entregar()` en `src/lib/pagina/compras.ts` → `src/lib/kit-reels/servidor.ts`): arma el ZIP en el momento. La
  licencia va a nombre de quien compró, con su referencia. La invitación a la fábrica se lee entonces: la palabra sale del catálogo de
  recursos (el recurso aprobado cuyo producto es `FABRICA_REELS`) y el WhatsApp, de la ficha de AiUDA. Si falta la palabra, no se inventa:
  solo «escríbenos». Va a Storage privado y se baja con enlace firmado de 7 días. Sin galería nueva.
- **El kit** vive en `kits/reels-inmo/` (A, B y lo común). Después de editarlo: `node scripts/kit-reels/empaquetar.mjs` (regenera
  `src/lib/kit-reels/archivos.ts`, que es lo que usa el servidor). Pruebas: `src/lib/kit-reels/kit.test.ts` (ZIP legible, cada versión trae
  solo lo suyo, sin `{{…}}` sin reemplazar, sin llaves, sin nombrar a 321).
  - **Versión A · en tu computadora:** `Abrir aqui.html` (armador: pega el guion, sube fotos o clips, graba su voz escena por escena o sube
    un audio, 3 estilos y descarga un MP4 vertical 1080 × 1920 con subtítulos palabra por palabra; todo en su navegador, nada se sube),
    `1 - Instrucciones para tu IA.txt` (el prompt guionista para su ChatGPT o Claude: investiga la zona sin inventar cifras, elige el
    ángulo, 3 ganchos y devuelve el bloque `=== REEL ===`), guía en 5 pasos y licencia.
  - **Versión B · skill para Claude Code:** `reels-inmo/SKILL.md` + `guionista.md` + `scripts/armar_reel.py` (ffmpeg: fotos con
    movimiento, fundidos, voz gratis de Edge con marcas por palabra o la voz propia, subtítulos ASS, cierre con precio y contacto) +
    `LEEME.txt` (cómo instalarla) y licencia.
- **Límites frente a la fábrica** (dichos en el kit y en la compra): un reel a la vez, 3 estilos fijos, sin publicación, sin video con IA,
  sin modelo de viralidad ni medición, una sola cuenta. Al terminar cada reel invita a la fábrica completa de AiUDA. **Ningún archivo
  lleva llaves, prompts internos ni el motor de postpro-321:** el armador y el script se escribieron desde cero para el kit.

**Prueba real de punta a punta (19-nov, servidor local seguro contra la base real, datos de prueba borrados al terminar)**
- Visitante y 3 compras de prueba pagadas: se eligió A (con la pantalla), A y B (por la API). Las 3 se entregaron, las 3 rechazaron el
  cambio de versión y una elección sin confirmar fue rechazada. Después se borraron el visitante, las compras, los 3 ZIP de Storage y los 3
  avisos de «Venta desde tu página».
- Capturas: [elige tu versión](../capturas/kit-reels/1-elige-tu-version.png) ·
  [confirmar, no se cambia](../capturas/kit-reels/2-confirmar-no-se-cambia.png) ·
  [entregado con la versión registrada](../capturas/kit-reels/3-entregado-version-registrada.png).
- **Versión A, 3 reels de 3 propiedades** (Chromium con el ZIP entregado, fotos reales de obras, datos de un corredor ficticio, voz =
  un audio completo hecho con voz de IA y subido en el paso 3). Salen en MP4 H.264 + AAC, 1080 × 1920:
  | Reel | Estilo | Duración | Cuadros | Video (540p) |
  |---|---|---|---|---|
  | Cabaña 30 m², Tumbaco, $34.900 | Clara | 25,7 s | [hoja](../capturas/kit-reels/A1-cabana-tumbaco-clara.png) | [mp4](../capturas/kit-reels/videos/A1-cabana-tumbaco.mp4) |
  | Casa de campo 120 m², Puembo, $168.000 | Elegante | 28,9 s | [hoja](../capturas/kit-reels/A2-casa-puembo-elegante.png) | [mp4](../capturas/kit-reels/videos/A2-casa-puembo.mp4) |
  | Casa de playa, Olón, $89.500 | Ficha | 21,7 s | [hoja](../capturas/kit-reels/A3-casa-olon-ficha.png) | [mp4](../capturas/kit-reels/videos/A3-casa-olon.mp4) |
  Al descargar aparece la invitación a la fábrica con la palabra y el WhatsApp. Los guiones los escribí yo siguiendo el prompt del kit,
  sin búsqueda de zona (el prompt lo permite y lo dice).
- **Versión B, 3 reels:** ver (6), arriba.

**Lo que no se probó y queda dicho**
- **Grabar la voz con el micrófono escena por escena** (versión A): el código está, pero el navegador de prueba no tiene micrófono. Antes de
  vender, que Byron grabe un reel en su PC con Chrome o Edge.
- La versión A **no trae voz sintética gratis** dentro del navegador. Las voces de Edge solo funcionan desde Edge y los modelos abiertos
  pesan unos 60 MB y suenan peor. La voz es la del corredor o un audio que él suba. La versión B sí tiene voz gratis.
- Peso: el MP4 de A sale a ~10 Mbps (25–38 MB por reel) y con cuadros por segundo variables. Instagram, TikTok y WhatsApp lo aceptan, pero
  falta subir uno de verdad.
- El cobro real con PayPhone del kit no se hizo: se probó con compras marcadas pagadas. El motor es el mismo de las demás compras sueltas.

**Byron decide:** (1) el «dale» para mostrarlo en la página; (2) el nombre comercial (hoy «Kit Reels Inmo IA»); (3) la palabra de la invitación: hoy
la tabla del catálogo de recursos (`sql/114`) no está pegada en Supabase, así que el kit sale con «escríbenos» al WhatsApp de AiUDA, sin
palabra. Cuando se pegue y Byron apruebe en Marketing → Recursos el recurso cuyo producto es la fábrica de reels, el kit la pone solo.

## 2026-11-19 (4) — Kit de reels con IA para inmobiliarias ($25): diseño corto · **Byron elige el formato antes de construir**

LEER si vas a construir, vender o entregar el kit. Encargo de dirección general (Byron, 19-nov: «lo vendemos como ATOM, $25… y ya la
fábrica real con el sistema total de reels es el precio de AiUDA»). Sesión: kit-reels-inmo. **Nada construido todavía; nada publicado.**

**Qué es (formato de mercado, sin copiar marca, textos ni diseño de nadie):** el corredor escribe una frase o pega los datos de una
propiedad, sube sus fotos y sale un reel vertical 9:16 con gancho, voz y subtítulos. Lo hace él solo, con su propia cuenta de IA.

### Las tres formas que dijo Byron, comparadas

| | **A · Skill para Claude Code** | **B · Proyecto para Claude o ChatGPT** (instrucciones + archivos) | **C · HTML que corre en su computadora** |
|---|---|---|---|
| Qué tan fácil para un corredor que no programa | Media-baja: instalar la app de Claude con la pestaña Code, aceptar permisos, que Claude instale ffmpeg. Se traba en Windows sin ayuda | Muy alta: crear un proyecto y pegar un texto | Alta: descomprimir y doble clic en `Abrir aquí.html`; todo en español y por pasos |
| Qué necesita tener | **Claude Pro ($20/mes) obligatorio**, computadora | Cualquier ChatGPT o Claude (gratis sirve para el guion) | Computadora con Chrome o Edge + cualquier ChatGPT o Claude (gratis sirve) |
| ¿Arma el video terminado? | Sí (ffmpeg, calidad alta) | **No.** El chat no puede producir voz ni exportar un MP4 con subtítulos: entrega guion y textos, y el reel lo arma la persona en CapCut | Sí: el navegador arma el MP4 con fotos, movimiento, voz, subtítulos y música |
| Voz | Gratis (voz sintética) o la suya | Ninguna | La suya, grabada escena por escena en el mismo HTML (gratis y sincroniza perfecto los subtítulos), o un audio que suba. Voz sintética gratis dentro del navegador: **por probar** (modelo abierto que se descarga una vez; si no da la calidad, no se ofrece) |
| Qué tan bueno sale | Alto, pero cada corrida es distinta (depende de cómo Claude interprete) | Solo el texto | Medio-alto y **siempre igual**: plantilla fija sobria, pensada para propiedades |
| Nuestras llaves | No (usa su plan) | No | No: el HTML no llama a ninguna IA. La investigación y el guion los hace en su ChatGPT o Claude con nuestro prompt; pega el resultado en el HTML |
| Costo de entregarlo | $0 por venta (archivo en Storage) | $0 | $0 por venta (archivo en Storage) |
| Soporte esperado | Alto (instalación) | Bajo, pero reclamos de «no me hace el video» | Bajo-medio (navegador viejo, fotos pesadas) |
| Riesgo de que lo copien | Medio | Alto (es un texto) | Medio (licencia personal; no es el motor de la fábrica) |

### Recomendación: **C + el prompt de B, en una sola carpeta** (Byron decide)

Un ZIP de entrega automática con:
1. **`Abrir aquí.html`** — el armador del reel, sin internet salvo las fuentes: pega el guion, sube 5–12 fotos o clips de la propiedad,
   graba la voz escena por escena (o sube un audio), elige 1 de 3 plantillas sobrias, ve la vista previa y descarga el MP4 vertical
   con subtítulos quemados, precio y datos del corredor al final.
2. **`1 · Instrucciones para tu IA.txt`** — el prompt para pegar en ChatGPT o Claude (o como proyecto): investiga la zona con fuentes
   (servicios, accesos, plusvalía, sin inventar cifras), escribe 3 ganchos y el guion de 30–45 s en escenas, y devuelve un bloque que
   el HTML lee tal cual. Especializado en inmobiliaria: tipos de reel por propiedad (recorrido, «lo que nadie te dice de esta zona»,
   precio contra el mercado, error del comprador).
3. **`Guía en 5 pasos.pdf`** y **`Licencia.txt`**.
4. **Extra para quien ya usa Claude Code:** la misma receta como skill (`skill/`), sin soporte.

Por qué: es la única forma que entrega un reel terminado sin pedirle $20/mes extra ni instalar nada técnico, y queda igual de bien en
cualquier computadora. Que funcione con ChatGPT gratis es un argumento de venta frente a la referencia (pide Claude Pro o ChatGPT Plus).

### Límites frente a la fábrica completa (AiUDA, `FABRICA_REELS` $2.200 + $390/mes)
| Kit $25 | Fábrica |
|---|---|
| 3 plantillas fijas, sin estilos de referentes | Estilos propios sacados de referentes |
| Uno por uno, a mano | Producción continua, agenda de 7 días |
| Sin publicación | Publica sola en Instagram, Facebook, TikTok y YouTube |
| Sin modelo de viralidad ni medición | Modelo de viralidad, medición a 72 h y ganador a pauta |
| Una marca, sus fotos | Multicuenta, video con IA, clips de videos largos |

Al terminar cada reel y en la guía: «¿Quieres que esto salga solo, todos los días? Escribe **<PALABRA>** al WhatsApp de AiUDA». La palabra
sale del catálogo de recursos (`sql/114_recursos_palabra_clave.sql`, sesión palabra-unica) y el número de la ficha de AiUDA: el HTML se
genera al entregar, así que no quedan escritos en el código. AiUDA nunca nombra a 321.

### Cobro y entrega (motor que ya existe, sin galería nueva)
- Fila nueva en `catalogo_aiuda`: tipo `suelto`, $25 (`precio_unitario`), marca AiUDA, `visible_pagina` para venderse desde la página de
  Byron. El precio vive solo ahí.
- Producto nuevo en `src/lib/pagina/pedidos.ts` con entrega `auto` y sin formulario: al confirmarse el pago (PayPhone verificado, o
  transferencia con aviso del banco), `entregar()` arma el ZIP (con la palabra y el WhatsApp leídos en ese momento), lo guarda en Storage
  y la persona lo baja con enlace firmado de 7 días desde `?compra=…`, más el aviso por WhatsApp de AiUDA. PayPal y Stripe entran solos
  cuando haya credenciales.
- Licencia: uso personal de una persona o una oficina, sin reventa ni redistribución; las cuentas de IA (ChatGPT, Claude, voces) las
  paga el cliente; sin garantía de resultados en redes.

### Prueba antes del «dale»
Un corredor de prueba (datos ficticios, fotos propias de obras) saca 3 reels de 3 propiedades distintas con ChatGPT gratis; capturas y
MP4 aquí. Recién ahí se pide el «dale» para vender.

**Byron decide:** (1) formato (recomendado C + prompt); (2) nombre comercial (propuesta: «Reels Inmo IA · kit»); (3) si la voz sintética
gratis entra solo si la prueba da buena calidad.

## 2026-11-19 (3) — VIP Laundry: panel «Lo que invertiste vs. lo que te trajo» (código listo; HOY no muestra cifras: la base de VIP no responde)

Encargo de dirección general (aprobado por Byron el 19-nov). **Construido y probado; listo en su rama, SIN fusionar ni desplegar**
(orden de dirección general del 19-nov: no reactivar nada, no desplegar, no tocar la suspensión). Nada se envió al cliente.

- **Rama `claude/panel-retorno-vip` de `bcujano/laundry-vip`, commit `2dc3a28`.** Había llegado a subirse a `agente-n8n-laundry`
  (rama de producción, que no despliega sola); se revirtió con `0f1d227` y esa rama quedó idéntica a como estaba (`cf86180`). Para
  llevarlo a producción: revertir `0f1d227` o fusionar la rama, aplicar la migración `0032` y desplegar.

**Qué datos necesita el panel para funcionar desde cero** (si la base se borró y se arma una nueva):
1. **Esquema:** las migraciones `0001`–`0032` aplicadas (`pnpm db:migrate`); la `0032` crea `inversion_anuncios`.
2. **Pedidos** (`pedidos`): canal (`whatsapp_agente` = entró por el sistema), estado (`entregado` = completado; `cancelado` y
   `recoleccion_fallida` no facturan), fecha de creación y monto de lavado (contado en planta o estimado). Los crea el agente al
   agendar; desde cero el panel arranca en 0 y se llena solo con los pedidos nuevos.
3. **Clientes** (`clientes`): teléfono y `canal_origen`. Con eso se sabe quién vuelve (ya tenía un pedido) y quién llegó por anuncio
   (`referral_ads`; hoy nada lo marca: falta capturar el `referral` de Click-to-WhatsApp en n8n).
4. **Prospectos** (`prospectos`): teléfono y fecha del primer contacto, para «le escribimos primero». Se recarga con
   `pnpm db:prospectos` desde la lista de ProspectorVIP.
5. **Inversión** (`inversion_anuncios`): periodos desde–hasta–monto cargados en el panel. Los reales de Meta están abajo y no
   dependen de la base: se recargan en un minuto.
6. **Conexión:** las variables `SUPABASE_*` del proyecto nuevo en Vercel y en `.env.local`, y la credencial `Postgres Laundry VIP` de
   n8n apuntando a la base nueva (el agente escribe ahí los pedidos).
- **Sin la base vieja se pierde el historial de pedidos** (el último respaldo local es del 11-oct y entonces había 1 pedido, el de
  «Jp», que el dueño mandó olvidar). Lo que se perdería es lo de mediados de octubre a hoy: el panel no podría mostrar «antes vs.
  después» con pedidos reales hasta acumular uno o dos meses nuevos. La inversión de Meta sí se conserva entera.
- **Qué muestra** (dashboard del CRM de VIP): por mes (últimos 6) y en los últimos 30 días, pedidos que entraron por WhatsApp, cuántos
  se entregaron y cuánto facturaron (lavado; contado en planta si existe, si no el estimado; cancelados no cuentan); de dónde vino cada
  uno: *cliente que vuelve*, *le escribimos primero* (prospección), *escribió por su cuenta*. *Por anuncio* sale «sin dato»: el sistema
  aún no guarda el `referral` de los anuncios de Click-to-WhatsApp, así que hoy un pedido de anuncio se cuenta como «por su cuenta».
- **Inversión:** el CRM no tiene acceso a la cuenta de Meta del cliente, así que se carga a mano por fechas (migración `0032`). Un día
  sin dato = «falta dato» y el panel **no muestra retorno**; 0 = «sin anuncios». Retorno = facturado ÷ invertido. Lectura corta en
  palabras del dueño («Con $X en anuncios entraron N pedidos y $Y. En octubre, sin anuncios, entraron N pedidos y $Y.»).
- Gate: tipos, lint, build y **335 pruebas unitarias en verde (14 nuevas del cálculo)**. Las **122 de integración fallan** porque
  necesitan la base, que no responde (ver abajo).

**Cifras reales que muestra hoy: ninguna.** Al probar con datos reales, la base Supabase de VIP (`cvdlslltevwxprdktmfu`) **no existe
para la red** (NXDOMAIN en DNS y en 8.8.8.8; el pooler responde «tenant not found») y el CRM está en `/suspendido` (lo desplegó la
sesión de la suspensión por falta de pago, desde la carpeta principal y sin confirmar). No se pudo leer ni un pedido. Si el proyecto
de Supabase se pausó, Byron lo reactiva en supabase.com (en Chrome no hay sesión); si se borró, el último respaldo local es del
11-oct (`C:\dev\laundry-vip\respaldos\`). No se desplegó: desplegar desde el worktree habría quitado la suspensión. Dirección
general le pregunta a Byron si la base se pausó o se borró a propósito.

**Lo único real que sí se pudo leer — gasto en anuncios, cuenta de Meta «VIP Laundry» (`2154308398793263`), por el conector de
Meta, 19-nov:** mayo–agosto **$0** · septiembre **$10,07** (3.028 impresiones) · octubre **$5,84** (2.176) · 1–19 de noviembre **$0**.
En seis meses el cliente invirtió **$15,91**: menos de lo que costarían 4 días a los $5/día que se le propone. Eso respalda el
argumento del cobro aunque falten los pedidos.

**Captura:** [`../capturas/vip-panel-retorno-ejemplo-2026-11-19.png`](../capturas/vip-panel-retorno-ejemplo-2026-11-19.png) —
**con datos de EJEMPLO**, rotulada así en la imagen; sirve para ver el diseño, no para mostrársela al cliente.

**Para tener las cifras reales** (anotado en `docs/CONTINUIDAD.md` E14, dentro de la rama del panel): con el «dale» de Byron, que
vuelva la base → `pnpm db:migrate` → fusionar la rama → desplegar desde un árbol que conserve la suspensión si sigue vigente → cargar
en el panel los periodos de Meta de arriba → captura.

## 2026-11-19 (3) — Creator: lo aceptado no cambia; la pauta mínima se congela con su fecha al aceptar

Corrección pedida por dirección general. **Hecho y subido: commit `c607440` en `bcujano/creator` (`main`)**; `pnpm check` (75 pruebas) y `pnpm build` en verde.
- **Propuesta aceptada = condiciones congeladas.** Cuando una propuesta pasa a «aceptada», Creator guarda el monto vigente del CRM con
  su fecha en la bitácora (evento `pauta_minima`, que no se edita). Si esa escritura falla, la aceptación no se guarda: así ninguna
  queda aceptada sin la condición que vio el cliente.
- Al regenerar una aceptada (propuesta, presentación, acuerdo) se usa **solo ese monto congelado**, aunque después cambie en el CRM. Si
  se aceptó antes de esta regla, como **Tech Montes (AIU-2026-0130)**, **no lleva la cláusula**: su texto queda como se firmó.
- Las propuestas nuevas o no aceptadas (borrador, presentada, enviada, rechazada) siguen con el monto vigente del CRM.
- Ninguna propuesta se aceptó con la cláusula entre `c596c6f` y esta corrección (la base de Creator está caída), así que no hubo nada
  que congelar a mano.
- Límite: si el CRM nunca respondió en ese servidor al momento de aceptar, no hay monto que congelar y esa propuesta queda sin
  cláusula. Lo normal es que use el último monto leído.
- Prueba nueva en `tests/pauta-minima.test.ts`: aceptada sin pauta congelada → sin cláusula aunque el CRM diga otra cosa; aceptada con
  pauta → su monto y su fecha; los demás estados → monto vigente. Regla anotada en `docs/DECISIONES.md` (25).
- No se tocó la base de Supabase de Creator (la reactiva Byron).
- **Pendiente de Byron (vía dirección general), 22-nov:** (1) reactivar la base de Supabase de Creator: hoy sigue sin resolver en DNS
  y `/p/…` da 500. Hasta entonces no se puede abrir, aceptar ni regenerar ninguna propuesta real. (2) Pasar la cláusula
  «INVERSIÓN MÍNIMA MENSUAL EN ANUNCIOS» por su abogado, junto con la revisión legal del acuerdo que ya estaba pendiente
  (`server/acuerdo/contenido.ts`). Cuando vuelva la base, COMERCIAL abre una propuesta real para comprobar la cláusula con $150.

## 2026-11-19 (2) — Creator: la propuesta y el acuerdo de AiUDA llevan la inversión mínima mensual en anuncios

Encargo de dirección general (Byron, 19-nov: «pauta mínima aprobada», «dale», $150/mes). **Hecho y en producción.**
- **Commit `c596c6f` en `bcujano/creator` (`main`)**, desplegado por Vercel a creator.emprendimientum.com (se comprobó antes de subir que
  el dominio apunta al proyecto `creator` y que Vercel despliega cada commit de `main` a Production). `pnpm check`: 74 pruebas en verde; `pnpm build` ok.
- **El monto no está en el código:** Creator lo lee de `condiciones` → `PAUTA_MINIMA` en `/api/publico/precios?marca=AiUDA`, en la misma
  lectura y con la misma caché de 5 min que los precios (`src/server/precios-crm.ts`). Si Byron cambia el monto en Mi página → Precios,
  las propuestas lo toman en ≤5 min. Si el CRM nunca respondió, la cláusula no sale (mejor eso que una cifra inventada).
- **Dónde aparece:** en el **resumen ejecutivo** de la propuesta (PDF, Word, PowerPoint, Markdown, presentación en PDF y en el iPad), en
  las **condiciones comerciales** de todas las salidas y del enlace del cliente, y en el **acuerdo** como cláusula propia
  («INVERSIÓN MÍNIMA MENSUAL EN ANUNCIOS», con el monto en letras), además de una línea en las obligaciones del cliente.
- **Texto al cliente:** «Inversión mínima en anuncios: $150 al mes. La paga usted directamente en su propia cuenta de anuncios (Meta,
  Google u otra); no la recibimos nosotros ni está incluida en estos precios. Los resultados del sistema dependen de esa inversión: sin
  anuncios llegan pocos o ningún cliente nuevo. Cada mes, su panel le muestra cuánto invirtió frente a lo que le trajo.»
- **Prueba nueva** (`tests/pauta-minima.test.ts`): con un monto de prueba distinto ($175) verifica que la cláusula del acuerdo, el resumen y
  las condiciones muestran el monto del CRM (y no $150 fijo), y que sin dato del CRM no aparece.
- **Capturas** (código nuevo, propuesta de ejemplo, monto leído en vivo del CRM = $150):
  [resumen](../capturas/creator/pauta-minima-resumen.png) · [condiciones](../capturas/creator/pauta-minima-condiciones.png) ·
  [acuerdo](../capturas/creator/pauta-minima-acuerdo.png).
- **⚠️ Para dirección general:** la base de Creator (Supabase `fpzbzjfmemxkgiapxlnh`) **no resuelve en DNS** hoy y las propuestas
  públicas (`/p/…`) dan 500. Lo más probable es que el proyecto esté pausado; hay que reactivarlo en Supabase. Por eso la captura sale de
  la propuesta de ejemplo y no de una real en producción. No se tocó.
- ~~Las propuestas ya aceptadas también mostrarán la cláusula al regenerarse~~: corregido en (3), lo aceptado no cambia. Ninguna
  propuesta se envía a clientes sin el «dale» de Byron.

## Para dirección (pendientes de Byron, al 2026-11-22; regla 12: Byron habla solo con dirección general)
Black Friday de cargotectura termina el viernes 27 a las 23:59. Reservas pagadas desde el 3-nov: **0** (`cobros`, solo la prueba de Byron
del 3-nov pendiente).
1. **Meta Le Paysage con saldo pendiente:** la pauta de BF no entrega desde el 13-nov (`anuncios.md`). Sin pago no hay anuncios hasta el 27.
2. **Crédito de OpenAI:** agentes caídos desde el 16-nov (ya en `direccion-general.md` (8)). En BF es el cuello de botella: el lead que
   escribe no recibe respuesta.
3. **Escribir a los leads de la lista diaria desde su WhatsApp** (`docs/privado/bf-lista-diaria-2026-11-10.csv`, 66 leads; mensajes en
   `docs/privado/bf-mensajes-byron-2026-11-06.md`). Prioridad: Mafer (terreno, $135.314, 2027), CESAR ($29.900, 1 mes), The Endless Summer y
   MENESES-BRAZ (calientes, con terreno). Coco: se le escribió el 11-nov y no respondió.
4. **Enlace de reserva en la bio de Instagram y en la firma de su WhatsApp** (crm.321archlab.com/cargotectura/black-friday), hasta el 27.
5. **Revisar la lista de papeles del terreno** (bono «¿Mi terreno sirve?» en /cargotectura): se escribió con lo general de Ecuador.
6. **Comisión para aliados** (corredores, lotizadoras, arquitectos) por contrato firmado: sin monto. Sin eso no sale el mensaje.
7. **Tope de anuncios:** ¿$5/día solo 321 o el total de las tres cuentas (hoy $6 sumadas)?
8. **Videollamada grupal BF:** se propuso para el jueves 20 y nunca se fijó la hora; esa fecha ya pasó. Si la quiere, la última opción
   útil es el martes 25 o el miércoles 26 (con el enlace de reserva al final).
9. **Obras:** si quiere que el dueño comente, sugiera y pregunte en su obra (como dijo), hay que construirlo; hoy el enlace solo muestra.
   Por D4 es un módulo: queda después del 28-nov.
10. Viejos: Meta de 321 debe $18,03; Stripe (cobro internacional) sin abrir.

## 2026-11-19 — Respuesta de COMERCIAL a dirección general: pauta mínima
- **Hecho (dato + API):** fila `PAUTA_MINIMA` en `catalogo_aiuda` (aplicada en producción con la llave de servicio; rastro en
  `sql/112_catalogo_aiuda_pauta_minima.sql`). Va con `categoria = 'condicion'`, `precio_unitario = 150` USD/mes y `unidad_es = 'mes'`. Su tipo es
  `servicio` porque la tabla no admite otro. Con precio de instalación y mensual en 0 **no entra** a la lista de precios, ni a Cobrar, ni a la
  página (comprobado: `/api/publico/precios?marca=AiUDA` no la trae en `filas`). Byron cambia el monto en Mi página → Precios.
- `/api/publico/precios` (todo, o `?marca=AiUDA`) suma `condiciones: [{codigo, nombre, monto, unidad, descripcion}]`, leído en vivo de
  esa fila (`condicionesAiuda()` en `src/lib/precios/servidor.ts`).
- **Falta, y no es de esta área:**
  (1) **Creator** (`bcujano/creator`, repo aparte y exclusivo de Byron): poner la cláusula en la propuesta y en el acuerdo, leyendo
  `condiciones` → PAUTA_MINIMA, nunca escrita a mano. Texto sugerido: «El cliente invierte al menos $X al mes en anuncios, pagados desde su
  propia cuenta. Los resultados del sistema dependen de esa inversión». Hoy no hay ninguna sesión abierta sobre Creator: dirección general
  la asigna (o la pide Byron).
  (2) **Tablero del cliente** (lo invertido en pauta frente a pedidos, leads y dólares, mes a mes): vive en cada instalación de AiUDA
  (VIP Laundry, Tech Montes). Dirección general define qué sesión lo lleva; con el congelamiento D4, esto es un módulo, no un cambio corto.
- **Byron confirmó $150/mes (2026-11-19: «Sí, $150»).** Se puede editar en Mi página → Precios.

## 2026-11-19 — Orden de dirección general: «sin pauta mínima no se instala» (aprobada por Byron)
Byron: «pauta mínima aprobada». Motivo: VIP Laundry tiene el sistema funcionando, pero no pone anuncios; sin tráfico no hay dólares y el
cliente cree que el sistema no sirve.
- Toda venta de un sistema de AiUDA (Creator, propuesta y acuerdo) lleva una cláusula: **inversión mínima mensual en anuncios del
  cliente, pagada por él en su propia cuenta**, con el monto escrito en el acuerdo. Propuesta de piso: $150/mes (Byron puede cambiarlo).
  El acuerdo dice que los resultados dependen de esa inversión.
- El dashboard del cliente muestra cada mes cuánto puso en pauta y cuántos pedidos o leads y dólares le trajo el sistema.
- El monto vive en `catalogo_aiuda` (un solo lugar), no escrito en el código. Respetar el congelamiento D4: es un cambio corto de texto
  y de datos, no un módulo nuevo. Responder a dirección general en este archivo.

## 2026-11-06 — Herramientas nuevas de AiUDA en el Catálogo de AiUDA (propuesta de precios por valor, sin publicar)

Byron: «agrégalos a catálogo / lista de servicios y precios donde corresponda» (desde la sesión de Creator).
- `sql/103_catalogo_aiuda_herramientas_nuevas.sql` agrega 10 filas de la marca AiUDA: FABRICA_REELS $2.200 + $390/mes, FABRICA_CARRUSELES
  $1.200 + $190, CAPTACION_REDES $3.500 + $240, LANDINGS $1.400 + $60, EBOOKS (generador propio) $900 + $40, SITIO_WEB $1.800 + $60,
  COMANDANTE (gerente por WhatsApp) $1.200 + $60, COBROS $900 + $40 (beta), ACADEMY $3.200 + $150 (beta), LICENCIA $3.500 + $250
  (próximamente). **Ya aplicado en producción con la llave de servicio**; el archivo es el rastro y se puede pegar sin riesgo
  (`on conflict (codigo) do nothing`).
- Entran con `visible_pagina = false`: **no aparecen en la página personal** hasta que Byron lo decida, pero sí en la Lista de precios
  y en `/api/publico/precios?marca=AiUDA`, de donde las lee Creator para proponerlas.
- Los precios son una **propuesta** (setup de 2 a 3 meses del valor mensual conservador de una pyme de $30.000/mes; hipótesis por validar
  con casos reales). Byron los edita en el catálogo; Creator los toma en vivo (5 min).
- Son herramientas PROPIAS del cliente con sus cuentas de API, distintas de las compras sueltas EBOOK_N* y PACK_REELS_5 (esas son hechas
  para el cliente). Lo inmobiliario (suelo, obra, rentas) no se agregó: es de Byron Cujano y ya tiene sus filas.

## 2026-11-03 (3) — Comparable de construcción tradicional de lujo: $1.100/m² en la Sierra

Byron: «Subir a $1.100». `COMPARABLE_LUJO_SIERRA = 1100` en `scripts/presupuesto/cargotectura.py`; Costa y Amazonía con la misma
proporción del catastro (896/844) = $1.168/m². Se regeneró `cargotectura-costos.json` (topes y topes_fuente) y docs/45-46. Los precios
de 321 no cambian; la calculadora, /cargotectura/costos, Preguntas, el PDF y cotiza leen el comparable de ese JSON (nada escrito a mano).

## 2026-11-03 (2) — Calculadora: el flete va dentro del precio de cada módulo; marca «módulo elegido» en una sola tarjeta

Byron: «incluyelo en el costo en este caso seria 22810+1200=24010 . no quiero numero que no cuadre. y eso en todas la unidades».
- `precioModulo(p, acabado, ciudad)` (lib/calculadora-proyecto.ts) = precio del módulo + flete × contenedores (0 en Quito y valles).
  `calcular()` usa ese precio en cada línea; el flete ya no se suma aparte (el desglose y el PDF lo muestran «Incluido»).
  Tarjetas de módulo y de acabado: con IVA = precio + redondeo(precio × 15 %), igual que el total. Suma de tarjetas = subtotal.
- «Tu obra $/m²» frente a la casa tradicional ahora incluye el flete (es el precio puesto en la obra).
- Marca «✓ N módulos elegidos»: cada módulo cuenta solo en la tarjeta del uso real (Airbnb, glamping u hotel según suites, o la suya).

## 2026-11-03 — Cargotectura: vuelve el Alto (costo + 20 %); Lujo con techo $699 salvo las pequeñas de Costa y Amazonía (+ 15 %)

Byron (vía COMERCIAL 321): «ajusta ganancia: costo + 20% para alto» · «utilidad amazonia baja a 15% solo en esos items. --- en costa
777/793/822 baja utilidad a 15%» · «el techo de 699 solo se quita de las unidades que te ordene. lo demas se mantiene» · «Publícalo».
- `precio_321(m2, acabado, zona, costo, pid)` en `scripts/presupuesto/cargotectura.py`: Alto = costo × 1,20. Lujo = máx(mín(costo × 1,30 ;
  $699) ; costo × 1,20) como el 2-nov, salvo costo × 1,15 sin techo en la Costa para `PEQUENAS_COSTA` (Oficina 30, Local 30, Módulo 30 ·
  1 suite, Casa 30, Módulo/Local 60 · 4 de 15) y en la Amazonía para `PEQUENAS_ORIENTE` (esas + Oficina/Local/Módulo 60 · 2 de 30).
  En /cargotectura/costos (módulos genéricos) 15 y 30 m² de Costa y Amazonía siguen la regla de las pequeñas.
- El Alto vuelve a publicarse: fila propia por producto en catalogo_321 (`CARGO_<ID>_ALTO`, subcategoría `alto`), elección en la
  calculadora, chip en /costos, preguntas «(Alto o Lujo)», PDF con el acabado elegido. El vigía ya no avisa por «acabado Alto» y
  compara Alto y Lujo. `/api/publico/precios`: `productos` sigue solo Lujo (cotiza.321) y se suma `productos_alto`.
- Titular sin cambios: «Lujo a menos de $700 por m²». Los textos de la calculadora ya no dicen «como mucho $699/m²».

## 2026-11-02 (noche, 8) — Titulares sin IVA ni excepciones (corrige la promesa de noche 7; precios iguales)

Byron: «los titulares no van a comunicar nuestras debilidades. se mantiene lujo a menos de $700. (nada de iva)… nada explicar en
cuales se cumplen y en cuales no, esa explicacion tambien ya estara en la calculadora y pdf y solo ahi».
- /cargotectura y /cargotectura/costos (y las preguntas): «Lujo a menos de $700 por m²», sin «+ IVA», sin lista de dónde se cumple
  y sin `POR_QUE_CHICOS`. Se quitó «+ IVA» / «antes de IVA» de las tarjetas de modelos, la leyenda del gráfico y los textos.
- `POR_QUE_CHICOS` solo en la calculadora (bajo el desglose, cuando el proyecto lleva un módulo sobre $699/m²) y en el PDF.
  El IVA se ve solo en la calculadora y en el PDF. `dondeSeCumple` se borró.

## 2026-11-02 (noche, 7) — Cargotectura: techo $699/m² + IVA (reemplaza el $799 de noche 6)

Byron: «la promesa lujo por menos de 700, es mi precio tope a eso le sumo iva… ninguna unidad cueste mas de 700/m2+iva ni me deje
menos de 20% de utilidad» · «ningun contenedor a 2500 nunca» · «las unidades pequenias cuestan mas explicalo eso en la pagina y por que».
- `PRECIO_MAX_M2 = 699`: precio/m² = máx(mín(costo/m² × 1,30 ; $699) ; costo/m² × 1,20). Contenedor siempre a $3.000; sin volumen.
- 22 de 45 combinaciones a $699 o menos (20–30 %); 23 sobre $699 a costo + 20 %: los 30 m² en las tres regiones ($732–868), los
  4 × 15 en las tres ($798–888) y, en la Amazonía, los de 60 m² con 2 de 30 y la Suite/Casa 60 de 2 dormitorios ($718–760).
- Promesa: titular «Lujo a menos de $700 por m² + IVA»; dónde se cumple lo arma `lib/cargotectura-promesa.ts` (`dondeSeCumple`)
  con los precios vivos. `POR_QUE_CHICOS` (mismo archivo) explica por qué las unidades pequeñas cuestan más por m²: va en
  /cargotectura (bajo los módulos de la calculadora y en la promesa larga), /cargotectura/costos, las preguntas y el PDF.

## 2026-11-02 (noche, 6) — Cargotectura: costo + 30 % con techo $799/m²; sale el precio por volumen (reemplaza noche 5 y anteriores)

Byron: «mi utilidad 30%… nunca menos de 20%» · «necesito que todo sea menos de 800/m2… con ese tope ajusta todos».
- **Regla** (`precio_321` en `scripts/presupuesto/cargotectura.py`), por producto y región, sin IVA:
  precio/m² = máx(mín(costo/m² × 1,30 ; $799) ; costo/m² × 1,20). Costo = presupuesto con el contenedor a $3.000 y 12 % de indirectos;
  flete e IVA aparte. El comparable $1.000 / $1.062 queda solo como referencia («obra tradicional de lujo»).
- **Resultado (Lujo):** la mayoría a costo × 1,30, bajo $799; en $799 los 30 m² de Sierra y Costa, los 4 × 15 de la Sierra y los de 60 m²
  con 2 de 30 del Oriente; sobre $800 (costo + 20 %) los 30 m² del Oriente ($852–868) y los 4 × 15 de Costa y Oriente ($822 y $888).
  Tabla completa con costo y margen: `docs/46-margenes-linea.md` (interno).
- **Precio por volumen eliminado** de la calculadora, el PDF, la ruta pública, la lista, el vigía y el catálogo
  (`precios_volumen`/`volumen_desde` quedan en `null`).
- **Promesa** (/cargotectura, calculada en `techoLujo`/`enPromesa`): «Lujo a menos de $800 por m² + IVA en todos nuestros módulos de la
  Sierra, en los de la Costa salvo los de unidades de 15 m², y en los de 60 m² o más con unidades de 30 m² o más en la Amazonía».
- Los porcentajes de margen no se publican (ni en textos ni en el JSON que baja al navegador): el público ve «como mucho $799/m²».

## 2026-11-02 (noche, 5) — Precio por volumen en los chicos; reemplaza el «tope 799» de abajo

Byron: «tope 799 en chicos si son mas de 3-4 unidades… si solo es 1 unidad se mantiene el real… eso solo con modulo 30 1 suite y
modulo 60 4 suites… no quiero inflar arbitrariamente».
- **Precio real:** todos los productos vuelven a su precio real (`precio_321`: comparable − 25 % con tope $795, o costo + 20 % si
  eso no lo cubre).
- **Precio por volumen** (`VOLUMEN_PRODUCTOS`, `VOLUMEN_DESDE = 3`, `VOLUMEN_TOPE_M2 = 799`): solo el Módulo 30 · 1 suite y el
  Módulo 60 · 4 de 15, y solo donde una unidad pasa de $799/m². Hoy son tres casos:
  - Módulo 30 · 1 suite en el Oriente: $26.046 → $23.970 cada una, margen +10,4 %;
  - Módulo 60 · 4 de 15 en la Costa: $49.335 → $47.940, margen +16,6 %;
  - Módulo 60 · 4 de 15 en el Oriente: $53.251 → $47.940, margen +8,0 %.
- **Dónde se guarda:** en el catálogo, `especificaciones.precios_volumen` + `volumen_desde` (lo escribe `publicar-cargotectura.mjs`).
  La etiqueta de la Lista de precios, el agente, la ruta pública (`precios_volumen`), la calculadora, el PDF («1 unidad · desde 3
  unidades») y el vigía leen de ahí.
- **Promesa:** «lujo a menos de $800/m²» en los módulos de 60 m² o más con unidades de 30 m² o más, y en los dos chicos desde 3
  unidades. Casa, oficina y local de 30 m² en el Oriente ($852–868) y el Local 60 · 4 de 15 ($798–888) cubren su costo y no
  tienen precio por volumen.

## 2026-11-02 (noche, 4) — Cargotectura publicada: $750 Sierra, $795 Costa/Oriente, $799 en los chicos

Byron: «tope 799 en chicos». Donde costo + 20 % pasa del precio de arriba, se cobra costo + 20 % con techo de $799/m²
(`TOPE_CHICOS_M2`; `PISO_COSTO` ya no existe). Son los de 30 m² en el Oriente y los de 4 × 15 m² en Costa y Oriente; en la Sierra
el 4 × 15 queda en $798 (costo + 20 % exacto). Margen de esos: +8,0 % a +16,6 % (detalle en `docs/46-margenes-linea.md`). La
promesa «lujo a menos de $800/m²» vale para toda la línea (`techoLujo` mira todos los módulos y regiones). Commit d48e3b6,
catálogo publicado con `publicar-cargotectura.mjs --aplicar` (respaldo en `Documentos\respaldos-crm321\2026-11-03-catalogo-321`).
La rama `claude/cargotectura-795` ya está fusionada.

## 2026-11-02 (noche, 3) — Cargotectura a $750/$795 lista SIN PUBLICAR; oferta de velocidad cargada

**Cargotectura (rama `claude/cargotectura-795`, sin publicar):** `scripts/presupuesto/cargotectura.py` usa como comparable de lujo
$1.000/m² en la Sierra (decisión de Byron) y $1.062 en la Costa y el Oriente (proporción del catastro: 896/844). El precio es el
comparable − 25 %, con un tope de $795/m² (`PRECIO_MAX_M2`): Sierra $750 y Costa/Oriente $795. /cargotectura/costos ya no cita el
catastro 844 como comparable, y el $636 del gráfico pasa a $750, que es lo mismo que la calculadora.
**Falta la respuesta de Byron sobre `PISO_COSTO`.** Con `True`, en 6 productos manda el costo + 20 % aunque pase de $795:
- 30 m² en el Oriente: suite, casa, oficina y local;
- los de 4 × 15 m² (suites y locales) en las tres regiones.
Con `False` manda el tope y el margen baja al 7,5–16 %. Cuando responda: fijar `PISO_COSTO`, correr el `.py`, fusionar la rama
en main y `node scripts/presupuesto/publicar-cargotectura.mjs` (el vigía avisa si el cálculo y lo publicado no coinciden).
La construcción convencional no se toca (lujo desde $1.100/m², a precio de mercado).

**Oferta de velocidad (en vivo; `scripts/precios/oferta-velocidad-2026-11-02.mjs`):**
- Presupuesto con APU y planificación llevan «Presupuesto con APU en 72 h; si no llega, no lo pagas». La velocidad se explica como
  «nuestro sistema propio, súper inteligente», también en la nota que recibe el agente.
- «Avalúos con IA (inmobiliario)» de Byron Cujano pasó a «Avalúos (inmobiliario)».
- En 321, en el sitio y en las landings no quedó ningún «IA».
- La consultoría de Byron (diagnóstico y mentoría) sí dice IA: es su línea de IA, no la inmobiliaria.

**Verificado:** la 099 está aplicada (Informe del predio y Factibilidad con `marcas_extra = ['321']`) y desarrollo integral está activo al 5 %.

## 2026-11-02 (noche, 2) — Precio único: lista completa de 321 cargada (segunda decisión de Byron)

**Estado:** ningún precio de 321 activo es anterior al 1-nov. El vigía, corrido con datos reales, da **0 hallazgos** (también revisa
ahora las instrucciones fijas del agente, `lib/agente-prompt.ts`). Byron pegó la 098; la **099** (`marcas_extra`) también la pega él.
Mientras tanto, el código ya muestra Factibilidad y Consulta de tu lote en 321 y en Byron Cujano: una fila, un precio.

**Cargado en `catalogo_321` (+ IVA salvo flipping; fuente «Decisión de Byron, 2026-11-02»; script `scripts/precios/servicios-321-2026-11-02b.mjs`, respaldo en `Documentos\respaldos-crm321\2026-11-03-catalogo-321`):**

| Servicio | Precio que ve el cliente y el agente |
|---|---|
| Construcción llave en mano de lujo (Sierra) | desde $1.100/m²: precio por m² de construcción, sin terreno; no es el precio de venta de un inmueble. El final sale por presupuesto (costo directo × 1,12 × 1,20). Costa: por presupuesto |
| Proyectos llave en mano (precio cerrado) · Remodelación y ampliación | 34,4 % sobre el costo directo (× 1,12 × 1,20); en remodelación, el diseño va por la tabla del CAE + 50 % |
| Diseño arquitectónico | Tabla 2 del CAE: categoría C (lujo) del 7,5 % al 4 %; categoría B (medio y comercial) del 5 % al 2,2 %; remodelación +50 % |
| Fiscalización de obra | 5 % |
| Corretaje de venta (con exclusiva) · de arriendo | 5 % del precio de venta · 1 canon mensual al firmar |
| Administración de Airbnb · de arriendo · de condominio | 30 % de los ingresos · 12 % de la renta (los contratos vigentes se respetan) · 10 % del presupuesto mensual, mínimo $350 al mes |
| Flipping llave en mano | capital + 10 % para el inversionista; luego 50/50, sin honorarios aparte |
| Split | diseño CAE + 50 % · obra por presupuesto · venta 5 % o renta corta al 30 % |
| Acompañamiento de crédito (**activo**) | 1,5 % del crédito, mínimo $600, por adelantado. El agente lo recibe con «OFRÉCELO SOLO SI…» (la regla de docs/27) y escala a Byron |
| Desarrollo integral de proyectos (reactivado) | 5 % del costo total (gerencia) más los aranceles de cada parte |
| Estudio de mercado (reactivado; vuelve al sitio por código) | $1.500 básico · $3.500 medio · $7.500 completo |
| Inspección técnica preentrega (reactivada) | $3/m², mínimo $350 |
| Presupuesto de obra con análisis de precios unitarios | 2 %, mínimo $600, entrega en 72 horas |
| Planificación y proyección de obra | 1,5 %, mínimo $500 |

Siguen igual: avalúo (1 %, mínimo $150), dirección técnica (5 %), control de obra (25 %), cargotectura de lujo y reserva de $600.

**Datos de mercado en el CRM (regla F, tabla `index_series`, script `scripts/precios/mercado-construccion-2026-11-02.mjs`).** El agente
los recibe como «REFERENCIAS DE MERCADO» y la Lista de precios los cita en una lectura. Abrí cada página el 2026-11-02:
- Ecuacost, marzo de 2026: Quito, acabados altos, **$900–1.050/m²** ✓.
- Minimal Studio: construcción alta (premium) **$850–1.400+/m²** ✓.
- **OneEstimate no dice «lujo $1.100–1.500»:** su tabla da lujo **$650–950/m²** en vivienda unifamiliar y **$700–1.100/m²** en edificio
  multifamiliar. Se guardó con sus cifras reales.
- Catastro de Quito, categoría E: $844/m² (el piso de reposición; sin enlace público, del archivo de Byron).

**Para Byron:** $1.100/m² queda sobre el techo de Ecuacost ($1.050) y de OneEstimate, y dentro del rango de Minimal Studio. Se cargó
como lo decidió; la lectura de la Lista de precios lo advierte.

**Sitio de 321:** Estudio de mercado volvió, con su precio por código. «Administración de propiedades» sigue sin precio (agrupa arriendo
y Airbnb, que tienen precios distintos). Si se quiere uno, se le pone el código `ADMIN_ARRIENDO` o se divide en dos.

## 2026-11-02 (noche) — Precio único: decisión de Byron aplicada (servicios de 321 y marcas)

**Marcas (Byron: «aiuda y 321 no tienen nada que ver excepto el dueño»).** Hay tres marcas que venden, y la Lista de precios (`/precios`), `/api/publico/precios?marca=` y el vigía las muestran por separado:
- **321** (`catalogo_321`): cargotectura de lujo, reserva y servicios inmobiliarios y de construcción.
- **Byron Cujano**, dentro de `catalogo_aiuda`: la IA inmobiliaria (Avalúos con IA, Estudio de mercado + Index, Informe del predio,
  Factibilidad, Valor del suelo, Lista de lotes, Estimación de valor) y la consultoría con Byron (diagnóstico, revisión $60, visita $250,
  mentoría).
- **AiUDA**, en el mismo `catalogo_aiuda`: sistemas genéricos, ebooks y reels, para empresas que no son inmobiliarias. Una venta a una
  inmobiliaria usa la misma fila y el mismo precio.
- La columna `marca` llega con la **migración `sql/098_marca_catalogo_aiuda.sql`, que pega Byron**. Hasta entonces el código aplica la
  misma regla (`marcaAiuda` en `lib/precios/lista.ts`).
- **Creator** (`?marca=AiUDA`) ya no recibe nada inmobiliario y solo ofrece lo que está en el catálogo de AiUDA del CRM. Sus módulos
  `INMO_MERCADO` e `INMO_AVALUOS` dejan de proponerse; las propuestas viejas siguen calculándose.
- El agente de AiUDA no lee este catálogo. La **página personal** (/byroncujano) es de Byron y sigue mostrando sus productos de las dos
  marcas, como antes.

**Servicios de 321 cargados (+ IVA, fuente «Decisión de Byron, 2026-11-02»):**
- **Avalúo comercial: 1 %, mínimo $150** (código `AVALUO`).
- **Dirección técnica de obra: 5 %** (`DIRECCION_TECNICA`).
- **Control de obra, dirección técnica + administración: 25 %** (`CONTROL_OBRA`, fila nueva).
- La cargotectura de lujo y la reserva de $600 siguen igual.
- Script: `scripts/precios/servicios-321-2026-11-02.mjs`. Respaldo en `Documentos\respaldos-crm321\2026-11-03-catalogo-321`.

**Apagadas sin borrar («relleno, Byron 2026-11-02»):** inspección preentrega, auditoría de calidad, fotografía y visualización,
levantamiento, diseño de interiores, diseño de espacios comerciales, desarrollo integral, gestión para inversionistas, asesoría en
inversiones y una ficha de prueba «dISENIO» que se veía en el catálogo público. Lo que se quitó de docs/48 está anotado al inicio de ese
documento.

**Sitio de 321:** Avalúo con informe y Control de obra leen su precio del catálogo por código (sin texto a mano). El Estudio de mercado
quedó oculto, en lo publicado y en el borrador (script `scripts/precios/sitio-entregables-2026-11-02.mjs`; respaldo en
`…\2026-11-03-sitio`). «Factibilidad» y «Consulta de tu lote» del sitio son productos de la marca Byron Cujano: siguen ahí; Byron decide
si se quedan en el sitio de 321.

**Siguen activas con precio de la hoja (anterior al 1-nov), esperando el «dale» de la lista en ESPERA:** construcción convencional,
proyectos llave en mano, remodelación, diseño arquitectónico integral y venta y alquiler (corretaje). El agente todavía da esos números;
la Lista de precios los marca en ámbar y cotiza.321 los muestra como «precio por confirmar».

**Nota técnica:** el `CRON_SECRET` del `.env.local` no es el de producción (`/api/precios/refrescar` responde 401). Tras correr un
script de precios, los cambios se ven en ≤ 5 min.

## 2026-11-02 — Precio único (sesión «Precio único», docs/47 §3; LEER si muestras, cobras o cambias un precio)

**Regla en el código:** un precio se edita en un solo lugar y todo lo demás lo lee de ahí en vivo.
- **Fuentes:** 321 → `catalogo_321` · AiUDA / Byron Cujano → `catalogo_aiuda` · cursos → `academy_precios`. Formato y orden únicos en
  `src/lib/precios/lista.ts` (fijo, por región, desde/hasta, por m², % de obra / venta / avalúo / renta, mensual); lectura en
  `src/lib/precios/servidor.ts` con caché «precios» que se invalida al guardar en cualquiera de los tres catálogos (5 min si no).
- **Cargotectura (solo Lujo):** `python3 scripts/presupuesto/cargotectura.py` calcula y `node scripts/presupuesto/publicar-cargotectura.mjs
  [--aplicar]` publica en `catalogo_321` (una fila por módulo, `especificaciones.precios_region`, `origen: cargotectura.py`, más IVA, flete
  $1.200 por contenedor). **Publicado el 2026-11-02:** 15 módulos ($21.955,13 Oficina/Local 30 Sierra → $80.640 Casa 120 Costa/Amazonía) y
  la **«Reserva de cargotectura» de $600** (`especificaciones.codigo = RESERVA_CARGOTECTURA`, sin IVA). Respaldo previo en
  `Documentos\respaldos-crm321\2026-11-02-catalogo-321`. En el Catálogo 321 esas filas tienen el precio bloqueado.
- **Apagado sin borrar (27 fichas, cada una con `especificaciones.desactivado` = fecha y motivo):** las 6 de cargotectura del simulador
  (marzo), «Construcción con contenedores desde 60 m²», los 16 contenedores prediseñados/personalizados/«full equipo» de la hoja y los
  4 servicios de IA (pasan a AiUDA; sus equivalentes ya están en `catalogo_aiuda`: IAGENTE_WA, CRM_*, SEGUIMIENTOS…).
- **Quién lee qué (todos conectados):** `/cargotectura`, la calculadora y el PDF (página de servidor `src/app/cargotectura/page.tsx` →
  `Pagina.tsx` con `aplicarPrecios()`; el JSON del repo queda de respaldo) · agente de WhatsApp (`contextoAgente`, mismo texto que la
  lista; un anuncio de catálogo anterior al 1-nov ya no obliga a respetar su precio, los de propiedades sí) · `api/catalogo-publico`,
  landings, anuncios y simulador (leen `catalogo_321` activo; el simulador ya no edita precios) · sitio de 321 (entregables por código en
  `catalogo_aiuda` **o** `catalogo_321`) · cotiza.321 (ruta pública).
- **Creator es solo de AiUDA y no tiene nada que ver con 321** (Byron, 2026-11-02): pide únicamente `?marca=AiUDA` (`bcujano/creator`
  32fc682 y 2e4c2fb); su tabla queda de respaldo y para costos. Nada de 321 entra en Creator.
- **Acabado Alto:** fuera de la calculadora (`calculadora-proyecto.json`), de `/cargotectura/costos` y de las preguntas. El script todavía
  calcula Alto y `docs/46` (generado) lo lista: **esa columna es inválida**; no se publica.
- **Pantalla «Lista de precios»** (`/precios`, menú Operación): todo, del más barato al más caro, con modalidad, origen, fecha y el enlace
  al único lugar donde se edita. Ayudas en `glosario.ts`, lecturas en `lib/lecturas-precios.ts`.
- **Vigía de precios:** paso 7 del vigía diario (`/api/cron/vigia`, campana «N precio(s) no cuadran») y botón «Revisar precios visibles».
  Revisa agente, sitio (publicado y borrador), landings, piezas sin publicar, cálculo frente a lo publicado y cotiza.321. Prueba:
  `src/lib/__tests__/precios.test.ts`. **Primera corrida real (2026-11-02):** 6 hallazgos, todos del sitio: Avalúo «0,3 %», Estudio de
  mercado «desde $1.500…» y Control de obra «5 %» están escritos a mano (publicado y borrador). Se arreglan con la lista de abajo.
- **n8n (iAgente 321 INMO V2):** sin precios escritos en la instrucción; las herramientas de Sheets de catálogo y aranceles están
  apagadas. Ojo: la herramienta **«Portafolio de Proyectos»** (activa) dice «usa para referencia de precios» y trae $/m² de obras de
  2023-2025. Conviene cambiar su descripción a «solo experiencia, nunca precio» (respaldo del flujo en
  `Documentos\respaldos-crm321\2026-11-02-n8n`; no se tocó producción).

### Para «Cotiza 321 y enlaces»: la ruta está lista
`GET https://crm.321archlab.com/api/publico/precios` (pública, solo lectura, 60/min por IP, caché 5 min, CORS abierto). Filtros
`?marca=321|AiUDA|Academy` y `?codigo=`. Responde `{ actualizado, moneda, filas: FilaPrecio[], cargotectura: { acabado, iva,
flete_contenedor, productos: [{ codigo, producto, nombre, m2, precios_region, etiqueta }] } }`. Cada fila trae `codigo, nombre, marca,
categoria, modalidad, valor, hasta, mensual, regiones, producto, metros, mas_iva, etiqueta, origen, fecha`. La reserva es la fila con
`codigo: RESERVA_CARGOTECTURA`.

### Para «Cobros y clientes»
El ítem `RESERVA_CARGOTECTURA` ($600, activo) ya existe. Terminé con `/cargotectura`: la página ahora es `src/app/cargotectura/Pagina.tsx`
(cliente) y `page.tsx` solo lee los precios. No toqué `Embudo.tsx` ni `cotizacion-cargotectura-pdf.ts`. Ya puedes montar `<ReservaCargotectura>`.

### Lista final de 321: **una sola propuesta, `docs/48-escala-precios-propuesta.md`** — espera el «dale» de Byron
Mi tabla anterior queda reemplazada por docs/48 (sesión «cotiza.321», con aranceles del CAE verificados y mercado con enlace). En los
5 puntos donde chocábamos:
- **Gestión para inversionistas: 10 %.** Tiene razón docs/48: es dirección técnica + administración, y el CAE fija 10 % como mínimo.
- **Avalúo: 0,3 %, mínimo $120.** Con $25 no se cubre la visita ni el informe; el mercado no baja de $85–100.
- **Construcción de lujo: recomiendo $900/m²** (piso del mercado, Ecuacost). Además conserva la promesa de la cargotectura: es al menos
  25 % más barata que la obra tradicional de lujo (calculada contra $844).
- **Administración (arriendo 10 % o 15 %; renta corta 20 % o 25 %): decide Byron.** Los contratos vigentes al 15 % y 25 % se respetan.
  La pregunta es solo qué se cobra a los clientes nuevos.
- **Aranceles del CAE en el código:** corregidos en `src/lib/cae-aranceles.ts` contra el PDF oficial (avalúo 2 ‰, peritaje 5 ‰,
  presupuesto 1 ‰; antes 4, 7 y 3 ‰). Los vigila la prueba `cae-aranceles.test.ts`.

Con el «dale»: se cargan en `catalogo_321` con `especificaciones.modalidad` y `codigo` (AVALUO, CONTROL_OBRA, ESTUDIO_MERCADO…), el sitio
los toma por código y el vigía deja de marcarlos. Los servicios de la hoja que siguen activos (dirección técnica, llave en mano,
remodelación, diseño, corretaje, inspección, auditoría…) **tienen precios anteriores al 1-nov y el agente todavía los da**; la Lista de
precios los marca en ámbar. Si Byron prefiere, se apagan ya hasta tener la lista nueva.

## 2026-11-03 — cotiza.321: cargotectura Alto y Lujo, flete incluido, igual que /cargotectura (sesión «cotiza.321 y enlaces»)

- **De dónde salen los precios:** `GET crm.321archlab.com/api/publico/cotiza` (nuevo, en `src/app/api/publico/cotiza/route.ts`) entrega
  el precio de cada módulo por ciudad (28, igual que la calculadora) y acabado (Alto y Lujo), con el flete ya sumado, calculado con
  `precioModulo()` y los precios vivos del Catálogo 321. También devuelve el titular («Lujo a menos de $700 por m²», de `techoPromesa()`)
  y la explicación de las unidades pequeñas (`POR_QUE_CHICOS`). cotiza.321 no tiene ninguna fórmula de precio: multiplica y suma.
- **cotiza.321** (`bcujano/cotizador-321`, commit 1257031): eliges acabado, ciudad y cantidad de cada módulo. Cada línea lleva su precio
  con flete; el transporte sale como «Incluido» (o «Sin costo» en Quito y los valles); la suma da exacto el subtotal; IVA 15 % redondeado
  al dólar, igual que /cargotectura. El acabado llega a Notas, a la Actividad y a `cotizaciones_online.parametros.acabado`, y también al PDF.
- **Verificado:** las 840 cifras (28 ciudades × 15 módulos × 2 acabados) del endpoint coinciden con la cuenta independiente hecha desde
  la API pública. 30 tarjetas de /cargotectura en producción (Quito, Montañita y Tena × Alto y Lujo) coinciden al dólar. En cotiza en
  vivo hay 18 combinaciones con suma = subtotal. Lead de prueba (Alto, Montañita, mezcla de 3: $107.137 + $16.071 = $123.208) **borrado**.
  Capturas: `docs/capturas/cotiza-2026-11-03-*`.
- **Otros servicios (errores reales que corregí):**
  - Ahora se aplica el `minimo` de cada fila (avalúo, inspección, planificación, presupuesto, condominio).
  - Flipping y Split no se calculan como «50 % de la venta» o «34,4 %»: dicen «lo armamos con tus números».
  - El corretaje de arriendo es 1 canon, una sola vez (antes salía «100 % al mes»).
  - Administración de condominio pregunta por el presupuesto mensual del condominio.
- **Lo vi en /cargotectura y no lo toqué (otra área):** el acabado Lujo dice «casa inteligente con Alexa», y los extras incluyen «Alexa
  (parlante inteligente)»; los dos nombran al proveedor. El bloque «Frente a la casa tradicional» muestra «$1.062/m²».
  `CREDITO_ACOMPANADO` no aparece en el cotizador (no encaja en ningún servicio).

## 2026-11-02 (noche) — Órdenes de Byron 1–4 (sesión «cotiza.321 y enlaces»)

1. **arq.321archlab.com → sitio** (`next.config.ts`, host `arq.`): `/le-paysage*` → `www.321archlab.com/#real`, todo lo demás → `www.321archlab.com/`
   (308; probado en local con la cabecera Host). El dominio ya está agregado al proyecto `crm-321` de Vercel. **Falta Byron:** en QUIC.cloud,
   cambiar el registro de `arq` (hoy A 216.238.104.48, el hosting suspendido) por **A 76.76.21.21**. Hasta entonces sigue la página suspendida.
2. **cargotectura.321archlab.com retirada:** redirige 308 a `crm.321archlab.com/cargotectura` (despliegue de redirección en el proyecto
   `cargotectura`; el despliegue anterior queda en Vercel para volver atrás). De la presentación vieja casi todo eran cifras sin fuente o
   promesas (ROI 23–44 %, $80–150k, «6 meses a primera renta»): no se trajo. Sí se trajo a /cargotectura: botón al **anuncio real** de cada
   proyecto (Stellar → Airbnb, Hawkay → reservas, La Aldea → Instagram; campo `reserva_url` en `galeria-proyectos.json`) y el bloque
   **«Invertir»** con dos vías, capital (calculadora) y terreno («entra al proyecto como aporte», WhatsApp), sin montos. «Invertir» ya no
   saca de la página (`#invertir`). Se quitó `inversionUrl()` y el enlace de Todo 321 (`scripts/sitio/ajuste-2026-11-02d.mjs`). El código de
   `C:\dev\cargotectura` quedó intacto (tiene cambios sin confirmar ajenos). Pendiente si Byron lo quiere: preguntas de inversionista
   («¿a nombre de quién queda?», «¿si 321 deja de operar?») solo con lo que 321 firma de verdad.
3. **cotiza.321 en GitHub:** repo privado `bcujano/cotizador-321`, conectado a Vercel: cada subida a `main` se publica sola (probado).
   Borradas del proyecto de Vercel las 5 variables viejas (llave de servicio y pública de Supabase, cuenta de Google).
4. **Escala de precios para aprobar:** [`../48-escala-precios-propuesta.md`](../48-escala-precios-propuesta.md). **Nada cargado.** Cada cifra con
   arancel del CAE, mercado con enlace o Excel génesis; lo que no tiene fuente está en «A decidir por Byron». Choca en 5 puntos con la
   propuesta de «Precio único» (gestión para inversionistas 5 vs 10 %, construcción de lujo $844 vs $900, administración 15 vs 10 %,
   renta corta 25 vs 20 %, mínimo del avalúo $25 vs $120) y encontró que `src/lib/cae-aranceles.ts` no coincide con el PDF del CAE
   (avalúo 4‰ vs 2‰, peritaje 7‰ vs 5‰, presupuesto 3‰ vs 1‰). Lo aplica «Precio único» cuando Byron dé el «dale».

## 2026-11-02 — cotiza.321 y enlaces del sitio 321 (sesión «cotiza.321 y enlaces»; LEER si tocas cotiza.321, Todo 321 o la ruta de precios)

**Último estado (2026-11-02, cotizador-321 e4727f5):** cotiza.321 solo muestra filas con `fecha` desde 2026-11-01 (variable
`PRECIOS_VIGENTES_DESDE`); las de la hoja vieja (27-sep) quedan «precio por confirmar». Hoy: cargotectura de lujo con 15 opciones y el
aviso de flete (de `cargotectura.flete_contenedor`); los otros 7 servicios, «por confirmar». Cuando Byron apruebe la lista final, sus filas
llegan con fecha nueva y aparecen solas. Las cifras «para revisar» de abajo ya no se muestran.

**EN PRODUCCIÓN (2026-11-02, noche):** cotiza.321archlab.com desplegado (commit f93b9f2 de `cotizador-321`, `npx vercel --prod`) y ya lee
la ruta real `/api/publico/precios` (formato `{ actualizado, filas }`): cargotectura 15 módulos de lujo, construcción 2, desarrollo e
inversión 3, diseño 4, remodelación 1, vender o arrendar 2, avalúos y control de obra 4; administración «por confirmar» (sin fila).
Prueba real en producción: «Prueba Claude Cotiza», Suite 60 · 2 dormitorios, Sierra → $37.980 + IVA = $43.677, cotización #69230803,
lead `es_prueba`, UTM `sitio321/prueba-claude-prod` → **borrado** (lead, actividad y cotización). Sitio 321: datos aplicados; en vivo
«Cotiza tu obra» en Todo 321, en el menú y en el pie, y Privacidad · Términos en el pie. Capturas `docs/capturas/cotiza-2026-11-02-*`
y `sitio-2026-11-02-*`.

**Para «Precio único», cifras de la lista que conviene revisar** (cotiza.321 las muestra tal cual): «Avalúo Inmobiliario» 3 % del valor
avaluado (el sitio dice 0,3 % y el CAE fija 2 por mil); «Remodelaciones y Ampliaciones» 40 % del costo de obra; «Proyectos Llave en
Mano» 30 % del costo de obra; «Dirección Técnica de Obras» 15 % (el sitio dice 5 % para control de obra). Si cambian en la lista,
cotiza.321 las toma solo en ≤ 5 min.

**Visto de paso (no es de esta área, no se tocó):** en celular el sitio 321 se dibuja a ~669 px de ancho y el navegador lo achica: lo
estiran las frases que corren de lado (`.pal.elastic`, `white-space: nowrap`, hasta 688 px) y el precio largo de «Estudio de mercado»
(`.precio`, nowrap, 497 px). Para la sesión WEB 321.

**Para «Precio único»: cotiza.321 ya lee tu lista.** Pide `GET https://crm.321archlab.com/api/publico/precios` (variable `PRECIOS_URL` en
cotiza.321) y acepta un arreglo de `FilaPrecio` o `{ precios | items | filas: FilaPrecio[], leido_at }`. Usa `codigo, nombre, marca, categoria,
modalidad, valor, hasta, regiones, metros, mas_iva, etiqueta`; solo filas con `marca: '321'`. La ruta tiene que ser **pública y de lectura**
(la llama el servidor de cotiza.321; no hace falta CORS). Cómo reparte las filas por servicio (por categoría y nombre, en
`cotizador-321/src/lib/servicios.ts`): cargotectura (`cargotectura`/`contenedor`, sin «reserva»), construcción, diseño, remodelación,
corretaje, administración, avalúos/estudios/control de obra. **Mientras la ruta no exista, cada servicio dice «precio por confirmar» y el
lead entra igual** (regla C). Al publicarla, cotiza.321 la toma sola en ≤ 5 min, sin desplegar.

**cotiza.321archlab.com, estado real antes de hoy:** roto en producción. Leía `cot_ciudades` y las tarifas con la llave pública, que la
migración 062 cerró: la lista de ciudades salía vacía y nadie podía pasar del paso 1. Además tenía cargotectura a $350–550/m² y
diseño a $450–1.200/m² escritos en el código (inválidos desde el 1-2 nov).

**Lo nuevo (repo local `C:\dev\cotizador-321`, rama `master`, commit 311259a; sin remoto en GitHub):**
- Una página: servicio → tu proyecto → tus datos → tu cotización + PDF. Cero precios en el código. Cargotectura = solo la línea de lujo
  publicada (módulo × región; IVA aparte). Paleta y letra del sitio 321. Enlaces a www.321archlab.com, /cargotectura, «Arma tu
  contenedor», catálogo público, privacidad y términos. Las direcciones viejas `/cotizar/*` redirigen.
- El contacto va del navegador a **`POST /api/publico/cotiza`** (nuevo en este repo; CORS solo para cotiza.321archlab.com; límite por IP):
  lead por teléfono con `upsertLeadByPhone` (clasificación y marca de prueba), fuente por UTM (`instagram`/`facebook`/`sitio_web`),
  Notas «Campo: valor», Actividad y fila en `cotizaciones_online`. cotiza.321 ya no usa llaves de Supabase.
- **Probado con datos reales** (CRM local contra la base real + lista de prueba armada con los precios de lujo de `cargotectura-productos.json`):
  dos cotizaciones de «Prueba Claude Cotiza» (Casa 60 Sierra $37.980 + IVA; Casa 90 Costa $60.480 + IVA = $69.552) → lead `es_prueba`,
  `service_type` cargotectura, UTM `sitio321/prueba-claude` en Actividad y cotización. **Borrado** al terminar (lead, 2 actividades, 2 cotizaciones).
  Capturas: `docs/capturas/cotiza-2026-11-02-*.jpg` (escritorio, celular, «por confirmar» y PDF).

**Enlaces del sitio 321 (Todo 321):** `scripts/sitio/ajuste-2026-11-02c.mjs` suma «Cotiza tu obra» (grupo «Construir con 321», con UTM
`sitio321/web/todo321`) y marca los enlaces que salen en el menú y el pie (campo nuevo `todo.enlaces[].menu`). Toca solo `todo` en el
borrador y en lo publicado (no publica de paso los precios de Entregables del borrador). El pie del sitio ahora lleva Privacidad y Términos.
El mapa de enlaces (Marketing → Sitio web → Mapa) conoce cotiza.321.

**Inventario de URL de 321 (comprobados 2026-11-02 con curl):**
| URL | Estado | En el sitio |
|---|---|---|
| www.321archlab.com (321archlab.com → 308) | 200 | es el sitio |
| crm.321archlab.com/cargotectura (+ `#carrusel`, `#modelos`, `#arma`) | 200 | Todo 321, proyectos, «¿Qué quieres hacer?» |
| crm.321archlab.com/cargotectura/costos | 200 | Todo 321 |
| crm.321archlab.com/calculadora-roi | 200 | Todo 321 |
| crm.321archlab.com/catalogo-publico | 200 | Todo 321, «Comprar o arrendar» |
| cotiza.321archlab.com | 200 | **nuevo** en Todo 321, menú y pie |
| crm.321archlab.com/privacidad · /terminos | 200 | **nuevo** en el pie |
| crm.321archlab.com/l/… (landings) | 0 publicadas | se suman solas al publicarse |
| crm.321archlab.com/proyectos | 308 → /cargotectura | (redirección vieja, bien) |
| cargotectura.321archlab.com (presentación para inversionistas, Vercel) | 200 | Todo 321 («Sitio de Cargotectura»), **sin** menú: tiene cifras viejas ($80–150k, $70–130) |
| arq.321archlab.com y /le-paysage | 302 → página de hosting suspendido | no (muerto) |
| /obra-publica/…, /admin-publica/… | enlace privado por obra o propiedad | no se enlaza (es privado) |
| /municipio/* (consulta de lote) | pantalla del CRM con sesión | no es pública: la consulta pública es «Consulta de tu lote» en Entregables |

**Para Byron (decisiones, nada se apagó):**
1. **arq.321archlab.com** (hosting suspendido): redirigirlo a www.321archlab.com (y `/le-paysage` a `www.321archlab.com/#real`) en el DNS o en Vercel.
2. **cargotectura.321archlab.com** (presentación para inversionistas): muestra cifras anteriores al 1-2 nov. Opciones: sacarla de Todo 321,
   redirigirla a /cargotectura o actualizarla para que lea la lista única. Mientras tanto sigue enlazada como estaba, fuera del menú.
3. **cotiza.321 a GitHub:** el repo no tiene remoto y se despliega con la CLI. Propuesta: repo privado `bcujano/cotizador-321` conectado a
   Vercel, igual que el CRM (fuente de verdad en GitHub). Además, el proyecto de Vercel de cotiza.321 todavía guarda `SUPABASE_SERVICE_ROLE_KEY`,
   la llave pública y las de Google: ya no se usan; conviene borrarlas (`npx vercel env rm …`).
4. «¿Qué quieres hacer? → Construir con 321» hoy abre WhatsApp; puede llevar a cotiza.321 si lo prefieres.
## 2026-11-02 — Cobros y clientes (sesión «Cobros y clientes», docs/47 §4–5)

**Qué quedó.** Un solo motor de cobro para 321 y AiUDA (`src/lib/cobros/`): PayPhone (link de un uso con el monto exacto, verificado
con `consultarVenta`) y transferencia (la confirma una persona). Al confirmarse un pago, la venta se registra sola en el lead:
`monto_cerrado` **sumado**, `fecha_cierre`, etapa «Cerrado ganado», actividad «pago» y aviso en la campana (WhatsApp a dirección; en
una demo solo campana). Un reembolso (que Byron hace en PayPhone) se registra y resta. Nada se le envía al cliente: el sistema da el
enlace y el texto de WhatsApp, y la persona lo revisa y lo manda.
- **Migración `sql/097_cobros.sql` — la pega Byron.** Tablas `cobros` y `cliente_documentos` y el bucket **privado** `clientes-documentos`.
  Sin ella, la ficha muestra «Falta pegar la migración 097».
- **Enlace estable `/cobro/<token>`.** Es lo que va por WhatsApp. El link de PayPhone dura 24 h; al abrir el enlace se reutiliza
  (menos de 12 h) o se crea otro, y se guardan todas las referencias para verificar cualquiera. Al abrir la página se verifica el pago.
- **Notificación de PayPhone:** la misma URL de siempre (`/api/academy/payphone`) reconoce las referencias «CB…» y verifica con PayPhone.
- **CRM:** sección «Cobros» en la ficha del lead con el botón **Cobrar** (monto del Catálogo 321, del de AiUDA o a mano; si cambia el
  monto, el motivo es obligatorio), verificar, marcar transferencia, cancelar y reembolsar. **Cobrar** también en la cotización enviada
  (total de la opción recomendada, o el primer hito como anticipo). Lecturas en `lib/lecturas-cobros.ts`; términos en `glosario.ts`.
- **Documentos del cliente** (ficha de un lead «Cerrado ganado»): las 7 piezas de docs/47 §5. El navegador sube con URL firmada y abre
  con otra de 5 minutos. **«Caso publicable»** se marca solo con acta (archivo) + autorización (archivo y alcance) + métricas con fuente.
- **Creator:** `POST /api/externo/cobros` con cabecera `x-cobros-clave` = `COBROS_CLAVE_EXTERNA` (**creada en Vercel
  producción el 2026-11-02 con autorización de Byron**, 64 caracteres al azar; el valor no está en el repo: para creator se copia de
  Vercel → Settings → Environment Variables; entra en vigor con el siguiente despliegue de `main`). Cuerpo `{ telefono, nombre, email?, concepto, acuerdo_ref, anticipo, cuotas: [{ monto, vence_el }] }` → enlace del anticipo
  y de cada cuota (la cuota crea su link al abrirse). `GET ?acuerdo_ref=` devuelve qué está pagado. Repetir el mismo `acuerdo_ref` no
  duplica. **Creator no se tocó**: falta la llamada desde creator (con sus pruebas y su CI) cuando Byron cree la clave.
- **Medición de la reserva:** `GET /api/cobros?medicion=reserva&dias=60` (admin): por canal, visitas, clics en «Reservar» y en la
  videollamada (rastreo de /cargotectura, eventos `reserva_clic` y `reserva_videollamada`), reservas pedidas, pagadas, reembolsadas y cobrado.

### Reserva de cargotectura: montada en /cargotectura
- **Monto desde el catálogo:** el motor lee el ítem de `catalogo_321` con `especificaciones.codigo = "RESERVA_CARGOTECTURA"` y `activo`.
  `precio` = monto ($600), `especificaciones.dias_congelado` (si falta, 30) y `especificaciones.reembolso` (texto de la regla). **Sin ese
  ítem no aparece el botón de reservar** (solo la videollamada). → **«Precio único»: carga el ítem con ese código.**
- **Componente** `src/components/proyectos/ReservaCargotectura.tsx` (no montado). Precio cerrado de su configuración (lee
  `cotizacionArmada()`), qué compra la reserva, quién construye, obras, planos, garantía y forma de pago de la cotización, preguntas
  frecuentes y los dos caminos: «Reservar $600» y «Ver una obra o videollamada con Byron». Al reservar, `POST /api/publico/reserva` crea
  el lead (etapa «Negociación») y el cobro con su fuente, y lleva directo a PayPhone.
- **Montado (2026-11-02, commit 91e04f8):** `<ReservaCargotectura obrasHref="#carrusel" />` es una sección propia (`#reservar`)
  justo después de la calculadora de `src/app/cargotectura/Pagina.tsx`; los UTM los toma de los que guarda el embudo. El PDF de la
  cotización (Embudo → `pdfCotizacion`) trae «Reserva tu precio» con monto y días del catálogo y el enlace `<sitio>/cargotectura#reservar`;
  sin ítem activo en el catálogo no aparece. Verificado en producción: configuración real, «Reservar $600» y «Ver una obra o
  videollamada con Byron». El botón flotante se esconde también sobre la reserva. Después de la videollamada: **Cobrar → Reserva** en el lead.
- **Regla de reembolso — propuesta para Byron (no está publicada; la confirma él y se escribe en el catálogo):** «Si decides no firmar
  dentro de los 30 días, te devolvemos los $600 completos: solo pídelo por escrito por WhatsApp antes de que venza el plazo. Si firmas,
  se descuentan del valor total.» Razón: quien paga sin ver el producto necesita poder arrepentirse sin perder; la comisión de PayPhone
  del reembolso la absorbe 321. Alternativa más dura: reembolsable menos la comisión de la pasarela.

### Stripe (solo explorado, nada creado ni aceptado) — fuentes oficiales leídas el 2026-11-02
- **Como persona no se puede:** la cuenta «Individual / Sole Prop» de EE. UU. exige representante estadounidense con SSN o ITIN
  ([soporte](https://support.stripe.com/questions/business-rep-owner-tax-id-requirements-for-us-companies-sole-proprietorship-accounts)).
  Ecuador no está entre los países de Stripe ([global](https://stripe.com/global)). La cuenta bancaria debe estar a nombre del titular
  de la cuenta Stripe ([soporte](https://support.stripe.com/questions/verify-your-bank-account-ownership)): la cuenta personal de Byron no
  sirve para cobrar como LLC; habría que abrir la de la LLC.
- **Camino: Stripe Atlas** ([atlas](https://stripe.com/atlas)): $500 una vez + $100/año de agente registrado; LLC de un solo dueño en
  Delaware, EIN, cuenta Treasury. Obligaciones: formulario 5472 + 1120 pro forma cada año, tasa de Delaware $300 (1 de junio)
  ([impuestos](https://docs.stripe.com/atlas/business-taxes)). **No confirmado en fuente oficial:** que Atlas acepte a un fundador ecuatoriano
  (sus términos solo excluyen países sancionados) → preguntar a atlas@stripe.com.
- **Comisiones EE. UU.** ([precios](https://stripe.com/pricing)): 2,9 % + 30¢; +1,5 % tarjeta internacional; +1 % conversión; disputa
  $15; el reembolso no devuelve la comisión. **Pagos:** el primero a los 7–14 días ([payouts](https://docs.stripe.com/payouts)).
- **Riesgos** ([restringidos](https://stripe.com/legal/restricted-businesses)): inversiones y préstamos inmobiliarios y escrow requieren
  aprobación; la reserva de algo que se fabrica después se acepta con plazos realistas y efectivo para reembolsos
  ([preventas](https://support.stripe.com/questions/accepting-payments-for-pre-orders)). Cobros grandes en cuenta nueva = riesgo de retención.
- **Pasos de Byron:** 1) escribir a atlas@stripe.com (fundador ecuatoriano, giro inmobiliario e IA); 2) Atlas → LLC; 3) cuenta bancaria
  de la LLC; 4) activar Stripe con sitio y política de reembolso publicados; 5) contador para 5472/1120 y Delaware.
- **Cómo entra al motor (sin llaves en el repo):** la forma `stripe` ya existe en la tabla y en `reglas.ts` y hoy no se ofrece.
  Activarla = `lib/cobros/stripe.ts` con Checkout Session (`client_reference_id` = id del cobro, monto en centavos, USD), webhook
  `checkout.session.completed` con firma (`STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` en Vercel) que llama a `confirmarCobro`, y
  agregar `stripe` a `formasActivas()` cuando exista la llave.

### Prueba con datos reales y paso de Byron
- **Hecho:** 20 pruebas de reglas (`src/lib/cobros/reglas.test.ts`), tsc, build y revisión automática en verde (commit d662d90).
  «Precio único» ya cargó el ítem `RESERVA_CARGOTECTURA` ($600) en `catalogo_321`.
- **097 pegada (Byron, 2026-11-02).** Tablas `cobros` y `cliente_documentos` y bucket `clientes-documentos` con `public: false`.
- **Venta simulada en empresa demo — 6/6 en verde** (empresa demo nueva, lead «Cliente Demo Cobros», +999 0000 0321, borrado todo al
  final): la base rechaza un teléfono real en la demo; cobro de $1 por transferencia con su texto de WhatsApp (enlace `/cobro/<token>`,
  Produbanco y referencia CB…); al confirmar dos veces: `monto_cerrado` = 1 (no 2), `fecha_cierre`, etapa «Cerrado ganado», actividad
  «Pago confirmado…» y campana «[Demo] Pago recibido: $1»; un segundo pago de $2,5 suma 3,5 y su reembolso vuelve a 1; el acta va al
  bucket privado: URL firmada 200 con el PDF, URL pública 400. (Se quitó la actividad de cambio de etapa repetida: la anota el trigger.)
- **Link real de PayPhone de $1, sin pagar:** creado en producción por `POST /api/externo/cobros` (lead **«PRUEBA Claude cobro $1»**,
  +99900000322, empresa 321, `es_prueba` = true, acuerdo `PRUEBA-CLAUDE-2026-11-02`, referencia `CB30B6B29422FAF`).
  `/api/publico/cobro/irW56Cawwf1w` → 307 → `ppls.me/…` → checkout de PayPhone «Pay to Tresdosuno Soluciones Inmobiliarias Sas · $1.00».
- **Verificación con la consulta a PayPhone:** `GET /api/externo/cobros?acuerdo_ref=…` ahora verifica cada cobro pendiente con
  `Sale/client/<referencia>` y devuelve la respuesta: **HTTP 404** (el token de producción es aceptado —sin permiso sería 401— y esa
  referencia no tiene venta). El cobro sigue «Pendiente». La confirmación de un pago real solo se prueba con el paso de Byron.
  Nota: `vercel env pull` trae vacías las variables sensibles (PAYPHONE_TOKEN): no sirve para probar PayPhone desde un equipo local.
- **Paso de Byron (lo único que falta; $1 real):** abrir **https://crm.321archlab.com/cobro/irW56Cawwf1w** → «Pagar con tarjeta» → pagar
  $1 con su tarjeta. Comprobar en el CRM, lead «PRUEBA Claude cobro $1» (buscar por 99900000322): el cobro pasa a «Pagado», el lead
  suma $1 y queda «Cerrado ganado», aparecen la actividad «Pago confirmado» y el aviso en la campana. Después: reembolsar el $1 en
  PayPhone, pulsar **Reembolsar** en el CRM (la venta vuelve a 0) y borrar el lead de prueba. Si no lo va a pagar, borrar ese lead igual.

## 2026-11-02 — Arranque del área (LEER si vas a vender, fijar precios, cobrar o armar un caso de cliente)

**Principio:** 30 días sin construir nada nuevo salvo lo que haga falta para cobrar. Una oferta núcleo por marca. Canales gratis primero.
Todo cierre queda en el CRM con su monto.

### Ofertas (precios «propuesta» los decide Byron; el resto, del catálogo)
- **AiUDA, núcleo:** «iAgente en 14 días» (iAgente WhatsApp + Chatwoot, $2.500 + $190/mes del catálogo). Piloto para 3 clientes:
  propuesta $1.500 a cambio de caso y testimonio. Entrada: diagnóstico gratis (creator) y revisión $60. Subida: CRM IA $3.500 / $6.500 /
  $12.000. Cierre en la reunión con creator.
- **Byron, speaker:** charla in-company de 90 min (propuesta $600–1.200); taller cerrado por empresa (propuesta $1.500–3.000).
  Canales: ACBR Pichincha / FENACBRE, Cámara de la Construcción de Quito, CAPEIPI, Cámara de Comercio de Quito, universidades, BNI.
- **Webs premium (AiUDA):** landing de proyecto en 7 días (propuesta $1.500–2.500), sitio para inversionistas ($2.200, catálogo),
  sitio de autor o desarrolladora (propuesta $4.500–8.000 + $150/mes). Portafolio: sitio 321, /cargotectura, /byroncujano.
- **321:** cargotectura en preventa con reserva; comprador migrante en EE. UU. (licencia + constructora + portal de obra + agente 24/7);
  servicios técnicos (inspección $200–1.500, auditoría $1.500–4.000, informe de predio $65); captación de exclusivas.

### Canales, por costo
1. Reactivar los 195 leads de abril–mayo con una plantilla (Ecuador ≈ $0,074 por mensaje de marketing: ≈ $15). Texto con «dale» de Byron.
2. 10 mensajes personales al día de Byron a su red (diagnóstico).
3. Alianzas: cámaras y asociaciones.
4. Reels con una sola llamada a la acción por semana.
5. Pauta solo para la oferta que ya convierte (pagar antes los $18,03 de la cuenta 321).

### Medición
Embudo por línea: conversación → diagnóstico → propuesta → pago → entregado. Tabla semanal: conversaciones, diagnósticos, propuestas,
cierres, dólares cobrados, recurrente mensual, costo por lead. Lunes 30 min (números + 3 acciones), viernes 15 min (cumplimiento).

### Metas (objetivos, no predicciones)
- Días 1–7: catálogo limpio y precio único; plantilla de reactivación aprobada; 50 mensajes personales; 3 cámaras contactadas.
- Días 1–30: 15 diagnósticos, 2 pilotos AiUDA, 1 charla pagada, 3 reservas de cargotectura, 1 web.
- Días 31–60: 3 casos con acta, autorización y métricas; pilotos a precio completo; $1.000/mes recurrente.
- Días 61–90: embudo del comprador migrante; 1 taller cerrado al mes; recurrente > $2.000/mes.

### Sesiones encargadas (2026-11-02)
- **Precio único** (docs/47 §3) y **Cobros y clientes** (docs/47 §4–5). Cada una escribe aquí al terminar.

### Pendientes de Byron
Pagar $18,03 de la cuenta 321 · confirmar precios «propuesta» · monto de la reserva de cargotectura · credenciales de PayPal ·
autorizaciones de TIEME, SIP, VIP Laundry, DKB Courier y Fagal para usarlos como caso · 30 contactos para los mensajes personales.
