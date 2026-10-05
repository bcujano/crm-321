# HANDOFF · estado exacto al cierre de la sesión del 2026-10-02 (Academy)

> **Lee esto primero y continúa sin preguntar qué hay.** Todo lo hecho está verificado como se indica; todo lo pendiente está
> numerado con su dueño. Este archivo manda sobre cualquier resumen anterior. Detalle técnico: [`13-academy.md`](13-academy.md).
> Lista general del sistema (INMO incluido): [`12-pendientes.md`](12-pendientes.md). Mapa: [`08-mapa-del-sistema/00-LEEME.md`](08-mapa-del-sistema/00-LEEME.md).

## 0 · Fotografía (actualizada 2026-10-02 noche; etiquetas nuevas `pre-b-lecturas-publicidad`, `post-b-lecturas-publicidad`)
- **Fecha de la sesión:** 2026-10-02. Repo `C:\dev\crm-321`, rama `main` (commits locales, **no están en GitHub**; mismo criterio de siempre). Etiquetas: `pre-academy`, `post-academy`, `academy-v2`, `handoff-2026-10-02`.
- **Producción:** `crm.321archlab.com` (CRM) y `academy.321archlab.com` (landings públicas de Academy, DNS ya resuelto). Último despliegue incluye todo Academy v2.
- **Supabase `crm-321`:** SQL **043 y 044 aplicados** (verificado con `scripts/academy-pruebas/verifica-sql-044.mjs`). Bucket público `academy-medios` creado.
- **Pixel de Meta «AiUDA Academy»:** `2860985190944909` → variable `ACADEMY_PIXEL_ID` (no se tocó `META_PIXEL_ID`, que usan los anuncios de INMO). Aún no se ha verificado ningún evento real en Events Manager (no hay inscripciones reales).
- **n8n (todo ACTIVO, no se tocó el de producción):** Router `AQnDCBqaYJDmzOuK` (`/webhook/chatwoot-router`), Agente Academy `yndvw0zW6c9Y6kh7` (`/webhook/academy-agente`), Seguimientos `X32qzNOZqxwg9t0Q` (cada 5 min → `/api/cron/academy`). El webhook de Chatwoot (cuenta 1, webhook id 1) apunta al router. **Respaldo de `iAgente 321 INMO V2` (`kdtUTHuszghCNPQ1`, 86 nodos):** versión `a4aca48d-5329-43e5-802f-102bdaf8455c`. **Volver atrás:** `PATCH {CHATWOOT_URL}/api/v1/accounts/1/webhooks/1 {"url":"https://primary-production-ed243.up.railway.app/webhook/chatwoot-inmobiliaria"}` (el token está en las variables de Vercel).
- **Gasto de IA de Academy este mes:** ≈ $0,15 (casi todo pruebas). Tope mensual de toda la empresa: $50.

## 0b · Cambios de la noche del 2026-10-02 (después de publicar el Taller)
- **Filtro automático de asistentes:** solo pasan quienes usan IA ≤ **30/100** (con la tabla actual: solo «Todavía no la uso»; «de vez en cuando» = 33 queda fuera). Se puede cambiar por curso en `contenido.madurez_maxima` (sin pantalla aún). Quien queda fuera: la landing le dice que el curso no es para su nivel y que abrirán otro; la persona pasa a «Perdido · fuera de perfil» (para avisarle del próximo curso); `/pagar` y el agente de WhatsApp no le dan link. Wizard: todas las preguntas obligatorias, sin «Omitir», texto mínimo 3 letras (también en el servidor). Probado en producción (`prueba-filtro.mjs`).
- **Pagar y WhatsApp de la landing solo se habilitan tras el diagnóstico aprobado.**
- **Borrados:** cursos (lista de cursos; si tiene pagos confirmados se protege y se archiva; las personas se conservan) y personas (lista con selección múltiple y ficha). Probado (`prueba-borrados.mjs`).
- **Medios por dueño (SQL 045, POR PEGAR):** se elimina la biblioteca general. Cada archivo pertenece a un curso, un facilitador (sus fotos) o una organización (logo). Landing: foto propia por sección (portada, speaker, cierre, galería); lo vacío toma automáticamente una foto distinta del speaker. Hasta pegar `sql/045_academy_medios_por_dueno.sql` no se pueden subir fotos de facilitador y las dos imágenes antiguas (generales) no se ven.
- **Premium:** Pipeline rehecho, panel con tarjeta del próximo curso, ficha de persona al estilo INMO (cabecera editable, avance por etapas, acciones rápidas, notas, actividad en línea de tiempo) conservando diagnóstico, inscripciones, pagos y mensajes programados. «Llamar con IA» de Academy listo en código pero **inactivo**: falta crear el agente de voz de Academy en Retell y poner su id en `ACADEMY_RETELL_AGENT_ID` (el de INMO habla de inmuebles). «Agendar» abre Google Calendar con el evento armado.
- **Pendiente de la petición «todo el sistema premium»:** rediseñar con el mismo criterio el resto de pantallas de Academy (Cursos, Personas, Facilitadores, Materiales, Economía, Uso de IA, Equipo, Configuración) y las de INMO no se tocaron.

