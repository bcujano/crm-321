# 13 · ACADEMY (AiUDA Academy)

> Línea de negocio educativa. **Corre dentro del CRM pero no se mezcla con 321 INMO:** tablas propias
> (`academy_*`), pipeline propio, personas propias, seguimientos propios, usuarios con rol propio y un
> agente de WhatsApp distinto. Se pidió el 2026-10-02; construido el mismo día.
> Etiqueta de git previa: `pre-academy`.

## Cambios 2026-10-08
- Rangos de nivel por curso (`madurez_minima`/`madurez_maxima`, ver `17`). Inscritos a cursos gratis: etapa «Inscrito», cuentan como «lugares gratis» y se anota el «paso siguiente» del banco; evento Meta `CompleteRegistration`. Abandono del diagnóstico por pregunta (actividad `metadata.paso`, panel «Dónde abandonan»). El agente entrega el ebook del curso (`contenido.ebook_entrega`) dentro de la conversación.

## Qué es y qué hace
- **Cursos presenciales de pago** (los temas los agrega Byron): cada curso es un registro que publica su propia landing en
  `academy.321archlab.com/<curso>`. Una plantilla, muchos cursos, **sin código por curso**.
- **Fábrica de cursos** (`/academy/cursos/[id]`): datos (duración, sesiones, cupo, nivel, perfil, quién dicta: AiUDA/321/otro,
  facilitadores, auspiciantes), **etapas de precio con fecha** (preventa/lanzamiento/normal), fechas, **asistente de IA** que propone
  la malla y el contenido (las horas las ajusta el código para que sumen exacto), 4 estilos de landing con vista previa en vivo,
  textos de anuncio y lista de verificación. **Nada sale sin que un admin lo publique.** La vista previa privada es
  `/a/<slug>?vp=<token>` (no guarda inscripciones ni dispara el Pixel).
- **Landing**: titular, precio de la etapa vigente con cuenta regresiva, **wizard de diagnóstico** (contacto primero, 9 preguntas
  después), botón **«Comprar por WhatsApp»** (al agente, con `Ref: ACA-<slug>`) y botón **«Pagar ahora»**.
- **Diagnóstico** (`lib/academy/diagnostico.ts`): cuenta con tabla de puntos, sin IA. Da *uso de IA 0–100*, *encaje con consultoría*
  (perfil + equipo + facturación), temperatura y la brecha principal con ruta. Regla C.
- **Pipeline**: Inscrito → Contactado → Pagó → Asistió → Consultoría → Sistema IA (meta: venderle el sistema operativo IA) | Perdido.
- **Cupo y lista de espera**: al llenarse, la inscripción pasa a lista de espera **sin que la persona lo note** (no recibe link de pago).
- **Certificado PDF** con logo de quien dicta y auspiciantes, código de verificación público (`/verificar/ACA-XXXXXXXX`).
- **Factura**: se emite después; la inscripción ya guarda cédula/RUC, nombre y correo (`academy_inscripciones.facturacion`).

## Economía del curso (2026-10-02)
Pestaña **Economía** del editor (solo administradores; el facilitador y el asesor **no la reciben**, ni en el curso ni en el listado):
aforo, costo del lugar, honorario del speaker, comisión del medio de pago y otros costos (fijos o por alumno). Calcula la proyección con los
alumnos esperados por etapa, el escenario «sala llena», lo realmente vendido, el **punto de equilibrio** y el precio mínimo para cubrir todo
(`lib/academy/economia.ts`; cuentas verificadas a mano). Se guarda en `academy_cursos.contenido.economia` (sin migración).

