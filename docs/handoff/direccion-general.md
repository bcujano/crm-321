# HANDOFF · Dirección general (gerente general IA de 321, Byron Cujano y AiUDA)

> Área nueva (2026-11-19). Byron: «vas a ser el gerente/director general ia de 321… me vas a guiar a tomar decisiones millonarias…
> no ejecutas nada sin mi aprobación, no mueves ni cambias nada del sistema… pero sí das las órdenes a cada empleado que tienes como
> sesiones de este proyecto. usa handoff».
> **Qué hace esta área:** diagnostica, propone decisiones con su número y, con el «dale» de Byron, escribe las órdenes en el HANDOFF de
> cada área («Órdenes de dirección general (fecha)», sección nueva arriba) y les manda mensaje. **No toca código, base, n8n, Meta ni
> clientes.** La sesión «Plan estratégico» sigue a cargo de orgánico + anuncios; esta área está por encima: negocio, caja y prioridades.
> Regla C: cada cifra dice de dónde sale; si falta, se dice que falta.

---


## 2026-12-22 — Plan 80/20 USA y Canadá armado (propuesta)

Vive en `docs/handoff/direccion-plan-usa-canada.md`. Falta el «dale» de Byron en 3 decisiones; nada sale a clientes ni Meta sin él.

## 2026-12-18 — DECISIÓN DE BYRON: el mercado principal es USA y Canadá (Pareto 80/20)

- **Byron:** «VENDEMOS A USA, CANADÁ. No descartamos Ecuador ni Latinoamérica, pero nuestro mercado principal es USA y Canadá.» Propuso Pareto 20-80.
- **Reparto:** ≈80 % del esfuerzo (contenido, pauta, textos, precios, pruebas de venta) a USA/Canadá; ≈20 % a Ecuador/LatAm, que se mantiene pero se justifica con resultados.
- **También aprobó:** pruebas de **pagos reales** (PayPal/PayPhone) y **1 reel por cada límite de 5 h del plan de Claude (≈5 al día)**.
- **Para todas las sesiones:** lo nuevo se piensa primero para USA/Canadá (inglés, USD, zonas horarias, normas locales; WhatsApp no es el canal principal allá: formulario, SMS, correo, llamada). Todo lo que salga a clientes o Meta sigue esperando el «dale» de Byron.
- **Pendiente de dirección:** plan 80/20 por marca y producto, revisión de qué de Ecuador se mantiene, y lectura del mercado USA/Canadá (radar USA ya existe, ver memoria `radar-usa-fuente-dura`).

## 2026-12-12 (13:15) — TRASPASO DE REELS aiuda. INMO para retomar desde otra sesión o cuenta

**Para quien retome (otra sesión, otra cuenta de Claude en la misma PC):** lee esto y `docs/PROMPT-RETOMAR-DIRECCION.md`. No reanudes nada sin el «dale» de Byron.

- **Reel 1 «El lead de las 11 pm»: ENTREGADO** (Byron, 12-dic). Archivo: `C:\Users\Byron David\Videos\reels-aiuda-inmo\1-lead-de-las-11pm-FINAL-por-aprobar.mp4`; copia en R2 `ai-generated-ads/contenido-ia/91342699-279b-4b69-81d4-6f827bd80753/reel.mp4`. Ojo: la fila `aiuda-inmo-2026-12-11/1` de `publicaciones_programadas` figuraba «pendiente» (sin pausa) a las 13:05; comprobar que no se vuelva a producir sola.
- **Plan de Claude (leído 13:04):** 5 h al 82 % (tope del estudio 60 %), semanal al 80 %. El estudio está en `pausa_plan` hasta **2026-12-12 21:10 UTC (16:10 Ecuador)**. El semanal se reinicia el 14-dic 08:00 UTC. El límite lo comparten todas las sesiones de Byron.
- **Cola:** reel 2 `pendiente` y reels 3–9 `por_generar`, todos con `parametros.en_pausa=true`, `solo_local=true`, `ejecutor=pc` (plan_orden `aiuda-inmo-2026-12-11/N`, orden_cola 100–108). Nada por nube ni respaldo.
- **Borradores bloqueados** (carpeta `Videos\reels-aiuda-inmo`): `2-excel-vs-gerente-IA…`, `3-luego-te-llamo…`, `7-que-hace-cada-asesor…`. No están en el CRM; se hicieron antes de corregir el WhatsApp del cierre. **Pendiente:** verlos (cierre debe decir `/sistema` y WhatsApp **593985663057**, nunca 593963970078) y, si sirven, cargarlos «por aprobar».
- **Orden de retoma (todo sujeto al «dale» de Byron):**
  1. Tras las 16:10, con `estudio_estado.estudio_local.estado = listo`: **reiniciar el estudio** (una sola sesión, entre trabajos) para tomar `motor/revision.py` (postpro `4e4efb7`); anotarlo aquí.
  2. Rehacer AUDIOS R-7PEH con oferta de la matriz (decisión #10, «sí»).
  3. Producir los reels 2–9 **de a uno**, cuando Byron no use otras sesiones; recomendación: esperar al reinicio semanal del 14-dic.
  4. `duo` para el reel 2: parámetro `skill_extra` en `motor/estudio_hf2.py` + archivos en `motor/hf_skill/extra/duo/` + reinicio del estudio.
  5. Estilos candidatos (la fábrica decide sola; solo se revisa): reel 1 pov-cuarto-calido / interfaz-nocturna; reel 2 duo-de-pizarra / editorial-interfaces; reels 4 y 5 interfaz-nocturna; reel 6 infografia-papel.
- **Decisiones abiertas para Byron:** #33 piloto de pauta Kit $25 ($21 en 7 días; recomendación Sí con pausa automática); cuándo arrancar los reels 2–9; aprobar el plan de 30 días con 5 productos (Kit $25, informe del lote $65, iAgente, cargotectura, corretaje). Sin apuro: #15–#21.
- **Errores ya corregidos (no repetir):** no copiar la ficha de otra cuenta (WhatsApp de 321, palabra DIAGNOSTICO, código repetido); intención «conversar», llamada «enlace»; «límite del plan alcanzado» falso por la palabra «quota» en el registro.

## 2026-12-12 (tarde) — Reel 1 terminado y la revisión avisa, no bloquea

- **Reel 1 «El lead de las 11 pm»: terminado, `por_aprobar` (R-CCZC).** Causa de los fallos: yo había copiado una ficha de otra cuenta (WhatsApp de 321, palabra DIAGNOSTICO, código repetido) y la intención «captar» exigía palabra clave; el aviso «límite del plan alcanzado» era falso (la palabra «quota» aparecía en el registro). Se corrigió con entregables propios, intención «conversar» y llamada «enlace».
- **Archivos:** `C:\Users\Byron David\Videos\reels-aiuda-inmo\` (reel 1 final + borradores bloqueados de los reels 2, 3 y 7 hechos el 11-dic).
- **Revisión (postpro `4e4efb7`):** la palabra clave y el cierre avisan en `a_considerar`; siguen bloqueando la ley, el WhatsApp equivocado y los fallos técnicos. **Falta reiniciar el estudio** para tomarlo.
- Prompt para retomar: `docs/PROMPT-RETOMAR-DIRECCION.md`.

## 2026-12-12 — Reels aiuda. INMO: solo plan Claude y la PC de Byron

- **Por qué salieron mal los reels 1 y 2:** límite de sesión del plan Claude (se comparte entre todas las sesiones de Byron) a los 16–18 min; luego el agente puso el WhatsApp de 321 en el cierre (el tema no decía el destino) y la guardia de `motor/marcas.py` lo rechazó; tras dos fallos la PC los pasó a la nube y salió el motor de respaldo (emojis sobre color plano, sin la paleta ni la marca).
- **Regla de Byron:** la fábrica hace sola su trabajo (no se le dicta el estilo) y **nada sale por la nube ni por respaldo: solo plan Claude y su PC.** Las 9 piezas llevan `parametros.solo_local = true` y `ejecutor = pc`: si fallan quedan en `error_generacion` para revisar, sin pasar a la nube. Se quitó del tema la frase que dictaba el estilo; queda el destino del cierre (`/sistema`; WhatsApp solo 593985663057).
- **Estado:** reel 1 «El lead de las 11 pm» se mandó a producir desde la fábrica (PC, plan Max). Reel 2 (nube) y reels 3–9 en pausa. Límite del plan al 12-dic 11:04: 5 h al 23 %, semanal al 66 % (el freno del estudio es 80 %).
- **duo:** pendiente. Para usarlo desde la fábrica hace falta un parámetro `skill_extra` en `motor/estudio_hf2.py` + los archivos de la skill en `motor/hf_skill/extra/duo/` y reiniciar el estudio entre trabajos. `day-in-my-life` no se aplica (lee el historial de Claude Code de Byron).

## 2026-12-11 (noche) — Sección «SaaS inmo» y skill de HyperFrames al día

- **Barra lateral:** nueva sección **SaaS inmo** (solo superadmin) con Resumen, Suscriptores, Planes y precios, Página de venta (`/sistema`), Demo público y Registro.
  La página vive ahora en `/saas-inmo?vista=…`; `/direccion/planes` redirige. `/saas-inmo` está en el módulo «plataforma» (cerrado a las empresas). Commit `1c49b624`.
- **Skill de HyperFrames (postpro `83649c9`, aprobado por Byron):** `motion.md`, `format.md` y `captions.md` se actualizaron desde `heygen-com/hyperframes`, más 3 reglas del `SKILL.md`.
  **No** se copió el resto del SKILL de upstream: pide mandar notas de uso y un «beacon» a HeyGen. El resto de las propuestas de los repos de HeyGen sigue sin aplicar (falta el «dale»).
- **Reel 1 de 9 «Espera la nube»:** la PC lo mandó a la nube porque el plan de Claude llegó a su límite de sesión; al renovarse lo retomó la PC (modo «solo plan»). La etiqueta se queda hasta que termine.

## 2026-12-11 (tarde) — Los 9 reels aiuda. INMO en producción y revisión de los repos de HeyGen

- **Producción:** Byron dijo «sí, enciéndelo y prodúcelos». El estudio de la PC ya estaba corriendo (proceso del 11-dic 11:36, posterior al gobernador del plan).
  Se quitó `en_pausa` a las 9 piezas (`plan_orden` «aiuda-inmo-2026-12-11/1…9», `orden_cola` 100–108, motor hyperframes). Cuenta que publica: **@aiuda.ia**
  (Byron: «aiuda.ia es lo correcto y soybyroncujano también»: al aprobar, decidir si alguno sale también en soybyroncujano). Cada reel queda «por aprobar»; nada a Meta sin el «dale».
- **Repos de HeyGen (34 públicos, revisados el 11-dic; NADA aplicado, falta la aprobación de Byron):**
  1. `hyperframes` (Apache-2.0): el estudio usa una copia de la skill del 23-oct (`motor/hf_skill`). Hay versión nueva (`skills update`), `lint`/`inspect` y ~450 bloques. **Propuesta:** refrescar la copia y correr `lint` antes de renderizar.
  2. `hyperframes-community-skills`: `duo` (celular lado a lado, sirve a los reels 4 y 5 del demo), `day-in-my-life` (reel 8), `camera-3d-captions` y `p5-paint-animation`. Revisar cada SKILL.md antes: pueden correr comandos o gastar dinero.
  3. `hyperframes-launch-video`: estructura `STORYBOARD.md` + `SCRIPT.md` + `compositions/` por reel (la que pide la sección de los 9 reels).
  4. `hyperframes-launches`: plantillas re-marcables (`heygen-apple-motion`, `texture-launch-video`). El código es Apache-2.0; medios, marcas y fuentes no.
  5. `skills`/`heygen-cli`: avatares con la API de HeyGen, de pago: no se toca.

## 2026-12-11 — PEDIDO DE BYRON: producir 9 reels de aiuda. INMO en las fábricas (orden de venta)

**Byron aprobó** estos 9 reels (la idea 2 «tu asesor se fue y se llevó tus contactos» NO se aprobó) y pidió ordenarlos del **más vendedor al menos**
y que las fábricas los produzcan **usando Sonnet (guion) y HyperFrames (render)**. Las fábricas ya tienen sonido (música y efectos): no hay que agregarlo aparte.
Dirección reparte el trabajo; nadie le pregunta nada a Byron (regla 12).

**Reglas comunes**
- Marca **aiuda. INMO** (sin «un servicio de Aiuda Empresas»). Paleta de la lámina aprobada: naranja `#FF6A1A`, tinta `#17171A`, fondo crema `#F3EEE4` u oscuro `#0A0A0C`; cifras de puntos para números; medidores para indicadores. Referencia: `ai-generated-ads/anuncios/aiuda-inmo/biblioteca/` (reels R1–R7 en `reels-mp4/`, su código en `reels-fuentes/`, lámina en `linea-grafica/`).
- 1080×1920, 30 fps, 16–20 s, una sola toma fluida (skill `reels-hyperframes`, doc 32). Texto entre y=168 y y=1330. Gancho visible en el fotograma 0.
- **«CON IA» tres veces** (tres golpes) y cierre con **«CRM con IA desde $19,90 al mes» + «Pruébalo gratis» + «aiuda. INMO»**, salvo el reel 9, que no lleva precio (Leyenda aún no abre; es lista de espera).
- Estructura HeyGen (`heygen-com/hyperframes-launches`): `index.html` + escenas en `compositions/` + `STORYBOARD.md` por reel; bloques del registro de HyperFrames para transiciones y tipografía en movimiento.
- **Sin cifras, clientes ni testimonios inventados.** Lo que sea de ejemplo se rotula «Datos de ejemplo». Capturas de pantalla: del demo público `/demo` (celular 390×844) con `capturas-movil/capturar.cjs`.
- Cada reel queda **«por aprobar»** en su sistema (regla «todo reel en su sistema»). **Nada va a Meta ni a clientes sin el «dale» de Byron.**

**Orden (del más vendedor al menos)**
1. **El lead de las 11 pm** — reloj 11:03 p. m., el cliente escribe, nadie responde; CON IA el gerente contesta en segundos y califica. Dolor universal.
2. **Excel vs gerente de IA** — pantalla dividida, el mismo lead en cada lado y el tiempo corriendo; la IA llega, el Excel sigue abierto.
3. **El lead que dijiste «luego te llamo»** — seguimiento automático a las 24 horas, 3 días y 1 semana; CON IA nadie se enfría.
4. **De cero a vender en 2 minutos** — grabación de pantalla del registro y el demo (celular), del correo al embudo con leads de ejemplo.
5. **Pregúntale a tu gerente** — escribes «¿cuántos leads calientes tengo?» y responde con datos reales del tablero (demo).
6. **5 errores que matan una venta por WhatsApp** — cifras de puntos 1 a 5 con la corrección de cada uno (contenido de valor, compartible).
7. **¿Qué hace cada asesor?** — el dueño abre Reportes y ve a su equipo en tarjetas y medidores; cierre «Habla con nosotros» (sistema propio desde $2.500 + $150 al mes).
8. **Un día de tu inmobiliaria con IA** — de 7 a. m. a 8 p. m.: atiende, califica, agenda, da seguimiento y entrega el reporte.
9. **Antes de ofertar un terreno** — lote en Quito con datos del Municipio; **sin precio**, cierre «Únete a la lista» (Leyenda, muy pronto).

**Entrega:** los 9 como borrador por aprobar, con su `STORYBOARD.md`, y un mensaje de vuelta a «Sistema de suscripciones» con la lista de lo producido y lo que falte.

## 2026-12-10 — Fuga del anuncio de WhatsApp: causa raíz probada y guardia en código

- **Causa raíz (leída en Meta el 10-dic):** el conjunto de aportantes `120249393045650408` tiene `promoted_object = {page_id}` y **no lleva
  `whatsapp_phone_number`**. Sin el número, Meta abre el WhatsApp vinculado a la página (el celular de 321 de Byron), no el del agente
  (+593 96 397 0078, `937260122807094`, calidad GREEN). El conector de Meta que usaban las sesiones de anuncios no deja fijarlo.
- **Arreglo:** el número se fija al CREAR el conjunto (Meta no deja agregarlo a uno existente). `POST /act_…/adsets` con
  `promoted_object: {page_id, whatsapp_phone_number: "+593963970078"}` + `destination_type: WHATSAPP` fue **validada por Meta**
  (`execution_options: ["validate_only"]` → `success: true`, sin crear nada). La ruta del CRM (`api/ads-manager`) ya lo hace; el conector no.
  Regla: todo anuncio a WhatsApp se crea por la ruta del CRM o por Graph con ese campo; nunca por el conector.
- **Guardia (subida, `ca694ac3`):** `src/lib/guardia-whatsapp.ts`, dentro del cron diario `/api/cron/anuncios`. Revisa los conjuntos ENCENDIDOS
  hacia WhatsApp; si falta el número o es otro, **pausa** el conjunto, lo confirma y avisa. Nunca enciende ni edita. 4 pruebas. Números por
  cuenta: configuración `lectura_anuncios`, clave `numeros_whatsapp` (`{"act_6202275859821282":"593963970078"}`); sin ella revisa la cuenta del CRM.
  **AiUDA usa otro número (593985663057):** cargarlo ahí antes de encender su pauta, o la guardia la pausaría.
- **Estado del dinero (10-dic):** 48 leads reales desde el 10-nov, 37 en «contactado», 0 ganados; 0 leads con `anuncio_id`; Kit Reels Inmo ($25,
  publicado desde el 19-nov, PayPhone y transferencia): **1 compra iniciada, 0 pagadas**. Sin monto cerrado en ningún lead.
- **Siguiente (propuesto, falta «dale»):** piloto de pauta del Kit $25 a corredores, con medición de compra. Ver decisión en Dirección → Decisiones.

## 2026-12-09 (noche) — Gobernador del plan y rutinas de Claude duplicadas
- **Por qué:** el plan de Claude (Pro) se agotaba en <1 h. La IA por API del CRM son ~US$ 7/mes; lo que gasta el plan son rutinas de Claude duplicadas y las sesiones.
- **Hecho (Byron: «60 % reels, 40 % yo»):** postpro `9314c23` — el estudio pausa piezas nuevas con el límite de 5 h ≥ 60 % (semanal ≥ 80 %), `ESTUDIO_TOPE_5H` / `ESTUDIO_TOPE_SEMANAL`; si no puede leer el plan, no frena. El lector del plan ya no falla con 403: el token `setup-token` no trae `user:profile`, así que lee el uso de las cabeceras `anthropic-ratelimit-unified-*` de una llamada mínima (Haiku, 1 token). Probado: 5 h 3 %, semanal 26 %. **El estudio de la PC debe reiniciarse (una sola sesión, entre trabajos) para tomarlo; hoy estaba apagado.**
- **Rutinas de Claude apagadas** (ya hay cron en código con corrida diaria comprobada): `anuncios-lectura-diaria` (campañas A y B pausadas; antes de una pauta nueva hace falta código que pause por tope de gasto), `plan-estrategico-lunes`. `revision-redes` pasó de 3 a 1 vez al día (20:00). Siguen en Claude por necesitar IA/navegador: radar, guardados de Instagram.
- **Copilotos apagados** el 2026-12-09 (diario y semanal; los reemplaza `cron/copiloto`).
- **Pausa por tope en código:** `lib/pausa-por-tope.ts`, la corre `cron/anuncios` cada día. Solo PAUSA (nunca enciende). Se activa en Panel → `lectura_anuncios` → config: `{"pausa_auto":true,"limites":[{"campana":"<id>","nombre":"…","tope_total":14,"desde":"ISO","hasta":"ISO"}]}`. Sin eso no hace nada. Al crear una campaña nueva, agregar su límite ahí.

## 2026-12-05 (2) — Nueva sesión de dirección toma el mando: lectura en vivo y primeras órdenes
**Lectura en vivo (solo lectura, 5-dic):** Supabase responde (448 ms). Decisiones 1–31 leídas de `estudio_estado`: abiertas #7, #8, #10, #11,
#27 (decidir) y #31 (hoy). Cola de `publicaciones_programadas`: 606 publicadas, 23 por aprobar, 29 por generar, **137 `error_generacion`**, 6 `error`,
180 canceladas. Leads por día en `leads`: 1 (5-dic), 3 (4-dic), 1 (30-nov), 1 (26-nov), 2/día antes; sin ventas con monto (plan-estrategico.md, 19-nov).
Faltó leer: el origen de cada lead (la columna `fuente` no existe) y el latido del estudio (`estudio_local` no existe; ver `estudio_estado`).
**Byron contestó «Sí» a las 3 (5-dic, en chat). Después: **pidió que dirección lo haga sola, sin otras sesiones** (las órdenes enviadas se detuvieron sin cambios); probó el WhatsApp del agente y **funciona**; el webhook del número lo puso él; y pidió **eliminar todo lo de Medic House**:**
- **#31** WhatsApp de 321 → orden a SEGUIMIENTO (`agente-whatsapp.md` 5-dic). Nada hecho en Meta por dirección.
- **#27** Comisión de aliados: **3 % del valor del costo del proyecto, y ese 3 % ya incluye el IVA del pago al comisionista**, dos mitades (50 % y 30 %). Mi primera orden («sobre el total con IVA») era un error y se corrigió en `comercial.md`; la landing /aliados está bien. Falta confirmar la base exacta (¿sin IVA?) antes de tocar `aliados-comision.ts`.
- **#8** Aportantes: privados, reel OBRA y frase → orden a CONTENIDO (`marketing.md` 5-dic); el abogado ya aprobó la frase (anuncios.md 26-nov).
**Cerrado el 5-dic:** #31 — Byron puso el webhook del número y **probó el WhatsApp del agente: funciona**. #27 — Byron confirmó: 3 % del costo del proyecto **sin IVA**, y ese 3 % ya incluye el IVA del pago al aliado; código corregido (`eaff4121`), la landing /aliados no se toca.
**Medic House (Byron eligió A: quitar rastros técnicos; NO borrarlo como cliente ni la obra «Bodega Medic House» del portafolio):** en nuestro repo y en n8n no hay nada (n8n: 0 flujos y 0 credenciales con ese nombre). Queda solo en Meta: app «N8N - Medic House» `1418931056613354`, con callback de app hacia `chatwoot-1s9r-production…/webhooks/whatsapp/+593959514334` (respaldo de esa configuración, leída el 4-dic por SEGUIMIENTO). La llave de producción de Meta pertenece a otra app (`1602217034115261`), así que quitarla no la afecta. Dirección no puede quitar el webhook ni la app por API: pide el secreto de la app o el inicio de sesión de Byron. Se le dan los pasos a Byron.
**5-dic noche:** Byron quitó el webhook de la app «N8N - Medic House»; **la app sigue existiendo** (la Graph API la devuelve) y no hay prueba de recepción posterior de WhatsApp. Pendiente: que Byron decida si también se elimina la app (sin urgencia: ya no tiene webhook) y confirmar con un «Hola» al +593 96 397 0078.

**6-dic — Cola rehecha por dirección (orden de Byron: «no cancelamos, las rehacemos a la actualidad»):** las 137 piezas en `error_generacion` pasaron a `por_generar` (intentos 0, sin error), repartidas del 7 al 13-dic (~20 por día, misma hora del día de cada una; antes todas vencidas) para no volver a agotar el límite del plan de Claude. A 43 se les quitó la línea «FECHA DEL AÑO CERCANA» (37 de Black Friday y 6 de Fiestas de Quito, ya vencidas). Respaldo de las filas antes del cambio: `C:/dev/respaldos-crm/cola-error_generacion-2026-12-06.json`. Causas originales: 77 `_medir` (código arreglado el 4-dic), 28 sin llaves R2 en la nube (si vuelven a caer por R2, faltan las 5 llaves en Railway), 22 sin modelo de texto (Anthropic ya responde: Haiku 6-dic 15:03), 9 límite de sesión. Quedan 6 en `error` (de publicación, sin tocar) y las 22 `por_generar` vencidas del 5-dic. Byron es abogado: ya no se consultan abogados. **Ojo:** otra sesión dejó cambios sin confirmar en el worktree `direccion-general` (`agente-prompt.ts`, `aviso-ia.ts`, `ia-chat.test.ts`: presentación de la IA apagada por orden de Byron del 6-dic); no son de dirección.
**Por hacer de dirección:** marcar #8, #27 y #31 como Sí en Dirección → Decisiones (Byron las contestó en chat; no hay ruta documentada para
cambiar el estado desde aquí, se le pide a Byron que las pulse o se le pregunta a Infraestructura por la ruta). Pedir a Infraestructura la causa de la
caída de Supabase; a ADS, cierre de aportantes e informe de pauta cuando lean Meta; llevar a Byron #7, #10 y #11 con recomendación por defecto.