## 0c · Auditoría del embudo con anuncios corriendo (2026-10-04)
**Funciona (verificado):** landing + Pixel (PageView/ViewContent llegan a Meta), wizard obligatorio, filtro de nivel por curso, pantalla de pago, bienvenida y recordatorios SOLO tras aprobar el diagnóstico (antes se mandaban al dejar los datos), seguimientos cada 5 min (633 ejecuciones OK), router n8n OK, 4 audiencias de remarketing y conversión «Academy · Lead calificado» en Meta.
**Pendiente, por prioridad:**
1. **Links fijos de PayPhone ≠ lo que muestra la landing.** Cobran $69,00 / $79,60 / $128,00; la landing y el agente dicen $68,90 / $79,50 / $127,20 (precio + 6%). Recrearlos con el monto exacto, o decir cuál es el correcto y se ajusta la landing.
2. **Los pagos por link fijo no se reconocen solos** (PayPhone no avisa): hay que marcar «Pagada» en la ficha de la persona (eso manda la confirmación por WhatsApp). Falta que PayPhone active «API Link» y «Notificación externa» (error 2088).
3. **n8n del agente de Academy descarta audios e imágenes** (filtra mensajes sin texto): la persona queda sin respuesta. El CRM ya contesta «[adjunto:tipo]» pidiendo que lo escriba; falta cambiar el nodo «Filtrar y extraer» de `yndvw0zW6c9Y6kh7` (el cambio fue bloqueado por permisos; está escrito en la sesión). Restauración: versión `2b403f59-df58-4550-a22b-f6c4b18a31de`.
4. SQL 045 sin pegar: no se pueden subir fotos de facilitador.
5. Quien se inscribe y abandona el wizard no recibe nada (no hay recordatorio de «completa tu diagnóstico»).
6. El agente no agrupa mensajes seguidos (cada uno recibe su respuesta).
7. Sin ningún lead real de anuncios todavía (solo la prueba «John Doe»).

## 0d · 2026-10-05 (madrugada)
- **Landing:** foto del hero limpia (sin texto ni degradado, también en Kraft), panel de fecha jerárquico bajo la foto, barra fija inferior en TODAS las pantallas (precio + «quedan N días» + fechas + Pagar ahora + WhatsApp). Verificado con captura a 1440 y 390 px.
- **Total de tarjeta por etapa** (`curso.contenido.totales_tarjeta`, campo en Precios y fechas): el Taller usa 69,00 / 79,60 / 128,00 = lo que cobran los links fijos de PayPhone. Landing, pantalla de pago y agente usan ese total.
- **n8n del agente de Academy publicado** con respuesta a audios/imágenes (versión `d7ce3c22`; volver atrás: `2b403f59-df58-4550-a22b-f6c4b18a31de`). Sin probar con un audio real.
- **Etapas de precio (editadas por Byron):** Lanzamiento desde el 5-oct 00:00 hasta el 11-oct 23:59; Preventa hasta el 18-oct; Normal hasta el 21-oct 14:00. **Antes del 5-oct no hay precio vigente** (la landing dice «Abre el 5 de octubre»).
- Sigue pendiente: SQL 045, PayPhone API Link/notificación, recordatorio al que abandona el wizard, agrupar mensajes del agente, clase gratis en vivo como imán (ver `14-diseno-landings.md` §2c).

