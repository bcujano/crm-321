# HANDOFF · estado exacto al cierre de la sesión del 2026-10-05 (Academy) · actualizado 05-oct 00:45 (B-1 y B-2 hechos)

> **Lee esto primero y continúa sin preguntar qué hay.** Todo lo hecho está verificado como se indica; todo lo pendiente está numerado con su dueño. Este archivo manda sobre cualquier resumen anterior. Detalle técnico: [`13-academy.md`](13-academy.md) · WhatsApp y plantillas: [`15-whatsapp-academy.md`](15-whatsapp-academy.md) · Diseño de landings (guía obligatoria antes de tocar diseño): [`14-diseno-landings.md`](14-diseno-landings.md) · Lista general del sistema (INMO incluido): [`12-pendientes.md`](12-pendientes.md) · Mapa: [`08-mapa-del-sistema/00-LEEME.md`](08-mapa-del-sistema/00-LEEME.md).

## 0a · Sesión del 05-oct madrugada (B-1 y B-2) — lo nuevo manda sobre lo de abajo
- **Hallazgo de precio (corrige A-1):** el curso tiene **totales manuales de tarjeta** guardados (`contenido.totales_tarjeta`: Lanzamiento **69**, Preventa **79,60**, Normal 128) que pisan la fórmula. Por eso la landing y el agente publican **$69 / $79,60**, igual a lo que cobran los links fijos: **hoy el cliente ve $69 y paga $69 (coherente)**, no «ve $70 y paga $69». Cuando Byron recree los links a $70/$80, hay que **vaciar** «Total publicado con tarjeta» de Lanzamiento y Preventa en Precios y fechas (o pedírselo a Claude) para que se vea la fórmula.
- **Fechas reales en la base:** Lanzamiento empezó el **4-oct 00:00** (no el 5) y termina el 11-oct 23:59 Ecuador; Preventa 12→18; Normal 19→21-oct 14:00.
- **Corregido y desplegado** (etiquetas `pre-b1-2026-10-05` / `post-b1-2026-10-05`): precio tachado = precio normal publicado con la fórmula (**$128**, antes $127,38) en landing y en los montos permitidos del agente; el agente recibía literal `${descripcionNivel(...)}` en el texto de «fuera de perfil» (comillas simples) → arreglado; modal se cierra con Escape y bloquea el scroll del fondo; barra fija: «quedan N días» coincide con el contador (antes redondeaba hacia arriba) y en móvil también lo muestra; CTAs del cierre a todo el ancho en móvil; pie con espacio para la barra en escritorio; Pipeline: 7 columnas caben a 1440 (a 1100 se desplaza dentro del tablero); **la ficha ya no puede escribir primero**: «Enviar WhatsApp» forzaba plantilla pagada fuera de la ventana de 24 h → ahora solo responde dentro de la ventana (aviso en la ficha y 409 en el servidor); dinero negativo «−$230» (antes «$-230»); Economía sin la palabra «recargo» en el KPI.
- **Servidor local seguro:** `node scripts/academy-pruebas/dev-seguro.mjs` (o `crm-321-seguro` en launch.json, puerto 3322): sin Pixel y con dirección en +593000000000.
- **B-1 verificado** con persona temporal (borrada) y usuario temporal (sesión cerrada y borrado): formulario → 9 preguntas → diagnóstico aprobado → «Reservar y pagar $69» → «Asegura tu lugar por WhatsApp» (tarjeta $69 / efectivo $65 · ahorras $4, mensaje con referencia `ACA-…`) → barra fija con precio vigente. Capturas 1440 y 390; Pipeline 1440/1100, ficha, panel, Economía sin errores de consola.
- **B-2 verificado (simulado):** POST al webhook `academy-agente` con audio, teléfono falso y conversación inexistente (ejecución n8n `407226`): filtro → «[adjunto:audio]» → CRM responde «todavía no puedo escuchar audios, ¿me lo escribes?» → Chatwoot 404 a propósito (no salió WhatsApp). No se tocó ningún workflow. Falta solo la prueba con un audio real desde un teléfono.
- **Contenido para Byron (no es código):** el título del curso («Taller de Prompting: Aprende a comunicarte con la IA para empresas y negocios») no coincide con el de la landing («Prompting: aprende…»); «Para quién es» incluye «Profesionales que usan IA», que choca con el nivel máximo 30 («todavía no la uso»); en el speaker sobra un espacio en «Fundador y CEO , experto».
- **Ideas de mejora pendientes:** Enter para avanzar en las preguntas de texto del diagnóstico; foco automático en el área de texto (pregunta 8 no lo tiene).
- **Leads reales en `academy_leads`: 0** (solo John Doe y Byron, de prueba).