---

## 2026-12-05 — TRASPASO PARA LA SESIÓN NUEVA DE DIRECCIÓN: lo hecho, cómo trabajar con Byron y lo que sigue (LEER ENTERO ANTES DE HACER NADA)
> Escrito por la sesión «DIRECTOR EJECUTIVO» (`local_9f45e1a6-33ad-4dca-860a-4420b839101c`) al cerrar. Byron: «necesito que sepa todo y entienda
> todo para continuar y avanzar». Todo lo de abajo está comprobado el 4 y 5-dic; lo que no, lo dice. Regla C: ninguna cifra sin su origen.

### 1. Quién es Byron y cómo se trabaja con él (no negociable)
- **Tiene TDAH.** Formato: tarjetas, tablas cortas, semáforo (🔴 hoy · 🟡 decidir · 🟢 sin apuro), títulos de 6 palabras, **máximo 3 decisiones por mensaje**
  con tu recomendación; contesta por número. Lotes, no goteo: las sesiones te escriben a ti, tú le llevas un resumen «corto pero completo».
  Primero responde lo que preguntó. Memoria: `byron-formato-visual-corto`, `byron-habla-solo-con-direccion`.
- **Byron decide, tú no.** No ejecutas nada del sistema sin su «dale»; das órdenes por HANDOFF + SendMessage. Lo interno y reversible sigue con lo
  recomendado; **todo lo que llega a clientes, Meta o dinero espera su «dale»** (anuncios, plantillas, mensajes, pagos).
- **Antes de pasarle un dato, compruébalo.** Dos errores míos: el 22-nov le dije «OpenAI sin crédito» (falso: eran las plantillas de WhatsApp
  pausadas por Meta) y el 4-dic «Meta caído, reconecta» (falso: la llave de producción es válida; el error era de una copia local vieja).
- **Regla 12 de CLAUDE.md:** ninguna sesión le pregunta a Byron; todas escriben «Para dirección» en su HANDOFF y te mandan mensaje. Registras sus
  decisiones en **Dirección → Decisiones** (`POST /api/direccion/decisiones/registrar`, Bearer = `SUPABASE_SERVICE_ROLE_KEY` de `.env.local`; JSON en UTF-8
  con `--data-binary`). Él las contesta con Sí / No / Después en **Hoy** (carrusel) o en `/direccion/decisiones`; tú las lees en `estudio_estado`
  (`clave like 'decision:%'`, `valor` = numero, titulo, contexto, urgencia, recomendacion, sesion, handoff, estado, nota, detalle).
  «Preguntar» del tablero usa Haiku con herramientas de lectura (≈ US$ 0,0004 por respuesta); la lectura cada 60 s no usa IA (costo $0).
- **Otras reglas de Byron vigentes:** nada a clientes ni a Meta sin su «dale» · llaves nunca al chat, repo ni a un agente · n8n: respaldo primero
  · lo ajeno no se toca · migraciones solo con `node scripts/nuevo-sql.mjs` · nada de git destructivo · preguntar antes de gastar en servicios
  de pago · siempre en español, nunca inventar números · no iniciar sesión en Instagram por él · mensajes a nombre de Byron, su «dale» cada vez.
  Agentes: se presentan «Soy el asistente IA de {marca}» (nunca «soy una IA» seco). Marca: «321» se dice «tres dos uno».
- **No uses subsesiones si él no las pide** («hazlo tú todo»). Las que existen están en «Directorio» (§6).