## 0e · 2026-10-05 (bloque grande)
- **WhatsApp primero** (ver `15-whatsapp-academy.md`): la persona escribe antes; `/pagar` lo exige; recordatorios solo dentro de 24 h; fase de plantillas preparada y apagada (`ACADEMY_PLANTILLAS_ACTIVAS`). Número propio: código listo (`ACADEMY_WA_PHONE_ID`/`ACADEMY_WA_TOKEN`); falta número en Meta, bandeja en Chatwoot y una regla en el router por `inbox_id`.
- **Precio publicado = precio con tarjeta**; efectivo/transferencia = descuento (nunca «recargo»). El total por etapa se escribe en Precios y fechas.
- **10 estilos de landing** (+ aurora, corporativo, vibrante, sereno, lujo). «Así reservas tu lugar» (3 pasos) y «No es para ti si…» (derivado del nivel admitido). Cierre en dos columnas con foto o video (los videos se reproducen solos, sin sonido).
- **Economía** con «cómo se vende» en cada tarjeta y explicación de la diferencia proyección vs. sala llena. **Pipeline** a todo el ancho (7 columnas, tarjetas compactas).
- SQL 045 aplicado (fotos por dueño funcionan; el cierre ya toma otra foto del speaker).

## 1 · El curso real: «Taller de Prompting» (BORRADOR, sin publicar)
- id `aa741880-35ca-44bb-a6cd-bfe967b24a0c`, slug `taller-prompting`. Presencial, **21, 22 y 23 de octubre de 2026, 14:00–17:00**, Auditorio de la FENATRARE (el archivo de logo se llama FENATRAPE: **pendiente confirmar el nombre correcto**), 9 h en 3 sesiones, **cupo 45** (lo puso Byron), **recargo de tarjeta 6%**, objetivo de negocio **captar consultorías** (meta 3 · conversión 1% · ticket $1.500, puesto por Byron), estilo **Kraft**, organización AiUDA, speaker Byron Cujano (perfil completo en Facilitadores).
- **Etapas de precio** (cobra la vigente por fecha): Lanzamiento **$65 hasta 5-oct 23:59**, Preventa $75 del 6 al 15-oct, Normal $120 del 16 al 21-oct 14:00. Precio de lista $120. El flyer repite el 5 y el 15 en dos etapas: se interpretó como corte al final de cada día; **Byron no ha confirmado**.
- ⚠ **Urgente por calendario:** hoy es 2-oct; el precio de lanzamiento vence el 5-oct. Para venderlo hay que publicar antes (ver pendientes 1 a 4).
- Auspiciantes cargados (confirmar): FENATRAPE, FAGAL Abogados, SIP, 321 Soluciones Inmobiliarias. Flyer en `public/academy/cursos/taller-prompting-flyer.webp`. Logos en `public/academy/auspiciantes/` (versiones `web-*` livianas), fotos en `public/academy/facilitadores/`, logos de marca en `public/academy/marca/` (`logo-oscuro.png`, `logo-blanco.png`).
- **Ya tiene:** costos cargados por Byron y los 4 materiales (presentación, manual instructor, manual alumno, tarjetas). **No tiene aún:** links de pago por etapa (PayPhone), política de privacidad/términos enlazados (hay borradores).

## 2 · Qué existe (todo en producción)
Ver `13-academy.md` para el detalle. Resumen: landings por curso con 5 estilos (Kraft, Tecnológico, Alta conversión, Editorial, Minimalista), wizard de diagnóstico, botones WhatsApp y Pagar, escalera de precios, recargo de tarjeta visible; fábrica de cursos con asistente de IA (**costo mostrado antes**, modelo Económico/Premium, tope aceptado); economía con costos fijos/%ventas/por alumno/por sesión/por hora/% utilidad, comisión de pasarela, recargo, equilibrio y valor del objetivo; facilitadores y organizaciones como fuentes; materiales (presentación con modo proyector y PPTX, manuales con DOCX, tarjetas del speaker con modo escenario y PDF); biblioteca multimedia (subida directa, hasta 50 MB); uso de IA por acción/curso/usuario; pipeline propio; usuarios con rol (admin, asesor, facilitador) e interruptores INMO/Academy; certificado PDF con verificación pública; agente de WhatsApp propio con freno contra links y montos inventados; enrutador INMO/Academy; menú Academy con 11 ítems.