## 0 · Fotografía
- **Repo** `C:\dev\crm-321`, rama `main`, todo comprometido (los commits **no están en GitHub**; mismo criterio de siempre). Etiquetas clave: `pre-academy`, `post-academy`, `academy-v2`, `post-academy-premium`, `pixel-eventos`, `handoff-2026-10-05` (esta). Último despliegue de producción: el de este cierre (`npx vercel ls` lo confirma).
- **Producción:** `crm.321archlab.com` (CRM) y `academy.321archlab.com` (landings públicas). **Supabase `crm-321`: SQL 043, 044 y 045 aplicados** (045 = medios por dueño: curso/facilitador/organización; ya no existe biblioteca general).
- **Curso real publicado:** «Taller de Prompting» (id `aa741880-35ca-44bb-a6cd-bfe967b24a0c`, slug `taller-prompting`), presencial **21, 22 y 23 oct 2026, 14:00–17:00**, Auditorio de la **FENATRAPE**, cupo 45, speaker Byron Cujano, estilo Kraft, objetivo «captar consultorías».
  - **Etapas de precio (entrada = lo que le queda a Byron por alumno → publicado con tarjeta):** Lanzamiento **5-oct 00:00 → 11-oct 23:59** $65 → **$70**; Preventa **12 → 18 oct** $75 → **$80**; Precio normal **19-oct → 21-oct 14:00** $120 → **$128**. **Antes del 5-oct 00:00 no hay precio vigente** (la landing dice «Abre el 5 de octubre»).
  - **Costo de cobro con tarjeta: 6 %** (campo único «Costo del cobro con tarjeta» en Economía). **Fórmula del precio publicado: entrada ÷ (1 − costo%), redondeado siempre hacia arriba a dólares enteros** (`totalTarjeta` en `lib/academy/precios.ts`, una sola función para landing, agente, economía y pago). Efectivo o transferencia = paga solo la entrada y se presenta como **descuento** (nunca se usa la palabra «recargo» de cara al cliente).
  - **Nivel de IA admitido: máximo 30/100** (solo «todavía no la uso»). Parametrizable por curso (Datos → «Nivel de IA que admite el curso»; `contenido.madurez_maxima`). Quien lo supera: «este curso no es para ti todavía», queda como Perdido · fuera de perfil (para avisarle del próximo curso) y no tiene pago ni inscripción habilitados.
  - Costos cargados por Byron: lugar 10 % de ventas, speaker 30 % de ventas, refrigerio $30, marketing $200, conversión supuesta 5 %, ticket $1.500, % de alumnos que pagan con tarjeta = 10 (**desactualizado**: con precio publicado de tarjeta casi todos pagan con tarjeta; ver B-A8).
  - Curso «lifting de pestañas» en borrador (de Byron; no tocar). Auspiciantes: FENATRAPE, FAGAL Abogados, SIP, 321. Legales (`public/academy/legal/privacidad.html` y `terminos.html`) **aprobados y enlazados** en Configuración.