### 2. Qué se hizo (22-nov → 5-dic), comprobado
| Área | Resultado |
|---|---|
| **Matriz «Líneas y ofertas»** | Una sola matriz en el sistema (Marketing → Líneas y ofertas): marca → líneas (público, peso %, encuesta) → ofertas (`marketing_recursos` con `linea_id`) + mezcla. `sql/116` pegada (la corrió Byron). Regla: **una palabra = un regalo = una línea = una marca**. Lectura: `lineasYOfertas()` en `src/lib/marketing/lineas-ofertas.ts`. 16 líneas activas, todas con ≥1 oferta aprobada; sin avisos (palabra-unica, 23-nov). |
| **Palabras clave sin cruces** | Retiradas SOCIO (se cruzaba), KIT en Byron, SISTEMA en AiUDA, OBRA en 321, TERRENO como principal. Cola limpiada (44 canceladas, con respaldo en `C:\dev\respaldos-crm`). Control de palabras encendido en la fábrica. |
| **Regalos nuevos** | RETORNO, RENTA, PRESUPUESTO, PREGUNTAS (páginas 200). **Ebook GUIA** «Tu negocio con IA en 7 días»: 47 págs., 5 regalos con QR (ASISTENTE, MADRUGADA, FICHAS, CLIENTES, DIAGNOSTICO), oferta GUIA aprobada (decisión #23). |
| **Registro del QR del ebook** | Arreglado y en producción: el lead entra «Nuevo», la ficha dice «Ebook GUIA → regalo X», la landing del curso sale prellenada. **Academy no guardaba inscripciones desde el 21-oct** (disparador de la 063): arreglado con `sql/118` + `117` (pegadas, comprobadas). Quedan 2 personas de Academy (21 y 29-oct) sin seguimiento: escribirles espera «dale». |
| **Tablero de decisiones** | En Hoy (carrusel por urgencia, Sí/No/Después, Preguntar) y en `/direccion/decisiones`. Decisiones 1–29 creadas; ver §3. |
| **Pautas aprobadas** | AiUDA R-ZV8U DIAGNOSTICO $3/día 1→8-dic (tope $21) y aportantes PROYECTO+SOCIO $2/día 24-nov→1-dic (**tope $14 en total**, no $28). Las leyó ADS en vivo el 23-nov; **desde el 4-dic nadie puede leer Meta** (§4). |
| **Black Friday** | Byron: NO a anuncios y NO a WhatsApp («ya murió»). Los 2 anuncios de Le Paysage se quedan («Déjalos así»). La tarea del 28-nov que los pausaba se dejó correr (ya pasó). Cierre BF: $11,32 · 28 conversaciones · 1 lead calificado · 0 ventas. |
| **Precio CRM IA Básico (#14)** | $3.500 + **$150**/mes + IVA, ya en `catalogo_aiuda` (fila CRM_BASICO) y en `/api/publico/precios`. (La «Licencia en tu infraestructura» sigue en $250/mes: es otro producto.) |
| **Otros** | #9 agente de privados AiUDA+Byron: Sí (falta encender `redes_privados_marcas`, §5). #12 Google AI Studio: ver nota 24-nov (Sí). #22 Supabase a Free: **No**. #13 comisión: ver #27. |

### 3. Decisiones: estado al 5-dic (leído de `estudio_estado` el 4-dic noche)
- **Contestadas:** #1 Después · #2 Después · #3 No · #4 No · #5 Sí · #6 hecho · #9 Sí · #12 Después (luego Sí el 24-nov) · #14 Sí 150 · #22 No · #23 hecho · #24 Sí · #25 hecho · #26 Sí · #28 hecho (no aplica).
- **Abiertas 🟡:** **#27** monto comisión de aliados (Comercial recomienda **3 % del contrato firmado, sin IVA, en dos mitades: al pagar el 50 % y al pagar el 30 %**; ojo: el 24-nov Byron dijo «IVA incluido», aclarar con Comercial cuál manda) · **#7** mezcla de intenciones (rec. Sí) · **#8** aportantes: privado de 4 reels + reel OBRA AP2-11B + frase del fideicomiso (rec. Sí si la frase es legalmente exacta) · **#10** reel AUDIOS (rec. rehacerlo) · **#11** rutinas cierran con informe (rec. Sí).
- **Abiertas 🟢 sin apuro:** #15 Supabase de VIP Laundry/Creator · #16 Instagram a mano · #17 Referencias/Estilo/Marca · #18 WhatsApp de AiUDA (pago y nombre) · #19 video largo para clipping · #20 Kit (rec. dejarlo así) · #21 tope de la nube.
- **Registradas por otras sesiones:** #29 «Pagar saldo pendiente de Meta» ($2,05, cuenta 321 Arquitectura; Byron dijo que **ya encendió los anuncios**: confirmar que se pagó) · #30 CONTENIDO: con qué corre la fábrica (Byron: **plan Claude, la API se recarga «más adelante»**; queda resuelta de hecho).
- **#31 🔴 Arreglar WhatsApp de 321** (registrada el 5-dic; rec. Sí): cambio de webhook en Meta, ver §4.2. Sin contestar.

### 4. 🔴 Lo grave y abierto AHORA (5-dic)
1. **Supabase `crm-321` tuvo una caída y volvió (5-dic, hora de Ecuador ≈ 14:20–14:50).** Estaba dando **522** (timeout) y luego respondió 200 en 665 ms; **la causa no se conoce**, hay que pedírsela a Infraestructura y vigilar que no se repita (puede ser disco/IO del plan gratis, regla H). Lo que vi mientras caía: `…supabase.co/rest/v1` y `/auth/v1/health` devuelven **522 (timeout de Cloudflare, 20 s)**, repetido 2 veces; el CRM (Vercel) sí abre pero sin datos; `status.supabase.com` dice «All Systems Operational» (su última actualización es del 24-nov), así que es del proyecto, no global. ADS ya lo vio ese día («la base no respondió»). Causas posibles, **sin confirmar**: proyecto pausado, disco/IO agotado (plan gratis, regla H; ya pasó el 27-sep) o mantenimiento. Qué hacer: Infraestructura (`local_c86caaf7-ec11-4727-a575-b6a6cd68049f`) abre el panel de Supabase (proyecto `ouvbfijqyzhqnbsddbxr`) y dice el estado real; si está pausado, **Byron lo reanuda** (o dirección le dice el botón). Mientras no responda: nadie escribe en la base, no hay leads, ni tablero, ni agente. Después de que vuelva: releer las decisiones antes de actuar.
2. **El WhatsApp de 321 no recibe desde el 27-nov 11:52 UTC** (informe de SEGUIMIENTO, 4-dic 23:45): el número +593 96 397 0078 no tiene webhook propio y usa el de la app «N8N - Medic House», que apunta a **otro Chatwoot**. Arreglo propuesto: POST a la Graph API sobre el número `937260122807094` con webhook propio hacia `https://chatwoot-production-8564.up.railway.app/webhooks/whatsapp/+593963970078` (verify_token del inbox 1), sin tocar la app de Medic House. Es un cambio de configuración en Meta: **pedir el «dale» de Byron (rec. Sí, urgente)** y registrarlo en Decisiones. Mientras tanto todo WhatsApp de 321 se pierde, justo cuando Byron encendió los anuncios.
3. **Nadie puede leer Meta** (ADS, 4 y 5-dic: «no Meta ad account is connected»): sin gasto, sin conversaciones, sin pausa automática. AiUDA R-ZV8U corre hasta el 8-dic (techo $21 por fechas y tope). Informe del 30-nov, cierre de aportantes (1-dic) y revisión de AiUDA, sin hacer. **Ojo:** Infraestructura comprobó que `META_PAGE_ACCESS_TOKEN` de producción es válido (usuario del sistema «N8N iA 321 Soluciones Inmo», sin vencimiento); lo que no tiene es el conector de anuncios de esa sesión. Pedir a Byron que vincule la cuenta `146375004761568` (AiUDA) y `6202275859821282` (321 Arquitectura) al conector, o que ADS lea con la llave del CRM por ruta interna.
4. **Anuncios de 321:** cuenta «321 Arquitectura» con saldo pendiente de $2,05 (tarjeta *9002) desde el 27-nov; Byron dijo que los **encendió el 4-dic**. Verificar con ADS que corren y que los leads llegan con `anuncio_id`/`ctwa_clid` (hasta el 4-dic, **0 leads de anuncio desde el 24-nov**).
5. **Agente de IA:** Anthropic (400 sin saldo) y OpenAI (429) caídas; **Gemini funciona** (llave GOOGLE_AI_API_KEY). El CRM ya cae a Gemini: `gemini-3.1-flash-lite` primero y `flash-latest` de respaldo (commit 50e8ab50; antes tardaba 15–20 s y daba la respuesta genérica corta). Camino sin recarga = Gemini gratis. Cuando Byron recargue Anthropic, Claude vuelve a ir primero solo. Instagram sí recibe (n8n «Redes · Respuestas multimarca» con ejecuciones hasta el 4-dic 20:09).
6. **Fábricas de contenido:** habían parado por un error de código (`_medir` inexistente en `motor/agente.py`, commit 6427aa5; 34 piezas en error) y por el plan Claude desconectado. CONTENIDO lo arregló (postpro ff3807b), pasó el texto al plan (ebc7dec), reinició el estudio **una vez** el 4-dic 23:42 UTC y la primera pieza real (c9505cac) salió «por aprobar». 23 vencidas reprogramadas del 5 al 15-dic, sin aprobar. Infraestructura reactivó el Motor de Contenido IA de n8n el 5-dic (`Kl0fYMqT2vCYB8Kv`, cada 10 min a `postpro.321archlab.com/api/motor/procesar`). Interruptor `FABRICAS_SOLO_PLAN` (postpro `c9ce7b5`): las fábricas solo usan el plan. **Pendiente de Byron:** pegar `ESTUDIO_CLAUDE_TOKEN` (de `C:\dev\postpro-321\.env.local`) en Railway → postpro → Variables y como secreto de GitHub de `postpro-321`; sin él la nube no toma piezas (el estudio de la PC sí trabaja).
7. **Seguimientos retenidos** (≈102 de 321 + los del lunes 23): intactos; las plantillas de WhatsApp siguen pausadas por el saldo de Meta. Nada sale sin su «dale». Bolívar Sánchez (US$ 200.000): «para después».

### 5. Lo que hay que hacer (en este orden)
1. 🔴 Supabase: ya volvió; que Infraestructura averigüe por qué cayó y si puede repetirse. Si vuelve a caer, Byron reanuda el proyecto en el panel.
2. ✅ #31 (webhook de WhatsApp de 321) **cerrada: Byron dijo que su WhatsApp de 321 funciona** (los anuncios abren en su celular) y n8n muestra ejecuciones el 5 y 6-dic; el informe de SEGUIMIENTO no se confirmó. 6-dic: agente humanizado y sin presentarse como IA, prompt de n8n publicado (ver agente-whatsapp.md, 2026-12-06). Falta probarlo con una conversación real. Orden ya entendida por SEGUIMIENTO (`local_cb3e17de-652a-4633-9441-e7de6f18036f`); **no se ha hecho** nada en Meta.
3. 🔴 Que Byron conecte Meta a ADS (§4.3) y ADS haga: cierre de aportantes (1-dic), control de AiUDA, informe del 30-nov. Regla del corte de aportantes: si no hubo conversaciones de aportante, **no renovar y cambiar el ángulo** (Byron aún no lo decidió; hoy 0 leads con anuncio en el CRM).
4. 🟡 SEGUIMIENTO terminó su cupo con pendientes de limpieza: borrar 3 leads de prueba (tags `ig:prueba-diag-{321,aiuda,byron}-0412`), archivar flujos n8n `nCqDVKBGuKOTitTZ` e `icOvpH9y3DmSRGvF` y la tabla `vQ7Tx1NyCjP4nksY`, **encender `redes_privados_marcas`** (decisión #9 ya aprobada) y **escribir su sección en `docs/handoff/agente-whatsapp.md`** (no la escribió). Reasignar a otra sesión o pedírselo cuando vuelva a tener cupo. (n8n: respaldo primero.)
5. 🟡 Llevar a Byron en un lote (máx. 3): #27 comisión, #8 aportantes, #7 mezcla; las #10 y #11 con recomendación por defecto. Confirmar con Comercial IVA incluido vs sin IVA.
6. 🟡 Pegar token del plan en Railway/GitHub (§4.6) y, cuando haya dinero, recargar las API y pegar las 5 llaves de R2 (postpro).
7. 🟡 Que CONTENIDO decida con Byron: privado de DIAGNÓSTICO de R-VRRZ («Invalid message id», sin sesión de privados) y las 23 vencidas (rec. reprogramadas, nunca en bloque).
8. 🟢 Clips y reels de SpaceX (crédito a ConquerAI, palabra DIAGNOSTICO/ASISTENTE): clipping-yapping rehizo los 10 clips con el motor arreglado (pedido 874ce426) y hay 5 reels en cola; revisar cuando salgan antes de aprobar. Los 7 clips malos de la primera tanda se cancelan al salir la nueva.
9. 🟢 Metas: **$20.000 al 19-feb-2027**; hoy 0 ventas con monto y 0 cobros pagados (plan-estrategico.md, 19-nov; sin dato más nuevo). Revisión de los lunes con Plan estratégico.

### 6. Directorio de sesiones (SendMessage `to` = id) y dónde leer cada cosa
| Sesión | Id | Su HANDOFF |
|---|---|---|
| DIRECTOR EJECUTIVO (esta, se retira) | `local_9f45e1a6-33ad-4dca-860a-4420b839101c` | `direccion-general.md` |
| ADS (madre) / Anuncios AiUDA | `local_d50b4b1f-c8a4-4a9b-8001-de555fe588f4` / `local_966ced0b-ea46-4492-8e4d-3ef52d1d6814` | `anuncios.md`, `anuncios-aiuda.md` |
| CONTENIDO (marketing, fábricas, estudio) | `local_da0fa639-9a92-46b6-9b9f-5e4e8abca8af` | `marketing.md`, `marketing-estrategia-contenido.md` |
| SEGUIMIENTO, AGENTE Y CITAS | `local_cb3e17de-652a-4633-9441-e7de6f18036f` | `agente-whatsapp.md` |
| COMERCIAL 321 | `local_d45bd85f-df33-40d7-b6bc-32f5cce1c321` | `comercial.md` |
| SERVIDORES 321 (Infraestructura) | `local_c86caaf7-ec11-4727-a575-b6a6cd68049f` | `infraestructura.md` |
| Plan estratégico | `local_668f5b4f-1338-4adf-838f-68835c137199` | `plan-estrategico.md` |
| Clipping y yapping | `local_7c89caaa-a285-4b37-8eb6-c9f4164edfe9` | `marketing.md` |
| Palabra clave única / Ebook GUIA | `local_257a6c61-756f-48fc-82b6-e70bd721060e` / `local_44ce0142-51c0-4e8c-a773-27e853c172a8` | `marketing.md` |
| Revisión de redes (4 marcas), Copiloto, Radar, Guardados, lectura de anuncios | rutinas programadas del plan Claude (si se suspende el plan, se apagan; el CRM ya reemplaza al copiloto y la lectura) | — |
- **Cómo mirar el estado vivo:** scripts de solo lectura con la llave de servicio de `C:/dev/crm-321/.env.local` (REST de Supabase): `decision:%` en `estudio_estado`, `estudio_local` (latido del estudio), `ia_uso` (qué motor de IA se usó), `publicaciones_programadas` (cola y errores), `leads` / `academy_leads` / `lead_activities`.
- **Qué pasa si Byron deja de pagar el plan de Claude:** se apagan las sesiones y las rutinas; siguen el CRM, n8n, los agentes (API de pago por uso, hoy Gemini) y el estudio (con tope de la nube US$ 50). Hoy el plan SÍ está conectado a las fábricas, por orden de Byron.
- Tu worktree: `C:\dev\crm-321\.claude\worktrees\direccion-general` (rama `claude/direccion-general`); sube a `main` con `git pull --rebase origin main`.

---

## 2026-11-24 — Dirección retoma: estado vigente y lo que sigue abierto (leído de los HANDOFF de las áreas hasta el 24-nov)
> Esta sesión (cloud) no tiene llave de Supabase: **no leí Dirección → Decisiones en vivo**. Lo de abajo sale solo de los HANDOFF; antes
> de llevarle algo a Byron hay que cruzarlo con esa pantalla. No ejecuto nada; solo ordeno y propongo.

**Cerrado desde la lista del 22-nov (fuente entre paréntesis)**
- #3 y #4 Black Friday: Byron dijo NO a otra cuenta y NO al empuje final por WhatsApp («eso ya murió»). Cierre de pauta BF: $11,32 · 28
  conversaciones · 1 lead calificado · 0 ventas (anuncios.md, comercial.md). Los 2 anuncios de Le Paysage se quedan («Déjalos así»).
- #2 Bolívar Sánchez: «para después» (comercial.md).
- #13 parcial: papeles de /cargotectura aprobados; **falta el monto de la comisión de aliados** (propuesta: 3 % del contrato firmado,
  sin IVA, en dos mitades; alternativa $1.000 fijo) (comercial.md).
- #14 CRM IA Básico: $3.500 + $150/mes, ya en el catálogo (comercial.md).
- #22 Supabase a Free: Byron dijo No; el plan se queda (infraestructura.md).
- Decisiones 24 y 26: Sí. **Aportantes en pauta desde el 24-nov** ($2/día, tope $14, corte 1-dic, anuncios PROYECTO y SOCIO, mensaje
  POTENCIAL) y **AiUDA R-ZV8U programada 1 a 8-dic** ($3/día, DIAGNOSTICO) (anuncios.md).
- Matriz de palabras: RETORNO, RENTA, PRESUPUESTO y PREGUNTAS ya activas con página 200 (marketing.md, 23-nov).

**Sigue abierto (en orden de urgencia)**
1. **Pagar Meta y «Ya pagué: reanudar»:** la última cifra es 99–102 seguimientos retenidos (22-nov); no vi nota de que se pagara.
2. **Riesgo 28-nov 00:00:** la tarea `apagar-black-friday-cargotectura` choca con «Déjalos así». Si no se paga el saldo, Meta la rechaza y
   no pasa nada; si se paga antes, los anuncios vuelven a gastar en una oferta vencida. Recomiendo: dejarla correr y que nadie pague
   el saldo sin avisar a ADS.
3. **Reinicio manual del estudio, una sola vez** (`git pull` en `C:\dev\postpro-321` y reabrir la ventana); después, con el botón del CRM
   (infraestructura.md, 24-nov).
4. **TikTok:** cuenta en zernio.com, `ZERNIO_API_KEY` en Vercel y el TikTok de cada marca en Marcas (infraestructura.md).
5. **Google AI Studio** (facturación, voz, imágenes): sin respuesta registrada (agente-whatsapp.md).
6. **Aportantes:** confirmar a qué WhatsApp abre el anuncio (ADS no lo pudo verificar) con la primera conversación.
7. Siguen sin respuesta: #5 ofertas nuevas de la matriz, #7 mezcla de intenciones, #8 privado/OBRA AP2-11B/frase del fideicomiso, #9 agente
   de privados AiUDA y Byron, #10 reel AUDIOS, #11 informe de las 6 rutinas, #15–#21 (sin apuro).

**Fechas que dirección vigila**
- **1-dic:** corte de aportantes (si 0 conversaciones de aportante en 7 días, se apaga y se cambia el ángulo) y arranque de AiUDA R-ZV8U.
- **30-nov:** informe de ADS por anuncio (gasto, conversaciones, leads con `anuncio_id`, $ cobrados) y primer corte de 7 días de Plan
  estratégico. **Meta de Byron: $20.000 al 19-feb-2027; hoy 0 ventas con monto y 0 cobros pagados** (plan-estrategico.md, 19-nov;
  sin dato más nuevo).

**Lo que haré a continuación:** cruzar esta lista con Dirección → Decisiones cuando haya llave, y pedir a ADS y a Plan estratégico los
informes de 30-nov.

---

## 2026-11-26 — Token de Meta arreglado; fábrica en pausa por falta de saldo
- 25-nov: Meta invalidó el token de publicar (sesión de Byron). Byron puso un token de usuario del sistema; las 6 piezas en rojo se publicaron.
- Byron: el plan Claude Max de la PC está suspendido por pago y las APIs sin saldo → **«no recargar aún»**. Dirección apagó el motor de
  contenido en n8n (respaldo guardado). Lo ya generado se sigue publicando.
- Pendiente para cuando haya dinero: recargar, pegar las 5 llaves de R2 en Railway (postpro), reprogramar 29 reels y reactivar el motor
  (detalle en `infraestructura.md` 26-nov).

---

## 2026-11-25 — /aportantes publicada; Byron: «sí a todo»
- Landing https://crm.321archlab.com/aportantes publicada (sesión «Webs y landings», `main` 9673702).
- Decisiones de Byron: riesgo municipal solo se anota y el lote califica; umbral ≥ 2 pisos; voz de los videos aprobada; la frase
  «tú no pones el dinero de la construcción» la revisa su abogado antes de pautar a la landing; creativos de aportantes a 200 m² (orden a
  ADS, sin tocar la prueba al 1-dic); videos a R2/Storage + `NEXT_PUBLIC_APORTANTES_VIDEOS_URL` (orden a Infraestructura).
- Tarea del 28-nov que apaga Black Friday: dentro del «sí a todo» → **se deja correr**.
- Falta: prueba real del registro (Byron llena la landing con «Prueba…»; Webs y landings verifica y borra).

---

## 2026-11-24 (2) — Respuestas de Byron a la lista de dirección
1. Pagar Meta y reanudar: **No** (los seguimientos siguen retenidos; Byron no paga hoy).
2. Comisión de aliados: **3 % del contrato firmado, IVA incluido** (el cálculo es sobre el total con IVA). Comercial ajusta la propuesta
   y el mensaje a los aliados sigue sin salir hasta que Byron lo apruebe.
3. Tarea del 28-nov que apaga Black Friday: Byron pidió que se la explique; sin decisión todavía.
4. Estudio: Byron cerró la ventana del estudio en la PC y no sabe volver a abrirlo; se le dan los pasos.
5. TikTok: lo hace Byron (cuenta en Zernio, llave en Vercel, TikTok en Marcas).
6. Google AI Studio: **Sí** (facturación, voz Flash-Lite, imágenes nano-banana-2.1).

---

## 2026-11-22 (4) — Lista única de pendientes de Byron (juntada por dirección; regla 12)
Cada sesión dejó su detalle en «Para dirección» de su HANDOFF. Aquí va todo junto, en orden de urgencia, con la recomendación de
dirección. Byron contesta por número.

**🔴 Hoy**
1. **Pagar Meta y pulsar «Ya pagué: reanudar».** La pausa retiene 102 seguimientos de 321, más 13 que salen el lunes 23
   (agente-whatsapp.md). Comercial anota una deuda de $18,03 en Meta 321. Corrección: OpenAI no era la causa, porque `ia_uso` no tiene
   ninguna llamada a OpenAI entre el 20 y el 22-nov.
2. **Llamar a Bolívar Sánchez (US$ 200.000) el lunes 23.** Su seguimiento de las 09:46 no sale mientras dure la pausa.
3. **Anuncios de Black Friday**, que cierra el 27-nov a las 23:59:
   - Opción recomendada: la cuenta «321 Arquitectura» 6202275859821282. Opción alternativa: pagar el saldo de Le Paysage.
   - ADS arma TACHADO, RELOJ y el carrusel de migrantes en pausa, a $5/día y como máximo $25.
   - Hace falta un segundo «dale» para encenderlos (anuncios.md).
4. **Black Friday desde el WhatsApp de Byron:**
   - Escribir a la lista diaria de 66 leads. Prioridad: Mafer, Cesar, The Endless Summer y Meneses-Braz.
   - Poner el enlace de reserva en la bio y en la firma.
   - Decidir si hay videollamada grupal el 25 o el 26 (comercial.md).

**🟡 Decisiones**
5. **«Dale» a las ofertas nuevas de la matriz:** CASA, PRECIO, LANZAMIENTO + las 7 listas de Byron, PREGUNTAS, GUIA, RETORNO, RENTA y
   PRESUPUESTO. Las 4 últimas las entrega una persona por WhatsApp hasta que haya página.
6. **Pegar sql/116** (líneas, pesos y mezcla). También siguen pendientes 112, 113 y 114 (verificar cuáles faltan).
7. **Mezcla de intenciones** de Plan estratégico (38368a66).
8. **Aportantes:**
   - «Dale» al privado de los 4 reels del 16-nov.
   - Reel OBRA AP2-11B.
   - Confirmar la frase del fideicomiso (anuncios.md).
9. **Agente completo de privados en AiUDA y Byron.** Recomendado: sí (marketing.md, redes-sarcasmo).
10. **Reel AUDIOS R-7PEH.** Recomendado: rehacerlo con una oferta de la matriz.
11. **Las 6 rutinas programadas cierran con informe y escriben a dirección.** Recomendado: sí (infraestructura.md, 124071f7).
12. **Google AI Studio:**
    - Activar la facturación.
    - Voz Flash-Lite, a ~$0,009/min.
    - Imágenes con nano-banana-2.1, a $0,0336 por imagen (agente-whatsapp.md).
13. **Comisión de aliados** por contrato firmado. También revisar la lista de papeles en /cargotectura.
14. **Precio del CRM IA Básico:** el catálogo dice $3.500 + $250 y el plan decía $150.

**🟢 Sin apuro**
15. **Supabase de VIP Laundry y de Creator** no resuelven: hay que ver si se pausaron o se borraron. Después:
    - «Dale» al panel de VIP.
    - Token de Meta de VIP.
    - Revisión del abogado de la cláusula de Creator.
16. **Instagram, a mano:**
    - Iniciar sesión una vez por cuenta en la PC del estudio (infraestructura.md).
    - Borrar «autorizadas» en Hawkay.
    - Glamping sin «@».
    - Historias con enlace.
17. **Ver con su sesión** Biblioteca → Referencias, «Crear estilo» y Marca. La marca de trading la crea él (marketing.md §0.54).
18. **WhatsApp de AiUDA:** pago 131042 y nombre visible. Siguen pendientes Stripe y la llave de Zernio.
19. **Clipping:** video largo propio cuando pueda. Recomendado: no rehacer SpaceX.
20. **Kit:** cobro en la página de Byron, palabra FABRICA, nombre «Kit Reels Inmo IA». Recomendado: dejarlo así.
21. **Opcional:** bajar el tope de la nube (US$ 50).

Faltan los informes de Plan estratégico, Historias y Black Friday (bf-redes).

---

## 2026-11-22 (3) — Órdenes: «Líneas y ofertas», la matriz única de la fábrica, y palabras clave sin cruces

**Byron:** «necesito esas tablas/matrices de lo que establecemos como líneas y contenido en mi sistema. La idea es que desde ahí pueda
mandar a generar contenido… no quiero que sea una herramienta extra, quiero que sea utilidad para toda la fábrica de contenido, y que
pueda editar para agregar o eliminar líneas, ofertas, etc., y con eso trabaja la fábrica. Asegúrate de que las palabras clave no se
crucen; si tienes palabras clave ya usadas que deberían establecerse desde hoy, debes borrar las viejas y vamos bien coherentes palabras
clave → pieza → recurso/regalo». Y: «necesito hablar solo contigo» (regla 12 nueva en `CLAUDE.md`).

### Lo que encontré (2026-11-22, lectura de la base)
- **Hoy hay tres lugares para las palabras, y se contradicen (rompe la regla E):**
  1. `marketing_recursos` (SQL 114, Marketing → Recursos): 20 recursos con palabra única, regalo, mensaje privado, preguntas y producto.
     **Los 20 siguen en «propuesta»: ninguno está activo.**
  2. La ficha de cada marca, `contenido.produccion.lineas_negocio[].palabras`: las líneas del 22-nov (c78fc82f).
  3. La ficha de cada marca, `contenido.produccion.palabras_clave`: la lista vieja (321: CASA, SUITE, TERRENO; Byron: KIT, SISTEMA;
     AiUDA: KIT, SISTEMA).
- **Cruces:**
  - **SOCIO** está en 321 (inversionistas) y en Byron (socios). También es palabra vieja del recurso INVERSIONISTAS.
  - **SISTEMA** está en Byron y en AiUDA, que comparten número de WhatsApp.
  - **KIT** está en Byron y en AiUDA. En la cola hay 19 piezas de Byron con KIT, aunque el kit no es línea de Byron.
  - **OBRA** es de 321 (construcción) y de Byron (recurso «arrancar la obra»).
  - **TERRENO** es de cargotectura en la ficha y de aportantes en Recursos.
  - **DIAGNOSTICO** es palabra principal de AiUDA y a la vez palabra vieja de SISTEMA.
  - **IDEAS** (línea de Byron) y **LANZAMIENTO** (recurso con página) son el mismo regalo con dos palabras.
- **Palabras improvisadas:** desde el 1-nov se publicaron más de 200 palabras distintas, casi todas usadas una vez. Ejemplos: SIFÓN,
  CANGREJERA, NIEVE, ESPÍA.
  - **En la cola de 321** hay 12 piezas con palabras sueltas, como CABAÑA, MARGEN, HUMEDAD y SUEGRA.
  - **En la cola de AiUDA hay 30 piezas con KIT**, por encima del tope del 40 %.
- **Lo publicado no se rompe al limpiar:** la respuesta a comentarios contesta con el privado de cada pieza
  (`/api/meta/palabra-clave`), así que las piezas viejas siguen respondiendo lo suyo.

### La matriz propuesta (se carga como PROPUESTA; Byron la edita y la aprueba en la pantalla)
Regla: **una palabra = un regalo = una línea = una marca.** Ninguna palabra se repite entre las tres marcas, ni como principal ni como
palabra vieja. Cada palabra vieja apunta a una sola palabra nueva.

**321** (WhatsApp 593963970078) · 20 piezas al día

| Línea | Peso | A quién | Regalo (lo que se entrega) | Palabra | Palabras viejas que apuntan aquí | Termina en | Estado |
|---|---|---|---|---|---|---|---|
| Cargotectura de lujo | 30 % | Dueños de terreno, ecuatorianos afuera, playa | a) Ebook «Construye tu casa con contenedores en Ecuador» | **CASA** | ECUADOR, CONTENEDOR | Reserva de cargotectura | Ebook existe |
| | | | b) Qué casa te cabe en tu terreno y cuánto cuesta | **PRECIO** | TERRENO, AIRBNB, SUITE, GLAMPING, PLANOS, PLANO | Cotización y reserva | Falta tu «dale» al privado (era el de PLANOS) |
| Aportantes de terreno | 20 % | Dueños de terreno parado en Quito y valles | Revisión de qué se construye en tu terreno y cómo te pagan si te asocias (videollamada de 20 min) | **POTENCIAL** | APORTE, LOTE, PREDIO, PARADO | Aporte a un proyecto de 321 | Activa |
| Inversionistas | 15 % | Gente con capital | Números de un proyecto real: cabaña Airbnb en Olón, 14,85 % y 16,09 % al año, con fuentes (Plan estratégico, bc343ba9) | **RETORNO** (antes SOCIO, que chocaba con Byron) | INVERSIÓN, LIQUIDEZ | Inversión en proyecto de 321 | Falta tu «dale» al privado |
| Captación | 15 % | Quien vende o arrienda | Estimación de valor gratis | **VALOR** | — | Venta o arriendo con exclusiva | Activa |
| Administración y Airbnb | 10 % | Depto vacío o mal arrendado | Cuánto facturaría en Airbnb, con datos públicos y fuente | **RENTA** | ARRIENDO, OCUPACIÓN, ANFITRIÓN | Administración (30 %) | Falta tu «dale». **Sin dato de Quito y valles**: solo zonas con fuente |
| Construcción y servicios | 10 % | Va a construir o remodelar | Qué revisar antes de construir → presupuesto en 72 h | **PRESUPUESTO** (antes OBRA, que chocaba con Byron) | REMODELA | Construcción, diseño, crédito acompañado | Falta tu «dale» |