## Landing (rediseño 2026-10-02)
Un solo diseño con 5 estilos: **Kraft** (igual al flyer: papel, Anton + Caveat, notas adhesivas, foto en polaroid), Tecnológico, Alta conversión,
Editorial y Minimalista. Incluye hero con **foto del speaker**, ticket de precio con cuenta regresiva, barra de datos, logros en bento,
programa en línea de tiempo, sección del speaker (cifras y credenciales editables), escalera de precios («entre antes, paga menos»),
auspiciantes, FAQ, cierre con foto y barra fija en móvil. Referencias de diseño: Magic UI (22k★), shadcn/ui (125k★), HyperUI (12k★),
cruip/tailwind-landing-page-template (4,5k★); se tomaron los patrones (hero con foto, bento, marquee/glow, sticky CTA) sin añadir dependencias.
Fotos: `public/academy/facilitadores/byron-cujano-hero.webp` (900 px) y `-cuadrada.webp`; el original pesa 2,8 MB y no se usa en la web.

## Academy v2 (2026-10-02, tarde) · SQL 044
`sql/044_academy_v2.sql` **ya está aplicado** (2026-10-02). Estado exacto y pendientes: [`HANDOFF.md`](HANDOFF.md).
- **Objetivo de negocio por curso** (`objetivo_negocio` + `meta_negocio`): captar consultorías, levantar fondos, vender, posicionar marca, comunidad, ganar con las entradas
  u otro (`lib/academy/objetivos.ts`). Cambia el prompt del agente, el mensaje de después del curso (`{siguiente_paso}`) y la economía (valor del objetivo =
  alumnos × conversión × valor).
- **Facilitadores y organizaciones** como fuentes reales (`academy_facilitadores`, `academy_organizaciones`; pantalla Academy → Facilitadores). `cursos.facilitador_ids`
  ahora guarda ids de PERFIL (el SQL migra los antiguos); el facilitador con usuario ve sus cursos por `agent_id`. El primero de la lista es el speaker principal.
- **Economía v2** (`lib/academy/economia.ts`): lugar y speaker pueden ser fijo, % de ventas, por alumno, por sesión o por hora; otros costos admiten además % de utilidad
  (socios, regalías). Comisión de la pasarela (privada) y **recargo de tarjeta** (`cursos.recargo_tarjeta_pct`, público): el link de PayPhone cobra precio + recargo
  (`montoLink`), la landing lo anuncia y `inscripciones.monto_cobrado` guarda lo realmente cobrado. Caso verificado a mano: ver pruebas del 2026-10-02.
- **Materiales** (`academy_materiales`): presentación (editor de diapositivas, modo proyector `/academy/cursos/[id]/presentar`, PowerPoint con notas del orador),
  manual del instructor y del alumno (Markdown editable, Word) y **tarjetas del speaker** (modo escenario con reloj `/escenario`, PDF imprimible). Las tarjetas y los
  manuales solo los ven administradores y facilitadores del curso. Los minutos de las tarjetas y las horas de la malla los ajusta el código al total real.
- **Costo de IA a la vista**: cada generación muestra antes la estimación (típica y máxima) para el modelo Económico (`gpt-4.1-mini`) y el Premium (`gpt-4.1`), el gasto del
  mes y el tope; el servidor respeta el costo aceptado (`max_usd`) y acota los tokens de salida. Todo se registra en `ia_uso` con curso y acción; pantalla Academy → Uso de IA.
  Estimaciones del curso de prueba (económico): malla $0,002 · contenido $0,004 · presentación $0,007 · manuales ~$0,008 · tarjetas $0,005.
- **Biblioteca multimedia** (`academy_medios`, bucket `academy-medios`): subida directa del navegador con URL firmada (hasta 50 MB), enlaces de YouTube/Vimeo, uso (hero,
  speaker, galería, referencia de diseño, flyer, anuncio, logo). Alimenta la portada (imagen o video), la galería y la foto del speaker de la landing; con una pieza de
  referencia la IA sugiere estilo y colores (barato, con costo a la vista).