- **Pixel de Meta «AiUDA Academy»** `2860985190944909` (variable `ACADEMY_PIXEL_ID`). Eventos: PageView y ViewContent (navegador, verificados en Meta), Lead, **LeadCalificado** (personalizado, al aprobar el diagnóstico), Contact (clic en WhatsApp), InitiateCheckout, Purchase (servidor al confirmar pago). Navegador y servidor comparten `event_id` (`lead-…`, `cal-<lead>`, `co-<inscripción>`, `pago-<inscripción>`). `META_TEST_EVENT_CODE` (opcional) manda los eventos del servidor a «Probar eventos». En Meta se crearon (cuenta de anuncios): audiencias «Academy · Abandonaron el pago (14 d)» `120248549019330408`, «Visitaron la landing sin inscribirse (30 d)» `120248549019700408`, «Calificados sin pagar (30 d)» `120248549020000408`, «Compradores (180 d)» `120248549020720408`, y la conversión personalizada «Academy · Lead calificado» `28771424722488883`. Se enviaron 4 eventos de activación (Compra $1 simbólica, LeadCalificado, Contact, ViewContent) con datos falsos; Meta los aceptó pero **aún no se vio la Compra en las estadísticas del Pixel**.
- **Campaña de anuncios (Byron la armó y está corriendo):** objetivo Clientes potenciales, ubicación Sitio web, conjunto de datos «AiUDA Academy», conversión «Academy · Lead calificado», público Advantage+ con control Ecuador, ubicaciones automáticas. Recomendado y pendiente de que Byron confirme que lo aplicó: ciudad del auditorio (+40 km) en lugar de todo Ecuador, edad mínima 25, excluir «Compradores», quitar Audience Network, creativos en 9:16 además de 4:5. Presupuesto sugerido $10–15/día. Si en 3–4 días hay menos de ~10 leads calificados, cambiar la conversión a «Lead».
- **n8n (todo ACTIVO; no se tocó el flujo de producción de INMO):** Router `AQnDCBqaYJDmzOuK` (`/webhook/chatwoot-router`), Agente Academy `yndvw0zW6c9Y6kh7` (`/webhook/academy-agente`; **versión activa `d7ce3c22-7890-479d-826c-9700d70d0554`**, anterior `2b403f59-df58-4550-a22b-f6c4b18a31de` por si hay que volver), Seguimientos `X32qzNOZqxwg9t0Q` (cada 5 min → `/api/cron/academy`; 600+ ejecuciones sin fallos). Webhook de Chatwoot (cuenta 1, id 1) apunta al router. **Respaldo de `iAgente 321 INMO V2` (`kdtUTHuszghCNPQ1`):** versión `a4aca48d-5329-43e5-802f-102bdaf8455c`. Volver atrás el router: `PATCH {CHATWOOT_URL}/api/v1/accounts/1/webhooks/1 {"url":"https://primary-production-ed243.up.railway.app/webhook/chatwoot-inmobiliaria"}`.
- **Gasto de IA de Academy:** ≈ $0,3 en el mes (casi todo pruebas). Tope de empresa $50.

## 1 · Decisiones de Byron de esta etapa (no se renegocian)
1. **WhatsApp primero, costo cero.** Nunca escribimos primero a un lead: él abre la conversación (botón con mensaje y referencia `ACA-<slug>-<id>`); si compra, también escribe primero. `/pagar` exige `ultimo_inbound_at`. Recordatorios solo dentro de la ventana de 24 h; fuera de ella no se envía nada (queda «fallido · sin ventana»). Fase de plantillas **preparada y apagada** (`ACADEMY_PLANTILLAS_ACTIVAS=1`). Detalle y plantillas propuestas: `15-whatsapp-academy.md`.
2. **Precio publicado = precio con tarjeta; efectivo/transferencia = «descuento».** Byron solo escribe la entrada por etapa.
3. **El diagnóstico es obligatorio y completo** (sin «Omitir», sin respuestas vacías, texto ≥ 3 letras, validado también en servidor). Pagar y WhatsApp solo se habilitan al aprobarlo.
4. **Hero: ninguna letra sobre la foto.** Panel de fecha jerárquico bajo la foto, barra fija inferior (todas las pantallas) con precio + «quedan N días» + fechas + Pagar ahora + WhatsApp. El recargo nunca va en el botón.
5. **Cada sección de la landing con su foto** (portada, speaker, cierre, galería); lo vacío toma una foto distinta de la biblioteca del speaker. **Cada archivo pertenece a un dueño** (curso, facilitador u organización). Videos previstos (hero, cierre y galería ya los reproducen solos, sin sonido).
6. **Estilos de landing:** 10 (kraft, tecnológico, editorial, minimalista, alta conversión, aurora, corporativo, vibrante, sereno, lujo). «Kraft» sin «como el flyer». No cambiar los conceptos ya existentes.
7. **Todo el sistema debe verse premium** (márgenes, tamaños, espacios, buenas prácticas UI/UX). Hecho: Pipeline, panel, ficha de persona. **Falta el resto** (B-B9).
8. Trabajar rápido y optimizando tokens; aprender de repos y de Juan Osorio («Juan Ads», @juan_adss) y guardar el conocimiento (`14-diseno-landings.md`).
9. PayPhone queda para más adelante (Byron lo pospuso).
10. Agente propio de Academy con **número propio y WhatsApp API propia**, pero como subagente del enrutador de 321.