## 3 · Verificado vs NO verificado
**Verificado con pruebas reales** (scripts en `scripts/academy-pruebas/`, ver su README): inscripción→diagnóstico→pago manual→cupo lleno→lista de espera→asistencia→certificado→verificación pública; permisos de economía; economía v2; materiales con IA, guardado, exportación y permisos; biblioteca; estimación y tope de costo; uso de IA; landing con perfil, aliado y recargo; router n8n; agente de Academy.
**Recorrido visual en el navegador (sesión del 2026-10-02 noche, localhost, usuario temporal ya borrado):** Facilitadores (incl. modal y selector de la biblioteca), Biblioteca (subida real desde la interfaz y borrado), Materiales, editor de presentación, modo Presentar, modo Escenario, manual del instructor, Landing tab (estilos con vista previa, «Elegir referencia»), Economía del curso y general, Uso de IA, Publicidad (pestaña «Landings de Academy» con datos de un curso temporal ya borrado y selector en modo manual). Sin errores de consola.
**NO verificado todavía:**
1. El PPTX nunca se abrió en PowerPoint (solo estructura). Byron debe abrir uno.
2. Cobro real con PayPhone, notificación externa y el Pixel/API de Conversiones con eventos reales.
3. Envío real de seguimientos por WhatsApp (workflow activo, no hay cursos publicados).
4. Tráfico real por el router de n8n (revisadas las ejecuciones: 12 del router y 24 de INMO, todas «success», todas del 2-oct 18:05–18:21 = pruebas).
5. La captura de pantalla del navegador integrado falla (panel oculto); todo se verificó por texto, DOM y consola.

## 4 · Pendientes en orden de ataque
### A. De Byron · el precio de lanzamiento ($65) vence el 5-oct 23:59
**ESTADO (2026-10-02 noche, tras sus respuestas):** corte de precios confirmado (23:59 de cada fecha); nombre **FENATRAPE** (corregido en landing y materiales; si el editor del curso estaba abierto con el texto viejo y se guarda, vuelve «FENATRARE»: recargar antes de guardar); legales aprobados y **enlazados** en Configuración; **Taller de Prompting PUBLICADO** (`academy.321archlab.com/taller-prompting`, verificado: 200, Pixel, legales, $68,90 con tarjeta).
1. **PayPhone (BLOQUEADO por PayPhone):** Token y StoreID ya están en Vercel y PayPhone los acepta (no da error de token), pero `POST /api/Links` responde **404 `{"message":"Link Inválido","errorCode":2088}`** (código no documentado). Lo más probable: falta que PayPhone **active «API Link»** para esa aplicación/tienda (era el pedido pendiente). Escribirles con ese código de error y pedir API Link + Notificación externa (URL en `.env.local` → `ACADEMY_PAYPHONE_NOTIF_URL`). Mientras tanto, «Pagar ahora» cae a WhatsApp (el agente lo atiende) o al link fijo de la etapa (campo en Precios del curso: crear en PayPhone un link por etapa, $65 / $75 / $120, y pegarlo). Regenerar las claves de «321 deco».
   Probar de nuevo con `node --env-file=.env.local scripts/academy-pruebas/prueba-payphone.mjs` (crea y borra un curso temporal; deja un InitiateCheckout falso en el Pixel). Cuando dé OK: marcar la prueba y activar `payphone_secreto` en Configuración.
2. **Abrir un PPTX** descargado y confirmar que se ve bien.
3. La presentación generada es genérica (3 viñetas por diapositiva); regenerar con Premium ≈ $0,04 sobrescribe lo editado (`scripts/academy-pruebas/material-ia.mjs`).
4. Curso «lifting de pestañas» (borrador de Byron): no se tocó. Las organizaciones AiUDA y 321 no tienen logo cargado.
5. Decisiones dentro de los legales que su abogado puede ajustar: conservación 5 años, respuesta a derechos 15 días hábiles, cláusula de devoluciones, razón social/RUC no nombrados.

### B. De Claude
HECHO en la sesión del 2026-10-02 noche: recorrido visual completo (§3); lecturas R1 en Materiales, Biblioteca, Facilitadores, Uso de IA y Economía por curso (`lib/lecturas-academy.ts`); pestaña «Landings de Academy» y selector de landing en el modo manual de Publicidad (`marketing-ia/LandingsAcademyPanel.tsx`); término `utm` en el glosario; manual del alumno del Taller generado (Premium, costo real $0,018; ya estaban presentación, manual del instructor y tarjetas); borradores legales; ejecuciones del router revisadas.
Pendiente:
1. Cuando PayPhone active API Link: repetir `prueba-payphone.mjs` (ya probado: payload corregido —`expireIn` 24 h, sin `isAmountEditable`—, rechazo de notificación sin secreto y de notificación falsa) y, con un pago real de $1,06 si Byron quiere, comprobar que la notificación marca «pagada».
2. Tras el primer inscrito real: verificar en Events Manager de Meta los eventos Lead, InitiateCheckout y Purchase (mismo `event_id`, sin duplicados).
3. Con conversaciones reales: agrupar mensajes seguidos (debounce) y entender audios/imágenes en el agente de Academy (workflow n8n `yndvw0zW6c9Y6kh7`; respaldo primero). No se hizo sin tráfico real para ajustar.
4. Anuncio de «mensaje a WhatsApp» con referencia `ACA-<slug>`: Meta no permite mensaje precargado en ese destino con la API actual del módulo; por eso se anuncia con la landing (que ya manda la referencia). Revisar si Meta lo permite en v22.
5. Facturación electrónica (la inscripción ya guarda cédula/RUC, nombre y correo en `facturacion`): depende de qué proveedor del SRI use Byron.
6. Revisar ejecuciones del router cuando haya tráfico; volver atrás con el comando de §0 si algo de INMO cambió.
7. Los pendientes de INMO siguen en `12-pendientes.md`.