**Byron** (WhatsApp 593985663057, el mismo de AiUDA) · 11 al día

| Línea | Peso | A quién | Regalo | Palabra | Palabras viejas | Termina en | Estado |
|---|---|---|---|---|---|---|---|
| Sistemas IA para constructoras e inmobiliarias | 40 % | Dueños de constructora o inmobiliaria | Diagnóstico del área comercial (página /byroncujano/regalo-diagnostico, responde 200) | **SISTEMA** | SINEXCEL, SEGUIMIENTO | CRM IA · Básico ($3.500 + $250 en el catálogo; el plan decía $150: hay que corregir uno de los dos) | Página existe |
| Desarrollo inmobiliario | 35 % | Quien desarrolla o quiere empezar | Plan de lanzamiento en 30 días + 30 ideas de contenido | **LANZAMIENTO** | IDEAS, PREVENTA | Mentoría de 90 días o factibilidad | Página existe |
| | | | Estudio de mercado: 20 prompts | **MERCADO** | — | Ídem | Página existe |
| | | | Lo que pide el banco para el crédito puente | **CREDITO** | PUENTE | Ídem | Página existe |
| | | | Lista de control del anteproyecto | **ANTEPROYECTO** | CROQUIS, CABIDA | Ídem | Página existe |
| | | | Lista para arrancar la obra | **OBRA** | ARRANQUE | Ídem | Página existe |
| | | | Lista de entrega y cierre | **ENTREGA** | — | Ídem | Página existe |
| | | | Guion de llamada para la preventa | **PROYECTO** | GUION | Proyecto con 321 | Página existe |
| | | | Guion para presentar tu proyecto a inversionistas | **INVERSIONISTAS** | INVERSIONISTA | Mentoría | Página existe |
| Socios de proyecto | 25 % | Inversionistas que buscan desarrollador | Las preguntas antes de poner tu dinero con un desarrollador | **PREGUNTAS** | FIDEICOMISO | Proyecto de 321 | **Falta la página** |
Byron deja de usar **KIT** (es de AiUDA) y **SOCIO** (retirada: era ambigua entre marcas).