- **Landing**: el estilo elegido se ve al instante en la vista previa (`?estilo=`, `?acento=` solo con el token de vista previa); ya no repite «AiUDA Academy» si está el logo.
- **Menú**: Academy tiene sus ítems propios (Panel, Cursos, Materiales, Pipeline, Personas, Facilitadores, Biblioteca, Economía, Uso de IA, Equipo, Configuración), filtrados por rol.

## Cobro (PayPhone)
- El botón apunta a `/api/academy/pagar/<inscripción>` (en el dominio público: `/pagar/<id>`). Calcula **la etapa vigente en ese
  momento**, crea el link con el monto exacto (API de Links, referencia ≤15 caracteres) y redirige. El mismo enlace va en los mensajes
  de WhatsApp: nunca cobra un precio vencido.
- La notificación de PayPhone llega a `/api/academy/payphone?k=<PAYPHONE_NOTIF_SECRET>`. **No trae firma**, así que antes de dar el pago
  por bueno se consulta la venta a PayPhone y se compara el monto; si no se puede verificar queda «por verificar» y se avisa.
- Sin `PAYPHONE_TOKEN`/`PAYPHONE_STORE_ID`: se usa el link fijo de cada etapa y el pago se **marca a mano** en la ficha.
- Una etapa que se agota por cupo deja pasar a la siguiente aunque su fecha no haya llegado (`lib/academy/precios.ts`).

## Usuarios (`agents`)
Tres columnas nuevas: `acceso_inmo`, `acceso_academy`, `academy_rol` (`admin`|`asesor`|`facilitador`). El superadmin entra a todo.
Un usuario puede tener INMO, Academy o ambos (interruptores en `/admin` y en Academy → Equipo). Quien solo tiene Academy es
redirigido a `/academy` y **`verifyAuth` lo rechaza en las rutas de INMO** (Academy usa `verifyAcademyAuth`).
Facilitador: ve solo sus cursos y la lista de asistentes (sin teléfono ni correo), puede marcar asistencia.

## Agente y enrutamiento (n8n)
**Vigente desde 2026-10-05 (noche), ver `15-whatsapp-academy.md` §4 y `HANDOFF.md` §0.** Academy tiene su propio número (+593 98 566 3057,
Chatwoot bandeja 4) → router → «AiUDA Academy · Agente v2» (`f25Qli1Xxvys4fha`) → cerebro del CRM `lib/academy/agente.ts`
(agente de toda la academia: catálogo, información pública, origen de la persona, diagnóstico por chat con `lib/academy/guardar-diagnostico.ts`,
freno de links/montos/cuentas). Enrutador (`enrutar`) en el número de 321: **solo** pasa a Academy un mensaje con referencia `ACA-…`
(el agente v1 `yndvw0zW6c9Y6kh7` lo atiende); todo lo demás va a INMO.

**Historia (2026-10-02):** al principio todo entraba por el número de 321 y el enrutador decidía por actividad reciente.
**Workflows nuevos en n8n (creados SIN publicar; el de producción no se tocó):**
| Workflow | ID | Webhook / disparo |
|---|---|---|
| Router 321 · INMO / Academy | `AQnDCBqaYJDmzOuK` | POST `/webhook/chatwoot-router` |
| AiUDA Academy · Agente de WhatsApp | `yndvw0zW6c9Y6kh7` | POST `/webhook/academy-agente` |
| AiUDA Academy · Seguimientos | `X32qzNOZqxwg9t0Q` | cada 5 min → `/api/cron/academy` |