## 2 · Qué existe (todo en producción)
Landings por curso con 10 estilos, wizard de diagnóstico con filtro de nivel, pantalla «Asegura tu lugar por WhatsApp», escalera de precios, contador real, barra fija, «Así reservas tu lugar» (3 pasos) y «No es para ti si…» (derivado del nivel); fábrica de cursos con IA (**costo mostrado antes**); economía por curso (costos fijos/%/por alumno/por sesión/por hora/% utilidad, un solo costo de cobro, equilibrio, valor del objetivo; tarjetas con «cómo se vende»); facilitadores y organizaciones; materiales (presentación con modo proyector y PPTX, manuales con DOCX, tarjetas del speaker con modo escenario y PDF) — el Taller tiene los 4; biblioteca por dueño; uso de IA; pipeline a todo el ancho con arrastrar-y-soltar; panel con tarjeta del próximo curso; **ficha de persona** (cabecera editable, avance por etapas, acciones rápidas, notas, actividad, diagnóstico, inscripción y pago, mensajes programados, asesor; «Llamar con IA» inactivo; «Agendar» abre Google Calendar); borrado de cursos (protegido si hay pagos) y de personas en lote; Publicidad con pestaña «Landings de Academy» y selector en modo manual; certificado PDF verificable; agente de WhatsApp con freno contra links/montos inventados, filtro de nivel, respuesta a audios/imágenes (CRM listo y n8n publicado, **sin probar con audio real**); enrutador INMO/Academy; verificación de links de PayPhone vs precio publicado (botón en Precios y fechas).

## 3 · Verificado vs NO verificado
**Verificado con pruebas reales** (scripts en `scripts/academy-pruebas/`, ver su README): inscripción→diagnóstico→filtro→`/pagar` (exige escribir primero)→pago manual→cupo→asistencia→certificado; filtro de nivel y nivel por curso; wizard sin vacíos; borrado de cursos/personas; agente con link (`agente-link.mts`: responde con el link en la primera respuesta); landing real (capturas 1440 y 390 px: hero limpio, panel, barra fija, estilos Aurora y Lujo, cierre con foto); Pixel en navegador (PageView/ViewContent llegan a Meta); pantallas del CRM recorridas en navegador (sin errores de consola).
**NO verificado todavía:**
1. Mensaje real de WhatsApp de punta a punta (botón de la landing → mensaje → agente → link). El agente se probó llamándolo directo.
2. Audio/imagen real contra el n8n de Academy publicado.
3. Que Meta muestre Compra/LeadCalificado/Contact en el Pixel (los 4 eventos de activación fueron aceptados; las estadísticas tardan).
4. Pipeline a todo el ancho **ya desplegado pero sin captura posterior al cambio**; ficha/panel/Economía solo verificados por código y por una pasada anterior.
5. La barra fija con precio vigente (empieza a verse el 5-oct 00:00); la pantalla «Asegura tu lugar por WhatsApp» en vivo.
6. El PPTX nunca se abrió en PowerPoint.
7. Cobro real con PayPhone y su notificación; seguimientos reales por WhatsApp; Purchase real.
8. Tráfico real de anuncios: al cierre solo existía el lead de prueba «John Doe».