## 5 · Reglas y decisiones que no se renegocian (de Byron)
- **n8n:** siempre respaldo primero y **nunca se modifica el workflow de producción**; se trabaja en nuevos o clones, y se documenta cómo volver atrás.
- **SQL:** lo pega Byron en el SQL Editor; nunca se ejecuta solo. Las escrituras de datos de configuración por la API de servicio sí están permitidas.
- **Costo de IA:** se muestra ANTES de generar; las landings y descargas no cuestan. Tope mensual de empresa $50 (`IA_TOPE_MENSUAL_USD`).
- **Reglas A–I del `CLAUDE.md`** (ayuda en cada término, lecturas, ningún número lo escribe un modelo, lenguaje para el usuario, una función un lugar, Disk IO limitado, cerrar sesiones de prueba).
- Academy no mezcla datos con INMO: tablas `academy_*`, usuarios con interruptor por sistema, agente y pipeline propios.
- Lista de espera invisible para la persona; el cupo lo cuentan los pagados.
- El recargo de tarjeta lo paga quien usa el link; el pago por transferencia o efectivo no lo lleva; las etapas con link fijo no llevan recargo (el monto del link lo define Byron en PayPhone).
- Objetivo de negocio por curso: consultorías (por defecto), fondos, ventas, marca, comunidad, utilidad u otro; define la oferta posterior.
- La economía, los honorarios, el token de vista previa y el uso de IA son solo de administradores. Tarjetas del speaker y manuales: administradores y facilitadores del curso.

## 6 · Trucos del entorno (ahorran horas)
- **La herramienta Bash falla con bloques grandes con comillas mezcladas** (`unexpected EOF`). Escribe los scripts con la herramienta Write y ejecútalos (`python ruta.py`, `node ruta.mjs`). Para reemplazos grandes en archivos usa un script Python guardado en el scratchpad.
- Scripts de TypeScript: `npx --yes tsx --env-file=.env.local archivo.mts` (extensión `.mts` para `await` de nivel superior). Los alias `@/` funcionan.
- Datos y pruebas contra Supabase: API REST con `SUPABASE_SERVICE_ROLE_KEY` de `.env.local` (`node --env-file=.env.local script.mjs`). Usuarios de prueba: crear con la API de auth admin y **borrarlos y cerrar la sesión al terminar**.
- Navegador integrado: las capturas fallan a veces con tamaño emulado; usar `get_page_text`, `find` o JavaScript para leer y accionar. **Comprobar el origen (`location.origin`) antes de escribir una sesión** (regla I).
- Next.js: las carpetas que empiezan con `_` no son rutas; los archivos `route.ts` no pueden exportar funciones auxiliares (van a `lib/`); borrar `.next` si el `build` se queja de tipos viejos.
- Vercel: `npx vercel env add NOMBRE production` pide el valor sin mostrarlo; para `preview` exige una rama.
- `scratchpad` es por sesión (se pierde): lo que valga la pena está en `scripts/academy-pruebas/`.
- **No ejecutar `e2e-v1-inscripcion-pago-agente.mjs` contra producción**: dispara WhatsApp a dirección y eventos al Pixel real. Va contra una copia local con `ACADEMY_PIXEL_ID= DIRECCION_TELEFONO=+593000000000` (ver su README).

## 7 · Arranque de la próxima sesión (3 comandos)
```bash
cd C:/dev/crm-321 && git status --short && git log --oneline | head -5
node --env-file=.env.local scripts/academy-pruebas/verifica-sql-044.mjs
npx vercel ls 2>&1 | head -6
```
Después: seguir §4 en orden. Prompt de inicio: [`PROMPT-INICIO.md`](PROMPT-INICIO.md).