**AiUDA** (WhatsApp 593985663057) · 14 al día

| Línea | Peso | A quién | Regalo | Palabra | Palabras viejas | Termina en | Estado |
|---|---|---|---|---|---|---|---|
| Kit de reels | 35 % | Corredores inmobiliarios | 1 plantilla de reel gratis | **KIT** | REELS, VERTICAL | Kit de $25 | Activa |
| Sistemas IA a medida | 30 % | Dueños de negocio (no inmobiliario) | Diagnóstico gratis | **DIAGNOSTICO** | IAGENTE | iAgente o CRM | Activa. Hoy usa la página de diagnóstico de Byron |
| Academy | 20 % | Nivel básico de IA | Curso gratis «Tu primer asistente de WhatsApp» | **ASISTENTE** | AGENTE, WHATSAPP | Taller de Prompting | Curso existe |
| | | | Curso gratis «Fichas que venden» | **FICHAS** | VITRINA, PRODUCTO, DETALLE | Ídem | Curso existe |
| | | | Curso gratis «Responde a las 2 a. m.» | **MADRUGADA** | 2AM | Ídem | Curso existe |
| | | | Curso gratis «Ordena tus clientes sin Excel» | **CLIENTES** | CUADERNO | Ídem | Curso existe |
| | | | Taller de Prompting (pagado) | **PROMPTING** | TECLADO, DATOS, PROMPT | — | Curso existe |
| Ebooks | 15 % | Aprenden solos | Ebook «Tu negocio con IA en 7 días» | **GUIA** | EBOOK | Ebook pagado | **Falta el enlace de entrega** |
AiUDA deja de usar **SISTEMA**, que pasa a ser solo de Byron.

**Mezcla de intenciones por cuenta.** Es la propuesta de Plan estratégico (38368a66), todavía sin el «dale» de Byron, y va en la misma
pantalla:

| Cuenta | Captar | Guardar | Conversar | Compartir | Seguir |
|---|---|---|---|---|---|
| 321 | 25 % | 35 % | 25 % | 10 % | 5 % |
| Byron | 35 % | 15 % | 20 % | 5 % | 25 % |
| AiUDA | 45 % | 20 % | 20 % | 5 % | 10 % |

### ORDEN 1 → «Palabra clave única» (`local_257a6c61`, dueña de Marketing → Recursos)
Convierte **Marketing → Recursos** en **«Líneas y ofertas»**: la matriz única de la fábrica. Es la misma pantalla, mejorada, no una
herramienta nueva.
1. **Un solo lugar.**
   - Cada marca tiene sus líneas: nombre, público, peso %, encuesta de historias, estado.
   - Cada línea tiene sus ofertas, que son las filas de `marketing_recursos` con su `linea`: palabra, regalo o entregable, privado,
     preguntas, producto del catálogo que vende al final y estado.
   - Cada marca tiene su mezcla de intenciones.
   - Las líneas dejan de guardar palabras propias. `produccion.palabras_clave` y `lineas_negocio[].palabras` se retiran **después** de
     que la fábrica lea de aquí (orden 2), para no dejarla ciega.
   - Si hace falta migración: `node scripts/nuevo-sql.mjs`, y Byron la pega.
2. **Se edita desde el CRM:** agregar, editar, archivar o borrar líneas y ofertas, cambiar pesos y mezcla.
   - El sistema **no deja guardar una palabra que ya exista** en otra oferta de cualquier marca, ni como principal ni como palabra vieja.
   - Avisa si los pesos de una marca no suman 100 % o si una línea pasa del 40 %.
3. **Botón «Generar» en cada línea y en cada oferta:** elige cuántas piezas (reel, carrusel, historia) y la cuenta, y las manda a la
   fábrica con su línea y su oferta. Las piezas llegan a «por aprobar» como siempre. Usa el mismo camino de encargos de la producción
   continua; no se arma una fábrica aparte.
4. **Una sola aprobación:**
   - Byron aprueba cada oferta (palabra, privado y preguntas) desde ahí. Una oferta sin aprobar no pide palabra en ninguna pieza.
   - Carga la matriz de arriba como **propuesta**: crea las ofertas que faltan (POTENCIAL, RETORNO, VALOR, RENTA, PRESUPUESTO, PRECIO,
     KIT, DIAGNOSTICO, PREGUNTAS) y reasigna las palabras viejas según las tablas.
   - Las líneas y ofertas que ya estaban activas en la producción (POTENCIAL, VALOR, KIT, DIAGNOSTICO, ASISTENTE, SISTEMA) quedan
     activas tal como funcionan hoy.
5. **Resultados al lado de cada línea y oferta:** piezas publicadas, alcance, comentarios con palabra, conversaciones, citas y ventas,
   leídos de la atribución. Lleva su bloque `<Lecturas>` (qué línea subir o bajar el lunes) y `<Ayuda>` en cada término.
6. Prueba con datos reales, tsc, build, sube a `main` y anota en tu HANDOFF.
7. Avísame cuando esté la función de lectura, por ejemplo `lineasYOfertas(db, marcaId)`, para soltar la orden 2.

### ORDEN 2 → CONTENIDO (`local_da0fa639`), cuando la orden 1 avise
1. Producción continua, historias, fábrica y los paneles de reels y carruseles leen líneas, ofertas, pesos y mezcla **solo** de
   «Líneas y ofertas». Al crear una pieza a mano se elige línea y oferta; no se escribe una palabra libre. Después se retiran
   `palabras_clave` y `lineas_negocio[].palabras` de las fichas.
2. **Limpieza de la cola** (todo lo no publicado):
   - Si la pieza todavía no se genera, pásala a la palabra de su línea según la matriz, o déjala sin palabra si su oferta no está
     aprobada.
   - Si la pieza ya está hecha y su palabra no está en la matriz (por ejemplo las 19 de Byron con KIT, CABAÑA o MARGEN), corrige el texto
     si la palabra solo va en el texto. Si va dentro del video, rehazla o cancélala con motivo y súmalas en tu informe.
   - Respaldo antes y en lote (regla H).
3. KIT en AiUDA baja al tope del 40 %.
4. Ninguna pieza nueva pide una palabra fuera de la matriz. Agrega un control fijo en el camino, con prueba.

### ORDEN 3 → Atribución (`local_b5207b78`)
El tablero y la tabla por intención cortan también por **oferta** (palabra), no solo por línea. Le entrega a la orden 1 la función de
resultados por línea y oferta.

### Regla nueva para todas las sesiones (`CLAUDE.md`, punto 12)
Nadie le pregunta a Byron. Las preguntas van a la sección «Para dirección» del HANDOFF propio y en un mensaje a DIRECTOR EJECUTIVO
(`local_9f45e1a6`). Dirección junta todo y se lo lleva a Byron.

---

## 2026-11-22 (2) — Decisión de Byron: ofertas por LÍNEA de negocio (aprobadas: «Sí, ordénalas»)

Reemplaza el punto E de la sección siguiente. Byron corrigió: «321 es desarrollo inmobiliario en Quito y valles y cargotectura de lujo.
además tenemos un montón de servicios… necesito aportantes de terreno, inversionistas, captar propiedades. y así todas las marcas».
**Regla:** cada marca tiene una oferta de captación por línea; la cartera rota las líneas en la semana; ninguna línea pasa del 40 % del
día; los indicadores se leen también por línea y la que da conversaciones gana espacio.

**321**
| Línea | Público | Regalo / oferta | Palabra |
|---|---|---|---|
| Aportantes de terreno | dueños de terreno parado en Quito y valles | revisión gratis: qué se puede construir y cómo ganaría asociándose (formato «formas en que te pagan tu terreno», ref. @felipefurze CANJE) | POTENCIAL (existe) |
| Inversionistas | capital que busca rendimiento | números de un proyecto real: costo, venta, plazo, retorno (flipping, Split, Airbnb) — **regalo por crear, solo con cifras del catálogo y fuente** | SOCIO (nueva en 321) |
| Captación de propiedades | quien vende o arrienda | estimación de valor gratis → corretaje con exclusiva (gancho «¿más de 3 meses sin vender?», ref. @growinginmobiliario) | VALOR (existe) |
| Administración / Airbnb | dueño de depa vacío o mal arrendado | cuánto facturaría en Airbnb (AirROI, con fuente) → administración | RENTA (nueva) |
| Cargotectura de lujo | dueño de terreno, ecuatoriano afuera, inversionista de playa | precio de tu casa de lujo en tu terreno | TERRENO / ECUADOR / AIRBNB (existen) |
| Construcción y servicios | quien va a construir o remodelar | lista de qué revisar antes de construir → presupuesto 72 h, diseño, crédito acompañado | OBRA (nueva en ficha 321) |

**Byron**
| Línea | Público | Regalo / oferta | Palabra |
|---|---|---|---|
| Sistemas IA para constructoras e inmobiliarias | dueños de constructora/inmobiliaria | te muestro por dentro el sistema de mi constructora → diagnóstico → sistema | SISTEMA (existe) |
| Desarrollo inmobiliario | quien quiere empezar o crecer como desarrollador | 30 ideas + plan de lanzamiento de preventa (regalo-lanzamiento) → mentoría 90 días / factibilidad | IDEAS (existe) |
| Socios de proyecto | inversionistas que buscan desarrollador | preguntas antes de poner tu dinero con un desarrollador (regalo-inversionistas) | SOCIO / PREGUNTAS (existen) |