## 4 · Pendientes en orden de ataque
### A. De Byron
1. **Links fijos de PayPhone ≠ precio publicado.** Cobran $69,00 / $79,60 / $128,00; se publican $70 / $80 / $128. Recrear Lanzamiento ($70) y Preventa ($80), pegarlos en Precios y fechas y pulsar «Verificar que los links de pago cobren lo publicado». Hasta entonces el cliente ve $70 y paga $69. (**Hoy: el precio de lanzamiento corre del 5 al 11 de octubre.**)
2. **Ciudad del auditorio** (para limitar el anuncio a esa ciudad + 40 km) y confirmar que aplicó en la campaña: edad mínima 25, excluir «Compradores», sin Audience Network, creativos 9:16.
3. **Número propio de Academy:** agregar el número en WhatsApp Manager (Phone Number ID), crear bandeja «WhatsApp Cloud» en Chatwoot (ID de bandeja) y pasar a Claude: Phone Number ID, token (a Vercel: `ACADEMY_WA_PHONE_ID`, `ACADEMY_WA_TOKEN`) e ID de bandeja.
4. **Datos bancarios para transferencia** (hoy el agente deriva a una persona).
5. **Plantillas de Meta:** registrar las 4 de `15-whatsapp-academy.md` y decidir cuándo activar `ACADEMY_PLANTILLAS_ACTIVAS`.
6. **Economía del Taller:** revisar «% de alumnos que pagan por el link» (hoy 10; con precio publicado de tarjeta será casi 100) y confirmar el 6 % de costo de cobro (sumar extras si los hay).
7. **PayPhone (pospuesto):** activar «API Link» y «Notificación externa» (error `2088` al crear links por API) y regenerar las claves de «321 deco». Mientras tanto cada pago por link fijo se marca a mano en la ficha («Marcar pagada»), que además manda la confirmación.
8. Abrir un PPTX y confirmar que se ve bien; decidir si se regenera la presentación (genérica, 3 viñetas por diapositiva) con Premium ≈ $0,04 (sobrescribe lo editado).
9. Cargar logos de las organizaciones AiUDA y 321; revisar con su abogado los textos legales (conservación 5 años, 15 días hábiles, devoluciones, razón social/RUC).
10. Verificar el dominio `321archlab.com` en Business Manager si Meta lo pide; mirar en 20–30 min si aparecen Compra y LeadCalificado en el Pixel.
11. Crear el **agente de voz de Academy en Retell** (id a `ACADEMY_RETELL_AGENT_ID`) si quiere «Llamar con IA».
12. Titular de resultado en el hero (Claude propone 3 opciones; Byron elige).

### B. De Claude (siguiente sesión, en este orden, sin preguntar lo que ya está resuelto)
1. ~~**Verificación visual y E2E**~~ **HECHO 05-oct (ver §0a).** (navegador, **local o con datos temporales; nunca disparar Pixel/WhatsApp reales**): captura de Pipeline (7 columnas a 1440 y a 1100), ficha, panel, Economía, y **flujo completo de la landing** con persona de prueba: formulario → diagnóstico → «Pagar ahora» → «Asegura tu lugar por WhatsApp» → barra fija con precio vigente. Corregir lo que falle.
2. ~~Probar el n8n de Academy~~ **HECHO simulado 05-oct (§0a); falta un audio real desde un teléfono.** Probar el n8n de Academy con un **audio/imagen real** (o simulado vía webhook) y confirmar que contesta; si falla, restaurar `2b403f59`.
3. Cuando Byron pase el número propio: regla en el **router** por `conversation.inbox_id` (Academy → agente de Academy directo), poner el número en Academy → Configuración, probar mensaje real. Siempre con respaldo y sin tocar el flujo de INMO.
4. **Agrupar mensajes seguidos** (debounce) en el agente de Academy.
5. **Clase gratis en vivo como imán** (patrón de Juan Osorio, `14-diseno-landings.md` §2c): segundo producto «clase gratis» → grupo de WhatsApp → Taller. Requiere decisiones de negocio (tema, fecha, plataforma): proponer y acordar.
6. **Paso B del diseño:** SVG en la landing (íconos, divisores, «ruta de aprendizaje» del temario) y **generador de anuncios vectoriales** (plantillas SVG → PNG con resvg, 1080×1080, 1080×1350, 1080×1920, zonas seguras 14 %, sin gastar IA). Después del 5-oct y con datos de los anuncios.
7. Hero: aplicar el titular de resultado cuando Byron elija (A-12); revisar el resto de la landing contra la lista de verificación de `14-diseno-landings.md` §6.
8. **Meta:** confirmar Compra/LeadCalificado/Contact en el Pixel; si Byron lo pide, evento Purchase también en el navegador con el mismo `event_id`.
9. **«Todo premium»:** rediseñar con el mismo criterio Cursos, Personas, Facilitadores, Materiales, Economía (general), Uso de IA, Equipo, Configuración y luego las pantallas de INMO. Una pantalla a la vez, con captura.
10. Actualizar `scripts/academy-pruebas/prueba-payphone.mjs` (hoy **falla por diseño**: exige diagnóstico y que la persona haya escrito) y, cuando PayPhone active API Link, probar el link dinámico con monto + costo y la notificación (curso temporal).
11. Tras el primer inscrito real: verificar eventos en Events Manager sin duplicados; revisar ejecuciones del router y los seguimientos con datos reales.
12. Facturación electrónica (la inscripción ya guarda cédula/RUC, nombre y correo en `facturacion`; depende del proveedor del SRI).
13. Los pendientes de INMO siguen en `12-pendientes.md`.