**Respaldo del de producción:** `iAgente 321 INMO V2` (`kdtUTHuszghCNPQ1`, 86 nodos) quedó **sin modificar**; punto de restauración en el
historial de n8n: versión `a4aca48d-5329-43e5-802f-102bdaf8455c` (2026-09-28). El router reenvía a su webhook `/chatwoot-inmobiliaria` el
cuerpo sin cambios.
**ACTIVADO el 2026-10-02 (por orden de Byron):** los 3 workflows están publicados y el webhook de Chatwoot (cuenta 1, webhook id 1 «321 INMO»)
apunta a `/webhook/chatwoot-router`. **Para volver atrás (30 segundos):** en Chatwoot → Ajustes → Integraciones → Webhooks, poner de nuevo
`https://primary-production-ed243.up.railway.app/webhook/chatwoot-inmobiliaria`; o por API: `PATCH /api/v1/accounts/1/webhooks/1 {"url": ...}`.
Prueba hecha antes de activar: evento ajeno → reenviado a V2 (que lo ignora); mensaje con `Ref: ACA-…` → agente de Academy → respuesta del CRM.
Límite de la v1: el agente de Academy no agrupa mensajes seguidos ni entiende audios/imágenes (V2 sí).

## Pixel de Meta
Creado el 2026-10-02 en la cuenta de anuncios: **«AiUDA Academy», id `2860985190944909`**. Variable propia **`ACADEMY_PIXEL_ID`** (no se
tocó `META_PIXEL_ID`, que usan los anuncios de INMO). Navegador: PageView, ViewContent, Lead. Servidor (API de Conversiones, mismo
`event_id`): Lead, InitiateCheckout, Purchase. En vista previa no dispara.

## Variables de entorno (Vercel)
| Variable | Estado |
|---|---|
| `ACADEMY_PIXEL_ID` | ✅ puesta (Production, Development) |
| `PAYPHONE_NOTIF_SECRET` | ✅ puesta; la URL completa está en `.env.local` (`ACADEMY_PAYPHONE_NOTIF_URL`, ignorado por git) |
| `PAYPHONE_TOKEN`, `PAYPHONE_STORE_ID` | ✅ puestas; PayPhone responde `2088` al crear links por API (ver HANDOFF A-2) |
| `ACADEMY_WA_PHONE_ID`, `ACADEMY_WA_WABA_ID` | ✅ puestas (número propio de Academy) |
| `ACADEMY_URL` | opcional; por defecto `https://academy.321archlab.com` |

## Puesta en marcha (en este orden)
1. **Pegar `sql/043_academy.sql`** en el SQL Editor de Supabase `crm-321`.
2. **DNS:** `A academy.321archlab.com → 76.76.21.21` (el dominio ya está agregado al proyecto de Vercel).
3. Poner `PAYPHONE_TOKEN` y `PAYPHONE_STORE_ID`; en PayPhone Business registrar la URL de notificación externa.
4. Desplegar (`npx vercel --prod --yes`) y subir logo/colores a `public/academy/marca/` (`logo.png`, **PNG o JPG** para el certificado).
5. Crear el primer curso, revisarlo en vista previa, publicarlo.
6. Publicar los 3 workflows y cambiar el webhook de Chatwoot al router.

## Dónde está el código
`sql/043_academy.sql` · `src/lib/academy/*` (tipos, precios, diagnóstico, wizard, IA, PayPhone, CAPI, pagos, seguimientos, agente, auth) ·
`src/app/api/academy/*` · `src/app/api/cron/academy` · `src/app/a/*` (landing pública) · `src/app/academy/*` (pantallas del CRM) ·
`src/components/academy/LandingCurso.tsx` · `src/lib/lecturas-academy.ts` · términos en `src/lib/glosario.ts` (sección Academy).
Carpetas de material: `public/academy/{marca,facilitadores,auspiciantes,legal}/`.

## Sesión 2026-10-02 noche
Lecturas R1 en todas las pantallas de Academy (`lib/lecturas-academy.ts`: Materiales, Biblioteca, Facilitadores, Uso de IA, Economía por curso). Publicidad: pestaña «Landings de Academy» (enlace con UTM y textos copiables) y selector de landing en el destino «Sitio web» del modo manual. Borradores legales en `public/academy/legal/` (sin enlazar). Scripts nuevos: `usuario-temporal.mjs` (crear/borrar admin para el navegador) y `material-ia.mjs` (estimar/generar material con el costo a la vista).