**AiUDA**
| Línea | Público | Regalo / oferta | Palabra |
|---|---|---|---|
| Sistemas IA a medida | dueños de negocio | diagnóstico gratis → iAgente / CRM | DIAGNOSTICO (existe) |
| Academy | nivel básico | curso gratis «Tu primer asistente de WhatsApp con IA» → Taller de Prompting | ASISTENTE (existe) |
| Kit de reels | corredores inmobiliarios | 1 plantilla gratis → kit $25 | KIT (existe) |
| Ebooks | autodidactas | 1 capítulo gratis → ebook | EBOOK (existe) |

**Órdenes:**
- **CONTENIDO:** cargar las líneas en la ficha de cada marca (línea, público, palabra, regalo); rotación semanal por línea dentro de la
  cartera 70/20/10; cada pieza Captar guarda `parametros.linea_negocio`; las historias usan la encuesta de la línea del día. Registrar
  SOCIO, RENTA y OBRA en 321 y escribir el mensaje privado de cada palabra nueva → **mostrar los textos a Byron antes de activarlos**.
  Mientras una palabra no esté aprobada, esa línea sale con intención Guardar/Conversar (sin palabra).
- **Plan estratégico:** peso inicial de cada línea por cuenta con los datos que haya, y el regalo de inversionistas de 321 (números de
  un proyecto con cifras del catálogo y su fuente, nada estimado en silencio) → a Byron para aprobar.
- **Atribución:** agregar «línea de negocio» como corte en el tablero de indicadores y en la tabla por intención.

---

## 2026-11-22 — Decisión de Byron («dale»): orgánico desde cero, cartera de apuestas, reels de prueba, historias, colaboraciones, indicadores

**Byron (textual):** «olvídate de los leads existentes… necesito de aquí para adelante como si empezáramos de cero en leads… quiero reels
de prueba… historias de ley… seguir inventando hasta encontrar el camino definitivo… medimos conversaciones pero no podemos dejar de
medir lo demás, necesitamos indicadores… meter todos los huevos en una sola canasta me parece de novato… dale».

**Fuentes de método** (investigación del 22-nov, enlaces en esta sesión): Trial Reels — Instagram 10-dic-2024; API `trial_params`
(`graduation_strategy` MANUAL | SS_PERFORMANCE, solo `media_type=REELS`) y métrica de salto 3 s en la API — Meta 3-dic-2025; señales
Mosseri ene-2025 (tiempo de visualización, me gusta/alcance, envíos/alcance: envíos pesan más para no seguidores); Collab por API
`collaborators` hasta 3 cuentas (no historias); respuesta privada a comentario: 1 mensaje en 7 días; Hormozi $100M Leads (regalo =
diagnóstico, muestra o un paso). **Aviso:** Instagram limita el alcance de un reel de prueba si detecta contenido ya publicado → no 30
copias; variaciones con arranque distinto hecho aparte.

**Órdenes:**

**A. CONTENIDO — reels de prueba (nuevo):**
1. Verificar elegibilidad de las 3 cuentas (profesional, ≥200 seguidores, recomendable) y que el publicador mande `trial_params`.
2. Toda idea nueva sale primero como reel de prueba en **2–4 variantes de gancho** (primeros 3 s distintos, generados aparte; mismo
   cuerpo permitido solo si el arranque es otro), `graduation_strategy: SS_PERFORMANCE`.
3. A las 24–72 h: ganador = menor salto 3 s + mayor tiempo promedio + envíos/alcance. El ganador pasa a seguidores y se replica (otro
   ambiente, otro gancho del mismo tipo). Registrar cada prueba en `parametros` (grupo de prueba, variante, ganador).
4. **Cartera 70/20/10** por cuenta: 70 % estilos/ofertas que ya rinden, 20 % variaciones de ganadores, 10 % apuestas nuevas
   (formatos, temas, ofertas sin probar). Nada de una sola canasta: ninguna oferta o estilo pasa del 40 % del día.

**B. CONTENIDO (fábrica de historias) — historias de ley, todas las cuentas, todos los días** (estructura de embudo, SME/Beadon):
1. Detrás de escena (obra/contenedor en 321; Byron trabajando con IA; pantalla del kit/curso en AiUDA).
2. Encuesta de calificación (321: «¿Tienes terreno? Sí / Aún no / Busco»; AiUDA: «¿Ya usas IA? Nada / ChatGPT / Más»).
3. Prueba (dato real, obra, mensaje de cliente solo con permiso).
4. Sticker de pregunta con la objeción («¿Qué te frena para construir?»).
5. Llamado con la oferta estrella de la cuenta.
Quien vota o responde = conversación: el agente de redes le escribe ese día por privado mencionando lo que eligió (dentro de las
reglas de Meta). Destacadas ordenadas por etapa (Conócenos, Obras/Resultados, Precios, Preguntas).

**C. Plan estratégico — colaboraciones:** lista de 15 cuentas candidatas por marca (misma audiencia, poca superposición, mejor si son
más grandes; del radar y guardados), con idea de pieza en una línea y el mensaje de invitación. **Las invitaciones las envía Byron o se
envían con su «dale» uno por uno.** El sistema produce la pieza y la publica con `collaborators` cuando el socio acepte.

**D. Atribución — tablero de indicadores por cuenta y día** (además de conversaciones): alcance total y a no seguidores, salto 3 s,
tiempo promedio de visualización, envíos/1.000, guardados/1.000, me gusta/1.000, comentarios, visitas al perfil, seguidores nuevos,
respuestas a historias y votos de encuesta, conversaciones iniciadas, conversaciones con datos (calificadas), citas, ventas y $.
Más una tabla de reels de prueba (grupo, variantes, ganador, si pasó a seguidores). Lectura cada lunes.

**E. Ofertas estrella:** opciones presentadas a Byron el 22-nov; **espera su elección**. No se cambia la oferta de ninguna cuenta hasta
entonces.

**Lo que Byron pidió revisar y no se encontró:** la página de «30 variaciones de un mismo reel para reels de prueba» no está entre los
559 guardados en el CRM; el más cercano es @autopsia.viral (reel DfaIjaDIbaV, «Claude sube reels de prueba, hasta 10 por día»). La
sesión de Instagram no está abierta en Chrome para mirar los guardados nuevos.

---

## 2026-11-21 — Decisión de Byron: ninguna «parte 1» suelta; toda serie sale completa

**Byron (textual):** «quiero que las piezas que salen como parte 1 tengan continuación y final, no puede quedar parte 1 sueltas».

**Sueltas hoy (Supabase, `publicaciones_programadas`, 21-nov):**
- Byron, 11-nov, publicada: «Formas poco obvias de ganar con un terreno, parte 1» — sin parte 2 en 10 días.
- AiUDA, 20-nov, publicada: «Llegó una foto al grupo… seis dedos… Parte 1. Like para la parte 2» — sin parte 2.
- AiUDA, 23-nov, pendiente: «Parte 1 de la ferretería La Tuerca» — sin parte 2 hecha.

**Orden a CONTENIDO:**
1. Una serie se produce completa (parte 1 … final) antes de publicar la parte 1, con las fechas de todas las partes ya en la cola
   (máx. 48 h entre partes). La aprobación de la parte 1 exige que las demás existan y estén aprobables; si se rechaza o cancela una
   parte, la serie entera vuelve a «por aprobar».
2. Cada parte dice en el texto cuál es y dónde está la anterior; la final lo dice («Final»).
3. Las tres sueltas de arriba: hacer su continuación y final y programarlas; la del 23-nov no sale sin sus partes.
4. Intención «Seguir» = solo series completas.

---

## 2026-11-20 (noche) — Decisión de Byron: la palabra clave deja de ser obligatoria; lo obligatorio es la intención

**Byron (textual):** «quiero que sea obligatoria la palabra clave solo si el contenido amerita… una noticia no sé si debería tener
palabra clave, tal vez funcione mejor pedir que comente qué opina, cómo le afecta… palabras clave solo en piezas que regalan o entregan
algo, todo debe tener intención planificada… ¿para qué? ¿cómo? ¿cómo mido?»

**Regla nueva (reemplaza «sin palabra no se aprueba» de 1aabf23c/a59defd9):** ninguna pieza se aprueba sin **intención**. La palabra
clave es una de cinco intenciones, solo para piezas que entregan algo.

| Intención | Para qué | Cómo cierra la pieza | Cómo se mide (`metricas_piezas`, por 1.000 de alcance) |
|---|---|---|---|
| **Captar** | conversación privada → lead → venta | regala/entrega algo concreto + palabra clave («Comenta KIT y te lo mando») | comentarios con palabra, mensajes privados enviados, leads con `pieza_codigo`, cobros |
| **Conversar** | que el algoritmo empuje y la gente se exprese (noticias, opinión, polémica sana) | pregunta abierta: «¿cómo te afecta?», «¿tú qué harías?» | `comentarios` |
| **Guardar** | valor de referencia (plantas, medidas, guías) | «Guárdalo para cuando diseñes tu casa» | `guardados` |
| **Compartir** | alcance nuevo | «Envíaselo a quien está por construir» | `compartidos` |
| **Seguir** | audiencia propia (series, partes) | «Sígueme para la parte 2» | seguidores nuevos de la cuenta el día de la pieza (por cuenta, no por pieza: Instagram no lo da por pieza) |

Cada pieza guarda en `parametros`: intención, cierre usado y la meta (la mediana de su cuenta+tipo+intención). Una pieza sin intención
no se aprueba; una pieza «Captar» sin palabra registrada y sin entregable tampoco. Una pieza que no es «Captar» **no** lleva palabra.

**Revisión:** cada lunes, por cuenta e intención: piezas, mediana de su métrica, mejor y peor. Lo que queda bajo la mediana 2 semanas
seguidas cambia de cierre o de intención; lo que la supera se repite. Se ve en el dashboard (no en la campana).

**Órdenes (2026-11-20 noche):**
- **Plan estratégico:** proponer a Byron la mezcla de intenciones por cuenta (qué % de cada una en 321, Byron y AiUDA) con los datos que
  hay, el cierre tipo de cada estilo (ej. noticias → Conversar; plantas → Guardar o Captar con PLANOS/TERRENO; kit → Captar con KIT) y
  la tabla semanal. Byron decide la mezcla.
- **CONTENIDO:** cambiar la regla de aprobación de «palabra obligatoria» a «intención obligatoria» (palabra solo en Captar), guardar
  intención/cierre en cada pieza y aplicar la mezcla cuando Byron la apruebe. Mientras tanto: noticias cierran con pregunta, sin palabra.
- **Atribución (dashboard):** tabla por intención con la métrica de cada una por 1.000 de alcance.

---

## 2026-11-20 (mediodía) — Estado y decisión: pauta sigue apagada; el orgánico tiene que dar conversaciones

LEER si trabajas en contenido, pauta o agentes.
- **Cifras (Supabase, 20-nov 12:00):** leads reales 29 del 10 al 12-nov (con pauta) → 1 al día o menos desde el 13-nov. Solo 1 lead
  de la semana tiene `pieza_codigo`. Pauta: 8 días parada, $0. Kit $25: 0 ventas. Publicadas hoy al mediodía: 13 (321 7, Byron 3,
  AiUDA 3), 22 pendientes, 1 error. IA últimas 24 h: $1,71 (casi todo pruebas). 48 seguimientos de 321 retenidos por la pausa de Meta.
- **Agentes (19-20 nov):** todo en Claude Haiku por defecto (`modeloClaude()`, `IA_AGENTES_SONNET` vacío); un solo asistente del dueño
  (Super Agente) en los dos números; herramientas de contenido y búsqueda web en Claude; OpenAI solo imágenes, voz y respaldo.
  Kit: «Lo quiero» va directo al pago (bc3519e9). Cobro del kit a nombre de Tresdosuno SAS: Byron lo aprueba (AiUDA es línea de 321).
- **Decisión de Byron:** pagar Meta / prender pauta mínima → «todavía no». El anticipo de AiUDA lo decide él en cada negociación.
- **Orden a Plan estratégico:** cada pieza con una sola acción (palabra clave), embudo diario 18:00 en el dashboard (piezas → comentarios
  con palabra → conversaciones → leads con pieza), y en 7 días el estilo con 0 conversaciones baja de cupo.
- **Pendiente de Byron:** facturación de Google AI Studio y elegir imagen/voz; pago y nombre visible de WhatsApp AiUDA; revocar la llave
  de OpenAI en claro del flujo n8n «Prospector emprendimientum - OpenAI Proxy»; resultado de Triana/Nono ($32.000, sin contacto en el CRM
  desde el 29-oct) y Mafer (desde el 16-nov).


## 2026-11-19 (13) · Plan en dólares aprobado, medidas sobre el contenido y fábrica de clips
- **Plan en dólares de Plan estratégico** (`plan-estrategico.md`, 19-nov tarde): aprobado. Hoy se ordena a CONTENIDO, ADS y
  atribución: palabra clave por destino en toda pieza, contador de palabra clave por pieza, `citas` con pieza, regla anti-repetición,
  embudo de ebooks, contenido «mi constructora funciona con este sistema» y canal de YouTube de videos largos (guiones). **Medida
  inmediata:** los estilos que rinden menos de 0,5× en su cuenta (Infografía, Maqueta en corte, Editorial, piezas sin estilo) dejan
  de producirse; su turno pasa a los que rinden. Las páginas temáticas nuevas quedan en espera (las resuelve Byron).
- **Para Byron, según el cálculo de Plan estratégico:** con el setup cobrado en 24 meses, 4 instalaciones dejan unos $1.183/mes, no
  $14.000. Los $20.000 a febrero salen con una obra de 321 o con un anticipo del 30–50 % en el setup. Además falta la fila «Sistema de
  Gestión IA $3.500 + $150» en `catalogo_aiuda` (el más cercano figura en $12.000 + $650).
- **Sesión nueva «Fábrica de clips y yapping»** (local_7c89caaa…): primero investigación con fuentes, después diseño para dirección,
  después construcción. Debe funcionar sin el plan de Claude.