## 5 · Reglas y decisiones que no se renegocian (de Byron)
- **n8n:** siempre respaldo primero y **nunca se modifica el workflow de producción**; se trabaja en nuevos o clones, y se documenta cómo volver atrás.
- **SQL:** lo pega Byron en el SQL Editor; nunca se ejecuta solo. Las escrituras de datos de configuración por la API de servicio sí están permitidas.
- **Costo de IA:** se muestra ANTES de generar; las landings y descargas no cuestan. Tope mensual de empresa $50 (`IA_TOPE_MENSUAL_USD`).
- **Reglas A–I del `CLAUDE.md`** (ayuda en cada término, lecturas, ningún número lo escribe un modelo, lenguaje para el usuario, una función un lugar, Disk IO limitado, cerrar sesiones de prueba).
- Academy no mezcla datos con INMO: tablas `academy_*`, usuarios con interruptor por sistema, agente y pipeline propios.
- Lista de espera invisible para la persona; el cupo lo cuentan los pagados.
- **Costo de cobro con tarjeta (6 %):** se traslada al precio publicado (entrada ÷ (1 − costo), redondeado hacia arriba); efectivo/transferencia paga solo la entrada y se ve como descuento. Un link fijo de PayPhone debe cobrar exactamente el precio publicado de su etapa.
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
- **El clasificador de permisos bloqueó un cambio en n8n** hasta que Byron lo autorizó en el chat («arranca todo lo pendiente»): para tocar workflows (aunque sean los de Academy) cita su autorización.
- Los archivos largos con comillas mezcladas fallan con `Bash`+heredoc: escribir con `Write` y ejecutar. `scratchpad` es por sesión.
- `gh` no está instalado: para GitHub usar `curl https://api.github.com/search/repositories?...`.
- Las variables «sensibles» de Vercel no se pueden bajar con `vercel env pull` (llegan vacías): probar contra producción o pedir el valor.
- Tailwind v4: una clase arbitraria como `grid-cols-[96px_1fr_36px]` no siempre se genera; usar `style={{ gridTemplateColumns: … }}` si no se aplica.
- Capturas del navegador integrado: funcionan con la ventana visible; si dan timeout, reintentar o leer el DOM. Comprobar `location.origin` antes de iniciar sesión (regla I) y **cerrar sesión y borrar el usuario temporal** (`scripts/academy-pruebas/usuario-temporal.mjs`).

## 7 · Arranque de la próxima sesión (3 comandos)
```bash
cd C:/dev/crm-321 && git status --short && git log --oneline | head -5
node --env-file=.env.local scripts/academy-pruebas/verifica-sql-044.mjs
npx vercel ls 2>&1 | head -6
```
Después: seguir §4 en orden. Prompt de inicio: [`PROMPT-INICIO.md`](PROMPT-INICIO.md).