## Etapa 2026-10-02 → 10-05 (resumen; el estado exacto manda en `HANDOFF.md`)
Taller publicado; pixel y eventos; filtro de nivel parametrizable por curso; WhatsApp primero (`15-whatsapp-academy.md`); precio publicado con tarjeta y descuento por efectivo (`totalTarjeta`); landing con hero limpio, panel de fecha, barra fija, «Así reservas», «No es para ti si…», cierre con foto o video y 10 estilos; medios por dueño (SQL 045); ficha de persona, panel y pipeline rediseñados; borrado de cursos y personas; economía con «cómo se vende»; verificación de links de PayPhone; guía de diseño `14-diseno-landings.md`.
Variables opcionales sin poner: `ACADEMY_PLANTILLAS_ACTIVAS` (no encender antes de HANDOFF B-5), `ACADEMY_WA_TOKEN`, `ACADEMY_RETELL_AGENT_ID`, `META_TEST_EVENT_CODE`.

## Pendiente conocido
Ver `HANDOFF.md` §4 (manda). Lo de abajo es histórico:
- Probar de punta a punta con datos reales **cuando el SQL esté aplicado** (inscripción, diagnóstico, pago, certificado, agente).
- Selector de landings de Academy dentro de la pantalla de Publicidad (hoy se copia el enlace desde el curso → pestaña Anuncios;
  `GET /api/academy/landings` ya lo expone).
- Facturación electrónica. (Agrupación de mensajes y audios: hechos en el Agente v2.)

## Sesión 2026-10-05 (noche, 2)
- Datos de prueba borrados (0 personas, 0 inscripciones, 0 pagos). `scripts/academy-pruebas/limpiar-pruebas.mjs`.
- Seguimientos: `enviarAcademy` ya no cae a `seguimiento_personalizado_321`. Con `ACADEMY_PLANTILLAS_ACTIVAS=1`, `enviarVencidos` envía la plantilla de Academy aprobada que corresponde al tipo (`PLANTILLA_DE_SEGUIMIENTO`); `valoresPlantilla` se movió a `lib/academy/plantillas.ts`. Variable aún apagada.
- Audio: n8n v2 llama a Whisper directo (HTTP, `verbose_json`) y envía `audio_segundos`; `/api/academy/agente` registra el costo exacto en `ia_uso` (`academy_audio`).
- Fórmula del precio publicado aprobada (×1,06 con centavos); se aplica con PayPhone automático.
- Anuncios: botón «Crear anuncio con el precio y las fechas de hoy» en la pestaña de anuncios del curso → Marketing → Diseño vectorial (`docs/16-diseno-vectorial.md`).

## Diagnóstico de DOS preguntas (2026-10-06, pedido de Byron: el wizard de 8 preguntas tenía mucho abandono)
- **Preguntas** (`lib/academy/wizard.ts`): 1) ¿Tienes empresa o negocio? Sí/No · 2) ¿Sabes usar la IA para tu empresa? Sí/No · 3) solo si dijo Sí: «¿Cómo y en qué la usas?» (texto libre, campo `si: {id:'usa_ia', valor:'si'}`; helper `visibles()`). En la landing, tocar «Sí/No» avanza solo.
- **Cuentas** (`lib/academy/diagnostico.ts`, sin IA, regla C): **nivel de uso de IA 0–100** con la escala de siempre (no la usa = 0 · la usa = 33 · a diario = 67 · automatiza = 100; a diario/automatiza se detectan por palabras clave en lo que contó) y **encaje con el curso 0–100** = 60 si tiene negocio + 40 × (1 − nivel/100) (negocio y recién empezando = 100). Temperatura: encaje ≥ 60 caliente, ≥ 35 tibio, si no frío. El filtro del curso (`madurez_maxima`, 30 por defecto) compara con el nivel de IA, igual que antes: «Sí la uso» (33) queda fuera del Taller.
- La brecha/ruta sugerida sale de palabras clave de lo que contó (clientes, contenido, tiempo, prompts) o «punto de partida» si no usa IA. «¿Te pasa esto?» de las landings usa `DOLORES_BASE` (ya no hay pregunta «dolor»).
- Cursos con preguntas propias (`academy_cursos.wizard`) siguen con la cuenta anterior (perfil, equipo, nivel_ia…). Hoy los 3 cursos usan la base.
- El agente de WhatsApp hace las mismas preguntas (la condicional solo si corresponde). El «giro» ya no actualiza `academy_leads.empresa`.
- Pruebas actualizadas: `prueba-filtro.mjs` (pasa 18/18 contra el servidor local seguro con `BASE=http://localhost:3322`; **no correrla contra producción**: el diagnóstico apto dispara el evento LeadCalificado al Pixel real), `e2e-v1`, `agente-diagnostico-chat.mts`.