## 2026-11-19 (16) · Decisiones de Byron: agentes a Claude, 55 publicaciones al día, kit de reels de $25
- **Agentes a la API de Anthropic** (Byron: «dale agentes con la API de $200»): orden a Seguimiento. OpenAI queda de respaldo y el
  agente debe decir que es una IA (Política de Uso del 12-nov-2026). La llave la pone Byron en Vercel si no existe.
- **Volumen:** Byron quiere el del 11-nov (verificado: 53 publicaciones ese día; 37 el 10-nov) todos los días, sin alertas de Meta;
  TikTok por Zernio. Orden a Plan estratégico: unas 55 al día entre las cuentas, cada pieza en todas sus redes, límites oficiales
  vigilados en el dashboard, capacidad del plan Ultra medida y lo que no quepa propuesto con su costo.
- **Kit de reels con IA para inmobiliarias a $25** (como referencia, @proyecto_atom; sin copiar su marca): sesión «kit-reels-inmo»
  (local_a2e4028b…). Diseño primero; Byron elige el formato. La fábrica completa sigue siendo el producto de AiUDA.
- Clipping, yapping y modelo de viralidad: en `main` de los dos repos y encendidos en el estudio; probados con un video simulado de 72 s.
  Falta el video largo real de Byron (`Material 321/Clipping`).

## 2026-11-19 (15) · Informe: volumen, plan de Claude y personajes (fuentes leídas el 19-nov)
**Límites oficiales de publicación por API, por cuenta y por día:**
- Instagram: la página oficial dice 100 y también 50 (se consulta `/<IG_ID>/content_publishing_limit`).
- Reels de páginas de Facebook: 30.
- TikTok: unas 15. Sin auditoría, todo sale privado (`SELF_ONLY`).
- YouTube: `videos.insert` tiene un cupo de 100 al día **por proyecto de Google Cloud**, sumando todos los canales; además hay un límite por canal que no se publica.
Fuentes: developers.facebook.com (content-publishing, reels-publishing), developers.tiktok.com (content-sharing-guidelines),
developers.google.com/youtube/v3 (determine_quota_cost, revision_history).
**Frecuencia:** Buffer (13-ene-2026) mide que publicar más sube el alcance, pero cada vez menos (Instagram: +24 % con 10 o más por semana
frente a 1–2); en YouTube, más volumen no subió la interacción. Meta y YouTube castigan lo «repetitivo o en masa». No hay datos sobre
100 al día.
**Plan de Claude:** `claude -p` y el Agent SDK con la suscripción están permitidos para uso individual ordinario
(support.claude.com/en/articles/15036540). Para productos o servicios a terceros (un agente que atiende prospectos) hay que usar llave de
API con los Términos Comerciales (code.claude.com/docs/en/legal-and-compliance). Ultra incluye **US$ 200 al mes de créditos de API**
(support.claude.com/en/articles/17154008). La Política de Uso exige que un chatbot diga que es una IA al inicio de cada conversación
(anthropic.com/legal/aup).
**Personajes:** no hay datos comparables de qué estilo rinde más. El estilo no se protege por separado, pero los personajes sí
(Disney/Universal/Fox contra Midjourney, 11-jun-2025): un trazo y unos personajes tipo Simpson son una copia reconocible, de riesgo alto.
**Propuestas a Byron:** en el chat del 19-nov (volumen por fases con distribución en 4 redes; agentes a la API de Anthropic con los
créditos de Ultra y OpenAI de respaldo; personajes con estilo propio en 3D de cine, probando 3 variantes).

## 2026-11-19 (14) · Ronda de Byron: palabra única, referentes, marcas nuevas, fábrica 24/7, personajes, plan de Claude primero
**Byron decide; dirección propone y ejecuta lo que él ordena.** (Byron: «recuerda que tú no tomas decisiones, yo lo hago».)
- **Palabra clave única por recurso** (orden): hoy hay 280 palabras en 464 piezas y el 81 % solo entrega «conversación por WhatsApp».
  Sesión «palabra-unica» (local_257a6c61…): catálogo de recursos con una palabra, que las fábricas solo eligen; informe de regalos.
- **Referente → cuentas, panel profundo para crear estilos y alta de marcas sin código** (orden; viene una marca de trading): sesión
  «referentes-y-marcas» (local_4d045fc3…).
- **Guardados:** se leyeron 39 nuevos de @soybyroncujano el 19-nov (la sesión del navegador integrado se había cerrado el 18-nov). La
  clasificación automática no corrió porque usa OpenAI.
- **Pendiente de investigación (subagente):** límites oficiales de publicación por API (IG, FB, TikTok, YouTube) para «100 piezas por
  cuenta al día», términos de uso de los planes de Claude en modo automático y estilo de personajes (tipo Pixar o tipo sitcom) con el
  riesgo de propiedad intelectual. Cuando llegue, va a Byron como propuesta.
- **Reels hechos con IA para inmobiliarias (AiUDA y Byron):** idea de Byron; la fila FABRICA_REELS ($2.200 + $390) ya existe en
  `catalogo_aiuda`. Se propone después de la investigación.

## Pendientes de Byron (lista viva; se quita la línea cuando se resuelve)
- **Páginas para monetizar (TikTok, IG, FB, YT):** Byron: «el tema de las páginas lo resuelvo y te aviso» (19-nov). Mientras tanto, nadie
  abre cuentas. Insumo: §«2026-11-19 (11)».
- **OpenAI sin crédito:** Byron: «espera». Los agentes de WhatsApp e Instagram no contestan desde el 16-nov.
- **Meta (Le Paysage) sin pagar:** «más adelante». Pauta y plantillas de WhatsApp detenidas; el seguimiento está en pausa sin perder su lugar.
- **SQL 111** (`sql/111_rutinas_informes.sql`): pegar en Supabase y revisar los dashboards; después, permiso para apagar las tareas de
  Claude que ya tienen reemplazo.
- **Reconectar el conector de n8n.**
- **Confiar en el repositorio `postpro-321`** en Claude Desktop para abrir la sesión «estudio sin plan de Claude».
- Texto de cobro de VIP Laundry: lo envía Byron.
- **Bases de Supabase caídas: Creator (`fpzbzjfmemxkgiapxlnh`; las propuestas `/p/…` dan 500) y VIP Laundry (`cvdlslltevwxprdktmfu`).**
  Byron: «más tarde» (19-nov). Al reactivarlas: comprobar en producción la cláusula de Creator (c596c6f, c607440); decidir si VIP sigue
  suspendido y, si se paga, fusionar `claude/panel-retorno-vip` (2dc3a28), aplicar la migración 0032 y publicar.

## 2026-11-19 (12) · Byron: «dale. todo se debe dejar hecho, nada para el 3 de diciembre ni ninguna otra fecha»
- Pauta mínima: **$150/mes confirmado** (fila `PAUTA_MINIMA` en `catalogo_aiuda`, hecho por COMERCIAL, 995110fb).
- Sesiones nuevas, ahora: cláusula de pauta mínima en Creator (`bcujano/creator`) · panel de retorno del cliente en VIP Laundry
  (`bcujano/laundry-vip`) · excepciones en el estudio local (`bcujano/postpro-321`, Biblioteca primero), sin esperar al 28-nov y sin
  chocar con los renders (regla 7).
- D4 cambia de «congelamiento hasta el 3-dic» a «solo lo que vende, y ya» (índice `HANDOFF.md`).
- Ojo: `C:\dev\laundry-vip` tiene cambios sin confirmar de otra sesión (`src/lib/suspension.ts`, `src/app/suspendido/`,
  `src/proxy.ts`): suspensión del servicio por falta de pago. No se tocan; la sesión nueva trabaja en su propio worktree.

## 2026-11-19 (11) · Informe: monetizar reels por plataforma (fuentes leídas el 19-nov)
| Plataforma | ¿Desde Ecuador? | Paga (por 1.000 vistas) | Nota |
|---|---|---|---|
| YouTube Partner (Shorts y largos) | **Sí** (lista oficial: support.google.com/youtube/answer/7101720) | Shorts: EE. UU. $0,10–0,33 · México/Brasil $0,04 · largos educativos $15–18 (air.io, nov-2026) | Entrada: 1.000 suscriptores + 10 M de vistas de Shorts en 90 días o 4.000 h. Retención de impuesto de EE. UU. del 30 % sobre lo visto allá (Ecuador sin tratado) |
| Facebook Content Monetization | Solo por invitación (creators.facebook.com, 30-mar-2026) | Reels $0,02–0,20 (fuentes externas) | Se pide desde el panel profesional de la página |
| TikTok Creator Rewards | **No** (EE. UU., Reino Unido, Alemania, Francia, Japón, Corea, Brasil…) | $0,40–1,00 (externas) | Hacerse pasar por residente viola sus términos: cierre y pérdida de lo ganado. Lo legítimo: un socio residente real como titular, con contrato |
| Instagram | No hay programa abierto | Sin dato | Bonos por invitación, centrados en EE. UU. |
**Riesgo para la fábrica:** YouTube (15-jul-2025) y Meta (14-jul-2025) quitan la monetización al canal entero por contenido «repetitivo o en masa»
(«misma situación, mismo final», plantillas con IA). Cada video necesita su historia propia.
**Lectura de dirección:** 1 millón de vistas de Shorts al mes ≈ $40–230. **La monetización por vistas no llega a los $20.000 en 90 días.**
Sirve como ingreso extra de largo plazo y, sobre todo, para llevar audiencia (migrantes en EE. UU., dueños de negocio) a los embudos.
**Recomendación:** (1) un canal de YouTube con videos largos educativos para la audiencia de EE. UU. («construir e invertir en Ecuador
desde EE. UU.», «IA para tu negocio») más los Shorts de la fábrica como entrada, con enlace al embudo; (2) pedir la invitación de Facebook
para las páginas que ya existen ($0); (3) TikTok de pago solo con un socio residente real; (4) regla anti-repetición en la fábrica.

## 2026-11-19 (10) · Decisiones de Byron
- Canales para monetizar: «si tengo que abrir cuentas en otros países lo hago, eso lo investigas tú, la cosa es hacer dólares». La
  investigación la hace dirección general; el informe va en esta sección cuando esté.
- **Pauta mínima aprobada** → orden en `comercial.md`.
- VIP Laundry: tiene contrato de un año firmado y debe cumplirlo → dirección general le prepara a Byron el texto de cobro.
- Tech Montes: pagó el 6-nov por transferencia a 321; vence el 6 de cada mes → orden en `agente-whatsapp.md` (5).
- OpenAI: espera. Los agentes siguen caídos; los leads se atienden a mano desde «Cierre de hoy».
- Excepciones: nada pagado. Decisión de dirección: las dos van al estudio local; primero la Biblioteca de Meta (pública, sin
  sesión, sin riesgo para la cuenta), después los guardados (perfil propio, una vez al día). Después del 28-nov, con la sesión dueña del
  estudio (regla 7).

## 2026-11-19 (9) · Rutinas al sistema: las 5 de la nube están en main
Copiloto (cbd29c99), lectura de anuncios (c6594c32), apagado de BF (7496f96e, 51b67196; en producción), revisión de redes (184f7364;
usa OpenAI: sin crédito no califica «floja/buena») y radar web (8111e5fc, nace apagado). El plan de los lunes ya existía (cron/director +
Marketing → Resultados). La cuenta 321 Arquitectura va en la misma SQL 111. **Byron: pegar la 111 y revisar los dashboards; después,
permiso para apagar las tareas de Claude.** Excepciones (guardados y Biblioteca de Meta): plan para correrlas como último turno del
estudio local (Playwright, $0); el código es de `postpro-321`. Recomendación de dirección: hacerlo con el estudio local, sin pagar
raspadores ni APIs; pasa a la sesión dueña del estudio después del 28-nov para no chocar con Black Friday.

## 2026-11-19 (8) · Confirmado: agentes caídos desde el 16-nov por OpenAI sin crédito
Evidencia de Seguimiento (`agente-whatsapp.md` «2026-11-19 (4)», 6befc27b). La llave de producción da 429 `credit_balance_exhausted`. La
última respuesta del agente de 321 fue el 16-nov a las 10:06 y la del setter de Instagram el 16-nov a las 06:04. Leads sin respuesta:
Cristian (19-nov), Marcelo Macías (17-nov, «Sí, muéstramelo»), Francisco Avilés (17-nov, «Sí, envíalas») y Gustavo Pantoja. AiUDA no
tiene mensajes entrantes desde el 16-nov. Los mensajes privados fijos por palabra clave sí salen. El conector de n8n está invalidado
(Byron lo reconecta).
**Propuesta a Byron (arreglo de algo roto; D4 lo permite):** (1) cargar crédito hoy; (2) un indicador de salud en el dashboard, «Agente
sin IA: N fallos desde…», para que esto nunca vuelva a pasar en silencio; (3) un proveedor de respaldo (Claude) cuando OpenAI falle.

## 2026-11-19 (7) · 🔴 OpenAI sin créditos (aviso de rutinas-al-sistema)
- OpenAI responde 429 «You have no credits remaining» con la llave de `.env.local`. En `ia_uso`, el último gpt-4.1-mini es del 16-nov
  (antes: 2–5 al día). 35 archivos de `src` llaman a OpenAI, entre ellos **el agente** (`lib/agente/turno.ts`) y **la respuesta en redes**
  (`api/meta/responder`). Desde el 16-nov por la tarde, en `lead_activities` no hay ningún «mensaje» (el 14 y el 16 hubo 9 y 12), y solo
  1 lead tiene `ultimo_inbound_at` posterior.
- **Sin confirmar todavía** si la llave de producción (Vercel / n8n) es la misma. Pedido a Seguimiento: verificar en producción, solo
  leyendo, si los agentes de 321 y AiUDA y las respuestas en redes contestan o fallan en silencio, y qué leads quedaron sin respuesta.
- Si se confirma: es lo más urgente del negocio. El plan de «reventar el orgánico» depende de que el agente conteste las palabras
  clave. Lo resuelve Byron con crédito en platform.openai.com → Billing.

## 2026-11-19 (6) · Byron aprueba el plan de contenido con cambios
Textual: «1. OK» (Sistema de Gestión IA como estrella) · «2. sí, pero no quiero dejar de hacer contenido con 321 y debemos agregar más…
páginas de tktk, ig, fb, yt para monetizar» · «3. sí, la unidad de medida son los dólares» · «5. ebooks como entrada a mi funnel de
todas mis marcas, desde gratis hasta pagados… seguidores y leads de alta calidad» · «6. Laundry VIP: el sistema funciona bien; no ponen
pauta, sin pauta no generan dólares y sin dólares no me pagan» · excepciones de Claude: buscar cómo pasarlas al sistema.
**Órdenes:** `plan-estrategico.md` (rehacer el plan en dólares: estrella AiUDA, 321 sube, canales para monetizar, embudo de ebooks;
entrega a dirección antes de ordenar) · `infraestructura.md` (excepciones como trabajos del estudio local).
**Pendiente con Byron:** borrar las 4 tareas vencidas de Claude (no respondió) · propuesta para VIP Laundry (en el chat).

## 2026-11-19 (5) · Ronda 2 de Byron: AiUDA vende, 321 todavía cuesta; meta $20.000
**Byron, textual (resumen fiel):** todo lo automático corre en su sistema, no en Claude (salvo fábrica de reels / estudio local) · el
contenido tiene que traer dólares · **D4 aprobado** («así debería estar basado el plan integral, que me dé dinero») · D6 ok, pero quiere
dinero con contenido (propone ebooks de $3–9 con pauta) · **lo que quiere impulsar de verdad es la venta del sistema de gestión IA**
(AiUDA) · **meta: $20.000** · pagar Meta más adelante, ahora «reventarle a lo orgánico» · «DALE».

**Cartera de AiUDA (Byron):** 6 clientes del sistema; 2 recurrentes de $115 y $295 al mes (el de $115 probablemente no paga más: la
herramienta no le dio resultados) · **Grupo Empresarial Montes / Tech Montes:** setup $3.500 a 24 meses + $150/mes de soporte; el
cliente paga APIs, servidores y anuncios; primer mes cobrado. **321 todavía no genera dólares.**

**Rutinas que hoy corren en Claude (tareas programadas, leídas hoy):** revisión de respuestas en redes (3 veces al día) · radar
(diario) · copiloto diario y semanal · lectura diaria de anuncios · guardados de Instagram (diario, usa el navegador con sesión) ·
plan estratégico de los lunes · apagado de Black Friday (único, 28-nov). Orden: pasarlas al sistema (sesión nueva «Rutinas al
sistema»), y apagar cada tarea de Claude **solo** cuando su reemplazo esté en producción y Byron lo vea en el dashboard.

**Órdenes de hoy:** índice `HANDOFF.md` (D4, automático en el sistema, sin campana, meta) · `agente-whatsapp.md` ronda 2 (pausa sin
perder el lugar, Tech Montes, Nono $32.000, Cierre sin campana, llamadas de reactivación).

**Contenido → dólares (dato, 15-oct → hoy):** 313 piezas en noviembre; **3 leads** con pieza atribuida (palabra clave R-V9RP ×2,
C-DVT4) y 16 de Instagram/Facebook sin anuncio; **0 ventas de ebooks** (`ebook_ventas` vacía); Academy 12 leads, 0 pagos. La fábrica
mide alcance (× mediana), no conversaciones ni dólares. Plan propuesto en el chat del 19-nov: espera el «dale» de Byron.

## 2026-11-19 (4) · D5 en producción · lectura del «Cierre de hoy»
- Seguimiento subió «Cierre de hoy» (Seguimientos; commit 35669eec): 43 leads y $1.155.952 en los 31 que tienen valor.
- **Lectura de dirección (leída en `leads`):** casi todo ese valor viene de **leads de abril y mayo** con presupuesto declarado por el
  cliente y precios anteriores al 1-nov (que ya no valen): casas contenedor para trabajadores $200.000 (13-may, negociación), $119.025
  (27-abr, cotizado), restaurante de 200 m² en Guayllabamba $80.000 (25-abr)… Lo fresco y con cotización real es el glamping
  ($135.314) y Nono ($28.000). **El total no es caja probable**: es una lista para reactivar con llamadas (las plantillas están
  bloqueadas por el pago de Meta) y con la lista de precios nueva.

## 2026-11-19 (3) · Respuesta de Seguimiento y alerta nueva
- D2 listo para el «dale» de Byron (mensaje a Mafer en `agente-whatsapp.md`; siguiente paso jueves 20-nov 10:00). D3 hecho (Nono en
  negociación; su ficha dice $32.000 frente a una propuesta final de $28.000: se corrige con Byron). AIU-2026-0130 (Tech Montes EC):
  esperando que Byron diga si se cobró.
- **D5: visto bueno de dirección para construir** con tres agregados: si WhatsApp está bloqueado, la fila dice «llamar»; el valor sale
  solo de cotizaciones o presupuestos con origen; corregir el monto de Nono.
- 🔴 **Alerta nueva:** desde el 18-nov **WhatsApp rechaza todas las plantillas de 321** («Business eligibility payment issue», 42
  fallidas). El saldo pendiente de Meta ya no frena solo la pauta: **también apagó el seguimiento automático a los leads.** Esto cambia
  D1: pagar el saldo pasa a ser lo más urgente del negocio.

## 2026-11-19 (2) · Respuesta de Byron y órdenes enviadas

**Decisiones:** D1 no por ahora: Le Paysage se paga más adelante; mientras tanto, «Publicitaria 321» (no existe con ese nombre; la
activa y con medio de pago es «321 Arquitectura» `6202275859821282`: ADS confirma con Byron). **D2 sí. D3 sí. D5 sí, pero automático en
el sistema.** D4 y D6: Byron pidió explicación (dada en el chat; esperan respuesta).

**Datos de Byron:** gastos fijos $300/mes · la cabaña de Nono **aún no se firma** (la etapa «cerrado_ganado» está mal) · caja para pauta
$200 · la meta es «dólares para mí»: se arma juntos.

**Órdenes escritas hoy:** `agente-whatsapp.md` (D2 glamping, D3 etapas, D5 «Cierre» automático) y `anuncios.md` (cuenta 321
Arquitectura, BF en pausa, presupuesto $200).

**Cálculo base de la meta (propuesta; la utilidad sale de `docs/46` y de la fórmula de precios de `comercial.md`):**
| Negocio abierto | Precio sin IVA | Utilidad para 321 | Fuente |
|---|---|---|---|
| Glamping Mafer | $117.664 | ≈ $19.600 (costo + 20 %) a ≈ $27.100 (costo + 30 %) | precio × 0,2/1,2 y × 0,3/1,3 |
| Cabaña Nono | $28.000 | ≈ $4.700 (estimado: 20 % de utilidad dentro de la fórmula de obra; falta su presupuesto real) | `comercial.md`, fórmula × 1,12 × 1,20 |
| Un Módulo 60 · 4 suites, Lujo, Sierra | $47.862 | $7.977 | `docs/46` |
Gasto fijo: $300/mes = $900 en 90 días. Una sola obra de cargotectura cubre ~9 a 30 meses de gastos.

## 2026-11-19 · Diagnóstico n.º 1 (LEER antes de proponer o construir algo nuevo)

### Fuente
Supabase `crm-321`, leído hoy (solo lectura): `leads` (256), `cobros`, `cotizaciones`, `academy_inscripciones`, `obras`,
`publicaciones_programadas`, `metricas_piezas`. Más `docs/47-plan-comercial.md`, `handoff/plan-estrategico.md`, `handoff/anuncios.md`,
`handoff/comercial.md`, `handoff/infraestructura.md` y `git log` desde el 20-oct.

### 1. Los números del negocio

| Indicador | Valor | De dónde |
|---|---|---|
| Leads totales / desde el 1-oct | 256 / 58 (oct 14 · nov 44) | `leads` |
| Leads del 10 al 12-nov (pauta BF encendida) | 29 en 3 días | `leads.created_at` |
| Leads del 13 al 19-nov (pauta parada) | 4 en 7 días | `leads.created_at` |
| Leads que llegaron por anuncio (desde oct) | 20 de 58 | `leads.ctwa_clid` |
| Costo por conversación BF, turno 1 | RELOJ $0,26 · TACHADO $0,38 · ESPERAR $0,95 | `handoff/anuncios.md` |
| Ventas con monto registrado en el CRM | **0** (`monto_cerrado` vacío en las 256) | `leads` |
| Etapa «cerrado_ganado» | 2: propuesta AiUDA AIU-2026-0130 ($3.680, 6-nov) y cabaña industrial vía Nono (propuesta final $28.000; cotización COT-20261029-VT1 $23.000) | `leads`, `cotizaciones` |
| Cobros pagados | **0**. Reserva cargotectura $600 pendiente desde el 3-nov | `cobros` |
| Cotización más grande abierta | **COT-20261116-100 · glamping de lujo 6 suites · Santo Domingo · $135.314 con IVA — en BORRADOR, sin enviar desde el 16-nov**; la clienta (lead del 12-nov, caliente, terreno propio, ya opera una cabaña) no tiene seguimiento programado | `cotizaciones`, `leads` |
| Academy | 10 inscripciones, 10 pendientes, 0 pagadas | `academy_inscripciones` |
| Obras terminadas (portafolio) | Le Paysage $488.665 · Vivienda Gómez Pazmiño $172.000 · Bodega Medic House $16.500 | `obras` |
| Contenido publicado en noviembre | 313 piezas (63 inmobiliario, 250 marca personal/AiUDA) | `publicaciones_programadas` |
| Alcance 30 días | cuenta principal 108.261 · las otras dos 5.995 y 3.524 | `metricas_piezas` |
| Leads con pieza orgánica atribuida | 3 (desde el 17-oct) | `plan-estrategico.md` §1 |
| Commits en 30 días | 801 (página personal 44, cargotectura 23, redes 33, precios ~15) | `git log` |
| Sesiones de Claude abiertas | ~40, la mayoría tareas diarias (radar, guardados, respuestas, copiloto, métricas) | lista de sesiones |

### 2. Diagnóstico en cinco frases
1. **321 tiene una fábrica de marketing de primer nivel y no tiene motor de venta.** 313 piezas en noviembre y 108 mil de alcance
   dieron 3 leads atribuidos; la pauta de $3/día dio 29 leads en 3 días. El orgánico construye marca; **la caja la trae la pauta + el cierre.**
2. **El dinero está parado por cosas pequeñas:** saldo de Meta sin pagar (7 días sin pauta en plena semana de Black Friday, que cierra
   el 27-nov), pago fallido de GitHub (la revisión automática en rojo), una cotización de $135 mil en borrador, una reserva de $600
   sin cobrar, y ventas ganadas sin monto en el CRM.
3. **El ticket que mueve la aguja es la obra, no la IA ni los cursos.** Una sola cargotectura de glamping ($117.664 sin IVA, margen
   20–30 % según `docs/46`) vale más que todo lo vendido en AiUDA y Academy este año. AiUDA es caja recurrente pequeña ($3.680 por
   proyecto, $200/mes Fagal): sirve para el flujo, no para el millón.
4. **Se está construyendo más de lo que se vende.** 801 commits en un mes; el precio de la cargotectura cambió ~8 veces en 48 h
   (2 y 3-nov); 37 commits a la página personal, que tiene 0 ventas. Cada hora de sistema nuevo es una hora que no va a cerrar.
5. **Nadie es dueño del cierre.** Hay sesiones para contenido, anuncios, radar, respuestas, precios… pero la sesión «COMERCIAL 321»
   está quieta desde el 16-nov y ninguna mira cada día «qué lead caliente está sin siguiente paso». El último eslabón —Byron en la
   llamada— no tiene a nadie preparándole el terreno.

### 3. Fortalezas reales (lo que nadie más tiene en Quito)
Constructor desde 2015 con obras por $677 mil comprobables · corredor con licencia · presupuesto con APU en 72 h · calculadora pública
que ya generó una cotización de $135 mil sola · costo por conversación de $0,26–0,38 · CRM, agente y seguimiento automáticos ya en vivo.

### 4. Riesgos
- Black Friday termina el 27-nov y la pauta lleva 7 días apagada.
- Plan de Supabase: bajarlo antes del 11-dic (ya cabe en el gratis: `infraestructura.md`).
- Revisión automática en rojo por el pago de GitHub: esconde errores reales de código.
- Dispersión: tres marcas, ~40 sesiones y una sola persona que cierra.

### 5. Decisiones propuestas a Byron (esperan su «dale»; nada se ejecuta antes)
| # | Decisión | Por qué (dato) | Costo |
|---|---|---|---|
| D1 | **Pagar hoy** el saldo de Le Paysage (Meta) y la cuenta de GitHub | 29 leads en 3 días con pauta vs 4 en 7 días sin ella; BF cierra el 27-nov | El saldo pendiente + $5/día ya aprobados |
| D2 | **Enviar esta semana la cotización del glamping ($135.314)** con llamada de Byron y fecha de seguimiento | Lead caliente, terreno propio, la pidió para mostrarle al esposo; 7 días sin contacto | $0 |
| D3 | **Registrar el monto real** de las dos ventas ganadas (cabaña Nono y AiUDA) y si se cobraron | Sin eso no se puede medir caja, margen ni retorno de la pauta | $0 |
| D4 | **Congelar 2 semanas la construcción de sistema nuevo** (página personal, precios, nuevas fábricas): solo se arregla lo roto y lo que ayuda a cerrar o cobrar | 801 commits, 0 cobros | $0 (libera tiempo) |
| D5 | **Crear el puesto «Cierre» (una sesión):** cada mañana, lista de leads calientes/calificados sin siguiente paso, borrador del mensaje para el «dale» de Byron, y registro de montos | Nadie lo hace hoy; 3 calificados + 1 videollamada (Santa Cruz) + glamping + reserva $600 abiertos | $0 |
| D6 | **Foco de 90 días:** cargotectura de lujo y desarrollo (321) como motor de caja grande; AiUDA como caja recurrente; Academy y página personal en pausa comercial | Ticket $20–135 mil vs $60–3.680 | — |

### 6. Lo que falta para fijar la meta «millonaria» (preguntas a Byron)
1. ¿Cuánto cuesta 321 + AiUDA al mes (fijos: personas, herramientas, Railway, Vercel, Supabase, n8n, IA)?
2. ¿La cabaña de Nono se firmó? ¿Por cuánto y cuánto se cobró?
3. ¿Cuánta caja disponible hay para pauta en diciembre?
4. ¿La meta es facturación, utilidad o patrimonio (proyectos propios)? ¿A qué plazo?

### 7. Órdenes
Ver «2026-11-19 (2)» arriba.