## Niveles de IA corregidos y etapa «Otro nivel» (2026-10-06)
- **Definición de Byron:** quien usa la IA solo para conversar, redactar o generar imágenes con instrucciones simples **es su cliente** (se le ayuda a mejorar y se le ofrece consultoría); quien crea **páginas web o apps** es **intermedio** y quien **automatiza, implementa o usa n8n, Vercel, Supabase…** es **avanzado**: ninguno de los dos entra al Taller. La frecuencia de uso ya no cuenta, solo lo técnico.
- **Escala** (`diagnostico.ts`, `madurezDe`, palabras clave sobre «¿cómo y en qué la usas?», sin IA): no la usa = 0 · **básico = 25** · **intermedio = 60** · **avanzado = 100**. Máximo del curso: 30 por defecto (solo básico); un curso puede admitir hasta 67 (también intermedio) o 100 (todos). `NIVELES_ADMITIDOS` ofrece esas tres opciones. El curso de lavandería pasó de 33 a 30 (equivalente).
- **Qué pasa con los que no califican:** **sí se guardan** (el lead se crea al dejar sus datos, antes del diagnóstico; el diagnóstico queda en `academy_diagnosticos`) y aparecen en el pipeline. Antes quedaban en «Perdido»; ahora van a la etapa **«Otro nivel»** (candidatos a otros cursos del banco y a la consultoría), sin link de pago ni seguimientos de este curso. **Requiere `sql/046_etapa_otro_nivel.sql`** (Byron lo pega en Supabase); sin él el código usa «Perdido» con el mismo motivo y no se rompe. Quien abandona antes de terminar el diagnóstico queda como «Inscrito» sin diagnóstico.
- Pruebas: `prueba-filtro.mjs` (18/18 contra el servidor local seguro) y 12 casos de clasificación.

## Cursos gratuitos ($0) (2026-10-07)
Ver `17-banco-cursos-gratis.md` §F. Resumen: etapa de precio $0 = curso gratuito; la landing muestra «Gratis» (`dinero(0)` de la landing devuelve «Gratis», la etapa se llama «Entrada libre»); el lugar se confirma sin cobrar (`confirmarGratis`) y el agente entrega `contenido.acceso_url`. El banco de 23 cursos está creado en borrador.

## Voz de Academy (Retell) · lista, apagada (2026-10-09)
Las llamadas con IA las inicia una persona del equipo desde la ficha (`/api/academy/llamar`); nunca se llama sola. Falta solo crear el agente: `node --env-file=.env.local scripts/academy-voz/crear-agente.mjs` muestra lo que crearía y con `--crear` lo crea (LLM + agente `AiUDA Academy · Seguimiento`, voz Alejandro, es-419); después se pone el identificador en `ACADEMY_RETELL_AGENT_ID` en Vercel. El resultado de cada llamada (conectada, duración, resumen) se anota en la Actividad de la persona (`lib/academy/voz.ts`).
